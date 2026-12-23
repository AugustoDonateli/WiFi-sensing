/* SIMULACAO: roda o codigo de verdade do grupo (firmware/comum/ws_grupo.c) em varias placas de
 * mentira, com relogios diferentes, pacotes perdidos e ar ocupado. Escreve o que cada placa ligada a
 * uma tela mandaria pela USB, uma linha por vez: "tempo_ms placa linha".
 *
 *   gcc -O2 -I firmware/comum ferramentas/testes/grupo_simulado.c firmware/comum/ws_grupo.c -lm -o grupo
 *   ./grupo placas segundos perda ocupado semente [tempo,placa,acao ...]
 *
 * acoes: liga[=canal guardado] | desliga | tela (abre a tela) | fecha | cmd=TEXTO | numero=N (memoria)
 * placa 0 = todas. perda e ocupado vao de 0 a 1.
 *
 * O CSI falso leva a rodada e quem falou dentro das amplitudes, para o teste conferir se o rotulo de
 * cada medida esta certo. Nao imita um corpo nem um comodo.
 */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "ws_grupo.h"

#define NP 10
typedef struct { wg_t g; bool ligada, tela; double ppm; int64_t desde, acorda, renova; uint8_t canal, m_num, m_canal, mac[6]; int id; } placa_t;
typedef struct { int64_t t; int para, tipo, tam; uint8_t de[6], dados[250]; int8_t csi[WG_CSI_LEN]; } evento_t;
typedef struct { int64_t t; int placa; char acao[40]; } roteiro_t;

static placa_t P[NP + 1];
static evento_t *EV; static int NEV, CAP;
static int64_t T, OCUPADO_ATE[14], ULTIMO_COMECO[14]; static int N;
static double PERDA, CHEIO; static unsigned S; static long ENVIADOS, BATIDAS; static double NO_AR;

static double acaso(void) { S = S * 1103515245u + 12345u; return ((S >> 8) & 0xffffff) / 16777216.0; }
static int64_t local(const placa_t *p, int64_t t) { return (int64_t)((double)(t - p->desde) * (1 + p->ppm * 1e-6)); }
static int64_t mundo(const placa_t *p, int64_t l) { return p->desde + (int64_t)ceil((double)l / (1 + p->ppm * 1e-6)); }

static void por(evento_t *e) { if (NEV == CAP) EV = realloc(EV, sizeof(evento_t) * (CAP = CAP ? CAP * 2 : 64)); EV[NEV++] = *e; }

static void enviar(void *ctx, const uint8_t *dados, int tam)
{
    placa_t *p = ctx; int c = p->canal;
    double dur = 36 + (tam + 43) * 8 / 6.5;
    int64_t quer = T + 30 + (int64_t)(acaso() * 150);
    if (acaso() < CHEIO) quer += (int64_t)(-1500 * log(1 - acaso() * .999));   /* outro aparelho no ar */
    int64_t comeca = quer > OCUPADO_ATE[c] ? quer : OCUPADO_ATE[c] + 30 + (int64_t)(acaso() * 150);
    bool bate = llabs(comeca - ULTIMO_COMECO[c]) < 10;
    ULTIMO_COMECO[c] = comeca; ENVIADOS++; NO_AR += dur; OCUPADO_ATE[c] = comeca + (int64_t)dur;
    if (bate) { BATIDAS++; return; }
    evento_t e; memset(&e, 0, sizeof(e)); e.tam = tam; memcpy(e.dados, dados, tam); memcpy(e.de, p->mac, 6);
    uint32_t rodada; memcpy(&rodada, dados + 8, 4);
    for (int i = 1; i <= 26; i++) e.csi[2 * i] = (int8_t)(60 + p->id);                    /* quem falou */
    for (int i = 38; i < 64; i++) e.csi[2 * i + 1] = (int8_t)(-20 - (int)(rodada % 30));  /* a rodada */
    for (int k = 1; k <= N; k++) {
        if (k == p->id || !P[k].ligada || P[k].canal != c || acaso() < PERDA) continue;
        int64_t chega = comeca + (int64_t)dur + 50 + (int64_t)(acaso() * 350); int antes = acaso() < .5;
        e.para = k; e.t = chega + (antes ? 0 : 40); e.tipo = 0; por(&e); e.t = chega + (antes ? 40 : 0); e.tipo = 1; por(&e);
    }
}
static void linha(void *ctx, const char *s, int n) { placa_t *p = ctx; if (p->tela) printf("%lld %d %.*s", (long long)(T / 1000), p->id, n, s); }
static void canal(void *ctx, uint8_t c) { ((placa_t *)ctx)->canal = c; }
static void guardar(void *ctx, uint8_t num, uint8_t c) { placa_t *p = ctx; p->m_num = num; p->m_canal = c; }
static uint32_t sorteio(void *ctx) { (void)ctx; return (uint32_t)(acaso() * 4294967295.0); }

static void agir(placa_t *p, const char *a)
{
    if (!strncmp(a, "liga", 4)) {
        if (a[4] == '=') p->m_canal = (uint8_t)atoi(a + 5);
        wg_porta_t porta = {p, enviar, linha, canal, guardar, sorteio};
        p->ligada = true; p->desde = T; p->canal = p->m_canal; p->acorda = T;
        wg_iniciar(&p->g, &porta, p->mac, p->m_num, p->m_canal, 0);
    } else if (!strcmp(a, "desliga")) p->ligada = false;
    else if (!strcmp(a, "tela")) { p->tela = true; p->renova = T; }
    else if (!strcmp(a, "fecha")) p->tela = false;
    else if (!strncmp(a, "numero=", 7)) p->m_num = (uint8_t)atoi(a + 7);
    else if (!strncmp(a, "cmd=", 4)) { wg_comando(&p->g, a + 4, local(p, T)); p->acorda = T; }
    else { fprintf(stderr, "acao desconhecida: %s\n", a); exit(2); }
}

int main(int argc, char **argv)
{
    if (argc < 6) return 2;
    N = atoi(argv[1]); int64_t fim = (int64_t)(atof(argv[2]) * 1e6); PERDA = atof(argv[3]); CHEIO = atof(argv[4]); S = (unsigned)atoi(argv[5]) * 7919u + 1;
    static roteiro_t R[64]; int nr = 0;
    for (int i = 6; i < argc && nr < 64; i++) { double t; if (sscanf(argv[i], "%lf,%d,%39[^\n]", &t, &R[nr].placa, R[nr].acao) != 3) return 2; R[nr++].t = (int64_t)(t * 1e6); }
    for (int i = 1; i <= N; i++) { P[i].id = i; P[i].ppm = acaso() * 60 - 30; P[i].m_canal = 11; P[i].mac[0] = 0x24; P[i].mac[3] = (uint8_t)(acaso() * 255); P[i].mac[4] = 0xa0; P[i].mac[5] = (uint8_t)i; }
    static char buf[1 << 20]; setvbuf(stdout, buf, _IOFBF, sizeof(buf));
    for (int i = 0; i < 14; i++) ULTIMO_COMECO[i] = -1000;
    while (T <= fim) {
        int64_t prox = fim + 1; int qual = -1, tipo = 0;
        for (int i = 0; i < nr; i++) if (R[i].t >= 0 && R[i].t < prox) { prox = R[i].t; qual = i; tipo = 1; }
        for (int i = 0; i < NEV; i++) if (EV[i].t < prox) { prox = EV[i].t; qual = i; tipo = 2; }
        for (int i = 1; i <= N; i++) {
            if (P[i].ligada && P[i].acorda < prox) { prox = P[i].acorda; qual = i; tipo = 3; }
            if (P[i].ligada && P[i].tela && P[i].renova < prox) { prox = P[i].renova; qual = i; tipo = 4; }
        }
        if (qual < 0) break;
        if (prox > T) T = prox;
        if (tipo == 1) { R[qual].t = -1; for (int i = 1; i <= N; i++) if (!R[qual].placa || R[qual].placa == i) agir(&P[i], R[qual].acao); }
        else if (tipo == 2) {
            evento_t e = EV[qual]; EV[qual] = EV[--NEV]; placa_t *p = &P[e.para];
            if (!p->ligada) continue;
            if (e.tipo) wg_pacote(&p->g, e.de, e.dados, e.tam, local(p, T)); else wg_csi(&p->g, e.de, e.csi, WG_CSI_LEN, -40 - e.para, false, local(p, T));
            p->acorda = T;
        } else if (tipo == 4) { wg_comando(&P[qual].g, "base", local(&P[qual], T)); P[qual].renova = T + 2000000; P[qual].acorda = T; }
        else {
            placa_t *p = &P[qual]; int64_t l = wg_passo(&p->g, local(p, T)); int64_t q = mundo(p, l);
            q += (int64_t)(acaso() * 1000);                /* a tarefa da placa acorda de 1 em 1 ms */
            p->acorda = q > T ? q : T + 100;
        }
    }
    printf("# enviados %ld batidas %ld no_ar %.4f\n", ENVIADOS, BATIDAS, NO_AR / (double)fim);
    for (int i = 1; i <= N; i++) printf("# placa %d numero %d canal %d base %d led %d\n", i, P[i].g.num, P[i].canal, P[i].g.base, P[i].ligada && wg_led(&P[i].g, 500000LL * 2 * 1000));
    return 0;
}
