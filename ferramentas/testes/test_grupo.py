"""Placas em grupo (firmware/grupo e demo/escuro/fios.html), sem nenhuma placa.

O rodízio (firmware/comum/ws_grupo.c) é o mesmo código que vai para a placa, compilado para o computador e testado
com placas de mentira. Isso confere as regras; não confere o rádio. Precisa do gcc e do Node.js; o uso da tela
precisa também do Playwright com o Chromium.
    python -m unittest discover -s ferramentas/testes -v
"""

import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

TESTES = Path(__file__).resolve().parent
RAIZ = TESTES.parent.parent
sys.path.insert(0, str(TESTES))
from test_placa_navegador import NODE, ambiente, tem_playwright  # noqa: E402

CENARIOS = ["tamanhos", "prova", "perdas", "numeros", "canais", "duas_telas", "leitor"]


@unittest.skipUnless(NODE and shutil.which("gcc"), "Node.js ou gcc não encontrado")
class TestGrupo(unittest.TestCase):
    def test_rodizio_e_tela(self):
        with tempfile.TemporaryDirectory() as pasta:
            prog, usb = str(Path(pasta) / "grupo"), Path(pasta) / "usb.txt"
            subprocess.run(["gcc", "-std=gnu11", "-Wall", "-Wextra", "-Werror", "-O2", "-I", str(RAIZ / "firmware/comum"), str(TESTES / "grupo_simulado.c"),
                            str(RAIZ / "firmware/comum/ws_grupo.c"), "-lm", "-o", prog], check=True)
            comandos = {c: [NODE, str(TESTES / "grupo_cenarios.js"), prog, c] for c in CENARIOS}
            if tem_playwright():
                usb.write_bytes(subprocess.run([prog, "5", "640", "0.05", "0.2", "5", "0,0,liga", "1,1,tela"], check=True, capture_output=True).stdout)
                comandos["tela"] = [NODE, str(TESTES / "navegador_fios.js"), str(usb)]
            processos = {n: subprocess.Popen(c, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, env=ambiente()) for n, c in comandos.items()}
            for nome, p in processos.items():
                saida, erro = p.communicate(timeout=150)
                with self.subTest(nome):
                    linhas = [l for l in saida.splitlines() if l.startswith("{")]
                    self.assertTrue(linhas, erro or saida)
                    self.assertEqual(json.loads(linhas[-1])["falhas"], [])


if __name__ == "__main__":
    unittest.main()
