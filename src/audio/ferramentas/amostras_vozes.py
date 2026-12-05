"""Gera amostras PURAS (sem efeito, sem mudar velocidade) das vozes candidatas e um video-catalogo para ouvir.

Uso: .venv/bin/python src/audio/ferramentas/amostras_vozes.py [motor ...]   (padrao: magpie kokoro qwen)
Saida: assets/vozes/amostras/<id>.wav (cache: so gera o que falta) e assets/vozes/catalogo_vozes.mp4
As vozes candidatas ficam em src/audio/ferramentas/vozes_candidatas.json.
"""

import json
import subprocess
import sys
import tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
PASTA = RAIZ / "assets/vozes/amostras"
CANDIDATAS = Path(__file__).with_name("vozes_candidatas.json")
VENV = {"magpie": ".venv", "kokoro": ".venv", "qwen": ".venv_ia"}
TEXTO = (
    "Existe um lugar no Brasil onde ninguém pode entrar. Dizem que quem tenta, nunca mais volta. "
    "E hoje eu vou te contar o porquê."
)


def gerar(motor: str, vozes: dict[str, dict]) -> None:
    faltam = {i: c for i, c in vozes.items() if not (PASTA / f"{i}.wav").exists()}
    if not faltam:
        return
    PASTA.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as d:
        trab = Path(d) / "t.json"
        falas = [{"quem": i, "texto": TEXTO, "saida": str(Path(d) / f"{i}.wav")} for i in faltam]
        trab.write_text(json.dumps({"vozes": faltam, "falas": falas}, ensure_ascii=False))
        print(f"{motor}: {len(faltam)} amostra(s)", flush=True)
        r = subprocess.run([str(RAIZ / VENV[motor] / "bin/python"), str(RAIZ / f"src/audio/motores/{motor}.py"), str(trab)])
        if r.returncode != 0:
            print(f"  {motor} falhou", file=sys.stderr)
        for f in falas:  # so normaliza o volume (nao e efeito: nao muda a voz)
            if Path(f["saida"]).exists():
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f["saida"], "-af", "loudnorm=I=-16:TP=-1.5", "-ar", "44100", str(PASTA / f"{f['quem']}.wav")], check=True)


def catalogo(ordem: list[tuple[str, str]]) -> Path:
    """Video vertical: numero + nome da voz na tela, enquanto a amostra toca."""
    saida = RAIZ / "assets/vozes/catalogo_vozes.mp4"
    with tempfile.TemporaryDirectory() as d:
        partes = []
        for n, (i, desc) in enumerate(ordem, 1):
            wav = PASTA / f"{i}.wav"
            if not wav.exists():
                continue
            parte = Path(d) / f"{n:03d}.mp4"
            titulo = f"{n:02d}  {i}".replace(":", "\\:")
            sub = desc.replace(":", "\\:").replace("'", "")
            vf = (f"drawtext=fontfile=/usr/share/fonts/TTF/DejaVuSans-Bold.ttf:text='{titulo}':fontsize=54:fontcolor=white:x=(w-tw)/2:y=820,"
                  f"drawtext=fontfile=/usr/share/fonts/TTF/DejaVuSans.ttf:text='{sub}':fontsize=40:fontcolor=0xcfcfcf:x=(w-tw)/2:y=920")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=0x111111:s=1080x1920:r=10", "-i", str(wav),
                            "-af", "apad=pad_dur=0.8", "-vf", vf, "-shortest", "-c:v", "libx264", "-preset", "veryfast", "-c:a", "aac", "-ar", "44100", str(parte)], check=True)
            partes.append(parte)
        lista = Path(d) / "lista.txt"
        lista.write_text("\n".join(f"file '{p}'" for p in partes))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lista), "-c", "copy", str(saida)], check=True)
    return saida


def main() -> None:
    motores = sys.argv[1:] or ["magpie", "kokoro", "qwen"]
    cand = json.loads(CANDIDATAS.read_text())
    for m in motores:
        if m in cand:
            gerar(m, {i: v["cfg"] for i, v in cand[m].items()})
    ordem = [(i, v["descricao"]) for m in cand if not m.startswith("_") for i, v in cand[m].items()]
    print(catalogo(ordem))


if __name__ == "__main__":
    main()
