// LIN-Diagnose im Browser: LIN-Master, Web-Serial-Anbindung, Simulator und Sitzung.
// Gleiche Logik wie linbus.py / controller.py / sim.py. Profile kommen aus profile.js.
'use strict';

const LIN = (() => {
  const MRF = 0x3C, SRF = 0x3D;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // ---------------------------------------------------------------- Grundlagen
  function pid(fid) {
    const b = n => (fid >> n) & 1;
    const p0 = b(0) ^ b(1) ^ b(2) ^ b(4);
    const p1 = 1 - (b(1) ^ b(3) ^ b(4) ^ b(5));
    return (fid & 0x3F) | (p0 << 6) | (p1 << 7);
  }
  function checksum(data, p) {          // p = PID -> erweitert (LIN 2.x), sonst klassisch
    let s = p == null ? 0 : p;
    for (const x of data) { s += x; if (s > 0xFF) s -= 0xFF; }
    return (~s) & 0xFF;
  }
  function getSignal(data, off, bits) {
    let raw = 0n;
    for (let i = data.length - 1; i >= 0; i--) raw = (raw << 8n) | BigInt(data[i]);
    return Number((raw >> BigInt(off)) & ((1n << BigInt(bits)) - 1n));
  }
  function setSignal(data, off, bits, value) {
    let raw = 0n;
    for (let i = data.length - 1; i >= 0; i--) raw = (raw << 8n) | BigInt(data[i]);
    const mask = ((1n << BigInt(bits)) - 1n) << BigInt(off);
    raw = (raw & ~mask) | ((BigInt(value) << BigInt(off)) & mask);
    for (let i = 0; i < data.length; i++) { data[i] = Number(raw & 0xFFn); raw >>= 8n; }
  }
  const hex = (a) => Array.from(a, x => x.toString(16).padStart(2, '0')).join(' ');
  const u32 = d => ((d[0] || 0) | ((d[1] || 0) << 8) | ((d[2] || 0) << 16)) + (d[3] || 0) * 16777216;   // Little Endian

  // ---------------------------------------------------------------- Profile
  const P = LIN_PROFILE;
  function familie(fid) {
    for (const [von, bis, name] of P.familien) if (fid >= von && fid <= bis) return name;
    return null;
  }
  function profilFuerFid(fid) { return P.profilFuerFid[String(fid)] || null; }

  class Decoder {
    constructor(name) {
      this.name = name; this.profil = P.profile[name];
      this.frames = new Map(this.profil.frames.map(f => [f.id, f]));
      this.order = {}; let i = 0;
      for (const f of this.profil.frames) for (const s of f.sig) if (!(s[0] in this.order)) this.order[s[0]] = i++;
    }
    static wert(sig, roh) {
      const [, , , bits, faktor, versatz, einheit, art] = sig;
      if (art === 'bool') return [roh ? 'an' : 'aus', ''];
      if (art === 'roh' || art === 'fehler') return [roh, ''];
      if (bits >= 8 && roh >= 2 ** bits - 2) return [null, einheit];
      return [Math.round((roh * faktor + versatz) * 1000) / 1000, einheit];
    }
    decode(fid, data) {
      const f = this.frames.get(fid); const out = [];
      if (!f) return out;
      for (const sig of f.sig) {
        const [k, label, off, bits] = sig;
        if (((off + bits + 7) >> 3) > data.length) continue;
        const raw = getSignal(data, off, bits);
        const [value, unit] = Decoder.wert(sig, raw);
        out.push({name: k, label, raw, value, unit, kind: sig[7], order: this.order[k]});
      }
      return out;
    }
    fehlerSignale() {
      const r = [];
      for (const f of this.profil.frames) for (const s of f.sig) if (s[7] === 'fehler') r.push(s[0]);
      return r;
    }
  }

  // ---------------------------------------------------------------- Web Serial
  class WebSerialTransport {
    // onData: nur im Mitlese-Modus – bekommt alle empfangenen Bytes, ein erkannter Break kommt als -1
    constructor(port, baud, onData = null) { this.port = port; this.baud = baud; this.onData = onData; this.buf = []; this.waiters = []; this.alive = false; }
    async open() {
      await this.port.open({baudRate: this.baud, dataBits: 8, stopBits: 1, parity: 'none', bufferSize: 4096});
      try { await this.port.setSignals({dataTerminalReady: false, requestToSend: false}); } catch (e) {}
      if (!this.onData) this.writer = this.port.writable.getWriter();   // im Mitlese-Modus gibt es keinen Schreibzugang
      this.alive = true;
      this._readLoop();
    }
    async _readLoop() {
      while (this.alive && this.port.readable) {
        const reader = this.port.readable.getReader();
        this.reader = reader;
        try {
          for (;;) {
            const {value, done} = await reader.read();
            if (done) break;
            if (value && this.onData) this.onData(Array.from(value));
            else if (value) { for (const b of value) this.buf.push(b); this._wake(); }
          }
        } catch (e) {
          // Break/Rahmenfehler beim Empfang sind am LIN-Bus normal – weiterlesen; im Mitlese-Modus als Frame-Grenze merken
          if (this.onData && (e.name === 'BreakError' || e.name === 'FramingError')) this.onData([-1]);
        } finally {
          try { reader.releaseLock(); } catch (e) {}
        }
      }
    }
    _wake() { const w = this.waiters; this.waiters = []; w.forEach(f => f()); }
    flushInput() { this.buf.length = 0; }
    async sendBreak() {
      // Break = mind. 13 Bit dominant (1,35 ms bei 9600 Baud). Der Browser kann nur ~1–4 ms genau warten.
      await this.port.setSignals({break: true});
      await sleep(2);
      await this.port.setSignals({break: false});
    }
    async write(bytes) {
      if (!this.writer) throw new Error('Mitlese-Modus: Senden gesperrt');
      await this.writer.write(new Uint8Array(bytes));
    }
    async read(n, timeoutMs) {
      const end = performance.now() + timeoutMs;
      while (this.buf.length < n) {
        const rest = end - performance.now();
        if (rest <= 0) break;
        await Promise.race([new Promise(r => this.waiters.push(r)), sleep(rest)]);
      }
      return Uint8Array.from(this.buf.splice(0, n));
    }
    async close() {
      this.alive = false;
      try { await this.reader?.cancel(); } catch (e) {}
      try { this.writer?.releaseLock(); } catch (e) {}
      try { await this.port.close(); } catch (e) {}
    }
  }

  // ---------------------------------------------------------------- Simulator
  class SimGeraet {
    // log = false: Gerät mit Log-Dienst verhält sich wie ältere Software (nur das 'ersatz'-Layout)
    // platzhalter = false: antwortet nur auf Hersteller 0x4617 + eigene Geräte-ID (wie die echte Combi)
    constructor(profilName, fid, vid, nad = 0x01, log = true, platzhalter = true) {
      this.platzhalter = platzhalter;
      this.profil = P.profile[profilName];
      this.frames = new Map(this.profil.frames.map(f => [f.id, f]));
      this.fid = fid; this.vid = vid; this.nad = nad; this.values = {}; this.enabled = new Set();
      const mem = P.fehlerspeicher[String(fid)] || null;
      this.mem = mem; this.log = null; this.speicher = null; this.loescht = false; this.ff = null;
      if (mem && mem.art === 'log') { if (log) { this.log = []; this.logBasis = 7; } else this.mem = mem.ersatz || null; }
      if (this.mem && this.mem.art !== 'log') this.speicher = new Array(this.mem.blocksize * this.mem.usedblocks).fill(0xFF);
    }
    set(k, v) { this.values[k] = v; }
    eintrag(nr, daten) {     // Testdaten in Satz nr (ab 0) bzw. Log-Eintrag anhängen
      if (this.log) { const d = daten.slice(0, this.mem.satz); while (d.length < this.mem.satz) d.push(0); this.log.push(d); return; }
      const {blocksize: bs, satz} = this.mem, je = Math.max(1, Math.floor(bs / satz));
      const a = Math.floor(nr / je) * bs + (nr % je) * satz;
      daten.slice(0, satz).forEach((x, i) => { this.speicher[a + i] = x; });
    }
    fuelleBeispiele() {      // wie sim.fuelle_beispiele: neuester zuerst, im Log älteste zuerst anhängen
      if (!this.mem) return;
      const s = this.mem.satz;
      let daten = this.mem.satzaufbau ? P.simBeispiele[this.mem.satzaufbau].map(x => x.slice())
        : [Array.from({length: s}, (_, i) => i + 1), [0x12, 0x34, ...new Array(s - 2).fill(0)]];
      if (this.log) daten = daten.reverse();
      daten.forEach((d, i) => this.eintrag(i, d));
    }
    _logAntwort(ff, cf) {
      if (!this.log || ff[5] !== 0x17 || ff[6] !== 0x46 || ff[7] !== (this.fid & 0xFF) || cf[2] !== ((this.fid >> 8) & 0xFF)) return null;
      const cmd = cf[3], letzter = this.logBasis + this.log.length - 1;
      if (cmd === 0x00 || cmd === 0x10) {
        const v = cmd === 0x00 ? this.log.length : Math.max(letzter, 0);
        return [this.nad, 0x05, 0xF2, v & 0xFF, (v >> 8) & 0xFF, (v >> 16) & 0xFF, (v >>> 24) & 0xFF, 0xFF];
      }
      if (cmd === 0x20) {
        const i = u32(cf.slice(4, 8)) - this.logBasis;
        if (i < 0 || i >= this.log.length) return [this.nad, 0x03, 0x7F, 0xB2, 0x04, 0xFF, 0xFF, 0xFF];
        const d = this.log[i], ln = d.length + 1, liste = [[this.nad, 0x10 | (ln >> 8), ln & 0xFF, 0xF2, ...d.slice(0, 4)]];
        for (let k = 0, j = 4; j < d.length; k++, j += 6) {
          const t = d.slice(j, j + 6); while (t.length < 6) t.push(0xFF);
          liste.push([this.nad, 0x20 | ((k + 1) & 0x0F), ...t]);
        }
        return {liste};
      }
      return null;
    }
    frameResponse(fid) {
      const f = this.frames.get(fid);
      if (!f || (f.diag && !this.enabled.has(fid))) return null;
      const d = new Array(f.len).fill(0);
      for (const s of f.sig) if (((s[2] + s[3] + 7) >> 3) <= d.length) setSignal(d, s[2], s[3], this.values[s[0]] || 0);
      return d;
    }
    // Antwort(en) auf eine MasterReq: null, eine Antwort oder {liste: [...]} (Fehlerspeicher wie sim.py)
    diagResponse(m) {
      if (m[0] !== this.nad && m[0] !== 0x7F) return null;
      const art = m[1] >> 4;
      if (art === 1) {        // erster Teil: merken, BA quittieren
        this.ff = m.slice();
        return (m[3] === 0xBA && this.speicher) ? [this.nad, 0x10, 0x0B, 0xFA, ...m.slice(4, 8)] : null;
      }
      if (art === 2) {
        const ff = this.ff; this.ff = null;
        if (!ff) return null;
        if (ff[3] === 0xB2 && ff[4] === 0x25) return this._logAntwort(ff, m);
        if (!this.speicher) return null;
        const off = ((m[2] << 8) | m[3]) - this.mem.ba;
        if (ff[3] === 0xBA) {   // Echo der Adresse, dann Daten ab Zähler 2
          const n = (ff[6] << 8) | ff[7], d = this.speicher.slice(off, off + n);
          const liste = [[this.nad, 0x21, m[2], m[3], m[4], 0xFF, 0xFF, 0xFF]];
          for (let i = 0; i < d.length; i += 6) {
            const teil = d.slice(i, i + 6); while (teil.length < 6) teil.push(0xFF);
            liste.push([this.nad, 0x20 | ((i / 6 + 2) & 0x0F), ...teil]);
          }
          return {liste};
        }
        if (ff[3] === 0xBC) this.speicher.fill(0xFF, off, off + this.mem.blocksize);
        return null;
      }
      if (m[2] === 0xB2 && m[3] === 0x00) {   // Produkt-ID: F2, Hersteller, Geräte-ID, Variante
        const lief = m[4] | (m[5] << 8), fkt = m[6] | (m[7] << 8);
        const passt = this.platzhalter ? [0x7FFF, 0x4617].includes(lief) && [0xFFFF, this.fid].includes(fkt)
          : lief === 0x4617 && fkt === this.fid;   // wie die echte Combi
        return passt ? [this.nad, 0x06, 0xF2, 0x17, 0x46, this.fid & 0xFF, (this.fid >> 8) & 0xFF, this.vid] : null;
      }
      if (m[2] === 0xB7) {
        for (const p of m.slice(4, 8)) if (![0x00, 0xFF, 0x80].includes(p)) this.enabled.add(p & 0x3F);
        return [this.nad, 0x01, 0xF7, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF];
      }
      if (m[2] === 0xB9 && this.speicher) return [this.nad, 0x02, 0xF9, m[5], 0xFF, 0xFF, 0xFF, 0xFF];
      if (m[2] === 0xBE && m[3] === 0x25 && m[4] === 0x10 && this.log) {   // Log löschen: erst „läuft“, dann fertig
        if (!this.loescht) {
          this.loescht = true; this.logBasis += this.log.length; this.log = [];
          return [this.nad, 0x03, 0x7F, 0xBE, 0x02, 0xFF, 0xFF, 0xFF];
        }
        this.loescht = false;
        return [this.nad, 0x01, 0xFE, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF];
      }
      return null;
    }
  }
  class SimTransport {
    constructor(g) { this.g = g; this.rx = []; this.srf = []; this.state = 'idle'; this.hdr = []; this.mb = []; }
    flushInput() { this.rx.length = 0; }
    async sendBreak() { this.state = 'header'; this.hdr = []; this.rx.push(0x00); }   // Break-Echo wie am echten Bus
    async write(bytes) { for (const b of bytes) { this.rx.push(b); this._feed(b); } }
    _feed(b) {
      if (this.state === 'header') {
        this.hdr.push(b);
        if (this.hdr.length < 2) return;
        if (this.hdr[0] !== 0x55) { this.state = 'idle'; return; }
        const fid = this.hdr[1] & 0x3F;
        if (fid === MRF) { this.state = 'mrf'; this.mb = []; }
        else if (fid === SRF) { const r = this.srf.shift(); if (r) this.rx.push(...r, checksum(r, null)); this.state = 'idle'; }
        else { const d = this.g.frameResponse(fid); if (d) this.rx.push(...d, checksum(d, pid(fid))); this.state = 'idle'; }
      } else if (this.state === 'mrf') {
        this.mb.push(b);
        if (this.mb.length === 9) {
          const r = this.g.diagResponse(this.mb.slice(0, 8));
          this.srf = r ? (r.liste ? r.liste.slice() : [r]) : [];   // neue Anfrage verwirft alte Antworten
          this.state = 'idle';
        }
      }
    }
    async read(n) { return Uint8Array.from(this.rx.splice(0, n)); }
    async close() {}
  }

  // ---------------------------------------------------------------- LIN-Master
  class Master {
    constructor(t, baud = 9600, mitschnitt = null) {
      this.t = t; this.baud = baud; this.byteMs = 10000 / baud; this.mitschnitt = mitschnitt; this.busy = Promise.resolve();
    }
    // nacheinander ausführen (ein Master, ein Bus)
    _excl(fn) { const p = this.busy.then(fn, fn); this.busy = p.catch(() => {}); return p; }
    _log(dir, fid, data, ok) { if (this.mitschnitt) this.mitschnitt(dir, fid, data, ok); }

    async _header(fid) {
      this.t.flushInput();
      await this.t.sendBreak();
      const p = pid(fid);
      await this.t.write([0x55, p]);
      return p;
    }
    // Liest, bis nach dem Header-Echo (0x55, PID) `need` Bytes da sind. Ein Break-Echo davor wird übersprungen.
    async _readAfterHeader(p, need, timeoutMs) {
      const raw = []; const end = performance.now() + timeoutMs;
      for (;;) {
        for (let i = 0; i + 1 < raw.length; i++)
          if (raw[i] === 0x55 && raw[i + 1] === p && raw.length - i - 2 >= need) return raw.slice(i + 2, i + 2 + need);
        const rest = end - performance.now();
        if (rest <= 0) break;
        const c = await this.t.read(1, rest);
        if (!c.length) break;
        raw.push(c[0]);
      }
      for (let i = 0; i + 1 < raw.length; i++) if (raw[i] === 0x55 && raw[i + 1] === p) return raw.slice(i + 2);
      return [];
    }
    async _request(fid, len, timeoutMs, enhanced) {
      const p = await this._header(fid);
      const pl = await this._readAfterHeader(p, len + 1, timeoutMs + (len + 4) * this.byteMs * 3);
      if (pl.length < len + 1) { this._log('rx', fid, pl, null); return null; }
      const data = pl.slice(0, len);
      const ok = pl[len] === checksum(data, enhanced ? p : null);
      this._log('rx', fid, data, ok);
      return {fid, data, ok};
    }
    requestFrame(fid, len, timeoutMs = 60) { return this._excl(() => this._request(fid, len, timeoutMs, true)); }

    async _diagSend(eight) {
      const p = await this._header(MRF);
      await this.t.write([...eight, checksum(eight, null)]);
      this._log('tx', MRF, eight, true);
      await this._readAfterHeader(p, 9, 50 + 12 * this.byteMs * 3);   // eigenes Echo abholen
    }
    async _diagSingle(nad, sid, data = [], timeoutMs = 300) {
      const pl = [sid, ...data];
      const msg = [nad, pl.length & 0x0F, ...pl]; while (msg.length < 8) msg.push(0xFF);
      await this._diagSend(msg);
      const end = performance.now() + timeoutMs;
      while (performance.now() < end) {
        const f = await this._request(SRF, 8, 80, false);
        if (f && f.data[0] === nad && (f.data[1] >> 4) !== 1) return f;
        await sleep(5);
      }
      return null;
    }
    diagSingle(nad, sid, data = [], timeoutMs = 300) { return this._excl(() => this._diagSingle(nad, sid, data, timeoutMs)); }
    // Mehrere Schritte ohne Unterbrechung durch die Abfrage (fn bekommt den Master)
    exklusiv(fn) { return this._excl(() => fn(this)); }

    // ---- Fehlerspeicher (Beta, wie errorlog.py – an Hardware noch nicht geprüft)
    // Wartet auf eine Slave-Antwort dieses Geräts (8 Byte) oder null
    async _srf(nad, timeoutMs = 1000) {
      const end = performance.now() + timeoutMs;
      for (;;) {
        const f = await this._request(SRF, 8, 80, false);
        if (f && f.ok && f.data[0] === nad) return f.data;
        if (performance.now() >= end) return null;
        await sleep(5);
      }
    }
    // 'speicher': B9 wählen, BA lesen (Quittung, Adress-Echo, Daten ab Zähler 2), BC löschen
    async _bereich(nad, fid, typ, mode) {
      for (let i = 0; i < 5; i++) {
        const f = await this._diagSingle(nad, 0xB9, [fid & 0xFF, (fid >> 8) & 0xFF, typ & 0xFF, mode]);
        if (f && (f.data[1] >> 4) === 0 && f.data[2] === 0xF9 && f.data[3] === (typ & 0xFF)) return true;
      }
      return false;
    }
    async _baBlock(nad, fid, typ, addr, n) {
      if (!(await this._bereich(nad, fid, typ, 0))) return null;
      await this._diagSend([nad, 0x10, 0x0B, 0xBA, fid & 0xFF, (fid >> 8) & 0xFF, (n >> 8) & 0xFF, n & 0xFF]);
      let f = await this._srf(nad);
      if (!f || (f[1] >> 4) !== 1 || f[3] !== 0xFA) return null;
      const hi = (addr >> 8) & 0xFF, lo = addr & 0xFF;
      await this._diagSend([nad, 0x21, hi, lo, 0x22, 0xFF, 0xFF, 0xFF]);
      f = await this._srf(nad);
      if (!f || f[1] !== 0x21 || f[2] !== hi || f[3] !== lo || f[4] !== 0x22) return null;
      const out = [];
      for (let z = 2; out.length < n; z++) {
        f = await this._srf(nad);
        if (!f || (f[1] >> 4) !== 2 || (f[1] & 0x0F) !== z % 16) return null;
        out.push(...f.slice(2, 8));
      }
      return out.slice(0, n);
    }
    async _speicherLesen(nad, fid, mem, progress, pauseMs) {
      const out = [];
      for (let b = 0; b < mem.usedblocks; b++) {
        const a = mem.ba + b * mem.blocksize;
        let teil = null;
        for (let v = 0; v < 5 && !teil; v++) {
          teil = await this._baBlock(nad, fid, mem.type, a, mem.blocksize);
          if (!teil) await sleep(pauseMs);
        }
        if (!teil) {
          if (!out.length) return null;
          throw new Error(`Lesen bei Adresse 0x${a.toString(16).toUpperCase().padStart(4, '0')} abgebrochen`);
        }
        out.push(...teil);
        if (progress) progress((b + 1) / mem.usedblocks);
      }
      return out.slice(0, mem.groesse || out.length);
    }
    async _speicherLoeschen(nad, fid, mem, progress, pauseMs) {
      if (!(await this._bereich(nad, fid, mem.type, 0))) throw new Error('Gerät antwortet nicht auf die Speicherauswahl (B9)');
      for (let b = 0; b < mem.usedblocks; b++) {
        const a = mem.ba + b * mem.blocksize;
        await this._diagSend([nad, 0x10, 0x0B, 0xBC, fid & 0xFF, (fid >> 8) & 0xFF, 0x00, 0x01]);
        await this._srf(nad, 200);      // Quittung, falls das Gerät eine schickt
        await this._diagSend([nad, 0x21, (a >> 8) & 0xFF, a & 0xFF, 0xFF, 0xFF, 0xFF, 0xFF]);
        await this._srf(nad, 200);
        if (progress) progress((b + 1) / mem.usedblocks);
        if (pauseMs) await sleep(Math.min(pauseMs, 200));
      }
      await this._bereich(nad, fid, mem.type, 1);
      return true;
    }
    // 'log': B2 (Anzahl 0x00, letzter Index 0x10, Eintrag 0x20) und BE (alle löschen)
    // Ergebnis: Daten-Array, [] = Gerät meldet „noch nicht fertig“, null = Fehler
    async _logEinmal(nad, fid, cmd, param = []) {
      await this._diagSend([nad, 0x10, 7 + param.length, 0xB2, 0x25, 0x17, 0x46, fid & 0xFF]);
      const cf = [nad, 0x21, (fid >> 8) & 0xFF, cmd, ...param]; while (cf.length < 8) cf.push(0xFF);
      await this._diagSend(cf);
      const f = await this._srf(nad);
      if (!f) return null;
      const art = f[1] >> 4;
      if (art === 0) {
        const ln = f[1] & 0x0F;
        if (f[2] === 0xF2 && ln >= 1 && ln <= 6) return f.slice(3, 3 + ln - 1);
        if (f[2] === 0x7F && f[3] === 0xB2 && (f[4] === 2 || f[4] === 3)) return [];
        return null;
      }
      if (art === 1 && f[3] === 0xF2) {
        const ln = ((f[1] & 0x0F) << 8) | f[2], out = f.slice(4, 8);
        for (let i = 0; i < Math.ceil((ln - 5) / 6); i++) {
          const c = await this._srf(nad);
          if (!c || (c[1] >> 4) !== 2 || (c[1] & 0x0F) !== (i + 1) % 16) return null;
          out.push(...c.slice(2, 8));
        }
        return out.slice(0, ln - 1);
      }
      return null;
    }
    async _logAnfrage(nad, fid, cmd, param = [], pauseMs = 100) {   // wiederholt bei „noch nicht fertig“
      const start = performance.now();
      let stumm = 0;
      for (let n = 0; n < 10 || performance.now() - start < 5000; n++) {
        const d = await this._logEinmal(nad, fid, cmd, param);
        if (d === null) {                // erste Anfrage nach Ruhepause bleibt an der echten Combi oft unbeantwortet
          if (++stumm >= 3) return null;
          await sleep(pauseMs || 100);
          continue;
        }
        if (d.length) return d;
        await sleep(pauseMs || 100);
      }
      return null;
    }
    async _logAnzahl(nad, fid, pauseMs) {
      const d = await this._logAnfrage(nad, fid, 0x00, [], pauseMs);
      return d === null ? null : u32(d);
    }
    async _logLesen(nad, fid, mem, progress, pauseMs, anzahl) {
      if (!anzahl) return [];
      const d = await this._logAnfrage(nad, fid, 0x10, [], pauseMs);
      if (d === null) throw new Error('Gerät nennt den letzten Eintrag nicht');
      const letzter = u32(d), erster = Math.max(1, letzter - anzahl + 1), out = [];   // Einträge ab 1 nummeriert
      for (let i = letzter; i >= erster; i--) {          // neuester zuerst
        const e = await this._logAnfrage(nad, fid, 0x20, [i & 0xFF, (i >> 8) & 0xFF, (i >> 16) & 0xFF, (i >>> 24) & 0xFF], pauseMs);
        if (e === null) throw new Error(`Eintrag ${i} nicht lesbar`);
        const s = e.slice(0, mem.satz); while (s.length < mem.satz) s.push(0xFF);
        out.push(...s);
        if (progress) progress((letzter - i + 1) / (letzter - erster + 1));
      }
      return out;
    }
    async _logLoeschen(nad, fid, progress, pauseMs, fristMs = 30000) {
      const msg = [nad, 0x03, 0xBE, 0x25, 0x10, 0xFF, 0xFF, 0xFF], start = performance.now();
      for (;;) {
        let antwort = null;
        for (let v = 0; v < 5 && !antwort; v++) {
          await this._diagSend(msg);
          const f = await this._srf(nad);
          if (f && (f[1] >> 4) === 0 && f[2] === 0xFE) antwort = 'fertig';
          else if (f && (f[1] >> 4) === 0 && f[2] === 0x7F && f[3] === 0xBE && (f[4] === 2 || f[4] === 3)) antwort = 'laeuft';
          else await sleep(pauseMs);
        }
        if (!antwort) throw new Error('Gerät hat das Löschen nicht angenommen');
        if (progress) progress(Math.min(0.9, (performance.now() - start) / fristMs));
        if (antwort === 'fertig') break;
        if (performance.now() - start > fristMs) throw new Error('Löschen dauert zu lange – bitte neu lesen und prüfen');
        if (pauseMs) await sleep(Math.min(pauseMs * 3, 300));
      }
      const start2 = performance.now();      // Kontrolle: Anzahl muss 0 sein
      for (;;) {
        if ((await this._logAnzahl(nad, fid, pauseMs)) === 0) { if (progress) progress(1); return true; }
        if (performance.now() - start2 > (pauseMs ? 10000 : 500))
          throw new Error('Fehler-Log nach dem Löschen nicht leer – das Gerät löscht so nicht (Combi ab 2018 mit Software 1.x: nur mit dem Hersteller-Werkzeug)');
        await sleep(pauseMs || 50);
      }
    }
    // Innerhalb von exklusiv() aufrufen. Lesen liefert {raw, mem} (mem = tatsächlich benutztes Layout)
    async _fsLesen(nad, fid, mem, progress, pauseMs) {
      if (mem.art === 'log') {
        const n = await this._logAnzahl(nad, fid, pauseMs);
        if (n !== null) return {raw: await this._logLesen(nad, fid, mem, progress, pauseMs, n), mem};
        if (!mem.ersatz) throw new Error('keine Antwort auf den Fehler-Log-Dienst (Combi ab 2018 mit Software 1.x wird noch nicht unterstützt)');
        mem = mem.ersatz;
      }
      const raw = await this._speicherLesen(nad, fid, mem, progress, pauseMs);
      if (!raw) throw new Error('keine Antwort vom Fehlerspeicher');
      return {raw, mem};
    }
    async _fsLoeschen(nad, fid, mem, progress, pauseMs) {
      if (mem.art === 'log') {
        if ((await this._logAnzahl(nad, fid, pauseMs)) !== null) return this._logLoeschen(nad, fid, progress, pauseMs);
        if (!mem.ersatz) throw new Error('keine Antwort auf den Fehler-Log-Dienst');
        mem = mem.ersatz;
      }
      return this._speicherLoeschen(nad, fid, mem, progress, pauseMs);
    }
  }

  // ---------------------------------------------------------------- Fehlerspeicher-Einträge (wie errorlog.py)
  const TYP = {u8: [1, false], u16: [2, false], s16: [2, true], u32: [4, false]};
  // Rohwert eines Feldes; null, wenn außerhalb des Satzes oder ungültig (mehrbytige Felder ganz 0xFF – so füllt
  // die Combi 2018 Teil-Einträge auf; ein einzelnes 0xFF kann gültig sein, z. B. AquaGo-Leistung 100 %)
  function rohwert(d, off, typ, endian) {
    const n0 = typ === 'u24be' ? 3 : TYP[typ][0];
    if (off + n0 > d.length) return null;
    let alleFF = n0 > 1;
    for (let i = 0; i < n0; i++) if (d[off + i] !== 0xFF) { alleFF = false; break; }
    if (alleFF) return null;
    if (typ === 'u24be') return (d[off] << 16) | (d[off + 1] << 8) | d[off + 2];
    const [n, mitVz] = TYP[typ];
    let v = 0;
    for (let i = 0; i < n; i++) v += d[off + (endian === 'be' ? i : n - 1 - i)] * 2 ** (8 * (n - 1 - i));
    if (mitVz && v >= 2 ** (8 * n - 1)) v -= 2 ** (8 * n);
    return v;
  }
  // Entschlüsselt einen Satz: {fehler, stunden, werte: [{key, name, value, unit}]} oder null
  function dekodiere(d, satzaufbau) {
    const s = satzaufbau && P.fehlerSatz[satzaufbau];
    if (!s) return null;
    const werte = [], roh = {};
    for (const [key, name, off, typ, faktor, versatz, unit] of s.felder) {
      const r = rohwert(d, off, typ, s.endian);
      if (r === null) continue;
      roh[key] = r;
      werte.push({key, name, value: Math.round((r * faktor + versatz) * 100) / 100, unit});
    }
    const R = s.fehler;
    let fehler;
    if (R[0] === 'feld') fehler = roh[R[1]];
    else if (R[0] === 'gruppe') fehler = (d[R[1]] * 100 + d[R[2]]) || (d[R[3]] * 100 + d[R[4]]);
    else fehler = (roh[R[1]] === R[2] && roh[R[3]]) ? roh[R[3]] : roh[R[1]];
    const bz = werte.find(w => w.key === 'betriebszeit');
    return {fehler: fehler ?? null, stunden: bz ? bz.value : null, werte};
  }
  // Zerlegt das Abbild in Einträge. 'speicher': feste Sätze, nicht über Blockgrenzen; 'log': neuester zuerst
  function eintraege(raw, mem) {
    const out = []; if (!raw || !raw.length) return out;
    const satz = mem.satz, stellen = [];
    if (mem.art === 'log') for (let a = 0; a + satz <= raw.length; a += satz) stellen.push([a, null]);
    else {
      const je = Math.max(1, Math.floor(mem.blocksize / satz));
      for (let b0 = 0; b0 < raw.length; b0 += mem.blocksize)
        for (let i = 0; i < je; i++) if (b0 + (i + 1) * satz <= raw.length) stellen.push([b0 + i * satz, mem.ba + b0 + i * satz]);
    }
    for (const [a, adresse] of stellen) {
      const d = raw.slice(a, a + satz), leer = d.every(x => x === 0xFF) || d.every(x => x === 0);
      const e = {nr: out.length + 1, adresse, leer, daten: d, fehler: null, stunden: null, werte: []};
      if (!leer) Object.assign(e, dekodiere(d, mem.satzaufbau) || {});
      out.push(e);
    }
    return out;
  }

  // ---------------------------------------------------------------- Sitzung
  // wie controller.SIM_GERAETE: Profil, Geräte-ID, Variante, Startwerte (roh), Adresse
  const SIM = {
    combi_2018_gas: ['combi_2018_gas', 0x0340, 0x2B, {raum_ist: 2930, wasser_ist: 3130, bordspannung: 132, fehler_hauptplatine: 301, ats_temp: 2980, cats_temp: 2950, bordspannung_brenner: 131}, 0x01],
    combi_alt_gas: ['combi_alt_gas', 0x0301, 0x02, {raum_ist: 505, wasser_ist: 700, bordspannung: 128, fehler_uc3: 17}, 0x01],
    combi_2018_diesel: ['combi_2018_diesel', 0x0320, 0x23, {raum_ist: 2930, wasser_ist: 3130, bordspannung: 126, heizleistung: 2000, luftdruck: 1013, ats_temp: 2980, brenner_temp: 2950, bordspannung_brenner: 125}, 0x01],
    varioheat: ['varioheat', 0x0620, 0x02, {raum_ist: 2940, raum_soll: 2950, bordspannung: 34037, brenner_aktiv: 1, fenster_zu: 1, flamme: 1, geblaese_ist: 2400, geblaese_soll: 2400, temp_raumfuehler: 2940}, 0x01],
    aquago: ['aquago', 0x0903, 0x02, {wasser_soll: 3330, pumpe: 1, betriebsart: 2, wasserheizung: 1, entkalken_rest: 40, wasser_aus: 3310, wasser_ein: 2880, durchfluss: 52, flamme: 1, bordspannung: 129, heizleistung: 5500}, 0x01],
    aventa_k2: ['aventa_k2', 0x0C00, 0x01, {raum_ist: 2990, raum_soll: 2950, luefter_innen: 2, klima_modus: 5, kompressor: 1, klima_leistung: 12, temp_ice_ein: 2900, temp_ice_aus: 2850}, 0x02],
  };
  const NADS = [0x01, 0x02];

  class Session {
    get connected() { return !!this.master; }
    get mode() { return 'master'; }
    constructor(onLog) {
      this.onLog = onLog || (() => {});
      this.reset();
      this.mitschnitt = [];
      this.secret = null;   // Entriegeln (Proof of Concept): Schluesselbyte aus selbst geladener secret.txt, sonst null
    }
    reset() {
      this.master = null; this.transport = null; this.decoder = null; this.profil = null; this.sim = null;
      this.fid = this.vid = null; this.nad = 0x01; this.familie = null; this.diag = false; this.live = {}; this.running = false;
      this.errlog = {busy: false, op: null, progress: 0, error: null, raw: null, entries: [], gelesen: false};
    }
    get mem() { return this.fid != null ? (P.fehlerspeicher[String(this.fid)] || null) : null; }
    _cap(dir, fid, data, ok) {
      const t = new Date().toISOString().slice(11, 23);
      this.mitschnitt.push(`${t} ${dir} id=0x${fid.toString(16).padStart(2, '0')} ${hex(data)}${ok === null ? ' (unvollständig)' : ok ? '' : ' (Prüfsumme falsch)'}`);
      if (this.mitschnitt.length > 20000) this.mitschnitt.splice(0, 5000);
    }
    async connectSerial(port, baud) {
      await this.disconnect();
      this.transport = new WebSerialTransport(port, baud);
      await this.transport.open();
      this.master = new Master(this.transport, baud, (...a) => this._cap(...a));
      this.onLog('connected_serial', {baud});
    }
    async connectSim(which) {
      await this.disconnect();
      const [prof, fid, vid, werte, nad] = SIM[which];
      const g = new SimGeraet(prof, fid, vid, nad);
      for (const [k, v] of Object.entries(werte)) g.set(k, v);
      g.fuelleBeispiele();
      this.sim = g;
      this.transport = new SimTransport(g);
      this.master = new Master(this.transport, 9600, (...a) => this._cap(...a));
      this.onLog('connected_sim', {which});
    }
    async detect() {
      // Produkt-ID (B2): erst Platzhalter (LIN-Norm), dann Hersteller 0x4617 – die echte Combi antwortet nur darauf
      const fids = [...new Set([...Object.keys(P.profilFuerFid), ...Object.keys(P.fehlerspeicher)].map(Number))].sort((a, b) => a - b);
      const anfragen = [[0x00, 0xFF, 0x7F, 0xFF, 0xFF], [0x00, 0x17, 0x46, 0xFF, 0xFF], ...fids.map(x => [0x00, 0x17, 0x46, x & 0xFF, x >> 8])];
      let pid = null;
      await this.master.exklusiv(async m => { await m.t.sendBreak(); await sleep(150); });   // schlafende Geräte wecken
      suche: for (const a of anfragen)
        for (const nad of NADS) {   // Heizungen/Warmwasser 0x01, Klimaanlagen 0x02
          const f = await this.master.diagSingle(nad, 0xB2, a, 200);
          if (f && f.data.length >= 8 && f.data[2] === 0xF2) { pid = f.data; this.nad = nad; break suche; }
        }
      if (!pid) { this.onLog('no_answer'); return false; }
      this.fid = pid[5] | (pid[6] << 8); this.vid = pid[7];
      this.familie = familie(this.fid);
      this.profil = profilFuerFid(this.fid);
      this.decoder = this.profil ? new Decoder(this.profil) : null;
      this.onLog('detected', {fid: this.fid, vid: this.vid, familie: this.familie, profil: this.profil});
      return true;
    }
    async enableDiag() {
      const seq = P.freischaltung[this.profil];
      if (seq) {
        await this.master.exklusiv(async m => {
          const b7 = async s => { for (const [start, pids] of s) { await m._diagSingle(this.nad, 0xB7, [start, ...pids], 200); await sleep(300); } };
          await b7(seq);
          const alt = P.freischaltungAlt[this.profil];
          const erster = this.decoder.profil.frames.find(f => f.diag);
          if (alt && erster && !(await m._request(erster.id, erster.len, 100, true))) { this.onLog('unlock_retry'); await b7(alt); }
        });
        this.onLog('unlocked');
      }
      this.diag = true;
    }
    // Fehlerspeicher (Beta): op = 'read' | 'clear' – clear nur mit bestaetigt = true
    async errlogRun(op, bestaetigt = false) {
      const e = this.errlog, mem = this.mem;
      if (!this.master || !mem || e.busy) return;
      if (op === 'clear' && !bestaetigt) throw new Error('Löschen nur mit Bestätigung');
      Object.assign(e, {busy: true, op, progress: 0, error: null});
      const prog = p => { e.progress = p; }, pauseMs = this.sim ? 0 : 1000;
      try {
        await this.master.exklusiv(async m => {
          if (op === 'read') {
            const r = await m._fsLesen(this.nad, this.fid, mem, prog, pauseMs);
            e.raw = r.raw; e.gelesen = true; e.entries = eintraege(r.raw, r.mem);
            this.onLog('errlog_read', {n: r.raw.length, belegt: e.entries.filter(x => !x.leer).length});
          } else {
            await m._fsLoeschen(this.nad, this.fid, mem, prog, pauseMs);
            e.raw = null; e.entries = []; e.gelesen = false;
            this.onLog('errlog_cleared');
          }
        });
      } catch (ex) { e.error = String(ex.message || ex); this.onLog('errlog_error', {msg: e.error}); }
      finally { e.busy = false; }
    }
    // Entriegeln aktiver Stoerungen (B8 Challenge-Response) – PROOF OF CONCEPT.
    // Wirkt nur, wenn der Nutzer selbst eine secret.txt mit dem Schluessel geladen hat (this.secret).
    // Der Schluessel steckt NICHT im Tool und wird NICHT mitgeliefert.
    setSecret(byteOrNull) { this.secret = byteOrNull == null ? null : (byteOrNull & 0xFF); }
    get canUnlock() { return !!this.master && this.secret != null && this.fid != null; }
    async unlock() {
      if (!this.master) throw new Error('nicht verbunden');
      if (this.secret == null) throw new Error('kein Schlüssel – zuerst secret.txt laden');
      const nad = this.nad, fid = this.fid, key = this.secret & 0xFF;
      return await this.master.exklusiv(async m => {
        // Ein B8-Rahmen: NAD, SF-Länge, SID 0xB8, FID (2 B), PowerStateReq, SeqId, SeqValue. Antwort über _srf.
        const b8 = async (power, seqId, seqVal) => {
          await m._diagSend([nad, 0x06, 0xB8, fid & 0xFF, (fid >> 8) & 0xFF, power, seqId, seqVal]);
          return await m._srf(nad, 300);
        };
        const PWR_READ = 2, SEQ_NOP = 0, SEQ_REQ = 1, SEQ_RSP = 2, VAL_NOP = 0xFF, VAL_REQ = 1;
        const ST_WAKEUP = 1, ST_ON = 2, AUTH_OK = 1;
        // 1. NOP: Status lesen, verbleibende Versuche merken (r[7])
        let r = await b8(PWR_READ, SEQ_NOP, VAL_NOP);
        if (!r) throw new Error('keine Antwort vom Gerät (Schritt 1)');
        const attempts = r[7];
        if (attempts === 0) throw new Error('Gerät lässt keinen Reset mehr zu (Zähler bei 0)');
        // 2.1 Challenge anfordern: Gerät geht in Wakeup und liefert das Challenge-Byte (r[6])
        r = await b8(PWR_READ, SEQ_REQ, VAL_REQ);
        if (!r || r[5] !== ST_WAKEUP) throw new Error('keine Challenge erhalten');
        const challenge = r[6];
        // 2.2 Antwort aus dem Schlüssel berechnen und senden
        const response = (challenge ^ key) & 0xFF;
        r = await b8(PWR_READ, SEQ_RSP, response);
        if (!r || r[5] !== ST_ON || r[6] !== AUTH_OK) throw new Error('Gerät hat den Schlüssel abgelehnt');
        // 3. bestätigen: der Versuchszähler muss jetzt um genau 1 gesunken sein
        await sleep(50);
        r = await b8(PWR_READ, SEQ_NOP, VAL_NOP);
        if (!r || r[7] !== ((attempts - 1) & 0xFF)) throw new Error('Entriegeln nicht bestätigt');
        this.onLog('unlocked_fault', {});
        return true;
      });
    }
    async pollOnce() {
      if (!this.decoder) return;
      for (const [fid, f] of this.decoder.frames) {
        if (f.diag && !this.diag) continue;
        const fr = await this.master.requestFrame(fid, f.len);
        if (!fr || !fr.ok) continue;
        const now = Date.now();
        for (const s of this.decoder.decode(fid, fr.data)) { s.ts = now; this.live[s.name] = s; }
      }
    }
    start() {
      if (this.running) return;
      this.running = true;
      (async () => {
        while (this.running) {
          try { await this.pollOnce(); } catch (e) { this.onLog('poll_error', {msg: String(e)}); }
          await sleep(200);
        }
      })();
    }
    errors() {
      if (!this.decoder) return [];
      return this.decoder.fehlerSignale().map(k => this.live[k]).filter(s => s && s.raw).map(s => ({signal: s.label, code: s.raw}));
    }
    async disconnect() {
      this.running = false;
      const t = this.transport;
      this.reset();
      if (t) { try { await t.close(); } catch (e) {} }
    }
  }


  // ---------------------------------------------------------------- Mitlesen (Slave): sendet NIE etwas
  const pidOk = p => p >= 0 && p <= 255 && pid(p & 0x3F) === p;
  const csOk = (body, p) => body.length >= 2 &&
    [checksum(body.slice(0, -1), p), checksum(body.slice(0, -1), null)].includes(body[body.length - 1]);

  // Zerlegt den mitgelesenen Bytestrom in Frames: [Break] 0x55 PID Daten… Prüfsumme
  class Sniffer {
    constructor(onFrame) { this.buf = []; this.onFrame = onFrame; }
    feed(bytes) { for (const b of bytes) this.buf.push(b); this._parse(); if (this.buf.length > 4096) this.buf.splice(0, 2048); }
    _start(i) {   // Frame-Anfang an Position i? (vorher Break-Marker, 0x00 oder Pufferanfang)
      const b = this.buf;
      return b[i] === 0x55 && pidOk(b[i + 1]) && (i === 0 || b[i - 1] === -1 || b[i - 1] === 0x00);
    }
    _parse() {
      const b = this.buf;
      for (;;) {
        let a = -1;
        for (let i = 0; i + 1 < b.length; i++) if (this._start(i)) { a = i; break; }
        if (a < 0) return;
        let e = -1;   // Anfang des nächsten Frames
        for (let j = a + 2; j + 1 < b.length; j++) if (this._start(j)) { e = j; break; }
        if (e < 0) { if (a > 0) b.splice(0, a); return; }
        const p = b[a + 1];
        let end = e; while (end > a + 2 && b[end - 1] === -1) end--;          // Break-Marker vor dem nächsten Frame
        let body = b.slice(a + 2, end).filter(x => x >= 0);
        // Kam der Break als Byte 0x00 (ohne Marker), gehört er nicht zu den Daten – per Prüfsumme entscheiden
        if (b[e - 1] === 0x00 && body.length && body[body.length - 1] === 0x00) {
          const ohne = body.slice(0, -1);
          if (csOk(ohne, p) || !csOk(body, p)) body = ohne;
        }
        b.splice(0, e);
        this.onFrame(p & 0x3F, p, body);
      }
    }
  }

  // Simulierter Busverkehr: ein Bedienteil (Master) fragt die Heizung (Slave) ab
  class SimBus {
    constructor(profilName, werte, onBytes) {
      this.g = new SimGeraet(profilName, 0, 0);
      for (const [k, v] of Object.entries(werte)) this.g.set(k, v);
      this.ids = P.profile[profilName].frames.filter(f => !f.diag).map(f => f.id);
      this.onBytes = onBytes; this.i = 0;
    }
    start() {
      this.timer = setInterval(() => {
        const fid = this.ids[this.i++ % this.ids.length], p = pid(fid);
        const d = this.g.frameResponse(fid);
        this.onBytes([-1, 0x55, p, ...d, checksum(d, p)]);
        if (this.i % 4 === 0) this.onBytes([-1, 0x55, pid(0x3C)]);   // Header ohne Antwort (kommt am Bus vor)
      }, 25);
    }
    stop() { clearInterval(this.timer); }
  }

  class SniffSession {
    get mode() { return 'slave'; }
    constructor(onLog) {
      this.onLog = onLog || (() => {});
      this.mitschnitt = []; this.profil = 'combi_2018_gas';
      this.reset();
    }
    reset() {
      this.transport = null; this.sim = null; this.connected = false;
      this.frames = new Map(); this.live = {}; this.fid = this.vid = null; this.diag = false; this.familie = null;
      this.decoder = new Decoder(this.profil);
    }
    setProfil(name) { this.profil = name; this.decoder = new Decoder(name); this.live = {}; }
    _frame(id, p, body) {
      const t = new Date().toISOString().slice(11, 23);
      let data = body, ok = null;
      if (body.length >= 2) {
        data = body.slice(0, -1);
        const cs = body[body.length - 1];
        ok = cs === checksum(data, p) ? 'erweitert' : cs === checksum(data, null) ? 'klassisch' : false;
      }
      const f = this.frames.get(id) || {id, n: 0, ok: 0, bad: 0, leer: 0};
      f.n++; f.t = Date.now();
      if (!body.length) f.leer++;
      else if (ok) { f.ok++; f.data = data; f.cs = ok; } else { f.bad++; if (!f.data) f.data = data; }
      this.frames.set(id, f);
      this.mitschnitt.push(`${t} mit id=0x${id.toString(16).padStart(2, '0')} ${hex(body)}${!body.length ? ' (nur Header)' : ok ? '' : ' (Prüfsumme falsch)'}`);
      if (this.mitschnitt.length > 20000) this.mitschnitt.splice(0, 5000);
      if (ok && this.decoder.frames.has(id) && data.length === this.decoder.frames.get(id).len) {
        const now = Date.now();
        for (const s of this.decoder.decode(id, data)) { s.ts = now; this.live[s.name] = s; }
      }
    }
    async connectSerial(port, baud) {
      await this.disconnect(); this.reset();
      const sn = new Sniffer((id, p, body) => this._frame(id, p, body));
      this.transport = new WebSerialTransport(port, baud, bytes => sn.feed(bytes));
      await this.transport.open();
      this.connected = true;
      this.onLog('listen_serial', {baud});
    }
    async connectSim(which) {
      await this.disconnect(); this.reset();
      const [prof, , , werte] = SIM[which];
      this.setProfil(prof);
      const sn = new Sniffer((id, p, body) => this._frame(id, p, body));
      this.sim = new SimBus(prof, werte, bytes => sn.feed(bytes));
      this.sim.start();
      this.connected = true;
      this.onLog('listen_sim', {which});
    }
    errors() {
      return this.decoder.fehlerSignale().map(k => this.live[k]).filter(s => s && s.raw).map(s => ({signal: s.label, code: s.raw}));
    }
    async disconnect() {   // Mitgelesenes bleibt zum Ansehen stehen, gelöscht wird erst beim nächsten Verbinden
      const t = this.transport, sim = this.sim;
      this.transport = null; this.sim = null; this.connected = false;
      if (sim) sim.stop();
      if (t) { try { await t.close(); } catch (e) {} }
    }
  }

  return {pid, checksum, getSignal, setSignal, hex, familie, profilFuerFid, Decoder, SimGeraet, SimTransport, eintraege, dekodiere,
    WebSerialTransport, Master, Session, SIM, P, Sniffer, SimBus, SniffSession};
})();
