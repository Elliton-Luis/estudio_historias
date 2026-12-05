"""Protocolo comum dos motores de TTS.

Cada motor e um script independente (pode rodar em outro venv):
    python motores/<motor>.py <trabalhos.json>
trabalhos.json = {"vozes": {nome: cfg}, "falas": [{"quem", "texto", "saida"}]}
O motor grava um .wav "cru" (sem efeitos) em cada "saida".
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
    """Le RAIZ/.env (CHAVE=valor) sem sobrescrever variaveis ja definidas."""
    env = RAIZ / ".env"
    if not env.exists():
        return
    for linha in env.read_text().splitlines():
        linha = linha.strip()
        if linha and not linha.startswith("#") and "=" in linha:
            k, v = linha.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))
