"""Lista as vozes disponiveis no Magpie (NVIDIA). Uso: .venv/bin/python src/audio/ferramentas/listar_vozes_magpie.py"""
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "motores"))
from comum import carregar_env  # noqa: E402
from magpie import FUNCTION_ID_PADRAO, SERVIDOR  # noqa: E402

import riva.client  # noqa: E402
from riva.client.proto import riva_tts_pb2  # noqa: E402

carregar_env()
auth = riva.client.Auth(None, use_ssl=True, uri=SERVIDOR, metadata_args=[
    ["function-id", os.environ.get("NVIDIA_TTS_FUNCTION_ID", FUNCTION_ID_PADRAO)],
    ["authorization", "Bearer " + os.environ["NVIDIA_API_KEY"]],
])
tts = riva.client.SpeechSynthesisService(auth)
cfg = tts.stub.GetRivaSynthesisConfig(riva_tts_pb2.RivaSynthesisConfigRequest(), metadata=auth.get_auth_metadata())
for m in cfg.model_config:
    p = m.parameters
    print(p.get("language_code", ""), p.get("voice_name", ""), "|", p.get("subvoices", ""))
