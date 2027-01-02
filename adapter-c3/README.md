# Truma LIN+CAN USB-Adapter (ESP32) · Truma LIN+CAN USB adapter (ESP32)

**Status: BETA / ungetestet an echter Hardware.** Kein Umgehen von Geräte­sicherungen.
LIN-Schreiben nur mit Build-Schalter `TRUMA_ALLOW_WRITE=1` (ab Werk `0`).

---

## Deutsch

Ein kleiner, billiger **USB-Adapter** auf Basis eines **ESP32‑C3 Super Mini**, der am PC
gleichzeitig **CAN** (Truma iNet‑X) und **LIN** (Truma TIN/CI, z. B. CP plus / Combi) kann.

Der Adapter spricht am PC **das Serienprotokoll des „Waveshare USB‑CAN‑A"** nach – dadurch
findet ihn der vorhandene **RP1210‑Shim** (`LIPOWSKYRP32.dll`) **ohne Änderung**, sowohl im
**alten als auch im neuen** Truma‑Tool. Der LIN‑Kanal nutzt einen eigenen Frame‑Marker
(`0xAB`), den ein reiner CAN‑Treiber ignoriert.

### Warum
Der Waveshare‑Stick kann **nur CAN**. Truma nutzt aber **CAN *und* LIN** (die alten
Geräte wie Combi/Aventa‑1.G hängen per TIN/LIN hinter dem Panel; CP plus = CI‑Bus = LIN).
Dieser Adapter bringt beide Busse an einen USB‑Port.

### Ziele (zwei Build‑Targets)
- `esp32c3-supermini` – der **USB‑Adapter** (dieses Dokument).
- `cyd` – ein **eigenes Truma‑Display** auf dem *Cheap Yellow Display* (ESP32‑2432S028R),
  LVGL, SOC‑Stil. **Noch Stub** (siehe [docs/HARDWARE.md](docs/HARDWARE.md)).

### Bauen / Flashen
```
pio run -e esp32c3-supermini            # bauen
pio run -e esp32c3-supermini -t upload  # flashen (COM-Port automatisch)
```
> Firmware‑Grundsatz: Steuer-/Schreibkommandos sind **ab Werk aus**. Für LIN‑Schreiben
> (Master‑Header / Slave‑Antwort) in `platformio.ini` bewusst `TRUMA_ALLOW_WRITE=1`
> setzen – das kann Schutzfunktionen umgehen, daher getrennt und nur zum Selbstbauen.

### Verkabelung (Kurz, Details: docs/HARDWARE.md)
- **CAN:** SN65HVD230 (3,3 V) – CTX←GPIO5, CRX→GPIO4, CANH/CANL an den Bus, 120 Ω je Ende.
- **LIN:** TJA1021 – TXD←GPIO7, RXD→GPIO6, EN←GPIO10, LIN an den Bus, **VBAT = 12 V**,
  Master‑Pullup 1 kΩ (LIN→12 V). Truma‑LIN: **9600 Baud, 8N2**.
- **USB:** nativer USB‑CDC des C3 (GPIO18/19 – nicht anderweitig belegen).

---

## English

A small, cheap **USB adapter** based on an **ESP32‑C3 Super Mini** that speaks both
**CAN** (Truma iNet‑X) and **LIN** (Truma TIN/CI) to the PC at once.

On the PC it emulates the **Waveshare USB‑CAN‑A serial protocol**, so the existing
**RP1210 shim** (`LIPOWSKYRP32.dll`) detects it **unchanged** in both the old and new
Truma tool. The LIN channel uses a separate frame marker (`0xAB`) that a pure CAN driver
ignores.

Write access on the bus (LIN master header / slave reply) is **off by default** and only
enabled with the build switch `TRUMA_ALLOW_WRITE=1`, because it can bypass device
safety features. Read/sniff is always allowed.

### Build / flash
```
pio run -e esp32c3-supermini
pio run -e esp32c3-supermini -t upload
```

See [docs/SERIAL_PROTOCOL.md](docs/SERIAL_PROTOCOL.md) and
[docs/HARDWARE.md](docs/HARDWARE.md).

---

### Lizenz / License
Eigene Umsetzung des **offenen** CAN/LIN‑ und des Waveshare‑Serienprotokolls. Aus
GPL‑Projekten (z. B. `esphome-truma_inetbox`) wurde **nur Protokollwissen** verwendet,
kein Quellcode. Truma‑Fehlertexte und sicherheitskritisches Steuer‑/Freischaltwissen
sind **nicht** Teil dieses Repos.
