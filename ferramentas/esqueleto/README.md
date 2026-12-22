# Esqueleto ao vivo

Uma tela que tenta desenhar o corpo de uma pessoa **só com o Wi-Fi**. A câmera ensina, o Wi-Fi aprende e, depois, a câmera é desligada.

**Estado (22/12/2026): o programa está pronto e testado com sinal inventado. Ainda não foi usado com as placas de verdade.** Ninguém sabe ainda quanto ele acerta com o sinal real.

## Como usar

Precisa de: notebook com webcam, Chrome ou Edge, internet (o leitor de esqueleto é baixado ao ligar a câmera) e as duas placas com o firmware v2.

1. **Monte.** Placa A de um lado e placa B do outro, a uns 2 m, na altura do peito. A pessoa fica no meio, perto da linha entre as placas. O notebook fica na frente, com a câmera vendo o corpo e os braços abertos.
2. **Abra** `esqueleto-ao-vivo.html` com dois cliques (Chrome ou Edge). Feche a tela principal do Wave Sense antes: só uma página usa a USB por vez.
3. **Conectar a placa** → escolha a placa B (Silicon Labs CP210x).
4. **Ligar a câmera** → permita. O esqueleto aparece em cima da imagem.
5. **Gravar.** Uma voz diz o que fazer com os braços por 90 s. Faça **4 gravações**, sem mudar nada de lugar e sem mais ninguém andando perto.
6. **Treinar.** A tela diz quanto do movimento o Wi-Fi explicou.
7. **Desligar a câmera.** O que continuar se mexendo é só o Wi-Fi.
8. **Salvar gravações**, sempre. O arquivo não tem vídeo: só os pontos do esqueleto e o sinal.

Sem as placas por perto, **Testar sem placa** faz tudo com um sinal inventado a partir da câmera. A tela fica marcada como SIMULAÇÃO; não use isso como resultado.

## Como ler a nota

- **0%** é o mesmo que chutar sempre a mesma pose. **100%** seria perfeito. Pode dar negativo (pior que o chute).
- A nota é medida na **última gravação, que fica fora do treino**.
- O **controle** repete o treino com o sinal fora de hora. Ele tem que ficar perto de 0% ou abaixo. Se subir junto, a nota não vale.
- "Sinal desconhecido" quer dizer que o sinal não parece com nada do treino. O corpo desbota.

## Limites

- **Vale só para aquele lugar, aquela montagem e aquela pessoa.** Mudou uma placa ou um móvel de lugar, grave e treine de novo. Na simulação, trocar os ecos da sala levou a nota a zero.
- **Precisa ter alguém.** Com a sala vazia ele pode desenhar um corpo mesmo assim; não serve para dizer se há gente.
- O firmware oficial (antigo) funciona, mas atrasa o sinal em até 0,5 s na USB. A tela avisa.

## Através da parede

Treine **com a parede já no caminho**: a pessoa, o notebook e a placa B num cômodo, e a placa A no cômodo ao lado. Aprender sem parede e testar com parede não deve funcionar.

## Mais placas ajudam?

Só em **simulação** (sinal inventado, posições sorteadas, 4 sorteios cada, 2 gravações de 70 s para treinar e 1 para medir):

| Placas | Caminhos | Movimento explicado (média) | Pior e melhor |
|---|---|---|---|
| 2 | 1 | 37% | 28% a 44% |
| 3 | 3 | 41% | 34% a 51% |
| 4 | 6 | 52% | 44% a 62% |
| 5 | 10 | 56% | 43% a 66% |
| 2, em 5 GHz | 1 | 15% | 0% a 31% |

A tela já aceita mais de um caminho. Falta o firmware em que várias placas falam em turnos.

## Arquivos

- `aprender.js`: lê o sinal, acerta o relógio da placa com o da página, treina (regressão de kernel) e mede.
- `simular.js`: o sinal inventado. **Nada dele é medida.**
- `modelo.html`: a tela. `montar.py` junta tudo em `esqueleto-ao-vivo.html`.
- Testes: `ferramentas/testes/test_esqueleto.py`.

A ideia de usar a câmera como professora vem do RF-Pose (ZHAO et al., 2018, MIT), que atravessa parede com um rádio próprio e mais de 50 horas de gravação. O leitor de esqueleto é o MediaPipe Pose, do Google.
