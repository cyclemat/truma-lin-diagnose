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
  }
 },
 "profilFuerFid": {
  "769": "combi_alt_gas",
  "832": "combi_2018_gas",
  "800": "combi_2018_diesel"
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
  "gluehkerze": "Glow plug duty"
 },
 "familienEn": {
  "Combi Gas (bis 2018)": "Combi gas (before 2018)",
  "Combi D Diesel (bis 2018)": "Combi D diesel (before 2018)",
  "Combi D Diesel (ab 2018)": "Combi D diesel (2018+)",
  "Combi Gas (ab 2018)": "Combi gas (2018+)",
  "Combi (2. Generation)": "Combi (2nd generation)",
  "Klimaanlage (Aventa)": "Air conditioner (Aventa)",
  "Bedienteil CP plus (CI-BUS)": "CP plus control panel (CI-BUS)"
 },
 "profilNameEn": {
  "combi_alt_gas": "Combi gas (before 2018)",
  "combi_2018_gas": "Combi gas (2018+)",
  "combi_2018_diesel": "Combi D diesel (2018+)"
 }
};
