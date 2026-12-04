const $ = s => document.querySelector(s);
let timer = null;

async function getJSON(u){ const r = await fetch(u); return r.json(); }
async function postJSON(u,b){ const r = await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b||{})}); return r.json(); }

async function loadPorts(){
  const d = await getJSON('/api/ports');
  const sel = $('#port'); sel.innerHTML='';
  if(d.sim){
    $('#simBanner').style.display='block';
    $('#mode').textContent = 'SIMULATOR';
    for(const s of (d.sims||[])){
      const o=document.createElement('option'); o.value='sim:'+s.id; o.textContent='Simuliert: '+s.name; sel.appendChild(o);
    }
  } else {
    $('#mode').textContent = 'HARDWARE';
  }
  if(d.ports && d.ports.length){
    for(const p of d.ports){ const o=document.createElement('option'); o.value=p.device; o.textContent=`${p.device} — ${p.desc||''}`; sel.appendChild(o); }
    $('#hint').textContent = `${d.ports.length} Port(s) gefunden`;
  } else if(!d.sim){
    const o=document.createElement('option'); o.value=''; o.textContent='(kein COM-Port gefunden)'; sel.appendChild(o);
    $('#hint').textContent = 'Kein Adapter gefunden — FTDI anstecken und „Ports neu suchen“.';
  }
}

async function connect(){
  const v = $('#port').value;
  let body;
  if(v.startsWith('sim:')) body = {sim: v.slice(4)};
  else body = {port: v, baud: parseInt($('#baud').value||'9600',10)};
  $('#hint').textContent = 'Verbinde…';
  const r = await postJSON('/api/connect', body);
  if(!r.ok){ $('#hint').textContent = 'Verbunden, aber keine Geräte-Antwort (B2). Verkabelung/Master prüfen.'; }
  else $('#hint').textContent = 'Verbunden.';
  if(!timer) timer = setInterval(refresh, 600);
  refresh();
}

function fmtVal(s){
  if(s.value===null || s.value===undefined || s.value==='') return '—';
  const v = typeof s.value==='number' ? s.value.toLocaleString('de-DE') : s.value;
  return s.unit ? `${v} ${s.unit}` : `${v}`;
}

async function refresh(){
  const st = await getJSON('/api/state');
  $('#connDot').className = 'dot ' + (st.connected?'on':'off');
  $('#connTxt').textContent = st.connected ? 'verbunden' : 'nicht verbunden';
  $('#d_status').textContent = st.connected ? 'verbunden' : '—';
  $('#d_fid').textContent = st.fid ? `${st.fid} / ${st.vid}` : '—';
  $('#d_model').innerHTML = st.model ? `<b>${st.model}</b>` + (st.models&&st.models.length>1?` <span class="muted">(+${st.models.length-1} Varianten)</span>`:'') : '—';
  $('#d_profile').textContent = st.profile || '—';
  $('#d_diag').innerHTML = st.diag_enabled ? '<span class="dot on"></span>frei' : '<span class="dot off"></span>gesperrt';

  // errors
  const ediv = $('#errors');
  if(!st.errors || !st.errors.length){ ediv.innerHTML = '<span class="muted">keine aktiven Fehler</span>'; }
  else {
    ediv.innerHTML = st.errors.map(e=>{
      const t=e.text; const warn = t && t.kind==='Warnung';
      let h = `<div class="err ${warn?'warn':''}"><span class="code">${t?t.kind:'Fehler'} ${e.code}</span> — ${t?(t.user||''):'<span class="muted">Bedeutung siehe Service-Unterlagen des Herstellers</span>'} <span class="muted">[${e.signal}]</span>`;
      if(t){
        if(t.service) h += `<div class="muted" style="margin-top:4px">${t.service}</div>`;
        const hints=[...(t.userhints||[]),...(t.servicehints||[])];
        if(hints.length) h += '<ul>'+hints.map(x=>`<li>${x}</li>`).join('')+'</ul>';
      }
      return h+'</div>';
    }).join('');
  }

  // signals
  const q = ($('#sigSearch').value||'').toLowerCase();
  const rows = Object.values(st.live).sort((a,b)=>(a.order??0)-(b.order??0))
    .filter(s=>!q || (s.label||s.name).toLowerCase().includes(q))
    .map(s=>`<tr><td>${s.label||s.name}</td><td>${fmtVal(s)}</td><td class="num muted">${s.raw}</td></tr>`).join('');
  $('#signals').innerHTML = rows || '<tr><td colspan="3" class="muted">noch keine Werte</td></tr>';

  // Fehlerspeicher
  const el = st.errlog || {};
  $('#elRead').disabled = !st.connected || !el.available || el.busy;
  $('#elClear').disabled = !st.connected || !el.available || el.busy;
  $('#elSave').disabled = !el.size || el.busy;
  $('#elHint').textContent = !st.fid ? '' : !el.available ? 'Für dieses Gerät ist kein Fehlerspeicher bekannt.'
    : el.busy ? `${el.op==='clear'?'Lösche':'Lese'}… ${Math.round((el.progress||0)*100)} %`
    : el.error ? 'Fehler: '+el.error
    : el.gelesen ? `${el.size} Byte gelesen, ${el.entries.filter(e=>!e.leer).length} von ${el.entries.length} Einträgen belegt` : '';
  const zeig = (el.entries||[]).filter(e=>!e.leer);
  $('#elRows').innerHTML = zeig.length ? zeig.map(elZeile).join('')
    : `<tr><td colspan="4" class="muted">${el.gelesen ? 'keine belegten Einträge' : 'noch nicht gelesen'}</td></tr>`;

  $('#log').textContent = (st.log||[]).join('\n');
}

// Ein Fehlerspeicher-Eintrag: Fehler (mit Text, falls lokale Daten da sind), Betriebsstunden, Werte; Rohdaten aufklappbar
function elZeile(e){
  const ort = e.adresse ? ` · ${e.adresse}` : '';
  const werte = (e.werte||[]).filter(w=>w.key!=='betriebszeit'&&w.key!=='fehler').map(w=>`${w.name}: <b>${fmtVal(w)}</b>`).join(' · ');
  const details = werte ? `<span style="font-size:12.5px">${werte}</span><details><summary class="muted">Rohdaten${ort}</summary><span class="mono">${e.hex}</span></details>`
    : `<span class="muted">Aufbau unbekannt – nur Rohdaten${ort}</span><br><span class="mono">${e.hex}</span>`;
  const std = e.stunden!=null ? fmtVal({value:e.stunden, unit:'h'}) : '—';
  const fehler = e.fehler!=null ? `<b>${e.fehler}</b>` + (e.text?`<div class="muted" style="font-size:12px">${e.text}</div>`:'') : '—';
  return `<tr><td class="num">${e.nr}</td><td>${fehler}</td><td class="num">${std}</td><td>${details}</td></tr>`;
}

async function errlog(op){
  if(op==='clear'){
    if(!confirm('Fehlerspeicher LÖSCHEN?\n\nNur nach einer erfolgreichen Reparatur. Das Löschen ersetzt keine Fehlersuche und entriegelt keine aktive Störung.\n\nVorher lesen und als Datei speichern!')) return;
    if(!confirm('Wirklich löschen? Das lässt sich nicht rückgängig machen.')) return;
  }
  const r = await postJSON('/api/errlog', {op, confirm: op==='clear'});
  if(r.error) $('#elHint').textContent = 'Fehler: '+r.error;
  refresh();
}

$('#refresh').onclick = loadPorts;
$('#connect').onclick = connect;
$('#enable').onclick = async()=>{ await postJSON('/api/enable_diag'); refresh(); };
$('#disconnect').onclick = async()=>{ await postJSON('/api/disconnect'); };
$('#sigSearch').oninput = refresh;
$('#elRead').onclick = ()=>errlog('read');
$('#elClear').onclick = ()=>errlog('clear');
$('#elSave').onclick = ()=>{ location.href = '/api/errlog.bin'; };
loadPorts();
