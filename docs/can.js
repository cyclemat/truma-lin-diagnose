/* Truma CAN (neue Generation: iNet X / Aventa 2G / RV Core) – Dekoder fürs Online-Tool.
 *
 * Dekoder und Mitlesen sind NUR LESEND (Live-Betrieb nutzt den Silent-Modus des Adapters). Einzige Ausnahme ist die
 * Gerätenachbildung (Teil 7): sie sendet, aber nur nach ausdrücklichem Start in der Oberfläche, und nur ihre eigenen
 * Werte – sie schreibt nichts an andere Geräte.
 * Eigene Umsetzung der Protokollfakten (J1939 + Truma-IPC + CBOR). Keine Truma-Texte in dieser Datei –
 * Klartext zu Fehlercodes nur, wenn der Nutzer selbst eine lokale CSV lädt (bleibt auf dem Rechner).
 *
 * Kette: J1939 29-Bit  ->  J1939-TP (RTS/BAM/DT zusammensetzen)  ->  Truma-IPC (16 B Kopf + Segmentierung)
 *        ->  ControlField deuten (Message-Broker Lesen/Schreiben, Telemetrie/Fehlerspeicher)  ->  Mini-CBOR.
 */
(function (global) {
  'use strict';

  var PGN_TPCM = 0x00EC00, PGN_TPDT = 0x00EB00;
  var PGN_PROPA1 = 0x00EF00, PGN_PROPA2 = 0x01EF00, PGN_DM1 = 0x00FECA;

  var ADR = {0x44: 'Panel/Broker(68)', 0xEA: 'Diag-Tool(234)', 0x4C: 'RV-Core(76)',
             0x67: 'Aventa K15(103)', 0x68: 'Aventa K14(104)', 0xCF: 'Aventa K8(207)',
             0xFE: 'Null(254)', 0xFF: 'Rundruf(255)'};
  function adr(a) { return ADR[a] || ('Adr.' + a); }

  var CF_NAME = {1: 'REGISTRATION', 2: 'DEVICE_DISCOVERY', 3: 'MSG_BROKER', 4: 'FMP', 5: 'ASP', 6: 'FUP', 7: 'TEL'};
  var MB_TYP = {0: 'WERT', 1: 'SCHREIBEN', 2: 'ABONNIEREN', 4: 'SUCHE', 8: 'LESE-ANFRAGE',
                130: 'ABO-ANTWORT', 132: 'SUCHE-ANTWORT'};
  var TEL_TYP = {1: 'TELEMETRIE', 2: 'LOG-HINWEIS', 3: 'TELEMETRIE-INFO'};

  // --------------------------------------------------------------- 1. J1939-Kennung
  function parseId(id) {
    var prio = (id >>> 26) & 0x7, dp = (id >>> 24) & 0x1, pf = (id >>> 16) & 0xFF, ps = (id >>> 8) & 0xFF, sa = id & 0xFF;
    var pgn, da;
    if (pf < 240) { pgn = (dp << 16) | (pf << 8); da = ps; }
    else { pgn = (dp << 16) | (pf << 8) | ps; da = 0xFF; }
    return {prio: prio, pgn: pgn, sa: sa, da: da};
  }

  // --------------------------------------------------------------- 2. J1939-Transportprotokoll
  function TP() { this.s = {}; }
  TP.prototype.feed = function (pgn, sa, da, data) {
    var key = sa + ',' + da, ses;
    if (pgn === PGN_TPCM && data.length >= 8) {
      var ctrl = data[0];
      if (ctrl === 16 || ctrl === 32) {
        var size = data[1] | (data[2] << 8), num = data[3];
        var tpgn = data[5] | (data[6] << 8) | (data[7] << 16);
        this.s[key] = {size: size, num: num, pgn: tpgn, buf: new Uint8Array(num * 7), got: {}, cnt: 0};
      } else if (ctrl === 255) { delete this.s[key]; }
      return null;
    }
    if (pgn === PGN_TPDT && data.length >= 1) {
      ses = this.s[key];
      if (!ses) return null;
      var seq = data[0];
      if (seq >= 1 && seq <= ses.num && !ses.got[seq]) {
        ses.buf.set(data.subarray(1, 8), (seq - 1) * 7);
        ses.got[seq] = 1; ses.cnt++;
        if (ses.cnt >= ses.num) {
          delete this.s[key];
          return {pgn: ses.pgn, sa: sa, da: da, data: ses.buf.subarray(0, ses.size)};
        }
      }
      return null;
    }
    return null;
  };

  // --------------------------------------------------------------- 3./4. Truma-IPC + Segmentierung
  function IPC() { this.acc = {}; }
  IPC.prototype.feed = function (data) {
    if (data.length < 16) return null;
    var dest = data[0] | (data[1] << 8), suid = data[2] | (data[3] << 8);
    var psize = data[4] | (data[5] << 8), cf = data[6], flags = data[7];
    var segnum = data[8] | (data[9] << 8);
    var nlen = Math.max(0, psize - 9);
    var payload = data.subarray(16, 16 + nlen);
    var head = {dest: dest, suid: suid, cf: cf, flags: flags, segnum: segnum};
    if (!(flags & 0x01)) { head.payload = payload; return head; }
    var key = suid + ',' + cf, a = this.acc[key];
    if (!a) { a = this.acc[key] = []; }
    for (var i = 0; i < payload.length; i++) a.push(payload[i]);
    if (flags & 0x02) return null;
    delete this.acc[key];
    head.payload = new Uint8Array(a);
    return head;
  };

  // --------------------------------------------------------------- 6. Mini-CBOR (RFC 8949, Teilmenge)
  function cborAt(b, i) {
    var mt = b[i] >> 5, ai = b[i] & 0x1F, val; i++;
    if (ai < 24) val = ai;
    else if (ai === 24) { val = b[i]; i++; }
    else if (ai === 25) { val = (b[i] << 8) | b[i + 1]; i += 2; }
    else if (ai === 26) { val = ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0; i += 4; }
    else if (ai === 27) { val = (((b[i] << 24 >>> 0) * 0x100000000) + ((b[i + 4] << 24 | b[i + 5] << 16 | b[i + 6] << 8 | b[i + 7]) >>> 0)); i += 8; }
    else if (ai === 31) val = null;
    else throw new Error('ai ' + ai);
    var out, j, k, v, n;
    if (mt === 0) return [val, i];
    if (mt === 1) return [-1 - val, i];
    if (mt === 2 || mt === 3) {
      if (val === null) {
        var parts = [];
        while (b[i] !== 0xFF) { var r = cborAt(b, i); parts.push(r[0]); i = r[1]; }
        i++;
        return [mt === 3 ? parts.join('') : parts.join(','), i];
      }
      var s = b.subarray(i, i + val); i += val;
      if (mt === 3) { try { return [decodeURIComponent(escape(String.fromCharCode.apply(null, s))), i]; } catch (e) { return [String.fromCharCode.apply(null, s), i]; } }
      return [{__bytes: hex(s)}, i];
    }
    if (mt === 4) {
      out = [];
      if (val === null) { while (b[i] !== 0xFF) { k = cborAt(b, i); out.push(k[0]); i = k[1]; } i++; }
      else for (n = 0; n < val; n++) { k = cborAt(b, i); out.push(k[0]); i = k[1]; }
      return [out, i];
    }
    if (mt === 5) {
      out = {};
      if (val === null) { while (b[i] !== 0xFF) { k = cborAt(b, i); v = cborAt(b, k[1]); out[k[0]] = v[0]; i = v[1]; } i++; }
      else for (n = 0; n < val; n++) { k = cborAt(b, i); v = cborAt(b, k[1]); out[k[0]] = v[0]; i = v[1]; }
      return [out, i];
    }
    if (mt === 6) return cborAt(b, i);
    if (mt === 7) {
      if (ai === 20) return [false, i];
      if (ai === 21) return [true, i];
      if (ai === 22 || ai === 23) return [null, i];
      if (ai === 26) { var dv = new DataView(b.buffer, b.byteOffset + i - 4, 4); return [dv.getFloat32(0), i]; }
      if (ai === 27) { var dw = new DataView(b.buffer, b.byteOffset + i - 8, 8); return [dw.getFloat64(0), i]; }
      return ['simple(' + val + ')', i];
    }
    throw new Error('major ' + mt);
  }
  function cborDecode(b) {
    if (!b || !b.length) return null;
    try { return cborAt(b, 0)[0]; } catch (e) { return '<CBOR-Fehler: ' + e.message + '; roh ' + hex(b) + '>'; }
  }

  function hex(a) { var s = ''; for (var i = 0; i < a.length; i++) s += (a[i] < 16 ? '0' : '') + a[i].toString(16); return s; }
  function fmt(o) {
    if (o === null || o === undefined) return '';
    if (typeof o === 'object' && o.__bytes) return "h'" + o.__bytes + "'";
    if (Array.isArray(o)) return '[' + o.map(fmt).join(', ') + ']';
    if (typeof o === 'object') { var p = []; for (var k in o) if (o.hasOwnProperty(k)) p.push(k + ':' + fmt(o[k])); return '{' + p.join(', ') + '}'; }
    if (typeof o === 'number' && o % 1 !== 0) return o.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
    return String(o);
  }

  // --------------------------------------------------------------- 5. Nutzlast deuten
  function deuteMsgbroker(mtyp, cc, obj) {
    var name = MB_TYP[mtyp] || ('Typ' + mtyp);
    var s = 'MSG-BROKER ' + name + '  cc=' + cc, code = null;
    if (obj === null || obj === undefined) return {text: s + '  (ohne Nutzlast)', code: code};
    if ((mtyp === 0 || mtyp === 1) && obj && typeof obj === 'object' && !Array.isArray(obj)) {
      var tn = (obj.tn !== undefined) ? obj.tn : obj[1];
      var v = (obj.v !== undefined) ? obj.v : obj[6];
      var extra = '';
      if (tn !== undefined) extra += '  Thema=' + fmt(tn);
      if (v !== undefined) extra += '  Wert=' + fmt(v);
      return {text: s + (extra || ('  ' + fmt(obj))), code: code};
    }
    return {text: s + '  ' + fmt(obj), code: code};
  }
  function deuteTel(ttyp, cc, obj) {
    var name = (TEL_TYP[ttyp & 0x7F] || ('Typ' + ttyp)) + ((ttyp & 0x80) ? '-ANTWORT' : '');
    var s = 'TELEMETRIE ' + name + '  cc=' + cc, codes = [];
    if (obj === null || obj === undefined) return {text: s + '  (ohne Nutzlast)', code: null};
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      var teile = [], ts = obj[2];
      if (typeof ts === 'number' && ts > 1000000000) teile.push('Zeit=' + new Date(ts * 1000).toLocaleString());
      var el = obj[3];
      if (Array.isArray(el)) {
        for (var i = 0; i < el.length; i++) {
          var fe = el[i];
          if (fe && typeof fe === 'object') {
            var code = fe[11], sev = fe[10], rst = fe[12], det = fe[13];
            if (code !== undefined) codes.push(code);
            var txt = 'Fehler code=' + code;
            if (sev !== undefined) txt += ' sev=' + sev;
            if (rst !== undefined) txt += ' reset=' + rst;
            if (det !== undefined) txt += ' detail=' + fmt(det);
            teile.push(txt);
          }
        }
      }
      if (teile.length) return {text: s + '  ' + teile.join(' | '), code: codes.length ? codes[0] : null, codes: codes};
    }
    return {text: s + '  ' + fmt(obj), code: null};
  }

  // --------------------------------------------------------------- Gesamt-Dekoder
  function Decoder(opt) {
    opt = opt || {};
    this.tp = new TP(); this.ipc = new IPC();
    this.heartbeat = !!opt.heartbeat; this.roh = !!opt.roh;
  }
  Decoder.prototype.feed = function (id, data, ext) {
    // Rückgabe: Array von Zeilen-Objekten {kind, src, dst, text, code?}
    var out = [];
    if (ext === false) return out;
    data = (data instanceof Uint8Array) ? data : new Uint8Array(data);
    var p = parseId(id), pgn = p.pgn, sa = p.sa, da = p.da;
    if (pgn === PGN_DM1) {
      if (this.heartbeat) out.push({kind: 'hb', src: adr(sa), dst: '', text: 'Heartbeat (DM1)'});
      return out;
    }
    if (pgn === PGN_TPCM || pgn === PGN_TPDT) {
      var full = this.tp.feed(pgn, sa, da, data);
      if (!full) return out;
      pgn = full.pgn; sa = full.sa; da = full.da; data = full.data;
    }
    if (this.roh) out.push({kind: 'roh', src: adr(sa), dst: adr(da), text: 'PGN ' + pgn.toString(16).toUpperCase() + '  [' + data.length + ']  ' + hex(data)});
    if (pgn === PGN_PROPA1) {
      var head = this.ipc.feed(data);
      if (!head) return out;
      this._ipc(sa, head, out);
    } else if (pgn === PGN_PROPA2) {
      out.push({kind: 'propa2', src: adr(sa), dst: adr(da), text: 'PROPA2 (TMI/EOL direkt)  [' + data.length + ']  ' + hex(data)});
    }
    return out;
  };
  Decoder.prototype._ipc = function (sa, k, out) {
    var cf = k.cf, cfn = CF_NAME[cf] || ('CF' + cf), pl = k.payload;
    var src = adr(sa), dst = 'uid' + k.dest, r;
    if (pl.length < 2) { out.push({kind: cfn, src: src, dst: dst, text: cfn + ' (leer)'}); return; }
    var b0 = pl[0], b1 = pl[1], rest = pl.subarray(2);
    var obj = rest.length ? cborDecode(rest) : null;
    if (cf === 3) { r = deuteMsgbroker(b0, b1, obj); out.push({kind: 'MSG_BROKER', src: src, dst: dst, text: r.text, code: r.code}); return; }
    if (cf === 7) { r = deuteTel(b0, b1, obj); out.push({kind: 'TEL', src: src, dst: dst, text: r.text, code: r.code, codes: r.codes}); return; }
    if (cf === 1) { var art1 = {1: 'Anfrage', 2: 'Antwort', 3: 'Abmeldung'}[b0] || b0; out.push({kind: 'REG', src: src, dst: dst, text: 'REGISTRIERUNG ' + art1 + '  ' + (obj !== null ? fmt(obj) : '')}); return; }
    if (cf === 2) { var art2 = {1: 'Anfrage', 2: 'Antwort'}[b0] || b0; out.push({kind: 'DISC', src: src, dst: dst, text: 'GERAETE-SUCHE ' + art2 + '  cc=' + b1 + '  ' + (obj !== null ? fmt(obj) : '')}); return; }
    out.push({kind: cfn, src: src, dst: dst, text: cfn + ' Typ=' + b0 + ' cc=' + b1 + '  ' + (obj !== null ? fmt(obj) : hex(rest))});
  };

  // --------------------------------------------------------------- Mitschnitt-Text parsen
  function parseLine(line) {
    var z = line.trim();
    if (!z || z[0] === '#') return null;
    var isHex = function (s) { return /^[0-9a-fA-F]+$/.test(s); };
    if (z.indexOf('#') >= 0) {
      var parts = z.split('#'), left = parts[0].trim().split(/\s+/), idtok = left[left.length - 1];
      if (!isHex(idtok)) return null;
      var rightTok = parts[1].trim().split(/[\s,]+/)[0];
      var data = [];
      for (var q = 0; q + 1 < rightTok.length; q += 2) data.push(parseInt(rightTok.substr(q, 2), 16));
      return {id: parseInt(idtok, 16), data: new Uint8Array(data), ext: idtok.length > 3};
    }
    var tok = z.replace(/\[|\]/g, ' ').split(/\s+/);
    for (var j = 0; j < tok.length; j++) {
      var tl = tok[j];
      if ((tl.length === 3 || tl.length === 8) && isHex(tl)) {
        var bytes = [], started = false;
        for (var m = j + 1; m < tok.length; m++) {
          var t = tok[m];
          if (t.length === 2 && isHex(t)) { bytes.push(parseInt(t, 16)); started = true; }
          else if (started) break;
        }
        return {id: parseInt(tl, 16), data: new Uint8Array(bytes), ext: tl.length === 8};
      }
    }
    return null;
  }

  function decodeLog(text, opt) {
    var dec = new Decoder(opt), lines = text.split(/\r?\n/), res = [];
    for (var i = 0; i < lines.length; i++) {
      var fr = parseLine(lines[i]);
      if (!fr) continue;
      var rows = dec.feed(fr.id, fr.data, fr.ext);
      for (var r = 0; r < rows.length; r++) res.push(rows[r]);
    }
    return res;
  }

  // --------------------------------------------------------------- Live: Waveshare USB-CAN-A (nur mitlesen / Silent)
  var BITRATE_CODE = {1000000: 0x01, 800000: 0x02, 500000: 0x03, 400000: 0x04, 250000: 0x05,
                      200000: 0x06, 125000: 0x07, 100000: 0x08, 50000: 0x09, 20000: 0x0A, 10000: 0x0B, 5000: 0x0C};

  function SerialCan() { this.port = null; this.reader = null; this.writer = null; this.stop = false; }
  // send = false: Silent-Modus (Adapter bestätigt nichts und sendet nie). send = true: Normalbetrieb, nur für die
  // Gerätenachbildung.
  SerialCan.prototype.open = function (bitrate, send) {
    var self = this;
    return navigator.serial.requestPort().then(function (port) {
      self.port = port;
      return port.open({baudRate: 2000000});
    }).then(function () {
      var mode = send ? 0x00 : 0x02;   // 0 normal, 1 Schleife, 2 still (silent), 3 Schleife + still
      var m = [0xAA, 0x55, 0x12, BITRATE_CODE[bitrate] || 0x05, 0x02, 0, 0, 0, 0, 0, 0, 0, 0, mode, 0x01, 0, 0, 0, 0];
      var crc = 0; for (var i = 2; i < m.length; i++) crc = (crc + m[i]) & 0xFF;
      m.push(crc);
      var w = self.port.writable.getWriter();
      return w.write(new Uint8Array(m)).then(function () {
        if (send) self.writer = w; else w.releaseLock();
      });
    });
  };
  // Liest den Serienstrom, ruft onFrame({id,data,ext}) je CAN-Rahmen. Rahmen: AA <typ> <id LE 2/4> <daten…> 55
  SerialCan.prototype.listen = function (onFrame, onErr) {
    var self = this, buf = [];
    self.reader = self.port.readable.getReader();
    function pump() {
      self.reader.read().then(function (r) {
        if (r.done || self.stop) return;
        for (var i = 0; i < r.value.length; i++) buf.push(r.value[i]);
        var fr;
        while ((fr = takeFrame(buf)) !== null) { if (fr) onFrame(fr); }
        pump();
      }).catch(function (e) { if (onErr) onErr(e); });
    }
    pump();
  };
  function takeFrame(buf) {
    while (buf.length && buf[0] !== 0xAA) buf.shift();
    if (buf.length < 2) return null;
    var typ = buf[1];
    if ((typ & 0xC0) !== 0xC0) { buf.shift(); return false; }   // kein Datenrahmen – verwerfen, weitersuchen
    var ext = !!(typ & 0x20), dlc = typ & 0x0F, idlen = ext ? 4 : 2;
    var total = 2 + idlen + dlc + 1;                            // AA typ id… daten… 55
    if (buf.length < total) return null;
    if (buf[total - 1] !== 0x55) { buf.shift(); return false; }
    var id = 0; for (var i = 0; i < idlen; i++) id |= buf[2 + i] << (8 * i);
    var data = new Uint8Array(dlc);
    for (var d = 0; d < dlc; d++) data[d] = buf[2 + idlen + d];
    buf.splice(0, total);
    return {id: id >>> 0, data: data, ext: ext};
  }
  SerialCan.prototype.close = function () {
    this.stop = true;
    var self = this;
    var p = Promise.resolve();
    if (this.writer) { try { this.writer.releaseLock(); } catch (e) {} this.writer = null; }
    if (this.reader) { try { this.reader.cancel(); } catch (e) {} try { this.reader.releaseLock(); } catch (e) {} }
    if (this.port) p = this.port.close().catch(function () {});
    return p;
  };

  // Senden (nur für die Gerätenachbildung): Rahmen AA <typ> <id LE 4> <daten…> 55
  SerialCan.prototype.write = function (fr) {
    if (!this.writer || this.stop) return Promise.resolve(false);
    var n = fr.data.length, b = [0xAA, 0xC0 | 0x20 | (n & 0x0F)];
    for (var i = 0; i < 4; i++) b.push((fr.id >>> (8 * i)) & 0xFF);
    for (var d = 0; d < n; d++) b.push(fr.data[d]);
    b.push(0x55);
    return this.writer.write(new Uint8Array(b)).then(function () { return true; }, function () { return false; });
  };

  // --------------------------------------------------------------- 7. Gerät nachbilden (SENDET – nur nach ausdrücklichem Start)
  // Das Werkzeug meldet sich als eigenes CAN-Gerät beim iNet-X-Broker (Panel, J1939-Adresse 68) an, stellt eigene
  // Themen/Parameter vor und meldet deren Werte. So lässt sich prüfen, ob ein Display fremde Geräte anzeigt und wie es
  // Rohwerte umrechnet. Es schreibt nichts an andere Geräte. Eigene Umsetzung der Protokollfakten, nicht am echten Bus
  // bestätigt.
  var PGN_CLAIM = 0x00EE00, PGN_REQ = 0x00EA00, BROKER_SA = 68;
  var TP_RTS = 0x10, TP_CTS = 0x11, TP_EOMA = 0x13, TP_BAM = 0x20, TP_ABORT = 0xFF;
  var C_REG = 1, C_MBP = 3, C_FUP = 6;
  var MB_INFO = 0, MB_WRITE = 1, MB_PDISC = 4, MB_READ = 8, MB_PDISC_RESP = 0x84;
  var CBOR_MAX = 238, IPC_MAX = 1785;
  var HB_MS = 1000, BROKER_LOST_MS = 3000, REG_WAIT_MS = 500, CLAIM_WAIT_MS = 250, T3_MS = 1250, T4_MS = 1050;
  // Vorgabe-Grenzen je Zahlentyp (bei Zahlentypen sind min/max Pflicht)
  var TYPE_RANGE = {10: [-32768, 32767], 11: [0, 65535], 12: [-2147483648, 2147483647], 13: [0, 65535],
                    14: [-32768, 32767], 15: [0, 100], 17: [0, 65535], 18: [0, 4294967295], 21: [0, 65535],
                    23: [0, 65535], 24: [0, 65535], 25: [0, 65535]};

  function j1939Id(pgn, prio, sa, da) {
    var pf = (pgn >> 8) & 0xFF, dp = (pgn >> 16) & 1, ps = pf < 240 ? da : (pgn & 0xFF);
    return (((prio & 7) << 26) | (dp << 24) | (pf << 16) | (ps << 8) | (sa & 0xFF)) >>> 0;
  }
  function utf8(s) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s);
    var r = unescape(encodeURIComponent(s)), o = [];
    for (var i = 0; i < r.length; i++) o.push(r.charCodeAt(i));
    return o;
  }
  function cbHead(o, maj, v) {
    maj <<= 5;
    if (v < 24) o.push(maj | v);
    else if (v < 0x100) o.push(maj | 24, v);
    else if (v < 0x10000) o.push(maj | 25, v >> 8, v & 0xFF);
    else if (v <= 0xFFFFFFFF) o.push(maj | 26, (v >>> 24) & 0xFF, (v >>> 16) & 0xFF, (v >>> 8) & 0xFF, v & 0xFF);
    else {
      var hi = Math.floor(v / 0x100000000), lo = v >>> 0;
      o.push(maj | 27, (hi >>> 24) & 0xFF, (hi >>> 16) & 0xFF, (hi >>> 8) & 0xFF, hi & 0xFF,
             (lo >>> 24) & 0xFF, (lo >>> 16) & 0xFF, (lo >>> 8) & 0xFF, lo & 0xFF);
    }
  }
  function cborEncode(x, o) {
    o = o || [];
    var i, k;
    if (x === true) o.push(0xF5);
    else if (x === false) o.push(0xF4);
    else if (x === null || x === undefined) o.push(0xF6);
    else if (typeof x === 'number') {
      if (Math.floor(x) === x && Math.abs(x) <= 9007199254740991) { if (x >= 0) cbHead(o, 0, x); else cbHead(o, 1, -1 - x); }
      else { var dv = new DataView(new ArrayBuffer(8)); dv.setFloat64(0, x); o.push(0xFB); for (i = 0; i < 8; i++) o.push(dv.getUint8(i)); }
    } else if (typeof x === 'string') { var u = utf8(x); cbHead(o, 3, u.length); for (i = 0; i < u.length; i++) o.push(u[i]); }
    else if (Array.isArray(x)) { cbHead(o, 4, x.length); for (i = 0; i < x.length; i++) cborEncode(x[i], o); }
    else if (typeof x === 'object') { k = Object.keys(x); cbHead(o, 5, k.length); for (i = 0; i < k.length; i++) { cborEncode(k[i], o); cborEncode(x[k[i]], o); } }
    return o;
  }
  // IPC-Rahmen: [0-1] Ziel, [2-3] Quelle, [4-5] Länge-7, [6] Steuerfeld, [8-9] Nachrichtenindex, [16] Typ, [17] cc, [18…] CBOR
  function ipcFrame(dest, ctrl, sub, cc, cbor, src, idx) {
    var n = 18 + (cbor ? cbor.length : 0), f = new Uint8Array(n), ps = n - 7;
    f[0] = dest & 0xFF; f[1] = (dest >> 8) & 0xFF; f[2] = src & 0xFF; f[3] = (src >> 8) & 0xFF;
    f[4] = ps & 0xFF; f[5] = (ps >> 8) & 0xFF; f[6] = ctrl;
    if (idx) { f[8] = idx & 0xFF; f[9] = (idx >> 8) & 0xFF; }
    f[16] = sub; f[17] = cc & 0xFF;
    if (cbor) f.set(cbor, 18);
    return f;
  }

  // Geräte-Beschreibung prüfen. Form:
  //   {"name": "…", "supplier": "…", "devType": 6,
  //    "topics": {"L2Bat": {"Voltage": {"type": 11, "v": 1330, "perm": 0, "min": 0, "max": 2000}, …}, …}}
  // Werte sind ROHWERTE (ganze Zahlen); Typ 4 = Text, Typ 209 = Schalter {v, c} (v als 0/1).
  function checkDef(d) {
    if (!d || typeof d !== 'object' || !d.topics || typeof d.topics !== 'object') throw new Error('"topics" fehlt / missing');
    var tn, pn, n = 0;
    for (tn in d.topics) {
      if (!d.topics.hasOwnProperty(tn)) continue;
      if (tn === 'Identify') throw new Error('"Identify" wird automatisch gebildet / is built automatically');
      if (tn.length > 20) throw new Error('Thema zu lang / topic too long: ' + tn);
      var ps = d.topics[tn];
      for (pn in ps) {
        if (!ps.hasOwnProperty(pn)) continue;
        var p = ps[pn];
        if (pn.length > 30) throw new Error('Parameter zu lang / parameter too long: ' + pn);
        if (!p || typeof p.type !== 'number') throw new Error(tn + '.' + pn + ': "type" fehlt / missing');
        if (p.type !== 4 && typeof p.v !== 'number') throw new Error(tn + '.' + pn + ': "v" muss eine Zahl sein / must be a number');
        n++;
      }
    }
    if (!n) throw new Error('keine Parameter / no parameters');
    return d;
  }
  function wireValue(p) {
    if (p.type === 4) return String(p.v == null ? '' : p.v);
    if (p.type === 209) return {v: !!p.v, c: true};
    return Math.round(p.v);
  }
  function paramObj(tn, pn, p) {
    var o = {tn: tn, pn: pn, type: p.type};
    var perm = p.perm === undefined ? 0 : p.perm;
    if (perm !== 2) o.perm = perm;               // fehlendes "perm" bedeutet lesen+schreiben
    if (p.desc) o.desc = String(p.desc);
    o.avail = p.avail === 0 ? 0 : 1;
    o.v = wireValue(p);
    if (p.enum) o.enum = p.enum;
    var r = TYPE_RANGE[p.type];
    if (p.min !== undefined) o.min = p.min; else if (r) o.min = r[0];
    if (p.max !== undefined) o.max = p.max; else if (r) o.max = r[1];
    return o;
  }

  // opt: {send(frame) -> Promise|void, emit(key, info), def, sa, ident (21 Bit), now()}
  function Geraet(opt) {
    this.sendFn = opt.send;
    this.emit = opt.emit || function () {};
    this.now = opt.now || function () { return Date.now(); };
    this.def = checkDef(opt.def);
    this.sa = (opt.sa >= 128 && opt.sa <= 247) ? opt.sa : 200;
    var id = (opt.ident >>> 0) & 0x1FFFFF;
    // NAME: frei adressierbar (Bit 63), Industriegruppe/Funktion/Hersteller 0, Kennung 21 Bit – niederwertig zuerst
    this.nameBytes = [id & 0xFF, (id >> 8) & 0xFF, (id >> 16) & 0x1F, 0, 0, 0, 0, 0x80];
    this.running = false;
    this._reset(true);
  }
  Geraet.prototype._reset = function (full) {
    this.registered = false; this.myAddr = 0xFFFF; this.regWait = false; this.regBusy = false;
    this.txq = []; this.txs = null; this.rx = {};
    if (full) {
      this.pv = [65535, 65535]; this.incompatible = false; this.claimed = false; this.saOk = false;
      this.claimedBy = {}; this.brokerSeq = 0; this.regSeq = 0; this.brokerLast = 0; this.hbT = 0;
      this.stats = {tx: 0, rx: 0, txErr: 0};
    }
  };
  Geraet.prototype.start = function () { this.running = true; this._reset(true); this.emit('start', {sa: this.sa}); };
  // Stopp wirkt sofort: danach geht kein einziger Rahmen mehr hinaus.
  Geraet.prototype.stop = function () { this.running = false; this.txq = []; this.txs = null; this.emit('stop', {}); };

  Geraet.prototype._tx = function (pgn, prio, da, data) {
    if (!this.running) return;
    var fr = {id: j1939Id(pgn, prio, this.sa, da), data: data instanceof Uint8Array ? data : new Uint8Array(data), ext: true};
    this.stats.tx++;
    var self = this, r;
    try { r = this.sendFn(fr); } catch (e) { self.stats.txErr++; }
    if (r && r.then) r.then(function (ok) { if (ok === false) self.stats.txErr++; });
  };
  Geraet.prototype._tpcm = function (da, b) { this._tx(PGN_TPCM, 7, da, [b[0], b[1], b[2], b[3], b[4], 0x00, 0xEF, 0x00]); };
  Geraet.prototype._claim = function () { this._tx(PGN_CLAIM, 6, 0xFF, this.nameBytes); };
  Geraet.prototype._hb = function () { this._tx(PGN_DM1, 6, 0xFF, [0, 0, 0, 0, 0, 0, 0, 0]); };
  function nameLess(a, b) {   // true, wenn NAME a Vorrang hat (kleiner ist)
    for (var i = 7; i >= 0; i--) { if (a[i] !== b[i]) return a[i] < b[i]; }
    return false;
  }
  Geraet.prototype._nextSa = function () {
    var a = this.sa;
    for (var i = 0; i < 120; i++) {
      a = (a >= 247 || a < 128) ? 128 : a + 1;
      if (a !== BROKER_SA && !this.claimedBy[a]) { this.sa = a; this.claimed = false; return; }
    }
    this.emit('noSa', {}); this.stop();
  };

  // ---- ausgehende Telegramme (RTS/CTS an den Broker, eins nach dem anderen)
  Geraet.prototype._queue = function (ipc, done) {
    if (!this.running) return;
    if (ipc.length > IPC_MAX) { this.emit('tooBig', {n: ipc.length}); return; }
    if (this.txq.length >= 64) { this.emit('queueFull', {}); return; }
    this.txq.push({da: BROKER_SA, d: ipc, done: done});
  };
  Geraet.prototype._txStep = function (now) {
    var s = this.txs;
    if (s) {
      if (now - s.t > s.wait) { this._tpcm(s.da, [TP_ABORT, 3, 0xFF, 0xFF, 0xFF]); this._txEnd(false, 'timeout'); }
      return;
    }
    if (!this.txq.length) return;
    var m = this.txq.shift(), size = m.d.length, npkt = Math.ceil(size / 7);
    this.txs = {da: m.da, d: m.d, npkt: npkt, t: now, wait: T3_MS, done: m.done};
    this._tpcm(m.da, [TP_RTS, size & 0xFF, size >> 8, npkt, 0xFF]);
  };
  Geraet.prototype._txEnd = function (ok, why) {
    var s = this.txs; this.txs = null;
    if (!ok) this.emit('txFail', {why: why});
    if (s && s.done) s.done(ok);
  };
  Geraet.prototype._onCts = function (num, next) {
    var s = this.txs, now = this.now();
    if (num === 0) { s.t = now; s.wait = T4_MS; return; }
    for (var k = 0; k < num; k++) {
      var seq = next + k;
      if (seq < 1 || seq > s.npkt) break;
      var d = [seq];
      for (var i = 0; i < 7; i++) { var off = (seq - 1) * 7 + i; d.push(off < s.d.length ? s.d[off] : 0xFF); }
      this._tx(PGN_TPDT, 7, s.da, d);
    }
    s.t = now; s.wait = T3_MS;
  };

  // ---- Empfang
  Geraet.prototype.feed = function (fr) {
    if (!this.running || fr.ext === false || !fr.data) return;
    var data = fr.data instanceof Uint8Array ? fr.data : new Uint8Array(fr.data);
    var p = parseId(fr.id >>> 0), pgn = p.pgn, sa = p.sa, da = p.da, me = this.sa, now = this.now();
    this.stats.rx++;
    if (pgn === PGN_DM1) {
      if (sa === BROKER_SA) { this.brokerSeq++; this.brokerLast = now; }
      return;
    }
    if (pgn === PGN_CLAIM && data.length >= 8) {
      this.claimedBy[sa] = true;
      if (sa === me) {
        var their = Array.prototype.slice.call(data, 0, 8), same = true;
        for (var i = 0; i < 8; i++) if (their[i] !== this.nameBytes[i]) same = false;
        if (!same) {
          if (nameLess(their, this.nameBytes)) { this.emit('saLost', {sa: me}); this._reset(false); this._nextSa(); }
          else this._claim();
        }
      }
      return;
    }
    if (pgn === PGN_REQ && data.length >= 3 && (da === me || da === 0xFF)) {
      if ((data[0] | (data[1] << 8) | (data[2] << 16)) === PGN_CLAIM) this._claim();
      return;
    }
    if (pgn === PGN_TPCM && data.length >= 8) {
      var ctrl = data[0], tpgn = data[5] | (data[6] << 8) | (data[7] << 16);
      if (tpgn !== PGN_PROPA1) return;
      if (da === me && this.txs && sa === this.txs.da) {
        if (ctrl === TP_CTS) { this._onCts(data[1], data[2]); return; }
        if (ctrl === TP_EOMA) { this._txEnd(true); return; }
        if (ctrl === TP_ABORT) { this._txEnd(false, 'abort ' + data[1]); return; }
      }
      if (ctrl === TP_RTS && da === me) {
        var size = data[1] | (data[2] << 8);
        if (!size || size > IPC_MAX) { this._tpcm(sa, [TP_ABORT, 3, 0xFF, 0xFF, 0xFF]); return; }
        var s = this.rx[sa + ',' + me] = {size: size, npkt: data[3], maxper: data[4], buf: new Uint8Array(data[3] * 7), got: 0, granted: 0, toUs: true};
        this._grant(sa, s, 1);
      } else if (ctrl === TP_BAM && da === 0xFF) {
        var sz = data[1] | (data[2] << 8);
        if (sz && sz <= IPC_MAX) this.rx[sa + ',255'] = {size: sz, npkt: data[3], buf: new Uint8Array(data[3] * 7), got: 0, toUs: false};
      } else if (ctrl === TP_ABORT) { delete this.rx[sa + ',' + da]; }
      return;
    }
    if (pgn === PGN_TPDT && data.length >= 1) {
      var key = sa + ',' + da, r = this.rx[key];
      if (!r) return;
      var seq = data[0];
      if (seq < 1 || seq > r.npkt) return;
      r.buf.set(data.subarray(1, 8), (seq - 1) * 7);
      if (seq * 7 > r.got) r.got = Math.min(seq * 7, r.size);
      if (r.got >= r.size) {
        delete this.rx[key];
        if (r.toUs) this._tpcm(sa, [TP_EOMA, r.size & 0xFF, r.size >> 8, r.npkt, 0xFF]);
        this._ipc(r.buf.subarray(0, r.size), sa, da);
      } else if (r.toUs && seq === r.granted && seq < r.npkt) this._grant(sa, r, seq + 1);
    }
  };
  Geraet.prototype._grant = function (sa, s, from) {
    var k = s.npkt - from + 1;
    if (s.maxper !== 0xFF && s.maxper && k > s.maxper) k = s.maxper;
    s.granted = from + k - 1;
    this._tpcm(sa, [TP_CTS, k, from, 0xFF, 0xFF]);
  };

  Geraet.prototype._ipc = function (f, canSa, canDa) {
    var dst = f[0] | (f[1] << 8), src = f[2] | (f[3] << 8), ctrl = f[6], sub = f[16], cc = f[17];
    var obj = f.length > 18 ? cborDecode(f.subarray(18)) : null;
    if (typeof obj === 'string' && obj.indexOf('<CBOR') === 0) obj = null;
    var mine = this.myAddr !== 0xFFFF && dst === this.myAddr;
    if (ctrl === C_REG && sub === 2) {
      if (canSa !== BROKER_SA || !(canDa === this.sa || canDa === 0xFF) || !(this.regWait || this.regBusy) || !obj) return;
      this.regWait = false;
      if (obj.addr !== undefined && obj.err === undefined) {
        this.registered = true; this.myAddr = obj.addr & 0xFFFF;
        if (this.pv[0] === 65535 && Array.isArray(obj.pv)) this.pv = [obj.pv[0], obj.pv[1]];
        this.emit('reg', {addr: this.myAddr, pv: this.pv.join('.'), sim: obj.sim});
      } else if (Array.isArray(obj.pv)) {
        if (obj.pv[0] <= 5) { this.pv = [obj.pv[0], obj.pv[1]]; this.emit('regVer', {pv: this.pv.join('.'), err: obj.err || ''}); }
        else { this.incompatible = true; this.emit('regIncompat', {pv: obj.pv.join('.')}); }
      }
      return;
    }
    if (ctrl === C_REG && sub === 3 && obj && Array.isArray(obj.dereg)) {
      if (this.myAddr !== 0xFFFF && obj.dereg.indexOf(this.myAddr) >= 0) { this._reset(false); this.emit('dereg', {}); }
      return;
    }
    if (ctrl === C_MBP && sub === MB_PDISC && mine) { this.emit('pdisc', {}); this._sendDiscovery(cc); return; }
    if (ctrl === C_MBP && sub === MB_WRITE && mine && obj) { this._onWrite(obj, src); return; }
    if (ctrl === C_MBP && sub === MB_READ && mine && obj) { this._onRead(obj, src, cc); return; }
    if (ctrl === C_FUP && sub === 1 && mine) { this.emit('devInfo', {}); return; }
    if (mine) this.emit('other', {ctrl: ctrl, sub: sub, txt: obj !== null ? fmt(obj) : ''});
  };
  Geraet.prototype._param = function (tn, pn) {
    var t = this.def.topics[tn];
    return (t && t.hasOwnProperty(pn)) ? t[pn] : null;
  };
  Geraet.prototype._onWrite = function (o, src) {
    var p = this._param(o.tn, o.pn), v = o.v;
    if (v && typeof v === 'object' && v.v !== undefined) v = v.v;
    if (!p) { this.emit('writeUnknown', {tn: o.tn, pn: o.pn, src: src}); return; }
    var perm = p.perm === undefined ? 0 : p.perm;
    if (perm === 0) { this.emit('writeRo', {tn: o.tn, pn: o.pn, v: fmt(v), src: src}); return; }
    p.v = p.type === 4 ? String(v) : (v === true ? 1 : v === false ? 0 : Number(v));
    this.emit('write', {tn: o.tn, pn: o.pn, v: fmt(v), src: src});
    this.report(o.tn, o.pn);
  };
  Geraet.prototype._onRead = function (o, src, cc) {
    var p = this._param(o.tn, o.pn);
    if (!p) return;
    this._queue(ipcFrame(src, C_MBP, MB_INFO, cc, cborEncode(paramObj(o.tn, o.pn, p)), this.myAddr));
    this.emit('read', {tn: o.tn, pn: o.pn, src: src});
  };
  // Vorstellung: Thema Identify + eigene Themen, je Nachricht höchstens 238 Byte CBOR, zuletzt {LastMessage: 1}
  Geraet.prototype._topicsForDisc = function () {
    var d = this.def, list = [];
    list.push(['Identify', [
      paramObj('Identify', 'Name', {type: 4, v: d.name || 'SOC test device'}),
      paramObj('Identify', 'IID', {type: 100, v: 8}),
      paramObj('Identify', 'Supplier', {type: 4, v: d.supplier || 'Simple Open Camper'}),
      paramObj('Identify', 'Type', {type: 103, v: d.devType === undefined ? 0 : d.devType})]]);
    for (var tn in d.topics) {
      if (!d.topics.hasOwnProperty(tn)) continue;
      var ps = [];
      for (var pn in d.topics[tn]) if (d.topics[tn].hasOwnProperty(pn)) ps.push(paramObj(tn, pn, d.topics[tn][pn]));
      list.push([tn, ps]);
    }
    return list;
  };
  Geraet.prototype.discoveryMessages = function () {
    var out = [], list = this._topicsForDisc();
    for (var i = 0; i < list.length; i++) {
      var tn = list[i][0], ps = list[i][1], cur = [];
      for (var j = 0; j < ps.length; j++) {
        var trial = cborEncode({avail: 1, topics: [{tn: tn, parameters: cur.concat([ps[j]])}]});
        if (trial.length > CBOR_MAX && cur.length) { out.push({avail: 1, topics: [{tn: tn, parameters: cur}]}); cur = [ps[j]]; }
        else cur.push(ps[j]);
      }
      if (cur.length) out.push({avail: 1, topics: [{tn: tn, parameters: cur}]});
    }
    return out;
  };
  Geraet.prototype._sendDiscovery = function (cc) {
    var msgs = this.discoveryMessages(), self = this, n = msgs.length;
    for (var i = 0; i < n; i++) {
      var cb = cborEncode(msgs[i]);
      if (cb.length > CBOR_MAX) this.emit('bigMsg', {n: cb.length});
      this._queue(ipcFrame(0xFFFF, C_MBP, MB_PDISC_RESP, cc, cb, this.myAddr, i));
    }
    this._queue(ipcFrame(0xFFFF, C_MBP, MB_PDISC_RESP, cc, cborEncode({LastMessage: 1}), this.myAddr, n),
                function (ok) { if (ok) self.emit('discDone', {n: n}); });
  };
  // Wert neu setzen und melden (Wert-Meldung Typ 0 an alle, der Broker verteilt an die Abonnenten)
  Geraet.prototype.setValue = function (tn, pn, v) {
    var p = this._param(tn, pn);
    if (!p) return false;
    p.v = p.type === 4 ? String(v) : Number(v);
    return this.report(tn, pn);
  };
  Geraet.prototype.report = function (tn, pn) {
    var p = this._param(tn, pn);
    if (!p || !this.registered) return false;
    this._queue(ipcFrame(0xFFFF, C_MBP, MB_INFO, 0, cborEncode(paramObj(tn, pn, p)), this.myAddr));
    return true;
  };
  // regelmäßig aufrufen (alle 20–50 ms)
  Geraet.prototype.tick = function () {
    if (!this.running) return;
    var now = this.now(), self = this;
    if (!this.claimed) {
      this._claim(); this.claimed = true; this.claimT = now; this.saOk = false;
      this.emit('claim', {sa: this.sa});
      return;
    }
    if (!this.saOk) {
      if (now - this.claimT < CLAIM_WAIT_MS) return;
      this.saOk = true;
      this.emit('saOk', {sa: this.sa});
    }
    if (now - this.hbT >= HB_MS) { this.hbT = now; this._hb(); }
    this._txStep(now);
    if (this.registered && now - this.brokerLast > BROKER_LOST_MS) {
      this.emit('brokerLost', {}); this._reset(false); this.pv = [65535, 65535]; return;
    }
    if (this.registered || this.incompatible) return;
    if (this.regWait) { if (now - this.regT > REG_WAIT_MS) { this.regWait = false; this.emit('regNoAnswer', {}); } return; }
    if (this.regBusy || !this.brokerSeq || this.brokerSeq === this.regSeq) return;
    this.regSeq = this.brokerSeq;
    this.regBusy = true;
    this._hb(); this.hbT = now;
    this.emit('regSend', {pv: this.pv.join('.')});
    this._queue(ipcFrame(0x0000, C_REG, 1, 0, cborEncode({pv: this.pv}), 0xFFFF), function (ok) {
      self.regBusy = false;
      if (ok && !self.registered) { self.regWait = true; self.regT = self.now(); }
      else if (!ok) self.emit('regNoCts', {});
    });
  };
  Geraet.prototype.status = function () {
    return {sa: this.sa, saOk: this.saOk, registered: this.registered, addr: this.myAddr, pv: this.pv.join('.'),
            broker: this.brokerSeq > 0 && this.now() - this.brokerLast < BROKER_LOST_MS, incompatible: this.incompatible,
            queue: this.txq.length + (this.txs ? 1 : 0), tx: this.stats.tx, rx: this.stats.rx, txErr: this.stats.txErr};
  };

  global.TrumaCan = {
    Decoder: Decoder, decodeLog: decodeLog, parseLine: parseLine, parseId: parseId,
    cborDecode: cborDecode, cborEncode: cborEncode, ipcFrame: ipcFrame, j1939Id: j1939Id,
    SerialCan: SerialCan, Geraet: Geraet, checkDef: checkDef, _fmt: fmt, _hex: hex
  };
})(typeof window !== 'undefined' ? window : globalThis);
