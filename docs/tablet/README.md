# Animação do tablet (estande)

**Arquivo para o tablet: [`wave-sense-tablet.html`](wave-sense-tablet.html)** (um arquivo só, ~200 KB, funciona sem internet).
Abra no Chrome e toque uma vez: tela cheia e tela sempre acesa.

Loop de 78 s, em 6 capítulos:

| # | Cena | O que é |
|---|---|---|
| 01 | A onda | Ilustração: o Wi-Fi como onda de ~12 cm, com a régua andando junto. |
| 02 | Caminhos | Ilustração, sala vista de cima: as ondas saem da placa A; os reflexos nas paredes são desenhados pelo método das imagens (a onda refletida é igual à de uma placa-espelho atrás da parede). As barras somam os caminhos em 64 frequências (faixa esticada 15x para aparecer). |
| 03 | Movimento | Ilustração: uma pessoa cruza a linha entre as placas; o caminho direto é bloqueado, surge o caminho pela pessoa e as barras mudam em relação à sala vazia (tracejado). |
| 04 | Sinal real | **Dados reais**: a gravação de 15/10/2026 (pessoa cruzando a 1,5 m), de 15,4 s a 26,2 s, em tempo real, desenhada com a mesma regra da tela do estande. A tela inverte quando o detector real (janela de 2 s) marcou movimento. |
| 05 | Resultados | 7 de 7, 0 alarmes falsos, 3,75 m com parede (dos testes em casa). |
| 06 | Wave Sense | Manchete, nomes e convite, com a pessoa feita de linhas. |

Para gerar de novo: `python docs/tablet/montar.py` (embute `demo/fontes.css`, `dados.json`, `mascara.json` e `contorno.json` no `modelo-v2.html`).
Para conferir um instante: abra com `?t=44` no fim do endereço (congela) ou `?de=36` (começa ali e segue).
