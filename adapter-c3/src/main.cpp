/* ============================================================================
 *  Truma LIN+CAN USB-Adapter  -  ESP32-C3 Super Mini
 *
 *  Zweck: billiger USB-Adapter, der sich am PC wie ein "Waveshare USB-CAN-A"
 *  verhaelt (gleiches Serienprotokoll) -> der vorhandene RP1210-Shim
 *  (LIPOWSKYRP32.dll) findet ihn 1:1, altes UND neues Truma-Tool.
 *  Zusaetzlich: LIN-Kanal (Truma TIN/CI, 9600 Baud 8N2) ueber UART1 + TJA1021,
 *  mit eigenem Frame-Marker (0xAB), den der reine CAN-Treiber ignoriert.
 *
 *  Transceiver: SN65HVD230 (CAN, 3,3 V) an PIN_CAN_TX/RX; TJA1021 (LIN) an
 *  PIN_LIN_TX/RX, EN=PIN_LIN_EN, LIN-VBAT=12 V, Master-Pullup 1 kOhm.
 *
 *  Status: BETA / UNGETESTET an echter Hardware. Kein Umgehen von Geraete-
 *  Sicherungen. LIN-SCHREIBEN nur mit Build-Schalter TRUMA_ALLOW_WRITE=1
 *  (ab Werk 0). Eigene Umsetzung des offenen CAN/LIN- und des Waveshare-
 *  Serienprotokolls (kein fremder Quellcode uebernommen).
 *
 *  Serienprotokoll siehe docs/SERIAL_PROTOCOL.md.
 * ==========================================================================*/
#include <Arduino.h>
#include "driver/twai.h"

#ifndef PIN_CAN_TX
#define PIN_CAN_TX 5
#endif
#ifndef PIN_CAN_RX
#define PIN_CAN_RX 4
#endif
#ifndef PIN_LIN_TX
#define PIN_LIN_TX 7
#endif
#ifndef PIN_LIN_RX
#define PIN_LIN_RX 6
#endif
#ifndef PIN_LIN_EN
#define PIN_LIN_EN 10
#endif
#ifndef TRUMA_ALLOW_WRITE
#define TRUMA_ALLOW_WRITE 0
#endif
#ifndef TRUMA_FW_VERSION
#define TRUMA_FW_VERSION "0.1.0-beta"
#endif

/* ---- Waveshare-Serienprotokoll ------------------------------------------- */
static const uint8_t WS_START = 0xAA;
static const uint8_t WS_END   = 0x55;
/* CAN-Frame:  AA <typ> <id LE(2/4)> <data[dlc]> 55 ; typ = 0xC0|ext(0x20)|dlc */
/* Init-Frame: AA 55 12 <bitrate> <ftype> filter[4] mask[4] <opmode> 01 00*4 <crc> (20 B) */
/* LIN-Frame (Erweiterung): AB <subtyp> <len> <payload[len]> 55  (vom CAN-Treiber ignoriert) */
static const uint8_t LIN_START = 0xAB;
#define LIN_SUB_RX   0x01   /* Adapter->PC: auf dem LIN-Bus gesehener Frame     */
#define LIN_SUB_HDR  0x02   /* PC->Adapter: LIN-Header senden (Master, nur WRITE)*/
#define LIN_SUB_RESP 0x03   /* PC->Adapter: Slave-Antwortdaten setzen (nur WRITE) */

static bool     g_can_up = false;
static uint32_t g_frames_rx = 0, g_frames_tx = 0;

HardwareSerial LIN(1);   /* UART1 fuer den LIN-Bus */

/* ---- CAN/TWAI ------------------------------------------------------------- */
static twai_timing_config_t timing_for(uint8_t bitrate_code) {
    switch (bitrate_code) {
        case 0x01: { twai_timing_config_t t = TWAI_TIMING_CONFIG_1MBITS();   return t; }
        case 0x03: { twai_timing_config_t t = TWAI_TIMING_CONFIG_500KBITS(); return t; }
        case 0x07: { twai_timing_config_t t = TWAI_TIMING_CONFIG_125KBITS(); return t; }
        case 0x05: default: { twai_timing_config_t t = TWAI_TIMING_CONFIG_250KBITS(); return t; }
    }
}

static void can_start(uint8_t bitrate_code) {
    if (g_can_up) { twai_stop(); twai_driver_uninstall(); g_can_up = false; }
    twai_general_config_t g = TWAI_GENERAL_CONFIG_DEFAULT(
        (gpio_num_t)PIN_CAN_TX, (gpio_num_t)PIN_CAN_RX, TWAI_MODE_NORMAL);
    g.rx_queue_len = 32; g.tx_queue_len = 32;
    twai_timing_config_t t = timing_for(bitrate_code);
    twai_filter_config_t f = TWAI_FILTER_CONFIG_ACCEPT_ALL();
    if (twai_driver_install(&g, &t, &f) == ESP_OK && twai_start() == ESP_OK)
        g_can_up = true;
}

/* Einen empfangenen CAN-Rahmen im Waveshare-Format an den PC schicken. */
static void usb_emit_can(const twai_message_t &m) {
    uint8_t buf[16]; int n = 0;
    int dlc = m.data_length_code; if (dlc > 8) dlc = 8;
    int ext = m.extd ? 1 : 0;
    buf[n++] = WS_START;
    buf[n++] = (uint8_t)(0xC0 | (ext ? 0x20 : 0) | (dlc & 0x0F));
    if (ext) { for (int i = 0; i < 4; i++) buf[n++] = (uint8_t)((m.identifier >> (8 * i)) & 0xFF); }
    else     { for (int i = 0; i < 2; i++) buf[n++] = (uint8_t)((m.identifier >> (8 * i)) & 0xFF); }
    for (int i = 0; i < dlc; i++) buf[n++] = m.data[i];
    buf[n++] = WS_END;
    Serial.write(buf, n);
    g_frames_rx++;
}

static void can_poll(void) {
    if (!g_can_up) return;
    twai_message_t m;
    while (twai_receive(&m, 0) == ESP_OK) usb_emit_can(m);
}

/* ---- LIN ------------------------------------------------------------------ */
static uint8_t lin_pid(uint8_t id6) {
    id6 &= 0x3F;
    uint8_t b0 = (id6 >> 0) & 1, b1 = (id6 >> 1) & 1, b2 = (id6 >> 2) & 1;
    uint8_t b3 = (id6 >> 3) & 1, b4 = (id6 >> 4) & 1, b5 = (id6 >> 5) & 1;
    uint8_t p0 = (b0 ^ b1 ^ b2 ^ b4) & 1;
    uint8_t p1 = (~(b1 ^ b3 ^ b4 ^ b5)) & 1;
    return (uint8_t)(id6 | (p0 << 6) | (p1 << 7));
}

static void lin_begin(void) {
    pinMode(PIN_LIN_EN, OUTPUT);
    digitalWrite(PIN_LIN_EN, HIGH);                 /* TJA1021 aktiv */
    LIN.begin(9600, SERIAL_8N2, PIN_LIN_RX, PIN_LIN_TX);  /* Truma: 9600 / 2 Stopbits */
}

#if TRUMA_ALLOW_WRITE
/* LIN-Break (>=13 dominante Bits) per Baudraten-Trick, dann Sync+PID (Master). */
static void lin_send_header(uint8_t id6) {
    LIN.updateBaudRate(9600 / 2);                   /* langsamer -> langer 0x00 = Break */
    LIN.write((uint8_t)0x00);
    LIN.flush();
    LIN.updateBaudRate(9600);
    LIN.write((uint8_t)0x55);                        /* Sync */
    LIN.write(lin_pid(id6));                         /* PID  */
    LIN.flush();
}
#endif

/* Passiv: LIN-Bus mitlesen und rohe Bytes an den PC spiegeln (read-only). */
static void lin_poll(void) {
    static uint8_t  frm[16]; static int flen = 0; static uint32_t last = 0;
    uint32_t now = millis();
    if (flen > 0 && (now - last) > 15) {            /* >15 ms Stille = Frame-Ende */
        uint8_t hdr[3] = { LIN_START, LIN_SUB_RX, (uint8_t)flen };
        Serial.write(hdr, 3); Serial.write(frm, flen); Serial.write(WS_END);
        flen = 0;
    }
    while (LIN.available()) {
        uint8_t b = (uint8_t)LIN.read();
        if (flen < (int)sizeof(frm)) frm[flen++] = b;
        last = now;
    }
}

/* ---- USB-CDC Eingabe (vom PC) -------------------------------------------- */
/* Streaming-Parser: findet Init-, CAN- und LIN-Frames im Byte-Strom. */
static void usb_poll(void) {
    static uint8_t b[64]; static int n = 0;
    while (Serial.available()) {
        uint8_t c = (uint8_t)Serial.read();
        if (n == 0 && c != WS_START && c != LIN_START) continue;   /* Sync auf Startbyte */
        if (n < (int)sizeof(b)) b[n++] = c;

        /* --- Init-Frame: AA 55 12 ... (20 Byte) --- */
        if (n >= 3 && b[0] == WS_START && b[1] == 0x55 && b[2] == 0x12) {
            if (n >= 20) { can_start(b[3]); n = 0; }
            continue;
        }
        /* --- CAN-Frame: AA <typ C0..> ... 55 --- */
        if (n >= 2 && b[0] == WS_START && (b[1] & 0xC0) == 0xC0) {
            int ext = (b[1] & 0x20) ? 1 : 0, dlc = b[1] & 0x0F, idlen = ext ? 4 : 2;
            int total = 2 + idlen + dlc + 1;
            if (n >= total) {
                if (b[total - 1] == WS_END) {
                    twai_message_t m = {};
                    m.extd = ext; m.data_length_code = dlc;
                    uint32_t id = 0; for (int k = 0; k < idlen; k++) id |= (uint32_t)b[2 + k] << (8 * k);
                    m.identifier = id;
                    for (int i = 0; i < dlc; i++) m.data[i] = b[2 + idlen + i];
                    if (g_can_up && twai_transmit(&m, pdMS_TO_TICKS(10)) == ESP_OK) g_frames_tx++;
                }
                n = 0;
            }
            continue;
        }
        /* --- LIN-Frame vom PC: AB <sub> <len> <payload> 55 --- */
        if (n >= 3 && b[0] == LIN_START) {
            int len = b[2]; int total = 3 + len + 1;
            if (n >= total) {
                if (b[total - 1] == WS_END) {
#if TRUMA_ALLOW_WRITE
                    if (b[1] == LIN_SUB_HDR && len >= 1) lin_send_header(b[3]);
                    /* LIN_SUB_RESP: Slave-Antwort - spaeter (Truma-inetbox-Rolle). */
#endif
                }
                n = 0;
            }
            continue;
        }
        if (n >= (int)sizeof(b)) n = 0;             /* Ueberlauf -> Resync */
    }
}

/* ---- Setup / Loop --------------------------------------------------------- */
void setup() {
    Serial.begin(115200);                           /* nativer USB-CDC */
    lin_begin();
    /* CAN startet erst, wenn das Tool den Init-Frame schickt (Bitrate steht darin). */
}

void loop() {
    usb_poll();
    can_poll();
    lin_poll();
}
