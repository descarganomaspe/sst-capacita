/* 31/12/2026 · la declaración de firma, la hoja de trazabilidad y «¿vale una inspección digital?» en la web (lo común con la app: firma-base.js) */
var FDW = { filas:[], por:{}, gente:[], C:null, n:0, sin:false };
function _fdwCss(){
  if($('fdw-css')) return; var s = document.createElement('style'); s.id = 'fdw-css';
  s.textContent = '.vale details{border-bottom:1px solid var(--raya)}.vale summary{cursor:pointer;padding:14px 0;font-weight:600;font-size:15.5px;color:var(--tinta)}.vale p{margin:0 0 10px;font-size:14.5px;line-height:1.55}.vale ul{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:7px}.vale li{display:grid;gap:2px;padding:9px 12px;border-radius:9px;background:var(--fondo);font-size:13.5px}.vale-l{margin-top:14px !important}.vale-pie{font-size:12.5px !important;color:var(--gris)}' +
    '.vale-bt{display:inline-flex;align-items:center;gap:7px;min-height:36px;padding:3px 13px 3px 4px;border-radius:999px;border:1px solid var(--raya);background:var(--panel,#fff);color:inherit;font:inherit;font-size:13.5px;font-weight:600;cursor:pointer}.vale-bt i{font-style:normal;display:grid;place-items:center;width:27px;height:27px;border-radius:50%;background:#F5B700;color:#0B2A3A;font-weight:700}.fdw-t{display:grid;gap:9px}.fdw-t p{margin:0}.fdw-t b{display:block}'; document.head.appendChild(s);
}
function _fdwPais(){ try{ return typeof paisObraP === 'function' ? paisObraP() : 'pe'; }catch(e){ return 'pe'; } }
/* ── el icono, junto a los botones de Inspecciones; solo en el Perú ── */
function valeWeb(){ var a = $('acciones'); if(!a || _fdwPais() !== 'pe' || a.querySelector('.vale-bt')) return; _fdwCss(); var b = document.createElement('button'); b.type = 'button'; b.className = 'vale-bt'; b.innerHTML = '<i aria-hidden="true">?</i>¿Vale en digital?'; b.onclick = function(){ abrirHoja('Tus inspecciones valen en digital', 'Lo que dicen las normas, con su artículo', valeHtml(esc), '', { sinFoco:true }); }; a.insertBefore(b, a.firstChild); }
/* ── la hoja de trazabilidad ── */
function trazaWeb(doc, T){
  try{
    var o = YO.obra || {}, C = FDW.C || {}, E = C.emp || {}; if(!o.id) return doc; T = Object.assign({ emp:o.id, razon:E.razon || '', ruc:E.ruc || o.ruc || '', obra:nombreObraP() || o.nombre || '', pais:_fdwPais() }, T); var R = trazaHoja(doc, T); if(!R) return doc;
    sbRpc('sst_traza_guardar', { p:Object.assign({ emp:o.id }, R) }).catch(function(){});
  }catch(e){ try{ console.warn('traza', e); }catch(_w){} } return doc;
}
function _fdwDia(f, h){ return [String(f || '').slice(0, 10).split('-').reverse().join('/'), h || ''].filter(Boolean).join(' '); }
/* ── la declaración: en «Autorizaciones», primero ── */
function fdwTraer(){
  return Promise.all([masGente(true), traerTodo('sst_firma_decl', '&select=id,trabajador,uid,ext,nombre,doc,cargo,estado,canal,version,cuando,quien_nombre,creado&order=cuando.desc', 6000).then(function(l){ FDW.sin = false; return l; }, function(c){ if(c === 404) FDW.sin = true; return []; }), masCtx({})]).then(function(r){ FDW.gente = masActivos(r[0] || []); FDW.filas = r[1] || []; FDW.por = fdPor(FDW.filas, 'trabajador'); FDW.C = r[2]; return true; });
}
function _fdwEmp(){ var e = (FDW.C || {}).emp || {}; return { razon:e.razon || '', ruc:e.ruc || '', dom:e.dom || '', logo:e.logo || '', obra:(FDW.C || {}).obra || '' }; }
function _fdwP(t, u){ return { nombre:t.nombre, doc:t.dni || '', td:t.td || docPersonaP(), cargo:t.puesto || '', u:u }; }
function fdwPdf(L, nombre){ return cargarEvPDF().then(function(){ var E = _fdwEmp(), im = null, arma = function(){ bajarBlob(fdPDF(L, { emp:E, pais:_fdwPais(), logo:function(d, x, y, w, h){ if(!im) return false; var k = Math.min(w / im.width, h / im.height); d.addImage(im, x, y + (h - im.height * k) / 2, im.width * k, im.height * k, undefined, 'FAST'); return true; } }).output('blob'), nombreArchivo(nombre) + '.pdf'); }; if(!E.logo) return arma(); return new Promise(function(si){ var i = new Image(); i.onload = function(){ im = i; si(); }; i.onerror = function(){ si(); }; i.src = E.logo; }).then(arma); }).catch(function(e){ toast('No se pudo armar el PDF. ' + porQueFallo(e)); }); }
function fdwPintar(caja){
  _fdwCss(); if(!document.body.contains(caja)) return; var G = FDW.gente, de = function(t){ return FDW.por[String(t.id)] || null; }, F = G.filter(function(t){ return !de(t); }), ok = G.filter(function(t){ var u = de(t); return u && u.estado === 'firmada'; }).length, E = _fdwEmp();
  caja.innerHTML = '<p class="ayuda" style="margin:0 0 14px;font-size:14.5px">Cada uno acepta, una sola vez, firmar en digital. Le sale en su app al entrar. Quien no quiera, sigue firmando en papel.</p>' + (E.razon ? '' : '<div class="aviso ojo"><b>Falta la razón social de tu empresa</b> en «Datos y logo»: va en lo que cada uno firma.</div>') +
    '<div class="rej">' + cifra('Firmaron', ok, G.length ? 'de ' + G.length + ' activos' : 'sin personal', ok ? 'ok' : '') + cifra('Faltan', F.length, F.length ? 'les sale en su app' : 'nadie', F.length ? 'ojo' : 'ok') + cifra('Firman en papel', G.length - ok - F.length, 'así lo eligieron', '') + '</div>' +
    (F.length ? '<div class="acciones" style="justify-content:flex-start;margin:0 0 12px"><button type="button" class="bt sec" id="fdw-imp">🖨 Imprimir para los que faltan (' + F.length + ')</button></div>' : '') + '<div class="tarj" id="t-fdw"></div>';
  if($('fdw-imp')) $('fdw-imp').onclick = function(){ fdwPdf(F.slice(0, 300).map(function(t){ return _fdwP(t); }), 'Declaraciones de firma - ' + F.length); };
  tabla($('t-fdw'), [ { k:'n', t:'Trabajador', h:function(x){ return '<b>' + esc(x.n) + '</b><span class="sub" data-sin-pais>' + esc([x.d, x.c].filter(Boolean).join(' · ')) + '</span>'; }, v:function(x){ return x.n + ' ' + x.d; }, csv:function(x){ return x.n; } }, { k:'d', t:'Documento', soloCsv:true },
    { k:'e', t:'Declaración', h:function(x){ return '<span class="pill ' + x.s.cl + '">' + esc(x.s.t) + '</span>'; }, v:function(x){ return x.s.t; } }, { k:'f', t:'Fecha', h:function(x){ return x.u ? esc(fdFecha(x.u.cuando, 1)) : '<span class="tenue">—</span>'; }, v:function(x){ return x.u ? x.u.cuando : ''; }, csv:function(x){ return x.u ? fdFecha(x.u.cuando, 1) : ''; } },
    { k:'_a', t:'', acc:true, h:function(x){ return x.u ? '<button type="button" class="bt sec chico" data-acc="ver">📄 Ver</button>' : '<button type="button" class="bt sec chico" data-acc="papel">Firmó en papel</button>'; } } ],
    G.map(function(t){ var u = de(t); return { t:t, n:t.nombre, d:t.dni || '', c:t.puesto || '', u:u, s:fdEstado(u) }; }), { orden:'e', asc:true, unidad:'trabajadores', archivo:'declaraciones-de-firma', vacio:'Todavía no hay personal', vacioSub:'Carga a tu gente en «Personal».',
    accion:function(a, x){
      if(a === 'papel') return confirmar('¿Ya la firmó en papel?', x.n + '. Guarda la hoja firmada: es la constancia.', { si:'Sí, anotarlo' }).then(function(si){ if(!si) return; sbRpc('sst_fd_guardar', { p:{ emp:YO.obra.id, trab:x.t.id, estado:'firmada', canal:'papel', version:FD_VERSION, cuando:new Date().toISOString(), quien_nombre:gesQuien(), dispositivo:'web' } }).then(function(j){ if(!j || !j.ok) return toast('No se pudo anotar.'); toast('Anotado: firmada en papel.'); fdwTraer().then(function(){ fdwPintar(caja); }); }, function(e){ toast('No se pudo anotar. ' + porQueFallo(e)); }); });
      sbGet('sst_firma_decl?id=eq.' + encodeURIComponent(x.u.id) + '&select=firma,texto_hash,version').then(function(r){ return (r && r[0]) || {}; }, function(){ return {}; }).then(function(r){ fdwPdf([_fdwP(x.t, Object.assign({}, x.u, r))], 'Declaración de firma - ' + x.n); }); } });
}
