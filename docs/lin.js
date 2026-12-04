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
    constructor(profilName, fid, vid, nad = 0x01) {
      this.profil = P.profile[profilName];
      this.frames = new Map(this.profil.frames.map(f => [f.id, f]));
      this.fid = fid; this.vid = vid; this.nad = nad; this.values = {}; this.enabled = new Set();
    }
    set(k, v) { this.values[k] = v; }
    frameResponse(fid) {
      const f = this.frames.get(fid);
      if (!f || (f.diag && !this.enabled.has(fid))) return null;
      const d = new Array(f.len).fill(0);
      for (const s of f.sig) if (((s[2] + s[3] + 7) >> 3) <= d.length) setSignal(d, s[2], s[3], this.values[s[0]] || 0);
      return d;
    }
    diagResponse(m) {
      if (m[0] !== this.nad && m[0] !== 0x7F) return null;
      if ((m[1] >> 4) !== 0) return null;
      if (m[2] === 0xB2 && m[3] === 0x00)
        return [this.nad, 0x06, 0xF2, 0x00, this.fid & 0xFF, (this.fid >> 8) & 0xFF, this.vid, 0xFF];
      if (m[2] === 0xB7) {
        for (const p of m.slice(4, 8)) if (![0x00, 0xFF, 0x80].includes(p)) this.enabled.add(p & 0x3F);
        return [this.nad, 0x01, 0xF7, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF];
      }
      return null;
    }
  }
  class SimTransport {
    constructor(g) { this.g = g; this.rx = []; this.pending = null; this.state = 'idle'; this.hdr = []; this.mb = []; }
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
        else if (fid === SRF) { if (this.pending) this.rx.push(...this.pending, checksum(this.pending, null)); this.state = 'idle'; }
        else { const d = this.g.frameResponse(fid); if (d) this.rx.push(...d, checksum(d, pid(fid))); this.state = 'idle'; }
      } else if (this.state === 'mrf') {
        this.mb.push(b);
        if (this.mb.length === 9) { this.pending = this.g.diagResponse(this.mb.slice(0, 8)); this.state = 'idle'; }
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
    diagSingle(nad, sid, data = [], timeoutMs = 300) {
      return this._excl(async () => {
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
      });
    }
  }

  // ---------------------------------------------------------------- Sitzung
  const SIM = {
    combi_2018_gas: ['combi_2018_gas', 0x0340, 0x2B, {raum_ist: 2930, wasser_ist: 3130, bordspannung: 132, fehler_hauptplatine: 301, ats_temp: 2980, cats_temp: 2950, bordspannung_brenner: 131}],
    combi_alt_gas: ['combi_alt_gas', 0x0301, 0x02, {raum_ist: 505, wasser_ist: 700, bordspannung: 128, fehler_uc3: 17}],
    combi_2018_diesel: ['combi_2018_diesel', 0x0320, 0x23, {raum_ist: 2930, wasser_ist: 3130, bordspannung: 126, heizleistung: 2000, luftdruck: 1013, ats_temp: 2980, brenner_temp: 2950, bordspannung_brenner: 125}],
  };

  class Session {
    get connected() { return !!this.master; }
    get mode() { return 'master'; }
    constructor(onLog) {
      this.onLog = onLog || (() => {});
      this.reset();
      this.mitschnitt = [];
    }
    reset() {
      this.master = null; this.transport = null; this.decoder = null; this.profil = null;
      this.fid = this.vid = null; this.familie = null; this.diag = false; this.live = {}; this.running = false;
    }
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
      const [prof, fid, vid, werte] = SIM[which];
      const g = new SimGeraet(prof, fid, vid);
      for (const [k, v] of Object.entries(werte)) g.set(k, v);
      this.sim = g;
      this.transport = new SimTransport(g);
      this.master = new Master(this.transport, 9600, (...a) => this._cap(...a));
      this.onLog('connected_sim', {which});
    }
    async detect() {
      const f = await this.master.diagSingle(0x01, 0xB2, [0x00, 0xFF, 0x7F, 0xFF, 0xFF]);
      if (!f || f.data.length < 7) { this.onLog('no_answer'); return false; }
      this.fid = f.data[4] | (f.data[5] << 8); this.vid = f.data[6];
      this.familie = familie(this.fid);
      this.profil = profilFuerFid(this.fid);
      this.decoder = this.profil ? new Decoder(this.profil) : null;
      this.onLog('detected', {fid: this.fid, vid: this.vid, familie: this.familie, profil: this.profil});
      return true;
    }
    async enableDiag() {
      const seq = P.freischaltung[this.profil];
      if (seq) {
        for (const [start, pids] of seq) { await this.master.diagSingle(0x01, 0xB7, [start, ...pids], 200); await sleep(20); }
        this.onLog('unlocked');
      }
      this.diag = true;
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

  return {pid, checksum, getSignal, setSignal, hex, familie, profilFuerFid, Decoder, SimGeraet, SimTransport,
    WebSerialTransport, Master, Session, SIM, P, Sniffer, SimBus, SniffSession};
})();
