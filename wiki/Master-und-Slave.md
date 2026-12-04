# Master und Slave *(Beta)*

Auf einem LIN-Bus gibt es genau **einen Master**: Er gibt den Takt vor und fragt die Geräte nacheinander ab. Die
Heizung ist immer **Slave** – sie antwortet nur, wenn sie gefragt wird. Im Fahrzeug ist normalerweise das **CP plus**
der Master. Zwei Master am Bus stören sich gegenseitig.

Im Online-Tool wählst du oben die **Betriebsart**:

| Betriebsart | CP plus | Master-Jumper | Das Werkzeug … | Wofür |
|---|---|---|---|---|
| **Slave – nur mitlesen** | bleibt dran (Master) | **offen** (INH frei) | sendet **nichts**, liest nur mit | erster, gefahrloser Test der Verkabelung |
| **Master – Diagnose** | **abstecken** | **gesetzt** | fragt selbst ab | Geräte-ID, Diagnose-Werte, aktive Fehler |

## Slave – nur mitlesen
Das CP plus bleibt dran und bleibt Master, das Werkzeug **sendet nichts**. Die Tabelle **„Mitgelesene Frames“** zeigt
alles, was am Bus läuft. Kommen Frames mit **gültiger Prüfsumme** an, stimmt die Verkabelung.

![Anschlussplan Slave](https://raw.githubusercontent.com/cyclemat/truma-lin-diagnose/main/docs/bilder/lin_slave.svg)

## Master – Diagnose
Das Werkzeug ersetzt das CP plus und fragt selbst ab. **CP plus abstecken!** Am LIN-Modul den Master-Abschluss
setzen: Master-Jumper, beim **grünen TJA1021-Modul INH und LIN mit einem Draht verbinden** (1 kΩ und Diode sind dort
schon drauf), sonst **1 kΩ + Diode (z. B. 1N4148, Ring Richtung LIN) von 12 V an LIN**. Bei einer Combi ab 2018 danach
**„Diagnose freischalten“** drücken.

![Anschlussplan Master](https://raw.githubusercontent.com/cyclemat/truma-lin-diagnose/main/docs/bilder/lin_master.svg)
