"""Adaptador TTS local Kokoro ONNX (CPU, sem chave).
cfg: {"provedor": "kokoro", "voz": "pm_alex" | "pm_santa" | "pf_dora", "velocidade": 1.0, "idioma": "pt-br"}
"""

import sys

import soundfile as sf
from comum import RAIZ, ler_trabalhos

MODELO = RAIZ / "assets/modelos_tts/kokoro-v1.0.onnx"
VOZES = RAIZ / "assets/modelos_tts/voices-v1.0.bin"


def main() -> None:
    t = ler_trabalhos()
    if not MODELO.exists():
        sys.exit(f"modelo Kokoro ausente em {MODELO}")
    from kokoro_onnx import Kokoro

    kokoro = Kokoro(str(MODELO), str(VOZES))
    disponiveis = set(kokoro.get_voices())
    for fala in t["falas"]:
        cfg = t["vozes"].get(fala["quem"], {})
        voz = cfg.get("voz", "pm_alex")
        if voz not in disponiveis:
            sys.exit(f"voz kokoro '{voz}' inexistente. Sugestoes pt-BR: pf_dora, pm_alex, pm_santa")
        amostras, sr = kokoro.create(
            fala["texto"],
            voice=voz,
            speed=float(cfg.get("velocidade", 1.0)),
            lang=str(cfg.get("idioma", "pt-br")).lower(),
        )
        sf.write(fala["saida"], amostras, sr)


if __name__ == "__main__":
    main()
