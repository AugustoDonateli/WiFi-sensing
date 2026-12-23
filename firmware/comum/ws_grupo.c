/* Ver ws_grupo.h. */
#include "ws_grupo.h"

#include <math.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAGICO 0x31475357u               /* "WSG1" */
enum { TIPO_BASE = 0, TIPO_PLACA = 1, TIPO_OI = 2 };

#define CANAL_MIN 1
#define CANAL_MAX 13
#define ATRASO_US 2500                   /* o compasso pode sair um pouco tarde, com o ar ocupado */
#define SEGUE_SOZINHA 40                 /* rodadas sem ouvir a base antes de calar (2 s) */
#define ESPERA_CANAL_US 6000000          /* a varredura da base dura menos que isso */
#define PULO_US 160000                   /* três compassos em cada canal */
#define BASE_VALE_US 8000000             /* a tela renova a cada 2 s */
#define ESPERA_NOVAS_US 3000000          /* primeiro voltam as que já têm número */
#define PISCA_US 6000000

_Static_assert(sizeof(wg_pacote_placa_t) <= 250, "o ESP-NOW leva no maximo 250 bytes");
_Static_assert(sizeof(wg_pacote_base_t) <= 250, "o ESP-NOW leva no maximo 250 bytes");

static const uint8_t LIVRE[6];

static bool canal_valido(int c)
{
    return c >= CANAL_MIN && c <= CANAL_MAX;
}

int wg_numero_de(const wg_t *g, const uint8_t mac[6])
{
    for (int i = 0; i < WG_MAX; i++) {
        if (memcmp(g->tab[i], mac, 6) == 0) {
            return memcmp(mac, LIVRE, 6) ? i + 1 : 0;
        }
    }
    return 0;
}

/* ---------- Linhas para a USB: texto, asterisco e um número de conferência (CRC-8) ---------- */

static uint8_t confere(const char *s, int n)
{
    uint8_t c = 0;
    for (int i = 0; i < n; i++) {
        c ^= (uint8_t)s[i];
        for (int b = 0; b < 8; b++) {
            c = (uint8_t)(c & 0x80 ? (c << 1) ^ 0x07 : c << 1);
        }
    }
    return c;
}

static void fechar_linha(wg_t *g, char *buf, int n)
{
    static const char HEX[] = "0123456789ABCDEF";
    uint8_t c = confere(buf, n);
    buf[n++] = '*';
    buf[n++] = HEX[c >> 4];
    buf[n++] = HEX[c & 15];
    buf[n++] = '\n';
    g->p.linha(g->p.ctx, buf, n);
}

void wg_linha(wg_t *g, const char *fmt, ...)
{
    char buf[200];
    va_list ap;
    va_start(ap, fmt);
    int n = vsnprintf(buf, sizeof(buf) - 4, fmt, ap);
    va_end(ap);
    if (n > 0) {
        fechar_linha(g, buf, n < (int)sizeof(buf) - 5 ? n : (int)sizeof(buf) - 5);
    }
}

/* WG_FIO,rodada,quem escuta,quem falou,rssi,escala,marca,amplitudes em base64 */
static void linha_fio(wg_t *g, uint32_t rodada, int escuta, const wg_medida_t *m)
{
    static const char B64[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    char buf[160];
    int n = snprintf(buf, 60, "WG_FIO,%lu,%d,%d,%d,%d,%d,", (unsigned long)rodada, escuta, m->de, m->rssi,
                     m->escala, m->marca & 15);
    for (int i = 0; i < WG_SUB; i += 3) {
        int resto = WG_SUB - i;
        uint32_t v = (uint32_t)m->a[i] << 16;
        v |= resto > 1 ? (uint32_t)m->a[i + 1] << 8 : 0;
        v |= resto > 2 ? m->a[i + 2] : 0;
        buf[n++] = B64[v >> 18];
        buf[n++] = B64[(v >> 12) & 63];
        if (resto > 1) {
            buf[n++] = B64[(v >> 6) & 63];
        }
        if (resto > 2) {
            buf[n++] = B64[v & 63];
        }
    }
    fechar_linha(g, buf, n);
}

/* ---------- Começo, papéis e canal ---------- */

void wg_iniciar(wg_t *g, const wg_porta_t *porta, const uint8_t mac[6], uint8_t numero, uint8_t canal,
                int64_t agora)
{
    memset(g, 0, sizeof(*g));
    g->p = *porta;
    memcpy(g->mac, mac, 6);
    g->prefere = numero <= WG_MAX ? numero : 0;
    g->canal = canal_valido(canal) ? canal : 11;
    g->ultima_base = agora;
    g->segundo = agora;
}

static void topo(const wg_t *g, wg_topo_t *t, uint8_t tipo)
{
    t->magico = MAGICO;
    t->versao = WG_VERSAO;
    t->tipo = tipo;
    t->num = g->num;
    t->canal = g->canal;
    t->rodada = g->rodada;
}

static void ficar_com_numero(wg_t *g, uint8_t num)
{
    if (num == g->num) {
        return;
    }
    g->num = num;
    if (num && num != g->prefere) {
        g->prefere = num;
        g->p.guardar(g->p.ctx, num, g->canal);
    }
}

static void ir_para(wg_t *g, uint8_t canal, bool guardar)
{
    if (canal != g->canal) {
        g->canal = canal;
        g->p.canal(g->p.ctx, canal);
    }
    if (guardar) {
        g->p.guardar(g->p.ctx, g->prefere, canal);
    }
}

static void esquecer_medidas(wg_t *g)
{
    memset(g->med_nova, 0, sizeof(g->med_nova));
    memset(g->ouvi, 0, sizeof(g->ouvi));
    memset(g->diz, 0, sizeof(g->diz));
}

static void virar_base(wg_t *g, int64_t agora)
{
    g->base = true;
    g->base_desde = agora;
    g->t0 = agora - WG_RODADA_US;        /* o primeiro compasso sai já */
    g->no_compasso = true;
    g->canal_novo = 0;
    g->pisca = 0;
    memset(g->tab, 0, sizeof(g->tab));
    esquecer_medidas(g);
    ficar_com_numero(g, g->prefere ? g->prefere : 1);
    g->num_base = g->num;
    memcpy(g->tab[g->num - 1], g->mac, 6);
}

static void deixar_de_ser_base(wg_t *g, int64_t agora)
{
    g->base = false;
    g->no_compasso = false;
    g->canal_novo = 0;
    g->pisca = 0;
    g->ultima_base = agora;
    esquecer_medidas(g);
}

/* ---------- O que chega pelo ar ---------- */

static void ouvir_base(wg_t *g, const wg_pacote_base_t *b, int64_t agora)
{
    /* Com o ar ocupado, um compasso sai atrasado, nunca adiantado. Se todos seguissem cada atraso, as
     * vezes se misturariam: adiantado vale na hora, atrasado puxa só um pouco. */
    int64_t esperado = g->t0 + (int64_t)(int32_t)(b->t.rodada - g->rodada) * WG_RODADA_US;
    int64_t atraso = agora - esperado;
    g->t0 = g->no_compasso && atraso > 0 && atraso < WG_RODADA_US / 2 ? esperado + atraso / 16 : agora;
    if (g->rodada != b->t.rodada || !g->no_compasso) {
        g->falou = false;
    }
    g->rodada = b->t.rodada;
    g->no_compasso = true;
    g->ultima_base = agora;
    g->sem_base = 0;
    g->num_base = b->t.num;
    if (memcmp(g->tab, b->mac, sizeof(g->tab)) != 0) {
        memcpy(g->tab, b->mac, sizeof(g->tab));
        esquecer_medidas(g);
    }
    ficar_com_numero(g, (uint8_t)wg_numero_de(g, g->mac));
    if (b->t.canal != g->canal && canal_valido(b->t.canal)) {
        ir_para(g, b->t.canal, true);    /* ouviu de um canal vizinho */
    } else if (g->pulo) {
        ir_para(g, g->canal, true);      /* achou a base procurando: guarda o canal */
    }
    g->pulo = 0;
    g->pisca = b->pisca;
    g->canal_novo = canal_valido(b->canal_novo) ? b->canal_novo : 0;
    g->troca = g->t0 + (int64_t)b->troca_em * WG_RODADA_US + WG_TROCA_US;
    g->oi_em = 0;
    if (!g->num) {
        uint32_t s = g->p.sorteio(g->p.ctx);
        if (s & 1) {                     /* metade das vezes, para duas novas não falarem sempre juntas */
            g->oi_em = g->t0 + WG_OI_US + (s >> 1) % 3000;
        }
    }
}

static void ouvir_oi(wg_t *g, const uint8_t de[6], const wg_pacote_oi_t *oi, int64_t agora)
{
    if (wg_numero_de(g, de)) {
        return;                          /* já tem número: ela vê no próximo compasso */
    }
    int livre = 0;
    if (oi->prefere >= 1 && oi->prefere <= WG_MAX && memcmp(g->tab[oi->prefere - 1], LIVRE, 6) == 0) {
        livre = oi->prefere;
    } else if (agora - g->base_desde < ESPERA_NOVAS_US) {
        return;
    }
    for (int i = 0; i < WG_MAX && !livre; i++) {
        livre = memcmp(g->tab[i], LIVRE, 6) == 0 ? i + 1 : 0;
    }
    if (!livre) {
        wg_linha(g, "WG_AVISO,cheio,%d", WG_MAX);
        return;
    }
    memcpy(g->tab[livre - 1], de, 6);
    wg_linha(g, "WG_AVISO,entrou,%d", livre);
}

static void ouvir_placa(wg_t *g, const uint8_t de[6], const wg_pacote_placa_t *p, int tam)
{
    int num = wg_numero_de(g, de);
    int cabem = (tam - (int)(sizeof(*p) - sizeof(p->m))) / (int)sizeof(wg_medida_t);
    if (!num || p->t.num != num || p->n > cabem) {
        return;
    }
    if (g->ouvi[num] < 255) {
        g->ouvi[num]++;
    }
    g->diz[num].ligada_s = p->ligada_s;
    g->diz[num].perdeu = p->perdeu;
    g->diz[num].reinicio = p->reinicio;
    g->diz[num].escuta_tudo = p->escuta_tudo;
    for (int i = 0; i < p->n; i++) {
        const wg_medida_t *m = &p->m[i];
        if (m->de >= 1 && m->de <= WG_MAX && m->de != num) {
            linha_fio(g, p->t.rodada - (m->marca >> 4), num, m);
        }
    }
}

void wg_pacote(wg_t *g, const uint8_t de[6], const uint8_t *dados, int tam, int64_t agora)
{
    wg_topo_t t;
    if (tam < (int)sizeof(t)) {
        return;
    }
    memcpy(&t, dados, sizeof(t));
    if (t.magico != MAGICO) {
        return;
    }
    if (t.versao != WG_VERSAO) {
        if (g->base && agora - g->segundo < WG_RODADA_US) {   /* no máximo um aviso por segundo */
            wg_linha(g, "WG_AVISO,versao,%d", t.versao);
        }
        return;
    }
    if (t.tipo == TIPO_BASE && tam >= (int)sizeof(wg_pacote_base_t)) {
        wg_pacote_base_t b;
        memcpy(&b, dados, sizeof(b));
        if (g->base) {                   /* duas placas no cabo: fica só uma */
            if (memcmp(de, g->mac, 6) > 0) {
                return;
            }
            wg_linha(g, "WG_AVISO,outra_base,0");
            deixar_de_ser_base(g, agora);
        }
        ouvir_base(g, &b, agora);
    } else if (t.tipo == TIPO_PLACA && g->base) {
        wg_pacote_placa_t p;
        if (tam >= (int)(sizeof(p) - sizeof(p.m)) && tam <= (int)sizeof(p)) {
            memcpy(&p, dados, tam);
            ouvir_placa(g, de, &p, tam);
        }
    } else if (t.tipo == TIPO_OI && g->base && tam >= (int)sizeof(wg_pacote_oi_t)) {
        wg_pacote_oi_t oi;
        memcpy(&oi, dados, sizeof(oi));
        ouvir_oi(g, de, &oi, agora);
    }
}

/* ---------- O CSI de um pacote que chegou ---------- */

void wg_csi(wg_t *g, const uint8_t de[6], const int8_t *csi, int tam, int rssi, bool primeira_invalida,
            int64_t agora)
{
    int num = wg_numero_de(g, de);
    if (!num || num == g->num || !g->no_compasso || tam < WG_CSI_LEN) {
        return;
    }
    /* De que rodada é: a mais próxima da vez de quem falou. */
    int64_t passou = agora - g->t0 - (num == g->num_base ? 0 : num * WG_VEZ_US);
    uint32_t rodada = g->rodada + (uint32_t)(passou > WG_RODADA_US / 2 ? 1 : passou < -WG_RODADA_US / 2 ? -1 : 0);

    if (g->base && passou > WG_RODADA_US / 2) {
        return;                          /* é do pedido de número, que não é uma medida da vez dela */
    }

    float amp[WG_SUB], maior = 1;
    for (int k = 0; k < WG_SUB; k++) {
        /* O ESP32 entrega na ordem 0..31, -32..-1. Aqui fica -26..-1, 1..26. */
        int i = k < WG_SUB / 2 ? 64 - WG_SUB / 2 + k : k - WG_SUB / 2 + 1;
        float im = csi[2 * i], re = csi[2 * i + 1];
        amp[k] = sqrtf(im * im + re * re);
        if (amp[k] > maior) {
            maior = amp[k];
        }
    }
    wg_medida_t *m = &g->med[num];
    m->de = (uint8_t)num;
    m->marca = primeira_invalida ? WG_MARCA_1A_INVALIDA : 0;
    m->rssi = (int8_t)rssi;
    m->escala = (uint8_t)ceilf(maior);   /* no máximo 182 */
    for (int k = 0; k < WG_SUB; k++) {
        m->a[k] = (uint8_t)(amp[k] * 255.0f / m->escala + 0.5f);
    }
    if (g->base) {
        linha_fio(g, rodada, g->num, m);
        return;
    }
    g->med_rodada[num] = rodada;
    g->med_nova[num] = true;
}

/* ---------- O que esta placa fala ---------- */

static void falar_base(wg_t *g, int64_t agora)
{
    wg_pacote_base_t b;
    memset(&b, 0, sizeof(b));
    topo(g, &b.t, TIPO_BASE);
    b.pisca = agora < g->pisca_ate ? g->pisca : 0;
    if (g->canal_novo) {
        int64_t falta = (g->troca - WG_TROCA_US - g->t0) / WG_RODADA_US;
        b.canal_novo = g->canal_novo;
        b.troca_em = (uint8_t)(falta > 0 ? falta : 0);
    }
    memcpy(b.mac, g->tab, sizeof(b.mac));
    g->p.enviar(g->p.ctx, (const uint8_t *)&b, sizeof(b));
}

/* As duas pontas medem cada fio, mas com mais de 6 placas não cabe tudo num pacote. Cada fio tem uma
 * ponta que nunca deixa de mandar; o resto vai no espaço que sobra. O fio com a base fica por último,
 * porque a base já mede ele sozinha. */
static int urgencia(const wg_t *g, int de)
{
    int d = (de - g->num + WG_MAX) % WG_MAX;
    if (de == g->num_base) {
        return 0;
    }
    return d < WG_MAX / 2 || (d == WG_MAX / 2 && g->num < de) ? 2 : 1;
}

static void falar_placa(wg_t *g, int64_t agora)
{
    wg_pacote_placa_t p;
    memset(&p, 0, sizeof(p));
    topo(g, &p.t, TIPO_PLACA);
    int64_t s = agora / 1000000;
    p.ligada_s = (uint16_t)(s < 65535 ? s : 65535);
    p.perdeu = g->perdeu;
    p.reinicio = g->reinicio;
    p.escuta_tudo = g->escuta_tudo;
    while (p.n < WG_POR_PACOTE) {
        int qual = 0;
        for (int i = 1; i <= WG_MAX; i++) {
            if (!g->med_nova[i]) {
                continue;
            }
            int u = qual ? urgencia(g, i) - urgencia(g, qual) : 1;
            if (u > 0 || (u == 0 && (int32_t)(g->med_saiu[i] - g->med_saiu[qual]) < 0)) {
                qual = i;                /* no empate, a que espera há mais tempo */
            }
        }
        if (!qual) {
            break;
        }
        g->med_nova[qual] = false;
        uint32_t atras = g->rodada - g->med_rodada[qual];
        if (atras > 15) {
            continue;
        }
        g->med_saiu[qual] = g->rodada;
        p.m[p.n] = g->med[qual];
        p.m[p.n].marca = (uint8_t)((p.m[p.n].marca & 15) | (atras << 4));
        p.n++;
    }
    g->p.enviar(g->p.ctx, (const uint8_t *)&p, (int)(sizeof(p) - sizeof(p.m)) + p.n * (int)sizeof(wg_medida_t));
}

/* ---------- O tempo passando ---------- */

static int64_t passo_base(wg_t *g, int64_t agora)
{
    if (agora >= g->t0 + WG_RODADA_US) {
        g->t0 = agora - g->t0 > 3 * WG_RODADA_US ? agora : g->t0 + WG_RODADA_US;
        g->rodada++;
        falar_base(g, agora);
    }
    return g->t0 + WG_RODADA_US;
}

static int64_t passo_placa(wg_t *g, int64_t agora)
{
    while (g->no_compasso && agora >= g->t0 + WG_RODADA_US + ATRASO_US) {
        /* Não ouviu o compasso: continua pelo próprio relógio, que atrasa menos de 0,1 ms em 2 s. */
        g->t0 += WG_RODADA_US;
        g->rodada++;
        g->falou = false;
        g->oi_em = 0;
        if (g->perdeu_conta < 255) {
            g->perdeu_conta++;
        }
        if (++g->sem_base > SEGUE_SOZINHA) {
            g->no_compasso = false;
            g->pisca = 0;
        }
    }
    if (!g->no_compasso) {
        if (agora - g->ultima_base < ESPERA_CANAL_US) {
            return g->ultima_base + ESPERA_CANAL_US;
        }
        if (agora >= g->pulo) {          /* procura a base, um canal de cada vez */
            if (g->pulo) {
                ir_para(g, g->canal % CANAL_MAX + 1, false);
            }
            g->pulo = agora + PULO_US;
        }
        return g->pulo;
    }
    int64_t fim = g->t0 + WG_RODADA_US + ATRASO_US;
    if (g->num && !g->falou) {
        int64_t vez = g->t0 + (int64_t)g->num * WG_VEZ_US;
        if (agora < vez) {
            return vez;
        }
        g->falou = true;
        if (agora < g->t0 + WG_OI_US) {
            falar_placa(g, agora);
        }
    }
    if (g->oi_em) {
        if (agora < g->oi_em) {
            return g->oi_em;
        }
        g->oi_em = 0;
        wg_pacote_oi_t oi;
        topo(g, &oi.t, TIPO_OI);
        oi.prefere = g->prefere;
        g->p.enviar(g->p.ctx, (const uint8_t *)&oi, sizeof(oi));
    }
    return fim;
}

static void cada_segundo(wg_t *g, int64_t agora)
{
    g->perdeu = g->perdeu_conta;
    g->perdeu_conta = 0;
    if (!g->base) {
        wg_linha(g, "WG_ESPERA,%d,%d,%d,%d,%02x%02x", WG_VERSAO, g->canal, g->num, g->no_compasso ? 1 : 0,
                 g->mac[4], g->mac[5]);
        return;
    }
    int n = 0;
    for (int i = 0; i < WG_MAX; i++) {
        n += memcmp(g->tab[i], LIVRE, 6) != 0;
    }
    wg_linha(g, "WG_BASE,%lu,%d,%d,%lu,%d,%d,%lu,%lu,%d,%d", (unsigned long)(agora / 1000), WG_VERSAO, g->canal,
             (unsigned long)g->rodada, g->num, n, (unsigned long)g->fila_cheia, (unsigned long)g->usb_cheia,
             g->escuta_tudo, g->ruido);
    for (int i = 1; i <= WG_MAX; i++) {
        const uint8_t *m = g->tab[i - 1];
        if (memcmp(m, LIVRE, 6) == 0) {
            continue;
        }
        bool eu = i == g->num;
        wg_linha(g, "WG_PLACA,%d,%02x%02x,%d,%d,%d,%d,%d", i, m[4], m[5], eu ? 20 : g->ouvi[i],
                 eu ? 0 : g->diz[i].perdeu, eu ? (int)(agora / 1000000) : g->diz[i].ligada_s,
                 eu ? g->reinicio : g->diz[i].reinicio, eu ? g->escuta_tudo : g->diz[i].escuta_tudo);
        g->ouvi[i] = 0;
    }
}

int64_t wg_passo(wg_t *g, int64_t agora)
{
    if (g->base && agora > g->base_ate) {
        wg_linha(g, "WG_AVISO,sem_tela,0");
        deixar_de_ser_base(g, agora);
    }
    if (g->canal_novo && agora >= g->troca) {
        uint8_t novo = g->canal_novo;
        g->canal_novo = 0;
        ir_para(g, novo, true);
        if (g->base) {
            wg_linha(g, "WG_CANAL,%d", novo);
        }
    }
    if (agora >= g->segundo + 1000000) {
        g->segundo = agora - g->segundo > 3000000 ? agora : g->segundo + 1000000;
        cada_segundo(g, agora);
    }
    int64_t quando = g->base ? passo_base(g, agora) : passo_placa(g, agora);
    if (g->canal_novo && g->troca < quando) {
        quando = g->troca;
    }
    return quando < g->segundo + 1000000 ? quando : g->segundo + 1000000;
}

/* ---------- Comandos da tela ---------- */

bool wg_comando(wg_t *g, const char *s, int64_t agora)
{
    if (strcmp(s, "base") == 0) {
        if (!g->base) {
            if (g->no_compasso) {
                wg_linha(g, "WG_AVISO,ja_tem_base,0");
                return true;
            }
            virar_base(g, agora);
        }
        g->base_ate = agora + BASE_VALE_US;
        return true;
    }
    int n = 0;
    if (strncmp(s, "canal ", 6) == 0) {
        n = atoi(s + 6);
        if (!g->base || !canal_valido(n)) {
            wg_linha(g, "WG_AVISO,canal_invalido,%d", n);
        } else if (n == g->canal) {
            wg_linha(g, "WG_CANAL,%d", n);
        } else {                         /* 2 s avisando em todo compasso, para ninguém ficar para trás */
            g->canal_novo = (uint8_t)n;
            g->troca = g->t0 + 40 * WG_RODADA_US + WG_TROCA_US;
        }
        return true;
    }
    if (strncmp(s, "piscar ", 7) == 0) {
        n = atoi(s + 7);
        g->pisca = (uint8_t)(n >= 1 && n <= WG_MAX ? n : 0);
        g->pisca_ate = agora + PISCA_US;
        return true;
    }
    return false;
}

/* Aceso: está no grupo. Pisca devagar: procurando. Pisca bem rápido: a tela mandou piscar. */
bool wg_led(const wg_t *g, int64_t agora)
{
    if (g->pisca && g->pisca == g->num && (!g->base || agora < g->pisca_ate)) {
        return agora / 80000 % 2;
    }
    bool junto = !g->base && g->no_compasso && g->num;
    for (int i = 1; g->base && i <= WG_MAX && !junto; i++) {
        junto = i != g->num && g->diz[i].ligada_s;
    }
    return junto || agora / 500000 % 2;
}
