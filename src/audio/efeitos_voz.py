"""Efeitos aplicados na voz depois do TTS (via ffmpeg). Funcionam com qualquer motor.

No roteiro: "efeito": "grave"  ou  "efeito": ["grave", "eco"]  (aplicados em ordem)
Para criar um efeito: adicione uma cadeia de filtros ffmpeg em EFEITOS,
ou uma funcao numpy em EFEITOS_PY (roda antes das cadeias ffmpeg).
"""

import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import soundfile as sf

# apad = acrescenta silencio no fim para a cauda do eco/reverb nao ser cortada
EFEITOS: dict[str, str] = {
    # um pouco mais grave e encorpado, sem soar artificial
    "grave": "rubberband=pitch=0.95:formant=preserved,bass=g=3:f=140,treble=g=-1",
    # entidade: voz muito grave, com formantes deslocados e ecos curtos
    "demonio": "rubberband=pitch=0.62,bass=g=7,apad=pad_dur=0.5,aecho=0.8:0.6:35|70:0.45|0.3,volume=1.4",
    # monstro rouco com modulacao
    "monstro": "rubberband=pitch=0.72,flanger=delay=3:depth=4:speed=0.4,vibrato=f=5:d=0.15,bass=g=5",
    # fantasma: um pouco agudo, fase girando e reverb longo
    "fantasma": "rubberband=pitch=1.06,aphaser=speed=0.4:decay=0.5,highpass=f=180,"
    "apad=pad_dur=1.2,aecho=0.8:0.85:280|560|900:0.45|0.3|0.2",
    # gravacao antiga / walkie-talkie
    "radio": "highpass=f=450,lowpass=f=3200,acrusher=bits=10:mode=log:aa=1:mix=0.35,volume=1.6",
    # sala grande
    "eco": "apad=pad_dur=1,aecho=0.8:0.8:220|440:0.45|0.25",
    # voz instavel, como gravacao corrompida
    "distorcido": "vibrato=f=7:d=0.35,acrusher=bits=8:mode=log:aa=1:mix=0.25,volume=1.3",
    # voz de crianca/assombrada
    "agudo": "rubberband=pitch=1.25:formant=preserved",
    # locucao de documentario/YouTube: compressao, presenca e calor, leve ambiencia
    "locutor": "highpass=f=75,acompressor=threshold=-21dB:ratio=3.5:attack=8:release=140:makeup=2.5,"
    "equalizer=f=170:t=q:w=1:g=2.5,equalizer=f=3400:t=q:w=1.2:g=3.5,equalizer=f=9000:t=q:w=1:g=1.5,aecho=0.6:0.25:28:0.07",
    # voz sintetica de aviso (analog horror): filtro de pente metalico, banda estreita, leve bitcrush
    "robotico": "highpass=f=180,lowpass=f=5200,aecho=0.9:0.9:5|11:0.5|0.3,"
    "acrusher=bits=11:mode=log:aa=1:mix=0.2,acompressor=threshold=-20dB:ratio=4:attack=5:release=100,volume=1.2",
    # maquina: modulacao em anel (voz de robo classica), pente metalico forte e bitcrush pesado
    "maquina": "aeval='val(0)*(0.55+0.45*sin(2*PI*55*t))':c=same,highpass=f=220,lowpass=f=4800,"
    "aecho=0.9:0.95:4|8|12:0.55|0.4|0.3,acrusher=bits=8:mode=lin:aa=0.5:mix=0.35,"
    "acompressor=threshold=-24dB:ratio=8:attack=3:release=60,volume=1.3",
    # maquina_leve: meio-termo entre robotico e maquina (anel suave, pouco bitcrush)
    "maquina_leve": "aeval='val(0)*(0.8+0.2*sin(2*PI*55*t))':c=same,aecho=0.85:0.85:4|9:0.4|0.25,"
    "acrusher=bits=10:mode=lin:aa=0.7:mix=0.15",
    # transmissao antiga: levemente abafada, banda de TV/radio, sem perder clareza
    "transmissao": "highpass=f=140,lowpass=f=3600,equalizer=f=1200:t=q:w=1:g=2,"
    "acompressor=threshold=-20dB:ratio=3:attack=10:release=150,aecho=0.6:0.3:18:0.12",
    # fita magnetica governamental (1988-1995): perda acentuada de agudos, som abafado de fita velha
    "fita_velha": "highpass=f=160,lowpass=f=2400,acompressor=threshold=-22dB:ratio=4:attack=8:release=120,"
    "acrusher=bits=11:mode=log:aa=1:mix=0.14,volume=1.18",
    # voz saindo do alto-falante de um celular
    "telefone": "highpass=f=320,lowpass=f=3300,acompressor=threshold=-22dB:ratio=6:attack=5:release=80,"
    "acrusher=bits=12:mode=log:aa=1:mix=0.15,volume=1.5",
    # alguem falando do outro lado de uma porta
    "abafado": "lowpass=f=950,highpass=f=110,aecho=0.7:0.5:9|17:0.35|0.2,volume=1.1",
    # sussurro real: embaralha a fase do espectro e remove o tom da voz
    "sussurrado": "afftfilt=real='hypot(re,im)*cos((random(0)*2-1)*2*3.14)'"
    ":imag='hypot(re,im)*sin((random(1)*2-1)*2*3.14)':win_size=256:overlap=0.75,"
    "highpass=f=250,volume=2.2",
}


def _envelope(mag: np.ndarray, coefs: int = 36) -> np.ndarray:
    """Envelope espectral suave (formantes) por lifter cepstral, quadro a quadro."""
    cep = np.fft.irfft(np.log(mag + 1e-7), axis=0)
    cep[coefs:-coefs or None] = 0
    return np.exp(np.fft.rfft(cep, axis=0).real)


def monotono(x: np.ndarray, sr: int, f0: float = 118.0, original: float = 0.12) -> np.ndarray:
    """Vocoder: mantem as palavras (formantes) mas troca a entonacao por um zumbido de tom fixo.
    Resultado: voz robotica e monotona, sem sobe-e-desce. original = quanto da voz real fica por baixo."""
    n, hop = 1024, 256
    jan = np.hanning(n)
    pad = np.pad(x, (n, n))
    quadros = np.lib.stride_tricks.sliding_window_view(pad, n)[::hop] * jan
    X = np.fft.rfft(quadros, axis=1).T  # (bins, quadros)
    mag = np.abs(X)
    env = _envelope(mag)
    freqs = np.fft.rfftfreq(n, 1 / sr)
    # sonoro (vogais) x surdo (s, f, ch): energia grave vs aguda
    grave = mag[freqs < 1000].sum(0) + 1e-9
    agudo = mag[freqs > 3000].sum(0) + 1e-9
    sonoro = np.clip((grave / agudo - 0.8) / 2.5, 0, 1)
    # portadora: trem de pulsos de altura fixa (todos os harmonicos com a mesma forca) + ruido
    t = np.arange(len(pad)) / sr
    pulsos = np.diff(np.floor(t * f0), prepend=0) * 1.0
    car = np.lib.stride_tricks.sliding_window_view(pulsos, n)[::hop] * jan
    C = np.fft.rfft(car, axis=1).T
    C /= _envelope(np.abs(C)) + 1e-9
    rng = np.random.default_rng(3)
    N = np.exp(1j * rng.uniform(0, 2 * np.pi, X.shape))
    m = min(C.shape[1], X.shape[1])
    Y = env[:, :m] * (sonoro[:m] * C[:, :m] + (1 - sonoro[:m]) * 0.6 * N[:, :m])
    y = np.fft.irfft(Y.T, n=n, axis=1) * jan
    saida = np.zeros(len(pad))
    soma = np.zeros(len(pad))
    for i, q in enumerate(y):
        saida[i * hop : i * hop + n] += q
        soma[i * hop : i * hop + n] += jan**2
    saida = (saida / np.maximum(soma, 1e-3))[n : n + len(x)]
    rms = lambda a: np.sqrt(np.mean(a**2)) + 1e-9
    saida *= rms(x) / rms(saida)
    return (1 - original) * saida + original * x


def falha_1s(x: np.ndarray, sr: int) -> np.ndarray:
    """Falha magnetica/gaguejo de 1 segundo no meio da fala (stutter + micro-dropouts + ruido)."""
    y = x.copy()
    dur = len(y) / sr
    if dur < 1.5:
        return y
    i0 = int(min(max(0.4, dur * 0.35), dur - 1.1) * sr)
    i1 = min(len(y), i0 + sr)
    rng = np.random.default_rng(1989)
    fatia = y[i0 : i0 + int(0.075 * sr)].copy()
    if len(fatia) > 0:
        for k in range(6):
            p = i0 + k * len(fatia)
            if p + len(fatia) <= i1:
                y[p : p + len(fatia)] = fatia * (0.85 if k % 2 == 0 else 0.3)
    pos = i0 + int(0.45 * sr)
    while pos < i1:
        bloco = min(i1 - pos, int(rng.uniform(0.05, 0.11) * sr))
        if rng.random() < 0.55:
            y[pos : pos + bloco] = rng.normal(0, 0.04, bloco)
        else:
            t_b = np.arange(bloco) / sr
            y[pos : pos + bloco] *= 0.6 * np.sin(2 * np.pi * 45 * t_b)
        pos += bloco
    return y


EFEITOS_PY = {
    # tom fixo de vocoder (fala sem sobe-e-desce), 12% da voz real por baixo
    "monotono": monotono,
    # 100% sintetico: nada da entonacao original sobra
    # quase humano: tom fixo grave (95 Hz) com bastante da voz real por baixo
    "monotono_suave": lambda x, sr: monotono(x, sr, f0=95.0, original=0.4),
    "monotono_total": lambda x, sr: monotono(x, sr, f0=100.0, original=0.0),
    # falha de 1 segundo no meio da fala (copia mecanica defeituosa)
    "falha_1s": falha_1s,
}


def _nomes(efeito: str | list[str] | None) -> list[str]:
    nomes = [] if not efeito else [efeito] if isinstance(efeito, str) else list(efeito)
    for n in nomes:
        if n not in EFEITOS and n not in EFEITOS_PY:
            sys.exit(f"efeito de voz '{n}' nao existe ({', '.join([*EFEITOS, *EFEITOS_PY])})")
    return nomes


def cadeia(efeito: str | list[str] | None) -> str | None:
    nomes = [n for n in _nomes(efeito) if n in EFEITOS]
    return ",".join(EFEITOS[n] for n in nomes) or None


# Remove silencio do inicio e do fim (os motores deixam folgas diferentes)
APARAR = (
    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,"
    "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.1,areverse"
)


def aplicar(entrada: Path, saida: Path, efeito: str | list[str] | None, velocidade: float = 1.0) -> None:
    """Apara silencios, ajusta a velocidade (sem mudar o tom) e aplica os efeitos."""
    partes = [APARAR]
    if abs(velocidade - 1.0) > 1e-3:
        partes.append(f"atempo={velocidade}")
    py = [n for n in _nomes(efeito) if n in EFEITOS_PY]
    if py:  # efeitos numpy: aparar/velocidade -> numpy -> resto da cadeia
        with tempfile.TemporaryDirectory() as tmp:
            meio = Path(tmp) / "meio.wav"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(entrada), "-af", ",".join(partes), "-ar", "44100", "-ac", "1", str(meio)], check=True)
            x, sr = sf.read(meio)
            for n in py:
                x = EFEITOS_PY[n](x, sr)
            sf.write(meio, (x / max(1.0, np.abs(x).max() / 0.95)).astype(np.float32), sr)
            resto = cadeia(efeito)
            args = ["ffmpeg", "-v", "error", "-y", "-i", str(meio), "-af", (resto + "," if resto else "") + "alimiter=limit=0.95"]
            subprocess.run([*args, "-ar", "44100", "-ac", "1", str(saida)], check=True)
        return
    if efeito and cadeia(efeito):
        partes.append(cadeia(efeito))
    args = ["ffmpeg", "-v", "error", "-y", "-i", str(entrada), "-af", ",".join(partes) + ",alimiter=limit=0.95"]
    args += ["-ar", "44100", "-ac", "1", str(saida)]
    subprocess.run(args, check=True)
