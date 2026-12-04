<h1 align="center">🔥 LIN Diagnose für Truma-Heizungen</h1>
<h3 align="center">Inoffizielles Werkstatt-Werkzeug für den LIN-Bus – mit einfachem FTDI-Adapter statt Baby-LIN</h3>

<p align="center">
  <img src="https://img.shields.io/badge/Bus-LIN%201.3%E2%80%932.2-0089D0" alt="LIN-Bus">
  <img src="https://img.shields.io/badge/Hardware-FTDI%20%2B%20TJA1020%2F1021-0075A9" alt="Hardware">
  <img src="https://img.shields.io/badge/Python-3.9%2B-orange" alt="Python">
  <img src="https://img.shields.io/badge/Abh%C3%A4ngigkeiten-nur%20pyserial-brightgreen" alt="Nur pyserial">
  <img src="https://img.shields.io/badge/Oberfl%C3%A4che-Browser-blueviolet" alt="Browser">
  <img src="https://img.shields.io/badge/Lizenz-PolyForm%20Noncommercial-blue" alt="Lizenz PolyForm Noncommercial">
  <img src="https://img.shields.io/badge/Status-Beta%20%2F%20ungetestet-yellow" alt="Status">
</p>

<p align="center">
  <strong>🇩🇪 Deutsch</strong> · <a href="README_EN.md">🇬🇧 English</a>
</p>

<p align="center">
  <a href="https://cyclemat.github.io/truma-lin-diagnose/"><strong>🌐 Online-Tool öffnen</strong></a> <em>(Beta)</em> – direkt im Browser, ohne Installation
</p>

> **Heizung erkennen, Live-Werte lesen, aktive Fehler anzeigen – und nach der Reparatur den Fehlerspeicher löschen.**

---

## 🚧 Beta – alles noch nicht an echter Hardware getestet!

**Das ganze Werkzeug ist Beta.** Es ist komplett gegen eine **byte-genaue Simulation** einer Combi getestet (Erkennung, Live-Werte,
Fehlertexte, Freischaltung der 2018er Geräte). An einer **echten Heizung lief es noch nicht**.

- FTDI-Timing (Break, Latency-Timer) am echten Bus ist ungeprüft.
- **Fehlerspeicher lesen/löschen** ist rekonstruiert. Bitte zuerst **nur lesen** und
  die Rohframes mit der Protokoll-Doku abgleichen, erst dann löschen.

Wer eine Truma-Heizung und einen LIN-Adapter auf dem Tisch hat: Rückmeldungen und Mitschnitte sind sehr willkommen!

---

## 🚀 Über das Projekt

Truma-Heizungen sprechen über den **LIN-Bus**. Die offizielle Diagnose braucht einen teuren Baby-LIN-Adapter. Dieses
Werkzeug macht dasselbe Lesen mit einem **FTDI-USB-Adapter und einem LIN-Transceiver für ein paar Euro** – die
Oberfläche läuft im Browser.

> 💡 **Woher es kommt:** In [Simple Open Camper](https://github.com/cyclemat/simple-open-camper) bediene ich die
> Truma-Heizung bereits über den LIN-Bus. Bei der Reparatur einer Combi (Brenner/Gasdüse) fehlte mir dann ein
> Werkzeug, das sagt, **was** die Heizung eigentlich hat – und das den alten Fehler nach der Reparatur aus dem
> Speicher holt. Daraus ist dieses Werkzeug entstanden.

- 🖥️ Läuft auf jedem PC mit Python – **nur `pyserial`** wird gebraucht
- 🌐 Oberfläche im Browser, öffnet sich von selbst
- 🧪 **Simulator eingebaut**: alles ohne Hardware ausprobieren

> ⚠️ **Nur Diagnose und Instandsetzung.** Das Werkzeug entriegelt **keine aktive Störung** – die dafür nötige
> Zugangssperre (Challenge-Response) ist bewusst **nicht** nachgebaut. Eine Gasheizung geht nach der Reparatur
> durch die Abnahme von geschultem Personal bzw. die Gasprüfung.

---

## ✨ Funktionen *(alle Beta)*

- 🔎 **Geräteerkennung** über die Produkt-ID (Dienst B2) → Gerätefamilie (Combi, VarioHeat, AquaGo, Aventa, Mover …)
- 🔀 **Schalter Master / Slave** im Online-Tool: Diagnose als Master oder gefahrlos nur mitlesen, während das CP plus
  Master bleibt – mit Tabelle aller mitgelesenen Frames und Prüfsummen
- 🔓 **Diagnose freischalten** bei Combi ab 2018 (Dienst B7) – erst danach antworten diese Geräte
- 🌡️ **Live-Werte** mit Einheiten: Temperaturen, Spannungen, Gebläse, Gasventile, Flammenüberwachung, Heizstufen …
- 🚨 **Aktive Fehler** mit Fehlernummer und Quelle (Steuerung, Brenner, Hauptplatine) – die Bedeutung steht in den
  Service-Unterlagen des Herstellers
- 📜 **Fehlerspeicher auslesen** (Speicherdienste B9/BA)
- 🧹 **Fehlerspeicher löschen** (BC) – nur nach erfolgreicher Reparatur, mit Bestätigung
- 📋 **Protokoll-Fenster** in der Oberfläche: was gesendet und empfangen wurde

### Unterstützte Geräte

| Gerät | Erkennung | Live-Werte & Fehler |
|---|---|---|
| Combi Gas bis 2018 (ID 0x0301) | *(Beta)* | *(Beta)* – in der Simulation geprüft |
| Combi Gas ab 2018 (ID 0x0340) | *(Beta)* | *(Beta)* – in der Simulation geprüft |
| Combi D Diesel ab 2018 (ID 0x0320) | *(Beta)* | *(Beta)* – in der Simulation geprüft |
| VarioHeat, AquaGo, Aventa, Mover | *(Beta)* – nur Gerätefamilie | noch nicht – Profil fehlt |

---

## 📋 Voraussetzungen

- **PC** mit Windows, Linux oder macOS und **Python 3.9+**
- **FTDI-USB-Adapter** (3,3 V TTL)
- **LIN-Transceiver**, z. B. TJA1020 oder TJA1021 (fertige Module mit Master-Jumper sind am einfachsten)
- **12 V** für den Transceiver – meist direkt von der Heizung bzw. dem Bordnetz

---

## 🔌 Verkabelung

### Master oder Slave?

Auf einem LIN-Bus gibt es genau **einen Master**: Er gibt den Takt vor und fragt die Geräte nacheinander ab. Die
Heizung ist immer **Slave** – sie antwortet nur, wenn sie gefragt wird. Im Fahrzeug ist normalerweise das **CP plus**
der Master. Das Online-Tool hat dafür einen Schalter:

| Betriebsart | CP plus | Master-Jumper | Das Werkzeug … | Wofür |
|---|---|---|---|---|
| **Slave – nur mitlesen** | bleibt dran (Master) | **offen** (INH frei) | sendet **nichts**, liest nur mit | erster, gefahrloser Test der Verkabelung |
| **Master – Diagnose** | **abstecken** | **gesetzt** (INH ↔ LIN bzw. 1 kΩ + Diode) | fragt selbst ab | Geräte-ID, Diagnose-Werte, aktive Fehler |

**Slave – nur mitlesen** (CP plus bleibt Master):

![Anschlussplan Slave](docs/bilder/lin_slave.svg)

**Master – Diagnose** (CP plus abgesteckt):

![Anschlussplan Master](docs/bilder/lin_master.svg)

**RJ12-Buchse an der Combi:** **Pin 3 = LIN**, **Pin 5 = Masse**, keine 12 V an der Buchse – vor dem Anschließen bitte
nachmessen *(Beta)*. Achtung bei gedrehten Telefonkabeln: dort liegt am anderen Ende LIN auf Pin 4. Ausführlich im
**[Wiki: Anschluss und RJ12-Belegung](https://github.com/cyclemat/truma-lin-diagnose/wiki/Anschluss-und-RJ12)**.

![RJ12-Belegung](docs/bilder/rj12_truma.svg)

### Allgemein

```
PC ── USB ── FTDI (3,3 V TTL) ── TX/RX ── LIN-Transceiver ── LIN ──── Heizung
                                              │  12 V ──────────────── + 12 V
                                              │  GND ───────────────── Masse
```

- Der PC ist **Master**: Pull-up **1 kΩ + Diode nach 12 V** am LIN-Pin (bei vielen Modulen per Jumper).
- **Nur ein Master am Bus** → das Bedienteil (z. B. CP plus) während der Diagnose **abklemmen**.
- **FTDI-Latency-Timer auf 1 ms** stellen (Gerätemanager → Anschlüsse → Eigenschaften → Anschlusseinstellungen →
  Erweitert), sonst ist das Timing für LIN zu langsam.
- **Baudrate:** alle Heizungen (Combi, VarioHeat, AquaGo, Aventa) **9600** – ist vorgewählt. Nur CI-BUS/CP plus 19200.

---

## 📦 Installation und Start

### 🌐 Online im Browser – ohne Installation *(Beta)*

Wie ein Online-Flasher: Seite in **Chrome oder Edge am PC** öffnen, **Adapter verbinden** drücken, Anschluss wählen –
fertig. Kein Python, nichts zu installieren. Ohne Adapter lässt sich dort auch der Simulator starten.
Mit **Mitschnitt speichern** lädst du alle Frames als Textdatei herunter.

➡️ **[Online-Tool öffnen](https://cyclemat.github.io/truma-lin-diagnose/)** *(Beta)*

### 🧪 Ohne Hardware ausprobieren (Python)

```
python server.py --sim
```
(Windows: Doppelklick auf **`start.bat`**)

Der Browser öffnet `http://127.0.0.1:8777`. Im Port-Menü ein **simuliertes Gerät** wählen → **Verbinden & erkennen** →
**Diagnose freischalten**. Du siehst Gerät, Live-Werte und einen Beispiel-Fehler.

### 🔧 Mit echter Heizung

1. Einmalig: `pip install -r requirements.txt`
2. Adapter anschließen (siehe [Verkabelung](#-verkabelung)), Bedienteil abklemmen.
3. Starten:
   ```
   python server.py
   ```
   (Windows: Doppelklick auf **`start_hardware.bat`**)
4. COM-Port wählen, Baud **9600**, **Verbinden & erkennen**. Bei einer Combi ab 2018 zusätzlich
   **Diagnose freischalten**.

### 📜 Fehlerspeicher

Vorerst über die Kommandozeile:

```
python errorlog.py read  COM5 0x0340             # Fehlerspeicher lesen
python errorlog.py clear COM5 0x0340 CONFIRM     # löschen – nur NACH erfolgreicher Reparatur
```

Ohne `CONFIRM` am Ende wird nichts gelöscht.

---

## 🛠 Wartung und Tests

| Aktion | Befehl |
|---|---|
| Simulator starten | `python server.py --sim` |
| Mit Hardware starten | `python server.py` |
| Tests gegen die Simulation | `python test_sim.py` |
| Online-Profile neu erzeugen (nach Änderung an `profiles.py`) | `python tools/export_profile.py` |
| Tests der Online-Version | `tools/test_web.html` in Chrome öffnen |
| Fehlerspeicher lesen | `python errorlog.py read <COMx> <FID>` |

`test_sim.py` prüft PID und Prüfsumme, die Profile (Bitpositionen ohne Überschneidung), Geräteerkennung, Live-Werte
mit Einheiten, aktive Fehler und die Freischaltung – für alle drei Combi-Profile.

---

## 📁 Aufbau

| Datei | Inhalt |
|---|---|
| `server.py` | Web-Server (nur Python-Standardbibliothek) |
| `controller.py` | Ablauf: verbinden, erkennen, freischalten, Werte abfragen, Fehler |
| `linbus.py` | LIN-Master: Break, PID, Prüfsumme, Frames, Diagnose-Frames, serielle Anbindung |
| `profiles.py` | Eigene Geräteprofile: Frames, Bitpositionen, Skalierung, Einheiten |
| `devices.py` | Werte dekodieren, Gerätefamilie erkennen |
| `ldfparse.py` | Leser für LIN-Beschreibungsdateien (LDF, LIN 1.3–2.2) – keine LDF-Dateien enthalten |
| `errorlog.py` | Fehlerspeicher lesen/löschen |
| `sim.py` | Simuliertes Gerät zum Testen ohne Hardware |
| `test_sim.py` | Tests gegen die Simulation |
| `web/` | Oberfläche für die Python-Version |
| `docs/` | Online-Version (Web Serial, läuft komplett im Browser) |
| `tools/` | Profil-Export für die Online-Version, Browser-Test |

---

## ⚠ Bekannte Einschränkungen

- **Noch an keiner echten Heizung getestet** – siehe oben.
- Fehlerspeicher nur über die Kommandozeile, noch nicht in der Oberfläche.
- Die **Fehler-Historie** (mehrere Einträge mit Betriebsstunden und Messwerten) wird noch nicht aufgeschlüsselt.
- Live-Werte nur für die Combi; VarioHeat, AquaGo und Aventa werden erkannt, aber noch nicht ausgelesen.
- Zu Fehlernummern gibt es **keine Fehlertexte** – die gehören dem Hersteller und werden nicht mitgeliefert.
- **Aktive Störungen lassen sich nicht entriegeln** – das ist Absicht und bleibt so.

---

## 🧩 Daten, Protokoll & verwandte Projekte

- **Alles im Repo ist eigenständig geschrieben** – kein Code, keine Dateien, keine Texte und keine Datenbanken von
  Truma.
- Die Geräteprofile enthalten nur die **Protokollfakten**, die für die Zusammenarbeit mit dem Gerät nötig sind
  (Frame-ID, Bitposition, Skalierung, Einheit), mit eigenen Namen und eigener Auswahl.
- Keine Fehlertexte des Herstellers, keine LIN-Beschreibungsdateien des Herstellers.
- Verwandt: [Simple Open Camper](https://github.com/cyclemat/simple-open-camper) – bedient Truma-Heizung und Alde
  über den LIN-Bus im Alltag.

---

## 🛠 Feedback & Beiträge

- Fehler und Ideen bitte als Issue melden – am besten mit Gerät, FID und Mitschnitt aus dem Protokoll-Fenster
- An einer echten Heizung getestet? Bitte Bescheid geben – auch wenn es nicht klappt!

---

## ❤ Support & Spenden

Das Projekt entsteht in der Freizeit. Wenn es dir hilft, freue ich mich über einen Kaffee:

**[☕ PayPal – CycleMat unterstützen](https://paypal.me/cyclemat)**

Kein Druck, keine Werbung, keine Bezahlschranke – einfach Open Source mit Leidenschaft ❤

---

## 📜 Lizenz

**[PolyForm Noncommercial 1.0.0](LICENSE)** – Copyright © 2026 cyclemat.

- ✅ **Erlaubt:** privat nutzen, ändern, weitergeben – ohne kommerziellen Zweck.
- ❌ **Nicht erlaubt ohne gesonderte Lizenz:** die Software oder Geräte damit verkaufen oder als Dienstleistung
  anbieten.

---

## 📄 Markenhinweis

> ⚠️ **Ich habe nichts mit Truma zu tun.** Ich bin weder Mitarbeiter noch Partner oder Händler von Truma und
> arbeite nicht in deren Auftrag. Dieses Werkzeug ist **kein Produkt von Truma**, wird von Truma weder geprüft
> noch unterstützt – bitte bei Fragen dazu **nicht** an den Truma-Service wenden.

**Privates Hobbyprojekt.** Nicht verbunden mit der Truma Gerätetechnik GmbH & Co. KG, Lipowsky (Baby-LIN) oder FTDI.
Die genannten Namen sind Marken ihrer Inhaber und dienen nur der Beschreibung. Arbeiten an Gasanlagen gehören in
fachkundige Hände – Nutzung auf eigene Verantwortung.

---

<p align="center"><strong>CycleMat · Heizungen verstehen statt raten.</strong></p>
