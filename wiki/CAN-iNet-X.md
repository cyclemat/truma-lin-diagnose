# CAN / iNet X – neue Generation *(Beta)*

🇩🇪 Deutsch · [🇬🇧 English](#english)

Die neueren Truma-Geräte – **iNet X** (Panel, Interface, Connect), **Aventa 2. Generation**, **RV Core** – sprechen
nicht mehr LIN, sondern **CAN** (J1939, Nachrichten im CBOR-Format). Das Online-Tool hat dafür zwei Karten ganz unten:

| Karte | Was sie tut | Sendet? |
|---|---|---|
| **Neue Generation (CAN) – Mitlesen & Dekodieren** | macht den Verkehr lesbar: wer schreibt welches Thema/welchen Wert, Fehlerspeicher-Einträge | **nein**, nie |
| **Gerät nachbilden (CAN)** | meldet sich als eigenes Gerät beim iNet-X-Panel an und meldet eigene Werte | **ja** – nur nach Schalter und Rückfrage |

> ⚠️ **Alles Beta.** Beide Karten sind nur gegen einen selbst nachgebauten Broker getestet, **an einer echten Anlage
> noch nicht**. Rückmeldungen und Mitschnitte bitte als [Issue](https://github.com/cyclemat/truma-lin-diagnose/issues).

## Was man braucht

- **USB-CAN-A**-Adapter (Waveshare-Protokoll, „USB-CAN-A“) und **Chrome oder Edge am PC** (Web Serial). Statt des
  Fertig-Adapters geht auch ein selbst geflashter **ESP32‑C3 Super Mini** – die Firmware liegt im Repo unter
  [`adapter-c3/`](https://github.com/cyclemat/truma-lin-diagnose/tree/main/adapter-c3) und spricht dasselbe Protokoll (CAN **und** LIN).
- Zugang zu **CAN-H, CAN-L und Masse** des iNet-X-Busses. Einen genauen Anschlusspunkt bzw. eine Steckerbelegung haben
  wir noch nicht geprüft – nur an sicher erkannte CAN-Leitungen anschließen.
- Abschlusswiderstand: Ein Fahrzeug-Bus hat seine 120 Ω normalerweise schon. Den Abschluss am Adapter nur einschalten,
  wenn man am Tisch mit einem einzelnen Gerät arbeitet.
- **Bitrate:** noch nicht an einer echten Anlage bestätigt (250 oder 500 kbit). Mit dem Mitlesen ausprobieren: bei der
  richtigen Bitrate kommen Rahmen an, u. a. ein Lebenszeichen von **Adresse 68** (das Panel/der Broker).

## Mitlesen & Dekodieren

1. Bitrate wählen, **Live mitlesen (USB-CAN-A)** drücken, Adapter wählen. Der Adapter läuft im **Silent-Modus**: er
   bestätigt nichts und sendet nichts.
2. Die Tabelle zeigt je Nachricht Art, Absender → Ziel und die Deutung (z. B. `MSG-BROKER SCHREIBEN Thema=… Wert=…`).
3. **Heartbeat zeigen** blendet die Lebenszeichen ein (sonst ausgeblendet, sie kommen jede Sekunde).
4. Alternativ einen **Mitschnitt einfügen** (candump, `ID#DATEN`, SavvyCAN- oder USB-CAN-A-Log) und **Mitschnitt
   dekodieren**. **Ausgabe speichern** lädt die Deutung als Textdatei herunter.
5. **Fehlertexte laden…** (optional): eine eigene CSV mit Spalten `code` und `bedeutung`. Die Datei bleibt auf dem
   Rechner, es wird nichts hochgeladen. Fehlertexte des Herstellers liegen nicht im Repo.

## Gerät nachbilden

Wozu? Um herauszufinden, **ob das Panel/Display fremde Geräte anzeigt** und **wie es Rohwerte umrechnet** – z. B. ob
ein gemeldeter Spannungswert 133 als 13,3 V erscheint. Wenn das klappt, könnten später auch Werte aus anderen Systemen
(z. B. Home Assistant oder [Simple Open Camper](https://github.com/cyclemat/simple-open-camper)) auf dem Truma-Display
erscheinen.

**Ablauf:**

1. Erst **mitlesen** und die Bitrate prüfen (Rahmen von Adresse 68 da?). Dort **Stopp** drücken – der Adapter kann
   nur eins gleichzeitig.
2. **Vorlage** wählen oder ein eigenes Gerät als JSON eintragen (siehe unten).
3. **J1939-Adresse** (128–247, Vorgabe 200) und **Bitrate** einstellen.
4. **Senden erlauben** anhaken, **Starten (sendet)** drücken und die Rückfrage bestätigen.
5. Im **Ablauf** sieht man: Adresse beansprucht → beim Broker angemeldet (`angemeldet als 0x08..`) → „Broker fragt nach
   unseren Themen“ → „Vorgestellt“.
6. Auf dem Display nachsehen. In der Tabelle einen **Rohwert** ändern und **Melden** drücken.
7. **Stopp** wirkt sofort – danach geht kein Rahmen mehr hinaus. **Ablauf speichern** sichert alles als Textdatei.

**Was das Tool dabei tut und was nicht:**

- Es beansprucht eine eigene Adresse (weicht aus, wenn ein anderes Gerät sie hat), sendet jede Sekunde ein
  Lebenszeichen, meldet sich beim Broker an, stellt seine Themen vor und meldet Werte.
- Schreibt jemand auf einen seiner Werte, übernimmt es den Wert nur, wenn der Wert als schreibbar (`perm` 1 oder 2)
  beschrieben ist; sonst wird abgelehnt und im Ablauf vermerkt.
- Es schreibt **nichts an andere Geräte**. Die Anlage kann aber auf gemeldete Werte reagieren (z. B. auf eine niedrige
  Batteriespannung) – nur zum Testen, auf eigene Gefahr.

### Vorlagen

| Vorlage | Thema | Parameter (Rohwert) |
|---|---|---|
| Zweite Batterie | `L2Bat` | `Voltage` 133, `Current` 1234, `SoC` 80, `NomCapacity` 100, `Temperature` 215 |
| Aufbaubatterie | `L1Bat` | `Voltage` 133, `Current` 1234, `SoC` 80, `NomCapacity` 100 |
| Solarladung | `BatteryMngmt` | `SolarCharging` 1234 |
| Wassertanks | `FreshWater`, `GreyWater` | `Level` 60 bzw. 30 |
| Schalter | `Switches` | `GWHeatingMode`, `GWHeating` (schreibbar) |
| Eigenes Gerät | frei | frei |

Die Themen- und Parameternamen sind Protokollkennungen. Was sie auf einer echten Anlage bedeuten, ist **vermutet**;
Einheiten und Faktoren sind **nicht bekannt** – genau das soll der Test zeigen. Hat die Anlage schon ein Gerät mit
demselben Thema (z. B. `L1Bat` vom Elektroblock), ist unklar, wie das Panel damit umgeht – `L2Bat` ist für den ersten
Versuch die ruhigere Wahl.

### Eigenes Gerät (JSON)

```json
{
 "name": "SOC Batterie 2",
 "devType": 6,
 "topics": {
  "L2Bat": {
   "Voltage": {"type": 11, "v": 133},
   "SoC": {"type": 15, "v": 80}
  },
  "Switches": {
   "GWHeating": {"type": 209, "v": 0, "perm": 2}
  }
 }
}
```

| Feld | Bedeutung |
|---|---|
| `name` | Gerätename, den das Tool beim Vorstellen meldet |
| `devType` | Gerätetyp, z. B. 0 unbekannt, 6 Batteriesensor, 13 Ladegerät, 15 Solarregler, 16 Wechselrichter, 17 Kühlschrank |
| `type` | Datentyp des Werts (Tabelle unten) |
| `v` | Rohwert (ganze Zahl; bei Typ 4 Text) |
| `perm` | 0 nur lesen (Vorgabe), 1 nur schreiben, 2 lesen und schreiben |
| `min` / `max` | Grenzen; fehlen sie, nimmt das Tool den Bereich des Datentyps |
| `desc`, `enum` | optional: Beschreibung, Werteliste `[{"n": "Name", "v": 0, "a": 1}, …]` bei Typ 2 |

| `type` | Datentyp | Wertebereich |
|---|---|---|
| 1 | Ganzzahl | beliebig |
| 2 | Auswahl (Enum) | 0–255, mit `enum` |
| 4 | Text | – |
| 10 | Temperatur | −32768…32767 |
| 11 | Spannung | 0…65535 |
| 12 | Strom | mit Vorzeichen, 32 Bit |
| 13 | Kapazität | 0…65535 |
| 14 | Leistung | −32768…32767 |
| 15 | Prozent | 0…100 |
| 17 | Volumen | 0…65535 |
| 18 | Zeit | 0…4294967295 |
| 104 | Ein/Aus | 0 / 1 |
| 209 | Schalter | 0 / 1 (wird als `{v, c}` gesendet) |

Eine Nachricht darf höchstens 238 Byte Nutzdaten haben; das Tool verteilt große Themen selbst auf mehrere Nachrichten.

## Fehlersuche

| Anzeige | Bedeutung | Was tun |
|---|---|---|
| Mitlesen: nichts kommt an | falsche Bitrate oder Verdrahtung | andere Bitrate, CAN-H/CAN-L tauschen, Masse verbunden? |
| „kein Broker (Adresse 68) zu hören“ | kein Lebenszeichen vom Panel | Panel an? Bitrate? Am richtigen Bus? |
| „Broker nimmt die Anmeldung nicht an (keine Freigabe/CTS)“ | das Panel antwortet nicht auf unsere Sendung | Bitrate, Abschluss, Adapter im richtigen Modus? |
| „Keine Anmelde-Antwort“ | Anmeldung gesendet, keine Antwort | weiter beobachten – neuer Versuch beim nächsten Lebenszeichen |
| „Broker-Version … ist zu neu“ | das Panel spricht eine neuere Protokollversion | bitte Ablauf speichern und als Issue schicken |
| angemeldet, aber Display zeigt nichts | Panel zeigt fremde Geräte (so) nicht an | Ergebnis ist trotzdem wertvoll – Ablauf + Display-Foto als Issue |

---

<a name="english"></a>
# CAN / iNet X – new generation *(beta)*

[🇩🇪 Deutsch](#can--inet-x--neue-generation-beta) · 🇬🇧 English

The newer Truma devices – **iNet X** (panel, interface, connect), **Aventa 2nd generation**, **RV Core** – no longer
speak LIN but **CAN** (J1939, messages in CBOR format). The online tool has two cards for this at the bottom:

| Card | What it does | Transmits? |
|---|---|---|
| **New generation (CAN) – listen & decode** | makes the traffic readable: who writes which topic/value, fault-memory entries | **no**, never |
| **Emulate a device (CAN)** | registers with the iNet X panel as a device of its own and reports its own values | **yes** – only after a switch and a confirmation |

> ⚠️ **Everything is beta.** Both cards are only tested against a re-built broker, **not yet on a real system**.
> Please send feedback and captures as an [issue](https://github.com/cyclemat/truma-lin-diagnose/issues).

## What you need

- A **USB-CAN-A** adapter (Waveshare protocol) and **Chrome or Edge on a PC** (Web Serial). Instead of the ready-made
  adapter you can also flash an **ESP32‑C3 Super Mini** – the firmware is in the repo under
  [`adapter-c3/`](https://github.com/cyclemat/truma-lin-diagnose/tree/main/adapter-c3) and speaks the same protocol (CAN **and** LIN).
- Access to **CAN-H, CAN-L and ground** of the iNet X bus. We have not checked an exact connection point or connector
  pinout yet – only connect to wires you have identified as CAN for sure.
- Termination: a vehicle bus normally has its 120 Ω already. Only switch on the adapter's termination when working on
  the bench with a single device.
- **Bitrate:** not confirmed on a real system yet (250 or 500 kbit). Try it with listening: at the right bitrate frames
  arrive, including a heartbeat from **address 68** (the panel/broker).

## Listen & decode

1. Pick the bitrate, press **Listen live (USB-CAN-A)**, choose the adapter. The adapter runs in **silent mode**: it
   acknowledges nothing and sends nothing.
2. The table shows kind, sender → target and the meaning (e.g. `MSG-BROKER SCHREIBEN Thema=… Wert=…`).
3. **Show heartbeat** shows the heartbeats (hidden otherwise, they come every second).
4. Or **paste a capture** (candump, `ID#DATA`, SavvyCAN or USB-CAN-A log) and press **Decode capture**. **Save output**
   downloads the decoded text.
5. **Load fault texts…** (optional): your own CSV with columns `code` and `bedeutung`. The file stays on your computer,
   nothing is uploaded. The manufacturer's fault texts are not in the repo.

## Emulate a device

What for? To find out **whether the panel/display shows foreign devices** and **how it scales raw values** – e.g.
whether a reported voltage of 133 shows as 13.3 V. If that works, values from other systems (e.g. Home Assistant or
[Simple Open Camper](https://github.com/cyclemat/simple-open-camper)) could later appear on the Truma display.

**Steps:**

1. **Listen** first and check the bitrate (frames from address 68?). Press **Stop** there – the adapter can only do one
   thing at a time.
2. Pick a **template** or enter your own device as JSON (see above, “Eigenes Gerät”; the field names are the same).
3. Set the **J1939 address** (128–247, default 200) and the **bitrate**.
4. Tick **Allow transmitting**, press **Start (transmits)** and confirm.
5. The **sequence** shows: address claimed → registered with the broker (`registered as 0x08..`) → “Broker asks for
   our topics” → “Announced”.
6. Look at the display. Change a **raw value** in the table and press **Report**.
7. **Stop** takes effect immediately – no frame goes out after that. **Save sequence** keeps everything as a text file.

**What the tool does and does not do:**

- It claims an address of its own (moves on if another device has it), sends a heartbeat every second, registers with
  the broker, announces its topics and reports values.
- If someone writes one of its values, it only accepts it when the value is described as writable (`perm` 1 or 2);
  otherwise it refuses and notes it in the sequence.
- It writes **nothing to other devices**. The system may still react to reported values (e.g. a low battery voltage) –
  for testing only, at your own risk.

The templates, the JSON fields and the data types are the same as in the German tables above. Topic and parameter
names are protocol identifiers; what they mean on a real system is **assumed**, units and factors are **not known** –
that is exactly what the test is for. If the system already has a device with the same topic (e.g. `L1Bat` from the
power unit), it is unclear how the panel handles that – `L2Bat` is the quieter choice for a first try.

## Troubleshooting

| Message | Meaning | What to do |
|---|---|---|
| Listening: nothing arrives | wrong bitrate or wiring | other bitrate, swap CAN-H/CAN-L, ground connected? |
| “no broker (address 68) heard” | no heartbeat from the panel | panel on? bitrate? right bus? |
| “Broker does not accept the registration (no clear-to-send)” | the panel does not answer our transmission | bitrate, termination, adapter in the right mode? |
| “No registration answer” | registration sent, no answer | keep watching – retry at the next heartbeat |
| “Broker version … is too new” | the panel speaks a newer protocol version | please save the sequence and send it as an issue |
| registered, but the display shows nothing | the panel does not show foreign devices (this way) | still a valuable result – sequence + photo of the display as an issue |
