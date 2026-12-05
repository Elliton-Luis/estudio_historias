"""Consulta da biblioteca de sons e musicas (economica em tokens).

  npm run -s biblioteca                      # resumo: generos e categorias com contagem
  npm run -s biblioteca -- genero comedia    # o que usar num genero: musicas (com duracao) + categorias de som
  npm run -s biblioteca -- lista cartoon     # nomes de uma categoria (sons ou musicas)
  npm run -s biblioteca -- busca chuva       # procura por nome/tag em tudo
  npm run -s biblioteca -- baixar [cat...]   # baixa mais itens CC0 (receita.json)
  npm run -s biblioteca -- catalogo          # regera assets/biblioteca/CATALOGO.md

No roteiro: som "~ categoria/nome v.3", musica "musica: arquivo=categoria/nome".
"""

import json
import sys
from collections import defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
INDICE = RAIZ / "assets/biblioteca/indice.json"
RECEITA = Path(__file__).with_name("receita.json")


def carregar():
    itens = json.loads(INDICE.read_text()) if INDICE.exists() else []
    receita = json.loads(RECEITA.read_text())
    grupos = defaultdict(list)
    for i in itens:
        grupos[(i["tipo"], i["categoria"])].append(i)
    return itens, receita, grupos


def nome(i: dict) -> str:
    return i["id"].split("/", 1)[1]


def fmt_musica(i: dict) -> str:
    return f"{i['id']} ({round(i['duracao'])}s)"


def resumo(itens, receita, grupos) -> str:
    linhas = ["# Biblioteca (CC0)", "", f"{len(itens)} itens. Uso: `~ categoria/nome v.3` (som) | `musica: arquivo=categoria/nome`.",
              "Detalhes: `npm run -s biblioteca -- genero <g>` | `-- lista <categoria>` | `-- busca <palavra>`", "", "## Generos -> categorias", ""]
    for g, cfg in receita["_generos"].items():
        linhas.append(f"- **{g}**: musica {', '.join(cfg['musica'])} | sons {', '.join(cfg['sons'])}"
                      + (f" | sintetizados {', '.join(cfg['sintetizados'])}" if cfg["sintetizados"] else ""))
    for tipo, titulo in (("musica", "Musicas"), ("som", "Sons")):
        linhas += ["", f"## {titulo} por categoria", ""]
        for (t, cat), lst in sorted(grupos.items()):
            if t == tipo:
                ex = ", ".join(nome(i) for i in lst[:3])
                linhas.append(f"- `{cat}` ({len(lst)}): {ex}")
    return "\n".join(linhas) + "\n"


def genero(g: str, receita, grupos) -> str:
    cfg = receita["_generos"].get(g)
    if not cfg:
        return f"genero desconhecido. Opcoes: {', '.join(receita['_generos'])}"
    out = [f"[{g}]"]
    for cat in cfg["musica"]:
        lst = sorted(grupos.get(("musica", cat), []), key=lambda i: i["duracao"])
        out.append(f"musica/{cat}: " + ", ".join(fmt_musica(i) for i in lst))
    for cat in cfg["sons"]:
        lst = grupos.get(("som", cat), [])
        out.append(f"sons/{cat} ({len(lst)}): " + ", ".join(nome(i) for i in lst[:25]) + (" ..." if len(lst) > 25 else ""))
    if cfg["sintetizados"]:
        out.append("sintetizados (sem categoria/): " + ", ".join(cfg["sintetizados"]))
    return "\n".join(out)


def main() -> None:
    args = sys.argv[1:]
    cmd = args[0] if args else "resumo"
    if cmd == "baixar":
        sys.argv = [sys.argv[0], *args[1:]]
        sys.path.insert(0, str(Path(__file__).parent))
        import baixar
        baixar.main()
        cmd = "catalogo"
    itens, receita, grupos = carregar()
    if cmd == "resumo":
        print(resumo(itens, receita, grupos))
    elif cmd == "catalogo":
        INDICE.parent.mkdir(parents=True, exist_ok=True)
        (RAIZ / "assets/biblioteca/CATALOGO.md").write_text(resumo(itens, receita, grupos))
        print("assets/biblioteca/CATALOGO.md atualizado")
    elif cmd == "genero":
        print(genero(args[1], receita, grupos))
    elif cmd == "lista":
        lst = [i for i in itens if i["categoria"] == args[1]]
        print(", ".join(fmt_musica(i) if i["tipo"] == "musica" else nome(i) for i in lst) or "categoria vazia")
    elif cmd == "busca":
        w = args[1].lower()
        achados = [i for i in itens if w in i["id"].lower() or any(w in t for t in i.get("tags", []))]
        print("\n".join(f"{i['tipo']} {i['id']} ({round(i['duracao'], 1)}s)" for i in achados[:60]) or "nada")
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
