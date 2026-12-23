# No escuro (etapa 1 do plano)

O lugar escaneado vira uma nuvem de pontinhos no escuro. Quem anda acende o que está em volta; quem para, some.

**Hoje a pessoa é inventada.** A casa de exemplo também é. Nada aqui foi medido pelo Wi-Fi ainda; isso começa na etapa 2 do [`plano`](../../docs/plano-no-escuro.md).

Abra o `index.html` com dois cliques. Funciona sem internet, no computador e no celular.

## O que dá para fazer

- **Girar e aproximar** com o dedo ou o mouse. Três jeitos de olhar: Casa, De cima e Por dentro (tocar de novo em "Por dentro" muda de lugar).
- **Tocar no chão:** a pessoa vai até lá, desviando dos móveis e passando pela porta.
- **Congelar** (ou barra de espaço): a pessoa para e some.
- **Laser:** arrastar acende os pontos por um tempo.
- **Voltar no tempo:** arrastar a faixa de baixo.
- **Ajustes:** luz do lugar parado (de tudo preto a bem claro), tamanho dos pontos, erro do Wi-Fi, rastro e as 5 placas com os 10 fios.
- **Abrir meu scan:** `.zip` ou pasta do Stray Scanner, ou um `.ply`. O arquivo é lido no próprio aparelho e não é enviado. O passo a passo para gravar está ali mesmo.

## Arquivos

| Arquivo | Faz o quê |
|---|---|
| `tela.js` | junta tudo: botões, câmera, linha do tempo |
| `desenho.js` | desenha os pontos e o brilho (WebGL2) |
| `luz.js` | de onde a luz chega, com as paredes fazendo sombra; rastro e laser |
| `pessoa.js` | o corpo e o passeio de mentira, com o erro do Wi-Fi |
| `nuvem.js` | acha chão, teto, paredes e por onde dá para andar |
| `iphone.js` | lê o scan do iPhone |
| `casa.js` | a casa de exemplo |

## O que foi testado e o que não foi

- **Testado** (`ferramentas/testes/test_escuro.py`): uma gravação **fabricada** no formato do Stray Scanner, com posições conhecidas. O erro típico de leitura foi menor que 1 mm. A tela foi usada de ponta a ponta no Chromium, em tamanho de computador e de celular.
- **Não testado:** um scan de iPhone de verdade, o Safari e a velocidade num celular real.

O scan do quarto de alguém mostra a casa da pessoa: **não colocar no GitHub**.

## A tela das placas (`fios.html`)

Lê a placa que está no cabo (firmware em grupo, [`firmware/grupo`](../../firmware/README.md#placas-em-grupo-versão-3)) e mostra se cada fio está chegando, com a prova de 10 minutos da etapa 2. Só lê a placa no **Chrome ou no Edge, num computador**. O botão "Ver um exemplo" funciona em qualquer lugar e é simulação.

- `fios.js`: lê as linhas da USB, conta cada fio e faz a prova. Não depende da página, e os testes usam o mesmo arquivo.
- `fios_tela.js` e `fios.css`: a tela.
- **O fio tremer não é a posição da pessoa.** É só quanto o sinal daquele fio variou no último segundo, comparado com o momento mais calmo dele.
