/* portal/formatos-propios.js · LOS FORMATOS DE LA EMPRESA Y LA MATRIZ DE DOCUMENTOS (23/12/2026)
   Marcelo: «si yo quiero agregar mis formatos de mi gestión para que mis compañeros, mis prevencionistas también puedan
   usarlo… codificado y que no varíe su estructura… solamente adjuntar o jalar los archivos y por orden alfabético se
   agregan… con su código de formato (ML2-CJV-SST-FOR-54 Herramienta de poder)… ordenar en general, por grupos o como
   deseen los usuarios… solo plan Gestión para adelante».
   Y: «de los formatos subidos de la gestión o de lo que se utilice del mismo OBRASST, se pueda hacer una matriz de
   documentos master, esas clásicas que te piden en las auditorías, con nomenclatura, versión y fecha de creación,
   ordenado… solo se llena de acuerdo a lo que hay en la app o plataforma».

   · El archivo se guarda TAL CUAL (PDF, Word o Excel): no se convierte ni se toca. Se baja con su código y su nombre.
   · Cada formato es una fila de sst_doc (hoja «fmt-propio») de la obra abierta; su ficha va en «nota» (JSON):
     { c: código, n: nombre, v: versión, f: fecha, g: grupo, o: orden manual, x: extensión, t: peso }.
   · 25/12/2026 · Marcelo: «el usuario sube los archivos desde formatos propios y ahí selecciona que este formato es de inspección, y sale una
     lista desplegable para elegir las opciones dentro del programa de inspecciones». La ficha suma ip (la inspección del programa, u «otra») e ik (el
     formato ya leído, con el que se inspecciona en el celular; vive en sst_estado «formatos», ver portal/insp-prog.js).
   · La matriz no se escribe a mano: junta los formatos propios, los códigos de los registros que emite OBRASST
     (sst_estado «formatos», los mismos que se ponen en la app) y los documentos de gestión guardados en la obra. */
var FPR = { lista:null, orden:'codigo', cola:[], caja:null, mat:null };
var FP_HOJA = 'fmt-propio';
var FP_DESDE = 4;   /* Gestión SST (DC_ORDEN_PLAN) */
var FP_GRUPOS = ['Generales', 'Inducción y capacitación', 'Inspecciones y check list', 'Permisos de trabajo (PETAR)', 'Trabajos de alto riesgo',
  'EPP', 'Emergencias', 'Salud ocupacional', 'Medio ambiente', 'Comité y reuniones', 'Investigación de incidentes'];
var FP_ADIVINA = [
  [/petar|permiso/i, 'Permisos de trabajo (PETAR)'], [/induc|capacita|charla|difusi/i, 'Inducción y capacitación'],
  [/check|inspec|verifica|herramient|equipo|andamio|extintor|botiqu/i, 'Inspecciones y check list'],
  [/altura|caliente|confinad|izaj|excava|zanja|el[eé]ctric|bloqueo/i, 'Trabajos de alto riesgo'], [/\bepp\b|protecci[oó]n personal|kardex/i, 'EPP'],
  [/emergen|simulacr|brigad|evacua|sismo|incendi/i, 'Emergencias'], [/salud|m[eé]dic|emo\b|ergon/i, 'Salud ocupacional'],
  [/ambient|residu|derrame|agua|ruido/i, 'Medio ambiente'], [/comit[eé]|acta|reuni[oó]n/i, 'Comité y reuniones'],
  [/incident|accident|investiga/i, 'Investigación de incidentes']];
/* los registros que emite OBRASST (los mismos nombres de la app: «Códigos de tus formatos») */
var FP_OBRASST = [['constancia', 'Constancia de capacitación'], ['kardex', 'Entrega de EPP (kardex)'], ['reporte', 'Reporte de actos y condiciones'],
  ['amonestacion', 'Amonestación'], ['inspeccion', 'Inspecciones'], ['asistencia', 'Registro de asistencia'], ['induccion', 'Registro de inducción'],
  ['programa', 'Programa de charlas'], ['credencial', 'Credencial de acceso'], ['semanal', 'Reporte semanal de HHT y HHC'], ['ats', 'Análisis de Trabajo Seguro (ATS)'],
  ['iperc', 'IPERC continuo (Anexo Nº 7)'], ['andamio', 'Tarjeta de andamio'], ['petar', 'Permiso de trabajo (PETAR)'], ['msds', 'Registro de hojas MSDS'],
  ['requerimiento', 'Requerimiento de EPP y materiales'], ['aut-sangre', 'Autorización del grupo sanguíneo'], ['acta-comite', 'Acta de reunión de SST'],
  ['charla', 'Reunión de inicio de jornada'], ['chk-herr-lote', 'Check list de herramientas manuales (por lote)'], ['ind-registro', 'Registro de inducción de personal nuevo'],
  ['ind-constancia', 'Constancia de inducción'], ['risst-cargo', 'Cargo de entrega del RISST'], ['ingreso-salida', 'Registro de ingreso y salida de trabajadores'],
  ['tareo', 'Registro de tareo (asistencia y horas hombre)'], ['visitas', 'Registro de visitas'], ['recuento', 'Recuento de personal en una evacuación'],
  ['instructivo-puesto', 'Instructivo de riesgos del puesto'], ['rp-entrega', 'Registro de entrega del instructivo del puesto']];
/* los documentos de gestión que se guardan en la obra (sst_doc) */
var FP_GESTION = { politicas:'Política', risst:'Reglamento Interno de SST (RISST)', 'iperc-lb':'IPERC de línea base', 'pets-ob':'PETS', iperc:'IPERC de línea base', pets:'PETS', estandares:'Estándar', procedim:'Procedimiento',
  'ges-prog':'Programa anual de SST', 'prog-anual':'Programa anual de SST', objetivos:'Objetivos y metas de SST', 'plan-emergencia':'Plan de respuesta ante emergencias',
  'mapa-riesgos':'Mapa de riesgos', comite:'Comité de SST', brigadistas:'Brigadas de emergencia', 'pol-hostigamiento':'Política contra el hostigamiento sexual', organigrama:'Organigrama' };

function _fpE(s){ return typeof esc === 'function' ? esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
/* para qué inspecciones es: lo que dice el formato ya leído (se puede asignar después, en el programa) */
function _fpDe(f){ var x = f.ik && typeof ipwPropias === 'function' ? ipwPropias().filter(function(y){ return y.k === f.ik; })[0] : null, P = x ? (x.pn || []) : (f.ip && f.ip !== '*' ? [f.ip] : []); return P.length ? '📅 ' + _fpE(P[0]) + (P.length > 1 ? ' y ' + (P.length - 1) + ' más' : '') : '⚡ Inspección no programada'; }
function _fpHoy(){ return typeof hoyISO === 'function' ? hoyISO() : new Date().toISOString().slice(0, 10); }
function _fpF(iso){ iso = String(iso || '').slice(0, 10); var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
function _fpNota(d){ try{ var o = JSON.parse(d.nota || '{}'); return (o && typeof o === 'object') ? o : {}; }catch(e){ return {}; } }
function _fpPlanOk(){ return (typeof _dcOrdenPlan === 'function' ? _dcOrdenPlan() : 0) >= FP_DESDE; }
/* ¿la obra lleva inspecciones y ya se sabe su programa? */
function _fpInsp(){ return typeof ipwItems === 'function' && IPW.fmt && IPW.obra === (YO.obra || {}).id; }
function _fpInspOp(sel){
  return '<option value="">No es de inspección</option><optgroup label="Mi programa de inspecciones">' + ipwTodas().map(function(x){ return '<option value="' + _fpE(x.n) + '"' + (sel === x.n ? ' selected' : '') + '>📅 ' + _fpE(x.n) + '</option>'; }).join('') +
    '</optgroup><option value="*"' + (sel === '*' ? ' selected' : '') + '>⚡ De inspección, fuera del programa</option>';
}
/* por el nombre del archivo, la inspección del programa que se le parece */
function _fpInspDe(d){
  if(!_fpInsp()) return ''; var r = d.ip || ipwPara([d.n, (d.file || {}).name])[0] || '';
  return r || (/check ?list|\binsp/i.test(d.n) ? '*' : '');
}
/* leer los puntos del archivo y dejarlo listo para el celular; `f` es la fila ya guardada */
function fpLeerInsp(f, file, sigue){
  var para = f.ip && f.ip !== '*' ? f.ip : '', D = { f:file, para:para, id:f.id, n:f.n, cod:f.c, rev:f.v }, fin = function(k, p){ f.ik = k; f.ip = p || '*'; _fpGuardarNota(f).then(function(){ fpPintar(); if(sigue) sigue(); }, function(){ fpPintar(); if(sigue) sigue(); }); };
  var abre = function(r){ D.r = r; ipwRevisar(D, fin); };
  /* 29/12/2026 · se lee solo, en su misma hoja; si no se pudo, el camino de antes */
  return ipwLee(file, D, fin).then(function(si){ if(si) return; if(ipwEsPapel(file)) return ipwPapel(file, para, {}, D, fin); return _fpLeeAntes(file, f, abre); });
}
function _fpLeeAntes(file, f, abre){
  return inspLeerArchivo(file).then(function(r){ if(r.n) return abre(r); toast('No encontramos puntos en «' + f.n + '»: escríbelos aquí una vez.'); abre({ nombre:f.n, bloques:[['', []]], ignorado:[] }); }, function(e){ toast(ipwMotivo(e)); abre({ nombre:f.n, bloques:[['', []]], ignorado:[] }); });
}
function fpPuntos(f){
  cargarInspProg().then(function(){ return _fpInsp() ? null : ipwTraer(true); }).then(function(){
    var x = f.ik ? ipwPropias().filter(function(y){ return y.k === f.ik; })[0] : null;
    if(x) return ipwRevisar({ x:x }, function(k, p){ if(!k) delete f.ik; f.ip = k ? (p || '*') : ''; _fpGuardarNota(f).then(fpPintar, fpPintar); });
    toast('Leyendo «' + f.n + '»…');
    return fetch(f.url).then(function(r){ return r.ok ? r.blob() : Promise.reject(r.status); }).then(function(b){ return fpLeerInsp(f, new File([b], f.n + '.' + (f.x || 'pdf'), { type:b.type })); });
  }).catch(function(){ toast('No se pudo abrir. Revisa tu conexión.'); });
}
function _fpMsg(t, mal){ var e = document.getElementById('fp-msg'); if(e){ e.textContent = t || ''; e.className = 'msg ' + (mal ? 'mal' : 'gris'); } }

/* «ML2-CJV-SST-FOR-54 Herramienta de poder v02.xlsx» → código, nombre y versión */
function fpLeerNombre(nom){
  var ext = (/\.([a-z0-9]{2,5})$/i.exec(nom) || [])[1] || '', base = String(nom || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').trim();
  var v = '', mv = /[\s\-–(]*\b(?:v|ver|versi[oó]n|rev|revisi[oó]n)\.?\s*0*(\d{1,3})\)?\s*$/i.exec(base);
  if(mv){ v = ('0' + mv[1]).slice(-2); base = base.slice(0, mv.index).trim(); }
  var c = '', mc = /^([A-Za-z0-9]+(?:[-.][A-Za-z0-9]+)+)\s*[-–:.]?\s+(.+)$/.exec(base);
  if(mc && /\d/.test(mc[1]) && /[A-Za-z]/.test(mc[1])){ c = mc[1].toUpperCase(); base = mc[2].trim(); }
  var g = 'Generales'; for(var i = 0; i < FP_ADIVINA.length; i++) if(FP_ADIVINA[i][0].test(base)){ g = FP_ADIVINA[i][1]; break; }
  return { c:c, n:base.charAt(0).toUpperCase() + base.slice(1), v:v || '01', f:_fpHoy(), g:g, x:ext.toLowerCase() };
}

function fpTraer(){
  return traer('sst_doc', '&hoja=eq.' + FP_HOJA + '&select=id,nombre,url,nota,creado&order=creado.asc', 2000).then(function(L){
    FPR.lista = (L || []).map(function(d){ var o = _fpNota(d); o.id = d.id; o.url = d.url; o.creado = d.creado; if(!o.n) o.n = d.nombre || 'Formato'; return o; });
    return FPR.lista;
  });
}
function fpOrdenados(){
  var L = (FPR.lista || []).slice(), cmpC = function(a, b){ return String(a.c || '~').localeCompare(String(b.c || '~'), 'es', { numeric:true }) || String(a.n).localeCompare(String(b.n), 'es'); };
  if(FPR.orden === 'nombre') L.sort(function(a, b){ return String(a.n).localeCompare(String(b.n), 'es'); });
  else if(FPR.orden === 'manual') L.sort(function(a, b){ return ((a.o == null ? 1e9 : +a.o) - (b.o == null ? 1e9 : +b.o)) || cmpC(a, b); });
  else if(FPR.orden === 'grupo') L.sort(function(a, b){ var ga = FP_GRUPOS.indexOf(a.g), gb = FP_GRUPOS.indexOf(b.g); ga = ga < 0 ? 99 : ga; gb = gb < 0 ? 99 : gb; return (ga - gb) || String(a.g || '').localeCompare(String(b.g || ''), 'es') || cmpC(a, b); });
  else L.sort(cmpC);
  return L;
}
function _fpCss(){
  if(document.getElementById('fp-css')) return;
  var st = document.createElement('style'); st.id = 'fp-css';
  st.textContent = '.fp-barra{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 12px}.fp-barra .seg{margin-right:auto}' +
    '.fp-tabla td{vertical-align:middle}.fp-cod{font-family:ui-monospace,Consolas,monospace;font-weight:700;white-space:nowrap}.fp-ext{display:inline-block;min-width:38px;text-align:center;font-size:11px;font-weight:700;border-radius:6px;padding:2px 6px;background:#EEF3F6;color:#0B2A3A}' +
    '.fp-ext.pdf{background:#FDE8E8;color:#9B1C1C}.fp-ext.doc,.fp-ext.docx{background:#E1EFFE;color:#1E429F}.fp-ext.xls,.fp-ext.xlsx,.fp-ext.xlsm{background:#DEF7EC;color:#03543F}' +
    '.fp-grupo td{background:#F4F6F8;font-weight:700;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:#5B6B76}' +
    '.fp-suelta{border:2px dashed #C9D3DA;border-radius:12px;padding:18px;text-align:center;color:#5B6B76;margin-bottom:12px;cursor:pointer}.fp-suelta.sobre{border-color:#F5B700;background:#FFF8DD}' +
    '.fp-cola input,.fp-cola select{width:100%;min-width:0;padding:6px 8px;border:1px solid #C9D3DA;border-radius:7px;font:inherit;font-size:13px}.fp-cola td{padding:4px}' +
    '.fp-acc{white-space:nowrap}.fp-acc button,.fp-acc a{margin-left:4px}';
  document.head.appendChild(st);
}

/* ══ LA VISTA: FORMATOS DE MI EMPRESA ══════════════════════════════════════ */
function fpVista(caja){
  _fpCss(); FPR.caja = caja;
  if(!_fpPlanOk()){
    caja.innerHTML = '<div class="tarj" style="padding:18px"><h3 style="margin-top:0">📂 Formatos de tu empresa</h3>' +
      '<p>Sube tus formatos (PDF, Word o Excel) con su código, y todo tu equipo los usa igual, desde la web y desde la app. ' +
      'Con ellos se arma sola la matriz de documentos para la auditoría.</p><p><b>Está en el plan Gestión SST y en los planes superiores.</b></p>' +
      '<button type="button" class="bt" onclick="ir(\'plan\')">Ver los planes</button></div>';
    return;
  }
  cargando(caja);
  /* el programa de inspecciones y los formatos ya leídos: si no llegan, la lista sale igual */
  var pi = typeof cargarInspProg === 'function' ? cargarInspProg().then(function(){ IPW.anio = String(_fpHoy()).slice(0, 4); return ipwTraer(true); }).catch(function(){ return null; }) : null;
  Promise.all([fpTraer(), pi]).then(function(){ fpPintar(); }, function(e){ fallo(caja, e); });
}
function fpPintar(){
  var caja = FPR.caja; if(!caja || !caja.isConnected) return;
  var L = fpOrdenados(), ult = '';
  var filas = L.map(function(f, i){
    var h = '';
    if(FPR.orden === 'grupo' && f.g !== ult){ ult = f.g; h += '<tr class="fp-grupo"><td colspan="6">' + _fpE(f.g || 'Sin grupo') + '</td></tr>'; }
    return h + '<tr data-id="' + _fpE(f.id) + '"><td class="fp-cod">' + _fpE(f.c || '—') + '</td><td><b>' + _fpE(f.n) + '</b>' + (FPR.orden !== 'grupo' && f.g ? '<br><span class="tenue">' + _fpE(f.g) + '</span>' : '') + (f.ip ? '<br><span class="pill ' + (f.ik ? 'ok' : 'ojo') + '">' + _fpDe(f) + (f.ik ? '' : ' · falta revisar sus puntos') + '</span>' : '') + '</td>' +
      '<td>' + _fpE(f.v || '01') + '</td><td>' + _fpE(_fpF(f.f)) + '</td><td><span class="fp-ext ' + _fpE(f.x || '') + '">' + _fpE(String(f.x || '').toUpperCase() || '—') + '</span></td>' +
      '<td class="fp-acc">' + (FPR.orden === 'manual' ? '<button type="button" class="bt sec chico" data-fp="sube" data-i="' + i + '" aria-label="Subir">↑</button><button type="button" class="bt sec chico" data-fp="baja" data-i="' + i + '" aria-label="Bajar">↓</button>' : '') +
      (f.ip ? '<button type="button" class="bt ' + (f.ik ? 'sec ' : '') + 'chico" data-fp="puntos" data-id="' + _fpE(f.id) + '">' + (f.ik ? 'Sus puntos' : 'Revisar puntos') + '</button>' : '') +
      '<button type="button" class="bt chico" data-fp="bajar" data-id="' + _fpE(f.id) + '">⬇ Descargar</button>' +
      '<button type="button" class="bt sec chico" data-fp="editar" data-id="' + _fpE(f.id) + '">Editar</button></td></tr>';
  }).join('');
  caja.innerHTML = '<div class="aviso">Tus formatos tal como son: se guardan sin tocar su estructura y se descargan con su código. Todo tu equipo los ve aquí y en la app. ' +
      'Con ellos se arma sola la <a href="#docmatriz" onclick="ir(\'docmatriz\');return false">matriz de documentos</a>.</div>' +
    '<label class="fp-suelta" id="fp-suelta" for="fp-arch">📎 <b>Arrastra aquí tus formatos</b> o toca para elegirlos · PDF, Word o Excel, hasta 25 MB cada uno<br>' +
      '<span class="tenue">Si el archivo se llama «ML2-CJV-SST-FOR-54 Herramienta de poder v02.xlsx», el código, el nombre y la versión se leen solos.' + (_fpInsp() ? '<br>¿Es de inspección? Elige de cuál: se llena en el celular, punto por punto.' : '') + '</span></label>' +
    '<input type="file" id="fp-arch" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.xlsm,application/pdf" hidden>' +
    '<div id="fp-cola"></div><div class="msg" id="fp-msg" aria-live="polite"></div>' +
    '<div class="tarj"><div class="tarj-cab"><div><h2>Formatos de la empresa</h2><p class="sub">' + L.length + ' ' + (L.length === 1 ? 'formato' : 'formatos') + '</p></div></div>' +
    '<div class="tarj-cuerpo"><div class="fp-barra"><div class="seg" role="group" aria-label="Ordenar">' +
      [['codigo', 'Por código (A–Z)'], ['nombre', 'Por nombre'], ['grupo', 'Por grupo'], ['manual', 'Mi orden']].map(function(o){
        return '<button type="button" data-ord="' + o[0] + '" class="' + (FPR.orden === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>' +
      '<input type="search" id="fp-q" placeholder="Buscar código o nombre" style="max-width:240px"></div>' +
    (L.length ? '<div class="tabla-caja"><table class="fp-tabla"><thead><tr><th>Código</th><th>Formato</th><th>Versión</th><th>Fecha</th><th>Tipo</th><th></th></tr></thead><tbody>' + filas + '</tbody></table></div>'
      : '<div class="vacio"><b>Todavía no hay formatos</b>Arrastra arriba los de tu sistema de gestión.</div>') + '</div></div>';
  _fpEventos();
  fpPintarCola();
}
function _fpEventos(){
  var caja = FPR.caja, inp = document.getElementById('fp-arch'), su = document.getElementById('fp-suelta');
  inp.onchange = function(){ fpEncolar(inp.files); inp.value = ''; };
  ['dragenter', 'dragover'].forEach(function(t){ su.addEventListener(t, function(ev){ ev.preventDefault(); su.classList.add('sobre'); }); });
  ['dragleave', 'drop'].forEach(function(t){ su.addEventListener(t, function(ev){ ev.preventDefault(); su.classList.remove('sobre'); }); });
  su.addEventListener('drop', function(ev){ if(ev.dataTransfer && ev.dataTransfer.files) fpEncolar(ev.dataTransfer.files); });
  var q = document.getElementById('fp-q');
  q.oninput = function(){ var t = q.value.trim().toLowerCase();
    [].forEach.call(caja.querySelectorAll('.fp-tabla tbody tr[data-id]'), function(tr){ tr.hidden = !!t && tr.textContent.toLowerCase().indexOf(t) < 0; }); };
  caja.onclick = function(ev){
    var o = ev.target.closest('[data-ord]'); if(o){ FPR.orden = o.getAttribute('data-ord'); try{ localStorage.setItem('sstp_fp_orden', FPR.orden); }catch(e){} fpPintar(); return; }
    var b = ev.target.closest('[data-fp]'); if(!b) return;
    var a = b.getAttribute('data-fp'), id = b.getAttribute('data-id'), f = (FPR.lista || []).filter(function(x){ return String(x.id) === String(id); })[0];
    if(a === 'bajar' && f) return fpBajar(f);
    if(a === 'editar' && f) return fpEditar(f); if(a === 'puntos' && f) return fpPuntos(f);
    if(a === 'sube' || a === 'baja') return fpMover(+b.getAttribute('data-i'), a === 'sube' ? -1 : 1);
    if(a === 'quitar-cola'){ FPR.cola.splice(+b.getAttribute('data-i'), 1); fpPintarCola(); return; }
    if(a === 'subir-cola') return fpSubirCola(b);
  };
  caja.oninput = function(ev){ var t = ev.target, i = t.getAttribute('data-ci'), k = t.getAttribute('data-ck'); if(i != null && k && FPR.cola[+i]){ FPR.cola[+i][k] = t.value; if(k === 'ip') FPR.cola[+i].ipT = 1; if(k === 'ip' && t.value){ FPR.cola[+i].g = 'Inspecciones y check list'; var g = caja.querySelector('[data-ci="' + i + '"][data-ck="g"]'); if(g) g.value = FPR.cola[+i].g; } } };
  caja.onchange = caja.oninput;
}
function fpEncolar(files){
  var malos = [];
  [].forEach.call(files || [], function(fl){
    if(!/\.(pdf|docx?|xlsx?|xlsm)$/i.test(fl.name || '')){ malos.push(fl.name + ' (no es PDF, Word ni Excel)'); return; }
    if(fl.size > 25 * 1024 * 1024){ malos.push(fl.name + ' (pesa más de 25 MB)'); return; }
    var d = fpLeerNombre(fl.name); d.file = fl; d.ip = _fpInspDe(d); if(d.ip) d.g = 'Inspecciones y check list'; FPR.cola.push(d);
  });
  FPR.cola.sort(function(a, b){ return String(a.c || a.n).localeCompare(String(b.c || b.n), 'es', { numeric:true }); });
  fpPintarCola();
  _fpMsg(malos.length ? 'No se agregaron: ' + malos.join(', ') + '.' : '', !!malos.length);
}
function fpPintarCola(){
  var c = document.getElementById('fp-cola'); if(!c) return;
  if(!FPR.cola.length){ c.innerHTML = ''; return; }
  var opG = function(sel){ return FP_GRUPOS.map(function(g){ return '<option' + (g === sel ? ' selected' : '') + '>' + _fpE(g) + '</option>'; }).join(''); };
  c.innerHTML = '<div class="tarj"><div class="tarj-cab"><div><h2>Revisa antes de subir</h2><p class="sub">Ordenados por código. Corrige lo que haga falta: así quedan en la lista y en la matriz.</p></div></div>' +
    '<div class="tarj-cuerpo"><div class="tabla-caja"><table class="fp-cola"><thead><tr><th style="min-width:170px">Código</th><th style="min-width:220px">Nombre</th><th style="width:70px">Versión</th><th style="width:140px">Fecha</th><th style="min-width:170px">Grupo</th>' + (_fpInsp() ? '<th style="min-width:190px">¿Es de inspección?</th>' : '') + '<th>Archivo</th><th></th></tr></thead><tbody>' +
    FPR.cola.map(function(d, i){
      return '<tr><td><input data-ci="' + i + '" data-ck="c" value="' + _fpE(d.c) + '" placeholder="Sin código" aria-label="Código"></td>' +
        '<td><input data-ci="' + i + '" data-ck="n" value="' + _fpE(d.n) + '" aria-label="Nombre"></td><td><input data-ci="' + i + '" data-ck="v" value="' + _fpE(d.v) + '" aria-label="Versión"></td>' +
        '<td><input type="date" data-ci="' + i + '" data-ck="f" value="' + _fpE(d.f) + '" aria-label="Fecha"></td><td><select data-ci="' + i + '" data-ck="g" aria-label="Grupo">' + opG(d.g) + '</select></td>' + (_fpInsp() ? '<td><select data-ci="' + i + '" data-ck="ip" aria-label="¿Es de inspección?">' + _fpInspOp(d.ip) + '</select></td>' : '') +
        '<td><span class="fp-ext ' + _fpE(d.x) + '">' + _fpE(d.x.toUpperCase()) + '</span> <span class="tenue">' + _fpE(d.file.name) + '</span></td>' +
        '<td><button type="button" class="bt sec chico" data-fp="quitar-cola" data-i="' + i + '" aria-label="Quitar">✕</button></td></tr>';
    }).join('') + '</tbody></table></div>' +
    '<div class="acciones" style="margin-top:10px"><button type="button" class="bt" data-fp="subir-cola">Subir ' + FPR.cola.length + ' ' + (FPR.cola.length === 1 ? 'formato' : 'formatos') + '</button></div></div></div>';
}
function fpSubirCola(b){
  if(!FPR.cola.length) return;
  var sinNom = FPR.cola.filter(function(d){ return !String(d.n || '').trim(); });
  if(sinNom.length){ _fpMsg('Falta el nombre de ' + sinNom.length + ' formato(s).', true); return; }
  var usados = {}; (FPR.lista || []).forEach(function(f){ if(f.c) usados[String(f.c).toUpperCase()] = f; });
  var rep = FPR.cola.filter(function(d){ return d.c && usados[String(d.c).toUpperCase()]; });
  var sigue = !rep.length ? Promise.resolve(true) : confirmar('Ya hay formatos con ese código', 'Ya hay formatos con ' + (rep.length === 1 ? 'el código ' : 'los códigos ') + rep.map(function(d){ return d.c; }).join(', ') +
    '. Se suben igual, como otra versión: la anterior no se borra.', { si:'Subir igual', no:'Cancelar' });
  sigue.then(function(ok){ if(ok) _fpSubirCola2(b); });
}
function _fpSubirCola2(b){
  b.disabled = true;
  var base = (FPR.lista || []).reduce(function(m, f){ return Math.max(m, +f.o || 0); }, 0), ok = 0, mal = [], cola = FPR.cola.slice(), leer = [];
  var paso = function(i){
    if(i >= cola.length) return Promise.resolve();
    var d = cola[i]; _fpMsg('Subiendo ' + (i + 1) + ' de ' + cola.length + ': ' + (d.c ? d.c + ' ' : '') + d.n + '…');
    return subirArchivoP('formatos', d.file).then(function(url){
      var nota = { c:String(d.c || '').trim(), n:String(d.n).trim(), v:String(d.v || '01').trim(), f:d.f || _fpHoy(), g:d.g, o:base + i + 1, x:d.x, t:d.file.size }; if(d.ip) nota.ip = d.ip;
      return sbPostP('sst_doc', { empresa:YO.obra.id, hoja:FP_HOJA, nombre:(nota.c ? nota.c + ' ' : '') + nota.n, url:url, nota:JSON.stringify(nota) });
    }).then(function(r){ if((d.ip || !d.ipT && /inspecc|general|^$/i.test(d.g || '')) && r && r[0] && r[0].id) leer.push([r[0].id, d.file, !d.ip]); ok++; FPR.cola.splice(FPR.cola.indexOf(d), 1); }, function(e){ mal.push(d.n + (e === 'muy-grande' ? ' (muy grande)' : '')); })
      .then(function(){ return paso(i + 1); });
  };
  paso(0).then(function(){
    b.disabled = false;
    return fpTraer().then(fpPintar).then(function(){
      _fpMsg(ok + ' ' + (ok === 1 ? 'formato subido' : 'formatos subidos') + (mal.length ? '. No se pudieron subir: ' + mal.join(', ') + '. Revisa la conexión y vuelve a tocar «Subir».' : '.'), !!mal.length);
      if(ok && typeof toast === 'function') toast('Listo: ya los ve todo tu equipo');
      /* los de inspección, uno por uno: se leen y se revisan sus puntos */
      var sig = function(){ var q = leer.shift(); if(!q) return; var f = (FPR.lista || []).filter(function(x){ return String(x.id) === String(q[0]); })[0]; if(f) fpLeerInsp(f, q[1], sig); else sig(); };
      if(!_fpInsp() || !leer.length) return; if(leer.length === 1 && !leer[0][2]) return sig();
      /* 29/12/2026 · varios: se leen solos y van a su inspección del programa; después se revisan los que hagan falta */
      var filas = leer.map(function(q){ return (FPR.lista || []).filter(function(x){ return String(x.id) === String(q[0]); })[0] || {}; }), pone = function(O){ return O.ok.reduce(function(c, x){ return c.then(function(){ var f = filas[x.i], y = ipwPropias().filter(function(z){ return z.k === x.k; })[0]; if(!f || !f.id) return; f.ik = x.k; if(leer[x.i][2]) f.g = 'Inspecciones y check list'; f.ip = ((y || {}).pn || [])[0] || '*'; return _fpGuardarNota(f).catch(function(){}); }); }, Promise.resolve()).then(fpPintar); };
      ipwVarios(leer.map(function(q){ return q[1]; }), function(t){ _fpMsg(t); }, filas.map(function(f, i){ return { duda:leer[i][2], id:f.id, n:f.n, c:f.c, v:f.v, para:f.ip && f.ip !== '*' ? f.ip : '' }; })).then(function(O){ _fpMsg(ok + (ok === 1 ? ' formato subido.' : ' formatos subidos.')); if(!O.ok.length && !O.sin.length && !O.mal.length) return; pone(O); ipwVariosFin(O, function(){ pone(O); }); }, function(){ sig(); });
    });
  });
}
function fpBajar(f){
  var nom = ((f.c ? f.c + ' ' : '') + f.n).replace(/[\\/:*?"<>|]+/g, ' ').trim() + (f.x ? '.' + f.x : '');
  if(typeof toast === 'function') toast('Descargando ' + nom + '…');
  fetch(f.url).then(function(r){ return r.ok ? r.blob() : Promise.reject(r.status); })
    .then(function(bl){ if(typeof bajarBlob === 'function') bajarBlob(bl, nom); else window.open(f.url, '_blank', 'noopener'); },
          function(){ window.open(f.url, '_blank', 'noopener'); });
}
function _fpGuardarNota(f){
  var nota = { c:f.c || '', n:f.n, v:f.v || '01', f:f.f || '', g:f.g || 'Generales', o:f.o, x:f.x, t:f.t }; if(f.ip) nota.ip = f.ip; if(f.ik) nota.ik = f.ik;
  return sbFetch(SB.url + '/rest/v1/sst_doc?id=eq.' + encodeURIComponent(f.id), { method:'PATCH', body:JSON.stringify({ nota:JSON.stringify(nota), nombre:(nota.c ? nota.c + ' ' : '') + nota.n }), extra:{ 'Prefer':'return=minimal' } })
    .then(function(r){ return r.ok ? true : Promise.reject(r.status); });
}
function fpMover(i, d){
  var L = fpOrdenados(), j = i + d; if(j < 0 || j >= L.length) return;
  L.forEach(function(f, k){ f.o = k + 1; });
  var a = L[i], b = L[j], t = a.o; a.o = b.o; b.o = t;
  fpPintar();
  Promise.all([_fpGuardarNota(a), _fpGuardarNota(b)]).then(function(){}, function(){ _fpMsg('No se pudo guardar el orden. Revisa la conexión.', true); });
}
function fpEditar(f){
  var opG = FP_GRUPOS.map(function(g){ return '<option' + (g === f.g ? ' selected' : '') + '>' + _fpE(g) + '</option>'; }).join('');
  var h = '<div class="fp-cola" style="display:grid;gap:10px">' +
    '<label>Código<input id="fpe-c" value="' + _fpE(f.c || '') + '"></label><label>Nombre<input id="fpe-n" value="' + _fpE(f.n) + '"></label>' +
    '<label>Versión<input id="fpe-v" value="' + _fpE(f.v || '01') + '"></label><label>Fecha<input type="date" id="fpe-f" value="' + _fpE(String(f.f || '').slice(0, 10)) + '"></label>' +
    '<label>Grupo<select id="fpe-g">' + opG + '</select></label>' + (_fpInsp() && !f.ik ? '<label>¿Es de inspección?<select id="fpe-ip">' + _fpInspOp(f.ip || '') + '</select></label>' : '') + '</div><p class="tenue" style="margin-top:12px">El archivo no se toca. Para una versión nueva, súbela como otro formato con el mismo código.</p>';
  var fondo = document.createElement('div');
  fondo.className = 'fp-modal'; fondo.style.cssText = 'position:fixed;inset:0;background:rgba(8,34,47,.55);z-index:9950;display:flex;align-items:center;justify-content:center;padding:14px';
  fondo.innerHTML = '<div role="dialog" aria-label="Editar formato" style="background:#fff;border-radius:14px;max-width:460px;width:100%;padding:18px;max-height:92vh;overflow:auto"><h3 style="margin-top:0">Editar formato</h3>' + h +
    '<div class="msg" id="fpe-msg"></div><div class="acciones" style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="bt sec" data-e="borrar" style="margin-right:auto">Quitar de la lista</button>' +
    '<button type="button" class="bt sec" data-e="no">Cancelar</button><button type="button" class="bt" data-e="si">Guardar</button></div></div>';
  document.body.appendChild(fondo);
  var cerrar = function(){ fondo.remove(); };
  fondo.onclick = function(ev){
    if(ev.target === fondo) return cerrar();
    var b = ev.target.closest('[data-e]'); if(!b) return; var a = b.getAttribute('data-e'), m = document.getElementById('fpe-msg');
    if(a === 'no') return cerrar();
    if(a === 'borrar'){
      if(b.getAttribute('data-ok') !== '1'){ b.setAttribute('data-ok', '1'); b.textContent = '¿Seguro? Toca otra vez para quitarlo'; return; }
      b.disabled = true;
      return sbDelP('sst_doc?id=eq.' + encodeURIComponent(f.id)).then(function(){ cerrar(); return fpTraer().then(fpPintar); }, function(){ b.disabled = false; m.className = 'msg mal'; m.textContent = 'No se pudo quitar.'; });
    }
    var n = document.getElementById('fpe-n').value.trim(); if(!n){ m.className = 'msg mal'; m.textContent = 'Escribe el nombre.'; return; }
    f.c = document.getElementById('fpe-c').value.trim(); f.n = n; f.v = document.getElementById('fpe-v').value.trim() || '01';
    f.f = document.getElementById('fpe-f').value; f.g = document.getElementById('fpe-g').value;
    var ip = document.getElementById('fpe-ip'), antes = f.ip || ''; if(ip) f.ip = ip.value;
    b.disabled = true;
    _fpGuardarNota(f).then(function(){ cerrar(); fpPintar(); if(ip && f.ip && f.ip !== antes) fpPuntos(f); }, function(){ b.disabled = false; m.className = 'msg mal'; m.textContent = 'No se pudo guardar. Revisa la conexión.'; });
  };
}

/* ══ LA MATRIZ DE DOCUMENTOS (para la auditoría) ═══════════════════════════════ */
/* 30/12/2026 · Marcelo: «se ha creado un Programa de Inspección, pero su código no aparece en la Matriz». El código se buscaba solo en el título del archivo; en lo que se
   arma aquí (programas del año, objetivos, IPERC, PETS…) vive en su ficha, con su versión y su aprobación: de ahí sale primero */
function _fpFicha(d){ var n = _fpNota(d), t = function(v){ return String(v == null || typeof v === 'object' ? '' : v).trim(); }; return { c:t(n.cod || n.codigo).slice(0, 60), v:t(n.ver || n.rev).slice(0, 12), f:/^\d{4}-\d\d-\d\d/.test(t(n.aprob || n.fecha)) ? t(n.aprob || n.fecha).slice(0, 10) : '', tipo:n.k === 'prog' ? t(n.tipo) : '', anio:t(n.anio) }; }
var FP_PROG = { sst:'Programa anual de SST', cap:'Programa de capacitación', insp:'Programa de inspecciones', sim:'Programa de simulacros', camp:'Programa de campañas', mon:'Programa de monitoreo ocupacional', aud:'Programa de auditorías' };
function fpMatrizDatos(){
  var o = YO.obra || {};
  var pF = FPR.lista ? Promise.resolve(FPR.lista) : fpTraer().catch(function(){ return []; });
  var pR = (typeof estadoLeerP === 'function' ? estadoLeerP('formatos') : Promise.resolve(null)).catch(function(){ return null; });
  var hojas = Object.keys(FP_GESTION).concat('ges-objetivos').join(',');
  var pI = typeof cargarInspProg === 'function' ? cargarInspProg().then(function(){ return IPW.obra === (YO.obra || {}).id && IPW.fmt ? 1 : (IPW.anio = IPW.anio || _fpHoy().slice(0, 4), ipwTraer(true)); }).catch(function(){}) : null;
  var pG = traer('sst_doc', '&hoja=in.(' + hojas + ')&select=id,hoja,nombre,url,nota,creado&order=creado.desc', 500).catch(function(){ return []; });
  var pX = traer('sst_doc', '&hoja=like.gst-*&select=id,hoja,nombre,url,nota,creado&order=creado.desc', 300).catch(function(){ return []; });
  return Promise.all([pF, pR, pG, pX, pI]).then(function(r){
    var M = [], propios = {};
    /* los tipos que agregó la empresa a su gestión; y lo armado aquí que ya se publicó entra una sola vez: por su PDF */
    (r[3] || []).forEach(function(d){ if(d.hoja === 'gst-cfg') (_fpNota(d).tipos || []).forEach(function(x){ propios[x.k] = x.n; }); });
    r[2] = (r[2] || []).concat((r[3] || []).filter(function(d){ return d.hoja !== 'gst-cfg' && d.url; })).filter(function(d){ return !(/^(iperc-lb|pets-ob)$/.test(d.hoja) && _fpNota(d).pub); });
    (r[0] || []).forEach(function(f){ M.push({ c:f.c || '', n:f.n, t:'Formato', g:f.g || 'Generales', v:f.v || '01', f:f.f || String(f.creado || '').slice(0, 10), o:'Formato de la empresa', url:f.url }); });
    var it = (r[1] && r[1].valor && r[1].valor.items) || {};
    FP_OBRASST.forEach(function(x){ var y = it[x[0]]; if(y && y.cod) M.push({ c:y.cod, n:x[1], t:'Registro', g:'Registros que emite OBRASST', v:y.rev || '00', f:String(y.fecha || '').slice(0, 10), o:'OBRASST (app y web)', url:'' }); });
    /* los formatos de inspección con código: los de la empresa y los de OBRASST a los que se les puso el suyo */
    var FI = (r[1] && r[1].valor && r[1].valor.insp) || {}, PR = (r[1] && r[1].valor && r[1].valor.propias) || [], ya = {}; (r[0] || []).forEach(function(f){ if(f.ik) ya[f.ik] = 1; });
    Object.keys(FI).forEach(function(k){ var y = FI[k] || {}, x = PR.filter(function(p){ return p && p.k === k; })[0], c = typeof IPW === 'object' && (IPW.cat || []).filter(function(q){ return q.k === k; })[0]; if(!y.cod || ya[k] || (/^mi-/.test(k) && !x)) return;
      M.push({ c:y.cod, n:x ? x.n : (c ? c.n : k.replace(/^chk-/, 'Check list de ').replace(/-/g, ' ').replace(/^./, function(q){ return q.toUpperCase(); })), t:'Formato', g:'Inspecciones y check list', v:y.rev || '00', f:String(y.fecha || (x && x.creado) || '').slice(0, 10), o:x ? 'Formato de la empresa' : 'OBRASST (app y web)', url:'' }); });
    /* los programas del año: uno por tipo y año, con el código de su ficha; su PDF publicado es el mismo documento, no otro */
    var pub = {}; (r[2] || []).forEach(function(d){ var m = d.hoja === 'prog-anual' && /^Armado en OBRASST · programa (\w+) (\d{4})/.exec(String(d.nota || '')); if(m && !pub[m[1] + m[2]]) pub[m[1] + m[2]] = d; });
    var prog = {}; (r[2] || []).forEach(function(d){ if(d.hoja !== 'ges-prog') return; var F = _fpFicha(d), k = F.tipo + F.anio; if(!F.tipo || prog[k]) return; prog[k] = 1; var P = pub[k];
      M.push({ c:F.c, n:(FP_PROG[F.tipo] || 'Programa') + ' ' + F.anio, t:'Programa', g:'Documentos de gestión', v:F.v || '01', f:F.f || String(d.creado || '').slice(0, 10), o:'Programas del año', url:P ? P.url : '', previas:0, prog:[F.tipo, F.anio] }); });
    r[2] = (r[2] || []).filter(function(d){ if(d.hoja === 'ges-prog') return !_fpFicha(d).tipo; var m = d.hoja === 'prog-anual' && /^Armado en OBRASST · programa (\w+) (\d{4})/.exec(String(d.nota || '')); return !(m && prog[m[1] + m[2]]); });
    /* de los documentos de gestión, la última versión de cada tipo (y su historia, contada) */
    var vistos = {};
    (r[2] || []).forEach(function(d){
      var k = d.hoja + '|' + String(d.nombre || '').replace(/\s*·.*$/, ''), Q = _fpFicha(d);
      if(vistos[k]){ vistos[k].previas++; return; }
      var mc = /\b([A-Z]{2,}[A-Z0-9]*(?:-[A-Z0-9]+)+)\b/.exec(String(d.nombre || '')), mv = /\bv(\d{1,3})\b/i.exec(String(d.nombre || ''));
      var fila = { c:Q.c || (mc ? mc[1] : ''), n:String(d.nombre || FP_GESTION[d.hoja] || propios[d.hoja]).replace(/\s*·\s*\d{1,2} de \w+ de \d{4}$/, '').replace(/\s*·\s*v\d{1,3}$/i, '').replace(mc ? mc[1] + ' · ' : '\u0000', '').replace(mc ? ' · ' + mc[1] : '\u0000', ''), t:'Documento', g:'Documentos de gestión', v:Q.v || (mv ? ('0' + mv[1]).slice(-2) : ''), f:Q.f || String(d.creado || '').slice(0, 10), o:FP_GESTION[d.hoja] || propios[d.hoja] || (d.hoja === 'ges-objetivos' ? 'Objetivos y metas de SST' : d.hoja), url:d.url, previas:0 };
      vistos[k] = fila; M.push(fila);
    });
    M.sort(function(a, b){ return (a.c ? 0 : 1) - (b.c ? 0 : 1) || String(a.c).localeCompare(String(b.c), 'es', { numeric:true }) || String(a.n).localeCompare(String(b.n), 'es'); });
    return M;
  });
}
function fpMatriz(caja){
  _fpCss();
  if(!_fpPlanOk()){
    caja.innerHTML = '<div class="tarj" style="padding:18px"><h3 style="margin-top:0">🗂 Matriz de documentos</h3><p>La lista maestra para la auditoría —código, nombre, versión y fecha— armada sola con tus formatos y los documentos de la obra.</p>' +
      '<p><b>Está en el plan Gestión SST y en los planes superiores.</b></p><button type="button" class="bt" onclick="ir(\'plan\')">Ver los planes</button></div>';
    return;
  }
  cargando(caja);
  fpMatrizDatos().then(function(M){
    FPR.mat = M; if(!caja.isConnected) return;
    var sinC = M.filter(function(x){ return !x.c; }).length;
    caja.innerHTML = '<div class="aviso">La lista maestra de documentos, como la pide la auditoría. Se llena sola con lo que hay en la obra: ' +
        'tus <a href="#fprop" onclick="ir(\'fprop\');return false">formatos</a>, los códigos de los registros que emite OBRASST (se ponen en la app, en «Códigos de tus formatos») y los documentos de gestión guardados (política, RISST, IPERC, PETS, programas…).</div>' +
      '<div class="tarj"><div class="tarj-cab"><div><h2>Matriz de documentos</h2><p class="sub">' + M.length + ' documentos' + (sinC ? ' · ' + sinC + ' sin código' : '') + ' · al ' + _fpE(_fpF(_fpHoy())) + '</p></div>' +
        '<div class="acciones"><button type="button" class="bt sec chico" data-m="xls">⬇ Excel</button><button type="button" class="bt chico" data-m="pdf">⬇ PDF</button></div></div>' +
      (M.length ? '<div class="tabla-caja"><table><thead><tr><th>N.°</th><th>Código</th><th>Nombre del documento</th><th>Tipo</th><th>Versión</th><th>Fecha</th><th>Origen</th></tr></thead><tbody>' +
        M.map(function(x, i){ return '<tr><td>' + (i + 1) + '</td><td class="fp-cod">' + (x.c ? _fpE(x.c) : '<span class="pill ojo">Sin código</span>' + (x.prog ? ' <button type="button" class="bt-link" data-mp="' + x.prog.join('|') + '">Ponerlo</button>' : '')) + '</td><td>' + (x.url ? '<a href="' + _fpE(x.url) + '" target="_blank" rel="noopener">' + _fpE(x.n) + '</a>' : _fpE(x.n)) +
          (x.previas ? ' <span class="tenue">(+' + x.previas + ' anteriores)</span>' : '') + '</td><td>' + _fpE(x.t) + '</td><td>' + _fpE(x.v || '—') + '</td><td>' + _fpE(_fpF(x.f) || '—') + '</td><td>' + _fpE(x.o) + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : '<div class="tarj-cuerpo"><div class="vacio"><b>Todavía no hay documentos</b>Sube tus formatos o pon los códigos de los registros de OBRASST.</div></div>') + '</div>';
    caja.onclick = function(ev){ var q = ev.target.closest('[data-mp]'), z; if(q){ z = q.getAttribute('data-mp').split('|'); cargarProgramas().then(function(){ progAbrir(z[0], z[1]); }, function(){ toast('No se pudo abrir. Revisa tu conexión.'); }); return; } var b = ev.target.closest('[data-m]'); if(!b) return; if(b.getAttribute('data-m') === 'xls') fpMatrizExcel(); else fpMatrizPdf(); };
  }, function(e){ fallo(caja, e); });
}
function _fpMatNombre(ext){ var o = YO.obra || {}; return 'Matriz_de_documentos_' + String(o.nombre || 'obra').replace(/[^A-Za-z0-9]+/g, '_').slice(0, 40) + '_' + _fpHoy().replace(/-/g, '') + '.' + ext; }
/* Excel que abre bien en Excel: una tabla HTML con su tipo (sin librerías) */
function fpMatrizExcel(){
  var M = FPR.mat || [], o = YO.obra || {};
  var h = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>' +
    '<table border="1"><tr><th colspan="7" style="font-size:14pt">MATRIZ DE CONTROL DE DOCUMENTOS · ' + _fpE(o.nombre || '') + '</th></tr><tr><td colspan="7">Al ' + _fpE(_fpF(_fpHoy())) + ' · ' + M.length + ' documentos</td></tr>' +
    '<tr style="background:#0B2A3A;color:#fff"><th>N.°</th><th>Código</th><th>Nombre del documento</th><th>Tipo</th><th>Versión</th><th>Fecha</th><th>Origen</th></tr>' +
    M.map(function(x, i){ return '<tr><td>' + (i + 1) + '</td><td style="mso-number-format:\'\\@\'">' + _fpE(x.c || '') + '</td><td>' + _fpE(x.n) + '</td><td>' + _fpE(x.t) + '</td><td style="mso-number-format:\'\\@\'">' + _fpE(x.v || '') + '</td><td>' + _fpE(_fpF(x.f)) + '</td><td>' + _fpE(x.o) + '</td></tr>'; }).join('') +
    '</table></body></html>';
  bajarBlob(new Blob(['\ufeff' + h], { type:'application/vnd.ms-excel' }), _fpMatNombre('xls'));
}
function fpMatrizPdf(){
  var M = FPR.mat || [], o = YO.obra || {};
  var pJ = (window.jspdf && window.jspdf.jsPDF) ? Promise.resolve() : (typeof cargarEvPDF === 'function' ? cargarEvPDF() : Promise.reject('sin_lib'));
  pJ.then(function(){
    var J = window.jspdf.jsPDF, doc = new J({ unit:'mm', format:'a4', orientation:'landscape' }), W = 297, Mg = 12, y = 14;
    var col = [10, 50, 105, 24, 18, 24, 46], cab = ['N.°', 'Código', 'Nombre del documento', 'Tipo', 'Versión', 'Fecha', 'Origen'];
    var tit = function(){ doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text('MATRIZ DE CONTROL DE DOCUMENTOS', Mg, y); doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
      doc.text(String(o.nombre || '') + ' · al ' + _fpF(_fpHoy()) + ' · ' + M.length + ' documentos', Mg, y + 5); y += 10; fila(cab, true); };
    var fila = function(cs, neg){
      doc.setFont('helvetica', neg ? 'bold' : 'normal'); doc.setFontSize(8.5);
      var ls = cs.map(function(c, i){ return doc.splitTextToSize(String(c == null ? '' : c), col[i] - 2.5); }), h = Math.max.apply(null, ls.map(function(l){ return l.length; })) * 3.7 + 2.6;
      if(y + h > 200){ doc.addPage(); y = 14; tit(); }
      var x = Mg; cs.forEach(function(c, i){ if(neg){ doc.setFillColor(11, 42, 58); doc.setTextColor(255); doc.rect(x, y, col[i], h, 'F'); } else { doc.setTextColor(20); doc.setDrawColor(190); doc.rect(x, y, col[i], h); }
        doc.text(ls[i], x + 1.3, y + 3.9); x += col[i]; });
      doc.setTextColor(20); y += h;
    };
    tit();
    M.forEach(function(x, i){ fila([i + 1, x.c || 'Sin código', x.n, x.t, x.v || '—', _fpF(x.f) || '—', x.o], false); });
    var np = doc.getNumberOfPages(); for(var i = 1; i <= np; i++){ doc.setPage(i); doc.setFontSize(8); doc.setTextColor(120); doc.text('Página ' + i + ' de ' + np, W - Mg, 205, { align:'right' }); }
    bajarBlob(doc.output('blob'), _fpMatNombre('pdf'));
  }, function(){ if(typeof toast === 'function') toast('No se pudo armar el PDF. Descárgala en Excel.'); });
}
try{ FPR.orden = localStorage.getItem('sstp_fp_orden') || 'codigo'; }catch(e){}
window.fpVista = fpVista; window.fpMatriz = fpMatriz;
