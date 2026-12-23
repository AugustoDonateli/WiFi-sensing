# Próximos passos (depois da Fecinc 2026)

Escrito em 04/12/2026, no fim da Fecinc. O projeto foi muito bem recebido (as dinâmicas e a apresentação fluida foram o que mais chamou atenção), e o orientador quer **inscrever o Wave Sense como projeto de extensão do campus** (projeto oficial, com chance de bolsa e certificado). Nada aqui é para já: é a lista para não esquecer.

## 1. Projeto de extensão no campus

- Esperar o modelo do orientador (plano de trabalho, objetivos, cronograma, público).
- O que já temos e serve de base: o banner da Fecinc, `docs/decisoes.md` (a história do projeto) e os resultados em `docs/banner-fecinc/fig/numeros.json`.
- Uma extensão pede **público e ação com a comunidade**: as dinâmicas do estande (Travessia, Escutar o Wi-Fi, Estátua) já são uma oficina pronta para levar a escolas.

## 2. Placa de 5 GHz (ESP32-C5)

- **Por quê:** a 5 GHz quase não tem Bluetooth, micro-ondas nem pedidos de celular, e há mais canais livres. A onda é menor (~6 cm), então percebe movimentos menores. O orientador também recomenda.
- **O que comprar:** 2 placas ESP32-C5 (por exemplo, a Waveshare ESP32-C5 na Amazon Brasil, ~R$ 190 cada em 25/11/2026; conferir preço e prazo).
- **O que falta no código:** adaptar o firmware v2 para o C5 (outro formato de CSI e a escolha da faixa de 5 GHz). Canais sem radar no Brasil: 36 a 48 e 149 a 165. A própria Espressif tem um exemplo com duas C5 em 5 GHz (`esp-csi/examples/esp-crab`).
- **Vira pesquisa:** medir 2,4 GHz × 5 GHz na mesma sala e com a mesma pessoa (perda de pacotes, tremor, alcance, parede). É uma pergunta boa para o artigo.

## 3. Através da parede, em 2D

São duas ideias diferentes de "2D". Vale escolher com o orientador por qual começar.

### 3a. A posição dos braços (já começado, em outubro)

- **Onde está:** branch `codex/csi-pose-experimental` (15 e 16/10/2026, feita em outra ferramenta). Tem um laboratório completo em `ferramentas/pose/`: prepara o CSI, importa o esqueleto do vídeo (OpenPose), sincroniza rádio e vídeo, treina uma rede pequena e avalia em outra sessão. Também tem um firmware de teste que marca no CSI os apertos do botão BOOT, para sincronizar com a filmagem (`firmware/PILOTO-BOOT.md`).
- **A ideia:** gravar o CSI e um vídeo ao mesmo tempo; o vídeo vira o gabarito (onde estão ombros, cotovelos e punhos); a rede aprende a prever essas posições só com o CSI.
- **Estado em 16/10:** o código estava pronto e testado com dados inventados, mas **não havia modelo treinado com dados reais**, porque ainda faltava a gravação sincronizada com gabarito. Augusto gravou depois um vídeo mexendo o braço, com o braço rastreado. **Esse vídeo e os gabaritos não estão no repositório** (as pastas `dados/pose/`, `modelos/pose/` e `resultados/pose/` ficam só no computador). Trazer para continuar.
- **Atenção, firmware:** o laboratório de pose só aceita o formato do firmware oficial (HT40, 384 números por pacote). O firmware v2 manda outro formato (HT20, 128 números). Para gravar sessões de pose, usar o firmware oficial ou adaptar `ferramentas/pose/data.py`. O v2 pode ajudar a pose (mais pacotes por segundo), mas precisa dessa adaptação.
- **Realista:** com uma placa que fala e uma que escuta, cada uma com uma antena, a pesquisa publicada usa mais antenas ou mais caminhos (o csi-pose usa 9 caminhos com 6 placas). Uma escada possível: primeiro **classificar** poucos gestos (braço em cima, embaixo, de lado) em sessões separadas; depois tentar as coordenadas; depois a parede; e testar a 5 GHz.

### 3b. Onde a pessoa está na sala (planta vista de cima)

- **O limite de hoje:** com uma placa que fala e uma que escuta há um caminho só. Dá para saber *se* alguém cruzou a linha, não *onde* a pessoa está na sala.
- **O caminho:** várias placas em volta da sala, formando muitos caminhos cruzados. Cada caminho diz se foi atravessado; juntando todos, dá para montar uma imagem de onde está a pessoa. A técnica se chama **imagem por tomografia de rádio** (WILSON; PATWARI, 2010), e com CSI fica melhor que só com a força do sinal.
- **Custo:** de 4 a 8 placas ESP32 comuns. Primeiro numa sala, sem parede; depois com a parede.
- **Na tela:** uma planta da sala vista de cima, com a pessoa aparecendo como uma mancha que se move. A cena "Caminhos" da animação do tablet (`docs/tablet/`) já tem esse visual.

### 3c. Decisões de 10/12/2026

- **O grupo quer fazer o 2D e passar para 5 GHz.** O campus tem algumas placas de 5 GHz. **Falta saber o modelo e quantas são** (ESP32-C5? Raspberry Pi? outro?), porque o programa muda conforme o modelo.
- **Montagem preferida:** as placas conversando entre si, cada uma falando e escutando em turnos. Com N placas há N×(N−1)/2 caminhos (4 placas: 6; 6 placas: 15), bem mais que com um roteador no meio (N caminhos).
- **Roteador (opcional):** o grupo tem um roteador de fibra da Vivo (MitraStar GPT-2741GNAC-N2, dual band 2,4/5 GHz). Serve como transmissor para várias placas ao mesmo tempo (cada placa manda ping e mede a resposta, como no exemplo `csi_recv_router` da Espressif) e mostra que funciona com o Wi-Fi de uma casa comum. Usar sem a fibra ligada, com o "Smart Wi-Fi" desligado, canal fixo em 5 GHz (36 a 48) e 20 MHz. Medir CSI no próprio roteador não dá (sistema travado pela operadora).

### 3e. Correção de rumo, ainda em 22/12/2026 (vale esta; o item 3d ficou como registro)

**A ideia foi escolhida: o esconde-esconde no escuro. O plano completo está em [`plano-no-escuro.md`](plano-no-escuro.md).** Seguir as etapas na ordem, uma de cada vez, combinando com o Augusto antes de começar cada uma.

- **A cena que ele quer:** a do vídeo do MIT (a pessoa vai para trás da parede e o esqueleto continua), dentro do **quarto dele escaneado em 3D com o iPhone**, que dá para girar na tela, com a parede transparente.
- **Prioridade (escolha dele): a pessoa andando no lugar certo**, e não os braços exatos. Braços medidos atrás da parede ficam para uma fase 2, incerta com ESP32.
- **Como seria:** câmera vendo, esqueleto da câmera; atrás da parede, o Wi-Fi assume e o boneco muda de cor. Atrás da parede, só a posição seria medida; o movimento das pernas seria animação, e isso precisa ser dito a quem assiste.
- **Ele não gostou** do corpo desenhado com as linhas do Wi-Fi (tela `ferramentas/esqueleto/`). Não pedir para testar. O que dela pode servir: ler câmera e placa no mesmo relógio.
- **Limites a lembrar:** uma pessoa por vez; quem fica parado some; mudar móveis pede ensinar de novo; serão 5 placas (escolha dele em 23/12; a conta e o modelo estão no plano). Não comprar as 3 que faltam antes de a prova passar com as 2 atuais.
- **Etapa 1 pronta para ele ver:** `demo/escuro/`. Ele aprovou o visual. Falta escanear o quarto com o Stray Scanner e abrir na página.
- **Etapa 2, metade feita (23/12):** o firmware em grupo e a tela `demo/escuro/fios.html` estão prontos e testados só com placas de mentira. **O próximo passo é dele:** gravar nas 2 placas e fazer a prova de 10 minutos ([`tutorial-grupo.md`](tutorial-grupo.md)).

**Como a ideia se formou (conversa de 22/12):**

- **Preferida dele: o esconde-esconde.** Também gostou de voltar no tempo e de apontar o iPhone para a parede (este por último).
- **Visual:** tudo preto e o lugar feito de pontinhos, como no jogo *Scanner Sombre* (inspiração, não cópia). Proposta: quem se mexe acende os pontos em volta; quem para, apaga. Assim o limite do sistema (só percebe movimento) vira a regra do jogo.
- **Requisito novo, dele: dar para mostrar a um professor e concorrer em edital.** Então não pode depender da casa dele. Proposta: um kit de 6 placas que se monta em qualquer sala, o lugar escaneado na hora com o iPhone, e uma gravação real aberta por link para quem não pode ver ao vivo.
- **Ensinar o lugar é preciso:** na simulação, sem ensinar erra mais que o chute. A saída é o próprio scan ensinar (ver o plano). O Ghostline (6 ESP32-S3, sem treino) acertou com até 2 m em cerca de metade das vezes, pelo resumo. Serve também como pergunta de pesquisa para o edital.

### 3d. Decisões de 22/12/2026

Passadas as feiras, o Augusto quer levar o projeto para um lado mais pessoal: algo **ao vivo e visual**, que reage na hora.

- **Alvo principal: o esqueleto ao vivo, só com Wi-Fi, através da parede.** É a continuação do que começou em outubro (3a). A referência é o RF-Pose (MIT, 2018); não é da NASA. O da NASA é o FINDER, que acha batimentos e respiração.
- **O "ir além": o fantasma na sala.** O quarto escaneado em 3D com o iPhone, e o corpo de luz aparecendo nele ao vivo. Depois, voltar no tempo para ver o rastro.
- **Pronto em 22/12:** a tela `ferramentas/esqueleto/esqueleto-ao-vivo.html`, que resolve o que travou em outubro (casar vídeo e Wi-Fi no mesmo relógio): a mesma página lê a webcam e a placa, grava, treina e mostra ao vivo. **Falta usar com as placas de verdade.**
- **Orçamento: cerca de R$ 150.** Ordem combinada com os números da simulação (tabela no README da pasta):
  1. testar com as 2 placas que já existem, sem gastar nada;
  2. se passar do chute, comprar um **kit de 3 ESP32 comuns** (visto a ~R$ 136 no Mercado Livre; conferir) e chegar a 5 placas e 10 caminhos;
  3. as placas de 5 GHz ficam para depois: uma ESP32-C5 custava mais de R$ 150 em novembro, e na simulação trocar só a frequência, com 2 placas, não ajudou. As do campus continuam valendo se o modelo servir (falta uma foto delas).
- **Depois do primeiro teste real:** firmware em que várias placas falam em turnos; pose em 3D (a tela já guarda os pontos em 3D da câmera); a sala escaneada.
- **Descartadas por ele:** fotografar objeto parado com Wi-Fi, radar de tela redonda, pintar o Wi-Fi com LED, sala como instrumento.
- **Achado de passagem:** nas gravações de 15/10, o ritmo de quem anda (a velocidade do eco) aparece mesmo atrás da parede. É uma gravação só; pode ajudar o esqueleto e o fantasma.

## 4. Rigor (para a extensão e para o artigo)

- Fazer as sessões de coleta que faltam (`experimentos/protocolo.md`): umas para ajustar o detector, outras só para testar, com várias pessoas e lugares. Daí sai a **taxa de acerto**, que hoje ainda não existe.
- Medir o firmware v2 contra o oficial numa sala cheia (pacotes por segundo) e o refletor de alumínio a 6, 9 e 12 cm.
- Artigo: escolher a revista ou o evento com o orientador antes de escrever (formato e língua mudam tudo).

## 5. Pendências pequenas

- Levar a branch `claude/firmware-v2-feira-vitoria` para a branch principal, para o site no Vercel ficar atualizado (o Vercel publica só a principal).
- Trocar o título do README ("JACITEC 2026") e gerar de novo o `docs/colinha.pdf`.
- Confirmar com o grupo como o firmware v2 se saiu nas placas e na feira, e anotar em `docs/decisoes.md`.

## Referências

WILSON, J.; PATWARI, N. Radio tomographic imaging with wireless networks. **IEEE Transactions on Mobile Computing**, v. 9, n. 5, p. 621-632, 2010.

ZHAO, M. et al. Through-wall human pose estimation using radio signals. **IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)**, 2018.
