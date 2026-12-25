"""Protocolo comum dos adaptadores de TTS (fallback quando nao ha audio externo).

Cada motor roda como processo isolado:
    python engine/audio/motores/<motor>.py <trabalhos.json>
trabalhos.json = {"vozes": {nome: cfg}, "falas": [{"quem", "texto", "saida"}]}
"""

import json
import os
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]


def ler_trabalhos() -> dict:
    if len(sys.argv) != 2:
        sys.exit(f"uso: {sys.argv[0]} <trabalhos.json>")
    return json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))


def carregar_env() -> None:
    """Carrega variaveis de RAIZ/.env na memoria sem nunca imprimi-las."""
    env = RAIZ / ".env"
    if not env.exists():
        return
    for linha in env.read_text(encoding="utf-8").splitlines():
        linha = linha.strip()
        if linha and not linha.startswith("#") and "=" in linha:
            k, v = linha.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
