# Anschluss und RJ12-Belegung *(Beta)*

## Was man braucht
- **FTDI-USB-Adapter**, Jumper auf **3,3 V**
- **LIN-Transceiver**, z. B. TJA1020/TJA1021-Modul (MCP2025 sinngemäß) – den LIN-Bus **nie direkt** an den Adapter
- **RJ12-Kabel (6P6C)**, am besten **1:1 (gerade)**, oder ein RJ12-Verteiler zwischen Combi und CP plus
- **12 V** aus dem Bordnetz für den Transceiver (mit Sicherung, z. B. 1 A)

## RJ12-Belegung am Truma-Bus

![RJ12-Belegung](https://raw.githubusercontent.com/cyclemat/truma-lin-diagnose/main/docs/bilder/rj12_truma.svg)

| Pin | Belegung | Anschluss |
|---|---|---|
| 1 | – | nicht anschließen |
| 2 | – | nicht anschließen |
| **3** | **LIN** | an **LIN** am Transceiver |
| 4 | – | nicht anschließen |
| **5** | **Masse (GND)** | an **GND** am Transceiver |
| 6 | – | nicht anschließen |

- **Zählweise:** Stecker so halten, dass die **Kontakte zu dir** zeigen, die **Rastnase von dir weg** und das **Kabel
  nach unten** – dann ist **Pin 1 links**. In der Buchse ist es spiegelbildlich.
- **Keine 12 V an der Buchse.** Der Transceiver bekommt seine 12 V aus dem Bordnetz.
- Alle Geräte hängen **parallel** am Bus – Combi, CP plus und weitere Geräte sind über RJ12-Verteiler verbunden. Man
  kann an jeder freien Buchse der Combi oder per Verteiler einschleifen.

### ⚠️ Gedrehte Kabel
Viele RJ12-Telefonkabel sind **gedreht**: Pin *n* wird am anderen Ende zu Pin *7 − n*. Dann liegt am anderen Ende
**LIN auf Pin 4** und **Masse auf Pin 2**. Daher kommt die Angabe „Pin 4 = LIN“, die man manchmal liest. Ein gerades
Kabel nehmen oder am Gerät messen.

### Vor dem Anschließen messen
| Messung | Erwartet |
|---|---|
| Pin 5 ↔ Karosserie / Minuspol | Durchgang (Masse) |
| Pin 3 ↔ Pin 5, Anlage an, Ruhe | etwa Bordspannung (≈ 12 V) |
| Pin 3 ↔ Pin 5, CP plus spricht | Spannung schwankt / sinkt etwas (Datenverkehr) |

## Transceiver anschließen

| Transceiver | Anschluss |
|---|---|
| VBAT / VS / 12V | **+12 V** Bordnetz (mit Sicherung) |
| GND | Fahrzeugmasse, **RJ12 Pin 5** und **GND am FTDI** |
| LIN | **RJ12 Pin 3** |
| RXD | **RX** am FTDI (Pull-up 4,7 kΩ nach 3,3 V, auf fertigen Modulen meist schon drauf) |
| TXD | **TX** am FTDI |
| SLP / NSLP (MCP2025: CS) | **3,3 V** – sonst schläft der Chip |
| INH / Master-Jumper | **nur im Master-Betrieb** setzen – siehe [[Master und Slave|Master-und-Slave]] |

- **FTDI-Latency-Timer auf 1 ms** (Windows: Gerätemanager → Anschlüsse → FTDI-Port → Eigenschaften →
  Anschlusseinstellungen → Erweitert).
- **Kommt nichts an:** RX und TX tauschen, 12 V und Masse am Transceiver prüfen, SLP auf 3,3 V, RJ12 Pin 3/5 messen.

**Quellen** (nur Protokoll- und Anschlusswissen): [danielfett/inetbox.py](https://github.com/danielfett/inetbox.py),
[muccc/WomoLIN](https://github.com/muccc/WomoLIN), [mc0110/inetbox2mqtt](https://github.com/mc0110/inetbox2mqtt/blob/main/doc/ELECTRIC.md)
