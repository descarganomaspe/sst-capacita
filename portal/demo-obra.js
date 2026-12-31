/* OBRASST · portal/demo-obra.js · 01/12/2026
   LA OBRA DE EJEMPLO COMPLETA (Marcelo: «necesito ver todo… coloca datos falsos, personas falsas, QR falsos, para que se
   entienda la dinámica, el reporte de epp, consumo de epp, matriz de capacitaciones… que se vea real. Y así en todos los
   planes»). Se abre con obrasstapp.com/?demo=obra&plan=gestion (prevencionista · ssoma · gestion · central · corporativo).
   Es el portal de verdad, sección por sección, con una obra inventada que vive SOLO en este navegador:
     · el servidor no se toca: las llamadas a Supabase las contesta este archivo, con sus tablas en memoria;
     · la sesión real de quien lo abre no se toca: el localStorage de la demo va aparte (sessionStorage, «demo:»);
     · lo que se registra en la demo se guarda en esa pestaña y se borra al cerrarla o con «Reiniciar el ejemplo».
   Las personas, DNI, empresas, RUC y fotos son inventados (los DNI empiezan con 7 y no existen en RENIEC). */
(function(){
  'use strict';
  var Q = location.search || '';
  var MD = /[?&]demo=(obra|central|mandante|estado|fiscalizacion)(&|$)/.exec(Q); if(!MD) return;
  /* BASE: las obras de ejemplo del Control de contratistas, Mandante y Estado (central.js, demo-arriba.js) usan esta obra para
     las secciones de la propia empresa (Inspecciones, Reportes, EPP…): las mismas pantallas de Gestión SST, con estos datos */
  var BASE = MD[1] !== 'obra';
  var PLANES = ['prevencionista', 'ssoma', 'gestion'];
  var plan = ((Q.match(/[?&]plan=([a-z]+)/) || [])[1] || 'gestion'); if(PLANES.indexOf(plan) < 0) plan = 'gestion';
  window.OBRASST_DEMO = { plan:plan, base:BASE };

  /* ── 1 · el almacenamiento de la demo, aparte del de verdad ── */
  var SS = window.sessionStorage, LS = window.localStorage, P = 'demo:' + (BASE ? 'base' : plan) + ':';
  var _get = Storage.prototype.getItem, _set = Storage.prototype.setItem, _rem = Storage.prototype.removeItem, _key = Storage.prototype.key, _clr = Storage.prototype.clear;
  function esLS(s){ return s === LS; }
  function misLlaves(){ var o = []; for(var i = 0; i < SS.length; i++){ var k = _key.call(SS, i); if(k && k.indexOf(P) === 0) o.push(k.slice(P.length)); } return o; }
  Storage.prototype.getItem = function(k){ return esLS(this) ? _get.call(SS, P + k) : _get.call(this, k); };
  Storage.prototype.setItem = function(k, v){ return esLS(this) ? _set.call(SS, P + k, String(v)) : _set.call(this, k, v); };
  Storage.prototype.removeItem = function(k){ return esLS(this) ? _rem.call(SS, P + k) : _rem.call(this, k); };
  Storage.prototype.key = function(i){ return esLS(this) ? (misLlaves()[i] || null) : _key.call(this, i); };
  Storage.prototype.clear = function(){ if(esLS(this)){ misLlaves().forEach(function(k){ _rem.call(SS, P + k); }); return; } return _clr.call(this); };
  try{ Object.defineProperty(Storage.prototype, 'length', { configurable:true, get:function(){ if(esLS(this)) return misLlaves().length; var n = 0; while(_key.call(this, n) !== null) n++; return n; } }); }catch(e){}

  /* ── 2 · un azar que siempre sale igual (la obra es la misma cada vez que se abre) ── */
  var semilla = 20261201;
  function az(){ semilla = (semilla * 1664525 + 1013904223) % 4294967296; return semilla / 4294967296; }
  function ent(a, b){ return a + Math.floor(az() * (b - a + 1)); }
  function uno(l){ return l[Math.floor(az() * l.length)]; }
  function uuid(n){ var h = ('00000000' + (n >>> 0).toString(16)).slice(-8); return 'de300000-0000-4000-8000-0000' + h; }
  var nid = 1000; function id(){ return uuid(++nid); }
  function dos(n){ return (n < 10 ? '0' : '') + n; }
  var HOY = new Date(); /* la hora del navegador, la misma con que el portal dice «hoy» */
  function dia(menos){ var d = new Date(HOY.getFullYear(), HOY.getMonth(), HOY.getDate() - menos, 12); return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); }
  function local(diaIso, h, m){ var a = diaIso.split('-'); return new Date(+a[0], +a[1] - 1, +a[2], h, m || 0).getTime(); }
  function msDe(diaIso, h, m){ return local(diaIso, h, m); }
  /* lo de hoy nunca queda en el futuro: si la hora todavía no llega, se registró hace un rato */
  function iso(diaIso, h){ var t = local(diaIso, h || 9, 0); if(t > Date.now()) t = Date.now() - ent(10, 120) * 60000; return new Date(t).toISOString(); }
  var ORIGEN = location.origin + location.pathname.replace(/[^\/]*$/, '');
  var FOTO = function(n){ return ORIGEN + 'central-demo/' + n + '.jpg'; };
  var PDF = ORIGEN + 'central-demo/documento-ejemplo.pdf';

  /* ── 3 · la obra ── */
  var OID = uuid(1), COD = 'DEMO-OBR';
  var EMP = 'Constructora Andina del Sur S.A.C. (ejemplo)', OBRA_N = 'Residencial Los Olivos · Torres A y B (ejemplo)';
  var CONTRATAS = ['', 'Encofrados Lima S.A.C. (ejemplo)', 'Instalaciones Eléctricas Rímac E.I.R.L. (ejemplo)', 'Acabados del Pacífico S.A.C. (ejemplo)'];
  var FRENTES = ['Torre A', 'Torre B', 'Sótano', 'Almacén'];
  var NOM = ['Luis', 'Jorge', 'Carlos', 'Pedro', 'Miguel', 'José', 'Juan', 'Víctor', 'Raúl', 'César', 'Walter', 'Edwin', 'Hugo', 'Óscar', 'Iván', 'Wilmer', 'Rosa', 'Ana', 'Nilda', 'Carmen', 'Julio', 'Elmer', 'Frank', 'Henry'];
  var APE = ['Quispe', 'Huamán', 'Mamani', 'Flores', 'Rojas', 'Torres', 'Díaz', 'Vargas', 'Ramos', 'Castillo', 'Chávez', 'Mendoza', 'Paredes', 'Salazar', 'Condori', 'Ccori', 'Ticona', 'Apaza', 'Gutiérrez', 'Cárdenas', 'Rivera', 'Espinoza', 'Medina', 'Aguilar'];
  var PUESTOS = [['Operario', 14], ['Oficial', 9], ['Peón', 9], ['Fierrero', 4], ['Encofrador', 4], ['Electricista', 3], ['Gasfitero', 2], ['Soldador', 2], ['Operador de grúa', 1],
                 ['Capataz', 2], ['Maestro de obra', 1], ['Almacenero', 1], ['Ingeniero residente', 1], ['Ingeniero de campo', 2], ['Supervisor SST', 1], ['Prevencionista de riesgos', 1]];
  var TRAB = [], k = 0, USADOS = {};
  PUESTOS.forEach(function(pu){
    for(var i = 0; i < pu[1]; i++){
      k++;
      var c = /Ingeniero|Supervisor|Prevencionista|Almacenero|Maestro/.test(pu[0]) ? '' : (pu[0] === 'Electricista' ? CONTRATAS[2] : (pu[0] === 'Encofrador' ? CONTRATAS[1] : (k % 7 === 0 ? CONTRATAS[3] : uno(['', '', '', CONTRATAS[1]]))));
      var nom; do { nom = uno(APE) + ' ' + uno(APE) + ', ' + uno(NOM) + ' (ejemplo)'; } while(USADOS[nom] || nom.split(' ')[0] === nom.split(' ')[1]); USADOS[nom] = 1;
      var t = { id:uuid(100 + k), duenio:OID, ext:'T' + k, nombre:nom, dni:String(70000000 + k * 13711), puesto:pu[0], area:FRENTES[k % 4], ubicacion:FRENTES[k % 4],
        estatus:k === 61 ? 'cesado' : 'activo', creado:iso(dia(200 - k)), sangre:uno(['O+', 'O+', 'O+', 'A+', 'B+', 'O-']), emergencia:'9' + (10000000 + k * 739021 % 89999999),
        emer_quien:uno(['Esposa', 'Madre', 'Hermano', 'Padre']), td:'DNI', contrata:c, ingreso:dia(ent(20, 240)), proyecto:OBRA_N, verificado:true,
        ind_ok:iso(dia(ent(15, 200))), historial:[], estatus_desde:dia(ent(10, 200)), foto_url:null, almacenero:pu[0] === 'Almacenero' };
      t._alto = /Operario|Fierrero|Encofrador|Soldador|Electricista|Oficial/.test(pu[0]);
      TRAB.push(t);
    }
  });
  var ACT = TRAB.filter(function(t){ return t.estatus === 'activo'; });
  var YO_N = 'Rojas Paredes, Ana (ejemplo)';

  /* ── 4 · las tablas ── */
  var T = {};
  T.sst_trabajador = TRAB.map(function(t){ var o = {}; for(var x in t) if(x.charAt(0) !== '_') o[x] = t[x]; return o; });

  /* capacitaciones con su examen: la mayoría al día, algunas que faltan (para que la matriz tenga qué mostrar) */
  var TEMAS = [['Inducción de seguridad', 1], ['Uso correcto de EPP', 1], ['Orden y limpieza', 0.9], ['Trabajos en altura', 'alto'], ['Riesgo eléctrico', 0.6], ['Uso de extintores', 0.8],
               ['Manejo de materiales peligrosos (MATPEL)', 0.7], ['Excavaciones y zanjas', 0.55], ['Primeros auxilios', 0.5], ['IPERC continuo', 0.75]];
  T.sst_constancia = []; var folio = 1;
  ACT.forEach(function(t){
    TEMAS.forEach(function(tm){
      var p = tm[1] === 'alto' ? (t._alto ? 0.9 : 0) : tm[1];
      if(az() > p) return;
      var tot = 10, pun = ent(7, 10), f = dia(ent(3, 160));
      T.sst_constancia.push({ id:id(), empresa:OID, trabajador:t.nombre, dni:t.dni, cargo:t.puesto, tipo:'evaluacion', tema:tm[0], resultado:'aprobado', folio:'CAP-' + ('000' + folio++).slice(-4),
        fecha:f, subido:iso(f, 16), puntaje:pun, total:tot, minimo:7, detalle:{ evaluador:YO_N, horas:1, modalidad:uno(['virtual', 'presencial']) }, firma:null, firmado:iso(f, 16), ubicacion:t.ubicacion });
    });
  });

  /* el EPP: el kardex de seis meses, con su consumo (cambio y pérdida) */
  var EPP = [['Casco de seguridad', 'UND', 0.05], ['Lentes de seguridad', 'UND', 0.45], ['Guantes de cuero', 'PAR', 1.1], ['Guantes de nitrilo', 'PAR', 0.4], ['Botas de seguridad', 'PAR', 0.07],
             ['Tapones auditivos', 'PAR', 0.9], ['Respirador media cara', 'UND', 0.12], ['Chaleco reflectivo', 'UND', 0.06], ['Arnés de cuerpo entero', 'UND', 0.03]];
  T.sst_kardex = [];
  ACT.forEach(function(t){
    var ing = t.ingreso < dia(180) ? dia(180) : t.ingreso;
    EPP.forEach(function(e){
      if(e[0] === 'Arnés de cuerpo entero' && !t._alto) return;
      T.sst_kardex.push({ id:id(), duenio:OID, ext:'K' + nid, trabajador:t.dni, trab_nombre:t.nombre, epp:e[0], tipo:'N', fecha:ing, cantidad:1, unidad:e[1], firma:'demo', creado:iso(ing), actividad:t.puesto, lugar:'Almacén de obra', ubicacion:t.ubicacion });
      for(var m = 0; m < 6; m++){
        if(az() < e[2] * (m < 2 ? 1.25 : 1)){
          var f = dia(ent(m * 30, m * 30 + 29)); if(f < ing) continue;
          T.sst_kardex.push({ id:id(), duenio:OID, ext:'K' + nid, trabajador:t.dni, trab_nombre:t.nombre, epp:e[0], tipo:az() < 0.12 ? 'P' : 'C', fecha:f, cantidad:1, unidad:e[1], firma:'demo', creado:iso(f), actividad:t.puesto, lugar:'Almacén de obra', ubicacion:t.ubicacion });
        }
      }
    });
  });
  ACT.slice(10, 19).forEach(function(t, i){ var e = EPP[[2, 1, 5, 2, 3, 1, 2, 5, 6][i]]; T.sst_kardex.push({ id:id(), duenio:OID, ext:'KH' + i, trabajador:t.dni, trab_nombre:t.nombre, epp:e[0], tipo:i === 4 ? 'P' : 'C', fecha:dia(0), cantidad:1, unidad:e[1], firma:'demo', creado:iso(dia(0), 7), actividad:t.puesto, lugar:'Almacén de obra', ubicacion:t.ubicacion }); });
  /* 31/12/2026 · la declaración de firma: casi todos ya la firmaron */
  T.sst_firma_decl = ACT.filter(function(t, i){ return i % 5; }).map(function(t, i){ var f = iso(dia(20 + i % 12), 7), n = i % 17 === 3; return { id:id(), empresa:OID, trabajador:t.id, ext:t.ext, nombre:t.nombre, doc:t.dni, cargo:t.puesto, estado:n ? 'negada' : 'firmada', canal:i % 3 ? 'app' : 'pantalla', version:'FE-1', cuando:f, creado:f, quien_nombre:YO_N, firma:{ h:380, p:[[120, 250, 200, 120, 260, 260, 340, 140, 420, 250, 520, 180, 700, 210, 860, 170]] } }; });
  T.sst_epp_pedido = ACT.slice(0, 6).map(function(t, i){ return { id:id(), empresa:OID, ext:'EP' + i, trabajador:t.id, t_ext:t.ext, t_nombre:t.nombre, t_doc:t.dni, t_puesto:t.puesto,
    epp:uno(['Guantes de cuero', 'Lentes de seguridad', 'Tapones auditivos', 'Botas de seguridad']), cantidad:1, talla:uno(['M', 'L', '41', '42']), tipo:'cambio', motivo:'Desgaste por uso', para:dia(-2), estado:i < 3 ? 'pendiente' : 'entregado', creado:iso(dia(i + 1)) }; });

  /* el tareo y las horas hombre: 4 meses de días hábiles */
  T.sst_estado = []; T.sst_hht = [];
  for(var d = 120; d >= 0; d--){
    var di = dia(d), wd = new Date(di + 'T12:00:00Z').getUTCDay(); if(wd === 0) continue;
    var pres = {}, nOb = 0, nSt = 0;
    ACT.forEach(function(t, i){
      if(t.ingreso > di || az() < 0.06) return;
      var e = msDe(di, 7, ent(15, 35)), s = msDe(di, wd === 6 ? 13 : 17, ent(0, 30));
      if(e > Date.now()) return;
      pres[t.dni] = { n:t.nombre, d:t.dni, m:s > Date.now() ? [[e, 'e', 'qr']] : [[e, 'e', 'qr'], [s, 's', 'qr']], x:[] };
      if(/Ingeniero|Supervisor|Prevencionista|Almacenero/.test(t.puesto)) nSt++; else nOb++;
    });
    T.sst_estado.push({ empresa:OID, clave:'tareo_' + di, valor:{ v:1, p:pres }, actualizado:iso(di, 18), quien:YO_N });
    var hd = wd === 6 ? 5 : 9;
    T.sst_hht.push({ id:id(), duenio:OID, fecha:di, ob_n:nOb, ob_h:hd, st_n:nSt, st_h:hd, hhc:wd === 1 ? Math.round((nOb + nSt) * 0.25) : 0, creado:iso(di, 18), hhc_ob:0, hhc_st:0, lugar:OBRA_N, ob_entrada:'07:30', ob_salida:wd === 6 ? '13:00' : '17:00', st_entrada:'07:30', st_salida:'17:30' });
  }
  T.sst_estado.push({ empresa:OID, clave:'tareo_cfg', valor:{ refri:60, refriDesde:6, jor:8, maxDia:12, maxSem:60 }, actualizado:iso(dia(90)), quien:YO_N });

  /* reportes de actos y condiciones, con su foto del antes y del después */
  var FOT = [['baranda', 'Baranda perimetral retirada en losa del piso 4', 'condicion'], ['andamio', 'Andamio sin plataforma completa ni rodapié', 'condicion'], ['cable', 'Cable eléctrico sin canalizar cruzando el pase', 'condicion'],
             ['extintor', 'Extintor sin señalización y con carga vencida', 'condicion'], ['hueco', 'Abertura en losa sin tapa ni señal', 'condicion'], ['orden', 'Material y desmonte acumulado en la circulación', 'condicion'],
             ['tablero', 'Tablero eléctrico abierto y sin rotular', 'condicion'], ['zanja', 'Zanja sin entibado ni baranda', 'condicion']];
  var ACTOS = ['Trabajador en altura sin enganchar su línea de vida', 'Operario sin lentes al usar la amoladora', 'Personal sin casco en zona de izaje', 'Uso del celular operando el montacargas', 'Retiro de la guarda de la sierra circular'];
  T.sst_reporte = [];
  for(var r = 0; r < 26; r++){
    var esC = r % 3 !== 2, f = FOT[r % FOT.length], fe = r < 3 ? dia(ent(0, 5)) : dia(ent(8, 75)), st = r < 5 ? 'abierto' : (r < 8 ? 'levantado' : 'atendido'), aut = uno(ACT).nombre;
    var tieneDesp = esC && st !== 'abierto' && f[0] !== 'cable' && f[0] !== 'hueco';
    T.sst_reporte.push({ id:id(), empresa:OID, clase:esC ? 'condicion' : 'acto', descripcion:esC ? f[1] : uno(ACTOS), lugar:uno(FRENTES) + ' · piso ' + ent(1, 12), foto_url:esC ? FOTO(f[0] === 'cable' || f[0] === 'hueco' ? f[0] : f[0] + '-antes') : null,
      anonimo:r % 9 === 4, autor:r % 9 === 4 ? null : aut, estado:st, fecha:fe, creado:iso(fe, ent(8, 16)),
      foto_cierre:tieneDesp ? FOTO(f[0] + '-despues') : (st !== 'abierto' && f[0] === 'cable' ? FOTO('cable-canalizado') : (st !== 'abierto' && f[0] === 'hueco' ? FOTO('hueco-tapado') : null)),
      accion:st === 'abierto' ? null : (esC ? 'Se corrigió en el día y se verificó en campo' : 'Retroalimentación al trabajador y charla de 5 minutos a la cuadrilla'),
      cerrado:st === 'atendido' ? dia(Math.max(0, (75 - r))) : null, cerrado_por:st === 'atendido' ? YO_N : null, actividad:uno(['Encofrado', 'Vaciado de concreto', 'Instalaciones eléctricas', 'Acabados', 'Izaje']),
      /* 01/12/2026 · el reporte único: del chat, de la app o de la web, con su responsable y su plazo */
      origen:['app', 'chat', 'web', 'chat'][r % 4], responsable:['Capataz Torre A (ejemplo)', 'Salazar Medina, Julio (ejemplo)', 'Almacén de obra (ejemplo)', 'Capataz Torre B (ejemplo)'][r % 4],
      vence:dia(r < 3 ? -2 : (r < 5 ? 4 : 60 - r)) });
  }

  /* inspecciones con lista (C / NC / NA) */
  var LISTAS = [['Inspección de andamios', ['Plataforma completa y asegurada', 'Barandas y rodapiés', 'Base nivelada sobre placas', 'Arriostramientos colocados', 'Tarjeta de inspección visible']],
                ['Inspección de extintores', ['Carga vigente', 'Presión en el rango verde', 'Señalización y acceso libre', 'Precinto y pasador', 'Manguera sin daños']],
                ['Inspección de arnés y línea de vida', ['Costuras sin desgaste', 'Hebillas y anillo D en buen estado', 'Absorbedor sin activar', 'Etiqueta legible', 'Punto de anclaje certificado']],
                ['Orden y limpieza', ['Circulaciones despejadas', 'Desmonte en su punto de acopio', 'Materiales apilados', 'Señalización de zonas', 'Residuos segregados']],
                ['Herramientas eléctricas', ['Cable sin empalmes', 'Guarda colocada', 'Enchufe industrial', 'Interruptor diferencial', 'Cinta del mes']]];
  T.sst_inspeccion = [];
  for(var n = 0; n < 34; n++){
    var L = LISTAS[n % LISTAS.length], fe2 = n < 2 ? dia(0) : dia(ent(1, 90)), its = L[1].map(function(x){ var v = az(); return { b:L[0], e:v < 0.12 ? 'NC' : (v < 0.18 ? 'NA' : 'C'), t:x, u:uno(FRENTES) }; });
    var nc = its.filter(function(x){ return x.e === 'NC'; });
    T.sst_inspeccion.push({ id:id(), empresa:OID, tipo:L[0], items:its, observacion:nc.length ? nc.length + ' observacion(es): ' + nc.map(function(x, i){ return x.t + (n % 4 === 0 && i === 0 ? ' [abierta]' : ' [levantada]'); }).join(' | ') : 'Conforme',
      foto_url:nc.length ? FOTO(uno(['andamio-antes', 'extintor-antes', 'orden-antes', 'tablero-antes'])) : null, inspector:uno([YO_N, 'Paredes Ramos, Iván (ejemplo)']), resultado:nc.length ? 'observado' : 'conforme', fecha:fe2, creado:iso(fe2, 10), ext:'INS' + n, hallazgos:null });
  }

  /* MATPEL: los productos del almacén con su hoja de seguridad, rombo y pictogramas */
  var QUIM = [['Thinner acrílico', 'Tekno', [1, 3, 0], ['GHS02', 'GHS07']], ['Gasolina 90', 'Repsol', [1, 3, 0], ['GHS02', 'GHS07', 'GHS08']], ['Pintura esmalte', 'Anypsa', [1, 3, 0], ['GHS02', 'GHS07']],
              ['Aditivo acelerante de fragua', 'Sika', [2, 0, 0], ['GHS05']], ['Desmoldante para encofrado', 'Sika', [1, 1, 0], ['GHS07']], ['Gas licuado de petróleo (GLP)', 'Solgas', [1, 4, 0], ['GHS02', 'GHS04']],
              ['Oxígeno industrial', 'Linde', [0, 0, 0], ['GHS03', 'GHS04']], ['Acetileno', 'Linde', [1, 4, 3], ['GHS02', 'GHS04']], ['Cemento portland', 'Pacasmayo', [2, 0, 0], ['GHS05', 'GHS07']],
              ['Pegamento PVC', 'Oatey', [1, 3, 0], ['GHS02', 'GHS07']], ['Asfalto líquido RC-250', 'Tecnología de Materiales', [2, 2, 0], ['GHS02', 'GHS08']], ['Ácido muriático', 'Clorox', [3, 0, 1], ['GHS05', 'GHS07']]];
  T.sst_msds = QUIM.map(function(q, i){ return { id:id(), empresa:OID, producto:q[0], proveedor:q[1], ficha_url:i === 10 ? '' : PDF, archivo:null, nota:uno(['Almacén 1, estante rojo', 'Caseta de pinturas', 'Patio de cilindros']), subido:iso(dia(ent(5, 120))),
    extra:{ nfpa:{ s:q[2][0], i:q[2][1], r:q[2][2], e:'' }, sga:{ p:q[3], sw:q[2][1] >= 3 || q[2][0] >= 3 ? 'Peligro' : 'Atención', h:[], pp:[] }, aviso:'', cat:'' } }; });

  /* los documentos de la obra: políticas, IPERC, PETS, plan de emergencia (el mural los muestra) */
  T.sst_doc = [];
  /* 25/12/2026 · el programa de inspecciones del año, un formato propio de la empresa y la ficha de las inspecciones: programadas y no programadas */
  (function(){
    var A = +dia(0).slice(0, 4), M = +dia(0).slice(5, 7) - 1, P = [['Andamios', 'mensual', 3], ['Extintores', 'mensual', 2], ['Arnés y línea de vida', 'mensual', 2], ['Orden y limpieza', 'semanal', 4], ['Herramientas eléctricas', 'mensual', 2], ['Botiquines', 'mensual', 2]];
    T.sst_doc.push({ id:id(), empresa:OID, hoja:'ges-prog', nombre:'Programa de inspecciones ' + A, url:null, creado:iso(dia(120)), nota:JSON.stringify({ v:1, k:'prog', tipo:'insp', anio:String(A), cod:'', ver:'01', base:true, firmas:[],
      items:P.map(function(x, i){ return { id:'ej' + i, n:'Inspección de ' + x[0].charAt(0).toLowerCase() + x[0].slice(1), resp:'Supervisor de SST', fr:x[1], fo:String(x[2]), g:'', obs:'', a:'', h:'', m:[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] }; }) }) });
    /* 28/12/2026 · y el de capacitación: a quién va dirigida cada una */
    var C = [['Uso correcto de EPP', 'Todo el personal', '1', 1, 'SST-EP-01'], ['Trabajos en altura', 'Operarios, encofradores, fierreros', '2', 2, ''], ['Uso de extintores', 'Todo el personal', '1', 3, ''], ['Primeros auxilios', 'Capataces, supervisores', '2', 6, ''], ['Izaje de cargas', 'Operador de grúa, riggers', '2', 3, '']];
    T.sst_doc.push({ id:id(), empresa:OID, hoja:'ges-prog', nombre:'Programa anual de capacitación ' + A, url:null, creado:iso(dia(118)), nota:JSON.stringify({ v:1, k:'prog', tipo:'cap', anio:String(A), cod:'', ver:'01', base:true, firmas:[],
      items:C.map(function(x, i){ return { id:'ejc' + i, n:x[0], resp:i === 3 ? 'Médico ocupacional' : 'Supervisor de SST', a:x[1], h:x[2], fr:'', g:'', obs:'', al:i === 4 ? { u:1 } : {}, m:[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function(m){ return m <= M ? ((M - m) % x[3] === 0 ? 1 : 0) : ((m - M) % x[3] === 0 ? 1 : 0); }) }; }) }) });
    /* 29/12/2026 · una de este mes, ya con su día */
    (function(){ var fe = dia(-2), o = { t:'E', d:'SST-EX-01', s:'construccion', fe:fe, v:fe, ev:YO_N, ob:'', em:'', vi:'Principal', 'in':1, para:{ k:'todos' }, pid:'EJEMPLO1', pg:'ejc2', qr:'EjemploQR12345' }; if(fe.slice(0, 7) !== dia(0).slice(0, 7)) o.pm = dia(0).slice(0, 7); T.sst_doc.push({ id:id(), empresa:OID, hoja:'temas', nombre:'Capacitación · Uso de extintores · Extintor PQS y conato de fuego', url:null, creado:iso(dia(1)), nota:JSON.stringify(o) }); })();
    T.sst_estado.push({ empresa:OID, clave:'formatos', actualizado:iso(dia(20)), quien:YO_N, valor:{ items:{}, insp:{ 'mi-ejemplo1':{ cod:'EJ-SST-FOR-54', rev:'02', fecha:dia(60), extra:[] } }, propias:[{ k:'mi-ejemplo1', n:'Inspección de herramientas eléctricas', f:'mensual', esc:'CNCNA', origen:'xlsx', archivo:'EJ-SST-FOR-54 Herramientas eléctricas v02.xlsx', creado:dia(60), cambiado:dia(60), pn:['Inspección de herramientas eléctricas'],
      b:[['Estado general', ['Cable sin empalmes', 'Guarda colocada', 'Interruptor en buen estado']], ['Conexión', ['Enchufe industrial', 'Interruptor diferencial', 'Cinta del mes']]] }] } });
    T.sst_inspeccion.forEach(function(f, i){
      var no = i % 5 === 3 && i % 2 === 1, n = P.map(function(x){ return x[0]; }).filter(function(x){ return String(f.tipo).toLowerCase().indexOf(x.toLowerCase()) > -1; })[0], lib = i !== 1;
      f.cl = no ? 'no' : 'prog'; f.pn = no ? null : 'Inspección de ' + (n || 'andamios').charAt(0).toLowerCase() + (n || 'andamios').slice(1);
      f.ficha = { v:1, cl:f.cl, pn:f.pn, cod:n === 'Herramientas eléctricas' ? 'EJ-SST-FOR-54' : 'SST-INS-0' + (11 + i % 5), rev:n === 'Herramientas eléctricas' ? '02' : '01', propio:n === 'Herramientas eléctricas', lib:lib, resp:{ n:lib ? 'Soto Vega, Luis (ejemplo)' : '', ok:lib }, sst:{ n:f.inspector, ok:true }, panel:[], pdf:'demo', nv:1 };
    });
  })();
  [['politicas', 'Política de SST'], ['iperc', 'IPERC de línea base'], ['pets', 'PETS de encofrado'], ['pets', 'PETS de vaciado de concreto'], ['pets', 'PETS de trabajos en altura'],
   ['plan-emergencia', 'Plan de respuesta ante emergencias'], ['prog-anual', 'Programa anual de SST 2026'], ['risst', 'Reglamento interno de SST'], ['mapa-riesgos', 'Mapa de riesgos'], ['comite', 'Acta de instalación del comité']]
    .forEach(function(x, i){ T.sst_doc.push({ id:id(), empresa:OID, hoja:x[0], nombre:x[1], url:PDF, nota:null, creado:iso(dia(ent(10, 150))) }); });

  /* 31/12/2026 · el comité de la obra de ejemplo: su padrón (dos sin ficha en Personal), sus actas y su inspección de cada mes; la de este mes, por hacer */
  (function(){
    var W = function(re, k){ var L = ACT.filter(function(t){ return re.test(t.puesto); }); return L[k || 0] || ACT[k || 0]; }, F = function(m, d){ var x = new Date(dia(0) + 'T12:00:00Z'); x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() - m); return x.toISOString().slice(0, 8) + dos(d); }, t1 = W(/Operario|Fierrero|Albañil|Encofrador/, 0), t2 = W(/Operario|Fierrero|Albañil|Encofrador/, 3);
    var M = [{ id:'cmd1', nombre:'Salas Ríos, Patricia (ejemplo)', dni:'', puesto:'Gerente de administración', lado:'empleador', sup:0, cargo:'presidente' }, { id:'cmd2', nombre:'Ortiz Luna, Renato (ejemplo)', dni:'', puesto:'Jefe de recursos humanos', lado:'empleador', sup:0, cargo:'miembro' },
      { id:'cmd3', nombre:t1.nombre, dni:t1.dni, puesto:t1.puesto, lado:'trabajador', sup:0, cargo:'secretario' }, { id:'cmd4', nombre:t2.nombre, dni:t2.dni, puesto:t2.puesto, lado:'trabajador', sup:0, cargo:'miembro' }], ids = M.map(function(m){ return m.id; });
    var A = [4, 3, 2, 1].map(function(k, i){ return { id:'cad' + k, n:String(i + 1), tipo:i ? 'ordinaria' : 'instalacion', fecha:F(k, 12), hora:'16:00', lugar:'Oficina de obra', asistentes:ids, agenda:i ? 'Revisión de las inspecciones y de los acuerdos anteriores' : 'Instalación del comité', desarrollo:'', ts:1,
      acuerdos:k === 1 ? [{ t:'Completar la señalización de las escaleras del bloque B', quien:'Ortiz Luna, Renato', plazo:dia(-9), hecho:0 }, { t:'Reponer los botiquines del piso 3', quien:'Salas Ríos, Patricia', plazo:dia(3), hecho:1 }] : [{ t:['Mejorar el orden del patio de fierros', 'Renovar las líneas de vida del bloque A', 'Capacitar en uso de extintores'][i % 3], quien:'Salas Ríos, Patricia', plazo:F(k - 1, 10), hecho:1 }] }; });
    T.sst_estado.push({ empresa:OID, clave:'comite_emp:' + COD, actualizado:iso(dia(1)), quien:YO_N, valor:{ miembros:M, actas:A, eleccion:F(4, 3), instalacion:F(4, 12), desde:F(4, 12), hasta:String(+F(4, 12).slice(0, 4) + 1) + F(4, 11).slice(4), variasObras:false, variasEmpresas:false } });
    [3, 2, 1].forEach(function(k, i){ T.sst_inspeccion.push({ id:uuid(990 + k), empresa:OID, tipo:['Extintores', 'Orden y limpieza', 'Herramientas eléctricas'][i], items:[], observacion:'Conforme', foto_url:null, inspector:M[i].nombre, resultado:'conforme', fecha:F(k, 18), creado:iso(F(k, 18), 10), ext:'INSC' + k, hallazgos:null, ficha:{ cl:'no', mot:'comite', tema:['Extintores del bloque A', 'Orden y limpieza del patio', 'Herramientas eléctricas del taller'][i], pdf:'demo' } }); });
  })();

  /* el plan de capacitación por puesto (lo que exige cada puesto): la matriz mide contra esto */
  var TB = ['Inducción de seguridad', 'Uso correcto de EPP', 'Orden y limpieza', 'Uso de extintores'];
  var PXP = { 'Operario':TB.concat(['Trabajos en altura', 'IPERC continuo']), 'Oficial':TB.concat(['Trabajos en altura']), 'Peón':TB.slice(), 'Fierrero':TB.concat(['Trabajos en altura']),
    'Encofrador':TB.concat(['Trabajos en altura', 'IPERC continuo']), 'Electricista':TB.concat(['Riesgo eléctrico', 'Trabajos en altura']), 'Gasfitero':TB.concat(['Excavaciones y zanjas']),
    'Soldador':TB.concat(['Manejo de materiales peligrosos (MATPEL)', 'Trabajos en altura']), 'Operador de grúa':TB.concat(['IPERC continuo']), 'Capataz':TB.concat(['IPERC continuo', 'Primeros auxilios']),
    'Maestro de obra':TB.concat(['IPERC continuo', 'Primeros auxilios']), 'Almacenero':TB.concat(['Manejo de materiales peligrosos (MATPEL)']) };
  var pu2 = {}; Object.keys(PXP).forEach(function(k){ pu2[k.toLowerCase()] = { n:k, l:PXP[k] }; });
  T.sst_doc.push({ id:id(), empresa:OID, hoja:'temas', nombre:'Plan de capacitación por puesto', url:null, creado:iso(dia(95)),
    nota:JSON.stringify({ pc:1, v:3, meses:12, act:dia(95), todos:TEMAS.map(function(t){ return t[0]; }), puestos:pu2 }) });

  /* los ATS firmados en el celular (cuatro cuadrillas por día, el último mes) */
  function trazo(){ var p = [], x = ent(80, 200), y = ent(200, 400); for(var i = 0; i < 18; i++){ x += ent(20, 60); y += ent(-90, 90); p.push(x, Math.max(40, y)); } return { h:500, p:[p] }; }
  var TRAB_ATS = [['Encofrado de muros', 'Torre A', [['Traslado de paneles', 'Paneles pesados', 'Sobreesfuerzo', 'Lumbalgia', 'Traslado entre dos personas'], ['Armado y aplomado', 'Borde de losa sin protección', 'Caída a distinto nivel', 'Fracturas', 'Baranda perimetral y arnés enganchado']]],
                  ['Vaciado de concreto', 'Torre B', [['Bombeo de concreto', 'Manguera con presión', 'Golpe por latigazo', 'Contusiones', 'Amarre de la manguera y zona delimitada'], ['Vibrado', 'Vibradora eléctrica', 'Contacto eléctrico', 'Quemaduras', 'Cable sin empalmes y diferencial']]],
                  ['Instalaciones eléctricas', 'Sótano', [['Tendido de cable', 'Escalera de tijera', 'Caída al mismo nivel', 'Contusiones', 'Escalera abierta y asegurada'], ['Conexión de tableros', 'Tablero energizado', 'Contacto eléctrico', 'Electrocución', 'Bloqueo y etiquetado']]],
                  ['Habilitación de acero', 'Patio de fierro', [['Corte con cizalla', 'Fierro con filo', 'Cortes', 'Heridas en manos', 'Guantes de cuero'], ['Doblado', 'Postura forzada', 'Sobreesfuerzo', 'Lumbalgia', 'Banco a la altura de la cintura']]]];
  for(var da = 29; da >= 0; da--){
    var dd = dia(da), wdd = new Date(dd + 'T12:00:00Z').getUTCDay(); if(wdd === 0) continue;
    TRAB_ATS.forEach(function(ta, j){
      var gente = []; for(var g2 = 0; g2 < ent(3, 6); g2++){ var w = ACT[(j * 11 + g2 * 3 + da) % 50]; gente.push({ d:w.dni, n:w.nombre, p:w.puesto, t:Date.parse(iso(dd, 7)), tr:trazo() }); }
      var nota = { v:1, id:'ats' + dd.replace(/-/g, '') + j, fecha:dd, hora:'07:' + (40 + j), turno:'dia', trabajo:ta[0], area:ta[1], ubic:ta[1], codigo:'ATS-' + dd.slice(5).replace('-', '') + '-' + (j + 1), rev:'00', obs:'', req:{}, epp:{ casco:1, lentes:1, guantes:1, botas:1 }, epc:{}, perm:{},
        acts:ta[2].map(function(a){ return { a:a[0], filas:[{ p:a[1], r:a[2], c:a[3], m:a[4] }] }; }), gente:gente, estado:'vigente',
        vb:{ cap:{ n:'Capataz ' + ta[1] + ' (ejemplo)', t:msDe(dd, 7, 50), tr:trazo(), conforme:true }, ing:{ n:'Salazar Medina, Julio (ejemplo)', t:msDe(dd, 7, 55), tr:trazo(), conforme:true }, sst:{ n:YO_N, t:msDe(dd, 8, 0), tr:trazo(), conforme:true } } };
      T.sst_doc.push({ id:id(), empresa:OID, hoja:'ats', nombre:'ATS', url:null, nota:JSON.stringify(nota), creado:iso(dd, 8) });
    });
  }

  /* accidentes e incidentes del año (pocos: la obra va bien) */
  T.sst_accidente = [
    { id:id(), empresa:OID, ext:'AC1', fecha:dia(48), hora:'10:20', clase:'incidente', t_nombre:ACT[3].nombre, t_tipodoc:'DNI', t_doc:ACT[3].dni, t_puesto:ACT[3].puesto, lugar:'Torre A · piso 6', descripcion:'Caída de una plancha de triplay desde el piso 7 a zona delimitada, sin personas', parte:'', agente:'Caída de objetos', dias:0, causas:'Material sin amarrar en el borde', medidas:'Amarre de materiales y malla en el borde', responsable:'Capataz Torre A', plazo:dia(45), mtpe:false, potencial:true, creado:iso(dia(48)) },
    { id:id(), empresa:OID, ext:'AC2', fecha:dia(21), hora:'15:40', clase:'accidente_leve', t_nombre:ACT[9].nombre, t_tipodoc:'DNI', t_doc:ACT[9].dni, t_puesto:ACT[9].puesto, lugar:'Sótano', descripcion:'Corte superficial en la mano izquierda al manipular fierro', parte:'Mano izquierda', agente:'Objeto cortante', dias:1, causas:'Guante gastado', medidas:'Cambio de guantes y revisión del kardex', responsable:'Almacén', plazo:dia(19), mtpe:false, potencial:false, creado:iso(dia(21)) }];
  T.sst_buena = [0, 1, 2].map(function(i){ var f = dia(ent(2, 50)); return { id:id(), empresa:OID, ext:'B' + i, fecha:f, titulo:['Orden ejemplar en el almacén', 'Cuadrilla con 30 días sin observaciones', 'Señalización hecha por la propia cuadrilla'][i], descripcion:'Reconocida en la charla de los lunes', lugar:uno(FRENTES), actividad:'', autor:YO_N, foto_url:FOTO(['orden-despues', 'baranda-despues', 'zanja-despues'][i]), destacada:i === 0, creado:iso(f) }; });

  /* equipos con su QR y su inspección del mes */
  T.sst_equipo_qr = [['EXT-001', 'Extintor', 'Extintor PQS 6 kg'], ['EXT-002', 'Extintor', 'Extintor PQS 6 kg'], ['AND-01', 'Andamio', 'Andamio multidireccional Torre A'], ['ARN-07', 'Arnés', 'Arnés de cuerpo entero'],
    ['AMO-02', 'Amoladora', 'Amoladora 7"'], ['GRU-01', 'Grúa torre', 'Alcance 50 m'], ['TAB-03', 'Tablero eléctrico', 'Tablero eléctrico de distribución']].map(function(e, i){
    var ok = i !== 4; return { id:id(), empresa:OID, codigo:e[0], tipo:e[1], detalle:e[2], etiqueta:e[0], contenido:{}, responsable:YO_N, estado:'activo', token:'demo' + i, ult_fecha:dia(ent(1, 25)), ult_resultado:ok ? 'conforme' : 'observado', ult_color:ok ? 'verde' : 'amarillo',
      ult_obs:ok ? '' : 'Guarda floja', historial:[], escaneos:ent(3, 40), creado:iso(dia(150)), marca:'', modelo:'', serie:'Ejemplo-' + (400 + i), ubicacion:uno(FRENTES), certificados:[] }; });

  /* ── 5 · las funciones del servidor que se piden por nombre ── */
  var OBRA = { id:OID, codigo:COD, nombre:EMP, obra_nombre:OBRA_N, rol:'dueno', plan:plan, vence:'2099-12-31', sector:'construccion', pais:'PE', ruc:'20999999991' };
  var R = {
    sst_mis_empresas:[OBRA], sst_soy_admin:false,
    sst_mi_plan:{ plan:plan, vence:'2099-12-31', obras:1, tope_obras:5, tope_gestores:8 },
    /* 29/12/2026 · «Sumar gente» (portal/equipo.js) */
    sst_entradas:{ ok:true, codigo:COD, empresa:EMP, tope:14, usados:3, equipo:true, contratistas:/central|corporativo/.test(Q), invitaciones:[],
      pedidos:[{ id:'ped-1', tipo:'equipo', nombre:'Torres Vega, Ana (ejemplo)', correo:'ana@obra.test', cargo:'Residente de obra', area:'produccion', area_n:'Producción' }] },
    /* 30/12/2026 · «Enviar documentos» (portal/envios.js): en el ejemplo no sale nada; el enlace es de muestra */
    sst_envio_lista:function(){ var h = Date.now(), I = function(x){ return new Date(h + x * 36e5).toISOString(); }; T.__env = T.__env || [
      { id:'env-1', mio:true, de:YO_N, para:['cliente@ejemplo.com'], asunto:'Dossier de cierre · Torre A', peso:38700000, ar:['Dossier Torre A.pdf', 'Planos.zip'], creado:I(-26), vence:I(46), e:'vivo', abierto:I(-20), baj:3, ult:I(-19), token:'00000000000000000000000000000001' },
      { id:'env-2', mio:true, de:YO_N, para:['supervision@ejemplo.com'], asunto:'Informe de noviembre', peso:9400000, ar:['Informe SST noviembre.pdf'], creado:I(-200), vence:I(-128), e:'vencido', abierto:I(-198), baj:1 }];
      return { ok:true, correo:'demo@obra.test', tope:/plan=(prevencionista|ssoma)/.test(Q) ? null : /plan=supervisor/.test(Q) ? { plan:'supervisor', mb:25, dias:3, vivos:5, n:5, mb1:25 } : { plan:'gestion', mb:100, dias:15, vivos:20, n:20, mb1:50 }, l:T.__env }; },
    sst_envio_crear:function(x){ T.__envN = x.p; return { ok:true, id:'env-' + Date.now(), token:'00000000000000000000000000000002' }; },
    sst_envio_listo:function(x){ var p = T.__envN || {}, v = new Date(Date.now() + (p.dias || 1) * 864e5).toISOString(); T.__env.unshift({ id:x.p.id, mio:true, de:YO_N, para:p.para || [], asunto:p.asunto || '', peso:(p.archivos || []).reduce(function(a, z){ return a + z.peso; }, 0), ar:(p.archivos || []).map(function(z){ return z.n; }), creado:new Date().toISOString(), vence:v, e:'vivo', token:'00000000000000000000000000000002' }); return { ok:true, id:x.p.id, token:'00000000000000000000000000000002', vence:v }; },
    sst_envio_anular:function(x){ T.__env.forEach(function(z){ if(z.id === x.p.id) z.e = 'anulado'; }); return { ok:true }; },
    sst_equipo:{ ok:true, miembros:[{ user_id:'u-demo', nombre:YO_N, correo:'demo@obra.test', area:'sst', rol:'dueno', estado:'activo' },
      { user_id:'u-demo2', nombre:'Paredes Ramos, Iván (ejemplo)', correo:'ivan@obra.test', area:'sst', rol:'gestor', estado:'activo' },
      { user_id:'u-demo3', nombre:'Salazar Medina, Julio (ejemplo)', correo:'julio@obra.test', area:'produccion', rol:'gestor', estado:'activo' }] },
    sst_obs_obra:function(){ return { ok:true, obs:T.sst_reporte.slice(0, 10).map(function(x, i){ return { id:x.id, grupo:'SST de la obra', creado:x.creado, fecha:x.fecha, estado:x.estado === 'abierto' ? 'abierto' : 'cumplido', texto:x.descripcion,
      por:YO_N, resp:uno(['Salazar Medina, Julio (ejemplo)', 'Capataz Torre A (ejemplo)']), disc:'sst', tipo_h:x.clase, subcat:'', frente:x.lugar.split(' · ')[0], ubic:x.lugar, antes:null, despues:null, despues_tx:x.accion, lev:x.cerrado }; }) }; },
    sst_tareo_cel:{ ok:true, l:[] }
  };

  /* el ejemplo de arriba (Control de contratistas): su obra es la que muestra el portal */
  R.sst_mis_empresas = function(){ return BASE && window.YO && window.YO.obra ? [Object.assign({}, OBRA, { id:window.YO.obra.id, nombre:window.YO.obra.nombre || OBRA.nombre })] : [OBRA]; };

  /* ── 5b · «Informes de las subcontratas»: la principal arma el informe (las carpetas y lo que va en cada una), lo publica y
     ve el avance de cada una. Las mismas pantallas de la cuenta de verdad (portal/informe-sub.js); aquí lo guarda la pestaña. */
  var INFS = null;
  function subs(){
    if(window.CEN_EMPRESAS) return window.CEN_EMPRESAS.filter(function(e){ return !e.principal; }).map(function(e){ return { k:e.id, enl:'enl-' + e.id, nombre:e.nombre, corto:e.corto, ruc:e.ruc, gente:e.gente }; });
    var ini = window.CADP && window.CADP.ini;   /* Mandante y Estado: sus contratistas (portal/demo-arriba.js) */
    return ((ini && ini.abajo) || []).filter(function(l){ return l.estado === 'activa'; }).map(function(l){ return { k:l.id, enl:l.id, nombre:l.nombre, corto:l.nombre, ruc:l.ruc, gente:(l.ind && l.ind.gente) || 60 }; });
  }
  function infSeed(){
    if(INFS) return INFS;
    if(!(T.__infs && T.__infs.length) && typeof window.isbPlantilla !== 'function') return [];   /* las plantillas llegan con informe-sub.js */
    INFS = (T.__infs && T.__infs.length) ? T.__infs : [];
    if(!INFS.length && typeof window.isbPlantilla === 'function'){
      var t = window.isbPlantilla('mensual');
      INFS.push({ id:'inf-demo-1', nombre:t.nombre, cada:t.cada, modo:t.modo, cierre:t.cierre, suma:t.suma, para:'todas', enlaces:[], estado:'publicado', version:2, estructura:{ carpetas:t.carpetas }, desde:dia(70) });
      var w = window.isbPlantilla('semanal');
      if(w) INFS.push({ id:'inf-demo-2', nombre:'Horas hombre de la semana', cada:'semana', modo:'auto', cierre:w.cierre || 0, suma:true, para:'todas', enlaces:[], estado:'publicado', version:1, estructura:{ carpetas:w.carpetas }, desde:dia(40) });
    }
    T.__infs = INFS; return INFS;
  }
  function infDe(id){ return infSeed().filter(function(x){ return x.id === id; })[0]; }
  var AV = { rimac:['presentada', 100, 0], sur:['abierta', 86, 2], pacif:['aprobada', 100, 0], chavin:['observada', 57, 4] };
  function filas(i){
    return subs().filter(function(e){ return i.para !== 'algunas' || i.enlaces.indexOf(e.enl) > -1; }).map(function(e, k){
      var a = i.id === 'inf-demo-1' ? (AV[e.k] || [['presentada', 100, 0], ['abierta', 78, 2], ['aprobada', 100, 0], ['observada', 61, 3]][k % 4]) : ['abierta', [72, 40, 90, 15][k % 4], [2, 5, 1, 7][k % 4]];
      return { enlace:e.enl, nombre:e.nombre, ruc:e.ruc, estado:a[0], cumple:a[1], faltan:a[2], presentado:a[0] === 'abierta' ? null : iso(dia(1 + k), 17), entrega:null,
        tarde:i.id === 'inf-demo-1' && (e.k === 'chavin' || k === 3), hht:Math.round((e.gente || 60) * 9 * 26) };
    });
  }
  function resumen(i){
    var F = i.estado === 'publicado' ? filas(i) : [], cs = F.map(function(f){ return f.cumple; });
    var per = i.cada === 'semana' ? (window.isbSemanaDe ? window.isbSemanaDe(dia(0)) : dia(0)) : dia(0).slice(0, 7);
    return { id:i.id, nombre:i.nombre, cada:i.cada, version:i.version, estado:i.estado, limite:i.limite || null, vence:i.vence || null, antes:i.antes || null, periodo:per, cierre:i.cada === 'una' ? i.limite : null,
      presentadas:F.filter(function(f){ return f.estado === 'presentada'; }).length, aprobadas:F.filter(function(f){ return f.estado === 'aprobada'; }).length,
      observadas:F.filter(function(f){ return f.estado === 'observada'; }).length, tarde:F.filter(function(f){ return f.tarde; }).length, empresas:F.length,
      promedio:cs.length ? cs.reduce(function(a, b){ return a + b; }, 0) / cs.length : null };
  }
  R.sst_inf_lista = function(){ return { ok:true, puede_pedir:true, manda:true, arriba:infSeed().filter(function(x){ return x.estado !== 'archivado'; }).map(resumen), abajo:[] }; };
  R.sst_inf_uno = function(b){ var p = (b && b.p) || {}; if(!p.id) return { ok:true, otras:[] }; var i = infDe(p.id); if(!i) return { ok:false, motivo:'no_existe' };
    return { ok:true, manda:true, inf:JSON.parse(JSON.stringify(i)), empresas:subs().map(function(e){ return { enlace:e.enl, nombre:e.corto || e.nombre, estado:'activa' }; }) }; };
  R.sst_inf_guardar = function(b){ var p = (b && b.p) || {}, i = p.id ? infDe(p.id) : null;
    if(!i){ i = { id:'inf-' + Date.now(), estado:'borrador', version:1, desde:dia(0) }; infSeed().push(i); } else if(i.estado === 'publicado') i.version++;
    ['nombre', 'cada', 'modo', 'cierre', 'antes', 'vence', 'suma', 'para', 'enlaces', 'estructura', 'limite'].forEach(function(k){ if(p[k] !== undefined) i[k] = p[k]; });
    guardar(); return { ok:true, inf:{ id:i.id, version:i.version, estado:i.estado } }; };
  R.sst_inf_guardar2 = R.sst_inf_guardar;
  R.sst_inf_publicar = function(b){ var i = infDe(((b && b.p) || {}).id); if(!i) return { ok:false, motivo:'no_existe' }; i.estado = 'publicado'; guardar();
    return { ok:true, empresas:filas(i).length, inf:{ id:i.id } }; };
  R.sst_inf_archivar = function(b){ var i = infDe(((b && b.p) || {}).id); if(i){ i.estado = 'archivado'; guardar(); } return { ok:true }; };
  R.sst_inf_tablero = function(b){ var p = (b && b.p) || {}, i = infDe(p.inf); if(!i) return { ok:false, motivo:'no_existe' }; var r = resumen(i);
    var per = p.periodo || r.periodo, fin = per.length === 7 ? (function(){ var a = per.split('-'); var d = new Date(+a[0], +a[1], 0); return a[0] + '-' + a[1] + '-' + dos(d.getDate()); })() : (i.limite || dia(-3));
    return { ok:true, inf:JSON.parse(JSON.stringify(i)), filas:filas(i), periodo:per, cierre:fin }; };

  /* ── 5c · «Lista para SUNAFIL» (sst_cad_fiscaliza): cada empresa del ejemplo con lo suyo, y lo que se observe aquí ── */
  var FIS_IT = [['doc-politica', 'doc', 'Política de SST', 'Ley 29783, art. 22'], ['doc-risst', 'doc', 'Reglamento interno de SST (RISST)', 'DS 005-2012-TR, art. 74'],
    ['doc-iperc', 'doc', 'IPERC de línea base', 'Ley 29783, art. 57'], ['doc-pets', 'doc', 'PETS de sus trabajos', 'G.050 · DS 005-2012-TR, art. 32'], ['doc-mapa', 'doc', 'Mapa de riesgos', 'DS 005-2012-TR, art. 32'],
    ['doc-emergencia', 'doc', 'Plan de respuesta ante emergencias', 'DS 005-2012-TR, art. 32'], ['doc-programa', 'doc', 'Programa anual de SST', 'Ley 29783, art. 38'], ['doc-comite', 'doc', 'Comité de SST (actas)', 'Ley 29783, art. 29 y 30'],
    ['reg-insp', 'reg', 'Registro de inspecciones internas', 'RM 050-2013-TR'], ['reg-cap', 'reg', 'Registro de capacitaciones, inducción y simulacros', 'RM 050-2013-TR'],
    ['reg-epp', 'reg', 'Registro de entrega de EPP y equipos de emergencia', 'RM 050-2013-TR'], ['reg-est', 'reg', 'Estadísticas de seguridad (horas hombre)', 'RM 050-2013-TR'],
    ['reg-acc', 'reg', 'Registro de accidentes e incidentes', 'RM 050-2013-TR'], ['reg-monitoreo', 'reg', 'Monitoreo de agentes (ruido, polvo…)', 'RM 050-2013-TR'],
    ['p-cap', 'per', 'Capacitación vigente', 'Ley 29783, art. 35'], ['p-ind', 'per', 'Inducción', 'G.050'], ['p-emo', 'per', 'Examen médico ocupacional vigente', 'Ley 29783, art. 49'], ['p-sctr', 'per', 'SCTR vigente', 'Ley 26790 · DS 003-98-SA']];
  /* lo que le falta a cada una (por su orden en la obra): una casi lista, una con el IPERC sin firmas y sin PETS, otra atrasada, otra con mucho por hacer */
  var FIS_PERFIL = [
    { 'reg-monitoreo':['falta'] },
    { 'doc-pets':['falta', 'Ninguno subido'], 'doc-iperc':['obs', null, 'Faltan firmas del comité de SST'], 'p-emo':['falta', 0.86] },
    { 'doc-programa':['vence', 'El que está es del año pasado'], 'reg-insp':['falta', 'Ninguna en los últimos 30 días'], 'p-sctr':['falta', 0.95] },
    { 'doc-risst':['falta'], 'doc-mapa':['falta'], 'doc-emergencia':['falta'], 'doc-pets':['obs', '1 subido', 'No es de esta obra: es de otro proyecto'], 'reg-est':['falta', 'Sin horas hombre este mes ni el anterior'], 'p-cap':['falta', 0.78], 'p-sctr':['falta', 0.9] },
    { 'doc-comite':['falta'], 'p-ind':['falta', 0.93] }];
  function fisEmpresas(){
    if(window.CEN_EMPRESAS) return window.CEN_EMPRESAS.map(function(e){ return { emp:'fis-' + e.id, enlace:e.principal ? null : 'enl-' + e.id, nombre:e.nombre, ruc:e.ruc, gente:e.gente || 60, via:e.principal ? 'propia' : 'subcontrata', detalle:true }; });
    var ini = window.CADP && window.CADP.ini;
    return ((ini && ini.abajo) || []).filter(function(l){ return l.estado === 'activa'; }).map(function(l){ return { emp:'fis-' + l.id, enlace:l.id, nombre:l.nombre, ruc:l.ruc, gente:(l.ind && l.ind.gente) || 60, via:l.incluida ? 'supervisora' : 'contratista', detalle:true }; });
  }
  function fisRev(){ T.__fisrev = T.__fisrev || {}; return T.__fisrev; }
  R.sst_cad_fiscaliza = function(){
    var RV = fisRev();
    var L = fisEmpresas().map(function(e, n){
      var P = FIS_PERFIL[n % FIS_PERFIL.length];
      var items = FIS_IT.map(function(x){
        var pf = P[x[0]], est = pf ? pf[0] : 'ok', det = null;
        if(x[0] === 'doc-risst' && e.gente < 20){ est = 'na'; det = 'Con menos de 20 trabajadores no es obligatorio'; }
        if(x[1] === 'per'){ var r0 = pf && typeof pf[1] === 'number' ? pf[1] : 1; det = Math.round(e.gente * r0) + ' de ' + e.gente; }
        else if(pf && typeof pf[1] === 'string') det = pf[1];
        else if(x[0] === 'doc-pets') det = (3 + n % 3) + ' subidos';
        else if(x[0] === 'reg-insp') det = (6 + n * 2) + ' en los últimos 30 días';
        else if(x[0] === 'reg-epp') det = (40 + n * 13) + ' entregas en los últimos 90 días';
        else if(x[0] === 'reg-acc') det = n === 3 ? '1 registrado este año' : 'Ninguno registrado este año';
        else if(x[0] === 'reg-cap') det = 'Con registros en los últimos 30 días';
        var it = { k:x[0], g:x[1], n:x[0] === 'doc-comite' && e.gente < 20 ? 'Supervisor de SST (designación)' : x[2], e:est, base:x[3] };
        if(det) it.d = det;
        if(pf && pf[2]) it.rev = { estado:'obs', motivo:pf[2], por:'Revisión de SSOMA (ejemplo)', cuando:iso(dia(3 + n), 10) };
        var mio = RV[e.emp + '|' + x[0]];
        if(mio === null) delete it.rev; else if(mio){ it.rev = mio; if(mio.estado === 'obs') it.e = 'obs'; else if(it.e === 'obs') it.e = 'ok'; }
        if(!it.rev && it.e === 'obs') it.e = pf && pf[1] ? 'ok' : 'ok';
        return it;
      });
      var ok = items.filter(function(i){ return i.e === 'ok'; }).length, tot = items.filter(function(i){ return i.e !== 'na'; }).length;
      return Object.assign({}, e, { pct:Math.round(100 * ok / tot), ok:ok, tot:tot, items:items, faltan:items.filter(function(i){ return /^(falta|obs|vence)$/.test(i.e); }).map(function(i){ return i.n; }) });
    });
    return { ok:true, hoy:dia(0), manda:true, empresas:L };
  };
  R.sst_cad_fiscaliza_rev = function(b){
    var p = (b && b.p) || {}, RV = fisRev(), k = p.de + '|' + p.item;
    if(p.estado === 'quitar') RV[k] = null;
    else if(p.estado === 'obs' && !String(p.motivo || p.nota || '').trim()) return { ok:false, motivo:'sin_motivo' };
    else RV[k] = { estado:p.estado, motivo:p.motivo || p.nota || null, nota:p.nota || null, foto:p.foto || null, por:'Tú (ejemplo)', cuando:new Date().toISOString() };
    guardar(); return { ok:true };
  };
  R.sst_cad_fiscaliza_rev2 = R.sst_cad_fiscaliza_rev;
  R.sst_cad_fiscaliza_ver = function(b){
    var k = ((b && b.p) || {}).item || '', x = FIS_IT.filter(function(z){ return z[0] === k; })[0] || [k, '', k];
    if(/^doc-/.test(k)) return { ok:true, l:(k === 'doc-pets' ? ['PETS Trabajos en altura', 'PETS Encofrado y desencofrado', 'PETS Izaje de cargas'] : [x[2]]).map(function(n, i){ return { n:n + ' (ejemplo)', f:dia(40 + i * 9), u:PDF }; }) };
    var N = { 'reg-insp':[['Inspección de extintores', 'con sus firmas'], ['Herramientas eléctricas', 'con sus firmas'], ['Andamios', 'falta una firma']], 'reg-cap':[['Trabajos en altura', '18 personas'], ['Uso y cuidado del EPP', '24 personas']], 'reg-epp':[['Guantes anticorte', '12 entregas · 12 firmadas'], ['Arnés', '6 entregas · 6 firmadas']], 'reg-est':[['Horas hombre del mes', '24 días registrados']] }[k] || [];
    return { ok:true, l:N.map(function(n, i){ return { n:n[0] + ' (ejemplo)', f:dia(2 + i * 4), d:n[1] }; }) }; };
  /* lo digital en la obra (sst_obra_digital_*): en el ejemplo, el PETAR va en papel */
  R.sst_obra_digital_leer = function(){ var D = T.__digital = T.__digital || { petar:{ aplica:false, nota:'El cliente pide el PETAR físico firmado', por:'Jefe de SSOMA (ejemplo)', cuando:iso(dia(20), 9) } };
    return { ok:true, puede:true, de_arriba:[], no_aplica:Object.keys(D).filter(function(k){ return !D[k].aplica; }), propias:Object.keys(D).map(function(k){ return Object.assign({ clave:k }, D[k]); }) }; };
  R.sst_obra_digital_varias = function(b){ var p = (b && b.p) || {}; Object.keys(p.claves || {}).forEach(function(k){ R.sst_obra_digital_poner({ p:{ clave:k, aplica:p.claves[k] } }); }); return { ok:true, n:Object.keys(p.claves || {}).length }; };
  /* 23/12/2026 · los documentos de gestión de las subcontratas del ejemplo (portal/gesdoc.js): aprobar, observar y pedir funcionan; los archivos no se abren */
  function gesSeed(){
    if(T.__ges) return T.__ges;
    var D = [['iperc', 'IPERC de sus actividades en la obra', 12], ['pets', 'PETS de sus trabajos (procedimientos escritos de trabajo seguro)', 12], ['politica', 'Política de SST firmada por su gerencia', 12], ['risst', 'Reglamento interno de SST (RISST)', 0], ['programa', 'Programa anual de SST', 12], ['prog-cap', 'Programa anual de capacitaciones', 12], ['prog-insp', 'Programa anual de inspecciones', 12]];
    /* por empresa: a aprobado hace n días · r en revisión · n renovación en revisión · o observado · f falta */
    var P = [['a40', 'n200', 'a40', 'a200', 'a343', 'a40', 'r2'], ['a372', 'a60', 'a60', 'a60', 'a60', 'o3', 'f'], ['a90', 'a90', 'a90', 'a90', 'a90', 'a90', 'a90'], ['f', 'f', 'a120', 'r1', 'f', 'f', 'f']], ar = function(n){ return [{ p:'demo', n:n }]; };
    var L = []; subs().forEach(function(e, i){ (P[i % 4]).forEach(function(x, k){ var d = D[k], t = x.charAt(0), n = +x.slice(1) || 0, V = [];
      var v = function(num, est, dd, extra){ return Object.assign({ n:num, archivos:ar(d[1].split(' (')[0].slice(0, 40) + '.pdf'), emitido:dia(dd + 3), vence:d[2] ? dia(dd + 3 - 365) : null, estado:est, entregado:iso(dia(dd), 10), entregado_nombre:'Supervisor SST (ejemplo)' }, extra || {}); };
      if(t === 'a') V.push(v(1, 'vigente', n, { revisado:iso(dia(Math.max(0, n - 1)), 16), revisado_nombre:YO_N })); if(t === 'n'){ V.push(v(1, 'vigente', n, { revisado:iso(dia(n - 1), 16), revisado_nombre:YO_N })); V.push(v(2, 'revision', 1, { cambio:'Se agregó el procedimiento de encofrado con grúa' })); }
      if(t === 'r') V.push(v(1, 'revision', n)); if(t === 'o') V.push(v(1, 'observada', n, { nota:'Falta la firma de la gerencia', revisado:iso(dia(1), 9), revisado_nombre:YO_N }));
      L.push({ id:'ges-' + e.k + '-' + d[0], enl:e.enl, item:d[1], cat:d[0], vig:d[2], V:V, plazo:t === 'f' ? dia(-6) : null }); }); });
    /* 24/12/2026 · los pedidos de una vez, con su carpeta */
    [['asistencia', 'Registro de asistencia: Trabajos en altura', 'capacitacion', ['a9', 'r1', 'a8', 'f']], ['boletin', 'Difusión de boletín: Caída de objetos', 'difusion', ['a3', 'a2', 'r1', 'f']], ['certificado', 'Certificado: Operador de grúa torre', 'certificados', ['a40', '', '', '']]].forEach(function(z, zi){ subs().forEach(function(e, i){ var x = z[3][i % 4]; if(!x) return; var t = x.charAt(0), n = +x.slice(1) || 0;
      L.push({ id:'ges-' + e.k + '-reg' + zi, enl:e.enl, item:z[1], cat:z[0], vig:0, clase:'registro', carpeta:z[2], pedido:'p' + zi, creado:iso(dia(12), 9), plazo:t === 'f' ? dia(-2) : dia(1), V:t === 'f' ? [] : [Object.assign({ n:1, archivos:ar(z[1].split(': ')[0] + ' firmado.pdf'), emitido:dia(n + 1), estado:t === 'a' ? 'vigente' : 'revision', entregado:iso(dia(n), 11), entregado_nombre:'Supervisor SST (ejemplo)' }, t === 'a' ? { revisado:iso(dia(Math.max(0, n - 1)), 15), revisado_nombre:YO_N } : {})] }); }); });
    T.__ges = L; return L;
  }
  function gesJ(q){ var f = function(e){ return q.V.filter(function(v){ return v.estado === e; }).pop() || null; }, vg = f('vigente'), rv = f('revision'), ob = f('observada'), nv = rv || (ob && (!vg || ob.n > vg.n) ? ob : null), b = vg || nv || {}, ds = function(d){ return Math.round((new Date(d + 'T12:00:00') - new Date(dia(0) + 'T12:00:00')) / 864e5); };
    var d = b.vence ? ds(b.vence) : null, hoy = vg ? (d != null && d < 0 ? (rv ? 'entregado' : 'vencido') : 'aprobado') : (rv ? 'entregado' : (ob ? 'observado' : 'pendiente'));
    return { id:q.id, item:q.item, cat:q.cat, cada:'una', vig_meses:q.vig || null, hoy:hoy, estado:hoy === 'vencido' ? 'aprobado' : hoy, rev:!!rv || undefined, vence:b.vence || null, emitido:b.emitido || null, dias:d, vigente:vg, nueva:nv, plazo:q.plazo, plazo_dias:q.plazo ? ds(q.plazo) : null, origen:'principal', clase:q.clase || 'gestion', carpeta:gesK(q), pedido:q.pedido || null, creado:q.creado || iso(dia(200), 9), detalle:q.detalle || null, renueva:q.renueva || null, nota:(ob || {}).nota || null }; }
  function gesK(q){ return q.carpeta || (/^prog/.test(q.cat || '') || q.cat === 'objetivos' ? 'programas' : (q.cat ? 'gestion' : 'otros')); }
  function gesCP(){ return T.__gesc = T.__gesc || [['gestion', 'Gestión SIG y SST'], ['programas', 'Programas anuales'], ['capacitacion', 'Capacitaciones y asistencia', 1], ['difusion', 'Difusión de boletines y estándares', 1], ['accidentes', 'Accidentes e incidentes', 1], ['eventos', 'Eventos y campañas', 1], ['certificados', 'Certificados y modulaciones'], ['inspecciones', 'Inspecciones y permisos', 1], ['personal', 'Personal: SCTR, EMO y EPP', 1], ['otros', 'Otros']].map(function(x){ return { k:x[0], n:x[1], mes:!!x[2], fija:true }; }); }
  R.sst_ges_carpeta_poner = function(b){ var p = (b && b.p) || {}, C = gesCP(), x = C.filter(function(y){ return y.k === p.k; })[0]; if(!x){ x = { k:'c' + Date.now(), n:p.nombre, mes:!!p.mes }; C.splice(C.length - 1, 0, x); } if(p.nombre) x.n = p.nombre; if(p.mes != null) x.mes = !!p.mes; if(p.oculta) x.oculta = true; guardar(); return { ok:true, k:x.k, carpetas:C }; };
  R.sst_ges_mover = function(b){ var p = (b && b.p) || {}, q = gesDe(p.id); if(!q) return { ok:false, motivo:'no_existe' }; q.carpeta = p.carpeta || q.carpeta; q.V.forEach(function(v){ if(v.n === +p.v){ v.anio = +p.anio; v.mes = +p.mes; } }); guardar(); return { ok:true, req:gesJ(q) }; };
  R.sst_ges_archivo = function(){ var L = [], N = {}; subs().forEach(function(e){ N[e.enl] = e.nombre; }); gesSeed().forEach(function(q){ q.V.forEach(function(v){ var f = v.emitido || v.entregado.slice(0, 10); L.push({ id:q.id, e:q.enl, sub:N[q.enl], item:q.item, cat:q.cat, clase:q.clase || 'gestion', k:gesK(q), n:v.n, a:v.anio || +f.slice(0, 4), m:v.mes || +f.slice(5, 7), st:{ vigente:'ok', revision:'rev', observada:'obs' }[v.estado] || 'ant', emitido:v.emitido, vence:v.vence, t:v.entregado, por:v.entregado_nombre, ap:v.revisado_nombre, x:v.archivos }); }); }); encSeed().forEach(function(c){ c.ents.forEach(function(e){ var f = e.entregado.slice(0, 10); L.push({ id:e.id, enc:true, e:'u' + e.uid, sub:'Equipo · ' + e.nombre, item:c.titulo, clase:'registro', k:c.carpeta, n:e.n, a:+f.slice(0, 4), m:+f.slice(5, 7), st:{ aprobado:'ok', observado:'obs' }[e.estado] || 'rev', emitido:f, t:e.entregado, por:e.nombre, ap:e.revisado_nombre, x:e.archivos }); }); }); return { ok:true, carpetas:gesCP(), lista:L.sort(function(a, b){ return b.t.localeCompare(a.t); }), arriba:[] }; };
  function gesDe(id){ return gesSeed().filter(function(x){ return x.id === id; })[0]; }
  R.sst_ges_lista = function(){ var L = gesSeed(); return { ok:true, hoy:dia(0), manda:true, central:true, carpetas:gesCP(), arriba:[], abajo:subs().map(function(e){ return { enlace:e.enl, nombre:e.nombre, ruc:e.ruc, clase:'subcontrata', lista:L.filter(function(x){ return x.enl === e.enl; }).map(gesJ) }; }) }; };
  R.sst_ges_doc = function(b){ var q = gesDe(((b && b.p) || {}).id); if(!q) return { ok:false, motivo:'no_existe' }; var e = subs().filter(function(x){ return x.enl === q.enl; })[0] || {}; return { ok:true, lado:'arriba', req:gesJ(q), enlace:q.enl, activa:true, manda:true, sub:e.nombre, principal:OBRA.nombre, versiones:q.V.slice().reverse(), pasos:[] }; };
  R.sst_ges_renovar = function(b){ var p = (b && b.p) || {}, q = gesDe(p.id); if(!q) return { ok:false, motivo:'no_existe' }; q.renueva = { nota:p.nota, plazo:p.plazo }; guardar(); return { ok:true, req:gesJ(q) }; };
  var _gesRev0 = R.sst_cad_req_revisar, _gesPon0 = R.sst_cad_req_poner;
  R.sst_cad_req_revisar = function(b){ var p = (b && b.p) || {}, q = gesDe(p.id); if(!q) return _gesRev0 ? _gesRev0(b) : { ok:false, motivo:'no_existe' }; var v = q.V.filter(function(x){ return x.estado === 'revision'; }).pop(); if(!v) return { ok:false, motivo:'no_entregado' };
    if(p.ok) q.V.forEach(function(x){ if(x.estado === 'vigente') x.estado = 'reemplazada'; }); v.estado = p.ok ? 'vigente' : 'observada'; v.revisado = iso(dia(0), 11); v.revisado_nombre = YO_N; v.nota = p.nota || null; guardar(); return { ok:true, req:gesJ(q) }; };
  R.sst_cad_req_poner = function(b){ var p = (b && b.p) || {}; if(p.anular){ if(!gesDe(p.id)) return _gesPon0 ? _gesPon0(b) : { ok:false, motivo:'no_existe' }; T.__ges = gesSeed().filter(function(x){ return x.id !== p.id; }); guardar(); return { ok:true }; }
    var n = 0, c = 0; if(!subs().some(function(e){ return e.enl === p.enlace; })) return _gesPon0 ? _gesPon0(b) : { ok:false, motivo:'no_existe' };
    (p.items || []).forEach(function(it, i){ var ya = gesSeed().filter(function(x){ return x.enl === p.enlace && x.item.toLowerCase() === String(it.item).toLowerCase(); })[0]; if(ya){ if(p.plazo && !ya.V.length){ ya.plazo = p.plazo; c++; } return; } gesSeed().push({ id:'ges-n' + Date.now() + '-' + i + p.enlace, enl:p.enlace, item:it.item, cat:it.cat || '', vig:it.vig_meses || 0, V:[], plazo:p.plazo || null, clase:it.clase || 'gestion', carpeta:it.carpeta || null, pedido:p.pedido || null, detalle:it.detalle || null, creado:new Date().toISOString() }); n++; }); guardar(); return { ok:true, nuevos:n, con_plazo:c }; };
  /* 24/12/2026 · los encargos del jefe a sus supervisores (portal/encargos.js): encargar, revisar y observar funcionan */
  var ENC_G = [['u1', 'Rojas Paredes, Ana (ejemplo)', 'jefe', true], ['u2', 'Quispe Mamani, Luis (ejemplo)', 'supervisor'], ['u3', 'Salas Ríos, Carmen (ejemplo)', 'supervisor'], ['u4', 'Vega Torres, Iván (ejemplo)', 'supervisor']];
  function encP(L){ return L.map(function(x, i){ return { k:'p' + (i + 1), t:x[0], tipo:x[1] || 'check', obl:x[2] !== 0 }; }); }
  function encSeed(){ if(T.__enc) return T.__enc; var a = ['Base firme, nivelada y con placas', 'Plataforma completa, sin huecos y asegurada', 'Baranda superior, intermedia y rodapié', 'Arriostrado o anclado a la estructura'].map(function(t){ return [t]; }).concat([['Foto de la tarjeta de operatividad', 'foto']]);
    var r = ['Accesos, circulación y rutas de evacuación libres', 'Bordes, vanos y ductos protegidos', 'Alto riesgo con PETAR y ATS firmados en el lugar', 'Extintores y botiquín a la mano y vigentes'].map(function(t){ return [t]; }).concat([['Foto general del frente', 'foto'], ['Qué se corrigió en el momento', 'texto', 0]]);
    var ent = function(id, u, per, est, n, no, extra){ return Object.assign({ id:id, uid:u, nombre:ENC_G.filter(function(g){ return g[0] === u; })[0][1], periodo:per, estado:est, n:1, mal:no ? 1 : 0, entregado:iso(dia(n), 10), archivos:[{ p:'demo', n:'informe.pdf' }], resp:{ p1:{ v:'si' }, p2:{ v:no ? 'no' : 'si', t:no ? 'Faltan dos tablones en el segundo cuerpo. Se paró el uso hasta completarlo.' : undefined, f:no ? ['demo-f'] : undefined }, p3:{ v:'si' }, p4:{ v:'si' }, p5:{ f:['demo-f'] }, p6:{ v:'Se retiró madera con clavos del pase peatonal.' } } }, extra || {}); };
    T.__enc = [{ id:'enc1', titulo:'Inspección de andamios de la torre B', detalle:'Antes de que ingrese la cuadrilla de tarrajeo', puntos:encP(a), carpeta:'inspecciones', cada:'una', vence:dia(-1), estado:'activo', creado:iso(dia(1), 8), para:['u2', 'u3'], ents:[ent('ee1', 'u2', 'una', 'entregado', 0, true)] },
      { id:'enc2', titulo:'Recorrido diario', puntos:encP(r), carpeta:'inspecciones', cada:'dia', estado:'activo', creado:iso(dia(9), 8), para:['u2', 'u3', 'u4'], ents:[ent('ee2', 'u2', dia(0), 'aprobado', 0, false, { revisado:iso(dia(0), 11), revisado_nombre:YO_N }), ent('ee3', 'u3', dia(0), 'entregado', 0, false), ent('ee4', 'u4', dia(1), 'aprobado', 1, false, { revisado:iso(dia(1), 12), revisado_nombre:YO_N })] }]; return T.__enc; }
  function encPer(c){ var d = new Date(dia(0) + 'T12:00:00'); return c.cada === 'dia' ? dia(0) : (c.cada === 'mes' ? dia(0).slice(0, 7) : (c.cada === 'semana' ? d.getFullYear() + '-S' + ('0' + Math.ceil(((d - new Date(d.getFullYear(), 0, 1)) / 864e5 + 1) / 7)).slice(-2) : 'una')); }
  R.sst_enc_lista = function(){ return { ok:true, hoy:dia(0), puede:true, yo:'u1', mios:[], carpetas:gesCP(), gente:ENC_G.map(function(g){ return { uid:g[0], nombre:g[1], rango:g[2], yo:!!g[3] }; }), equipo:encSeed().map(function(c){ return { id:c.id, titulo:c.titulo, detalle:c.detalle, puntos:c.puntos, carpeta:c.carpeta, cada:c.cada, estado:c.estado, creado:c.creado, periodo:encPer(c), vence:c.cada === 'una' ? c.vence : (c.cada === 'dia' ? dia(0) : dia(-3)), gente:c.para.map(function(u){ return { uid:u, nombre:ENC_G.filter(function(g){ return g[0] === u; })[0][1], ents:c.ents.filter(function(e){ return e.uid === u; }) }; }) }; }) }; };
  R.sst_enc_poner = function(b){ var p = (b && b.p) || {}, L = encSeed(); if(p.cerrar){ L.forEach(function(c){ if(c.id === p.cerrar) c.estado = 'cerrado'; }); guardar(); return { ok:true }; } L.unshift({ id:'enc' + Date.now(), titulo:p.titulo, detalle:p.detalle, puntos:p.puntos.map(function(x, i){ return { k:'p' + (i + 1), t:x.t, tipo:x.tipo, obl:!!x.obl }; }), carpeta:p.carpeta, cada:p.cada, vence:p.hasta, estado:'activo', creado:new Date().toISOString(), para:p.para, ents:[] }); guardar(); return { ok:true }; };
  function encDe(id){ var r = null; encSeed().forEach(function(c){ c.ents.forEach(function(e){ if(e.id === id) r = { c:c, e:e }; }); }); return r; }
  R.sst_enc_ver = function(b){ var x = encDe(((b && b.p) || {}).id); return x ? { ok:true, ent:x.e, encargo:x.c, revisa:x.e.estado === 'entregado' } : { ok:false, motivo:'no_existe' }; };
  R.sst_enc_revisar = function(b){ var p = (b && b.p) || {}, x = encDe(p.id); if(!x) return { ok:false, motivo:'no_existe' }; x.e.estado = p.ok ? 'aprobado' : 'observado'; x.e.nota = p.nota || null; x.e.revisado = new Date().toISOString(); x.e.revisado_nombre = YO_N; guardar(); return { ok:true, ent:x.e }; };
  /* 26/12/2026 · las inspecciones de las subcontratas, para la principal */
  R.sst_cad_sub_insps = function(b){ var p = (b && b.p) || {}, m = p.mes || dia(0).slice(0, 7), S = subs();
    if(p.ver) return { ok:false }; if(p.e) return { ok:true, mes:m, dias:[] };
    return { ok:true, mes:m, subs:S.map(function(e, k){ var L = [['Extintores', 'SST-INS-003'], ['Andamios', 'SST-INS-013'], ['Orden y limpieza', 'SST-INS-015']].slice(0, 3 - k % 2).map(function(x, i){ return { id:e.enl + i, n:'Inspección de ' + x[0].toLowerCase(), f:m + '-0' + (3 + i * 2 + k % 2), cl:'prog', cod:x[1], rev:'01', lib:i !== 2, por:'Supervisor (ejemplo)', pdf:'demo' }; }); return { e:e.enl, n:e.nombre, ve:true, ni:L.length, prog:{ n:4, h:L.length }, dia:{ n:0, firm:0 }, insp:L }; }) }; };
  /* 28/12/2026 · lo ejecutado del programa de inspecciones: los extintores de este mes, a medias (falta un frente) */
  R.sst_prog_insp = function(b){ var p = (b && b.p) || {}, A = +p.anio, H = dia(0), o = {}, d = null; T.sst_doc.forEach(function(x){ if(x.hoja !== 'ges-prog') return; var n = JSON.parse(x.nota); if(n.tipo === 'insp' && +n.anio === A) d = n; }); if(!d) return { ok:true, items:{} };
    var nn = function(t){ return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); };
    d.items.forEach(function(it){ var k = nn(it.n), r = {}; T.sst_inspeccion.forEach(function(f){ if(f.cl === 'no' || String(f.fecha).slice(0, 4) !== String(A) || nn(f.pn || f.tipo) !== k) return; var m = +String(f.fecha).slice(5, 7) - 1; r[m] = r[m] || { n:0, ok:true }; r[m].n++; });
      if(/extintor/.test(k) && +H.slice(0, 4) === A){ var u = !!(it.al && it.al.u), m = +H.slice(5, 7) - 1; if(!u){ var X = T.sst_equipo_qr.filter(function(e){ return e.tipo === 'Extintor' && e.estado !== 'baja'; }), G = [], ul = X[X.length - 1]; X.forEach(function(e){ var f = String(e.ubicacion || '').split(' · ')[0], g = G.filter(function(z){ return z.f === f; })[0]; if(!g){ g = { f:f, h:0, t:0 }; G.push(g); } g.t++; if(e !== ul) g.h++; }); if(X.length > 1) r[m] = { n:1, h:X.length - 1, t:X.length, ok:false, fal:[ul.codigo], fr:G }; } } o[it.id] = r; }); return { ok:true, items:o }; };
  /* 28/12/2026 · lo ejecutado del programa de capacitación: los meses pasados, completos; este mes, una hecha, una a medias y otra por dar (más lo que se registre aquí) */
  R.sst_prog_cap = function(b){ var p = (b && b.p) || {}, A = +p.anio, H = dia(0), cur = +H.slice(5, 7) - 1, o = {}, d = null, reg = [], prg = []; T.sst_doc.forEach(function(x){ var n = null; try{ n = JSON.parse(x.nota); }catch(_n){} if(!n) return; if(x.hoja === 'ges-prog' && n.tipo === 'cap' && +n.anio === A) d = n; if(x.hoja === 'ges-act' && n.k === 'cap') reg.push({ id:x.id, d:n }); if(x.hoja === 'temas' && n.t === 'E' && n.pg) prg.push({ id:x.id, pg:n.pg, pm:n.pm, fe:n.fe, v:n.qv || n.v, d:n.d, n:String(x.nombre || '').replace(/^Capacitación\s*·\s*/, ''), qr:n.qr, mat:n.mat }); }); if(!d || typeof dirigidoLee !== 'function') return { ok:true, items:{} }; prg.sort(function(a, b){ return a.fe < b.fe ? -1 : 1; });
    d.items.forEach(function(it, i){ if(it.ref || !it.n) return; var al = it.al || {}, q = dirigidoLee(it.a), D = T.sst_trabajador.filter(function(t){ return t.estatus === 'activo' && dirigidoToca(q, { puesto:t.puesto, gr:[], nuevo:false }) && (!al.f || t.ubicacion === al.f); }), r = {};
      it.m.forEach(function(v, m){ var f = A + '-' + ('0' + (m + 1)).slice(-2), G = reg.filter(function(z){ return (z.d.prog === it.id || nrm(z.d.tema) === nrm(it.n)) && String(z.d.pm || z.d.fecha).slice(0, 7) === f; }), ya = {}, ej = !/^ejc/.test(it.id) ? 0 : (A < +H.slice(0, 4) || m < cur ? 1 : (A === +H.slice(0, 4) && m === cur ? [1, .7, 0, 0, 1][i % 5] : 0)); if(+v < 1 && !G.length) return; if(!G.length && !ej && !(A === +H.slice(0, 4) && m <= cur && m >= cur - 2)) return;
        D.slice(0, Math.round(D.length * (+v ? ej : 0))).forEach(function(t){ ya[t.id] = 1; }); G.forEach(function(z){ (z.d.gente || []).forEach(function(g){ D.forEach(function(t){ if(String(g.d || '') === t.dni || nrm(g.n) === nrm(t.nombre)) ya[t.id] = 1; }); }); });
        var h = Object.keys(ya).length, papel = G.some(function(z){ return !(z.d.gente || []).length; }), n = G.length + (+v && ej ? 1 : 0), ok = !al.p || papel || !D.length ? n > 0 : h > 0 && h >= Math.ceil(D.length * al.p / 100), R0 = G.map(function(z){ return { k:'papel', id:z.id, f:z.d.fecha, n:(z.d.gente || []).length || +z.d.n || 0 }; }); if(+v && ej) R0.push({ k:'asis', id:'ej', f:m === cur ? dia(2) : f + '-15', q:YO_N, n:Math.round(D.length * ej) || 1 });
        r[m] = { n:n, h:h, t:D.length, ok:ok, fal:D.filter(function(t){ return !ya[t.id]; }).slice(0, 80).map(function(t){ return { n:t.nombre, d:t.dni, p:t.puesto }; }), r:R0 }; if(!r[m].fal.length || papel) delete r[m].fal; }); o[it.id] = r; }); return { ok:true, items:o, prg:prg }; };
  /* 29/12/2026 · los temas propios, con su presentación y sus preguntas */
  R.sst_temas_propios = function(){ return { ok:true, puede:true, lista:(T.__tp || []).map(function(t){ return { id:t.id, titulo:t.titulo, n:(t.contenido.preguntas || []).length, tipos:[], fotos:0, mat:t.contenido.mat || null, asis:t.contenido.asis || null, version:t.version, mio:true, editado:t.editado }; }) }; };
  R.sst_tema_propio_leer = function(b){ var t = (T.__tp || []).filter(function(x){ return x.id === b.p_id; })[0]; return t ? { ok:true, id:t.id, titulo:t.titulo, contenido:t.contenido, version:t.version, mio:true } : { ok:false, motivo:'no_existe' }; };
  R.sst_tema_propio_guardar = function(b){ T.__tp = T.__tp || []; var t = T.__tp.filter(function(x){ return x.id === b.p_id; })[0], nu = !t; if(nu){ t = { id:id(), version:0 }; T.__tp.unshift(t); } t.titulo = b.p_titulo; t.contenido = b.p_contenido; t.version++; t.editado = new Date().toISOString(); guardar(); return { ok:true, id:t.id, version:t.version, nuevo:nu }; };
  R.sst_nube_ver = function(){ return { ok:true, manda:true, nube:null }; };
  R.sst_inf_recordar = function(){ return { ok:true, n:0, demo:true }; };
  R.sst_obra_digital_poner = function(b){ var p = (b && b.p) || {}; T.__digital = T.__digital || {}; T.__digital[p.clave] = { aplica:!!p.aplica, nota:p.nota || null, por:'Tú (ejemplo)', cuando:new Date().toISOString() }; guardar(); return { ok:true }; };
  /* los supervisores SST de las contratistas (sst_cad_supervisores): uno o dos por empresa, uno que ya se fue */
  R.sst_cad_supervisores = function(){
    var NOMS = ['Cárdenas Vela, Rosa (ejemplo)', 'Huamán Soto, Diego (ejemplo)', 'Paredes León, Karina (ejemplo)', 'Ticona Ramos, Wilber (ejemplo)', 'Flores Díaz, Milagros (ejemplo)', 'Rojas Inga, Percy (ejemplo)', 'Medina Paz, Lucía (ejemplo)'];
    var FR = ['Torre A', 'Torre B', 'Sótano', 'Fachada', 'Calle 4', 'Patio de prefabricados'], L = [], k = 0;
    fisEmpresas().filter(function(e){ return e.via !== 'propia'; }).forEach(function(e, n){
      [0, 1].slice(0, n % 2 ? 2 : 1).forEach(function(z){
        var fue = z === 1, d = fue ? 95 : 40 + n * 37, rec = 6 + n * 3 + z, at = Math.max(0, rec - (n % 3) - 1 - z * 2), ven = n === 3 && !fue ? 2 : 0, rep = 8 + n * 4, ins = 4 + n * 2;
        var pct = Math.round(100 * at / rec), act = Math.min(100, Math.round(10 * (rep + ins) / Math.max(1, d / 30)));
        L.push({ emp:e.emp, empresa:e.nombre, via:e.via, uid:'sup-' + (++k), nombre:NOMS[k % NOMS.length], desde:dia(d + (fue ? 120 : 0)), hasta:fue ? dia(120) : null, activo:!fue, dias:d,
          frentes:[FR[(n + z) % FR.length], FR[(n + z + 2) % FR.length]].slice(0, 1 + (n % 2)), obs:{ recibidas:rec, levantadas:at + 1, a_tiempo:at, vencidas:ven },
          reportes:rep, inspecciones:ins, a_tiempo_pct:pct, actividad:act, nota:Math.max(0, Math.min(100, Math.round(0.6 * pct + 0.4 * act) - 10 * ven)) });
      });
    });
    /* las evaluaciones del ejemplo: dos por persona, menos en uno que todavía no tiene; lo que se evalúe aquí se suma */
    var V = supEv(L), rol = window.CEN && window.CEN.rol, todo = !(rol && !/^(jefe|gerente|corp)$/.test(rol));
    L.forEach(function(x){ var E = (V[x.uid] || []).filter(function(e){ return todo || e.mia; }); x.ev = { n:E.length, prom:E.length ? Math.round(E.reduce(function(a, e){ return a + e.nota; }, 0) / E.length) : null, mes:E.filter(function(e){ return e.f.slice(0, 7) === dia(0).slice(0, 7); }).length, ult:E[0] ? E[0].f : null, nota:E[0] ? E[0].nota : null, g:E[0] ? E[0].g : null, antes:E[1] ? E[1].nota : null }; if(!todo) ['obs', 'reportes', 'inspecciones', 'nota', 'frentes'].forEach(function(k){ delete x[k]; }); });
    return { ok:true, hoy:dia(0), todo:todo, cfg:null, supervisores:L };
  };
  function supCalc(R2){ var G = {}, s = 0, n = 0; R2.forEach(function(q){ if(q.v === 'na') return; s += +q.v; n++; var g = G[q.g] = G[q.g] || [0, 0]; g[0] += +q.v; g[1]++; }); var o = {}; Object.keys(G).forEach(function(k){ o[k] = Math.round(100 * G[k][0] / (2 * G[k][1])); }); return { nota:n ? Math.round(100 * s / (2 * n)) : 0, g:o }; }
  function supEv(L){
    if(T.__supev) return T.__supev; var V = T.__supev = {}, Q = typeof window._supQs === 'function' ? window._supQs(null) : [];
    L.forEach(function(x, n){ if(n === 2 || !Q.length) return; V[x.uid] = [0, 1].map(function(z){
      var R2 = Q.map(function(q, i){ var m = (i * 7 + n * 5 + z * 3) % 10; return { g:q.g, t:q.t, v:m < (x.nota >= 80 ? 1 : 3) ? (n === 4 ? '0' : '1') : (m === 9 && n > 2 ? '0' : '2') }; }), c = supCalc(R2);
      return { id:'ev' + n + z, f:dia((x.activo ? 3 : 125) + n * 2 + z * 31), por:z ? 'Jefe de SSOMA (ejemplo)' : 'Supervisor de la principal (ejemplo)', rango:z ? 'jefe' : 'supervisor', mia:false, nota:c.nota, g:c.g, resp:R2, coment:z ? '' : ['Buen control en el frente. Falta que entregue sus registros a tiempo.', 'Ordenado con sus documentos; debe estar más en campo.', '', 'Tiene observaciones vencidas: se quedó en levantarlas esta semana.'][n % 4] }; }); });
    return V;
  }
  R.sst_cad_sup_ver = function(b){ var p = (b && b.p) || {}, rol = window.CEN && window.CEN.rol, todo = !(rol && !/^(jefe|gerente|corp)$/.test(rol)); R.sst_cad_supervisores(); return { ok:true, todo:todo, l:((T.__supev || {})[p.uid] || []).filter(function(e){ return todo || e.mia; }) }; };
  R.sst_cad_sup_evaluar = function(b){ var p = (b && b.p) || {}, c = supCalc(p.resp || []); R.sst_cad_supervisores(); var V = T.__supev || (T.__supev = {}); V[p.uid] = [{ id:'ev' + Date.now(), f:dia(0), por:'Tú (ejemplo)', rango:'jefe', mia:true, nota:c.nota, g:c.g, resp:p.resp, coment:p.coment || '' }].concat((V[p.uid] || []).filter(function(e){ return !(e.mia && e.f === dia(0)); })); guardar(); return { ok:true, nota:c.nota, grupos:c.g }; };
  /* 30/12/2026 · la semana de cada subcontrata, la difusión de documentos y el legajo de los supervisores: datos de ejemplo; lo que se haga aquí se queda aquí */
  function semLun(per){ var m = /^(\d{4})-W(\d{2})$/.exec(per || ''), d; if(m){ d = new Date(+m[1], 0, 4); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + (+m[2] - 1) * 7); } else { d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); } return d; }
  function semIso(d){ return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); }
  R.sst_sem_tablero = function(b){
    var p = (b && b.p) || {}, l = semLun(p.periodo), hoy = dia(0), M = T.__semm || (T.__semm = {}), g = T.__semc || { on:true, dias:[1, 2, 3, 4, 5, 6], cierra:1, hora:'10:00' }, per = p.periodo || (window.isbSemanaDe ? window.isbSemanaDe(hoy) : ''), D = [0, 1, 2, 3, 4, 5, 6].map(function(i){ var x = new Date(l); x.setDate(x.getDate() + i); return semIso(x); });
    var F = subs().map(function(e, k){ var o = Math.max(4, Math.round((e.gente || 40) * .3)), s = 1 + k % 3, r = { enlace:e.enl, emp:e.emp || e.enl, nombre:e.nombre, ruc:e.ruc, faltan:[], o:0, s:0, op:0, sp:0, hht:0, hhc:0, n:0, acc:0, inc:0, pend:0, antes:k === 3 ? 1 : 0 };
      r.dias = D.map(function(f, i){ if(f >= hoy) return { f:f, e:'viene' }; if(i === 6) return { f:f, e:'no' }; if((k % 4 === 1 && (i === 2 || i === 3)) || k % 4 === 3){ r.faltan.push(f); return { f:f, e:'falta', o:k % 4 === 1 && i === 3 ? o : undefined }; } var oo = o + (i * 3 + k) % 4, h = Math.round((oo * 8.5 + s * 9) * 10) / 10, c = Math.round((oo + s) * 10 / 60 * 100) / 100; r.n++; r.o = Math.max(r.o, oo); r.s = s; r.hht += h; r.hhc += c; return { f:f, e:'ok', o:oo, s:s, hht:h, hhc:c, de:['tareo', 'apertura', 'mano'][k % 3] }; });
      r.op = r.o; r.sp = r.s; r.pend = k % 4 === 1 && r.faltan.length ? 1 : 0; r.hht = Math.round(r.hht * 10) / 10; r.hhc = Math.round(r.hhc * 100) / 100; r.est = !r.faltan.length ? 'ok' : (r.n ? 'falta' : 'nada'); r.medidas = M[e.enl + per] || []; return r; });
    return { ok:true, periodo:per, d0:D[0], d1:D[6], hoy:hoy, cierra:(function(){ var x = new Date(l); x.setDate(x.getDate() + 6 + +g.cierra); return semIso(x); })(), cfg:g, manda:true, filas:F }; };
  R.sst_sem_historia = function(b){
    var u = ((b && b.p) || {}).enlace, H = new Date(), hoy = dia(0), sem = [];
    var F = subs().map(function(e, k){ var d = new Date(H.getFullYear(), H.getMonth() - [5, 3, 4, 1][k % 4], 3 + k * 4), G = {}, W = {}; d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); var d0 = semIso(d), o = Math.max(4, Math.round((e.gente || 40) * .3)), s = 1 + k % 3;
      for(var i = 0; semIso(d) < hoy; i++, d.setDate(d.getDate() + 1)){ if(d.getDay() === 0) continue; var f = semIso(d), m = f.slice(0, 7), oo = o + Math.round(o * .4 * Math.sin(i / 24)) + i % 3, h = Math.round((oo * 8.5 + s * 9) * 10) / 10, c = Math.round((oo + s) * 10 / 60 * 100) / 100, lu = new Date(d); lu.setDate(lu.getDate() - ((lu.getDay() + 6) % 7));
        [[G, m], [W, m + '|' + semIso(lu)]].forEach(function(z){ var t = z[0][z[1]] || (z[0][z[1]] = { m:m, d0:f, n:0, o:0, s:0, so:0, ss:0, hht:0, hhc:0, acc:0, inc:0 }); t.d1 = f; t.n++; t.o = Math.max(t.o, oo); t.s = Math.max(t.s, s); t.so += oo; t.ss += s; t.hht = Math.round((t.hht + h) * 10) / 10; t.hhc = Math.round((t.hhc + c) * 100) / 100; }); }
      if(u === e.enl) sem = Object.keys(W).sort().map(function(q){ return W[q]; }); return { enlace:e.enl, nombre:e.nombre, ruc:e.ruc, desde:d0, activa:true, meses:Object.keys(G).sort().map(function(q){ return G[q]; }) }; });
    return { ok:true, hoy:hoy, filas:u ? F.filter(function(x){ return x.enlace === u; }) : F, semanas:u ? sem : undefined }; };
  R.sst_sem_medida = function(b){ var p = b.p, M = T.__semm || (T.__semm = {}), k = p.enlace + p.periodo, n = /llamada|amon/.test(p.tipo) ? (T.__semn = (T.__semn || 0) + 1) : null; (M[k] = M[k] || []).unshift({ id:'m' + Date.now(), n:n, tipo:p.tipo, motivo:p.motivo, plazo:p.plazo || null, estado:'abierta', por:'Tú (ejemplo)', t:new Date().toISOString(), dias:(R.sst_sem_tablero({ p:p }).filas.filter(function(x){ return x.enlace === p.enlace; })[0] || {}).faltan }); guardar(); return { ok:true }; };
  R.sst_sem_anular = function(b){ Object.keys(T.__semm || {}).forEach(function(k){ T.__semm[k].forEach(function(m){ if(m.id === b.p.id){ m.estado = 'anulada'; m.nota = b.p.nota; } }); }); guardar(); return { ok:true }; };
  R.sst_sem_cfg = function(b){ T.__semc = { on:b.p.on, dias:b.p.dias, cierra:+b.p.cierra, hora:b.p.hora }; guardar(); return { ok:true }; };
  function difSeed(){ if(T.__dif) return T.__dif; var u = 'data:application/pdf,ejemplo'; T.__dif = [{ id:'dif-1', tipo:'estandar', clase:'estandar', titulo:'Estándar de trabajos en altura (ejemplo)', codigo:'EST-SST-01', version:'2', url:u, difundir:true, mural:false, foto:1, plazo:dia(-4), estado:'vigente', creado:iso(dia(6), 9), para:'todas' }, { id:'dif-2', tipo:'boletin', clase:'boletin', titulo:'Boletín de la semana: golpe de calor (ejemplo)', url:u, difundir:false, mural:true, hasta:dia(-10), estado:'vigente', creado:iso(dia(3), 8), para:'todas', propia:true }, { id:'dif-0', tipo:'estandar', clase:'estandar', titulo:'Estándar de trabajos en altura (ejemplo)', codigo:'EST-SST-01', version:'1', url:u, difundir:true, estado:'retirado', retirado:iso(dia(6), 9), retiro_motivo:'Reemplazado por la versión 2', creado:iso(dia(160), 9), para:'todas' }]; return T.__dif; }
  R.sst_est_lista = function(){ return { ok:true, manda:true, abajo:[], arriba:difSeed().map(function(s, z){ var E = subs().map(function(e, k){ var g = Math.max(5, Math.round((e.gente || 40) * .3)), viejo = s.estado !== 'vigente', nue = /^n/.test(s.id), fi = !s.difundir ? 0 : (nue ? 0 : (viejo ? g : [g, Math.round(g * .6), g, Math.round(g * .2)][k % 4])), rec = nue ? null : (viejo || k % 4 !== 3 ? iso(dia(5 - k % 3), 10) : null), p = nue ? 0 : Math.max(fi, Math.round(g * [.9, .7, .8, .1][k % 4])), f = []; if(!rec) f.push('recibido'); if(s.difundir && fi < g) f.push('firmas'); if(s.foto) f.push('foto'); return { enlace:e.enl, emp:e.emp || e.enl, nombre:e.nombre, recibido:rec, por:rec ? 'Supervisor (ejemplo)' : null, firmas:s.difundir ? fi : null, gente:g, uso:{ p:p, v:Math.round(p * 1.6), r:Math.round(p * .4), b:Math.round(p * .2), pb:0 }, falta:viejo ? [] : f }; });
      var S = function(f){ return E.reduce(function(a, x){ return a + (f(x) || 0); }, 0); }; return Object.assign({}, s, { empresas:E, uso:{ p:S(function(x){ return x.uso.p; }), v:S(function(x){ return x.uso.v; }), r:S(function(x){ return x.uso.r; }), b:S(function(x){ return x.uso.b; }) }, tot:{ gente:S(function(x){ return x.gente; }), firmas:S(function(x){ return x.firmas; }) } }); }) }; };
  R.sst_est_poner = function(b){ var p = b.p, L = difSeed(); if(p.reemplaza) L.forEach(function(s){ if(s.id === p.reemplaza){ s.estado = 'retirado'; s.retirado = new Date().toISOString(); s.retiro_motivo = 'Reemplazado por la versión ' + (p.version || 'nueva'); } }); L.unshift({ id:'n' + Date.now(), tipo:'estandar', clase:p.clase, titulo:p.titulo, codigo:p.codigo, version:p.version, texto:p.texto, url:p.url, difundir:p.difundir, mural:p.mural, foto:+p.foto || null, plazo:p.plazo, hasta:p.hasta, para:p.para, propia:p.propia, estado:'vigente', creado:new Date().toISOString() }); guardar(); return { ok:true, empresas:subs().length }; };
  R.sst_est_retirar = function(b){ difSeed().forEach(function(s){ if(s.id === b.p.id){ s.estado = 'retirado'; s.retirado = new Date().toISOString(); } }); guardar(); return { ok:true }; };
  R.sst_est_recordar = function(){ return { ok:true, n:1 }; }; R.sst_est_revisar = function(){ return { ok:true }; };
  R.sst_est_quien = function(){ return { ok:true, uso:[{ n:'Quispe Rojas, Juan (ejemplo)', c:'Oficial', v:3, b:1, t:iso(dia(1), 7) }, { n:'Soto Vega, Ana (ejemplo)', c:'Operaria', v:1, b:0, t:iso(dia(2), 7) }], firmas:[{ n:'Quispe Rojas, Juan (ejemplo)', t:iso(dia(1), 7) }], faltan:['Soto Vega, Ana (ejemplo)', 'Ramos Díaz, Luis (ejemplo)'] }; };
  function entQ(){ return [['¿Cuándo se hace el ATS?', ['Al terminar la jornada', 'Una vez por semana', 'Antes de empezar, con la cuadrilla'], 2], ['Llega un trabajador sin su inducción. ¿Qué haces?', ['Entra con un compañero', 'No entra a trabajar hasta completarla', 'Se induce mañana'], 1], ['Cae una herramienta y no golpea a nadie. ¿Qué se hace?', ['Nada', 'Se anota si se repite', 'Se reporta, se busca la causa y se corrige'], 2]].map(function(q){ return { t:q[0], o:q[1], c:q[2] }; }); }
  function supSeed(){ if(T.__sup) return T.__sup; var S = subs(), E = S.map(function(e){ return e; }); R.sst_cad_supervisores(); var A = R.sst_cad_supervisores().supervisores;
    var L = A.map(function(x, i){ return { id:'leg-' + i, uid:x.uid, emp:x.emp, empresa:x.empresa, nombre:x.nombre, cargo:'Supervisor SST', doc:'0000000' + i, frente:(x.frentes || [])[0], ingreso:x.desde, proyecto:dia(x.dias + (i % 2 ? 210 : 0) + (x.hasta ? 120 : 0)), salida:x.hasta || null, estado:x.activo ? 'activo' : 'libre', historia:[], recom:x.activo ? null : 'si', recom_nota:x.activo ? null : 'Ordenado y siempre en campo (ejemplo)', recom_por:'Jefe de SSOMA (ejemplo)', recom_t:iso(dia(100), 9), docs:i % 3 === 2 ? [] : [{ id:'d' + i, tipo:'cv', n:'CV (ejemplo).pdf', u:'demo', f:x.desde }, { id:'c' + i, tipo:'capacitacion', n:'Trabajos en altura (ejemplo).pdf', u:'demo', f:x.desde }].slice(0, 1 + i % 2) }; });
    var e0 = E[0] || {}, e1 = E[1] || e0; L.push({ id:'leg-p1', nombre:'Salas Vega, Bruno (ejemplo)', doc:'00000091', empresa:e0.nombre, enlace:e0.enl, cargo:'Supervisor SST', frente:'Torre A', previsto:dia(-5), estado:'postula', ing:'postula', docs:[], historia:[] }, { id:'leg-p2', nombre:'Luna Ríos, Carla (ejemplo)', doc:'00000092', empresa:e1.nombre, enlace:e1.enl, cargo:'Supervisora SST', frente:'Sótano', previsto:dia(-3), estado:'postula', ing:'postula', docs:[{ id:'dp2', tipo:'cv', n:'CV Carla (ejemplo).pdf', u:'demo', f:dia(1) }], historia:[], ent:{ id:'ent-2', sup:'leg-p2', estado:'rendida', asig:'yo', asig_n:'Tú (ejemplo)', nombre:'Carla Luna Ríos', doc:'00000092', nota:67, enviado:iso(dia(0), 8), preguntas:entQ().map(function(q, i){ return Object.assign(q, { r:i === 1 ? 0 : q.c }); }) } });
    return (T.__sup = L); }
  R.sst_sup_lista = function(){ var rol = window.CEN && window.CEN.rol, todo = !(rol && !/^(jefe|gerente|corp)$/.test(rol)); return { ok:true, todo:todo, l:JSON.parse(JSON.stringify(supSeed())), empresas:subs().map(function(e){ return { enlace:e.enl, emp:e.emp || e.enl, n:e.nombre, ruc:e.ruc }; }) }; };
  R.sst_ent_lista = function(){ return { ok:true, manda:true, yo:'yo', q:T.__entq || entQ(), min:T.__entm || 70, equipo:[{ uid:'yo', n:'Tú (ejemplo)' }, { uid:'u2', n:'Supervisora de la principal (ejemplo)' }], l:supSeed().filter(function(s){ return s.estado === 'postula'; }).map(function(s){ return { sup:s.id, nombre:s.nombre, e:s.ent || null }; }) }; };
  function supDe(id){ return supSeed().filter(function(s){ return s.id === id; })[0]; }
  R.sst_sup_guardar = function(b){ var p = b.p, s = p.id ? supDe(p.id) : supSeed().filter(function(z){ return p.uid && z.uid === p.uid; })[0]; if(!s){ s = { id:'leg-' + Date.now(), docs:[], historia:[], estado:p.ing === 'postula' ? 'postula' : 'activo' }; supSeed().push(s); } ['nombre', 'doc', 'cargo', 'cel', 'frente', 'ingreso', 'proyecto', 'previsto', 'salida', 'enlace', 'empresa', 'ing', 'nota_prev'].forEach(function(k){ if(p[k] !== undefined && p[k] !== '') s[k] = p[k]; }); if(p.enlace) s.empresa = (subs().filter(function(e){ return e.enl === p.enlace; })[0] || {}).nombre || s.empresa; if(p.salida) s.estado = 'libre'; guardar(); return { ok:true, id:s.id }; };
  R.sst_sup_cargar = function(b){ var I = b.p.filas.map(function(f){ return R.sst_sup_guardar({ p:f }).id; }); return { ok:true, nuevos:I.length, actualizados:0, malos:[], ids:I }; };
  R.sst_sup_archivo = function(b){ var s = supDe(b.p.sup); if(b.p.quitar) s.docs = s.docs.filter(function(d){ return d.id !== b.p.quitar; }); else s.docs.unshift({ id:'d' + Date.now() + Math.random(), tipo:b.p.tipo, n:b.p.nombre, u:'demo', f:dia(0), peso:b.p.peso }); guardar(); return { ok:true }; };
  R.sst_sup_recomienda = function(b){ var s = supDe(b.p.sup); s.recom = b.p.recom || null; s.recom_nota = b.p.nota; s.recom_por = 'Tú (ejemplo)'; s.recom_t = new Date().toISOString(); guardar(); return { ok:true }; };
  R.sst_sup_borrar = function(b){ T.__sup = supSeed().filter(function(s){ return s.id !== b.p.sup; }); guardar(); return { ok:true }; }; R.sst_sup_pedir = function(){ return { ok:true, n:subs().length }; };
  R.sst_ent_citar = function(b){ var s = supDe(b.p.sup); s.estado = 'postula'; s.ing = 'postula'; s.ent = { id:'ent-' + Date.now(), sup:s.id, estado:'citada', asig:b.p.asig, asig_n:b.p.asig === 'yo' ? 'Tú (ejemplo)' : 'Supervisora de la principal (ejemplo)', cita:b.p.cita || null, nombre:s.nombre, doc:s.doc }; guardar(); return { ok:true }; };
  R.sst_frentes_lista = function(){ return { ok:true, l:FRENTES.slice(), registrados:true }; };
  R.sst_inf_obs_sub = function(){ var m = iso(dia(0)).slice(0, 7); return { ok:true, l:[{ id:'os1', n:'OB-0001', f:m + '-02', cond:false, riesgo:'alto', titulo:'Sin anclarse en el borde de losa (ejemplo)', lugar:'Torre A, piso 5', eo:'Encofrados Rímac S.A.C.', estado:'cerrada', vence:m + '-03', fc:m + '-03', plan:'Se instaló la línea de vida' }] }; };
  R.sst_sup_mio = function(b){ var p = (b && b.p) || {}; if(p.guardar){ T.__supm = Object.assign({ enlace:'ej', de:'Constructora principal (ejemplo)', docs:[] }, p, { propio:iso(dia(0)) }); guardar(); } return { ok:true, l:[T.__supm || { enlace:'ej', de:'Constructora principal (ejemplo)', docs:[] }] }; };
  R.sst_sup_presentar = function(b){ (T.__supp = T.__supp || []).unshift({ nombre:b.p.nombre, cargo:b.p.cargo, frente:b.p.frente, previsto:b.p.previsto, de:'Constructora principal (ejemplo)', estado:'postula' }); guardar(); return { ok:true }; };
  R.sst_sup_presentados = function(){ return { ok:true, l:T.__supp || [] }; };
  R.sst_ent_qr = function(){ return { ok:true, token:'ejemplo', vence:new Date(Date.now() + 4 * 36e5).toISOString(), n:(T.__entq || entQ()).length }; };
  R.sst_ent_ver = function(b){ var s = supSeed().filter(function(z){ return z.ent && z.ent.id === b.p.id; })[0]; return s ? { ok:true, e:JSON.parse(JSON.stringify(s.ent)) } : { ok:false, motivo:'no_existe' }; };
  R.sst_ent_cerrar = function(b){ var s = supSeed().filter(function(z){ return z.ent && z.ent.id === b.p.id; })[0]; Object.assign(s.ent, { estado:'cerrada', resultado:b.p.resultado, coment:b.p.coment, firma_ent:b.p.firma, temas:b.p.temas, cerrado:new Date().toISOString(), cerrado_n:'Tú (ejemplo)' }); s.estado = b.p.resultado === 'aprobado' ? 'habilitado' : 'no'; s.ing = b.p.resultado === 'aprobado' ? 'habilitado' : 'no_habilitado'; if(b.p.ingreso) s.ingreso = b.p.ingreso; if(b.p.frente) s.frente = b.p.frente; guardar(); return { ok:true }; };
  R.sst_ent_cfg = function(b){ if(b.p.base){ T.__entq = null; T.__entm = 70; } else { T.__entq = b.p.q; T.__entm = +b.p.min; } guardar(); return { ok:true, q:T.__entq || entQ(), min:T.__entm || 70 }; };
  /* 30/12/2026 · el análisis de EPP, con las entregas del ejemplo (las mismas cuentas del servidor) */
  R.sst_epp_analisis = function(b){
    var p = b.p.p || b.p, D = p.desde, H = p.hasta, dias = Math.round((Date.parse(H) - Date.parse(D)) / 864e5) + 1, D0 = new Date(Date.parse(D) - dias * 864e5).toISOString().slice(0, 10), P = {}, ACTS = ['Encofrado', 'Trabajo en altura', 'Soldadura', 'Vaciado de concreto', 'Orden y limpieza'];
    (T.sst_trabajador || []).forEach(function(t){ P[t.dni] = t; });
    var todo = T.sst_kardex.map(function(k){ var t = P[k.trabajador] || {}, i = String(k.trab_nombre).length % 5; return { f:String(k.fecha).slice(0, 10), epp:k.epp, n:+k.cantidad || 1, t:k.tipo, tr:k.trab_nombre, p:t.puesto, fre:k.ubicacion || t.ubicacion, act:ACTS[/sold/i.test(t.puesto || '') ? 2 : i], sup:i < 2 ? 'Almacenero (ejemplo)' : (i < 4 ? 'Paredes Ramos, Iván (ejemplo)' : YO_N), que:i < 2 ? 'almacen' : 'supervisor' }; })
      .filter(function(k){ return k.f >= D0 && k.f <= H && (!p.frente || k.fre === p.frente); });
    var A = todo.filter(function(k){ return k.f >= D; }), B = todo.filter(function(k){ return k.f < D; }), act = (T.sst_trabajador || []).filter(function(t){ return (t.estatus || 'activo') === 'activo' && (!p.frente || t.ubicacion === p.frente); });
    var suma = function(L, f){ return L.reduce(function(s, k){ return s + (f && !f(k) ? 0 : k.n); }, 0); }, C = function(k){ return k.t === 'C'; }, X = function(k){ return k.t === 'P'; }, gente = function(L){ var o = {}; L.forEach(function(k){ o[k.tr] = 1; }); return Object.keys(o).length; };
    var top = function(L){ var o = {}; L.forEach(function(k){ o[k.epp] = (o[k.epp] || 0) + k.n; }); return Object.keys(o).sort(function(x, y){ return o[y] - o[x]; })[0]; };
    var por = function(q, mas){ var o = {}; A.forEach(function(k){ if(k[q]) (o[k[q]] = o[k[q]] || []).push(k); }); return Object.keys(o).map(function(n){ var L = o[n]; return Object.assign({ n:n, u:suma(L), per:gente(L), c:suma(L, C), p:suma(L, X) }, mas ? mas(L, n) : {}); }).sort(function(x, y){ return y.u - x.u; }); };
    var pu = {}; por('p').forEach(function(x){ pu[x.n] = { m:x.u / x.per, c:x.per }; });
    return { ok:true, alcance:'todos', desde:D, hasta:H, tot:{ u:suma(A), e:A.length, per:gente(A), c:suma(A, C), p:suma(A, X), gente:act.length }, antes:{ u:suma(B), p:suma(B, X) }, epp:por('epp'), trab:por('tr', function(L){ var q = pu[L[0].p] || {}; return { puesto:L[0].p, fre:L[0].fre, top:top(L), prom:q.m, pares:q.c }; }),
      sup:por('sup', function(L){ return { que:L[0].que, e:L.length }; }), fre:por('fre', function(L, n){ return { gente:act.filter(function(t){ return t.ubicacion === n; }).length }; }), act:por('act', function(L){ return { top:top(L) }; }), puesto:por('p', function(L){ return { top:top(L) }; }).sort(function(x, y){ return y.u / y.per - x.u / x.per; }),
      meses:(function(){ var o = {}; A.forEach(function(k){ var m = k.f.slice(0, 7); o[m] = o[m] || { m:m, u:0, p:0 }; o[m].u += k.n; if(X(k)) o[m].p += k.n; }); return Object.keys(o).sort().map(function(m){ return o[m]; }); })(),
      frentes:Object.keys((T.sst_trabajador || []).reduce(function(o, t){ if(t.ubicacion) o[t.ubicacion] = 1; return o; }, {})).sort() };
  };
  /* 25/12/2026 · producción con SST (portal/produccion.js), de ejemplo: se programa, se revisa y se anota en este navegador; nada se guarda */
  (function(){
    var H = new Date(), iso = function(n){ var d = new Date(H.getFullYear(), H.getMonth(), H.getDate() + n, 12); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }, h = iso(0), N = 0, id = function(){ return 'dp-' + (++N); }, K = function(t){ return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
    var F = ['Torre A', 'Torre B', 'Sótano 1'], S = [{ e:'ds1', n:'Encofrados Ejemplo S.A.C.' }, { e:'ds2', n:'Instalaciones Ejemplo E.I.R.L.' }], L = [], t = function(fr, a, u, f, e, d, x){ var o = Object.assign({ id:id(), t:'trabajo', fr:fr, f:iso(f), d:Object.assign({ a:a, u:u }, d), e:e, n:'Ing. de producción (ejemplo)', c:Date.now() + f * 864e5 }, x || {}); L.push(o); return o; }, av = function(w, f, n, g){ L.push({ id:id(), t:'avance', pa:w.id, fr:w.fr, f:iso(f), d:{ n:n, a:w.d.a, g:g }, e:'ok', n:'Maestro (ejemplo)', emp:w.emp, c:Date.now() + f * 864e5 }); };
    var w1 = t('Torre A', 'Encofrado de losa', 'm2', -2, 'listo', { z:'Piso 3', g:12, meta:180, r:['altura'], rev:{ n:'Jefe SST (ejemplo)', q:iso(-2) + ' 07:05' } }, { h:iso(1), en:'ds1', emp:S[0].n }), w2 = t('Torre B', 'Muros de ladrillo', 'm2', 0, 'listo', { z:'Piso 2', g:8, meta:30, r:[] }), w3 = t('Sótano 1', 'Tubería enterrada', 'm', 0, 'falta', { z:'Eje C', g:5, meta:25, r:['excavacion'], nec:[{ t:'Permiso de excavación', ok:false }, { t:'Talud o entibado, revisado', ok:true }], rev:{ n:'Jefe SST (ejemplo)', q:h + ' 07:20' } }, { en:'ds2', emp:S[1].n });
    t('Torre A', 'Vaciado de concreto con bomba', 'm3', 2, 'plan', { z:'Losa piso 3', g:16, meta:42, r:['equipo'] }); t('Torre B', 'Tarrajeo exterior', 'm2', 1, 'plan', { g:6, meta:40, r:['altura'] }); var w0 = t('Torre B', 'Muros de ladrillo', 'm2', -3, 'hecho', { z:'Piso 1', g:8, meta:60 }, { h:iso(-1) });
    av(w1, -2, 46, 12); av(w1, -1, 52, 12); av(w1, 0, 38, 12); av(w0, -3, 20, 8); av(w0, -2, 22, 8); av(w0, -1, 18, 8); av(w2, 0, 14, 8);
    [['Torre A', 'Encofrado de losa', 'm2', 620], ['Torre B', 'Muros de ladrillo', 'm2', 340]].forEach(function(m){ L.push({ id:id(), t:'meta', fr:m[0], f:iso(-20), d:{ a:m[1], u:m[2], n:m[3] }, e:'' }); });
    L.push({ id:id(), t:'parada', fr:'Torre A', f:iso(-1), d:{ m:'Falta de material', i:'10:00', s:'11:30', g:12 }, e:'cerrada', n:'Maestro (ejemplo)', c:Date.now() - 9e7 }, { id:id(), t:'parada', fr:'Sótano 1', f:h, d:{ m:'Espera de permiso o liberación', i:'07:30', g:5 }, e:'abierta', n:'Maestro (ejemplo)', c:Date.now() }, { id:id(), t:'obs', fr:'Torre B', f:iso(-1), d:{ x:'Muro fuera de plomo en el eje 4', c:'calidad', q:'Maestro de albañilería (ejemplo)', p:iso(1) }, e:'abierta', c:Date.now() - 8e7, mio:true });
    var B = {}, da = function(x){ return JSON.parse(JSON.stringify(x)); };
    R.sst_prod_ver = function(){ var A = {}; L.forEach(function(x){ if(x.t === 'avance'){ var k = K(x.fr) + '|' + K(x.d.a); A[k] = (A[k] || (x.fr === 'Torre A' ? 210 : 120)) + (+x.d.n); } }); return { ok:true, hoy:h, yo:{ r:'sst', n:'Jefe SST (ejemplo)' }, central:true, l:da(L.filter(function(x){ return x.e !== 'cancelado'; })), acum:Object.keys(A).map(function(k){ return { fk:k.split('|')[0], ak:k.split('|')[1], n:A[k] }; }), frentes:F.map(function(n, i){ return { n:n, prod:['Ana Torres', 'Luis Rojas', 'Luis Rojas'][i] + ' (ejemplo)', sst:'Jefe SST (ejemplo)' }; }), subs:S, arriba:[], ape:[{ f:h, fr:'Torre A', emp:S[0].n, n:14, h:'07:05', act:['Encofrado de losa'] }, { f:h, fr:'Torre B', n:9, h:'07:00', act:['Muros de ladrillo'] }] }; };
    R.sst_prod_guardar = function(b){ var p = b.p.p || b.p, x = L.filter(function(y){ return y.id === p.id; })[0], s = S.filter(function(y){ return y.e === p.enlace; })[0], w = L.filter(function(y){ return y.id === p.padre; })[0]; if(p.tipo === 'falta'){ B[p.fecha + p.d.t] = p.d.m; return { ok:true }; } if(p.tipo === 'meta') L = L.filter(function(y){ return !(y.t === 'meta' && K(y.fr) === K(p.frente) && K(y.d.a) === K(p.d.a)); });
      var o = { id:p.id || id(), t:p.tipo, fr:w ? w.fr : p.frente, f:p.fecha || h, h:p.hasta || undefined, d:da(p.d), e:p.tipo === 'trabajo' ? 'plan' : (p.tipo === 'parada' ? (p.d.s ? 'cerrada' : 'abierta') : (p.tipo === 'obs' ? 'abierta' : 'ok')), n:'Tú (ejemplo)', mio:true, pa:p.padre || undefined, en:p.enlace || undefined, emp:s ? s.n : (w ? w.emp : undefined), c:Date.now() }; if(x) L[L.indexOf(x)] = o; else L.push(o); return { ok:true, x:da(o) }; };
    R.sst_prod_revisar = function(b){ var p = b.p.p || b.p, x = L.filter(function(y){ return y.id === p.id; })[0]; if(!x) return { ok:false, motivo:'no_existe' }; x.e = p.ok ? 'listo' : 'falta'; x.d.nec = p.nec; x.d.rev = { n:'Tú (ejemplo)', q:h, x:p.nota || undefined }; return { ok:true, x:da(x) }; };
    R.sst_prod_estado = function(b){ var p = b.p.p || b.p, x = L.filter(function(y){ return y.id === p.id; })[0]; if(!x) return { ok:false, motivo:'no_existe' }; x.e = p.estado; if(p.s) x.d.s = p.s; if(p.estado === 'levantada') x.d.lev = { n:'Tú (ejemplo)', x:p.nota, foto:p.foto || undefined, q:h }; return { ok:true, x:da(x) }; };
    R.sst_prod_gente = function(b){ var p = b.p.p || b.p, D = [], d = p.desde; while(d <= p.hasta && D.length < 31){ D.push(d); var q = new Date(d + 'T12:00:00'); q.setDate(q.getDate() + 1); d = q.getFullYear() + '-' + ('0' + (q.getMonth() + 1)).slice(-2) + '-' + ('0' + q.getDate()).slice(-2); }
      return { ok:true, yo:{ r:'sst' }, con:5, l:(T.sst_trabajador || []).filter(function(t){ return (t.estatus || 'activo') === 'activo'; }).slice(0, 60).map(function(t, i){ var o = {}, f = {}; D.forEach(function(x, k){ if(B[x + t.id]) f[x] = B[x + t.id]; else if(x <= h && new Date(x + 'T12:00:00').getDay() && (i * 7 + k * 3) % 11) o[x] = ['0' + (6 + (i % 2)) + ':' + (40 + (i + k) % 19), x === h ? null : '17:' + (10 + (i * 3 + k) % 40)]; }); return { id:t.id, n:t.nombre, p:t.puesto, fr:t.ubicacion, d:o, f:f }; }) }; };
    R.sst_prod_resumen = function(){ return { ok:true, yo:'sst', hoy:3, man:2, esp:L.filter(function(x){ return x.t === 'trabajo' && x.e === 'plan'; }).length, falta:1, par:1, obs:1, total:L.length }; };
  })();
  window.OBRASST_DEMO.rpc = function(fn, p){ var f = R[fn]; return typeof f === 'function' ? f({ p:p || {} }) : f; };

  /* ── 6 · el servidor de mentira ── */
  function filtrar(filas, qs){
    var r = filas.slice();
    qs.forEach(function(v, k){
      if(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns', 'apikey'].indexOf(k) > -1) return;
      if(k === 'or' || k === 'and') return;
      if(BASE && (k === 'empresa' || k === 'duenio')) return;   /* la obra del ejemplo de arriba tiene su propio id */
      var m = /^(not\.)?(eq|neq|gte|lte|gt|lt|in|is|like|ilike|cs)\.(.*)$/.exec(v); if(!m) return;
      var no = !!m[1], op = m[2], val = m[3];
      r = r.filter(function(f){
        var x = k.indexOf('->>') > 0 ? (f[k.split('->>')[0]] || {})[k.split('->>')[1]] : f[k], ok;
        if(op === 'eq') ok = String(x) === val; else if(op === 'neq') ok = String(x) !== val;
        else if(op === 'gte') ok = String(x) >= val; else if(op === 'lte') ok = String(x) <= val;
        else if(op === 'gt') ok = String(x) > val; else if(op === 'lt') ok = String(x) < val;
        else if(op === 'in') ok = val.replace(/^\(|\)$/g, '').split(',').map(function(s){ return s.replace(/^"|"$/g, ''); }).indexOf(String(x)) > -1;
        else if(op === 'is') ok = val === 'null' ? x == null : String(x) === val;
        else if(op === 'like' || op === 'ilike'){ var re = new RegExp('^' + val.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/%/g, '.*') + '$', op === 'ilike' ? 'i' : ''); ok = re.test(String(x == null ? '' : x)); }
        else ok = true;
        return no ? !ok : ok;
      });
    });
    /* alias:campo->>clave, como el servidor */
    var al = String(qs.get('select') || '').split(',').map(function(z){ return /^(\w+):(\w+)->>(\w+)$/.exec(z); }).filter(Boolean); if(al.length) r = r.map(function(f){ var o = Object.assign({}, f); al.forEach(function(m){ var v = (f[m[2]] || {})[m[3]]; o[m[1]] = v == null ? null : v; }); return o; });
    var ord = qs.get('order');
    if(ord){ var o = ord.split(',')[0].split('.'), c = o[0], desc = o[1] === 'desc'; r.sort(function(a, b){ var x = a[c], y = b[c]; if(x === y) return 0; if(x == null) return 1; if(y == null) return -1; return (x > y ? 1 : -1) * (desc ? -1 : 1); }); }
    var off = +(qs.get('offset') || 0), lim = qs.get('limit'); r = r.slice(off, lim ? off + (+lim) : undefined);
    return r;
  }
  function resp(o, st, tipo){ return new Response(typeof o === 'string' ? o : JSON.stringify(o), { status:st || 200, headers:{ 'Content-Type':tipo || 'application/json' } }); }
  var archivos = {};
  function manejar(url, opt){
    var u = new URL(url), met = ((opt && opt.method) || 'GET').toUpperCase(), p = u.pathname, cuerpo = null;
    try{ cuerpo = opt && opt.body && typeof opt.body === 'string' ? JSON.parse(opt.body) : (opt && opt.body) || null; }catch(e){ cuerpo = opt.body; }
    if(p.indexOf('/auth/v1/user') === 0) return resp({ id:'u-demo', email:'demo@obra.test', user_metadata:{ nombres:'Ana', apellidos:'Rojas Paredes (ejemplo)', cel:'900000000' } });
    if(p.indexOf('/auth/v1/token') === 0) return resp({ access_token:'tok-demo', refresh_token:'ref-demo', expires_in:360000, user:{ id:'u-demo', email:'demo@obra.test' } });
    if(p.indexOf('/auth/v1/') === 0) return resp({});
    if(p.indexOf('/storage/v1/object/') === 0){
      var ruta = decodeURIComponent(p.replace(/^\/storage\/v1\/object\/(public\/|authenticated\/|sign\/)?/, ''));
      if(met === 'POST' || met === 'PUT'){ archivos[ruta] = opt.body; return resp({ Key:ruta }); }
      if(archivos[ruta]) return new Response(archivos[ruta], { status:200 });
      return resp({}, 404);
    }
    if(p.indexOf('/storage/v1/') === 0) return resp(met === 'GET' ? [] : { Key:'x' });
    if(p.indexOf('/functions/v1/') === 0) return resp({ ok:false, motivo:'demo' });
    var m = /^\/rest\/v1\/rpc\/([a-z0-9_]+)/.exec(p);
    if(m){ var f = R[m[1]]; if(typeof f === 'function') return resp(f(cuerpo || {})); if(f !== undefined) return resp(f); return resp(m[1].indexOf('sst_') === 0 && /_(de|leer|resumen|cfg)$/.test(m[1]) ? null : []); }
    m = /^\/rest\/v1\/([a-z0-9_]+)/.exec(p);
    if(m){
      var t = m[1]; T[t] = T[t] || [];
      if(met === 'GET' || met === 'HEAD') return resp(filtrar(T[t], u.searchParams));
      if(met === 'POST'){
        var filas = Array.isArray(cuerpo) ? cuerpo : [cuerpo], conf = (u.searchParams.get('on_conflict') || '').split(',').filter(Boolean), hechas = [];
        var pref = (opt && opt.headers && (opt.headers.Prefer || opt.headers.prefer)) || '';
        if(!conf.length && /merge-duplicates/.test(pref)) conf = t === 'sst_estado' ? ['empresa', 'clave'] : ['id'];
        filas.forEach(function(f){
          if(!f || typeof f !== 'object') return;
          var i = conf.length ? T[t].findIndex(function(x){ return conf.every(function(c){ return String(x[c]) === String(f[c]); }); }) : -1;
          if(i > -1){ T[t][i] = Object.assign({}, T[t][i], f); hechas.push(T[t][i]); }
          else { var nw = Object.assign({ id:id(), creado:new Date().toISOString() }, f); T[t].push(nw); hechas.push(nw); }
        });
        guardar(); return resp(hechas, 201);
      }
      if(met === 'PATCH'){ var Lp = filtrar(T[t], u.searchParams); Lp.forEach(function(f){ Object.assign(f, cuerpo || {}); }); guardar(); return resp(Lp); }
      if(met === 'DELETE'){ var Ld = filtrar(T[t], u.searchParams); T[t] = T[t].filter(function(f){ return Ld.indexOf(f) < 0; }); guardar(); return resp(Ld); }
    }
    return resp([]);
  }
  /* lo que se registra en la demo dura lo que dura la pestaña */
  var LLAVE_T = P + '__tablas';
  function guardar(){ try{ _set.call(SS, LLAVE_T, JSON.stringify(T)); }catch(e){} }
  try{ var g = _get.call(SS, LLAVE_T); if(g){ var o = JSON.parse(g); for(var x in o) T[x] = o[x]; } }catch(e){}

  var _fetch = window.fetch.bind(window);
  window.fetch = function(rec, opt){
    var url = typeof rec === 'string' ? rec : (rec && rec.url) || '';
    if(/\.supabase\.co\//.test(url)) return new Promise(function(ok){ setTimeout(function(){ try{ ok(manejar(url, opt || {})); }catch(e){ ok(resp({ ok:false, motivo:'demo' }, 200)); } }, 60); });
    return _fetch(rec, opt);
  };
  var _WS = window.WebSocket;
  /* el «En vivo»: un socket que abre y acepta la suscripción (los cambios los avisa el propio portal al guardar) */
  window.WebSocket = function(url, pr){
    if(!/supabase\.co/.test(String(url))) return new _WS(url, pr);
    var w = { readyState:0, close:function(){ w.readyState = 3; }, addEventListener:function(){} };
    w.send = function(tx){ try{ var m = JSON.parse(tx); if(m.event === 'phx_join') setTimeout(function(){ if(w.onmessage) w.onmessage({ data:JSON.stringify({ topic:m.topic, event:'phx_reply', ref:m.ref, payload:{ status:'ok', response:{} } }) }); }, 120); }catch(e){} };
    setTimeout(function(){ w.readyState = 1; if(w.onopen) w.onopen({}); }, 150);
    return w;
  };
  window.WebSocket.prototype = _WS.prototype;

  /* ── 7 · la sesión de la demo (en su almacenamiento aparte) ── */
  if(!BASE && !LS.getItem('sstp_cuenta')){
    LS.setItem('sstp_cuenta', JSON.stringify({ access_token:'tok-demo', refresh_token:'ref-demo', expira:Date.now() + 3600e3 * 24 * 365, correo:'demo@obra.test', uid:'u-demo' }));
    LS.setItem('sstp_obra', OID); LS.setItem('sstp_menu', 'todo'); LS.setItem('sstp_bienvenida', '1'); LS.setItem('sstp_guia_v1', '1');
  }

  /* ── 8 · la cinta «Obra de ejemplo» y sus botones ── */
  window.OBRASST_DEMO.tablas = function(){ return T; };
  window.OBRASST_DEMO.reiniciar = function(){ misLlaves().forEach(function(k){ _rem.call(SS, P + k); }); _rem.call(SS, LLAVE_T); location.reload(); };
  window.OBRASST_DEMO.salir = function(){ misLlaves().forEach(function(k){ _rem.call(SS, P + k); }); _rem.call(SS, LLAVE_T); location.href = location.pathname; };
  var NOMBRES = { prevencionista:'Prevencionista de riesgos', ssoma:'SSOMA', gestion:'Gestión SST', central:'Control de contratistas', corporativo:'Corporativo' };
  function cinta(){
    if(document.getElementById('demo-cinta')) return;
    var c = document.createElement('div'); c.id = 'demo-cinta';
    c.setAttribute('style', 'position:fixed;right:14px;bottom:14px;z-index:99999;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;background:#0E1B2C;color:#fff;font:600 12px/1.2 system-ui,sans-serif;padding:6px 8px 6px 12px;border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.3);max-width:calc(100vw - 24px)');
    c.innerHTML = '<span style="color:#F5B700">●</span><span title="Datos inventados: viven solo en este navegador">Obra de ejemplo</span>' +
      '<select id="demo-plan" aria-label="Ver otro plan" style="flex:0 0 auto!important;width:auto!important;max-width:190px!important;min-width:0!important;height:auto!important;margin:0!important;font:600 12px system-ui;border-radius:999px;border:0;padding:5px 8px">' + PLANES.map(function(x){ return '<option value="' + x + '"' + (x === plan ? ' selected' : '') + '>' + NOMBRES[x] + '</option>'; }).join('') + '<option value="d:central">Control de contratistas</option><option value="d:mandante">Mandante</option><option value="d:estado">Estado</option>' + '</select>' +
      '<button type="button" id="demo-rei" style="font:600 12px system-ui;border:0;border-radius:999px;padding:6px 10px;background:#F5B700;color:#0E1B2C;cursor:pointer">Reiniciar</button>' +
      '<button type="button" id="demo-sal" style="font:600 12px system-ui;border:1px solid rgba(255,255,255,.4);border-radius:999px;padding:6px 10px;background:transparent;color:#fff;cursor:pointer">Salir</button>';
    document.body.appendChild(c);
    /* con una hoja abierta la cinta tapaba su botón de guardar */
    var st = document.createElement('style'); st.textContent = '#hoja-fondo:not([hidden]) ~ #demo-cinta{display:none!important}'; document.head.appendChild(st);
    document.getElementById('demo-plan').onchange = function(){ location.href = location.pathname + (this.value.indexOf('d:') === 0 ? '?demo=' + this.value.slice(2) : '?demo=obra&plan=' + this.value); };
    document.getElementById('demo-rei').onclick = window.OBRASST_DEMO.reiniciar;
    document.getElementById('demo-sal').onclick = window.OBRASST_DEMO.salir;
  }
  if(!BASE){ if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cinta); else cinta(); }
})();
