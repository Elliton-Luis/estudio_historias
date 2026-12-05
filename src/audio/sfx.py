"""Biblioteca de efeitos sonoros procedurais (sintetizados, sem downloads).

Uso: python src/audio/sfx.py <nome> [<nome> ...] [--forcar]
Gera assets/sons/<nome>.wav se ainda nao existir.
Para usar um som real (ex.: CC0 do Freesound), basta salvar o .wav em
assets/sons/<nome>.wav: arquivos existentes nunca sao sobrescritos sem --forcar.

Para adicionar um efeito: escreva uma funcao que retorna um array numpy
e registre em EFEITOS.
"""

import argparse
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 44100
PASTA = Path(__file__).resolve().parents[2] / "assets/sons"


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


# ---------- efeitos ----------

def drone() -> np.ndarray:
    """Ambiente grave e dissonante, 20s, feito para tocar em loop."""
    t = tempo(21)
    lfo = 0.6 + 0.4 * np.sin(2 * np.pi * 0.05 * t)
    tons = (np.sin(2 * np.pi * 41.2 * t) + 0.7 * np.sin(2 * np.pi * 55 * t)
            + 0.5 * np.sin(2 * np.pi * 58.25 * t) + 0.25 * np.sin(2 * np.pi * 82.4 * t))
    marrom = filtro(np.cumsum(ruido(len(t), 1)), baixo=25, alto=280)
    return normalizar(loop(tons * lfo + 0.6 * normalizar(marrom)), 0.8)


def batimento() -> np.ndarray:
    t = tempo(4.0)
    x = np.zeros_like(t)
    for i, b in enumerate([0.0, 0.85, 1.65, 2.4, 3.1]):
        x += pulso(t, b, 48, 16) + 0.7 * pulso(t, b + 0.27, 44, 18)
    return normalizar(reverb(filtro(x, alto=160), dur=0.8, mistura=0.15))


def passos() -> np.ndarray:
    t = tempo(4.2)
    rng = np.random.default_rng(3)
    x = np.zeros_like(t)
    for i in range(6):
        ini = 0.15 + i * 0.62 + rng.uniform(-0.04, 0.04)
        amp = 1.0 if i % 2 == 0 else 0.8
        tau = t - ini
        env = np.where(tau >= 0, np.exp(-np.maximum(tau, 0) * 45), 0)
        estalo = filtro(ruido(len(t), 10 + i), baixo=120, alto=2200) * env
        x += amp * (normalizar(estalo) + 0.8 * pulso(t, ini, 70, 28))
    return normalizar(reverb(x, dur=1.4, mistura=0.4))


def impacto() -> np.ndarray:
    t = tempo(2.5)
    freq = 90 * np.exp(-t * 1.6) + 26
    boom = np.sin(np.cumsum(2 * np.pi * freq / SR)) * np.exp(-t * 1.4)
    estouro = filtro(ruido(len(t), 4), baixo=80, alto=3000) * np.exp(-t * 14)
    return normalizar(reverb(boom + 0.5 * estouro, dur=3.0, mistura=0.45))


def rangido() -> np.ndarray:
    """Porta rangendo: trem de impulsos irregular passando por ressonancias."""
    dur = 2.6
    t = tempo(dur)
    rng = np.random.default_rng(5)
    deriva = np.cumsum(rng.standard_normal(len(t))) / np.sqrt(SR) * 40
    taxa = np.clip(55 + 35 * np.sin(2 * np.pi * 0.45 * t) + deriva, 18, 160)
    fase = np.cumsum(taxa / SR)
    impulsos = np.diff(np.floor(fase), prepend=0) * (0.6 + 0.4 * rng.random(len(t)))
    tc = tempo(0.035)
    corpo = sum(np.sin(2 * np.pi * f * tc) * np.exp(-tc * 120) for f in (640, 1270, 2150))
    x = convolver(impulsos, corpo)[: len(t)]
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.6
    return normalizar(reverb(fades(x * env, 0.1, 0.3), dur=1.2, mistura=0.3))


def sussurro() -> np.ndarray:
    t = tempo(3.2)
    rng = np.random.default_rng(8)
    silabas = np.zeros_like(t)
    s = 0.2
    while s < 2.9:
        d = rng.uniform(0.12, 0.28)
        silabas += np.exp(-((t - s - d / 2) / (d / 2.5)) ** 2) * rng.uniform(0.5, 1)
        s += d + rng.uniform(0.02, 0.12)
    ar = filtro(ruido(len(t), 9), baixo=1200, alto=6500) + 0.5 * filtro(ruido(len(t), 11), baixo=600, alto=1800)
    return normalizar(reverb(ar * silabas, dur=2.0, mistura=0.4), 0.7)


def estatica() -> np.ndarray:
    t = tempo(1.6)
    rng = np.random.default_rng(12)
    porta = (filtro(rng.random(len(t)), alto=30) > 0.5).astype(float)
    x = filtro(ruido(len(t), 13), baixo=200, alto=8000) * (0.3 + 0.7 * porta)
    x += 0.3 * np.sin(2 * np.pi * 50 * t)
    return normalizar(fades(x, 0.01, 0.1), 0.6)


def tensao() -> np.ndarray:
    """Subida dissonante antes de um susto."""
    dur = 4.0
    t = tempo(dur)
    sobe = (t / dur) ** 2
    x = np.zeros_like(t)
    for base in (220, 233, 311, 330):
        f = base * (1 + 0.6 * sobe)
        x += np.sin(np.cumsum(2 * np.pi * f / SR))
    tremolo = 1 + 0.5 * np.sin(2 * np.pi * (4 + 14 * sobe) * t)
    ar = filtro(ruido(len(t), 14), baixo=2000, alto=9000) * sobe
    return normalizar(fades((x * tremolo * 0.25 + ar) * sobe, 0.2, 0.02), 0.8)


def loop(x: np.ndarray, cruz: float = 1.0) -> np.ndarray:
    """Funde o fim no inicio para o som tocar em loop sem emenda."""
    n = int(SR * cruz)
    r = np.linspace(0, 1, n)
    x = x.copy()
    x[:n] = x[:n] * r + x[-n:] * (1 - r)
    return x[:-n]


def vento() -> np.ndarray:
    """Vento uivando, 20s em loop."""
    t = tempo(21)
    rng = np.random.default_rng(20)
    rajada = filtro(rng.standard_normal(len(t)), alto=0.4)
    rajada = 0.4 + 0.6 * (rajada - rajada.min()) / (np.ptp(rajada) + 1e-9)
    base = filtro(ruido(len(t), 21), baixo=150, alto=900) * rajada
    # assobio: ruido em faixa estreita com frequencia variando
    assobio = np.zeros_like(t)
    for f0 in (420, 610):
        fc = f0 * (1 + 0.25 * np.sin(2 * np.pi * 0.06 * t + f0))
        assobio += np.sin(np.cumsum(2 * np.pi * fc / SR)) * filtro(ruido(len(t), f0), alto=8)
    return normalizar(loop(base + 0.15 * normalizar(assobio) * rajada), 0.7)


def chuva() -> np.ndarray:
    """Chuva constante, 20s em loop."""
    t = tempo(21)
    rng = np.random.default_rng(22)
    leito = filtro(ruido(len(t), 23), baixo=400, alto=9000) * 0.35
    gotas = np.zeros_like(t)
    for ini in rng.uniform(0, 21, 3500):
        i = int(ini * SR)
        n = min(300, len(t) - i)
        gotas[i:i + n] += rng.uniform(0.2, 1) * np.exp(-np.arange(n) / 40) * rng.standard_normal(n)
    return normalizar(loop(leito + filtro(gotas, baixo=1500, alto=10000)), 0.6)


def trovao() -> np.ndarray:
    t = tempo(6)
    estalo = filtro(ruido(len(t), 24), baixo=300, alto=6000) * np.exp(-t * 9)
    ronco = filtro(np.cumsum(ruido(len(t), 25)), baixo=20, alto=180)
    ronco = normalizar(ronco) * (np.exp(-t * 0.7) * (1 - np.exp(-t * 6)))
    return normalizar(reverb(0.5 * estalo + ronco, dur=3, mistura=0.4))


def porta_batendo() -> np.ndarray:
    t = tempo(2.5)
    pancada = pulso(t, 0.02, 85, 10) + 0.6 * pulso(t, 0.02, 160, 16)
    madeira = filtro(ruido(len(t), 26), baixo=200, alto=2500) * np.exp(-np.maximum(t - 0.02, 0) * 30) * (t > 0.02)
    trinco = filtro(ruido(len(t), 27), baixo=2500, alto=9000) * np.exp(-np.maximum(t - 0.09, 0) * 80) * (t > 0.09)
    return normalizar(reverb(pancada + 0.8 * madeira + 0.3 * trinco, dur=1.6, mistura=0.35))


def goteira() -> np.ndarray:
    """Gotas pingando num comodo vazio, 8s."""
    t = tempo(8)
    x = np.zeros_like(t)
    rng = np.random.default_rng(28)
    s = 0.3
    while s < 7.5:
        tau = t - s
        f = rng.uniform(900, 1500) * (1 + 0.8 * np.exp(-np.maximum(tau, 0) * 60))  # "plic" com pitch subindo
        x += np.where(tau >= 0, np.sin(2 * np.pi * f * tau) * np.exp(-np.maximum(tau, 0) * 35), 0)
        s += rng.uniform(0.9, 1.6)
    return normalizar(reverb(x, dur=2.2, mistura=0.5), 0.6)


def respiracao() -> np.ndarray:
    """Respiracao pesada e lenta bem perto, 6s."""
    t = tempo(6)
    ciclo = 2.0
    fase = (t % ciclo) / ciclo
    inspira = np.where(fase < 0.4, np.sin(np.pi * fase / 0.4), 0)
    expira = np.where(fase >= 0.45, np.sin(np.pi * (fase - 0.45) / 0.55), 0)
    ar_in = filtro(ruido(len(t), 29), baixo=900, alto=5000) * inspira ** 1.5
    ar_out = filtro(ruido(len(t), 30), baixo=250, alto=2200) * expira ** 1.2
    return normalizar(fades(0.6 * ar_in + ar_out, 0.2, 0.3), 0.7)


def arranhao() -> np.ndarray:
    """Unhas arranhando madeira, 3s."""
    t = tempo(3)
    rng = np.random.default_rng(31)
    taxa = 180 + 120 * np.sin(2 * np.pi * 0.7 * t) + 60 * filtro(rng.standard_normal(len(t)), alto=3) * 20
    fase = np.cumsum(np.clip(taxa, 50, 500) / SR)
    impulsos = np.diff(np.floor(fase), prepend=0) * rng.uniform(0.3, 1, len(t))
    tc = tempo(0.01)
    corpo = sum(np.sin(2 * np.pi * f * tc) * np.exp(-tc * 400) for f in (1800, 3100, 4700))
    x = convolver(impulsos, corpo)[: len(t)]
    env = np.clip(np.sin(np.pi * t / 3) * 1.4, 0, 1)
    return normalizar(reverb(x * env, dur=0.8, mistura=0.25), 0.7)


def zumbido_luz() -> np.ndarray:
    """Zumbido eletrico de lampada fluorescente, 10s em loop."""
    t = tempo(10)
    x = sum(np.sin(2 * np.pi * 60 * k * t) / k for k in (1, 2, 3, 5, 7))
    x += 0.15 * filtro(ruido(len(t), 32), baixo=3000, alto=8000)
    return normalizar(x, 0.5)


def relogio() -> np.ndarray:
    """Tique-taque de relogio antigo, 6s."""
    t = tempo(6)
    x = np.zeros_like(t)
    for i in range(12):
        f = 2600 if i % 2 == 0 else 2100
        x += pulso(t, 0.1 + i * 0.5, f, 220) + 0.5 * pulso(t, 0.1 + i * 0.5, 900, 150)
    return normalizar(reverb(x, dur=0.9, mistura=0.3), 0.6)


def sino() -> np.ndarray:
    """Badalada de sino distante, 7s."""
    t = tempo(7)
    parciais = [(110, 1, 0.5), (220, 0.6, 0.7), (263, 0.4, 0.9), (330, 0.35, 1.1), (440, 0.2, 1.4), (587, 0.12, 1.8)]
    x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * q) for f, a, q in parciais)
    return normalizar(reverb(filtro(x, alto=2500), dur=3.5, mistura=0.5), 0.7)


def batidas() -> np.ndarray:
    """Tres batidas lentas de nos dos dedos numa porta de madeira, ouvidas de dentro."""
    t = tempo(3.2)
    x = np.zeros_like(t)
    for i, ini in enumerate((0.1, 0.95, 1.8)):
        tau = t - ini
        ativo = tau >= 0
        env = np.where(ativo, np.exp(-np.maximum(tau, 0) * 38), 0)
        corpo = pulso(t, ini, 118, 30) + 0.7 * pulso(t, ini, 205, 40) + 0.35 * pulso(t, ini, 330, 55)
        estalo = filtro(ruido(len(t), 40 + i), baixo=300, alto=2400) * env
        x += (1.0 - 0.08 * i) * (corpo + 0.5 * normalizar(estalo))
    return normalizar(reverb(filtro(x, alto=3500), dur=1.1, mistura=0.28))


def fogo() -> np.ndarray:
    """Fogo crepitando, 12s em loop."""
    t = tempo(13)
    rng = np.random.default_rng(41)
    rugido = filtro(np.cumsum(ruido(len(t), 42)), baixo=40, alto=400)
    rugido = normalizar(rugido) * (0.7 + 0.3 * filtro(rng.standard_normal(len(t)), alto=1.5) * 30)
    estalos = np.zeros_like(t)
    for ini in rng.uniform(0, 13, 260):
        i = int(ini * SR)
        n = min(int(SR * 0.02), len(t) - i)
        estalos[i:i + n] += rng.uniform(0.2, 1) ** 2 * np.exp(-np.arange(n) / rng.uniform(20, 90)) * rng.standard_normal(n)
    return normalizar(loop(0.5 * rugido + filtro(estalos, baixo=800, alto=9000)), 0.7)


def interfone() -> np.ndarray:
    """Interfone antigo chamando: dois toques de zumbido."""
    t = tempo(3.0)
    x = np.zeros_like(t)
    for ini in (0.05, 1.3):
        dentro = (t >= ini) & (t < ini + 0.85)
        quad = np.sign(np.sin(2 * np.pi * 400 * t)) * 0.5 + np.sign(np.sin(2 * np.pi * 450 * t)) * 0.5
        x += np.where(dentro, quad, 0)
    return normalizar(filtro(x, baixo=300, alto=3000), 0.55)


def vibracao() -> np.ndarray:
    """Celular vibrando na madeira: dois pulsos zumbindo, 3s."""
    t = tempo(3.0)
    x = np.zeros_like(t)
    for ini in (0.05, 0.75, 1.6, 2.3):
        dentro = (t >= ini) & (t < ini + 0.42)
        motor = np.sign(np.sin(2 * np.pi * 172 * t)) * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * t))
        x += np.where(dentro, motor, 0)
    chocalho = filtro(ruido(len(t), 50), baixo=900, alto=4000) * (np.abs(x) > 0) * 0.35
    return normalizar(reverb(filtro(x, baixo=90, alto=1600) + chocalho, dur=0.5, mistura=0.15), 0.7)


def macaneta() -> np.ndarray:
    """Macaneta girando devagar: rangido metalico e o clique da lingueta, 3s."""
    t = tempo(3.0)
    rng = np.random.default_rng(51)
    taxa = np.clip(35 + 25 * np.sin(2 * np.pi * 0.3 * t) + np.cumsum(rng.standard_normal(len(t))) / np.sqrt(SR) * 30, 10, 90)
    impulsos = np.diff(np.floor(np.cumsum(taxa / SR)), prepend=0) * rng.uniform(0.4, 1, len(t)) * (t < 2.4)
    tc = tempo(0.02)
    corpo = sum(np.sin(2 * np.pi * f * tc) * np.exp(-tc * 300) for f in (2300, 3700, 5200))
    x = convolver(impulsos, corpo)[: len(t)]
    x += 1.4 * pulso(t, 2.45, 3100, 160) + 0.8 * pulso(t, 2.47, 1700, 120)  # clique
    return normalizar(reverb(x, dur=0.9, mistura=0.25), 0.7)


def celular_caindo() -> np.ndarray:
    """Celular caindo no chao de madeira: pancada e quiques, 1.8s."""
    t = tempo(1.8)
    x = np.zeros_like(t)
    for k, (ini, amp) in enumerate(((0.02, 1.0), (0.21, 0.45), (0.33, 0.25), (0.41, 0.12))):
        x += amp * (pulso(t, ini, 140, 40) + 0.8 * filtro(ruido(len(t), 60 + k), baixo=1500, alto=7000) * np.exp(-np.maximum(t - ini, 0) * 90) * (t >= ini))
    return normalizar(reverb(x, dur=0.8, mistura=0.25))


def ossos() -> np.ndarray:
    """Ossos estalando: estalos secos e irregulares, 2.5s."""
    t = tempo(2.5)
    rng = np.random.default_rng(52)
    x = np.zeros_like(t)
    s = 0.05
    while s < 2.1:
        n = rng.integers(2, 6)  # rajada de estalos
        for _ in range(n):
            i = int(s * SR)
            m = min(int(SR * 0.012), len(t) - i)
            x[i:i + m] += rng.uniform(0.5, 1) * rng.standard_normal(m) * np.exp(-np.arange(m) / rng.uniform(15, 60))
            s += rng.uniform(0.008, 0.03)
        s += rng.uniform(0.12, 0.4)
    x = filtro(x, baixo=500, alto=6000) + 0.5 * filtro(x, alto=400)
    return normalizar(reverb(x, dur=0.7, mistura=0.2))


def fita_vhs() -> np.ndarray:
    """Fita entrando no videocassete: empurrao, clunk mecanico e motor girando, 3.5s."""
    t = tempo(3.5)
    x = 0.5 * filtro(ruido(len(t), 70), baixo=300, alto=3000) * np.exp(-np.abs(t - 0.15) * 25)
    for ini, f in ((0.45, 120), (0.62, 180), (0.95, 90)):
        x += pulso(t, ini, f, 30) + 0.6 * filtro(ruido(len(t), int(ini * 100)), baixo=800, alto=5000) * np.exp(-np.maximum(t - ini, 0) * 60) * (t >= ini)
    motor = (np.sin(2 * np.pi * 58 * t) + 0.4 * np.sin(2 * np.pi * 116 * t)) * (t > 1.0) * np.minimum(1, np.maximum(t - 1.0, 0) * 3)
    chiado = filtro(ruido(len(t), 71), baixo=2000, alto=6000) * 0.15 * (t > 1.1)
    return normalizar(reverb(x + 0.35 * motor + chiado, dur=0.6, mistura=0.2), 0.75)


def tv_ligando() -> np.ndarray:
    """TV de tubo ligando: estalo de desmagnetizacao, zumbido grave e chiado agudo, 3s."""
    t = tempo(3.0)
    thump = pulso(t, 0.02, 60, 8) * 1.2 + filtro(ruido(len(t), 72), alto=400) * np.exp(-t * 10)
    zumbido = (np.sin(2 * np.pi * 60 * t) + 0.5 * np.sin(2 * np.pi * 120 * t)) * 0.25 * (t > 0.1)
    agudo = np.sin(2 * np.pi * 15700 * t) * 0.05 * (t > 0.15)
    chiado = filtro(ruido(len(t), 73), baixo=1500, alto=9000) * 0.3 * np.minimum(1, t * 2)
    return normalizar(fades(thump + zumbido + agudo + chiado, 0.005, 0.3), 0.75)


def whoosh() -> np.ndarray:
    """Passagem rapida de ar para transicao entre cenas, 1s."""
    t = tempo(1.0)
    env = np.exp(-((t - 0.38) / 0.16) ** 2)
    x = np.zeros_like(t)
    for k, (b, a) in enumerate(((300, 1500), (800, 3500), (1800, 7000))):
        x += filtro(ruido(len(t), 80 + k), baixo=b, alto=a) * np.exp(-((t - 0.3 - k * 0.05) / 0.15) ** 2)
    return normalizar(x * (0.3 + env), 0.8)


def riser() -> np.ndarray:
    """Subida de tensao que corta seco (antes de revelacao), 3s."""
    t = tempo(3.0)
    sobe = (t / 3.0) ** 2.2
    tom = sum(np.sin(np.cumsum(2 * np.pi * f * (1 + 1.5 * sobe) / SR)) for f in (110, 116.5, 220))
    ar = filtro(ruido(len(t), 81), baixo=1500, alto=10000)
    x = (0.35 * tom + ar * (0.2 + sobe)) * sobe
    return normalizar(fades(x, 0.05, 0.01), 0.85)


def sibilo() -> np.ndarray:
    """Chiado de serpente: ar sibilante com pulsos irregulares, 2.2s."""
    t = tempo(2.2)
    rng = np.random.default_rng(90)
    env = np.zeros_like(t)
    for ini in (0.05, 0.75, 1.4):
        d = rng.uniform(0.4, 0.6)
        env += np.clip(np.sin(np.pi * np.clip((t - ini) / d, 0, 1)), 0, 1) ** 0.7
    x = filtro(ruido(len(t), 91), baixo=3500, alto=11000) * env
    return normalizar(fades(x, 0.02, 0.1), 0.6)


def alerta_emergencia() -> np.ndarray:
    """Tres bipes de alerta de transmissao (dois tons dissonantes, aspero como TV antiga), 2.4s."""
    t = tempo(2.4)
    x = np.zeros_like(t)
    for ini in (0.0, 0.8, 1.6):
        on = ((t >= ini) & (t < ini + 0.55)).astype(float)
        on = filtro(on, alto=200)
        x += on * (np.sign(np.sin(2 * np.pi * 853 * t)) * 0.5 + np.sign(np.sin(2 * np.pi * 960 * t)) * 0.5)
    x = filtro(x, baixo=300, alto=4500)
    return normalizar(fades(x, 0.005, 0.05), 0.55)


def tom_teste() -> np.ndarray:
    """Tom de teste continuo de 1 kHz com leve chiado (fim de transmissao), 3s."""
    t = tempo(3.0)
    x = np.sin(2 * np.pi * 1000 * t) + 0.08 * filtro(ruido(len(t), 120), baixo=2000, alto=8000)
    return normalizar(fades(x, 0.01, 0.05), 0.45)


def distorcao_fita() -> np.ndarray:
    """Rajada de fita estragada: chiado, zumbido que oscila e estalos, 1.2s."""
    t = tempo(1.2)
    rng = np.random.default_rng(121)
    porta = (filtro(rng.random(len(t)), alto=20) > 0.45).astype(float)
    wow = np.sin(np.cumsum(2 * np.pi * (60 + 40 * np.sin(2 * np.pi * 3 * t)) / SR))
    x = filtro(ruido(len(t), 122), baixo=500, alto=7000) * (0.4 + 0.6 * porta) + 0.5 * wow * porta
    return normalizar(fades(x, 0.005, 0.1), 0.6)


def grito_metalico() -> np.ndarray:
    """Grito distorcido e metalico, estourado (clipping), 1.8s."""
    t = tempo(1.8)
    f = 520 + 380 * np.sin(2 * np.pi * 2.2 * t) + 200 * t
    voz = sum(np.sin(np.cumsum(2 * np.pi * f * k / SR)) / k for k in (1, 2, 3, 5))
    anel = np.sin(2 * np.pi * 73 * t)
    ar = filtro(ruido(len(t), 130), baixo=1500, alto=9000)
    x = (voz * anel + 0.6 * ar) * np.minimum(1, t * 12)
    x = np.clip(x * 4, -1, 1)  # estourado
    return normalizar(fades(x, 0.005, 0.02), 0.8)


def ruido_branco() -> np.ndarray:
    """Chiado alto de fim de fita (snow noise), 3s, termina seco."""
    t = tempo(3.0)
    x = filtro(ruido(len(t), 131), baixo=150, alto=11000) + 0.2 * np.sin(2 * np.pi * 60 * t)
    return normalizar(fades(x, 0.003, 0.003), 0.75)


def radio_ossos() -> np.ndarray:
    """Radio fora de sintonia grave misturado com estalos de ossos, 2.5s."""
    t = tempo(2.5)
    sint = np.sin(np.cumsum(2 * np.pi * (90 + 60 * np.sin(2 * np.pi * 0.7 * t)) / SR))
    chiado = filtro(ruido(len(t), 132), baixo=300, alto=3500) * (0.5 + 0.5 * np.sin(2 * np.pi * 5 * t))
    estalos = np.zeros_like(t)
    rng = np.random.default_rng(133)
    for ini in sorted(rng.uniform(0.3, 2.2, 7)):
        estalos += filtro(ruido(len(t), int(ini * 1000)), baixo=1200, alto=6000) * np.exp(-np.maximum(t - ini, 0) * 90) * (t >= ini)
    return normalizar(fades(0.6 * sint + 0.5 * chiado + 1.4 * estalos, 0.05, 0.2), 0.8)


def chiado_cctv() -> np.ndarray:
    """Chiado baixo e continuo de monitor de seguranca antigo (CRT/CCTV), 20s em loop."""
    t = tempo(21)
    hiss = filtro(ruido(len(t), 140), baixo=700, alto=7500) * 0.45
    hum = 0.25 * np.sin(2 * np.pi * 60 * t) + 0.14 * np.sin(2 * np.pi * 120 * t)
    linha = 0.04 * np.sin(2 * np.pi * 15625 * t)
    return normalizar(loop(hiss + hum + linha), 0.45)


def zumbido_falhando() -> np.ndarray:
    """Zumbido eletrico de lampada fluorescente piscando e falhando no fundo, 12s."""
    t = tempo(12)
    rng = np.random.default_rng(141)
    # envelopamento intermitente simulando reator falhando
    base = 0.55 + 0.45 * (filtro(rng.standard_normal(len(t)), alto=6) * 14)
    base = np.clip(base, 0.12, 1.0)
    zumb = sum(np.sin(2 * np.pi * 60 * k * t) / k for k in (1, 2, 3, 5, 7))
    reator = 0.18 * np.sin(2 * np.pi * 120 * t) + 0.12 * filtro(ruido(len(t), 142), baixo=2500, alto=8500)
    estalos = np.zeros_like(t)
    for ini in sorted(rng.uniform(0.4, 11.2, 18)):
        i = int(ini * SR)
        m = min(int(SR * 0.02), len(t) - i)
        estalos[i:i + m] += rng.uniform(0.4, 1.0) * rng.standard_normal(m) * np.exp(-np.arange(m) / 35)
    estalos = filtro(estalos, baixo=1200, alto=7000)
    return normalizar(fades((zumb + reator) * base + 0.7 * estalos, 0.05, 0.15), 0.6)


def hum_fita_corrompida() -> np.ndarray:
    """Rede elétrica instável entre 50 e 60 Hz, com harmônicos de cabeçote."""
    t = tempo(32)
    p = np.cumsum(2 * np.pi * (55 + 5 * np.sin(2 * np.pi * .57 * t)) / SR)
    return normalizar(fades((np.sin(p) + .24 * np.sin(2 * p)) * (.68 + .28 * np.cos(t * 3.7)), .08, .22), .68)


def pulso_tunel() -> np.ndarray:
    """Pulso de 35 Hz que cresce em um túnel fechado."""
    t = tempo(7)
    return normalizar(fades(np.sin(2 * np.pi * 35 * t) * (.51 + .47 * np.sin(t * 4.2)) * (t / 7) ** 1.15, .06, .35), .76)


def acorde_industrial() -> np.ndarray:
    """Acorde metálico, grave, dissonante e seco para o contato ocular."""
    t = tempo(.62)
    pancada = sum(np.sin(2 * np.pi * f * t) * g for f, g in [(47, 1), (54, .73), (99, .34), (157, .23), (767, .08)])
    return normalizar(fades(pancada * np.exp(-t * 8.5), .004, .06), .85)


def zumbido_agudo() -> np.ndarray:
    """Zumbido de lampada fluorescente ficando mais agudo e estridente, 14s."""
    t = tempo(14)
    sobe = t / 14.0
    f_agudo = 2150 + 520 * sobe + 18 * np.sin(2 * np.pi * 3.5 * t)
    apito = np.sin(np.cumsum(2 * np.pi * f_agudo / SR)) * (0.35 + 0.45 * sobe)
    reator = sum(np.sin(2 * np.pi * 120 * k * t) / (k * 1.4) for k in (1, 2, 3, 5)) * 0.6
    chiado = filtro(ruido(len(t), 143), baixo=2200, alto=9000) * 0.18
    return normalizar(fades(reator + apito + chiado, 0.15, 0.2), 0.62)


def arrastando() -> np.ndarray:
    """Som distante e abafado de algo pesado arrastando em piso frio de corredor, 8s."""
    t = tempo(8.0)
    x = np.zeros_like(t)
    # tres arrastos lentos e irregulares
    for k, (ini, dur, amp) in enumerate(((0.4, 2.0, 0.7), (3.0, 2.3, 0.9), (5.7, 1.8, 1.0))):
        tau = (t - ini) / dur
        env = np.where((tau >= 0) & (tau <= 1), np.sin(np.pi * np.clip(tau, 0, 1)) ** 0.8, 0.0)
        atrito = filtro(ruido(len(t), 150 + k), baixo=90, alto=680) * (0.7 + 0.3 * np.sin(2 * np.pi * 4.5 * t))
        grave = filtro(ruido(len(t), 160 + k), baixo=40, alto=180) * 0.8
        x += amp * env * (atrito + grave)
    return normalizar(reverb(filtro(x, baixo=50, alto=950), dur=2.4, mistura=0.55), 0.65)


def estalo_fita() -> np.ndarray:
    """Estalo seco de fita enroscando no cabecote CCTV com breve rasgo, 0.9s."""
    t = tempo(0.9)
    estalo = filtro(ruido(len(t), 170), baixo=800, alto=8000) * np.exp(-t * 85) * 1.4
    pancada = pulso(t, 0.005, 190, 55) + 0.7 * pulso(t, 0.04, 110, 40)
    rasgo = filtro(ruido(len(t), 171), baixo=400, alto=6000) * np.exp(-np.maximum(t - 0.05, 0) * 12) * (t >= 0.05) * 0.55
    wow = np.sin(np.cumsum(2 * np.pi * (85 - 45 * np.clip(t / 0.4, 0, 1)) / SR)) * np.exp(-t * 8) * 0.35
    return normalizar(fades(estalo + pancada + rasgo + wow, 0.002, 0.08), 0.85)


def respiracao_mecanica() -> np.ndarray:
    """Respiracao pesada e quase mecanica (fole metalico abafado), 8s."""
    t = tempo(8.0)
    ciclo = 2.4
    fase = (t % ciclo) / ciclo
    inspira = np.where(fase < 0.38, np.sin(np.pi * fase / 0.38), 0.0)
    expira = np.where((fase >= 0.44) & (fase < 0.92), np.sin(np.pi * (fase - 0.44) / 0.48), 0.0)
    ar_in = filtro(ruido(len(t), 180), baixo=700, alto=4200) * (inspira ** 1.4)
    ar_out = filtro(ruido(len(t), 181), baixo=180, alto=1600) * (expira ** 1.2)
    # ressonancia mecanica/valvula
    valvula = (np.sin(2 * np.pi * 135 * t) * 0.35 + np.sin(2 * np.pi * 278 * t) * 0.2) * (0.4 * inspira + 0.7 * expira)
    cliques = np.zeros_like(t)
    for k in range(4):
        cliques += pulso(t, k * ciclo + 0.02, 620, 90) * 0.4 + pulso(t, k * ciclo + 0.44 * ciclo, 420, 80) * 0.5
    x = 0.75 * ar_in + 1.0 * ar_out + 0.32 * valvula + cliques
    return normalizar(reverb(fades(x, 0.2, 0.3), dur=1.4, mistura=0.35), 0.7)


def ruido_crescente() -> np.ndarray:
    """Ruido branco ensurdecedor (estatica pura) subindo de volume por 3s e cortando seco."""
    t = tempo(3.0)
    sobe = 0.12 + 0.88 * ((t / 3.0) ** 2.1)
    est = filtro(ruido(len(t), 190), baixo=120, alto=13000)
    dist = np.tanh(est * (1.2 + 2.5 * sobe))
    hum = 0.18 * np.sin(2 * np.pi * 60 * t) + 0.12 * np.sin(2 * np.pi * 120 * t)
    x = (dist + hum) * sobe
    return normalizar(fades(x, 0.02, 0.002), 0.92)


def campo_magnetico() -> np.ndarray:
    """Zumbido eletromagnetico profundo e pulsante de bobinas de contencao, 14s em loop."""
    t = tempo(15)
    pulso_lfo = 0.72 + 0.28 * np.sin(2 * np.pi * 0.4 * t)
    hum = (
        0.9 * np.sin(2 * np.pi * 72 * t)
        + 0.45 * np.sin(2 * np.pi * 144 * t)
        + 0.2 * np.sin(2 * np.pi * 216 * t)
        + 0.08 * np.sin(2 * np.pi * 432 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 1.2 * t))
    )
    ar = filtro(ruido(len(t), 195), baixo=300, alto=1800) * 0.08
    return normalizar(loop(hum * pulso_lfo + ar), 0.55)


def desligar_energia() -> np.ndarray:
    """Disjuntor pesado desligando e geradores/campo magnetico morrendo ate o silencio, 3.2s."""
    t = tempo(3.2)
    clique = pulso(t, 0.04, 240, 45) * 1.1 + filtro(ruido(len(t), 196), baixo=500, alto=4500) * np.exp(-np.maximum(t - 0.04, 0) * 70) * (t >= 0.04)
    # pitch descendo como bobinas desligando
    queda = np.exp(-np.maximum(t - 0.08, 0) * 1.15)
    f = 180 * queda + 22
    motor = (np.sin(np.cumsum(2 * np.pi * f / SR)) + 0.45 * np.sin(np.cumsum(2 * np.pi * f * 2 / SR))) * queda * (t >= 0.08)
    sopro = filtro(ruido(len(t), 197), baixo=120, alto=1400) * np.exp(-np.maximum(t - 0.1, 0) * 1.8) * (t >= 0.1) * 0.35
    return normalizar(reverb(fades(clique + 0.8 * motor + sopro, 0.004, 0.25), dur=1.2, mistura=0.25), 0.8)


def presenca_outro_mundo() -> np.ndarray:
    """Nota sub-grave gelada e dissonante de suspense (presenca de outro plano), 5s."""
    t = tempo(5.0)
    env = np.sin(np.pi * np.clip(t / 5.0, 0, 1)) ** 0.7
    sub = np.sin(2 * np.pi * 46 * t) + 0.7 * np.sin(2 * np.pi * 49.5 * t) + 0.4 * np.sin(2 * np.pi * 92 * t)
    etereo = (
        np.sin(2 * np.pi * 587 * t + 0.6 * np.sin(2 * np.pi * 0.7 * t)) * 0.14
        + np.sin(2 * np.pi * 622 * t) * 0.12
    )
    vento_frio = filtro(ruido(len(t), 198), baixo=220, alto=1600) * 0.18
    return normalizar(reverb(fades((sub * 0.6 + etereo + vento_frio) * env, 0.3, 0.6), dur=2.2, mistura=0.45), 0.62)


def alma_livre() -> np.ndarray:
    """Brilho etereo suave ascendente quando a alma escapa em paz, 3.6s."""
    t = tempo(3.6)
    env = np.sin(np.pi * np.clip(t / 3.6, 0, 1)) ** 0.8
    # acorde aberto luminoso (La menor 9 / quinta pura) subindo suavemente
    notas = sum(np.sin(2 * np.pi * f * (1 + 0.015 * t) * t) / (i + 1) for i, f in enumerate((220, 330, 440, 493.88, 659.25)))
    brisa = filtro(ruido(len(t), 199), baixo=900, alto=5500) * 0.12 * env
    return normalizar(reverb(fades(notas * env * 0.55 + brisa, 0.2, 0.6), dur=2.0, mistura=0.5), 0.6)


def click_projetor() -> np.ndarray:
    """Click mecanico seco de projetor de slides mudando de tela, 0.6s."""
    t = tempo(0.6)
    c1 = pulso(t, 0.01, 1450, 140) * 0.9 + filtro(ruido(len(t), 201), baixo=900, alto=7500) * np.exp(-np.maximum(t - 0.01, 0) * 120) * (t >= 0.01)
    c2 = pulso(t, 0.09, 620, 85) * 0.8 + filtro(ruido(len(t), 202), baixo=400, alto=4200) * np.exp(-np.maximum(t - 0.09, 0) * 65) * (t >= 0.09)
    trilho = filtro(ruido(len(t), 203), baixo=250, alto=1800) * np.exp(-np.maximum(t - 0.03, 0) * 28) * (t >= 0.03) * 0.35
    return normalizar(fades(c1 + 0.85 * c2 + trilho, 0.002, 0.04), 0.78)


def zumbido_fita() -> np.ndarray:
    """Zumbido sutil e continuo de fita magnetica de treinamento (1989), 20s em loop."""
    t = tempo(21)
    hiss = filtro(ruido(len(t), 204), baixo=600, alto=6800) * 0.35
    hum = 0.22 * np.sin(2 * np.pi * 60 * t) + 0.11 * np.sin(2 * np.pi * 120 * t)
    capstan = 0.06 * np.sin(2 * np.pi * 180 * t) * (0.85 + 0.15 * np.sin(2 * np.pi * 0.6 * t))
    return normalizar(loop(hiss + hum + capstan), 0.42)


def click_telefone() -> np.ndarray:
    """Click seco de telefone analogo desligando no gancho, 0.6s."""
    t = tempo(0.6)
    gancho = pulso(t, 0.015, 2200, 180) * 1.1 + pulso(t, 0.02, 480, 90) * 0.8
    estalo = filtro(ruido(len(t), 205), baixo=1100, alto=8500) * np.exp(-np.maximum(t - 0.015, 0) * 140) * (t >= 0.015)
    return normalizar(fades(gancho + 0.9 * estalo, 0.001, 0.03), 0.85)


def estatica_sobe_2s() -> np.ndarray:
    """Estatica de fita subindo de volume por 2 segundos e cortando seco para silencio total."""
    t = tempo(2.0)
    sobe = 0.15 + 0.85 * ((t / 2.0) ** 1.9)
    est = filtro(ruido(len(t), 206), baixo=180, alto=10500)
    hum = 0.15 * np.sin(2 * np.pi * 60 * t)
    return normalizar(fades((est + hum) * sobe, 0.02, 0.002), 0.82)


def ventilacao_hospital() -> np.ndarray:
    """Chiado constante e grave de ventilacao hospitalar + fita U-Matic rodando, 20s em loop."""
    t = tempo(21)
    ar = filtro(ruido(len(t), 210), baixo=140, alto=1600) * 0.55
    exaustor = 0.25 * np.sin(2 * np.pi * 58 * t) + 0.14 * np.sin(2 * np.pi * 116 * t)
    fita = filtro(ruido(len(t), 211), baixo=2400, alto=7500) * 0.14
    return normalizar(loop(ar + exaustor + fita), 0.45)


def bisturi_bandeja() -> np.ndarray:
    """Estalos metalicos de bisturi e pinca em bandeja cirurgica de inox, 3.2s."""
    t = tempo(3.2)
    x = np.zeros_like(t)
    for ini, base in ((0.25, 2950), (1.35, 3420), (2.25, 2680)):
        for k, a in ((1.0, 1.0), (1.47, 0.7), (2.13, 0.45), (3.08, 0.25)):
            x += a * pulso(t, ini, base * k, 18 + k * 14)
        estalo = filtro(ruido(len(t), int(ini * 1000)), baixo=2500, alto=10000) * np.exp(-np.maximum(t - ini, 0) * 140) * (t >= ini)
        x += 0.45 * estalo
    return normalizar(reverb(fades(x, 0.004, 0.15), dur=1.1, mistura=0.32), 0.7)


def viscoso_umido() -> np.ndarray:
    """Som organico umido e viscoso (tecido molhado e pinca mexendo na cavidade), 5.5s."""
    t = tempo(5.5)
    rng = np.random.default_rng(215)
    # bolhas e estalos molhados desacelerados (banda media-grave com modulacao irregular)
    x = np.zeros_like(t)
    s = 0.2
    while s < 5.0:
        d = rng.uniform(0.18, 0.48)
        tau = (t - s) / d
        env = np.where((tau >= 0) & (tau <= 1), np.sin(np.pi * np.clip(tau, 0, 1)) ** 1.4, 0.0)
        f_sub = rng.uniform(220, 620) * (1 + 0.65 * np.sin(np.pi * np.clip(tau, 0, 1)))
        bolha = np.sin(np.cumsum(2 * np.pi * f_sub / SR)) * env * 0.45
        molhado = filtro(ruido(len(t), int(s * 1000)), baixo=350, alto=2400) * env
        x += rng.uniform(0.5, 1.0) * (bolha + 0.9 * molhado)
        s += rng.uniform(0.22, 0.65)
    # leve toque metalico da pinca no meio
    x += 0.35 * pulso(t, 1.8, 3150, 26) + 0.25 * pulso(t, 3.6, 2890, 24)
    return normalizar(reverb(fades(x, 0.08, 0.25), dur=0.9, mistura=0.28), 0.72)


def corpo_caindo_ossos() -> np.ndarray:
    """Corpo pesado caindo no chao molhado seguido de estalos secos de ossos se reajustando, 3.4s."""
    t = tempo(3.4)
    rng = np.random.default_rng(220)
    # pancada pesada e umida em 0.12s
    thud = pulso(t, 0.12, 68, 9) * 1.4 + pulso(t, 0.13, 125, 16) * 0.8
    respingo = filtro(ruido(len(t), 221), baixo=200, alto=3200) * np.exp(-np.maximum(t - 0.12, 0) * 14) * (t >= 0.12)
    # estalos de ossos molhados (tipo talos quebrando desacelerados) entre 0.75s e 3.0s
    estalos = np.zeros_like(t)
    s = 0.78
    while s < 2.95:
        for _ in range(int(rng.integers(2, 5))):
            i = int(s * SR)
            m = min(int(SR * 0.022), len(t) - i)
            if m > 0:
                estalos[i:i + m] += rng.uniform(0.6, 1.0) * rng.standard_normal(m) * np.exp(-np.arange(m) / rng.uniform(35, 120))
            s += rng.uniform(0.018, 0.055)
        s += rng.uniform(0.18, 0.42)
    estalos = filtro(estalos, baixo=380, alto=4800) + 0.6 * filtro(estalos, baixo=90, alto=380)
    return normalizar(reverb(fades(thud + 0.75 * respingo + 1.3 * estalos, 0.005, 0.18), dur=1.2, mistura=0.3), 0.85)


def carne_rasgando() -> np.ndarray:
    """Som umido e brutal de tecido fibroso rasgando, 2.6s."""
    t = tempo(2.6)
    rng = np.random.default_rng(225)
    taxa = np.clip(95 + 65 * np.sin(2 * np.pi * 1.1 * t), 40, 220)
    impulsos = np.diff(np.floor(np.cumsum(taxa / SR)), prepend=0) * rng.uniform(0.3, 1.0, len(t))
    rasgo = filtro(impulsos, baixo=250, alto=3800) * 1.4
    umido = filtro(ruido(len(t), 226), baixo=180, alto=2200) * (0.4 + 0.6 * np.sin(np.pi * np.clip(t / 2.4, 0, 1)))
    env = np.clip(np.sin(np.pi * np.clip(t / 2.5, 0, 1)) * 1.3, 0, 1)
    return normalizar(reverb(fades((rasgo + 0.75 * umido) * env, 0.02, 0.12), dur=0.9, mistura=0.25), 0.8)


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


def interruptor_luminaria() -> np.ndarray:
    """Click seco e metalico de interruptor de luminaria articulada de mesa, 0.6s."""
    t = tempo(0.6)
    click = pulso(t, 0.02, 1850, 140) * 1.2 + pulso(t, 0.035, 520, 90) * 0.9
    mola = filtro(ruido(len(t), 301), baixo=1200, alto=8000) * np.exp(-np.maximum(t - 0.02, 0) * 160) * (t >= 0.02)
    return normalizar(fades(click + mola, 0.001, 0.05), 0.85)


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


def talher_cozinha() -> np.ndarray:
    """Som metalico seco de talher caindo e quicando no piso de ceramica, 1.0s."""
    t = tempo(1.0)
    x = np.zeros_like(t)
    for t0, amp, f1, f2 in [(0.02, 1.0, 3200, 4800), (0.11, 0.55, 3400, 5100), (0.22, 0.3, 3600, 5300)]:
        tau = t - t0
        c = np.where(tau >= 0, (np.sin(2 * np.pi * f1 * tau) + 0.7 * np.sin(2 * np.pi * f2 * tau)) * np.exp(-tau * 45), 0)
        piso = filtro(ruido(len(t), int(t0 * 1000) + 1), baixo=800, alto=7000) * np.where(tau >= 0, np.exp(-tau * 120), 0)
        x += amp * (c * 0.85 + piso * 0.4)
    return normalizar(fades(x, 0.001, 0.05), 0.8)


def copo_pia() -> np.ndarray:
    """Copo de vidro tombando com choque oco e rolando na pia de inox, 1.5s."""
    t = tempo(1.5)
    tau1 = t - 0.03
    batida = np.where(tau1 >= 0, (np.sin(2 * np.pi * 1420 * tau1) + 0.6 * np.sin(2 * np.pi * 880 * tau1)) * np.exp(-tau1 * 28), 0)
    inox = filtro(ruido(len(t), 305), baixo=600, alto=3500) * np.where(tau1 >= 0, np.exp(-tau1 * 35), 0)
    rolar = filtro(ruido(len(t), 306), baixo=450, alto=2800) * np.where((t >= 0.25) & (t < 1.3), np.sin(np.pi * (t - 0.25) / 1.05) * (0.7 + 0.3 * np.sin(2 * np.pi * 14 * t)), 0)
    return normalizar(fades(batida * 0.8 + inox * 0.45 + rolar * 0.6, 0.005, 0.08), 0.78)


def estilhaco_vidro() -> np.ndarray:
    """Barulho ensurdecedor de vidro quebrando e estilhacando violentamente, 2.0s."""
    t = tempo(2.0)
    crash = filtro(ruido(len(t), 310), baixo=1200, alto=11000) * np.exp(-t * 14)
    shards = np.zeros_like(t)
    rng = np.random.default_rng(311)
    for _ in range(25):
        t_hit = rng.uniform(0.04, 0.75)
        f_res = rng.uniform(2800, 6500)
        tau_s = t - t_hit
        shards += np.where(tau_s >= 0, np.sin(2 * np.pi * f_res * tau_s) * np.exp(-tau_s * rng.uniform(60, 140)), 0)
    return normalizar(reverb(fades(crash * 1.0 + shards * 0.7, 0.002, 0.1), dur=1.2, mistura=0.25), 0.88)


def suspiro_panico() -> np.ndarray:
    """Suspiro curto e involuntario de susto/panico sob respiracao pesada, 0.9s."""
    t = tempo(0.9)
    env = np.where(t < 0.35, np.maximum(np.sin(np.pi * np.clip(t / 0.35, 0, 1)), 0) ** 1.5, np.exp(-(t - 0.35) * 8) * (1 + 0.2 * np.sin(2 * np.pi * 16 * t)))
    ar = filtro(ruido(len(t), 320), baixo=300, alto=2200)
    return normalizar(fades(ar * env, 0.02, 0.08), 0.75)


def caixinha_desafinada() -> np.ndarray:
    """Melodia infantil abafada (low-pass) de caixinha de musica antiga com notas desafinadas, ~25s."""
    dur = 24.0
    t = tempo(dur)
    x = np.zeros_like(t)
    notas = [
        (0.3, 523.25), (1.0, 523.25), (1.7, 783.99), (2.4, 783.99),
        (3.15, 880.00 * 0.96), (3.85, 880.00), (4.6, 783.99),
        (5.8, 698.46), (6.5, 698.46), (7.25, 659.25 * 1.03), (7.95, 659.25),
        (8.7, 587.33), (9.45, 587.33), (10.2, 523.25),
        (11.6, 523.25), (12.3, 523.25), (13.0, 783.99), (13.75, 783.99 * 0.94),
        (14.5, 880.00), (15.2, 880.00), (16.0, 783.99),
        (17.2, 698.46), (17.9, 698.46), (18.65, 659.25), (19.35, 659.25 * 0.95),
        (20.1, 587.33), (20.9, 587.33), (21.7, 523.25),
    ]
    for t0, freq in notas:
        i0 = int(t0 * SR)
        i1 = min(len(t), i0 + int(1.4 * SR))
        tau = np.arange(i1 - i0) / SR
        nota = (np.sin(2 * np.pi * freq * tau) + 0.35 * np.sin(2 * np.pi * freq * 2.01 * tau)) * np.exp(-tau * 2.6)
        x[i0:i1] += nota
    abafada = filtro(reverb(x, dur=1.2, mistura=0.45), baixo=140, alto=950)
    return normalizar(fades(abafada, 0.2, 0.2), 0.72)


def bocas_respiracao() -> np.ndarray:
    """Som organico multiplo de dezenas de bocas puxando o ar juntas (sem grito), ~2.2s."""
    t = tempo(1.5)
    rng = np.random.default_rng(404)
    bocas = np.zeros_like(t)
    for k in range(18):
        t_start = rng.uniform(0.02, 0.25)
        d_in = rng.uniform(0.45, 0.85)
        tau = t - t_start
        env = np.where((tau >= 0) & (tau < d_in), np.sin(np.pi * np.clip(tau / d_in, 0, 1)) ** 1.3, 0)
        ar = filtro(ruido(len(t), 500 + k), baixo=rng.uniform(220, 480), alto=rng.uniform(1400, 3200))
        bocas += ar * env
    return normalizar(reverb(fades(bocas, 0.02, 0.15), dur=0.7, mistura=0.2), 0.85)


def calibracao_smpte() -> np.ndarray:
    """Bipe de calibracao de audio de 1 kHz com chiado de fita por baixo para barras SMPTE, 2.0s."""
    t = tempo(2.0)
    tom = np.sin(2 * np.pi * 1000.0 * t) * 0.72
    hiss = filtro(ruido(len(t), 610), baixo=500, alto=5500) * 0.08
    return normalizar(fades(tom + hiss, 0.015, 0.02), 0.65)


def bipe_maquina() -> np.ndarray:
    """Clique/bipe seco e grave de computador/CG antigo na entrada de bloco de texto, 0.6s."""
    t = tempo(0.6)
    b = pulso(t, 0.01, 440, 65) * 0.9 + pulso(t, 0.01, 880, 95) * 0.4
    est = filtro(ruido(len(t), 620), baixo=900, alto=5000) * np.exp(-np.maximum(t - 0.01, 0) * 140) * (t >= 0.01)
    return normalizar(fades(b + 0.5 * est, 0.002, 0.03), 0.78)


def bipe_duplo() -> np.ndarray:
    """Dois bipes curtos e graves sinalizando entrada de gravacao anexa, 0.8s."""
    t = tempo(0.8)
    b1 = np.where((t >= 0.02) & (t < 0.14), np.sin(2 * np.pi * 520 * t), 0)
    b2 = np.where((t >= 0.24) & (t < 0.36), np.sin(2 * np.pi * 520 * t), 0)
    return normalizar(fades(b1 + b2, 0.005, 0.02), 0.75)


def bipe_encerramento() -> np.ndarray:
    """Bipe unico grave de encerramento de secao em fita governamental, 0.9s."""
    t = tempo(0.9)
    b = np.where((t >= 0.02) & (t < 0.55), np.sin(2 * np.pi * 380 * t), 0)
    return normalizar(fades(b, 0.005, 0.04), 0.72)


def chave_fechadura() -> np.ndarray:
    """Som metalico nitido de chave girando e lingueta da fechadura destravando, 0.8s."""
    t = tempo(0.8)
    g1 = pulso(t, 0.04, 2400, 120) * 0.9 + filtro(ruido(len(t), 630), baixo=1400, alto=7500) * np.exp(-np.maximum(t - 0.04, 0) * 95) * (t >= 0.04)
    lingueta = pulso(t, 0.28, 1650, 90) * 1.1 + pulso(t, 0.29, 620, 70) * 0.8
    return normalizar(fades(g1 * 0.7 + lingueta, 0.002, 0.04), 0.82)


def succao_ocular() -> np.ndarray:
    """Som seco e umido de succao/impacto de ar da invasao ocular sem grito humano, 1.0s."""
    t = tempo(1.0)
    # varredura rapida descendente + succao umida
    freq = 650 * np.exp(-t * 8.5) + 55
    thud = np.sin(np.cumsum(2 * np.pi * freq / SR)) * np.exp(-t * 6.5)
    succao = filtro(ruido(len(t), 640), baixo=400, alto=3400) * np.where(t < 0.22, np.sin(np.pi * np.clip(t / 0.22, 0, 1)), np.exp(-(t - 0.22) * 14))
    umido = filtro(ruido(len(t), 641), baixo=900, alto=4800) * np.exp(-np.maximum(t - 0.04, 0) * 24) * (t >= 0.04)
    return normalizar(fades(thud * 0.8 + succao * 0.9 + umido * 0.7, 0.002, 0.05), 0.88)


def mandibula_crescendo() -> np.ndarray:
    """Estalos umidos de cartilagem e ossos da mandibula deslocando em crescendo, 3.0s."""
    t = tempo(3.0)
    rng = np.random.default_rng(650)
    x = np.zeros_like(t)
    cresc = 0.2 + 0.8 * ((t / 3.0) ** 1.6)
    for t0 in np.linspace(0.15, 2.75, 16):
        t_j = t0 + rng.uniform(-0.04, 0.04)
        tau = t - t_j
        f_pop = rng.uniform(550, 1450)
        estalo = np.where((tau >= 0) & (tau < 0.09), np.sin(2 * np.pi * f_pop * tau) * np.exp(-tau * 75), 0)
        umido = filtro(ruido(len(t), int(t_j * 1000) % 9000), baixo=600, alto=3800) * np.where((tau >= 0) & (tau < 0.12), np.exp(-tau * 45), 0)
        x += (estalo * 0.9 + umido * 0.7) * (0.3 + 0.7 * (t_j / 2.8))
    arrasto = filtro(ruido(len(t), 651), baixo=180, alto=1200) * cresc * 0.45
    return normalizar(reverb(fades(x + arrasto, 0.02, 0.08), dur=0.8, mistura=0.22), 0.86)


def nevoeiro_32hz() -> np.ndarray:
    """Sirene distante de 32 Hz, com harmônicos audíveis em caixas pequenas."""
    t = tempo(24)
    pulso = 0.76 + 0.22 * np.sin(t * 1.4)
    x = sum(g * np.sin(2 * np.pi * f * t + .25 * np.sin(t)) for f, g in [(32, 1), (64, .37), (96, .15)])
    return normalizar(fades(x * pulso, .9, .8), .65)


def aviso_porta_carro() -> np.ndarray:
    """Aviso discreto de porta aberta, repetido dentro da cabine."""
    t = tempo(6)
    return normalizar(sum(pulso(t, a, 842, 15) + .25 * pulso(t, a, 1684, 28) for a in np.arange(.12, 6, .69)), .65)


EFEITOS = {
    "nevoeiro_32hz": nevoeiro_32hz,
    "aviso_porta_carro": aviso_porta_carro,
    "hum_fita_corrompida": hum_fita_corrompida,
    "pulso_tunel": pulso_tunel,
    "acorde_industrial": acorde_industrial,
    "mandibula_crescendo": mandibula_crescendo,
    "succao_ocular": succao_ocular,
    "bipe_maquina": bipe_maquina,
    "bipe_duplo": bipe_duplo,
    "bipe_encerramento": bipe_encerramento,
    "chave_fechadura": chave_fechadura,
    "calibracao_smpte": calibracao_smpte,
    "caixinha_desafinada": caixinha_desafinada,
    "bocas_respiracao": bocas_respiracao,
    "interruptor_luminaria": interruptor_luminaria,
    "caneta_papel": caneta_papel,
    "talher_cozinha": talher_cozinha,
    "copo_pia": copo_pia,
    "estilhaco_vidro": estilhaco_vidro,
    "suspiro_panico": suspiro_panico,
    "teclado": teclado,
    "ventilacao_hospital": ventilacao_hospital,
    "bisturi_bandeja": bisturi_bandeja,
    "viscoso_umido": viscoso_umido,
    "corpo_caindo_ossos": corpo_caindo_ossos,
    "carne_rasgando": carne_rasgando,
    "click_projetor": click_projetor,
    "zumbido_fita": zumbido_fita,
    "click_telefone": click_telefone,
    "estatica_sobe_2s": estatica_sobe_2s,
    "campo_magnetico": campo_magnetico,
    "desligar_energia": desligar_energia,
    "presenca_outro_mundo": presenca_outro_mundo,
    "alma_livre": alma_livre,
    "chiado_cctv": chiado_cctv,
    "zumbido_falhando": zumbido_falhando,
    "zumbido_agudo": zumbido_agudo,
    "arrastando": arrastando,
    "estalo_fita": estalo_fita,
    "respiracao_mecanica": respiracao_mecanica,
    "ruido_crescente": ruido_crescente,
    "grito_metalico": grito_metalico,
    "ruido_branco": ruido_branco,
    "radio_ossos": radio_ossos,
    "alerta_emergencia": alerta_emergencia,
    "tom_teste": tom_teste,
    "distorcao_fita": distorcao_fita,
    "sibilo": sibilo,
    "whoosh": whoosh,
    "riser": riser,
    "fita_vhs": fita_vhs,
    "tv_ligando": tv_ligando,
    "vibracao": vibracao,
    "macaneta": macaneta,
    "celular_caindo": celular_caindo,
    "ossos": ossos,
    "batidas": batidas,
    "fogo": fogo,
    "interfone": interfone,
    "vento": vento,
    "chuva": chuva,
    "trovao": trovao,
    "porta_batendo": porta_batendo,
    "goteira": goteira,
    "respiracao": respiracao,
    "arranhao": arranhao,
    "zumbido_luz": zumbido_luz,
    "relogio": relogio,
    "sino": sino,
    "drone": drone,
    "batimento": batimento,
    "passos": passos,
    "impacto": impacto,
    "rangido": rangido,
    "sussurro": sussurro,
    "estatica": estatica,
    "tensao": tensao,
}


def gerar(nome: str, forcar: bool = False) -> Path:
    destino = PASTA / f"{nome}.wav"
    if destino.exists() and not forcar:
        return destino
    if nome not in EFEITOS:
        sys.exit(f"som '{nome}' nao existe em assets/sons/ nem em EFEITOS ({', '.join(EFEITOS)})")
    PASTA.mkdir(parents=True, exist_ok=True)
    sf.write(destino, EFEITOS[nome]().astype(np.float32), SR, subtype="PCM_16")
    print(f"  som {nome}: gerado")
    return destino


def main():
    p = argparse.ArgumentParser()
    p.add_argument("nomes", nargs="+")
    p.add_argument("--forcar", action="store_true")
    a = p.parse_args()
    for nome in a.nomes:
        gerar(nome, a.forcar)


if __name__ == "__main__":
    main()
