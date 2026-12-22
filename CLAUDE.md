# Wave Sense: instruções para sessões do Claude

Projeto de iniciação científica de **Augusto Donateli Simões e Daniel Elias Cardoso**, com orientação de **Diego Barcelos Rodrigues** (Ifes, Campus Cachoeiro de Itapemirim): detectar movimento humano sem câmera, medindo o CSI do Wi-Fi com duas placas ESP32.

## Onde o projeto está

- **Feiras:** 1º lugar na feira de ciências da escola (JACITEC, out/2026) e apresentado na **Fecinc 2026** (2 a 4/12, Ifes Vila Velha), com muito boa recepção.
- **Agora:** o orientador quer inscrever o projeto como **projeto de extensão do campus** (projeto oficial, possível bolsa e certificado).
- **Direção desde 22/12/2026:** além da extensão, o Augusto quer algo ao vivo e visual: a **pessoa andando dentro do quarto dele escaneado em 3D, mesmo atrás da parede**. A ideia escolhida é o **esconde-esconde no escuro**, com plano em [`docs/plano-no-escuro.md`](docs/plano-no-escuro.md): uma etapa de cada vez, combinando antes de começar cada uma.
- **O que vem depois:** está em [`docs/proximos-passos.md`](docs/proximos-passos.md): placa de 5 GHz (ESP32-C5), detecção através de parede com visualização 2D, sessões de coleta para a taxa de acerto e um artigo.

## Ao começar

1. Leia `docs/proximos-passos.md` e o fim de `docs/decisoes.md` (a história do projeto, com datas).
2. Pergunte ao Augusto o que aconteceu desde a última anotação: ele pode ter testado coisas sem avisar.
3. Antes de mexer no firmware ou na tela, leia `firmware/README.md` e `demo/README.md`.

## Branches e site

- A branch principal do GitHub (`claude/wave-sense-jacitec-implementation-aa5on0`) é a que o **Vercel publica**. O trabalho desde 24/11 está em `claude/firmware-v2-feira-vitoria`. Levar uma para a outra mexe no site publicado: peça autorização antes.
- A branch `codex/csi-pose-experimental` tem o laboratório de **pose 2D dos braços** (CSI + vídeo como gabarito), de outubro. Os vídeos e gabaritos ficam no computador do Augusto, fora do Git. Veja `docs/proximos-passos.md`, item 3a.

## Regras que não mudam

- **Dados:** nunca invente número, gráfico ou resultado. O que é simulação ou ilustração aparece marcado como tal. Resultado novo só depois de medido, e sempre com o limite dito junto (quantas gravações, onde).
- **IA:** o regulamento da Fecinc (itens 9 a 11) exige declarar o uso de IA; imagens e gráficos feitos com IA levam a frase "Fonte: desenvolvido pelo autor utilizando inteligência artificial generativa". Mantenha a seção "Quem fez o quê" do README verdadeira.
- **Autoria:** os textos que vão para avaliação (banner, resumo, artigo) precisam passar pelas palavras dos alunos. Ajude a escrever, revisar e explicar, mas deixe claro o que precisa da revisão deles.
- **Jeito de falar com o grupo:** em português, curto e claro, com passo a passo quando for mexer em placa. Eles não são da área; explique o porquê das coisas sem jargão.

## Comandos

- Testes (sem placa): `python -m unittest discover -s ferramentas/testes`
- Firmware: ESP-IDF v5.5.5, `idf.py set-target esp32 && idf.py build` em `firmware/transmissor` e `firmware/receptor`; os `.bin` prontos ficam em `firmware/binarios/` (gravar pelo Chrome em https://espressif.github.io/esptool-js/, endereço `0x0`).
- Esqueleto ao vivo: editar `ferramentas/esqueleto/modelo.html`, `aprender.js` ou `simular.js` e rodar `python ferramentas/esqueleto/montar.py`.
- Banner: `docs/banner-fecinc/` (veja o README da pasta). Animação do tablet: `docs/tablet/`.
