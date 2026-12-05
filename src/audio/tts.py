"""Narracao: distribui as falas entre os motores de TTS e aplica efeitos de voz.

Uso: python src/audio/tts.py <episodio.json> <pasta_build>
Gera <build>/falas/<cena>_<i>.wav e <build>/falas.json com as duracoes.
Falas sem mudanca (texto, voz, motor, efeito) sao reaproveitadas (cache).

Motores (src/audio/motores/<motor>.py), cada um no seu venv:
  kokoro -> .venv     local, rapido
  qwen   -> .venv_ia  local, voz por descricao (GPU Intel)
  magpie -> .venv     NVIDIA Build (API, precisa de NVIDIA_API_KEY)
"""

import argparse
import hashlib
import json
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from collections import defaultdict
from pathlib import Path

import soundfile as sf

from efeitos_voz import aplicar

RAIZ = Path(__file__).resolve().parents[2]
MOTORES = {"kokoro": ".venv", "qwen": ".venv_ia", "magpie": ".venv"}


VERSAO_POS = 2  # mude para refazer todas as falas quando o pos-processamento mudar


def chave(texto: str, cfg: dict, efeito) -> str:
    dados = json.dumps({"t": texto, "c": cfg, "e": efeito, "v": VERSAO_POS}, sort_keys=True, ensure_ascii=False)
    return hashlib.sha1(dados.encode()).hexdigest()[:12]


def rodar_motor(motor: str, vozes: dict, falas: list[dict], tmp: Path) -> None:
    python = RAIZ / MOTORES[motor] / "bin/python"
    if not python.exists():
        sys.exit(f"motor '{motor}' precisa do venv {MOTORES[motor]} (ver README)")
    trabalhos = tmp / f"{motor}.json"
    trabalhos.write_text(json.dumps({"vozes": vozes, "falas": falas}, ensure_ascii=False))
    script = RAIZ / "src/audio/motores" / f"{motor}.py"
    print(f"  motor {motor}: {len(falas)} fala(s)")
    r = subprocess.run([str(python), str(script), str(trabalhos)])
    if r.returncode != 0:
        sys.exit(f"motor {motor} falhou")


def main():
    p = argparse.ArgumentParser()
    p.add_argument("episodio")
    p.add_argument("build")
    p.add_argument("--sem-alinhar", action="store_true", help="nao alinha palavras (rode --so-alinhar depois, em paralelo ao video)")
    p.add_argument("--so-alinhar", action="store_true", help="so alinha as falas que faltam no falas.json")
    a = p.parse_args()
    if a.so_alinhar:
        so_alinhar(Path(a.episodio), Path(a.build))
        return

    ep = json.loads(Path(a.episodio).read_text(encoding="utf-8"))
    vozes = ep["vozes"]
    build = Path(a.build)
    (build / "falas").mkdir(parents=True, exist_ok=True)
    manifesto = build / "falas.json"
    antigo = json.loads(manifesto.read_text()) if manifesto.exists() else {}

    novo: dict[str, dict] = {}
    textos: dict[str, str] = {}
    pendentes: dict[str, list[dict]] = defaultdict(list)

    with tempfile.TemporaryDirectory() as d:
        tmp = Path(d)
        ja_no_lote: dict[str, str] = {}
        duplicadas: list[tuple[str, str, str, str]] = []
        for cena in ep["cenas"]:
            for i, fala in enumerate(cena.get("falas", [])):
                cfg = vozes[fala["quem"]]
                motor = cfg.get("motor", "kokoro")
                if motor not in MOTORES:
                    sys.exit(f"motor '{motor}' nao existe ({', '.join(MOTORES)})")
                efeito = fala.get("efeito", cfg.get("efeito"))
                idf = f"{cena['id']}_{i}"
                arquivo = f"falas/{idf}.wav"
                h = chave(fala["texto"], cfg, efeito)
                textos[idf] = fala["texto"]

                if antigo.get(idf, {}).get("hash") == h and (build / arquivo).exists():
                    novo[idf] = antigo[idf]
                    ja_no_lote.setdefault(h, arquivo)
                    continue
                if h in ja_no_lote:
                    duplicadas.append((idf, arquivo, h, ja_no_lote[h]))
                    continue
                ja_no_lote[h] = arquivo
                pendentes[motor].append(
                    {"quem": fala["quem"], "texto": fala["texto"], "saida": str(tmp / f"{idf}.wav"),
                     "_idf": idf, "_arquivo": arquivo, "_hash": h, "_efeito": efeito}
                )

        t_motor = t_efeitos = 0.0
        for motor, falas in pendentes.items():
            t0 = time.time()
            rodar_motor(motor, vozes, falas, tmp)
            t_motor += time.time() - t0
            t0 = time.time()

            def processar(f: dict, motor: str = motor) -> None:
                cfg = vozes[f["quem"]]
                # kokoro ja aplica a velocidade na sintese; nos outros motores, via ffmpeg
                vel = 1.0 if motor == "kokoro" else cfg.get("velocidade", 1.0)
                aplicar(Path(f["saida"]), build / f["_arquivo"], f["_efeito"], vel)

            with ThreadPoolExecutor(6) as pool:  # efeitos de voz em paralelo (ffmpeg/numpy por fala)
                list(pool.map(processar, falas))
            for f in falas:
                info = sf.info(build / f["_arquivo"])
                novo[f["_idf"]] = {"arquivo": f["_arquivo"], "duracao": round(info.duration, 3), "hash": f["_hash"]}
                print(f"  fala {f['_idf']}: {novo[f['_idf']]['duracao']}s ({motor}{', ' + str(f['_efeito']) if f['_efeito'] else ''})")
            t_efeitos += time.time() - t0

        import shutil
        for idf, arquivo, h, origem_arq in duplicadas:
            shutil.copy2(build / origem_arq, build / arquivo)
            info = sf.info(build / arquivo)
            novo[idf] = {"arquivo": arquivo, "duracao": round(info.duration, 3), "hash": h}
            print(f"  fala {idf}: {novo[idf]['duracao']}s (copia exata de {origem_arq})")

        if not a.sem_alinhar:
            alinhar(novo, textos, build, tmp)
        if pendentes:
            print(f"  tempos das falas: motor {t_motor:.1f}s | efeitos {t_efeitos:.1f}s")

    manifesto.write_text(json.dumps(novo, indent=2, ensure_ascii=False))


def so_alinhar(arq_ep: Path, build: Path) -> None:
    ep = json.loads(arq_ep.read_text(encoding="utf-8"))
    textos = {f"{c['id']}_{i}": f["texto"] for c in ep["cenas"] for i, f in enumerate(c.get("falas", []))}
    manifesto = build / "falas.json"
    novo = json.loads(manifesto.read_text())
    with tempfile.TemporaryDirectory() as d:
        alinhar(novo, textos, build, Path(d))
    manifesto.write_text(json.dumps(novo, indent=2, ensure_ascii=False))


def alinhar(novo: dict, textos: dict, build: Path, tmp: Path) -> None:
    """Tempo de cada palavra (para a legenda). Precisa do .venv_ia; sem ele, a legenda estima."""
    python = RAIZ / ".venv_ia/bin/python"
    faltam = [idf for idf, d in novo.items() if "palavras" not in d]
    if not faltam or not python.exists():
        return
    trabalhos = [{"audio": str(build / novo[i]["arquivo"]), "texto": textos[i], "saida": str(tmp / f"{i}.palavras.json")} for i in faltam]
    arq = tmp / "alinhar.json"
    arq.write_text(json.dumps(trabalhos, ensure_ascii=False))
    print(f"  alinhando {len(faltam)} fala(s) para a legenda")
    r = subprocess.run([str(python), str(RAIZ / "src/audio/alinhar.py"), str(arq)], capture_output=True, text=True)
    if r.returncode != 0:
        print("  aviso: alinhamento indisponivel; legenda usara estimativa", file=sys.stderr)
        return
    for i, t in zip(faltam, trabalhos):
        novo[i]["palavras"] = json.loads(Path(t["saida"]).read_text())


if __name__ == "__main__":
    main()
