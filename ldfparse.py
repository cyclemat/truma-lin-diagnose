"""Small, tolerant LDF parser (LIN 1.3 – 2.2) for any LIN description file."""
import re

TOK = re.compile(r'''
    (?P<ws>\s+|\\\r?\n) |
    (?P<lc>//[^\n]*) |
    (?P<bc>/\*.*?\*/) |
    (?P<str>"[^"]*") |
    (?P<num>-?(?:0[xX][0-9A-Fa-f]+|\d+(?:\.\d+)?(?:[eE][-+]?\d+)?)) |
    (?P<id>[A-Za-z_][A-Za-z0-9_]*) |
    (?P<p>[{}:;,=])
''', re.X | re.S)

def tokenize(text):
    out = []; i = 0
    while i < len(text):
        m = TOK.match(text, i)
        if not m:
            raise ValueError(f'bad char {text[i]!r} at {i}: {text[i:i+40]!r}')
        i = m.end()
        k = m.lastgroup
        if k in ('ws', 'lc', 'bc'):
            continue
        v = m.group(k)
        if k == 'str': out.append(('str', v[1:-1]))
        elif k == 'num': out.append(('num', v))
        elif k == 'id': out.append(('id', v))
        else: out.append(('p', v))
    return out

def num(v):
    v = v.strip()
    if v.lower().startswith(('0x', '-0x')):
        return int(v, 16)
    f = float(v)
    return int(f) if f.is_integer() and '.' not in v else f

class Stmt:
    __slots__ = ('head', 'sub', 'tail')
    def __init__(self, head, sub=None, tail=None):
        self.head = head; self.sub = sub; self.tail = tail or []
    def __repr__(self):
        return f'Stmt({[v for _, v in self.head]}, sub={len(self.sub) if self.sub is not None else None}, tail={[v for _, v in self.tail]})'

def parse_block(toks, i):
    stmts = []
    head = []
    while i < len(toks):
        k, v = toks[i]
        if k == 'p' and v == '}':
            if head: stmts.append(Stmt(head))
            return stmts, i + 1
        if k == 'p' and v == ';':
            stmts.append(Stmt(head)); head = []; i += 1; continue
        if k == 'p' and v == '{':
            sub, i = parse_block(toks, i + 1)
            tail = []
            # inline block followed by more tokens (schedule commands: "X { a, b } delay 10 ms ;")
            if i < len(toks) and toks[i] == ('id', 'delay'):
                while toks[i] != ('p', ';'):
                    tail.append(toks[i]); i += 1
                i += 1
            elif i < len(toks) and toks[i] == ('p', ';'):
                i += 1
            stmts.append(Stmt(head, sub, tail)); head = []
            continue
        head.append((k, v)); i += 1
    if head: stmts.append(Stmt(head))
    return stmts, i

def vals(tokens):
    """split token list on commas/colons into value groups (without punctuation)"""
    groups = [[]]
    for k, v in tokens:
        if k == 'p' and v in (',', ':', '='):
            groups.append([]); continue
        groups[-1].append((k, v))
    return groups

class LDF:
    def __init__(self, text):
        self.text = text
        toks = tokenize(text)
        self.stmts, _ = parse_block(toks, 0)
        self.protocol = self.language = None; self.speed = None; self.channel = None
        self.master = None; self.slaves = []; self.time_base = self.jitter = None
        self.signals = {}; self.diag_signals = {}
        self.frames = []; self.diag_frames = []
        self.sporadic = []; self.event = []
        self.node_attrs = {}
        self.schedules = []
        self.encodings = {}; self.sig_enc = {}
        self._interpret()

    def _interpret(self):
        for st in self.stmts:
            h = [v for _, v in st.head]
            if not h: continue
            name = h[0]
            if name == 'LIN_protocol_version': self.protocol = h[-1]
            elif name == 'LIN_language_version': self.language = h[-1]
            elif name == 'LIN_speed': self.speed = num(h[2]) if len(h) > 2 else None
            elif name == 'Channel_name': self.channel = h[-1]
            elif name == 'Nodes' and st.sub is not None: self._nodes(st.sub)
            elif name == 'Signals' and st.sub is not None: self.signals = self._signals(st.sub)
            elif name == 'Diagnostic_signals' and st.sub is not None: self.diag_signals = self._signals(st.sub)
            elif name == 'Frames' and st.sub is not None: self.frames = self._frames(st.sub)
            elif name == 'Diagnostic_frames' and st.sub is not None: self.diag_frames = self._frames(st.sub, diag=True)
            elif name == 'Sporadic_frames' and st.sub is not None:
                for s in st.sub:
                    g = vals(s.head); self.sporadic.append((g[0][0][1], [x[0][1] for x in g[1:] if x]))
            elif name == 'Event_triggered_frames' and st.sub is not None:
                for s in st.sub:
                    g = vals(s.head); self.event.append([v for grp in g for _, v in grp])
            elif name == 'Node_attributes' and st.sub is not None: self._node_attrs(st.sub)
            elif name == 'Schedule_tables' and st.sub is not None: self._schedules(st.sub)
            elif name == 'Signal_encoding_types' and st.sub is not None: self._encodings(st.sub)
            elif name == 'Signal_representation' and st.sub is not None:
                for s in st.sub:
                    g = vals(s.head)
                    enc = g[0][0][1]
                    for grp in g[1:]:
                        if grp: self.sig_enc[grp[0][1]] = enc

    def _nodes(self, sub):
        for s in sub:
            g = vals(s.head)
            key = g[0][0][1]
            if key == 'Master':
                self.master = g[1][0][1]
                if len(g) > 2 and g[2]: self.time_base = num(g[2][0][1])
                if len(g) > 3 and g[3]: self.jitter = num(g[3][0][1])
            elif key == 'Slaves':
                self.slaves = [x[0][1] for x in g[1:] if x]

    def _signals(self, sub):
        out = {}
        for s in sub:
            toks = s.head
            if s.sub is not None:      # array init value: name: size, {a,b}, pub, sub
                g1 = vals(toks)
                name = g1[0][0][1]; size = num(g1[1][0][1])
                init = [num(v) for k, v in s.sub[0].head if k == 'num'] if s.sub else []
                rest = [v for k, v in s.tail if k == 'id']
                # publisher/subscribers follow after the block in the next statement — handled below
                out[name] = dict(size=size, init=init, pub=None, subs=[], _pending=True)
                continue
            g = vals(toks)
            # continuation of an array-init signal (", pub, sub" after the block)
            if out and g and g[0] == [] and any(x.get('_pending') for x in out.values()):
                last = [k for k, x in out.items() if x.get('_pending')][-1]
                ids = [grp[0][1] for grp in g[1:] if grp]
                out[last]['pub'] = ids[0] if ids else None
                out[last]['subs'] = ids[1:]
                out[last].pop('_pending', None)
                continue
            if not g or not g[0]: continue
            name = g[0][0][1]
            try:
                size = num(g[1][0][1]); init = num(g[2][0][1])
            except Exception:
                continue
            ids = [grp[0][1] for grp in g[3:] if grp]
            out[name] = dict(size=size, init=init, pub=ids[0] if ids else None, subs=ids[1:])
        for x in out.values():
            x.pop('_pending', None)
        return out

    def _frames(self, sub, diag=False):
        out = []
        for s in sub:
            if s.sub is None: continue
            g = vals(s.head)
            name = g[0][0][1]
            fid = num(g[1][0][1])
            pub = g[2][0][1] if len(g) > 2 and g[2] else None
            ln = num(g[3][0][1]) if len(g) > 3 and g[3] else 8
            sigs = []
            for ss in s.sub:
                gg = vals(ss.head)
                if len(gg) >= 2 and gg[0] and gg[1]:
                    sigs.append((gg[0][0][1], num(gg[1][0][1])))
            sigs.sort(key=lambda x: x[1])
            out.append(dict(name=name, id=fid, pub=pub, len=ln, sigs=sigs, diag=diag))
        return out

    def _node_attrs(self, sub):
        for s in sub:
            if s.sub is None: continue
            node = s.head[0][1]
            a = {}
            for ss in s.sub:
                g = vals(ss.head)
                if not g or not g[0]: continue
                k = g[0][0][1]
                if ss.sub is not None and k == 'configurable_frames':
                    cf = []
                    for c in ss.sub:
                        gg = vals(c.head)
                        cf.append((gg[0][0][1], num(gg[1][0][1]) if len(gg) > 1 and gg[1] else None))
                    a[k] = cf
                else:
                    a[k] = [' '.join(v for _, v in grp) for grp in g[1:]]
            self.node_attrs[node] = a

    def _schedules(self, sub):
        for s in sub:
            if s.sub is None: continue
            name = s.head[0][1]
            entries = []
            for e in s.sub:
                toks = e.head + ([('p', '{')] + [t for x in e.sub for t in x.head] + [('p', '}')] if e.sub is not None else []) + e.tail
                words = [v for _, v in toks]
                if 'delay' not in words: continue
                di = words.index('delay')
                cmd = ' '.join(words[:di]).replace(' { ', ' {').replace(' }', '}')
                delay = num(words[di + 1])
                entries.append((cmd, delay))
            self.schedules.append((name, entries))

    def _encodings(self, sub):
        for s in sub:
            if s.sub is None: continue
            name = s.head[0][1]
            vs = []
            for e in s.sub:
                g = vals(e.head)
                if not g or not g[0]: continue
                k = g[0][0][1]
                if k == 'logical_value':
                    vs.append(('log', num(g[1][0][1]), g[2][0][1] if len(g) > 2 and g[2] else ''))
                elif k == 'physical_value':
                    unit = g[5][0][1] if len(g) > 5 and g[5] else ''
                    vs.append(('phys', num(g[1][0][1]), num(g[2][0][1]), float(g[3][0][1]), float(g[4][0][1]), unit))
                elif k == 'bcd_value': vs.append(('bcd',))
                elif k == 'ascii_value': vs.append(('ascii',))
            self.encodings[name] = vs

def load(path):
    t = open(path, encoding='utf-8').read()
    return LDF(t)

if __name__ == '__main__':
    import sys
    for p in sys.argv[1:]:
        l = load(p)
        print(p, l.protocol, l.speed, l.master, l.slaves, 'sig', len(l.signals), 'frames', len(l.frames),
              'diag', len(l.diag_frames), 'sched', [(n, len(e)) for n, e in l.schedules], 'enc', len(l.encodings),
              'repr', len(l.sig_enc), 'nodeattr', list(l.node_attrs))
