/* OBRASST · el portal · LOS DOCUMENTOS DE GESTIÓN DE CADA SUBCONTRATA (23/12/2026)
   Marcelo: «un flujo donde la principal le pida documentos a la subcontrata, por ejemplo a inicio de año: su IPERC, sus PETS, sus
   programas… que lo suba y en ese momento la principal lo vea; que se ponga cuándo se elaboró y avise un mes antes del año; que la
   subcontrata renueve cuando quiera y se le notifique a la principal; el que está en OBRASST es el que vale, el que guía a todos; y
   cada subcontrata ve lo suyo, la principal ve lo de todas».
   Cada entrega es una versión. La aprobada es la vigente y no se cambia: para cambiarla se sube otra, y la anterior sigue valiendo hasta
   que la principal apruebe la nueva. Los archivos van al espacio privado «gestion» (solo esa subcontrata y su principal los abren).
   Servidor: sql/2026-12-23n-gestion-documental.sql. Necesita portal/cadena.js (CAD_REQ_CAT, cadCorto). La versión la sella huellas.py (GESDOC_VER). */
var GES = { caja:null, j:null, lado:'', filtro:'', busca:'', enlace:'', pide:0 };
var GES_OBS = ['Falta la firma', 'Falta la aprobación de la gerencia', 'No es de esta obra', 'No tiene fecha de elaboración', 'No se lee: vuelve a escanearlo', 'Está incompleto', 'Faltan actividades de la obra', 'Es una versión anterior'];
var GES_MOTIVO = { archivo:'El archivo no subió bien: vuelve a intentarlo.', cambio:'Escribe qué cambió respecto de la versión que vale hoy.', fecha:'Revisa la fecha de elaboración: no puede ser de después de hoy.', plazo:'Revisa la fecha límite: desde hoy y hasta un año.',
  ya_vencido:'Con esa fecha de elaboración ya estaría vencido: sube la versión actualizada.', otra_version:'La subcontrata acaba de subir otra versión: míralo de nuevo.', no_entregado:'Ya no hay nada por revisar ahí.', nota:'Escribe el motivo (unas palabras).', carpeta:'Esa carpeta ya no está: elige otra.', carpeta_repetida:'Ya hay una carpeta con ese nombre.', nombre:'Ponle un nombre de 3 letras o más.',
  repetido:'Ese documento ya está en la lista: súbelo como versión nueva.', items:'Escribe el nombre del documento.', 'muy-grande':'El archivo pesa más de 25 MB: comprímelo.', tipo:'Ese tipo de archivo no va: usa PDF, Word, Excel o foto.' };
function gesMotivo(j, x){ var k = (j && j.motivo) || (typeof x === 'string' ? x : ''); return GES_MOTIVO[k] || cadMotivo(j, x); }
function gesHoy(){ return (GES.j && GES.j.hoy) || hoyISO(); }
function gesF(d){ return d ? _cadFechaD(d) : ''; }
function gesPill(t, c){ return '<span class="pill ' + (c || 'gris') + '">' + esc(t) + '</span>'; }
/* el estado de un documento: [texto, color, detalle] */
function gesEst(q){
  var d = q.dias == null ? null : +q.dias, nv = q.nueva || null, vg = q.vigente || null;
  if(q.rev) return ['Por revisar', 'rev', vg && q.hoy === 'aprobado' ? 'v' + ((nv || {}).n || '') + ' · vale la v' + vg.n : 'versión ' + ((nv || {}).n || 1)];
  if(q.hoy === 'vencido') return ['Vencido', 'mal', 'desde el ' + gesF(q.vence)];
  if(q.hoy === 'observado') return ['Observado', 'obs', 'lo corrige la subcontrata'];
  if(q.hoy === 'aprobado'){
    if(d != null && d <= 30) return [d <= 0 ? 'Vence hoy' : 'Vence en ' + d + (d === 1 ? ' día' : ' días'), 'pv', gesF(q.vence)];
    if(q.renueva) return ['Vigente', 'ok', 'pediste renovarlo'];
    return ['Vigente', 'ok', q.vence ? 'hasta el ' + gesF(q.vence) : (q.cada === 'mes' ? 'el de este mes' : 'sin vencimiento')];
  }
  var p = q.plazo_dias == null ? null : +q.plazo_dias;
  return p != null && p < 0 ? ['Fuera de plazo', 'mal', 'era hasta el ' + gesF(q.plazo)] : ['Falta', 'ab', q.plazo ? 'hasta el ' + gesF(q.plazo) : (q.cada === 'mes' ? 'el de este mes' : 'sin entregar')];
}
function gesClave(q){ return q.cat ? 'k:' + q.cat : 'n:' + String(q.item || '').toLowerCase().trim(); }
function gesOrden(k){ var i = -1; if(k.indexOf('k:') === 0) CAD_REQ_CAT.forEach(function(x, n){ if('k:' + x.k === k) i = n; }); return i < 0 ? 900 : i; }
var GES_CORTO = { iperc:'IPERC', pets:'PETS', politica:'Política', plan:'Plan de SST', risst:'RISST', programa:'Programa anual de SST', 'prog-cap':'Programa de capacitaciones', 'prog-insp':'Programa de inspecciones', mapa:'Mapa de riesgos', emergencia:'Plan de emergencias',
  legal:'Requisitos legales', organigrama:'Organigrama y supervisor', hds:'HDS', equipos:'Certificados de equipos', emo:'Aptitud médica', sctr:'SCTR', epp:'Registro de EPP', capac:'Registro de capacitación', insp:'Registro de inspecciones', estad:'Estadística' };

/* ══ la puerta ══ */
function gesPintar(caja){ _gesCss(); GES.caja = caja; gesTraer(true); }
function gesTraer(limpia){
  var c = GES.caja, n = ++GES.pide; if(!c) return Promise.resolve();
  if(limpia) c.innerHTML = '<div class="vacio">Cargando…</div>';
  return sbRpc('sst_ges_lista', { p:{ emp:(YO.obra || {}).id } }).then(function(j){
    if(n !== GES.pide || !c.isConnected) return;
    if(!j || !j.ok){ c.innerHTML = '<div class="vacio"><b>No se pudo cargar</b>' + esc(gesMotivo(j)) + '</div>'; return; }
    GES.j = j; gesTodo();
  }, function(e){ if(n === GES.pide && c.isConnected) c.innerHTML = '<div class="vacio"><b>No se pudo cargar</b>' + esc(gesMotivo(null, e)) + '</div>'; });
}
function gesTodo(){
  var c = GES.caja, j = GES.j; if(!c || !c.isConnected || !j) return;
  var hayAb = j.central || (j.abajo || []).length, hayAr = (j.arriba || []).length;
  if(!GES.lado || (GES.lado === 'abajo' && !hayAr)) GES.lado = hayAb ? 'arriba' : 'abajo';
  if(GES.lado === 'arriba' && !hayAb && hayAr) GES.lado = 'abajo';
  _cadAcc(''); if(['estado', 'reg', 'carp'].indexOf(GES.vista) < 0) GES.vista = 'estado';
  var nR = 0, nG = 0; (j.abajo || []).forEach(function(e){ (e.lista || []).forEach(function(q){ if(q.rev) gesEsReg(q) ? nR++ : nG++; }); });
  var tab = function(k, t, n){ return '<button type="button" role="tab" data-ges-t="' + k + '" aria-selected="' + (GES.vista === k) + '" class="' + (GES.vista === k ? 'on' : '') + '">' + t + (n ? ' <small>' + n + '</small>' : '') + '</button>'; };
  c.innerHTML = (hayAb && hayAr ? '<div class="seg ges-seg" role="tablist"><button type="button" role="tab" data-ges-l="arriba" aria-selected="' + (GES.lado === 'arriba') + '" class="' + (GES.lado === 'arriba' ? 'on' : '') + '">De mis subcontratas</button><button type="button" role="tab" data-ges-l="abajo" aria-selected="' + (GES.lado === 'abajo') + '" class="' + (GES.lado === 'abajo' ? 'on' : '') + '">Los míos, para mi principal</button></div>' : '') + '<div class="ges-tabs" role="tablist">' + (GES.lado === 'abajo' ? tab('estado', 'Lo que me piden') : tab('estado', 'Documentos de gestión', nG) + tab('reg', 'Registros y certificados', nR)) + tab('carp', '📁 Carpetas') + '</div><div id="ges-c"></div>';
  if(GES.lado === 'abajo' && GES.vista === 'reg') GES.vista = 'estado';
  Array.prototype.forEach.call(c.querySelectorAll('[data-ges-t]'), function(b){ b.onclick = function(){ GES.vista = b.getAttribute('data-ges-t'); if(GES.vista === 'carp' && GES.arb) GES.arb.ruta = []; gesTodo(); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-ges-l]'), function(b){ b.onclick = function(){ GES.lado = b.getAttribute('data-ges-l'); GES.filtro = ''; GES.arb = null; gesTodo(); }; });
  if(GES.vista === 'carp'){ if(GES.lado !== 'abajo' && (j.abajo || []).length){ _cadAcc('<button type="button" class="bt" id="ges-pedir">＋ Pedir documentos</button>'); $('ges-pedir').onclick = function(){ gesPedir(); }; } gesCarpetas($('ges-c'), j, GES.lado === 'abajo'); return; }
  if(GES.lado === 'abajo') gesAbajo($('ges-c'), j); else gesArriba($('ges-c'), j);
}

/* ══ 1 · LA PRINCIPAL: qué le toca revisar y el cuadro de todas ══ */
function gesArriba(c, j){
  var S = j.abajo || [];
  if(S.length && (j.manda || j.central)) _cadAcc('<button type="button" class="bt" id="ges-pedir">＋ Pedir documentos</button>');
  if($('ges-pedir')) $('ges-pedir').onclick = function(){ gesPedir('', GES.vista === 'reg' ? 'reg' : ''); };
  if(!S.length){ c.innerHTML = '<div class="tarj"><div class="tarj-cuerpo"><h2 style="margin-top:0">Los documentos de gestión de tus subcontratas</h2><p>Su IPERC, sus PETS, su política, sus programas. Cuando una subcontrata acepte tu invitación, se los pides aquí con un toque: ella los sube y tú los ves al instante.</p></div></div>'; return; }
  var K = {}, cols = [], n = { rev:0, mal:0, pv:0, obs:0, ab:0, ok:0 }, cola = [], tot = 0;
  S.forEach(function(e){ (e.lista || []).forEach(function(q){ if(gesEsReg(q) && q.rev && GES.vista === 'reg') cola.push({ q:q, e:e }); }); });
  if(GES.vista === 'reg'){ GES.cola = cola.map(function(x){ return { id:x.q.id, n:x.e.nombre, item:x.q.item }; }); gesRegs(c, j); return; }
  S.forEach(function(e){ e.m = {}; (e.lista || []).forEach(function(q){ if(gesEsReg(q)) return;
    var k = gesClave(q); if(!K[k]){ K[k] = { k:k, n:(q.cat && GES_CORTO[q.cat]) || q.item, t:q.item }; cols.push(K[k]); }
    e.m[k] = q; var s = gesEst(q); n[s[1]] = (n[s[1]] || 0) + 1; tot++; if(q.rev) cola.push({ q:q, e:e }); }); });
  cols.sort(function(a, b){ return gesOrden(a.k) - gesOrden(b.k) || a.n.localeCompare(b.n); });
  if(!tot){
    c.innerHTML = '<div class="tarj"><div class="tarj-cuerpo"><h2 style="margin-top:0">Empieza por los de inicio de año</h2><ol class="ges-pasos"><li><b>Los pides una vez.</b> IPERC, PETS, política, programas… con su fecha límite. Les llega el aviso al celular.</li><li><b>Cada una los sube</b> con su fecha de elaboración. Los ves en ese momento.</li>' +
      '<li><b>Los apruebas u observas.</b> El aprobado es el que vale en la obra: no se cambia sin que te enteres.</li><li><b>OBRASST avisa un mes antes</b> de que cumplan su año, a la subcontrata y a ti.</li></ol><button type="button" class="bt" id="ges-pedir2">＋ Pedir los de inicio de año</button></div></div>';
    $('ges-pedir2').onclick = function(){ gesPedir(); }; return;
  }
  cola.sort(function(a, b){ return String((a.q.nueva || a.q).entregado || '').localeCompare(String((b.q.nueva || b.q).entregado || '')); });
  GES.cola = cola.map(function(x){ return { id:x.q.id, n:x.e.nombre, item:x.q.item }; });
  var cif = function(k, et, v, pie, cl){ return '<button type="button" class="cifra ges-cf' + (cl ? ' ' + cl : '') + '" data-ges-f="' + k + '" aria-pressed="' + (GES.filtro === k) + '"' + (v ? '' : ' disabled') + '><span class="et">' + et + '</span><span class="v">' + v + '</span><span class="pie">' + pie + '</span></button>'; };
  var h = '<div class="ges-cifras" role="group" aria-label="Filtrar el cuadro">' + cif('rev', 'Te toca revisar', n.rev, n.rev ? 'acaban de subirlos' : 'nada por ahora', n.rev ? 'ojo' : '') + cif('mal', 'Vencidos o fuera de plazo', n.mal, n.mal ? 'recuérdales' : 'ninguno', n.mal ? 'mal' : '') +
    cif('pv', 'Vencen en 30 días', n.pv, n.pv ? 'pide su renovación' : 'ninguno', n.pv ? 'ojo' : '') + cif('ab', 'Faltan', n.ab, 'sin entregar', '') + cif('obs', 'Observados', n.obs, n.obs ? 'los corrige la subcontrata' : 'ninguno', '') + cif('ok', 'Vigentes', n.ok, 'de ' + tot + ' pedidos', '') + '</div>';
  if(cola.length) h += '<div class="tarj" id="ges-rev"><div class="tarj-cab"><div><h2>Te toca revisar</h2><p class="sub">Lo que subieron y espera tu respuesta. En las renovaciones, sigue valiendo la versión anterior.</p></div></div><ul class="ges-l">' + cola.slice(0, 12).map(function(x){
    var v = x.q.nueva || {}, vg = x.q.vigente;
    return '<li><div><b>' + esc(cadCorto(x.e.nombre)) + '</b> · ' + esc(x.q.item) + (vg ? ' ' + gesPill('Renovación: v' + vg.n + ' → v' + v.n, 'azul') : (x.q.origen === 'sub' ? ' ' + gesPill('Lo agregó ella', 'azul') : '')) + '<small>' + (v.emitido ? 'elaborado el ' + esc(gesF(v.emitido)) + ' · ' : '') + 'subido el ' + esc(_cadHora(v.entregado || x.q.entregado)) + (v.cambio ? ' · «' + esc(v.cambio) + '»' : '') + '</small></div><button type="button" class="bt chico" data-ges-ver="' + esc(x.q.id) + '">Revisar</button></li>'; }).join('') + '</ul></div>';
  h += '<div class="tarj"><div class="tarj-cab"><div><h2>El cuadro de la obra</h2><p class="sub">Cada subcontrata ve solo lo suyo; tú, lo de todas. Toca un cuadro para abrirlo.</p></div><span class="ges-bts">' + (S.length > 6 ? '<input type="search" id="ges-q" placeholder="Buscar empresa" aria-label="Buscar empresa" value="' + esc(GES.busca) + '">' : '') +
    ((n.mal || n.ab || n.obs || n.pv) && j.manda ? '<button type="button" class="bt sec chico" id="ges-plazo">🔔 Poner fecha límite a lo que falta</button>' : '') + '<button type="button" class="bt sec chico" id="ges-xls">Excel</button></span></div>' +
    '<div class="tabla-caja"><table class="ges-mat"><thead><tr><th>Empresa</th>' + cols.map(function(k){ return '<th title="' + esc(k.t) + '">' + esc(k.n) + '</th>'; }).join('') + '</tr></thead><tbody>' + S.map(function(e){
      var est = {}, ok = 0, T = Object.keys(e.m).length;
      var cel = cols.map(function(k){ var q = e.m[k.k]; if(!q) return '<td><span class="ges-na">No se le pide</span></td>'; var s = gesEst(q); est[s[1]] = 1; if(q.hoy === 'aprobado') ok++;
        return '<td><button type="button" class="ges-cel ' + s[1] + '" data-ges-ver="' + esc(q.id) + '"><b>' + esc(s[0]) + '</b><span>' + esc(s[2]) + '</span></button></td>'; }).join('');
      return '<tr data-est="' + Object.keys(est).join(' ') + '" data-nom="' + esc(gesNorm(e.nombre + ' ' + (e.ruc || ''))) + '"><td><b>' + esc(cadCorto(e.nombre)) + '</b><small>' + (T ? ok + ' de ' + T + ' vigentes' : 'nada pedido') + '</small>' + (T ? '' : '<button type="button" class="bt sec chico" data-ges-pide="' + esc(e.enlace) + '">Pedirle</button>') + '</td>' + cel + '</tr>'; }).join('') + '</tbody></table></div>' +
    '<p class="ges-na" id="ges-nada" hidden style="padding:8px 18px">Ninguna empresa con eso. Toca la cifra otra vez para ver todas.</p></div>';
  c.innerHTML = h;
  gesAtarVer(c);
  var filtra = function(){ var k = GES.filtro, t = gesNorm(GES.busca), v = 0;
    Array.prototype.forEach.call(c.querySelectorAll('tr[data-nom]'), function(tr){ var ok = (!k || (' ' + tr.getAttribute('data-est') + ' ').indexOf(' ' + k + ' ') > -1) && (!t || tr.getAttribute('data-nom').indexOf(t) > -1); tr.hidden = !ok; if(ok) v++; });
    Array.prototype.forEach.call(c.querySelectorAll('.ges-cel'), function(b){ b.classList.toggle('tenue', !!k && !b.classList.contains(k)); });
    Array.prototype.forEach.call(c.querySelectorAll('.ges-cf'), function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-ges-f') === k ? 'true' : 'false'); }); $('ges-nada').hidden = v > 0; };
  Array.prototype.forEach.call(c.querySelectorAll('.ges-cf'), function(b){ b.onclick = function(){ var k = b.getAttribute('data-ges-f'), r = $('ges-rev'); if(k === 'rev' && r){ try{ r.scrollIntoView({ behavior:'smooth', block:'start' }); }catch(_s){} return; } GES.filtro = GES.filtro === k ? '' : k; filtra(); }; });
  if($('ges-q')) $('ges-q').oninput = function(){ GES.busca = this.value; filtra(); };
  if($('ges-plazo')) $('ges-plazo').onclick = function(){ gesPlazo(S); };
  $('ges-xls').onclick = function(){ gesXls(S, cols); };
  Array.prototype.forEach.call(c.querySelectorAll('[data-ges-pide]'), function(b){ b.onclick = function(){ gesPedir(b.getAttribute('data-ges-pide')); }; });
  if(GES.filtro || GES.busca) filtra();
}
function gesNorm(t){ return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function gesAtarVer(c){ Array.prototype.forEach.call(c.querySelectorAll('[data-ges-ver]'), function(b){ b.onclick = function(){ gesVer(b.getAttribute('data-ges-ver')); }; }); }
function gesXls(S, cols){
  cargarCumple().then(function(){ _cumConXls(function(){
    var ST = { ok:'ok', rev:'ojo', pv:'ojo', obs:'ojo', mal:'mal', ab:'gris' }, tit = 'Documentos de gestión · ' + _cumObraN();
    var C = [{ t:'Empresa', w:34 }, { t:'RUC', w:14, al:'center' }].concat(cols.map(function(k){ return { t:k.n, w:20 }; }));
    var F = S.map(function(e){ return [{ v:e.nombre, b:1 }, e.ruc || ''].concat(cols.map(function(k){ var q = e.m[k.k]; if(!q) return { v:'No se le pide', st:'gris' }; var s = gesEst(q); return { v:s[0] + (s[2] ? ' · ' + s[2] : ''), st:ST[s[1]] }; })); });
    var det = []; S.forEach(function(e){ (e.lista || []).forEach(function(q){ var s = gesEst(q), v = q.vigente || q.nueva || {}; det.push([{ v:e.nombre, b:1 }, q.item, { v:s[0], st:ST[s[1]] }, v.n ? 'v' + v.n : '', gesF(v.emitido), gesF(q.vence), v.entregado ? _cadHora(v.entregado) : '', (q.vigente || {}).revisado_nombre || '', gesF(q.plazo)]); }); });
    bajarBlob(_cumXls([{ n:'Cuadro', tit:tit, sub:'Al ' + gesF(gesHoy()), cols:C, filas:F }, { n:'Detalle', tit:tit, sub:'Al ' + gesF(gesHoy()), cols:[{ t:'Empresa', w:32 }, { t:'Documento', w:42 }, { t:'Estado', w:18 }, { t:'Versión', w:9, al:'center' }, { t:'Elaborado', w:12, al:'center' }, { t:'Vence', w:12, al:'center' }, { t:'Subido', w:18, al:'center' }, { t:'Lo aprobó', w:24 }, { t:'Fecha límite', w:12, al:'center' }], filas:det }], tit), _cumArchivo('Documentos de gestion ' + _cumObraN() + ' ' + gesHoy()) + '.xlsx');
  }); }, function(){ toast('No se pudo armar el Excel. Revisa tu conexión.'); });
}
function gesMas(dias){ var d = new Date(gesHoy() + 'T12:00:00'); d.setDate(d.getDate() + dias); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
/* pedir: la gestión (los de inicio de año vienen marcados) o registros y certificados de un tema; con su carpeta, a todas o a algunas, con fecha límite */
function gesPedir(solo, modo){
  var S = (GES.j || {}).abajo || [], hoy = gesHoy(), y = +hoy.slice(0, 4), ay = +hoy.slice(5, 7) >= 11 ? y + 1 : y, X = [{ t:0 }];
  cadListaObra().then(function(G){
    var marca = {}; G.forEach(function(x){ marca[x.k || x.n] = x; });
    var L = CAD_REQ_CAT.map(function(x){ var m = marca[x.k]; return { k:x.k, n:x.n, mes:x.cada === 'mes', vig:m ? +m.vig || 0 : (x.vig || 0), ing:m ? !!m.ing : !!x.ing, on:G.length ? !!m : !!x.ini, ini:!!x.ini, c:(m && m.carpeta) || gesCarpDe(x.k) }; });
    G.forEach(function(x){ if(!x.k) L.push({ k:'', n:x.n, mes:x.cada === 'mes', vig:+x.vig || 0, ing:!!x.ing, on:true, c:x.carpeta || 'otros' }); });
    var grupo = function(t, s, F){ return '<fieldset class="ges-fs"><legend>' + t + ' <small>' + s + '</small></legend>' + L.map(function(x, i){ return F(x) ? '<div class="ges-op"><label class="ges-op-n"><input type="checkbox" data-gp="' + i + '"' + (x.on ? ' checked' : '') + '><span>' + esc(x.n) + '</span></label>' + gesCarpSel('data-gc="' + i + '"', x.c, 'Carpeta de ' + x.n) + (x.mes ? '<em>cada mes</em>' : '<select data-gv="' + i + '" aria-label="Vigencia de ' + esc(x.n) + '">' + CAD_VIG.map(function(o){ return '<option value="' + o[0] + '"' + (x.vig === o[0] ? ' selected' : '') + '>' + (o[0] ? 'vale ' + o[1] : 'no vence') + '</option>'; }).join('') + '</select>') + '</div>' : ''; }).join('') + '</fieldset>'; };
    var h = '<div class="ges-tabs" role="tablist"><button type="button" role="tab" data-gm2="ges">Documentos de gestión</button><button type="button" role="tab" data-gm2="reg">Registros, certificados y otros</button></div>' +
      '<div class="ges-dos"><div class="campo"><label for="gp-plazo">Fecha límite</label><input type="date" id="gp-plazo" min="' + esc(hoy) + '" value="' + esc(gesMas(modo === 'reg' ? 3 : 15)) + '"></div><p class="sub">Se les recuerda solo: 7, 3 y 1 día antes, ese día y al siguiente.</p></div>' +
      '<fieldset class="ges-fs"><legend>¿A quiénes?</legend><label class="ges-op"><input type="radio" name="gp-a" value="todas"' + (solo ? '' : ' checked') + '><span>A todas mis subcontratas (' + S.length + ')</span></label><label class="ges-op"><input type="radio" name="gp-a" value="algunas"' + (solo ? ' checked' : '') + '><span>Solo a algunas</span></label>' +
      '<div id="gp-emps"' + (solo ? '' : ' hidden') + ' class="ges-emps">' + S.map(function(e){ return '<label><input type="checkbox" data-ge="' + esc(e.enlace) + '"' + (solo === e.enlace ? ' checked' : '') + '> ' + esc(cadCorto(e.nombre)) + '</label>'; }).join('') + '</div></fieldset>' +
      '<div id="gp-ges"><h3 class="cad-h3">¿Qué documentos? <small class="sub">y a qué carpeta va cada uno</small></h3><div class="ges-bts" style="margin-bottom:10px"><button type="button" class="bt sec chico" data-gt="ini">Los de inicio de año</button><button type="button" class="bt sec chico" data-gt="todos">Marcar todos</button><button type="button" class="bt sec chico" data-gt="no">Ninguno</button><label class="chk">Para el año <select id="gp-anio">' + [y, y + 1].map(function(a){ return '<option' + (a === ay ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select></label></div>' +
      grupo('Inicio de año', 'la base del SIG y de la SST en la obra', function(x){ return x.ini; }) + grupo('Otros documentos', '', function(x){ return !x.ini && !x.mes; }) + grupo('Cada mes', 'se piden solos todos los meses', function(x){ return x.mes; }) +
      '<div class="campo"><label for="gp-otros">Otros que no están en la lista <small>(uno por línea)</small></label><textarea id="gp-otros" rows="2" maxlength="1500" placeholder="Plan de manejo de tránsito"></textarea></div></div>' +
      '<div id="gp-reg"><h3 class="cad-h3">¿Qué necesitas?</h3><div id="gp-rl"></div><button type="button" class="bt sec chico" id="gp-mas">＋ Pedir otro en el mismo aviso</button></div><p class="msg mal" id="gp-msg" role="status"></p>';
    abrirHoja('Pedir documentos', 'La subcontrata solo sube: cada archivo entra a la carpeta que elijas', h, '<button type="button" class="bt" id="gp-si">Pedir</button>', { ancha:true, id:'ges-pedir' });
    var hc = $('hoja-cuerpo'), todos = function(s){ return Array.prototype.slice.call(hc.querySelectorAll(s)); }, M = modo === 'reg' ? 'reg' : 'ges';
    var leeR = function(){ todos('.ges-rf').forEach(function(f, i){ var g = function(s){ return f.querySelector(s); }; X[i] = { t:+g('[data-rt]').value, tema:g('[data-rn]').value, c:g('[data-rc]').value, d:g('[data-rd]').value, mes:g('[data-rm]').checked }; }); };
    var pintaR = function(foco){ $('gp-rl').innerHTML = X.map(function(x, i){ var T = GES_REG[x.t]; return '<div class="ges-rf"><div class="ges-rf-g"><div class="campo"><label for="gr-t' + i + '">Tipo</label><select id="gr-t' + i + '" data-rt="' + i + '">' + GES_REG.map(function(r, k){ return '<option value="' + k + '"' + (k === x.t ? ' selected' : '') + '>' + esc(r.n) + '</option>'; }).join('') + '</select></div><div class="campo"><label for="gr-n' + i + '">' + (T.k ? 'Tema, persona o equipo' : 'Qué documento') + '</label><input id="gr-n' + i + '" data-rn maxlength="100" placeholder="' + esc(T.ph) + '" value="' + esc(x.tema || '') + '"></div></div>' +
        '<div class="campo"><label for="gr-d' + i + '">Indicaciones <small>(opcional)</small></label><input id="gr-d' + i + '" data-rd maxlength="300" placeholder="Con firma de todos los asistentes y del expositor" value="' + esc(x.d || '') + '"></div><div class="ges-rf-p"><span>Se guarda en ' + gesCarpSel('data-rc', x.c || T.c, 'Carpeta') + '</span><label class="chk"><input type="checkbox" data-rm' + (x.mes ? ' checked' : '') + '> Pedirlo cada mes</label>' + (X.length > 1 ? '<button type="button" class="bt sec chico" data-rq="' + i + '">Quitar</button>' : '') + '</div></div>'; }).join('');
      gesCarpAtar($('gp-rl')); todos('[data-rt]').forEach(function(s){ s.onchange = function(){ leeR(); var i = +s.getAttribute('data-rt'); X[i].c = GES_REG[X[i].t].c; pintaR(i); }; }); todos('[data-rq]').forEach(function(b){ b.onclick = function(){ leeR(); X.splice(+b.getAttribute('data-rq'), 1); pintaR(); }; }); if(foco != null && $('gr-n' + foco)) $('gr-n' + foco).focus(); };
    var modoV = function(){ $('gp-ges').hidden = M !== 'ges'; $('gp-reg').hidden = M !== 'reg'; todos('[data-gm2]').forEach(function(b){ var on = b.getAttribute('data-gm2') === M; b.className = on ? 'on' : ''; b.setAttribute('aria-selected', on); }); };
    pintaR(); modoV(); gesCarpAtar(hc);
    todos('[data-gm2]').forEach(function(b){ b.onclick = function(){ var de = M; M = b.getAttribute('data-gm2'); if(de !== M && $('gp-plazo').value === gesMas(de === 'reg' ? 3 : 15)) $('gp-plazo').value = gesMas(M === 'reg' ? 3 : 15); modoV(); }; });
    $('gp-mas').onclick = function(){ leeR(); if(X.length < 15){ X.push({ t:0 }); pintaR(X.length - 1); } };
    todos('[data-gt]').forEach(function(b){ b.onclick = function(){ var t = b.getAttribute('data-gt'); todos('[data-gp]').forEach(function(c){ c.checked = t === 'todos' || (t === 'ini' && L[+c.getAttribute('data-gp')].ini); }); }; });
    todos('[name="gp-a"]').forEach(function(r){ r.onchange = function(){ $('gp-emps').hidden = hc.querySelector('[name="gp-a"]:checked').value === 'todas'; }; });
    $('gp-si').onclick = function(){
      var P = [], msg = function(t){ $('gp-msg').textContent = t; };
      if(M === 'ges'){
        todos('[data-gp]').forEach(function(c){ if(!c.checked) return; var i = +c.getAttribute('data-gp'), x = L[i], sv = hc.querySelector('[data-gv="' + i + '"]'); P.push({ k:x.k, n:x.n, cada:x.mes ? 'mes' : 'una', vig:sv ? +sv.value || 0 : 0, ing:x.ing, carpeta:hc.querySelector('[data-gc="' + i + '"]').value }); });
        $('gp-otros').value.split('\n').map(function(t){ return t.replace(/\s+/g, ' ').trim(); }).filter(function(t){ return t.length >= 3; }).forEach(function(t){ P.push({ k:'', n:t.slice(0, 140), cada:'una', vig:0, ing:false, carpeta:'gestion' }); });
        if(!P.length) return msg('Marca al menos un documento.');
      }else{
        leeR(); for(var i = 0; i < X.length; i++){ var T = GES_REG[X[i].t], tm = String(X[i].tema || '').replace(/\s+/g, ' ').trim(); if(tm.length < 3){ $('gr-n' + i).focus(); return msg('Escribe de qué es: el tema, la persona o el equipo.'); } P.push({ k:T.k, n:((T.k ? T.n + ': ' : '') + tm).slice(0, 140), cada:X[i].mes ? 'mes' : 'una', vig:0, ing:false, clase:'registro', carpeta:X[i].c, detalle:String(X[i].d || '').trim() }); }
      }
      var a = hc.querySelector('[name="gp-a"]:checked').value === 'todas' ? S.map(function(e){ return e.enlace; }) : todos('[data-ge]').filter(function(x){ return x.checked; }).map(function(x){ return x.getAttribute('data-ge'); });
      if(P.length > 40) return msg('Hasta 40 documentos por vez.'); if(!a.length) return msg('Elige al menos una empresa.');
      var pz = $('gp-plazo').value || null; if(pz && pz < hoy) return msg(GES_MOTIVO.plazo);
      $('gp-si').disabled = true; msg('');
      if(M === 'ges' && (GES.j || {}).manda && a.length === S.length) cadListaGuardar(P).catch(function(){});
      cadPedirLista(a, P, pz, M === 'ges' ? $('gp-anio').value : null).then(function(r){ cerrarHoja(); toast(r.nuevos || r.plazo ? 'Pedido a ' + r.emp + (r.emp === 1 ? ' empresa' : ' empresas') + ': les llega el aviso' : 'Ya tenían todo eso pedido'); GES.vista = M === 'reg' ? 'reg' : 'estado'; gesTraer(); }, function(e){ $('gp-si').disabled = false; msg(gesMotivo(e && e.motivo ? e : null, e)); });
    };
  });
}
/* una fecha límite para lo que falta (también lo vencido, lo observado y lo que vence en 30 días) */
function gesPlazo(S){
  preguntar('Fecha límite a lo que falta', 'A cada subcontrata le llega el aviso con lo suyo: lo que falta, lo observado, lo vencido y lo que vence en 30 días.', { etiqueta:'Escribe el mensaje que verán', maximo:200, minimo:5, valor:'Actualicen su gestión de seguridad para seguir trabajando en la obra.', corto:GES_MOTIVO.nota }, { si:'Avisar con 7 días de plazo' }).then(function(v){
    if(!v) return; var pz = gesMas(7), n = 0, em = 0, cola = Promise.resolve();
    S.forEach(function(e){ var P = [], hizo = false;
      (e.lista || []).forEach(function(q){ if(q.rev) return; if(['pendiente', 'observado'].indexOf(q.hoy) > -1 && !q.vigente) P.push(q); else if(q.hoy === 'vencido' || (q.hoy === 'aprobado' && q.dias != null && +q.dias <= 30)) cola = cola.then(function(){ return sbRpc('sst_ges_renovar', { p:{ id:q.id, nota:v, plazo:pz, n:cadYo() } }).then(function(r){ if(r && r.ok){ n++; if(!hizo){ hizo = true; em++; } } }); }); });
      if(P.length) cola = cola.then(function(){ return sbRpc('sst_cad_req_poner', { p:{ enlace:e.enlace, n:cadYo(), plazo:pz, items:P.slice(0, 40).map(function(q){ return { item:q.item }; }) } }).then(function(r){ if(r && r.ok){ n += P.length; if(!hizo){ hizo = true; em++; } } }); }); });
    cola.then(function(){ toast(n ? 'Avisado a ' + em + (em === 1 ? ' empresa' : ' empresas') + ' · hasta el ' + gesF(pz) : 'Nada que avisar'); gesTraer(); }, function(x){ toast(gesMotivo(null, x)); });
  });
}

/* ══ 2 · LA SUBCONTRATA: lo que le toca, lo que vale y renovar cuando quiera ══ */
function gesAbajo(c, j){
  var A = j.arriba || []; _cadAcc(A.length ? '<button type="button" class="bt sec" id="ges-agrega">＋ Agregar un documento</button>' : '');
  if(!A.length){ c.innerHTML = '<div class="vacio"><b>Todavía no trabajas con una principal aquí</b>Cuando aceptes su invitación, aquí subes tu IPERC, tus PETS, tu política y tus programas.</div>'; return; }
  if(!A.some(function(x){ return x.enlace === GES.enlace; })) GES.enlace = A[0].enlace;
  var a = A.filter(function(x){ return x.enlace === GES.enlace; })[0], L = a.lista || [], nom = cadCorto(a.nombre);
  if($('ges-agrega')) $('ges-agrega').onclick = function(){ gesSubir(null, a); };
  var toca = [], rev = [], val = [];
  L.forEach(function(q){ var d = q.dias == null ? 999 : +q.dias, nv = q.nueva || {};
    if(q.rev) rev.push(q); else if(q.hoy !== 'aprobado' || d <= 30 || q.renueva || nv.estado === 'observada') toca.push(q);
    if(q.hoy === 'aprobado') val.push(q); });
  var peso = function(q){ return q.hoy === 'vencido' ? 0 : (q.hoy === 'observado' || (q.nueva || {}).estado === 'observada' ? 1 : (q.renueva ? 2 : (q.hoy === 'aprobado' ? 3 : 4))); }; toca.sort(function(x, y){ return peso(x) - peso(y) || String(x.plazo || '9').localeCompare(String(y.plazo || '9')); });
  var h = A.length > 1 ? '<div class="campo" style="max-width:360px"><label for="ges-pr">Para</label><select id="ges-pr">' + A.map(function(x){ return '<option value="' + esc(x.enlace) + '"' + (x.enlace === a.enlace ? ' selected' : '') + '>' + esc(cadCorto(x.nombre)) + '</option>'; }).join('') + '</select></div>' : '';
  h += '<div class="aviso ges-regla"><b>El aprobado aquí es el que vale en la obra.</b> Para cambiarlo, sube una versión nueva cuando quieras: a ' + esc(nom) + ' le llega el aviso y la anterior sigue valiendo hasta que apruebe la nueva. Solo ustedes dos ven estos documentos.</div>';
  h += '<h2 class="ges-h">' + (toca.length ? 'Te toca (' + toca.length + ')' : '✓ Tu gestión está al día') + '</h2>' + (toca.length ? '<div class="ges-tjs">' + toca.map(function(q){
    var nv = q.nueva || {}, ob = q.hoy === 'observado' || nv.estado === 'observada', d = +q.dias, p = q.plazo_dias == null ? null : +q.plazo_dias, rp = (q.renueva || {}).plazo;
    var t = q.hoy === 'vencido' ? ['Venció el ' + gesF(q.vence), 'mal'] : (ob ? ['Observado', 'mal'] : (q.renueva ? ['Te piden renovarlo' + (rp ? ' · hasta el ' + gesF(rp) : ''), 'ojo'] : (q.hoy === 'aprobado' ? [d <= 0 ? 'Vence hoy' : 'Vence en ' + d + (d === 1 ? ' día' : ' días'), 'ojo'] : (q.plazo ? [p < 0 ? 'El plazo era el ' + gesF(q.plazo) : (p === 0 ? 'Hoy es el plazo' : 'Hasta el ' + gesF(q.plazo)), p < 0 ? 'mal' : (p <= 3 ? 'ojo' : 'gris')] : ['Por entregar', 'gris']))));
    return '<div class="tarj ges-tj' + (t[1] === 'mal' ? ' mal' : '') + '"><div class="ges-tj-c"><b>' + esc(q.item) + '</b>' + gesPill(t[0], t[1]) + '</div><p>' + (ob ? '«' + esc(nv.nota || q.nota || '') + '»' : (q.renueva ? '«' + esc(q.renueva.nota || '') + '»' : (q.hoy === 'vencido' ? 'Sube la versión actualizada.' : (q.hoy === 'aprobado' ? 'Ya puedes subir la nueva: la actual vale hasta esa fecha.' : (q.vig_meses ? 'Vale ' + esc(cadVigTx(q.vig_meses).toLowerCase()) + ' desde que se elaboró.' : (q.cada === 'mes' ? 'El de este mes.' : '')))))) + '</p>' +
      '<div class="ges-bts"><button type="button" class="bt chico" data-ges-sube="' + esc(q.id) + '">' + (ob ? 'Subir lo corregido' : (q.vigente && q.cada !== 'mes' ? 'Subir la versión nueva' : 'Subir')) + '</button>' + (q.vigente || q.nueva ? '<button type="button" class="bt sec chico" data-ges-ver="' + esc(q.id) + '">Ver</button>' : '') + '</div></div>'; }).join('') + '</div>' : '');
  if(rev.length) h += '<div class="tarj"><div class="tarj-cab"><div><h2>Los está revisando ' + esc(nom) + '</h2></div></div><ul class="ges-l">' + rev.map(function(q){ var v = q.nueva || {}; return '<li><div><b>' + esc(q.item) + '</b><small>versión ' + (v.n || 1) + ' · subida el ' + esc(_cadHora(v.entregado || q.entregado)) + (q.vigente && q.hoy === 'aprobado' ? ' · mientras tanto vale la ' + q.vigente.n : '') + '</small></div><button type="button" class="bt sec chico" data-ges-ver="' + esc(q.id) + '">Ver</button></li>'; }).join('') + '</ul></div>';
  if(val.length) h += '<div class="tarj"><div class="tarj-cab"><div><h2>Los que valen hoy en la obra (' + val.length + ')</h2><p class="sub">Aprobados por ' + esc(nom.replace(/\.$/, '')) + '. Renueva cualquiera cuando tu gestión cambie.</p></div></div><ul class="ges-l">' + val.map(function(q){ var v = q.vigente || {}; return '<li><div><b>' + esc(q.item) + '</b> ' + gesPill('versión ' + (v.n || 1), 'ok') + '<small>' + [v.emitido || q.emitido ? 'elaborado el ' + esc(gesF(v.emitido || q.emitido)) : '', q.vence ? 'vence el ' + esc(gesF(q.vence)) : 'no vence', v.revisado_nombre ? 'lo aprobó ' + esc(v.revisado_nombre) : ''].filter(Boolean).join(' · ') + '</small></div><span class="ges-bts"><button type="button" class="bt sec chico" data-ges-ver="' + esc(q.id) + '">Ver</button>' + (q.rev || q.cada === 'mes' ? '' : '<button type="button" class="bt sec chico" data-ges-sube="' + esc(q.id) + '">Renovar</button>') + '</span></li>'; }).join('') + '</ul></div>';
  if(!L.length) h += '<p class="sub">' + esc(nom) + ' todavía no te pide documentos. Igual puedes subir los tuyos con «Agregar un documento»: le llega el aviso.</p>';
  c.innerHTML = h; gesAtarVer(c);
  if($('ges-pr')) $('ges-pr').onchange = function(){ GES.enlace = this.value; gesTodo(); };
  Array.prototype.forEach.call(c.querySelectorAll('[data-ges-sube]'), function(b){ b.onclick = function(){ var q = L.filter(function(x){ return x.id === b.getAttribute('data-ges-sube'); })[0]; if(q) gesSubir(q, a); }; });
}
/* subir: jalando el archivo, adjuntándolo o de tus Documentos; con la fecha en que se elaboró */
function gesSubir(q, a, listo){
  _gesCss();
  var F = [], ren = !!(q && q.vigente && q.cada !== 'mes'), vig = q ? (q.cada === 'mes' ? 0 : +q.vig_meses || 0) : 12, nom = cadCorto(a.nombre);
  var ya = {}; ((a && a.lista) || []).forEach(function(x){ if(x.cat) ya[x.cat] = 1; });
  var h = (q ? '' : '<div class="ges-dos"><div class="campo"><label for="gs-cual">Qué documento es</label><select id="gs-cual">' + CAD_REQ_CAT.filter(function(x){ return x.cada !== 'mes' && !ya[x.k]; }).map(function(x){ return '<option value="' + x.k + '">' + esc(x.n) + '</option>'; }).join('') + '<optgroup label="Registros y certificados">' + GES_REG.map(function(x, i){ return x.k ? '<option value="r:' + i + '">' + esc(x.n) + '…</option>' : ''; }).join('') + '</optgroup><option value="">Otro…</option></select></div><div class="campo"><label for="gs-vig">Cuánto vale</label><select id="gs-vig">' + CAD_VIG.map(function(o){ return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') + '</select></div></div><div class="campo" id="gs-otro" hidden><label for="gs-nom">Su nombre</label><input id="gs-nom" maxlength="140" placeholder="Plan de manejo de tránsito"></div>') +
    (q && q.detalle ? '<div class="aviso" style="margin:0 0 12px">' + esc(nom) + ' dice: «' + esc(q.detalle) + '»</div>' : '') +
    (ren ? '<div class="aviso" style="margin:0 0 12px">Hoy vale la <b>versión ' + q.vigente.n + '</b>' + (q.vigente.emitido ? ', elaborada el ' + esc(gesF(q.vigente.emitido)) : '') + '. Sigue valiendo hasta que ' + esc(nom) + ' apruebe esta.</div>' : '') +
    '<label class="ges-drop" id="gs-z" tabindex="0"><i aria-hidden="true">📥</i><b>Jala aquí el archivo</b><span>o toca para adjuntarlo · PDF, Word, Excel o foto · puedes poner varios (tus PETS, por ejemplo)</span><input type="file" id="gs-f" multiple hidden accept=".pdf,.doc,.docx,.xls,.xlsx,image/*"></label>' +
    '<button type="button" class="bt sec chico" id="gs-docs" style="margin-top:8px">📁 Elegir de los Documentos de mi empresa</button><div id="gs-dl" hidden></div><ul class="ges-arch" id="gs-l"></ul>' +
    (q && q.cada === 'mes' ? '' : '<div class="ges-dos"><div class="campo"><label for="gs-emi">' + (q && gesEsReg(q) ? 'Fecha del registro' : 'Cuándo se elaboró') + '</label><input type="date" id="gs-emi" max="' + esc(gesHoy()) + '"><small class="ges-ay" id="gs-lee"></small></div><p class="ges-vence" id="gs-vence"></p></div>') +
    '<div class="campo"><label for="gs-cam">' + (ren ? 'Qué cambió <small>(lo lee ' + esc(nom) + ')</small>' : 'Nota <small>(opcional)</small>') + '</label><textarea id="gs-cam" rows="2" maxlength="300" placeholder="' + (ren ? 'Se agregaron los trabajos de izaje y se actualizaron los controles' : '') + '"></textarea></div><p class="msg" id="gs-msg" role="status"></p>';
  abrirHoja(q ? (ren ? 'Renovar: ' : 'Subir: ') + q.item : 'Agregar un documento', 'Para ' + nom + (q && q.carpeta ? ' · va a la carpeta «' + gesCarpN(q.carpeta, a.carpetas) + '»' : ''), h, '<button type="button" class="bt" id="gs-si">' + (ren ? 'Subir la versión ' + (Math.max((q.nueva || {}).n || 0, q.vigente.n) + 1) : 'Subir') + '</button>', { ancha:true, id:'ges-subir' });
  var msg = function(t, mal){ var m = $('gs-msg'); if(m){ m.textContent = t || ''; m.className = 'msg' + (mal ? ' mal' : ''); } }, tocada = false, sinV = q && gesEsReg(q) ? 'Con esa fecha se ordena en su año y su mes.' : 'Este documento no vence.';
  var vence = function(){ var e = $('gs-emi'), v = $('gs-vence'); if(!v) return; if(!e.value){ v.innerHTML = vig ? 'Vale <b>' + esc(cadVigTx(vig).toLowerCase()) + '</b> desde esa fecha.' : sinV; return; }
    if(!vig){ v.textContent = sinV; return; } var d = new Date(e.value + 'T12:00:00'), dia = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + vig); d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    var f = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); v.innerHTML = f < gesHoy() ? '<span class="ges-mal">Vencería el ' + esc(gesF(f)) + ': ya pasó. Sube la versión actualizada.</span>' : 'Vence el <b>' + esc(gesF(f)) + '</b>. Un mes antes les avisa a los dos.' + (ren && q.vigente.emitido && e.value <= q.vigente.emitido ? ' <span class="ges-mal">Ojo: es la misma fecha (o anterior) que la versión que vale hoy.</span>' : ''); };
  var lista = function(){ $('gs-l').innerHTML = F.map(function(f, i){ return '<li><span>📄 ' + esc(f.name) + ' <small>' + (f.size > 1048576 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB') + '</small></span><button type="button" class="bt sec chico" data-gq="' + i + '">Quitar</button></li>'; }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('[data-gq]'), function(b){ b.onclick = function(){ F.splice(+b.getAttribute('data-gq'), 1); lista(); }; }); };
  var poner = function(fs){ var mal = ''; Array.prototype.forEach.call(fs || [], function(f){
      if(!/\.(pdf|docx?|xlsx?|jpe?g|png|webp)$/i.test(f.name) && !/pdf|^image\/(jpeg|png|webp)/.test(f.type || '')) mal = '«' + f.name + '»: ' + GES_MOTIVO.tipo; else if(f.size > 25 * 1048576) mal = '«' + f.name + '»: ' + GES_MOTIVO['muy-grande']; else if(F.length >= 30) mal = 'Hasta 30 archivos.'; else F.push(f); });
    msg(mal, true); lista(); var p = F.filter(function(f){ return /\.pdf$/i.test(f.name); })[0], e = $('gs-emi');
    if(e && !e.value && !tocada && p) gesFechaPdf(p).then(function(d){ var x = $('gs-emi'); if(!d || !x || x.value || tocada) return; x.value = d; $('gs-lee').textContent = 'La leímos del documento: confírmala.'; vence(); }); };
  var z = $('gs-z'); $('gs-f').onchange = function(){ poner(this.files); this.value = ''; };
  z.onkeydown = function(ev){ if(ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); $('gs-f').click(); } };
  ['dragenter', 'dragover'].forEach(function(k){ z.addEventListener(k, function(ev){ ev.preventDefault(); z.classList.add('sobre'); }); }); ['dragleave', 'drop'].forEach(function(k){ z.addEventListener(k, function(ev){ ev.preventDefault(); z.classList.remove('sobre'); }); });
  z.addEventListener('drop', function(ev){ if(ev.dataTransfer) poner(ev.dataTransfer.files); });
  if($('gs-emi')) $('gs-emi').onchange = function(){ tocada = true; $('gs-lee').textContent = ''; vence(); };
  if($('gs-cual')){ var cual = function(){ var cv = $('gs-cual').value, rg = /^r:/.test(cv) ? GES_REG[+cv.slice(2)] : null, x = CAD_REQ_CAT.filter(function(y){ return y.k === cv; })[0]; $('gs-otro').hidden = !!x; $('gs-nom').placeholder = rg ? rg.ph : 'Plan de manejo de tránsito'; vig = x ? x.vig || 0 : (rg ? 0 : 12); $('gs-vig').value = String(vig); vence(); }; $('gs-cual').onchange = cual; $('gs-vig').onchange = function(){ vig = +this.value || 0; vence(); }; cual(); }
  vence();
  $('gs-docs').onclick = function(){ var d = $('gs-dl'); d.hidden = !d.hidden; if(d.hidden) return; d.innerHTML = '<p class="sub">Cargando…</p>'; traerDocsEmpresaP().then(function(D){
      if(!d.isConnected) return; if(!D.length){ d.innerHTML = '<p class="sub">Tu empresa todavía no tiene archivos en Documentos.</p>'; return; }
      var pinta = function(t){ var N = D.filter(function(x){ return !t || gesNorm(x.nombre + ' ' + x.hoja).indexOf(gesNorm(t)) > -1; }).slice(0, 40); $('gs-dll').innerHTML = N.map(function(x){ return '<li><button type="button" data-gd="' + D.indexOf(x) + '">📄 ' + esc(x.nombre) + '</button></li>'; }).join('') || '<li class="sub">Nada con eso.</li>';
        Array.prototype.forEach.call(d.querySelectorAll('[data-gd]'), function(b){ b.onclick = function(){ var x = D[+b.getAttribute('data-gd')]; b.disabled = true; msg('Trayendo «' + x.nombre + '»…'); fetch(x.url).then(function(r){ return r.ok ? r.blob() : Promise.reject(r.status); }).then(function(bl){ var ext = (/\.(pdf|docx?|xlsx?|jpe?g|png|webp)(?:$|\?)/i.exec(x.url) || [0, /pdf/.test(bl.type) ? 'pdf' : ''])[1]; msg(''); poner([new File([bl], new RegExp('\\.' + ext + '$', 'i').test(x.nombre) || !ext ? x.nombre : x.nombre + '.' + ext, { type:bl.type })]); d.hidden = true; }).catch(function(){ b.disabled = false; msg('No se pudo traer ese archivo.', true); }); }; }); };
      d.innerHTML = '<input type="search" id="gs-dq" placeholder="Buscar en Documentos" aria-label="Buscar en Documentos"><ul class="ges-dl" id="gs-dll"></ul>'; $('gs-dq').oninput = function(){ pinta(this.value); }; pinta(''); }); };
  $('gs-si').onclick = function(){
    var b = $('gs-si'), cam = $('gs-cam').value.trim(), rg = null, emi = $('gs-emi') ? $('gs-emi').value : '', it = '', cat = '';
    if(!q){ cat = $('gs-cual').value; rg = /^r:/.test(cat) ? GES_REG[+cat.slice(2)] : null; if(rg){ if($('gs-nom').value.trim().length < 3) return msg('Escribe de qué es: el tema, la persona o el equipo.', true); cat = rg.k; it = rg.n + ': ' + $('gs-nom').value.trim(); } else it = cat ? CAD_REQ_CAT.filter(function(x){ return x.k === cat; })[0].n : $('gs-nom').value.trim(); if(it.length < 3) return msg(GES_MOTIVO.items, true); }
    if(!F.length) return msg('Jala o adjunta el archivo.', true); if(vig && !emi) return msg('Pon cuándo se elaboró: de esa fecha sale su vencimiento.', true); if(emi && emi > gesHoy()) return msg(GES_MOTIVO.fecha, true); if(ren && cam.length < 5) return msg(GES_MOTIVO.cambio, true);
    b.disabled = true; var A = [];
    F.reduce(function(p, f, i){ return p.then(function(){ msg('Subiendo ' + (i + 1) + ' de ' + F.length + '…'); return gesSubeArch(a.enlace, f).then(function(x){ A.push(x); }); }); }, Promise.resolve()).then(function(){
      var p = { archivos:A, emitido:emi || null, cambio:cam || null, n:cadYo() }; if(q) p.id = q.id; else { p.enlace = a.enlace; p.item = it; p.cat = cat; p.vig_meses = vig || null; if(rg){ p.clase = 'registro'; p.carpeta = rg.c; } }
      return sbRpc(q ? 'sst_cad_req_entregar' : 'sst_ges_agregar', { p:p }).then(function(r){ if(!r || !r.ok) throw { j:r }; cerrarHoja(); toast('Subido: a ' + nom + ' ya le llegó el aviso'); if(listo) listo(r); if(GES.caja && GES.caja.isConnected) gesTraer(); });
    }).catch(function(x){ b.disabled = false; msg(gesMotivo(x && x.j, x && !x.j ? x : null), true); });
  };
}
function gesTipo(f){ var e = (/\.([a-z0-9]+)$/i.exec(f.name) || [0, ''])[1].toLowerCase(); return { pdf:'application/pdf', doc:'application/msword', docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls:'application/vnd.ms-excel', xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', webp:'image/webp' }[e] || f.type || ''; }
function gesSubeArch(enlace, f){
  if(window.OBRASST_DEMO && window.OBRASST_DEMO.rpc) return Promise.resolve({ p:'demo', n:f.name, s:f.size });
  var t = gesTipo(f); if(!t) return Promise.reject('tipo');
  var base = String(f.name || 'documento').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').slice(-110), ruta = enlace + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + '-' + base;
  return sbFetch(SB.url + '/storage/v1/object/gestion/' + ruta, { method:'POST', body:f, extra:{ 'Content-Type':t, 'x-upsert':'false' } }).then(function(r){ return r.ok ? { p:ruta, n:f.name, s:f.size } : Promise.reject('archivo'); });
}
/* abrir un archivo (con la sesión de quien mira: el enlace no sirve suelto) */
function gesAbrirArch(x){
  if(x.u){ window.open(x.u, '_blank', 'noopener'); return; }
  if(x.p === 'demo'){ toast('En la obra de ejemplo no hay archivos: en la tuya se abre aquí mismo.'); return; }
  toast('Abriendo «' + x.n + '»…');
  sbFetch(SB.url + '/storage/v1/object/authenticated/gestion/' + String(x.p).split('/').map(encodeURIComponent).join('/'), { method:'GET' }).then(function(r){ return r.ok ? r.blob() : Promise.reject(r.status); }).then(function(b){ bajarBlob(b, x.n || 'documento.pdf'); }, function(){ toast('No se pudo abrir. Revisa tu conexión.'); });
}
/* la fecha de elaboración que el propio PDF dice (se propone; la persona la confirma) */
function gesFechaPdf(f){
  var M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'se[pt]*iembre', 'octubre', 'noviembre', 'diciembre'], hoy = gesHoy(), min = (+hoy.slice(0, 4) - 6) + hoy.slice(4);
  var iso = function(y, m, d){ var s = y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2), x = new Date(s + 'T12:00:00'); return +m >= 1 && +m <= 12 && x.getDate() === +d && s <= hoy && s >= min ? s : ''; };
  return pdfjsP().then(function(L){ return f.arrayBuffer().then(function(b){ return L.getDocument({ data:new Uint8Array(b), isEvalSupported:false }).promise; }); }).then(function(doc){
    var P = []; for(var i = 1; i <= Math.min(2, doc.numPages); i++) P.push(doc.getPage(i).then(function(p){ return p.getTextContent(); }).then(function(t){ return t.items.map(function(x){ return x.str; }).join(' '); }));
    return Promise.all(P).then(function(T){ try{ doc.destroy(); }catch(_d){} var t = gesNorm(T.join(' ')).replace(/\s+/g, ' '), R = [], m, re = /(\d{1,2})\s?[\/.-]\s?(\d{1,2})\s?[\/.-]\s?(20\d{2})/g;
      while((m = re.exec(t))) R.push([m.index, iso(m[3], m[2], m[1])]);
      M.forEach(function(n, k){ var r = new RegExp('(\\d{1,2}) (?:de )?' + n + ' (?:del? )?(20\\d{2})', 'g'); while((m = r.exec(t))) R.push([m.index, iso(m[2], k + 1, m[1])]); });
      R = R.filter(function(x){ return x[1]; }); var cerca = R.filter(function(x){ return /(elabora|emision|emitid|fecha|aprobad|vigente desde)/.test(t.slice(Math.max(0, x[0] - 45), x[0])) && !/(vence|vencimiento|hasta)/.test(t.slice(Math.max(0, x[0] - 25), x[0])); });
      var e = cerca.filter(function(x){ return /elabora/.test(t.slice(Math.max(0, x[0] - 45), x[0])); })[0]; return (e || cerca[0] || ['', ''])[1]; });
  }).catch(function(){ return ''; });
}

/* ══ 3 · UN DOCUMENTO: la que vale, la nueva y todas sus versiones ══ */
function gesVer(id){
  _gesCss(); abrirHoja('Documento', 'Cargando…', '<div class="vacio">Cargando…</div>', '', { ancha:true, id:'ges-' + id });
  sbRpc('sst_ges_doc', { p:{ id:id } }).then(function(j){
    if(!HOJA.abierta || HOJA.id !== 'ges-' + id) return;
    if(!j || !j.ok){ $('hoja-cuerpo').innerHTML = '<div class="aviso mal">' + esc(gesMotivo(j)) + '</div>'; return; }
    var q = j.req, s = gesEst(q), V = j.versiones || [], nv = V.filter(function(v){ return v.estado === 'revision'; })[0], vg = V.filter(function(v){ return v.estado === 'vigente'; })[0], arr = j.lado === 'arriba', E = { revision:['En revisión', 'azul'], vigente:[q.hoy === 'vencido' ? 'La última aprobada (venció)' : 'Vale hoy', q.hoy === 'vencido' ? 'mal' : 'ok'], reemplazada:['La reemplazó otra', 'gris'], observada:['Observada', 'mal'], retirada:['Retirada', 'gris'] };
    if(!V.length && (q.url || q.archivo)) V = [{ n:1, archivos:[{ u:q.url, n:q.archivo || 'documento' }], estado:q.hoy === 'aprobado' ? 'vigente' : (q.rev ? 'revision' : 'observada'), emitido:q.emitido, vence:q.vence, entregado:q.entregado, entregado_nombre:q.entregado_nombre }];
    $('hoja-t').textContent = q.item; $('hoja-s').textContent = (arr ? cadCorto(j.sub) : 'Para ' + cadCorto(j.principal)) + (q.carpeta && arr ? ' · 📁 ' + gesCarpN(q.carpeta) : '') + ' · ' + (gesEsReg(q) && s[1] === 'ok' ? 'Aprobado' : s[0]) + (s[2] ? ' · ' + s[2] : '');
    var arch = function(v){ return '<ul class="ges-arch">' + (v.archivos || []).map(function(x, i){ return '<li><span>📄 ' + esc(x.n) + '</span><button type="button" class="bt sec chico" data-ga="' + v.n + '|' + i + '">Abrir</button></li>'; }).join('') + '</ul>'; };
    var fich = function(v, t, cl){ return '<div class="ges-v ' + (cl || '') + '"><div class="ges-tj-c"><b>' + esc(t) + '</b>' + gesPill((E[v.estado] || [v.estado])[0], (E[v.estado] || [])[1]) + '</div><small>' + [v.emitido ? 'Elaborado el <b>' + esc(gesF(v.emitido)) + '</b>' : '', v.vence ? 'vence el <b>' + esc(gesF(v.vence)) + '</b>' : '', 'subido el ' + esc(_cadHora(v.entregado)) + (v.entregado_nombre ? ' por ' + esc(v.entregado_nombre) : ''), v.revisado ? 'revisado el ' + esc(_cadHora(v.revisado)) + (v.revisado_nombre ? ' por ' + esc(v.revisado_nombre) : '') : ''].filter(Boolean).join(' · ') + '</small>' + (v.cambio ? '<p>Qué cambió: «' + esc(v.cambio) + '»</p>' : '') + (v.nota ? '<p' + (v.estado === 'observada' ? ' class="ges-mal"' : '') + '>«' + esc(v.nota) + '»</p>' : '') + arch(v) + '</div>'; };
    var h = '';
    if(nv) h += fich(nv, 'Versión ' + nv.n + (vg ? ': la nueva' : ''), 'nueva') + (vg ? fich(vg, 'Versión ' + vg.n + ': la que vale ' + (arr ? 'mientras la revisas' : 'mientras tanto'), '') : '');
    else if(vg) h += fich(vg, 'Versión ' + vg.n, 'vale');
    if(q.renueva) h += '<div class="aviso ojo" style="margin:10px 0">' + (arr ? 'Pediste renovarlo' : 'Te piden renovarlo') + (q.renueva.plazo ? ' hasta el ' + esc(gesF(q.renueva.plazo)) : '') + ': «' + esc(q.renueva.nota || '') + '»</div>';
    var ot = V.filter(function(v){ return v !== nv && v !== vg; });
    if(!V.length) h += '<p class="sub">Todavía no lo entregan.' + (q.plazo ? ' La fecha límite es el ' + esc(gesF(q.plazo)) + '.' : '') + '</p>';
    if(ot.length) h += '<details class="ges-hist"' + (!nv && !vg ? ' open' : '') + '><summary>Versiones anteriores (' + ot.length + ')</summary>' + ot.map(function(v){ return fich(v, 'Versión ' + v.n, ''); }).join('') + '</details>';
    if(q.cat === 'iperc') h += '<p class="sub">El IPERC se actualiza una vez al año como mínimo, y también cuando cambian las condiciones de trabajo o hubo daños a la salud (Ley 29783, art. 57).</p>';
    $('hoja-cuerpo').innerHTML = h + '<p class="msg" id="gv-msg" role="status"></p>';
    var pie = '';
    if(arr && (nv || (q.rev && !V.length))) pie += '<button type="button" class="bt" id="gv-ok">Aprobar' + (nv && vg ? ' la versión ' + nv.n : '') + '</button><button type="button" class="bt sec" id="gv-obs">Observar</button>';
    if(arr && vg && !nv && q.cada !== 'mes' && !gesEsReg(q)) pie += '<button type="button" class="bt sec" id="gv-ren">Pedir que lo renueve</button>';
    if(arr && j.manda) pie += '<button type="button" class="bt sec mal" id="gv-anu">Dejar de pedirlo</button>';
    if(!arr && j.activa && !(q.cada === 'mes' && q.hoy === 'aprobado')) pie += '<button type="button" class="bt" id="gv-sub">' + (vg && q.cada !== 'mes' ? 'Subir una versión nueva' : 'Subir') + '</button>' + (nv ? '<button type="button" class="bt sec" id="gv-ret">Retirar la versión ' + nv.n + '</button>' : '');
    if(pie){ if(!$('hoja-pie')) $('hoja').insertAdjacentHTML('beforeend', '<div class="hoja-pie" id="hoja-pie"></div>'); $('hoja-pie').innerHTML = pie; }
    Array.prototype.forEach.call($('hoja-cuerpo').querySelectorAll('[data-ga]'), function(b){ b.onclick = function(){ var p = b.getAttribute('data-ga').split('|'), v = V.filter(function(x){ return String(x.n) === p[0]; })[0]; gesAbrirArch(v.archivos[+p[1]]); }; });
    var err = function(r, x){ $('gv-msg').textContent = gesMotivo(r, x); $('gv-msg').className = 'msg mal'; };
    var fin = function(t, sigue){ if(typeof nubeYa === 'function') nubeYa(); if(GES.caja && GES.caja.isConnected) gesTraer(); var Q = (GES.cola || []).filter(function(x){ return x.id !== id; }); GES.cola = Q; if(sigue && Q.length){ toast(t + ' Siguiente: ' + cadCorto(Q[0].n)); gesVer(Q[0].id); } else { cerrarHoja(); toast(t); } };
    var rev = function(p, t){ p.id = id; p.n = cadYo(); if(nv) p.v = nv.n; return sbRpc('sst_cad_req_revisar', { p:p }).then(function(r){ if(!r || !r.ok) return err(r); fin(t, true); }, function(x){ err(null, x); }); };
    if($('gv-ok')) $('gv-ok').onclick = function(){ confirmar('¿Apruebas ' + (nv ? 'la versión ' + nv.n : 'el documento') + '?', gesEsReg(q) ? 'Queda archivado en la carpeta «' + gesCarpN(q.carpeta) + '».' : 'Desde hoy es la que vale en la obra' + (vg ? '; la versión ' + vg.n + ' queda en el historial' : '') + '. Nadie la cambia sin que tú apruebes otra.', { si:'Aprobar' }).then(function(si){ if(si) rev({ ok:true }, 'Aprobado.'); }); };
    if($('gv-obs')) $('gv-obs').onclick = function(){ gesObservar(q, vg, function(n){ sbRpc('sst_cad_req_revisar', { p:{ id:id, ok:false, nota:n, n:cadYo(), v:nv ? nv.n : null } }).then(function(r){ if(!r || !r.ok){ toast(gesMotivo(r)); return; } fin('Observado: ya le avisamos.', true); }, function(x){ toast(gesMotivo(null, x)); }); }); };
    if($('gv-ren')) $('gv-ren').onclick = function(){ preguntar('Pedir que lo renueve', 'Le llega el aviso con tu motivo y 15 días de plazo. Mientras tanto vale el actual.', { etiqueta:'Por qué', maximo:300, minimo:5, corto:GES_MOTIVO.nota, valor:q.cat === 'iperc' ? 'Cambiaron las condiciones de trabajo: actualicen el IPERC.' : '' }, { si:'Pedir' }).then(function(v){ if(v) sbRpc('sst_ges_renovar', { p:{ id:id, nota:v, plazo:gesMas(15), n:cadYo() } }).then(function(r){ if(!r || !r.ok) return err(r); fin('Pedido: ya le avisamos.'); }, function(x){ err(null, x); }); }); };
    if($('gv-anu')) $('gv-anu').onclick = function(){ preguntar('Dejar de pedirlo', 'Sale del cuadro de esa empresa. Sus versiones quedan en el historial.', { etiqueta:'Por qué', minimo:5, maximo:300, corto:GES_MOTIVO.nota }, { si:'Dejar de pedirlo', mal:true }).then(function(v){ if(v) sbRpc('sst_cad_req_poner', { p:{ id:id, anular:true, nota:v, n:cadYo() } }).then(function(r){ if(!r || !r.ok) return err(r); fin('Listo: ya no se pide.'); }, function(x){ err(null, x); }); }); };
    if($('gv-sub')) $('gv-sub').onclick = function(){ gesSubir(q, { enlace:j.enlace, nombre:j.principal, lista:[] }); };
    if($('gv-ret')) $('gv-ret').onclick = function(){ confirmar('¿Retiras la versión ' + nv.n + '?', vg ? 'Sigue valiendo la versión ' + vg.n + '.' : 'El documento vuelve a quedar por entregar.', { si:'Retirar', mal:true }).then(function(si){ if(si) sbRpc('sst_ges_retirar', { p:{ id:id, n:cadYo() } }).then(function(r){ if(!r || !r.ok) return err(r); fin('Retirada.'); }, function(x){ err(null, x); }); }); };
  }, function(e){ if(HOJA.abierta && HOJA.id === 'ges-' + id) $('hoja-cuerpo').innerHTML = '<div class="aviso mal">' + esc(gesMotivo(null, e)) + '</div>'; });
}
function gesObservar(q, vg, fn){
  abrirHoja('Observar: ' + q.item, 'Le llega al celular' + (vg ? '. La versión ' + vg.n + ' sigue valiendo' : ''), '<b>¿Qué pasa?</b><div class="ges-chips">' + GES_OBS.map(function(t){ return '<button type="button" aria-pressed="false">' + esc(t) + '</button>'; }).join('') + '</div><div class="campo"><label for="go-t">La observación</label><textarea id="go-t" rows="4" maxlength="300" placeholder="Toca arriba o escribe aquí"></textarea></div><p class="msg mal" id="go-m" role="status"></p>', '<button type="button" class="bt mal" id="go-si">Observar</button>');
  Array.prototype.forEach.call(document.querySelectorAll('.ges-chips button'), function(b){ b.onclick = function(){ var t = $('go-t'), f = b.textContent + '.'; if(b.getAttribute('aria-pressed') === 'true'){ b.setAttribute('aria-pressed', 'false'); t.value = t.value.replace(f, '').replace(/\s+/g, ' ').trim(); } else { b.setAttribute('aria-pressed', 'true'); t.value = (t.value.trim() + ' ' + f).trim().slice(0, 300); } }; });
  $('go-si').onclick = function(){ var v = $('go-t').value.trim(); if(v.length < 8){ $('go-m').textContent = 'Escribe qué falta (unas palabras).'; return; } $('go-si').disabled = true; fn(v); };
}
/* ══ 4 · LO QUE SE PIDE UNA VEZ: registros, certificados, difusiones (24/12/2026) ══ Marcelo: «no precisamente política: registros de asistencia
   de un tema en específico, certificados, modulaciones… y que al pedir elija a qué carpeta irá: la subcontrata solo sube». */
var GES_REG = [
  { k:'asistencia', n:'Registro de asistencia', c:'capacitacion', ph:'Trabajos en altura' }, { k:'boletin', n:'Difusión de boletín', c:'difusion', ph:'Boletín 12: caída de objetos' },
  { k:'estandar', n:'Difusión de estándar', c:'difusion', ph:'Estándar de andamios' }, { k:'accidente', n:'Difusión de accidente', c:'accidentes', ph:'Lección aprendida: atrapamiento de mano' },
  { k:'accidente', n:'Informe de investigación', c:'accidentes', ph:'Incidente del 12 de enero' }, { k:'evento', n:'Evento o campaña', c:'eventos', ph:'Campaña de manos seguras' },
  { k:'simulacro', n:'Informe de simulacro', c:'eventos', ph:'Simulacro de sismo' }, { k:'certificado', n:'Certificado', c:'certificados', ph:'Operador de grúa, eslingas, línea de vida' },
  { k:'homologa', n:'Homologación', c:'certificados', ph:'Soldadores, rigger' }, { k:'modulacion', n:'Modulación de andamio', c:'certificados', ph:'Andamio de la torre B' },
  { k:'insp', n:'Registro de inspección', c:'inspecciones', ph:'Herramientas del mes' }, { k:'permiso', n:'Permiso de trabajo (PETAR)', c:'inspecciones', ph:'Izaje de vigas' },
  { k:'epp', n:'Entrega de EPP', c:'personal', ph:'Arneses nuevos' }, { k:'', n:'Otro documento', c:'otros', ph:'Escribe qué necesitas' }];
var GES_MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
function gesEsReg(q){ return q.clase === 'registro'; }
function gesCarps(j){ return ((j || GES.j || {}).carpetas || []).filter(function(c){ return !c.oculta; }); }
function gesCarpN(k, L){ var c = (L || (GES.j || {}).carpetas || []).filter(function(x){ return x.k === k; })[0]; return c ? c.n : 'Otros'; }
/* a qué carpeta va cada documento de la lista (la misma regla que el servidor: _ges_carpeta_de) */
function gesCarpDe(k){ return k === 'programa' || k === 'objetivos' || /^prog-/.test(k) ? 'programas' : ({ capac:'capacitacion', estad:'accidentes', equipos:'certificados', insp:'inspecciones', emo:'personal', sctr:'personal', epp:'personal' }[k] || (k ? 'gestion' : 'otros')); }
function gesCarpSel(attr, k, et){ return '<select ' + attr + ' class="ges-csel" aria-label="' + esc(et || 'Carpeta') + '">' + gesCarps().map(function(c){ return '<option value="' + esc(c.k) + '"' + (c.k === k ? ' selected' : '') + '>📁 ' + esc(c.n) + '</option>'; }).join('') + '<option value="+">＋ Nueva carpeta…</option></select>'; }
/* elegir «Nueva carpeta…» la crea ahí mismo y queda elegida */
function gesCarpAtar(caja){ Array.prototype.forEach.call(caja.querySelectorAll('.ges-csel'), function(s){ if(s._ges) return; s._ges = 1; var antes = s.value; s.onchange = function(){ if(s.value !== '+'){ antes = s.value; return; } s.value = antes;
  gesCarpNueva(function(k){ Array.prototype.forEach.call(document.querySelectorAll('.ges-csel'), function(o){ if(!o.querySelector('option[value="' + k + '"]')){ var op = document.createElement('option'); op.value = k; op.textContent = '📁 ' + gesCarpN(k); o.insertBefore(op, o.lastChild); } }); s.value = antes = k; }); }; }); }
function gesCarpNueva(fn){
  preguntar('Nueva carpeta', 'Se ordena sola por año y mes. La ves tú y la subcontrata que suba algo ahí.', { etiqueta:'Nombre de la carpeta', maximo:60, minimo:3, corto:'Ponle un nombre de 3 letras o más.' }, { si:'Crear' }).then(function(n){ if(n) gesCarpPoner({ nombre:n, mes:true }, fn); });
}
function gesCarpPoner(p, fn){ p.emp = (YO.obra || {}).id; return sbRpc('sst_ges_carpeta_poner', { p:p }).then(function(r){ if(!r || !r.ok){ toast(gesMotivo(r)); return; } if(GES.j) GES.j.carpetas = r.carpetas; if(GES.arch) GES.arch.carpetas = r.carpetas; if(fn) fn(r.k); }, function(e){ toast(gesMotivo(null, e)); }); }

/* lo pedido una vez, agrupado: un registro a cuatro empresas es UN pedido con cuatro respuestas */
function gesRegs(c, j){
  var S = j.abajo || [], G = {}, L = [];
  S.forEach(function(e){ (e.lista || []).forEach(function(q){ if(!gesEsReg(q)) return; var k = (q.pedido || String(q.creado || '').slice(0, 10)) + '|' + String(q.item).toLowerCase(), g = G[k]; if(!g){ g = G[k] = { item:q.item, carpeta:q.carpeta, plazo:q.plazo, creado:q.creado, cada:q.cada, detalle:q.detalle, L:[] }; L.push(g); } g.L.push({ e:e, q:q }); }); });
  L.forEach(function(g){ g.ok = g.L.filter(function(x){ return x.q.hoy === 'aprobado' && !x.q.rev; }).length; g.rev = g.L.filter(function(x){ return x.q.rev; }).length; g.plazo = g.L.filter(function(x){ return x.q.hoy !== 'aprobado'; }).map(function(x){ return x.q.plazo || ''; }).sort().pop() || ''; g.mal = g.L.some(function(x){ return gesEst(x.q)[1] === 'mal'; }); g.fin = g.ok === g.L.length; });
  L.sort(function(a, b){ return (a.fin - b.fin) || (b.rev > 0) - (a.rev > 0) || String(b.creado || '').localeCompare(String(a.creado || '')); });
  if(!L.length){ c.innerHTML = '<div class="tarj"><div class="tarj-cuerpo"><h2 style="margin-top:0">Pide lo que necesites, cuando lo necesites</h2><p>El registro de asistencia de una charla, la difusión de un boletín o de un accidente, un certificado, la modulación de un andamio. Eliges la carpeta y la subcontrata solo lo sube: también escaneado desde el celular.</p><button type="button" class="bt" id="ges-reg1">＋ Pedir un registro o certificado</button></div></div>'; $('ges-reg1').onclick = function(){ gesPedir('', 'reg'); }; return; }
  c.innerHTML = L.map(function(g, i){ return '<div class="tarj ges-ped' + (g.fin ? ' fin' : '') + '"><div class="ges-ped-c"><div><b>' + esc(g.item) + '</b><small>📁 ' + esc(gesCarpN(g.carpeta)) + (g.cada === 'mes' ? ' · cada mes' : '') + (g.plazo ? ' · hasta el ' + esc(gesF(g.plazo)) : '') + '</small>' + (g.detalle ? '<small>«' + esc(g.detalle) + '»</small>' : '') + '</div><span class="ges-prog"><b>' + g.ok + ' de ' + g.L.length + '</b> <i><u style="width:' + Math.round(100 * g.ok / g.L.length) + '%"></u></i></span></div>' +
    '<div class="ges-ped-l">' + g.L.map(function(x){ var s = gesEst(x.q), a = x.q.hoy === 'aprobado' && !x.q.rev; return '<button type="button" class="ges-cel ' + s[1] + '" data-ges-ver="' + esc(x.q.id) + '"><b>' + esc(cadCorto(x.e.nombre)) + '</b><span>' + esc(a ? 'Aprobado' : s[0]) + (!a && s[2] && s[1] !== 'rev' ? ' · ' + esc(s[2]) : '') + '</span></button>'; }).join('') + '</div>' +
    (!g.fin && g.L.some(function(x){ return !x.q.rev && x.q.hoy !== 'aprobado'; }) ? '<div class="ges-bts" style="margin-top:10px"><button type="button" class="bt sec chico" data-ges-rec="' + i + '">🔔 Recordar a las que faltan</button></div>' : '') + '</div>'; }).join('');
  gesAtarVer(c);
  Array.prototype.forEach.call(c.querySelectorAll('[data-ges-rec]'), function(b){ b.onclick = function(){ var g = L[+b.getAttribute('data-ges-rec')], F = g.L.filter(function(x){ return !x.q.rev && x.q.hoy !== 'aprobado'; }), pz = gesMas(3), n = 0; b.disabled = true;
    F.reduce(function(p, x){ return p.then(function(){ return sbRpc('sst_cad_req_poner', { p:{ enlace:x.e.enlace, n:cadYo(), plazo:pz, items:[{ item:x.q.item, clase:'registro' }] } }).then(function(r){ if(r && r.ok) n++; }); }); }, Promise.resolve()).then(function(){ toast('Avisado a ' + n + (n === 1 ? ' empresa' : ' empresas') + ' · hasta el ' + gesF(pz)); gesTraer(); }, function(e){ b.disabled = false; toast(gesMotivo(null, e)); }); }; });
}

/* ══ 5 · LAS CARPETAS: todo lo subido, solo, por carpeta, año, mes y subcontrata ══ */
function gesCarpetas(c, j, abajo){
  var pinta = function(A){ GES.arch = A; gesArbol(c, abajo); };
  c.innerHTML = '<div class="vacio">Abriendo las carpetas…</div>';
  sbRpc('sst_ges_archivo', { p:{ emp:(YO.obra || {}).id } }).then(function(A){ if(!c.isConnected) return; if(!A || !A.ok){ c.innerHTML = '<div class="vacio">' + esc(gesMotivo(A)) + '</div>'; return; } pinta(A); }, function(e){ if(c.isConnected) c.innerHTML = '<div class="vacio">' + esc(gesMotivo(null, e)) + '</div>'; });
}
function gesNiveles(o, C){ var m = { k:'k', a:'a', m:'m', e:'e' }; return o === 'sub' ? ['e', 'a', 'k', 'm'] : (o === 'anio' ? ['a', 'k', 'm', 'e'] : ['k', 'a', 'm', 'e']); }
function gesArbol(c, abajo){
  var A = GES.arch, T = GES.arb = GES.arb || { o:'carp', ruta:[], q:'', ant:false, de:0 }, pr = abajo ? (A.arriba || [])[T.de] || (A.arriba || [])[0] : null, L = abajo ? ((pr || {}).lista || []) : (A.lista || []), C = abajo ? ((pr || {}).carpetas || []) : (A.carpetas || []);
  if(abajo && !pr){ c.innerHTML = '<div class="vacio"><b>Todavía no subes nada</b>Lo que subas queda aquí, ordenado en la carpeta que eligió tu principal.</div>'; return; }
  var CK = {}; C.forEach(function(x){ CK[x.k] = x; });
  var val = function(x, n){ return n === 'k' ? (CK[x.k] ? x.k : 'otros') : (n === 'a' ? String(x.a) : (n === 'm' ? ((CK[x.k] || {}).mes ? String(x.m) : '-') : x.e)); };
  var nom = function(n, v){ return n === 'k' ? (CK[v] || { n:'Otros' }).n : (n === 'm' ? (v === '-' ? 'Todo el año' : ('0' + v).slice(-2) + ' ' + GES_MES[+v - 1]) : (n === 'e' ? cadCorto((L.filter(function(x){ return x.e === v; })[0] || {}).sub || '') : v)); };
  var NV = gesNiveles(T.o).filter(function(n){ return !(abajo && n === 'e'); }), t = gesNorm(T.q);
  var B = L.filter(function(x){ return (T.ant || x.st !== 'ant'); }), D = B.filter(function(x){ return T.ruta.every(function(r){ return val(x, r[0]) === r[1]; }) && (!t || gesNorm([x.item, x.sub, gesCarpN(x.k, C), x.a].join(' ') + ' ' + (x.x || []).map(function(f){ return f.n; }).join(' ')).indexOf(t) > -1); });
  var usados = T.ruta.map(function(r){ return r[0]; }), falta = NV.filter(function(n){ return usados.indexOf(n) < 0; });
  /* un nivel «mes» en una carpeta que va por año no aporta nada: se salta */
  if(falta[0] === 'm' && D.length && D.every(function(x){ return val(x, 'm') === '-'; })) falta.shift();
  var sig = t ? '' : falta[0], ICO = { k:'📁', a:'🗓', m:'🗓', e:'🏢' };
  var h = '<div class="tarj"><div class="tarj-cab ges-arb-cab"><nav class="ges-miga" aria-label="Dónde estás"><button type="button" data-gm="0">Carpetas</button>' + T.ruta.map(function(r, i){ return ' <span aria-hidden="true">›</span> <button type="button" data-gm="' + (i + 1) + '"' + (i === T.ruta.length - 1 ? ' aria-current="page"' : '') + '>' + esc(nom(r[0], r[1])) + '</button>'; }).join('') + '</nav><span class="ges-bts">' +
    (abajo && (A.arriba || []).length > 1 ? '<select id="ga-de" aria-label="Principal">' + A.arriba.map(function(x, i){ return '<option value="' + i + '"' + (i === T.de ? ' selected' : '') + '>' + esc(cadCorto(x.nombre)) + '</option>'; }).join('') + '</select>' : '') +
    (abajo ? '' : '<select id="ga-o" aria-label="Ordenar las carpetas"><option value="carp"' + (T.o === 'carp' ? ' selected' : '') + '>Primero por carpeta</option><option value="sub"' + (T.o === 'sub' ? ' selected' : '') + '>Primero por subcontrata</option><option value="anio"' + (T.o === 'anio' ? ' selected' : '') + '>Primero por año</option></select>') +
    '<input type="search" id="ga-q" placeholder="Buscar" aria-label="Buscar en las carpetas" value="' + esc(T.q) + '"></span></div><div class="tarj-cuerpo">';
  if(sig){
    var M = {}, O = []; D.forEach(function(x){ var v = val(x, sig); if(!M[v]){ M[v] = { v:v, n:0, rev:0 }; O.push(M[v]); } M[v].n++; if(x.st === 'rev' && !x.insp) M[v].rev++; });
    if(sig === 'k') C.forEach(function(x){ if(!x.oculta && !M[x.k] && !T.ruta.length) O.push(M[x.k] = { v:x.k, n:0, rev:0 }); });
    var ix = {}; C.forEach(function(x, i){ ix[x.k] = i; });
    O.sort(function(a, b){ return sig === 'k' ? (ix[a.v] == null ? 99 : ix[a.v]) - (ix[b.v] == null ? 99 : ix[b.v]) : (sig === 'a' || sig === 'm' ? (+b.v || 0) - (+a.v || 0) : nom('e', a.v).localeCompare(nom('e', b.v))); });
    h += O.length ? '<div class="ges-fols">' + O.map(function(x){ return '<button type="button" class="ges-fol' + (x.n ? '' : ' vacia') + '" data-gn="' + esc(sig + '|' + x.v) + '"><i aria-hidden="true">' + ICO[sig] + '</i><span><b>' + esc(nom(sig, x.v)) + '</b><small>' + (x.n ? x.n + (x.n === 1 ? ' documento' : ' documentos') : 'vacía') + (x.rev ? ' · <em>' + x.rev + ' por revisar</em>' : '') + '</small></span></button>'; }).join('') + '</div>' : '<p class="sub">Todavía no hay nada aquí.</p>';
  }else h += D.length ? '<ul class="ges-l ges-docs">' + D.slice(0, 300).map(function(x){ var E = { ok:[x.insp ? 'Firmada' : (x.clase === 'registro' ? 'Aprobado' : 'Vigente'), 'ok'], rev:[x.insp ? 'Falta firma' : 'Por revisar', 'azul'], obs:['Observado', 'mal'], ant:['Versión anterior', 'gris'] }[x.st];
      return '<li><div><b>' + esc(x.item) + '</b> ' + gesPill(E[0], E[1]) + '<small>' + (abajo ? '' : esc(cadCorto(x.sub)) + ' · ') + (t ? '📁 ' + esc(nom('k', val(x, 'k'))) + ' › ' + x.a + ' · ' : '') + 'versión ' + x.n + (x.emitido ? ' · del ' + esc(gesF(x.emitido)) : '') + ' · subido el ' + esc(_cadHora(x.t)) + (x.ap && x.st === 'ok' ? ' · lo aprobó ' + esc(x.ap) : '') + '</small><span class="ges-fs2">' + (x.x || []).map(function(f, i){ return '<button type="button" data-gx="' + L.indexOf(x) + '|' + i + '">📄 ' + esc(f.n) + '</button>'; }).join('') + '</span></div><span class="ges-bts">' + (x.insp ? '' : '<button type="button" class="bt ' + (x.st === 'rev' && !abajo ? '' : 'sec ') + 'chico" ' + (x.enc ? 'data-enc-v' : 'data-ges-ver') + '="' + esc(x.id) + '">' + (x.st === 'rev' && !abajo ? 'Revisar' : 'Ver') + '</button>') + (abajo || x.enc || x.insp ? '' : '<button type="button" class="bt sec chico" data-gmv="' + L.indexOf(x) + '">Mover</button>') + '</span></li>'; }).join('') + '</ul>' + (D.length > 300 ? '<p class="sub">Se ven los primeros 300: busca o entra a una carpeta.</p>' : '') : '<p class="sub">Nada con eso.</p>';
  var enC = !abajo && T.ruta.length && T.ruta[T.ruta.length - 1][0] === 'k' ? CK[T.ruta[T.ruta.length - 1][1]] : null;
  h += '</div><div class="tarj-pie ges-bts ges-arb-pie">' + (D.length ? '<button type="button" class="bt sec chico" id="ga-zip">⬇ Bajar ' + (T.ruta.length || t ? 'esto' : 'todo') + ' en ZIP (' + D.length + ')</button>' : '') + (abajo ? '' : '<button type="button" class="bt sec chico" id="ga-nube">☁ Guardar en mi OneDrive o Drive</button>') + (abajo ? '' : (enC ? '<button type="button" class="bt sec chico" id="ga-nom">✎ Cambiar el nombre</button><button type="button" class="bt sec chico" id="ga-mes">' + (enC.mes ? 'No separar por mes' : 'Separar por mes') + '</button>' + (D.length ? '' : '<button type="button" class="bt sec chico" id="ga-ocu">Quitar de la lista</button>') : (!T.ruta.length ? '<button type="button" class="bt sec chico" id="ga-nueva">＋ Nueva carpeta</button>' : ''))) +
    '<label class="chk"><input type="checkbox" id="ga-ant"' + (T.ant ? ' checked' : '') + '> Ver versiones anteriores</label><span id="ga-msg" class="msg" role="status"></span></div></div>';
  if(!abajo) h += '<p class="sub">Cada archivo entra solo a la carpeta que elegiste al pedirlo o al encargarlo a tu equipo. Los informes mensuales tienen su propio ZIP en «Informes de las subcontratas».</p>';
  c.innerHTML = h; gesAtarVer(c);
  var re = function(){ gesArbol(c, abajo); }, cada = function(s, f){ Array.prototype.forEach.call(c.querySelectorAll(s), function(b){ b.onclick = function(){ f(b); }; }); };
  cada('[data-gm]', function(b){ T.ruta = T.ruta.slice(0, +b.getAttribute('data-gm')); T.q = ''; re(); }); cada('[data-gn]', function(b){ T.ruta.push(b.getAttribute('data-gn').split('|')); re(); });
  cada('[data-gx]', function(b){ var p = b.getAttribute('data-gx').split('|'); gesAbrirArch(L[+p[0]].x[+p[1]]); }); cada('[data-enc-v]', function(b){ cargarEnc().then(function(){ encVer(b.getAttribute('data-enc-v')); }, function(){ toast('No se pudo abrir. Revisa tu conexión.'); }); }); if($('ga-nube')) $('ga-nube').onclick = function(){ cargarNube().then(function(){ nubeHoja(); }, function(){ toast('No se pudo abrir. Revisa tu conexión.'); }); };
  cada('[data-gmv]', function(b){ gesMover(L[+b.getAttribute('data-gmv')], function(){ gesCarpetas(c, GES.j, abajo); }); });
  if($('ga-o')) $('ga-o').onchange = function(){ T.o = this.value; T.ruta = []; re(); }; if($('ga-de')) $('ga-de').onchange = function(){ T.de = +this.value; T.ruta = []; re(); };
  $('ga-q').oninput = function(){ T.q = this.value; clearTimeout(T._t); T._t = setTimeout(function(){ re(); var i = $('ga-q'); if(i){ i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); }; $('ga-ant').onchange = function(){ T.ant = this.checked; re(); };
  if($('ga-nueva')) $('ga-nueva').onclick = function(){ gesCarpNueva(re); };
  if($('ga-nom')) $('ga-nom').onclick = function(){ preguntar('Cambiar el nombre', 'Lo que está adentro no se mueve.', { etiqueta:'Nombre de la carpeta', maximo:60, minimo:3, valor:enC.n }, { si:'Guardar' }).then(function(n){ if(n && n !== enC.n) gesCarpPoner({ k:enC.k, nombre:n }, re); }); };
  if($('ga-mes')) $('ga-mes').onclick = function(){ gesCarpPoner({ k:enC.k, mes:!enC.mes }, re); }; if($('ga-ocu')) $('ga-ocu').onclick = function(){ gesCarpPoner({ k:enC.k, oculta:true }, function(){ T.ruta = []; re(); }); };
  if($('ga-zip')) $('ga-zip').onclick = function(){ gesZip(D, function(x){ return [nom('k', val(x, 'k')), String(x.a)].concat(val(x, 'm') === '-' ? [] : [nom('m', val(x, 'm'))], abajo ? [] : [cadCorto(x.sub)]); }, T.ruta.map(function(r){ return nom(r[0], r[1]); }).join(' - ')); };
}
function gesZip(D, dir, nombre){
  var m = function(t, mal){ var x = $('ga-msg'); if(x){ x.textContent = t; x.className = 'msg' + (mal ? ' mal' : ''); } }, F = [], lim = function(t){ return String(t || '').replace(/[\\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 80); }, u = {};
  D.forEach(function(x){ (x.x || []).forEach(function(f){ if(f.p || f.u) F.push({ d:dir(x).map(lim).join('/'), n:lim(x.item).slice(0, 60) + ' - v' + x.n + ' - ' + lim(f.n), f:f }); }); });
  if(F.length > 400) return m('Son ' + F.length + ' archivos: entra a una carpeta y bájala por partes (hasta 400).', true); if(GES.zip) return; GES.zip = true; $('ga-zip').disabled = true;
  var E = [], no = 0; cargarInfSub().then(function(){ return F.reduce(function(p, x, i){ return p.then(function(){ m('Bajando ' + (i + 1) + ' de ' + F.length + '…'); if(x.f.p === 'demo') return new TextEncoder().encode('Archivo de ejemplo');
      return (x.f.u ? fetch(x.f.u) : sbFetch(SB.url + '/storage/v1/object/authenticated/gestion/' + String(x.f.p).split('/').map(encodeURIComponent).join('/'), { method:'GET' })).then(function(r){ return r.ok ? r.arrayBuffer() : Promise.reject(r.status); }).then(function(b){ return new Uint8Array(b); }); })
      .then(function(b){ var n = x.d + '/' + x.n, k = 1; while(u[n.toLowerCase()]) n = x.d + '/' + (++k) + ' - ' + x.n; u[n.toLowerCase()] = 1; E.push({ nombre:n, datos:b }); }, function(){ no++; }); }, Promise.resolve()); })
    .then(function(){ if(E.length) bajarBlob(isbZip(E), _cumLimpio('Documentos SST ' + (nombre || 'todas las carpetas') + ' ' + gesHoy()) + '.zip'); m(E.length ? 'Listo: ' + E.length + ' archivos' + (no ? ', ' + no + ' no se pudieron bajar' : '') + '.' : 'No se pudo bajar. Revisa tu conexión.', !E.length || no); }, function(){ m('No se pudo armar el ZIP. Revisa tu conexión.', true); }).then(function(){ GES.zip = false; if($('ga-zip')) $('ga-zip').disabled = false; });
}
function _cumLimpio(t){ return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ._-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120); }
function gesMover(x, fn){
  var y = +gesHoy().slice(0, 4), Y = []; for(var i = y + 1; i >= y - 5; i--) Y.push(i); if(Y.indexOf(+x.a) < 0) Y.push(+x.a);
  abrirHoja('Mover a otra carpeta', x.item + ' · ' + cadCorto(x.sub), '<div class="campo"><label>Carpeta</label>' + gesCarpSel('id="gmv-k"', x.k, 'Carpeta') + '</div><div class="ges-dos"><div class="campo"><label for="gmv-a">Año</label><select id="gmv-a">' + Y.map(function(a){ return '<option' + (a === +x.a ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select></div><div class="campo"><label for="gmv-m">Mes</label><select id="gmv-m">' + GES_MES.map(function(m, k){ return '<option value="' + (k + 1) + '"' + (k + 1 === +x.m ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></div></div><p class="sub">La subcontrata también lo verá en esa carpeta.</p><p class="msg mal" id="gmv-e" role="status"></p>', '<button type="button" class="bt" id="gmv-si">Mover</button>', { id:'ges-mover' });
  gesCarpAtar($('hoja-cuerpo'));
  $('gmv-si').onclick = function(){ $('gmv-si').disabled = true; sbRpc('sst_ges_mover', { p:{ id:x.id, v:x.n, carpeta:$('gmv-k').value, anio:$('gmv-a').value, mes:$('gmv-m').value, n:cadYo() } }).then(function(r){ if(!r || !r.ok){ $('gmv-si').disabled = false; $('gmv-e').textContent = gesMotivo(r); return; } cerrarHoja(); toast('Movido.'); fn(); }, function(e){ $('gmv-si').disabled = false; $('gmv-e').textContent = gesMotivo(null, e); }); };
}
function _gesCss(){
  if($('ges-css')) return; var s = document.createElement('style'); s.id = 'ges-css';
  s.textContent = [    '.ges-tabs{display:flex;gap:4px;flex-wrap:wrap;margin:0 0 14px}.ges-tabs button{font:inherit;font-size:14px;font-weight:600;border:1px solid var(--raya2);background:var(--panel);color:inherit;border-radius:99px;padding:8px 16px;cursor:pointer}.ges-tabs button.on{background:#0B2A3A;border-color:#0B2A3A;color:#fff}.ges-tabs small{font-weight:700;margin-left:4px}.ges-csel{max-width:230px}',
    '.ges-ped{padding:14px 18px;margin-bottom:12px}.ges-ped.fin{opacity:.8}.ges-ped-c{display:flex;gap:14px;justify-content:space-between;align-items:flex-start}.ges-ped-c small{display:block;color:var(--gris);font-size:12.5px;margin-top:3px}.ges-ped-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;margin-top:12px}.ges-prog{flex:none;text-align:right;font-size:13px}.ges-prog i{display:block;width:96px;height:6px;border-radius:9px;background:var(--fondo);overflow:hidden;margin-top:5px}.ges-prog u{display:block;height:100%;background:var(--ok)}',
    '.ges-arb-cab{flex-wrap:wrap;gap:10px}.ges-arb-cab select,.ges-arb-cab input{width:auto;max-width:220px;margin:0}.ges-miga{font-size:15px;font-weight:600}.ges-miga button{background:none;border:0;padding:2px 0;font:inherit;color:#1F5FA8;cursor:pointer}.ges-miga button[aria-current]{color:inherit;cursor:default}.ges-fols{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}.ges-fol{display:flex;gap:12px;align-items:center;text-align:left;font:inherit;color:inherit;border:1px solid var(--raya);background:var(--panel);border-radius:12px;padding:13px 14px;cursor:pointer}.ges-fol:hover,.ges-fol:focus-visible{border-color:#0B2A3A}.ges-fol.vacia{opacity:.6}.ges-fol i{font-style:normal;font-size:24px}.ges-fol b{display:block;font-size:14px}.ges-fol small{color:var(--gris);font-size:12.5px}.ges-fol em{font-style:normal;color:var(--ojo);font-weight:600}',
    '.ges-docs{margin:-8px -18px}.ges-fs2{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.ges-fs2 button{font:inherit;font-size:12.5px;border:1px solid var(--raya);background:var(--fondo);color:inherit;border-radius:8px;padding:4px 9px;cursor:pointer;overflow-wrap:anywhere;text-align:left}.ges-arb-pie{padding:12px 18px;border-top:1px solid var(--raya)}.ges-arb-pie .chk{font-size:13px;margin:0}',
    '.ges-rf{border:1px solid var(--raya);border-radius:12px;padding:12px 14px;margin-bottom:10px}.ges-rf-g{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:12px}.ges-rf .campo{margin-bottom:10px}.ges-rf-p{display:flex;gap:14px;flex-wrap:wrap;align-items:center;justify-content:space-between}@media(max-width:640px){.ges-rf-g{grid-template-columns:1fr;gap:0}.ges-op{flex-wrap:wrap}.ges-op .ges-csel{margin-left:28px}}',
    '.ges-seg{margin-bottom:14px}.ges-cifras{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px}.ges-cf{font:inherit;text-align:left;cursor:pointer;color:inherit}.ges-cf:disabled{cursor:default;opacity:.75}.ges-cf[aria-pressed="true"]{outline:2px solid #0B2A3A;outline-offset:-1px}',
    '.ges-l{list-style:none;margin:0;padding:0}.ges-l li{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 18px;border-top:1px solid var(--raya)}.ges-l li:first-child{border-top:0}.ges-l small{display:block;color:var(--gris);font-size:12.5px;margin-top:2px}',
    '.ges-bts{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.ges-bts input[type=search]{width:170px}.ges-mat th{white-space:normal;min-width:118px;vertical-align:bottom;text-transform:none;letter-spacing:0;font-size:12px}.ges-mat td:first-child,.ges-mat th:first-child{position:sticky;left:0;background:var(--panel);z-index:1;min-width:170px}.ges-mat td small{display:block;color:var(--gris);font-size:12px;margin:2px 0 4px}',
    '.ges-cel{display:block;width:100%;min-width:112px;text-align:left;border:1px solid transparent;border-radius:9px;padding:7px 9px;font:inherit;font-size:12px;cursor:pointer;background:var(--fondo);color:var(--texto)}.ges-cel b{display:block;font-size:12.5px}.ges-cel:hover,.ges-cel:focus-visible{border-color:currentColor}.ges-cel.ok{background:var(--ok-f);color:var(--ok)}.ges-cel.rev{background:#0B2A3A;color:#fff}.ges-cel.pv,.ges-cel.obs{background:var(--ojo-f);color:var(--ojo)}.ges-cel.mal{background:var(--mal-f);color:var(--mal)}.ges-cel.tenue{opacity:.3}.ges-na{color:var(--gris);font-size:12px}.ges-mal{color:var(--mal)}',
    '.ges-pasos{margin:10px 0 16px;padding-left:20px;display:grid;gap:8px;max-width:72ch}.ges-h{font-size:18px;margin:14px 0 10px}.ges-regla{margin-bottom:4px}.ges-tjs{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px;margin-bottom:16px}.ges-tj{padding:14px 16px;margin:0;display:flex;flex-direction:column}.ges-tj.mal{border-color:var(--mal)}.ges-tj p{margin:8px 0 12px;font-size:13.5px;color:var(--gris);flex:1}.ges-tj-c{display:flex;gap:10px;justify-content:space-between;align-items:flex-start}',
    '.ges-fs{border:0;padding:0;margin:0 0 14px}.ges-fs legend{font-weight:600;padding:0;margin-bottom:6px}.ges-fs legend small{font-weight:400;color:var(--gris)}.ges-op{display:flex;gap:10px;align-items:center;padding:7px 0;border-top:1px solid var(--raya);font-size:14px}.ges-op input{width:auto;flex:none}.ges-op span{flex:1}.ges-op-n{display:flex;gap:10px;align-items:center;flex:1;margin:0;font-weight:400;color:inherit;font-size:14px}.ges-op select{width:auto;font-size:13px}.ges-op em{font-style:normal;color:var(--gris);font-size:13px}.ges-emps{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:4px 12px;padding:8px 0 0 26px;font-size:14px}.ges-emps[hidden]{display:none}.ges-emps input{width:auto}',
    '.ges-dos{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:end}.ges-dos .sub,.ges-vence{margin:0 0 12px;font-size:13.5px}@media(max-width:640px){.ges-dos{grid-template-columns:1fr;gap:0}.ges-l li{flex-wrap:wrap}}.ges-ay{color:#1F5FA8;font-size:12.5px}',
    '.ges-drop{display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center;border:2px dashed var(--raya2);border-radius:14px;padding:26px 16px;cursor:pointer;background:var(--fondo)}.ges-drop i{font-style:normal;font-size:30px}.ges-drop b{font-size:16px}.ges-drop span{color:var(--gris);font-size:13px}.ges-drop.sobre,.ges-drop:hover,.ges-drop:focus-visible{border-color:#0B2A3A;background:var(--panel)}',
    '.ges-arch,.ges-dl{list-style:none;margin:10px 0;padding:0}.ges-arch li{display:flex;gap:10px;justify-content:space-between;align-items:center;padding:7px 0;border-top:1px solid var(--raya);font-size:14px;overflow-wrap:anywhere}.ges-dl{max-height:220px;overflow:auto}.ges-dl button{width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--raya);padding:8px 4px;font:inherit;font-size:14px;color:inherit;cursor:pointer}.ges-dl button:hover{background:var(--fondo)}',
    '.ges-v{border:1px solid var(--raya);border-radius:12px;padding:12px 14px;margin-bottom:10px}.ges-v.nueva{border-color:#0B2A3A}.ges-v.vale{border-color:var(--ok)}.ges-v small{display:block;color:var(--gris);margin-top:4px;line-height:1.5}.ges-v p{margin:8px 0 0;font-size:14px}.ges-v .ges-arch{margin-bottom:0}.ges-hist summary{cursor:pointer;margin:12px 0 8px;font-weight:600}.ges-chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 16px}.ges-chips button{font:inherit;font-size:13px;border:1px solid var(--raya2);background:var(--panel);color:inherit;border-radius:99px;padding:6px 12px;cursor:pointer}.ges-chips button[aria-pressed="true"]{background:#0B2A3A;border-color:#0B2A3A;color:#fff}'].join('\n');
  document.head.appendChild(s);
}
