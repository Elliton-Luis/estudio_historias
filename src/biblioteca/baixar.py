"""Baixa sons e musicas CC0 do OpenGameArt para assets/biblioteca/ e atualiza indice.json + LICENCAS.md.

Uso:
  .venv/bin/python src/biblioteca/baixar.py                 # roda toda a receita (receita.json), pula o que ja tem
  .venv/bin/python src/biblioteca/baixar.py alegre comedia  # so essas categorias da receita
  .venv/bin/python src/biblioteca/baixar.py --url https://opengameart.org/content/xyz --tipo som --categoria cartoon

Regras: so entra item cuja pagina lista APENAS licenca CC0. Tudo e convertido para .ogg (menor).
Receita: src/biblioteca/receita.json  {tipo: {categoria: {"busca": [...], "max": N}}}
"""

import argparse
import html
import io
import json
import re
import subprocess
import sys
import tempfile
import time
import unicodedata
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
BIB = RAIZ / "assets/biblioteca"
INDICE = BIB / "indice.json"
LICENCAS = BIB / "LICENCAS.md"
RECEITA = Path(__file__).with_name("receita.json")
SITE = "https://opengameart.org"
TIPO_OGA = {"musica": 12, "som": 13}
EXT_AUDIO = (".ogg", ".mp3", ".wav", ".flac")
MAX_MB = 25  # nao baixa arquivos maiores
UA = {"User-Agent": "Mozilla/5.0 (estudio_historias; biblioteca CC0)"}


def pegar(url: str, binario: bool = False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        tam = int(r.headers.get("Content-Length") or 0)
        if binario and tam > MAX_MB * 1024 * 1024:
            raise ValueError(f"grande demais ({tam // 1048576} MB)")
        dados = r.read()
    time.sleep(0.3)  # educado com o servidor
    return dados if binario else dados.decode("utf-8", "replace")


def slug(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "_", s).strip("_")[:50] or "item"


def buscar(tipo: str, termo: str, paginas: int = 1) -> list[str]:
    links: list[str] = []
    for p in range(paginas):
        q = urllib.parse.urlencode({
            "keys": termo, "field_art_type_tid[]": TIPO_OGA[tipo], "field_art_licenses_tid[]": 4,
            "sort_by": "score", "sort_order": "DESC", "items_per_page": 48, "page": p,
        })
        pagina = pegar(f"{SITE}/art-search-advanced?{q}")
        for l in re.findall(r'href="(/content/[^"#?]+)"', pagina):
            if l not in ("/content/faq",) and l not in links:
                links.append(l)
    return [SITE + l for l in links]


def ler_pagina(url: str) -> dict | None:
    p = pegar(url)
    licencas = re.findall(r"class='license-name'>([^<]+)<", p) + re.findall(r'class="license-name">([^<]+)<', p)
    if not licencas or any(l.strip() != "CC0" for l in licencas):
        return None
    titulo = html.unescape(re.search(r"<title>([^|<]+)", p).group(1).strip())
    autor = re.search(r'field-name-author-submitter.{0,400}?href="/users/[^"]*">([^<]+)', p, re.S)
    tags_bloco = re.search(r"field-name-field-art-tags(.{0,3000}?)</div></div></div>", p, re.S)
    tags = re.findall(r">([^<>]{2,25})</a>", tags_bloco.group(1)) if tags_bloco else []
    arquivos = [html.unescape(a) for a in re.findall(r'href="(https://opengameart\.org/sites/default/files/[^"]+)"', p)]
    arquivos = [a for a in arquivos if urllib.parse.unquote(a).lower().endswith(EXT_AUDIO + (".zip",))]
    return {"titulo": titulo, "autor": autor.group(1) if autor else "", "tags": [slug(t) for t in tags][:8], "arquivos": list(dict.fromkeys(arquivos))}


def duracao(arq: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(arq)], capture_output=True, text=True)
    try:
        return round(float(r.stdout.strip()), 2)
    except ValueError:
        return 0.0


def converter(origem: Path, destino: Path, tipo: str) -> bool:
    destino.parent.mkdir(parents=True, exist_ok=True)
    q = "4" if tipo == "musica" else "5"
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(origem), "-vn", "-ar", "44100", "-c:a", "libvorbis", "-q:a", q, str(destino)])
    return r.returncode == 0 and destino.exists() and destino.stat().st_size > 1000


def audios_do_arquivo(url: str, pasta: Path, limite: int) -> list[Path]:
    nome = Path(urllib.parse.unquote(urllib.parse.urlparse(url).path)).name
    dados = pegar(url, binario=True)
    if not nome.lower().endswith(".zip"):
        caminho = pasta / slug(nome.rsplit(".", 1)[0])
        caminho = caminho.with_suffix(Path(nome).suffix.lower())
        caminho.write_bytes(dados)
        return [caminho]
    saida = []
    with zipfile.ZipFile(io.BytesIO(dados)) as z:
        for info in z.infolist():
            if info.filename.lower().endswith(EXT_AUDIO) and "__macosx" not in info.filename.lower() and len(saida) < limite:
                destino = pasta / (slug(Path(info.filename).stem) + Path(info.filename).suffix.lower())
                destino.write_bytes(z.read(info))
                saida.append(destino)
    return saida


def carregar_indice() -> list[dict]:
    return json.loads(INDICE.read_text()) if INDICE.exists() else []


def baixar_item(url: str, tipo: str, categoria: str, indice: list[dict], por_item: int, termo: str = "") -> int:
    fonte_url = url
    if any(i.get("url") == fonte_url for i in indice):
        return 0
    info = ler_pagina(url)
    if not info or not info["arquivos"]:
        return 0
    if termo:  # relevancia: alguma palavra da busca no titulo ou nas tags
        palavras = set(slug(info["titulo"]).split("_")) | {p for t in info["tags"] for p in t.split("_")}
        if not any(w in palavras for w in slug(termo).split("_")):
            return 0
    if tipo == "musica":  # musica: so arquivos de audio diretos (zips de trilha sao enormes)
        info["arquivos"] = [a for a in info["arquivos"] if not a.lower().endswith(".zip")]
    pasta_tipo = "musicas" if tipo == "musica" else "sons"
    novos = 0
    with tempfile.TemporaryDirectory() as tmp:
        tmpd = Path(tmp)
        audios: list[Path] = []
        # prefere ogg/mp3 a wav do mesmo arquivo (evita duplicatas)
        arquivos = sorted(info["arquivos"], key=lambda a: (not a.lower().endswith((".ogg", ".mp3")), a))
        vistos = set()
        for a in arquivos:
            base = slug(Path(urllib.parse.unquote(a)).stem.replace("_0", ""))
            if base in vistos:
                continue
            vistos.add(base)
            try:
                audios += audios_do_arquivo(a, tmpd, por_item)
            except Exception as e:  # noqa: BLE001
                print(f"    pulei {a}: {e}", file=sys.stderr)
            if len(audios) >= por_item:
                break
        for orig in audios[:por_item]:
            nome = slug(f"{info['titulo']}_{orig.stem}" if len(audios) > 1 else info["titulo"])
            rel = Path(pasta_tipo) / categoria / f"{nome}.ogg"
            if (BIB / rel).exists():
                continue
            if not converter(orig, BIB / rel, tipo):
                continue
            dur = duracao(BIB / rel)
            if tipo == "musica" and dur < 20:  # trechos curtos nao servem de trilha
                (BIB / rel).unlink()
                continue
            indice.append({
                "id": f"{categoria}/{nome}", "arquivo": str(rel), "tipo": tipo, "categoria": categoria, "duracao": dur,
                "fonte": f"OpenGameArt: {info['titulo']} ({info['autor']})", "url": fonte_url, "licenca": "CC0",
                "tags": list(dict.fromkeys([categoria, *info["tags"], *slug(info["titulo"]).split("_")]))[:10],
            })
            novos += 1
    if novos:
        with LICENCAS.open("a") as f:
            f.write(f"- OpenGameArt: {info['titulo']} (autor: {info['autor'] or 'n/d'}) | {fonte_url} | CC0 | {novos} arquivo(s) de {tipo}\n")
        print(f"  + {novos} {tipo}(s) {categoria}: {info['titulo']}")
    return novos


def salvar(indice: list[dict]) -> None:
    """Mescla com o arquivo atual sob trava (varios downloads podem rodar em paralelo)."""
    import fcntl
    with open(BIB / ".indice.lock", "w") as trava:
        fcntl.flock(trava, fcntl.LOCK_EX)
        atual = carregar_indice()
        ids = {i["id"] for i in atual}
        atual += [i for i in indice if i["id"] not in ids]
        tmp = INDICE.with_suffix(".tmp")
        tmp.write_text(json.dumps(atual, ensure_ascii=False, indent=1))
        tmp.replace(INDICE)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("categorias", nargs="*")
    ap.add_argument("--url")
    ap.add_argument("--tipo", choices=["musica", "som"])
    ap.add_argument("--categoria")
    a = ap.parse_args()
    indice = carregar_indice()
    if a.url:
        baixar_item(a.url, a.tipo, a.categoria, indice, 12 if a.tipo == "som" else 2)
        salvar(indice)
        return
    receita = json.loads(RECEITA.read_text())
    for tipo, cats in receita.items():
        if tipo.startswith("_"):
            continue
        for cat, cfg in cats.items():
            if a.categorias and cat not in a.categorias:
                continue
            ja = sum(1 for i in indice if i["tipo"] == tipo and i["categoria"] == cat)
            alvo = cfg.get("max", 8)
            print(f"[{tipo}/{cat}] tem {ja}, alvo {alvo}")
            for termo in cfg["busca"]:
                if ja >= alvo:
                    break
                try:
                    links = buscar(tipo, termo)
                except Exception as e:  # noqa: BLE001
                    print(f"  busca '{termo}' falhou: {e}", file=sys.stderr)
                    continue
                for url in links[: cfg.get("paginas_por_busca", 20)]:
                    if ja >= alvo:
                        break
                    try:
                        ja += baixar_item(url, tipo, cat, indice, cfg.get("por_item", 2 if tipo == "musica" else 8), termo)
                    except Exception as e:  # noqa: BLE001
                        print(f"  falhou {url}: {e}", file=sys.stderr)
                    salvar(indice)
    salvar(indice)


if __name__ == "__main__":
    main()
