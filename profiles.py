"""Eigene Geräteprofile: welche Frames ein Gerät sendet und wie die Bytes zu lesen sind.

Alles hier ist eigenständig geschrieben – eigene Namen, eigene Auswahl. Übernommen sind nur
Protokollfakten, die man für die Interoperabilität braucht (Frame-ID, Länge, Bitposition,
Bitbreite, Skalierung, Einheit).

Signal-Tupel: (schlüssel, anzeigename, bit_offset, bit_breite, faktor, versatz, einheit, art)
  art: 'wert'   Zahl, physikalisch = roh * faktor + versatz
       'bool'   1 Bit, 0 = aus, 1 = an
       'roh'    Rohwert ohne Umrechnung (Zustände, Zähler)
       'fehler' aktive Fehlernummer (0 = kein Fehler)
Frames mit diag=True antworten erst nach der Freischaltung (Dienst B7).
"""

def _t(k, name, off, bits, faktor=1.0, versatz=0.0, einheit='', art='wert'):
    return (k, name, off, bits, faktor, versatz, einheit, art)

def _b(k, name, off):
    return (k, name, off, 1, 1.0, 0.0, '', 'bool')

def _r(k, name, off, bits):
    return (k, name, off, bits, 1.0, 0.0, '', 'roh')

def _f(k, name, off, bits):
    return (k, name, off, bits, 1.0, 0.0, '', 'fehler')

# Temperatur-Kodierungen
def _temp_alt(k, name, off):   # Combi bis 2018: 0,1 °C, Nullpunkt -30 °C
    return _t(k, name, off, 16, 0.1, -30.0, '°C')

def _temp_neu(k, name, off, bits=12):   # Combi ab 2018: 0,1 K
    return _t(k, name, off, bits, 0.1, -273.0, '°C')


# --------------------------------------------------------------- Combi Gas bis 2018
COMBI_ALT = dict(
    name='Combi Gas (bis 2018)',
    gen='alt',
    frames=[
        dict(id=0x1C, len=7, diag=False, sig=[
            _temp_alt('raum_soll', 'Raum Soll', 8),
            _temp_alt('raum_ist', 'Raum Ist', 32),
            _b('eingeschaltet', 'Eingeschaltet', 48),
            _b('ueberstrom', 'Überstrom', 49),
            _b('netz_230v', '230 V erkannt', 50),
            _b('fenster_offen', 'Fensterschalter', 51),
            _r('brenner_zustand', 'Brenner Zustand', 52, 4),
        ]),
        dict(id=0x1E, len=8, diag=False, sig=[
            _r('zustand', 'Zustand Steuerung', 0, 8),
            _f('fehler_uc3', 'Fehler Steuerung (µC3)', 8, 8),
            _r('stufe_gas_raum', 'Stufe Gas Raum', 32, 4),
            _r('stufe_gas_wasser', 'Stufe Gas Wasser', 36, 4),
            _r('stufe_elektro_raum', 'Stufe Elektro Raum', 40, 4),
            _r('stufe_elektro_wasser', 'Stufe Elektro Wasser', 44, 4),
        ]),
        dict(id=0x1F, len=8, diag=False, sig=[
            _temp_alt('wasser_ist', 'Wasser Ist', 0),
            _temp_alt('wasser_soll', 'Wasser Soll', 16),
            _temp_alt('luft_ist', 'Warmluft', 32),
            _t('umluft_strom', 'Umluftgebläse Strom', 48, 16, 1, 0, 'mA'),
        ]),
        dict(id=0x20, len=7, diag=False, sig=[
            _r('sw_haupt', 'Software Hauptversion', 32, 8),
            _r('sw_neben', 'Software Nebenversion', 40, 8),
            _r('sw_korrektur', 'Software Korrektur', 48, 8),
        ]),
        dict(id=0x23, len=8, diag=False, sig=[
            _r('brenner1_zustand', 'Brenner µC1 Zustand', 0, 8),
            _f('fehler_uc1', 'Fehler Brenner (µC1)', 8, 8),
            _t('brennluft_ist', 'Brennluftgebläse Ist', 16, 16, 1, 0, 'U/min'),
            _t('brennluft_soll', 'Brennluftgebläse Soll', 32, 16, 1, 0, 'U/min'),
            _t('brennluft_strom', 'Brennluftgebläse Strom', 48, 16, 1, 0, 'mA'),
        ]),
        dict(id=0x24, len=8, diag=False, sig=[
            _r('brenner2_zustand', 'Brenner µC2 Zustand', 0, 8),
            _f('fehler_uc2', 'Fehler Brenner (µC2)', 8, 8),
            _r('heizstufe_aktuell', 'Heizstufe aktuell', 20, 4),
            _t('bordspannung', 'Bordspannung', 24, 8, 0.1, 0, 'V'),
            _t('relaisspannung', 'Relaisspannung', 32, 8, 0.1, 0, 'V'),
            _temp_alt('brennluft_temp', 'Brennluft Temperatur', 48),
        ]),
    ],
)

# --------------------------------------------------------------- Combi ab 2018 (gemeinsam)
_INFO_2018 = [
    dict(id=0x21, len=8, diag=False, sig=[
        _temp_neu('raum_ist', 'Raum Ist', 0),
        _temp_neu('wasser_ist', 'Wasser Ist', 12),
        _r('stufe_brennstoff', 'Leistungsgrenze Brennstoff', 24, 8),
        _r('stufe_elektro', 'Leistungsgrenze Elektro', 32, 8),
        _r('luefterstufe', 'Lüfterstufe', 44, 4),
    ]),
    dict(id=0x22, len=8, diag=False, sig=[
        _t('bordspannung', 'Bordspannung', 0, 12, 0.1, 0, 'V'),
        _b('frostschutz', 'Frostschutz', 12),
        _b('netz_230v', '230 V vorhanden', 13),
        _b('fenster_offen', 'Fensterschalter', 14),
        _b('raumheizung', 'Raumheizung aktiv', 15),
        _b('wasserheizung', 'Wasserheizung aktiv', 16),
        _b('fehleranzeige', 'Fehleranzeige', 24),
    ]),
]

COMBI_2018_GAS = dict(
    name='Combi Gas (ab 2018)',
    gen='neu',
    frames=_INFO_2018 + [
        dict(id=0x37, len=8, diag=True, sig=[
            _f('fehler_hauptplatine', 'Fehler Hauptplatine', 0, 16),
            _r('fehler_hauptplatine_detail', 'Fehler Hauptplatine Detail', 16, 16),
            _temp_neu('ats_temp', 'Temperatur Warmluft (ATS)', 32, 16),
            _t('umluft_pwm', 'Umluftgebläse Ansteuerung', 48, 8, 1, 0, '%'),
        ]),
        dict(id=0x38, len=8, diag=True, sig=[
            _b('brennluft_ok', 'Brennluftgebläse', 0),
            _b('ventil1', 'Gasventil 1', 1),
            _b('ventil2', 'Gasventil 2', 2),
            _b('ventil3', 'Gasventil 3', 3),
            _b('zuendung', 'Zündung', 4),
            _b('sicherheitskreis', 'Sicherheitskreis', 5),
            _f('fehler_brenner', 'Fehler Brennerplatine', 32, 16),
            _r('fehler_brenner_detail', 'Fehler Brennerplatine Detail', 48, 16),
        ]),
        dict(id=0x39, len=8, diag=True, sig=[
            _t('flammenspannung', 'Flammenüberwachung Spannung', 16, 8, 0.1, 0, 'V'),
            _t('bordspannung_brenner', 'Bordspannung (Brenner)', 24, 8, 0.1, 0, 'V'),
            _t('zuendstrom', 'Zündstrom', 32, 16, 1, 0, 'mA'),
            _b('flamme', 'Flamme erkannt', 56),
        ]),
        dict(id=0x3A, len=8, diag=True, sig=[
            _t('ventil1_strom', 'Gasventil 1 Strom', 8, 16, 1, 0, 'mA'),
            _t('ventil2_strom', 'Gasventil 2 Strom', 24, 16, 1, 0, 'mA'),
            _t('ventil3_strom', 'Gasventil 3 Strom', 40, 16, 1, 0, 'mA'),
        ]),
        dict(id=0x3B, len=8, diag=True, sig=[
            _t('brennluft_soll', 'Brennluftgebläse Soll', 0, 16, 1, 0, 'U/min'),
            _t('brennluft_ist', 'Brennluftgebläse Ist', 16, 16, 1, 0, 'U/min'),
            _t('brennluft_strom', 'Brennluftgebläse Strom', 32, 16, 1, 0, 'mA'),
            _temp_neu('cats_temp', 'Temperatur Brennluft (CATS)', 48, 16),
        ]),
    ],
)

COMBI_2018_DIESEL = dict(
    name='Combi D Diesel (ab 2018)',
    gen='neu',
    frames=_INFO_2018 + [
        dict(id=0x31, len=8, diag=True, sig=[
            _f('fehler_hauptplatine', 'Fehler Hauptplatine', 0, 16),
            _r('fehler_hauptplatine_detail', 'Fehler Hauptplatine Detail', 16, 16),
            _temp_neu('ats_temp', 'Temperatur Warmluft (ATS)', 32, 16),
        ]),
        dict(id=0x26, len=8, diag=True, sig=[
            _r('brenner_zustand', 'Brenner Zustand', 0, 4),
            _t('bordspannung_brenner', 'Bordspannung (Brenner)', 12, 16, 0.1, 0, 'V'),
            _r('fehler_brenner_gruppe', 'Fehler Brenner Gruppe', 31, 8),
            _r('fehler_brenner_bereich', 'Fehler Brenner Bereich', 39, 8),
            _r('fehler_brenner_detail', 'Fehler Brenner Detail', 47, 16),
            _b('flamme', 'Flamme erkannt', 63),
        ]),
        dict(id=0x27, len=8, diag=True, sig=[
            _t('heizleistung', 'Heizleistung', 0, 16, 1, 0, 'W'),
            _t('leistungsgrenze', 'Leistungsgrenze', 16, 16, 1, 0, 'W'),
            _t('abgabeleistung', 'Abgabeleistung', 32, 16, 1, 0, 'W'),
        ]),
        dict(id=0x2A, len=8, diag=True, sig=[
            _t('luftdruck', 'Luftdruck', 48, 16, 1, 0, 'hPa'),
        ]),
        dict(id=0x2B, len=8, diag=True, sig=[
            _temp_neu('brenner_temp', 'Temperatur Brennerraum', 0, 16),
            _t('brennluft_ist', 'Brennluftgebläse Ist', 16, 16, 1, 0, 'U/min'),
            _t('brennluft_soll', 'Brennluftgebläse Soll', 32, 16, 1, 0, 'U/min'),
        ]),
        dict(id=0x2C, len=8, diag=True, sig=[
            _t('gluehkerze', 'Glühkerze Ansteuerung', 0, 7, 1, 0, '%'),
        ]),
    ],
)

PROFILE = {
    'combi_alt_gas':      COMBI_ALT,
    'combi_2018_gas':     COMBI_2018_GAS,
    'combi_2018_diesel':  COMBI_2018_DIESEL,
}

# Geräte-ID (Function-ID aus Dienst B2) -> Profil
PROFIL_FUER_FID = {
    0x0301: 'combi_alt_gas',
    0x0340: 'combi_2018_gas',
    0x0320: 'combi_2018_diesel',
}

# Freischaltung der Diagnose-Frames (Dienst B7: Startindex + 4 geschützte IDs) je Profil
FREISCHALTUNG = {
    'combi_2018_gas': [
        (0x03, [0xA3, 0xFB, 0xBA, 0x39]),
        (0x07, [0x78, 0x37, 0x76, 0xF5]),
        (0x0B, [0xB4, 0x73, 0x32, 0xB1]),
        (0x0F, [0xF0, 0xE9, 0xA8, 0xFF]),
    ],
    'combi_2018_diesel': [
        (0x05, [0xA3, 0xFF, 0xFF, 0xFF]),
        (0x06, [0xA6, 0xE7, 0xA8, 0xE9]),
        (0x0A, [0x6A, 0x2B, 0xEC, 0xFF]),
        (0x0D, [0xAD, 0x2E, 0x6F, 0xF0]),
        (0x11, [0xB1, 0x32, 0x73, 0xFF]),
        (0x14, [0xB4, 0xF5, 0x76, 0xFF]),
    ],
}

# Geräte-ID -> Gerätefamilie (eigene, allgemeine Bezeichnung): (von, bis, name)
FAMILIEN = [
    (0x0301, 0x0301, 'Combi Gas (bis 2018)'),
    (0x0310, 0x0310, 'Combi D Diesel (bis 2018)'),
    (0x0320, 0x0320, 'Combi D Diesel (ab 2018)'),
    (0x0340, 0x0340, 'Combi Gas (ab 2018)'),
    (0x0350, 0x0350, 'Combi (2. Generation)'),
    (0x0600, 0x06FF, 'VarioHeat'),
    (0x0900, 0x09FF, 'AquaGo'),
    (0x0C00, 0x0CFF, 'Klimaanlage (Aventa)'),
    (0x1200, 0x12FF, 'Mover'),
    (0x2000, 0x2000, 'Bedienteil CP plus (CI-BUS)'),
]

def geraetefamilie(fid):
    for von, bis, name in FAMILIEN:
        if von <= fid <= bis:
            return name
    return None

# Fehlerspeicher je Geräte-ID: Speichertyp, Startadresse, Blockgröße, Anzahl Blöcke
FEHLERSPEICHER = {
    0x0301: dict(type=2,  ba=0x0A00, blocksize=512, usedblocks=4),
    0x0310: dict(type=1,  ba=0x0010, blocksize=64,  usedblocks=7),
    0x0340: dict(type=18, ba=0x0A00, blocksize=128, usedblocks=1024),
    0x0320: dict(type=18, ba=0x0A00, blocksize=128, usedblocks=1024),
}

# Englische Anzeigenamen (für die zweisprachige Online-Oberfläche)
NAMEN_EN = {
    'raum_soll': 'Room target', 'raum_ist': 'Room actual', 'eingeschaltet': 'Switched on',
    'ueberstrom': 'Overcurrent', 'netz_230v': '230 V present', 'fenster_offen': 'Window switch',
    'brenner_zustand': 'Burner state', 'zustand': 'Control unit state', 'fehler_uc3': 'Fault control unit (µC3)',
    'stufe_gas_raum': 'Gas level room', 'stufe_gas_wasser': 'Gas level water',
    'stufe_elektro_raum': 'Electric level room', 'stufe_elektro_wasser': 'Electric level water',
    'wasser_ist': 'Water actual', 'wasser_soll': 'Water target', 'luft_ist': 'Warm air',
    'umluft_strom': 'Circulation fan current', 'sw_haupt': 'Software major', 'sw_neben': 'Software minor',
    'sw_korrektur': 'Software patch', 'brenner1_zustand': 'Burner µC1 state', 'fehler_uc1': 'Fault burner (µC1)',
    'brennluft_ist': 'Combustion fan actual', 'brennluft_soll': 'Combustion fan target',
    'brennluft_strom': 'Combustion fan current', 'brenner2_zustand': 'Burner µC2 state',
    'fehler_uc2': 'Fault burner (µC2)', 'heizstufe_aktuell': 'Current heating level', 'bordspannung': 'Supply voltage',
    'relaisspannung': 'Relay voltage', 'brennluft_temp': 'Combustion air temperature',
    'stufe_brennstoff': 'Fuel power limit', 'stufe_elektro': 'Electric power limit', 'luefterstufe': 'Fan level',
    'frostschutz': 'Frost protection', 'raumheizung': 'Room heating active', 'wasserheizung': 'Water heating active',
    'fehleranzeige': 'Fault indicator', 'fehler_hauptplatine': 'Fault main board',
    'fehler_hauptplatine_detail': 'Fault main board detail', 'ats_temp': 'Warm air temperature (ATS)',
    'umluft_pwm': 'Circulation fan duty', 'brennluft_ok': 'Combustion fan', 'ventil1': 'Gas valve 1',
    'ventil2': 'Gas valve 2', 'ventil3': 'Gas valve 3', 'zuendung': 'Ignition', 'sicherheitskreis': 'Safety circuit',
    'fehler_brenner': 'Fault burner board', 'fehler_brenner_detail': 'Fault burner board detail',
    'flammenspannung': 'Flame monitoring voltage', 'bordspannung_brenner': 'Supply voltage (burner)',
    'zuendstrom': 'Ignition current', 'flamme': 'Flame detected', 'ventil1_strom': 'Gas valve 1 current',
    'ventil2_strom': 'Gas valve 2 current', 'ventil3_strom': 'Gas valve 3 current',
    'cats_temp': 'Combustion air temperature (CATS)', 'fehler_brenner_gruppe': 'Fault burner group',
    'fehler_brenner_bereich': 'Fault burner section', 'heizleistung': 'Heat output', 'leistungsgrenze': 'Power limit',
    'abgabeleistung': 'Output power', 'luftdruck': 'Air pressure', 'brenner_temp': 'Burner chamber temperature',
    'gluehkerze': 'Glow plug duty',
}

FAMILIEN_EN = {
    'Combi Gas (bis 2018)': 'Combi gas (before 2018)', 'Combi D Diesel (bis 2018)': 'Combi D diesel (before 2018)',
    'Combi D Diesel (ab 2018)': 'Combi D diesel (2018+)', 'Combi Gas (ab 2018)': 'Combi gas (2018+)',
    'Combi (2. Generation)': 'Combi (2nd generation)', 'Klimaanlage (Aventa)': 'Air conditioner (Aventa)',
    'Bedienteil CP plus (CI-BUS)': 'CP plus control panel (CI-BUS)',
}
