# Serienprotokoll (PC ↔ Adapter) · Serial protocol

Der Adapter ist am PC ein **Waveshare‑USB‑CAN‑A‑kompatibler** Stick, damit der vorhandene
RP1210‑Shim ihn ohne Änderung nutzt. Darüber hinaus ein **LIN‑Zusatzkanal** mit eigenem
Startbyte.

Alle Zahlen hex. USB‑CDC, 115200 Baud (bei nativem USB‑CDC egal, aber der Shim öffnet so).

## 1. Init-Frame (PC → Adapter) — 20 Byte
```
AA 55 12 <bitrate> <ftype> F0 F1 F2 F3 M0 M1 M2 M3 <opmode> 01 00 00 00 00 <crc>
```
- `bitrate`: `01`=1000k, `03`=500k, `05`=250k, `07`=125k (Truma iNet‑X: **250k** → `05`).
- `ftype`: `02` = Extended/29‑Bit.
- `F*`/`M*`: Filter/Maske (Shim schickt 0 = alles durch).
- `opmode`: `00` = normal.
- `crc`: Summe der Bytes `[2..18]` **& 0xFF**.

Reaktion: Adapter startet den TWAI‑Controller mit der Bitrate. (Keine Antwort nötig.)

## 2. CAN-Frame (beide Richtungen)
```
AA <typ> <id LE(2 oder 4)> <data[dlc]> 55
```
- `typ` = `0xC0 | (ext?0x20:0) | (dlc & 0x0F)`.
- `ext=1` → 4 ID‑Bytes little‑endian (29‑Bit); sonst 2 (11‑Bit).
- PC → Adapter: Adapter sendet den Frame auf CAN.
- Adapter → PC: ein auf CAN empfangener Frame.

> Identisch zum Waveshare‑Stick → `rp1210_waveshare.c` (`can_tx` / Reader) passt 1:1.

## 3. LIN-Frame (Erweiterung, Startbyte `AB`)
Ein reiner CAN‑Treiber ignoriert `AB…` (er sucht `AA` + `typ&0xC0==0xC0`). Für den
kombinierten LIN+CAN‑Betrieb versteht ein erweiterter Treiber zusätzlich:
```
AB <sub> <len> <payload[len]> 55
```
- `sub=01` **LIN_RX** (Adapter → PC): roher LIN‑Frame, wie auf dem Bus gesehen
  (`payload` = Sync/PID/Daten/Checksum, je nach Bus). Read‑only, immer aktiv.
- `sub=02` **LIN_HDR** (PC → Adapter): LIN‑Header senden (Master). `payload[0]` = 6‑Bit‑ID.
  **Nur wenn `TRUMA_ALLOW_WRITE=1`.**
- `sub=03` **LIN_RESP** (PC → Adapter): Slave‑Antwortdaten setzen (Truma‑inetbox‑Rolle).
  **Nur `TRUMA_ALLOW_WRITE=1`.** (Noch nicht implementiert.)

## 4. Treiber-Anbindung (RP1210-Shim)
- **CAN heute:** Der Shim öffnet `TRUMA_WAVESHARE_COM` (oder INI `ComPort`) und spricht
  genau dieses Protokoll. Den COM‑Port des ESP32 eintragen → fertig, altes **und** neues Tool.
- **LIN später:** Der Shim bekommt einen zweiten Kanal, der `AB…`‑Frames liest/schreibt und
  die LIN/TIN‑Geräte (Combi/Aventa‑1.G, CP‑plus/CI) an das Tool meldet. Entwurf in
  `truma_emulator_plan.md`.

## 5. Beispiel
250k‑Init: `AA 55 12 05 02 00 00 00 00 00 00 00 00 00 01 00 00 00 00 <crc>`
CAN‑TX 29‑Bit `0x18EF0AEA`, 3 Byte `01 02 03`:
`AA E3 EA 0A EF 18 01 02 03 55`  (`typ=0xC0|0x20|3=0xE3`, ID little‑endian).
