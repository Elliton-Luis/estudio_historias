"""Compositor procedural: trilha original (sem direitos de terceiros) que segue a intensidade das cenas.

Uso: python src/audio/musica.py <config.json> <saida.wav>
config = {"genero": "tensa", "bpm": 76, "tom": "D", "semente": 1, "duracao": 70.0,
          "segmentos": [{"inicio": 0.0, "fim": 9.3, "intensidade": 0.35}, ...]}   (segundos)

Camadas, ligadas pela intensidade (0..1):
  > 0.02 pad (acordes longos)   > 0.2 baixo   > 0.4 arpejo   > 0.6 percussao   > 0.8 cordas em tremolo
Para criar um genero: adicione um dict em GENEROS (escala, progressao, timbres).
"""

import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 44100
NOTAS = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6, "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}
ESCALAS = {
    "menor": [0, 2, 3, 5, 7, 8, 10],
    "harmonica": [0, 2, 3, 5, 7, 8, 11],
    "frigia": [0, 1, 3, 5, 7, 8, 10],
    "maior": [0, 2, 4, 5, 7, 9, 11],
    "dorica": [0, 2, 3, 5, 7, 9, 10],
}

# progressao: graus (0 = tonica) por compasso; arpejo/percussao: padroes em colcheias (8 por compasso)
GENEROS = {
    "tensa": {  # terror, suspense
        "escala": "frigia", "progressao": [0, 0, 1, 0, 0, 0, 5, 4],
        "arpejo": "caixinha", "padrao_baixo": [1, 0, 0, 1, 0, 0, 1, 0],
        "padrao_perc": {"bumbo": [1, 0, 0, 0, 1, 0, 0, 0], "tick": [1, 1, 1, 1, 1, 1, 1, 1]},
        "dissonancia": 1, "brilho": 900,
    },
    "misterio": {  # investigacao, noir
        "escala": "harmonica", "progressao": [0, 5, 2, 4],
        "arpejo": "caixinha", "padrao_baixo": [1, 0, 0, 0, 1, 0, 0, 0],
        "padrao_perc": {"bumbo": [1, 0, 0, 0, 0, 0, 1, 0], "tick": [0, 0, 1, 0, 0, 0, 1, 0]},
        "dissonancia": 0, "brilho": 1400,
    },
    "epica": {  # aventura, batalha
        "escala": "menor", "progressao": [0, 5, 2, 6],
        "arpejo": "piano", "padrao_baixo": [1, 0, 1, 0, 1, 0, 1, 1],
        "padrao_perc": {"bumbo": [1, 0, 0, 1, 1, 0, 0, 0], "caixa": [0, 0, 1, 0, 0, 0, 1, 0], "tick": [1, 1, 1, 1, 1, 1, 1, 1]},
        "dissonancia": 0, "brilho": 2600,
    },
    "melancolica": {  # drama, saudade
        "escala": "menor", "progressao": [0, 3, 5, 4],
        "arpejo": "piano", "padrao_baixo": [1, 0, 0, 0, 0, 0, 0, 0],
        "padrao_perc": {"bumbo": [1, 0, 0, 0, 0, 0, 0, 0], "tick": [0, 0, 1, 0, 0, 0, 1, 0]},
        "dissonancia": 0, "brilho": 1800,
    },
    "alegre": {  # comedia, infantil, aventura leve
        "escala": "maior", "progressao": [0, 4, 5, 3],
        "arpejo": "piano", "padrao_baixo": [1, 0, 1, 0, 1, 0, 1, 0],
        "padrao_perc": {"bumbo": [1, 0, 0, 0, 1, 0, 0, 0], "caixa": [0, 0, 1, 0, 0, 0, 1, 0], "tick": [1, 1, 1, 1, 1, 1, 1, 1]},
        "dissonancia": 0, "brilho": 3500,
    },
}


def hz(midi: float) -> float:
    return 440.0 * 2 ** ((midi - 69) / 12)


def filtro(x, alto=None, baixo=None):
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if alto:
        m /= 1 + (f / alto) ** 4
    if baixo:
        m /= 1 + (baixo / np.maximum(f, 1e-3)) ** 4
    return np.fft.irfft(np.fft.rfft(x) * m, n=len(x))


def convolver(a, b):
    n = len(a) + len(b) - 1
    N = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(a, N) * np.fft.rfft(b, N), N)[:n]


def suave(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Compositor:
    def __init__(self, cfg):
        self.cfg = cfg
        self.g = GENEROS[cfg.get("genero", "tensa")]
        self.rng = np.random.default_rng(cfg.get("semente", 1))
        self.dur = float(cfg["duracao"])
        self.n = int(self.dur * SR) + SR * 4  # folga para caudas
        self.bpm = float(cfg.get("bpm", 76))
        self.colcheia = 60 / self.bpm / 2
        self.compasso = self.colcheia * 8
        self.raiz = 36 + NOTAS[cfg.get("tom", "D")]  # D2
        self.escala = ESCALAS[self.g["escala"]]

    def grau(self, g: int, oitava: int = 0) -> int:
        e = self.escala
        return self.raiz + e[g % 7] + 12 * (g // 7 + oitava)

    def acorde(self, g: int, oitava: int = 0) -> list[int]:
        notas = [self.grau(g, oitava), self.grau(g + 2, oitava), self.grau(g + 4, oitava)]
        if self.g["dissonancia"]:
            notas.append(self.grau(g, oitava) + 1)  # segunda menor: tensao
        return notas

    # ---- instrumentos ----
    def pad(self, freqs, dur):
        t = np.arange(int(dur * SR)) / SR
        x = np.zeros_like(t)
        for f in freqs:
            for det in (-0.12, 0.0, 0.11):
                ff = f * 2 ** (det / 12)
                fase = self.rng.uniform(0, 1)
                x += (2 * ((ff * t + fase) % 1.0) - 1) * 1.7  # dente de serra (filtrado depois)
        ataque = np.minimum(1, t / min(1.5, dur / 3))
        soltura = np.minimum(1, (dur - t) / min(1.5, dur / 3))
        return x * ataque * soltura / (len(freqs) * 6)

    def baixo(self, f, dur):
        t = np.arange(int(dur * SR)) / SR
        env = np.exp(-t * 4) * 0.8 + 0.2 * np.exp(-t * 0.8)
        return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2 * t) + 0.15 * np.sign(np.sin(2 * np.pi * f * t))) * env

    def nota_arpejo(self, f, dur):
        t = np.arange(int(dur * SR)) / SR
        if self.g["arpejo"] == "caixinha":  # caixinha de musica: parciais inarmonicas, ataque metalico
            x = sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * q) for k, a, q in ((1, 1, 2.5), (2.76, 0.4, 5), (5.4, 0.2, 9)))
        else:  # piano simples
            x = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (1.5 + k * 0.9)) / k for k in range(1, 7))
        return x * np.minimum(1, t / 0.004)

    def tremolo(self, freqs, dur):
        t = np.arange(int(dur * SR)) / SR
        x = sum(sum(np.sin(2 * np.pi * f * h * t) / h for h in range(1, 6)) for f in freqs)
        am = 0.6 + 0.4 * np.sin(2 * np.pi * 11 * t)
        return x * am * np.minimum(1, t / 0.3) * np.minimum(1, (dur - t) / 0.3) / len(freqs)

    def bumbo(self):
        t = np.arange(int(0.5 * SR)) / SR
        f = 50 + 90 * np.exp(-t * 30)
        return np.sin(np.cumsum(2 * np.pi * f / SR)) * np.exp(-t * 7)

    def caixa(self):
        t = np.arange(int(0.3 * SR)) / SR
        return (0.6 * self.rng.standard_normal(len(t)) * np.exp(-t * 18) + 0.5 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25))

    def tick(self):
        t = np.arange(int(0.06 * SR)) / SR
        return filtro(self.rng.standard_normal(len(t)), baixo=6000) * np.exp(-t * 90) * 0.5

    # ---- montagem ----
    def intensidade(self) -> np.ndarray:
        """Curva de intensidade por amostra, suavizada (~1.2s) entre cenas."""
        # calculada a 100 Hz (barato) e interpolada para a taxa de audio
        taxa = 100
        n = int(self.n / SR * taxa) + 1
        curva = np.zeros(n)
        for s in self.cfg["segmentos"]:
            curva[int(s["inicio"] * taxa): int(s["fim"] * taxa)] = s["intensidade"]
        nucleo = np.hanning(int(1.2 * taxa))
        nucleo /= nucleo.sum()
        suave_ = np.convolve(curva, nucleo, mode="same")
        return np.interp(np.arange(self.n) / SR, np.arange(n) / taxa, suave_)

    def colocar(self, faixa, som, inicio, ganho=1.0):
        i = int(inicio * SR)
        if i >= len(faixa):
            return
        n = min(len(som), len(faixa) - i)
        faixa[i:i + n] += som[:n] * ganho

    def compor(self) -> np.ndarray:
        L = {k: np.zeros(self.n) for k in ("pad", "baixo", "arpejo", "perc", "tremolo")}
        prog = self.g["progressao"]
        n_comp = int(np.ceil(self.dur / self.compasso)) + 1
        for c in range(n_comp):
            t0 = c * self.compasso
            g = prog[c % len(prog)]
            acorde = self.acorde(g, oitava=1)
            self.colocar(L["pad"], self.pad([hz(m) for m in acorde], self.compasso * 1.05), t0)
            for i, on in enumerate(self.g["padrao_baixo"]):
                if on:
                    self.colocar(L["baixo"], self.baixo(hz(self.grau(g)), self.colcheia * 1.8), t0 + i * self.colcheia)
            # arpejo: sobe e desce pelo acorde, uma oitava acima; a cada 2 compassos varia
            notas = self.acorde(g, oitava=3 if self.g["arpejo"] == "caixinha" else 2)[:3]
            ordem = [0, 1, 2, 1, 0, 2, 1, 2] if c % 2 == 0 else [2, 1, 0, 1, 2, 0, 1, 0]
            for i, k in enumerate(ordem):
                if self.g["arpejo"] == "caixinha" and i % 2:
                    continue
                self.colocar(L["arpejo"], self.nota_arpejo(hz(notas[k]), 1.6), t0 + i * self.colcheia, 0.35)
            for nome, padrao in self.g["padrao_perc"].items():
                for i, on in enumerate(padrao):
                    if on:
                        som = getattr(self, nome)()
                        self.colocar(L["perc"], som, t0 + i * self.colcheia + self.rng.uniform(0, 0.004), 0.9 if nome == "bumbo" else 0.5)
            self.colocar(L["tremolo"], self.tremolo([hz(self.grau(g, 3)), hz(self.grau(g + 1, 3))], self.compasso), t0, 0.5)

        I = self.intensidade()
        ganhos = {
            "pad": suave(I, 0.0, 0.08) * (0.55 + 0.45 * I),
            "baixo": suave(I, 0.15, 0.3),
            "arpejo": suave(I, 0.35, 0.5) * (1.0 - 0.4 * suave(I, 0.85, 1.0)),
            "perc": suave(I, 0.55, 0.7),
            "tremolo": suave(I, 0.75, 0.9),
        }
        brilho = self.g["brilho"]
        L["pad"] = filtro(L["pad"], alto=brilho)
        L["baixo"] = filtro(L["baixo"], alto=400)
        mix = sum(L[k] * ganhos[k] * v for k, v in (("pad", 0.9), ("baixo", 0.7), ("arpejo", 0.55), ("perc", 0.6), ("tremolo", 0.25)))

        # reverb estereo
        t = np.arange(int(2.8 * SR)) / SR
        saida = []
        for lado in (0, 1):
            ir = filtro(self.rng.standard_normal(len(t)) * np.exp(-t * 2.4), alto=5000)
            ir /= np.abs(ir).sum() ** 0.5 * 40
            saida.append(mix + convolver(mix, ir)[: len(mix)] * 0.6)
        x = np.stack(saida, axis=1)[: int(self.dur * SR)]
        fade = int(SR * 1.5)
        x[-fade:] *= np.linspace(1, 0, fade)[:, None]
        return x / (np.max(np.abs(x)) + 1e-9) * 0.89


def main():
    cfg = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    if cfg.get("genero", "tensa") not in GENEROS:
        sys.exit(f"genero '{cfg.get('genero')}' nao existe ({', '.join(GENEROS)})")
    x = Compositor(cfg).compor()
    sf.write(sys.argv[2], x.astype(np.float32), SR, subtype="PCM_16")


if __name__ == "__main__":
    main()
