import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine/audio"))
import sfx  # noqa: E402


class TestEfeitos(unittest.TestCase):
    def test_todos_geram_audio_valido(self):
        for nome, fn in sfx.EFEITOS.items():
            with self.subTest(nome=nome):
                x = fn()
                self.assertGreater(len(x), sfx.SR * 0.45)
                self.assertFalse(np.isnan(x).any())
                self.assertLessEqual(np.max(np.abs(x)), 1.0)
                self.assertGreater(np.max(np.abs(x)), 0.1)


if __name__ == "__main__":
    unittest.main()
