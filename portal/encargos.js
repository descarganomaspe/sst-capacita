/* OBRASST · el portal · ENCARGOS A MI EQUIPO (24/12/2026)
   Marcelo: «el jefe SST de la principal, solo para sus supervisores, les manda a realizar un informe con todos los puntos de hacer, y lo
   pueden hacer desde el celular, y la subida que hacen, por ejemplo de una inspección, directa a la ruta de la carpeta».
   El jefe arma los puntos una vez (o parte de una plantilla), dice a quién y cada cuánto; el supervisor los llena en la app con foto o
   escáner; aquí se revisa y queda archivado en su carpeta (y en la nube o la PC de la empresa, si la conectó: portal/nube.js).
   Servidor: sql/2026-12-24e-encargos-nube.sql (sst_enc_*). Necesita portal/gesdoc.js. La versión la sella huellas.py (ENCARGOS_VER). */
var ENC = { caja:null, j:null, pide:0, ver:'activos', url:{} };
var ENC_CADA = { una:'Una vez', dia:'Todos los días', semana:'Cada semana', mes:'Cada mes' };
var ENC_TIPO = [['check', 'Cumple / no cumple'], ['foto', 'Foto'], ['texto', 'Texto'], ['numero', 'Número'], ['archivo', 'Archivo o escaneo']];
var ENC_MOT = { titulo:'Ponle un nombre de 4 letras o más.', puntos:'Agrega al menos un punto y que ninguno quede vacío.', para:'Marca a quién se lo encargas.', plazo:'Revisa la fecha límite: desde hoy y hasta un año.', rango:'Encarga y revisa el jefe o el gerente (Rangos del equipo).',
  no_entregado:'Ese informe ya se revisó.', nota:'Escribe qué debe corregir (unas palabras).', tope:'Ya hay 100 encargos abiertos: cierra los que terminaron.' };
/* las plantillas: se cambian antes de mandar; [texto, tipo, obligatorio] */
var ENC_PLANT = [
  { n:'Recorrido diario', c:'inspecciones', cada:'dia', p:['Accesos, circulación y rutas de evacuación libres', 'Orden y limpieza del frente', 'EPP completo y en buen estado', 'Bordes, vanos y ductos protegidos', 'Alto riesgo con PETAR y ATS firmados en el lugar', 'Tableros eléctricos con tapa, diferencial y puesta a tierra', 'Extintores y botiquín a la mano y vigentes', ['Foto general del frente', 'foto'], ['Qué se corrigió en el momento', 'texto', 0]] },
  { n:'Inspección de andamios', c:'inspecciones', cada:'semana', p:['Base firme, nivelada y con placas', 'Verticales, horizontales y diagonales completas', 'Plataforma completa, sin huecos y asegurada', 'Baranda superior, intermedia y rodapié', 'Acceso seguro (escalera interior o adosada)', 'Arriostrado o anclado a la estructura', 'Sin sobrecarga ni material suelto', ['Foto de la tarjeta de operatividad', 'foto'], ['Foto del andamio', 'foto']] },
  { n:'Trabajos en altura', c:'inspecciones', cada:'semana', p:['PETAR y ATS del día en el lugar', 'Arnés, línea de vida y conectores inspeccionados', 'Punto de anclaje definido y resistente', 'Enganchado el 100 % del tiempo', 'Zona de abajo señalizada y restringida', 'Plan de rescate conocido por la cuadrilla', ['Foto del trabajo', 'foto']] },
  { n:'Izaje de cargas', c:'inspecciones', cada:'semana', p:['PETAR y plan de izaje firmados', 'Operador y rigger certificados', 'Eslingas, grilletes y ganchos inspeccionados', 'Radio de giro restringido', 'Terreno y estabilizadores firmes', 'Comunicación por radio o señales', ['Foto de la maniobra', 'foto'], ['Certificado del equipo', 'archivo', 0]] },
  { n:'Excavaciones y zanjas', c:'inspecciones', cada:'dia', p:['PETAR firmado y vigente', 'Talud o entibado según el suelo', 'Material excavado alejado del borde', 'Acceso y salida con escalera', 'Bordes señalizados y con barrera', 'Sin agua acumulada ni grietas', ['Foto de la excavación', 'foto']] },
  { n:'Extintores y botiquines', c:'inspecciones', cada:'mes', p:['Extintores con carga vigente y precinto', 'Extintores señalizados y sin obstáculos', 'Botiquín completo y sin productos vencidos', 'Camilla e inmovilizadores disponibles', ['Cuántos extintores se revisaron', 'numero'], ['Fotos', 'foto']] },
  { n:'Informe semanal', c:'inspecciones', cada:'semana', p:[['Actividades principales de la semana', 'texto'], ['Trabajadores promedio por día', 'numero'], ['Capacitaciones realizadas', 'numero'], ['Actos y condiciones reportados', 'numero'], ['Incidentes o accidentes', 'texto'], ['Lo pendiente para la próxima semana', 'texto'], ['Fotos de la semana', 'foto']] },
  { n:'En blanco', c:'inspecciones', cada:'una', p:[''] }
];
function encMot(j, x){ var k = (j && j.motivo) || ''; return ENC_MOT[k] || gesMotivo(j, x); }
function encEmp(){ return (YO.obra || {}).id; }
/* el periodo en palabras: «24/12», «semana 52», «diciembre 2026» */
function encPer(p){ p = String(p || ''); var m; if(/^\d{4}-\d{2}-\d{2}$/.test(p)) return gesF(p); if((m = /^(\d{4})-S(\d+)$/.exec(p))) return 'semana ' + (+m[2]) + ' de ' + m[1]; if((m = /^(\d{4})-(\d{2})$/.exec(p))) return GES_MES[+m[2] - 1] + ' ' + m[1]; return ''; }
function encPlazo(c){ return c.cada === 'una' ? 'hasta el ' + gesF(c.vence) : ENC_CADA[c.cada].toLowerCase(); }
/* cómo va una persona en el periodo de hoy: [texto, color, detalle, entrega] */
function encEst(c, g, hoy){
  var e = (g.ents || []).filter(function(x){ return x.periodo === c.periodo; })[0];
  if(!e) return c.vence && c.vence < hoy ? ['Fuera de plazo', 'mal', 'era ' + encPlazo(c)] : ['Falta', 'ab', c.vence === hoy ? 'es para hoy' : (c.vence ? 'hasta el ' + gesF(c.vence) : '')];
  var mal = e.mal ? e.mal + (e.mal === 1 ? ' no cumple' : ' no cumplen') : 'todo conforme';
  if(e.estado === 'entregado') return ['Por revisar', 'rev', mal, e];
  if(e.estado === 'observado') return ['Observado', 'obs', 'lo está corrigiendo', e];
  return ['Aprobado', 'ok', mal, e];
}
function encPintar(caja){ _gesCss(); _encCss(); ENC.caja = caja; encTraer(true); }
function encTraer(limpia){
  var c = ENC.caja, n = ++ENC.pide; if(!c) return Promise.resolve();
  if(limpia) c.innerHTML = '<div class="vacio">Cargando…</div>';
  var mal = function(j, e){ if(n === ENC.pide && c.isConnected) c.innerHTML = '<div class="vacio"><b>No se pudo cargar</b>' + esc(encMot(j, e)) + '</div>'; };
  return sbRpc('sst_enc_lista', { p:{ emp:encEmp() } }).then(function(j){
    if(n !== ENC.pide || !c.isConnected) return; if(!j || !j.ok) return mal(j);
    ENC.j = j; if(!GES.j) GES.j = { hoy:j.hoy }; GES.j.carpetas = j.carpetas; GES.j.hoy = j.hoy; encTodo(); }, function(e){ mal(null, e); });
}
function encTodo(){
  var c = ENC.caja, j = ENC.j, M = j.mios || [], E = j.equipo || [], act = E.filter(function(x){ return x.estado !== 'cerrado'; }), cer = E.filter(function(x){ return x.estado === 'cerrado'; }), h = '';
  _cadAcc(j.puede ? '<button type="button" class="bt" id="enc-nuevo">＋ Encargar un informe</button>' : ''); if($('enc-nuevo')) $('enc-nuevo').onclick = function(){ encNuevo(); };
  if(M.length) h += '<div class="tarj"><div class="tarj-cab"><div><h2>Lo que te encargaron</h2><p class="sub">Se llena en la app, desde el celular: con foto, escáner y también sin señal.</p></div></div><ul class="ges-l">' + M.map(function(x){ var e = x.ent; return '<li><div><b>' + esc(x.titulo) + '</b> ' + (e ? gesPill(e.estado === 'observado' ? 'Corrige y vuelve a enviar' : (e.estado === 'aprobado' ? 'Aprobado' : 'Entregado'), e.estado === 'observado' ? 'mal' : (e.estado === 'aprobado' ? 'ok' : 'azul')) : gesPill('Falta', x.vence && x.vence < j.hoy ? 'mal' : 'gris')) +
    '<small>' + esc(ENC_CADA[x.cada]) + (x.vence ? ' · hasta el ' + esc(gesF(x.vence)) : '') + ' · ' + x.puntos.length + (x.puntos.length === 1 ? ' punto' : ' puntos') + (e && e.nota ? ' · «' + esc(e.nota) + '»' : '') + '</small></div>' + (e ? '<button type="button" class="bt sec chico" data-enc-ver="' + esc(e.id) + '">Ver</button>' : '') + '</li>'; }).join('') + '</ul></div>';
  if(j.puede){
    var cola = []; act.forEach(function(x){ (x.gente || []).forEach(function(g){ (g.ents || []).forEach(function(e){ if(e.estado === 'entregado') cola.push({ c:x, g:g, e:e }); }); }); });
    cola.sort(function(a, b){ return String(a.e.entregado).localeCompare(String(b.e.entregado)); }); ENC.cola = cola.map(function(x){ return x.e.id; });
    if(cola.length) h += '<div class="tarj"><div class="tarj-cab"><div><h2>Te toca revisar (' + cola.length + ')</h2><p class="sub">Lo que acaba de enviar tu equipo.</p></div></div><ul class="ges-l">' + cola.slice(0, 20).map(function(x){ return '<li><div><b>' + esc(x.g.nombre) + '</b> · ' + esc(x.c.titulo) + (x.e.mal ? ' ' + gesPill(x.e.mal + (x.e.mal === 1 ? ' no cumple' : ' no cumplen'), 'mal') : ' ' + gesPill('Todo conforme', 'ok')) + '<small>' + (encPer(x.e.periodo) ? esc(encPer(x.e.periodo)) + ' · ' : '') + 'enviado el ' + esc(_cadHora(x.e.entregado)) + (x.e.n > 1 ? ' · corregido' : '') + '</small></div><button type="button" class="bt chico" data-enc-ver="' + esc(x.e.id) + '">Revisar</button></li>'; }).join('') + '</ul></div>';
    if(!E.length) h += '<div class="tarj"><div class="tarj-cuerpo"><h2 style="margin-top:0">Encarga una vez y te llega listo</h2><ol class="ges-pasos"><li><b>Eliges los puntos.</b> De una plantilla (recorrido, andamios, altura, izaje, informe semanal) o los tuyos.</li><li><b>Dices a quién y cada cuánto.</b> Le llega el aviso al celular.</li><li><b>Lo llenan en campo</b> con foto o escáner, también sin señal.</li><li><b>Tú apruebas u observas</b> y el informe queda en su carpeta, por año y mes.</li></ol><button type="button" class="bt" id="enc-nuevo2">＋ Encargar un informe</button></div></div>';
    if(E.length){
      if(cer.length) h += '<div class="ges-tabs" role="tablist">' + [['activos', 'Activos', act.length], ['cerrados', 'Cerrados', cer.length]].map(function(t){ return '<button type="button" role="tab" data-enc-t="' + t[0] + '" aria-selected="' + (ENC.ver === t[0]) + '" class="' + (ENC.ver === t[0] ? 'on' : '') + '">' + t[1] + ' <small>' + t[2] + '</small></button>'; }).join('') + '</div>'; else ENC.ver = 'activos';
      h += (ENC.ver === 'cerrados' ? cer : act).map(function(x){ var G = x.gente || [], ok = 0, C = G.map(function(g){ var s = encEst(x, g, j.hoy), v = s[3] || (g.ents || [])[0]; if(s[3] && s[3].estado !== 'observado') ok++;
          return '<button type="button" class="ges-cel ' + s[1] + '"' + (v ? ' data-enc-ver="' + esc(v.id) + '"' : ' disabled') + '><b>' + esc(g.nombre) + '</b><span>' + esc(s[0]) + (s[2] ? ' · ' + esc(s[2]) : '') + '</span>' + (!s[3] && v ? '<span>ver el último</span>' : '') + '</button>'; }).join('');
        return '<div class="tarj ges-ped"><div class="ges-ped-c"><div><b>' + esc(x.titulo) + '</b><small>' + esc(ENC_CADA[x.cada]) + (x.vence ? ' · hasta el ' + esc(gesF(x.vence)) : '') + ' · ' + x.puntos.length + (x.puntos.length === 1 ? ' punto' : ' puntos') + ' · 📁 ' + esc(gesCarpN(x.carpeta, j.carpetas)) + '</small>' + (x.detalle ? '<small>«' + esc(x.detalle) + '»</small>' : '') + '</div><span class="ges-prog"><b>' + ok + ' de ' + G.length + '</b> <i><u style="width:' + (G.length ? Math.round(100 * ok / G.length) : 0) + '%"></u></i></span></div>' +
          '<div class="ges-ped-l">' + C + '</div><div class="ges-bts" style="margin-top:10px"><button type="button" class="bt sec chico" data-enc-copia="' + esc(x.id) + '">Volver a encargar</button>' + (x.estado !== 'cerrado' ? '<button type="button" class="bt sec chico" data-enc-cierra="' + esc(x.id) + '">Dejar de pedirlo</button>' : '') + '</div></div>'; }).join('');
    }
  }
  if(!h) h = '<div class="vacio"><b>No tienes encargos</b>Cuando tu jefe te encargue un informe, te avisa al celular y sale aquí.</div>';
  c.innerHTML = h;
  var cada = function(s, f){ Array.prototype.forEach.call(c.querySelectorAll(s), function(b){ b.onclick = function(){ f(b); }; }); }, de = function(b, a){ return E.filter(function(x){ return x.id === b.getAttribute(a); })[0]; };
  if($('enc-nuevo2')) $('enc-nuevo2').onclick = function(){ encNuevo(); };
  cada('[data-enc-t]', function(b){ ENC.ver = b.getAttribute('data-enc-t'); encTodo(); });
  cada('[data-enc-ver]', function(b){ encVer(b.getAttribute('data-enc-ver')); });
  cada('[data-enc-copia]', function(b){ encNuevo(de(b, 'data-enc-copia')); });
  cada('[data-enc-cierra]', function(b){ var x = de(b, 'data-enc-cierra'); confirmar('¿Dejas de pedir «' + x.titulo + '»?', 'Sale de la lista de tu equipo. Lo que ya enviaron queda en sus carpetas.', { si:'Dejar de pedirlo' }).then(function(s){ if(s) sbRpc('sst_enc_poner', { p:{ cerrar:x.id } }).then(function(r){ if(!r || !r.ok){ toast(encMot(r)); return; } toast('Listo: ya no se pide.'); encTraer(); }, function(e){ toast(encMot(null, e)); }); }); });
}

/* ══ encargar: de una plantilla o copiando otro ══ */
function encNuevo(de){
  var j = ENC.j, G = j.gente || [], P = [], una = de ? { n:de.titulo, c:de.carpeta, cada:de.cada, p:de.puntos.map(function(x){ return [x.t, x.tipo, x.obl ? 1 : 0]; }) } : null;
  if(G.filter(function(g){ return !g.yo; }).length === 0){ abrirHoja('Encargar un informe', '', '<p>Todavía no hay nadie más en tu equipo. Suma a tus supervisores en <b>Obras y equipo</b> con su correo y vuelve aquí.</p>', '<button type="button" class="bt" id="en-eq">Ir a Obras y equipo</button>'); $('en-eq').onclick = function(){ cerrarHoja(); navegar('equipo'); }; return; }
  var pone = function(x){ P = x.p.map(function(q){ return typeof q === 'string' ? { t:q, tipo:'check', obl:true } : { t:q[0], tipo:q[1] || 'check', obl:q[2] !== 0 }; }); };
  var h = '<div class="ges-chips" id="en-pl" role="group" aria-label="Plantillas">' + ENC_PLANT.map(function(x, i){ return '<button type="button" data-ep="' + i + '" aria-pressed="false">' + esc(x.n) + '</button>'; }).join('') + '</div>' +
    '<div class="campo"><label for="en-t">Qué le encargas</label><input id="en-t" maxlength="120" placeholder="Inspección de andamios de la torre B"></div>' +
    '<div class="campo"><label>Los puntos que debe llenar</label><ul class="enc-ps" id="en-ps"></ul><div class="ges-bts"><button type="button" class="bt sec chico" id="en-mas">＋ Agregar un punto</button><button type="button" class="bt sec chico" id="en-pega">Pegar una lista</button></div><div id="en-pz" hidden><textarea id="en-pt" rows="5" aria-label="Un punto por línea" placeholder="Un punto por línea: cópialos de tu Excel o de tu Word"></textarea><button type="button" class="bt chico" id="en-ps-si">Agregarlos</button></div></div>' +
    '<fieldset class="ges-fs"><legend>A quién</legend><div class="ges-emps" style="padding-left:0">' + G.map(function(g){ return '<label class="ges-op-n"><input type="checkbox" data-eg="' + esc(g.uid) + '"' + (de && (de.gente || []).some(function(z){ return z.uid === g.uid; }) ? ' checked' : '') + '><span>' + esc(g.nombre) + (g.yo ? ' (yo)' : '') + ' <small>' + esc({ gerente:'gerente', jefe:'jefe' }[g.rango] || 'supervisor') + '</small></span></label>'; }).join('') + '</div></fieldset>' +
    '<div class="ges-dos"><div class="campo"><label for="en-c">Cada cuánto</label><select id="en-c">' + Object.keys(ENC_CADA).map(function(k){ return '<option value="' + k + '">' + ENC_CADA[k] + '</option>'; }).join('') + '</select></div><div class="campo" id="en-hz"><label for="en-h">Hasta cuándo</label><input type="date" id="en-h" min="' + esc(j.hoy) + '" value="' + esc(gesMas(2)) + '"></div></div>' +
    '<div class="ges-dos"><div class="campo"><label>En qué carpeta queda</label>' + gesCarpSel('id="en-k"', 'inspecciones', 'Carpeta') + '</div><div class="campo"><label for="en-d">Indicación <small>(opcional)</small></label><input id="en-d" maxlength="400" placeholder="Empieza por el frente norte"></div></div><p class="msg" id="en-m" role="status"></p>';
  abrirHoja('Encargar un informe', 'Le llega el aviso al celular y lo llena desde la app', h, '<button type="button" class="bt" id="en-si">Encargar</button>', { ancha:true, id:'enc-nuevo' });
  gesCarpAtar($('hoja-cuerpo'));
  var msg = function(t){ $('en-m').textContent = t; $('en-m').className = 'msg mal'; }, cad = function(){ $('en-hz').hidden = $('en-c').value !== 'una'; };
  var pinta = function(foco){ $('en-ps').innerHTML = P.map(function(x, i){ return '<li><span class="enc-n">' + (i + 1) + '</span><input data-pt="' + i + '" maxlength="200" value="' + esc(x.t) + '" aria-label="Punto ' + (i + 1) + '" placeholder="Qué debe revisar o escribir"><select data-pk="' + i + '" aria-label="Cómo responde el punto ' + (i + 1) + '">' + ENC_TIPO.map(function(t){ return '<option value="' + t[0] + '"' + (t[0] === x.tipo ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select><label class="enc-ob"><input type="checkbox" data-po="' + i + '"' + (x.obl ? ' checked' : '') + '> Obligatorio</label><button type="button" class="enc-x" data-px="' + i + '" aria-label="Quitar el punto ' + (i + 1) + '">×</button></li>'; }).join('');
    var L = $('en-ps'), q = function(s, ev, f){ Array.prototype.forEach.call(L.querySelectorAll('[' + s + ']'), function(b){ b[ev] = function(){ f(+b.getAttribute(s), b); }; }); };
    q('data-pt', 'oninput', function(i, b){ P[i].t = b.value; }); q('data-pk', 'onchange', function(i, b){ P[i].tipo = b.value; }); q('data-po', 'onchange', function(i, b){ P[i].obl = b.checked; }); q('data-px', 'onclick', function(i){ P.splice(i, 1); pinta(); });
    Array.prototype.forEach.call(L.querySelectorAll('[data-pt]'), function(b){ b.onkeydown = function(ev){ if(ev.key === 'Enter'){ ev.preventDefault(); P.splice(+b.getAttribute('data-pt') + 1, 0, { t:'', tipo:'check', obl:true }); pinta(+b.getAttribute('data-pt') + 1); } }; });
    if(foco != null){ var f = L.querySelector('[data-pt="' + foco + '"]'); if(f) f.focus(); } };
  var usa = function(x, i){ pone(x); if(x.n !== 'En blanco') $('en-t').value = x.n; $('en-c').value = x.cada; if($('en-k').querySelector('option[value="' + x.c + '"]')) $('en-k').value = x.c; cad(); pinta(); Array.prototype.forEach.call($('en-pl').children, function(b, k){ b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); }); };
  Array.prototype.forEach.call($('en-pl').children, function(b, i){ b.onclick = function(){ usa(ENC_PLANT[i], i); }; });
  if(una){ usa(una, -1); $('en-d').value = de.detalle || ''; } else usa(ENC_PLANT[0], 0);
  $('en-c').onchange = cad; $('en-mas').onclick = function(){ P.push({ t:'', tipo:'check', obl:true }); pinta(P.length - 1); };
  $('en-pega').onclick = function(){ $('en-pz').hidden = !$('en-pz').hidden; if(!$('en-pz').hidden) $('en-pt').focus(); };
  $('en-ps-si').onclick = function(){ var N = $('en-pt').value.split(/\n/).map(function(t){ return t.replace(/\t+/g, ' ').replace(/^\s*(?:\d+[.)-]+|[-•*·])\s*/, '').trim(); }).filter(Boolean).slice(0, 60); if(!N.length) return; P = P.filter(function(x){ return x.t.trim(); }).concat(N.map(function(t){ return { t:t.slice(0, 200), tipo:'check', obl:true }; })).slice(0, 60); $('en-pt').value = ''; $('en-pz').hidden = true; pinta(); };
  $('en-si').onclick = function(){
    var A = Array.prototype.filter.call(document.querySelectorAll('[data-eg]'), function(x){ return x.checked; }).map(function(x){ return x.getAttribute('data-eg'); }), Q = P.filter(function(x){ return x.t.trim(); });
    if($('en-t').value.trim().length < 4) return msg(ENC_MOT.titulo); if(!Q.length) return msg(ENC_MOT.puntos); if(!A.length) return msg(ENC_MOT.para);
    var b = $('en-si'); b.disabled = true;
    sbRpc('sst_enc_poner', { p:{ emp:encEmp(), titulo:$('en-t').value.trim(), detalle:$('en-d').value.trim() || null, puntos:Q, carpeta:$('en-k').value, cada:$('en-c').value, hasta:$('en-c').value === 'una' ? $('en-h').value : null, para:A, n:cadYo() } }).then(function(r){
      if(!r || !r.ok){ b.disabled = false; return msg(encMot(r)); } cerrarHoja(); toast('Encargado: ya le avisamos a ' + A.length + (A.length === 1 ? ' persona' : ' personas')); encTraer(); }, function(e){ b.disabled = false; msg(encMot(null, e)); }); };
}

/* ══ ver y revisar un informe ══ */
function encFoto(p){
  if(!p || String(p).indexOf('demo') === 0) return Promise.resolve('');
  if(!ENC.url[p]) ENC.url[p] = sbFetch(SB.url + '/storage/v1/object/authenticated/gestion/' + String(p).split('/').map(encodeURIComponent).join('/'), { method:'GET' }).then(function(r){ return r.ok ? r.blob() : Promise.reject(r.status); }).then(function(b){ return /^image\//.test(b.type) ? URL.createObjectURL(b) : ''; });
  return ENC.url[p].catch(function(){ delete ENC.url[p]; return ''; });
}
function encVer(id){
  _gesCss(); _encCss(); abrirHoja('Informe', 'Cargando…', '<div class="vacio">Cargando…</div>', '', { ancha:true, id:'enc-' + id });
  sbRpc('sst_enc_ver', { p:{ id:id } }).then(function(j){
    if(!HOJA.abierta || HOJA.id !== 'enc-' + id) return;
    if(!j || !j.ok){ $('hoja-cuerpo').innerHTML = '<div class="aviso mal">' + esc(encMot(j)) + '</div>'; return; }
    var e = j.ent, c = j.encargo, R = e.resp || {}, F = [], E = { entregado:['Por revisar', 'azul'], aprobado:['Aprobado', 'ok'], observado:['Observado', 'mal'] }[e.estado];
    $('hoja-t').textContent = c.titulo; $('hoja-s').textContent = [e.nombre, encPer(e.periodo), 'enviado el ' + _cadHora(e.entregado)].filter(Boolean).join(' · ');
    var h = '<div class="ges-bts" style="margin-bottom:12px">' + gesPill(E[0], E[1]) + (e.mal ? gesPill(e.mal + (e.mal === 1 ? ' punto no cumple' : ' puntos no cumplen'), 'mal') : '') + (e.revisado_nombre ? '<small class="tenue">por ' + esc(e.revisado_nombre) + ' el ' + esc(_cadHora(e.revisado)) + '</small>' : '') + '</div>' + (e.nota ? '<div class="aviso' + (e.estado === 'observado' ? ' mal' : '') + '" style="margin:0 0 12px">«' + esc(e.nota) + '»</div>' : '') +
      '<ol class="enc-r">' + c.puntos.map(function(p){ var r = R[p.k] || {}, v = p.tipo === 'check' ? ({ si:['Cumple', 'ok'], no:['No cumple', 'mal'], na:['No aplica', 'gris'] }[r.v] || ['Sin responder', 'gris']) : null;
        return '<li class="' + (r.v === 'no' && p.tipo === 'check' ? 'mal' : '') + '"><div class="enc-r-c"><b>' + esc(p.t) + '</b>' + (v ? gesPill(v[0], v[1]) : '') + '</div>' + (!v && r.v ? '<p>' + esc(r.v) + '</p>' : '') + (r.t ? '<p>' + esc(r.t) + '</p>' : '') + (!v && !r.v && !(r.f || []).length ? '<p class="ges-na">Sin responder</p>' : '') +
          ((r.f || []).length ? '<div class="enc-fs">' + r.f.map(function(f){ F.push(f); return '<button type="button" data-ef="' + (F.length - 1) + '" aria-label="Abrir el archivo">📎</button>'; }).join('') + '</div>' : '') + '</li>'; }).join('') + '</ol>' +
      '<ul class="ges-arch">' + (e.archivos || []).filter(function(x){ return F.indexOf(x.p) < 0; }).map(function(x, i){ return '<li><span>📄 ' + esc(x.n) + '</span><button type="button" class="bt sec chico" data-ea="' + esc(x.p) + '">Abrir</button></li>'; }).join('') + '</ul><p class="msg" id="ev-m" role="status"></p>';
    $('hoja-cuerpo').innerHTML = h;
    var nom = function(p){ return ((e.archivos || []).filter(function(x){ return x.p === p; })[0] || {}).n || String(p).split('/').pop().replace(/^[a-z0-9]+-/, '') || 'archivo'; };
    Array.prototype.forEach.call(document.querySelectorAll('[data-ef]'), function(b){ var p = F[+b.getAttribute('data-ef')]; b.onclick = function(){ gesAbrirArch({ p:p, n:nom(p) }); }; encFoto(p).then(function(u){ if(u && b.isConnected) b.innerHTML = '<img src="' + esc(u) + '" alt="Foto del punto">'; }); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-ea]'), function(b){ b.onclick = function(){ gesAbrirArch({ p:b.getAttribute('data-ea'), n:nom(b.getAttribute('data-ea')) }); }; });
    if(!j.revisa) return;
    $('hoja').insertAdjacentHTML('beforeend', '<div class="hoja-pie" id="hoja-pie"><button type="button" class="bt" id="ev-ok">Aprobar</button><button type="button" class="bt sec" id="ev-no">Pedir que lo corrija</button></div>');
    var rev = function(p, t){ p.id = id; p.n = cadYo(); return sbRpc('sst_enc_revisar', { p:p }).then(function(r){ if(!r || !r.ok){ toast(encMot(r)); if($('ev-ok')) $('ev-ok').disabled = false; return; } if(typeof nubeYa === 'function') nubeYa(); var Q = (ENC.cola || []).filter(function(x){ return x !== id; }); ENC.cola = Q; if(ENC.caja && ENC.caja.isConnected) encTraer(); if(GES.caja && GES.caja.isConnected && GES.vista === 'carp') gesCarpetas($('ges-c'), GES.j, GES.lado === 'abajo'); if(Q.length){ toast(t + ' Siguiente informe.'); encVer(Q[0]); } else { cerrarHoja(); toast(t); } }, function(x){ toast(encMot(null, x)); if($('ev-ok')) $('ev-ok').disabled = false; }); };
    $('ev-ok').onclick = function(){ this.disabled = true; rev({ ok:true }, 'Aprobado: quedó en su carpeta.'); };
    $('ev-no').onclick = function(){ preguntar('Pedir que lo corrija', 'Le llega al celular. Corrige solo lo que falta y lo vuelve a enviar.', { etiqueta:'Qué debe corregir', maximo:300, minimo:8, corto:ENC_MOT.nota }, { si:'Enviar' }).then(function(v){ if(v) rev({ ok:false, nota:v }, 'Listo: ya le avisamos.'); }); };
  }, function(x){ if(HOJA.abierta && HOJA.id === 'enc-' + id) $('hoja-cuerpo').innerHTML = '<div class="aviso mal">' + esc(encMot(null, x)) + '</div>'; });
}
function _encCss(){
  if($('enc-css')) return; var s = document.createElement('style'); s.id = 'enc-css';
  s.textContent = ['.enc-ps{list-style:none;margin:0 0 8px;padding:0}.enc-ps li{display:grid;grid-template-columns:22px minmax(0,1fr) 196px auto 30px;gap:8px;align-items:center;padding:5px 0}.enc-ps input[data-pt],.enc-ps select{margin:0}.enc-n{color:var(--gris);font-size:13px;text-align:right}.enc-ob{display:flex;gap:6px;align-items:center;font-size:13px;margin:0;font-weight:400;white-space:nowrap}.enc-ob input{width:auto;margin:0}.enc-x{border:0;background:none;font-size:20px;line-height:1;color:var(--gris);cursor:pointer;padding:4px}',
    '#en-pz{margin-top:10px}#en-pz[hidden]{display:none}#en-pz .bt{margin-top:6px}.ges-cel:disabled{cursor:default}.ges-cel span{display:block}',
    '.enc-r{margin:0;padding:0;list-style:none;counter-reset:p}.enc-r li{padding:11px 0;border-top:1px solid var(--raya)}.enc-r li:first-child{border-top:0}.enc-r-c{display:flex;gap:12px;justify-content:space-between;align-items:flex-start}.enc-r-c b{font-weight:600}.enc-r-c .pill{flex:none}.enc-r p{margin:5px 0 0;font-size:14px;white-space:pre-wrap;overflow-wrap:anywhere}.enc-r li.mal .enc-r-c b{color:var(--mal)}',
    '.enc-fs{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.enc-fs button{width:104px;height:78px;border:1px solid var(--raya);border-radius:9px;background:var(--fondo);padding:0;overflow:hidden;cursor:pointer;font-size:22px}.enc-fs img{width:100%;height:100%;object-fit:cover;display:block}',
    '@media(max-width:640px){.enc-ps li{grid-template-columns:20px minmax(0,1fr) 30px;row-gap:4px;border-top:1px solid var(--raya);padding:9px 0}.enc-ps select{grid-column:2/4}.enc-ob{grid-column:2/4}.enc-ps .enc-x{grid-row:1;grid-column:3}}'].join('\n');
  document.head.appendChild(s);
}
