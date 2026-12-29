/* OBRASST · portal · UNA SOLA ENTRADA, IGUAL QUE EN LA APP (29/12/2026 · ENTRAR)
   Marcelo: «quiero hacer entrar a un compañero para la empresa principal y me sale ello… analiza cómo entrarían las
   subcontratas… que se anexe a la principal, el ingreso de los supervisores, trabajadores, ingenieros… que sea todo un flujo
   limpio, ordenado, sin errores, directo».
   Una casilla para lo que le pasaron: el enlace o el código INV del líder (entra directo, con su área), el código de la obra
   (pide entrar al equipo, o unir su empresa como subcontrata, y el líder acepta con un toque) o la invitación de subcontrata.
   Los enlaces: ?e=INV-XXXXXX (equipo) · ?cad=token (subcontrata) · ?obra=ABC-DEF (trabajadores: siempre a la app).
   En el celular, el enlace del equipo y el de la subcontrata siguen en la app (portal/index.html, al inicio de la página).
   Servidor: sst_entrada, sst_entrar, sst_pedir_entrar, sst_mis_pedidos, sst_pedido_quitar. */
(function(){
  'use strict';
  var LS = 'sstp_entrada';
  var AREAS = [['sst','🦺','SST'],['produccion','🏗️','Producción'],['administracion','🗂️','Administración'],['gerencia','📊','Gerencia'],['logistica','🚚','Logística'],['salud','🩺','Salud ocupacional'],
               ['rrhh','👥','Recursos Humanos'],['calidad','✅','Calidad'],['mantenimiento','🔧','Mantenimiento'],['almacen','📦','Almacén'],['legal','⚖️','Legal']];
  var W = nuevo();
  function nuevo(){ return { t:'', j:null, que:'', area:'', otras:false, cargo:'', nom:'', ape:'', cel:'', ruc:'', sub:'', emp:'', doc:'', msg:'', gris:false, yendo:false, porDoc:null, ped:[], tm:null, host:null, si:false }; }
  function e(s){ return esc(String(s == null ? '' : s)); }
  function N(s){ return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function areaN(k){ var x = AREAS.filter(function(a){ return a[0] === k; })[0]; return x ? x[2] : ''; }
  var MOT = {
    sin_red:'No se pudo. Revisa tu conexión e inténtalo otra vez.', vacio:'Pega el enlace o escribe el código que te pasaron.', no_existe:'Ese código no existe. Revísalo tal como te llegó.', muy_seguido:'Demasiados intentos seguidos. Espera unos minutos.',
    sin_sesion:'Tu sesión venció: vuelve a entrar.', area:'Elige tu área.', nombre:'Escribe tus nombres y apellidos.', ruc:'Revisa el RUC de tu empresa: no se reconoce.', sub_nombre:'Escribe la razón social de tu empresa.',
    ya_esta:'Esa empresa ya está unida a esta obra. Entra a su espacio, o pide a su líder que te sume a su equipo.', es_tu_obra:'Ya eres del equipo de esta obra: no puede ser también tu subcontrata.', no_eres_dueno:'Para unir esa empresa tienes que ser su líder.',
    sin_central:'Esta obra todavía no une subcontratas en OBRASST. Pídele a la principal que lo active, o registra tu empresa aparte.', codigo_usado:'Ese enlace ya se usó. Pídele otro a tu líder.', codigo_vencido:'Ese enlace venció. Pídele otro a tu líder.',
    retirado:'Tu acceso a esta empresa se cerró. Pídele a tu líder un enlace nuevo.', tope_gestores:'El equipo de esta empresa ya está completo. Avísale a tu líder para que libere un puesto.',
    otro_correo:'Esa invitación es para otro correo. Entra con el correo al que te la mandaron, o pídele a tu líder un enlace nuevo.', doc_no_coincide:'El documento no coincide con el que puso tu líder.', doc_invalido:'Escribe tu documento, el mismo que le diste a tu líder.', ruc_cambio:'La empresa cambió sus datos después de la invitación. Pide un enlace nuevo.'
  };
  function mot(j){ var m = String((j && (j.motivo || j.error)) || j || '').replace('codigo_no_existe', 'no_existe'); return MOT[m] || 'No se pudo. Inténtalo otra vez.'; }

  /* ── lo que llegó en la dirección (o quedó de antes de crear la cuenta: tres días) ── */
  function pend(){ var o = null; try{ o = leer(LS, null); }catch(_e){} return (o && o.cod && Date.now() - (o.t || 0) < 3 * 86400000) ? o : null; }
  function soltar(){ try{ localStorage.removeItem(LS); }catch(_e){} }
  function leerDireccion(){
    var m = /[?&]e=(INV-?[A-Za-z0-9]{6})(&|$)/i.exec(location.search || ''); if(!m) return;
    guardar(LS, { cod:'INV-' + N(m[1]).slice(3), t:Date.now() });
    try{ history.replaceState(null, '', location.pathname + (location.hash || '')); }catch(_h){}
  }
  /* en la entrada, sin sesión: a qué empresa lo invitaron */
  function enEntrada(){
    var p = pend(), b = $('cad-inv'); if(!p || !b || (typeof cadFicha === 'function' && cadFicha())) return false;
    sbRpc('sst_entrada', { p:{ cod:p.cod } }).then(function(j){
      if(!j || !j.ok || !pend()){ if(j && !j.ok && j.motivo === 'no_existe'){ b.className = 'cad-inv mal'; b.innerHTML = '<b>Este enlace no existe.</b><span>Revisa que esté completo, o pídele otro a tu líder.</span>'; b.hidden = false; soltar(); } return; }
      var mal = { usada:'Este enlace ya se usó.', vencida:'Este enlace venció.', lleno:'El equipo de esa empresa ya está completo.' }[j.estado];
      b.className = 'cad-inv' + (mal ? ' mal' : '');
      b.innerHTML = mal ? '<b>' + mal + '</b><span>Si ya entraste con él, entra con tu cuenta. Si no, pídele otro a tu líder.</span>'
        : '<b>🤝 ' + e(j.empresa) + ' te suma a su equipo' + (j.area_n ? ' · ' + e(j.area_n) : '') + '</b><span>' + (j.para ? 'Es para ' + e(j.para) + '. ' : '') + 'Crea tu cuenta o entra con la que tienes, y sigues directo.</span>';
      b.hidden = false; if(!mal && typeof accTab === 'function') accTab('crear'); setTimeout(iniIrAcceso, 30);
    }, function(){});
    return true;
  }
  /* con sesión y con obra: se abre encima del portal */
  function siToca(){ var p = pend(); if(!p || !TOK) return false; hoja(p.cod); return true; }

  /* ── dónde se pinta: en «Tu cuenta todavía no está en ninguna obra», o en el cajón ── */
  function en(host, cod, si){ parar(); W = nuevo(); W.host = host; W.t = cod || ''; W.si = !!si; pinta(); if(cod) ver(); else pedidos(); }
  function hoja(cod){
    abrirHoja('Entrar a otra obra', 'Con el enlace o el código que te pasaron', '<div id="entw-hoja"></div>', '<button type="button" class="bt sec" onclick="cerrarHoja()">Cerrar</button>');
    en($('entw-hoja'), cod || '');
  }
  function porDoc(host, doc, pais){ parar(); W = nuevo(); W.host = host; W.porDoc = { ruc:doc, pais:pais || 'pe' }; pinta(); ver(); }
  function vivo(){ return !!(W.host && W.host.isConnected); }
  function parar(){ if(W && W.tm) clearTimeout(W.tm); }
  function di(t, gris){ W.msg = t || ''; W.gris = !!gris; var m = vivo() && W.host.querySelector('#entw-msg'); if(m){ m.textContent = W.msg; m.className = 'msg' + (gris ? ' gris' : (t ? ' mal' : '')); m.hidden = !t; } }
  function q(id){ return vivo() ? W.host.querySelector('#' + id) : null; }
  function v(id){ var x = q(id); return x ? String(x.value || '').trim() : ''; }

  function ver(){
    var c = q('entw-cod'); if(c) W.t = String(c.value || '').trim();
    if(!W.porDoc && !W.t){ di(MOT.vacio); return; } if(W.yendo) return;
    var m = /[?&]cad=([a-f0-9]{32})/i.exec(W.t) || /^([a-f0-9]{32})$/i.exec(W.t); if(m){ cadena(m[1].toLowerCase()); return; }
    W.yendo = true; di('Buscando…', true);
    sbRpc('sst_entrada', { p:W.porDoc ? { ruc:W.porDoc.ruc, pais:W.porDoc.pais } : { cod:W.t } }).then(function(j){
      W.yendo = false; if(!vivo()) return; soltar();
      if(!j || !j.ok){ di(mot(j)); return; }
      if(j.que === 'subcontrata'){ cadena(j.token); return; }
      W.j = j; W.msg = ''; if(W.porDoc) W.que = 'equipo';
      pinta(); if(W.si && j.que === 'invitacion' && j.estado === 'libre' && !j.personal){ W.si = false; entra(); }
    }, function(){ W.yendo = false; di(MOT.sin_red); });
  }
  function cadena(t){ cadFichaPoner(t); if($('portal').className === 'on'){ try{ cerrarHoja(); }catch(_c){} cadSiToca(); } else cadEnAlta(); }
  function otro(){ var h = W.host; soltar(); en(h, ''); }

  function ini(n){ var w = String(n || '').trim().split(/\s+/).filter(function(x){ return x.length > 1; }); return ((w[0] || '?').charAt(0) + ((w[1] || '').charAt(0))).toUpperCase(); }
  function ficha(j){ var s = []; if(j.obra && j.obra !== j.empresa) s.push(j.obra); if(j.madre) s.push(j.madre); return '<div class="entw-ficha"><span aria-hidden="true">' + e(ini(j.empresa)) + '</span><div><b>' + e(j.empresa) + '</b>' + (s.length ? '<small>' + e(s.join(' · ')) + '</small>' : '') + '</div></div>'; }
  function chips(sel){ return '<div class="entw-chips" role="group">' + AREAS.filter(function(a, i){ return W.otras || i < 6 || a[0] === sel; }).map(function(a){ return '<button type="button" class="' + (a[0] === sel ? 'on' : '') + '" aria-pressed="' + (a[0] === sel) + '" data-entw="area" data-v="' + a[0] + '">' + a[1] + ' ' + a[2] + '</button>'; }).join('') + (W.otras ? '' : '<button type="button" data-entw="area" data-v="+">Otra…</button>') + '</div>'; }
  function op(k, ic, t, s){ return '<button type="button" class="entw-op" data-entw="' + k + '"><span aria-hidden="true">' + ic + '</span><span><b>' + t + '</b><small>' + s + '</small></span><i aria-hidden="true">›</i></button>'; }
  function msg(){ return '<p class="msg' + (W.gris ? ' gris' : (W.msg ? ' mal' : '')) + '" id="entw-msg" role="status"' + (W.msg ? '' : ' hidden') + '>' + e(W.msg) + '</p>'; }
  var LNK = '<p style="margin:14px 0 0"><button type="button" class="enlace" data-entw="otro">Usar otro enlace o código</button></p>', VOL = '<p style="margin:14px 0 0"><button type="button" class="enlace" data-entw="volver">‹ Volver</button></p>';
  function campo(id, et, at, val, ay){ return '<div class="campo"><label for="' + id + '">' + et + '</label><input id="' + id + '" ' + (at || '') + ' value="' + e(val || '') + '">' + (ay ? '<p class="ayuda" id="' + id + '-a">' + ay + '</p>' : '') + '</div>'; }

  function pinta(){
    if(!vivo()) return; css();
    var j = W.j, h = '', H = W.host;
    if(!j){
      h = '<p class="sub">Pon lo que te pasaron: un enlace o un código. OBRASST reconoce qué es y te lleva directo.</p><form id="entw-f">' + campo('entw-cod', 'Enlace o código', 'maxlength="600" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC-DEF"', W.t) + msg() +
        '<button class="bt" type="submit">Continuar</button></form><div id="entw-peds">' + pedsHtml() + '</div>';
      if(W.porDoc) h = '<p class="sub">Buscando tu empresa…</p>' + msg();
    }
    else if(j.que === 'invitacion') h = hInv(j); else h = hEmp(j);
    H.innerHTML = h; atar();
    if(j && j.custodia && !W.que && j.codigo) altaCustodia(j.codigo, j.empresa);
  }
  function hInv(j){
    var mal = { usada:'Este enlace ya se usó.', vencida:'Este enlace venció.', lleno:'El equipo de esta empresa ya está completo.' }[j.estado];
    if(j.estado === 'ya') return '<h2>Ya eres de este equipo</h2>' + ficha(j) + '<button type="button" class="bt" data-entw="abrir">Entrar</button>' + LNK;
    if(mal) return '<h2>Tu invitación</h2>' + ficha(j) + '<div class="aviso ojo"><b>' + mal + '</b> ' + (j.estado === 'lleno' ? 'Avísale a tu líder para que libere un puesto y vuelve a abrirlo.' : 'Pídele otro a tu líder: lo saca de «Sumar gente».') + '</div>' + LNK;
    return '<h2>' + (j.para ? 'Hola, ' + e(String(j.para).split(' ')[0]) : 'Te invitan a su equipo') + '</h2>' + ficha(j) + '<p class="sub">' + (j.papel === 'colider' ? 'Entras como segundo líder.' : (j.area_n ? 'Entras al área de <b>' + e(j.area_n) + '</b>.' : 'Entras a su equipo.')) + '</p>' +
      (j.personal ? campo('entw-doc', 'Tu documento, el mismo que le diste a tu líder', 'maxlength="15" autocomplete="off"', W.doc, 'Es para el correo ' + e(j.correo || '') + '.') : '') + msg() + '<button type="button" class="bt" id="entw-si" data-entw="entra">Entrar</button>' + LNK;
  }
  function hEmp(j){
    if(j.estado === 'ya') return '<h2>Ya eres de este equipo</h2>' + ficha(j) + '<button type="button" class="bt" data-entw="abrir">Entrar</button>' + LNK;
    if(j.estado === 'pedido' && !W.haz) return '<h2>Tu pedido</h2>' + ficha(j) + '<div class="msg ok" id="entw-espera"><b>✓ Pedido enviado.</b> Le avisamos al líder ' + e(j.dueno || '') + '. Apenas te acepte, entras: esta página se abre sola.</div>' + msg() +
      '<p class="entw-bts"><button type="button" class="bt" data-entw="wa">Avisarle por WhatsApp</button> <button type="button" class="bt sec" data-entw="revisar">Revisar ahora</button> <button type="button" class="enlace" data-entw="retirar">Retirar mi pedido</button></p>';
    if(j.custodia) return '<h2>' + e(j.empresa) + '</h2><div class="aviso ojo"><b>Está en custodia.</b> Su último responsable de SST salió y no quedó nadie. ' + (j.codigo ? 'Deja tus datos: OBRASST lo confirma con la empresa y te da el acceso como líder.</div><button type="button" class="bt" data-entw="custodia">Pedir el acceso</button>' : 'Pide el código de la obra a tu empresa y ponlo aquí para seguir.</div>') + LNK;
    if(!W.que) return '<h2>¿Cómo entras a esta obra?</h2>' + ficha(j) + op('equipo', '🦺', 'Trabajo en esta empresa', 'Residente, ingeniero, SST, producción o administración.') +
      (j.contratistas ? op('sub', '🤝', 'Soy de una subcontrata', 'Mi empresa trabaja para esta obra: entra con su propio espacio, sin costo.') : '') + op('obrero', '👷', 'Soy obrero o capataz', 'Entro en la app con mi documento y un PIN, sin correo.') + LNK;
    var D = mios(), falta = !(D.nombres && D.apellidos); if(!W.nom) W.nom = D.nombres || ''; if(!W.ape) W.ape = D.apellidos || '';
    var quien = falta ? '<div class="entw-dos">' + campo('entw-nom', 'Tus nombres', 'maxlength="60" autocomplete="given-name"', W.nom) + campo('entw-ape', 'Tus apellidos', 'maxlength="60" autocomplete="family-name"', W.ape) + '</div>' : '';
    if(W.que === 'equipo') return '<h2>' + (W.porDoc ? 'Tu empresa ya está en OBRASST' : 'Pide entrar a su equipo') + '</h2>' + ficha(j) + (W.porDoc ? '<p class="sub">No hace falta registrarla otra vez: pide entrar.</p>' : '') +
      (j.sola ? '<div class="aviso ojo"><b>Quien la registró no entra hace tiempo.</b> Pide igual; si no responde, escríbenos a ' + e(SOPORTE) + ' con una constancia de que trabajas ahí.</div>' : '') +
      '<form id="entw-f"><div class="campo"><label>¿En qué área trabajas?</label>' + chips(W.area) + '</div>' + campo('entw-cargo', 'Tu cargo', 'maxlength="90" placeholder="Residente, ingeniero de campo, prevencionista…"', W.cargo) + quien + msg() +
      '<button class="bt" type="submit" id="entw-pedir">Pedir entrar</button><p class="ayuda" style="margin-top:8px">Tu líder recibe el aviso y te acepta con un toque. Si te manda su enlace, entras sin esperar.</p></form>' + (W.porDoc ? '<p style="margin:14px 0 0"><button type="button" class="enlace" data-entw="fuera">‹ Volver</button></p>' : VOL);
    var mias = ((typeof YO === 'object' && YO.empresas) || []).filter(function(x){ return x.rol === 'dueno' && !x.padre_id; }), dn = 'RUC'; try{ dn = empDoc(j.pais || 'pe').n; }catch(_d){}
    return '<h2>Une tu empresa a esta obra</h2>' + ficha(j) + '<p class="sub">Tu empresa recibe su propio espacio para esta obra, con todas las herramientas y sin costo. La principal ve tus cifras del día, tu personal y tus ATS; de tus otras obras, nada.</p>' + camino('c') + '<form id="entw-f">' +
      (mias.length ? '<div class="campo"><label for="entw-emp">Dónde lo vas a llevar</label><select id="entw-emp"><option value="">En un espacio nuevo, solo para esta obra</option>' + mias.map(function(m){ return '<option value="' + e(m.id) + '"' + (W.emp === m.id ? ' selected' : '') + '>' + e(m.nombre) + '</option>'; }).join('') + '</select></div>' : '') +
      (W.emp ? '' : campo('entw-ruc', e(dn) + ' de tu empresa', 'maxlength="20" autocomplete="off"', W.ruc, ' ') + campo('entw-sub', 'Razón social', 'maxlength="140" autocomplete="organization"', W.sub)) + quien + campo('entw-cel', 'Tu celular', 'type="tel" inputmode="tel" maxlength="20" autocomplete="tel"', W.cel || ((TOK && TOK.md) || {}).cel || '') + msg() +
      '<button class="bt" type="submit" id="entw-pedir">Pedir unirme a la obra</button><p class="ayuda" style="margin-top:8px">La principal recibe el aviso y te acepta con un toque.</p></form>' + VOL;
  }
  function guarda(){ ['cargo','nom','ape','cel','ruc','sub','doc','emp'].forEach(function(k){ var x = q('entw-' + k); if(x) W[k] = x.value; }); }
  function atar(){
    var H = W.host, f = q('entw-f');
    if(f) f.onsubmit = function(ev){ ev.preventDefault(); if(!W.j) ver(); else { guarda(); pedir(); } };
    var se = q('entw-emp'); if(se) se.onchange = function(){ guarda(); W.msg = ''; pinta(); };
    var r = q('entw-ruc'); if(r) r.oninput = function(){ sunat(r.value, (W.j && W.j.pais) || 'pe', q('entw-ruc-a'), q('entw-sub')); };
    [].forEach.call(H.querySelectorAll('[data-entw]'), function(b){ b.onclick = function(){
      var a = b.getAttribute('data-entw'); guarda();
      if(a === 'otro') otro(); else if(a === 'volver'){ W.que = ''; W.msg = ''; pinta(); } else if(a === 'fuera'){ ALTA.modo = 'crear'; altaPintar(); }
      else if(a === 'area'){ var k = b.getAttribute('data-v'); if(k === '+') W.otras = true; else W.area = k; pinta(); }
      else if(a === 'equipo'){ W.que = 'equipo'; W.msg = ''; pinta(); } else if(a === 'sub'){ W.que = 'subcontrata'; W.msg = ''; pinta(); }
      else if(a === 'obrero') obrero(); else if(a === 'entra') entra(); else if(a === 'abrir') abre(W.j.id); else if(a === 'custodia') altaCustodia(W.j.codigo, W.j.empresa);
      else if(a === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent('Te pedí entrar en OBRASST a «' + W.j.empresa + '». Acéptame en la app o en la web, en «Sumar gente».'), '_blank', 'noopener');
      else if(a === 'revisar') pedidos(true); else if(a === 'retirar') retirar((W.j.pedido || {}).id); else if(a === 'ret1') retirar(b.getAttribute('data-id'));
    }; });
  }
  /* el obrero entra en la app: el enlace y su QR, para abrirlo en su celular */
  function obrero(){
    var u = enlace('obra', (W.j && W.j.codigo) || W.t);
    W.host.innerHTML = '<h2>El obrero entra en la app</h2>' + ficha(W.j) + '<p class="sub">Escanea este QR con el celular: pones tu documento, tu PIN y ya estás dentro. Sin correo.</p><div class="entw-qr" id="entw-qr"></div><p class="ayuda mono" style="word-break:break-all">' + e(u) + '</p>' + VOL; atar(); qr($('entw-qr'), u);
  }
  /* ── entrar con la invitación ── */
  function entra(){
    if(W.yendo) return; guarda(); W.yendo = true; var b = q('entw-si'); if(b) b.disabled = true; di('Entrando…', true);
    sbRpc('sst_entrar', { p:{ cod:W.j.cod, dni:W.doc || null } }).then(function(r){ W.yendo = false; if(b) b.disabled = false; if(!r || !r.ok){ di(mot(r)); return; } abre(r.id, 'Ya estás en el equipo de ' + (r.nombre || '') + (r.area_n ? ' · ' + r.area_n : '')); },
      function(){ W.yendo = false; if(b) b.disabled = false; di(MOT.sin_red); });
  }
  function abre(id, dicho){
    soltar(); parar();
    return cargarEmpresas().then(function(){
      guardar('sstp_obra', id); try{ if(typeof HOJA === 'object' && HOJA.abierta) cerrarHoja(); }catch(_h){}
      if($('portal').className !== 'on') mostrarPortal(); else elegirObra(id);
      if(dicho) toast(dicho);
    }, function(){ di('Ya estás dentro, pero no se pudo abrir. Vuelve a cargar la página.'); });
  }
  function mios(){ var o = Object.assign({ cap:(TOK || {}).cap || '' }, (TOK && TOK.md) || {}); return regPartirNombre(o); }
  /* ── pedir entrar ── */
  function pedir(){
    var sub = W.que === 'subcontrata', nom = String(W.nom).trim(), ape = String(W.ape).trim(), foco = function(id){ var x = q(id); if(x) x.focus(); };
    if(W.yendo) return; if(!sub && !W.area){ di(MOT.area); return; }
    if(sub && !W.emp && !N(W.ruc)){ di(MOT.ruc); foco('entw-ruc'); return; } if(sub && !W.emp && String(W.sub).trim().length < 3){ di(MOT.sub_nombre); foco('entw-sub'); return; }
    if(nom.length < 2 || ape.length < 2){ di(MOT.nombre); foco(nom.length < 2 ? 'entw-nom' : 'entw-ape'); return; }
    if(sub && String(W.cel).replace(/\D/g, '').length < 7){ di('Escribe tu celular: la principal te ubica por ahí.'); foco('entw-cel'); return; }
    var d = { tipo:W.que, nombre:nom + ' ' + ape, area:W.area || null, cargo:String(W.cargo).trim() || null };
    if(W.porDoc){ d.ruc = W.porDoc.ruc; d.pais = W.porDoc.pais; } else d.cod = W.j.codigo || W.t;
    if(sub){ d.cel = W.cel; if(W.emp) d.emp = W.emp; else { d.sub_ruc = W.ruc; d.sub_nombre = String(W.sub).trim(); } }
    W.yendo = true; var b = q('entw-pedir'); if(b) b.disabled = true; di('Enviando…', true);
    sbRpc('sst_pedir_entrar', { p:d }).then(function(r){
      W.yendo = false; if(b) b.disabled = false; if(!r || !r.ok){ if(r && r.motivo === 'en_custodia'){ W.j.custodia = true; W.j.codigo = r.codigo; W.que = ''; pinta(); return; } di(mot(r)); return; }
      if(r.ya){ abre(r.id); return; }
      var D = mios(); if(!(D.nombres && D.apellidos)) nombreCuenta(nom, ape);
      W.j.estado = 'pedido'; W.j.pedido = { id:r.id, tipo:r.tipo }; W.j.dueno = r.dueno; W.msg = ''; pinta(); vigila();
    }, function(){ W.yendo = false; if(b) b.disabled = false; di(MOT.sin_red); });
  }
  /* su nombre queda en la cuenta: no se le vuelve a preguntar */
  function nombreCuenta(n, a){ try{ fetch(SB.url + '/auth/v1/user', { method:'PUT', headers:sbH(), body:JSON.stringify({ data:{ nombres:n, apellidos:a, cap:n + ' ' + a } }) }).then(function(r){ if(r.ok && TOK){ TOK.md = Object.assign({}, TOK.md || {}, { nombres:n, apellidos:a }); TOK.cap = n + ' ' + a; guardar(LS_TOK, TOK); } }, function(){}); }catch(_e){} }
  function vigila(){ parar(); W.tm = setTimeout(function(){ if(vivo()){ pedidos(); vigila(); } }, 12000); }
  function pedidos(yo){
    sbRpc('sst_mis_pedidos', {}).then(function(l){
      if(!vivo()) return; l = Array.isArray(l) ? l : []; var antes = {}; W.ped.forEach(function(x){ antes[x.id] = x.estado; }); W.ped = l; var mio = (W.j && W.j.pedido) || {};
      var si = l.filter(function(x){ return x.estado === 'aprobada' && x.entra && (antes[x.id] === 'pendiente' || x.id === mio.id); })[0];
      if(si){ abre(si.entra, si.tipo === 'subcontrata' ? 'La principal aceptó a tu empresa: este es tu espacio de esa obra.' : 'Tu líder te aceptó: ya estás dentro.'); return; }
      if(l.some(function(x){ return x.id === mio.id && x.estado === 'rechazada'; })){ otro(); di('No aceptaron tu pedido. Habla con tu líder y vuelve a intentarlo.'); return; }
      if(yo) toast('Todavía no responde.'); var c = q('entw-peds'); if(c){ c.innerHTML = pedsHtml(); atar(); } if(l.some(function(x){ return x.estado === 'pendiente'; })) vigila();
    }, function(){ if(yo) toast(MOT.sin_red); });
  }
  function pedsHtml(){ var l = W.ped.filter(function(x){ return x.estado === 'pendiente'; }); if(!l.length) return ''; return '<h3 style="margin:22px 0 8px">Esperando respuesta</h3>' + l.map(function(x){ return '<div class="entw-lado"><div><b>' + e(x.empresa) + '</b><small>' + (x.tipo === 'subcontrata' ? 'Como subcontrata' : e(x.area_n || 'Al equipo')) + '</small></div><button type="button" class="bt sec chico" data-entw="ret1" data-id="' + e(x.id) + '">Retirar</button></div>'; }).join(''); }
  function retirar(id){ if(!id) return; sbRpc('sst_pedido_quitar', { p_id:id }).then(function(){ toast('Pedido retirado'); otro(); }, function(){ toast(MOT.sin_red); }); }

  /* 30/12/2026 · Marcelo: «analizar cuál es el flujo más adecuado para que la subcontrata se una… claro y ordenado». Primero invita la principal, con el RUC; la empresa se registra
     al aceptar. Los cuatro pasos, a la vista de los dos: p, la principal que invita · s, la subcontrata invitada · c, la que pide unirse con el código de la obra */
  var PASOS = {
    p:[['Le mandas su enlace', 'Solo con su RUC. No necesita tener cuenta ni empresa creada.'], ['Su responsable acepta', 'Crea su cuenta y su empresa queda registrada sola, unida a tu obra.'], ['Suma a su gente y sus documentos', 'Los que tú le exiges, cada uno con su plazo.'], ['Tú revisas', 'Apruebas sus documentos y ves sus cifras del día en tu tablero.']],
    s:[['Aceptas', 'Tu empresa queda registrada con su RUC. Si ya la llevas en OBRASST, también sirve.'], ['Sumas a tu equipo y a tu gente', 'Con un enlace para tu equipo y otro para tus trabajadores.'], ['Subes lo que te pide la principal', 'Sus documentos y sus plazos te salen en una lista.'], ['Registras tu día a día', 'La principal ve tus cifras sola: no le mandas reportes aparte.']],
    c:[['Pides unirte', 'Con el RUC de tu empresa. La principal te acepta con un toque.'], ['Sumas a tu equipo y a tu gente', 'Con un enlace para tu equipo y otro para tus trabajadores.'], ['Subes lo que te pide la principal', 'Sus documentos y sus plazos te salen en una lista.'], ['Registras tu día a día', 'La principal ve tus cifras sola: no le mandas reportes aparte.']] };
  function camino(q){ css(); return '<ol class="cam4">' + PASOS[q].map(function(x){ return '<li><b>' + x[0] + '</b><small>' + x[1] + '</small></li>'; }).join('') + '</ol>'; }
  /* ── compartido con «Sumar gente» (portal/equipo.js) ── */
  function enlace(k, x){ return (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? location.origin + location.pathname : 'https://obrasstapp.com/') + '?' + k + '=' + encodeURIComponent(x); }
  function qr(caja, u){ if(!caja) return; cargarQRLib().then(function(){ var g = qrcode(0, 'M'); g.addData(u); g.make(); caja.innerHTML = '<img alt="QR" src="' + g.createDataURL(6, 8) + '">'; }, function(){}); }
  var SUN = '';
  function sunat(val, pais, dice, nombre){
    var r = String(val || '').replace(/\D/g, ''); if(pais !== 'pe' || !dice) return; if(r.length !== 11){ SUN = r; dice.textContent = ' '; return; } if(r === SUN) return; SUN = r; dice.textContent = 'Buscando en SUNAT…';
    fetch(ALTA_SUNAT + encodeURIComponent(r)).then(function(x){ return x.ok ? x.json() : (x.status === 404 ? {} : Promise.reject(0)); }).then(function(j){
      if(SUN !== r) return; var z = String((j && (j.razon_social || j.razonSocial || j.nombre)) || '').trim(); dice.textContent = z ? '✓ De SUNAT' : 'Ese RUC no figura en SUNAT: revísalo o escribe el nombre.'; if(z && nombre) nombre.value = z;
    }, function(){ if(SUN === r) dice.textContent = 'No se pudo consultar SUNAT: escribe el nombre.'; });
  }
  function css(){
    if($('entw-css')) return; var s = document.createElement('style'); s.id = 'entw-css';
    s.textContent = '.cam4{list-style:none;margin:4px 0 16px;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:10px 14px;counter-reset:c}.cam4 li{position:relative;padding:0 0 0 36px;min-height:28px;counter-increment:c;margin:0}.cam4 li:before{content:counter(c);position:absolute;left:0;top:0;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:13px;font-weight:800;background:rgba(245,183,0,.22);color:inherit}.cam4 b{display:block;font-size:14px;line-height:1.3}.cam4 small{display:block;font-size:12.5px;line-height:1.4;color:var(--gris,#64748B);margin-top:1px}.entw-ficha{display:flex;gap:12px;align-items:center;padding:12px 14px;border:1px solid var(--raya,#E2E8F0);border-radius:12px;background:var(--fondo,#F8FAFC);margin:0 0 14px}.entw-ficha>span{flex:0 0 42px;height:42px;border-radius:11px;display:grid;place-items:center;font-weight:800;font-size:14px;background:rgba(245,183,0,.2);color:var(--tinta)}.entw-ficha b{display:block;color:var(--tinta);overflow-wrap:anywhere}.entw-ficha small{display:block;color:var(--gris);font-size:13px}' +
      '.entw-chips{display:flex;flex-wrap:wrap;gap:7px;margin:4px 0 0}.entw-chips button{font:inherit;font-size:13.5px;min-height:38px;padding:7px 13px;border-radius:99px;border:1px solid var(--raya,#CBD5E1);background:var(--papel,#fff);color:inherit;cursor:pointer}.entw-chips button.on{border-color:#D99E00;background:rgba(245,183,0,.18);font-weight:700}' +
      '.entw-op{display:flex;align-items:center;gap:13px;width:100%;text-align:left;font:inherit;color:inherit;background:var(--papel,#fff);border:1px solid var(--raya,#E2E8F0);border-radius:12px;padding:13px 15px;margin:0 0 9px;cursor:pointer}.entw-op:hover{border-color:var(--azul,#12506B)}.entw-op>span:first-child{font-size:22px}.entw-op>span:nth-child(2){flex:1;min-width:0}.entw-op b{display:block;color:var(--tinta)}.entw-op small{display:block;color:var(--gris);font-size:13px}.entw-op i{font-style:normal;color:var(--gris)}' +
      '.entw-dos{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}.entw-bts{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:14px 0 0}.entw-lado{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:10px 13px;border:1px solid var(--raya,#E2E8F0);border-radius:11px;margin:0 0 8px}.entw-lado b,.entw-lado small{display:block;overflow-wrap:anywhere}.entw-lado small{color:var(--gris);font-size:12.5px}.entw-qr img{display:block;width:190px;max-width:100%;background:#fff;border-radius:10px;padding:6px}@media(max-width:560px){.entw-dos{grid-template-columns:1fr}}';
    document.head.appendChild(s);
  }
  window.ENTW = { leerDireccion:leerDireccion, pend:pend, enEntrada:enEntrada, siToca:siToca, en:en, hoja:hoja, porDoc:porDoc, soltar:soltar, enlace:enlace, qr:qr, sunat:sunat, css:css, areas:AREAS, areaN:areaN, camino:camino, mot:mot, _st:function(){ return W; } };
})();
