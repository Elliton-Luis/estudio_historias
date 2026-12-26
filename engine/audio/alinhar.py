"""Alinhamento palavra a palavra unificado (audio unico ElevenLabs ou clipes por fala).

Modos de uso:
  1) Audio externo unico (ElevenLabs / locucao humana):
     python engine/audio/alinhar.py --unico <audio> <cenas.json> <saida.json>
     cenas.json = [{"id": "c1", "texto": "...", "duracao_min": 4.0}, ...]
     saida.json = {
       "duracao_s": 28.4,
       "metodo": "mms_fa" | "proporcional",
       "cenas": [{"id": "c1", "inicio_s": 0.0, "fim_s": 5.2, "fala_inicio_s": 0.12, "fala_fim_s": 4.98, "palavras": [[0.12, 0.38], ...]}]
     }

  2) Clipes individuais (fallback TTS):
     python engine/audio/alinhar.py --clipes <trabalhos.json>
     trabalhos.json = [{"audio": "...wav", "texto": "...", "saida": "...json"}]
"""

import argparse
import json
import subprocess
import tempfile
from pathlib import Path

import soundfile as sf

from letras import (
    contar_para_tempo,
    estimar_palavras_proporcional,
    excede_modelo_fonetico,
    preencher_pelas_vizinhas,
    texto_do_modelo,
)


def listar_palavras(item: dict) -> list[str]:
    # O Node manda a lista pronta: texto sem espacos nao se divide aqui.
    prontas = item.get("palavras")
    return prontas if prontas is not None else str(item.get("texto", "")).split()


def converter_wav_16k(caminho: Path, sr_alvo: int = 16000) -> tuple[Path, tempfile.TemporaryDirectory]:
    tmp = tempfile.TemporaryDirectory()
    wav = Path(tmp.name) / "audio_16k.wav"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(caminho), "-ac", "1", "-ar", str(sr_alvo), str(wav)],
        check=True,
    )
    return wav, tmp


def carregar_mms_fa():
    try:
        import torch  # noqa: F401
        import torchaudio

        bundle = torchaudio.pipelines.MMS_FA
        modelo = bundle.get_model(with_star=False)
        tokenizador = bundle.get_tokenizer()
        alinhador = bundle.get_aligner()
        return torch, torchaudio, modelo, tokenizador, alinhador, bundle.sample_rate
    except Exception:  # noqa: BLE001
        return None


def modo_clipes(arq_trabalhos: Path) -> None:
    trabalhos = json.loads(arq_trabalhos.read_text(encoding="utf-8"))
    fonetico = [not excede_modelo_fonetico(listar_palavras(t)) for t in trabalhos]
    mms = carregar_mms_fa() if any(fonetico) else None
    for t, cabe_no_modelo in zip(trabalhos, fonetico):
        palavras = listar_palavras(t)
        normais = [texto_do_modelo(p) for p in palavras]
        validas = [n for n in normais if n]
        caminho_audio = Path(t["audio"])
        info = sf.info(caminho_audio)
        resultado: list | None = None

        if mms and validas and cabe_no_modelo:
            torch, torchaudio, modelo, tokenizador, alinhador, sr_alvo = mms
            try:
                audio, sr = sf.read(caminho_audio, dtype="float32", always_2d=True)
                onda = torch.from_numpy(audio.mean(axis=1)).unsqueeze(0)
                onda = torchaudio.functional.resample(onda, sr, sr_alvo)
                with torch.inference_mode():
                    emissao, _ = modelo(onda)
                spans = alinhador(emissao[0], tokenizador(validas))
                razao = onda.size(1) / emissao.size(1) / sr_alvo
                resultado = [None] * len(palavras)
                k = 0
                for i, n in enumerate(normais):
                    if not n:
                        continue
                    s = spans[k]
                    resultado[i] = [round(s[0].start * razao, 3), round(s[-1].end * razao, 3)]
                    k += 1
                resultado = preencher_pelas_vizinhas(palavras, resultado, info.duration)
            except Exception:  # noqa: BLE001
                resultado = None

        if resultado is None:
            resultado = estimar_palavras_proporcional(palavras, 0.0, info.duration)
        Path(t["saida"]).write_text(json.dumps(resultado), encoding="utf-8")


def modo_unico(arq_audio: Path, arq_cenas: Path, arq_saida: Path) -> None:
    cenas = json.loads(arq_cenas.read_text(encoding="utf-8"))
    fonetico = not excede_modelo_fonetico([p for c in cenas for p in listar_palavras(c)])
    mms = carregar_mms_fa() if fonetico else None
    sr_alvo = mms[5] if mms else 16000
    wav_16k, tmp = converter_wav_16k(arq_audio, sr_alvo)
    try:
        dados, sr = sf.read(wav_16k, dtype="float32")
        duracao_total = len(dados) / sr

        todas_validas: list[str] = []
        mapa_cenas: list[tuple[list[str], list[str]]] = []
        for c in cenas:
            brutas = listar_palavras(c)
            normais = [texto_do_modelo(p) for p in brutas]
            todas_validas.extend(n for n in normais if n)
            mapa_cenas.append((brutas, normais))

        metodo = "proporcional"
        spans_globais = None
        razao = 1.0

        if mms and todas_validas:
            torch, _, modelo, tokenizador, alinhador, _ = mms
            try:
                onda = torch.from_numpy(dados).unsqueeze(0)
                with torch.inference_mode():
                    emissao, _ = modelo(onda)
                spans_globais = alinhador(emissao[0], tokenizador(todas_validas))
                razao = onda.size(1) / emissao.size(1) / sr_alvo
                metodo = "mms_fa"
            except Exception:  # noqa: BLE001
                spans_globais = None

        cenas_saida: list[dict] = []
        if spans_globais is not None:
            spans = iter(spans_globais)
            todas = [p for brutas, _ in mapa_cenas for p in brutas]
            tempos: list = []
            for n in (n for _, normais in mapa_cenas for n in normais):
                s = next(spans) if n else None
                tempos.append([round(s[0].start * razao, 3), round(s[-1].end * razao, 3)] if s else None)
            tempos = preencher_pelas_vizinhas(todas, tempos, duracao_total)
            posicao = 0
            for c, (brutas, _) in zip(cenas, mapa_cenas):
                palavras_t = tempos[posicao : posicao + len(brutas)]
                posicao += len(brutas)
                faladas = [t for t in palavras_t if t]
                if faladas:
                    fala_ini, fala_fim = faladas[0][0], faladas[-1][1]
                else:
                    ant = cenas_saida[-1]["fim_s"] if cenas_saida else 0.0
                    dur_sem_fala = float(c.get("duracao_min") or 2.5)
                    fala_ini = ant
                    fala_fim = round(ant + dur_sem_fala, 3)
                    palavras_t = []
                cenas_saida.append(
                    {
                        "id": c["id"],
                        "inicio_s": fala_ini,
                        "fim_s": fala_fim,
                        "fala_inicio_s": fala_ini,
                        "fala_fim_s": fala_fim,
                        "palavras": palavras_t,
                    }
                )
        else:
            pesos_cena = [
                max(
                    float(c.get("duracao_min") or 2.0) * 12.0,
                    sum(contar_para_tempo(p) + 2 for p in brutas if contar_para_tempo(p)),
                )
                for c, (brutas, _) in zip(cenas, mapa_cenas)
            ]
            soma_pesos = sum(pesos_cena) or 1.0
            cursor = 0.0
            for c, (brutas, _), peso in zip(cenas, mapa_cenas, pesos_cena):
                fatia = (peso / soma_pesos) * duracao_total
                ini_s = round(cursor, 3)
                fim_s = round(cursor + fatia, 3)
                cursor += fatia
                cenas_saida.append(
                    {
                        "id": c["id"],
                        "inicio_s": ini_s,
                        "fim_s": fim_s,
                        "fala_inicio_s": ini_s,
                        "fala_fim_s": fim_s,
                        "palavras": estimar_palavras_proporcional(brutas, ini_s, fim_s) if brutas else [],
                    }
                )

        # Continuidade sem buracos entre cenas: cena 0 comeca em 0.0 e ultima fecha na duracao do audio
        if cenas_saida:
            cenas_saida[0]["inicio_s"] = 0.0
            for i in range(len(cenas_saida) - 1):
                corte = round(
                    max(
                        cenas_saida[i]["inicio_s"] + 0.5,
                        (cenas_saida[i]["fala_fim_s"] + cenas_saida[i + 1]["fala_inicio_s"]) / 2.0,
                    ),
                    3,
                )
                cenas_saida[i]["fim_s"] = corte
                cenas_saida[i + 1]["inicio_s"] = corte
            cenas_saida[-1]["fim_s"] = round(max(cenas_saida[-1]["inicio_s"] + 0.5, duracao_total), 3)

        arq_saida.write_text(
            json.dumps({"duracao_s": round(duracao_total, 3), "metodo": metodo, "cenas": cenas_saida}, indent=2),
            encoding="utf-8",
        )
    finally:
        tmp.cleanup()


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--unico", nargs=3, metavar=("AUDIO", "CENAS_JSON", "SAIDA_JSON"))
    p.add_argument("--clipes", metavar="TRABALHOS_JSON")
    a = p.parse_args()
    if a.unico:
        modo_unico(Path(a.unico[0]), Path(a.unico[1]), Path(a.unico[2]))
    elif a.clipes:
        modo_clipes(Path(a.clipes))
    else:
        p.error("informe --unico ou --clipes")


if __name__ == "__main__":
    main()
