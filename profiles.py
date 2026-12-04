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

def _volt_a(k, name, off):     # 0,01 V, Nullpunkt -327,67 V (TIN-Geräte)
    return _t(k, name, off, 16, 0.01, -327.67, 'V')


# --------------------------------------------------------------- VarioHeat (Gas, TIN)
VARIOHEAT = dict(
    name='VarioHeat',
    gen='tin',
    frames=[
        dict(id=0x14, len=8, diag=False, sig=[
            _temp_neu('raum_ist', 'Raum Ist', 0, 16),
            _temp_neu('raum_soll', 'Raum Soll', 16, 16),
        ]),
        dict(id=0x16, len=8, diag=False, sig=[
            _b('boost_aktiv', 'Boost aktiv', 3),
            _b('boost_verfuegbar', 'Boost verfügbar', 4),
            _b('fenster_zu', 'Fensterschalter geschlossen', 10),
            _b('brenner_aktiv', 'Brenner aktiv', 11),
            _b('fehleranzeige', 'Fehleranzeige', 15),
            _volt_a('bordspannung', 'Bordspannung', 48),
        ]),
        dict(id=0x36, len=8, diag=True, sig=[
            _r('build', 'Software Build', 0, 16),
        ]),
        dict(id=0x37, len=8, diag=True, sig=[
            _b('flamme', 'Flamme erkannt', 1),
            _b('ventil1', 'Gasventil 1', 2),
            _b('ventil2', 'Gasventil 2', 3),
            _r('brenner_zustand', 'Brenner Zustand', 8, 8),
            _r('motor_ocr', 'Gebläse Ansteuerung (Register)', 16, 8),
            _r('warnung_a', 'Warnung A', 24, 8),
            _f('fehler_c', 'Fehler C', 32, 8),
            _r('variante_ad', 'Varianten-Eingang (roh / 4)', 40, 8),
            _r('cp_ad', 'Bedienteil-Eingang (roh / 4)', 48, 8),
        ]),
        dict(id=0x38, len=8, diag=True, sig=[
            _r('status_a', 'Status A', 0, 8),
            _r('status_b', 'Status B', 8, 8),
            _r('status_c', 'Status C', 16, 8),
            _r('status_d', 'Status D', 24, 8),
            _f('fehler_a', 'Fehler A', 32, 8),
            _f('fehler_b', 'Fehler B', 40, 8),
            _r('delta_t_klasse', 'Temperaturabstand Klasse', 48, 8),
            _r('blockade', 'Blockade (0 = keine)', 56, 8),
        ]),
        dict(id=0x39, len=8, diag=True, sig=[
            _r('power_status', 'Betriebszustand', 0, 8),
            _r('weckquelle', 'Geweckt durch (0 Schalter, 1 Bus)', 8, 8),
            _temp_neu('temp_raumfuehler', 'Temperatur Raumfühler', 16, 16),
            _temp_neu('temp_luft', 'Temperatur Luftfühler', 32, 16),
            _temp_neu('temp_verbrennungsluft', 'Temperatur Verbrennungsluft', 48, 16),
        ]),
        dict(id=0x3A, len=8, diag=True, sig=[
            _t('geblaese_ist', 'Gebläse Ist', 0, 16, 1, 0, 'U/min'),
            _r('leistung_soll', 'Leistungsstufe Soll', 16, 8),
            _r('variante', 'Variante', 24, 8),
            _volt_a('spannung_12v', 'Spannung 12 V intern', 48),
        ]),
        dict(id=0x3B, len=8, diag=True, sig=[
            _r('cp_leistung', 'Leistungsgrenze vom Bedienteil', 32, 8),
            _r('cp_luefter', 'Lüfterstufe vom Bedienteil', 40, 8),
            _t('geblaese_soll', 'Gebläse Soll', 48, 16, 1, 0, 'U/min'),
        ]),
    ],
)

# --------------------------------------------------------------- AquaGo (Warmwasser, TIN)
AQUAGO = dict(
    name='AquaGo',
    gen='tin',
    frames=[
        dict(id=0x14, len=8, diag=False, sig=[
            _temp_neu('wasser_soll', 'Wasser Soll', 32, 16),
        ]),
        dict(id=0x1A, len=8, diag=False, sig=[
            _b('pumpe', 'Pumpe', 0),
            _r('entkalken_zustand', 'Entkalken Zustand', 1, 6),
            _r('betriebsart', 'Betriebsart', 8, 4),
            _b('wasserheizung', 'Wasserheizung aktiv', 12),
            _b('frostschutz', 'Frostschutz', 13),
            _b('fehleranzeige', 'Fehleranzeige', 15),
            _t('entkalken_rest', 'Bis zum Entkalken', 32, 8, 1, 0, '%'),
        ]),
        dict(id=0x39, len=8, diag=True, sig=[
            _temp_neu('wasser_aus', 'Wasser Auslauf', 0, 16),
            _temp_neu('wasser_aus_soll', 'Wasser Auslauf Soll', 16, 16),
            _temp_neu('wasser_ein', 'Wasser Zulauf', 32, 16),
            _temp_neu('wasser_zirkulation', 'Wasser Zirkulation', 48, 16),
        ]),
        dict(id=0x3A, len=8, diag=True, sig=[
            _t('durchfluss', 'Durchfluss', 0, 16, 0.1, 0, 'l/min'),
            _r('hauptschalter', 'Hauptschalter (0 aus, 1 Eco, 2 Comfort)', 16, 2),
            _b('ueberhitzung_wasser', 'Überhitzungsschalter Wasser offen', 18),
            _b('ueberhitzung_abgas', 'Überhitzungsschalter Abgas offen', 19),
            _b('druckschalter', 'Druckschalter Abgasgebläse', 20),
            _b('zuendung', 'Zündung', 21),
            _b('absperrventil', 'Gas-Absperrventil', 22),
            _b('flamme', 'Flamme erkannt', 23),
            _b('pumpe_ueberstrom', 'Pumpe Überstrom', 24),
            _b('geblaese_ueberstrom', 'Abgasgebläse Überstrom', 25),
            _r('brenner_zustand', 'Brenner Zustand', 26, 2),
            _t('bordspannung', 'Bordspannung', 32, 8, 0.1, 0, 'V'),
        ]),
        dict(id=0x3B, len=8, diag=True, sig=[
            _t('gasventil_pwm', 'Gasventil Ansteuerung', 0, 16, 0.1, 0, '%'),
            _t('heizleistung', 'Heizleistung', 16, 16, 1, 0, 'W'),
            _f('systemfehler', 'Systemfehler', 32, 8),
            _r('testmodus', 'Testmodus', 40, 8),
        ]),
    ],
)

# --------------------------------------------------------------- Klimaanlagen (Adresse 0x02)
_KLIMA_INFO = [
    _temp_neu('raum_ist', 'Raum Ist', 0, 16),
    _temp_neu('raum_soll', 'Raum Soll', 16, 16),
    _r('luefter_innen', 'Lüfter innen', 32, 4),
    _r('luefter_aussen', 'Lüfter außen', 36, 4),
    _r('klima_modus', 'Betriebsart', 40, 4),
    _b('handbetrieb', 'Handbetrieb', 44),
    _b('fehleranzeige', 'Fehleranzeige', 45),
    _b('kompressor', 'Kompressor', 46),
    _t('licht', 'Licht', 48, 8, 1, 0, '%'),
]

AVENTA_K2 = dict(
    name='Klimaanlage Aventa (K2)',
    gen='tin',
    frames=[
        dict(id=0x17, len=8, diag=False, sig=_KLIMA_INFO + [
            _t('klima_leistung', 'Leistung', 56, 8, 100, 0, 'W'),
        ]),
        dict(id=0x35, len=8, diag=True, sig=[
            _r('kompressor_soll', 'Kompressor Soll', 8, 4),
            _r('kompressor_ist', 'Kompressor Ist', 12, 4),
            _r('ventil_soll', 'Ventil Soll', 16, 4),
            _r('ventil_ist', 'Ventil Ist', 20, 4),
            _f('fehler_a', 'Fehler A', 56, 8),
        ]),
        dict(id=0x37, len=8, diag=True, sig=[
            _t('fb_timer', 'Fernbedienung Timer', 0, 16, 10, 0, 's'),
            _r('fb_modus', 'Fernbedienung Betriebsart', 16, 3),
            _r('fb_luefter', 'Fernbedienung Lüfter', 19, 3),
            _r('fb_licht', 'Fernbedienung Licht', 22, 2),
            _t('fb_temp', 'Fernbedienung Temperatur', 24, 8, 1, 0, '°C'),
            _r('fb_timer_art', 'Fernbedienung Timer-Art', 32, 8),
        ]),
        dict(id=0x3A, len=8, diag=True, sig=[
            _temp_neu('temp_ice_ein', 'Temperatur Fühler ICE-IN', 0, 16),
            _temp_neu('temp_ice_aus', 'Temperatur Fühler ICE-OUT', 16, 16),
            _r('relais', 'Relais', 32, 8),
            _r('u12v_netz', '12 V Netzteil (roh)', 40, 8),
            _r('fehler_detail', 'Fehler Detail', 48, 8),
            _r('u12v_ext', '12 V extern (roh)', 56, 8),
        ]),
    ],
)

AVENTA_K1K3 = dict(
    name='Klimaanlage (K1/K3)',
    gen='tin2018',
    frames=[
        dict(id=0x17, len=8, diag=False, sig=_KLIMA_INFO + [
            _r('temp_vorgabe_wahl', 'Temperaturvorgabe von', 56, 3),
            _b('einschalt_sync', 'Einschalten gekoppelt', 59),
            _r('zone', 'Zone', 60, 3),
        ]),
        dict(id=0x35, len=8, diag=True, sig=[
            _r('diag_luefter_innen', 'Lüfterstufe innen', 0, 3),
            _r('diag_luefter_aussen', 'Lüfterstufe außen', 3, 3),
            _r('kompressor_modus', 'Kompressor Modus', 6, 2),
            _r('kompressor_zustand', 'Kompressor Zustand', 8, 3),
            _r('fb_timer_zustand', 'Fernbedienung Timer-Zustand', 11, 2),
            _r('fb_luefter', 'Fernbedienung Lüfter', 13, 3),
            _r('fb_timer', 'Fernbedienung Timer', 16, 16),
            _r('fb_zaehler', 'Fernbedienung Meldungen', 32, 8),
            _r('fb_modus', 'Fernbedienung Betriebsart', 40, 4),
            _temp_neu('fb_soll', 'Fernbedienung Soll', 44),
            _r('dip_schalter', 'DIP-Schalter', 56, 8),
        ]),
        dict(id=0x36, len=8, diag=True, sig=[
            _f('fehlernummer', 'Fehlernummer', 0, 8),
            _r('fehler_detail', 'Fehler Detail', 8, 16),
            _t('spannung_5v', 'Spannung 5 V', 24, 8, 0.1, 0, 'V'),
            _t('spannung_12v', 'Spannung 12 V', 32, 8, 0.1, 0, 'V'),
            _t('relais_12v', 'Spannung Relais 12 V', 40, 8, 0.1, 0, 'V'),
            _b('ir_taste', 'Taste IR-Empfänger', 56),
            _b('led_rot', 'LED rot', 57),
            _b('led_gruen', 'LED grün', 58),
            _b('led_orange', 'LED orange', 59),
            _r('power_zustand', 'Betriebszustand', 60, 2),
            _b('ventil', 'Ventil', 62),
        ]),
        dict(id=0x37, len=8, diag=True, sig=[
            _temp_neu('temp_ice_ein', 'Temperatur Fühler ICE-IN', 0),
            _temp_neu('temp_ice_aus', 'Temperatur Fühler ICE-OUT', 12),
            _temp_neu('temp_mcu', 'Temperatur Steuerung', 24),
        ]),
        dict(id=0x3A, len=8, diag=True, sig=[
            _r('betriebszeit_hoch', 'Betriebszeit (oberer Teil)', 0, 16),
            _r('betriebszeit_tief', 'Betriebszeit (unterer Teil)', 16, 16),
            _r('dekompression', 'Druckausgleichszeit', 32, 2),
        ]),
    ],
)

PROFILE = {
    'combi_alt_gas':      COMBI_ALT,
    'combi_2018_gas':     COMBI_2018_GAS,
    'combi_2018_diesel':  COMBI_2018_DIESEL,
    'varioheat':          VARIOHEAT,
    'aquago':             AQUAGO,
    'aventa_k2':          AVENTA_K2,
    'aventa_k1k3':        AVENTA_K1K3,
}

# Geräte-ID (Function-ID aus Dienst B2) -> Profil
PROFIL_FUER_FID = {
    0x0301: 'combi_alt_gas',
    0x0340: 'combi_2018_gas',
    0x0320: 'combi_2018_diesel',
    0x0620: 'varioheat',
    0x0903: 'aquago',
    0x0C00: 'aventa_k2',
    0x0C07: 'aventa_k1k3',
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
    'varioheat': [
        (0x05, [0xFB, 0xBA, 0x39, 0x78]),
        (0x09, [0x37, 0x76, 0xF5, 0xB4]),
    ],
    'aquago': [
        (0x03, [0x78, 0x39, 0xBA, 0xFB]),      # neuere Geräte
    ],
    'aventa_k2': [
        (0x05, [0xBA, 0x76, 0xF5, 0x37]),
    ],
    'aventa_k1k3': [
        (0x03, [0xF5, 0x76, 0x37, 0xBA]),
    ],
}

# Zweiter Versuch, wenn nach der Freischaltung kein Diagnose-Frame antwortet (ältere Geräte zählen anders)
FREISCHALTUNG_ALT = {
    'aquago': [
        (0x04, [0x78, 0x39, 0xBA, 0xFB]),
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

# Fehlerspeicher je Gerät.
#   art 'speicher': Speicherprotokoll B9/BA/BC, Abbild fester Größe (type = Speichertyp, ba = Startadresse).
#   art 'log':      Fehler-Log-Dienst (B2 lesen / BE löschen), Einträge einzeln, neuester zuerst.
#                   'ersatz' = Layout älterer Software, falls das Gerät den Log-Dienst nicht kennt.
#   satz = Länge eines Eintrags, satzaufbau = Schlüssel in FEHLER_SATZ (None = nur roh).
_KLIMA_ALT = dict(art='speicher', type=1, ba=0x0000, blocksize=442, usedblocks=1, satz=13, groesse=442,
                  satzaufbau=None)
FEHLERSPEICHER = {
    0x0301: dict(art='speicher', type=2, ba=0x0A00, blocksize=512, usedblocks=4, satz=60, groesse=2048,
                 satzaufbau='combi_alt'),
    0x0310: dict(art='speicher', type=1, ba=0x0010, blocksize=64, usedblocks=7, satz=64, groesse=448,
                 satzaufbau='combi_diesel_alt'),
    0x0340: dict(art='log', satz=128, satzaufbau='combi_2018'),
    0x0320: dict(art='log', satz=128, satzaufbau='combi_diesel_2018'),
    0x0620: dict(art='speicher', type=1, ba=0x0050, blocksize=48, usedblocks=11, satz=48, groesse=528,
                 satzaufbau='varioheat'),
    0x0903: dict(art='speicher', type=1, ba=0x40E0, blocksize=20, usedblocks=33, satz=20, groesse=660,
                 satzaufbau='aquago'),
    0x0C00: dict(art='log', satz=64, satzaufbau='klima', ersatz=_KLIMA_ALT),
    0x0C04: dict(_KLIMA_ALT),
    0x0C06: dict(_KLIMA_ALT),
    0x0C07: dict(art='log', satz=64, satzaufbau='klima', ersatz=_KLIMA_ALT),
}

# Aufbau eines Fehlerspeicher-Eintrags (eigene Namen; nur Position, Typ, Skalierung, Einheit).
#   Feld: (schlüssel, name, byte, typ, faktor, versatz, einheit)  ->  wert = roh * faktor + versatz
#   typ: u8, u16, s16, u32 (Byte-Reihenfolge laut 'endian'), u24be (3 Byte, höchstes zuerst)
#   fehler: ['feld', k] | ['gruppe', byte_gruppe, byte_abschnitt, byte_gruppe2, byte_abschnitt2]
#           (Gruppe * 100 + Abschnitt, ist das 0, dann die zweite Stelle) | ['ersatz', k, code, k2]
_STD = 1 / 3600     # Sekunden -> Stunden
_T32 = 1 / 32       # 1/32 °C
FEHLER_SATZ = {
    'combi_alt': dict(endian='le', fehler=['feld', 'fehler_uc1'], felder=[
        ('fehler_uc1', 'Fehler Brenner (µC1)', 0, 'u8', 1, 0, ''),
        ('fehler_uc2', 'Fehler Brenner (µC2)', 1, 'u8', 1, 0, ''),
        ('fehler_uc3', 'Fehler Steuerteil (µC3)', 2, 'u8', 1, 0, ''),
        ('betriebszeit', 'Betriebszeit', 14, 'u32', _STD, 0, 'h'),
        ('brennerstarts', 'Brennerstarts', 18, 'u16', 1, 0, ''),
        ('bordspannung', 'Bordspannung', 21, 'u8', 0.1, 0, 'V'),
        ('raum_soll', 'Raum Soll', 32, 'u16', 0.1, -30, '°C'),
        ('raum_ist', 'Raum Ist', 34, 'u16', 0.1, -30, '°C'),
        ('wasser_soll', 'Wasser Soll', 36, 'u16', 0.1, -30, '°C'),
        ('wasser_ist', 'Wasser Ist', 38, 'u16', 0.1, -30, '°C'),
        ('luft_ist', 'Warmluft', 40, 'u16', 0.1, -30, '°C'),
    ]),
    'combi_diesel_alt': dict(endian='le', fehler=['ersatz', 'fehlercode', 122, 'fehler_brenner'], felder=[
        ('fehlercode', 'Fehlercode', 1, 'u8', 1, 0, ''),
        ('fehler_brenner', 'Fehler Brenner', 38, 'u8', 1, 0, ''),
        ('betriebszeit', 'Betriebszeit', 56, 'u24be', 1 / 60, 0, 'h'),
        ('bordspannung', 'Bordspannung', 2, 'u8', 0.1, 0, 'V'),
        ('brenner_stufe', 'Leistungsstufe Brenner', 4, 'u8', 1, 0, ''),
        ('raum_soll', 'Raum Soll', 8, 'u16', 0.1, 0, '°C'),
        ('raum_ist', 'Raum Ist', 10, 'u16', 0.1, 0, '°C'),
        ('wasser_soll', 'Wasser Soll', 12, 'u16', 0.1, 0, '°C'),
        ('wasser_ist', 'Wasser Ist', 14, 'u16', 0.1, 0, '°C'),
        ('luft_ist', 'Warmluft', 16, 'u16', 0.1, 0, '°C'),
    ]),
    'varioheat': dict(endian='le', fehler=['feld', 'fehler'], felder=[
        ('fehler', 'Fehlercode', 1, 'u8', 1, 0, ''),
        ('betriebszeit', 'Betriebszeit', 31, 'u32', _STD, 0, 'h'),
        ('brennerstarts', 'Brennerstarts', 35, 'u16', 1, 0, ''),
        ('bordspannung', 'Bordspannung', 20, 'u16', 0.01, 0, 'V'),
        ('raum_soll', 'Raum Soll', 2, 's16', 0.1, 0, '°C'),
        ('raum_ist', 'Raum Ist', 4, 's16', 0.1, 0, '°C'),
        ('temp_raumfuehler', 'Raumfühler', 6, 's16', 0.1, 0, '°C'),
        ('temp_luftfuehler', 'Luftfühler', 8, 's16', 0.1, 0, '°C'),
        ('temp_fuehler3', 'Fühler 3', 10, 's16', 0.1, 0, '°C'),
        ('geblaese_ist', 'Gebläse Ist', 14, 'u16', 1, 0, '1/min'),
    ]),
    'aquago': dict(endian='be', fehler=['feld', 'fehler'], felder=[
        ('betriebszeit', 'Betriebszeit', 0, 'u32', _STD, 0, 'h'),
        ('fehler', 'Fehlercode', 4, 'u8', 1, 0, ''),
        ('heizleistung_pz', 'Heizleistung', 5, 'u8', 100 / 255, 0, '%'),
        ('durchfluss_roh', 'Durchfluss (roh)', 7, 'u8', 1, 0, ''),
        ('wasser_aus', 'Wasser Auslauf', 8, 'u16', 0.1, 0, '°C'),
        ('wasser_ein', 'Wasser Einlauf', 10, 'u16', 0.1, 0, '°C'),
        ('wasser_zirk', 'Zirkulation', 12, 'u16', 0.1, 0, '°C'),
        ('bordspannung', 'Bordspannung', 14, 'u16', 0.1, 0, 'V'),
        ('luefter_strom_roh', 'Lüfterstrom (roh)', 16, 'u16', 1, 0, ''),
        ('pumpe_strom_roh', 'Pumpenstrom (roh)', 18, 'u16', 1, 0, ''),
    ]),
    'combi_2018': dict(endian='le', fehler=['gruppe', 8, 9, 12, 13], felder=[
        ('satznummer', 'Eintrag Nr.', 0, 'u32', 1, 0, ''),
        ('betriebszeit', 'Betriebszeit', 16, 'u32', _STD, 0, 'h'),
        ('brennerstarts', 'Brennerstarts', 80, 'u32', 1, 0, ''),
        ('bordspannung', 'Bordspannung', 88, 'u16', 0.001, 0, 'V'),
        ('raum_soll', 'Raum Soll', 102, 's16', _T32, 0, '°C'),
        ('raum_ist', 'Raum Ist', 90, 's16', _T32, 0, '°C'),
        ('wasser_soll', 'Wasser Soll', 100, 's16', _T32, 0, '°C'),
        ('wasser_ist', 'Wasser Ist', 96, 's16', _T32, 0, '°C'),
        ('luft_ist', 'Warmluft', 92, 's16', _T32, 0, '°C'),
        ('temp_verbrennung', 'Verbrennung', 94, 's16', 0.1, 0, '°C'),
        ('temp_elektronik', 'Elektronik', 98, 's16', _T32, 0, '°C'),
        ('brennluft_ist', 'Brennluftgebläse Ist', 66, 'u16', 1, 0, '1/min'),
    ]),
    'combi_diesel_2018': dict(endian='le', fehler=['gruppe', 8, 9, 12, 13], felder=[
        ('satznummer', 'Eintrag Nr.', 0, 'u32', 1, 0, ''),
        ('betriebszeit', 'Betriebszeit', 16, 'u32', _STD, 0, 'h'),
        ('bordspannung', 'Bordspannung', 88, 'u16', 0.001, 0, 'V'),
        ('raum_soll', 'Raum Soll', 102, 's16', _T32, 0, '°C'),
        ('raum_ist', 'Raum Ist', 90, 's16', _T32, 0, '°C'),
        ('wasser_soll', 'Wasser Soll', 100, 's16', _T32, 0, '°C'),
        ('wasser_ist', 'Wasser Ist', 96, 's16', _T32, 0, '°C'),
        ('luft_ist', 'Warmluft', 92, 's16', _T32, 0, '°C'),
        ('temp_verbrennung', 'Verbrennung', 94, 's16', 0.1, 0, '°C'),
        ('temp_flamme', 'Flammenfühler', 44, 'u16', 0.1, 0, '°C'),
        ('temp_elektronik', 'Elektronik', 98, 's16', _T32, 0, '°C'),
        ('brennluft_ist', 'Brennluftgebläse Ist', 66, 'u16', 1, 0, '1/min'),
    ]),
    'klima': dict(endian='le', fehler=['feld', 'fehler'], felder=[
        ('satznummer', 'Eintrag Nr.', 0, 'u32', 1, 0, ''),
        ('fehler', 'Fehlercode', 4, 'u16', 1, 0, ''),
        ('fehler_detail', 'Fehlerdetail', 6, 'u16', 1, 0, ''),
        ('betriebszeit', 'Betriebszeit', 8, 'u32', _STD, 0, 'h'),
        ('versorgung_5v', 'Versorgung 5 V', 12, 'u32', 0.001, 0, 'V'),
        ('versorgung_12v', 'Versorgung 12 V', 16, 'u32', 0.001, 0, 'V'),
        ('raum_soll', 'Raum Soll', 20, 'u16', 0.1, -273.15, '°C'),
        ('raum_ist', 'Raum Ist', 22, 'u16', 0.1, -273.15, '°C'),
        ('temp_vereisung', 'Vereisungsfühler', 24, 'u16', 0.1, -273.15, '°C'),
        ('temp_elektronik', 'Elektronik', 28, 'u16', 0.1, -273.15, '°C'),
        ('klima_modus', 'Betriebsart', 30, 'u8', 1, 0, ''),
        ('luefter_innen', 'Lüfter innen', 31, 'u8', 1, 0, ''),
        ('luefter_aussen', 'Lüfter außen', 32, 'u8', 1, 0, ''),
        ('kompressor', 'Kompressor', 34, 'u8', 1, 0, ''),
    ]),
}

# Englische Anzeigenamen (für die zweisprachige Online-Oberfläche)
NAMEN_EN = {
    # Fehlerspeicher-Einträge
    'betriebszeit': 'Operating time', 'brennerstarts': 'Burner starts', 'brenner_stufe': 'Burner power level',
    'fehler': 'Fault code', 'fehlercode': 'Fault code', 'satznummer': 'Entry no.',
    'heizleistung_pz': 'Heating power', 'durchfluss_roh': 'Flow (raw)', 'wasser_zirk': 'Circulation',
    'luefter_strom_roh': 'Fan current (raw)', 'pumpe_strom_roh': 'Pump current (raw)',
    'temp_elektronik': 'Electronics', 'temp_flamme': 'Flame sensor', 'temp_fuehler3': 'Sensor 3',
    'temp_luftfuehler': 'Air sensor', 'temp_verbrennung': 'Combustion', 'temp_vereisung': 'Icing sensor',
    'versorgung_5v': 'Supply 5 V', 'versorgung_12v': 'Supply 12 V',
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
    # VarioHeat
    'boost_aktiv': 'Boost active', 'boost_verfuegbar': 'Boost available', 'fenster_zu': 'Window switch closed',
    'brenner_aktiv': 'Burner active', 'build': 'Software build', 'motor_ocr': 'Fan drive (register)',
    'warnung_a': 'Warning A', 'fehler_a': 'Fault A', 'fehler_b': 'Fault B', 'fehler_c': 'Fault C',
    'variante_ad': 'Variant input (raw / 4)', 'cp_ad': 'Control panel input (raw / 4)',
    'status_a': 'Status A', 'status_b': 'Status B', 'status_c': 'Status C', 'status_d': 'Status D',
    'delta_t_klasse': 'Temperature difference class', 'blockade': 'Blockage (0 = none)',
    'power_status': 'Operating state', 'weckquelle': 'Woken by (0 switch, 1 bus)',
    'temp_raumfuehler': 'Room sensor temperature', 'temp_luft': 'Air sensor temperature',
    'temp_verbrennungsluft': 'Combustion air temperature', 'geblaese_ist': 'Fan actual',
    'geblaese_soll': 'Fan target', 'leistung_soll': 'Power level target', 'variante': 'Variant',
    'spannung_12v': 'Voltage 12 V', 'cp_leistung': 'Power limit from control panel',
    'cp_luefter': 'Fan level from control panel',
    # AquaGo
    'pumpe': 'Pump', 'entkalken_zustand': 'Descaling state', 'betriebsart': 'Operating mode',
    'entkalken_rest': 'Until descaling', 'wasser_aus': 'Water outlet', 'wasser_aus_soll': 'Water outlet target',
    'wasser_ein': 'Water inlet', 'wasser_zirkulation': 'Water circulation', 'durchfluss': 'Flow rate',
    'hauptschalter': 'Main switch (0 off, 1 eco, 2 comfort)', 'ueberhitzung_wasser': 'Water overheat switch open',
    'ueberhitzung_abgas': 'Exhaust overheat switch open', 'druckschalter': 'Exhaust fan pressure switch',
    'absperrventil': 'Gas shut-off valve', 'pumpe_ueberstrom': 'Pump overcurrent',
    'geblaese_ueberstrom': 'Exhaust fan overcurrent', 'gasventil_pwm': 'Gas valve duty',
    'systemfehler': 'System fault', 'testmodus': 'Test mode',
    # Klimaanlagen
    'luefter_innen': 'Indoor fan', 'luefter_aussen': 'Outdoor fan', 'klima_modus': 'Mode',
    'handbetrieb': 'Manual mode', 'kompressor': 'Compressor', 'licht': 'Light', 'klima_leistung': 'Power',
    'kompressor_soll': 'Compressor target', 'kompressor_ist': 'Compressor actual', 'ventil_soll': 'Valve target',
    'ventil_ist': 'Valve actual', 'fb_timer': 'Remote timer', 'fb_modus': 'Remote mode', 'fb_luefter': 'Remote fan',
    'fb_licht': 'Remote light', 'fb_temp': 'Remote temperature', 'fb_timer_art': 'Remote timer type',
    'fb_timer_zustand': 'Remote timer state', 'fb_zaehler': 'Remote messages', 'fb_soll': 'Remote target',
    'temp_ice_ein': 'Sensor temperature ICE-IN', 'temp_ice_aus': 'Sensor temperature ICE-OUT', 'relais': 'Relays',
    'u12v_netz': '12 V power supply (raw)', 'u12v_ext': '12 V external (raw)', 'fehler_detail': 'Fault detail',
    'temp_vorgabe_wahl': 'Temperature setting from', 'einschalt_sync': 'Switch-on coupled', 'zone': 'Zone',
    'diag_luefter_innen': 'Indoor fan level', 'diag_luefter_aussen': 'Outdoor fan level',
    'kompressor_modus': 'Compressor mode', 'kompressor_zustand': 'Compressor state', 'dip_schalter': 'DIP switch',
    'fehlernummer': 'Fault number', 'spannung_5v': 'Voltage 5 V', 'relais_12v': 'Relay voltage 12 V',
    'ir_taste': 'IR receiver button', 'led_rot': 'LED red', 'led_gruen': 'LED green', 'led_orange': 'LED orange',
    'power_zustand': 'Power state', 'ventil': 'Valve', 'temp_mcu': 'Controller temperature',
    'betriebszeit_hoch': 'Operating time (high part)', 'betriebszeit_tief': 'Operating time (low part)',
    'dekompression': 'Pressure equalisation time',
}

FAMILIEN_EN = {
    'Combi Gas (bis 2018)': 'Combi gas (before 2018)', 'Combi D Diesel (bis 2018)': 'Combi D diesel (before 2018)',
    'Combi D Diesel (ab 2018)': 'Combi D diesel (2018+)', 'Combi Gas (ab 2018)': 'Combi gas (2018+)',
    'Combi (2. Generation)': 'Combi (2nd generation)', 'Klimaanlage (Aventa)': 'Air conditioner (Aventa)',
    'Bedienteil CP plus (CI-BUS)': 'CP plus control panel (CI-BUS)',
    'Klimaanlage Aventa (K2)': 'Air conditioner Aventa (K2)', 'Klimaanlage (K1/K3)': 'Air conditioner (K1/K3)',
}
