"""Tela do esqueleto ao vivo (ferramentas/esqueleto): leitura das placas, arquivo montado e o fluxo inteiro no navegador.

O sinal destes testes é inventado (simular.js) ou vem das coletas reais de 15/10; nenhum mede acerto de verdade.
Precisa do Node.js; o fluxo no navegador precisa também do Playwright com o Chromium.
    python -m unittest discover -s ferramentas/testes -v
"""

import json
import subprocess
import sys
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ / "ferramentas" / "testes"))
from test_placa_navegador import NODE, ambiente, tem_playwright  # noqa: E402

ESQUELETO = RAIZ / "ferramentas" / "esqueleto"

LEITURA = r"""
const E = require(process.argv[1]), fs = require('fs'), saida = [];
for (const arq of process.argv.slice(2)) {
  const r = new E.Relogio(); let lidas = 0, linhas = 0, ultimo = -1e9, emOrdem = true, atraso = 0;
  for (const l of fs.readFileSync(arq, 'utf8').split('\n').slice(1)) {
    if (!l.trim()) continue; linhas++;
    const i = l.indexOf(','), p = E.lerPacote(l.slice(i + 1)); if (!p) continue; lidas++;
    const pc = Number(l.slice(0, i)), t = r.converter(p.tPlaca, pc);
    if (t <= ultimo - 0.6) emOrdem = false; ultimo = t; atraso = Math.max(atraso, pc - t);
  }
  saida.push({ linhas, lidas, emOrdem, atraso });
}
console.log(JSON.stringify(saida));
"""


class TestMontagem(unittest.TestCase):
    def test_arquivo_unico_esta_em_dia(self):
        sys.path.insert(0, str(ESQUELETO))
        import montar
        self.assertEqual((ESQUELETO / "esqueleto-ao-vivo.html").read_text(encoding="utf-8"), montar.montar(),
                         "rode: python ferramentas/esqueleto/montar.py")


@unittest.skipUnless(NODE, "Node.js não encontrado")
class TestLeitura(unittest.TestCase):
    def test_le_as_coletas_reais(self):
        arquivos = sorted((RAIZ / "dados" / "brutos").glob("*.csv"))
        r = subprocess.run([NODE, "-e", LEITURA, str(ESQUELETO / "aprender.js"), *map(str, arquivos)],
                           capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)
        for arq, x in zip(arquivos, json.loads(r.stdout)):
            with self.subTest(arq.name):
                self.assertEqual(x["lidas"], x["linhas"])
                self.assertTrue(x["emOrdem"])
                self.assertLess(x["atraso"], 1.0)      # a USB atrasou menos de 1 s; se a coluna do relógio mudar, isto quebra


@unittest.skipUnless(tem_playwright(), "Node.js com Playwright não encontrado")
class TestTela(unittest.TestCase):
    def rodar(self, *args):
        return subprocess.Popen([NODE, str(RAIZ / "ferramentas" / "testes" / "navegador_esqueleto.js"), *args],
                                stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, env=ambiente())

    def test_aprende_so_quando_ha_o_que_aprender(self):
        processos = {"com sinal do corpo": self.rodar(), "sinal sem relação": self.rodar("surdo")}
        for nome, p in processos.items():
            with self.subTest(nome):
                saida, erro = p.communicate(timeout=240)
                linhas = [l for l in saida.splitlines() if l.startswith("{")]
                self.assertTrue(linhas, erro or saida)
                self.assertEqual(json.loads(linhas[-1])["falhas"], [])


if __name__ == "__main__":
    unittest.main()
