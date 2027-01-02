<p align="center">
  <img src="docs/bilder/banner.jpg" alt="Truma LIN-CAN Tool" width="100%">
</p>

<h1 align="center">🔥 LIN &amp; CAN Diagnose für Truma-Geräte</h1>
<h3 align="center">Inoffizielles Werkstatt-Werkzeug für den LIN-Bus (Heizungen, Klima) und den CAN-Bus der neuen Generation (iNet X) – mit einfachen Adaptern statt Baby-LIN</h3>

<p align="center">
  <img src="https://img.shields.io/badge/Bus-LIN%201.3%E2%80%932.2-0089D0" alt="LIN-Bus">
  <img src="https://img.shields.io/badge/Bus-CAN%20J1939%20(Beta)-0089D0" alt="CAN-Bus">
  <img src="https://img.shields.io/badge/Hardware-FTDI%20%2B%20TJA1020%2F1021-0075A9" alt="Hardware">
  <img src="https://img.shields.io/badge/Python-3.9%2B-orange" alt="Python">
  <img src="https://img.shields.io/badge/Abh%C3%A4ngigkeiten-nur%20pyserial-brightgreen" alt="Nur pyserial">
  <img src="https://img.shields.io/badge/Oberfl%C3%A4che-Browser-blueviolet" alt="Browser">
  <img src="https://img.shields.io/badge/Lizenz-PolyForm%20Noncommercial-blue" alt="Lizenz PolyForm Noncommercial">
  <img src="https://img.shields.io/badge/Status-Beta%20%2F%20an%20echter%20Heizung%20getestet-yellow" alt="Status">
</p>

<p align="center">
  <strong>🇩🇪 Deutsch</strong> · <a href="README_EN.md">🇬🇧 English</a>
</p>

<p align="center">
  <a href="https://cyclemat.github.io/truma-lin-diagnose/"><strong>🌐 Online-Tool öffnen</strong></a> <em>(Beta)</em> – direkt im Browser, ohne Installation
</p>

> **Heizung erkennen, Live-Werte lesen, aktive Fehler anzeigen – und nach der Reparatur den Fehlerspeicher löschen.**
>
> **Neu (Beta):** den CAN-Bus der neuen Generation (iNet X, Aventa 2. Generation, RV Core) mitlesen und dekodieren –
> und zum Testen ein eigenes Gerät nachbilden. Siehe [Wiki: CAN / iNet X](https://github.com/cyclemat/truma-lin-diagnose/wiki/CAN-iNet-X).

---

## 🚧 Beta – an einer echten Heizung getestet

**Das ganze Werkzeug ist Beta.** Es ist komplett gegen eine **byte-genaue Simulation** getestet (Erkennung, Live-Werte,
Fehlertexte, Freischaltung der 2018er Geräte). **Erster Test an echter Hardware (Dezember 2026):** Combi Gas ab 2018
(Software 2.0.1) mit FTDI-Adapter (FT232R) und TJA1021-Modul, **Python- und Online-Version**:

- ✅ Geräteerkennung, Live-Werte (0x21/0x22) und **Fehler-Log lesen** (Einträge mit Fehlernummer, Betriebsstunden,
  Brennerstarts, Spannung) funktionieren.
- ✅ **Fehlerspeicher löschen** funktioniert. Tipp: vorher lesen und die Datei speichern.
- ✅ Die **Online-Version** (Browser) läuft an der echten Heizung.
- 🔒 Eine **aktive Störung entriegeln** geht nur, wenn du selbst eine Datei `secret.txt` mit dem Schlüssel lädst (siehe Hinweis unten).
- ❓ Alle anderen Geräte sind an echter Hardware noch ungetestet.
- Wichtig für den Master-Betrieb: gemeinsame **Masse** mit der Heizung, Transceiver mit **12 V** versorgt, SLP auf
  High, Master-Brücke gesetzt, CP Plus abgesteckt.

Wer eine Truma-Heizung und einen LIN-Adapter auf dem Tisch hat – oder eine Anlage mit iNet X und einen
USB-CAN-Adapter: Rückmeldungen und Mitschnitte sind sehr willkommen!

---

## 🚀 Über das Projekt

Truma-Heizungen sprechen über den **LIN-Bus**. Die offizielle Diagnose braucht einen teuren Baby-LIN-Adapter. Dieses
Werkzeug macht dasselbe Lesen mit einem **FTDI-USB-Adapter und einem LIN-Transceiver für ein paar Euro** – die
Oberfläche läuft im Browser.

Die neuere Generation (iNet X, Aventa 2. Generation, RV Core) spricht **CAN (J1939)**. Dafür hat das Online-Tool
eigene Karten: mitlesen und dekodieren mit einem **USB-CAN-A-Adapter** und – zum Testen – ein eigenes Gerät
nachbilden (Einzelheiten im [Wiki](https://github.com/cyclemat/truma-lin-diagnose/wiki/CAN-iNet-X)).

> 💡 **Woher es kommt:** In [Simple Open Camper](https://github.com/cyclemat/simple-open-camper) bediene ich die
> Truma-Heizung bereits über den LIN-Bus. Bei der Reparatur einer Combi (Brenner/Gasdüse) fehlte mir dann ein
> Werkzeug, das sagt, **was** die Heizung eigentlich hat – und das den alten Fehler nach der Reparatur aus dem
> Speicher holt. Daraus ist dieses Werkzeug entstanden.

- 🖥️ Läuft auf jedem PC mit Python – **nur `pyserial`** wird gebraucht
- 🌐 Oberfläche im Browser, öffnet sich von selbst
- 🧪 **Simulator eingebaut**: alles ohne Hardware ausprobieren

> ⚠️ **Nur Diagnose und Instandsetzung.** Eine **aktive Störung entriegeln** (Challenge-Response des Geräts) geht nur,
> wenn du selbst eine Datei `secret.txt` mit dem Schlüssel lädst – der Schlüssel wird **nicht** mitgeliefert. Das Gerät
> erlaubt nur begrenzt viele Entriegelungen; das Löschen eines Fehlers ersetzt keine Fehlersuche. Eine Gasheizung geht
> nach der Reparatur durch die Abnahme von geschultem Personal bzw. die Gasprüfung.

---

## ✨ Funktionen *(alle Beta)*

- 🔎 **Geräteerkennung** über die Produkt-ID (Dienst B2) → Gerätefamilie (Combi, VarioHeat, AquaGo, Aventa, Mover …)
- 🔀 **Schalter Master / Slave** im Online-Tool: Diagnose als Master oder gefahrlos nur mitlesen, während das CP plus
  Master bleibt – mit Tabelle aller mitgelesenen Frames und Prüfsummen
- 🔓 **Diagnose freischalten** (Dienst B7) bei Combi ab 2018, VarioHeat, AquaGo und den Klimaanlagen – erst danach
  antworten diese Geräte mit ihren Diagnosewerten
- 🌡️ **Live-Werte** mit Einheiten: Temperaturen, Spannungen, Gebläse, Gasventile, Flammenüberwachung, Heizstufen …
- 🚨 **Aktive Fehler** mit Fehlernummer und Quelle (Steuerung, Brenner, Hauptplatine) – die Bedeutung steht in den
  Service-Unterlagen des Herstellers
- 📜 **Fehlerspeicher auslesen** – frühere Fehler mit **Fehlernummer, Betriebsstunden und Messwerten** zum
  Zeitpunkt des Fehlers (Temperaturen, Bordspannung, Brennerstarts …), Speichern als Datei
- 🧹 **Fehlerspeicher löschen** – nur nach erfolgreicher Reparatur, mit doppelter Bestätigung
- 📋 **Protokoll-Fenster** in der Oberfläche: was gesendet und empfangen wurde
- 🔁 **CAN mitlesen & dekodieren** (neue Generation, nur online): wer schreibt welches Thema/welchen Wert,
  Fehlerspeicher-Einträge – sendet nie
- 🧪 **Gerät nachbilden** (CAN, nur online): meldet sich als eigenes Gerät beim iNet-X-Panel an und meldet Rohwerte –
  sendet, nur nach Schalter und Rückfrage

### Unterstützte Geräte

| Gerät | Erkennung | Live-Werte & Fehler |
|---|---|---|
| Combi Gas bis 2018 (ID 0x0301) | *(Beta)* | *(Beta)* – in der Simulation geprüft |
| Combi Gas ab 2018 (ID 0x0340) | ✅ an echter Heizung geprüft | ✅ an echter Heizung geprüft (Live-Werte, Fehler-Log lesen und löschen) |
| Combi D Diesel ab 2018 (ID 0x0320) | *(Beta)* | *(Beta)* – in der Simulation geprüft |
| VarioHeat (ID 0x0620) | *(Beta)* | *(Beta)* – in der Simulation geprüft |
| AquaGo (ID 0x0903) | *(Beta)* | *(Beta)* – in der Simulation geprüft |
| Klimaanlage Aventa (K2, ID 0x0C00) | *(Beta)* – Adresse 0x02 | *(Beta)* – in der Simulation geprüft |
| Klimaanlage K1/K3 (ID 0x0C07) | *(Beta)* – Adresse 0x02 | *(Beta)* – nur gegen das eigene Profil geprüft |
| Weitere Aventa, Mover | *(Beta)* – nur Gerätefamilie | noch nicht – Profil fehlt |

---

## 📋 Voraussetzungen

- **PC** mit Windows, Linux oder macOS und **Python 3.9+**
- **FTDI-USB-Adapter** (3,3 V TTL)
- **LIN-Transceiver**, z. B. TJA1020 oder TJA1021 (fertige Module mit Master-Jumper sind am einfachsten)
- **12 V** für den Transceiver – meist direkt von der Heizung bzw. dem Bordnetz
- Für **CAN** (nur online): **USB-CAN-A**-Adapter und Chrome/Edge am PC – oder selbst gebaut aus einem **ESP32‑C3 Super Mini** (Firmware [`adapter-c3/`](adapter-c3/), spricht dasselbe Protokoll, CAN **und** LIN)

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
4. COM-Port wählen, Baud **9600**, **Verbinden & erkennen**. Danach **Diagnose freischalten** (Combi ab 2018,
   VarioHeat, AquaGo, Klimaanlagen).

### 📜 Fehlerspeicher

In beiden Oberflächen (online und Python) gibt es die Karte **Fehlerspeicher (Beta)**: **Lesen** zeigt jeden
gespeicherten Fehler mit Fehlernummer, Betriebsstunden und den Messwerten zum Zeitpunkt des Fehlers (Rohdaten
aufklappbar). **Als Datei speichern** sichert das Abbild, **Löschen (nach Reparatur)** fragt zweimal nach. Bitte zuerst
nur lesen und die Datei aufheben.

| Gerät | Weg | Einträge |
|---|---|---|
| Combi bis 2018, VarioHeat, AquaGo, alte Diesel-Combi | Speicherdienste (B9/BA/BC) | entschlüsselt |
| Combi Gas/Diesel ab 2018 (Software ab 2.x) | Fehler-Log-Dienst (B2 lesen, BE löschen) | entschlüsselt, neuester zuerst |
| Klimaanlagen mit neuer Elektronik | Fehler-Log-Dienst | entschlüsselt |
| ältere Klimaanlagen | Speicherdienste | nur roh |
| Combi ab 2018 mit Software 1.x | – | noch nicht unterstützt (Löschen geht dort nur über die Störungssperre – das bleibt außen vor) |

Auch über die Kommandozeile:

```
python errorlog.py read  COM5 0x0340             # Fehlerspeicher lesen
python errorlog.py clear COM5 0x0340 CONFIRM     # löschen – nur NACH erfolgreicher Reparatur
```

Ohne `CONFIRM` am Ende wird nichts gelöscht.

### 🔁 Neue Generation (CAN): mitlesen und Gerät nachbilden *(Beta, nur online)*

Die neueren Geräte (iNet X, Aventa 2. Generation, RV Core) sprechen CAN (J1939). Das Online-Tool hat dafür zwei Karten,
beide mit einem **USB-CAN-A**-Adapter (Chrome/Edge am PC):

- **Mitlesen & Dekodieren** – sendet nie (Adapter im Silent-Modus). Zeigt, wer welches Thema/welchen Wert schreibt, und
  Fehlerspeicher-Einträge. Ein Mitschnitt lässt sich auch einfügen.
- **Gerät nachbilden** – **sendet**. Das Tool meldet sich beim iNet-X-Panel (Broker) als eigenes Gerät an, stellt eigene
  Themen vor (Vorlagen: zweite Batterie, Aufbaubatterie, Solar, Wassertanks, Schalter oder ein eigenes Gerät als JSON)
  und meldet Rohwerte. So sieht man, ob ein Display fremde Geräte anzeigt und wie es die Rohwerte umrechnet. Es schreibt
  nichts an andere Geräte; Start nur mit Schalter „Senden erlauben“ und Rückfrage, **Stopp** wirkt sofort.

Beides ist nur gegen einen selbst nachgebauten Broker getestet, **an einer echten Anlage noch nicht**. Die Bitrate
(250 oder 500 kbit) vorher mit dem Mitlesen prüfen. Anleitung: [Wiki: CAN / iNet X](https://github.com/cyclemat/truma-lin-diagnose/wiki/CAN-iNet-X).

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
mit Einheiten, aktive Fehler, die Freischaltung (auch den zweiten Versuch bei älteren AquaGo) und den eigenen Ablauf
zum Lesen, Entschlüsseln und Löschen des Fehlerspeichers – für alle Profile, auch den Rückfall älterer
Klimaanlagen. Die Simulation antwortet so, wie `errorlog.py` es erwartet; ob ein echtes Gerät genauso antwortet, ist
damit **nicht** geprüft.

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
| `docs/` | Online-Version (Web Serial, läuft komplett im Browser): LIN (`lin.js`) und CAN (`can.js`) |
| `tools/` | Profil-Export für die Online-Version, Browser-Test |

---

## ⚠ Bekannte Einschränkungen

- **An einer echten Heizung getestet** (Combi Gas ab 2018: Lesen und Löschen, Python- und Online-Version) – siehe oben.
- **Fehlerspeicher:** Lesen und Löschen sind an der Combi Gas ab 2018 geprüft, alle anderen Geräte nur gegen die
  Simulation. Das komplette Log (bis 1024 Einträge) zu lesen dauert etwa 1 s pro Eintrag. Einige Werte sind
  Rohwerte (z. B. Durchfluss und Ströme beim AquaGo, Zustände). Ältere Klimaanlagen: nur roh. Combi ab 2018 mit
  Software 1.x: noch nicht unterstützt. Gespeicherte Abbilder echter Geräte helfen beim Prüfen.
- Live-Werte für Combi, VarioHeat, AquaGo und die Klimaanlagen Aventa (K2) und K1/K3; weitere Aventa-Modelle und
  Mover werden nur erkannt.
- Viele Diagnosewerte sind Rohwerte (Zustände, Zähler) ohne Klartext.
- Zu Fehlernummern gibt es **keine Fehlertexte** – die gehören dem Hersteller und werden nicht mitgeliefert.
- **Aktive Störungen entriegeln** geht nur mit einer selbst geladenen `secret.txt` (ein Hex-Byte, bleibt auf dem Rechner); der Schlüssel wird nicht mitgeliefert. Umgeht eine Schutzfunktion – nur nach behobener Ursache, auf eigene Verantwortung.
- **CAN (neue Generation):** nur gegen einen selbst nachgebauten Broker getestet, an einer echten Anlage noch nicht.
  Die Bitrate (250 oder 500 kbit) vorher mit dem Mitlesen prüfen.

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

Kein Druck, keine Werbung, keine Bezahlschranke – einfach quelloffen mit Leidenschaft ❤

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

---

## 💬 Warum nicht-kommerziell?

Ich entwickle das hier in meiner Freizeit, aus Spaß an der Sache, und stelle es kostenlos zur Verfügung. Jede und jeder darf es **privat und nicht-kommerziell** nutzen, anpassen und weitergeben – genau dafür ist es da, und darüber freue ich mich.

Was ich bewusst **nicht** möchte: dass andere mit meiner Arbeit Geld verdienen. Deshalb steht das Projekt unter der **PolyForm-Noncommercial**-Lizenz und nicht unter einer klassischen Open-Source-Lizenz. Das ist keine Spitzfindigkeit – meine Arbeit wurde schon einmal von anderen übernommen und zu Geld gemacht. Das passiert mir kein zweites Mal.

Kurz gesagt: **Nutzen, lernen, basteln, weitergeben – immer gern. Kommerziell verwerten – nur nach Absprache mit mir.**

Danke fürs Verständnis ❤
