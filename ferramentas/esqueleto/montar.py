"""Junta a tela do esqueleto num arquivo só, para abrir com dois cliques.

    python ferramentas/esqueleto/montar.py     # escreve ferramentas/esqueleto/esqueleto-ao-vivo.html
"""
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[1]


def montar() -> str:
    html = (AQUI / "modelo.html").read_text(encoding="utf-8")
    for marca, arq in (("/*FONTES*/", RAIZ / "demo" / "fontes.css"), ("/*APRENDER*/", AQUI / "aprender.js"),
                       ("/*SIMULAR*/", AQUI / "simular.js")):
        assert html.count(marca) == 1, marca
        html = html.replace(marca, arq.read_text(encoding="utf-8"))
    return html


if __name__ == "__main__":
    saida = AQUI / "esqueleto-ao-vivo.html"
    saida.write_text(montar(), encoding="utf-8")
    print(saida.name, saida.stat().st_size // 1024, "KB")
