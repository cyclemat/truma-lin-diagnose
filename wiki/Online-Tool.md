# Online-Tool *(Beta)*

**[🌐 Online-Tool öffnen](https://cyclemat.github.io/truma-lin-diagnose/)** – in **Chrome oder Edge am PC** (am Handy
geht kein USB, der Simulator läuft trotzdem). Nichts zu installieren, wie ein Online-Flasher.

1. Adapter anschließen – siehe [[Anschluss und RJ12-Belegung|Anschluss-und-RJ12]].
2. **Betriebsart** wählen – siehe [[Master und Slave|Master-und-Slave]].
3. **Adapter verbinden** → den FTDI-Anschluss wählen.
4. Im Master-Betrieb bei einer Combi ab 2018: **Diagnose freischalten**.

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
