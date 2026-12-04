"""Lokaler Web-Server der LIN-Diagnose für Truma-Heizungen (nur Python-Standardbibliothek).

Run:
  python server.py                 # echter Adapter, COM-Ports in der Oberfläche
  python server.py --sim           # simulierte Geräte (ohne Hardware), Auswahl in der Oberfläche
Then open http://127.0.0.1:8777
"""
import sys, os, json, threading, webbrowser, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from controller import Session, SIM_GERAETE

SESSION = Session()
SIM_MODE = None   # None | Name aus SIM_GERAETE (Vorauswahl)

SIM_NAMEN = {
    'combi_2018_gas': 'Combi Gas ab 2018', 'combi_alt_gas': 'Combi Gas bis 2018',
    'combi_2018_diesel': 'Combi D Diesel ab 2018', 'varioheat': 'VarioHeat', 'aquago': 'AquaGo',
    'aventa_k2': 'Klimaanlage Aventa (K2)',
}

def list_ports():
    try:
        from serial.tools import list_ports
        return [dict(device=p.device, desc=p.description) for p in list_ports.comports()]
    except Exception:
        return []

class Handler(BaseHTTPRequestHandler):
    def _send(self, code, body, ctype='application/json', extra=None):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False).encode('utf-8')
        elif isinstance(body, str):
            body = body.encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', ctype + ('; charset=utf-8' if 'json' in ctype or 'html' in ctype or 'javascript' in ctype else ''))
        self.send_header('Content-Length', str(len(body)))
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass

    def do_GET(self):
        u = urlparse(self.path)
        if u.path in ('/', '/index.html'):
            return self._send(200, open(os.path.join(HERE, 'web', 'index.html'), encoding='utf-8').read(), 'text/html')
        if u.path == '/app.js':
            return self._send(200, open(os.path.join(HERE, 'web', 'app.js'), encoding='utf-8').read(), 'application/javascript')
        if u.path == '/api/ports':
            sims = [dict(id=k, name=SIM_NAMEN.get(k, k)) for k in SIM_GERAETE] if SIM_MODE else []
            if SIM_MODE:
                sims.sort(key=lambda s: s['id'] != SIM_MODE)
            return self._send(200, dict(ports=list_ports(), sim=SIM_MODE, sims=sims))
        if u.path == '/api/state':
            return self._send(200, SESSION.snapshot())
        if u.path == '/api/errlog.bin':
            raw = SESSION.errlog.get('raw')
            if not raw:
                return self._send(404, dict(error='noch nichts gelesen'))
            name = 'fehlerspeicher-%s-%s.bin' % ((SESSION.fid and '%04X' % SESSION.fid) or 'x', time.strftime('%Y%m%d-%H%M%S'))
            return self._send(200, raw, 'application/octet-stream', {'Content-Disposition': f'attachment; filename="{name}"'})
        return self._send(404, dict(error='not found'))

    def do_POST(self):
        u = urlparse(self.path)
        n = int(self.headers.get('Content-Length', 0))
        body = json.loads(self.rfile.read(n) or b'{}')
        try:
            if u.path == '/api/connect':
                if body.get('sim'):
                    SESSION.connect_sim(body.get('sim'))
                else:
                    SESSION.connect_serial(body['port'], int(body.get('baud', 9600)))
                ok = SESSION.detect()
                if ok:
                    SESSION.start_poll()
                return self._send(200, dict(ok=ok, state=SESSION.snapshot()))
            if u.path == '/api/enable_diag':
                SESSION.enable_diag()
                return self._send(200, dict(ok=True))
            if u.path == '/api/errlog':
                SESSION.errlog_start(body.get('op', 'read'), confirm=bool(body.get('confirm')))
                return self._send(200, dict(ok=True))
            if u.path == '/api/disconnect':
                SESSION.stop()
                return self._send(200, dict(ok=True))
            return self._send(404, dict(error='not found'))
        except Exception as e:
            return self._send(500, dict(error=str(e)))

def main():
    global SIM_MODE
    args = sys.argv[1:]
    if '--sim' in args: SIM_MODE = 'combi_2018_gas'
    if '--sim-alt' in args: SIM_MODE = 'combi_alt_gas'
    if '--sim-diesel' in args: SIM_MODE = 'combi_2018_diesel'
    port = 8777
    srv = ThreadingHTTPServer(('127.0.0.1', port), Handler)
    url = f'http://127.0.0.1:{port}'
    print(f'LIN-Diagnose laeuft auf {url}' + (f'  [SIM: {SIM_MODE}]' if SIM_MODE else ''))
    if '--no-browser' not in args:
        try: threading.Timer(0.6, lambda: webbrowser.open(url)).start()
        except Exception: pass
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        SESSION.stop()

if __name__ == '__main__':
    main()
