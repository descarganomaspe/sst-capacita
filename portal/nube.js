/* OBRASST · el portal · LAS CARPETAS, TAMBIÉN EN TU ONEDRIVE, TU GOOGLE DRIVE O TU PC (24/12/2026)
   Marcelo: «¿se puede enlazar OBRASST con carpetas de OneDrive o Drive de empresas?… que no sea engorroso conectarlo, si no sencillo» y
   «sincronización al momento… soluciones aparte que esté encendida la PC».
   Dos caminos:
   · la nube (Microsoft o Google): la persona entra con su cuenta una vez y desde ahí copia el SERVIDOR (función «nube»), con la PC apagada.
     Cada opción sale solo cuando el servidor dice que está habilitada;
   · la carpeta de la PC (25/12/2026 · el camino principal. Marcelo: «no escribiré contraseñas, busca otra forma, más fácil, sin tanta ciencia»): el navegador (Chrome o Edge) escribe en la carpeta elegida mientras el portal esté abierto en esa PC; lo que se
     aprobó con todo cerrado se pone al día al volver a entrar.
   Se copia lo aprobado y los informes del equipo; nunca se borra ni se pisa nada de la carpeta. Servidor: sst_nube_* y sst_ges_archivo({inf:true}).
   Necesita portal/gesdoc.js. La versión la sella huellas.py (NUBE_VER). */
var NUBE = { puede:null, ver:null, pc:null, emp:'', reloj:0, yendo:false, msg:'' };
var NUBE_N = { microsoft:['OneDrive', 'Tu cuenta de Microsoft 365 del trabajo'], google:['Google Drive', 'Tu cuenta de Google o Google Workspace'] };
var LS_CARPC = 'sstp_carpc';
function nubeEmp(){ return String((YO.obra || {}).id || ''); }
function nubeHayPC(){ return typeof window.showDirectoryPicker === 'function' && !!window.indexedDB; }
function nubeDemo(){ return !!(window.OBRASST_DEMO && window.OBRASST_DEMO.rpc); }

/* ── la función del servidor ── */
function nubeFn(b){ return sbFetch(SB.url + '/functions/v1/nube', { method:'POST', body:JSON.stringify(b) }).then(function(r){ return r.json().catch(function(){ return { ok:false }; }); }); }
function nubePuede(){ if(NUBE.puede) return Promise.resolve(NUBE.puede); if(nubeDemo()) return Promise.resolve({}); return nubeFn({ accion:'puede' }).then(function(r){ NUBE.puede = r && r.ok ? r : {}; return NUBE.puede; }, function(){ return {}; }); }

/* ══ la hoja ══ */
function nubeHoja(){
  _gesCss(); abrirHoja('Guardar en mi OneDrive o Drive', 'Lo aprobado se guarda solo en tu carpeta, ordenado por carpeta, año y mes', '<div class="vacio">Cargando…</div>', '', { ancha:true, id:'nube' });
  var emp = nubeEmp();
  Promise.all([nubePuede(), sbRpc('sst_nube_ver', { p:{ emp:emp } }).catch(function(){ return {}; }), nubePcLeer(emp)]).then(function(R){
    if(!HOJA.abierta || HOJA.id !== 'nube') return; NUBE.ver = R[1] || {}; NUBE.pc = R[2]; nubePinta(R[0]); });
}
function nubePinta(P){
  var v = NUBE.ver || {}, n = v.nube, pc = NUBE.pc, h = '', manda = v.manda || nubeDemo();
  if(n){
    var mal = n.estado === 'mal';
    h += '<div class="ges-v ' + (mal ? '' : 'vale') + '"><div class="ges-tj-c"><b>☁ ' + esc(NUBE_N[n.tipo][0]) + '</b>' + gesPill(mal ? 'Se cortó' : 'Conectado', mal ? 'mal' : 'ok') + '</div><small>' + esc(n.cuenta || '') + ' · carpeta «' + esc(n.raiz) + '»' + (n.por ? ' · lo conectó ' + esc(n.por) : '') + '</small>' +
      '<p>' + (mal ? 'La cuenta dejó de dar permiso. Vuelve a conectarla: lo que falta se copia solo.' : (n.subidos || 0) + (n.subidos === 1 ? ' archivo copiado' : ' archivos copiados') + (n.faltan ? ' · ' + n.faltan + ' en camino' : ' · todo al día') + (n.ultimo ? ' · el último, el ' + esc(_cadHora(n.ultimo)) : '')) + '</p>' +
      (manda ? '<div class="ges-bts" style="margin-top:10px">' + (mal ? '<button type="button" class="bt chico" data-nc="' + n.tipo + '">Volver a conectar</button>' : '') + '<button type="button" class="bt sec chico" id="nb-quita">Desconectar</button></div>' : '') + '</div>';
  }else ['microsoft', 'google'].forEach(function(t){ if(P[t] && manda) h += '<div class="ges-v"><div class="ges-tj-c"><b>☁ ' + NUBE_N[t][0] + '</b>' + gesPill('Con la PC apagada también', 'azul') + '</div><small>' + NUBE_N[t][1] + '. Entras una vez con tu cuenta y listo: se copia en cuanto apruebas.</small><div class="ges-bts" style="margin-top:10px"><button type="button" class="bt chico" data-nc="' + t + '">Conectar ' + NUBE_N[t][0] + '</button></div></div>'; });
  if(!n && manda && (P.microsoft || P.google)) h += '<div class="campo" style="margin:4px 0 14px"><label for="nb-raiz">Carpeta principal</label><input id="nb-raiz" maxlength="120" value="' + esc('OBRASST/' + (((YO.obra || {}).nombre || 'Mi obra').replace(/[\\\/:*?"<>|#%~]+/g, ' ').trim().slice(0, 60))) + '"><small class="ges-ay">Se crea en tu cuenta. OBRASST solo escribe ahí. Conviene usar una cuenta de la empresa y no la personal de alguien.</small></div>';
  var q = '';
  if(pc) q = '<div class="ges-v ' + (pc.ok ? 'vale' : '') + '"><div class="ges-tj-c"><b>📁 Tu carpeta: ' + esc(pc.nombre) + '</b>' + gesPill(pc.ok ? 'Activa' : 'Falta tu permiso', pc.ok ? 'ok' : 'mal') + '</div><p id="nb-pc-m">' + esc(NUBE.msg || (pc.n ? pc.n + (pc.n === 1 ? ' archivo guardado' : ' archivos guardados') + (pc.ult ? ' · el último, el ' + _cadHora(pc.ult) : '') : 'Todavía no hay nada aprobado por copiar.')) + '</p><div class="ges-bts" style="margin-top:10px">' + (pc.ok ? '<button type="button" class="bt chico" id="nb-ya">Copiar ahora</button>' : '<button type="button" class="bt chico" id="nb-perm">Dar permiso</button>') + '<button type="button" class="bt sec chico" id="nb-otra">Cambiar de carpeta</button><button type="button" class="bt sec chico" id="nb-pcq">Dejar de copiar aquí</button></div></div>';
  else if(nubeHayPC()) q = '<ol class="nb-pasos"><li><b>Toca «Elegir mi carpeta»</b><span>Se abre la ventana de siempre, la de tus carpetas.</span></li><li><b>Entra a tu OneDrive o a tu Google Drive</b><span>Sale a la izquierda, junto a «Este equipo». Crea ahí una carpeta, por ejemplo «SST de la obra», y elígela.</span></li><li><b>Dale «Permitir» y listo</b><span>Lo aprobado cae ahí solo, y tu OneDrive o Drive lo sube a la nube.</span></li></ol><button type="button" class="bt" id="nb-pc">📁 Elegir mi carpeta</button><p class="sub" style="margin:12px 0 0">Sin contraseñas: se usa el OneDrive o el Drive que ya tienes abierto en tu PC. ¿No te sale ninguno? Sirve cualquier carpeta de la computadora.</p>';
  else q = '<div class="aviso">La copia automática se activa una vez, en una computadora con Google Chrome o Microsoft Edge.</div>';
  h = q + (h ? '<h3 class="nb-t">O conecta la nube directamente</h3>' + h : '') +
    '<details class="ges-hist"><summary>¿Cuándo se copia?</summary><p class="sub">Mientras OBRASST esté abierto en esa PC. Lo que se apruebe con la PC apagada se copia solo cuando vuelvas a entrar. Basta con que una persona del equipo lo active.</p></details>' +
    '<details class="ges-hist"><summary>¿Qué se copia?</summary><p class="sub">Los documentos y registros aprobados, los informes aprobados de las subcontratas, lo que envía tu equipo, las inspecciones y los check list diarios con sus firmas, y los legajos de los supervisores. Nada se borra ni se reemplaza: cada versión llega con su número.</p></details>' +
    '<details class="ges-hist"><summary>📱 ¿Y desde el celular?</summary><p class="sub">Abre el documento en la app y toca «Guardar en OneDrive o Drive»: eliges la carpeta y queda, sin la PC.</p></details><p class="msg" id="nb-m" role="status"></p>';
  if(!$('nb-css')){ var st = document.createElement('style'); st.id = 'nb-css'; st.textContent = '.nb-pasos{list-style:none;counter-reset:p;margin:0 0 16px;padding:0;display:grid;gap:14px}.nb-pasos li{counter-increment:p;position:relative;padding-left:46px;min-height:32px}.nb-pasos li:before{content:counter(p);position:absolute;left:0;top:0;width:32px;height:32px;border-radius:50%;background:#0B2A3A;color:#fff;font-weight:700;display:grid;place-items:center}.nb-pasos b{display:block;font-size:15.5px}.nb-pasos span{color:var(--gris);font-size:13.5px}.nb-t{font-size:15px;margin:20px 0 8px}#hoja-cuerpo .ges-hist{border-top:1px solid var(--raya);margin-top:12px}'; document.head.appendChild(st); }
  $('hoja-cuerpo').innerHTML = h;
  var msg = function(t, mal){ var m = $('nb-m'); if(m){ m.textContent = t; m.className = 'msg' + (mal ? ' mal' : ''); } }, on = function(id, f){ if($(id)) $(id).onclick = f; };
  Array.prototype.forEach.call(document.querySelectorAll('[data-nc]'), function(b){ b.onclick = function(){ if(nubeDemo()) return msg('En la obra de ejemplo no se conecta: en la tuya entras con tu cuenta.');
    var r = $('nb-raiz') ? $('nb-raiz').value.trim() : (n || {}).raiz; b.disabled = true; msg('Abriendo ' + NUBE_N[b.getAttribute('data-nc')][0] + '…');
    nubeFn({ accion:'conectar', emp:nubeEmp(), tipo:b.getAttribute('data-nc'), raiz:r, n:cadYo() }).then(function(j){ if(j && j.ok && /^https:\/\/(login\.microsoftonline\.com|accounts\.google\.com)\//.test(j.url || '')) location.href = j.url; else { b.disabled = false; msg(j && j.motivo === 'rango' ? 'Lo conecta el jefe o el gerente.' : 'No se pudo abrir. Inténtalo en un momento.', true); } }, function(){ b.disabled = false; msg('No se pudo abrir. Revisa tu conexión.', true); }); }; });
  on('nb-quita', function(){ confirmar('¿Desconectas ' + NUBE_N[n.tipo][0] + '?', 'Deja de copiarse. Lo que ya está en tu carpeta se queda ahí.', { si:'Desconectar', mal:true }).then(function(s){ if(s) sbRpc('sst_nube_quitar', { p:{ emp:nubeEmp() } }).then(function(r){ if(r && r.ok){ toast('Desconectado.'); nubeHoja(); } else msg(gesMotivo(r), true); }, function(e){ msg(gesMotivo(null, e), true); }); }); });
  var elegir = function(){ if(nubeDemo()) return msg('En la obra de ejemplo no se copia nada: en la tuya eliges tu carpeta aquí.'); nubePcElegir().then(function(x){ if(x) nubeHoja(); }, function(){ msg('El navegador no dejó usar esa carpeta. Elige o crea una carpeta propia.', true); }); };
  on('nb-pc', elegir); on('nb-otra', elegir); on('nb-perm', function(){ nubePcPermiso().then(nubeHoja); });
  on('nb-ya', function(){ nubePcCopia(true); });
  on('nb-pcq', function(){ nubePcQuita().then(function(){ toast('Listo: en esta PC ya no se copia.'); nubeHoja(); }); });
}
/* de vuelta de Microsoft o Google: …/?nube=ok | permiso | admin | error */
function nubeVuelta(q){
  var T = { ok:'Conectado: desde ahora se copia solo.', permiso:'No se dio el permiso. Puedes intentarlo otra vez.', admin:'Tu empresa pide que un administrador de Microsoft 365 apruebe OBRASST una vez. Pásale este mensaje a tu área de sistemas.', vencido:'Pasaron más de 10 minutos: vuelve a tocar «Conectar».' };
  nubeHoja(); setTimeout(function(){ toast(T[q] || 'No se pudo conectar. Inténtalo otra vez.'); var m = $('nb-m'); if(m && q !== 'ok'){ m.textContent = T[q] || 'No se pudo conectar. Inténtalo otra vez.'; m.className = 'msg mal'; } }, 900);
}

/* ══ la carpeta de la PC ══ el permiso y la lista de lo copiado viven en este navegador (IndexedDB), por empresa */
function nubeBd(modo, f){
  return new Promise(function(res, rej){ if(!window.indexedDB) return rej('sin_bd'); var o = indexedDB.open('obrasst-carpc', 1); o.onupgradeneeded = function(){ o.result.createObjectStore('c'); }; o.onerror = function(){ rej('bd'); };
    o.onsuccess = function(){ var d = o.result, t = d.transaction('c', modo), r = f(t.objectStore('c')); t.oncomplete = function(){ d.close(); res(r && r.result); }; t.onerror = t.onabort = function(){ d.close(); rej('bd'); }; }; });
}
function nubeMarca(emp, si){ try{ var M = JSON.parse(localStorage.getItem(LS_CARPC) || '{}'); if(si) M[emp] = 1; else delete M[emp]; localStorage.setItem(LS_CARPC, JSON.stringify(M)); }catch(_e){} }
function nubePcLeer(emp){
  if(!nubeHayPC()) return Promise.resolve(null);
  return nubeBd('readonly', function(s){ return s.get(emp); }).then(function(r){ if(!r || !r.h) return null; return r.h.queryPermission({ mode:'readwrite' }).then(function(p){ return { nombre:r.h.name, ok:p === 'granted', n:Object.keys(r.hechas || {}).length, ult:r.ult || '', r:r }; }); }).catch(function(){ return null; });
}
function nubePcElegir(){
  var emp = nubeEmp();
  return window.showDirectoryPicker({ id:'obrasst', mode:'readwrite' }).then(function(h){ return nubeBd('readwrite', function(s){ return s.put({ h:h, hechas:{}, ult:'' }, emp); }).then(function(){ nubeMarca(emp, true); NUBE.msg = ''; nubeBarra(false); nubeArranca(emp); return true; }); }, function(e){ if(e && e.name === 'AbortError') return false; throw e; });
}
function nubePcPermiso(){ var emp = nubeEmp(); return nubeBd('readonly', function(s){ return s.get(emp); }).then(function(r){ return r && r.h ? r.h.requestPermission({ mode:'readwrite' }) : ''; }).then(function(p){ if(p === 'granted'){ nubeBarra(false); nubeArranca(emp); } }).catch(function(){}); }
function nubePcQuita(){ var emp = nubeEmp(); clearInterval(NUBE.reloj); NUBE.reloj = 0; nubeMarca(emp, false); nubeBarra(false); return nubeBd('readwrite', function(s){ return s.delete(emp); }).catch(function(){}); }
/* al entrar al portal (si en esta PC se eligió una carpeta para esta obra) */
function nubeArranca(emp){
  NUBE.emp = emp; clearInterval(NUBE.reloj); NUBE.reloj = 0;
  return nubePcLeer(emp).then(function(pc){ if(!pc || NUBE.emp !== emp) return; if(!pc.ok){ nubeBarra(true, pc.nombre); return; }
    NUBE.reloj = setInterval(function(){ if(nubeEmp() !== emp){ clearInterval(NUBE.reloj); NUBE.reloj = 0; return; } nubePcCopia(); }, 60000); return nubePcCopia(); });
}
function nubeYa(){ if(NUBE.reloj) setTimeout(nubePcCopia, 1500); }
function nubeBarra(si, nombre){
  var b = $('nube-barra'); if(!si){ if(b) b.remove(); return; } if(b) return;
  b = document.createElement('div'); b.id = 'nube-barra'; b.setAttribute('role', 'status'); b.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:60;max-width:min(420px,calc(100vw - 32px));background:#0B2A3A;color:#fff;border-radius:12px;padding:12px 14px;display:flex;gap:12px;align-items:center;font-size:14px;box-shadow:0 8px 28px rgba(0,0,0,.25)';
  b.innerHTML = '<span>Para seguir guardando en «' + esc(nombre) + '», confirma el permiso de la carpeta.</span><button type="button" class="bt chico" id="nube-b-si">Continuar</button><button type="button" id="nube-b-no" aria-label="Ahora no" style="background:none;border:0;color:#fff;font-size:20px;cursor:pointer">×</button>';
  document.body.appendChild(b); $('nube-b-si').onclick = function(){ nubePcPermiso(); }; $('nube-b-no').onclick = function(){ nubeBarra(false); };
}
function nubeLimpio(t){ t = String(t == null ? '' : t).replace(/[\\\/:*?"<>|#%~]+/g, '-').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, ''); return (t || 'Sin nombre').slice(0, 80); }
/* el mismo nombre que pone el servidor en la nube (_nube_faltan) */
function nubeNombre(x, f){ return x.inf ? nubeLimpio(f.n) : nubeLimpio(String(x.item).slice(0, 60)) + ' - v' + x.n + ' - ' + nubeLimpio(String(f.n).slice(-70)).slice(-70); }
/* las diarias ya firmadas de los últimos 60 días (si el plan no las trae, ninguna) */
function nubeDiarias(emp){
  if(nubeDemo()) return Promise.resolve([]); var d = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10), u = 'empresa=eq.' + encodeURIComponent(emp);
  return sbGet('sst_equipo_insp?' + u + '&prod=not.is.null&sst=not.is.null&fecha=gte.' + d + '&select=id,fecha,hora,equipo,op_nombre&order=fecha.asc,creado.asc&limit=1000').then(function(L){ if(!Array.isArray(L) || !L.length) return [];
    return sbGet('sst_equipo_qr?' + u + '&select=id,codigo,tipo,detalle,marca,modelo,serie,ubicacion&limit=5000').then(function(E){ var M = {}; (E || []).forEach(function(x){ M[x.id] = x; }); L.forEach(function(x){ x.eq = M[x.equipo] || {}; }); return L; }); }).catch(function(){ return []; });
}
function nubeLegajos(){
  if(nubeDemo()) return Promise.resolve([]); return sbRpc('sst_sup_lista', { p:{ emp:nubeEmp() } }).then(function(S){ if(!S || !S.ok || !S.todo || !(S.l || []).some(function(s){ return (s.docs || []).length || (s.ent && s.ent.estado === 'cerrada'); })) return [];
    return Promise.all([sbRpc('sst_cad_supervisores', { p:{ emp:nubeEmp() } }), cargarCadena().then(cargarCumple).then(cargarLegajos)]).then(function(R){ return legJunta(R[0] || {}, S).reduce(function(a, x){ return a.concat(legPiezas(x)); }, []); }); }).catch(function(){ return []; });
}
function nubeDiaria(x){ return sbGet('sst_equipo_insp?id=eq.' + encodeURIComponent(x.gen) + '&select=*&limit=1').then(function(r){ if(!r || !r[0]) throw 404; return piqHojaDe(r[0], x.eq); }).then(function(H){ return H.blob; }); }
function nubePcCopia(aviso){
  var emp = nubeEmp(); if(NUBE.yendo || !emp) return Promise.resolve();
  var di = function(t){ NUBE.msg = t; var m = $('nb-pc-m'); if(m) m.textContent = t; };
  var corre = function(){ NUBE.yendo = true; if(aviso) di('Buscando lo que falta…');
    return Promise.all([nubePcLeer(emp), sbRpc('sst_ges_archivo', { p:{ emp:emp, inf:true } }), nubeDiarias(emp), nubeLegajos()]).then(function(R){
      var pc = R[0], A = R[1]; if(!pc || !A || !A.ok) return; if(!pc.ok){ clearInterval(NUBE.reloj); NUBE.reloj = 0; nubeBarra(true, pc.nombre); return; }
      var r = pc.r, H = r.hechas || {}, F = []; (A.lista || []).forEach(function(x){ if(!(x.st === 'ok' || (x.enc && x.st === 'rev'))) return; (x.x || []).forEach(function(f){ var k = f.p || f.u; if(k && k !== 'demo' && !H[k]) F.push({ k:k, d:x.d, n:nubeNombre(x, f), f:f }); }); });
      /* los check list diarios con sus tres firmas: su PDF se arma aquí mismo (el servidor guarda los datos, no miles de archivos) */
      var ci = (A.carpetas || []).filter(function(c){ return c.k === 'inspecciones'; })[0] || { n:'Inspecciones y permisos', mes:true };
      (R[2] || []).filter(function(x){ return !H['iq:' + x.id]; }).slice(0, 60).forEach(function(x){ var q = String(x.fecha).split('-'); F.push({ k:'iq:' + x.id, gen:x.id, d:ci.n + '/' + q[0] + (ci.mes ? '/' + q[1] + ' ' + GES_MES[+q[1] - 1] : '') + '/Diarias', n:nubeLimpio(q[2] + '-' + q[1] + ' ' + (x.eq.codigo || '') + ' ' + (x.eq.tipo || '') + ' - ' + (x.op_nombre || '')) + '.pdf', f:{}, eq:x.eq }); });
      /* 30/12/2026 · los legajos de los supervisores, por subcontrata y por persona, con el PDF de su entrevista y de su última evaluación */
      (R[3] || []).filter(function(x){ return !H[x.k]; }).slice(0, 120).forEach(function(x){ F.push({ k:x.k, d:'Legajos de supervisores/' + x.d, n:x.n, f:{}, b:x.b }); });
      var n = 0, no = 0, total = F.length;
      return F.slice(0, 400).reduce(function(p, x){ return p.then(function(){ if(nubeEmp() !== emp) return; di('Copiando ' + (n + no + 1) + ' de ' + total + '…');
          return (x.b ? x.b() : x.gen ? nubeDiaria(x) : (x.f.u ? fetch(x.f.u) : sbFetch(SB.url + '/storage/v1/object/authenticated/gestion/' + String(x.f.p).split('/').map(encodeURIComponent).join('/'), { method:'GET' })).then(function(q){ return q.ok ? q.blob() : Promise.reject(q.status); }))
            .then(function(b){ return nubeEscribe(r.h, x.d, x.n, b); }).then(function(){ H[x.k] = 1; r.hechas = H; r.ult = new Date().toISOString(); n++; return nubeBd('readwrite', function(s){ return s.put(r, emp); }); })
            .catch(function(e){ no++; if(e && (e.name === 'NotAllowedError' || e.name === 'NotFoundError')){ NUBE.error = e.name; } }); }); }, Promise.resolve()).then(function(){
        var N = Object.keys(H).length; di(no ? n + ' copiados y ' + no + ' pendientes: ' + (NUBE.error === 'NotFoundError' ? 'la carpeta ya no está en su sitio, elígela otra vez.' : 'se intenta de nuevo en un minuto.') : (N ? N + (N === 1 ? ' archivo guardado' : ' archivos guardados') + ' · todo al día' : 'Todavía no hay nada aprobado por copiar.')); NUBE.error = '';
        if(n && !aviso) toast(n === 1 ? 'Se guardó 1 archivo en «' + pc.nombre + '»' : 'Se guardaron ' + n + ' archivos en «' + pc.nombre + '»'); });
    }).catch(function(){ if(aviso) di('No se pudo copiar. Revisa tu conexión.'); }).then(function(){ NUBE.yendo = false; }); };
  /* con dos pestañas abiertas copia una sola */
  return navigator.locks && navigator.locks.request ? navigator.locks.request('obrasst-carpc', { ifAvailable:true }, function(l){ return l ? corre() : null; }) : corre();
}
/* crea las carpetas que falten y escribe; si ya hay otro archivo con ese nombre, no lo pisa */
function nubeEscribe(raiz, dir, nombre, blob){
  return String(dir || '').split('/').filter(Boolean).reduce(function(p, d){ return p.then(function(h){ return h.getDirectoryHandle(nubeLimpio(d), { create:true }); }); }, Promise.resolve(raiz)).then(function(h){
    var m = /^(.*?)(\.[A-Za-z0-9]{1,5})?$/.exec(nombre), prueba = function(i){ var n = i ? m[1] + ' (' + (i + 1) + ')' + (m[2] || '') : nombre;
      return h.getFileHandle(n).then(function(f){ return f.getFile(); }).then(function(f){ return f.size === blob.size ? null : prueba(i + 1); }, function(e){ if(e && e.name === 'NotFoundError') return n; throw e; }); };
    return prueba(0).then(function(n){ if(!n) return; return h.getFileHandle(n, { create:true }).then(function(f){ return f.createWritable(); }).then(function(w){ return w.write(blob).then(function(){ return w.close(); }); }); }); });
}
