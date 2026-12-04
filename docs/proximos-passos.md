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

- **O limite de hoje:** com uma placa que fala e uma que escuta há um caminho só. Dá para saber *se* alguém cruzou a linha, não *onde* a pessoa está na sala.
- **O caminho para 2D:** várias placas em volta da sala, formando muitos caminhos cruzados. Cada caminho diz se foi atravessado; juntando todos, dá para montar uma imagem de onde está a pessoa. A técnica se chama **imagem por tomografia de rádio** (WILSON; PATWARI, 2010), e com CSI fica melhor que só com a força do sinal.
- **Custo:** de 4 a 8 placas ESP32 comuns (as baratas servem para começar). Primeiro em 2D numa sala, sem parede; depois com a parede.
- **Na tela:** uma planta da sala vista de cima, com a pessoa aparecendo como uma mancha que se move. A cena "Caminhos" da animação do tablet (`docs/tablet/`) já tem esse visual.

## 4. Rigor (para a extensão e para o artigo)

- Fazer as sessões de coleta que faltam (`experimentos/protocolo.md`): umas para ajustar o detector, outras só para testar, com várias pessoas e lugares. Daí sai a **taxa de acerto**, que hoje ainda não existe.
- Medir o firmware v2 contra o oficial numa sala cheia (pacotes por segundo) e o refletor de alumínio a 6, 9 e 12 cm.
- Artigo: escolher a revista ou o evento com o orientador antes de escrever (formato e língua mudam tudo).

## 5. Pendências pequenas

- Levar a branch `claude/firmware-v2-feira-vitoria` para a branch principal, para o site no Vercel ficar atualizado (o Vercel publica só a principal).
- Trocar o título do README ("JACITEC 2026") e gerar de novo o `docs/colinha.pdf`.
- Confirmar com o grupo como o firmware v2 se saiu nas placas e na feira, e anotar em `docs/decisoes.md`.

## Referência

WILSON, J.; PATWARI, N. Radio tomographic imaging with wireless networks. **IEEE Transactions on Mobile Computing**, v. 9, n. 5, p. 621-632, 2010.
