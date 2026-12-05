"""Motor Kokoro: local, rapido, roda na CPU.
cfg: {"motor": "kokoro", "voz": "pm_alex" | "pm_santa" | "pf_dora", "velocidade": 1.0}
"""

import sys

import soundfile as sf
from comum import RAIZ, ler_trabalhos

MODELO = RAIZ / "assets/modelos_tts/kokoro-v1.0.onnx"
VOZES = RAIZ / "assets/modelos_tts/voices-v1.0.bin"


def main():
    t = ler_trabalhos()
    if not MODELO.exists():
        sys.exit(f"modelo Kokoro ausente em {MODELO} (ver README)")
    from kokoro_onnx import Kokoro

    kokoro = Kokoro(str(MODELO), str(VOZES))
    for fala in t["falas"]:
        cfg = t["vozes"][fala["quem"]]
        voz = cfg.get("voz", "pm_alex")
        if voz not in kokoro.get_voices():
            sys.exit(f"voz kokoro '{voz}' nao existe. pt-BR: pf_dora, pm_alex, pm_santa")
        amostras, sr = kokoro.create(fala["texto"], voice=voz, speed=cfg.get("velocidade", 1.0), lang=cfg.get("idioma", "pt-br").lower())
        sf.write(fala["saida"], amostras, sr)


if __name__ == "__main__":
    main()
