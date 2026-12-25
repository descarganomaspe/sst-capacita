/* OBRASST · el portal · LOS SUPERVISORES DE CONTRATISTAS, DE PUNTA A PUNTA (30/12/2026)
   Marcelo: «si la obra ya está andando, de golpe llegan 30 subcontratas… que sea fácil su subida»; «si es nuevo, mandarlo a entrevistar por un supervisor del
   principal… unas preguntas con QR… la nota no la ve… aprobado o desaprobado, y sale en PDF en su legajo»; «los que ya están tienen sus CV, sus evaluaciones,
   un Excel: que no suban uno por uno, quizás una carpeta con subcarpetas… copiar los archivos, no jalarlos»; «para qué frente va, el nombre de la subcontrata,
   cuánto va en el proyecto y cuánto en la subcontrata»; «si ya no pertenece a una subcontrata, libre, y si ha sido bueno, tenerlo en cuenta».
   Un solo camino, que se lee en las pestañas: por entrevistar → habilitado → activo → libre. Cada fila tiene un solo botón: lo que toca hacer.
   Servidor: sql/2026-12-30-11-supervisores.sql. Necesita cumple.js (evaluación), informe-sub.js (archivos privados) y sup-pdf.js. La versión la sella huellas.py. */
var LGJ = { caja:null, j:null, S:null, E:null, L:[], f:{ q:'', e:'', x:'' }, n:0 };
var LGJ_EST = { postula:['Por entrevistar', 'ojo'], habilitado:['Habilitado', 'azul'], activo:['Activo', 'ok'], libre:['Libre', 'gris'], no:['No habilitado', 'mal'] };
var LGJ_DOC = [['cv', 'CV'], ['titulo', 'Título o colegiatura'], ['capacitacion', 'Certificado o capacitación'], ['desempeno', 'Evaluación de desempeño'], ['otro', 'Otro documento']];
var LGJ_REC = { si:['Volvería a trabajar', 'ok'], reserva:['Con reservas', 'ojo'], no:['No volvería', 'mal'] };
var LGJ_MOT = { nombre:'Escribe su nombre y apellido.', fechas:'Revisa las fechas.', doc:'Revisa el documento de identidad.', doc_repetido:'Ya hay otro legajo con ese documento.', motivo:'Escribe el motivo (unas palabras).', solo_jefes:'Eso lo hace el jefe o el gerente.', url:'El archivo no subió bien: vuelve a intentarlo.', nota_prev:'La nota va de 0 a 100.',
  firma:'Falta tu firma.', no_rendida:'Todavía no responde sus preguntas.', ya_cerrada:'Ya tiene su resultado.', pregunta:'Revisa las preguntas: cada una con 2 respuestas o más y una marcada como correcta.', pocas:'Deja al menos 3 preguntas.', 'muy-grande':'El archivo pesa más de 25 MB.', ya_presentado:'Ya lo presentaste: espera su entrevista.', ya_esta:'Ya está habilitado en esta obra.', acepta:'Marca la casilla para continuar.' };
function legMot(j, e){ var k = (j && j.motivo) || (typeof e === 'string' ? e : ''); return LGJ_MOT[k] || cumMotivo(j, e); }
function legRpc(fn, p){ return sbRpc(fn, { p:Object.assign({ emp:YO.obra.id }, p || {}) }).then(function(j){ if(!j || !j.ok) throw { j:j }; return j; }); }
function legFallo(e){ return legMot(e && e.j, e && e.j ? null : e); }
function legN(t){ return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function legHoy(){ return (LGJ.j && LGJ.j.hoy) || hoyISO(); }
function legDias(a, b){ if(!a) return null; var d = Math.round((Date.parse((b || legHoy()) + 'T12:00:00Z') - Date.parse(String(a).slice(0, 10) + 'T12:00:00Z')) / 864e5); return isNaN(d) ? null : d; }
/* «1 año 3 meses», «5 meses», «12 días» */
function legTiempo(a, b){ var d = legDias(a, b); if(d == null) return ''; if(d < 0) return 'desde el ' + _cumF(a); if(d < 31) return _cumPl(Math.max(1, d), 'día', 'días'); var m = Math.floor(d / 30.44), y = Math.floor(m / 12); m = m % 12; return y ? _cumPl(y, 'año', 'años') + (m ? ' ' + _cumPl(m, 'mes', 'meses') : '') : _cumPl(m, 'mes', 'meses'); }
function legPill(t, c){ return '<span class="pill ' + (c || 'gris') + '">' + esc(t) + '</span>'; }

/* ══ juntar: los que ya usan OBRASST (salen solos de cada subcontrata) y los del legajo, una fila por persona ══ */
function legJunta(j, S){
  var L = [], por = {}, U = {};
  (S.l || []).forEach(function(s){ if(s.uid) U[s.uid] = s; });
  (j.supervisores || []).forEach(function(x){
    var g = por[x.uid] || (por[x.uid] = { uid:x.uid, F:[] }); g.F.push(x);
  });
  Object.keys(por).forEach(function(u){
    var F = por[u].F.sort(function(a, b){ return (b.activo - a.activo) || String(b.desde).localeCompare(String(a.desde)); }), x = F[0], s = U[u] || null;
    L.push({ id:s && s.id, uid:u, evuid:u, emp:x.emp, enlace:(s && s.enlace) || x.enlace, nombre:(s && s.nombre) || x.nombre, empresa:(s && s.empresa) || x.empresa, cargo:s && s.cargo, doc:s && s.doc, cel:s && s.cel, correo:s && s.correo, s:s, m:x,
      frente:(s && s.frente) || (x.frentes || []).join(', '), ingreso:(s && s.ingreso) || x.desde, proyecto:(s && s.proyecto) || F.reduce(function(a, q){ return !a || q.desde < a ? q.desde : a; }, ''), salida:(s && s.salida) || x.hasta || null,
      estado:s && s.estado && s.estado !== 'activo' ? s.estado : (x.activo ? 'activo' : 'libre'), ev:x.ev || {}, hist:F.slice(1).map(function(q){ return { e:q.empresa, d:q.desde, h:q.hasta }; }).concat((s && s.historia) || []) });
  });
  (S.l || []).forEach(function(s){ if(s.uid && por[s.uid]) return;
    L.push({ id:s.id, uid:s.uid || null, evuid:s.uid || s.id, emp:s.emp || YO.obra.id, enlace:s.enlace, nombre:s.nombre, empresa:s.empresa || '', cargo:s.cargo, doc:s.doc, cel:s.cel, correo:s.correo, s:s, m:null, frente:s.frente || '', ingreso:s.ingreso, proyecto:s.proyecto, salida:s.salida, estado:s.estado, ev:s.ev || {}, hist:s.historia || [] }); });
  var O = { postula:0, habilitado:1, activo:2, libre:3, no:4 };
  return L.sort(function(a, b){ return (O[a.estado] - O[b.estado]) || String(a.nombre).localeCompare(String(b.nombre)); });
}
function legPintar(caja){
  _legCss(); LGJ.caja = caja; _cumTitulo();
  _cumAcc((cumManda() ? '<button type="button" class="bt" id="lg-mas">＋ Agregar</button><button type="button" class="bt sec" id="lg-trae">⬆ Traer los que ya tengo</button>' : '') + '<button type="button" class="bt sec" id="lg-op">Más opciones</button>');
  if($('lg-mas')) $('lg-mas').onclick = function(){ legNuevo(); }; if($('lg-trae')) $('lg-trae').onclick = legTraer; $('lg-op').onclick = legOpciones;
  caja.innerHTML = '<div class="vacio">Cargando…</div>'; return legRecarga();
}
function legRecarga(){
  var n = ++LGJ.n, v = VISTA.actual;
  return Promise.all([sbRpc('sst_cad_supervisores', { p:{ emp:YO.obra.id } }), legRpc('sst_sup_lista'), legRpc('sst_ent_lista')]).then(function(R){
    var c = LGJ.caja; if(n !== LGJ.n || !c || !c.isConnected || VISTA.actual !== v) return;
    if(!R[0] || !R[0].ok){ c.innerHTML = cumVacio('No se pudo cargar', cumMotivo(R[0])); return; }
    LGJ.j = R[0]; LGJ.S = R[1]; LGJ.E = R[2]; if(_cumDemo() && CUM.demoSup) LGJ.j.cfg = CUM.demoSup; CUM.ult.sup = LGJ.j; LGJ.L = legJunta(R[0], R[1]); legTabla();
  }, function(e){ var c = LGJ.caja; if(n !== LGJ.n || !c || !c.isConnected) return;
    if(e === 404 && typeof cumSupViejo === 'function'){ cumSupViejo(c); return; } c.innerHTML = cumVacio('No se pudo cargar', legFallo(e)); });
}
/* la entrevista de una persona: la que está en curso */
function legEnt(x){ var q = ((LGJ.E || {}).l || []).filter(function(z){ return z.sup === x.id; })[0]; return (q && q.e) || (x.s && x.s.ent) || null; }
/* lo que toca hacer con cada uno: un solo botón */
function legToca(x){
  var e = legEnt(x);
  if(x.estado === 'postula') return !e || e.estado === 'cerrada' ? ['cita', 'Asignar entrevista', 1] : (e.estado === 'rendida' ? ['ent', 'Dar resultado', 1] : ['ent', 'Entrevistar', 1]);
  if(x.estado === 'libre' || x.estado === 'no') return ['ver', 'Ver legajo'];
  return ['eval', 'Evaluar'];
}
function legTabla(){
  var c = LGJ.caja, f = LGJ.f, T = LGJ.S.todo, A = LGJ.L, N = {}; A.forEach(function(x){ N[x.estado] = (N[x.estado] || 0) + 1; });
  if(!A.length){ c.innerHTML = legVacio(); legVacioAtar(); return; }
  var act = A.filter(function(x){ return x.estado === 'activo' || x.estado === 'habilitado'; }), sinCv = T ? act.filter(function(x){ return !legDocs(x, 'cv').length; }).length : 0, mes = A.filter(function(x){ return x.estado === 'activo' && x.ev && x.ev.ult && String(x.ev.ult).slice(0, 7) === legHoy().slice(0, 7); }).length, cp = N.activo || 0;
  var emps = A.map(function(x){ return x.empresa || ''; }).filter(function(x, i, l){ return x && l.indexOf(x) === i; }).sort();
  var L = A.filter(function(x){ return (!f.x || x.estado === f.x) && (!f.e || x.empresa === f.e) && (!f.q || legN([x.nombre, x.empresa, x.frente, x.doc, x.cargo].join(' ')).indexOf(legN(f.q)) > -1); });
  var h = '<div class="lg-pasos" role="tablist" aria-label="En qué está cada uno">' + [['', 'Todos', A.length, 'todo tu equipo de contratistas'], ['postula', 'Por entrevistar', N.postula || 0, 'recién llegan'], ['habilitado', 'Habilitados', N.habilitado || 0, 'aprobados, aún no ingresan'], ['activo', 'Activos', N.activo || 0, 'trabajando hoy'], ['libre', 'Libres', N.libre || 0, 'ya no están en una subcontrata']].concat(N.no ? [['no', 'No habilitados', N.no, 'no aprobaron']] : []).map(function(p){
      return '<button type="button" role="tab" aria-selected="' + (f.x === p[0]) + '" data-lx="' + p[0] + '"><b>' + p[2] + '</b><span>' + p[1] + '</span><small>' + p[3] + '</small></button>'; }).join('') + '</div>';
  var av = []; if(T && sinCv) av.push('<b>' + sinCv + '</b> sin CV'); if(T && cp && mes < cp) av.push('<b>' + (cp - mes) + '</b> sin evaluar este mes');
  if(av.length) h += '<div class="aviso" style="margin:0 0 14px">Falta: ' + av.join(' · ') + '.' + (sinCv ? ' <button type="button" class="cum-lk" id="lg-pide">Pedírselo a las subcontratas</button>' : '') + '</div>';
  h += '<div class="tarj"><div class="cum-filtros"><input type="search" id="lg-q" placeholder="Nombre, documento, subcontrata o frente…" aria-label="Buscar supervisor" value="' + esc(f.q) + '">' + (emps.length > 1 ? '<select id="lg-e" aria-label="Subcontrata"><option value="">Todas las subcontratas</option>' + emps.map(function(e){ return '<option' + (e === f.e ? ' selected' : '') + '>' + esc(e) + '</option>'; }).join('') + '</select>' : '') + '</div>';
  if(!L.length) h += '<div class="vacio"><b>Nadie aquí</b>' + (f.x === 'postula' ? 'Cuando una subcontrata presente a un supervisor nuevo, sale aquí para asignarle su entrevista.' : 'Cambia la pestaña o borra lo que buscas.') + '</div>';
  else h += '<div class="tabla-caja"><table class="cum-fis-t lg-t"><thead><tr><th>Supervisor</th><th>Subcontrata</th><th>Frente</th><th>En la subcontrata</th><th>En el proyecto</th>' + (T ? '<th>Legajo</th>' : '') + '<th>Evaluación</th><th>Estado</th><th></th></tr></thead><tbody>' + L.map(function(x){
    var i = A.indexOf(x), e = legEnt(x), t = legToca(x), v = x.ev || {}, D = (x.s && x.s.docs) || [], rec = x.s && x.s.recom, st = LGJ_EST[x.estado] || LGJ_EST.activo;
    var nota = v.nota != null ? v.nota : (x.s && x.s.nota_prev != null ? Math.round(x.s.nota_prev) : null);
    return '<tr class="clic" tabindex="0" data-lf="' + i + '"><td><b>' + esc(x.nombre) + '</b><small>' + esc(x.cargo || 'Supervisor SST') + (x.doc ? ' · ' + esc(x.doc) : '') + '</small></td><td>' + esc(_cumNom(x.empresa || '—')) + '</td><td>' + (x.frente ? esc(x.frente) : '<span class="cum-gris">sin poner</span>') + '</td>' +
      (x.estado === 'postula' || x.estado === 'no' || x.estado === 'habilitado' ? '<td colspan="2">' + (x.estado === 'habilitado' ? (x.ingreso ? 'ingresa el ' + _cumF(x.ingreso) : 'falta su fecha de ingreso') : (x.s && x.s.previsto ? 'ingresaría el ' + _cumF(x.s.previsto) : '<span class="cum-gris">—</span>')) + '</td>' : '<td><b class="lg-n">' + esc(legTiempo(x.ingreso, x.salida) || '—') + '</b>' + (x.ingreso ? '<small>desde el ' + _cumF(x.ingreso) + '</small>' : '') + '</td><td>' + esc(legTiempo(x.proyecto || x.ingreso, x.salida) || '—') + '</td>') +
      (T ? '<td>' + (legDocs(x, 'cv').length ? '<span class="cum-si">✓ CV</span>' : '<span class="cum-no">Sin CV</span>') + (D.length > legDocs(x, 'cv').length ? '<small>+ ' + _cumPl(D.length - legDocs(x, 'cv').length, 'documento', 'documentos') + '</small>' : '') + '</td>' : '') +
      '<td>' + (x.estado === 'postula' ? (e && e.nota != null ? 'Entrevista: <b>' + e.nota + '</b>' : (e && e.cita ? '<small style="margin:0">' + _supF(e.cita) + '</small>' : '') + (e && e.asig_n ? '<small>con ' + esc(e.asig_n) + '</small>' : '')) : _supNota(nota) + _supVa(v.nota, v.antes) + (v.ult ? '<small>' + _cumF(v.ult) + '</small>' : (nota != null ? '<small>la que trajiste</small>' : ''))) + '</td>' +
      '<td>' + legPill(st[0], st[1]) + (rec && T ? '<small>' + LGJ_REC[rec][0].toLowerCase() + '</small>' : '') + '</td><td class="num" style="white-space:nowrap"><button type="button" class="bt ' + (t[2] ? '' : 'sec ') + 'chico" data-lt="' + i + '">' + t[1] + '</button></td></tr>'; }).join('') + '</tbody></table></div>';
  h += '</div><p class="cum-pie">Esto es interno: lo ve tu equipo de SST. La nota de la entrevista y las evaluaciones no se le muestran al supervisor ni a su empresa.</p>';
  c.innerHTML = h;
  Array.prototype.forEach.call(c.querySelectorAll('[data-lx]'), function(b){ b.onclick = function(){ f.x = b.getAttribute('data-lx'); legTabla(); }; });
  var q = $('lg-q'); if(q) q.oninput = function(){ var p = q.selectionStart; f.q = q.value; legTabla(); var z = $('lg-q'); if(z){ z.focus(); try{ z.setSelectionRange(p, p); }catch(_e){} } };
  if($('lg-e')) $('lg-e').onchange = function(){ f.e = this.value; legTabla(); }; if($('lg-pide')) $('lg-pide').onclick = legPedir;
  Array.prototype.forEach.call(c.querySelectorAll('[data-lt]'), function(b){ b.onclick = function(ev){ ev.stopPropagation(); legHace(A[+b.getAttribute('data-lt')]); }; });
  Array.prototype.forEach.call(c.querySelectorAll('tr[data-lf]'), function(tr){ tr.onclick = function(){ legFicha(A[+tr.getAttribute('data-lf')]); }; tr.onkeydown = function(e){ if(e.key === 'Enter' && e.target === tr) tr.onclick(); }; });
}
function legDocs(x, t){ return ((x.s && x.s.docs) || []).filter(function(d){ return !t || d.tipo === t; }); }
function legHace(x){ var k = legToca(x)[0]; if(k === 'cita') legCitar(x); else if(k === 'ent') legEntrevista(x); else if(k === 'eval') cumSupEvaluar(LGJ.j, legParaEval(x)); else legFicha(x); }
function legParaEval(x){ return { emp:x.emp, uid:x.evuid, nombre:x.nombre, empresa:x.empresa, activo:true }; }
/* sin nadie: qué camino toma según cómo está su obra */
function legVacio(){
  var m = cumManda();
  return '<div class="lg-ini"><div class="tarj"><div class="tarj-cuerpo"><h2>¿Tu obra ya está andando?</h2><p>Trae a todos de una vez: un Excel con la lista o la carpeta donde tienes sus CV y evaluaciones. Se copian aquí; tus archivos se quedan donde están.</p>' + (m ? '<button type="button" class="bt" data-lv="trae">⬆ Traer los que ya tengo</button>' : '') + '</div></div>' +
    '<div class="tarj"><div class="tarj-cuerpo"><h2>¿Llega uno nuevo?</h2><p>Lo registras, le asignas quién lo entrevista y responde 10 preguntas en su celular con un QR. Si aprueba, queda habilitado con su PDF.</p>' + (m ? '<button type="button" class="bt sec" data-lv="mas">＋ Agregar uno</button>' : '') + '</div></div>' +
    '<div class="tarj"><div class="tarj-cuerpo"><h2>¿Prefieres que lo llenen ellos?</h2><p>Se lo pides a tus subcontratas: cada supervisor pone su fecha de ingreso, su frente y su CV desde su celular.</p>' + (m ? '<button type="button" class="bt sec" data-lv="pide">Pedírselo a todas</button>' : '') + '</div></div></div>';
}
function legVacioAtar(){ Array.prototype.forEach.call(LGJ.caja.querySelectorAll('[data-lv]'), function(b){ b.onclick = function(){ var k = b.getAttribute('data-lv'); if(k === 'trae') legTraer(); else if(k === 'mas') legNuevo(); else legPedir(); }; }); }
function legPedir(){
  confirmar('¿Se lo pides a tus subcontratas?', 'A los supervisores de cada una les llega un aviso: completan su fecha de ingreso, su frente y su CV desde el celular. Es un minuto.', { si:'Pedir' }).then(function(s){ if(!s) return;
    legRpc('sst_sup_pedir').then(function(r){ toast(r.n ? 'Pedido a ' + _cumPl(r.n, 'subcontrata', 'subcontratas') : 'Ya se les pidió hoy'); }, function(e){ toast(legFallo(e)); }); });
}
function legOpciones(){
  var m = cumManda(), O = [['xls', '📊', 'Excel de todos', 'La tabla con su frente, sus tiempos, su entrevista y su evaluación.'], ['zip', '🗜', 'Descargar los legajos (ZIP)', 'Una carpeta por subcontrata y por supervisor, con sus archivos y sus PDF.']].concat(m ? [['pc', '📁', 'Guardar copia en mi PC, OneDrive o Drive', 'Eliges tu carpeta una vez; los legajos se van copiando solos.'], ['qe', '❓', 'Preguntas de la entrevista', 'Las que responde el que recién llega: cambia, borra o agrega.'], ['qv', '⚙', 'Preguntas de la evaluación', 'Las que responde tu equipo al evaluar a cada supervisor.'], ['pide', '🔔', 'Pedirles sus datos y su CV', 'A los supervisores de todas tus subcontratas.']] : []);
  abrirHoja('Más opciones', '', '<div class="isw-elige lg-ops">' + O.map(function(o){ return '<button type="button" data-lo="' + o[0] + '"><i aria-hidden="true">' + o[1] + '</i><span><b>' + o[2] + '</b><small>' + o[3] + '</small></span></button>'; }).join('') + '</div>');
  Array.prototype.forEach.call(document.querySelectorAll('[data-lo]'), function(b){ b.onclick = function(){ var k = b.getAttribute('data-lo'); cerrarHoja(); if(k === 'xls') legXls(); else if(k === 'zip') legZip(LGJ.L); else if(k === 'pc') cargarNube().then(function(){ nubeHoja(); }); else if(k === 'qe') legPreguntas(); else if(k === 'qv') cumSupCfg(LGJ.j); else legPedir(); }; });
}

/* ══ agregar o corregir a uno ══ */
function legEmpOps(sel, txt){ return '<option value="">' + (txt || 'Elige la subcontrata…') + '</option>' + ((LGJ.S || {}).empresas || []).map(function(e){ return '<option value="' + esc(e.enlace) + '"' + (e.enlace === sel ? ' selected' : '') + '>' + esc(_cumNom(e.n)) + '</option>'; }).join('') + '<option value="otra">Otra que no está en OBRASST…</option>'; }
function legForm(x){
  var s = (x && x.s) || {}, otra = x && !x.enlace && x.empresa;
  return '<div class="lg-form"><div class="campo"><label for="lf-n">Nombre y apellido</label><input id="lf-n" maxlength="120" value="' + esc((x || {}).nombre || '') + '"></div><div class="campo"><label for="lf-d">DNI o CE</label><input id="lf-d" maxlength="15" autocomplete="off" value="' + esc((x || {}).doc || '') + '"></div>' +
    '<div class="campo"><label for="lf-e">Subcontrata</label><select id="lf-e">' + legEmpOps((x || {}).enlace) + '</select><input id="lf-eo" maxlength="120" placeholder="Nombre de la empresa" value="' + esc(otra || '') + '"' + (otra ? '' : ' hidden') + ' style="margin-top:6px"></div><div class="campo"><label for="lf-f">Frente</label><input id="lf-f" maxlength="80" list="dl-frentes" value="' + esc((x || {}).frente || '') + '"></div>' +
    '<div class="campo"><label for="lf-c">Cargo</label><input id="lf-c" maxlength="80" placeholder="Supervisor SST" value="' + esc((x || {}).cargo || '') + '"></div><div class="campo"><label for="lf-t">Celular</label><input id="lf-t" maxlength="30" inputmode="tel" value="' + esc((x || {}).cel || '') + '"></div>' +
    '<div class="campo" data-ya><label for="lf-i">Ingresó a la subcontrata</label><input id="lf-i" type="date" value="' + esc(s.ingreso || (x && x.m ? x.ingreso : '') || '') + '"></div><div class="campo" data-ya><label for="lf-p">Ingresó al proyecto <small>(si fue antes)</small></label><input id="lf-p" type="date" value="' + esc(s.proyecto && s.proyecto !== s.ingreso ? s.proyecto : '') + '"></div>' +
    '<div class="campo" data-nu hidden><label for="lf-v">Fecha en que ingresaría</label><input id="lf-v" type="date" value="' + esc(s.previsto || '') + '"></div>' + (x ? '<div class="campo"><label for="lf-s">Dejó la subcontrata el <small>(si ya no está)</small></label><input id="lf-s" type="date" value="' + esc(s.salida || '') + '"></div>' : '') + '</div>';
}
function legFormLee(){
  var e = $('lf-e').value, p = { nombre:$('lf-n').value.trim(), doc:$('lf-d').value.trim(), enlace:e && e !== 'otra' ? e : '', empresa:e === 'otra' ? $('lf-eo').value.trim() : '', frente:$('lf-f').value.trim(), cargo:$('lf-c').value.trim(), cel:$('lf-t').value.trim(), ingreso:$('lf-i').value, proyecto:$('lf-p').value };
  if($('lf-s')) p.salida = $('lf-s').value; return p;
}
function legFormAta(){ var e = $('lf-e'); if($('lf-eo') && !$('lf-eo').hidden) e.value = 'otra'; e.onchange = function(){ $('lf-eo').hidden = e.value !== 'otra'; if(e.value === 'otra') $('lf-eo').focus(); }; }
function legNuevo(){
  abrirHoja('Agregar un supervisor', '', '<div class="seg lg-seg" role="tablist"><button type="button" role="tab" data-ln="nu" aria-selected="true" class="on">Recién llega: hay que entrevistarlo</button><button type="button" role="tab" data-ln="ya" aria-selected="false">Ya trabaja en la obra</button></div>' + legForm(null) +
    '<div class="campo"><label>Su CV <small>(PDF, Word o foto)</small></label><input type="file" id="lf-cv" accept=".pdf,.doc,.docx,image/*"></div><p class="msg" id="lf-m" role="status"></p>', '<button type="button" class="bt" id="lf-ok">Guardar y asignar entrevista</button>', { ancha:true });
  var modo = 'nu', pon = function(){ Array.prototype.forEach.call(document.querySelectorAll('[data-ln]'), function(b){ var on = b.getAttribute('data-ln') === modo; b.className = on ? 'on' : ''; b.setAttribute('aria-selected', String(on)); }); Array.prototype.forEach.call(document.querySelectorAll('[data-ya]'), function(d){ d.hidden = modo === 'nu'; }); Array.prototype.forEach.call(document.querySelectorAll('[data-nu]'), function(d){ d.hidden = modo !== 'nu'; }); $('lf-ok').textContent = modo === 'nu' ? 'Guardar y asignar entrevista' : 'Guardar'; };
  Array.prototype.forEach.call(document.querySelectorAll('[data-ln]'), function(b){ b.onclick = function(){ modo = b.getAttribute('data-ln'); pon(); }; }); legFormAta(); pon();
  $('lf-ok').onclick = function(){
    var b = this, p = legFormLee(), f = $('lf-cv').files[0]; if(modo === 'nu'){ p.ing = 'postula'; p.previsto = $('lf-v').value; p.ingreso = ''; p.proyecto = ''; }
    if(!p.enlace && !p.empresa){ legMsg('lf-m', 'Elige su subcontrata.'); return; } b.disabled = true; legMsg('lf-m', 'Guardando…', 1);
    legRpc('sst_sup_guardar', p).then(function(r){ return (f ? legSube(r.id, f, 'cv') : Promise.resolve()).then(function(){ return r; }); }).then(function(r){ return legRecarga().then(function(){ var x = LGJ.L.filter(function(z){ return z.id === r.id; })[0]; if(modo === 'nu' && x) legCitar(x); else { cerrarHoja(); toast('Guardado'); } }); })
      .catch(function(e){ b.disabled = false; legMsg('lf-m', legFallo(e)); });
  };
}
function legMsg(id, t, ok){ var m = $(id); if(m){ m.textContent = t || ''; m.className = 'msg' + (ok ? '' : ' mal'); } }
function legSube(sup, f, tipo, nombre){ return isbSubePriv(YO.obra.id, f, f.name).then(function(u){ return legRpc('sst_sup_archivo', { sup:sup, tipo:tipo, nombre:nombre || f.name, url:u, peso:String(f.size || ''), fecha:f.lastModified ? new Date(f.lastModified).toISOString().slice(0, 10) : '' }); }); }
/* el legajo se crea la primera vez que se guarda algo de quien ya usa OBRASST */
function legAsegura(x){ return x.id ? Promise.resolve(x.id) : legRpc('sst_sup_guardar', { uid:x.uid, enlace:x.enlace, nombre:x.nombre, ingreso:x.ingreso || '', frente:x.frente || '' }).then(function(r){ x.id = r.id; return r.id; }); }

/* ══ la ficha: el legajo ══ */
function legFicha(x){
  var T = LGJ.S.todo, s = x.s || {}, st = LGJ_EST[x.estado] || LGJ_EST.activo, t = legToca(x), e = legEnt(x), m = x.m || {}, o = m.obs || {};
  var h = '<div class="cum-sup-d"><div><small>Subcontrata</small><b>' + esc(_cumNom(x.empresa || '—')) + '</b><small>' + (x.estado === 'activo' || x.estado === 'libre' ? esc(legTiempo(x.ingreso, x.salida)) + (x.ingreso ? ' · desde el ' + _cumF(x.ingreso) : '') + (x.salida ? ' hasta el ' + _cumF(x.salida) : '') : (x.ingreso || s.previsto ? 'ingresa el ' + _cumF(x.ingreso || s.previsto) : 'sin fecha de ingreso')) + '</small></div>' +
    '<div><small>En el proyecto</small><b>' + esc(legTiempo(x.proyecto || (x.estado === 'activo' ? x.ingreso : ''), x.salida) || '—') + '</b></div><div><small>Frente</small><b>' + esc(x.frente || 'sin poner') + '</b></div><div><small>Estado</small><b>' + legPill(st[0], st[1]) + '</b></div>' +
    (T && x.m ? '<div><small>Observaciones que le tocaron</small><b>' + (o.recibidas || 0) + '</b><small>' + (o.a_tiempo || 0) + ' a tiempo' + (o.vencidas ? ' · <span class="cum-mal">' + o.vencidas + ' vencidas</span>' : '') + '</small></div><div><small>Registró en OBRASST</small><b>' + _cumPl(m.inspecciones || 0, 'inspección', 'inspecciones') + '</b><small>' + _cumPl(m.reportes || 0, 'reporte', 'reportes') + '</small></div>' : '') + '</div>';
  if(T){
    h += '<h3 class="cum-h3">Legajo</h3><ul class="lg-docs">';
    if(e && e.estado === 'cerrada') h += '<li><span>📄 Entrevista y evaluación inicial<small>' + _supF(e.cerrado) + ' · ' + (e.resultado === 'aprobado' ? 'aprobado' : 'desaprobado') + ' · nota ' + e.nota + '</small></span><button type="button" class="bt sec chico" id="lg-epdf">PDF</button></li>';
    h += legDocs(x).map(function(d){ var n = (LGJ_DOC.filter(function(k){ return k[0] === d.tipo; })[0] || LGJ_DOC[4])[1]; return '<li><span>📎 ' + esc(d.n) + '<small>' + esc(n) + ' · ' + _cumF(d.f || d.t) + (d.propio ? ' · lo subió esta persona' : (d.por ? ' · ' + esc(d.por) : '')) + '</small></span><a class="bt sec chico" ' + isbHref(d.u) + '>Ver</a><button type="button" class="cum-lk" data-ldx="' + esc(d.id) + '" aria-label="Quitar ' + esc(d.n) + '">Quitar</button></li>'; }).join('');
    if(!legDocs(x).length && !(e && e.estado === 'cerrada')) h += '<li class="cum-gris">Todavía no hay nada en su legajo.</li>';
    h += '</ul><div class="lg-sube"><label class="bt sec chico">＋ Subir archivos<input type="file" id="lg-file" multiple hidden accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"></label><small id="lg-fm" class="msg" role="status">Puedes elegir varios: se reconocen solos el CV, las evaluaciones y los certificados.</small></div>';
    h += '<h3 class="cum-h3">¿Volverías a trabajar con esta persona?</h3><div class="lg-rec" role="radiogroup">' + ['si', 'reserva', 'no'].map(function(k){ return '<button type="button" role="radio" aria-checked="' + (s.recom === k) + '" class="' + LGJ_REC[k][1] + '" data-lr="' + k + '">' + { si:'Sí', reserva:'Con reservas', no:'No' }[k] + '</button>'; }).join('') + '</div>' + (s.recom ? '<p class="lg-recn">«' + esc(s.recom_nota || '') + '» <small>' + esc(s.recom_por || '') + ' · ' + _cumF(s.recom_t) + '</small></p>' : '<p class="cum-gris" style="margin:6px 0 0">Sirve cuando queda libre y otra subcontrata lo propone.</p>');
    if(x.hist.length) h += '<h3 class="cum-h3">Por dónde pasó en tu proyecto</h3><ul class="lg-docs">' + x.hist.map(function(q){ return '<li><span>' + esc(_cumNom(q.e || '')) + '<small>' + (q.c ? esc(q.c) + ' · ' : '') + _cumF(q.d) + ' – ' + (q.h ? _cumF(q.h) : '') + '</small></span></li>'; }).join('') + '</ul>';
  }
  h += '<h3 class="cum-h3">Evaluaciones de desempeño</h3><div id="lg-ev"><p class="cum-gris">Cargando…</p></div>';
  abrirHoja(x.nombre, (x.cargo || 'Supervisor SST') + (x.doc ? ' · ' + x.doc : '') + (x.cel ? ' · ' + x.cel : ''), h, (cumManda() ? '<button type="button" class="bt sec" id="lg-ed">Corregir datos</button>' + (T ? '<button type="button" class="bt sec" id="lg-z1">Descargar</button>' : '') : '') + (t[0] !== 'ver' ? '<button type="button" class="bt" id="lg-toca">' + t[1] + '</button>' : (cumManda() ? '<button type="button" class="bt" id="lg-reing">Vuelve a ingresar</button>' : '')), { ancha:true, id:'legajo' });
  if($('lg-toca')) $('lg-toca').onclick = function(){ legHace(x); }; if($('lg-ed')) $('lg-ed').onclick = function(){ legEditar(x); }; if($('lg-z1')) $('lg-z1').onclick = function(){ legZip([x]); };
  if($('lg-reing')) $('lg-reing').onclick = function(){ legAsegura(x).then(function(){ return legRecarga(); }).then(function(){ legCitar(LGJ.L.filter(function(z){ return z.id === x.id; })[0] || x); }).catch(function(e2){ toast(legFallo(e2)); }); };
  if($('lg-epdf')) $('lg-epdf').onclick = function(){ legEntPdf(e.id, x, this); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-ldx]'), function(b){ b.onclick = function(){ confirmar('¿Lo quitas del legajo?', 'Tu archivo original no se toca: solo se quita la copia de aquí.', { si:'Quitar', mal:true }).then(function(si){ if(si) legRpc('sst_sup_archivo', { sup:x.id, quitar:b.getAttribute('data-ldx') }).then(function(){ legVuelve(x); }, function(e3){ toast(legFallo(e3)); }); }); }; });
  if($('lg-file')) $('lg-file').onchange = function(){ var F = [].slice.call(this.files || []); if(!F.length) return; legAsegura(x).then(function(id){ var i = 0, mal = 0; return F.reduce(function(p, f){ return p.then(function(){ legMsg('lg-fm', 'Subiendo ' + (++i) + ' de ' + F.length + '…', 1); return legSube(id, f, legTipo(f.name)).catch(function(){ mal++; }); }); }, Promise.resolve()).then(function(){ toast(mal ? (F.length - mal) + ' subidos, ' + mal + ' no se pudieron' : 'Listo, en su legajo'); legVuelve(x); }); }).catch(function(e4){ legMsg('lg-fm', legFallo(e4)); }); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-lr]'), function(b){ b.onclick = function(){ var k = b.getAttribute('data-lr'); if(s.recom === k){ legAsegura(x).then(function(id){ return legRpc('sst_sup_recomienda', { sup:id, recom:'' }); }).then(function(){ legVuelve(x); }); return; }
    preguntar(LGJ_REC[k][0], 'Queda en su legajo con tu nombre. Lo ve solo tu equipo de SST.', { etiqueta:'Por qué', maximo:300, minimo:5, corto:LGJ_MOT.motivo }, { si:'Guardar' }).then(function(v){ if(v) legAsegura(x).then(function(id){ return legRpc('sst_sup_recomienda', { sup:id, recom:k, nota:v }); }).then(function(){ legVuelve(x); }, function(e5){ toast(legFallo(e5)); }); }); }; });
  legEvs(x);
}
function legVuelve(x){ return legRecarga().then(function(){ var z = LGJ.L.filter(function(q){ return (x.id && q.id === x.id) || (x.uid && q.uid === x.uid); })[0]; if(z && HOJA.abierta) legFicha(z); }); }
function legCtx(){ return { obra:_cumObraN() }; }
function legPdfListo(){ return Promise.all([cargarEvPDF(), cargarSupPdf()]); }
function legEvs(x){
  sbRpc('sst_cad_sup_ver', { p:{ emp:YO.obra.id, de:x.emp, uid:x.evuid } }).then(function(r){
    var c = $('lg-ev'); if(!c) return; var E = (r && r.ok && r.l) || [];
    if(!E.length){ c.innerHTML = '<p class="cum-gris">' + (x.s && x.s.nota_prev != null ? 'La que trajiste: <b>' + Math.round(x.s.nota_prev) + '</b> de 100' + (x.s.nota_prev_f ? ', del ' + _cumF(x.s.nota_prev_f) : '') + '. ' : '') + 'Todavía no lo evalúan en OBRASST.</p>'; return; }
    c.innerHTML = _supBarras(E[0].g) + '<ul class="lg-docs">' + E.map(function(q, i){ return '<li><span><b class="' + ({ ok:'cum-si', ojo:'cum-ojo', mal:'cum-no' }[_fisCl2(q.nota)]) + '">' + q.nota + '</b> · ' + _cumF(q.f) + _supVa(q.nota, (E[i + 1] || {}).nota) + '<small>' + esc(q.por || '') + (q.coment ? ' · «' + esc(q.coment) + '»' : '') + '</small></span><button type="button" class="bt sec chico" data-lep="' + i + '">PDF</button></li>'; }).join('') + '</ul>';
    Array.prototype.forEach.call(c.querySelectorAll('[data-lep]'), function(b){ b.onclick = function(){ var q = E[+b.getAttribute('data-lep')]; legPdfListo().then(function(){ bajarBlob(supEvalPdf(q, x, SUP_G, SUP_V, legCtx()).output('blob'), _cumArchivo('Evaluacion de desempeno - ' + x.nombre + ' - ' + q.f) + '.pdf'); }, function(){ toast('No se pudo armar el PDF.'); }); }; });
  }, function(){ var c = $('lg-ev'); if(c) c.innerHTML = '<p class="cum-gris">No se pudieron traer.</p>'; });
}
function legEntPdf(id, x, b){ if(b) b.disabled = true; return Promise.all([legRpc('sst_ent_ver', { id:id }), legPdfListo()]).then(function(R){ if(b) b.disabled = false; bajarBlob(supEntPdf(R[0].e, x, legCtx()).output('blob'), _cumArchivo('Entrevista - ' + x.nombre) + '.pdf'); }, function(e){ if(b) b.disabled = false; toast(legFallo(e)); }); }
function legEditar(x){
  abrirHoja('Corregir datos', x.nombre, legForm(x) + '<p class="msg" id="lf-m" role="status"></p>', (x.id ? '<button type="button" class="bt sec mal" id="lf-x">Eliminar legajo</button>' : '') + '<button type="button" class="bt" id="lf-ok">Guardar</button>', { ancha:true });
  legFormAta(); if($('lf-x')) $('lf-x').onclick = function(){ confirmar('¿Eliminas su legajo?', 'Se borran sus datos, sus archivos y su entrevista de OBRASST. No se puede deshacer.', { si:'Eliminar', mal:true }).then(function(s){ if(s) legRpc('sst_sup_borrar', { sup:x.id }).then(function(){ cerrarHoja(); toast('Legajo eliminado'); legRecarga(); }, function(e){ toast(legFallo(e)); }); }); };
  $('lf-ok').onclick = function(){ var b = this, p = legFormLee(); if(x.id) p.id = x.id; else p.uid = x.uid; if(!p.enlace && !p.empresa && x.enlace) p.enlace = x.enlace; b.disabled = true; legRpc('sst_sup_guardar', p).then(function(r){ x.id = r.id; toast('Guardado'); legVuelve(x); }, function(e){ b.disabled = false; legMsg('lf-m', legFallo(e)); }); };
}

/* ══ la entrevista ══ */
function legCitar(x){
  var e = legEnt(x) || {}, Q = (LGJ.E || {}).equipo || [], yo = (LGJ.E || {}).yo, m = cumManda();
  abrirHoja('¿Quién entrevista a ' + x.nombre + '?', _cumNom(x.empresa || '') + (x.frente ? ' · ' + x.frente : ''),
    '<div class="lg-quien" role="radiogroup" aria-label="Quién entrevista">' + Q.filter(function(q){ return m || q.uid === yo; }).map(function(q){ return '<label><input type="radio" name="lc-q" value="' + esc(q.uid) + '"' + ((e.asig || yo) === q.uid ? ' checked' : '') + '> <span>' + esc(q.n) + (q.uid === yo ? ' <small>(yo)</small>' : '') + '</span></label>'; }).join('') + '</div>' +
    '<div class="campo" style="max-width:280px"><label for="lc-c">¿Cuándo? <small>(opcional)</small></label><input type="datetime-local" id="lc-c"></div><p class="sub">Le llega el aviso a quien entrevista. Si pones la hora, también a la subcontrata, para que su supervisor lleve su documento y su celular.</p><p class="msg" id="lc-m" role="status"></p>',
    '<button type="button" class="bt sec" id="lc-ya">Entrevistarlo ahora</button><button type="button" class="bt" id="lc-ok">Asignar</button>');
  var manda = function(asig, cita, b){ b.disabled = true; return legRpc('sst_ent_citar', { sup:x.id, asig:asig, cita:cita ? new Date(cita).toISOString() : '' }).then(function(){ return legRecarga(); }).then(function(){ return LGJ.L.filter(function(z){ return z.id === x.id; })[0] || x; }, function(er){ b.disabled = false; legMsg('lc-m', legFallo(er)); throw er; }); };
  $('lc-ok').onclick = function(){ var r = document.querySelector('input[name="lc-q"]:checked'); if(!r){ legMsg('lc-m', 'Elige quién lo entrevista.'); return; } manda(r.value, $('lc-c').value, this).then(function(){ cerrarHoja(); toast('Asignado: ya le llegó el aviso'); }, function(){}); };
  $('lc-ya').onclick = function(){ manda(yo, '', this).then(function(z){ legEntrevista(z); }, function(){}); };
}
var LGJ_TEMAS = ['Su experiencia y sus certificados', 'Los riesgos de su frente', 'El ATS, los permisos y las paradas de seguridad', 'Qué hacer en una emergencia', 'Los documentos e informes que se le piden', 'Las reglas de la obra'];
function legEntrevista(x){
  var e = legEnt(x) || {};
  if(e.estado === 'rendida') return legResultado(x, e.id);
  abrirHoja('Entrevista · ' + x.nombre, _cumNom(x.empresa || '') + (x.frente ? ' · ' + x.frente : ''), '<ol class="lg-guia"><li><b>Conversen</b><span>' + LGJ_TEMAS.join(' · ') + '.</span></li><li><b>Que escanee este QR con su celular</b><span>Pone su nombre y su documento, firma su asistencia y responde. La fecha se pone sola y no ve su nota.</span></li><li><b>Tú decides</b><span>Cuando termine, aquí mismo sale su nota y marcas aprobado o desaprobado.</span></li></ol><div class="lg-qr" id="lq"><div class="vacio">Preparando el QR…</div></div><p class="msg" id="lq-m" role="status">Esperando sus respuestas…</p>', '', { id:'ent-' + x.id });
  Promise.all([legRpc('sst_ent_qr'), cargarQRLib()]).then(function(R){ var u = legQrUrl(R[0].token); $('lq').innerHTML = '<img src="' + _cqQrURL(u, 520) + '" alt="QR de las preguntas" width="260" height="260"><p>' + R[0].n + ' preguntas · vale hasta las ' + _supF(R[0].vence).slice(11) + '<br><a href="' + esc(u) + '" target="_blank" rel="noopener">Abrirlas en este equipo</a></p>'; },
    function(er){ $('lq').innerHTML = '<div class="aviso ojo">' + esc(legFallo(er)) + '</div>'; });
  var n = 0, mira = function(){ if(!HOJA.abierta || HOJA.id !== 'ent-' + x.id || ++n > 1500) return; legRpc('sst_ent_lista').then(function(r){ var q = (r.l || []).filter(function(z){ return z.sup === x.id; })[0]; if(q && q.e && q.e.estado === 'rendida'){ LGJ.E = r; if(HOJA.id === 'ent-' + x.id) legResultado(x, q.e.id); return; } setTimeout(mira, 6000); }, function(){ setTimeout(mira, 12000); }); };
  setTimeout(mira, 6000);
}
function legQrUrl(t){ return 'https://descarganomaspe.github.io/sst-capacita/h/entrevista.html?e=' + encodeURIComponent(t); }
function legResultado(x, id){
  abrirHoja('Resultado · ' + x.nombre, _cumNom(x.empresa || ''), '<div class="vacio">Cargando…</div>', '', { ancha:true, id:'res-' + x.id });
  legRpc('sst_ent_ver', { id:id }).then(function(r){
    var e = r.e, Q = e.preguntas || [], min = (LGJ.E || {}).min || 70, bien = Q.filter(function(q){ return q.r === q.c; }).length, pasa = e.nota >= min, res = '';
    $('hoja-cuerpo').innerHTML = '<div class="lg-nota ' + (pasa ? 'ok' : 'mal') + '"><b>' + e.nota + '</b><span>' + bien + ' de ' + Q.length + ' correctas<small>Tu mínimo es ' + min + '. La decisión es tuya.</small></span></div><p class="sub">' + esc(e.nombre) + ' · ' + esc(e.doc) + ' · respondió el ' + _supF(e.enviado) + ' y firmó su asistencia.</p>' +
      '<details class="lg-resp"><summary>Ver sus respuestas</summary><ol>' + Q.map(function(q){ var ok = q.r === q.c; return '<li><b>' + esc(q.t) + '</b><span class="' + (ok ? 'cum-si' : 'cum-no') + '">' + (ok ? '✓ ' : '✕ ') + esc(q.o[q.r] || '') + '</span>' + (ok ? '' : '<small>Lo correcto: ' + esc(q.o[q.c]) + '</small>') + '</li>'; }).join('') + '</ol></details>' +
      '<h3 class="cum-h3">¿Qué conversaron? <small>marca lo que tocaron</small></h3><div class="lg-tem">' + LGJ_TEMAS.map(function(t, i){ return '<label class="chk"><input type="checkbox" data-ltm="' + i + '"> <span>' + t + '</span></label>'; }).join('') + '</div><div class="campo"><label for="lr-c">Comentario</label><textarea id="lr-c" rows="2" maxlength="600" placeholder="Cómo lo viste"></textarea></div>' +
      '<div class="lg-form"><div class="campo"><label for="lr-f">Frente</label><input id="lr-f" maxlength="80" list="dl-frentes" value="' + esc(x.frente || '') + '"></div><div class="campo"><label for="lr-i">Ingresa el</label><input id="lr-i" type="date" value="' + esc((x.s && x.s.previsto) || '') + '"></div></div>' +
      '<label>Tu firma</label><div class="lg-fir" id="lr-fir"><canvas></canvas></div><button type="button" class="cum-lk" id="lr-bor">Borrar firma</button><p class="msg" id="lr-m" role="status"></p>';
    var pie = document.createElement('div'); pie.className = 'hoja-pie'; pie.id = 'hoja-pie'; pie.innerHTML = '<button type="button" class="bt sec mal" data-lres="desaprobado">Desaprobado</button><button type="button" class="bt" data-lres="aprobado">Aprobado</button>'; $('hoja').appendChild(pie);
    prepLienzo($('lr-fir'), 130); $('lr-bor').onclick = function(){ prepLienzo($('lr-fir'), 130); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-lres]'), function(b){ b.onclick = function(){ res = b.getAttribute('data-lres');
      if(lienzoPuntos() < 8){ legMsg('lr-m', LGJ_MOT.firma); return; } if(res === 'desaprobado' && $('lr-c').value.trim().length < 5){ legMsg('lr-m', 'Escribe en el comentario por qué no lo apruebas.'); $('lr-c').focus(); return; }
      var w = LIENZO.cv.clientWidth || 300, k = 1000 / w, fir = { h:Math.round(130 * k), p:LIENZO.trazos.map(function(t){ var a = []; t.forEach(function(q, i){ if(i % 2 === 0 || i === t.length - 1) a.push(Math.round(q[0] * k), Math.round(q[1] * k)); }); return a; }).filter(function(a){ return a.length >= 4; }) };
      Array.prototype.forEach.call(document.querySelectorAll('[data-lres]'), function(z){ z.disabled = true; }); legMsg('lr-m', 'Guardando…', 1);
      legRpc('sst_ent_cerrar', { id:id, resultado:res, coment:$('lr-c').value.trim(), firma:fir, frente:$('lr-f').value.trim(), ingreso:$('lr-i').value, temas:[].slice.call(document.querySelectorAll('[data-ltm]:checked')).map(function(q){ return LGJ_TEMAS[+q.getAttribute('data-ltm')]; }) }).then(function(){ toast(res === 'aprobado' ? x.nombre + ': habilitado' : 'Quedó como no habilitado'); return legVuelve(x); }, function(er){ Array.prototype.forEach.call(document.querySelectorAll('[data-lres]'), function(z){ z.disabled = false; }); legMsg('lr-m', legFallo(er)); }); }; });
  }, function(er){ $('hoja-cuerpo').innerHTML = '<div class="aviso ojo">' + esc(legFallo(er)) + '</div>'; });
}
/* las preguntas: cambiar, borrar o agregar */
function legPreguntas(){
  var Q = JSON.parse(JSON.stringify((LGJ.E || {}).q || [])), min = (LGJ.E || {}).min || 70;
  abrirHoja('Preguntas de la entrevista', 'Las que responde en su celular el supervisor que recién llega. Lo ya rendido no cambia.', '<div id="lp-l"></div><p class="msg" id="lp-m" role="status"></p>', '<button type="button" class="bt sec" id="lp-base">Volver a las 10 de siempre</button><button type="button" class="bt" id="lp-ok">Guardar</button>', { ancha:true });
  var lee = function(){ Array.prototype.forEach.call(document.querySelectorAll('.lg-preg'), function(d){ var q = Q[+d.getAttribute('data-i')]; q.t = d.querySelector('[data-pt]').value; q.o = [].slice.call(d.querySelectorAll('[data-po]')).map(function(i){ return i.value; }); var c = d.querySelector('input[type=radio]:checked'); q.c = c ? +c.value : 0; }); min = +($('lp-min') || {}).value || min; };
  var pinta = function(){ $('lp-l').innerHTML = '<div class="campo" style="max-width:260px"><label for="lp-min">Nota mínima sugerida (de 100)</label><input id="lp-min" type="number" min="0" max="100" value="' + min + '"></div>' + Q.map(function(q, i){
      return '<fieldset class="lg-preg" data-i="' + i + '"><legend>Pregunta ' + (i + 1) + '</legend><textarea data-pt rows="2" maxlength="300" aria-label="Pregunta ' + (i + 1) + '">' + esc(q.t) + '</textarea>' + q.o.map(function(o, k){ return '<div class="lg-op"><input type="radio" name="lp-' + i + '" value="' + k + '"' + (q.c === k ? ' checked' : '') + ' aria-label="Es la correcta" title="Es la correcta"><input data-po maxlength="200" value="' + esc(o) + '" aria-label="Respuesta ' + (k + 1) + '">' + (q.o.length > 2 ? '<button type="button" class="cum-lk" data-pox="' + k + '">Quitar</button>' : '') + '</div>'; }).join('') +
        '<div class="lg-pb">' + (q.o.length < 6 ? '<button type="button" class="cum-lk" data-pom>＋ Otra respuesta</button>' : '') + '<button type="button" class="cum-lk" data-px>Borrar la pregunta</button></div></fieldset>'; }).join('') + '<button type="button" class="bt sec" id="lp-mas">＋ Agregar una pregunta</button><p class="sub" style="margin-top:8px">El punto marca la respuesta correcta.</p>';
    Array.prototype.forEach.call(document.querySelectorAll('.lg-preg'), function(d){ var i = +d.getAttribute('data-i'); d.querySelector('[data-px]').onclick = function(){ lee(); Q.splice(i, 1); pinta(); }; var m = d.querySelector('[data-pom]'); if(m) m.onclick = function(){ lee(); Q[i].o.push(''); pinta(); }; Array.prototype.forEach.call(d.querySelectorAll('[data-pox]'), function(b){ b.onclick = function(){ lee(); var k = +b.getAttribute('data-pox'); Q[i].o.splice(k, 1); if(Q[i].c === k) Q[i].c = 0; else if(Q[i].c > k) Q[i].c--; pinta(); }; }); });
    $('lp-mas').onclick = function(){ lee(); if(Q.length >= 40) return; Q.push({ t:'', o:['', '', ''], c:0 }); pinta(); var T = document.querySelectorAll('[data-pt]'); T[T.length - 1].focus(); }; };
  pinta();
  var fin = function(r){ LGJ.E.q = r.q; LGJ.E.min = r.min; cerrarHoja(); toast('Guardado: ' + _cumPl(r.q.length, 'pregunta', 'preguntas')); };
  $('lp-ok').onclick = function(){ lee(); var b = this; b.disabled = true; legRpc('sst_ent_cfg', { q:Q.map(function(q){ var c = q.o[q.c], O = q.o.filter(function(o){ return o.trim(); }); return { t:q.t, o:O, c:Math.max(0, O.indexOf(c)) }; }), min:String(min) }).then(fin, function(e){ b.disabled = false; legMsg('lp-m', legFallo(e) + (e && e.j && e.j.i != null ? ' (la ' + (e.j.i + 1) + ')' : '')); }); };
  $('lp-base').onclick = function(){ confirmar('¿Vuelves a las 10 de siempre?', 'Se quitan tus cambios en las preguntas.', { si:'Volver' }).then(function(s){ if(s) legRpc('sst_ent_cfg', { base:'1' }).then(fin, function(e){ toast(legFallo(e)); }); }); };
}

/* ══ TRAER LO QUE YA TIENEN: un Excel, varios archivos o la carpeta entera ══ se leen y se copian; los originales no se tocan */
var LGT = null;
function legTraer(){
  LGT = { P:[], A:[], no:[] };
  abrirHoja('Traer los que ya tengo', 'Se copian a OBRASST. Tus archivos y carpetas se quedan donde están, tal como están.',
    '<div class="lg-trae" id="lt-z"><div class="lg-tr2"><button type="button" class="lg-g" id="lt-dir"><i aria-hidden="true">📁</i><b>Una carpeta</b><small>Con sus subcarpetas: CV, evaluaciones, certificados y tu Excel. Se ordena sola por persona.</small></button><button type="button" class="lg-g" id="lt-xls"><i aria-hidden="true">📊</i><b>Un Excel o varios archivos</b><small>La lista de supervisores con las columnas que ya usas, o sus PDF sueltos.</small></button></div><p>o arrástralos aquí</p></div>' +
    '<input type="file" id="lt-fd" webkitdirectory multiple hidden><input type="file" id="lt-ff" multiple hidden accept=".xlsx,.csv,.pdf,.doc,.docx,image/*">' +
    '<details class="lg-resp"><summary>¿Cómo se reconoce cada cosa?</summary><p>Del Excel toma nombre, documento, empresa, cargo, frente, fechas de ingreso y nota, con el nombre que tengan tus columnas. A cada archivo le busca su dueño por el documento o el nombre, en el archivo o en su carpeta. Lo que no reconozca te lo muestra para que tú lo digas.</p></details><button type="button" class="cum-lk" id="lt-mod">Bajar un Excel modelo (si no tienes ninguno)</button><p class="msg" id="lt-m" role="status"></p>', '', { ancha:true, id:'traer' });
  $('lt-dir').onclick = function(){ $('lt-fd').click(); }; $('lt-xls').onclick = function(){ $('lt-ff').click(); };
  $('lt-fd').onchange = $('lt-ff').onchange = function(){ var F = [].slice.call(this.files || []).map(function(f){ return { f:f, r:f.webkitRelativePath || f.name }; }); if(F.length) legLee(F); };
  var z = $('lt-z'); z.ondragover = function(e){ e.preventDefault(); z.classList.add('on'); }; z.ondragleave = function(){ z.classList.remove('on'); }; z.ondrop = function(e){ e.preventDefault(); z.classList.remove('on'); legDeArrastre(e.dataTransfer).then(function(F){ if(F.length) legLee(F); }); };
  $('lt-mod').onclick = legModelo;
}
/* lo arrastrado: también las carpetas, con todo lo de adentro */
function legDeArrastre(dt){
  var E = [].slice.call(dt.items || []).map(function(i){ return i.webkitGetAsEntry ? i.webkitGetAsEntry() : null; }).filter(Boolean), out = [];
  if(!E.length) return Promise.resolve([].slice.call(dt.files || []).map(function(f){ return { f:f, r:f.name }; }));
  var ve = function(en, r){ if(out.length > 3000) return Promise.resolve(); if(en.isFile) return new Promise(function(ok){ en.file(function(f){ out.push({ f:f, r:r + en.name }); ok(); }, ok); });
    var rd = en.createReader(), T = []; return new Promise(function(ok){ var sig = function(){ rd.readEntries(function(L){ if(!L.length){ ok(); return; } T = T.concat([].slice.call(L)); sig(); }, ok); }; sig(); }).then(function(){ return T.reduce(function(p, x){ return p.then(function(){ return ve(x, r + en.name + '/'); }); }, Promise.resolve()); }); };
  return E.reduce(function(p, x){ return p.then(function(){ return ve(x, ''); }); }, Promise.resolve()).then(function(){ return out; });
}
function legTipo(r){ var n = legN(r.split('/').pop()), t = legN(r);
  var q = function(s){ return /\bcv\b|curriculum|hoja de vida|curricul/.test(s) ? 'cv' : (/evaluaci|desempen|calificaci/.test(s) ? 'desempeno' : (/titulo|colegiatura|\bcip\b|bachiller|diploma|habilidad/.test(s) ? 'titulo' : (/certificad|capacitaci|curso|constancia|induccion/.test(s) ? 'capacitacion' : ''))); };
  return q(n) || q(t) || 'otro'; }
var LGT_NOP = /^(~\$|\.)|^(thumbs\.db|desktop\.ini)$/i, LGT_SI = /\.(pdf|docx?|xlsx?|csv|jpe?g|png|webp|heic)$/i;
var LGT_COMUN = /\b(cv|cvs|curriculum|curriculums|vitae|hoja|vida|evaluacion|evaluaciones|desempeno|certificado|certificados|capacitacion|capacitaciones|curso|cursos|constancia|constancias|titulo|titulos|diploma|legajo|legajos|supervisor|supervisores|supervisora|sst|ssoma|ssomac|pdr|prevencionista|documento|documentos|docs|archivos|pdf|firmado|final|actualizado|version|copia|scan|escaneado|enero|febrero|marzo|abril|mayo|junio|julio|agosto|setiembre|septiembre|octubre|noviembre|diciembre|dni|colegiatura|cip|anexo|lista|excel|nuevo|nuevos|activos|personal|carpeta|file|img|image|whatsapp|plan|planes|general|generales|programa|programas|informe|informes|formato|formatos|acta|actas|reporte|matriz|procedimiento|control|registro|registros|resumen|obra|proyecto|de|del|la|el|los|las|y|v\d+|n)\b/g;
var LGT_EMP = /\b(sac|saa|srl|eirl|sa|s a c|s r l|e i r l|consorcio|constructora|construcciones|contratista|contratistas|ingenieros|ingenieria|servicios|corporacion|grupo|inversiones|andamios|electric|metal|estructuras|soluciones|proyectos)\b/;
/* ¿esto parece el nombre de una persona? «CV - Juan Pérez Soto 2024.pdf» → «Juan Pérez Soto» */
function legNomDe(t){ var x = String(t || '').replace(/\.[A-Za-z0-9]{2,5}$/, '').replace(/[_]+/g, ' ').replace(/\d+/g, ' '), W = x.split(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ']+/).filter(function(w){ return w && legN(w).replace(LGT_COMUN, '').trim().length > 1; }); return W.length >= 2 && W.length <= 6 && !LGT_EMP.test(legN(W.join(' '))) ? W.join(' ') : ''; }
function legCuadra(nombre, tx){ var T = ' ' + legN(tx) + ' ', W = legN(nombre).split(' ').filter(function(w){ return w.length > 2; }), n = W.filter(function(w){ return T.indexOf(' ' + w + ' ') > -1; }).length; return { n:n, de:W.length }; }
function legLee(F){
  legMsg('lt-m', 'Leyendo ' + F.length + ' archivos…', 1);
  F = F.filter(function(x){ var b = x.r.split('/').pop(); if(LGT_NOP.test(b)) return false; if(!LGT_SI.test(b)){ LGT.no.push([x.r, 'ese tipo de archivo no va']); return false; } if(x.f.size > 25 * 1048576){ LGT.no.push([x.r, 'pesa más de 25 MB']); return false; } if(!x.f.size){ LGT.no.push([x.r, 'está vacío']); return false; } return true; });
  var X = F.filter(function(x){ return /\.(xlsx|csv)$/i.test(x.r); });
  X.reduce(function(p, x){ return p.then(function(){ return legTablaDe(x.f).then(function(P){ if(P && P.length){ x.tabla = true; P.forEach(function(q){ q.de = x.r.split('/').pop(); LGT.P.push(q); }); } }, function(){}); }); }, Promise.resolve()).then(function(){
    /* los que ya están en OBRASST también pueden ser dueños de un archivo */
    var ya = LGJ.L.map(function(x){ return { ya:x, nombre:x.nombre, doc:x.doc || '', empresa:x.empresa || '' }; });
    LGT.P.forEach(function(q){ var y = ya.filter(function(z){ return (q.doc && legN(z.doc) === legN(q.doc)) || (!(q.doc && z.doc) && legN(z.nombre).split(' ').sort().join(' ') === legN(q.nombre).split(' ').sort().join(' ')); })[0]; if(y) q.ya = y.ya; });
    var T = LGT.P.concat(ya.filter(function(z){ return !LGT.P.some(function(q){ return q.ya === z.ya; }); })), D = F.filter(function(x){ return !x.tabla; });
    var sirveEmp = function(t){ return legN(t).replace(LGT_COMUN, '').trim().length > 1; };
    var emps = (LGJ.S.empresas || []).map(function(e){ return e.n; });
    D.forEach(function(x){
      var dueno = null, doc = (x.r.match(/(?:^|\D)(\d{8,9})(?!\d)/) || [])[1];
      if(doc) dueno = T.filter(function(q){ return legN(q.doc) === doc; })[0];
      if(!dueno){ var b = T.map(function(q){ return { q:q, c:legCuadra(q.nombre, x.r) }; }).filter(function(z){ return z.c.n >= 2 && z.c.n >= Math.min(3, z.c.de - 1); }).sort(function(m, n){ return n.c.n - m.c.n || m.c.de - n.c.de; }); if(b[0] && (!b[1] || b[1].c.n < b[0].c.n || b[1].q === b[0].q)) dueno = b[0].q; }
      if(!dueno){ /* sin Excel: la persona es la carpeta donde está, o el nombre del archivo */
        var S = x.r.split('/'), nom = '', i; for(i = S.length - 2; i >= 1 && !nom; i--) nom = legNomDe(S[i]); if(!nom){ nom = legNomDe(S[S.length - 1]); if(nom && nom.split(' ').length < 3 && legTipo(S[S.length - 1]) === 'otro') nom = ''; }
        if(nom){ var em = '', k; for(k = S.length - 2; k >= 0 && !em; k--){ var sn = legN(S[k]); if(!sn || sn === legN(nom)) continue; em = emps.filter(function(e){ return legN(e) === sn || (sn.length > 4 && legN(e).indexOf(sn) > -1); })[0] || (LGT_EMP.test(sn) ? S[k] : ''); }
          if(!em){ var iN = -1; S.forEach(function(q, z){ if(z < S.length - 1 && legNomDe(q) === nom) iN = z; }); if(iN > 1 && sirveEmp(S[iN - 1])) em = S[iN - 1]; }   /* …/KJ/Ana Torres/CV.pdf: la empresa es la carpeta de encima */
          dueno = { nombre:nom, doc:doc || '', empresa:em, de:'su carpeta' }; LGT.P.push(dueno); T.push(dueno); } }
      LGT.A.push({ f:x.f, r:x.r, t:legTipo(x.r), q:dueno });
    });
    legPrevia();
  });
}
function legFecha(v){ v = String(v == null ? '' : v).trim(); if(!v) return ''; var m; if(/^\d{5}(\.\d+)?$/.test(v) && +v > 20000 && +v < 60000) return new Date(Date.UTC(1899, 11, 30) + Math.floor(+v) * 864e5).toISOString().slice(0, 10); if((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(v))) return m[1] + '-' + dos(+m[2]) + '-' + dos(+m[3]); if((m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/.exec(v))){ var y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; if(+m[2] <= 12 && +m[1] <= 31) return y + '-' + dos(+m[2]) + '-' + dos(+m[1]); } return ''; }
var LGT_COL = [['apellidos', /^apellidos?( paterno)?$/], ['nombres', /^nombres?$/], ['nombre', /apellidos? y nombres?|nombres? y apellidos?|nombre completo|^supervisor(a|es)?( sst| ssoma)?$|^nombre|^trabajador|^personal$/], ['doc', /\bdni\b|documento|^doc\b|\bce\b|identidad/], ['ruc', /\bruc\b/], ['empresa', /empresa|sub ?contrat|contratista|razon social/], ['proyecto', /(ingreso|inicio|desde).*(proyecto|obra)|proyecto.*(ingreso|desde)/], ['salida', /salida|cese|retiro|termino|baja/], ['ingreso', /ingreso|fecha de inicio|inicio|desde/],
  ['cargo', /cargo|puesto|funcion/], ['frente', /frente|estacion|zona|sector|ubicaci|^area$/], ['cel', /celular|telefono|movil|^cel$/], ['correo', /correo|mail/], ['nota', /^nota|evaluaci|puntaje|calificaci|desempen/]];
/* la hoja del Excel que tiene la lista: se reconoce por sus títulos, en cualquiera de sus primeras filas */
function legTablaDe(f){
  return (/\.csv$/i.test(f.name) ? f.text().then(function(t){ var s = (t.split('\n')[0].match(/;/g) || []).length ? ';' : ','; return [t.split(/\r?\n/).map(function(l){ return l.split(s).map(function(c){ return c.replace(/^"|"$/g, ''); }); })]; }) : legXlsx(f)).then(function(H){
    var mejor = null; H.forEach(function(R){ for(var i = 0; i < Math.min(15, R.length); i++){ var M = {}; (R[i] || []).forEach(function(c, k){ var t = legN(c); if(!t || t.length > 60) return; LGT_COL.some(function(d){ if(M[d[0]] == null && d[1].test(t)){ M[d[0]] = k; return true; } }); }); var n = Object.keys(M).length; if((M.nombre != null || (M.nombres != null && M.apellidos != null)) && n >= 2 && (!mejor || n > mejor.n)) mejor = { n:n, M:M, i:i, R:R }; } });
    if(!mejor) return []; var M = mejor.M, g = function(r, k){ return M[k] == null ? '' : String(r[M[k]] == null ? '' : r[M[k]]).trim(); }, P = [];
    mejor.R.slice(mejor.i + 1).forEach(function(r){ var nom = M.nombre != null ? g(r, 'nombre') : (g(r, 'apellidos') + ' ' + g(r, 'nombres')).trim(); if(legN(nom).length < 4 || !/[a-z]{2,} [a-z]{2,}/.test(legN(nom).replace(/\d/g, ''))) return; var no = parseFloat(g(r, 'nota').replace(',', '.').replace('%', ''));
      P.push({ nombre:nom.replace(/\s+/g, ' '), doc:g(r, 'doc').replace(/\.0$/, '').replace(/[^0-9A-Za-z]/g, ''), empresa:g(r, 'empresa') || g(r, 'ruc').replace(/\.0$/, ''), ruc:g(r, 'ruc').replace(/\D/g, ''), cargo:g(r, 'cargo'), frente:g(r, 'frente'), ingreso:legFecha(g(r, 'ingreso')), proyecto:legFecha(g(r, 'proyecto')), salida:legFecha(g(r, 'salida')), cel:g(r, 'cel').replace(/\.0$/, ''), correo:g(r, 'correo'), nota:isNaN(no) ? null : no }); });
    P.forEach(function(p){ if(/^\d{7}$/.test(p.doc)) p.doc = '0' + p.doc; });   /* Excel se come el cero del DNI */
    var mx = Math.max.apply(null, P.map(function(p){ return p.nota || 0; })); P.forEach(function(p){ if(p.nota != null) p.nota = Math.min(100, mx <= 1 ? p.nota * 100 : (mx <= 20 ? p.nota * 5 : p.nota)); }); LGT.de20 = LGT.de20 || (mx > 1 && mx <= 20); return P; });
}
function legXlsx(f){
  return f.arrayBuffer().then(function(b){
    var u8 = new Uint8Array(b), dv = new DataView(b), e = -1, i; for(i = u8.length - 22; i >= 0 && i > u8.length - 66000; i--) if(dv.getUint32(i, true) === 0x06054b50){ e = i; break; } if(e < 0) throw 'zip';
    var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true), td = new TextDecoder(), O = {}, W = [];
    for(var k = 0; k < n; k++){ (function(){ var met = dv.getUint16(p + 10, true), tc = dv.getUint32(p + 20, true), ln = dv.getUint16(p + 28, true), lx = dv.getUint16(p + 30, true), lc = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true), nom = td.decode(u8.subarray(p + 46, p + 46 + ln)), ini = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), dat = u8.subarray(ini, ini + tc); p += 46 + ln + lx + lc;
      if(/^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/.test(nom)) W.push((met === 8 ? new Response(new Blob([dat]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function(x){ return new Uint8Array(x); }) : Promise.resolve(dat)).then(function(d){ O[nom] = td.decode(d); })); })(); }
    return Promise.all(W).then(function(){ var P = new DOMParser(), S = O['xl/sharedStrings.xml'] ? [].map.call(P.parseFromString(O['xl/sharedStrings.xml'], 'application/xml').getElementsByTagName('si'), function(si){ return [].filter.call(si.getElementsByTagName('t'), function(t){ return t.parentNode.nodeName !== 'rPh'; }).map(function(t){ return t.textContent; }).join(''); }) : [];
      return Object.keys(O).filter(function(k){ return /sheet\d+/.test(k); }).sort().map(function(k){ return [].slice.call(P.parseFromString(O[k], 'application/xml').getElementsByTagName('row'), 0, 3000).map(function(r){ var F = []; [].forEach.call(r.getElementsByTagName('c'), function(c){ var m = /^[A-Z]+/.exec(c.getAttribute('r') || ''), ci = 0; if(m){ for(var i = 0; i < m[0].length; i++) ci = ci * 26 + m[0].charCodeAt(i) - 64; ci--; } else ci = F.length; if(ci > 80) return; var t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0], is = c.getElementsByTagName('t')[0]; F[ci] = t === 's' ? (S[+(v && v.textContent)] || '') : (t === 'inlineStr' ? (is ? is.textContent : '') : (v ? v.textContent : '')); }); for(var j = 0; j < F.length; j++) if(F[j] == null) F[j] = ''; return F; }); }); });
  });
}
function legEmpDe(t, ruc){ var n = legN(t), E = LGJ.S.empresas || []; return E.filter(function(e){ return (ruc && e.ruc === ruc) || (String(t || '').replace(/\D/g, '') === e.ruc && e.ruc) || (n && legN(e.n) === n); })[0] || (n.length > 4 ? (E.filter(function(e){ return legN(e.n).indexOf(n) > -1 || n.indexOf(legN(e.n)) > -1; }).slice(0, 2).length === 1 ? E.filter(function(e){ return legN(e.n).indexOf(n) > -1 || n.indexOf(legN(e.n)) > -1; })[0] : null) : null); }
function legPrevia(){
  LGT.P.forEach(function(p){ if(p.enl === undefined){ var e = p.ya ? null : legEmpDe(p.empresa, p.ruc); p.enl = e ? e.enlace : ''; } if(p.va === undefined) p.va = true; });
  var yaDue = LGT.A.filter(function(a){ return a.q && a.q.ya && LGT.P.indexOf(a.q) < 0; }), P = LGT.P.slice(); yaDue.forEach(function(a){ if(P.indexOf(a.q) < 0){ a.q.va = true; P.push(a.q); } }); LGT.V = P;
  var sin = LGT.A.filter(function(a){ return !a.q; }), con = LGT.A.length - sin.length, nu = P.filter(function(p){ return !p.ya; }).length;
  if(!P.length && !LGT.A.length){ legMsg('lt-m', 'Ahí no encontré una lista de supervisores ni documentos. Revisa que tu Excel tenga una columna con sus nombres.'); return; }
  var h = '<div class="rej cum-cifras">' + cifra('Supervisores', String(P.length), nu + (nu === 1 ? ' nuevo' : ' nuevos') + (P.length - nu ? ' · ' + (P.length - nu) + ' ya estaban' : ''), '') + cifra('Archivos con dueño', String(con), 'se copian a su legajo', con ? 'ok' : '') + cifra('Sin dueño', String(sin.length), sin.length ? 'dime de quién son' : 'ninguno', sin.length ? 'ojo' : '') + '</div>';
  if(LGT.de20) h += '<div class="aviso">Tus notas están sobre 20: se guardan sobre 100 (16 → 80).</div>';
  if(P.length) h += '<div class="tabla-caja lg-pv"><table class="cum-fis-t"><thead><tr><th></th><th>Supervisor</th><th>Subcontrata</th><th>Frente</th><th>Ingreso</th><th>Archivos</th></tr></thead><tbody>' + P.map(function(p, i){ var A = LGT.A.filter(function(a){ return a.q === p; }), C = {}; A.forEach(function(a){ C[a.t] = (C[a.t] || 0) + 1; });
      return '<tr><td><input type="checkbox" data-pv="' + i + '" aria-label="Traer a ' + esc(p.nombre) + '"' + (p.va ? ' checked' : '') + '></td><td><b>' + esc(p.nombre) + '</b><small>' + (p.doc ? esc(p.doc) + ' · ' : '') + (p.ya ? 'ya está: se completa' : 'nuevo') + '</small></td><td>' + (p.ya ? esc(_cumNom(p.ya.empresa)) : '<select data-pe="' + i + '" aria-label="Subcontrata de ' + esc(p.nombre) + '">' + legEmpOps(p.enl, p.empresa ? '«' + String(p.empresa).slice(0, 40) + '» (como está)' : 'Sin subcontrata: elige…').replace('<option value="otra">Otra que no está en OBRASST…</option>', '') + '</select>') + '</td><td>' + esc(p.frente || (p.ya && p.ya.frente) || '—') + '</td><td>' + (p.ingreso ? _cumF(p.ingreso) : '—') + (p.nota != null ? '<small>nota ' + Math.round(p.nota) + '</small>' : '') + '</td><td>' + (A.length ? LGJ_DOC.filter(function(d){ return C[d[0]]; }).map(function(d){ return (d[0] === 'cv' ? 'CV' : d[1].split(' ')[0].toLowerCase()) + (C[d[0]] > 1 ? ' ×' + C[d[0]] : ''); }).join(', ') : '<span class="cum-gris">ninguno</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  if(sin.length) h += '<h3 class="cum-h3">¿De quién son estos?</h3><ul class="lg-docs">' + sin.slice(0, 200).map(function(a){ var i = LGT.A.indexOf(a); return '<li><span>' + esc(a.r.split('/').pop()) + '<small>' + esc(a.r.split('/').slice(0, -1).join(' › ')) + '</small></span><select data-ps="' + i + '" aria-label="Dueño de ' + esc(a.r) + '"><option value="">No copiar</option>' + P.map(function(p, k){ return '<option value="' + k + '">' + esc(p.nombre) + '</option>'; }).join('') + '</select></li>'; }).join('') + '</ul>';
  if(LGT.no.length) h += '<details class="lg-resp"><summary>' + _cumPl(LGT.no.length, 'archivo que no se copia', 'archivos que no se copian') + '</summary><ul>' + LGT.no.slice(0, 100).map(function(n){ return '<li>' + esc(n[0]) + ' <small>(' + esc(n[1]) + ')</small></li>'; }).join('') + '</ul></details>';
  h += '<p class="sub" style="margin-top:12px">Trae solo datos y CV de personas que trabajan o trabajaron en tu obra, para gestionar la seguridad.</p><p class="msg" id="lt-m" role="status"></p>';
  $('hoja-cuerpo').innerHTML = h; var pie = $('hoja-pie'); if(!pie){ pie = document.createElement('div'); pie.className = 'hoja-pie'; pie.id = 'hoja-pie'; $('hoja').appendChild(pie); }
  pie.innerHTML = '<button type="button" class="bt sec" id="lt-otra">Volver a elegir</button><button type="button" class="bt" id="lt-ok">Copiar a OBRASST</button>'; $('lt-otra').onclick = legTraer; $('lt-ok').onclick = legCopia;
  Array.prototype.forEach.call(document.querySelectorAll('[data-pv]'), function(b){ b.onchange = function(){ P[+b.getAttribute('data-pv')].va = b.checked; }; }); Array.prototype.forEach.call(document.querySelectorAll('[data-pe]'), function(b){ b.onchange = function(){ P[+b.getAttribute('data-pe')].enl = b.value; }; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-ps]'), function(b){ b.onchange = function(){ var a = LGT.A[+b.getAttribute('data-ps')]; a.q2 = b.value === '' ? null : P[+b.value]; }; });
}
function legCopia(){
  var V = LGT.V.filter(function(p){ return p.va; }), b = $('lt-ok'); if(!V.length){ legMsg('lt-m', 'Marca al menos a uno.'); return; } b.disabled = true; $('lt-otra').disabled = true; legMsg('lt-m', 'Guardando a los supervisores…', 1);
  var nue = V.filter(function(p){ return !p.id; }), lotes = []; for(var i = 0; i < nue.length; i += 200) lotes.push(nue.slice(i, i + 200)); var malos = [];
  var fila = function(p){ var o = { nombre:p.nombre, doc:p.doc || (p.ya && p.ya.doc) || '' }; var e = (LGJ.S.empresas || []).filter(function(q){ return q.enlace === p.enl; })[0]; if(p.ya) o.empresa = p.ya.empresa; else o.empresa = e ? (e.ruc || e.n) : p.empresa;
    ['cargo', 'frente', 'ingreso', 'proyecto', 'salida', 'cel', 'correo'].forEach(function(k){ if(p[k]) o[k] = p[k]; }); if(p.nota != null) o.nota_prev = String(Math.round(p.nota * 10) / 10); return o; };
  /* al que ya tiene legajo se le completan solo los datos que vienen; al que usa OBRASST y no tiene legajo, se le crea */
  lotes.reduce(function(pr, L){ return pr.then(function(){
    var ya = L.filter(function(p){ return p.ya; }), no = L.filter(function(p){ return !p.ya; });
    return ya.reduce(function(q, p){ return q.then(function(){ var o = fila(p); delete o.empresa; delete o.nombre; if(!o.doc) delete o.doc; if(p.ya.id) o.id = p.ya.id; else { o.uid = p.ya.uid; o.enlace = p.ya.enlace; o.nombre = p.ya.nombre; o.ingreso = o.ingreso || p.ya.ingreso; } return legRpc('sst_sup_guardar', o).then(function(r){ p.id = r.id; }, function(e){ if(p.ya.id) p.id = p.ya.id; malos.push(p.nombre + ': ' + legFallo(e)); }); }); }, Promise.resolve())
      .then(function(){ return no.length ? legRpc('sst_sup_cargar', { filas:no.map(fila) }).then(function(r){ no.forEach(function(p, k){ p.id = (r.ids || [])[k] || null; }); (r.malos || []).forEach(function(m){ malos.push(no[m.i - 1].nombre + ': ' + (LGJ_MOT[m.m] || 'revisa sus datos')); }); }) : null; }); }); }, Promise.resolve()).then(function(){
    var A = LGT.A.map(function(a){ return { a:a, p:a.q2 !== undefined ? a.q2 : a.q }; }).filter(function(x){ return x.p && x.p.va && x.p.id && !x.a.ok; }), n = 0, rep = 0, mal = [];
    A = A.filter(function(x){ var D = legDocs(x.p.ya || {}), nom = x.a.r.split('/').pop(); if(D.some(function(d){ return d.n === nom && +d.peso === x.a.f.size; })){ rep++; x.a.ok = true; return false; } return true; });
    var una = function(){ var x = A.shift(); if(!x) return Promise.resolve(); return legSube(x.p.id, x.a.f, x.a.t).then(function(){ x.a.ok = true; }, function(e){ mal.push(x.a.r.split('/').pop() + ': ' + legFallo(e)); }).then(function(){ n++; legMsg('lt-m', 'Copiando archivos: ' + n + ' de ' + tot + '…', 1); return una(); }); }, tot = A.length;
    return Promise.all([una(), una(), una()]).then(function(){ return legRecarga(); }).then(function(){
      var bien = V.filter(function(p){ return p.id; }).length, T = malos.concat(mal);
      $('hoja-cuerpo').innerHTML = '<div class="lg-fin"><b>✓ ' + _cumPl(bien, 'supervisor', 'supervisores') + ' y ' + _cumPl(tot - mal.length, 'archivo', 'archivos') + ' en OBRASST</b><p>' + (rep ? _cumPl(rep, 'archivo ya estaba', 'archivos ya estaban') + ' y no se repitió. ' : '') + 'Tu carpeta quedó igual. Si después agregas algo, tráela otra vez: solo se copia lo nuevo.</p></div>' + (T.length ? '<h3 class="cum-h3">Por revisar</h3><ul>' + T.slice(0, 60).map(function(t){ return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '');
      $('hoja-pie').innerHTML = (mal.length ? '<button type="button" class="bt sec" id="lt-re">Reintentar los que faltan</button>' : '') + '<button type="button" class="bt" id="lt-fin">Ver la tabla</button>'; $('lt-fin').onclick = cerrarHoja; if($('lt-re')) $('lt-re').onclick = function(){ legPrevia(); };
    });
  }).catch(function(e){ b.disabled = false; $('lt-otra').disabled = false; legMsg('lt-m', legFallo(e)); });
}
function legModelo(){ _cumConXls(function(){ bajarBlob(_cumXls([{ n:'Supervisores', tit:'Supervisores de contratistas', sub:'Llena una fila por persona. Solo el nombre es obligatorio.', cols:[['Apellidos y nombres', 34], ['DNI', 12], ['Subcontrata', 30], ['Cargo', 22], ['Frente', 18], ['Ingreso a la subcontrata', 16], ['Ingreso al proyecto', 16], ['Celular', 14], ['Nota de evaluación', 12]].map(function(c){ return { t:c[0], w:c[1] }; }), filas:[] }], 'Supervisores'), 'Modelo - supervisores de contratistas.xlsx'); }); }

/* ══ llevárselo: el Excel y el ZIP por subcontrata ══ */
function legXls(){
  _cumConXls(function(){
    var T = LGJ.S.todo, cols = [['Supervisor', 32], ['Documento', 13], ['Subcontrata', 30], ['Cargo', 20], ['Frente', 18], ['Estado', 14], ['Ingreso a la subcontrata', 14], ['Tiempo en la subcontrata', 16], ['Ingreso al proyecto', 14], ['Tiempo en el proyecto', 16], ['Salida', 12], ['Celular', 13]].concat(T ? [['CV', 7], ['Documentos', 11], ['Entrevista', 12], ['Nota de entrevista', 10], ['Entrevistó', 22]] : [], [['Última evaluación', 12], ['Nota (0 a 100)', 10], ['La anterior', 10]], T ? [['¿Volvería?', 14], ['Motivo', 30]] : []).map(function(c){ return { t:c[0], w:c[1] }; });
    var F = LGJ.L.map(function(x){ var v = x.ev || {}, e = legEnt(x) || {}, s = x.s || {}, n = v.nota != null ? v.nota : (s.nota_prev != null ? Math.round(s.nota_prev) : null);
      return [{ v:x.nombre, b:1 }, x.doc || '', x.empresa || '', x.cargo || '', x.frente || '', { v:LGJ_EST[x.estado][0], st:LGJ_EST[x.estado][1] === 'azul' ? 'ok' : LGJ_EST[x.estado][1] }, x.ingreso ? _cumF(x.ingreso) : '', x.estado === 'activo' || x.estado === 'libre' ? legTiempo(x.ingreso, x.salida) : '', x.proyecto ? _cumF(x.proyecto) : '', x.estado === 'activo' || x.estado === 'libre' ? legTiempo(x.proyecto || x.ingreso, x.salida) : '', x.salida ? _cumF(x.salida) : '', x.cel || '']
        .concat(T ? [legDocs(x, 'cv').length ? 'Sí' : { v:'No', st:'mal' }, legDocs(x).length, e.resultado || (e.estado === 'rendida' ? 'por decidir' : (e.estado === 'citada' ? 'asignada' : '')), e.nota == null ? '' : e.nota, e.cerrado_n || e.asig_n || ''] : [], [v.ult ? _cumF(v.ult) : '', n == null ? { v:'sin evaluar', st:'gris' } : { v:n, st:_fisCl2(n) }, v.antes == null ? '' : v.antes], T ? [s.recom ? LGJ_REC[s.recom][0] : '', s.recom_nota || ''] : []); });
    var tit = 'Supervisores de contratistas · ' + _cumObraN(); bajarBlob(_cumXls([{ n:'Supervisores', tit:tit, sub:'Al ' + _cumF(legHoy()) + ' · documento interno: no se comparte con las subcontratas', cols:cols, filas:F }], tit), _cumArchivo(tit + ' ' + legHoy()) + '.xlsx');
  });
}
/* los archivos de un legajo, con sus PDF: [{ d:carpeta, n:nombre, k:llave, b:() → blob }]. Lo usan el ZIP y la copia a la carpeta (nube.js) */
function legPiezas(x){
  var lim = function(t){ return String(t || '').replace(/[\\\/:*?"<>|#%~]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Sin nombre'; }, d = lim(_cumNom(x.empresa || 'Sin subcontrata')) + '/' + lim(x.nombre), e = legEnt(x), P = legDocs(x).map(function(q){ return { d:d, k:'sup:' + q.id, n:lim((q.tipo === 'cv' && !/cv|curric/i.test(q.n) ? 'CV - ' : '') + q.n), b:function(){ return isbUrl(q.u).then(function(u){ return fetch(u); }).then(function(r){ return r.blob(); }); } }; });
  if(e && e.estado === 'cerrada') P.push({ d:d, k:'ent:' + e.id, n:lim('Entrevista y evaluacion inicial - ' + x.nombre) + '.pdf', b:function(){ return Promise.all([legRpc('sst_ent_ver', { id:e.id }), legPdfListo()]).then(function(R){ return supEntPdf(R[0].e, x, legCtx()).output('blob'); }); } });
  if(x.ev && x.ev.ult) P.push({ d:d, k:'sev:' + x.evuid + ':' + x.ev.ult + ':' + x.ev.nota, n:lim('Evaluacion de desempeno - ' + x.ev.ult) + '.pdf', b:function(){ return Promise.all([sbRpc('sst_cad_sup_ver', { p:{ emp:YO.obra.id, de:x.emp, uid:x.evuid } }), legPdfListo()]).then(function(R){ return supEvalPdf(R[0].l[0], x, SUP_G, SUP_V, legCtx()).output('blob'); }); } });
  return P;
}
function legZip(L){
  var P = L.reduce(function(a, x){ return a.concat(legPiezas(x)); }, []); if(!P.length){ toast('Todavía no hay archivos en ' + (L.length === 1 ? 'su legajo' : 'los legajos')); return; }
  var ents = [], mal = 0, n = 0; toast('Juntando ' + P.length + ' archivos…');
  P.reduce(function(p, x){ return p.then(function(){ return x.b().then(function(b){ return b.arrayBuffer(); }).then(function(a){ ents.push({ nombre:x.d + '/' + x.n, datos:new Uint8Array(a) }); }, function(){ mal++; }).then(function(){ if(++n % 10 === 0) toast('Juntando ' + n + ' de ' + P.length + '…'); }); }); }, Promise.resolve()).then(function(){ if(!ents.length){ toast('No se pudieron bajar. Revisa tu conexión.'); return; } bajarBlob(isbZip(ents), _cumArchivo(L.length === 1 ? 'Legajo - ' + L[0].nombre : 'Legajos de supervisores - ' + _cumObraN()) + '.zip'); if(mal) toast(mal + ' no se pudieron bajar'); });
}
/* ══ LA SUBCONTRATA ══ presenta a su supervisor nuevo, ve en qué va cada uno (sin la nota) y completa sus propios datos. Lo mismo que en la app (SUPA) */
function legMios(c){
  _legCss(); Promise.all([legRpc('sst_sup_mio'), legRpc('sst_sup_presentados')]).then(function(R){
    if(!c.isConnected) return; var L = R[0].l || [], P = R[1].l || [], E = { postula:['Por entrevistar', 'ojo'], habilitado:['Habilitado', 'azul'], activo:['Activo', 'ok'], libre:['Ya no está', 'gris'], no:['No habilitado', 'mal'] };
    if(!L.length){ c.innerHTML = '<div class="tarj">' + iswVacio('Todavía no aplica', 'Sale cuando trabajas para una principal que usa OBRASST.') + '</div>'; return; }
    c.innerHTML = '<div class="tarj"><div class="tarj-cab"><div><h2>Tus supervisores en la obra</h2><p class="sub">Presentas al nuevo con su CV, la principal lo entrevista y te avisa si queda habilitado.</p></div><div class="isw-nuevos"><button type="button" class="bt" id="lm-n">＋ Presentar a un supervisor</button></div></div>' + (P.length ? '<div class="tabla-caja"><table><thead><tr><th>Supervisor</th><th>Para</th><th>Frente</th><th>Fechas</th><th>Estado</th></tr></thead><tbody>' + P.map(function(q){ var t = E[q.estado] || ['', 'gris']; return '<tr><td><b>' + esc(q.nombre) + '</b><small style="display:block">' + esc(q.cargo || '') + '</small></td><td>' + esc(q.de || '') + '</td><td>' + esc(q.frente || '—') + '</td><td>' + (q.estado === 'postula' ? (q.cita ? 'Entrevista: ' + _supF(q.cita) : 'Falta que le pongan fecha') : (q.ingreso ? 'Ingreso: ' + _cumF(q.ingreso) : '—')) + '</td><td>' + legPill(t[0], t[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>' : iswVacio('Todavía no presentas a nadie', 'Si llega un supervisor nuevo, preséntalo aquí antes de que ingrese.')) + '</div>' +
      '<div class="tarj"><div class="tarj-cab"><div><h2>Mis datos</h2><p class="sub">Si tú supervisas la seguridad en esa obra: tus fechas, tu frente y tu CV. Es una sola vez.</p></div></div>' + L.map(function(x, i){ return '<div class="isw-item"><div class="isw-item-cab"><b>' + esc(x.de) + '</b>' + (x.propio ? iswPill('Completo', 'ok') : iswPill('Falta completar', 'ojo')) + '<span class="isw-n"><button type="button" class="bt ' + (x.propio ? 'sec ' : '') + 'chico" data-lmd="' + i + '">' + (x.propio ? 'Ver o cambiar' : 'Completar') + '</button></span></div></div>'; }).join('') + '</div>';
    $('lm-n').onclick = function(){ legMioForm(c, L, null); }; Array.prototype.forEach.call(c.querySelectorAll('[data-lmd]'), function(b){ b.onclick = function(){ legMioForm(c, L, L[+b.getAttribute('data-lmd')]); }; });
  }, function(e){ if(c.isConnected) c.innerHTML = '<div class="tarj">' + iswVacio('No se pudo cargar', legFallo(e)) + '</div>'; });
}
/* x: mis datos en esa obra; sin x: presentar a uno nuevo */
function legMioForm(c, L, x){
  var ca = function(id, t, v, op){ return '<div class="campo"><label for="' + id + '">' + t + '</label><input id="' + id + '" ' + (op || 'maxlength="80"') + ' value="' + esc(v || '') + '"></div>'; }, hoy = hoyISO();
  abrirHoja(x ? 'Mis datos en la obra' : 'Presentar a un supervisor', x ? 'Para ' + x.de : 'La principal lo entrevista y te avisa si queda habilitado', '<div class="lg-form">' + (!x && L.length > 1 ? '<div class="campo"><label for="lf-e">¿Para quién?</label><select id="lf-e">' + L.map(function(q){ return '<option value="' + esc(q.enlace) + '">' + esc(q.de) + '</option>'; }).join('') + '</select></div>' : '') +
    (x ? '' : ca('lf-n', 'Nombre y apellido', '', 'maxlength="120"')) + ca('lf-d', 'DNI o CE', x && x.doc, 'maxlength="15"') + ca('lf-c', 'Cargo', (x && x.cargo) || 'Supervisor SST') + ca('lf-t', 'Celular', x && x.cel, 'type="tel" maxlength="20"') + ca('lf-f', 'Frente', x && x.frente, 'maxlength="80" list="dl-frentes"') +
    (x ? ca('lf-i', 'Ingresé a mi empresa el', x.ingreso, 'type="date" max="' + hoy + '"') + ca('lf-p', 'Estoy en la obra desde', x.proyecto, 'type="date" max="' + hoy + '"') : ca('lf-v', '¿Cuándo ingresaría?', '', 'type="date" min="' + hoy + '"')) + '</div>' + (x ? '<p class="isw-ayuda">Si antes estuviste en la obra con otra empresa, pon la primera fecha en «Estoy en la obra desde».</p>' : '') +
    (x && (x.docs || []).length ? '<div class="lg-docs">' + x.docs.map(function(d){ return '<p>📎 <a ' + isbHref(d.u) + '>' + esc(d.n) + '</a> <button type="button" class="cum-lk" data-lmq="' + esc(d.id) + '">Quitar</button></p>'; }).join('') + '</div>' : '') + '<div class="campo"><label for="lf-cv">' + (x ? 'Mi CV' : 'Su CV') + ' <small>(PDF, Word o foto)</small></label><input type="file" id="lf-cv" accept=".pdf,.doc,.docx,image/*"></div>' +
    (x ? '<label class="chk"><input type="checkbox" id="lf-ok1"' + (x.propio ? ' checked' : '') + '> <span>Acepto que ' + esc(x.de) + ' guarde mis datos y mi CV para gestionar la seguridad de la obra.</span></label>' : '') + '<p class="msg" id="lf-m" role="status"></p>', '<button type="button" class="bt" id="lf-ok">' + (x ? 'Guardar' : 'Presentarlo') + '</button>', { ancha:true });
  Array.prototype.forEach.call(document.querySelectorAll('[data-lmq]'), function(b){ b.onclick = function(){ legRpc('sst_sup_mio', { enlace:x.enlace, quitar:b.getAttribute('data-lmq') }).then(function(){ cerrarHoja(); toast('Quitado'); legMios(c); }, function(e){ legMsg('lf-m', legFallo(e)); }); }; });
  $('lf-ok').onclick = function(){
    var b = this, f = $('lf-cv').files[0], enl = x ? x.enlace : ($('lf-e') ? $('lf-e').value : L[0].enlace), p = { enlace:enl, doc:$('lf-d').value.trim(), cargo:$('lf-c').value.trim(), cel:$('lf-t').value.trim(), frente:$('lf-f').value.trim() };
    if(x){ if(!$('lf-ok1').checked){ legMsg('lf-m', LGJ_MOT.acepta); return; } p.guardar = 1; p.acepta = '1'; p.tipo = 'cv'; p.ingreso = $('lf-i').value; p.proyecto = $('lf-p').value; } else { p.nombre = $('lf-n').value.trim(); p.previsto = $('lf-v').value; if(p.nombre.split(/\s+/).length < 2){ legMsg('lf-m', LGJ_MOT.nombre); return; } if(p.doc.replace(/\W/g, '').length < 8){ legMsg('lf-m', LGJ_MOT.doc); return; } }
    b.disabled = true; legMsg('lf-m', 'Guardando…', 1);
    (f ? isbSubePriv(enl, f, f.name) : Promise.resolve('')).then(function(u){ p.url = u; p.archivo = u ? f.name : ''; return legRpc(x ? 'sst_sup_mio' : 'sst_sup_presentar', p); }).then(function(){ cerrarHoja(); toast(x ? 'Guardado' : 'Presentado: la principal ya lo ve'); legMios(c); }).catch(function(e){ b.disabled = false; legMsg('lf-m', legFallo(e)); });
  };
}
function _legCss(){
  if($('leg-css')) return; var s = document.createElement('style'); s.id = 'leg-css';
  s.textContent = '.lg-pasos{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:0 0 14px}.lg-pasos button{display:grid;gap:1px;text-align:left;border:1px solid var(--raya);background:var(--panel);border-radius:10px;padding:12px 14px;font:inherit;color:inherit;cursor:pointer}.lg-pasos b{font-size:22px}.lg-pasos span{font-weight:600;font-size:13.5px}.lg-pasos small{color:var(--gris);font-size:12px}.lg-pasos [aria-selected=true]{border-color:var(--azul);box-shadow:inset 0 0 0 1px var(--azul)}' +
    '.lg-t td{vertical-align:top}.lg-t th,.lg-t td{padding-left:10px;padding-right:8px}.lg-t th{white-space:normal;line-height:1.3}.lg-t td:first-child{min-width:150px}.lg-t th:last-child,.lg-t td:last-child{position:sticky;right:0;background:var(--panel);text-align:right;padding-right:12px}@media(max-width:640px){.lg-t th:last-child,.lg-t td:last-child{position:static}}.lg-t td small{display:block}.lg-t .lg-n{font-weight:600}.lg-ini{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}.lg-ini h2{font-size:16px;margin:0 0 6px}.lg-ini p{color:var(--gris);margin:0 0 14px}.lg-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:4px 14px}.lg-form .campo[hidden]{display:none}.lg-seg{margin:0 0 14px}' +
    '.lg-docs{list-style:none;margin:0;padding:0}.lg-docs li{display:flex;gap:10px;align-items:center;border-top:1px solid var(--raya);padding:9px 0}.lg-docs li:first-child{border-top:0}.lg-docs li>span{flex:1;min-width:0;overflow-wrap:anywhere}.lg-docs small{display:block;color:var(--gris);font-size:12.5px}.lg-docs select{max-width:220px}.lg-sube{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:8px 0 0}.lg-sube label{cursor:pointer}' +
    '.lg-rec{display:flex;gap:8px;flex-wrap:wrap}.lg-rec button{border:1px solid var(--raya2);background:var(--panel);border-radius:9px;padding:8px 16px;font:inherit;color:inherit;cursor:pointer}.lg-rec [aria-checked=true].ok{background:var(--ok);border-color:var(--ok);color:#fff}.lg-rec [aria-checked=true].ojo{background:#8a5a00;border-color:#8a5a00;color:#fff}.lg-rec [aria-checked=true].mal{background:var(--mal);border-color:var(--mal);color:#fff}.lg-recn{margin:8px 0 0}' +
    '.lg-quien{display:grid;gap:2px;margin:0 0 14px;max-height:300px;overflow:auto}.lg-quien label{display:flex;gap:9px;align-items:center;padding:9px 4px;border-top:1px solid var(--raya);cursor:pointer}.hoja .lg-quien input,.hoja .lg-op input[type=radio],.hoja .lg-pv input[type=checkbox],.hoja .lg-tem input{width:17px;height:17px;flex:none;margin:0;padding:0}.lg-guia{margin:0 0 14px;padding-left:20px;display:grid;gap:8px}.lg-guia span{display:block;color:var(--gris);font-size:13.5px}.lg-qr{text-align:center}.lg-qr img{width:min(260px,80vw);height:auto}' +
    '.lg-nota{display:flex;gap:16px;align-items:center;border-radius:12px;padding:14px 18px;margin:0 0 10px}.lg-nota.ok{background:#E7F6EE;color:#0E4D2E}.lg-nota.mal{background:#FDE8E8;color:#7A1216}.lg-nota b{font-size:38px;line-height:1}.lg-nota small{display:block;font-size:12.5px}.lg-resp{margin:12px 0}.lg-resp summary{cursor:pointer;font-weight:600}.lg-resp ol{padding-left:20px;display:grid;gap:10px;margin:10px 0}.lg-resp li b,.lg-resp li span,.lg-resp li small{display:block}.lg-tem{display:grid;gap:4px;margin:0 0 12px}.lg-fir{border:1px solid var(--raya2);border-radius:10px;overflow:hidden;background:#fff}.lg-fir canvas{display:block;touch-action:none}' +
    '.lg-preg{border:1px solid var(--raya);border-radius:10px;padding:10px 14px 12px;margin:0 0 12px}.lg-preg legend{font-weight:600;font-size:13px;padding:0 6px}.lg-preg textarea{width:100%}.lg-op{display:flex;gap:8px;align-items:center;margin:6px 0 0}.lg-op input[data-po]{flex:1;min-width:0}.lg-pb{display:flex;gap:16px;margin:8px 0 0}' +
    '.lg-trae{border:2px dashed var(--raya2);border-radius:14px;padding:18px;text-align:center;margin:0 0 12px}.lg-trae.on{border-color:var(--azul)}.lg-trae p{color:var(--gris);margin:12px 0 0}.lg-tr2{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}.lg-g{display:grid;gap:6px;justify-items:center;border:1px solid var(--raya);background:var(--panel);border-radius:12px;padding:20px 16px;font:inherit;color:inherit;cursor:pointer}.lg-g:hover{border-color:var(--azul)}.lg-g i{font-style:normal;font-size:30px}.lg-g small{color:var(--gris)}.lg-pv{max-height:46vh;overflow:auto}.lg-pv small{display:block;color:var(--gris)}.lg-pv select{max-width:210px}.lg-fin{background:#E7F6EE;color:#0E4D2E;border-radius:12px;padding:16px 18px}.lg-fin b{font-size:18px}.lg-fin p{margin:6px 0 0}';
  document.head.appendChild(s);
}
