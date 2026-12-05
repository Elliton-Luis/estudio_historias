"""Tempo de cada palavra em cada fala (alinhamento forcado com o texto conhecido).

Roda no .venv_ia (torchaudio MMS_FA, ~1.2 GB na 1a vez). CPU e suficiente.
Uso: python src/audio/alinhar.py <trabalhos.json>
trabalhos.json = [{"audio": "...wav", "texto": "...", "saida": "...json"}]
Cada saida recebe uma lista com [inicio, fim] (segundos) por palavra de texto.split(),
ou null para "palavras" sem letras (ex.: "—").
"""

import json
import re
import sys
import unicodedata
from pathlib import Path

import soundfile as sf
import torch
import torchaudio


def normalizar(palavra: str) -> str:
    sem_acento = unicodedata.normalize("NFD", palavra.lower())
    sem_acento = "".join(c for c in sem_acento if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z']", "", sem_acento)


def main():
    trabalhos = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    bundle = torchaudio.pipelines.MMS_FA
    modelo = bundle.get_model(with_star=False)
    tokenizador = bundle.get_tokenizer()
    alinhador = bundle.get_aligner()
    sr_alvo = bundle.sample_rate

    for t in trabalhos:
        palavras = t["texto"].split()
        normais = [normalizar(p) for p in palavras]
        validas = [n for n in normais if n]
        resultado: list = [None] * len(palavras)
        try:
            audio, sr = sf.read(t["audio"], dtype="float32", always_2d=True)
            onda = torch.from_numpy(audio.mean(axis=1)).unsqueeze(0)
            onda = torchaudio.functional.resample(onda, sr, sr_alvo)
            with torch.inference_mode():
                emissao, _ = modelo(onda)
            spans = alinhador(emissao[0], tokenizador(validas))
            razao = onda.size(1) / emissao.size(1) / sr_alvo
            k = 0
            for i, n in enumerate(normais):
                if not n:
                    continue
                s = spans[k]
                resultado[i] = [round(s[0].start * razao, 3), round(s[-1].end * razao, 3)]
                k += 1
        except Exception as e:  # alinhamento falhou: legenda usa estimativa proporcional
            print(f"  aviso: alinhamento falhou em {Path(t['audio']).name}: {e}", file=sys.stderr)
            resultado = None
        Path(t["saida"]).write_text(json.dumps(resultado))


if __name__ == "__main__":
    main()
