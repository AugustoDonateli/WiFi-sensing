# Wave Sense — Wi-Fi Sensing com ESP32 (JACITEC 2026)

Protótipo experimental para investigar se alterações no CSI (*Channel State Information*) do Wi-Fi permitem detectar movimento humano sem câmeras. Não é um dispositivo médico.

**Autores:** Augusto Donateli Simões e Daniel Elias Cardoso · **Orientação:** Diego Barcelos Rodrigues · Instituto Federal do Espírito Santo (Ifes) – Campus Cachoeiro de Itapemirim.

## Quem fez o quê e uso de inteligência artificial

**A equipe:**
- escolheu o tema e os objetivos da pesquisa;
- comprou as placas, gravou os programas e testou tudo nas placas ESP32;
- fez todas as coletas de dados (sessão de 15/10/2026), que geram os números e os gráficos;
- fez as escolhas do projeto (visual da tela, sons, jogos, estande, refletor de alumínio), registradas em [docs/decisoes.md](docs/decisoes.md);
- revisou e testou o que a IA produziu e apresentou o projeto nas feiras.

**Inteligência artificial generativa** (regulamento da Fecinc, itens 9, 10 e 11):

| Onde | Como a IA foi usada |
|---|---|
| Programas das placas, da análise e da tela (`firmware/`, `ferramentas/`, `demo/`) | Escritos com apoio do assistente Claude (Anthropic), a partir dos exemplos oficiais da Espressif (ESP-CSI). |
| Figuras do banner e dos documentos | Geradas por programas escritos com apoio do Claude, a partir dos dados coletados pela equipe. |
| Ilustração do topo do banner | Silhueta gerada com Higgsfield (GPT Image 2.6); linhas desenhadas por programa. |
| Imagens de ideia do estande (`docs/estande.md`) | Geradas com Higgsfield só para o grupo visualizar; não vão para o banner nem para a tela. |
| Textos e documentos | Redação e revisão com apoio do Claude. |

Fonte de cada elemento da tabela: desenvolvido pelo autor utilizando inteligência artificial generativa.

**Os dados são reais e foram medidos pela equipe** (`dados/brutos/`). Nenhum número ou gráfico foi inventado ou simulado; o que é simulação aparece marcado como simulação.

Os commits deste repositório aparecem com o autor "Claude" porque foram feitos nas sessões de trabalho com o assistente. Os testes nas placas, as coletas e as decisões ficam registrados em [docs/decisoes.md](docs/decisoes.md) e no diário de bordo da equipe.

## Status

- [ ] Inscrição na JACITEC enviada
- [x] Placas compradas (2× ESP32 DevKit USB-C/CP2102)
- [x] Placas recebidas
- [x] ESP-IDF v5.5.5 instalado no Windows (`idf.py --version` funcionando)
- [x] Exemplos `csi_send` e `csi_recv` compilados no Windows (15/10)
  - Já verificado no ambiente da IA: os dois compilam com ESP-IDF v5.5.5 para `esp32` (Linux, 13/10)
- [x] Firmware gravado nas duas placas (15/10; placa A vai para 50 pacotes/s)
- [x] Primeira captura de CSI salva em arquivo (15/10, sessão S0 de teste em casa)
- [ ] Script Python lendo e plotando o CSI de uma coleta real
  - Ferramentas prontas e testadas sem placa: `ferramentas/` (captura, leitura do formato, gráficos, detector, avaliação, classificador, pôster)
- [ ] Coletas: vazio / pessoa parada / pessoa caminhando
- [ ] Detecção de movimento simples funcionando e medida
- [ ] Site da demonstração publicado no Vercel (configurado; falta o primeiro deploy, ver `docs/publicar-vercel.md`)
- [ ] (Opcional) Classificador, testes de distância/parede, queda simulada
- [x] Apresentado na **Fecinc 2026** (2 a 4/12): muito bem recebido; o orientador quer inscrever como projeto de extensão do campus
- [ ] Próximos passos: [docs/proximos-passos.md](docs/proximos-passos.md) (5 GHz, parede em 2D, taxa de acerto, artigo)
- [x] Apresentado na feira de ciências: **1º lugar**, classificado para a feira de Vitória
- [x] Firmware próprio v2 (`firmware/`): compila e a tela foi testada com placa simulada
  - [ ] Testado nas placas de verdade (roteiro em `docs/interferencia.md`)

Só marcar um item depois de testado de verdade.

**Guia visual do projeto** (como tudo funciona, montagem, roteiro e diagnóstico): https://claude.ai/artifact/AcvB5VyiEJGQ9GKH4tYRUK

## Documentos

- [Decoração do estande](docs/estande.md): conceito "A sala que percebe", planta, ideias com impressão 3D, custos e calendário
- [Apresentação no estande](docs/apresentacao.md): montagem, roteiros de 30 s, 3 min e avaliador, jogos que explicam, perguntas difíceis
- [Inscrição na JACITEC](docs/inscricao-jacitec.md): regras do edital e os textos do formulário
- [Decisões do grupo](docs/decisoes.md): o que já foi decidido e o que falta
- [Plano do código](docs/plano-de-codigo.md): o que existe, o que falta e por quê
- [Banner da Fecinc 2026](docs/banner-fecinc/README.md): o PDF para a gráfica (90 × 120 cm), de onde vem cada parte e como mudar
- [Interferência na feira](docs/interferencia.md): o que aconteceu na feira de 22/10, o refletor de alumínio, o que comprar se precisar e o roteiro do dia
- [Firmware v2](firmware/README.md): o firmware próprio das placas A e B, como gravar pelo Chrome e o que mudou
- [Tutorial: gravar as placas](docs/tutorial-gravar.md): passo a passo pelo Chrome, sem instalar nada
- [Erros prováveis](docs/erros-provaveis.md): o que pode dar errado em cada etapa e como resolver
- [Protocolo de coleta](experimentos/protocolo.md) e [registro de coletas](experimentos/registro_coletas.csv)
- [Ferramentas](ferramentas/README.md): capturar, plotar, medir o detector, classificador e pôster
- [Tela de demonstração](demo/README.md): `demo/index.html` (simulação, gravação e placa USB) · versão no claude.ai: https://claude.ai/artifact/1q55pHmnJivTx6Z7pzt68o
- [Publicar no Vercel](docs/publicar-vercel.md): o link para mandar aos amigos

## Hardware escolhido

| Item | Qtd. | Observação |
|---|---|---|
| ESP32 DevKit "clássico" (módulo tipo WROOM-32), USB-C, ponte USB-serial CP2102 | 2 | Uma transmite (`csi_send`), outra recebe e mede o CSI (`csi_recv`). O ESP32 clássico está na lista oficial de chips suportados pelo ESP-CSI. |
| Cabo USB de **dados** com ponta USB-C | 1 (mínimo) | Serve para gravar as duas placas, uma de cada vez, e depois fica no receptor. Um segundo cabo é conveniência. |
| Carregador de celular ou power bank | 1 | Alimenta o transmissor depois de gravado (não precisa de dados). |
| Colchonete | 1 | Só na etapa de queda simulada. Emprestar. |

**Não é necessário:** roteador, sensores extras, protoboard, solda, display ou buzzer.

**Como saber se o cabo transmite dados:** ligar um celular no PC com o cabo. Se o celular mostrar a notificação de USB (opções como "Transferência de arquivos") ou aparecer no Explorador de Arquivos, o cabo tem dados. Com a placa: ela deve aparecer no Gerenciador de Dispositivos em "Portas (COM e LPT)" como "Silicon Labs CP210x ... (COMx)".

## Ambiente (Windows)

- ESP-IDF **v5.5.5**, instalador offline oficial: https://dl.espressif.com/dl/esp-idf/
- ESP-CSI oficial: https://github.com/espressif/esp-csi (exemplos em `examples/get-started`)
- A configuração dos exemplos foi gerada com ESP-IDF 5.5.0. Alvo de compilação: `esp32`.
- O receptor envia linhas `CSI_DATA,...` pela UART a 921600 baud.
- Desde 24/11 há um firmware próprio para as duas placas em `firmware/` (mesmo formato `CSI_DATA`, mais diagnóstico e troca de canal pela tela). Os exemplos oficiais continuam funcionando com a tela.

## Referências

- Guia de instalação no Windows (v5.5): https://docs.espressif.com/projects/esp-idf/en/v5.5/esp32/get-started/windows-setup.html
- Exemplos get-started do ESP-CSI: https://github.com/espressif/esp-csi/tree/master/examples/get-started
