"""Alinha um audio real (gravado pelo usuario) aos blocos de um roteiro.

Usa torchaudio MMS_FA (ja instalado em .venv_ia) para alinhamento forcado
palavra por palavra e devolve inicio_s / fim_s exatos de cada bloco.

Uso:
  .venv_ia/bin/python longo/sincronizar.py <audio> <blocos.json> <saida_timings.json>
"""

import json
import re
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path

import soundfile as sf
import torch
import torchaudio


def normalizar(palavra: str) -> str:
    sem_acento = unicodedata.normalize("NFD", palavra.lower())
    sem_acento = "".join(c for c in sem_acento if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z']", "", sem_acento)


def carregar_audio_16k(caminho: Path, sr_alvo: int) -> tuple[torch.Tensor, float]:
    """Converte qualquer formato suportado pelo ffmpeg para wav 16kHz mono."""
    with tempfile.TemporaryDirectory() as tmp:
        wav_tmp = Path(tmp) / "audio_16k.wav"
        subprocess.run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-y",
                "-i",
                str(caminho),
                "-ac",
                "1",
                "-ar",
                str(sr_alvo),
                str(wav_tmp),
            ],
            check=True,
        )
        dados, sr = sf.read(str(wav_tmp), dtype="float32")
        duracao_s = len(dados) / sr
        onda = torch.from_numpy(dados).unsqueeze(0)
        return onda, duracao_s


def main() -> None:
    if len(sys.argv) != 4:
        print(
            "Uso: sincronizar.py <audio> <blocos.json> <saida_timings.json>",
            file=sys.stderr,
        )
        sys.exit(1)

    caminho_audio = Path(sys.argv[1])
    blocos = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
    caminho_saida = Path(sys.argv[3])

    bundle = torchaudio.pipelines.MMS_FA
    modelo = bundle.get_model(with_star=False)
    tokenizador = bundle.get_tokenizer()
    alinhador = bundle.get_aligner()
    sr_alvo = bundle.sample_rate

    onda, duracao_total = carregar_audio_16k(caminho_audio, sr_alvo)

    palavras_validas: list[str] = []
    faixas_bloco: list[tuple[int, int]] = []
    for b in blocos:
        inicio_idx = len(palavras_validas)
        for p in b.get("texto_falado", "").split():
            n = normalizar(p)
            if n:
                palavras_validas.append(n)
        fim_idx = len(palavras_validas)
        faixas_bloco.append((inicio_idx, fim_idx))

    if not palavras_validas:
        raise ValueError("Nenhuma palavra valida encontrada nos blocos do roteiro.")

    with torch.inference_mode():
        emissao, _ = modelo(onda)

    spans = alinhador(emissao[0], tokenizador(palavras_validas))
    razao = onda.size(1) / emissao.size(1) / sr_alvo

    timings: list[dict] = []
    for i, b in enumerate(blocos):
        ini_idx, fim_idx = faixas_bloco[i]
        if ini_idx < fim_idx:
            inicio_s = round(spans[ini_idx][0].start * razao, 3)
            fim_s = round(spans[fim_idx - 1][-1].end * razao, 3)
        else:
            anterior_fim = timings[-1]["fim_s"] if timings else 0.0
            inicio_s = anterior_fim
            fim_s = anterior_fim + 2.0

        timings.append(
            {
                "id": b["id"],
                "inicio_s": inicio_s,
                "fim_s": fim_s,
            }
        )

    # Garante continuidade sem buracos pretos entre blocos:
    # o bloco 0 comeca em 0.0, cada bloco termina exatamente quando o proximo comeca,
    # e o ultimo bloco fecha na duracao total do audio.
    if timings:
        timings[0]["inicio_s"] = 0.0
        for i in range(len(timings) - 1):
            prox_inicio = max(timings[i]["inicio_s"] + 0.5, timings[i + 1]["inicio_s"])
            timings[i]["fim_s"] = round(prox_inicio, 3)
            timings[i + 1]["inicio_s"] = round(prox_inicio, 3)
        timings[-1]["fim_s"] = round(max(timings[-1]["inicio_s"] + 0.5, duracao_total), 3)

    resultado = {
        "duracao_s": round(duracao_total, 3),
        "blocos": timings,
    }
    caminho_saida.write_text(json.dumps(resultado, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
