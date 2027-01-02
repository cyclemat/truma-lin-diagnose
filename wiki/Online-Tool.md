# Online-Tool *(Beta)*

**[🌐 Online-Tool öffnen](https://cyclemat.github.io/truma-lin-diagnose/)** – in **Chrome oder Edge am PC** (am Handy
geht kein USB, der Simulator läuft trotzdem). Nichts zu installieren, wie ein Online-Flasher.

1. Adapter anschließen – siehe [[Anschluss und RJ12-Belegung|Anschluss-und-RJ12]].
2. **Betriebsart** wählen – siehe [[Master und Slave|Master-und-Slave]].
3. **Adapter verbinden** → den FTDI-Anschluss wählen.
4. Im Master-Betrieb: **Diagnose freischalten** (Combi ab 2018, VarioHeat, AquaGo, Klimaanlagen). Klimaanlagen
   antworten auf Adresse 0x02 – das Werkzeug probiert 0x01 und 0x02 selbst.

## Fehlerspeicher *(Beta)*

Karte **Fehlerspeicher** (nur Master-Betrieb):

- **Fehlerspeicher lesen** – zeigt jeden gespeicherten Fehler mit **Fehlernummer, Betriebsstunden und den Messwerten
  zum Zeitpunkt des Fehlers** (Temperaturen, Bordspannung, Brennerstarts …). Die Rohdaten lassen sich aufklappen.
- **Als Datei speichern** – das ganze Abbild als `.bin`. Bitte aufheben und bei Rückmeldungen mitschicken.
- **Löschen (nach Reparatur)** – fragt zweimal nach. Nur nach erfolgreicher Reparatur; es entriegelt keine aktive
  Störung. Danach zur Kontrolle neu lesen.

| Gerät | Einträge |
|---|---|
| Combi bis 2018, VarioHeat, AquaGo, alte Diesel-Combi | entschlüsselt |
| Combi Gas/Diesel ab 2018 (Software ab 2.x), Klimaanlagen mit neuer Elektronik | entschlüsselt, neuester zuerst |
| ältere Klimaanlagen | nur Rohdaten |
| Combi ab 2018 mit Software 1.x | noch nicht unterstützt |

An echter Hardware noch nicht geprüft – zuerst nur lesen und die Datei speichern.

**Ohne Hardware:** unter „Ohne Hardware“ ein simuliertes Gerät wählen → **Simulator starten**.

**Mitschnitt speichern** lädt alle Frames mit Uhrzeit als Textdatei herunter – bitte bei Problemen oder Rückmeldungen
mitschicken (als [Issue](https://github.com/cyclemat/truma-lin-diagnose/issues)).

| Anzeige | Bedeutung | Was tun |
|---|---|---|
| „Keine Antwort vom Gerät (B2)“ | im Master-Betrieb antwortet nichts | CP plus ab? Master-Jumper? RX/TX tauschen, RJ12 Pin 3/5 messen |
| Slave: keine Frames | am RX kommt nichts an | RX/TX tauschen, SLP auf 3,3 V, Masse verbunden? |
| Slave: viele „Prüfsumme falsch“ | Störungen oder falsche Baudrate | Baud 9600, Masseverbindung, Kabellänge |
| „Fehler 17“ o. ä. | die Heizung meldet eine Störung | Bedeutung in den Service-Unterlagen des Herstellers |

Die Fehlertexte des Herstellers werden nicht mitgeliefert. Aktive Störungen werden **nicht** entriegelt.

## Neue Generation (CAN)

Die beiden CAN-Karten ganz unten (mitlesen/dekodieren und Gerät nachbilden) sind auf einer eigenen Seite beschrieben:
[[CAN / iNet X|CAN-iNet-X]].
