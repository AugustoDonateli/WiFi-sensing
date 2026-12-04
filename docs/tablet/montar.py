"""Monta a animação do tablet num arquivo só (funciona sem internet).

    python docs/tablet/montar.py     # escreve docs/tablet/wave-sense-tablet.html

Embute: as fontes da tela (demo/fontes.css), as leituras reais da gravação de 15/10/2026 (dados.json,
pessoa cruzando a 1,5 m, com o estado do detector), a silhueta (mascara.json) e o contorno (contorno.json).
"""
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[1]
html = (AQUI / "modelo-v2.html").read_text()
for marca, arq in (("/*FONTES*/", RAIZ / "demo" / "fontes.css"), ("/*DADOS*/", AQUI / "dados.json"),
                   ("/*CONTORNO*/", AQUI / "contorno.json"), ("/*MASCARA*/", AQUI / "mascara.json")):
    assert html.count(marca) == 1, marca
    html = html.replace(marca, arq.read_text())
saida = AQUI / "wave-sense-tablet.html"
saida.write_text(html)
print(saida.name, len(html) // 1024, "KB")
