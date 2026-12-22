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
- **Descobrir junto:** se o aplicativo salva o caminho do iPhone com a hora. O Stray Scanner parece salvar; falta abrir um arquivo de verdade. Se não salvar, a webcam ensina o cômodo que ela vê.
- **Prova:** o Augusto olha e diz "é isso".

### 2. As placas conversando em grupo (R$ 0 e depois umas 3 placas)
- **Claude:** firmware novo em que toda placa fala e escuta, em rodízio. Com 5 placas são 10 fios. Cada placa manda junto o que ouviu das outras, então só uma precisa de cabo no notebook. Pela conta, isso ocupa uns 4% do ar.
- **Augusto:** gravar nas 2 placas que já tem. **Só comprar as outras 3 depois que essas 2 funcionarem.**
- **Prova:** os 10 fios chegando pelo menos 15 vezes por segundo, durante 10 minutos.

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

Umas 3 placas ESP32 comuns, iguais às que já temos. Um kit de 3 foi visto por cerca de R$ 136; conferir o preço na hora. Carregadores e cabos: usar os de celular. Power bank só na etapa 6, testando antes, porque alguns desligam sozinhos com aparelho que gasta pouco.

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
