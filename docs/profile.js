// AUTOMATISCH ERZEUGT aus profiles.py (python tools/export_profile.py) – nicht von Hand ändern.
const LIN_PROFILE = {
 "profile": {
  "combi_alt_gas": {
   "name": "Combi Gas (bis 2018)",
   "gen": "alt",
   "frames": [
    {
     "id": 28,
     "len": 7,
     "diag": false,
     "sig": [
      [
       "raum_soll",
       "Raum Soll",
       8,
       16,
       0.1,
       -30.0,
       "°C",
       "wert"
      ],
      [
       "raum_ist",
       "Raum Ist",
       32,
       16,
       0.1,
       -30.0,
       "°C",
       "wert"
      ],
      [
       "eingeschaltet",
       "Eingeschaltet",
       48,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "ueberstrom",
       "Überstrom",
       49,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "netz_230v",
       "230 V erkannt",
       50,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "fenster_offen",
       "Fensterschalter",
       51,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "brenner_zustand",
       "Brenner Zustand",
       52,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    },
    {
     "id": 30,
     "len": 8,
     "diag": false,
     "sig": [
      [
       "zustand",
       "Zustand Steuerung",
       0,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fehler_uc3",
       "Fehler Steuerung (µC3)",
       8,
       8,
       1.0,
       0.0,
       "",
       "fehler"
      ],
      [
       "stufe_gas_raum",
       "Stufe Gas Raum",
       32,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "stufe_gas_wasser",
       "Stufe Gas Wasser",
       36,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "stufe_elektro_raum",
       "Stufe Elektro Raum",
       40,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "stufe_elektro_wasser",
       "Stufe Elektro Wasser",
       44,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    },
    {
     "id": 31,
     "len": 8,
     "diag": false,
     "sig": [
      [
       "wasser_ist",
       "Wasser Ist",
       0,
       16,
       0.1,
       -30.0,
       "°C",
       "wert"
      ],
      [
       "wasser_soll",
       "Wasser Soll",
       16,
       16,
       0.1,
       -30.0,
       "°C",
       "wert"
      ],
      [
       "luft_ist",
       "Warmluft",
       32,
       16,
       0.1,
       -30.0,
       "°C",
       "wert"
      ],
      [
       "umluft_strom",
       "Umluftgebläse Strom",
       48,
       16,
       1,
       0,
       "mA",
       "wert"
      ]
     ]
    },
    {
     "id": 32,
     "len": 7,
     "diag": false,
     "sig": [
      [
       "sw_haupt",
       "Software Hauptversion",
       32,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "sw_neben",
       "Software Nebenversion",
       40,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "sw_korrektur",
       "Software Korrektur",
       48,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    },
    {
     "id": 35,
     "len": 8,
     "diag": false,
     "sig": [
      [
       "brenner1_zustand",
       "Brenner µC1 Zustand",
       0,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fehler_uc1",
       "Fehler Brenner (µC1)",
       8,
       8,
       1.0,
       0.0,
       "",
       "fehler"
      ],
      [
       "brennluft_ist",
       "Brennluftgebläse Ist",
       16,
       16,
       1,
       0,
       "U/min",
       "wert"
      ],
      [
       "brennluft_soll",
       "Brennluftgebläse Soll",
       32,
       16,
       1,
       0,
       "U/min",
       "wert"
      ],
      [
       "brennluft_strom",
       "Brennluftgebläse Strom",
       48,
       16,
       1,
       0,
       "mA",
       "wert"
      ]
     ]
    },
    {
     "id": 36,
     "len": 8,
     "diag": false,
     "sig": [
      [
       "brenner2_zustand",
       "Brenner µC2 Zustand",
       0,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fehler_uc2",
       "Fehler Brenner (µC2)",
       8,
       8,
       1.0,
       0.0,
       "",
       "fehler"
      ],
      [
       "heizstufe_aktuell",
       "Heizstufe aktuell",
       20,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "bordspannung",
       "Bordspannung",
       24,
       8,
       0.1,
       0,
       "V",
       "wert"
      ],
      [
       "relaisspannung",
       "Relaisspannung",
       32,
       8,
       0.1,
       0,
       "V",
       "wert"
      ],
      [
       "brennluft_temp",
       "Brennluft Temperatur",
       48,
       16,
       0.1,
       -30.0,
       "°C",
       "wert"
      ]
     ]
    }
   ]
  },
  "combi_2018_gas": {
   "name": "Combi Gas (ab 2018)",
   "gen": "neu",
   "frames": [
    {
     "id": 33,
     "len": 8,
     "diag": false,
     "sig": [
      [
       "raum_ist",
       "Raum Ist",
       0,
       12,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "wasser_ist",
       "Wasser Ist",
       12,
       12,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "stufe_brennstoff",
       "Leistungsgrenze Brennstoff",
       24,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "stufe_elektro",
       "Leistungsgrenze Elektro",
       32,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "luefterstufe",
       "Lüfterstufe",
       44,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    },
    {
     "id": 34,
     "len": 8,
     "diag": false,
     "sig": [
      [
       "bordspannung",
       "Bordspannung",
       0,
       12,
       0.1,
       0,
       "V",
       "wert"
      ],
      [
       "frostschutz",
       "Frostschutz",
       12,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "netz_230v",
       "230 V vorhanden",
       13,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "fenster_offen",
       "Fensterschalter",
       14,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "raumheizung",
       "Raumheizung aktiv",
       15,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "wasserheizung",
       "Wasserheizung aktiv",
       16,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "fehleranzeige",
       "Fehleranzeige",
       24,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ]
     ]
    },
    {
     "id": 55,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "fehler_hauptplatine",
       "Fehler Hauptplatine",
       0,
       16,
       1.0,
       0.0,
       "",
       "fehler"
      ],
      [
       "fehler_hauptplatine_detail",
       "Fehler Hauptplatine Detail",
       16,
       16,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "ats_temp",
       "Temperatur Warmluft (ATS)",
       32,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "umluft_pwm",
       "Umluftgebläse Ansteuerung",
       48,
       8,
       1,
       0,
       "%",
       "wert"
      ]
     ]
    },
    {
     "id": 56,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "brennluft_ok",
       "Brennluftgebläse",
       0,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "ventil1",
       "Gasventil 1",
       1,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "ventil2",
       "Gasventil 2",
       2,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "ventil3",
       "Gasventil 3",
       3,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "zuendung",
       "Zündung",
       4,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "sicherheitskreis",
       "Sicherheitskreis",
       5,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "fehler_brenner",
       "Fehler Brennerplatine",
       32,
       16,
       1.0,
       0.0,
       "",
       "fehler"
      ],
      [
       "fehler_brenner_detail",
       "Fehler Brennerplatine Detail",
       48,
       16,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    },
    {
     "id": 57,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "flammenspannung",
       "Flammenüberwachung Spannung",
       16,
       8,
       0.1,
       0,
       "V",
       "wert"
      ],
      [
       "bordspannung_brenner",
       "Bordspannung (Brenner)",
       24,
       8,
       0.1,
       0,
       "V",
       "wert"
      ],
      [
       "zuendstrom",
       "Zündstrom",
       32,
       16,
       1,
       0,
       "mA",
       "wert"
      ],
      [
       "flamme",
       "Flamme erkannt",
       56,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ]
     ]
    },
    {
     "id": 58,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "ventil1_strom",
       "Gasventil 1 Strom",
       8,
       16,
       1,
       0,
       "mA",
       "wert"
      ],
      [
       "ventil2_strom",
       "Gasventil 2 Strom",
       24,
       16,
       1,
       0,
       "mA",
       "wert"
      ],
      [
       "ventil3_strom",
       "Gasventil 3 Strom",
       40,
       16,
       1,
       0,
       "mA",
       "wert"
      ]
     ]
    },
    {
     "id": 59,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "brennluft_soll",
       "Brennluftgebläse Soll",
       0,
       16,
       1,
       0,
       "U/min",
       "wert"
      ],
      [
       "brennluft_ist",
       "Brennluftgebläse Ist",
       16,
       16,
       1,
       0,
       "U/min",
       "wert"
      ],
      [
       "brennluft_strom",
       "Brennluftgebläse Strom",
       32,
       16,
       1,
       0,
       "mA",
       "wert"
      ],
      [
       "cats_temp",
       "Temperatur Brennluft (CATS)",
       48,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ]
     ]
    }
   ]
  },
  "combi_2018_diesel": {
   "name": "Combi D Diesel (ab 2018)",
   "gen": "neu",
   "frames": [
    {
     "id": 33,
     "len": 8,
     "diag": false,
     "sig": [
      [
       "raum_ist",
       "Raum Ist",
       0,
       12,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "wasser_ist",
       "Wasser Ist",
       12,
       12,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "stufe_brennstoff",
       "Leistungsgrenze Brennstoff",
       24,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "stufe_elektro",
       "Leistungsgrenze Elektro",
       32,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "luefterstufe",
       "Lüfterstufe",
       44,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    },
    {
     "id": 34,
     "len": 8,
     "diag": false,
     "sig": [
      [
       "bordspannung",
       "Bordspannung",
       0,
       12,
       0.1,
       0,
       "V",
       "wert"
      ],
      [
       "frostschutz",
       "Frostschutz",
       12,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "netz_230v",
       "230 V vorhanden",
       13,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "fenster_offen",
       "Fensterschalter",
       14,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "raumheizung",
       "Raumheizung aktiv",
       15,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "wasserheizung",
       "Wasserheizung aktiv",
       16,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "fehleranzeige",
       "Fehleranzeige",
       24,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ]
     ]
    },
    {
     "id": 49,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "fehler_hauptplatine",
       "Fehler Hauptplatine",
       0,
       16,
       1.0,
       0.0,
       "",
       "fehler"
      ],
      [
       "fehler_hauptplatine_detail",
       "Fehler Hauptplatine Detail",
       16,
       16,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "ats_temp",
       "Temperatur Warmluft (ATS)",
       32,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ]
     ]
    },
    {
     "id": 38,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "brenner_zustand",
       "Brenner Zustand",
       0,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "bordspannung_brenner",
       "Bordspannung (Brenner)",
       12,
       16,
       0.1,
       0,
       "V",
       "wert"
      ],
      [
       "fehler_brenner_gruppe",
       "Fehler Brenner Gruppe",
       31,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fehler_brenner_bereich",
       "Fehler Brenner Bereich",
       39,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fehler_brenner_detail",
       "Fehler Brenner Detail",
       47,
       16,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "flamme",
       "Flamme erkannt",
       63,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ]
     ]
    },
    {
     "id": 39,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "heizleistung",
       "Heizleistung",
       0,
       16,
       1,
       0,
       "W",
       "wert"
      ],
      [
       "leistungsgrenze",
       "Leistungsgrenze",
       16,
       16,
       1,
       0,
       "W",
       "wert"
      ],
      [
       "abgabeleistung",
       "Abgabeleistung",
       32,
       16,
       1,
       0,
       "W",
       "wert"
      ]
     ]
    },
    {
     "id": 42,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "luftdruck",
       "Luftdruck",
       48,
       16,
       1,
       0,
       "hPa",
       "wert"
      ]
     ]
    },
    {
     "id": 43,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "brenner_temp",
       "Temperatur Brennerraum",
       0,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "brennluft_ist",
       "Brennluftgebläse Ist",
       16,
       16,
       1,
       0,
       "U/min",
       "wert"
      ],
      [
       "brennluft_soll",
       "Brennluftgebläse Soll",
       32,
       16,
       1,
       0,
       "U/min",
       "wert"
      ]
     ]
    },
    {
     "id": 44,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "gluehkerze",
       "Glühkerze Ansteuerung",
       0,
       7,
       1,
       0,
       "%",
       "wert"
      ]
     ]
    }
   ]
  },
  "varioheat": {
   "name": "VarioHeat",
   "gen": "tin",
   "frames": [
    {
     "id": 20,
     "len": 8,
     "diag": false,
     "sig": [
      [
       "raum_ist",
       "Raum Ist",
       0,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "raum_soll",
       "Raum Soll",
       16,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ]
     ]
    },
    {
     "id": 22,
     "len": 8,
     "diag": false,
     "sig": [
      [
       "boost_aktiv",
       "Boost aktiv",
       3,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "boost_verfuegbar",
       "Boost verfügbar",
       4,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "fenster_zu",
       "Fensterschalter geschlossen",
       10,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "brenner_aktiv",
       "Brenner aktiv",
       11,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "fehleranzeige",
       "Fehleranzeige",
       15,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "bordspannung",
       "Bordspannung",
       48,
       16,
       0.01,
       -327.67,
       "V",
       "wert"
      ]
     ]
    },
    {
     "id": 54,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "build",
       "Software Build",
       0,
       16,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    },
    {
     "id": 55,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "flamme",
       "Flamme erkannt",
       1,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "ventil1",
       "Gasventil 1",
       2,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "ventil2",
       "Gasventil 2",
       3,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "brenner_zustand",
       "Brenner Zustand",
       8,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "motor_ocr",
       "Gebläse Ansteuerung (Register)",
       16,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "warnung_a",
       "Warnung A",
       24,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fehler_c",
       "Fehler C",
       32,
       8,
       1.0,
       0.0,
       "",
       "fehler"
      ],
      [
       "variante_ad",
       "Varianten-Eingang (roh / 4)",
       40,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "cp_ad",
       "Bedienteil-Eingang (roh / 4)",
       48,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    },
    {
     "id": 56,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "status_a",
       "Status A",
       0,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "status_b",
       "Status B",
       8,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "status_c",
       "Status C",
       16,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "status_d",
       "Status D",
       24,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fehler_a",
       "Fehler A",
       32,
       8,
       1.0,
       0.0,
       "",
       "fehler"
      ],
      [
       "fehler_b",
       "Fehler B",
       40,
       8,
       1.0,
       0.0,
       "",
       "fehler"
      ],
      [
       "delta_t_klasse",
       "Temperaturabstand Klasse",
       48,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "blockade",
       "Blockade (0 = keine)",
       56,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    },
    {
     "id": 57,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "power_status",
       "Betriebszustand",
       0,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "weckquelle",
       "Geweckt durch (0 Schalter, 1 Bus)",
       8,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "temp_raumfuehler",
       "Temperatur Raumfühler",
       16,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "temp_luft",
       "Temperatur Luftfühler",
       32,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "temp_verbrennungsluft",
       "Temperatur Verbrennungsluft",
       48,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ]
     ]
    },
    {
     "id": 58,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "geblaese_ist",
       "Gebläse Ist",
       0,
       16,
       1,
       0,
       "U/min",
       "wert"
      ],
      [
       "leistung_soll",
       "Leistungsstufe Soll",
       16,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "variante",
       "Variante",
       24,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "spannung_12v",
       "Spannung 12 V intern",
       48,
       16,
       0.01,
       -327.67,
       "V",
       "wert"
      ]
     ]
    },
    {
     "id": 59,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "cp_leistung",
       "Leistungsgrenze vom Bedienteil",
       32,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "cp_luefter",
       "Lüfterstufe vom Bedienteil",
       40,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "geblaese_soll",
       "Gebläse Soll",
       48,
       16,
       1,
       0,
       "U/min",
       "wert"
      ]
     ]
    }
   ]
  },
  "aquago": {
   "name": "AquaGo",
   "gen": "tin",
   "frames": [
    {
     "id": 20,
     "len": 8,
     "diag": false,
     "sig": [
      [
       "wasser_soll",
       "Wasser Soll",
       32,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ]
     ]
    },
    {
     "id": 26,
     "len": 8,
     "diag": false,
     "sig": [
      [
       "pumpe",
       "Pumpe",
       0,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "entkalken_zustand",
       "Entkalken Zustand",
       1,
       6,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "betriebsart",
       "Betriebsart",
       8,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "wasserheizung",
       "Wasserheizung aktiv",
       12,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "frostschutz",
       "Frostschutz",
       13,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "fehleranzeige",
       "Fehleranzeige",
       15,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "entkalken_rest",
       "Bis zum Entkalken",
       32,
       8,
       1,
       0,
       "%",
       "wert"
      ]
     ]
    },
    {
     "id": 57,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "wasser_aus",
       "Wasser Auslauf",
       0,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "wasser_aus_soll",
       "Wasser Auslauf Soll",
       16,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "wasser_ein",
       "Wasser Zulauf",
       32,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "wasser_zirkulation",
       "Wasser Zirkulation",
       48,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ]
     ]
    },
    {
     "id": 58,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "durchfluss",
       "Durchfluss",
       0,
       16,
       0.1,
       0,
       "l/min",
       "wert"
      ],
      [
       "hauptschalter",
       "Hauptschalter (0 aus, 1 Eco, 2 Comfort)",
       16,
       2,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "ueberhitzung_wasser",
       "Überhitzungsschalter Wasser offen",
       18,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "ueberhitzung_abgas",
       "Überhitzungsschalter Abgas offen",
       19,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "druckschalter",
       "Druckschalter Abgasgebläse",
       20,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "zuendung",
       "Zündung",
       21,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "absperrventil",
       "Gas-Absperrventil",
       22,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "flamme",
       "Flamme erkannt",
       23,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "pumpe_ueberstrom",
       "Pumpe Überstrom",
       24,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "geblaese_ueberstrom",
       "Abgasgebläse Überstrom",
       25,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "brenner_zustand",
       "Brenner Zustand",
       26,
       2,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "bordspannung",
       "Bordspannung",
       32,
       8,
       0.1,
       0,
       "V",
       "wert"
      ]
     ]
    },
    {
     "id": 59,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "gasventil_pwm",
       "Gasventil Ansteuerung",
       0,
       16,
       0.1,
       0,
       "%",
       "wert"
      ],
      [
       "heizleistung",
       "Heizleistung",
       16,
       16,
       1,
       0,
       "W",
       "wert"
      ],
      [
       "systemfehler",
       "Systemfehler",
       32,
       8,
       1.0,
       0.0,
       "",
       "fehler"
      ],
      [
       "testmodus",
       "Testmodus",
       40,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    }
   ]
  },
  "aventa_k2": {
   "name": "Klimaanlage Aventa (K2)",
   "gen": "tin",
   "frames": [
    {
     "id": 23,
     "len": 8,
     "diag": false,
     "sig": [
      [
       "raum_ist",
       "Raum Ist",
       0,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "raum_soll",
       "Raum Soll",
       16,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "luefter_innen",
       "Lüfter innen",
       32,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "luefter_aussen",
       "Lüfter außen",
       36,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "klima_modus",
       "Betriebsart",
       40,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "handbetrieb",
       "Handbetrieb",
       44,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "fehleranzeige",
       "Fehleranzeige",
       45,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "kompressor",
       "Kompressor",
       46,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "licht",
       "Licht",
       48,
       8,
       1,
       0,
       "%",
       "wert"
      ],
      [
       "klima_leistung",
       "Leistung",
       56,
       8,
       100,
       0,
       "W",
       "wert"
      ]
     ]
    },
    {
     "id": 53,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "kompressor_soll",
       "Kompressor Soll",
       8,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "kompressor_ist",
       "Kompressor Ist",
       12,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "ventil_soll",
       "Ventil Soll",
       16,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "ventil_ist",
       "Ventil Ist",
       20,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fehler_a",
       "Fehler A",
       56,
       8,
       1.0,
       0.0,
       "",
       "fehler"
      ]
     ]
    },
    {
     "id": 55,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "fb_timer",
       "Fernbedienung Timer",
       0,
       16,
       10,
       0,
       "s",
       "wert"
      ],
      [
       "fb_modus",
       "Fernbedienung Betriebsart",
       16,
       3,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fb_luefter",
       "Fernbedienung Lüfter",
       19,
       3,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fb_licht",
       "Fernbedienung Licht",
       22,
       2,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fb_temp",
       "Fernbedienung Temperatur",
       24,
       8,
       1,
       0,
       "°C",
       "wert"
      ],
      [
       "fb_timer_art",
       "Fernbedienung Timer-Art",
       32,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    },
    {
     "id": 58,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "temp_ice_ein",
       "Temperatur Fühler ICE-IN",
       0,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "temp_ice_aus",
       "Temperatur Fühler ICE-OUT",
       16,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "relais",
       "Relais",
       32,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "u12v_netz",
       "12 V Netzteil (roh)",
       40,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fehler_detail",
       "Fehler Detail",
       48,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "u12v_ext",
       "12 V extern (roh)",
       56,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    }
   ]
  },
  "aventa_k1k3": {
   "name": "Klimaanlage (K1/K3)",
   "gen": "tin2018",
   "frames": [
    {
     "id": 23,
     "len": 8,
     "diag": false,
     "sig": [
      [
       "raum_ist",
       "Raum Ist",
       0,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "raum_soll",
       "Raum Soll",
       16,
       16,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "luefter_innen",
       "Lüfter innen",
       32,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "luefter_aussen",
       "Lüfter außen",
       36,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "klima_modus",
       "Betriebsart",
       40,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "handbetrieb",
       "Handbetrieb",
       44,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "fehleranzeige",
       "Fehleranzeige",
       45,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "kompressor",
       "Kompressor",
       46,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "licht",
       "Licht",
       48,
       8,
       1,
       0,
       "%",
       "wert"
      ],
      [
       "temp_vorgabe_wahl",
       "Temperaturvorgabe von",
       56,
       3,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "einschalt_sync",
       "Einschalten gekoppelt",
       59,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "zone",
       "Zone",
       60,
       3,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    },
    {
     "id": 53,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "diag_luefter_innen",
       "Lüfterstufe innen",
       0,
       3,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "diag_luefter_aussen",
       "Lüfterstufe außen",
       3,
       3,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "kompressor_modus",
       "Kompressor Modus",
       6,
       2,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "kompressor_zustand",
       "Kompressor Zustand",
       8,
       3,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fb_timer_zustand",
       "Fernbedienung Timer-Zustand",
       11,
       2,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fb_luefter",
       "Fernbedienung Lüfter",
       13,
       3,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fb_timer",
       "Fernbedienung Timer",
       16,
       16,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fb_zaehler",
       "Fernbedienung Meldungen",
       32,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fb_modus",
       "Fernbedienung Betriebsart",
       40,
       4,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "fb_soll",
       "Fernbedienung Soll",
       44,
       12,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "dip_schalter",
       "DIP-Schalter",
       56,
       8,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    },
    {
     "id": 54,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "fehlernummer",
       "Fehlernummer",
       0,
       8,
       1.0,
       0.0,
       "",
       "fehler"
      ],
      [
       "fehler_detail",
       "Fehler Detail",
       8,
       16,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "spannung_5v",
       "Spannung 5 V",
       24,
       8,
       0.1,
       0,
       "V",
       "wert"
      ],
      [
       "spannung_12v",
       "Spannung 12 V",
       32,
       8,
       0.1,
       0,
       "V",
       "wert"
      ],
      [
       "relais_12v",
       "Spannung Relais 12 V",
       40,
       8,
       0.1,
       0,
       "V",
       "wert"
      ],
      [
       "ir_taste",
       "Taste IR-Empfänger",
       56,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "led_rot",
       "LED rot",
       57,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "led_gruen",
       "LED grün",
       58,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "led_orange",
       "LED orange",
       59,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ],
      [
       "power_zustand",
       "Betriebszustand",
       60,
       2,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "ventil",
       "Ventil",
       62,
       1,
       1.0,
       0.0,
       "",
       "bool"
      ]
     ]
    },
    {
     "id": 55,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "temp_ice_ein",
       "Temperatur Fühler ICE-IN",
       0,
       12,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "temp_ice_aus",
       "Temperatur Fühler ICE-OUT",
       12,
       12,
       0.1,
       -273.0,
       "°C",
       "wert"
      ],
      [
       "temp_mcu",
       "Temperatur Steuerung",
       24,
       12,
       0.1,
       -273.0,
       "°C",
       "wert"
      ]
     ]
    },
    {
     "id": 58,
     "len": 8,
     "diag": true,
     "sig": [
      [
       "betriebszeit_hoch",
       "Betriebszeit (oberer Teil)",
       0,
       16,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "betriebszeit_tief",
       "Betriebszeit (unterer Teil)",
       16,
       16,
       1.0,
       0.0,
       "",
       "roh"
      ],
      [
       "dekompression",
       "Druckausgleichszeit",
       32,
       2,
       1.0,
       0.0,
       "",
       "roh"
      ]
     ]
    }
   ]
  }
 },
 "profilFuerFid": {
  "769": "combi_alt_gas",
  "832": "combi_2018_gas",
  "800": "combi_2018_diesel",
  "1568": "varioheat",
  "2307": "aquago",
  "3072": "aventa_k2",
  "3079": "aventa_k1k3"
 },
 "freischaltung": {
  "combi_2018_gas": [
   [
    3,
    [
     163,
     251,
     186,
     57
    ]
   ],
   [
    7,
    [
     120,
     55,
     118,
     245
    ]
   ],
   [
    11,
    [
     180,
     115,
     50,
     177
    ]
   ],
   [
    15,
    [
     240,
     233,
     168,
     255
    ]
   ]
  ],
  "combi_2018_diesel": [
   [
    5,
    [
     163,
     255,
     255,
     255
    ]
   ],
   [
    6,
    [
     166,
     231,
     168,
     233
    ]
   ],
   [
    10,
    [
     106,
     43,
     236,
     255
    ]
   ],
   [
    13,
    [
     173,
     46,
     111,
     240
    ]
   ],
   [
    17,
    [
     177,
     50,
     115,
     255
    ]
   ],
   [
    20,
    [
     180,
     245,
     118,
     255
    ]
   ]
  ],
  "varioheat": [
   [
    5,
    [
     251,
     186,
     57,
     120
    ]
   ],
   [
    9,
    [
     55,
     118,
     245,
     180
    ]
   ]
  ],
  "aquago": [
   [
    3,
    [
     120,
     57,
     186,
     251
    ]
   ]
  ],
  "aventa_k2": [
   [
    5,
    [
     186,
     118,
     245,
     55
    ]
   ]
  ],
  "aventa_k1k3": [
   [
    3,
    [
     245,
     118,
     55,
     186
    ]
   ]
  ]
 },
 "freischaltungAlt": {
  "aquago": [
   [
    4,
    [
     120,
     57,
     186,
     251
    ]
   ]
  ]
 },
 "fehlerspeicher": {
  "769": {
   "art": "speicher",
   "type": 2,
   "ba": 2560,
   "blocksize": 512,
   "usedblocks": 4,
   "satz": 60,
   "groesse": 2048,
   "satzaufbau": "combi_alt"
  },
  "784": {
   "art": "speicher",
   "type": 1,
   "ba": 16,
   "blocksize": 64,
   "usedblocks": 7,
   "satz": 64,
   "groesse": 448,
   "satzaufbau": "combi_diesel_alt"
  },
  "832": {
   "art": "log",
   "satz": 128,
   "satzaufbau": "combi_2018"
  },
  "800": {
   "art": "log",
   "satz": 128,
   "satzaufbau": "combi_diesel_2018"
  },
  "1568": {
   "art": "speicher",
   "type": 1,
   "ba": 80,
   "blocksize": 48,
   "usedblocks": 11,
   "satz": 48,
   "groesse": 528,
   "satzaufbau": "varioheat"
  },
  "2307": {
   "art": "speicher",
   "type": 1,
   "ba": 16608,
   "blocksize": 20,
   "usedblocks": 33,
   "satz": 20,
   "groesse": 660,
   "satzaufbau": "aquago"
  },
  "3072": {
   "art": "log",
   "satz": 64,
   "satzaufbau": "klima",
   "ersatz": {
    "art": "speicher",
    "type": 1,
    "ba": 0,
    "blocksize": 442,
    "usedblocks": 1,
    "satz": 13,
    "groesse": 442,
    "satzaufbau": null
   }
  },
  "3076": {
   "art": "speicher",
   "type": 1,
   "ba": 0,
   "blocksize": 442,
   "usedblocks": 1,
   "satz": 13,
   "groesse": 442,
   "satzaufbau": null
  },
  "3078": {
   "art": "speicher",
   "type": 1,
   "ba": 0,
   "blocksize": 442,
   "usedblocks": 1,
   "satz": 13,
   "groesse": 442,
   "satzaufbau": null
  },
  "3079": {
   "art": "log",
   "satz": 64,
   "satzaufbau": "klima",
   "ersatz": {
    "art": "speicher",
    "type": 1,
    "ba": 0,
    "blocksize": 442,
    "usedblocks": 1,
    "satz": 13,
    "groesse": 442,
    "satzaufbau": null
   }
  }
 },
 "fehlerSatz": {
  "combi_alt": {
   "endian": "le",
   "fehler": [
    "feld",
    "fehler_uc1"
   ],
   "felder": [
    [
     "fehler_uc1",
     "Fehler Brenner (µC1)",
     0,
     "u8",
     1,
     0,
     ""
    ],
    [
     "fehler_uc2",
     "Fehler Brenner (µC2)",
     1,
     "u8",
     1,
     0,
     ""
    ],
    [
     "fehler_uc3",
     "Fehler Steuerteil (µC3)",
     2,
     "u8",
     1,
     0,
     ""
    ],
    [
     "betriebszeit",
     "Betriebszeit",
     14,
     "u32",
     0.0002777777777777778,
     0,
     "h"
    ],
    [
     "brennerstarts",
     "Brennerstarts",
     18,
     "u16",
     1,
     0,
     ""
    ],
    [
     "bordspannung",
     "Bordspannung",
     21,
     "u8",
     0.1,
     0,
     "V"
    ],
    [
     "raum_soll",
     "Raum Soll",
     32,
     "u16",
     0.1,
     -30,
     "°C"
    ],
    [
     "raum_ist",
     "Raum Ist",
     34,
     "u16",
     0.1,
     -30,
     "°C"
    ],
    [
     "wasser_soll",
     "Wasser Soll",
     36,
     "u16",
     0.1,
     -30,
     "°C"
    ],
    [
     "wasser_ist",
     "Wasser Ist",
     38,
     "u16",
     0.1,
     -30,
     "°C"
    ],
    [
     "luft_ist",
     "Warmluft",
     40,
     "u16",
     0.1,
     -30,
     "°C"
    ]
   ]
  },
  "combi_diesel_alt": {
   "endian": "le",
   "fehler": [
    "ersatz",
    "fehlercode",
    122,
    "fehler_brenner"
   ],
   "felder": [
    [
     "fehlercode",
     "Fehlercode",
     1,
     "u8",
     1,
     0,
     ""
    ],
    [
     "fehler_brenner",
     "Fehler Brenner",
     38,
     "u8",
     1,
     0,
     ""
    ],
    [
     "betriebszeit",
     "Betriebszeit",
     56,
     "u24be",
     0.016666666666666666,
     0,
     "h"
    ],
    [
     "bordspannung",
     "Bordspannung",
     2,
     "u8",
     0.1,
     0,
     "V"
    ],
    [
     "brenner_stufe",
     "Leistungsstufe Brenner",
     4,
     "u8",
     1,
     0,
     ""
    ],
    [
     "raum_soll",
     "Raum Soll",
     8,
     "u16",
     0.1,
     0,
     "°C"
    ],
    [
     "raum_ist",
     "Raum Ist",
     10,
     "u16",
     0.1,
     0,
     "°C"
    ],
    [
     "wasser_soll",
     "Wasser Soll",
     12,
     "u16",
     0.1,
     0,
     "°C"
    ],
    [
     "wasser_ist",
     "Wasser Ist",
     14,
     "u16",
     0.1,
     0,
     "°C"
    ],
    [
     "luft_ist",
     "Warmluft",
     16,
     "u16",
     0.1,
     0,
     "°C"
    ]
   ]
  },
  "varioheat": {
   "endian": "le",
   "fehler": [
    "feld",
    "fehler"
   ],
   "felder": [
    [
     "fehler",
     "Fehlercode",
     1,
     "u8",
     1,
     0,
     ""
    ],
    [
     "betriebszeit",
     "Betriebszeit",
     31,
     "u32",
     0.0002777777777777778,
     0,
     "h"
    ],
    [
     "brennerstarts",
     "Brennerstarts",
     35,
     "u16",
     1,
     0,
     ""
    ],
    [
     "bordspannung",
     "Bordspannung",
     20,
     "u16",
     0.01,
     0,
     "V"
    ],
    [
     "raum_soll",
     "Raum Soll",
     2,
     "s16",
     0.1,
     0,
     "°C"
    ],
    [
     "raum_ist",
     "Raum Ist",
     4,
     "s16",
     0.1,
     0,
     "°C"
    ],
    [
     "temp_raumfuehler",
     "Raumfühler",
     6,
     "s16",
     0.1,
     0,
     "°C"
    ],
    [
     "temp_luftfuehler",
     "Luftfühler",
     8,
     "s16",
     0.1,
     0,
     "°C"
    ],
    [
     "temp_fuehler3",
     "Fühler 3",
     10,
     "s16",
     0.1,
     0,
     "°C"
    ],
    [
     "geblaese_ist",
     "Gebläse Ist",
     14,
     "u16",
     1,
     0,
     "1/min"
    ]
   ]
  },
  "aquago": {
   "endian": "be",
   "fehler": [
    "feld",
    "fehler"
   ],
   "felder": [
    [
     "betriebszeit",
     "Betriebszeit",
     0,
     "u32",
     0.0002777777777777778,
     0,
     "h"
    ],
    [
     "fehler",
     "Fehlercode",
     4,
     "u8",
     1,
     0,
     ""
    ],
    [
     "heizleistung_pz",
     "Heizleistung",
     5,
     "u8",
     0.39215686274509803,
     0,
     "%"
    ],
    [
     "durchfluss_roh",
     "Durchfluss (roh)",
     7,
     "u8",
     1,
     0,
     ""
    ],
    [
     "wasser_aus",
     "Wasser Auslauf",
     8,
     "u16",
     0.1,
     0,
     "°C"
    ],
    [
     "wasser_ein",
     "Wasser Einlauf",
     10,
     "u16",
     0.1,
     0,
     "°C"
    ],
    [
     "wasser_zirk",
     "Zirkulation",
     12,
     "u16",
     0.1,
     0,
     "°C"
    ],
    [
     "bordspannung",
     "Bordspannung",
     14,
     "u16",
     0.1,
     0,
     "V"
    ],
    [
     "luefter_strom_roh",
     "Lüfterstrom (roh)",
     16,
     "u16",
     1,
     0,
     ""
    ],
    [
     "pumpe_strom_roh",
     "Pumpenstrom (roh)",
     18,
     "u16",
     1,
     0,
     ""
    ]
   ]
  },
  "combi_2018": {
   "endian": "le",
   "fehler": [
    "gruppe",
    8,
    9,
    12,
    13
   ],
   "felder": [
    [
     "satznummer",
     "Eintrag Nr.",
     0,
     "u32",
     1,
     0,
     ""
    ],
    [
     "betriebszeit",
     "Betriebszeit",
     16,
     "u32",
     0.0002777777777777778,
     0,
     "h"
    ],
    [
     "brennerstarts",
     "Brennerstarts",
     80,
     "u32",
     1,
     0,
     ""
    ],
    [
     "bordspannung",
     "Bordspannung",
     88,
     "u16",
     0.001,
     0,
     "V"
    ],
    [
     "raum_soll",
     "Raum Soll",
     102,
     "s16",
     0.03125,
     0,
     "°C"
    ],
    [
     "raum_ist",
     "Raum Ist",
     90,
     "s16",
     0.03125,
     0,
     "°C"
    ],
    [
     "wasser_soll",
     "Wasser Soll",
     100,
     "s16",
     0.03125,
     0,
     "°C"
    ],
    [
     "wasser_ist",
     "Wasser Ist",
     96,
     "s16",
     0.03125,
     0,
     "°C"
    ],
    [
     "luft_ist",
     "Warmluft",
     92,
     "s16",
     0.03125,
     0,
     "°C"
    ],
    [
     "temp_verbrennung",
     "Verbrennung",
     94,
     "s16",
     0.1,
     0,
     "°C"
    ],
    [
     "temp_elektronik",
     "Elektronik",
     98,
     "s16",
     0.03125,
     0,
     "°C"
    ],
    [
     "brennluft_ist",
     "Brennluftgebläse Ist",
     66,
     "u16",
     1,
     0,
     "1/min"
    ]
   ]
  },
  "combi_diesel_2018": {
   "endian": "le",
   "fehler": [
    "gruppe",
    8,
    9,
    12,
    13
   ],
   "felder": [
    [
     "satznummer",
     "Eintrag Nr.",
     0,
     "u32",
     1,
     0,
     ""
    ],
    [
     "betriebszeit",
     "Betriebszeit",
     16,
     "u32",
     0.0002777777777777778,
     0,
     "h"
    ],
    [
     "bordspannung",
     "Bordspannung",
     88,
     "u16",
     0.001,
     0,
     "V"
    ],
    [
     "raum_soll",
     "Raum Soll",
     102,
     "s16",
     0.03125,
     0,
     "°C"
    ],
    [
     "raum_ist",
     "Raum Ist",
     90,
     "s16",
     0.03125,
     0,
     "°C"
    ],
    [
     "wasser_soll",
     "Wasser Soll",
     100,
     "s16",
     0.03125,
     0,
     "°C"
    ],
    [
     "wasser_ist",
     "Wasser Ist",
     96,
     "s16",
     0.03125,
     0,
     "°C"
    ],
    [
     "luft_ist",
     "Warmluft",
     92,
     "s16",
     0.03125,
     0,
     "°C"
    ],
    [
     "temp_verbrennung",
     "Verbrennung",
     94,
     "s16",
     0.1,
     0,
     "°C"
    ],
    [
     "temp_flamme",
     "Flammenfühler",
     44,
     "u16",
     0.1,
     0,
     "°C"
    ],
    [
     "temp_elektronik",
     "Elektronik",
     98,
     "s16",
     0.03125,
     0,
     "°C"
    ],
    [
     "brennluft_ist",
     "Brennluftgebläse Ist",
     66,
     "u16",
     1,
     0,
     "1/min"
    ]
   ]
  },
  "klima": {
   "endian": "le",
   "fehler": [
    "feld",
    "fehler"
   ],
   "felder": [
    [
     "satznummer",
     "Eintrag Nr.",
     0,
     "u32",
     1,
     0,
     ""
    ],
    [
     "fehler",
     "Fehlercode",
     4,
     "u16",
     1,
     0,
     ""
    ],
    [
     "fehler_detail",
     "Fehlerdetail",
     6,
     "u16",
     1,
     0,
     ""
    ],
    [
     "betriebszeit",
     "Betriebszeit",
     8,
     "u32",
     0.0002777777777777778,
     0,
     "h"
    ],
    [
     "versorgung_5v",
     "Versorgung 5 V",
     12,
     "u32",
     0.001,
     0,
     "V"
    ],
    [
     "versorgung_12v",
     "Versorgung 12 V",
     16,
     "u32",
     0.001,
     0,
     "V"
    ],
    [
     "raum_soll",
     "Raum Soll",
     20,
     "u16",
     0.1,
     -273.15,
     "°C"
    ],
    [
     "raum_ist",
     "Raum Ist",
     22,
     "u16",
     0.1,
     -273.15,
     "°C"
    ],
    [
     "temp_vereisung",
     "Vereisungsfühler",
     24,
     "u16",
     0.1,
     -273.15,
     "°C"
    ],
    [
     "temp_elektronik",
     "Elektronik",
     28,
     "u16",
     0.1,
     -273.15,
     "°C"
    ],
    [
     "klima_modus",
     "Betriebsart",
     30,
     "u8",
     1,
     0,
     ""
    ],
    [
     "luefter_innen",
     "Lüfter innen",
     31,
     "u8",
     1,
     0,
     ""
    ],
    [
     "luefter_aussen",
     "Lüfter außen",
     32,
     "u8",
     1,
     0,
     ""
    ],
    [
     "kompressor",
     "Kompressor",
     34,
     "u8",
     1,
     0,
     ""
    ]
   ]
  }
 },
 "simBeispiele": {
  "combi_alt": [
   [
    21,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    40,
    208,
    67,
    0,
    0,
    20,
    0,
    126,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    254,
    1,
    189,
    1,
    132,
    3,
    173,
    2,
    208,
    2,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   [
    34,
    0,
    17,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    68,
    213,
    64,
    0,
    126,
    19,
    0,
    104,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    244,
    1,
    239,
    1,
    188,
    2,
    188,
    2,
    88,
    2,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ]
  ],
  "combi_diesel_alt": [
   [
    0,
    122,
    118,
    0,
    2,
    0,
    0,
    0,
    220,
    0,
    160,
    0,
    88,
    2,
    194,
    1,
    38,
    2,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    33,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    190,
    110,
    0,
    0,
    0,
    0,
    0
   ],
   [
    0,
    48,
    124,
    0,
    1,
    0,
    0,
    0,
    200,
    0,
    200,
    0,
    144,
    1,
    144,
    1,
    94,
    1,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    185,
    40,
    0,
    0,
    0,
    0,
    0
   ]
  ],
  "varioheat": [
   [
    0,
    12,
    210,
    0,
    175,
    0,
    175,
    0,
    82,
    3,
    176,
    4,
    0,
    0,
    96,
    9,
    0,
    0,
    0,
    0,
    221,
    4,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    72,
    149,
    19,
    0,
    162,
    8,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   [
    0,
    5,
    200,
    0,
    200,
    0,
    200,
    0,
    144,
    1,
    88,
    2,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    66,
    4,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    64,
    173,
    18,
    0,
    52,
    8,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ]
  ],
  "aquago": [
   [
    0,
    7,
    250,
    148,
    27,
    255,
    0,
    52,
    2,
    68,
    0,
    125,
    1,
    194,
    0,
    128,
    1,
    54,
    3,
    52
   ],
   [
    0,
    7,
    36,
    32,
    9,
    0,
    0,
    0,
    0,
    200,
    0,
    180,
    0,
    190,
    0,
    122,
    0,
    0,
    0,
    0
   ]
  ],
  "combi_2018": [
   [
    58,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    3,
    1,
    0,
    0,
    0,
    0,
    0,
    0,
    216,
    92,
    112,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    78,
    12,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    166,
    71,
    0,
    0,
    0,
    0,
    0,
    0,
    168,
    49,
    240,
    1,
    0,
    6,
    57,
    8,
    136,
    6,
    112,
    4,
    128,
    7,
    160,
    2,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   [
    57,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    5,
    17,
    0,
    0,
    0,
    0,
    0,
    0,
    240,
    206,
    109,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    180,
    70,
    0,
    0,
    0,
    0,
    0,
    0,
    98,
    42,
    128,
    2,
    32,
    3,
    44,
    1,
    0,
    5,
    128,
    3,
    0,
    5,
    128,
    2,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ]
  ],
  "combi_diesel_2018": [
   [
    12,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    4,
    2,
    0,
    0,
    0,
    0,
    0,
    0,
    168,
    140,
    22,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    221,
    14,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    104,
    16,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    212,
    48,
    192,
    1,
    128,
    7,
    8,
    7,
    96,
    4,
    224,
    3,
    128,
    7,
    192,
    2,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   [
    11,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    5,
    21,
    0,
    0,
    0,
    0,
    0,
    0,
    224,
    220,
    21,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    240,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    92,
    43,
    96,
    2,
    192,
    2,
    250,
    0,
    0,
    5,
    32,
    3,
    0,
    5,
    128,
    2,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ]
  ],
  "klima": [
   [
    9,
    0,
    0,
    0,
    21,
    0,
    3,
    0,
    248,
    62,
    5,
    0,
    146,
    19,
    0,
    0,
    168,
    47,
    0,
    0,
    134,
    11,
    184,
    11,
    150,
    10,
    0,
    0,
    78,
    12,
    1,
    3,
    2,
    0,
    1,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ],
   [
    8,
    0,
    0,
    0,
    7,
    0,
    0,
    0,
    0,
    101,
    4,
    0,
    126,
    19,
    0,
    0,
    24,
    46,
    0,
    0,
    134,
    11,
    154,
    11,
    24,
    11,
    0,
    0,
    18,
    12,
    2,
    1,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
   ]
  ]
 },
 "familien": [
  [
   769,
   769,
   "Combi Gas (bis 2018)"
  ],
  [
   784,
   784,
   "Combi D Diesel (bis 2018)"
  ],
  [
   800,
   800,
   "Combi D Diesel (ab 2018)"
  ],
  [
   832,
   832,
   "Combi Gas (ab 2018)"
  ],
  [
   848,
   848,
   "Combi (2. Generation)"
  ],
  [
   1536,
   1791,
   "VarioHeat"
  ],
  [
   2304,
   2559,
   "AquaGo"
  ],
  [
   3072,
   3327,
   "Klimaanlage (Aventa)"
  ],
  [
   4608,
   4863,
   "Mover"
  ],
  [
   8192,
   8192,
   "Bedienteil CP plus (CI-BUS)"
  ]
 ],
 "namenEn": {
  "betriebszeit": "Operating time",
  "brennerstarts": "Burner starts",
  "brenner_stufe": "Burner power level",
  "fehler": "Fault code",
  "fehlercode": "Fault code",
  "satznummer": "Entry no.",
  "heizleistung_pz": "Heating power",
  "durchfluss_roh": "Flow (raw)",
  "wasser_zirk": "Circulation",
  "luefter_strom_roh": "Fan current (raw)",
  "pumpe_strom_roh": "Pump current (raw)",
  "temp_elektronik": "Electronics",
  "temp_flamme": "Flame sensor",
  "temp_fuehler3": "Sensor 3",
  "temp_luftfuehler": "Air sensor",
  "temp_verbrennung": "Combustion",
  "temp_vereisung": "Icing sensor",
  "versorgung_5v": "Supply 5 V",
  "versorgung_12v": "Supply 12 V",
  "raum_soll": "Room target",
  "raum_ist": "Room actual",
  "eingeschaltet": "Switched on",
  "ueberstrom": "Overcurrent",
  "netz_230v": "230 V present",
  "fenster_offen": "Window switch",
  "brenner_zustand": "Burner state",
  "zustand": "Control unit state",
  "fehler_uc3": "Fault control unit (µC3)",
  "stufe_gas_raum": "Gas level room",
  "stufe_gas_wasser": "Gas level water",
  "stufe_elektro_raum": "Electric level room",
  "stufe_elektro_wasser": "Electric level water",
  "wasser_ist": "Water actual",
  "wasser_soll": "Water target",
  "luft_ist": "Warm air",
  "umluft_strom": "Circulation fan current",
  "sw_haupt": "Software major",
  "sw_neben": "Software minor",
  "sw_korrektur": "Software patch",
  "brenner1_zustand": "Burner µC1 state",
  "fehler_uc1": "Fault burner (µC1)",
  "brennluft_ist": "Combustion fan actual",
  "brennluft_soll": "Combustion fan target",
  "brennluft_strom": "Combustion fan current",
  "brenner2_zustand": "Burner µC2 state",
  "fehler_uc2": "Fault burner (µC2)",
  "heizstufe_aktuell": "Current heating level",
  "bordspannung": "Supply voltage",
  "relaisspannung": "Relay voltage",
  "brennluft_temp": "Combustion air temperature",
  "stufe_brennstoff": "Fuel power limit",
  "stufe_elektro": "Electric power limit",
  "luefterstufe": "Fan level",
  "frostschutz": "Frost protection",
  "raumheizung": "Room heating active",
  "wasserheizung": "Water heating active",
  "fehleranzeige": "Fault indicator",
  "fehler_hauptplatine": "Fault main board",
  "fehler_hauptplatine_detail": "Fault main board detail",
  "ats_temp": "Warm air temperature (ATS)",
  "umluft_pwm": "Circulation fan duty",
  "brennluft_ok": "Combustion fan",
  "ventil1": "Gas valve 1",
  "ventil2": "Gas valve 2",
  "ventil3": "Gas valve 3",
  "zuendung": "Ignition",
  "sicherheitskreis": "Safety circuit",
  "fehler_brenner": "Fault burner board",
  "fehler_brenner_detail": "Fault burner board detail",
  "flammenspannung": "Flame monitoring voltage",
  "bordspannung_brenner": "Supply voltage (burner)",
  "zuendstrom": "Ignition current",
  "flamme": "Flame detected",
  "ventil1_strom": "Gas valve 1 current",
  "ventil2_strom": "Gas valve 2 current",
  "ventil3_strom": "Gas valve 3 current",
  "cats_temp": "Combustion air temperature (CATS)",
  "fehler_brenner_gruppe": "Fault burner group",
  "fehler_brenner_bereich": "Fault burner section",
  "heizleistung": "Heat output",
  "leistungsgrenze": "Power limit",
  "abgabeleistung": "Output power",
  "luftdruck": "Air pressure",
  "brenner_temp": "Burner chamber temperature",
  "gluehkerze": "Glow plug duty",
  "boost_aktiv": "Boost active",
  "boost_verfuegbar": "Boost available",
  "fenster_zu": "Window switch closed",
  "brenner_aktiv": "Burner active",
  "build": "Software build",
  "motor_ocr": "Fan drive (register)",
  "warnung_a": "Warning A",
  "fehler_a": "Fault A",
  "fehler_b": "Fault B",
  "fehler_c": "Fault C",
  "variante_ad": "Variant input (raw / 4)",
  "cp_ad": "Control panel input (raw / 4)",
  "status_a": "Status A",
  "status_b": "Status B",
  "status_c": "Status C",
  "status_d": "Status D",
  "delta_t_klasse": "Temperature difference class",
  "blockade": "Blockage (0 = none)",
  "power_status": "Operating state",
  "weckquelle": "Woken by (0 switch, 1 bus)",
  "temp_raumfuehler": "Room sensor temperature",
  "temp_luft": "Air sensor temperature",
  "temp_verbrennungsluft": "Combustion air temperature",
  "geblaese_ist": "Fan actual",
  "geblaese_soll": "Fan target",
  "leistung_soll": "Power level target",
  "variante": "Variant",
  "spannung_12v": "Voltage 12 V",
  "cp_leistung": "Power limit from control panel",
  "cp_luefter": "Fan level from control panel",
  "pumpe": "Pump",
  "entkalken_zustand": "Descaling state",
  "betriebsart": "Operating mode",
  "entkalken_rest": "Until descaling",
  "wasser_aus": "Water outlet",
  "wasser_aus_soll": "Water outlet target",
  "wasser_ein": "Water inlet",
  "wasser_zirkulation": "Water circulation",
  "durchfluss": "Flow rate",
  "hauptschalter": "Main switch (0 off, 1 eco, 2 comfort)",
  "ueberhitzung_wasser": "Water overheat switch open",
  "ueberhitzung_abgas": "Exhaust overheat switch open",
  "druckschalter": "Exhaust fan pressure switch",
  "absperrventil": "Gas shut-off valve",
  "pumpe_ueberstrom": "Pump overcurrent",
  "geblaese_ueberstrom": "Exhaust fan overcurrent",
  "gasventil_pwm": "Gas valve duty",
  "systemfehler": "System fault",
  "testmodus": "Test mode",
  "luefter_innen": "Indoor fan",
  "luefter_aussen": "Outdoor fan",
  "klima_modus": "Mode",
  "handbetrieb": "Manual mode",
  "kompressor": "Compressor",
  "licht": "Light",
  "klima_leistung": "Power",
  "kompressor_soll": "Compressor target",
  "kompressor_ist": "Compressor actual",
  "ventil_soll": "Valve target",
  "ventil_ist": "Valve actual",
  "fb_timer": "Remote timer",
  "fb_modus": "Remote mode",
  "fb_luefter": "Remote fan",
  "fb_licht": "Remote light",
  "fb_temp": "Remote temperature",
  "fb_timer_art": "Remote timer type",
  "fb_timer_zustand": "Remote timer state",
  "fb_zaehler": "Remote messages",
  "fb_soll": "Remote target",
  "temp_ice_ein": "Sensor temperature ICE-IN",
  "temp_ice_aus": "Sensor temperature ICE-OUT",
  "relais": "Relays",
  "u12v_netz": "12 V power supply (raw)",
  "u12v_ext": "12 V external (raw)",
  "fehler_detail": "Fault detail",
  "temp_vorgabe_wahl": "Temperature setting from",
  "einschalt_sync": "Switch-on coupled",
  "zone": "Zone",
  "diag_luefter_innen": "Indoor fan level",
  "diag_luefter_aussen": "Outdoor fan level",
  "kompressor_modus": "Compressor mode",
  "kompressor_zustand": "Compressor state",
  "dip_schalter": "DIP switch",
  "fehlernummer": "Fault number",
  "spannung_5v": "Voltage 5 V",
  "relais_12v": "Relay voltage 12 V",
  "ir_taste": "IR receiver button",
  "led_rot": "LED red",
  "led_gruen": "LED green",
  "led_orange": "LED orange",
  "power_zustand": "Power state",
  "ventil": "Valve",
  "temp_mcu": "Controller temperature",
  "betriebszeit_hoch": "Operating time (high part)",
  "betriebszeit_tief": "Operating time (low part)",
  "dekompression": "Pressure equalisation time"
 },
 "familienEn": {
  "Combi Gas (bis 2018)": "Combi gas (before 2018)",
  "Combi D Diesel (bis 2018)": "Combi D diesel (before 2018)",
  "Combi D Diesel (ab 2018)": "Combi D diesel (2018+)",
  "Combi Gas (ab 2018)": "Combi gas (2018+)",
  "Combi (2. Generation)": "Combi (2nd generation)",
  "Klimaanlage (Aventa)": "Air conditioner (Aventa)",
  "Bedienteil CP plus (CI-BUS)": "CP plus control panel (CI-BUS)",
  "Klimaanlage Aventa (K2)": "Air conditioner Aventa (K2)",
  "Klimaanlage (K1/K3)": "Air conditioner (K1/K3)"
 },
 "profilNameEn": {
  "combi_alt_gas": "Combi gas (before 2018)",
  "combi_2018_gas": "Combi gas (2018+)",
  "combi_2018_diesel": "Combi D diesel (2018+)",
  "varioheat": "VarioHeat",
  "aquago": "AquaGo",
  "aventa_k2": "Air conditioner Aventa (K2)",
  "aventa_k1k3": "Air conditioner (K1/K3)"
 }
};
