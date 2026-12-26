import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine/audio"))
import sfx  # noqa: E402
import tts  # noqa: E402


class TestEfeitos(unittest.TestCase):
    def test_todos_geram_audio_valido(self):
        for nome, fn in sfx.EFEITOS.items():
            with self.subTest(nome=nome):
                x = fn()
                self.assertGreater(len(x), sfx.SR * 0.45)
                self.assertFalse(np.isnan(x).any())
                self.assertLessEqual(np.max(np.abs(x)), 1.0)
                self.assertGreater(np.max(np.abs(x)), 0.1)

    def test_comp_1_sfx_grava_na_pasta_de_dados_de_hs_raiz_dados(self):
        nome = next(iter(sfx.EFEITOS))
        with tempfile.TemporaryDirectory() as tmp:
            # Roda uma cópia: se a variável for ignorada, nada é gravado no repositório.
            codigo = Path(tmp) / "repo/engine/audio"
            shutil.copytree(Path(sfx.__file__).parent, codigo)
            dados = Path(tmp) / "dados"
            env = {**os.environ, "HS_RAIZ_DADOS": str(dados), "PYTHONUTF8": "1"}
            subprocess.run([sys.executable, str(codigo / "sfx.py"), nome], env=env, check=True, capture_output=True)
            self.assertTrue((dados / "assets/sons" / f"{nome}.wav").is_file())
            self.assertFalse((Path(tmp) / "repo/assets").exists())


class TestMotoresDeVoz(unittest.TestCase):
    def test_comp_4_motor_roda_com_o_mesmo_python_do_tts(self):
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(tts.subprocess, "run") as run:
            run.return_value.returncode = 0
            tts.rodar_motor("kokoro", {}, [], Path(tmp))
        self.assertEqual(run.call_args.args[0][0], sys.executable)


if __name__ == "__main__":
    unittest.main()
