/* Wave Sense, placas em grupo (versão 3): o mesmo programa em todas as placas.
 *
 * As regras do rodízio estão em ../../comum/ws_grupo.c (testadas também no computador). Aqui fica só
 * o que é da placa: rádio, CSI, USB, memória e LED. Uma tarefa só mexe no grupo; as funções chamadas
 * pelo Wi-Fi apenas copiam o que chegou para uma fila, como a Espressif pede.
 */
#include <stdio.h>
#include <string.h>
#include "freertos/FreeRTOS.h"
#include "freertos/queue.h"
#include "freertos/task.h"
#include "driver/uart.h"
#include "driver/uart_vfs.h"
#include "esp_log.h"
#include "esp_mac.h"
#include "esp_now.h"
#include "esp_random.h"
#include "esp_system.h"
#include "esp_timer.h"
#include "esp_wifi.h"
#include "nvs.h"
#include "ws_grupo.h"
#include "ws_protocolo.h"
#include "ws_radio.h"

#if !CONFIG_IDF_TARGET_ESP32 && !CONFIG_IDF_TARGET_ESP32S3
#error "O ESP32-C5 e o C6 entregam o CSI em outro formato: falta adaptar wg_csi e a configuracao do CSI."
#endif

#define UART_CONSOLE CONFIG_ESP_CONSOLE_UART_NUM
#define FILA 48
#define VARRE_MS 150

static const uint8_t TODAS[6] = {0xff, 0xff, 0xff, 0xff, 0xff, 0xff};

typedef enum { CHEGOU_PACOTE, CHEGOU_CSI, CHEGOU_COMANDO } tipo_t;
typedef struct {
    int64_t t;
    uint8_t tipo, de[6];
    int8_t rssi, ruido;
    bool invalida;
    uint8_t tam;
    uint8_t dados[ESP_NOW_MAX_DATA_LEN];
} chegada_t;

static QueueHandle_t s_fila;
static wg_t s_g;
static volatile uint32_t s_fila_cheia;
static uint32_t s_usb_cheia;

/* ---------- O que o grupo pede para a placa ---------- */

static void enviar(void *ctx, const uint8_t *dados, int tam)
{
    esp_now_send(TODAS, dados, tam);
}

static void linha(void *ctx, const char *texto, int tam)
{
    size_t livre = 0;
    uart_get_tx_buffer_free_size(UART_CONSOLE, &livre);
    if (livre < (size_t)tam + 64) {
        s_usb_cheia++;                   /* nunca espera a USB: o rodízio não pode atrasar */
        return;
    }
    uart_write_bytes(UART_CONSOLE, texto, tam);
}

static void canal(void *ctx, uint8_t c)
{
    ws_radio_canal(c);
}

static uint8_t numero_lido(void)
{
    nvs_handle_t h;
    uint8_t n = 0;
    if (nvs_open("wavesense", NVS_READONLY, &h) == ESP_OK) {
        nvs_get_u8(h, "numero", &n);
        nvs_close(h);
    }
    return n;
}

static void guardar(void *ctx, uint8_t numero, uint8_t c)
{
    ws_canal_salvar(c);
    nvs_handle_t h;
    if (numero != numero_lido() && nvs_open("wavesense", NVS_READWRITE, &h) == ESP_OK) {
        nvs_set_u8(h, "numero", numero);
        nvs_commit(h);
        nvs_close(h);
    }
}

static uint32_t sorteio(void *ctx)
{
    return esp_random();
}

/* ---------- O que chega (tarefas do Wi-Fi e da USB: só copiam) ---------- */

static void por_na_fila(const chegada_t *c)
{
    if (xQueueSend(s_fila, c, 0) != pdTRUE) {
        s_fila_cheia++;
    }
}

static void ao_receber(const esp_now_recv_info_t *info, const uint8_t *dados, int tam)
{
    if (!info || tam <= 0 || tam > ESP_NOW_MAX_DATA_LEN) {
        return;
    }
    chegada_t c = {.t = esp_timer_get_time(), .tipo = CHEGOU_PACOTE, .tam = (uint8_t)tam};
    memcpy(c.de, info->src_addr, 6);
    memcpy(c.dados, dados, tam);
    por_na_fila(&c);
}

static void ao_receber_csi(void *ctx, wifi_csi_info_t *info)
{
    if (!info || !info->buf || info->len < WG_CSI_LEN || !wg_numero_de(&s_g, info->mac)) {
        return;
    }
    chegada_t c = {
        .t = esp_timer_get_time(), .tipo = CHEGOU_CSI, .tam = WG_CSI_LEN,
        .rssi = info->rx_ctrl.rssi, .ruido = info->rx_ctrl.noise_floor, .invalida = info->first_word_invalid,
    };
    memcpy(c.de, info->mac, 6);
    memcpy(c.dados, info->buf, WG_CSI_LEN);
    por_na_fila(&c);
}

static void tarefa_comandos(void *arg)
{
    chegada_t c = {.tipo = CHEGOU_COMANDO};
    int n = 0;
    uint8_t b;
    for (;;) {
        if (uart_read_bytes(UART_CONSOLE, &b, 1, portMAX_DELAY) != 1) {
            continue;
        }
        if (b != '\n' && b != '\r') {
            if (n < 40) {
                c.dados[n++] = b;
            }
            continue;
        }
        if (n) {
            c.dados[n] = 0;
            c.t = esp_timer_get_time();
            xQueueSend(s_fila, &c, pdMS_TO_TICKS(500));
        }
        n = 0;
    }
}

/* ---------- Escutar tudo: só quando a placa não entrega o CSI sem isso ---------- */

static volatile bool s_varrendo;
static volatile uint32_t s_quadros, s_ar_us;

/* Tempo no ar de um quadro, aproximado pela taxa e pelo tamanho. */
static uint32_t duracao_us(const wifi_pkt_rx_ctrl_t *c)
{
    static const float LENTAS[8] = {1, 2, 5.5f, 11, 1, 2, 5.5f, 11};
    static const float RAPIDAS[8] = {48, 24, 12, 6, 54, 36, 18, 9};
    static const float N20[8] = {6.5f, 13, 19.5f, 26, 39, 52, 58.5f, 65};
    float mbps, antes;
    if (c->sig_mode == 0) {
        mbps = c->rate < 8 ? LENTAS[c->rate] : RAPIDAS[c->rate & 7];
        antes = c->rate < 4 ? 192 : c->rate < 8 ? 96 : 20;
    } else {
        mbps = N20[c->mcs % 8] * (float)(c->mcs / 8 + 1) * (c->cwb ? 2.077f : 1);
        antes = 36;
    }
    return (uint32_t)(antes + (float)c->sig_len * 8 / mbps);
}

static void ao_escutar(void *buf, wifi_promiscuous_pkt_type_t tipo)
{
    if (s_varrendo && buf) {
        s_quadros++;
        s_ar_us += duracao_us(&((const wifi_promiscuous_pkt_t *)buf)->rx_ctrl);
    }
}

static void escutar(bool ligado, uint32_t quais)
{
    wifi_promiscuous_filter_t filtro = {.filter_mask = quais};
    esp_wifi_set_promiscuous_filter(&filtro);
    esp_wifi_set_promiscuous_rx_cb(ao_escutar);
    esp_wifi_set_promiscuous(ligado);
}

/* O guia da Espressif diz que, sem estar conectada a uma rede, a placa pode só entregar CSI no modo que
 * escuta tudo. Em vez de supor, ela confere: ouviu o grupo por 2 s e não veio CSI nenhum? Então liga,
 * só para o tipo de pacote que o grupo usa. */
static void conferir_csi(uint32_t pacotes, uint32_t csis)
{
    if (!s_g.escuta_tudo && pacotes >= 20 && csis == 0) {
        s_g.escuta_tudo = 1;
        escutar(true, WIFI_PROMIS_FILTER_MASK_MGMT);
        wg_linha(&s_g, "WG_AVISO,escuta_tudo,1");
    }
}

static void varrer(void)
{
    float ocup[WS_CANAL_MAX + 1] = {0};
    uint32_t quadros[WS_CANAL_MAX + 1] = {0};
    escutar(true, WIFI_PROMIS_FILTER_MASK_ALL);
    for (int c = WS_CANAL_MIN; c <= WS_CANAL_MAX; c++) {
        ws_radio_canal(c);
        vTaskDelay(pdMS_TO_TICKS(15));
        s_quadros = 0;
        s_ar_us = 0;
        s_varrendo = true;
        vTaskDelay(pdMS_TO_TICKS(VARRE_MS));
        s_varrendo = false;
        quadros[c] = s_quadros;
        ocup[c] = (float)s_ar_us / (VARRE_MS * 1000.0f);
        ocup[c] = ocup[c] > 1 ? 1 : ocup[c];
    }
    escutar(s_g.escuta_tudo, WIFI_PROMIS_FILTER_MASK_MGMT);
    ws_radio_canal(s_g.canal);
    /* Quem está a 1, 2 ou 3 canais de distância também atrapalha. */
    static const float PESO[4] = {1.0f, 0.75f, 0.5f, 0.25f};
    int melhor = s_g.canal;
    float menor = 1e9f;
    for (int c = WS_CANAL_MIN; c <= WS_CANAL_MAX; c++) {
        float nota = 0;
        for (int k = WS_CANAL_MIN; k <= WS_CANAL_MAX; k++) {
            int d = k > c ? k - c : c - k;
            nota += d < 4 ? ocup[k] * PESO[d] : 0;
        }
        wg_linha(&s_g, "WG_VARREDURA,%d,%lu,%d,%d", c, (unsigned long)quadros[c], (int)(ocup[c] * 100 + 0.5f),
                 (int)(nota * 100 + 0.5f));
        if (nota < menor - 0.01f || (nota < menor + 0.01f && c == s_g.canal)) {
            menor = nota;
            melhor = c;
        }
    }
    wg_linha(&s_g, "WG_VARREDURA,fim,%d", melhor);
}

/* ---------- A tarefa do grupo ---------- */

static void tarefa_grupo(void *arg)
{
    static chegada_t c;
    uint32_t pacotes = 0, csis = 0;
    int64_t confere = 0;
    for (;;) {
        int64_t agora = esp_timer_get_time();
        int64_t falta = wg_passo(&s_g, agora) - agora;
        ws_led(wg_led(&s_g, agora));
        s_g.fila_cheia = s_fila_cheia;
        s_g.usb_cheia = s_usb_cheia;
        if (agora - confere > 2000000) {
            conferir_csi(pacotes, csis);
            confere = agora;
            pacotes = csis = 0;
        }
        TickType_t espera = falta <= 0 ? 0 : falta > 40000 ? pdMS_TO_TICKS(40) : pdMS_TO_TICKS((falta + 999) / 1000);
        if (xQueueReceive(s_fila, &c, espera) != pdTRUE) {
            continue;
        }
        if (c.tipo == CHEGOU_CSI) {
            csis++;
            s_g.ruido = c.ruido;
            wg_csi(&s_g, c.de, (const int8_t *)c.dados, c.tam, c.rssi, c.invalida, c.t);
        } else if (c.tipo == CHEGOU_PACOTE) {
            pacotes += wg_numero_de(&s_g, c.de) != 0;
            wg_pacote(&s_g, c.de, c.dados, c.tam, c.t);
        } else if (strcmp((const char *)c.dados, "varrer") == 0) {
            if (s_g.base) {
                varrer();                /* 2 s fora do ar: as outras seguem sozinhas e esperam */
                xQueueReset(s_fila);
            }
        } else {
            wg_comando(&s_g, (const char *)c.dados, c.t);
        }
    }
}

void app_main(void)
{
    ws_nvs_iniciar();
    ws_led_iniciar();
    ESP_ERROR_CHECK(uart_driver_install(UART_CONSOLE, 1024, 32 * 1024, 0, NULL, 0));
    uart_vfs_dev_use_driver(UART_CONSOLE);
    s_fila = xQueueCreate(FILA, sizeof(chegada_t));

    uint8_t mac[6];
    ESP_ERROR_CHECK(esp_read_mac(mac, ESP_MAC_WIFI_STA));
    ws_radio_iniciar(mac, ws_canal_lido());
    esp_log_level_set("*", ESP_LOG_WARN);
    ws_par_adicionar(TODAS);

    const wg_porta_t porta = {
        .enviar = enviar, .linha = linha, .canal = canal, .guardar = guardar, .sorteio = sorteio,
    };
    wg_iniciar(&s_g, &porta, mac, numero_lido(), ws_radio_canal_atual(), esp_timer_get_time());
    s_g.reinicio = (uint8_t)esp_reset_reason();

    wifi_csi_config_t csi = {.lltf_en = true, .channel_filter_en = true};   /* só o LLTF, como na versão 2 */
    ESP_ERROR_CHECK(esp_wifi_set_csi_config(&csi));
    ESP_ERROR_CHECK(esp_wifi_set_csi_rx_cb(ao_receber_csi, NULL));
    ESP_ERROR_CHECK(esp_wifi_set_csi(true));
    ESP_ERROR_CHECK(esp_now_register_recv_cb(ao_receber));

    /* O Wi-Fi roda no núcleo 0; o grupo fica no outro. */
    xTaskCreatePinnedToCore(tarefa_grupo, "grupo", 6144, NULL, 10, NULL, portNUM_PROCESSORS - 1);
    xTaskCreate(tarefa_comandos, "comandos", 3072, NULL, 5, NULL);
}
