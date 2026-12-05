"""Motor Magpie TTS (NVIDIA Build, API na nuvem).
cfg: {"motor": "magpie", "voz": "Magpie-Multilingual.PT-BR.Diego"}
Vozes pt-BR: Diego, Louise, Isabela (prefixo Magpie-Multilingual.PT-BR.)

Requer NVIDIA_API_KEY no ambiente ou em .env na raiz do projeto.
NVIDIA_TTS_FUNCTION_ID pode ser ajustado se a NVIDIA mudar o id
(ver aba "API" em build.nvidia.com/nvidia/magpie-tts-multilingual).
"""

import os
import time
import sys

import numpy as np
import soundfile as sf
from comum import carregar_env, ler_trabalhos

SERVIDOR = "grpc.nvcf.nvidia.com:443"
FUNCTION_ID_PADRAO = "877104f7-e885-42b9-8de8-f6e4c6303969"
SR = 44100


def main():
    t = ler_trabalhos()
    carregar_env()
    chave = os.environ.get("NVIDIA_API_KEY")
    if not chave:
        sys.exit("NVIDIA_API_KEY nao definida (coloque em .env na raiz do projeto)")

    import riva.client

    auth = riva.client.Auth(
        None,
        use_ssl=True,
        uri=SERVIDOR,
        metadata_args=[
            ["function-id", os.environ.get("NVIDIA_TTS_FUNCTION_ID", FUNCTION_ID_PADRAO)],
            ["authorization", f"Bearer {chave}"],
        ],
    )
    tts = riva.client.SpeechSynthesisService(auth)

    def sintetizar(fala: dict) -> None:
        cfg = t["vozes"][fala["quem"]]
        for tentativa in range(4):  # a API as vezes recusa ("failed to establish link"): tenta de novo
            try:
                resp = tts.synthesize(
                    fala["texto"],
                    voice_name=cfg.get("voz", "Magpie-Multilingual.PT-BR.Diego"),
                    language_code=cfg.get("idioma", "pt-BR"),
                    sample_rate_hz=SR,
                    encoding=riva.client.AudioEncoding.LINEAR_PCM,
                )
                break
            except Exception:  # noqa: BLE001
                if tentativa == 3:
                    raise
                time.sleep(2 * (tentativa + 1))
        audio = np.frombuffer(resp.audio, dtype=np.int16)
        sf.write(fala["saida"], audio, SR)

    # varias falas ao mesmo tempo (a API responde em paralelo); HS_TTS_PARALELO ajusta (padrao 4)
    from concurrent.futures import ThreadPoolExecutor

    with ThreadPoolExecutor(int(os.environ.get("HS_TTS_PARALELO", "4"))) as pool:
        list(pool.map(sintetizar, t["falas"]))


if __name__ == "__main__":
    main()
