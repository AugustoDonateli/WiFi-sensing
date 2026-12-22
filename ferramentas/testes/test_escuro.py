"""Página "No escuro" (demo/escuro): leitura do scan do iPhone e uso no navegador, no computador e no celular.

Nenhum destes testes usa um scan de iPhone de verdade: a gravação é fabricada a partir da casa de exemplo, no formato
documentado do Stray Scanner. Precisa do Node.js; o uso no navegador precisa também do Playwright com o Chromium.
    python -m unittest discover -s ferramentas/testes -v
"""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

TESTES = Path(__file__).resolve().parent
sys.path.insert(0, str(TESTES))
from test_placa_navegador import NODE, ambiente, tem_playwright  # noqa: E402


@unittest.skipUnless(NODE, "Node.js não encontrado")
class TestEscuro(unittest.TestCase):
    def test_scan_e_navegador(self):
        with tempfile.TemporaryDirectory() as pasta:
            zip_ = str(Path(pasta) / "gravacao.zip")
            r = subprocess.run([NODE, str(TESTES / "escuro_scan.js"), "40", zip_], capture_output=True, text=True, timeout=120)
            self.assertEqual(r.returncode, 0, r.stderr or r.stdout)
            if not tem_playwright():
                self.skipTest("a leitura do scan passou; Playwright não encontrado para o resto")
            processos = {nome: subprocess.Popen([NODE, str(TESTES / "navegador_escuro.js"), *args], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, env=ambiente())
                         for nome, args in {"computador": [zip_], "celular": ["celular"]}.items()}
            for nome, p in processos.items():
                saida, erro = p.communicate(timeout=150)
                with self.subTest(nome):
                    linhas = [l for l in saida.splitlines() if l.startswith("{")]
                    self.assertTrue(linhas, erro or saida)
                    self.assertEqual(json.loads(linhas[-1])["falhas"], [])


if __name__ == "__main__":
    unittest.main()
