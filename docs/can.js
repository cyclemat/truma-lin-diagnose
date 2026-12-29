/* Truma CAN (neue Generation: iNet X / Aventa 2G / RV Core) – Dekoder fürs Online-Tool.
 *
 * NUR LESEND. Setzt nichts auf den Bus (Live-Betrieb nutzt den Silent-Modus des Adapters).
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

  function SerialCan() { this.port = null; this.reader = null; this.stop = false; }
  SerialCan.prototype.open = function (bitrate) {
    var self = this;
    return navigator.serial.requestPort().then(function (port) {
      self.port = port;
      return port.open({baudRate: 2000000});
    }).then(function () {
      var m = [0xAA, 0x55, 0x12, BITRATE_CODE[bitrate] || 0x05, 0x02, 0, 0, 0, 0, 0, 0, 0, 0, 0x02, 0x01, 0, 0, 0, 0];
      var crc = 0; for (var i = 2; i < m.length; i++) crc = (crc + m[i]) & 0xFF;
      m.push(crc);
      var w = self.port.writable.getWriter();
      return w.write(new Uint8Array(m)).then(function () { w.releaseLock(); });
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
    if (this.reader) { try { this.reader.cancel(); } catch (e) {} try { this.reader.releaseLock(); } catch (e) {} }
    if (this.port) p = this.port.close().catch(function () {});
    return p;
  };

  global.TrumaCan = {
    Decoder: Decoder, decodeLog: decodeLog, parseLine: parseLine, parseId: parseId,
    cborDecode: cborDecode, SerialCan: SerialCan, _fmt: fmt, _hex: hex
  };
})(window);
