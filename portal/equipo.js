/* OBRASST · portal · «SUMAR GENTE», IGUAL QUE EN LA APP (23/11/2026 · rehecho el 29/12/2026, ENTRAR)
   Marcelo: «el ingreso de los supervisores, trabajadores, ingenieros… que sea todo un flujo limpio, ordenado, directo».
   Tres caminos, y arriba los que piden entrar:
     · a mi equipo: eliges el área, sale un enlace (sst_invitar_equipo) y la persona entra directo con su cuenta;
     · trabajadores: un solo código y un QR para todos; entran en la app con su documento y un PIN;
     · una subcontrata (Central y Corporativo): con su RUC sale su enlace (sst_cad_invitar) y queda unida a la obra.
   sst_entradas trae los pedidos, los enlaces sin usar y los puestos; sst_responder_entrada acepta o rechaza. El segundo líder
   sigue con nombre propio (sst_invitar: su correo y su documento). Lo mismo se ve en la app, en «Sumar gente».
   EQW.pintarEn(caja, {equipo, alCambiar}) arma el bloque; «Obras y equipo» lo usa al lado de su tabla y la sección «Equipo y
   Supervisores» lo usa con la tabla (equipo:true). */
(function(){
  'use strict';
  var EQW = { eq:[], j:null, mal:'', abre:'', area:'sst', otras:false, nombre:'', usos:1, hecha:null, ruc:'', sub:'', cel:'', subh:null, lid:false, ar:{}, msg:{}, yendo:false, de:'' };
  function e(s){ return (typeof esc === 'function') ? esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function N(s){ return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function fl(d){ d = String(d || '').slice(0, 10); return (typeof fechaLarga === 'function' && d) ? (fechaLarga(d) || d) : d; }
  function obra(){ return (typeof YO !== 'undefined' && YO && YO.obra) ? YO.obra : null; }
  function puede(){ return !!(YO.dueno || (EQW.j && EQW.j.equipo)); }
  function compartir(t){ window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank', 'noopener'); }
  function copiar(t){ var ok = function(){ toast('Copiado: ya lo puedes pegar en WhatsApp o en un correo.'); }; if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, function(){ prompt('Copia el enlace:', t); }); else prompt('Copia el enlace:', t); }
  function texto(x){ var n = String(x.nombre || '').split(' ')[0];
    return 'Hola' + (n ? ' ' + n : '') + ': entra al equipo de «' + (obra() || {}).nombre + '» en OBRASST' + (x.area_n ? ' (' + x.area_n + ')' : '') + '. Abre este enlace y entra con tu cuenta, o créala gratis: ' + ENTW.enlace('e', x.codigo) + ' — vence el ' + fl(x.vence) + '.' +
      (x.correo ? ' Entra con este correo: ' + x.correo + (x.dni ? ' y tu documento: ' + x.dni : '') + '.' : ''); }
  function textoObreros(){ return 'Entra a tu obra en OBRASST con tu documento: ' + ENTW.enlace('obra', EQW.j.codigo) + ' — «' + (EQW.j.empresa || '') + '». Si te pide un código, es ' + EQW.j.codigo + '.'; }
  function subUrl(l){ return ENTW.enlace('cad', l.token); }
  function textoSub(l){ return 'Hola: te invito a OBRASST como subcontrata de «' + (obra() || {}).nombre + '». Abre este enlace, entra con tu cuenta o crea una (es gratis) y acepta la invitación: ' + subUrl(l) + ' — vence el ' + fl(l.vence) + '.'; }
  function mot(j){
    var m = (j && (j.motivo || j.error)) || '';
    if(m === 'tope_gestores') return 'Tu equipo ya está completo: ' + (j.usados || j.tope || '') + ' de ' + (j.tope || '') + ' puestos. Saca a alguien que ya no esté, o sube de plan en «Mi plan».';
    if(m === 'tope') return 'Ya están ocupados todos los lugares de subcontratas de esta obra. Escríbenos para sumar más.';
    return { no_eres_dueno:'Esto lo hace el líder de la obra.', rango:'Esto lo hace el líder de la obra.', ya_invitado:'Ya tiene una invitación sin usar con ese correo.', correo_invalido:'Ese correo no se ve bien escrito.', doc_invalido:'Escribe su documento completo.', ruc_invalido:'Primero completa el RUC de tu empresa en «Datos y logo».',
      muchas:'Tienes demasiados enlaces sin usar: anula los que ya no van.', nombre:'Escribe el nombre de la empresa.', ruc:'Revisa el documento de la empresa: no se reconoce.', ya_esta:'Esa empresa ya está en la obra o ya tiene una invitación sin aceptar.', sin_central:'Para unir subcontratas, tu obra necesita el Control de contratistas activo.' }[m] || ENTW.mot(j);
  }
  function traer(op){
    var o = obra(); if(!o) return Promise.resolve(); if(EQW.de !== o.id){ EQW.de = o.id; EQW.j = null; EQW.hecha = null; EQW.subh = null; EQW.abre = ''; }
    return Promise.all([
      sbRpc('sst_entradas', { p:{ emp:o.id } }).then(function(j){ EQW.j = (j && j.ok) ? j : null; EQW.jt = Date.now(); EQW.mal = (j && j.ok) ? '' : ((j && j.motivo) || 'x'); }, function(){ EQW.j = null; EQW.mal = 'sin_red'; }),
      op.equipo ? sbRpc('sst_equipo_gente', { p_emp:o.id }).then(function(j){ return j && j.ok ? j.l : Promise.reject(0); }).catch(function(){ return sbRpc('sst_equipo', { p_emp:o.id }); }).then(function(r){ EQW.eq = Array.isArray(r) ? r : []; }, function(){ EQW.eq = []; }) : Promise.resolve()
    ]);
  }
  function msg(k){ var m = EQW.msg[k]; return '<p class="msg' + (m && m[0] ? (m[1] ? ' gris' : ' mal') : '') + '" id="eqw-msg-' + k + '" role="status"' + (m && m[0] ? '' : ' hidden') + '>' + e((m && m[0]) || '') + '</p>'; }
  function di(k, t, ok){ EQW.msg[k] = [t, ok]; var m = document.getElementById('eqw-msg-' + k); if(m){ m.hidden = !t; m.className = 'msg' + (ok ? ' gris' : ' mal'); m.textContent = t; } }
  function selArea(id, a){ return '<select data-eqw-ar="' + e(id) + '" aria-label="Área">' + ENTW.areas.map(function(x){ return '<option value="' + x[0] + '"' + (x[0] === a ? ' selected' : '') + '>' + x[2] + '</option>'; }).join('') + '</select>'; }
  function hPed(p){
    var eq = p.tipo !== 'subcontrata';
    return '<div class="eqw-fila"><div><b>' + e(eq ? (p.nombre || p.correo) : p.sub) + '</b>' + (eq ? (p.cargo ? ' · ' + e(p.cargo) : '') : ' <span class="pill azul">subcontrata</span>') +
      '<small>' + e(eq ? (p.correo || '') : [p.ruc, 'la representa ' + [p.nombre, p.cel, p.correo].filter(Boolean).join(' · ')].filter(Boolean).join(' · ')) + (p.mensaje ? ' · «' + e(p.mensaje) + '»' : '') + '</small></div>' +
      '<div class="eqw-acc">' + (eq ? selArea(p.id, EQW.ar[p.id] || p.area || 'sst') : '') + '<button type="button" class="bt chico" data-eqw="aceptar" data-id="' + e(p.id) + '">Aceptar</button><button type="button" class="bt sec chico" data-eqw="rechazar" data-id="' + e(p.id) + '">Rechazar</button></div>' + msg('p' + p.id) + '</div>';
  }
  function car(k, ic, t, s, dentro){ var on = EQW.abre === k; return '<div class="eqw-car' + (on ? ' on' : '') + '"><button type="button" aria-expanded="' + on + '" data-eqw="abre" data-k="' + k + '"><span aria-hidden="true">' + ic + '</span><span><b>' + t + '</b><small>' + s + '</small></span><i aria-hidden="true">›</i></button>' + (on ? '<div class="eqw-in">' + dentro() + '</div>' : '') + '</div>'; }
  function listo(t, sub, u, wa, otra){ return '<div class="msg ok" style="margin:0 0 10px"><b>' + t + '</b> ' + sub + '</div><div class="eqw-lk"><div class="entw-qr" data-eqw-qr="' + e(u) + '"></div><div><p class="mono eqw-url">' + e(u) + '</p><div class="eqw-acc"><button type="button" class="bt" data-eqw="' + wa + '">Enviar por WhatsApp</button><button type="button" class="bt sec" data-eqw="copiar" data-u="' + e(u) + '">Copiar el enlace</button>' + (otra ? '<button type="button" class="enlace" data-eqw="' + otra + '">Crear otro</button>' : '') + '</div></div></div>'; }
  function hEq(){
    var j = EQW.j, x = EQW.hecha, libres = Math.max(0, (j.tope || 1) - (j.usados || 0));
    if(x) return listo('Listo: mándale este enlace.', 'Entra directo a ' + e(x.area_n) + '. Sirve para ' + (x.usos > 1 ? x.usos + ' personas' : 'una persona') + ' y vence el ' + e(fl(x.vence)) + '.', ENTW.enlace('e', x.codigo), 'wa-eq', 'otro-eq');
    if(!libres) return '<div class="aviso ojo"><b>Tu equipo está completo: ' + (j.usados || 0) + ' de ' + (j.tope || 1) + ' puestos.</b> Saca a alguien que ya no esté, o elige un plan con más puestos en «Mi plan».</div>';
    var ops = [1, 3, 5, 10].filter(function(n){ return n === 1 || n <= libres; });
    return '<div class="campo"><label>¿A qué área entra?</label><div class="entw-chips">' + ENTW.areas.filter(function(a, i){ return EQW.otras || i < 6 || a[0] === EQW.area; }).map(function(a){ return '<button type="button" class="' + (a[0] === EQW.area ? 'on' : '') + '" aria-pressed="' + (a[0] === EQW.area) + '" data-eqw="area" data-k="' + a[0] + '">' + a[1] + ' ' + a[2] + '</button>'; }).join('') + (EQW.otras ? '' : '<button type="button" data-eqw="area" data-k="+">Otra…</button>') + '</div></div>' +
      '<div class="eqw-grid"><div class="campo"><label for="eqw-nom">Su nombre <small>(opcional)</small></label><input id="eqw-nom" maxlength="120" autocomplete="off" placeholder="Ana Torres" value="' + e(EQW.nombre) + '"></div>' +
      (ops.length > 1 ? '<div class="campo"><label for="eqw-usos">¿Para cuántas personas?</label><select id="eqw-usos">' + ops.map(function(n){ return '<option' + (n === EQW.usos ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></div>' : '') + '</div>' + msg('eq') + '<button type="button" class="bt" id="eqw-crear" data-eqw="crear">Crear el enlace</button>';
  }
  function hOb(){ var u = ENTW.enlace('obra', EQW.j.codigo); return '<p class="ayuda" style="margin:0 0 6px">Un solo código para todos: <b class="mono eqw-cod">' + e(EQW.j.codigo) + '</b>. En su celular abren el enlace o el QR, ponen su documento y su PIN, y quedan en tu personal.</p>' + listo('', '', u, 'wa-ob', '').replace('<div class="msg ok" style="margin:0 0 10px"><b></b> </div>', ''); }
  function hSub(){
    var l = EQW.subh; if(l) return listo('Listo: mándale este enlace.', 'Es para ' + e(l.razon || l.nombre || EQW.sub) + ' y vence el ' + e(fl(l.vence)) + '. Al aceptarlo queda unida a tu obra.', subUrl(l), 'wa-sub', 'otro-sub');
    var dn = 'RUC'; try{ dn = empDoc((obra() || {}).pais ? String(obra().pais).toLowerCase() : 'pe').n; }catch(_d){}
    return ENTW.camino('p') + '<div class="eqw-grid"><div class="campo"><label for="eqw-ruc">' + e(dn) + ' de la subcontrata</label><input id="eqw-ruc" maxlength="20" autocomplete="off" value="' + e(EQW.ruc) + '"><p class="ayuda" id="eqw-ruc-a"> </p></div><div class="campo"><label for="eqw-sub">Razón social</label><input id="eqw-sub" maxlength="140" autocomplete="off" value="' + e(EQW.sub) + '"></div>' +
      '<div class="campo"><label for="eqw-cel">Celular de su responsable <small>(opcional)</small></label><input id="eqw-cel" type="tel" maxlength="20" autocomplete="off" value="' + e(EQW.cel) + '"></div></div>' + msg('sub') + '<button type="button" class="bt" id="eqw-csub" data-eqw="csub">Crear el enlace</button><p class="ayuda" style="margin:8px 0 0">También puede pedir unirse con el código de tu obra: el pedido te llega aquí.</p>';
  }
  function hLider(){ return '<div class="eqw-form"><p class="ayuda" style="margin:0 0 10px">Manda igual que tú en todas tus obras. Solo entra él, con ese correo y ese documento.</p><div class="eqw-grid"><div class="campo"><label for="eqw-lc">Su correo, el de su cuenta</label><input id="eqw-lc" type="email" autocomplete="off"></div><div class="campo"><label for="eqw-ln">Nombre y apellido</label><input id="eqw-ln" maxlength="120" autocomplete="off"></div><div class="campo"><label for="eqw-ld">Su documento</label><input id="eqw-ld" maxlength="15" autocomplete="off"></div></div>' + msg('lid') + '<button type="button" class="bt" data-eqw="clid" id="eqw-clid">Crear la invitación</button></div>'; }
  function htmlEquipo(){
    if(!EQW.eq.length) return '<div class="vacio"><b>Solo tú</b>Suma a tu primer supervisor aquí arriba.</div>';
    return '<div class="tabla-caja"><table><thead><tr><th>Persona</th><th>Papel</th><th>Su ficha en Personal</th><th>Estado</th></tr></thead><tbody>' + EQW.eq.map(function(m, i){
      var f = m.ficha, act = m.estado === 'activo';
      return '<tr><td>' + (m.nombre ? '<b>' + e(m.nombre) + '</b>' : e(m.correo || '')) + (m.soy_yo ? ' <span class="pill azul">tú</span>' : '') + (m.nombre ? '<span class="sub">' + e(m.correo || '') + '</span>' : '') + '</td><td>' + (m.rol === 'dueno' ? 'Líder' : (m.rol === 'colider' ? 'Segundo líder' : e(ENTW.areaN(m.area) || 'Supervisor'))) + '</td><td>' + (f ? '<button type="button" class="bt-link" data-eqw="ficha" data-k="' + i + '">' + e([f.puesto, f.ubicacion].filter(Boolean).join(' · ') || 'Ver su ficha') + '</button>' : (act && m.uid && (puede() || m.soy_yo) ? '<button type="button" class="bt sec chico" data-eqw="unir" data-k="' + i + '">Unir o crear su ficha</button>' : '<span class="tenue">—</span>')) + '</td>' +
        '<td>' + (m.estado === 'activo' ? '<span class="pill ok">activo</span>' : '<span class="pill gris">' + e(m.estado || '') + '</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function estilos(){
    ENTW.css(); if(document.getElementById('eqw-css')) return;
    var st = document.createElement('style'); st.id = 'eqw-css';
    st.textContent = '.eqw-form{margin:10px 0 0;padding:14px;border:1px solid var(--raya,#E2E8F0);border-radius:12px;background:var(--fondo,#F8FAFC)}.eqw-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0 12px}.eqw-acc{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.eqw-acc select{font:inherit;font-size:13px;padding:6px 8px;border:1px solid var(--raya2,#CBD5E1);border-radius:8px;background:var(--panel,#fff);color:inherit}' +
      '.eqw-l{display:flex;flex-direction:column;gap:8px;margin:0 0 14px}.eqw-fila{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:11px 13px;border:1px solid var(--raya,#E2E8F0);border-radius:11px}.eqw-fila.toca{border-color:#EED9A8;background:var(--ojo-f,#FBF3E4)}.eqw-fila>div:first-child{min-width:0;flex:1 1 220px}.eqw-fila small{display:block;color:var(--gris,#64748B);margin-top:2px;overflow-wrap:anywhere}.eqw-fila .msg{flex:1 0 100%;margin:0}' +
      '.eqw-h{font-size:13px;color:var(--gris);font-weight:600;margin:16px 0 8px}.eqw-car{border:1px solid var(--raya,#E2E8F0);border-radius:12px;margin:0 0 9px;overflow:hidden}.eqw-car>button{display:flex;gap:13px;align-items:center;width:100%;text-align:left;background:none;border:0;font:inherit;color:inherit;padding:13px 15px;cursor:pointer}.eqw-car>button:hover{background:var(--fondo)}.eqw-car>button>span:first-child{font-size:21px}.eqw-car>button>span:nth-child(2){flex:1;min-width:0}.eqw-car b{color:var(--tinta)}.eqw-car>button small{display:block;color:var(--gris);font-size:12.5px;margin-top:1px}.eqw-car>button i{font-style:normal;color:var(--gris);transition:transform .15s}.eqw-car.on>button i{transform:rotate(90deg)}.eqw-in{padding:4px 15px 15px}' +
      '.eqw-lk{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.eqw-lk>div:last-child{flex:1 1 220px;min-width:0}.eqw-lk .entw-qr{flex:0 0 150px}.eqw-lk .entw-qr img{width:150px}.eqw-url{font-size:12.5px;color:var(--gris);overflow-wrap:anywhere;margin:0 0 10px}.eqw-cod{letter-spacing:.08em}#eq-sumar-t,#eq-sumar-t .tarj-cab>div{min-width:0}@media(max-width:380px){.dos:has(#eq-sumar-t){grid-template-columns:minmax(0,1fr)}}.mono{font-family:var(--mono,ui-monospace,Menlo,Consolas,monospace)}';
    document.head.appendChild(st);
  }
  function guarda(){ [['eqw-nom','nombre'],['eqw-ruc','ruc'],['eqw-sub','sub'],['eqw-cel','cel']].forEach(function(p){ var x = document.getElementById(p[0]); if(x) EQW[p[1]] = x.value; }); var u = document.getElementById('eqw-usos'); if(u) EQW.usos = +u.value || 1; }
  /* caja: donde va · op: { equipo:bool (la tabla), alCambiar:fn } */
  function pintarEn(caja, op){
    op = op || {}; if(!caja) return Promise.resolve();
    estilos(); caja.innerHTML = '<p class="ayuda">Cargando…</p>';
    return traer(op).then(function(){ pinta(caja, op); });
  }
  function pinta(caja, op){
    if(!caja.isConnected && !op.suelta) return; var j = EQW.j, h = '';
    if(!j) h = '<p class="ayuda" style="margin:12px 0 0">' + (EQW.mal === 'sin_red' ? 'No se pudo leer. Revisa tu conexión.' : 'La gente la suma el líder de la obra (o su segundo líder), aquí o en la app.') + '</p>';
    else {
      var P = j.pedidos || [], V = (j.invitaciones || []).filter(function(i){ return !i.vencida; });
      h = (P.length ? '<div class="eqw-h">Piden entrar (' + P.length + ')</div><div class="eqw-l">' + P.map(hPed).join('') + '</div>' : '') + '<div class="eqw-h"' + (P.length ? '' : ' style="margin-top:4px"') + '>¿A quién vas a sumar?</div>' +
        (j.equipo ? car('equipo', '🦺', 'A mi equipo', 'Residente, ingenieros, SST, administración. Entran con tu enlace, directo a su área.', hEq) : '') +
        car('obreros', '👷', 'Trabajadores', 'Obreros y capataces. Entran en la app con su documento y un PIN, sin correo.', hOb) +
        (j.contratistas ? car('sub', '🏗️', 'Una subcontrata', 'Con su propio espacio, unida a tu obra. Entra sin costo.', hSub) : '') +
        (V.length ? '<div class="eqw-h">Enlaces sin usar (' + V.length + ')</div><div class="eqw-l">' + V.map(function(i){
          return '<div class="eqw-fila"><div><b>' + e(i.nombre || i.correo || i.area_n || 'Para mi equipo') + '</b><small>' + [i.papel === 'colider' ? 'Segundo líder' : ((i.nombre || i.correo) ? e(i.area_n || '') : ''), i.usos > 1 ? (i.usados || 0) + ' de ' + i.usos + ' ya entraron' : '', 'vence el ' + e(fl(i.vence))].filter(Boolean).join(' · ') + '</small></div>' +
            '<div class="eqw-acc"><button type="button" class="bt sec chico" data-eqw="pasar" data-id="' + e(i.id) + '">📲 Enviar</button><button type="button" class="bt sec chico" data-eqw="copiar" data-u="' + e(ENTW.enlace('e', i.codigo)) + '">📋 Copiar</button><button type="button" class="bt sec chico" data-eqw="anular" data-id="' + e(i.id) + '">Anular</button></div></div>'; }).join('') + '</div>' : '') +
        (j.equipo ? '<p class="ayuda" style="margin:12px 0 0"><b>' + (j.usados || 0) + ' de ' + (j.tope || 1) + '</b> puestos usados en tu equipo' + (!(obra() || {}).padre_id && j.usados < j.tope ? ' · <button type="button" class="enlace" data-eqw="lid">Nombrar un segundo líder</button>' : '') + '</p>' + (EQW.lid ? hLider() : '') : '');
    }
    if(op.equipo) h += '<div class="eqw-h">Tu equipo</div>' + htmlEquipo();
    caja.innerHTML = h;
    [].forEach.call(caja.querySelectorAll('[data-eqw-qr]'), function(x){ ENTW.qr(x, x.getAttribute('data-eqw-qr')); });
    [].forEach.call(caja.querySelectorAll('[data-eqw-ar]'), function(x){ x.onchange = function(){ EQW.ar[x.getAttribute('data-eqw-ar')] = x.value; }; });
    var r = document.getElementById('eqw-ruc'); if(r) r.oninput = function(){ ENTW.sunat(r.value, String((obra() || {}).pais || 'pe').toLowerCase(), document.getElementById('eqw-ruc-a'), document.getElementById('eqw-sub')); };
    var otra = function(){ traer(op).then(function(){ pinta(caja, op); if(op.alCambiar) op.alCambiar(); }); };
    caja.oninput = guarda;   /* lo escrito no se pierde si la página se repinta (al aceptar a alguien, por ejemplo) */
    caja.onclick = function(ev){
      var b = ev.target.closest ? ev.target.closest('[data-eqw]') : null; if(!b) return; var a = b.getAttribute('data-eqw'), k = b.getAttribute('data-k'), id = b.getAttribute('data-id'); guarda();
      var de = function(l){ return (l || []).filter(function(x){ return String(x.id) === String(id); })[0]; };
      if(a === 'ficha'){ var mf = EQW.eq[+k]; if(mf && mf.ficha && typeof verFichaP === 'function') verFichaP({ id:mf.ficha.id, nombre:mf.ficha.nombre }); return; }
      if(a === 'unir'){ var mu = EQW.eq[+k]; if(mu && typeof ppqElegir === 'function') ppqTraer().then(function(){ var y = PPQ.l.filter(function(q){ return q.uid === mu.uid; })[0] || mu; ppqElegir(y, otra); }); return; }
      if(a === 'abre'){ EQW.abre = EQW.abre === k ? '' : k; EQW.msg = {}; pinta(caja, op); return; }
      if(a === 'area'){ if(k === '+') EQW.otras = true; else EQW.area = k; pinta(caja, op); return; }
      if(a === 'lid'){ EQW.lid = !EQW.lid; pinta(caja, op); return; }
      if(a === 'copiar'){ copiar(b.getAttribute('data-u')); return; }
      if(a === 'wa-eq'){ compartir(texto(EQW.hecha)); return; } if(a === 'wa-ob'){ compartir(textoObreros()); return; }
      if(a === 'wa-sub'){ var l = EQW.subh, n = String(l.cel || '').replace(/\D/g, ''); if(n.length === 9) n = '51' + n; window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(textoSub(l)), '_blank', 'noopener'); return; }
      if(a === 'otro-eq'){ EQW.hecha = null; EQW.nombre = ''; pinta(caja, op); return; } if(a === 'otro-sub'){ EQW.subh = null; EQW.ruc = EQW.sub = EQW.cel = ''; pinta(caja, op); return; }
      if(a === 'pasar'){ var i = de(EQW.j.invitaciones); if(i) compartir(texto(i)); return; }
      if(a === 'anular'){ confirmar('¿Anular este enlace?', 'Deja de servir para quien no lo usó todavía. Los que ya entraron siguen dentro.', { si:'Sí, anular', mal:true }).then(function(si){ if(si) sbDelP('sst_invitacion?id=eq.' + encodeURIComponent(id)).then(function(){ toast('Enlace anulado.'); EQW.hecha = null; otra(); }, function(){ toast('No se pudo anular: revisa tu conexión.'); }); }); return; }
      if(EQW.yendo) return;
      var va = function(k2, fn, d, bien){ EQW.yendo = true; b.disabled = true; di(k2, 'Un momento…', true); sbRpc(fn, d).then(function(j2){ EQW.yendo = false; b.disabled = false; if(!j2 || !j2.ok){ di(k2, mot(j2)); return; } EQW.msg = {}; bien(j2); }, function(){ EQW.yendo = false; b.disabled = false; di(k2, 'No se pudo: revisa tu conexión.'); }); };
      if(a === 'aceptar' || a === 'rechazar'){
        var p = de(EQW.j.pedidos); if(!p) return; var si = a === 'aceptar';
        var resp = function(){ va('p' + p.id, 'sst_responder_entrada', { p:{ id:p.id, si:si, area:p.tipo === 'subcontrata' ? null : (EQW.ar[p.id] || p.area || 'sst') } }, function(){ toast(si ? (p.sub || p.nombre || p.correo) + ' ya está dentro.' : 'Pedido rechazado.'); otra(); }); };
        if(si) resp(); else confirmar('¿Rechazar a ' + (p.sub || p.nombre || p.correo) + '?', 'No va a ver nada de la obra. Puede volver a pedirlo.', { si:'Sí, rechazar', mal:true }).then(function(s){ if(s) resp(); }); return;
      }
      if(a === 'crear'){ va('eq', 'sst_invitar_equipo', { p:{ emp:obra().id, area:EQW.area, nombre:String(EQW.nombre).trim() || null, usos:String(EQW.usos), dias:'7' } }, function(x){ x.nombre = String(EQW.nombre).trim(); EQW.hecha = x; traer({}).then(function(){ pinta(caja, op); }); }); return; }
      if(a === 'csub'){ if(!N(EQW.ruc)){ di('sub', 'Escribe el documento de la subcontrata.'); return; } if(String(EQW.sub).trim().length < 3){ di('sub', 'Escribe la razón social de la empresa.'); return; }
        va('sub', 'sst_cad_invitar', { p:{ emp:obra().id, clase:'subcontrata', ruc:EQW.ruc.trim(), nombre:EQW.sub.trim(), contacto:'', cel:String(EQW.cel || '').trim() } }, function(x){ EQW.subh = x.enlace; pinta(caja, op); if(op.alCambiar && typeof cadTraer === 'function') cadTraer(true); }); return; }
      if(a === 'clid'){ var w = function(q){ return String((document.getElementById(q) || {}).value || '').trim(); }, co = w('eqw-lc').toLowerCase(), no = w('eqw-ln'), dc = w('eqw-ld');
        if(co.indexOf('@') < 1 || co.lastIndexOf('.') < co.indexOf('@')){ di('lid', 'Ese correo no se ve bien escrito.'); return; } if(no.length < 3){ di('lid', 'Escribe su nombre y apellido.'); return; } if(N(dc).length < 6){ di('lid', 'Escribe su documento completo.'); return; }
        va('lid', 'sst_invitar', { p_emp:obra().id, p_correo:co, p_dni:dc, p_nombre:no, p_proyecto:null, p_desde:null, p_hasta:null, p_dias:15, p_papel:'colider' }, function(){ EQW.lid = false; toast('Invitación creada: envíala desde «Enlaces sin usar».'); traer({}).then(function(){ pinta(caja, op); }); }); }
    };
  }
  /* la sección «Equipo y Supervisores» (Personal): todo junto */
  function abrirEquipoPortal(hostId){
    var host = document.getElementById(hostId || 'eqp-portal-host'); if(!host) return;
    host.innerHTML = '<div class="tarj"><div class="tarj-cab"><div><h2>Equipo y supervisores</h2><p class="sub">Quiénes gestionan esta obra y cómo sumar a alguien · lo mismo que «Sumar gente» en la app</p></div></div><div class="tarj-cu" id="eqw-cuerpo" style="padding:14px 18px"></div></div>';
    pintarEn(document.getElementById('eqw-cuerpo'), { equipo:true });
  }
  /* la franja de arriba del portal: si alguien espera su visto bueno, el que manda lo ve en cualquier sección (se pregunta cada dos minutos) */
  var AV = { de:'', t:0, l:[] };
  function avisoQue(){
    var o = obra(); if(!o || !YO.dueno || YO.demo || (typeof VISTA === 'object' && VISTA.actual === 'equipo')) return null; if(AV.de !== o.id){ AV.de = o.id; AV.t = 0; AV.l = []; }
    if(EQW.j && EQW.de === o.id && EQW.jt > AV.t){ AV.l = EQW.j.pedidos || []; AV.t = EQW.jt; }
    if(Date.now() - AV.t > 120000){ AV.t = Date.now(); sbRpc('sst_entradas', { p:{ emp:o.id } }).then(function(j){ if(AV.de !== o.id) return; AV.l = (j && j.pedidos) || []; if(AV.l.length) planwAvisoPintar(); }, function(){}); }
    var n = AV.l.length, p = AV.l[0]; if(!n) return null;
    return { k:'pide', cl:'', fijo:1, h:(n === 1 ? '<b>' + e(p.sub || p.nombre || p.correo) + ' pide entrar</b> ' + (p.tipo === 'subcontrata' ? 'como subcontrata.' : 'a tu equipo.') : '<b>' + n + ' piden entrar</b> a tu obra.'), bt:'Ver y aceptar', ir:function(){ navegar('equipo'); } };
  }
  window.EQW = { pintarEn:pintarEn, avisoQue:avisoQue, _st:EQW };
  window.abrirEquipoPortal = abrirEquipoPortal;
})();
