/* ============================================================================
 *  CYD (ESP32-2432S028R) - Truma-Anzeige-/Bedien-Display  -  STUB
 *
 *  Ziel (spaeter): eigenes iNet-X-aehnliches Display im SOC-Stil (dunkel,
 *  Bernstein-Akzent), das die Truma-Werte per CAN (TWAI) liest und anzeigt,
 *  LVGL 9 mit Teil-Buffer (kein PSRAM noetig). CAN: TX=GPIO22, RX=GPIO35,
 *  Transceiver SN65HVD230 an CN1 (3V3/GND). Pin-Details: docs/HARDWARE.md.
 *
 *  Dieser Stub macht noch KEINE Anzeige - er haelt nur das cyd-Build-Target
 *  bereit. LVGL/TFT_eSPI sind in platformio.ini [env:cyd] schon vorbereitet.
 *  Status: STUB / noch nicht gebaut-getestet.
 * ==========================================================================*/
#include <Arduino.h>
#include "driver/twai.h"

#ifndef PIN_CAN_TX
#define PIN_CAN_TX 22
#endif
#ifndef PIN_CAN_RX
#define PIN_CAN_RX 35
#endif

static bool g_can_up = false;

static void can_start_250k() {
    twai_general_config_t g = TWAI_GENERAL_CONFIG_DEFAULT(
        (gpio_num_t)PIN_CAN_TX, (gpio_num_t)PIN_CAN_RX, TWAI_MODE_LISTEN_ONLY);
    twai_timing_config_t t = TWAI_TIMING_CONFIG_250KBITS();
    twai_filter_config_t f = TWAI_FILTER_CONFIG_ACCEPT_ALL();
    if (twai_driver_install(&g, &t, &f) == ESP_OK && twai_start() == ESP_OK)
        g_can_up = true;
}

void setup() {
    Serial.begin(115200);
    Serial.println("CYD Truma display STUB - CAN listen-only");
    can_start_250k();
    // TODO: TFT + LVGL init (siehe docs/HARDWARE.md, SOC-Theme), Kacheln fuer
    //       Combi/Aventa/Batterie; CAN-Werte dekodieren und anzeigen.
}

void loop() {
    if (g_can_up) {
        twai_message_t m;
        while (twai_receive(&m, 0) == ESP_OK) {
            Serial.printf("CAN id=%08X dlc=%d\n", (unsigned)m.identifier, m.data_length_code);
        }
    }
    delay(5);
}
