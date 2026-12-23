# Tutorial: o programa novo, com as placas em grupo

Uns 30 minutos: 10 para gravar, 10 para montar e 10 de prova, que roda sozinha. Nada aqui estraga a placa. Se algo der errado, é só gravar de novo.

**É a primeira vez que este programa roda numa placa de verdade.** Até agora só foi testado com placas de mentira, no computador. Pode dar problema, e o resultado ajuda de qualquer jeito.

**Precisa de:**
- o notebook, com o **Chrome** ou o **Edge**;
- as 2 placas;
- o cabo USB-C **de dados** (o mesmo da feira);
- um carregador de celular com outro cabo, para a segunda placa.

## Passo 1: baixar

1. Baixe o programa das placas: [wavesense-grupo-esp32.bin](https://github.com/AugustoDonateli/wifi-sensing/raw/claude/firmware-v2-feira-vitoria/firmware/binarios/wavesense-grupo-esp32.bin). Se o Chrome perguntar, clique em **Manter**.
2. Baixe o projeto: [ZIP](https://github.com/AugustoDonateli/wifi-sensing/archive/refs/heads/claude/firmware-v2-feira-vitoria.zip).
3. Clique com o botão direito no ZIP e escolha **Extrair tudo**. A tela não abre direito de dentro do ZIP.

## Passo 2: gravar nas duas placas

Agora o arquivo é **o mesmo para todas**. Não tem mais A e B.

1. Feche a tela da feira e qualquer programa que use a placa.
2. Ligue **uma** placa no notebook.
3. No Chrome, abra **https://espressif.github.io/esptool-js/**
4. Em **Baudrate**, deixe **921600** e clique em **Connect**.
5. Escolha a porta com **CP210x** no nome e clique em **Conectar**.
6. Clique em **Add File**.
7. Em **Flash Address**, apague o que estiver lá e escreva **`0x0`** (zero, xis, zero).
8. Clique em **Escolher arquivo** e pegue o **`wavesense-grupo-esp32.bin`**.
9. Clique em **Program** e espere chegar a 100%. Não tire o cabo.
10. Clique em **Disconnect** e aperte o botão **EN** da placa.
11. **Confira:** a luz azul pisca devagar, uma vez por segundo. Quer dizer "procurando o grupo".
12. Tire essa placa e repita do item 2 ao 11 com a outra.

## Passo 3: ligar o grupo

1. Ponha uma placa no **carregador**, a uns 2 ou 3 metros do notebook.
2. Ligue a outra no **notebook**.
3. Feche a aba do esptool-js. Só um programa pode usar a placa de cada vez.
4. Na pasta que você extraiu, entre em **demo**, depois em **escuro**, e abra o **`fios.html`** no Chrome. Se abrir em outro navegador: botão direito → Abrir com → Chrome.
5. Clique em **Ligar a placa** e escolha a porta **CP210x**.
6. Espere uns 15 segundos. Devem aparecer as **duas** placas, com um fio entre elas, e a luz azul das duas fica **acesa**.

## Passo 4: pôr o número em cada placa

1. Na lista de placas, clique em **Piscar** na placa 2.
2. A luz da placa 2 pisca bem rápido por uns 6 segundos. Escreva **2** numa fita e cole nela. A outra é a **1**.

Cada placa guarda o seu número, mesmo desligada.

## Passo 5: passar pelo fio

Ande entre as duas placas e olhe a tela: a corda deve tremer. Pare, e ela deve acalmar em 1 ou 2 segundos.

## Passo 6: a prova de 10 minutos

1. Clique em **Começar a prova**.
2. Deixe o notebook ligado e a tela aberta. Pode andar pelo quarto.
3. No fim aparece **Passou** ou **Não passou**. Clique em **Copiar o resultado** e cole aqui na conversa, **nos dois casos**.

**Só compre as outras 3 placas se passar.**

## Se der errado

| O que acontece | O que fazer |
|---|---|
| Nenhuma porta CP210x aparece | O cabo pode ser só de carga. Use o mesmo da feira. |
| "Não consegui abrir a placa" | Outra aba ou programa está usando a placa. Feche o esptool-js e a tela da feira. |
| Fica em "Connecting..." na hora de gravar | Segure o botão **BOOT** da placa, clique em Connect e solte quando conectar. |
| "A placa não respondeu" | Aperte o botão **EN** da placa. Se continuar, grave de novo e confira o `0x0`. |
| "Esta placa está com o programa antigo" | Faltou gravar o arquivo novo nela. |
| "Só a placa do cabo apareceu" | Confira se a outra está ligada e com a luz piscando. Aproxime para 1 metro e espere 15 segundos. |
| O fio fica vermelho ou abaixo de 15 | Clique em **Procurar canal livre** e aceite a troca. Afaste as placas de metal e do roteador. |
| "Reiniciou por falta de energia" | Troque o cabo ou o carregador dela. |
| Algo que não está aqui | Clique em **Gravar**, espere uns 30 segundos, clique em **Parar e salvar** e mande o arquivo com um print da tela. |

## Voltar para o programa da feira

A tela da feira não funciona com este programa. Para voltar, grave os arquivos A e B de novo: [tutorial-gravar.md](tutorial-gravar.md).
