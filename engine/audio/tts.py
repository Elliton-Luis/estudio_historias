"""Sintese de fala incremental com cache por hash (fallback Kokoro / NVIDIA Magpie).

Uso:
  .venv/bin/python engine/audio/tts.py <entrada.json> <pasta_intermediarios>
Gera <pasta_intermediarios>/falas/<id>.wav e <pasta_intermediarios>/falas.json.
"""

from collections import defaultdict
import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import soundfile as sf

from letras import tem_letra_fora_do_latim

RAIZ = Path(__file__).resolve().parents[2]
MOTORES = ("kokoro", "magpie")
VERSAO_CACHE = 3
# Só vale para texto fora do latim: o alinhamento guardado antes dela é refeito sem nova síntese.
VERSAO_ALINHAMENTO = 2


def chave_fala(texto: str, cfg: dict) -> str:
    dados = json.dumps({"t": texto, "c": cfg, "v": VERSAO_CACHE}, sort_keys=True, ensure_ascii=False)
    return hashlib.sha1(dados.encode("utf-8")).hexdigest()[:12]


def ajustar_velocidade_se_preciso(origem: Path, destino: Path, velocidade: float) -> None:
    destino.parent.mkdir(parents=True, exist_ok=True)
    if abs(velocidade - 1.0) < 0.02:
        shutil.copy2(origem, destino)
        return
    v = max(0.5, min(2.0, velocidade))
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(origem), "-af", f"atempo={v:.3f}", str(destino)],
        check=True,
    )


def python_de_ia() -> Path:
    for executavel in ("Scripts/python.exe", "bin/python"):
        python = RAIZ / ".venv_ia" / executavel
        if python.is_file():
            return python
    return Path(sys.executable)


def rodar_motor(motor: str, vozes: dict, falas: list[dict], tmp: Path) -> None:
    arq_trabalhos = tmp / f"{motor}.json"
    arq_trabalhos.write_text(json.dumps({"vozes": vozes, "falas": falas}, ensure_ascii=False), encoding="utf-8")
    script = RAIZ / "engine/audio/motores" / f"{motor}.py"
    r = subprocess.run([sys.executable, str(script), str(arq_trabalhos)])
    if r.returncode != 0:
        sys.exit(f"motor TTS '{motor}' falhou")


def main() -> None:
    if len(sys.argv) < 3:
        sys.exit("uso: tts.py <entrada.json> <pasta_intermediarios>")
    entrada = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    interm = Path(sys.argv[2])
    (interm / "falas").mkdir(parents=True, exist_ok=True)

    vozes: dict = entrada.get("vozes", {})
    cenas: list = entrada.get("cenas", [])
    arq_manifesto = interm / "falas.json"
    antigo = json.loads(arq_manifesto.read_text(encoding="utf-8")) if arq_manifesto.exists() else {}

    novo: dict[str, dict] = {}
    textos: dict[str, str] = {}
    palavras: dict[str, list[str] | None] = {}
    pendentes: dict[str, list[dict]] = defaultdict(list)

    with tempfile.TemporaryDirectory() as d:
        tmp = Path(d)
        ja_no_lote: dict[str, str] = {}
        duplicadas: list[tuple[str, str, str, str]] = []

        for cena in cenas:
            for i, fala in enumerate(cena.get("falas", [])):
                quem = fala["quem"]
                cfg = vozes.get(quem, {"provedor": "kokoro", "voz": "pm_alex"})
                motor = cfg.get("provedor") or cfg.get("motor") or "kokoro"
                if motor not in MOTORES:
                    sys.exit(f"motor '{motor}' invalido ({', '.join(MOTORES)})")
                idf = f"{cena['id']}_{i}"
                arquivo = f"falas/{idf}.wav"
                h = chave_fala(fala["texto"], cfg)
                textos[idf] = fala["texto"]
                palavras[idf] = fala.get("palavras")

                if antigo.get(idf, {}).get("hash") == h and (interm / arquivo).exists():
                    novo[idf] = dict(antigo[idf])
                    if tem_letra_fora_do_latim(fala["texto"]) and novo[idf].get("alinhamento") != VERSAO_ALINHAMENTO:
                        novo[idf].pop("palavras", None)
                    ja_no_lote.setdefault(h, arquivo)
                    continue
                if h in ja_no_lote:
                    duplicadas.append((idf, arquivo, h, ja_no_lote[h]))
                    continue
                ja_no_lote[h] = arquivo
                pendentes[motor].append(
                    {
                        "quem": quem,
                        "texto": fala["texto"],
                        "saida": str(tmp / f"{idf}.wav"),
                        "_idf": idf,
                        "_arquivo": arquivo,
                        "_hash": h,
                    }
                )

        for motor, lista_falas in pendentes.items():
            rodar_motor(motor, vozes, lista_falas, tmp)
            for f in lista_falas:
                cfg = vozes.get(f["quem"], {})
                vel = 1.0 if motor == "kokoro" else float(cfg.get("velocidade", 1.0))
                destino = interm / f["_arquivo"]
                ajustar_velocidade_se_preciso(Path(f["saida"]), destino, vel)
                info = sf.info(destino)
                novo[f["_idf"]] = {"arquivo": f["_arquivo"], "duracao": round(info.duration, 3), "hash": f["_hash"]}

        for idf, arquivo, h, origem_rel in duplicadas:
            shutil.copy2(interm / origem_rel, interm / arquivo)
            info = sf.info(interm / arquivo)
            novo[idf] = {"arquivo": arquivo, "duracao": round(info.duration, 3), "hash": h}

        # Alinhamento palavra a palavra dos clipes novos
        faltam = [idf for idf, d in novo.items() if "palavras" not in d]
        if faltam:
            py_exec = python_de_ia()
            trabalhos = [
                {
                    "audio": str(interm / novo[i]["arquivo"]),
                    "texto": textos[i],
                    "palavras": palavras[i],
                    "saida": str(tmp / f"{i}.palavras.json"),
                }
                for i in faltam
            ]
            arq_aln = tmp / "alinhar_clipes.json"
            arq_aln.write_text(json.dumps(trabalhos, ensure_ascii=False), encoding="utf-8")
            r = subprocess.run(
                [str(py_exec), str(RAIZ / "engine/audio/alinhar.py"), "--clipes", str(arq_aln)],
                capture_output=True,
                text=True,
            )
            if r.returncode == 0:
                for i, t in zip(faltam, trabalhos):
                    p_saida = Path(t["saida"])
                    if p_saida.exists():
                        novo[i]["palavras"] = json.loads(p_saida.read_text(encoding="utf-8"))
                        if tem_letra_fora_do_latim(textos[i]):
                            novo[i]["alinhamento"] = VERSAO_ALINHAMENTO

    arq_manifesto.write_text(json.dumps(novo, indent=2, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main()
