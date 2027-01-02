# Hardware · Pins & Transceiver

## A) USB-Adapter — ESP32-C3 Super Mini

**USB:** nativer USB‑CDC (USB Serial/JTAG on‑chip, D−=GPIO18, D+=GPIO19). Kein CH340.
In PlatformIO zwingend `ARDUINO_USB_CDC_ON_BOOT=1` (steht in `platformio.ini`).
**Strapping‑Pins meiden:** GPIO2, GPIO8, GPIO9.

| Signal | GPIO | an Transceiver |
|---|---|---|
| CAN_TX | 5 | SN65HVD230 **CTX/D** |
| CAN_RX | 4 | SN65HVD230 **CRX/R** |
| LIN_TX | 7 | TJA1021 **TXD** |
| LIN_RX | 6 | TJA1021 **RXD** |
| LIN_EN | 10 | TJA1021 **EN/NSLP** |
| USB | 18/19 | (reserviert) |

**CAN‑Transceiver SN65HVD230** (3,3 V): VCC=3V3, GND, CANH/CANL an den Bus, **120 Ω**
zwischen CANH/CANL an **beiden** Busenden. Truma iNet‑X: **250 kbit/s**.

**LIN‑Transceiver TJA1021** (von Truma selbst genutzt): VCC=3V3 (Logik), **VBAT = 12 V**
(LIN braucht 12 V!), LIN an den Bus, **Master‑Pullup 1 kΩ** von LIN nach 12 V (als Slave
30 kΩ, meist im Chip). Truma‑LIN: **9600 Baud, 8N2** (2 Stopbits).

> CAN + LIN + USB gleichzeitig ist auf dem C3 kein Problem (TWAI eigener Controller,
> LIN auf UART1, USB nativ). Zwei getrennte LIN‑Busse (alt+neu) bräuchten einen zweiten
> UART → dann besser ESP32‑C6/S3.

## B) Display — CYD (ESP32-2432S028R)  [STUB]

ESP32‑WROOM‑32 (Dual‑Core, **kein PSRAM**), 4 MB Flash, 2,8″ **320×240** ILI9341 (manche
Chargen ST7789 → dann `ST7789_DRIVER` + `TFT_INVERSION_ON`), Touch **XPT2046** (resistiv,
eigener SPI‑Bus), microSD.

**Belegte Pins:** TFT SPI MISO=12 MOSI=13 SCK=14 CS=15 DC=2 BL=21; Touch CLK=25 MOSI=32
MISO=39 CS=33 IRQ=36; SD MISO=19 MOSI=23 SCK=18 CS=5; RGB‑LED 4/16/17; LDR=34; Speaker=26.

**Freie, herausgeführte Pins:** **GPIO22** (P3+CN1), **GPIO27** (CN1), **GPIO35**
(P3, **nur Eingang**). CN1 liefert **3V3 + GND** für externe Transceiver.

**CAN auf der CYD:** TWAI ist frei mappbar → **CAN_TX=22, CAN_RX=35** (RX=input‑only passt,
RX ist nur Eingang), SN65HVD230 an CN1‑3V3. **CAN+LIN+LVGL** zusammen ist **pin‑eng**:
für LIN bliebe nur GPIO27 (+ Backlight‑Pin 21 oder USB‑UART 1/3 opfern). Realistisch:
**CYD = CAN‑only‑Display**; LIN/TIN macht der C3‑Adapter.

**LVGL:** ohne PSRAM mit **Teil‑Buffer** (z. B. 320×40×2 ≈ 25 kB, Double‑Buffer + DMA),
LVGL‑Heap 32–48 kB, Assets aus Flash/SD. UI auf einen Core, CAN‑Task auf den anderen.
Bewährt: `rzeldent/esp32-smartdisplay` (LVGL 9) **oder** TFT_eSPI + XPT2046 + LVGL 9
(Random Nerd Tutorials / witnessmenow CYD‑Repo).

**Design:** SOC‑Stil (dunkel `#0F1215`, Bernstein `#F3A43B`, Inter‑Font), Kacheln für
Combi/Aventa/Batterie, zweisprachig DE/EN.
