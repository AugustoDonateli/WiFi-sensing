# Plano: o esconde-esconde no escuro

Escrito em 22/12/2026, depois que o Augusto escolheu a ideia. "No escuro" é um nome provisório.

## O que é

Um lugar escaneado com o iPhone vira uma nuvem de pontinhos que gira na tela. Uma pessoa anda por ele, inclusive atrás da parede, e o Wi-Fi mostra ao vivo onde ela está: os pontos em volta dela acendem. Quem congela, some. Isso vira um esconde-esconde: um se esconde, o outro procura olhando a tela.

**Pronto quer dizer:** montar em qualquer lugar em cerca de 15 minutos, com 5 placas, e alguém que nunca viu o projeto conseguir jogar.

## A descoberta que mudou o plano

A ideia era o kit funcionar sem aprender o lugar. Na **simulação**, isso não deu certo: errou mais do que chutar o meio da casa. Com alguém andando ali por 1 ou 2 minutos para ensinar, o erro caiu para cerca de meio metro (`ferramentas/simulacao-posicao/`).

**A saída: escanear já é ensinar.** Quem escaneia anda pelo lugar com o iPhone na mão, e o iPhone sabe onde está a cada instante. Se as placas estiverem ligadas nessa hora, a mesma caminhada faz o 3D e ensina o Wi-Fi.

Preço disso: se um móvel mudar de lugar, tem que escanear de novo.

## O que já existe e o que parece novo

- **Já existe:** achar gente através da parede com muitos rádios. Um grupo de Utah fez em 2009 com 34 rádios e cerca de 1 m de erro. O Ghostline fez com 6 ESP32-S3 (lemos só o resumo).
- **Não achamos ninguém que fez:** o scan do celular ensinando o Wi-Fi, com placas baratas, num jogo ao vivo dentro do lugar escaneado. Não achar não prova que não existe: antes de escrever "inédito" em edital, fazer uma busca séria com o orientador.

## As etapas

Cada etapa tem uma prova. Só passa para a próxima se passar na prova.

### 1. O quarto em pontinhos (R$ 0, sem placa)
- **Augusto:** escanear o quarto com um aplicativo gratuito e mandar o arquivo.
- **Claude:** a tela que mostra os pontos, gira e aproxima, com um boneco **de mentira** andando, marcado como simulação. O escuro vem com um botão de intensidade, começando com o quarto fraquinho em vez de tudo preto.
- **Descobrir junto:** se o aplicativo salva o caminho do iPhone com a hora. O código do Stray Scanner mostra que sim; falta abrir um arquivo de verdade.
- **Prova:** o Augusto olha e diz "é isso".
- **Situação em 22/12/2026:** a tela está pronta em `demo/escuro/`, com casa e pessoa inventadas, e já abre o scan do Stray Scanner. Só foi testada com uma gravação fabricada. O Augusto viu e aprovou o visual. **Falta:** o scan do quarto dele. O passo a passo está na própria página, em "Abrir meu scan" (gravar em 5 fps).

### 2. As placas conversando em grupo (R$ 0 e depois mais 3 placas)
- **Claude:** firmware novo em que toda placa fala e escuta, em rodízio, com qualquer número de 3 a 8 placas. Com 5 são 10 fios; com 6, 15. Cada placa manda junto o que ouviu das outras, então só uma precisa de cabo no notebook. Pela conta, isso ocupa uns 4% do ar.
- **Augusto:** gravar nas 2 placas que já tem. **Só comprar as outras depois que essas 2 funcionarem.**
- **Prova:** todos os fios chegando pelo menos 15 vezes por segundo, durante 10 minutos.
- **Situação em 23/12/2026:** o programa está pronto e compilado (`firmware/binarios/wavesense-grupo-esp32.bin`), com a tela que faz a prova (`demo/escuro/fios.html`). O rodízio passou nos testes com placas de mentira. **Ainda não rodou em nenhuma placa de verdade.** Falta o Augusto gravar nas 2 que já tem: [`tutorial-grupo.md`](tutorial-grupo.md).

### 3. Um cômodo só, com a pessoa à vista
- **Augusto e Daniel:** montar as placas, escanear andando e depois gravar outra caminhada, para a prova.
- **Claude:** o programa que aprende e a posição ao vivo na tela.
- **Prova:** na caminhada que ele nunca viu, errar menos que "chutar o meio" e menos que o controle com o sinal fora de hora.

### 4. Atrás da parede (a etapa que decide)
- Dois cômodos. Testar também com uma pessoa **diferente** da que ensinou, e meia hora depois.
- **Prova:** acertar o cômodo em pelo menos 8 de 10 vezes (no chute seriam 5).
- **Se não passar, nesta ordem:** mudar as placas de lugar; usar mais placas; mostrar só em qual cômodo a pessoa está, que já serve para o jogo; tentar 5 GHz com as placas do campus.

### 5. O jogo e o voltar no tempo
- Regras, tempo, placar e a barrinha que volta no tempo.
- **Prova:** duas pessoas de fora jogam sem ninguém explicar mais de uma vez.

### 6. O kit
- Suportes, tomadas ou power banks, e uma tela que guia a montagem passo a passo.
- **Prova:** montar em 3 lugares novos em até 15 minutos cada, anotando o erro de cada um, inclusive quando for ruim.

### 7. Mostrar
- Vídeo curto, link com uma gravação real, artigo e inscrição. O iPhone apontado para a parede fica para depois disto.

## Calendário

- **PIC Jr 2027 (Fapes) e FEBRACE 2027:** inscrições já encerradas, pelo que achamos.
- **MOSTRATEC:** em 2026 a submissão foi em julho. **FEBRACE:** foi até 20 de outubro. As datas de 2027 ainda não saíram; se repetirem, o alvo é ter a etapa 6 pronta **até o fim de junho de 2027**.
- **Projeto de extensão no campus:** pode começar já com a etapa 1 na mão. Ver com o Diego.

## Dinheiro

### Quantas placas e qual modelo

**Quantas: 5, escolha do Augusto em 23/12/2026.** Na simulação, 6 errou um pouco menos e aguentou melhor perder uma placa. O programa aceita de 2 a 8, então dá para acrescentar a sexta depois sem mudar nada. Simulação com dois cômodos e parede no meio (48 testes por linha, `ferramentas/simulacao-posicao/quantas.py`; **nada medido**):

| Placas | Erro típico | Acertou o cômodo | Se uma placa morrer |
|---|---|---|---|
| 4 | 0,67 m | 89% | 1,00 m |
| **5** | **0,55 m** | **94%** | **0,67 m** |
| 6 | 0,45 m | 95% | 0,52 m |
| 7 | 0,42 m | 95% | 0,46 m |
| 8 | 0,40 m | 96% | 0,41 m |

De 7 em diante quase não melhora. Em 5 GHz, a simulação não ficou melhor: com 6 placas, 0,52 m.

**Qual modelo, nesta ordem:**

1. **As placas de 5 GHz do campus, se forem ESP32-C5 e houver 5.** A Espressif põe o C5 em primeiro lugar para CSI ([lista](https://docs.espressif.com/projects/esp-techpedia/en/latest/esp-friends/solution-introduction/esp-csi/esp-csi-solution.html), sem dizer como mediu), e sairia de graça. Falta uma foto delas para saber o modelo.
   - **O que o C5 tem a mais:** fala em 2,4 e em 5 GHz (uma faixa de cada vez) e, no Wi-Fi 6, entrega 245 pontos por medida em 20 MHz; o nosso programa usa 52 do ESP32 comum. O ganho mais provável para nós é fugir do ar cheio de uma feira. A 5 GHz a parede de tijolo costuma segurar mais o sinal.
   - **Para usar:** adaptar o programa (outro formato de CSI) e ter as 5 iguais. O ESP32 comum não ouve 5 GHz, então não dá para misturar nessa faixa.
   - **Se forem BW16 (chip Realtek RTL8720DN), não servem:** também são de 5 GHz, mas a Realtek respondeu em 12/2024 que não oferece o CSI nelas ([fórum](https://forum.amebaiot.com/t/wifi-channel-state-information/3588)).
2. **Senão, ESP32 comum, igual às 2 que já temos.** Está em último na lista da Espressif, mas é o único que nós já testamos: nas gravações de 15/10, percebeu movimento atrás da parede. Comprar 3 (fica com 5).
3. **Se a etapa 4 não passar:** ESP32-C6, ou WROOM-32U com antena de fora. A Espressif diz que a antena externa é melhor que a desenhada na placa ([guia](https://documentation.espressif.com/esp-csi/master/README.md)).

Usar todas iguais: cada modelo entrega o CSI de um jeito.

### Compras

Preços vistos em 22/12/2026, que mudam todo dia. Já temos 2 placas.

| O que comprar | Fica com | Quanto |
|---|---|---|
| **3 ESP32 comuns** | 5 placas | R$ 120 a R$ 160 |
| **4 ESP32 comuns** | 6 placas | R$ 160 a R$ 215 |
| 6 ESP32-C6 (as 2 atuais ficam de fora) | 6 placas | a partir de R$ 384 + frete |
| 6 ESP32-C5 (as 2 atuais ficam de fora) | 6 placas | uns R$ 2.045 + frete |

- **Comum:** R$ 39,90 a R$ 53,70 cada, com frete grátis, no Mercado Livre; R$ 49,90 + frete na [Marino Store](https://www.marinostore.com/wireless-iot/esp-wroom-32). O kit de 3 que tínhamos achado estava indisponível.
- **C6 Super Mini:** R$ 63,93. **C5 oficial:** R$ 340,77. Os dois na [Usina Info](https://www.usinainfo.com.br/esp32/esp32-c5-devkitc-1-n8r4-com-wifi-dual-band-5-ghz-bluetooh-zigbee-e-thread-com-usb-c-9244.html). No AliExpress o C5 aparece bem mais barato, mas com imposto e semanas de espera.
- **Ordem:** comprar as 3 só depois que o firmware novo passar na prova com as 2 atuais. Uma sexta só se as etapas 3 ou 4 pedirem.

Carregadores e cabos: usar os de celular. Power bank só na etapa 6, testando antes, porque alguns desligam sozinhos com aparelho que gasta pouco.

## Regras

- O que for simulado aparece marcado. A posição é medida; o jeito de andar do boneco é desenho.
- Só com quem sabe e aceitou participar: ver gente atrás da parede é assunto sério de privacidade. Perguntar ao Diego se os testes com pessoas precisam passar pelo comitê de ética.
- O scan do quarto do Augusto **não vai para o GitHub** nem para o site.

## O que pode dar errado

| Risco | Quando a gente descobre |
|---|---|
| O iPhone não salva o caminho com a hora | Etapa 1 |
| O relógio do iPhone não casa com o das placas (ideia: começar com "anda, congela" 3 vezes) | Etapa 3 |
| Funciona só com quem ensinou | Etapa 4 |
| Muito Wi-Fi em volta, como na feira | Etapas 4 e 6 |
| Duas pessoas ao mesmo tempo | Fora do plano por enquanto |

## Fontes

- Wilson e Patwari, *See-Through Walls*: https://arxiv.org/abs/0909.5417. O "cerca de 1 metro" vem da [MIT Technology Review](https://www.technologyreview.com/2009/10/01/29714/wireless-network-modded-to-see-through-walls/).
- Ghostline: https://arxiv.org/abs/2610.18764 (só o resumo)
- Celular anotando a posição para mapas de Wi-Fi (a pessoa carrega o aparelho): https://arxiv.org/pdf/2207.02668
- Stray Scanner: https://apps.apple.com/us/app/stray-scanner/id1557051662
- FEBRACE: https://febrace.org.br/calendario/datas-importantes/ · MOSTRATEC: https://mostratec.liberato.com.br/ · [PIC Jr 2027](https://fapes.es.gov.br/media/Editais/PIC_JR_2027%20-.pdf)
