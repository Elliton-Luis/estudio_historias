"""Biblioteca enxuta de foley documental, editorial e transicoes procedurais (2D).

Uso: .venv/bin/python engine/audio/sfx.py <nome> [<nome> ...] [--forcar]
Gera assets/sons/<nome>.wav se ainda nao existir.
Arquivos .wav reais colocados em assets/sons/ nunca sao sobrescritos sem --forcar.
"""

import argparse
import os
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 44100
PASTA = Path(os.environ.get("HS_RAIZ_DADOS") or Path(__file__).resolve().parents[2]).resolve() / "assets/sons"


# ---------- utilitarios ----------

def tempo(dur: float) -> np.ndarray:
    return np.arange(int(SR * dur)) / SR


def ruido(n: int, seed: int) -> np.ndarray:
    return np.random.default_rng(seed).standard_normal(n)


def filtro(x: np.ndarray, baixo: float | None = None, alto: float | None = None) -> np.ndarray:
    """Passa-faixa suave via FFT (baixo = corta abaixo, alto = corta acima)."""
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if baixo:
        m /= 1 + (baixo / np.maximum(f, 1e-3)) ** 4
    if alto:
        m /= 1 + (f / alto) ** 4
    return np.fft.irfft(np.fft.rfft(x) * m, n=len(x))


def convolver(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    n = len(a) + len(b) - 1
    N = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(a, N) * np.fft.rfft(b, N), N)[:n]


def reverb(x: np.ndarray, dur: float = 1.8, mistura: float = 0.35, seed: int = 7) -> np.ndarray:
    t = tempo(dur)
    ir = filtro(ruido(len(t), seed) * np.exp(-t * 6.9 / dur), alto=4500)
    molhado = convolver(x, ir)
    molhado /= np.max(np.abs(molhado)) + 1e-9
    seco = np.pad(x / (np.max(np.abs(x)) + 1e-9), (0, len(molhado) - len(x)))
    return seco * (1 - mistura) + molhado * mistura


def pulso(t: np.ndarray, inicio: float, freq: float, queda: float) -> np.ndarray:
    tau = t - inicio
    return np.where(tau >= 0, np.sin(2 * np.pi * freq * tau) * np.exp(-np.maximum(tau, 0) * queda), 0)


def normalizar(x: np.ndarray, pico: float = 0.9) -> np.ndarray:
    return x / (np.max(np.abs(x)) + 1e-9) * pico


def fades(x: np.ndarray, entrada: float = 0.01, saida: float = 0.05) -> np.ndarray:
    x = x.copy()
    a, b = int(SR * entrada), int(SR * saida)
    if a:
        x[:a] *= np.linspace(0, 1, a)
    if b:
        x[-b:] *= np.linspace(1, 0, b)
    return x


def loop(x: np.ndarray, cruz: float = 1.0) -> np.ndarray:
    """Funde o fim no inicio para o som tocar em loop sem emenda."""
    n = int(SR * cruz)
    r = np.linspace(0, 1, n)
    x = x.copy()
    x[:n] = x[:n] * r + x[-n:] * (1 - r)
    return x[:-n]


# ---------- foley editorial e documental ----------

def papel_deslizando() -> np.ndarray:
    """Folha de cartolina deslizando sobre mesa de papel com desaceleracao suave, 0.6s."""
    t = tempo(0.6)
    dur = 0.52
    u = np.clip(t / dur, 0, 1)
    vel = np.where(t < dur, (1 - u) ** 1.7 * np.clip(t / 0.025, 0, 1), 0)
    fibra_alta = filtro(ruido(len(t), 701), baixo=1100, alto=6200)
    fibra_media = filtro(ruido(len(t), 702), baixo=340, alto=1500)
    mesa = filtro(ruido(len(t), 703), baixo=110, alto=360)
    grao = 0.82 + 0.18 * filtro(ruido(len(t), 704), alto=45)
    atrito = (fibra_alta * (0.45 + 0.55 * vel) + fibra_media * 0.75 + mesa * 0.35) * vel * grao
    toque = filtro(ruido(len(t), 705), baixo=600, alto=3800) * np.exp(-t * 90) * 0.25
    return normalizar(reverb(fades(atrito + toque, 0.004, 0.04), dur=0.22, mistura=0.06, seed=11), 0.82)


def papel_pousando() -> np.ndarray:
    """Recorte de papel pousando suavemente sobre a mesa, foley seco e proximo, 0.6s."""
    t = tempo(0.6)
    t0 = 0.015
    tau = np.maximum(t - t0, 0)
    ativo = (t >= t0).astype(float)
    ar = pulso(t, t0, 145, 55) * 0.45 + filtro(ruido(len(t), 710), baixo=120, alto=460) * np.exp(-tau * 48) * ativo * 0.55
    fibra = filtro(ruido(len(t), 711), baixo=950, alto=5400) * np.exp(-tau * 95) * ativo * 0.7
    acomoda = filtro(ruido(len(t), 712), baixo=500, alto=2800) * np.where(
        (t >= 0.045) & (t < 0.16), np.exp(-np.maximum(t - 0.045, 0) * 38), 0
    ) * 0.28
    return normalizar(reverb(fades(ar + fibra + acomoda, 0.003, 0.05), dur=0.2, mistura=0.07, seed=12), 0.78)


def carimbo_borracha() -> np.ndarray:
    """Batida firme e seca de carimbo de borracha e madeira no papel sobre mesa, 0.65s."""
    t = tempo(0.65)
    t0 = 0.012
    tau = np.maximum(t - t0, 0)
    ativo = (t >= t0).astype(float)
    # Impacto grave da mesa + madeira (queda rapida de frequencia, sem ressonancia longa)
    freq_mesa = 68 + 115 * np.exp(-tau * 95)
    fase_mesa = np.cumsum(2 * np.pi * freq_mesa / SR)
    mesa = np.sin(fase_mesa) * np.exp(-tau * 36) * ativo * 1.05
    madeira = pulso(t, t0, 245, 85) * 0.65 + pulso(t, t0, 410, 120) * 0.38
    # Borracha batendo na folha de papel
    borracha = filtro(ruido(len(t), 740), baixo=320, alto=2200) * np.exp(-tau * 125) * ativo * 0.95
    papel_estalo = filtro(ruido(len(t), 741), baixo=1800, alto=6400) * np.exp(-tau * 230) * ativo * 0.72
    # Micro-acomodacao do cabo de madeira 26 ms depois
    t1 = t0 + 0.026
    tau1 = np.maximum(t - t1, 0)
    acomoda = filtro(ruido(len(t), 742), baixo=450, alto=2600) * np.exp(-tau1 * 170) * (t >= t1) * 0.18
    bruto = np.tanh((mesa + madeira + borracha + papel_estalo + acomoda) * 1.35)
    return normalizar(reverb(fades(bruto, 0.001, 0.06), dur=0.26, mistura=0.09, seed=15), 0.92)


def regua_mesa() -> np.ndarray:
    """Traco firme de caneta/marcador editorial guiado por regua sobre papel grosso, 0.75s."""
    t = tempo(0.75)
    t0 = 0.02
    dur = 0.56
    u = np.clip((t - t0) / dur, 0, 1)
    ativo = ((t >= t0) & (t <= t0 + dur)).astype(float)
    vel = np.sin(np.pi * u) ** 0.75 * ativo
    ponta = filtro(ruido(len(t), 770), baixo=1400, alto=5800) * vel * 0.8
    papel = filtro(ruido(len(t), 771), baixo=420, alto=1500) * vel * 0.65
    toque_ini = pulso(t, t0, 310, 95) * 0.35
    toque_fim = pulso(t, t0 + dur, 260, 110) * 0.28
    return normalizar(reverb(fades(ponta + papel + toque_ini + toque_fim, 0.004, 0.05), dur=0.2, mistura=0.06, seed=18), 0.78)


def balanca_metal() -> np.ndarray:
    """Eixo de latao de balanca de precisao inclinando e estabilizando com contrapeso, 1.15s."""
    t = tempo(1.15)
    t0 = 0.02
    tau = np.maximum(t - t0, 0)
    ativo = (t >= t0).astype(float)
    # Ranger sutil e grave do eixo metalico durante 0.65s + toque seco de batente no fim
    u = np.clip(tau / 0.68, 0, 1)
    giro_env = np.sin(np.pi * u) ** 1.2 * (tau <= 0.68)
    atrito_eixo = filtro(ruido(len(t), 780), baixo=260, alto=1350) * giro_env * 0.55
    harm_latao = (
        np.sin(2 * np.pi * (412 + 38 * u) * tau) * 0.25
        + np.sin(2 * np.pi * (828 + 64 * u) * tau) * 0.14
    ) * giro_env
    t_bat = 0.68
    batente = (
        pulso(t, t_bat, 185, 42) * 0.75
        + pulso(t, t_bat, 1140, 68) * 0.42
        + pulso(t, t_bat, 2310, 95) * 0.22
    )
    return normalizar(reverb(fades(atrito_eixo + harm_latao + batente * ativo, 0.005, 0.08), dur=0.35, mistura=0.11, seed=19), 0.84)


def ticker_bolsa() -> np.ndarray:
    """Rajada mecanica discreta de painel/teletipo de cotacoes girando numeros, 1.1s."""
    t = tempo(1.1)
    rng = np.random.default_rng(760)
    x = np.zeros_like(t)
    tempos_pulsos = np.cumsum(np.linspace(0.038, 0.088, 17))
    for k, tc in enumerate(tempos_pulsos):
        if tc >= 1.0:
            break
        tc_j = tc + rng.uniform(-0.004, 0.004)
        tau = np.maximum(t - tc_j, 0)
        ativo = (t >= tc_j).astype(float)
        f_metal = rng.uniform(1850, 2450)
        f_caixa = rng.uniform(360, 480)
        lamina = np.sin(2 * np.pi * f_metal * tau) * np.exp(-tau * 290) * ativo
        caixa = np.sin(2 * np.pi * f_caixa * tau) * np.exp(-tau * 135) * ativo
        atrito = filtro(ruido(len(t), 761 + k), baixo=1400, alto=6400) * np.exp(-tau * 360) * ativo
        peso = 0.55 + 0.45 * (1 - k / max(1, len(tempos_pulsos)))
        x += (lamina * 0.5 + caixa * 0.45 + atrito * 0.8) * peso
    return normalizar(reverb(fades(x, 0.003, 0.04), dur=0.22, mistura=0.07, seed=17), 0.82)


def sino_fechamento() -> np.ndarray:
    """Toque sobrio e curto de campainha de bronze de fechamento de pregao, 1.5s."""
    t = tempo(1.5)
    t0 = 0.015
    tau = np.maximum(t - t0, 0)
    ativo = (t >= t0).astype(float)
    # Parciais inarmonicas reais de bronze abafado (sobrio, sem soar desenho animado)
    parciais = [
        (587.3, 1.00, 3.4),
        (1178.0, 0.52, 4.8),
        (1784.0, 0.28, 6.5),
        (2495.0, 0.16, 9.0),
        (3320.0, 0.09, 13.0),
    ]
    bronze = sum(amp * np.sin(2 * np.pi * freq * tau) * np.exp(-tau * dec) for freq, amp, dec in parciais) * ativo
    martelo = filtro(ruido(len(t), 790), baixo=900, alto=5200) * np.exp(-tau * 220) * ativo * 0.45
    corpo = pulso(t, t0, 210, 48) * 0.32
    return normalizar(reverb(fades(bronze * 0.78 + martelo + corpo, 0.002, 0.12), dur=0.65, mistura=0.18, seed=20), 0.82)


def cliques_botao() -> np.ndarray:
    """Cliques mecanicos secos de mostrador/termostato girando em curva suave, 0.65s."""
    t = tempo(0.65)
    rng = np.random.default_rng(730)
    x = np.zeros_like(t)
    # Espacamento acompanha curva power3.inOut (acelera no meio do giro de 0.6s e desacelera no fim)
    n_cliques = 8
    for k in range(n_cliques):
        p = (k + 0.5) / n_cliques
        # inversa aproximada da velocidade para concentrar cliques no meio do movimento
        u = 0.5 + 0.46 * np.sin((p - 0.5) * np.pi * 0.92)
        tc = 0.02 + u * 0.56 + rng.uniform(-0.004, 0.004)
        tau = np.maximum(t - tc, 0)
        ativo = (t >= tc).astype(float)
        f_corpo = rng.uniform(470, 560)
        f_pino = rng.uniform(2150, 2650)
        pino = np.sin(2 * np.pi * f_pino * tau) * np.exp(-tau * 340) * ativo
        corpo = np.sin(2 * np.pi * f_corpo * tau) * np.exp(-tau * 145) * ativo
        estalo = filtro(ruido(len(t), 731 + k), baixo=1500, alto=6800) * np.exp(-tau * 420) * ativo
        forca = 0.75 + 0.25 * np.sin(np.pi * p)
        x += (pino * 0.65 + corpo * 0.55 + estalo * 0.85) * forca
    return normalizar(reverb(fades(x, 0.002, 0.03), dur=0.18, mistura=0.06, seed=14), 0.84)


def riser_suave() -> np.ndarray:
    """Crescendo discreto e sobrio de ar e tensao termica para documentario, 1.45s."""
    t = tempo(1.45)
    dur = 1.38
    u = np.clip(t / dur, 0, 1)
    env = np.where(t <= dur, (u ** 2.0) * np.sin(np.pi * np.clip(t / 0.08, 0, 0.5)), np.exp(-(t - dur) * 42))
    f_inst = 92 + 118 * (u ** 1.8)
    fase = np.cumsum(2 * np.pi * f_inst / SR)
    corpo = (np.sin(fase) * 0.55 + np.sin(fase * 1.5) * 0.22) * 0.38
    sopro_grave = filtro(ruido(len(t), 720), baixo=140, alto=680) * (1 - 0.35 * u)
    sopro_agudo = filtro(ruido(len(t), 721), baixo=650, alto=2400) * (0.15 + 0.85 * (u ** 1.6))
    x = (corpo + sopro_grave * 0.65 + sopro_agudo * 0.55) * env
    return normalizar(reverb(fades(x, 0.02, 0.05), dur=0.45, mistura=0.14, seed=13), 0.76)


def whoosh_grave() -> np.ndarray:
    """Deslocamento grave e sobrio de ar para mergulho de camera em documentario, 0.6s."""
    t = tempo(0.6)
    dur = 0.52
    u = np.clip(t / dur, 0, 1)
    # Envelope acelera (power2.in) ate 0.35s e fecha rapido
    env = np.where(
        t < 0.35,
        (t / 0.35) ** 2.1,
        np.exp(-np.maximum(t - 0.35, 0) * 19),
    ) * (t < 0.58)
    grave = filtro(ruido(len(t), 750), baixo=65, alto=340)
    medio = filtro(ruido(len(t), 751), baixo=260, alto=1150) * (0.25 + 0.75 * np.sin(np.pi * u) ** 1.4)
    sub = np.sin(np.cumsum(2 * np.pi * (58 + 75 * np.sin(np.pi * u)) / SR)) * 0.28
    x = (grave * 0.95 + medio * 0.55 + sub) * env
    return normalizar(reverb(fades(x, 0.01, 0.05), dur=0.32, mistura=0.12, seed=16), 0.85)


def whoosh() -> np.ndarray:
    """Passagem rapida de ar para transicao entre cenas, 1s."""
    t = tempo(1.0)
    env = np.exp(-((t - 0.38) / 0.16) ** 2)
    x = np.zeros_like(t)
    for k, (b, a) in enumerate(((300, 1500), (800, 3500), (1800, 7000))):
        x += filtro(ruido(len(t), 80 + k), baixo=b, alto=a) * np.exp(-((t - 0.3 - k * 0.05) / 0.15) ** 2)
    return normalizar(x * (0.3 + env), 0.8)


def teclado() -> np.ndarray:
    """Digitacao continua em teclado mecanico / terminal, clacks rapidos e ritmados, 6s loopavel."""
    dur = 6.5
    t = tempo(dur)
    rng = np.random.default_rng(77)
    x = np.zeros_like(t)
    ruido_base = filtro(ruido(len(t), 777), baixo=1800, alto=7500)
    tempo_atual = 0.05
    while tempo_atual < dur - 0.15:
        pausa = rng.choice([0.065, 0.075, 0.085, 0.10, 0.16], p=[0.35, 0.35, 0.15, 0.10, 0.05])
        tempo_atual += pausa
        if tempo_atual >= dur - 0.05:
            break
        i0 = int(tempo_atual * SR)
        i1 = min(len(t), i0 + int(0.045 * SR))
        tau = np.arange(i1 - i0) / SR
        f_click = rng.uniform(2600, 3800)
        f_corpo = rng.uniform(420, 680)
        amp = rng.uniform(0.65, 1.0)
        click = np.sin(2 * np.pi * f_click * tau) * np.exp(-tau * 260)
        thud = np.sin(2 * np.pi * f_corpo * tau) * np.exp(-tau * 110)
        ruido_env = np.exp(-tau * 180)
        tecla = amp * (click * 0.85 + thud * 0.7 + ruido_base[i0:i1] * ruido_env * 0.45)
        x[i0:i1] += tecla
    return normalizar(loop(reverb(x, dur=0.4, mistura=0.15), cruz=0.5), 0.8)


def caneta_papel() -> np.ndarray:
    """Som tatil de caneta esferografica / grafite riscando e sublinhando em papel grosso, 1.4s."""
    dur = 1.4
    t = tempo(dur)
    x = np.zeros_like(t)
    for t0, dur_traco in [(0.1, 0.25), (0.45, 0.35), (0.9, 0.35)]:
        env = np.where((t >= t0) & (t < t0 + dur_traco), np.sin(np.pi * (t - t0) / dur_traco), 0)
        ruido_papel = filtro(ruido(len(t), int(t0 * 1000)), baixo=1400, alto=6500)
        x += ruido_papel * env * (0.8 + 0.2 * np.sin(2 * np.pi * 45 * t))
    return normalizar(fades(x, 0.01, 0.05), 0.75)


def click_projetor() -> np.ndarray:
    """Click mecanico seco de projetor de slides mudando de tela, 0.6s."""
    t = tempo(0.6)
    c1 = pulso(t, 0.01, 1450, 140) * 0.9 + filtro(ruido(len(t), 201), baixo=900, alto=7500) * np.exp(-np.maximum(t - 0.01, 0) * 120) * (t >= 0.01)
    c2 = pulso(t, 0.09, 620, 85) * 0.8 + filtro(ruido(len(t), 202), baixo=400, alto=4200) * np.exp(-np.maximum(t - 0.09, 0) * 65) * (t >= 0.09)
    trilho = filtro(ruido(len(t), 203), baixo=250, alto=1800) * np.exp(-np.maximum(t - 0.03, 0) * 28) * (t >= 0.03) * 0.35
    return normalizar(fades(c1 + 0.85 * c2 + trilho, 0.002, 0.04), 0.78)


def relogio() -> np.ndarray:
    """Tique-taque de relogio antigo, 6s."""
    t = tempo(6)
    x = np.zeros_like(t)
    for i in range(12):
        f = 2600 if i % 2 == 0 else 2100
        x += pulso(t, 0.1 + i * 0.5, f, 220) + 0.5 * pulso(t, 0.1 + i * 0.5, 900, 150)
    return normalizar(reverb(x, dur=0.9, mistura=0.3), 0.6)


def impacto() -> np.ndarray:
    t = tempo(2.5)
    freq = 90 * np.exp(-t * 1.6) + 26
    boom = np.sin(np.cumsum(2 * np.pi * freq / SR)) * np.exp(-t * 1.4)
    estouro = filtro(ruido(len(t), 4), baixo=80, alto=3000) * np.exp(-t * 14)
    return normalizar(reverb(boom + 0.5 * estouro, dur=3.0, mistura=0.45))


def sino() -> np.ndarray:
    """Badalada de sino distante, 7s."""
    t = tempo(7)
    parciais = [(110, 1, 0.5), (220, 0.6, 0.7), (263, 0.4, 0.9), (330, 0.35, 1.1), (440, 0.2, 1.4), (587, 0.12, 1.8)]
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * q) for f, a, q in parciais)
    return normalizar(reverb(filtro(x, alto=2500), dur=3.5, mistura=0.5), 0.7)


EFEITOS = {
    "papel_deslizando": papel_deslizando,
    "papel_pousando": papel_pousando,
    "carimbo_borracha": carimbo_borracha,
    "regua_mesa": regua_mesa,
    "balanca_metal": balanca_metal,
    "ticker_bolsa": ticker_bolsa,
    "sino_fechamento": sino_fechamento,
    "cliques_botao": cliques_botao,
    "riser_suave": riser_suave,
    "whoosh_grave": whoosh_grave,
    "whoosh": whoosh,
    "teclado": teclado,
    "caneta_papel": caneta_papel,
    "click_projetor": click_projetor,
    "relogio": relogio,
    "impacto": impacto,
    "sino": sino,
}


def gerar(nome: str, forcar: bool = False) -> Path:
    destino = PASTA / f"{nome}.wav"
    if destino.exists() and not forcar:
        return destino
    if nome not in EFEITOS:
        sys.exit(f"som '{nome}' nao existe em assets/sons/ nem em EFEITOS ({', '.join(EFEITOS)})")
    PASTA.mkdir(parents=True, exist_ok=True)
    sf.write(destino, EFEITOS[nome]().astype(np.float32), SR, subtype="PCM_16")
    return destino


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("nomes", nargs="*")
    p.add_argument("--listar", action="store_true")
    p.add_argument("--forcar", action="store_true")
    a = p.parse_args()
    if a.listar:
        for k in sorted(EFEITOS):
            print(k)
        return
    for nome in a.nomes:
        gerar(nome, a.forcar)


if __name__ == "__main__":
    main()
