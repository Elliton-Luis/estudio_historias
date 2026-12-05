"""Motor Qwen3-TTS: local, voz criada a partir de uma descricao em texto.
Roda no venv .venv_ia (torch). Usa a GPU Intel (xpu) se disponivel, senao CPU.

cfg: {"motor": "qwen", "descricao": "homem idoso, voz rouca e arrastada, tom ameacador"}
  ou {"motor": "qwen", "referencia": "assets/vozes/minha_voz.wav", "referencia_texto": "o que e dito no audio"}

Fluxo (voz consistente em todas as falas):
1. VoiceDesign gera um trecho de referencia a partir da descricao (cache em assets/vozes/).
2. O modelo Base clona essa referencia para cada fala.
"""

import gc
import hashlib
import sys
from pathlib import Path

import soundfile as sf
from comum import RAIZ, ler_trabalhos

MODELO_DESIGN = "Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign"
MODELO_BASE = "Qwen/Qwen3-TTS-12Hz-1.7B-Base"
IDIOMA = "Portuguese"
PASTA_VOZES = RAIZ / "assets/vozes"
TEXTO_REFERENCIA = (
    "Eu sei o que aconteceu naquela noite. Ninguém acreditou em mim, "
    "mas eu vi tudo. E agora ele está voltando."
)


def dispositivo():
    import torch

    if torch.xpu.is_available():
        return "xpu", torch.bfloat16
    print("  aviso: GPU Intel indisponivel, usando CPU (lento)", file=sys.stderr)
    return "cpu", torch.float32


def carregar(nome: str):
    from qwen_tts import Qwen3TTSModel

    disp, dtype = dispositivo()
    return Qwen3TTSModel.from_pretrained(nome, device_map=disp, dtype=dtype)


def liberar(modelo):
    import torch

    del modelo
    gc.collect()
    if torch.xpu.is_available():
        torch.xpu.empty_cache()


def referencia_da_descricao(descricao: str) -> Path:
    h = hashlib.sha1(descricao.encode()).hexdigest()[:10]
    return PASTA_VOZES / f"qwen_{h}.wav"


def main():
    t = ler_trabalhos()
    usadas = {f["quem"] for f in t["falas"]}
    vozes = {nome: cfg for nome, cfg in t["vozes"].items() if nome in usadas}

    # 1. Referencias: arquivo do usuario ou gerada pela descricao
    refs: dict[str, tuple[str, str]] = {}
    faltando = {}
    for nome, cfg in vozes.items():
        if cfg.get("referencia"):
            refs[nome] = (str(RAIZ / cfg["referencia"]), cfg.get("referencia_texto", ""))
        elif cfg.get("descricao"):
            arq = referencia_da_descricao(cfg["descricao"])
            refs[nome] = (str(arq), TEXTO_REFERENCIA)
            if not arq.exists():
                faltando[nome] = (cfg["descricao"], arq)
        else:
            sys.exit(f"voz qwen '{nome}' precisa de 'descricao' ou 'referencia'")

    if faltando:
        print(f"  qwen: criando {len(faltando)} voz(es) a partir da descricao")
        design = carregar(MODELO_DESIGN)
        PASTA_VOZES.mkdir(parents=True, exist_ok=True)
        for nome, (descricao, arq) in faltando.items():
            wavs, sr = design.generate_voice_design(text=TEXTO_REFERENCIA, language=IDIOMA, instruct=descricao)
            sf.write(arq, wavs[0], sr)
            arq.with_suffix(".txt").write_text(descricao, encoding="utf-8")
            print(f"  qwen: voz '{nome}' -> {arq.name}")
        liberar(design)

    # 2. Clonagem para cada fala
    base = carregar(MODELO_BASE)
    prompts = {
        nome: base.create_voice_clone_prompt(ref_audio=a, ref_text=txt, x_vector_only_mode=not txt)
        for nome, (a, txt) in refs.items()
    }
    for fala in t["falas"]:
        wavs, sr = base.generate_voice_clone(
            text=fala["texto"], language=IDIOMA, voice_clone_prompt=prompts[fala["quem"]]
        )
        sf.write(fala["saida"], wavs[0], sr)


if __name__ == "__main__":
    main()
