/* Wave Sense, placas em grupo (versão 3): toda placa fala e escuta, em rodízio.
 *
 * Este arquivo e o ws_grupo.c não usam nada do ESP-IDF. O rádio, a USB, a memória e o sorteio
 * entram por wg_porta_t. Assim o mesmo código roda na placa e no computador, onde
 * ferramentas/testes/grupo_simulado.c testa o rodízio com várias placas de mentira.
 *
 * Uma rodada dura 50 ms (20 por segundo):
 *
 *   0 ms            5     10    15 ...  40 ms       44 a 47 ms
 *   base            1     2     3       8           placa nova pede um número
 *
 * A base é a placa ligada no notebook: ela marca o compasso e diz o número de cada uma. Cada
 * pacote faz dois trabalhos: quem escuta mede o caminho dele (CSI), e dentro vai o que a placa
 * mediu das outras. Assim só a base precisa de cabo.
 */
#pragma once

#include <stdbool.h>
#include <stdint.h>

#define WG_VERSAO 3
#define WG_MAX 8                 /* placas no grupo */
#define WG_RODADA_US 50000
#define WG_VEZ_US 5000           /* a placa n fala em n x 5 ms */
#define WG_OI_US 44000
#define WG_TROCA_US 47500        /* troca de canal: no fim da rodada, com o ar vazio */
#define WG_SUB 52                /* subportadoras com sinal: -26 a -1 e 1 a 26 */
#define WG_POR_PACOTE 4          /* medidas em cada pacote (o ESP-NOW leva até 250 bytes) */
#define WG_CSI_LEN 128           /* bloco LLTF: 64 subportadoras x (imaginária, real) */

#define WG_MARCA_1A_INVALIDA 1   /* a subportadora 1 veio inválida (limitação do ESP32) */

typedef struct {
    void *ctx;
    void (*enviar)(void *ctx, const uint8_t *dados, int tam);   /* para todas as placas */
    void (*linha)(void *ctx, const char *texto, int tam);       /* pela USB */
    void (*canal)(void *ctx, uint8_t canal);
    void (*guardar)(void *ctx, uint8_t numero, uint8_t canal);  /* memória que não apaga */
    uint32_t (*sorteio)(void *ctx);
} wg_porta_t;

typedef struct __attribute__((packed)) {
    uint32_t magico;
    uint8_t versao, tipo, num, canal;
    uint32_t rodada;
} wg_topo_t;

typedef struct __attribute__((packed)) {
    wg_topo_t t;
    uint8_t pisca;               /* número da placa que deve piscar, ou 0 */
    uint8_t canal_novo;          /* 0 = ninguém vai trocar */
    uint8_t troca_em;            /* rodadas até a troca */
    uint8_t mac[WG_MAX][6];      /* mac[n - 1] é a placa n; tudo zero = livre */
} wg_pacote_base_t;

typedef struct __attribute__((packed)) {
    uint8_t de;                  /* quem falou */
    uint8_t marca;               /* WG_MARCA_...; os 4 bits de cima dizem de quantas rodadas atrás é */
    int8_t rssi;
    uint8_t escala;              /* maior amplitude do pacote */
    uint8_t a[WG_SUB];           /* amplitude x 255 / escala, da subportadora -26 à 26 */
} wg_medida_t;

typedef struct __attribute__((packed)) {
    wg_topo_t t;
    uint16_t ligada_s;
    uint8_t perdeu;              /* rodadas em que não ouviu a base no último segundo (0 a 20) */
    uint8_t reinicio;            /* por que ligou (código do ESP-IDF): mostra queda de energia */
    uint8_t escuta_tudo;
    uint8_t n;
    wg_medida_t m[WG_POR_PACOTE];
} wg_pacote_placa_t;

typedef struct __attribute__((packed)) {
    wg_topo_t t;
    uint8_t prefere;             /* número que já foi dela, para nunca trocar de lugar */
} wg_pacote_oi_t;

typedef struct {
    wg_porta_t p;
    uint8_t mac[6];
    uint8_t num, prefere, canal;
    uint8_t num_base;            /* quem está marcando o compasso */
    bool base;
    int64_t base_desde, base_ate;
    uint8_t tab[WG_MAX][6];

    int64_t t0;                  /* começo da rodada atual, no relógio desta placa */
    uint32_t rodada;
    bool no_compasso;
    int64_t ultima_base;         /* quando ouviu a base pela última vez */
    int sem_base;                /* rodadas seguidas sem ouvir */
    int64_t pulo;                /* quando muda de canal, procurando a base */
    bool falou;                  /* já falou nesta rodada */
    int64_t oi_em;

    uint8_t canal_novo;
    int64_t troca;
    uint8_t pisca;
    int64_t pisca_ate;

    wg_medida_t med[WG_MAX + 1];
    uint32_t med_rodada[WG_MAX + 1], med_saiu[WG_MAX + 1];
    bool med_nova[WG_MAX + 1];

    int64_t segundo;
    uint8_t perdeu, perdeu_conta;
    uint8_t ouvi[WG_MAX + 1];
    struct { uint16_t ligada_s; uint8_t perdeu, reinicio, escuta_tudo; } diz[WG_MAX + 1];

    /* Preenchidos por quem usa este arquivo; só vão para as linhas de estado. */
    uint8_t reinicio, escuta_tudo;
    int8_t ruido;
    uint32_t fila_cheia, usb_cheia;
} wg_t;

void wg_iniciar(wg_t *g, const wg_porta_t *porta, const uint8_t mac[6], uint8_t numero, uint8_t canal,
                int64_t agora);

/* Tudo o que acontece entra por estas quatro, sempre na mesma tarefa. Tempos em microssegundos. */
void wg_pacote(wg_t *g, const uint8_t de[6], const uint8_t *dados, int tam, int64_t agora);
void wg_csi(wg_t *g, const uint8_t de[6], const int8_t *csi, int tam, int rssi, bool primeira_invalida,
            int64_t agora);
bool wg_comando(wg_t *g, const char *texto, int64_t agora);   /* false = não conhece */
int64_t wg_passo(wg_t *g, int64_t agora);                     /* devolve quando quer ser chamada de novo */

int wg_numero_de(const wg_t *g, const uint8_t mac[6]);        /* 0 = não é do grupo */
bool wg_led(const wg_t *g, int64_t agora);
void wg_linha(wg_t *g, const char *fmt, ...) __attribute__((format(printf, 2, 3)));
