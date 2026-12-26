import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import numpy as np
import soundfile as sf

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine/audio"))
import alinhar  # noqa: E402

ALFABETOS = {
    "cirilico": "я здравствуйте",
    "arabe": "في المدرسة",
    "grego": "το καλημέρα",
    "hindi": "मैं विद्यालय",
    "japones": "私 東京駅前",
}


class Span:
    def __init__(self, posicao: int):
        # Com a razão do dublê, a palavra i fica em [0,1*i + 0,1 ; 0,1*i + 0,15] segundos.
        self.start, self.end = 10 * posicao + 10, 10 * posicao + 15


class ModeloFonetico:
    """Dublê do MMS_FA: registra as palavras entregues ao tokenizador."""

    def __init__(self):
        self.recebidas: list[list[str]] = []
        torch, torchaudio, onda, emissao = (mock.MagicMock() for _ in range(4))
        onda.size.return_value = 16000
        emissao.size.return_value = 100
        torch.from_numpy.return_value.unsqueeze.return_value = onda
        torchaudio.functional.resample.return_value = onda
        self.partes = (torch, torchaudio, lambda _: (emissao, None), self.tokenizar,
                       lambda _, palavras: [[Span(i)] for i in range(len(palavras))], 16000)

    def tokenizar(self, palavras):
        self.recebidas.append(list(palavras))
        return palavras


def alinhar_unico(texto: str, modelo) -> dict:
    with tempfile.TemporaryDirectory() as tmp:
        pasta = Path(tmp)
        sf.write(pasta / "voz.wav", np.zeros(32000, dtype="float32"), 16000)
        cena = {"id": "c1", "palavras": texto.split(), "duracao_min": 1.0}
        (pasta / "cenas.json").write_text(json.dumps([cena]), encoding="utf-8")
        with mock.patch.object(alinhar, "carregar_mms_fa", return_value=modelo and modelo.partes):
            alinhar.modo_unico(pasta / "voz.wav", pasta / "cenas.json", pasta / "saida.json")
        return json.loads((pasta / "saida.json").read_text(encoding="utf-8"))


def alinhar_clipe(texto: str, modelo) -> list:
    with tempfile.TemporaryDirectory() as tmp:
        pasta = Path(tmp)
        sf.write(pasta / "voz.wav", np.zeros(32000, dtype="float32"), 16000)
        trabalho = {"audio": str(pasta / "voz.wav"), "texto": texto, "palavras": texto.split(),
                    "saida": str(pasta / "saida.json")}
        (pasta / "trabalhos.json").write_text(json.dumps([trabalho]), encoding="utf-8")
        with mock.patch.object(alinhar, "carregar_mms_fa", return_value=modelo.partes):
            alinhar.modo_clipes(pasta / "trabalhos.json")
        return json.loads((pasta / "saida.json").read_text(encoding="utf-8"))


class TestAlinhamentoEmQualquerIdioma(unittest.TestCase):
    def test_comp_10_cada_palavra_recebe_tempo_em_qualquer_alfabeto(self):
        for nome, texto in ALFABETOS.items():
            with self.subTest(nome):
                curta, longa = alinhar.estimar_palavras_proporcional(texto.split(), 0.0, 10.0)
                self.assertGreater(curta[1], curta[0])
                self.assertGreater(longa[1] - longa[0], curta[1] - curta[0])

    def test_comp_10_so_pontuacao_isolada_recebe_nulo(self):
        tempos = alinhar.estimar_palavras_proporcional(["да", "—", "...", "。", "нет"], 0.0, 10.0)
        self.assertEqual(tempos[1:4], [None, None, None])
        self.assertIsNotNone(tempos[0])
        self.assertIsNotNone(tempos[4])

    def test_comp_10_palavra_so_de_numeros_continua_sem_tempo(self):
        ano, palavra = alinhar.estimar_palavras_proporcional(["2024", "ano"], 0.0, 10.0)
        self.assertIsNone(ano)
        self.assertEqual(palavra, [0.0, 10.0])

    def test_comp_12_a_lista_recebida_nao_e_dividida_de_novo(self):
        with tempfile.TemporaryDirectory() as tmp:
            pasta = Path(tmp)
            sf.write(pasta / "voz.wav", np.zeros(32000, dtype="float32"), 16000)
            cena = {"id": "c1", "palavras": ["New York", "city"], "duracao_min": 1.0}
            (pasta / "cenas.json").write_text(json.dumps([cena]), encoding="utf-8")
            with mock.patch.object(alinhar, "carregar_mms_fa", return_value=None):
                alinhar.modo_unico(pasta / "voz.wav", pasta / "cenas.json", pasta / "saida.json")
            saida = json.loads((pasta / "saida.json").read_text(encoding="utf-8"))
        self.assertEqual(len(saida["cenas"][0]["palavras"]), 2)

    def test_comp_11_alfabeto_nao_latino_usa_o_proporcional(self):
        casos = {**ALFABETOS, "misto": "bom Москва река"}
        for nome, texto in casos.items():
            with self.subTest(nome):
                modelo = ModeloFonetico()
                saida = alinhar_unico(texto, modelo)
                self.assertEqual(saida["metodo"], "proporcional")
                self.assertEqual(modelo.recebidas, [])
                self.assertNotIn(None, saida["cenas"][0]["palavras"])

    def test_comp_11_clipe_nao_latino_nao_passa_pelo_modelo_fonetico(self):
        modelo = ModeloFonetico()
        tempos = alinhar_clipe("bom Москва река", modelo)
        self.assertEqual(modelo.recebidas, [])
        self.assertEqual(len(tempos), 3)
        self.assertNotIn(None, tempos)

    def test_comp_11_menos_da_metade_fora_do_latim_fica_no_fonetico(self):
        modelo = ModeloFonetico()
        saida = alinhar_unico("bom dia Москва", modelo)
        self.assertEqual(saida["metodo"], "mms_fa")
        self.assertEqual(modelo.recebidas, [["bom", "dia"]])
        self.assertEqual(len(saida["cenas"][0]["palavras"]), 3)
        self.assertNotIn(None, saida["cenas"][0]["palavras"])

    def test_comp_11_latino_com_acento_usa_o_fonetico(self):
        modelo = ModeloFonetico()
        saida = alinhar_unico("Não é — 2024 façade", modelo)
        self.assertEqual(saida["metodo"], "mms_fa")
        self.assertEqual(modelo.recebidas, [["nao", "e", "facade"]])

    def test_comp_11_letras_latinas_especiais_sao_convertidas(self):
        modelo = ModeloFonetico()
        saida = alinhar_unico("Straße Øl Æsir Œuvre Łódź Đà ışık", modelo)
        self.assertEqual(saida["metodo"], "mms_fa")
        self.assertEqual(modelo.recebidas, [["strasse", "ol", "aesir", "oeuvre", "lodz", "da", "isik"]])

    def test_comp_11_palavra_com_letra_de_fora_recebe_tempo_das_vizinhas(self):
        casos = {
            "no meio": ("tome µg de ferro", 1, ["tome", "de", "ferro"]),
            "no comeco": ("π vale muito aqui", 0, ["vale", "muito", "aqui"]),
            "no fim": ("o raio vezes π", 3, ["o", "raio", "vezes"]),
            "com hifen": ("mais β-caroteno na dieta", 1, ["mais", "na", "dieta"]),
        }
        for nome, (texto, fora, ao_modelo) in casos.items():
            with self.subTest(nome):
                modelo = ModeloFonetico()
                saida = alinhar_unico(texto, modelo)
                tempos = saida["cenas"][0]["palavras"]
                self.assertEqual(saida["metodo"], "mms_fa")
                self.assertEqual(modelo.recebidas, [ao_modelo])
                self.assertNotIn(None, tempos)
                self.assertEqual(tempos[:fora] + tempos[fora + 1:], [[0.1, 0.15], [0.2, 0.25], [0.3, 0.35]])
                inicios = [t[0] for t in tempos]
                self.assertEqual(inicios, sorted(inicios))
                self.assertLessEqual(tempos[fora][0], tempos[fora][1])

    def test_comp_11_clipe_mantem_o_fonetico_com_uma_palavra_de_fora(self):
        modelo = ModeloFonetico()
        tempos = alinhar_clipe("tome µg de ferro", modelo)
        self.assertEqual(modelo.recebidas, [["tome", "de", "ferro"]])
        self.assertNotIn(None, tempos)
        self.assertLessEqual(tempos[0][0], tempos[1][0])
        self.assertLessEqual(tempos[1][0], tempos[2][0])

    def test_comp_11_metade_fica_no_fonetico_e_acima_da_metade_usa_o_proporcional(self):
        metade = ModeloFonetico()
        self.assertEqual(alinhar_unico("π µg ferro zinco", metade)["metodo"], "mms_fa")
        self.assertEqual(metade.recebidas, [["ferro", "zinco"]])

        acima = ModeloFonetico()
        saida = alinhar_unico("π µg ferro", acima)
        self.assertEqual(saida["metodo"], "proporcional")
        self.assertEqual(acima.recebidas, [])
        self.assertNotIn(None, saida["cenas"][0]["palavras"])

    def test_comp_11_ligadura_fi_conta_como_fi(self):
        modelo = ModeloFonetico()
        self.assertEqual(alinhar_unico("o ﬁnal", modelo)["metodo"], "mms_fa")
        self.assertEqual(modelo.recebidas, [["o", "final"]])


if __name__ == "__main__":
    unittest.main()
