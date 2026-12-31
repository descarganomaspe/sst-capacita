/* OBRASST · el portal · INSPECCIONES PROGRAMADAS, NO PROGRAMADAS Y SUS FORMATOS (25/12/2026)
   Marcelo: «las inspecciones hay que dividirlas en programadas, que vienen directamente del programa de inspecciones mensuales, y no programadas,
   que suelen ser cumplimiento extra. Las programadas tienen un formato específico: el de OBRASST, codificado, con versión y con el logo de la
   empresa, o el del usuario, que sube su formato y la inspección se hace virtual, por el celular, sincronizado con la web. Al subirlo elige que es
   de inspección y sale una lista con las inspecciones de su programa».
   · Las programadas y su avance salen del programa anual (sst_doc «ges-prog») y de sst_inspeccion (ficha.cl, ficha.prog).
   · El formato de la empresa se lee una vez aquí (Excel, Word o PDF con texto), se revisa y queda en sst_estado «formatos» (propias), el mismo lugar
     de donde los toma la app. «pn»: a qué inspecciones del programa corresponde. El archivo original se guarda tal cual en «Formatos de la empresa».
   · «enl»: cuando el nombre del programa no es el de un formato de OBRASST, cuál se usa.
   Necesita gestion.js (gesCat, _inspFormatos) y programas.js. La versión la sella huellas.py (INSPROG_VER). */
var IPW = { p:null, fmt:null, cat:[], mes:'', caja:null, n:0 };
var IP_TOPE = { formatos:40, puntos:150, bloques:30, largo:300 };
/* qué check list detallado usa cada equipo (EQ_DET_TIPO de la app): si el programa dice «Arneses», se llena con el del arnés */
var IPW_EQT = [["Amoladora","chk-amoladora","Check list de amoladora"],["Taladro","chk-taladro","Check list de taladro y rotomartillo"],["Rotomartillo","chk-taladro","Check list de taladro y rotomartillo"],["Sierra circular","chk-sierra-circular","Check list de sierra circular"],["Esmeril","chk-esmeril","Check list de esmeril"],["Pulidora","chk-pulidora","Check list de pulidora"],["Soldadora","chk-soldadora","Check list de máquina de soldar"],["Extensión eléctrica","chk-extension","Check list de extensión eléctrica"],["Martillo","chk-herr-manual","Check list de herramienta manual"],["Comba","chk-herr-manual","Check list de herramienta manual"],["Llave","chk-herr-manual","Check list de herramienta manual"],["Alicate","chk-herr-manual","Check list de herramienta manual"],["Destornillador","chk-herr-manual","Check list de herramienta manual"],["Cincel","chk-herr-manual","Check list de herramienta manual"],["Serrucho","chk-herr-manual","Check list de herramienta manual"],["Barreta","chk-herr-manual","Check list de herramienta manual"],["Pala","chk-herr-manual","Check list de herramienta manual"],["Lote de herramientas manuales","chk-herr-lote","Check list de herramientas manuales (por lote)"],["Carretilla","chk-carretilla","Check list de carretilla"],["Caja de herramientas","chk-caja","Check list de caja de herramientas"],["Maletín de herramientas","chk-caja","Check list de caja de herramientas"],["Tablero de herramientas","chk-caja","Check list de caja de herramientas"],["Eslinga","chk-eslinga","Check list de eslinga"],["Estrobo","chk-estrobo","Check list de estrobo"],["Grillete","chk-grillete","Check list de grillete"],["Tecle","chk-tecle","Check list de tecle"],["Grúa torre","chk-grua-torre","Check list de grúa torre"],["Grúa móvil","chk-grua-movil","Check list de grúa móvil"],["Camión grúa","chk-camion-grua","Check list de camión grúa"],["Puente grúa","chk-puente-grua","Check list de puente grúa"],["Arnés","chk-arnes","Check list de arnés"],["Línea de vida","chk-linea-vida","Check list de línea de vida"],["Tambor retráctil","chk-retractil","Check list de tambor retráctil"],["Escalera","escaleras-portatiles","Escaleras portátiles"],["Andamio","andamios","Andamios"],["Extintor","extintores","Extintores"],["Botiquín","botiquin","Botiquín de primeros auxilios"],["Lavaojos","chk-lavaojos","Check list de lavaojos"],["Camilla","chk-camilla","Check list de camilla"],["Luz de emergencia","chk-luz-emergencia","Check list de luz de emergencia"],["Alarma de emergencia","chk-alarma","Check list de alarma de emergencia"],["Tablero eléctrico","chk-tablero","Check list de tablero eléctrico"],["Montacargas","chk-montacargas","Check list de montacargas"],["Compresora","chk-compresora","Check list de compresora"],["Grupo electrógeno","chk-generador","Check list de grupo electrógeno"],["Mezcladora","chk-mezcladora","Check list de mezcladora"],["Vibradora","chk-vibradora","Check list de vibradora"],["Atornillador","chk-herr-electrica","Check list de herramienta eléctrica"],["Sierra caladora","chk-herr-electrica","Check list de herramienta eléctrica"],["Lijadora","chk-herr-electrica","Check list de herramienta eléctrica"],["Arco de sierra","chk-herr-manual","Check list de herramienta manual"],["Cizalla","chk-herr-manual","Check list de herramienta manual"],["Pico","chk-herr-manual","Check list de herramienta manual"],["Nivel","chk-herr-manual","Check list de herramienta manual"],["Grúa sobre orugas","chk-grua-movil","Check list de grúa móvil"],["Estación de emergencia","estacion-de-emergencia","Estación de emergencia"],["Tronzadora","chk-tronzadora","Check list de tronzadora"],["Martillo demoledor","chk-demoledor","Check list de martillo demoledor"],["Winche","chk-winche","Check list de winche"],["Canastilla de izaje","chk-canastilla","Check list de canastilla de izaje"],["Trípode de rescate","chk-tripode","Check list de trípode de rescate"],["Plataforma elevadora","chk-plataforma","Check list de plataforma elevadora"],["Gabinete contra incendio","chk-gabinete","Check list de gabinete contra incendio"],["Ducha de emergencia","chk-ducha","Check list de ducha de emergencia"],["Kit antiderrame","chk-kit-antiderrame","Check list de kit antiderrame"],["Desfibrilador (DEA)","chk-dea","Check list de desfibrilador (DEA)"],["Detector de humo","chk-detector-humo","Check list de detector de humo"],["Plancha compactadora","chk-compactacion","Check list de equipo de compactación"],["Apisonador","chk-compactacion","Check list de equipo de compactación"],["Cortadora de concreto","chk-cortadora","Check list de cortadora de concreto"],["Motobomba","chk-motobomba","Check list de motobomba"],["Hidrolavadora","chk-hidrolavadora","Check list de hidrolavadora"],["Torre de iluminación","chk-torre-iluminacion","Check list de torre de iluminación"],["Equipo de oxicorte","chk-oxicorte","Check list de equipo de oxicorte"],["Detector de gases","chk-detector-gases","Check list de detector de gases"],["Excavadora","chk-maquinaria","Check list de maquinaria pesada"],["Retroexcavadora","chk-maquinaria","Check list de maquinaria pesada"],["Cargador frontal","chk-maquinaria","Check list de maquinaria pesada"],["Minicargador","chk-maquinaria","Check list de maquinaria pesada"],["Rodillo compactador","chk-maquinaria","Check list de maquinaria pesada"],["Motoniveladora","chk-maquinaria","Check list de maquinaria pesada"],["Otra máquina o vehículo","chk-maquinaria","Check list de maquinaria pesada"],["Volquete","chk-camion","Check list de camión de obra"],["Cisterna de agua","chk-camion","Check list de camión de obra"],["Camión mezclador","chk-camion","Check list de camión de obra"],["Camioneta","chk-camioneta","Check list de camioneta"],["*herr","chk-herramientas","Check list general de herramientas"],["Cortadora de mesa","chk-cortadora-mesa","Check list de cortadora de mesa"],["Transformador","chk-transformador","Check list de transformador"],["Carrito de cilindros","chk-carrito-cilindros","Check list de carrito de cilindros"],["Baúl de herramientas","chk-baul","Check list de baúl de herramientas"],["Almacén de químicos","chk-almacen-quimicos","Check list de almacén de químicos (MATPEL)"],["Punto de agua","chk-punto-agua","Check list de punto de agua para beber"]];
/* el número de cada formato de OBRASST: la misma lista de la app (INSP_CODS en index.html); no se reordena */
var IPW_CODS = 'antes-y-despues,epp-del-personal,extintores,tableros-electricos,servicios-de-bienestar,productos-quimicos,residuos-no-peligrosos,residuos-peligrosos,botiquin,estacion-de-emergencia,trabajos-en-caliente,senalizacion-y-codigo-de-colores,andamios,trabajo-en-altura,orden-y-limpieza,herramientas-manuales,escaleras-portatiles,gruas,desate-y-sostenimiento,ventilacion-labores-subterraneas,medicion-de-gases-y-estaciones-de-monitoreo,sistema-de-izaje-piques-y-winches,jaulas-y-baldes-de-izaje,polvorines-y-explosivos,chimeneas-y-labores-subterraneas,tolvas-y-echaderos,fajas-transportadoras,equipos-moviles-linea-amarilla,instalaciones-electricas-y-puesta-a-tierra,refugios-mineros-y-salvataje,depositos-de-relaves-y-geotecnia,herramientas-y-accesorios-de-izaje,tanques-de-almacenamiento,diques-de-contencion-y-area-de-tanques,lineas-tuberias-y-valvulas,sistemas-contra-incendio,extintores-portatiles-y-rodantes,clasificacion-de-areas-e-instalaciones-electricas,atmosferas-explosivas-y-deteccion-de-gases,espacios-confinados,bloqueo-y-etiquetado-loto,trasiego-carga-y-descarga,unidades-de-transporte-cisternas,surtidores-y-estaciones-de-servicio,plantas-envasadoras-de-glp,guardas-de-maquinas,prensas-y-maquinas-de-accionamiento,calderas-y-recipientes-a-presion,montacargas,almacenes-y-racks,sistemas-electricos,extintores-y-sistemas-contra-incendio,ergonomia-de-puestos-de-trabajo,agentes-fisicos-ruido-iluminacion-ventilacion,sustancias-quimicas-peligrosas,equipos-de-proteccion-personal,trabajos-en-altura-y-medios-de-acceso,lineas-de-produccion-orden-y-limpieza,comite-sst-y-verificacion-documentaria,residuos-de-salud,movilizacion-de-pacientes,evacuacion-de-la-institucion,proteccion-solar-escolar,puesto-con-pantalla,teletrabajo,plaguicidas,sol-en-el-campo,condiciones-del-regimen-agrario,chata-y-descarga,bodega-con-pescado,chk-amoladora,chk-taladro,chk-sierra-circular,chk-esmeril,chk-pulidora,chk-soldadora,chk-extension,chk-herr-electrica,chk-herramientas,chk-herr-manual,chk-carretilla,chk-caja,chk-eslinga,chk-estrobo,chk-grillete,chk-tecle,chk-grua-torre,chk-grua-movil,chk-camion-grua,chk-puente-grua,chk-arnes,chk-linea-vida,chk-retractil,chk-lavaojos,chk-camilla,chk-luz-emergencia,chk-alarma,chk-tablero,chk-montacargas,chk-compresora,chk-generador,chk-mezcladora,chk-vibradora,chk-tronzadora,chk-demoledor,chk-winche,chk-canastilla,chk-tripode,chk-plataforma,chk-gabinete,chk-ducha,chk-kit-antiderrame,chk-dea,chk-detector-humo,chk-compactacion,chk-cortadora,chk-motobomba,chk-hidrolavadora,chk-torre-iluminacion,chk-oxicorte,chk-detector-gases,chk-maquinaria,chk-camion,chk-camioneta,chk-cortadora-mesa,chk-transformador,chk-carrito-cilindros,chk-baul,chk-almacen-quimicos,chk-punto-agua,chk-herr-lote'.split(',');
if(typeof pdfjsA !== 'function') window.pdfjsA = function(){ return pdfjsP(); };
function ipwNrm(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^\s*(check ?list|inspeccion(es)?|inspecc?ion)\s+(de(l)?\s+|a\s+(la|los|las)\s+)?/, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function ipwPropias(){ return ((IPW.fmt || {}).propias || []).filter(function(x){ return x && /^mi-/.test(String(x.k || '')) && x.n && Array.isArray(x.b); }); }
function ipwCod(k){
  var o = IPW.fmt || {}, f = (o.insp || {})[k] || {}, g = (o.items || {}).inspeccion || {}, i = IPW_CODS.indexOf(String(k));
  if(f.cod) return { cod:f.cod, rev:f.rev || '00', fecha:f.fecha || '', fp:f.fp }; if(g.cod) return { cod:g.cod, rev:g.rev || '00', fecha:g.fecha || '' };
  if(i < 0) ipwPropias().forEach(function(x, j){ if(x.k === k) i = 200 + j; });
  return { cod:'SST-INS-' + ('00' + (i < 0 ? 100 : i + (i >= 99 && i < 200 ? 2 : 1))).slice(-3), rev:('0' + (1 + (parseInt(f.rev, 10) || 0))).slice(-2) };
}
function ipwPuntos(x){ return (x.b || []).reduce(function(n, b){ return n + ((b && b[1]) || []).length; }, 0); }
/* qué formato lleva una inspección del programa: el de la empresa enlazado, uno de OBRASST elegido, o el que se llama igual */
function ipwFormato(n){
  var k = ipwNrm(n), r = null, P = ipwPropias(), e = ((IPW.fmt || {}).enl || {})[k];
  P.forEach(function(x){ if((x.pn || []).some(function(y){ return ipwNrm(y) === k; })) r = x; }); if(!r && !e) r = P.filter(function(x){ return ipwNrm(x.n) === k; })[0];
  if(r) return { k:r.k, n:r.n, propio:true, x:r };
  var c = IPW.cat.filter(function(x){ return e ? x.k === e : ipwNrm(x.n) === k; })[0]; return c ? { k:c.k, n:c.n } : (e ? _ipwEqtK(e) : ipwDeEquipo(k));
}
/* el equipo que nombra: cada palabra de su tipo empieza alguna del texto (extintor → extintores) */
function _ipwEqtK(c){ var q = IPW_EQT.filter(function(x){ return x[1] === c; })[0]; return q ? { k:q[1], n:q[2], det:true } : null; }
function ipwDeEquipo(k){
  var W = k.split(' '), r = null; if(/\bherramientas?\b/.test(k)) return /izaje/.test(k) ? null : _ipwEqtK('chk-herramientas');
  IPW_EQT.forEach(function(x){ if(!r && x[0].charAt(0) !== '*' && ipwNrm(x[0]).split(' ').filter(function(w){ return w.length > 2; }).every(function(w){ return W.some(function(z){ return z.indexOf(w) === 0 && z.length - w.length < 4; }); })) r = { k:x[1], n:x[2], det:true }; }); return r;
}
/* 28/12/2026 · los tipos de equipo del padrón que le tocan a una inspección (la misma cuenta que inspTipoDe en la app) */
function ipwTiposDe(n){
  var k = ipwNrm(n), F = ipwFormato(n), L = IPW_EQT.filter(function(t){ return t[0].charAt(0) !== '*'; }), por = function(re){ return L.filter(function(t){ return re.test(t[1]); }).map(function(t){ return t[0]; }); };
  if(((IPW.fmt || {}).enl || {})[k] === 'ninguno') return []; if(F && F.propio && (F.x.eqt || []).length) return F.x.eqt.slice(0, 40);
  if(/\bherramientas?\b/.test(k)) return /izaje/.test(k) ? [] : (/electric|poder/.test(k) && !/manual/.test(k) ? IPW_HE : (/manual/.test(k) && !/electric|poder/.test(k) ? IPW_HM : IPW_HE.concat(IPW_HM)));
  var W = k.split(' '), r = null; IPW_TIPOS().forEach(function(t){ if(!r && !/^Otr/.test(t) && ipwNrm(t).split(' ').filter(function(w){ return w.length > 2; }).every(function(w){ return W.some(function(z){ return z.indexOf(w) === 0 && z.length - w.length < 4; }); })) r = t; });
  if(!r && F && !F.propio){ var q = L.filter(function(t){ return t[1] === F.k; }); if(q.length) return q.map(function(t){ return t[0]; }); } return r ? [r] : [];
}
var IPW_HM = ['Martillo', 'Comba', 'Llave', 'Alicate', 'Destornillador', 'Cincel', 'Serrucho', 'Barreta', 'Pala', 'Cizalla', 'Arco de sierra', 'Pico', 'Nivel', 'Otra herramienta manual'], IPW_HE = ['Amoladora', 'Taladro', 'Rotomartillo', 'Sierra circular', 'Esmeril', 'Pulidora', 'Tronzadora', 'Martillo demoledor', 'Atornillador', 'Sierra caladora', 'Lijadora', 'Otra herramienta eléctrica'];
/* todos los tipos: los de los check list y los que ya hay en el padrón de la obra */
function IPW_TIPOS(){ var v = {}, o = []; IPW_EQT.map(function(t){ return t[0]; }).concat((IPW.eqs || []).map(function(x){ return x.tipo; })).forEach(function(t){ if(t && t.charAt(0) !== '*' && !v[t]){ v[t] = 1; o.push(t); } }); return o; }
function ipwFr(x){ var t = String(x.ubicacion || ''), i = t.indexOf(' · '); return (i < 0 ? t : t.slice(0, i)).trim(); }
/* los equipos que hoy cuentan: ni de baja, ni fuera de servicio, ni guardados o desarmados */
function ipwEqsDe(it){ var al = it.al || {}, T = ipwTiposDe(it.n); if(al.u) return []; return (IPW.eqs || []).filter(function(x){ return T.indexOf(x.tipo) > -1 && x.estado !== 'baja' && x.estado !== 'fuera' && !(x.parada && x.parada.e && x.parada.e !== 'hoy') && (!al.f || nrm(ipwFr(x)) === nrm(al.f)); }); }
function ipwAv(it, m){ var V = (IPW.av || {})[it.id]; return V ? (V[m] || null) : null; }
/* el paso «Formatos» del programa: con cuál se hace cada una y con qué se cumple */
function ipwPaso(c){
  if(!c || !PGF) return; _ipwCss(); var yo = PGF; IPW.anio = String(yo.anio);
  return ipwTraer().then(function(){ if(c.isConnected && PGF === yo) ipwPasoPinta(c); }, function(){ if(c.isConnected) c.innerHTML = '<div class="vacio">No se pudo cargar. Revisa tu conexión.</div>'; });
}
function ipwPasoPinta(c){
  var d = PGF.d, L = d.items.filter(function(x){ return !x.ref && gesTxt(x.n); }), P = ipwPropias(); if(!L.length){ c.innerHTML = '<div class="vacio"><b>Primero pon tus inspecciones</b>En el paso «Actividades»: escríbelas, elígelas de la lista o sube tu programa.</div>'; return; }
  var SU = ipwSueltos(), NL = L.map(function(x){ return x.n; });
  c.innerHTML = ipwViejosHtml() + ipwSueltosHtml(SU, NL) + '<div class="ges-bts" style="margin:0 0 14px"><button type="button" class="bt sec" id="ipw-vr">⬆ Subir mis formatos</button></div><div class="aviso" style="margin:0 0 14px"><b>Con esto se hace cada inspección en la app.</b> Elige el formato de OBRASST o el de tu empresa. Al terminar de inspeccionar todos sus equipos, sale sola como ejecutada en el programa, en tu formato o en el nuestro.</div><ul class="ipw-l ipw-pf">' + L.map(function(x, i){
    var F = ipwFormato(x.n), k = ipwNrm(x.n), enl = ((IPW.fmt || {}).enl || {})[k], al = x.al || {}, T = ipwTiposDe(x.n), E0 = (IPW.eqs || []).length ? ipwEqsDe({ n:x.n, al:{} }) : [], G = {}, fr = []; E0.forEach(function(e){ var f = ipwFr(e); if(!f) return; var q = nrm(f); if(!G[q]){ G[q] = { f:f, n:0 }; fr.push(G[q]); } G[q].n++; }); if(al.f && !G[nrm(al.f)]) fr.push({ f:al.f, n:0 });
    var cd = F ? ipwCod(F.k) : null, sel = F && F.propio ? 'p:' + F.k : (F ? 'o:' + F.k : 'o:');
    var op = '<optgroup label="Formato de OBRASST"><option value="' + (F && !F.propio ? 'o:' + esc(F.k) : 'auto') + '"' + (F && !F.propio ? ' selected' : '') + '>' + (F && !F.propio ? esc(F.n + ' · ' + cd.cod) : 'El de OBRASST que le toca') + '</option><option value="o:"' + (sel === 'o:' ? ' selected' : '') + '>Antes y Después, con sus fotos</option><option value="otro">Otro de OBRASST…</option></optgroup><optgroup label="Formato de tu empresa">' + P.map(function(y){ return '<option value="p:' + esc(y.k) + '"' + (sel === 'p:' + y.k ? ' selected' : '') + '>' + esc(y.n + ' · ' + ipwCod(y.k).cod) + '</option>'; }).join('') + '<option value="sube">⬆ Subir el mío (Excel, Word, PDF o foto)…</option></optgroup>';
    var n1 = T.length === 1 ? T[0].toLowerCase() : 'equipos', cu = T.length ? '<div class="campo"><label for="pf-c' + i + '">Sale ejecutada cuando se inspeccionan</label><select id="pf-c' + i + '" data-pc="' + i + '"><option value="">Todos los registrados' + (E0.length ? ' (' + E0.length + ')' : '') + '</option>' + fr.map(function(g){ return '<option value="f:' + esc(g.f) + '"' + (nrm(al.f || '') === nrm(g.f) ? ' selected' : '') + '>Solo los de ' + esc(g.f) + ' (' + g.n + ')</option>'; }).join('') + '<option value="u"' + (al.u ? ' selected' : '') + '>Con una inspección basta</option></select>' + (E0.length ? '' : '<small class="tenue">Todavía no hay ' + (T.length === 1 ? esc(n1) + ' registrado' : 'equipos registrados') + ' en «Equipos con QR»: mientras tanto se cumple con una.</small>') + '</div>' : '<p class="sub" style="margin:0">No va equipo por equipo: se cumple con una inspección en el mes.</p>';
    return '<li><div><b>' + esc(x.n) + '</b><small>' + esc([GES_FREQ[x.fr] ? GES_FREQ[x.fr].charAt(0).toUpperCase() + GES_FREQ[x.fr].slice(1) : '', x.resp].filter(Boolean).join(' · ')) + '</small></div><div class="campo"><label for="pf-f' + i + '">Se hace con ' + (F && F.propio ? '<span class="pill ok">Tu formato</span>' : '<span class="pill gris">OBRASST</span>') + '</label><select id="pf-f' + i + '" data-pf="' + i + '">' + op + '</select></div><div>' + cu + '</div></li>'; }).join('') + '</ul>';
  ipwSueltosOn(c, SU, function(){ if(c.isConnected) ipwPasoPinta(c); });
  var ir1 = function(fn){ var a0 = PGF.anio, va = function(){ cerrarHoja(); fn(function(){ progAbrir('insp', a0, { paso:'fmt' }); }); }; if(PGF.sucio) _pgfGuardar(true).then(function(ok){ if(ok) va(); else ipwPasoPinta(c); }); else va(); }; if(c.querySelector('[data-relee]')) c.querySelector('[data-relee]').onclick = function(){ var b = this, a0 = PGF.anio, va = function(){ ipwRelee(b, function(){ progAbrir('insp', a0, { paso:'fmt' }); }); }; if(PGF.sucio) _pgfGuardar(true).then(function(ok){ if(ok) va(); }); else va(); }; c.querySelector('#ipw-vr').onclick = function(){ ir1(function(vu){ ipwSubir('', null, { listo:vu }); }); };
  [].forEach.call(c.querySelectorAll('[data-sv]'), function(b){ b.onclick = function(ev){ ev.preventDefault(); var y = SU[+b.getAttribute('data-sv')]; ir1(function(vu){ ipwCorrige(y, vu); }); }; });
  c.onchange = function(ev){
    if(ev.target.hasAttribute('data-su')) return; var s = ev.target, i = s.getAttribute('data-pc'); if(i != null){ var it = L[+i], a = progAl(it.al || {}); delete a.f; delete a.u; if(s.value === 'u') a.u = 1; else if(s.value.indexOf('f:') === 0) a.f = s.value.slice(2); it.al = a; _pgfCambio(); return; }
    i = s.getAttribute('data-pf'); if(i == null) return; var x = L[+i], v = s.value;
    if(v === 'otro'){ s.outerHTML = '<select id="' + s.id + '" data-pf="' + i + '"><option value="auto">Elige…</option>' + IPW.cat.map(function(q){ return '<option value="o:' + esc(q.k) + '">' + esc(q.n + ' · ' + ipwCod(q.k).cod) + '</option>'; }).join('') + '</select>'; try{ $('pf-f' + i).focus(); }catch(_f){} return; }
    if(v === 'sube'){ var va = function(){ var a0 = PGF.anio; cerrarHoja(); ipwSubir(x.n, null, { listo:function(){ progAbrir('insp', a0, { paso:'fmt' }); } }); }; if(PGF.sucio) _pgfGuardar(true).then(function(ok){ if(ok) va(); else ipwPasoPinta(c); }); else va(); return; }
    s.disabled = true; ipwUsa(x.n, v === 'auto' ? 'auto' : (v.charAt(0) === 'p' ? v.slice(2) : 'ob'), v.slice(2)).then(function(){ toast('Listo: la app ya usa ese formato en «' + x.n + '».'); if(c.isConnected) ipwPasoPinta(c); }, function(){ s.disabled = false; toast('No se pudo guardar. Revisa tu conexión.'); });
  };
}
/* los que se subieron y no son de ninguna inspección: con su propuesta puesta, se asignan de un toque */
function ipwSueltosHtml(SU, NL){ if(!SU.length) return ''; return '<div class="ipw-su"><b>' + (SU.length === 1 ? 'Un formato tuyo todavía no es de ninguna inspección' : SU.length + ' formatos tuyos todavía no son de ninguna inspección') + '</b><p>Mira a cuál va cada uno y asígnalos.</p>' + SU.map(function(x, i){ var q = ipwPara([x.n, x.archivo], NL.map(function(n){ return { n:n }; }))[0] || ''; return '<label><span>' + esc(x.n) + '<small>' + esc(ipwCod(x.k).cod) + (x.cal && x.cal.url ? ' · <button type="button" class="bt-link" data-sv="' + i + '">Ver sus casillas</button>' : '') + '</small></span><select data-su="' + i + '"><option value="">No va en el programa</option>' + NL.map(function(n){ return '<option' + (n === q ? ' selected' : '') + ' value="' + esc(n) + '">' + esc(n) + '</option>'; }).join('') + '</select></label>'; }).join('') + '<button type="button" class="bt" id="ipw-asig">Asignar</button></div>'; }
function ipwSueltosOn(c, SU, al){ var b = c.querySelector('#ipw-asig'); if(!b) return; b.onclick = function(){ var V = [].map.call(c.querySelectorAll('[data-su]'), function(s){ return s.value; }), n = 0; b.disabled = true; b.textContent = 'Guardando…'; ipwCambia(function(o){ n = 0; o.enl = o.enl || {}; V.forEach(function(v, i){ var y = (o.propias || []).filter(function(z){ return z && z.k === SU[i].k; })[0]; if(!y) return; if(!v){ y.sp = 1; y.t = Date.now(); return; } delete y.sp; delete o.enl[ipwNrm(v)]; ipwPn(y, (y.pn || []).filter(function(z){ return ipwNrm(z) !== ipwNrm(v); }).concat(v)); n++; }); }).then(function(){ toast(n === 1 ? 'Asignado: la app ya lo usa.' : n + ' asignados: la app ya los usa.'); al(); }, function(){ b.disabled = false; b.textContent = 'Asignar'; toast('No se pudo guardar. Revisa tu conexión.'); }); }; }
/* qué formato usa una inspección: v = el propio (su clave), 'ob' (el de OBRASST «q»; vacío: observaciones con foto) o 'auto' */
function ipwUsa(n, v, q){
  var k = ipwNrm(n), igual = IPW.cat.filter(function(x){ return ipwNrm(x.n) === k; })[0];
  return ipwCambia(function(o){ o.enl = o.enl || {}; delete o.enl[k]; (o.propias || []).forEach(function(x){ if(x) ipwPn(x, (x.pn || []).filter(function(y){ return ipwNrm(y) !== k; }).concat(x.k === v ? [n] : [])); });
    /* hay uno de la empresa que se llama igual y se eligió el de OBRASST: se anota, o volvería a ganar el suyo */
    if((v === 'ob' || v === 'auto') && (o.propias || []).some(function(x){ return x && ipwNrm(x.n) === k; })){ var s0 = igual || ipwDeEquipo(k); o.enl[k] = (v === 'ob' && q) || (v === 'auto' && s0 ? s0.k : 'ninguno'); return; }
    if(v === 'ob'){ var sol = ipwDeEquipo(k); if(q && !(igual && igual.k === q) && !(!igual && sol && sol.k === q)) o.enl[k] = q; else if(!q && (igual || sol)) o.enl[k] = 'ninguno'; } });
}
/* 29/12/2026 · Marcelo: «no me sale la opción de que sea parte del programa… quiero que sí o sí los considere». En diciembre ya se arma el del año que viene: para enlazar un formato
   valen las inspecciones del programa de este año y del siguiente (antes solo se miraba el de este, y la lista salía vacía) */
function ipwTodas(){ var v = {}, o = []; (IPW.T || []).concat(ipwItems()).forEach(function(x){ var k = ipwNrm(x.n); if(k && !v[k]){ v[k] = 1; o.push(x); } }); return o; }
/* a qué inspecciones del programa se parece un formato, por su nombre o el de su archivo («Insp. EE» → estaciones de emergencia) */
var IPW_SIN = [[/\be ?e\b/g, 'estacion emergencia'], [/\bs ?s ?(b ?b|h ?h)\b|\bbanos?\b/g, 'servicio bienestar'], [/\be ?p ?c\b/g, 'proteccion colectiva'], [/\bo ?y ?l\b|\b5 ?s\b/g, 'orden limpieza'], [/\bequipos? de proteccion (personal|individual)\b/g, 'epp'], [/\btableros?( electricos?)?\b/g, 'instalacion electrica'], [/\bandamios?\b/g, 'andamio altura'], [/\b(amoladora|taladro|esmeril|sierra|rotomartillo)s?\b/g, 'herramienta poder'], [/\b(eslinga|estrobo|grillete|grua|tecle)s?\b/g, 'izaje maniobra'], [/\b(excavadora|retroexcavadora|cargador|volquete|rodillo|minicargador)e?s?\b/g, 'maquinaria pesada'], [/\b(oxicorte|soldadura|corte y soldadura)\b/g, 'trabajo caliente'], [/\bzanjas?\b/g, 'excavacion'], [/\bbarandas?\b/g, 'proteccion colectiva']];
function _ipwPal(n){ n = ' ' + ipwNrm(String(n || '').replace(/^\s*insp(ecc?)?\b\.?/i, '')) + ' '; IPW_SIN.forEach(function(q){ n = n.replace(q[0], q[1]); }); var v = {}; return n.split(' ').filter(function(w){ return w.length > 2 && !/^(del?|las?|los|el|en|al|para|con|por|tipo|general(es)?|etc|insp|inspecc?ion(es)?|check|list|lista|verificacion|formato|registro|control|mensual|semanal|diari[oa]|trimestral|pre|uso|primeros|auxilios|equipos?|basicos?|especificos?|estado|area|areas|rev|obra|personal|trabajos?)$/.test(w); }).map(function(w){ return w.length > 5 ? w.replace(/(ciones|cion|es|as|os|s|a|o)$/, '') : w.replace(/s$/, ''); }).filter(function(w){ if(v[w]) return false; v[w] = 1; return true; }); }
function ipwPara(noms, L){ var mj = null, mv = 0; (L || ipwTodas()).forEach(function(x){ var b = _ipwPal(x.n); if(!b.length) return; noms.forEach(function(n){ if(!n) return; if(ipwNrm(n) === ipwNrm(x.n)){ mj = x.n; mv = 9; return; } var a = _ipwPal(n); if(!a.length) return; var co = b.filter(function(w){ return a.some(function(z){ return z === w || (w.length > 4 && z.length > 4 && (z.indexOf(w) === 0 || w.indexOf(z) === 0)); }); }).length, v = co / Math.min(a.length, b.length) + co / Math.max(a.length, b.length) * .3; if(co && co / Math.min(a.length, b.length) >= .6 && v > mv){ mv = v; mj = x.n; } }); }); return mj ? [mj] : []; }
/* tus formatos que todavía no son de ninguna inspección del programa */
function ipwSueltos(){ var T = ipwTodas().map(function(x){ return ipwNrm(x.n); }); return !T.length ? [] : ipwPropias().filter(function(x){ return !(x.pn || []).some(function(n){ return T.indexOf(ipwNrm(n)) > -1; }) && T.indexOf(ipwNrm(x.n)) < 0 && !x.sp; }); }
/* la lista para marcar: un formato puede servir para varias inspecciones */
function ipwParaHtml(pn){ var T = ipwTodas(), on = function(n){ return (pn || []).some(function(y){ return ipwNrm(y) === ipwNrm(n); }); }; return '<div class="campo ipw-pa"><label>Es para estas inspecciones de tu programa</label><div id="ipr-p" class="ipw-ps" role="group" aria-label="Inspecciones del programa">' + (T.length ? T.map(function(i){ return '<button type="button" data-pp="' + esc(i.n) + '" aria-pressed="' + on(i.n) + '">' + esc(i.n) + '</button>'; }).join('') : '<small class="ges-ay">Todavía no hay programa de inspecciones: súbelo en «Programas del año» y vuelve a elegir.</small>') + '</div><small class="ges-ay" id="ipr-pt"></small></div>'; }
function ipwParaV(){ var c = $('ipr-p'); return c ? [].map.call(c.querySelectorAll('[aria-pressed="true"]'), function(b){ return b.getAttribute('data-pp'); }) : []; }
function ipwParaOn(al){ var c = $('ipr-p'); if(!c) return; var t = function(){ var e = $('ipr-pt'), V = ipwParaV(); if(e) e.textContent = V.length ? (V.length === 1 ? 'Toca otras si este formato también sirve para ellas.' : 'Sirve para ' + V.length + ' inspecciones.') : 'Sin marcar ninguna, solo se usa en las no programadas.'; }; c.onclick = function(ev){ var b = ev.target.closest('[data-pp]'); if(!b) return; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); t(); if(al) al(); }; t(); }
function ipwItems(){ return ((IPW.p || {}).items || []).filter(function(x){ return x && !x.ref && String(x.n || '').trim(); }); }
function ipwTraer(fresco){
  var o = (YO.obra || {}).id;
  return Promise.all([progTraer(fresco), estadoLeerP('formatos').catch(function(){ return null; }), gesCat().catch(function(){ return {}; }),
    /* 28/12/2026 · los equipos del padrón y cuántos van de cada inspección */
    traer('sst_equipo_qr', '&select=id,codigo,tipo,ubicacion,estado,parada&order=codigo.asc', 3000).catch(function(){ return []; }), sbRpc('sst_prog_insp', { p:{ emp:o, anio:+(IPW.anio || String(hoyISO()).slice(0, 4)) } }).then(function(j){ return (j && j.ok && j.items) || null; }, function(){ return null; })]).then(function(R){
    IPW.eqs = R[3] || []; IPW.av = R[4];
    IPW.obra = o; var f = progDe(R[0], 'insp', IPW.anio || String(hoyISO()).slice(0, 4)); IPW.p = f ? f.d : null; var A0 = String(hoyISO()).slice(0, 4), PT = R[0].filter(function(q){ return q.d.tipo === 'insp' && String(q.d.anio) >= A0; }); if(!PT.length) PT = R[0].filter(function(q){ return q.d.tipo === 'insp'; }).slice(0, 1); PT.sort(function(a, b){ return String(a.d.anio) < String(b.d.anio) ? -1 : 1; }); IPW.T = PT.reduce(function(a, q){ return a.concat((q.d.items || []).filter(function(x){ return x && !x.ref && String(x.n || '').trim(); })); }, []); IPW.fmt = (R[1] && R[1].valor && typeof R[1].valor === 'object') ? R[1].valor : { items:{} }; if(!IPW.fmt.items) IPW.fmt.items = {}; IPW.cat = _inspFormatos(R[2]); return IPW; });
}
/* «t»: cuándo cambió; con eso el celular sabe cuál es el último */
function ipwPn(x, pn){ if(JSON.stringify(x.pn || []) !== JSON.stringify(pn)){ x.pn = pn; x.t = Date.now(); } }
/* cada cambio se hace sobre lo que hay en el servidor en ese momento */
function ipwCambia(fn){ return estadoLeerP('formatos').then(function(r){ var v = (r && r.valor && typeof r.valor === 'object') ? r.valor : { items:{} }; if(!v.items) v.items = {}; fn(v); IPW.fmt = v; return estadoEscribirP('formatos', v); }); }
/* la clase de una fila: la que dice su ficha; las de antes, por su resumen y por el programa */
function ipwClase(f){
  var c = (f.ficha || {}).cl; if(c) return c === 'prog' ? 'prog' : 'no'; if(/Tipo:\s*No planeada/i.test(String(f.observacion || ''))) return 'no';
  var k = ipwNrm(f.tipo), y = String(f.fecha || '').slice(0, 4), m = +String(f.fecha || '').slice(5, 7) - 1; return IPW.p && String(IPW.p.anio) === y && ipwItems().some(function(x){ return +x.m[m] >= 1 && ipwNrm(x.n) === k; }) ? 'prog' : 'no';
}
function ipwDe(it, ym){ var k = ipwNrm(it.n); return (INSW.filas || []).filter(function(f){ return String(f.fecha || '').slice(0, 7) === ym && (INSW.alc !== 'todas' || f.empresa === (YO.obra || {}).id) && ipwClase(f) === 'prog' && ((f.ficha || {}).prog === it.id || ipwNrm((f.ficha || {}).pn || f.tipo) === k); }); }

/* ══ las programadas del mes ══ */
function ipwProgramadas(caja){
  _ipwCss(); IPW.caja = caja; var n = ++IPW.n; if(!IPW.mes) IPW.mes = MES; IPW.anio = IPW.mes.slice(0, 4); if(!IPW.p || IPW.obra !== (YO.obra || {}).id) caja.innerHTML = '<div class="tarj"><div class="tarj-cuerpo"><div class="vacio">Cargando el programa…</div></div></div>';
  return ipwTraer(true).then(function(){ if(n === IPW.n && caja.isConnected) ipwPinta(); }, function(e){ if(caja.isConnected) fallo(caja, e); });
}
function ipwMueve(d){ var a = +IPW.mes.slice(0, 4), m = +IPW.mes.slice(5, 7) - 1 + d, x = new Date(a, m, 1); IPW.mes = x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2); ipwProgramadas(IPW.caja); }
function ipwPinta(){
  var c = IPW.caja, ym = IPW.mes, m = +ym.slice(5, 7) - 1, T = ipwItems(), L = T.filter(function(x){ return +x.m[m] >= 1; }).map(function(x){ var H = ipwDe(x, ym), v = ipwAv(x, m); return { x:x, H:H, v:v, F:ipwFormato(x.n), ok:+x.m[m] === 2 || (v ? !!v.ok : H.length > 0) }; }), ok = L.filter(function(x){ return x.ok; }).length;
  var paso = ym < MES, h = '<div class="tarj"><div class="tarj-cab"><div><h2>Inspecciones programadas</h2><p class="sub">Salen de tu programa anual. Se hacen en la app con su formato y aquí ves el PDF.</p></div><span class="ges-bts"><button type="button" class="bt sec chico" data-ipm="-1" aria-label="Mes anterior">‹</button><b class="ipw-mes">' + esc(DC_MESES[m] + ' ' + ym.slice(0, 4)) + '</b><button type="button" class="bt sec chico" data-ipm="1" aria-label="Mes siguiente">›</button></span></div><div class="tarj-cuerpo">';
  if(!T.length) h += '<div class="vacio"><b>Todavía no hay programa de inspecciones ' + esc(ym.slice(0, 4)) + '</b>Dice qué se inspecciona cada mes. Sube el tuyo en Excel, Word o PDF, o ármalo eligiendo de una lista.<div class="acciones" style="justify-content:center;margin-top:12px"><button type="button" class="bt" id="ipw-subep">⬆ Subir el mío</button><button type="button" class="bt sec" id="ipw-arma">Armarlo aquí</button></div></div>';
  else if(!L.length) h += '<div class="vacio"><b>Nada programado para este mes</b>El programa tiene ' + T.length + ' inspecciones en otros meses.</div>';
  else h += '<div class="ipw-av"><b style="font-size:16px">' + (ok === L.length ? '¡Mes cumplido!' : (ym === MES ? 'Este mes tocan ' : 'Tocaban ') + L.length + (L.length === 1 ? ' inspección' : ' inspecciones')) + '</b><br>' + ok + ' de ' + L.length + ' hechas · ' + Math.round(100 * ok / L.length) + ' % <i><u style="width:' + Math.round(100 * ok / L.length) + '%"></u></i></div><ul class="ipw-l">' + L.map(function(o, i){
      var F = o.F, cd = F ? ipwCod(F.k) : null, hec = function(f){ var q = f.ficha || {}, no = q.lib === false; return '<div class="ipw-h"><span class="pill ' + (no ? 'ojo' : 'ok') + '">' + (no ? 'Falta firma' : 'Hecha') + '</span><span>' + esc(fechaCorta(f.fecha)) + (f.inspector ? ' · ' + esc(f.inspector) : '') + '</span><span class="ipw-hb">' + (q.pdf ? ipwDos('data-ipp', f.id) : '') + '<button type="button" class="bt sec chico" data-ipv="' + esc(f.id) + '">' + (q.pdf ? 'Datos' : 'Ver') + '</button></span></div>'; };
      return '<li><div><b>' + esc(o.x.n) + '</b><small>' + esc([GES_FREQ[o.x.fr] ? GES_FREQ[o.x.fr].charAt(0).toUpperCase() + GES_FREQ[o.x.fr].slice(1) : '', o.x.resp, (o.x.fo || 2) + ' fotos'].filter(Boolean).join(' · ')) + '</small></div>' +
        '<button type="button" class="ipw-f" data-ipf="' + i + '" title="Cambiar el formato"><span class="pill ' + (F && F.propio ? 'ok">Tu formato' : 'gris">OBRASST') + '</span><span>' + esc(cd ? cd.cod + ' · v' + cd.rev : 'Antes y Después') + '</span><small>Cambiar</small></button><div>' +
        (o.v && o.v.t ? '<div class="ipw-v"><span class="pill ' + (o.ok ? 'ok' : (paso ? 'mal' : (o.v.h ? 'ojo' : 'gris'))) + '">' + (o.ok ? 'Ejecutada' : 'Van ' + (o.v.h || 0) + ' de ' + o.v.t) + '</span><i><u style="width:' + Math.round(100 * (o.v.h || 0) / o.v.t) + '%"></u></i></div>' + ((o.v.fr || []).length > 1 || (!o.ok && (o.v.fal || []).length) ? '<small class="tenue">' + ((o.v.fr || []).length > 1 ? o.v.fr.map(function(g){ return (g.h >= g.t ? '✓ ' : '') + esc(g.f || 'Sin frente') + ' ' + g.h + '/' + g.t; }).join(' · ') : '') + (!o.ok && (o.v.fal || []).length ? ((o.v.fr || []).length > 1 ? '<br>' : '') + 'Falta ' + esc(o.v.fal.slice(0, 5).join(', ')) + (o.v.fal.length > 5 ? ' y ' + (o.v.fal.length - 5) + ' más' : '') : '') + '</small>' : '') : '') + (o.H.length ? hec(o.H[0]) + (o.H.length > 1 ? '<details><summary>' + (o.H.length - 1) + ' más este mes</summary>' + o.H.slice(1, 32).map(hec).join('') + '</details>' : '')
          : (o.v && o.v.t && !o.ok ? '' : o.ok ? '<span class="pill ok">Hecha</span> <small class="tenue">marcada en el programa</small>' : '<span class="pill ' + (paso ? 'mal' : 'gris') + '">' + (paso ? 'No se hizo' : 'Falta') + '</span>')) + (!o.ok && ym === MES ? ' <button type="button" class="bt chico ipw-ha" data-iph="' + esc(o.x.id) + '">' + (o.v && o.v.h ? 'Seguir' : 'Hacer') + ' en la app ›</button>' : '') + '</div></li>'; }).join('') + '</ul>';
  /* 27/12/2026 · lo que quedó de los dos meses anteriores y lo que se dijo que no corresponde (con su motivo) */
  var an = ym === MES ? T.filter(function(x){ if(+x.m[m] >= 1 || (x.nc && x.nc[m])) return false; for(var j = m - 1; j >= 0 && j >= m - 2; j--) if(+x.m[j] >= 1){ x._u = j; if(+x.m[j] === 2) return false; for(var z = j; z <= m; z++){ var v9 = ipwAv(x, z); if(v9 ? v9.ok : ipwDe(x, ym.slice(0, 5) + ('0' + (z + 1)).slice(-2)).length) return false; } return true; } return false; }) : [], nc = T.filter(function(x){ return x.nc && x.nc[m] && !+x.m[m]; });
  if(an.length) h += '<h3 class="ipw-tt">Quedaron pendientes</h3><ul class="ipw-l">' + an.map(function(x){ return '<li><div><b>' + esc(x.n) + '</b><small>Tocaba en ' + esc(String(DC_MESES[x._u]).toLowerCase()) + '</small></div><span></span><div><span class="pill mal">Falta</span></div></li>'; }).join('') + '</ul>';
  if(nc.length) h += '<details style="margin-top:12px"><summary>No corresponden este mes · ' + nc.length + '</summary><ul class="ges-l">' + nc.map(function(x){ var c = x.nc[m] || {}; return '<li><div><b>' + esc(x.n) + '</b><small>' + esc([c.m, c.q, c.f ? fechaCorta(c.f) : ''].filter(Boolean).join(' · ')) + '</small></div></li>'; }).join('') + '</ul></details>';
  if(T.length) h += '<div class="ges-bts" style="margin-top:14px"><button type="button" class="bt sec chico" id="ipw-prog">✎ Cambiar el programa</button><button type="button" class="bt sec chico" id="ipw-fmts">📄 Formato de cada una</button><button type="button" class="bt sec chico" id="ipw-sube">⬆ Subir mi formato</button><button type="button" class="bt sec chico" id="ipw-mis">📂 Mis formatos de inspección (' + ipwPropias().length + ')</button><button type="button" class="bt sec chico" id="ipw-nube">☁ Guardar en mi OneDrive o Drive</button></div>';
  var SU1 = ipwSueltos(); if(T.length && SU1.length) h += '<div class="ipw-su" style="margin-top:14px"><b>' + (SU1.length === 1 ? 'Un formato tuyo todavía no es de ninguna inspección' : SU1.length + ' formatos tuyos todavía no son de ninguna inspección') + '</b><p>' + esc(SU1.slice(0, 4).map(function(x){ return x.n; }).join(', ')) + (SU1.length > 4 ? '…' : '') + '</p><button type="button" class="bt chico" id="ipw-susi">Asignarlos</button></div>';
  if(ipwViejos().length) h += '<div style="margin-top:14px">' + ipwViejosHtml() + '</div>';
  c.innerHTML = h + '</div></div>'; if(c.querySelector('[data-relee]')) c.querySelector('[data-relee]').onclick = function(){ ipwRelee(this); }; if($('ipw-susi')) $('ipw-susi').onclick = function(){ progAbrir('insp', ym.slice(0, 4), { paso:'fmt' }); }; var on = function(id, f){ if($(id)) $(id).onclick = f; }, cada = function(s, f){ Array.prototype.forEach.call(c.querySelectorAll('[' + s + ']'), function(b){ b.onclick = function(){ f(b.getAttribute(s), b); }; }); }, fila = function(id){ return (INSW.filas || []).filter(function(f){ return String(f.id) === id; })[0]; };
  cada('data-ipm', function(d){ ipwMueve(+d); }); cada('data-ipf', function(i){ ipwElegir(L[+i].x); }); cada('data-ipp', function(id, b){ ipwPdf(fila(id), b.hasAttribute('data-baja')); }); cada('data-iph', function(id){ if(YO.demo) return toast('Ejemplo: aquí se abre la app en esa inspección, con su formato.'); var a = $('bt-app'); window.open((a ? a.href : '../').split('#')[0] + '?ir=insp:' + encodeURIComponent(id) + ':' + YO.obra.id, '_blank', 'noopener'); }); cada('data-ipv', function(id){ gesIr('gesInspForm', fila(id)); });
  on('ipw-subep', function(){ psuIr('psuAbrir', 'insp', ym.slice(0, 4), null, { al:function(){ ipwProgramadas(IPW.caja); } }); }); on('ipw-arma', function(){ progAbrir('insp', ym.slice(0, 4)); }); on('ipw-prog', function(){ progAbrir('insp', ym.slice(0, 4)); }); on('ipw-fmts', function(){ progAbrir('insp', ym.slice(0, 4), { paso:'fmt' }); }); on('ipw-sube', function(){ ipwSubir(''); }); on('ipw-mis', ipwMios); on('ipw-nube', function(){ cargarNube().then(function(){ nubeHoja(); }, function(){ toast('No se pudo abrir. Revisa tu conexión.'); }); });
}
/* ══ 26/12/2026 · las clases, arriba: programadas · no programadas · diarias (y las de las subcontratas, si las hay) ══ */
function ipwChips(c, act, nx){
  _ipwCss(); if(!c) return; var hay = (IPW.subs || []).length && IPW.subsDe === (YO.obra || {}).id, L = [['prog', '📅 Programadas', ''], ['no', '⚡ No programadas', nx || ''], ['dia', '☀️ Diarias', '']].concat(hay ? [['subs', '🤝 Subcontratas', '']] : []);
  c.innerHTML = '<div class="insw-cl" role="tablist" aria-label="Clase de inspección">' + L.map(function(t){ var on = act === t[0]; return '<button type="button" role="tab" data-icl="' + t[0] + '" aria-selected="' + on + '" class="' + (on ? 'on' : '') + '">' + t[1] + (t[2] ? ' · ' + t[2] : '') + '</button>'; }).join('') + '</div><p class="sub" style="margin:-4px 0 14px">' + { prog:'Las de tu programa del año, con lo que toca cada mes.', no:'Las que salen de un recorrido, una observación o un estándar de la empresa. No cuentan en el programa.', dia:'El check list que hace el trabajador antes de usar cada equipo. Producción y SST lo firman; todos quedan guardados.', subs:'Las inspecciones de cada subcontrata, para verlas cuando las necesites.' }[act] + '</p>';
  Array.prototype.forEach.call(c.querySelectorAll('[data-icl]'), function(b){ b.onclick = function(){ var k = b.getAttribute('data-icl'); if(k === 'dia') return navegar('inspeq'); INSW.cl = k; INSW.clv = 1; INSW.fmt = INSW.fr = INSW.mes = ''; if(VISTA.actual !== 'insp'){ INSW.clPide = k; return navegar('insp'); } inswClases(); }; });
  if(IPW.subsDe !== (YO.obra || {}).id){ var o = IPW.subsDe = (YO.obra || {}).id; IPW.subs = []; sbRpc('sst_cad_sub_insps', { p:{ emp:o } }).then(function(j){ if(IPW.subsDe !== o) return; IPW.subs = (j && j.ok && j.subs) || []; if(IPW.subs.length && c.isConnected) ipwChips(c, act, nx); }, function(){}); }
}
var IPWS = { mes:'', j:null, q:'', ab:'', d:{}, caja:null };
function ipwSubs(caja){ IPWS.caja = caja; if(!IPWS.mes) IPWS.mes = MES; caja.innerHTML = '<div class="tarj"><div class="tarj-cuerpo"><div class="vacio">Cargando…</div></div></div>'; ipwSubsTrae(); }
function ipwSubsTrae(){ var m = IPWS.mes, o = (YO.obra || {}).id; sbRpc('sst_cad_sub_insps', { p:{ emp:o, mes:m } }).then(function(j){ if(IPWS.mes !== m || (YO.obra || {}).id !== o || !IPWS.caja.isConnected) return; IPWS.j = j && j.ok ? j : { subs:[] }; IPWS.d = {}; ipwSubsPinta(); }, function(e){ if(IPWS.caja.isConnected) fallo(IPWS.caja, e); }); }
function ipwSubsPinta(){
  var c = IPWS.caja, m = IPWS.mes, q = nrm(IPWS.q), S = (IPWS.j || {}).subs || [], va = function(n){ return !q || q.split(' ').every(function(p){ return nrm(n).indexOf(p.replace(/(es|s)$/, '')) > -1; }); };
  c.innerHTML = '<div class="tarj"><div class="tarj-cab"><div><h2>Inspecciones de las subcontratas</h2><p class="sub">Con su PDF: la inspección, sus firmas y su panel fotográfico.</p></div><span class="ges-bts"><input type="search" id="ips-q" placeholder="Buscar: extintores…" style="width:190px;margin:0" value="' + esc(IPWS.q) + '"><button type="button" class="bt sec chico" data-ism="-1" aria-label="Mes anterior">‹</button><b class="ipw-mes">' + esc(DC_MESES[+m.slice(5, 7) - 1] + ' ' + m.slice(0, 4)) + '</b><button type="button" class="bt sec chico" data-ism="1" aria-label="Mes siguiente"' + (m >= MES ? ' disabled' : '') + '>›</button></span></div><div class="tarj-cuerpo">' +
    (S.map(function(s, k){ var L = (s.insp || []).filter(function(x){ return va(x.n); }), P = s.prog || { n:0, h:0 }, D = s.dia || { n:0, firm:0 }, dd = IPWS.d[s.e]; if(q && !L.length) return '';
      return '<details class="ips"' + (IPWS.ab === s.e || q ? ' open' : '') + ' data-ise="' + esc(s.e) + '"><summary><b>' + esc(s.n) + '</b><span>' + (P.n ? P.h + ' de ' + P.n + ' programadas' : 'Sin programa este mes') + ' · ' + (s.ni || 0) + ((s.ni || 0) === 1 ? ' inspección' : ' inspecciones') + ' · ' + (D.n || 0) + ' check list diarios' + (D.n ? ' (' + (D.firm || 0) + ' firmados)' : '') + '</span>' + (P.n ? '<i><u style="width:' + Math.round(100 * P.h / P.n) + '%"></u></i>' : '') + '</summary>' +
        (!s.ve ? '<p class="sub">Esta subcontrata comparte solo sus cifras.</p>' : (L.length ? '<ul class="ges-l">' + L.map(function(x){ return '<li><div><b>' + esc(x.n) + '</b> <span class="pill ' + (x.lib ? 'ok' : 'ojo') + '">' + (x.lib ? 'Con sus firmas' : 'Falta firma') + '</span><small>' + esc([fechaCorta(x.f), x.por, x.cl === 'prog' ? 'Programada' : 'No programada', x.cod ? x.cod + ' v' + (x.rev || '01') : '', x.ab && +x.ab ? x.ab + ' por levantar' : ''].filter(Boolean).join(' · ')) + '</small></div>' + (x.pdf ? ipwDos('data-isp', k + '|' + x.id) : '') + '</li>'; }).join('') + '</ul>' : '<p class="sub">Ninguna este mes.</p>') +
          (D.n && !q ? (dd ? '<h3 class="ipw-tt">Check list diarios</h3><ul class="ges-l">' + dd.slice(0, 200).map(function(x){ return '<li><div><b>' + esc((x.cod || '') + ' ' + (x.tipo || '')) + '</b><small>' + esc([fechaCorta(x.f) + ' ' + (x.h || ''), x.por, (1 + (x.p ? 1 : 0) + (x.s ? 1 : 0)) + ' de 3 firmas'].filter(Boolean).join(' · ')) + '</small></div><button type="button" class="bt sec chico" data-isd="' + esc(s.e + '|' + x.id) + '">Ver</button></li>'; }).join('') + '</ul>' : '<button type="button" class="bt sec chico" data-isv="' + esc(s.e) + '">☀️ Ver sus check list diarios</button>') : '')) + '</details>'; }).join('') || '<div class="vacio">' + (q ? 'Nada con eso este mes.' : 'Todavía no hay subcontratas conectadas.') + '</div>') + '</div></div>';
  var cada = function(s, f){ Array.prototype.forEach.call(c.querySelectorAll('[' + s + ']'), function(b){ b.onclick = function(){ f(b.getAttribute(s), b); }; }); };
  cada('data-ism', function(d){ var x = new Date(+m.slice(0, 4), +m.slice(5, 7) - 1 + (+d), 1); IPWS.mes = x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2); ipwSubsTrae(); });
  cada('data-isp', function(v, b){ v = v.split('|'); var x = S[+v[0]].insp.filter(function(z){ return z.id === v[1]; })[0]; ipwPdf({ fecha:x.f, tipo:x.n, ficha:{ pdf:x.pdf } }, b.hasAttribute('data-baja')); });
  cada('data-isv', function(e){ IPWS.ab = e; sbRpc('sst_cad_sub_insps', { p:{ emp:YO.obra.id, e:e, mes:m } }).then(function(j){ if(j && j.ok){ IPWS.d[e] = j.dias || []; ipwSubsPinta(); } else toast('No se pudo cargar.'); }, function(){ toast('No se pudo cargar. Revisa tu conexión.'); }); });
  cada('data-isd', function(v){ v = v.split('|'); Promise.all([cargarEqBase(), sbRpc('sst_cad_sub_insps', { p:{ emp:YO.obra.id, e:v[0], ver:v[1] } })]).then(function(R){ var j = R[1]; if(!j || !j.ok) throw 0; j.insp.ajena = true; PIQ.r = j.insp; piqDetalle(j.insp); }).catch(function(){ toast('No se pudo abrir. Revisa tu conexión.'); }); });
  Array.prototype.forEach.call(c.querySelectorAll('[data-ise]'), function(d){ d.ontoggle = function(){ if(d.open) IPWS.ab = d.getAttribute('data-ise'); }; });
  $('ips-q').oninput = function(){ IPWS.q = this.value; clearTimeout(IPWS.t); IPWS.t = setTimeout(function(){ ipwSubsPinta(); var i = $('ips-q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
}
function ipwPdf(f, baja){ var q = (f && f.ficha) || {}; if(!q.pdf) return; if(q.pdf === 'demo') return toast('En la obra de ejemplo no hay PDF: en la tuya se abre aquí, con tu logo y sus firmas.'); toast(baja ? 'Descargando…' : 'Abriendo el PDF…');
  sbFetch(SB.url + '/storage/v1/object/authenticated/gestion/' + String(q.pdf).split('/').map(encodeURIComponent).join('/'), { method:'GET' }).then(function(r){ return r.ok ? r.blob() : Promise.reject(r.status); }).then(function(b){ var bl = new Blob([b], { type:'application/pdf' }), n = String((f.fecha || '') + ' ' + (f.tipo || 'Inspección')).replace(/[\\\/:*?"<>|]+/g, ' ').trim() + '.pdf'; if(!baja) return bajarBlob(bl, n); DOCW.bajando = true; try{ bajarBlob(bl, n); } finally { DOCW.bajando = false; } }, function(){ toast('No se pudo abrir. Revisa tu conexión.'); }); }

/* ══ qué formato lleva: el de OBRASST, uno mío o uno que subo ══ */
function ipwElegir(it){
  _ipwCss(); var F = ipwFormato(it.n), P = ipwPropias(), igual = IPW.cat.filter(function(x){ return ipwNrm(x.n) === ipwNrm(it.n); })[0], ob = F && !F.propio ? F.k : (igual ? igual.k : '');
  abrirHoja('Formato de «' + it.n + '»', 'Con este formato se hace en la app y sale el PDF', '<div class="ipw-op"><label><input type="radio" name="ipw-o" value="ob"' + (F && F.propio ? '' : ' checked') + '><span><b>El de OBRASST</b><small>Con tu logo, su código y su versión</small></span></label><select id="ipw-ob" aria-label="Formato de OBRASST"><option value="">Antes y Después, con sus fotos (sirve para cualquiera)</option>' + (F && F.det && !IPW.cat.some(function(x){ return x.k === F.k; }) ? [F] : []).concat(IPW.cat).map(function(x){ return '<option value="' + esc(x.k) + '"' + (x.k === ob ? ' selected' : '') + '>' + esc(x.n + ' · ' + ipwCod(x.k).cod) + '</option>'; }).join('') + '</select></div>' +
    P.map(function(x){ var cd = ipwCod(x.k); return '<div class="ipw-op"><label><input type="radio" name="ipw-o" value="' + esc(x.k) + '"' + (F && F.k === x.k ? ' checked' : '') + '><span><b>' + esc(x.n) + '</b><small>Tu formato · ' + esc(cd.cod) + ' · v' + esc(cd.rev) + ' · ' + ipwPuntos(x) + ' puntos</small></span></label></div>'; }).join('') +
    '<button type="button" class="ipw-sub" id="ipw-otro"><b>⬆ Subir mi formato</b><small>Excel, Word o PDF: OBRASST lee sus puntos y se llena en el celular</small></button><p class="msg" id="ipw-m" role="status"></p>', '<button type="button" class="bt" id="ipw-ok">Usar este formato</button>', { id:'ipw-elige' });
  $('ipw-ob').onchange = function(){ document.querySelector('[name="ipw-o"][value="ob"]').checked = true; };
  $('ipw-otro').onclick = function(){ ipwSubir(it.n); };
  $('ipw-ok').onclick = function(){
    var v = document.querySelector('[name="ipw-o"]:checked').value, b = $('ipw-ok'); b.disabled = true;
    ipwUsa(it.n, v, $('ipw-ob').value).then(function(){ cerrarHoja(); toast('Listo: la app ya usa ese formato.'); if(IPW.caja && IPW.caja.isConnected) ipwPinta(); }, function(){ b.disabled = false; $('ipw-m').className = 'msg mal'; $('ipw-m').textContent = 'No se pudo guardar. Revisa tu conexión.'; }); };
}

/* ══ subir mi formato: se lee, se revisa y queda para el celular ══ */
function ipwSubir(para, archivo, Q){   /* Q: { eq, n, cod } y listo(), cuando se sube desde un equipo */
  Q = Q || {};
  _ipwCss(); abrirHoja('Subir mi formato de inspección', 'OBRASST lo lee solo: tú no señalas nada. Después se llena en el celular y sale en tu misma hoja', '<label class="ipw-drop" id="ipw-z" tabindex="0"><i aria-hidden="true">📄</i><b>Jala aquí tu formato en blanco</b><span>o toca para elegirlo · Excel, Word o PDF, como lo tengas. También una foto o un escaneado.' + (para && String(para).length || Q.eq ? '' : '<br><b style="display:inline;font-size:inherit">Puedes elegir varios a la vez:</b> cada uno va a su inspección del programa.') + '</span><input type="file" id="ipw-a" hidden' + (para && String(para).length || Q.eq ? '' : ' multiple') + ' accept=".xlsx,.docx,.pdf,.csv,.txt,.jpg,.jpeg,.png,.webp"></label><p class="msg" id="ipw-m" role="status"></p><p class="sub">¿No lo tienes en archivo? <button type="button" class="bt-link" id="ipw-mano">Escribe sus puntos</button></p>', '', { ancha:true, id:'ipw-sube' });
  var lee = function(f){ if(!f) return; var m = $('ipw-m'); if(f.size > 15 * 1048576){ m.className = 'msg mal'; m.textContent = 'Pesa más de 15 MB. Súbelo en Excel o Word, o un PDF más liviano.'; return; } m.className = 'msg gris'; m.textContent = 'Leyendo «' + f.name + '»…';
    ipwLee(f, { para:para, eq:Q.eq, n:Q.n, cod:Q.cod }, Q.listo).then(function(si){ if(si || !$('ipw-z')) return; a1(f, m); }); }, a1 = function(f, m){
    if(ipwEsPapel(f)) return ipwPapel(f, para, Q);
    inspLeerArchivo(f).then(function(r){ if(!$('ipw-z')) return; if(!r.n){ m.className = 'msg mal'; m.textContent = 'No encontramos puntos en ese archivo. Prueba con el Excel o el Word, o escribe sus puntos.'; return; } ipwRevisar({ f:f, r:r, para:para, eq:Q.eq, n:Q.n, cod:Q.cod }, Q.listo); }, function(e){ if(!$('ipw-m')) return; m.className = 'msg mal'; m.textContent = ipwMotivo(e); }); };
  var va = function(F){ F = [].slice.call(F || []); if(F.length < 2) return lee(F[0]); var m = $('ipw-m'); $('ipw-z').style.pointerEvents = 'none'; $('ipw-z').style.opacity = .5; m.className = 'msg gris'; ipwVarios(F, function(t){ if($('ipw-m')) $('ipw-m').textContent = t; }).then(function(O){ ipwVariosFin(O, Q.listo); }, function(){ if(!$('ipw-z')) return; $('ipw-z').style.pointerEvents = ''; $('ipw-z').style.opacity = 1; m.className = 'msg mal'; m.textContent = 'No se pudo leer. Revisa tu conexión.'; }); };
  var z = $('ipw-z'); $('ipw-a').onchange = function(){ va(this.files); this.value = ''; }; z.onkeydown = function(ev){ if(ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); $('ipw-a').click(); } };
  ['dragenter', 'dragover'].forEach(function(k){ z.addEventListener(k, function(ev){ ev.preventDefault(); z.classList.add('sobre'); }); }); ['dragleave', 'drop'].forEach(function(k){ z.addEventListener(k, function(ev){ ev.preventDefault(); z.classList.remove('sobre'); }); }); z.addEventListener('drop', function(ev){ if(ev.dataTransfer) va(ev.dataTransfer.files); });
  $('ipw-mano').onclick = function(){ ipwRevisar({ para:para, eq:Q.eq, n:Q.n, r:{ nombre:'', bloques:[['', []]], ignorado:[] } }, Q.listo); }; if(archivo) lee(archivo);
}
/* 29/12/2026 · Marcelo: «sin mapeo manual, celda por celda». Se lee solo (formato-lee.js) y se ve en una sola pantalla: su hoja, con lo que se revisa ya marcado.
   → true si se pudo leer (y se abrió la revisión); false si toca el camino de antes (foto, escaneado o una hoja sin casillas) */
function ipwLee(f, D0, listo, hoja){
  return cargarFml().then(function(){ return fmlLee(f, hoja); }).then(function(R){ if(!fmlSirve(R)) return false;
    var M = R.M; ipwHoja(Object.assign({ f:f }, D0 || {}, { L:R, r:{ nombre:M.nombre || '', esc:M.esc, tipo:{ xlsx:'excel', docx:'word' }[R.k] || 'pdf', bloques:[], ignorado:[] }, cod:(D0 || {}).cod || M.cod, rev:(D0 || {}).rev || M.rev, base:{ bytes:R.bytes } }), listo); return true; }).catch(function(e){ if(/^(xls|doc|grande|sin_unzip)$/.test(e)){ var m = $('ipw-m'); if(m){ m.className = 'msg mal'; m.textContent = e === 'grande' ? 'Pesa más de 25 MB.' : ipwMotivo(e); return true; } } return false; });
}
/* varios archivos a la vez: cada uno se lee solo, se guarda y va a la inspección del programa que dice lo mismo. Los que no se leen solos quedan aparte, para abrirlos de a uno.
   Q[i]: { para, id (su fila en «Formatos de la empresa»), n, c, v } si ya se había subido */
function ipwVarios(F, dice, Q){
  var O = { ok:[], sin:[], mal:[] }; Q = Q || []; return cargarInspProg().then(function(){ return IPW.fmt && IPW.obra === (YO.obra || {}).id ? null : ipwTraer(true); }).then(cargarFml).then(function(){ return F.reduce(function(c, f, i){ return c.then(function(){ dice && dice('Leyendo ' + (i + 1) + ' de ' + F.length + ': ' + f.name + '…');
    return ipwSolo(f, Q[i] || {}).then(function(o){ if(o && o.no) return; if(o) O.ok.push(Object.assign(o, { i:i })); else if(!(Q[i] || {}).duda) O.sin.push({ f:f, i:i }); }, function(e){ if((Q[i] || {}).duda) return; if(e === 'tope') O.mal.push([f.name, 'Ya tienes 40 formatos: quita los que no uses.', i]); else if(typeof e === 'string') O.mal.push([f.name, e === 'grande' ? 'Pesa más de 15 MB.' : ipwMotivo(e), i]); else O.sin.push({ f:f, i:i }); }); }); }, Promise.resolve()); }).then(function(){ return O; });
}
/* al leer otra vez un formato que ya funcionaba: si sus puntos son los mismos, las casillas que se corrigieron a mano se quedan; solo cambia la hoja de fondo (y se suman las firmas nuevas) */
function ipwCalSigue(v, q, u){
  var c = JSON.parse(JSON.stringify(q.cal)), a = v && v.cal, P = function(b){ return (b || []).map(function(z){ return z[1].map(ipwNrm).join('|'); }).join('|'); }; c.url = u;
  if(!a || (a.v || 1) < 3 || P(v.b) !== P(q.b) || (a.pg || []).length !== c.pg.length || a.pg.some(function(z, i){ return Math.abs(z.w - c.pg[i].w) > 2 || Math.abs(z.h - c.pg[i].h) > 2; })) return c;
  a = JSON.parse(JSON.stringify(a)); a.v = c.v; a.url = u; var to = function(o, f){ var h = o.h || 12, y = o.r ? o.y : o.y - 9, z = o.w; return f.some(function(e){ var eh = e.h || 12, ey = e.r ? e.y : e.y - 9; return e.p === o.p && o.x < e.x + e.w && o.x + z > e.x && y < ey + eh && y + h > ey; }); }, ya = (a.fi || []).concat(a.da || [], a.cx || []);
  (c.fi || []).forEach(function(o){ if(o.cx && !to(o, ya)) (a.fi = a.fi || []).push(o); }); (c.da || []).forEach(function(o){ if(o.cx && !to(o, ya)) (a.da = a.da || []).push(o); }); return a;
}
function ipwNrm0(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function ipwSolo(f, Q){
  if(f.size > 15 * 1048576) return Promise.reject('grande'); if(/^image\//.test(f.type || '')) return Promise.resolve(null);
  return fmlLee(f).then(function(R){ if(!R.M || !R.H || !R.M.fl.some(function(q){ return q.k === 'pto'; })) return null;
    if(Q.duda && !/inspecc|check ?list|lista de (chequeo|verificacion)|verificacion de/.test(ipwNrm0(R.M.nombre))) return { no:1 };   /* no se dijo que fuera de inspección: lo dice su propio título */
    var M = R.M, q = fmlCal(M, R.H), nm = typeof fpLeerNombre === 'function' ? fpLeerNombre(f.name) : ipwNombre(f.name), n = String(Q.n || M.nombre || nm.n || 'Formato').slice(0, 100), cod = Q.c || nm.c || M.cod || '', rev = (Q.id && M.rev) || Q.v || (nm.v !== '01' && nm.v) || M.rev || '01', hoy = hoyISO(), arch = f.name.slice(0, 120), ya = ipwPropias().filter(function(y){ return Q.k ? y.k === Q.k : y.archivo === arch || ipwNrm(y.n) === ipwNrm(n); })[0]; if(q.n > IP_TOPE.puntos || q.b.length > IP_TOPE.bloques) return null; if(!ya && ipwPropias().length >= IP_TOPE.formatos) return Promise.reject('tope');
    var k = ya ? ya.k : 'mi-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), PA = Q.para ? [Q.para] : ipwPara([n, nm.n, M.nombre]).filter(function(p){ return !ipwPropias().some(function(y){ return y.k !== k && (y.pn || []).some(function(z){ return ipwNrm(z) === ipwNrm(p); }); }); }); if(ya && (ya.pn || []).length) PA = ya.pn;
    var eqt = ya ? ya.eqt : null; return subirArchivoP('formatos', new File([R.bytes], n.replace(/[^A-Za-z0-9 ]/g, '') + '.pdf', { type:'application/pdf' })).then(function(u){
      var orig = Q.id ? Promise.resolve() : (R.k === 'pdf' ? Promise.resolve(u) : subirArchivoP('formatos', f)).then(function(u2){ return sbPostP('sst_doc', { empresa:YO.obra.id, hoja:'fmt-propio', nombre:(cod ? cod + ' ' : '') + n, url:u2, nota:JSON.stringify({ c:cod, n:n, v:rev, f:hoy, g:'Inspecciones y check list', o:900, x:((/\.([a-z0-9]{2,5})$/i.exec(f.name) || [0, ''])[1]).toLowerCase(), t:f.size, ik:k, ip:PA[0] || '*' }) }); }).catch(function(){ return null; });
      return orig.then(function(){ return ipwCambia(function(o){ o.propias = Array.isArray(o.propias) ? o.propias : []; o.insp = o.insp || {}; o.enl = o.enl || {}; var KP = PA.map(ipwNrm), v = null; o.propias.forEach(function(y){ if(!y) return; if(y.k === k) v = y; else if(PA.length) ipwPn(y, (y.pn || []).filter(function(z){ return KP.indexOf(ipwNrm(z)) < 0; })); }); KP.forEach(function(z){ delete o.enl[z]; });
        var fr = (ipwTodas().filter(function(i){ return i.n === PA[0]; })[0] || {}).fr, g = { cal:ipwCalSigue(v, q, u), k:k, n:n, f:GES_FREQ[fr] ? fr : (v ? v.f : 'mensual'), esc:M.esc, b:q.b, pn:PA, eqt:eqt || undefined, origen:{ xlsx:'excel', docx:'word' }[R.k] || 'pdf', archivo:arch, creado:(v && v.creado) || hoy, cambiado:hoy, t:Date.now() }; if(v) o.propias = o.propias.map(function(y){ return y && y.k === k ? g : y; }); else o.propias.push(g);
        o.insp[k] = Object.assign({ extra:[] }, o.insp[k] || {}, { cod:cod, rev:rev, fecha:M.fec || (o.insp[k] || {}).fecha || hoy }, M.fec ? { fp:1 } : {}); }); }).then(function(){ return { k:k, n:n, para:PA, pts:q.n }; }); }); });
}
function ipwVariosFin(O, listo){
  var T = ipwTodas(), fin = function(){ cerrarHoja(); if(IPW.caja && IPW.caja.isConnected) ipwPinta(); if(listo) listo(); }, sinP = O.ok.filter(function(x){ return !x.para.length; }).length; _ipwCss();
  abrirHoja(O.ok.length + (O.ok.length === 1 ? ' formato listo' : ' formatos listos'), 'Se llenan en la app y salen en tu misma hoja', (O.ok.length ? '<div class="ipw-su ok">' + O.ok.map(function(x, i){ return '<label><span>' + esc(x.n) + '<small>' + x.pts + (x.pts === 1 ? ' punto' : ' puntos') + ' · <button type="button" class="bt-link" data-rv="' + i + '">Ver sus casillas</button></small></span><select data-vp="' + i + '" aria-label="Inspección del programa de ' + esc(x.n) + '"><option value="">' + (T.length ? 'No va en el programa' : 'Todavía no hay programa') + '</option>' + T.map(function(t){ return '<option' + (x.para.some(function(z){ return ipwNrm(z) === ipwNrm(t.n); }) ? ' selected' : '') + ' value="' + esc(t.n) + '">' + esc(t.n) + '</option>'; }).join('') + '</select></label>'; }).join('') + '</div>' + (sinP && T.length ? '<p class="sub">' + (sinP === 1 ? 'Uno no se parece' : sinP + ' no se parecen') + ' a ninguna inspección de tu programa: elígela, o déjalo para las no programadas.</p>' : '') : '') +
    (O.sin.length ? '<div class="ipw-su"><b>' + (O.sin.length === 1 ? 'A este le falta tu ayuda' : 'A estos les falta tu ayuda') + '</b><p>No encontramos solos dónde se marca. Ábrelos y toca sus casillas.</p>' + O.sin.map(function(x, i){ return '<label><span>' + esc(x.f.name) + '</span><button type="button" class="bt sec chico" data-ab="' + i + '">Abrir</button></label>'; }).join('') + '</div>' : '') + O.mal.map(function(x){ return '<p class="msg mal">' + esc(x[0]) + ': ' + esc(x[1]) + '</p>'; }).join('') + '<p class="msg" id="ipv-m" role="status"></p>', '<button type="button" class="bt" id="ipv-ok">Listo</button>', { ancha:true, id:'ipw-var' });
  var guarda = function(){ var V = [].map.call(document.querySelectorAll('[data-vp]'), function(s){ return s.value; }), ig = O.ok.every(function(x, i){ return ipwNrm(V[i]) === ipwNrm(x.para[0] || '') || (x.para.length > 1 && x.para.indexOf(V[i]) > -1); }); if(ig) return Promise.resolve(); return ipwCambia(function(o){ O.ok.forEach(function(x, i){ if(x.para.length > 1 && x.para.indexOf(V[i]) > -1) return; var y = (o.propias || []).filter(function(z){ return z && z.k === x.k; })[0]; if(!y) return; ipwPn(y, V[i] ? [V[i]] : []); if(V[i]){ delete y.sp; if(o.enl) delete o.enl[ipwNrm(V[i])]; (o.propias || []).forEach(function(z){ if(z && z !== y) ipwPn(z, (z.pn || []).filter(function(w){ return ipwNrm(w) !== ipwNrm(V[i]); })); }); } else y.sp = 1; }); }).then(function(){ O.ok.forEach(function(x, i){ if(!(x.para.length > 1 && x.para.indexOf(V[i]) > -1)) x.para = V[i] ? [V[i]] : []; }); }); }, mal = function(){ $('ipv-m').className = 'msg mal'; $('ipv-m').textContent = 'No se pudo guardar. Revisa tu conexión.'; }, otra = function(){ ipwVariosFin(O, listo); };
  $('ipv-ok').onclick = function(){ var b = this; b.disabled = true; guarda().then(function(){ if(O.ok.length) toast('Listo: ya están en la app.'); fin(); }, function(){ b.disabled = false; mal(); }); };
  [].forEach.call(document.querySelectorAll('[data-rv]'), function(b){ b.onclick = function(ev){ ev.preventDefault(); guarda().then(function(){ var x = O.ok[+b.getAttribute('data-rv')], y = ipwPropias().filter(function(z){ return z.k === x.k; })[0]; b.textContent = 'Abriendo…'; return ipwCorrige(y, function(){ var z = ipwPropias().filter(function(w){ return w.k === x.k; })[0]; if(z){ x.n = z.n; x.para = z.pn || []; x.pts = ipwPuntos(z); } otra(); }); }).catch(mal); }; });
  [].forEach.call(document.querySelectorAll('[data-ab]'), function(b){ b.onclick = function(){ var x = O.sin[+b.getAttribute('data-ab')]; guarda().then(function(){ ipwSubir('', x.f, { listo:function(k, p){ O.sin = O.sin.filter(function(y){ return y !== x; }); var z = ipwPropias().filter(function(w){ return w.k === k; })[0]; if(z) O.ok.push({ k:k, n:z.n, para:z.pn || [], pts:ipwPuntos(z), i:x.i }); otra(); } }); }, mal); }; });
}
/* cómo se llama, para qué inspección del programa es y su hoja: todo en una pantalla, con un botón */
function ipwHoja(D, listo){
  _ipwCss(); var x = D.x || null, R = D.L, r = D.r, nm = D.f && typeof fpLeerNombre === 'function' ? fpLeerNombre(D.f.name) : ipwNombre(D.f ? D.f.name : ''), pn = x ? (x.pn || []) : [].concat(D.para || []).filter(Boolean), nombre = D.n || (x ? x.n : (r.nombre || nm.n || '')), cod = D.cod || nm.c || '', rev = D.rev || nm.v || '01', U = null;
  if(!pn.length) pn = ipwPara([nombre, nm.n, r.nombre]);
  var eqv = x ? ipwEqDe(x.eqt) : (D.eq || ipwEqAdivina(nombre)), res = function(){ var e = $('ipr-e'), q = $('ipr-q'); $('ipr-res').textContent = [$('ipr-c').value.trim() ? 'Código ' + $('ipr-c').value.trim() : 'Sin código', 'versión ' + ($('ipr-v').value.trim() || '01'), e.options[e.selectedIndex].text, q.value ? 'Equipo: ' + q.options[q.selectedIndex].text : ''].filter(Boolean).join(' · '); };
  abrirHoja(D.mismo ? 'Corregir las casillas' : (x ? 'Cambiar la hoja de tu formato' : 'Tu formato'), (D.mismo ? '' : 'Leído de ') + '«' + D.f.name + '»', (D.nuevo ? '<div class="aviso ok" style="margin:0 0 14px"><b>Lo leímos otra vez.</b> Ahora se reconocen más casillas: míralo y guárdalo.</div>' : '') + '<div class="campo"><label for="ipr-n">Nombre</label><input id="ipr-n" maxlength="100" value="' + esc(nombre) + '"></div>' + ipwParaHtml(pn) +
    '<details class="ipw-mas"><summary><span id="ipr-res"></span> <b>Cambiar</b></summary><div class="ipw-tres"><div class="campo"><label for="ipr-c">Código</label><input id="ipr-c" maxlength="40" value="' + esc(cod) + '" placeholder="ML2-SST-FOR-54"></div><div class="campo"><label for="ipr-v">Versión</label><input id="ipr-v" maxlength="4" value="' + esc(rev) + '"></div>' + ipwFecHtml(x, (R.M || {}).fec) + '<div class="campo"><label for="ipr-e">Cómo se califica</label><select id="ipr-e"><option value="CNCNA">Cumple · No cumple · No aplica</option><option value="BMNA"' + (r.esc === 'BMNA' ? ' selected' : '') + '>Bueno · Malo · No aplica</option><option value="BRM"' + (r.esc === 'BRM' ? ' selected' : '') + '>Bueno · Regular · Malo</option></select></div></div>' +
    '<div class="campo"><label for="ipr-q">¿Es el check list de un equipo?</label><select id="ipr-q">' + ipwEqOp(eqv) + '</select><small class="ges-ay">Si lo eliges, en la inspección diaria de ese equipo (con su QR o sin él) sale tu formato y no el de OBRASST.</small></div></details>' +
    ((R.hojas || []).length > 1 ? '<div class="campo ipw-lib"><label for="ipr-h">Tu libro tiene ' + R.hojas.length + ' hojas: se usa</label><select id="ipr-h">' + R.hojas.map(function(h, i){ return '<option value="' + i + '"' + (i === R.hoja ? ' selected' : '') + '>' + esc(h) + '</option>'; }).join('') + '</select></div>' : '') + '<div id="ipr-cal"></div><p class="msg" id="ipr-m" role="status"></p>',
    (D.mismo ? '' : '<button type="button" class="bt sec" id="ipr-otro">Elegir otro archivo</button>') + '<button type="button" class="bt" id="ipr-ok">' + (D.mismo ? 'Guardar los cambios' : 'Usar este formato') + '</button>', { ancha:true, id:'ipw-rev', sinFoco:true });
  ipwParaOn(); res(); ['ipr-c', 'ipr-v', 'ipr-e', 'ipr-q'].forEach(function(k){ $(k).addEventListener('input', res); $(k).addEventListener('change', res); });
  if($('ipr-otro')) $('ipr-otro').onclick = function(){ ipwSubir(ipwParaV(), null, { eq:$('ipr-q').value, n:D.n, listo:listo }); };
  if($('ipr-h')) $('ipr-h').onchange = function(){ var i = +this.value, m = $('ipr-m'); m.className = 'msg gris'; m.textContent = 'Leyendo esa hoja…'; ipwLee(D.f, { para:ipwParaV(), x:x, id:D.id, eq:$('ipr-q').value }, listo, i).then(function(si){ if(!si && $('ipr-m')){ $('ipr-m').className = 'msg mal'; $('ipr-m').textContent = 'En esa hoja no encontramos dónde se marca. Elige otra.'; } }); };
  calcoRevisar($('ipr-cal'), { bytes:R.bytes, H:R.H, M:R.M, sinPie:true, cambio:function(u){ U = u; $('ipr-ok').disabled = !u.ok; } }, function(){}, function(){});
  $('ipr-ok').onclick = function(){ if(!U || !U.ok) return; var c = JSON.parse(JSON.stringify(U.cal)); ipwGraba({ D:D, x:x, n:$('ipr-n').value.replace(/\s+/g, ' ').trim(), L:U.b, cal:c, nombre:nombre, listo:listo }); };
}
/* 31/12/2026 · la fecha en que la empresa publicó esa versión: sale con el código en la cabecera */
/* lo que se escribe en la cabecera de su hoja si no lo trae: código, versión y fecha */
function ipwFc(x){ var c = ipwCod(x.k); return { u:(x.cal || {}).url || '', cod:c.cod, rev:c.rev, fecha:c.fp ? String(c.fecha || '').slice(0, 10).split('-').reverse().join('/') : '' }; }
function ipwFecHtml(x, leida){ var q = x ? ((IPW.fmt || {}).insp || {})[x.k] || {} : {}, v = leida || (q.fp ? q.fecha : '') || ''; return '<div class="campo"><label for="ipr-f">Publicado el</label><input id="ipr-f" type="date" value="' + esc(v) + '"></div>'; }
/* los que se leyeron con el lector de antes: se vuelven a leer de su archivo original (está en «Formatos de la empresa»), todos de un toque */
function ipwViejos(){ return ipwPropias().filter(function(x){ return x.cal && x.cal.url && ((x.cal.v || 1) < 3 && /^(excel|word|pdf)$/.test(x.origen || '') || x.cal.v === 3 && x.origen === 'excel'); }); }
function ipwOrig(L){
  return sbGet('sst_doc?empresa=eq.' + encodeURIComponent(YO.obra.id) + '&hoja=eq.fmt-propio&select=url,nota&order=creado.asc&limit=2000').then(function(Z){ var U = {}; (Z || []).forEach(function(z){ var o = z.nota; if(typeof o === 'string') try{ o = JSON.parse(o); }catch(_j){ o = null; } if(o && o.ik && z.url) U[o.ik] = { u:z.url, o:o }; });
    return Promise.all(L.map(function(x){ var q = U[x.k]; if(!q) return null; return fetch(q.u, { credentials:'omit' }).then(function(r){ return r.ok ? r.blob() : Promise.reject(r.status); }).then(function(b){ var n = x.archivo || x.n + '.' + (q.o.x || 'pdf'); return new File([b], n, { type:b.type }); }).catch(function(){ return null; }); })); });
}
function ipwViejosHtml(){ var n = ipwViejos().length; return n ? '<div class="ipw-su"><b>' + (n === 1 ? 'Un formato tuyo se puede leer mejor' : n + ' formatos tuyos se pueden leer mejor') + '</b><p>Ahora también se leen los cuadros de texto del Excel (código, revisión, V°B°). No tienes que subirlos otra vez y lo que corregiste se queda.</p><button type="button" class="bt" data-relee>' + (n === 1 ? 'Leerlo otra vez' : 'Leerlos otra vez') + '</button></div>' : ''; }
function ipwRelee(b, listo){
  var L = ipwViejos(); if(!L.length) return; if(b){ b.disabled = true; b.textContent = 'Abriendo tus archivos…'; } var mal = function(){ if(b && b.isConnected){ b.disabled = false; b.textContent = 'Leerlos otra vez'; } toast('No se pudieron abrir. Revisa tu conexión.'); };
  return ipwOrig(L).then(function(F){ var A = [], Q = []; L.forEach(function(x, i){ if(!F[i]) return; var c = ipwCod(x.k); A.push(F[i]); Q.push({ id:1, k:x.k, n:x.n, c:c.cod, v:c.rev }); }); if(!A.length) return mal(); return ipwVarios(A, function(t){ if(b && b.isConnected) b.textContent = t; }, Q).then(function(O){ ipwVariosFin(O, listo); }); }).catch(mal);
}
/* 29/12/2026 · corregir las casillas de un formato que ya está guardado, sin subirlo otra vez */
function ipwCorrige(x, listo, b){
  if(b){ b.disabled = true; b.textContent = 'Abriendo tu hoja…'; } var pn = $('ipr-p') ? ipwParaV() : null, cd = ipwCod(x.k); return cargarFml().then(function(){ return (x.cal.v || 1) < 3 ? ipwOrig([x]).then(function(F){ return F[0] ? fmlLee(F[0]) : null; }).then(function(R){ return fmlSirve(R) ? Object.assign(R, { nuevo:true, sube:true }) : null; }, function(){ return null; }) : null; }).then(function(R){ return R || fmlAbre(x); }).then(function(R){
    ipwHoja({ f:{ name:x.archivo || x.n }, x:pn ? Object.assign({}, x, { pn:pn }) : x, mismo:true, sube:R.sube, nuevo:R.nuevo, L:R, r:{ nombre:x.n, esc:x.esc, tipo:x.origen, bloques:[], ignorado:[] }, cod:cd.cod, rev:cd.rev, base:{ bytes:R.bytes } }, listo); }).catch(function(){ if(b && b.isConnected){ b.disabled = false; b.textContent = '✎ Corregir o agregar casillas'; } toast('No se pudo abrir tu hoja. Revisa tu conexión.'); });
}
/* 25/12/2026 · su papel, tal cual (calco.js): el PDF o la foto es el fondo; encima se escribe */
function ipwEsPapel(f){ return /\.(pdf|jpe?g|png|webp)$/i.test(f.name || '') || /^image\/|pdf$/.test(f.type || ''); }
function ipwPapel(f, para, Q, D0, listo){
  Q = Q || {}; return cargarCalcoP().then(function(){ return calcoLeer(f); }).then(function(L){
    var D = Object.assign({ f:f, para:para, eq:Q.eq, n:Q.n, cod:Q.cod || L.cod, rev:L.rev }, D0 || {}), sigue = function(b, cal){ D.base = { bytes:L.bytes, cal:cal || null }; D.r = { nombre:'', tipo:L.foto ? 'papel' : 'pdf', bloques:b, ignorado:[], n:_ckN(b) }; ipwRevisar(D, listo || Q.listo); };
    if(L.foto){ abrirHoja('Tu papel', 'Es una foto o un escaneado: dinos dónde empieza la lista', '<div id="ipw-pap"></div>', '', { ancha:true, id:'ipw-papel' }); return calcoPapel($('ipw-pap'), { bytes:L.bytes }, function(r){ sigue([['', r.pts]], r.cal); }, function(){ ipwSubir(para, null, Q); }); }
    if(L.b) return sigue(L.b); return inspLeerArchivo(f).then(function(r){ sigue(r.n ? r.bloques : [['', []]]); }, function(){ sigue([['', []]]); });
  }).catch(function(){ var m = $('ipw-m'); if(m){ m.className = 'msg mal'; m.textContent = 'No se pudo abrir. Revisa el archivo y tu conexión.'; } else toast('No se pudo abrir ese archivo.'); });
}
function ipwVerPapel(k){ var x = ipwPropias().filter(function(y){ return y.k === k; })[0]; if(!x || !x.cal) return; toast('Abriendo tu papel…'); var w = window.open('', '_blank');
  cargarCalcoP().then(function(){ return calcoHoja(x, [{ fecha:hoyISO(), hora:'07:15', op_nombre:'Juan Pérez (ejemplo)', op_cargo:'Operario', puntos:calcoPuntos(x).map(function(t){ return { t:t, e:'C' }; }) }], { codigo:'EQ-001', tipo:(x.eqt || [])[0] || '' }, { obra:nombreObraP() || '', fc:ipwFc(x) }); }).then(function(b){ var u = URL.createObjectURL(new Blob([b], { type:'application/pdf' })); if(w) w.location = u; else location.href = u; }, function(){ if(w) w.close(); toast('No se pudo abrir. Revisa tu conexión.'); }); }
function ipwMotivo(e){ return { xls:'Ese Excel es del formato antiguo (.xls). Ábrelo y guárdalo como .xlsx.', doc:'Ese Word es del formato antiguo (.doc). Ábrelo y guárdalo como .docx.', foto:'Las fotos no se leen. Sube el Excel, el Word o el PDF, o escribe sus puntos.', pdf_sin_texto:'Ese PDF es una imagen escaneada: no tiene texto que leer. Sube el Excel o el Word, o escribe sus puntos.' }[e] || 'No se pudo leer ese archivo. Súbelo en Excel (.xlsx), Word (.docx) o PDF.'; }
/* D: { f (archivo), r (lo leído), para (inspección del programa), x (uno que ya existe) } */
function ipwRevisar(D, listo){
  _ipwCss(); var x = D.x, r = D.r || {}, nm = D.f && typeof fpLeerNombre === 'function' ? fpLeerNombre(D.f.name) : ipwNombre(D.f ? D.f.name : ''), cd = x ? ipwCod(x.k) : { cod:D.cod || nm.c, rev:D.rev || nm.v || '01' }, B = x && !D.base ? x.b.map(function(b){ return [b[0] || '', b[1].slice()]; }) : r.bloques.map(function(b){ return [b[0], b[1].slice()]; }), T = ipwTodas(), pn = x ? (x.pn || []) : [].concat(D.para || []).filter(Boolean);
  /* si no se dijo para cuál es, se propone la del programa que se parece */
  var nombre = x ? x.n : (D.n || nm.n || r.nombre || ''); if(!pn.length) pn = ipwPara([nombre, nm.n, r.nombre]);
  var fr = x ? x.f : ((T.filter(function(i){ return i.n === pn[0]; })[0] || {}).fr || 'mensual');
  var papel = D.base ? '<div class="aviso ok" style="margin:0 0 14px"><b>Paso 1 de 2 · revisa sus puntos.</b> En el paso 2 lo ves lleno en tu mismo papel, antes de aceptarlo.</div>' : '<div class="ipw-op" style="margin:0 0 14px"><b>' + (x && x.cal ? '✓ Sale en tu mismo papel' : '¿Quieres que salga igualito a tu papel?') + '</b><small>' + (x && x.cal ? 'Con su logo, su código, sus celdas y sus firmas.' : 'Sube tu hoja en blanco (Excel, Word, PDF o una foto). Si no, sale en la hoja de OBRASST, con tu código.') + '</small><div class="ges-bts" style="margin-top:8px">' + (x && x.cal ? '<button type="button" class="bt chico" id="ipr-casi">✎ Corregir o agregar casillas</button><button type="button" class="bt sec chico" id="ipr-ver">👁 Verlo</button>' : '') + '<button type="button" class="bt sec chico" id="ipr-pap">⬆ ' + (x && x.cal ? 'Cambiar la hoja' : 'Subir la hoja') + '</button><input type="file" id="ipr-papa" hidden accept=".xlsx,.docx,.pdf,.jpg,.jpeg,.png,.webp"></div></div>';
  abrirHoja(x ? 'Tu formato' : 'Revisa tu formato', x ? (x.cal ? 'Sale en tu misma hoja' : 'Los cambios suben la versión') : (D.f ? 'Leído de «' + D.f.name + '»' : 'Escribe sus puntos'), '<div id="ipr-cal" hidden></div><div id="ipr-form">' + papel + '<div class="campo"><label for="ipr-n">Nombre</label><input id="ipr-n" maxlength="100" value="' + esc(nombre) + '"></div>' + ipwParaHtml(pn) +
    '<div class="ipw-tres"><div class="campo"><label for="ipr-c">Código</label><input id="ipr-c" maxlength="40" value="' + esc(cd.cod || '') + '" placeholder="ML2-SST-FOR-54"></div><div class="campo"><label for="ipr-v">Versión</label><input id="ipr-v" maxlength="4" value="' + esc(cd.rev || '01') + '"></div>' + ipwFecHtml(x) + '<div class="campo"><label for="ipr-e">Cómo se califica</label><select id="ipr-e"><option value="CNCNA">Cumple · No cumple · No aplica</option><option value="BMNA"' + ((x ? x.esc : r.esc) === 'BMNA' ? ' selected' : '') + '>Bueno · Malo · No aplica</option><option value="BRM"' + ((x ? x.esc : r.esc) === 'BRM' ? ' selected' : '') + '>Bueno · Regular · Malo</option></select></div></div>' +
    '<div class="campo"><label for="ipr-q">¿Es el check list de un equipo?</label><select id="ipr-q">' + ipwEqOp(x ? ipwEqDe(x.eqt) : (D.eq || ipwEqAdivina(nombre))) + '</select><small class="ges-ay">Si lo eliges, en la inspección diaria de ese equipo (con su QR o sin él) sale tu formato y no el de OBRASST.</small></div>' +
    '<h3 class="ipw-tt">Sus puntos <span id="ipr-t" class="tenue"></span></h3><p class="sub" style="margin-top:0">Uno por línea. Quita lo que no sea un punto.</p><div id="ipr-b"></div><button type="button" class="bt sec chico" id="ipr-mas">＋ Otro bloque</button>' + ((r.ignorado || []).length ? '<details class="ges-hist"><summary>Lo que dejamos de lado (' + r.ignorado.length + '): títulos de columnas, firmas, fechas…</summary><p class="sub">' + r.ignorado.map(esc).join(' · ') + '</p></details>' : '') + '<p class="msg" id="ipr-m" role="status"></p></div>',
    (x ? '<button type="button" class="bt mal" id="ipr-quita" style="margin-right:auto">Quitar</button>' : '') + '<button type="button" class="bt" id="ipr-ok">' + (D.base ? 'Seguir: verlo en mi papel' : (x ? 'Guardar los cambios' : 'Guardar mi formato')) + '</button>', { ancha:true, id:'ipw-rev' });
  if($('ipr-casi')) $('ipr-casi').onclick = function(){ ipwCorrige(x, listo, this); };
  ipwParaOn(); if($('ipr-ver')) $('ipr-ver').onclick = function(){ ipwVerPapel(x.k); }; if($('ipr-pap')){ $('ipr-pap').onclick = function(){ $('ipr-papa').click(); }; $('ipr-papa').onchange = function(){ var f = this.files[0]; if(!f) return; $('ipr-pap').textContent = 'Leyendo…'; var d0 = { x:x, eq:$('ipr-q').value, n:$('ipr-n').value, cod:$('ipr-c').value, rev:$('ipr-v').value, id:D.id, para:ipwParaV() }; ipwLee(f, d0, listo).then(function(si){ if(si) return; if(ipwEsPapel(f)) return ipwPapel(f, ipwParaV(), {}, d0, listo); if($('ipr-pap')) $('ipr-pap').textContent = 'Subir la hoja'; toast('En ese archivo no encontramos dónde se marca. Súbelo en PDF.'); }); }; }
  var cuenta = function(){ var n = 0; B.forEach(function(b){ n += b[1].length; }); $('ipr-t').textContent = '· ' + n + (n === 1 ? ' punto' : ' puntos'); }, lee = function(){ Array.prototype.forEach.call(document.querySelectorAll('[data-ib]'), function(t){ var i = +t.getAttribute('data-ib'); B[i][1] = t.value.split(/\n/).map(function(s){ return s.replace(/\s+/g, ' ').trim(); }).filter(function(s){ return s.length > 1; }); }); Array.prototype.forEach.call(document.querySelectorAll('[data-it]'), function(t){ B[+t.getAttribute('data-it')][0] = t.value.trim(); }); cuenta(); };
  var pinta = function(){ $('ipr-b').innerHTML = B.map(function(b, i){ return '<div class="ipw-bl"><div class="ipw-bl-c"><input data-it="' + i + '" maxlength="80" value="' + esc(b[0]) + '" placeholder="Título del bloque (si tiene)" aria-label="Título del bloque ' + (i + 1) + '">' + (B.length > 1 ? '<button type="button" class="bt sec chico" data-iq="' + i + '">Quitar</button>' : '') + '</div><textarea data-ib="' + i + '" rows="' + Math.min(14, Math.max(4, b[1].length + 1)) + '" aria-label="Puntos del bloque ' + (i + 1) + '">' + esc(b[1].join('\n')) + '</textarea></div>'; }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('[data-iq]'), function(b){ b.onclick = function(){ lee(); B.splice(+b.getAttribute('data-iq'), 1); pinta(); }; }); Array.prototype.forEach.call(document.querySelectorAll('[data-ib]'), function(t){ t.oninput = lee; }); cuenta(); };
  pinta(); $('ipr-mas').onclick = function(){ lee(); B.push(['', []]); pinta(); };
  if($('ipr-quita')) $('ipr-quita').onclick = function(){ confirmar('¿Quitar este formato?', 'La inspección vuelve a usar el de OBRASST. Lo ya inspeccionado se queda con su PDF.', { si:'Quitar', mal:true }).then(function(s){ if(s) ipwCambia(function(o){ o.propias = (o.propias || []).filter(function(y){ return y && y.k !== x.k; }); o.borradas = (o.borradas || []).concat(x.k).slice(-60); }).then(function(){ cerrarHoja(); toast('Quitado.'); if(IPW.caja && IPW.caja.isConnected) ipwPinta(); if(listo) listo(); }, function(){ toast('No se pudo quitar. Revisa tu conexión.'); }); }); };
  $('ipr-ok').onclick = function(){
    lee(); var m = $('ipr-m'), mal = function(t){ m.className = 'msg mal'; m.textContent = t; }, n = $('ipr-n').value.replace(/\s+/g, ' ').trim(), L = B.filter(function(b){ return b[1].length; }), tot = L.reduce(function(a, b){ return a + b[1].length; }, 0), eqt = ipwEqLista($('ipr-q').value), cod = $('ipr-c').value.trim(), rev = $('ipr-v').value.trim() || '01';
    if(D.base && D.base.ok) return ipwGraba({ D:D, x:x, n:n, L:L, cal:D.base.cal, nombre:nombre, listo:listo });
    if(n.length < 3) return mal('Ponle un nombre de 3 letras o más.'); if(!tot) return mal('Escribe al menos un punto.'); if(tot > IP_TOPE.puntos) return mal('Hasta 150 puntos por formato: divídelo en dos.'); if(L.length > IP_TOPE.bloques) return mal('Hasta 30 bloques.'); if(L.some(function(b){ return b[1].some(function(p){ return p.length > IP_TOPE.largo; }); })) return mal('Cada punto, de hasta 300 letras.');
    if(!x && ipwPropias().length >= IP_TOPE.formatos) return mal('Ya tienes 40 formatos de inspección: quita los que no uses.');
    var pts = L.reduce(function(a, b){ return a.concat(b[1]); }, []), calF = x && !D.base && x.cal ? x.cal : null;
    if(D.base && !D.base.ok){ m.textContent = ''; $('ipr-form').hidden = true; $('ipr-cal').hidden = false; var pie = $('ipr-ok').parentNode; pie.style.display = 'none'; var vuelve = function(){ $('ipr-form').hidden = false; $('ipr-cal').hidden = true; $('ipr-cal').innerHTML = ''; pie.style.display = ''; };
      calcoRevisar($('ipr-cal'), { bytes:D.base.bytes, pts:pts, cal:D.base.cal ? calcoReubica(D.base.cal, D.base.pts || pts, pts) : null }, function(cal, b2, p2){ if(p2 && p2.length > pts.length){ var ex = p2.slice(pts.length); if(!B.length) B.push(['', []]); B[B.length - 1][1] = B[B.length - 1][1].concat(ex); pts = p2; pinta(); } D.base.cal = cal; D.base.pts = pts; D.base.ok = true; vuelve(); $('ipr-ok').onclick(); }, vuelve); return; }
    if(calF){ var an = calcoPts0(x.b); if(JSON.stringify(an) !== JSON.stringify(pts)){ if(typeof calcoReubica !== 'function'){ cargarCalcoP().then(function(){ $('ipr-ok').onclick(); }, function(){ mal('No se pudo guardar. Revisa tu conexión.'); }); return; } calF = calcoReubica(calF, an, pts); } }
    ipwGraba({ D:D, x:x, n:n, L:L, cal:null, calF:calF, nombre:nombre, listo:listo });
  };
}
/* se guarda: la hoja, el archivo original en «Formatos de la empresa» y el formato que usa la app */
function ipwGraba(Z){
  var D = Z.D, x = Z.x, n = Z.n, L = Z.L, nombre = Z.nombre, listo = Z.listo, calF = Z.calF || null, r = D.r || {}, m = $('ipr-m'), mal = function(t){ m.className = 'msg mal'; m.textContent = t; try{ m.scrollIntoView({ block:'center' }); }catch(_s){} }, PA = ipwParaV(), para = PA[0] || '', eqt = ipwEqLista($('ipr-q').value), cod = $('ipr-c').value.trim(), rev = $('ipr-v').value.trim() || '01', fpu = /^\d{4}-\d\d-\d\d$/.test(($('ipr-f') || {}).value || '') ? $('ipr-f').value : '', tot = L.reduce(function(a, b){ return a + b[1].length; }, 0), fr = x ? x.f : ((ipwTodas().filter(function(i){ return i.n === para; })[0] || {}).fr || 'mensual');
  if(n.length < 3) return mal('Ponle un nombre de 3 letras o más.'); if(!tot) return mal('Marca al menos un punto que se revise.'); if(tot > IP_TOPE.puntos) return mal('Hasta 150 puntos por formato: divídelo en dos.'); if(L.length > IP_TOPE.bloques) return mal('Hasta 30 bloques.'); if(!x && ipwPropias().length >= IP_TOPE.formatos) return mal('Ya tienes 40 formatos de inspección: quita los que no uses.');
    var b = $('ipr-ok'), k = x ? x.k : 'mi-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), hoy = hoyISO(); b.disabled = true; m.className = 'msg gris'; m.textContent = 'Guardando…';
    /* el archivo original, tal cual, en «Formatos de la empresa» (si no se subió desde ahí) */
    var pdfB = D.base && (!D.mismo || D.sube) ? new File([D.base.bytes], (nombre || 'formato').replace(/[^A-Za-z0-9 ]/g, '') + '.pdf', { type:'application/pdf' }) : null, esPdf = D.f && /pdf$/i.test(D.f.name || '');
    if(D.mismo && !D.sube) calF = Object.assign({}, Z.cal, { url:x.cal.url }, x.cal.v === 3 ? { v:3 } : {}); var conCal = pdfB ? subirArchivoP('formatos', pdfB).then(function(u){ calF = Object.assign({}, Z.cal, { url:u }); D.uPdf = u; }) : Promise.resolve();
    var orig = conCal.then(function(){ return D.f && !D.id && !D.x ? (D.uPdf && esPdf ? Promise.resolve(D.uPdf) : subirArchivoP('formatos', D.f)).then(function(u){ var ext = (/\.([a-z0-9]{2,5})$/i.exec(D.f.name) || [0, ''])[1].toLowerCase(); return sbPostP('sst_doc', { empresa:YO.obra.id, hoja:'fmt-propio', nombre:(cod ? cod + ' ' : '') + n, url:u, nota:JSON.stringify({ c:cod, n:n, v:rev, f:hoy, g:'Inspecciones y check list', o:900, x:ext, t:D.f.size, ik:k, ip:para || '*' }) }); }).catch(function(){ return null; }) : null; });
    orig.then(function(){ return ipwCambia(function(o){
      o.propias = Array.isArray(o.propias) ? o.propias : []; o.insp = o.insp || {}; o.enl = o.enl || {}; var KP = PA.map(ipwNrm), v = null; if(eqt.length) o.propias.forEach(function(y){ if(y && y.k !== k && Array.isArray(y.eqt)) y.eqt = y.eqt.filter(function(t){ return eqt.indexOf(t) < 0; }); }); o.propias.forEach(function(y){ if(!y) return; if(y.k === k) v = y; if(PA.length) ipwPn(y, (y.pn || []).filter(function(z){ return KP.indexOf(ipwNrm(z)) < 0; })); }); KP.forEach(function(q){ delete o.enl[q]; });
      var g = { cal:calF || undefined, k:k, n:n, f:GES_FREQ[fr] ? fr : 'mensual', esc:$('ipr-e').value, b:L, pn:PA.slice(0, 30), sp:PA.length ? undefined : 1, eqt:eqt.length ? eqt : undefined, origen:x ? x.origen : (r.tipo || 'manual'), archivo:x ? x.archivo : (D.f ? D.f.name.slice(0, 120) : ''), creado:(v && v.creado) || hoy, cambiado:hoy, t:Date.now() };
      if(v) o.propias = o.propias.map(function(y){ return y && y.k === k ? g : y; }); else o.propias.push(g);
      var fi = o.insp[k] || { extra:[], fecha:hoy }, cambio = v && JSON.stringify([v.b, v.esc]) !== JSON.stringify([g.b, g.esc]); o.insp[k] = Object.assign({}, fi, { cod:cod, rev:(cambio && !g.cal && rev === (fi.rev || '')) ? ('0' + ((parseInt(rev, 10) || 0) + 1)).slice(-2) : rev, fecha:fpu || (cambio || !fi.fecha ? hoy : fi.fecha), fp:fpu ? 1 : undefined }); });
    }).then(function(){ cerrarHoja(); toast(PA.length ? 'Listo: ' + (PA.length === 1 ? '«' + para + '» ya se hace' : PA.length + ' inspecciones de tu programa ya se hacen') + ' con tu formato en la app.' : 'Listo: ya está en la app, en «No programadas».'); if(IPW.caja && IPW.caja.isConnected) ipwPinta(); if(listo) listo(k, para); }, function(){ b.disabled = false; mal('No se pudo guardar. Revisa tu conexión.'); });}
function calcoPts0(b){ return (b || []).reduce(function(a, z){ return a.concat((z && z[1]) || []); }, []); }
/* de qué equipo es un formato propio (lo mismo que ippEq* en la app) */
var IPW_EQ_G = { '*ele':['Todas las herramientas eléctricas', /^chk-(amoladora|taladro|sierra-circular|esmeril|pulidora|soldadora|extension|herr-electrica|tronzadora|demoledor)$/], '*man':['Todas las herramientas manuales', /^chk-(herr-manual|carretilla)$/], '*maq':['Todas las máquinas y vehículos', /^chk-(montacargas|maquinaria|camion|camioneta)$/], '*gru':['Todas las grúas', /^chk-(grua-torre|grua-movil|camion-grua|puente-grua)$/] };
function ipwEqTipos(){ return IPW_EQT.filter(function(t){ return t[0].charAt(0) !== '*'; }); }
function ipwEqLista(v){ return !v ? [] : (IPW_EQ_G[v] ? ipwEqTipos().filter(function(t){ return IPW_EQ_G[v][1].test(t[1]); }).map(function(t){ return t[0]; }) : [v]); }
function ipwEqDe(l){ l = l || []; return l.length === 1 ? l[0] : (l.length ? (Object.keys(IPW_EQ_G).filter(function(k){ return ipwEqLista(k).indexOf(l[0]) > -1; })[0] || l[0]) : ''); }
function ipwEqAdivina(n){ var k = ' ' + ipwNrm(n) + ' ', r = ''; ipwEqTipos().forEach(function(t){ var x = ipwNrm(t[0]); if(k.indexOf(' ' + x) > -1 && x.length > ipwNrm(r).length) r = t[0]; }); return r; }
function ipwEqOp(v){ return '<option value="">No es de un equipo</option><optgroup label="Por grupos">' + Object.keys(IPW_EQ_G).map(function(k){ return '<option value="' + k + '"' + (v === k ? ' selected' : '') + '>' + IPW_EQ_G[k][0] + '</option>'; }).join('') + '</optgroup><optgroup label="Un equipo">' + ipwEqTipos().map(function(t){ return t[0]; }).sort(function(a, b){ return a.localeCompare(b, 'es'); }).map(function(t){ return '<option' + (v === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</optgroup>'; }
function ipwNombre(f){ var base = String(f || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_+/g, ' ').trim(), m = /^([A-Za-z0-9]+(?:[-.][A-Za-z0-9]+)+)\s*[-–:.]?\s+(.+)$/.exec(base), v = /\b(?:v|rev)\.?\s*0*(\d{1,3})\s*$/i.exec(base); if(v) base = base.slice(0, v.index).trim(); var c = m && /\d/.test(m[1]) ? m[1].toUpperCase() : ''; if(c) base = base.slice(m[1].length).replace(/^[\s\-–:.]+/, ''); return { c:c, n:base.charAt(0).toUpperCase() + base.slice(1), v:v ? ('0' + v[1]).slice(-2) : '01' }; }
/* mis formatos de inspección */
function ipwMios(){
  _ipwCss(); var P = ipwPropias(); abrirHoja('Mis formatos de inspección', 'Se llenan en la app; los ve todo tu equipo', ipwViejosHtml() + (P.length ? '<ul class="ges-l">' + P.map(function(x, i){ var c = ipwCod(x.k); return '<li><div><b>' + esc(x.n) + '</b><small>' + esc(c.cod) + ' · v' + esc(c.rev) + ' · ' + ipwPuntos(x) + ' puntos · ' + ((x.eqt || []).length ? '🛠 ' + esc(x.eqt.length > 1 ? IPW_EQ_G[ipwEqDe(x.eqt)] ? IPW_EQ_G[ipwEqDe(x.eqt)][0] : x.eqt.join(', ') : x.eqt[0]) + ' · ' : '') + ((x.pn || []).length ? '📅 ' + esc(x.pn.join(', ')) : '⚡ no programadas') + (x.cal && x.cal.url && (x.cal.v || 1) < 3 ? ' · <b style="color:#8a5a12">Ábrelo: ahora se reconocen más casillas</b>' : '') + '</small>' + (x.cal ? '<label class="ipw-fp">Publicado el <input type="date" data-ifp="' + i + '" value="' + esc(c.fp ? c.fecha : '') + '"></label>' : '') + '</div><button type="button" class="bt sec chico" data-imi="' + i + '">Abrir</button></li>'; }).join('') + '</ul>' : '<p>Todavía no subes ninguno. Mientras tanto se usan los de OBRASST, con tu logo.</p>'), '<button type="button" class="bt" id="ipm-s">⬆ Subir mi formato</button>', { id:'ipw-mios' });
  Array.prototype.forEach.call(document.querySelectorAll('[data-ifp]'), function(b){ b.onchange = function(){ var x = P[+b.getAttribute('data-ifp')], v = b.value; if(v && !/^20\d\d-\d\d-\d\d$/.test(v)) return; b.disabled = true; ipwCambia(function(o){ o.insp = o.insp || {}; var c = ipwCod(x.k); o.insp[x.k] = Object.assign({ extra:[], cod:c.cod, rev:c.rev }, o.insp[x.k] || {}, v ? { fecha:v, fp:1 } : { fp:undefined }); }).then(function(){ b.disabled = false; toast(v ? 'Listo: la fecha sale en la cabecera de su PDF.' : 'Se quitó la fecha.'); }, function(){ b.disabled = false; toast('No se pudo guardar. Revisa tu conexión.'); }); }; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-imi]'), function(b){ b.onclick = function(){ ipwRevisar({ x:P[+b.getAttribute('data-imi')] }); }; }); if(document.querySelector('#ipw-mios [data-relee]')) document.querySelector('#ipw-mios [data-relee]').onclick = function(){ ipwRelee(this, ipwMios); }; $('ipm-s').onclick = function(){ ipwSubir(''); };
}
function _ipwCss(){
  if($('ipw-css')) return; var s = document.createElement('style'); s.id = 'ipw-css';
  s.textContent = '.ipw-ps{display:flex;flex-wrap:wrap;gap:7px;max-height:168px;overflow:auto;padding:2px}.ipw-ps button{font:inherit;font-size:13.5px;line-height:1.3;text-align:left;border:1.5px solid var(--raya2,#cbd6dd);background:var(--panel);color:var(--texto);border-radius:10px;padding:8px 12px;cursor:pointer;min-height:38px;max-width:100%}.ipw-ps button:hover{border-color:#0B2A3A}.ipw-ps button:focus-visible{outline:3px solid #F5B700;outline-offset:1px}.ipw-ps [aria-pressed=true]{background:#0B2A3A;border-color:#0B2A3A;color:#fff;font-weight:600}.ipw-ps [aria-pressed=true]:before{content:"✓ "}.ipw-su{border:1.5px solid #E3B341;background:#FFF9EA;color:#22323D;border-radius:14px;padding:16px 18px;margin:0 0 16px}.ipw-su>b{display:block;font-size:16px;color:#0B2A3A}.ipw-su>p{margin:3px 0 12px;color:#4F616D}.ipw-su label{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:6px 16px;align-items:center;margin:0;padding:8px 0;border-top:1px solid #EFDFB4;color:#22323D;font-weight:600}.ipw-su label small{display:block;font-weight:400;color:#5B6C78}.ipw-su label select{margin:0;width:100%}.ipw-su .bt{margin-top:12px}.ipw-su label .bt{margin:0;justify-self:start}.ipw-su.ok{border-color:#9CCDB0;background:#F1F9F4}.ipw-su.ok label{border-color:#D3E8DB}.ipw-su.ok label:first-child{border-top:0}@media(max-width:640px){.ipw-su label{grid-template-columns:minmax(0,1fr)}}.ges-bts{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.ipw-mes{min-width:130px;text-align:center;text-transform:capitalize}.ipw-av{margin:0 0 14px;font-size:14px}.ipw-av i{display:block;height:7px;border-radius:9px;background:var(--fondo);overflow:hidden;margin-top:6px}.ipw-av u{display:block;height:100%;background:var(--ok)}.ipw-l{list-style:none;margin:0;padding:0}.ipw-l li{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) minmax(0,1.35fr);gap:8px 18px;align-items:center;padding:13px 0;border-top:1px solid var(--raya)}.ipw-l li>div>small{display:block;color:var(--gris);font-size:12.5px;margin-top:2px}.ipw-l summary{cursor:pointer;color:#1F5FA8;font-size:12.5px;margin-top:4px}@media(max-width:820px){.ipw-l li{grid-template-columns:1fr}}.ipw-h{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0;font-size:13px}.ipw-hb{display:flex;gap:6px;margin-left:auto}' +
    '.ipw-v{display:flex;gap:10px;align-items:center;margin:0 0 4px}.ipw-v i{flex:1;height:6px;border-radius:9px;background:var(--fondo);overflow:hidden}.ipw-v u{display:block;height:100%;background:var(--ok)}.ipw-pf li{grid-template-columns:minmax(0,1fr) minmax(0,1.25fr) minmax(0,1.1fr);align-items:start}.ipw-pf .campo{margin:0}.ipw-pf .campo label{font-size:12.5px}.ipw-pf select{width:100%}@media(max-width:760px){.ipw-pf li{grid-template-columns:minmax(0,1fr)}}.ipw-f{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;text-align:left;font:inherit;font-size:13px;color:inherit;background:none;border:1px solid var(--raya);border-radius:9px;padding:6px 10px;cursor:pointer}.ipw-f:hover{border-color:#0B2A3A}.ipw-f small{color:#1F5FA8}' +
    '.ips{border-top:1px solid var(--raya);padding:12px 0}.ips:first-child{border-top:0}.ips summary{cursor:pointer}.ips summary span{display:block;color:var(--gris);font-size:13px;margin:2px 0 0 17px}.ips summary i{display:block;height:6px;border-radius:9px;background:var(--fondo);overflow:hidden;margin:7px 0 0 17px}.ips summary u{display:block;height:100%;background:var(--ok)}.ips>:not(summary){margin-left:17px}.ipw-op{border:1px solid var(--raya);border-radius:12px;padding:12px 14px;margin:0 0 8px}.ipw-op label{display:flex;gap:10px;align-items:flex-start;margin:0;cursor:pointer;color:inherit}.ipw-op input{width:auto;margin:3px 0 0}.ipw-op b{display:block;font-size:14.5px}.ipw-op small,.ipw-sub small{display:block;color:var(--gris);font-size:12.5px;font-weight:400}.ipw-op select{margin:8px 0 0}.ipw-sub{display:block;width:100%;text-align:left;font:inherit;color:inherit;border:2px dashed var(--raya2);border-radius:12px;background:var(--fondo);padding:13px 14px;cursor:pointer}' +
    '.ipw-mas{margin:0 0 14px}.ipw-mas summary{cursor:pointer;color:var(--gris);font-size:13.5px}.ipw-mas summary b{color:var(--azul,#1b5fa8);font-weight:600}.ipw-mas[open] summary{margin-bottom:12px}.ipw-lib{max-width:420px}.ipw-drop{display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center;border:2px dashed var(--raya2);border-radius:14px;padding:30px 16px;cursor:pointer;background:var(--fondo)}.ipw-drop i{font-style:normal;font-size:30px}.ipw-drop b{font-size:16px}.ipw-drop span{color:var(--gris);font-size:13px}.ipw-drop.sobre,.ipw-drop:hover,.ipw-drop:focus-visible{border-color:#0B2A3A}' +
    '.ipw-bl{margin:0 0 10px}.ipw-bl-c{display:flex;gap:8px;margin:0 0 6px}.ipw-bl-c input{margin:0;font-weight:600}.ipw-bl textarea{line-height:1.6}.ipw-tt{margin:8px 0 2px;font-size:15px}.ipw-fp{display:inline-flex;align-items:center;gap:8px;margin-top:6px;font-size:13px}.ipw-fp input{width:auto;min-height:34px;padding:4px 8px;font-size:13px}.ipw-tres{display:grid;grid-template-columns:1.3fr .5fr .9fr 1.3fr;gap:12px}@media(max-width:640px){.ipw-tres{grid-template-columns:1fr}}' +
    '.ges-dos{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:start}@media(max-width:640px){.ges-dos{grid-template-columns:1fr;gap:0}}.ges-l{list-style:none;margin:0;padding:0}.ges-l li{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 0;border-top:1px solid var(--raya)}.ges-l li:first-child{border-top:0}.ges-l small{display:block;color:var(--gris);font-size:12.5px;margin-top:2px}.ges-ay{color:#1F5FA8;font-size:12.5px}.ges-hist summary{cursor:pointer;margin:12px 0 8px;font-weight:600}' +
    '.insw-cl{display:flex;gap:4px;flex-wrap:wrap;margin:0 0 14px}.insw-cl button{font:inherit;font-size:14.5px;font-weight:600;border:1px solid var(--raya2);background:var(--panel);color:inherit;border-radius:99px;padding:9px 18px;cursor:pointer}.insw-cl .on{background:#0B2A3A;border-color:#0B2A3A;color:#fff}';
  document.head.appendChild(s);
}
/* ══ EL LECTOR DE FORMATOS: el mismo de la app (index.html, INSP-PROPIAS «3 · LEER EL ARCHIVO» y «4 · ENCONTRAR LOS PUNTOS»), copiado tal cual ══ */
/* ══ 3 · LEER EL ARCHIVO ══
   Todo se lleva a filas de celdas (una fila de Excel, una fila de una tabla de Word, un párrafo, un
   renglón del PDF partido donde hay mucho espacio) y de ahí inspDetectar saca los bloques y los puntos. */
function inspLeerArchivo(f){
  var nom = String((f && f.name) || ''), ext = ((nom.match(/\.([a-z0-9]{2,5})$/i) || [])[1] || '').toLowerCase();
  if(ext === 'xls') return Promise.reject('xls');
  if(ext === 'doc') return Promise.reject('doc');
  if(/^(jpe?g|png|webp|heic|heif|gif|bmp)$/.test(ext) || /^image\//.test(String(f.type || ''))) return Promise.reject('foto');
  return f.arrayBuffer().then(function(ab){
    var u8 = new Uint8Array(ab), tipo;
    if(u8.length > 3 && u8[0] === 0x25 && u8[1] === 0x50 && u8[2] === 0x44 && u8[3] === 0x46) tipo = 'pdf';
    else if(u8.length > 3 && u8[0] === 0x50 && u8[1] === 0x4B) tipo = 'zip';
    else if(u8.length > 1 && u8[0] === 0xD0 && u8[1] === 0xCF) return Promise.reject(ext === 'docx' || ext === 'doc' ? 'doc' : 'xls');
    else tipo = 'texto';
    if(tipo === 'pdf') return _ipPdfFilas(ab).then(function(fl){ var r = inspDetectar(fl, nom); r.tipo = 'pdf'; return r; });
    if(tipo === 'texto'){ var r0 = inspDetectar(_ipTextoFilas(_ipTexto(u8), ext), nom); r0.tipo = 'texto'; return r0; }
    return _ipUnzip(u8).then(function(z){
      if(z['word/document.xml']){ var r1 = inspDetectar(_ipDocxFilas(z), nom); r1.tipo = 'word'; return r1; }
      if(z['xl/workbook.xml'] || Object.keys(z).some(function(k){ return /^xl\/worksheets\//.test(k); })){
        /* la primera hoja (en el orden del libro) que tenga puntos; si ninguna, la que más */
        var mejor = null;
        _ipXlsxHojas(z).some(function(fl){ var r2 = inspDetectar(fl, nom); if(!mejor || r2.n > mejor.n) mejor = r2; return r2.n >= 3; });
        if(!mejor) mejor = inspDetectar([], nom);
        mejor.tipo = 'excel'; return mejor;
      }
      return Promise.reject('zip');
    });
  });
}
function _ipTexto(u8){
  try{ return new TextDecoder('utf-8', { fatal:true }).decode(u8); }catch(_u){}
  try{ return new TextDecoder('windows-1252').decode(u8); }catch(_w){ return ''; }
}
function _ipTextoFilas(txt, ext){
  return String(txt || '').replace(/^﻿/, '').split(/\r?\n/).map(function(l){
    if(ext === 'csv'){ var sep = (l.split(';').length > l.split(',').length) ? ';' : ','; return l.split(sep).map(function(c){ return c.replace(/^\s*"|"\s*$/g, ''); }); }
    var r = l.split(/\t/); if(r.length === 1) r.parrafo = true; return r;
  });
}
/* ── ZIP (xlsx, docx): el directorio central, y cada archivo con DecompressionStream ── */
function _ipUnzip(u8, solo){
  if(typeof DecompressionStream !== 'function') return Promise.reject('sin_unzip');
  var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), n = u8.length, fin = -1;
  for(var i = n - 22; i >= Math.max(0, n - 65557); i--) if(dv.getUint32(i, true) === 0x06054b50){ fin = i; break; }
  if(fin < 0) return Promise.reject('zip');
  var cuantos = dv.getUint16(fin + 10, true), off = dv.getUint32(fin + 16, true), out = {}, tareas = [], td = new TextDecoder('utf-8');
  var quiero = solo || /^(word\/document\.xml|xl\/workbook\.xml|xl\/sharedStrings\.xml|xl\/_rels\/workbook\.xml\.rels|xl\/worksheets\/[^\/]+\.xml)$/;
  for(var k = 0; k < cuantos && off + 46 <= n; k++){
    if(dv.getUint32(off, true) !== 0x02014b50) break;
    var met = dv.getUint16(off + 10, true), cs = dv.getUint32(off + 20, true), nl = dv.getUint16(off + 28, true),
        xl = dv.getUint16(off + 30, true), cl = dv.getUint16(off + 32, true), lo = dv.getUint32(off + 42, true);
    var nombre = td.decode(u8.subarray(off + 46, off + 46 + nl));
    off += 46 + nl + xl + cl;
    if(!quiero.test(nombre) || lo + 30 > n || dv.getUint32(lo, true) !== 0x04034b50) continue;
    var d0 = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
    tareas.push(_ipInflar(u8.subarray(d0, d0 + cs), met).then((function(nm){ return function(b){ out[nm] = td.decode(b); }; })(nombre)));
  }
  return Promise.all(tareas).then(function(){ return out; });
}
function _ipInflar(datos, met){
  if(met === 0) return Promise.resolve(datos);
  if(met !== 8) return Promise.reject('zip');
  try{
    var s = new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Response(s).arrayBuffer().then(function(ab){ return new Uint8Array(ab); });
  }catch(e){ return Promise.reject('sin_unzip'); }
}
function _ipXml(txt){ return new DOMParser().parseFromString(String(txt || ''), 'application/xml'); }
function _ipTag(el, nombre){ return [].slice.call(el.getElementsByTagNameNS('*', nombre)); }
/* ── Excel: las hojas en el orden del libro, cada una como filas de celdas (texto) ── */
function _ipXlsxHojas(z){
  var ss = [];
  if(z['xl/sharedStrings.xml']) _ipTag(_ipXml(z['xl/sharedStrings.xml']), 'si').forEach(function(si){
    ss.push(_ipTag(si, 't').map(function(t){ return t.textContent; }).join(''));
  });
  var orden = [];
  try{
    var rel = {}; _ipTag(_ipXml(z['xl/_rels/workbook.xml.rels'] || ''), 'Relationship').forEach(function(r){ rel[r.getAttribute('Id')] = String(r.getAttribute('Target') || '').replace(/^\/?(xl\/)?/, 'xl/'); });
    _ipTag(_ipXml(z['xl/workbook.xml'] || ''), 'sheet').forEach(function(s){
      var id = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      if(rel[id] && z[rel[id]]) orden.push(rel[id]);
    });
  }catch(_r){}
  Object.keys(z).filter(function(k){ return /^xl\/worksheets\/[^\/]+\.xml$/.test(k) && orden.indexOf(k) < 0; }).sort().forEach(function(k){ orden.push(k); });
  return orden.map(function(k){
    var filas = [];
    _ipTag(_ipXml(z[k]), 'row').slice(0, 3000).forEach(function(row){
      var fila = [];
      _ipTag(row, 'c').forEach(function(c){
        var ref = String(c.getAttribute('r') || ''), col = 0, m = ref.match(/^([A-Z]+)/);
        if(m) for(var i = 0; i < m[1].length; i++) col = col * 26 + (m[1].charCodeAt(i) - 64);
        var t = c.getAttribute('t'), v = (_ipTag(c, 'v')[0] || {}).textContent || '', tx = '';
        if(t === 's') tx = ss[parseInt(v, 10)] || '';
        else if(t === 'inlineStr') tx = _ipTag(c, 't').map(function(x){ return x.textContent; }).join('');
        else tx = v;
        if(col) fila[col - 1] = tx; else fila.push(tx);
      });
      for(var j = 0; j < fila.length; j++) if(fila[j] === undefined) fila[j] = '';
      filas.push(fila);
    });
    return filas;
  });
}
/* ── Word: los párrafos (uno por fila) y las tablas (una fila por fila), en su orden ── */
function _ipDocxFilas(z){
  var d = _ipXml(z['word/document.xml']), cuerpo = _ipTag(d, 'body')[0], filas = [];
  function texto(el){
    var t = '';
    (function rec(x){ [].forEach.call(x.childNodes, function(ch){
      var ln = ch.localName;
      if(ln === 't') t += ch.textContent; else if(ln === 'tab' || ln === 'br' || ln === 'cr') t += ' ';
      else if(ln === 'p' && t && !/\s$/.test(t)){ rec(ch); t += ' '; }
      else if(ch.childNodes && ch.childNodes.length) rec(ch);
    }); })(el);
    return t;
  }
  function recorrer(nodo){
    [].forEach.call(nodo.childNodes, function(ch){
      var ln = ch.localName;
      if(ln === 'p'){
        var f = [texto(ch)]; f.parrafo = true;
        /* lista numerada o con viñetas de Word: el número no está en el texto */
        if(_ipTag(ch, 'numPr').length) f.lista = true;
        var est = (_ipTag(ch, 'pStyle')[0] || { getAttribute:function(){ return ''; } }).getAttribute('w:val') || '';
        if(/^(heading|t[ií]tulo|ttulo)/i.test(est)) f.titulo = true;
        filas.push(f);
      } else if(ln === 'tbl'){
        [].forEach.call(ch.childNodes, function(tr){
          if(tr.localName !== 'tr') return;
          var f = [];
          [].forEach.call(tr.childNodes, function(tc){ if(tc.localName === 'tc') f.push(texto(tc)); });
          f.tabla = true; filas.push(f);
        });
      } else if(ln === 'sdt' || ln === 'sdtContent' || ln === 'customXml') recorrer(ch);
    });
  }
  if(cuerpo) recorrer(cuerpo);
  return filas;
}
/* ── PDF (con texto): cada renglón, partido en celdas donde hay mucho espacio ── */
function _ipPdfFilas(ab){
  if(typeof pdfjsA !== 'function') return Promise.reject('pdf');
  return pdfjsA().then(function(lib){ return lib.getDocument({ data:new Uint8Array(ab), isEvalSupported:false }).promise; }).then(function(doc){
    var n = Math.min(doc.numPages || 0, 25), filas = [], cad = Promise.resolve();
    for(var p = 1; p <= n; p++) (function(p){
      cad = cad.then(function(){ return doc.getPage(p).then(function(pg){ return pg.getTextContent(); }).then(function(tc){ _ipPdfPagina(tc.items || [], filas); }); });
    })(p);
    return cad.then(function(){ try{ doc.destroy(); }catch(_d){} if(!filas.length) return Promise.reject('pdf_sin_texto'); return filas; });
  }, function(e){ return Promise.reject(e === 'pdf_sin_texto' ? e : 'pdf'); });
}
function _ipPdfPagina(items, filas){
  var its = items.filter(function(it){ return it && it.str && String(it.str).trim(); }).map(function(it){
    var tr = it.transform || [1, 0, 0, 1, 0, 0];
    return { s:String(it.str), x:tr[4], y:tr[5], w:it.width || 0, h:Math.abs(tr[3]) || it.height || 10 };
  });
  its.sort(function(a, b){ return (Math.abs(b.y - a.y) > 1 ? b.y - a.y : a.x - b.x); });
  var lineas = [];
  its.forEach(function(it){
    var l = lineas.length ? lineas[lineas.length - 1] : null;
    if(l && Math.abs(l.y - it.y) <= Math.max(2, Math.min(l.h, it.h) * 0.5)) l.items.push(it);
    else lineas.push({ y:it.y, h:it.h, items:[it] });
  });
  lineas.forEach(function(l){
    l.items.sort(function(a, b){ return a.x - b.x; });
    var celdas = [], cur = null, fin = 0;
    l.items.forEach(function(it){
      var gap = it.x - fin;
      if(cur !== null && gap <= Math.max(12, it.h * 1.8)) cur += (gap > it.h * 0.12 && !/\s$/.test(cur) && !/^\s/.test(it.s) ? ' ' : '') + it.s;
      else { if(cur !== null) celdas.push(cur); cur = it.s; }
      fin = it.x + it.w;
    });
    if(cur !== null) celdas.push(cur);
    if(celdas.length === 1) celdas.parrafo = true;
    filas.push(celdas);
  });
}

/* ══ 4 · ENCONTRAR LOS PUNTOS (sin pantalla: se prueba sola) ══
   filas: [[celda, celda…], …] (y a veces .parrafo, .tabla, .lista, .titulo). Devuelve
   { nombre, esc, bloques:[[título, [puntos]]], n, ignorado:[textos], cortado }. */
var _IP_MARCA = /^(c|nc|n\/?c|na|n\/?a|n\.a\.?|si|sí|no|x|✓|✔|✗|☐|□|■|○|●|b|r|m|ok|-|—|–|\(\s*\)|\[\s*\]|_+)$/i;
var _IP_COL = /^(n[°ºo.]?|n\.?\s?[°º]|nro\.?|n[uú]m(ero)?\.?|[ií]tems?|#|c|nc|na|n\/a|si|sí|no|cumple|no cumple|no aplica|bueno|regular|malo|b|r|m|observaci[oó]n(es)?|obs\.?|comentarios?|descripci[oó]n|aspectos?( a (inspeccionar|verificar|evaluar|revisar))?|criterios?( de (inspecci[oó]n|evaluaci[oó]n|verificaci[oó]n))?|puntos?( de (inspecci[oó]n|verificaci[oó]n|control))?( a verificar)?|requisitos?|condici[oó]n(es)?|estado|verificaci[oó]n|evaluaci[oó]n|resultado|calificaci[oó]n|acci[oó]n(es)? correctivas?|medidas? correctivas?|responsable|fecha|plazo|conforme|no conforme|elementos?( a inspeccionar)?|partes?|componentes?|detalle|preguntas?|puntaje|valor|lista de verificaci[oó]n|cumplimiento)$/i;
var _IP_ADMIN = /^(firmas?|nombres?( y apellidos?)?|apellidos?( y nombres?)?|fecha|hora|cargo|dni|d\.n\.i\.?|empresa|raz[oó]n social|ruc|obra|proyecto|lugar|sede|[aá]rea|frente|elaborado( por)?|revisado( por)?|aprobado( por)?|c[oó]digo|versi[oó]n|revisi[oó]n|p[aá]gina|p[aá]g\.?|inspector|inspeccionado por|realizado por|supervisor( de [a-záéíóú]+)?|responsable( del? [aá]rea)?|leyenda|notas?|observaciones( generales)?|comentarios( generales)?|conclusi[oó]n(es)?|recomendaci[oó]n(es)?|frecuencia|turno|vigencia|fecha de (emisi[oó]n|inspecci[oó]n|revisi[oó]n)|marca|modelo|serie|n[°º] de (serie|placa)|placa|ubicaci[oó]n|actividad|tipo de inspecci[oó]n|v[°º]\s?b[°º]|visto bueno)\b/i;
function _ipNorm(s){ return String(s == null ? '' : s).replace(/[ \s]+/g, ' ').trim(); }
function _ipMayus(s){
  var l = String(s).replace(/[^A-Za-zÁÉÍÓÚÑÜáéíóúñü]/g, ''); if(l.length < 3) return false;
  return l.replace(/[^A-ZÁÉÍÓÚÑÜ]/g, '').length / l.length >= 0.8;
}
function inspDetectar(filas, archivo){
  var ents = [], ign = [], hayB = false, dentroTabla = false;
  (filas || []).forEach(function(fila){
    if(!fila) return;
    var celdas = [].slice.call(fila).map(_ipNorm).filter(Boolean);
    if(!celdas.length) return;
    /* la fila de los títulos de las columnas: ahí se sabe la escala */
    if(celdas.length >= 2 && celdas.every(function(c){ return _IP_COL.test(c) || _IP_MARCA.test(c); })){
      if(celdas.some(function(c){ return /^(b|bueno)$/i.test(c); }) && celdas.some(function(c){ return /^(m|malo)$/i.test(c); })) hayB = true;
      /* una tabla nueva empieza un bloque nuevo (si el de antes ya tenía puntos) */
      dentroTabla = true; ign.push(celdas.join(' · ')); ents.push({ corte:true }); return;
    }
    var num = '', tx = [];
    celdas.forEach(function(c){
      if(_IP_MARCA.test(c)) return;
      if(!num && /^(\d{1,3}([.,]\d{1,3})*[.)]?|[ivxlc]{1,5}[.)])$/i.test(c)){ num = c; return; }
      tx.push(c);
    });
    if(!tx.length) return;
    var t = tx[0];
    if(tx.length >= 2){
      /* «Barandas» | «Tiene baranda superior e intermedia…» → «Barandas: tiene…»; si no, la más larga */
      if(tx[0].length <= 40 && tx[1].length >= 12 && !_IP_COL.test(tx[1]) && !_IP_ADMIN.test(tx[0])) t = tx[0].replace(/[:.\s]+$/, '') + ': ' + tx[1];
      else t = tx.reduce(function(a, b){ return b.length > a.length ? b : a; });
    }
    /* el número o la viñeta de adelante: «1.», «1.1», «a)», «IV.», «•», «☐» (seguido de un espacio: «1.5 m» no es un número de punto… salvo «1.5 m», que se pierde) */
    var mm = t.match(/^(\d{1,3}(?:[.,]\d{1,3})+[.)-]?|\d{1,3}[.)-]|[ivxlc]{1,5}[.)-]|[a-z][.)]|[-–•●▪◦·*➢►✓✔]|☐|□|\[\s?\])(?=\s|$)\s*/i);
    if(mm && (mm[1].length > 1 || /[.)\-–•●▪◦·*➢►✓✔☐□\]]/.test(mm[1]))){ if(!num) num = mm[1]; t = t.slice(mm[0].length); }
    /* lo que va al final para marcar: «… SI NO NA», «( ) SI ( ) NO», «☐ C ☐ NC», «______» */
    t = t.replace(/((\s+(\(\s*\)|\[\s*\]|☐|□)?\s*(si|sí|no|c|nc|na|n\/a|b|r|m)){2,}|(\s*(\(\s*\)|\[\s*\]|☐|□)\s*(si|sí|no|c|nc|na|n\/a|b|r|m)?)+)\s*$/i, '');
    var conRaya = /_{3,}|\.{4,}|…{2,}/.test(t);
    t = _ipNorm(t.replace(/[\s_.…]{3,}$/, ''));
    if(t.length < 3 || !/[A-Za-zÁÉÍÓÚÑáéíóúñ]{2}/.test(t)){ if(t) ign.push(t); return; }
    if(/^[A-ZÑ]{1,3}\s*[=:]\s*\S/.test(t) && t.length <= 70){ ign.push(t); return; }
    /* la leyenda («C = Cumple, NC = No cumple…») y lo que empieza como «Nota:», «Elaborado por:»… */
    if((t.match(/\b[A-ZÑ]{1,3}\s*=\s*\S/g) || []).length >= 2 ||
       /^(leyenda|notas?|observaciones( generales)?|comentarios( generales)?|conclusi[oó]n(es)?|recomendaci[oó]n(es)?|elaborado( por)?|revisado( por)?|aprobado( por)?|v[°º]\s?b[°º])\s*:/i.test(t)){ ign.push(t); return; }
    if(_IP_COL.test(t)){ ign.push(t); return; }
    var dosPuntos = /:\s*$/.test(t);
    if(_IP_ADMIN.test(t) && (t.length <= 28 || dosPuntos || conRaya)){ ign.push(t); return; }
    if(conRaya && t.length <= 60){ ign.push(t); return; }
    /* un título: el estilo de Word, o en MAYÚSCULAS y corto (si no lleva número: los formatos que escriben sus
       puntos en mayúsculas los numeran), o corto y con dos puntos al final */
    var titulo = !!fila.titulo || (_ipMayus(t) && t.length <= 90 && !/\?\s*$/.test(t) && !num) || (dosPuntos && t.length <= 60 && !/\?/.test(t));
    ents.push({ t:t.replace(/[:\s]+$/, ''), num:num, titulo:titulo, fuerte:!!(num || fila.lista || fila.tabla || (fila.length > 1 && !fila.parrafo) || dentroTabla), parrafo:!!fila.parrafo && !fila.lista && !num });
  });
  /* con puntos «1.1, 1.2…», los «1., 2.» de arriba son los títulos de sus bloques */
  if(ents.some(function(e){ return !e.corte && !e.titulo && /^\d+[.,]\d+/.test(e.num); }))
    ents.forEach(function(e){ if(!e.corte && !e.titulo && /^\d+[.)]?$/.test(e.num) && e.t.length <= 90) e.titulo = true; });
  /* si hay puntos claros (numerados, en lista o en tabla), los párrafos largos sueltos son explicación, no puntos */
  var fuertes = ents.filter(function(e){ return !e.corte && !e.titulo && e.fuerte; }).length;
  if(fuertes >= 3) ents = ents.filter(function(e){
    if(!e.corte && !e.titulo && !e.fuerte && e.parrafo && (e.t.length > 110 || e.t.split(' ').length > 16)){ ign.push(e.t); return false; }
    return true;
  });
  var bloques, nombre, n, cortado;
  function armar(todoPunto){
    var cur = null, vistos = {};
    bloques = []; nombre = ''; n = 0; cortado = false;
    ents.forEach(function(e){
      if(e.corte){ if(cur && cur[1].length) cur = null; return; }
      if(e.titulo){
        if(!nombre && !bloques.some(function(b){ return b[1].length; }) && /inspecci|check|lista de|formato|registro|verificaci|control/i.test(e.t)){ nombre = e.t; return; }
        if(!todoPunto){ cur = [e.t.slice(0, 80), []]; bloques.push(cur); return; }
      }
      if(!cur){ cur = ['', []]; bloques.push(cur); }
      var k = e.t.toLowerCase(); if(vistos[k]) return; vistos[k] = 1;
      if(n >= IP_TOPE.puntos){ cortado = true; return; }
      cur[1].push(e.t.slice(0, IP_TOPE.largo)); n++;
    });
  }
  armar(false);
  /* todo salió como título (el formato escribe sus puntos en MAYÚSCULAS y sin número): son puntos */
  if(!n && ents.filter(function(e){ return !e.corte; }).length >= 3) armar(true);
  bloques.forEach(function(b){ if(!b[1].length && b[0]) ign.push(b[0]); });
  bloques = bloques.filter(function(b){ return b[1].length; }).slice(0, IP_TOPE.bloques);
  if(!nombre){
    nombre = String(archivo || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
    if(nombre) nombre = nombre.charAt(0).toUpperCase() + nombre.slice(1);
  }
  return { nombre:nombre.slice(0, 100), esc:hayB ? 'BRM' : 'CNCNA', bloques:bloques, n:n, ignorado:ign.slice(0, 80), cortado:cortado };
}

