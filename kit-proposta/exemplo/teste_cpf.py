import unittest

from cpf import formatar_cpf


class TesteCpf(unittest.TestCase):
    def test_so_digitos(self):
        self.assertEqual(formatar_cpf("12345678901"), "123.456.789-01")

    def test_ja_formatado(self):
        self.assertEqual(formatar_cpf("123.456.789-01"), "123.456.789-01")

    def test_poucos_digitos(self):
        with self.assertRaises(ValueError):
            formatar_cpf("1234")

    def test_letras(self):
        with self.assertRaises(ValueError):
            formatar_cpf("123a5678901")

    def test_nao_texto(self):
        with self.assertRaises(ValueError):
            formatar_cpf(12345678901)


if __name__ == "__main__":
    unittest.main()
