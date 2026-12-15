/* 15/12/2026 · LA ESTADÍSTICA DE SST, SOLA (portal/estadistica.js)
   Marcelo (supervisión de subcontratas del consorcio): «se manejan estadísticas como indicadores, HHT, HHC, inspecciones, por
   semana, se acumula y va la data mensual, del consorcio y de las subcontratistas, por separado y en ciertos aspectos se juntan…
   esa data se alimenta de los informes que cada subcontrata envía de forma manual… quiero que sea automático todo, que el
   supervisor del consorcio prácticamente no haga nada… y tipo un Power BI, con gráficas, tipo presentación y con descarga».
   Lo que hace:
     · trae, día por día, lo que cada empresa registra en su OBRASST (sst_est_datos): horas hombre de obreros y empleados, su
       personal, accidentes e incidentes con sus días perdidos, horas de capacitación por tipo (cada sesión de asistencia:
       minutos × los que marcaron), ATS, PETAR, PETS, IPERC, checklists, inspecciones, reportes de actos y condiciones y las
       observaciones de la principal;
     · lo que una empresa no lleva en OBRASST lo declara por semana (sst_est_carga): lo escribe ella o quien la supervisa, y
       vale en lugar de lo de la app solo en ese dato y esa semana;
     · arma la semana, el mes y el año (acumulado), por empresa, por grupo (la obra propia, las subcontratas) y el total: el
       Anexo 1 (HHT y accidentabilidad), el Anexo 2 (HHC), el Anexo 3 (herramientas de SST), el 3.1 (observaciones), los
       objetivos con su meta, el panel con las gráficas, la presentación (PDF) y el Excel (con sus fórmulas, y una hoja de
       datos lista para Power BI o una tabla dinámica).
   Las fórmulas (DS 005-2012-TR, RM 050-2013-TR): IF = accidentes incapacitantes (y mortales) × 1 000 000 / HHT;
   IS = días perdidos × 1 000 000 / HHT; IA = IF × IS / 1000. El acumulado se calcula con lo acumulado (no se suman índices). */
var EST = { anio:0, j:null, obs:null, cfg:null, per:'mes', mes:0, sem:'', emp:'todas', tab:'panel', caja:null, cargando:false, t:0 };
var EST_MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre'];
/* las horas de capacitación del Anexo 2, en su orden; lo que no es de ninguna va en «Otras» */
var EST_HHC = [['h_induccion', 'a) Inducción'], ['h_capacitacion', 'b) Capacitaciones específicas'], ['h_sensibilizacion', 'c) Sensibilización'], ['h_taller', 'd) Talleres'],
  ['h_entrenamiento', 'e) Entrenamiento'], ['h_parada', 'f) Paradas de seguridad'], ['h_reunion', 'g) Reunión SST / Comité técnico SST'], ['h_vial', 'h) Reunión de seguridad vial'],
  ['h_difusion', 'i) Difusión'], ['h_charla', 'j) Reunión de inicio de jornada'], ['h_otras', 'k) Otras (retroalimentación, simulacros y sin tipo)']];
var EST_HHC_OTRAS = { h_retro:1, h_simulacro:1, h_otra:1, h_sindetalle:1 };
/* lo que se puede declarar por semana (lo que la empresa no lleva en OBRASST) */
var EST_DECL = [
  { g:'Horas hombre y personal', c:[['hob', 'HH de obreros'], ['hst', 'HH de empleados'], ['nob', 'N.° de obreros'], ['nst', 'N.° de empleados']] },
  { g:'Accidentes e incidentes', c:[['a_casi', 'Incidentes'], ['incp', 'Incidentes peligrosos'], ['a_leve', 'Accidentes leves'], ['a_tr', 'Acc. con trabajo restringido'], ['a_incap', 'Acc. incapacitante total temporal'],
    ['a_pp', 'Acc. incapacitante parcial permanente'], ['a_tp', 'Acc. incapacitante total permanente'], ['a_mortal', 'Accidentes mortales'], ['dias', 'Días perdidos (los de la semana)'], ['a_dano', 'Daño material'], ['eo', 'Enfermedades ocupacionales']] },
  { g:'Horas de capacitación (HHC)', c:EST_HHC.filter(function(x){ return x[0] !== 'h_otras'; }).map(function(x){ return [x[0], x[1].replace(/^[a-k]\) /, '')]; }).concat([['h_otra', 'Otras']]) },
  { g:'Herramientas de SST', c:[['pets', 'PETS'], ['iperc', 'IPERC'], ['petar', 'PETAR'], ['ats', 'ATS'], ['chk', 'Checklists de equipos'], ['insp', 'Inspecciones'], ['acto', 'Actos subestándar'], ['cond', 'Condiciones subestándar'],
    ['felic', 'Felicitaciones'], ['sug', 'Sugerencias'], ['pal', 'Actividades del PAL'], ['aud', 'Auditorías'], ['mon', 'Monitoreos'], ['s_simulacro', 'Simulacros']] }
];
var EST_MAX = { nob:1, nst:1 };   /* el personal: no se suma (ver estPersonal) */
/* las metas de siempre (las del cliente en su Excel); se cambian en «Objetivos» */
var EST_META = { 'if':3.9, ia:1.2 };
var EST_OBJ_BASE = [
  { k:'if', n:'Indicador de frecuencia (IF)', f:'N.° de accidentes × 1 000 000 / HHT', meta:'≤ 3,9', auto:'if' },
  { k:'ia', n:'Indicador de accidentabilidad (IA)', f:'IF × IS / 1000', meta:'≤ 1,2', auto:'ia' },
  { k:'ipal', n:'Índice de PAL (IPAL)', f:'Actividades proactivas ejecutadas / programadas × 100', meta:'98 %' },
  { k:'iprc', n:'Programa de riesgos críticos (IPRC)', f:'Verificaciones realizadas / programadas × 100', meta:'98 %' },
  { k:'ic', n:'Indicador de capacitación (IC)', f:'Trabajadores aprobados / programados × 100', meta:'95 %' },
  { k:'ipc', n:'Participación y consulta (IPC)', f:'Actividades realizadas / programadas × 100', meta:'100 %' },
  { k:'icn', n:'Concientización (ICN)', f:'Campañas realizadas / programadas × 100', meta:'100 %' },
  { k:'ige', n:'Gestión de emergencias (IGE)', f:'Actividades realizadas / programadas × 100', meta:'100 %' },
  { k:'in', n:'Cumplimiento normativo (IN)', f:'Auditorías realizadas / programadas × 100', meta:'100 %' },
  { k:'insp', n:'Inspecciones', f:'Inspecciones realizadas / planificadas × 100', meta:'100 %', auto:'insp' }
];

/* ── las fechas ─────────────────────────────────────────────────────────────────── */
function _estD(iso){ var p = String(iso).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
function _estISO(d){ return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function _estMas(iso, n){ var d = _estD(iso); d.setDate(d.getDate() + n); return _estISO(d); }
function _estLunes(iso){ var d = _estD(iso), w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return _estISO(d); }
function _estDM(iso){ var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
function _estDMA(iso){ var p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }
/* el número de semana del año (ISO) */
function _estNumSem(iso){ var d = _estD(iso); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); var w1 = new Date(d.getFullYear(), 0, 4, 12); return 1 + Math.round(((d - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7); }
/* el rango del periodo elegido y el acumulado del año hasta su fin */
function estRango(){
  var a = EST.anio, d0, d1, t;
  if(EST.per === 'semana'){ d0 = EST.sem; d1 = _estMas(EST.sem, 6); t = 'Semana ' + _estNumSem(EST.sem) + ' · del ' + _estDM(d0) + ' al ' + _estDM(d1); }
  else if(EST.per === 'anio'){ d0 = a + '-01-01'; d1 = a + '-12-31'; t = 'Año ' + a; }
  else { var m = EST.mes; d0 = a + '-' + ('0' + m).slice(-2) + '-01'; d1 = _estISO(new Date(a, m, 0, 12)); t = EST_MESES[m - 1] + ' ' + a; }
  var hoy = (EST.j && EST.j.hoy) || HOY, fin = d1 > hoy ? hoy : d1;
  return { d0:d0, d1:d1, t:t, a0:a + '-01-01', a1:d1 < a + '-01-01' ? d1 : d1, fin:fin };
}

/* ── juntar: un dato, una empresa, un rango (con lo declarado por semana) ────────── */
/* lo declarado de una semana vale en lugar de lo de la app (en ese dato) y cuenta en el mes donde cae su jueves */
function _estCarga(k){ return ((EST.j && EST.j.carga) || {})[k] || {}; }
/* el personal de un rango, como en su Excel: cada tramo (la semana, cortada en el cambio de mes) vale su día de más gente
   (o lo declarado de esa semana) y el rango es el promedio de los tramos que tienen gente */
function estTramos(d0, d1){
  var L = [], s = _estLunes(d0);
  while(s <= d1){
    var a = s < d0 ? d0 : s, b = _estMas(s, 6) > d1 ? d1 : _estMas(s, 6);
    if(a.slice(0, 7) !== b.slice(0, 7)){ var fm = _estISO(new Date(+a.slice(0, 4), +a.slice(5, 7), 0, 12)); L.push([a, fm, s]); L.push([_estMas(fm, 1), b, s]); }
    else L.push([a, b, s]);
    s = _estMas(s, 7);
  }
  return L;
}
function estPersonal(k, d0, d1){
  var D = ((EST.j && EST.j.dias) || {})[k] || {}, C = _estCarga(k), ob = [], st = [];
  estTramos(d0, d1).forEach(function(t){
    var c = C[t[2]] || {}, mo = 0, ms = 0;
    for(var d = t[0]; d <= t[1]; d = _estMas(d, 1)){ var x = D[d]; if(x){ mo = Math.max(mo, +x.nob || 0); ms = Math.max(ms, +x.nst || 0); } }
    /* lo declarado de la semana vale en el tramo donde cae su jueves (ahí cuentan sus horas) */
    var jue = _estMas(t[2], 3), suyo = jue >= t[0] && jue <= t[1];
    if(suyo && c.nob != null) mo = +c.nob; if(suyo && c.nst != null) ms = +c.nst;
    if(mo + ms > 0){ ob.push(mo); st.push(ms); }
  });
  var prom = function(L){ return L.length ? L.reduce(function(a, b){ return a + b; }, 0) / L.length : 0; };
  return { nob:prom(ob), nst:prom(st) };
}
function estSuma(k, d0, d1){
  var D = ((EST.j && EST.j.dias) || {})[k] || {}, C = _estCarga(k), r = {}, f;
  Object.keys(D).forEach(function(dia){
    if(dia < d0 || dia > d1) return;
    var x = D[dia], sem = _estLunes(dia), c = C[sem] || null, happ = 0;
    Object.keys(x).forEach(function(c2){ if(/^h_/.test(c2)) happ += +x[c2] || 0; });
    for(f in x){
      if(c && c[f] != null) continue;
      var v = +x[f] || 0;
      if(f === 'hhcr'){ if(!happ && !(c && Object.keys(c).some(function(z){ return /^h_/.test(z); }))) r.h_sindetalle = (r.h_sindetalle || 0) + v; continue; }
      if(EST_MAX[f]) continue; r[f] = (r[f] || 0) + v;
    }
  });
  Object.keys(C).forEach(function(sem){
    var jue = _estMas(sem, 3); if(jue < d0 || jue > d1) return;
    /* una semana que el rango corta (el de una semana es siempre la semana entera) */
    var c = C[sem];
    for(f in c){ if(f.charAt(0) === '_' || EST_MAX[f]) continue; var v = +c[f] || 0; r[f] = (r[f] || 0) + v; }
  });
  var P = estPersonal(k, d0, d1); r.nob = P.nob; r.nst = P.nst;
  return r;
}
/* las cuentas de lo juntado */
function estCalc(x, acc){
  var o = {}; x = x || {}; acc = acc || {};
  o.hob = x.hob || 0; o.hst = x.hst || 0; o.hht = o.hob + o.hst; o.nob = x.nob || 0; o.nst = x.nst || 0; o.n = o.nob + o.nst;
  o.mortal = x.a_mortal || 0; o.incap = x.a_incap || 0; o.dias = x.dias || 0; o.leve = x.a_leve || 0; o.prim = x.a_primeros || 0;
  o.incp = x.incp || 0; o.inc = x.a_casi || 0; o.dano = x.a_dano || 0; o.eo = x.eo || 0; o.tr = x.a_tr || 0; o.pp = x.a_pp || 0; o.tp = x.a_tp || 0;
  var conM = !(EST.cfg && EST.cfg.ifSinMortal);
  /* los incapacitantes: total temporal (los de OBRASST), parcial permanente y total permanente; y los mortales */
  o.ati = o.incap + o.pp + o.tp + (conM ? o.mortal : 0);
  o['if'] = o.hht > 0 ? o.ati * 1e6 / o.hht : 0; o.is = o.hht > 0 ? o.dias * 1e6 / o.hht : 0; o.ia = o['if'] * o.is / 1000;
  o.hhc = 0; o.hc = {};
  EST_HHC.forEach(function(h){ var v = 0;
    if(h[0] === 'h_otras') Object.keys(EST_HHC_OTRAS).forEach(function(z){ v += x[z] || 0; }); else v = x[h[0]] || 0;
    o.hc[h[0]] = v; o.hhc += v; });
  ['pets', 'iperc', 'petar', 'ats', 'chk', 'insp', 'acto', 'cond', 'felic', 'sug', 'aud', 'mon', 'oa', 'oc'].forEach(function(z){ o[z] = x[z] || 0; });
  o.sim = x.s_simulacro || 0; o.pal = x.pal || 0; o.rals = o.acto + o.cond + o.felic + o.sug; o.obs = o.oa + o.oc;
  return o;
}
/* una empresa (o el grupo, o todas) en un rango: suma de lo de cada una, con su personal sumado */
function estDe(ks, d0, d1){
  var t = {};
  ks.forEach(function(k){ var x = estSuma(k, d0, d1); for(var f in x) t[f] = (t[f] || 0) + x[f]; });
  return estCalc(t);
}
function estEmpresas(){ return (EST.j && EST.j.empresas) || []; }
function estKs(cual){
  var E = estEmpresas();
  if(cual === 'todas') return E.map(function(e){ return e.k; });
  if(cual === 'subs') return E.filter(function(e){ return e.k !== 'propia'; }).map(function(e){ return e.k; });
  return [cual];
}
function estNom(k){ var e = estEmpresas().filter(function(x){ return x.k === k; })[0]; return e ? (typeof cadCorto === 'function' ? cadCorto(e.nombre) : e.nombre) : k; }
/* las semanas (lunes) que tocan un rango */
function estSemanas(d0, d1){ var L = [], s = _estLunes(d0); while(s <= d1){ L.push(s); s = _estMas(s, 7); } return L; }

/* ── los números con su forma ──────────────────────────────────────────────────── */
function _estN(v, d){ v = +v || 0; d = d == null ? 0 : d; var s = v.toFixed(d).split('.'); s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' '); return s.join(','); }
function _estH(v){ v = +v || 0; return _estN(v, v % 1 ? 1 : 0); }
function _estI(v){ return _estN(v, 2); }

/* ── cargar ─────────────────────────────────────────────────────────────────── */
function estTraer(forzar){
  var de = String((YO.obra || {}).id || '');
  if(!forzar && EST.j && EST.de === de && EST.j.anio === EST.anio && Date.now() - EST.t < 120000) return Promise.resolve(EST.j);
  EST.cargando = true;
  return Promise.all([
    sbRpc('sst_est_datos', { p:{ emp:de, anio:String(EST.anio) } }),
    sbRpc('sst_est_obs', { p:{ emp:de, anio:String(EST.anio) } }).catch(function(){ return null; }),
    (typeof estadoLeerP === 'function' ? estadoLeerP('est_cfg').catch(function(){ return null; }) : Promise.resolve(null))
  ]).then(function(R){
    EST.cargando = false;
    if(!R[0] || !R[0].ok) return Promise.reject((R[0] && R[0].motivo) || 'datos');
    EST.j = R[0]; EST.de = de; EST.t = Date.now();
    EST.obs = (R[1] && R[1].ok) ? (R[1].lista || []) : [];
    var c = R[2] && R[2].valor; EST.cfg = (c && typeof c === 'object') ? c : {};
    return EST.j;
  }, function(e){ EST.cargando = false; return Promise.reject(e); });
}
function estCfgGuardar(){ return estadoEscribirP('est_cfg', EST.cfg); }

/* ── la vista ─────────────────────────────────────────────────────────────────── */
var EST_TABS = [['panel', '📊 Panel'], ['anx1', 'Anexo 1 · HHT y accidentabilidad'], ['anx2', 'Anexo 2 · HHC'], ['anx3', 'Anexo 3 · Herramientas'], ['obs', 'Anexo 3.1 · Observaciones'],
  ['obj', 'Objetivos y metas'], ['carga', '🗓 Entregas por semana'], ['inf', 'Informe del mes']];
function estVista(caja){
  _estCss(); EST.caja = caja;
  var hoy = HOY || _estISO(new Date());
  if(!EST.anio) EST.anio = +hoy.slice(0, 4);
  if(!EST.mes) EST.mes = +hoy.slice(5, 7);
  if(!EST.sem) EST.sem = _estLunes(hoy);
  caja.innerHTML = '<div class="vacio carga">Juntando la estadística de cada empresa…</div>';
  estTraer().then(function(){ if(caja.isConnected) estPintar(); }, function(e){ if(caja.isConnected) caja.innerHTML = '<div class="aviso mal">No se pudo traer la estadística: ' + esc(typeof cadMotivo === 'function' ? cadMotivo({ motivo:e }) : String(e)) + '</div>'; });
  if(typeof VISTA === 'object') VISTA.recargar = function(){ estTraer(true).then(function(){ if(EST.caja && EST.caja.isConnected) estPintar(); }, function(){}); };
}
function estPintar(){
  var caja = EST.caja; if(!caja) return;
  var E = estEmpresas(), R = estRango(), a = EST.anio, hoy = (EST.j && EST.j.hoy) || HOY;
  var ac = $('acciones');
  if(ac){ ac.innerHTML = '<button type="button" class="bt sec" id="est-pres">▶ Presentación</button><button type="button" class="bt sec" id="est-datos">Datos (Power BI)</button><button type="button" class="bt" id="est-xls">Excel del ' + (EST.per === 'semana' ? 'periodo' : (EST.per === 'anio' ? 'año' : 'mes')) + '</button>';
    $('est-xls').onclick = function(){ estExcel(false); }; $('est-datos').onclick = function(){ estExcel(true); }; $('est-pres').onclick = estPresentacion; }
  var h = '<div class="est-fil">' +
    '<select id="est-anio" aria-label="Año">' + [a + 1, a, a - 1, a - 2].filter(function(x){ return x <= +hoy.slice(0, 4) + 1; }).map(function(x){ return '<option' + (x === a ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>' +
    '<div class="seg" role="tablist" aria-label="Periodo">' + [['semana', 'Semana'], ['mes', 'Mes'], ['anio', 'Año']].map(function(x){ return '<button type="button" data-per="' + x[0] + '"' + (EST.per === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
  if(EST.per === 'mes') h += '<select id="est-mes" aria-label="Mes">' + EST_MESES.map(function(n, i){ return '<option value="' + (i + 1) + '"' + (EST.mes === i + 1 ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select>';
  if(EST.per === 'semana'){
    var S = estSemanas(a + '-01-01', a + '-12-31').filter(function(s){ return s <= hoy; });
    if(S.indexOf(EST.sem) < 0) EST.sem = S[S.length - 1] || EST.sem;
    h += '<select id="est-sem" aria-label="Semana">' + S.slice().reverse().map(function(s){ return '<option value="' + s + '"' + (EST.sem === s ? ' selected' : '') + '>Semana ' + _estNumSem(s) + ' · ' + _estDM(s) + ' al ' + _estDM(_estMas(s, 6)) + '</option>'; }).join('') + '</select>';
  }
  h += '<select id="est-emp" aria-label="Empresa"><option value="todas"' + (EST.emp === 'todas' ? ' selected' : '') + '>Todas las empresas</option>' +
    (E.length > 1 ? '<option value="subs"' + (EST.emp === 'subs' ? ' selected' : '') + '>Solo las subcontratas</option>' : '') +
    E.map(function(e){ return '<option value="' + esc(e.k) + '"' + (EST.emp === e.k ? ' selected' : '') + '>' + esc(estNom(e.k)) + (e.k === 'propia' ? ' (tu obra)' : '') + '</option>'; }).join('') + '</select>' +
    '<span class="est-per">' + esc(R.t) + '</span></div>' +
    '<div class="seg est-tabs" role="tablist" aria-label="Partes">' + EST_TABS.map(function(t){ return '<button type="button" role="tab" data-tab="' + t[0] + '"' + (EST.tab === t[0] ? ' class="on" aria-selected="true"' : ' aria-selected="false"') + '>' + t[1] + '</button>'; }).join('') + '</div>' +
    '<div id="est-cuerpo"></div>';
  caja.innerHTML = h;
  $('est-anio').onchange = function(){ EST.anio = +this.value; EST.j = null; estVista(caja); };
  Array.prototype.forEach.call(caja.querySelectorAll('[data-per]'), function(b){ b.onclick = function(){ EST.per = b.getAttribute('data-per'); estPintar(); }; });
  if($('est-mes')) $('est-mes').onchange = function(){ EST.mes = +this.value; estPintar(); };
  if($('est-sem')) $('est-sem').onchange = function(){ EST.sem = this.value; estPintar(); };
  $('est-emp').onchange = function(){ EST.emp = this.value; estPintar(); };
  Array.prototype.forEach.call(caja.querySelectorAll('[data-tab]'), function(b){ b.onclick = function(){ EST.tab = b.getAttribute('data-tab'); estPintar(); }; });
  var c = $('est-cuerpo');
  ({ panel:estPanel, anx1:estAnx1, anx2:estAnx2, anx3:estAnx3, obs:estObs, obj:estObj, carga:estCargaV, inf:estInforme }[EST.tab] || estPanel)(c, R);
}

/* ── las gráficas (SVG, con los colores del portal) ────────────────────────────── */
var EST_COL = ['#1f6fb2', '#e3a008', '#2e9d6a', '#c2410c', '#7c3aed', '#0e7490', '#0f766e', '#4d7c0f', '#9a3412', '#475569', '#0369a1', '#a16207'];
/* barras (apiladas si hay varias series) con su etiqueta; meta: una línea */
function estBarras(etq, series, op){
  op = op || {}; var W = op.w || 640, H = op.h || 240, ml = 46, mr = 12, mt = 14, mb = 42, n = etq.length; if(!n) return '';
  var tot = etq.map(function(_, i){ return series.reduce(function(s, x){ return s + (+x.v[i] || 0); }, 0); });
  var mx = Math.max.apply(null, tot.concat([op.meta || 0, 1e-9])) * 1.12, bw = (W - ml - mr) / n, y = function(v){ return mt + (H - mt - mb) * (1 - v / mx); };
  var s = '<svg class="est-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(op.t || '') + '">';
  for(var g = 0; g <= 4; g++){ var gv = mx / 1.12 * g / 4, gy = y(gv); s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + gy + '" y2="' + gy + '" class="est-g"/><text x="' + (ml - 5) + '" y="' + (gy + 3) + '" class="est-t" text-anchor="end">' + esc(_estN(gv, gv < 10 && gv % 1 ? 1 : 0)) + '</text>'; }
  etq.forEach(function(e, i){
    var x0 = ml + bw * i + bw * 0.16, w = bw * 0.68, acc = 0;
    series.forEach(function(se, k){ var v = +se.v[i] || 0; if(!v) return; var y1 = y(acc + v), y0 = y(acc); acc += v;
      s += '<rect x="' + x0.toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + Math.max(0.5, y0 - y1).toFixed(1) + '" rx="2" fill="' + (se.c || EST_COL[k % EST_COL.length]) + '"><title>' + esc(e + ' · ' + se.n + ': ' + _estH(v)) + '</title></rect>'; });
    if(tot[i] && op.valores !== false) s += '<text x="' + (x0 + w / 2).toFixed(1) + '" y="' + (y(tot[i]) - 3).toFixed(1) + '" class="est-t est-v" text-anchor="middle">' + esc(op.fmt ? op.fmt(tot[i]) : _estH(tot[i])) + '</text>';
    s += '<text x="' + (x0 + w / 2).toFixed(1) + '" y="' + (H - mb + 14) + '" class="est-t" text-anchor="middle">' + esc(String(e).length > 12 ? String(e).slice(0, 11) + '…' : e) + '</text>';
  });
  if(op.meta){ var my = y(op.meta); s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + my + '" y2="' + my + '" class="est-meta"/><text x="' + (W - mr) + '" y="' + (my - 4) + '" class="est-t est-mt" text-anchor="end">Meta ' + esc(_estN(op.meta, 1)) + '</text>'; }
  s += '</svg>';
  if(series.length > 1) s += '<div class="est-ley">' + series.map(function(se, k){ return '<span><i style="background:' + (se.c || EST_COL[k % EST_COL.length]) + '"></i>' + esc(se.n) + '</span>'; }).join('') + '</div>';
  return s;
}
/* líneas (el acumulado), con la meta */
function estLineas(etq, series, op){
  op = op || {}; var W = op.w || 640, H = op.h || 220, ml = 46, mr = 12, mt = 14, mb = 34, n = etq.length; if(!n) return '';
  var vals = []; series.forEach(function(se){ se.v.forEach(function(v){ if(v != null) vals.push(+v); }); });
  var mx = Math.max.apply(null, vals.concat([op.meta || 0, 1e-9])) * 1.15, dx = (W - ml - mr) / Math.max(1, n - 1), y = function(v){ return mt + (H - mt - mb) * (1 - v / mx); };
  var s = '<svg class="est-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(op.t || '') + '">';
  for(var g = 0; g <= 4; g++){ var gv = mx / 1.15 * g / 4, gy = y(gv); s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + gy + '" y2="' + gy + '" class="est-g"/><text x="' + (ml - 5) + '" y="' + (gy + 3) + '" class="est-t" text-anchor="end">' + esc(_estN(gv, 1)) + '</text>'; }
  etq.forEach(function(e, i){ s += '<text x="' + (ml + dx * i).toFixed(1) + '" y="' + (H - mb + 14) + '" class="est-t" text-anchor="middle">' + esc(e) + '</text>'; });
  if(op.meta){ var my = y(op.meta); s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + my + '" y2="' + my + '" class="est-meta"/><text x="' + (W - mr) + '" y="' + (my - 4) + '" class="est-t est-mt" text-anchor="end">Meta ' + esc(_estN(op.meta, 1)) + '</text>'; }
  series.forEach(function(se, k){
    var pts = se.v.map(function(v, i){ return v == null ? null : [ml + dx * i, y(+v)]; }).filter(Boolean), c = se.c || EST_COL[k % EST_COL.length];
    if(pts.length) s += '<polyline fill="none" stroke="' + c + '" stroke-width="2.4" points="' + pts.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '"/>' +
      pts.map(function(p, i){ return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.2" fill="' + c + '"><title>' + esc(se.n + ': ' + _estI(se.v.filter(function(v){ return v != null; })[i])) + '</title></circle>'; }).join('');
  });
  s += '</svg>';
  if(series.length > 1) s += '<div class="est-ley">' + series.map(function(se, k){ return '<span><i style="background:' + (se.c || EST_COL[k % EST_COL.length]) + '"></i>' + esc(se.n) + '</span>'; }).join('') + '</div>';
  return s;
}
/* barras de lado (un ranking): [[etiqueta, valor]] */
function estHoriz(L, op){
  op = op || {}; L = L.filter(function(x){ return +x[1] > 0; }); if(!L.length) return '<p class="est-nada">Nada en este periodo.</p>';
  var mx = Math.max.apply(null, L.map(function(x){ return +x[1]; }));
  return '<div class="est-hz">' + L.map(function(x, i){ return '<div class="est-hz-f"><span class="est-hz-n" title="' + esc(x[0]) + '">' + esc(x[0]) + '</span><span class="est-hz-b"><i style="width:' + Math.max(2, 100 * x[1] / mx).toFixed(1) + '%;background:' + (op.c || EST_COL[i % EST_COL.length]) + '"></i></span><b>' + esc(op.fmt ? op.fmt(x[1]) : _estH(x[1])) + '</b></div>'; }).join('') + '</div>';
}
/* la pirámide de Bird: de la base (actos y condiciones) a la punta (mortales) */
function estBird(o){
  var P = [['Accidentes mortales', o.mortal], ['Accidentes incapacitantes', o.incap], ['Accidentes leves', o.leve], ['Incidentes (incluye peligrosos)', o.inc + (o.prim || 0)], ['Condiciones subestándar', o.cond + o.oc], ['Actos subestándar', o.acto + o.oa]];
  var W = 470, H = 210, s = '<svg class="est-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Pirámide de Bird">';
  P.forEach(function(p, i){
    var y0 = 10 + i * 32, w0 = 30 + i * 34, w1 = w0 + 34, cx = 122;
    s += '<polygon points="' + (cx - w0 / 2) + ',' + y0 + ' ' + (cx + w0 / 2) + ',' + y0 + ' ' + (cx + w1 / 2) + ',' + (y0 + 30) + ' ' + (cx - w1 / 2) + ',' + (y0 + 30) + '" fill="' + ['#111827', '#b91c1c', '#ea580c', '#d97706', '#2563eb', '#0891b2'][i] + '" opacity=".88"/>' +
         '<text x="' + cx + '" y="' + (y0 + 20) + '" text-anchor="middle" class="est-bird-n">' + _estN(p[1]) + '</text><text x="' + (cx + w1 / 2 + 10) + '" y="' + (y0 + 20) + '" class="est-t est-bird-t">' + esc(p[0]) + '</text>';
  });
  return s + '</svg>';
}

/* ── el panel ─────────────────────────────────────────────────────────────────── */
function estPanel(c, R){
  var ks = estKs(EST.emp), P = estDe(ks, R.d0, R.d1), A = estDe(ks, R.a0, R.d1), a = EST.anio, meta = (EST.cfg && EST.cfg.meta) || EST_META;
  var hoy = (EST.j && EST.j.hoy) || HOY, E = estEmpresas();
  var h = '<div class="rej est-kpi">' +
    cifra('HHT del periodo', _estH(P.hht), _estH(P.hob) + ' obreros · ' + _estH(P.hst) + ' empleados', P.hht ? '' : 'ojo') +
    cifra('HHT acumuladas ' + a, _estH(A.hht), 'del 01/01 al ' + _estDM(R.d1 > hoy ? hoy : R.d1), '') +
    cifra('Personal', _estN(P.n), _estN(P.nob) + ' obreros · ' + _estN(P.nst) + ' empleados (promedio de las semanas)', '') +
    cifra('HHC del periodo', _estH(P.hhc), 'horas de capacitación', P.hhc ? 'ok' : 'ojo') +
    cifra('IF acumulado', _estI(A['if']), 'meta ≤ ' + _estN(meta['if'], 1), A['if'] > meta['if'] ? 'mal' : 'ok') +
    cifra('IS acumulado', _estI(A.is), _estN(A.dias) + ' días perdidos en el año', A.is > 0 ? 'ojo' : 'ok') +
    cifra('IA acumulado', _estI(A.ia), 'meta ≤ ' + _estN(meta.ia, 1), A.ia > meta.ia ? 'mal' : 'ok') +
    cifra('Accidentes', _estN(P.mortal + P.incap + P.leve), P.incap + ' incapacitantes · ' + P.leve + ' leves', (P.mortal + P.incap) ? 'mal' : 'ok') +
    cifra('Inspecciones', _estN(P.insp), _estN(P.chk) + ' checklists de equipos', '') +
    cifra('Actos y condiciones', _estN(P.acto + P.cond + P.oa + P.oc), (P.acto + P.oa) + ' actos · ' + (P.cond + P.oc) + ' condiciones', '') + '</div>';
  /* el año, mes a mes */
  var M = EST_MESES.map(function(n){ return n.slice(0, 3); }), mesesK = EST_MESES.map(function(_, i){ var d0 = a + '-' + ('0' + (i + 1)).slice(-2) + '-01'; return [d0, _estISO(new Date(a, i + 1, 0, 12))]; });
  var serieHHT = [];
  if(EST.emp === 'todas' && E.length > 1){
    serieHHT.push({ n:'Tu obra', v:mesesK.map(function(m){ return estDe(['propia'], m[0], m[1]).hht; }), c:EST_COL[0] });
    serieHHT.push({ n:'Subcontratas', v:mesesK.map(function(m){ return estDe(estKs('subs'), m[0], m[1]).hht; }), c:EST_COL[1] });
  } else serieHHT.push({ n:'HHT', v:mesesK.map(function(m){ return estDe(ks, m[0], m[1]).hht; }) });
  var acum = [], ifA = [], isA = [], ult = hoy.slice(0, 7) < a + '-01' ? 0 : (+hoy.slice(0, 4) > a ? 12 : +hoy.slice(5, 7));
  mesesK.forEach(function(m, i){ if(i >= ult){ ifA.push(null); isA.push(null); return; } var x = estDe(ks, a + '-01-01', m[1]); ifA.push(x['if']); isA.push(x.is); });
  h += '<div class="est-graf2"><div class="tarj"><div class="tarj-cuerpo"><h3>Horas hombre trabajadas, mes a mes</h3>' + estBarras(M, serieHHT, { t:'HHT por mes' }) + '</div></div>' +
    '<div class="tarj"><div class="tarj-cuerpo"><h3>IF e IS acumulados del año</h3>' + estLineas(M, [{ n:'IF acumulado', v:ifA, c:EST_COL[3] }, { n:'IS acumulado', v:isA, c:EST_COL[4] }], { meta:meta['if'], t:'Índices acumulados' }) + '</div></div></div>';
  /* las semanas del mes o del periodo */
  var S = estSemanas(R.d0, R.d1);
  if(EST.per !== 'semana' && S.length <= 6){
    h += '<div class="est-graf2"><div class="tarj"><div class="tarj-cuerpo"><h3>Semana a semana · HHT</h3>' + estBarras(S.map(function(s){ return 'S' + _estNumSem(s); }), [{ n:'HHT', v:S.map(function(s){ return estDe(ks, s < R.d0 ? R.d0 : s, _estMas(s, 6) > R.d1 ? R.d1 : _estMas(s, 6)).hht; }) }], { t:'HHT por semana', h:200 }) + '</div></div>' +
      '<div class="tarj"><div class="tarj-cuerpo"><h3>Semana a semana · HHC</h3>' + estBarras(S.map(function(s){ return 'S' + _estNumSem(s); }), [{ n:'HHC', v:S.map(function(s){ return estDe(ks, s < R.d0 ? R.d0 : s, _estMas(s, 6) > R.d1 ? R.d1 : _estMas(s, 6)).hhc; }), c:EST_COL[2] }], { t:'HHC por semana', h:200 }) + '</div></div></div>';
  }
  h += '<div class="est-graf2"><div class="tarj"><div class="tarj-cuerpo"><h3>Horas de capacitación por tipo</h3>' + estHoriz(EST_HHC.map(function(x){ return [x[1].replace(/^[a-k]\) /, ''), P.hc[x[0]]]; }), { c:EST_COL[2] }) + '</div></div>' +
    '<div class="tarj"><div class="tarj-cuerpo"><h3>Pirámide de Bird · ' + esc(R.t) + '</h3>' + estBird(P) + '</div></div></div>';
  /* por empresa */
  if(E.length > 1){
    var F = E.filter(function(e){ return EST.emp === 'todas' || EST.emp === 'subs' ? (EST.emp === 'todas' || e.k !== 'propia') : e.k === EST.emp; }).map(function(e){ return { e:e, o:estDe([e.k], R.d0, R.d1), a:estDe([e.k], R.a0, R.d1) }; });
    h += '<div class="est-graf2"><div class="tarj"><div class="tarj-cuerpo"><h3>HHT por empresa · ' + esc(R.t) + '</h3>' + estHoriz(F.map(function(x){ return [estNom(x.e.k), x.o.hht]; })) + '</div></div>' +
      '<div class="tarj"><div class="tarj-cuerpo"><h3>Actos y condiciones por empresa</h3>' + estBarras(F.map(function(x){ return estNom(x.e.k); }), [{ n:'Actos', v:F.map(function(x){ return x.o.acto + x.o.oa; }), c:EST_COL[3] }, { n:'Condiciones', v:F.map(function(x){ return x.o.cond + x.o.oc; }), c:EST_COL[1] }], { t:'Actos y condiciones', h:220 }) + '</div></div></div>';
    h += '<div class="tarj"><div class="tarj-cab"><div><h2>Cada empresa · ' + esc(R.t) + '</h2><p class="sub">Toca una para ver solo la suya. El IF, el IS y el IA son los del año hasta el fin del periodo.</p></div></div><div class="tabla-caja"><table class="est-t est-emp"><thead><tr>' +
      '<th>Empresa</th><th class="num">Personal</th><th class="num">HHT</th><th class="num">HHT año</th><th class="num">HHC</th><th class="num">Acc.</th><th class="num">IF año</th><th class="num">IS año</th><th class="num">IA año</th><th class="num">ATS</th><th class="num">PETAR</th><th class="num">Insp.</th><th class="num">Actos</th><th class="num">Cond.</th><th>Lo que llega</th></tr></thead><tbody>' +
      F.map(function(x){ var o = x.o, A2 = x.a, fu = estFuente(x.e.k, R.d0, R.d1);
        return '<tr class="clic" data-est-emp="' + esc(x.e.k) + '"><td><b>' + esc(estNom(x.e.k)) + '</b>' + (x.e.k === 'propia' ? '<small class="est-s">tu obra</small>' : '') + '</td><td class="num">' + _estN(o.n) + '</td><td class="num">' + _estH(o.hht) + '</td><td class="num">' + _estH(A2.hht) + '</td><td class="num">' + _estH(o.hhc) + '</td>' +
          '<td class="num' + ((o.mortal + o.incap) ? ' est-mal' : '') + '">' + _estN(o.mortal + o.incap + o.leve) + '</td><td class="num' + (A2['if'] > meta['if'] ? ' est-mal' : '') + '">' + _estI(A2['if']) + '</td><td class="num">' + _estI(A2.is) + '</td><td class="num' + (A2.ia > meta.ia ? ' est-mal' : '') + '">' + _estI(A2.ia) + '</td>' +
          '<td class="num">' + _estN(o.ats) + '</td><td class="num">' + _estN(o.petar) + '</td><td class="num">' + _estN(o.insp) + '</td><td class="num">' + _estN(o.acto + o.oa) + '</td><td class="num">' + _estN(o.cond + o.oc) + '</td><td>' + fu + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  }
  h += '<p class="est-nota">Todo sale de lo que cada empresa registra en su OBRASST (su reporte diario de horas hombre, la asistencia con QR, los ATS, los PETAR, las inspecciones, los reportes y los accidentes) y de lo que declara por semana en «Entregas por semana». Nadie lo copia a un Excel.</p>';
  c.innerHTML = h;
  Array.prototype.forEach.call(c.querySelectorAll('[data-est-emp]'), function(tr){ tr.onclick = function(){ EST.emp = tr.getAttribute('data-est-emp'); estPintar(); }; });
}
/* de dónde salen sus horas del periodo: de la app, declaradas o faltan */
function estFuente(k, d0, d1){
  var D = ((EST.j && EST.j.dias) || {})[k] || {}, C = _estCarga(k), app = 0, dec = 0, falta = 0, hoy = (EST.j && EST.j.hoy) || HOY;
  estSemanas(d0, d1).forEach(function(s){
    if(s > hoy) return;
    var tiene = false; for(var i = 0; i < 7; i++){ var x = D[_estMas(s, i)]; if(x && (x.hob || x.hst)){ tiene = true; break; } }
    if(C[s] && (C[s].hob != null || C[s].hst != null)) dec++; else if(tiene) app++; else falta++;
  });
  return (app ? '<span class="pill ok">' + app + ' de la app</span> ' : '') + (dec ? '<span class="pill azul">' + dec + ' declarada' + (dec > 1 ? 's' : '') + '</span> ' : '') + (falta ? '<span class="pill ojo">' + falta + ' sin horas</span>' : '');
}

/* ── los anexos: una sola definición para la pantalla y para el Excel ──────────────
   cada columna: k, g (su grupo), t (su título), v(P, A) el valor (P: el periodo; A: el acumulado del año) y, si se calcula,
   f: su fórmula de Excel con {k} en vez de la celda (la pantalla usa v; el Excel escribe la fórmula, viva, con su valor) */
function estAnx1Cols(){
  var conM = !(EST.cfg && EST.cfg.ifSinMortal), ati = conM ? '({inc}+{mor})' : '{inc}';
  return [
    { k:'hob', g:'Horas persona trabajadas (HPT)', t:'Obrero', v:function(P){ return P.hob; }, d:1 },
    { k:'hst', g:'Horas persona trabajadas (HPT)', t:'Empleado', v:function(P){ return P.hst; }, d:1 },
    { k:'ht', g:'Horas persona trabajadas (HPT)', t:'Total', v:function(P){ return P.hht; }, f:'{hob}+{hst}', d:1 },
    { k:'hta', g:'HPT acumuladas', t:'Horas', v:function(P, A){ return A.hht; }, d:1 },
    { k:'nob', g:'Cantidad de personal', t:'Obrero', v:function(P){ return P.nob; } },
    { k:'nst', g:'Cantidad de personal', t:'Empleado', v:function(P){ return P.nst; } },
    { k:'nt', g:'Cantidad de personal', t:'Total', v:function(P){ return P.n; }, f:'{nob}+{nst}' },
    { k:'mor', g:'Accidente mortal', t:'N.°', v:function(P){ return P.mortal; } },
    { k:'inc', g:'Accidentes incapacitantes', t:'N.°', v:function(P){ return P.incap + P.pp + P.tp; } },
    { k:'atia', g:'Accidentes incapacitantes', t:'Acumulados' + (conM ? ' (con mortales)' : ''), v:function(P, A){ return A.ati; } },
    { k:'if', g:'Índice de frecuencia', t:'Del periodo', v:function(P){ return P['if']; }, f:'IF({ht}>0,' + ati + '*1000000/{ht},0)', d:2 },
    { k:'ifa', g:'Índice de frecuencia', t:'Acumulado', v:function(P, A){ return A['if']; }, f:'IF({hta}>0,{atia}*1000000/{hta},0)', d:2 },
    { k:'dias', g:'Días perdidos', t:'Del periodo', v:function(P){ return P.dias; } },
    { k:'diasa', g:'Días perdidos', t:'Acumulados', v:function(P, A){ return A.dias; } },
    { k:'is', g:'Índice de severidad', t:'Del periodo', v:function(P){ return P.is; }, f:'IF({ht}>0,{dias}*1000000/{ht},0)', d:2 },
    { k:'isa', g:'Índice de severidad', t:'Acumulado', v:function(P, A){ return A.is; }, f:'IF({hta}>0,{diasa}*1000000/{hta},0)', d:2 },
    { k:'ia', g:'Índice de accidentabilidad', t:'Del periodo', v:function(P){ return P.ia; }, f:'{if}*{is}/1000', d:2 },
    { k:'iaa', g:'Índice de accidentabilidad', t:'Acumulado', v:function(P, A){ return A.ia; }, f:'{ifa}*{isa}/1000', d:2 },
    { k:'eo', g:'Enfermedad ocupacional', t:'N.°', v:function(P){ return P.eo; } },
    { k:'eoa', g:'Enfermedad ocupacional', t:'Acumulado', v:function(P, A){ return A.eo; } },
    { k:'ti', g:'Enfermedad ocupacional', t:'Tasa de incidencia', v:function(P){ return P.hht > 0 ? P.eo * 1e6 / P.hht : 0; }, f:'IF({ht}>0,{eo}*1000000/{ht},0)', d:2 },
    { k:'lev', g:'Accidentes leves (sin tiempo perdido)', t:'N.°', v:function(P){ return P.leve; } },
    { k:'leva', g:'Accidentes leves (sin tiempo perdido)', t:'Acumulados', v:function(P, A){ return A.leve; } },
    { k:'ip', g:'Incidentes peligrosos', t:'N.°', v:function(P){ return P.incp; } },
    { k:'ipa', g:'Incidentes peligrosos', t:'Acumulados', v:function(P, A){ return A.incp; } },
    { k:'in', g:'Incidentes', t:'N.°', v:function(P){ return P.inc; } },
    { k:'ina', g:'Incidentes', t:'Acumulados', v:function(P, A){ return A.inc; } }
  ];
}
function estAnx2Cols(){
  return EST_HHC.map(function(x){ return { k:x[0], g:'Horas de capacitación por tipo', t:x[1], v:function(P){ return P.hc[x[0]]; }, d:2 }; }).concat([
    { k:'hpc', g:'HHC', t:'Total del periodo', v:function(P){ return P.hhc; }, f:'SUM({' + EST_HHC[0][0] + '}:{' + EST_HHC[EST_HHC.length - 1][0] + '})', d:2 },
    { k:'hpca', g:'HHC', t:'Acumuladas del año', v:function(P, A){ return A.hhc; }, d:2 }]);
}
function estAnx3Cols(){
  return [
    { k:'pets', g:'PETS', t:'Cantidad', v:function(P){ return P.pets; } }, { k:'iperc', g:'IPERC', t:'Generados', v:function(P){ return P.iperc; } },
    { k:'petar', g:'PETAR', t:'Generados', v:function(P){ return P.petar; } }, { k:'ats', g:'ATS', t:'Generados', v:function(P){ return P.ats; } },
    { k:'chk', g:'Checklists', t:'Herramientas y equipos', v:function(P){ return P.chk; } }, { k:'insp', g:'Inspecciones', t:'Cantidad', v:function(P){ return P.insp; } },
    { k:'rals', g:'RALS (reportes de liderazgo)', t:'Cantidad', v:function(P){ return P.felic + P.sug + P.acto + P.oa + P.cond + P.oc; }, f:'SUM({fel}:{con})' },
    { k:'fel', g:'RALS (reportes de liderazgo)', t:'Felicitaciones', v:function(P){ return P.felic; } },
    { k:'sug', g:'RALS (reportes de liderazgo)', t:'Sugerencias', v:function(P){ return P.sug; } },
    { k:'act', g:'RALS (reportes de liderazgo)', t:'Actos subestándar', v:function(P){ return P.acto + P.oa; } },
    { k:'con', g:'RALS (reportes de liderazgo)', t:'Condiciones subestándar', v:function(P){ return P.cond + P.oc; } },
    { k:'aud', g:'Auditorías', t:'Cantidad', v:function(P){ return P.aud; } }, { k:'mon', g:'Monitoreos', t:'Cantidad', v:function(P){ return P.mon; } },
    { k:'sim', g:'Simulacros', t:'Cantidad', v:function(P){ return P.sim; } }
  ];
}
/* las filas: la obra propia, cada subcontrata con su total, y el total general */
function estFilas(R){
  var E = estEmpresas(), filtro = EST.emp, grupos = [];
  var vale = function(k){ return filtro === 'todas' || (filtro === 'subs' ? k !== 'propia' : k === filtro); };
  if(vale('propia')) grupos.push({ t:'Tu obra', ks:['propia'] });
  var subs = E.filter(function(e){ return e.k !== 'propia' && vale(e.k); }).map(function(e){ return e.k; });
  if(subs.length) grupos.push({ t:'Subcontratistas', ks:subs, total:subs.length > 1 });
  grupos.forEach(function(g){ g.filas = g.ks.map(function(k){ return { k:k, n:estNom(k), P:estDe([k], R.d0, R.d1), A:estDe([k], R.a0, R.d1) }; });
    if(g.total) g.tot = { n:'Total subcontratistas', P:estDe(g.ks, R.d0, R.d1), A:estDe(g.ks, R.a0, R.d1) }; });
  var todas = [].concat.apply([], grupos.map(function(g){ return g.ks; }));
  return { grupos:grupos, total:grupos.length > 1 || (grupos[0] && grupos[0].ks.length > 1) ? { n:'Total general', P:estDe(todas, R.d0, R.d1), A:estDe(todas, R.a0, R.d1) } : null };
}
function estAnxHtml(cols, R, titulo, nota){
  var F = estFilas(R), gs = [], last = null;
  cols.forEach(function(c){ if(c.g !== last){ gs.push({ g:c.g, n:1 }); last = c.g; } else gs[gs.length - 1].n++; });
  var fila = function(x, cl){ return '<tr' + (cl ? ' class="' + cl + '"' : '') + '><td class="est-q">' + esc(x.n) + '</td>' + cols.map(function(c){ var v = c.v(x.P, x.A); return '<td class="num">' + (c.d ? _estN(v, c.d === 1 ? (v % 1 ? 1 : 0) : 2) : _estN(v)) + '</td>'; }).join('') + '</tr>'; };
  var h = '<div class="tarj"><div class="tarj-cab"><div><h2>' + esc(titulo) + '</h2><p class="sub">' + esc(R.t) + ' · lo acumulado es del 01/01 al ' + _estDM(R.d1) + '</p></div></div><div class="tabla-caja est-anx"><table class="est-t"><thead><tr><th rowspan="2" class="est-q">Empresa</th>' +
    gs.map(function(g){ return '<th colspan="' + g.n + '" class="est-gh">' + esc(g.g) + '</th>'; }).join('') + '</tr><tr>' + cols.map(function(c){ return '<th class="num">' + esc(c.t) + '</th>'; }).join('') + '</tr></thead><tbody>';
  F.grupos.forEach(function(g){
    h += '<tr class="est-grp"><td colspan="' + (cols.length + 1) + '">' + esc(g.t) + '</td></tr>';
    g.filas.forEach(function(x){ h += fila(x); });
    if(g.tot) h += fila(g.tot, 'est-sub');
  });
  if(F.total) h += fila(F.total, 'est-tot');
  return h + '</tbody></table></div>' + (nota ? '<p class="est-nota">' + nota + '</p>' : '') + '</div>';
}
function estAnx1(c, R){ c.innerHTML = estAnxHtml(estAnx1Cols(), R, 'Anexo 1 · Estadística mensual de SST: horas, personal y accidentabilidad',
  'IF = accidentes incapacitantes' + ((EST.cfg && EST.cfg.ifSinMortal) ? '' : ' y mortales') + ' × 1 000 000 / HHT · IS = días perdidos × 1 000 000 / HHT · IA = IF × IS / 1000. Lo acumulado se calcula con lo acumulado (horas, accidentes y días del año), no sumando índices. El personal es el promedio de las semanas del periodo (cada semana vale su día con más gente). Los incidentes peligrosos son los casi accidentes o daños marcados con «pudo ser grave».'); }
function estAnx2(c, R){ c.innerHTML = estAnxHtml(estAnx2Cols(), R, 'Anexo 2 · Capacitación de SST: horas hombre capacitadas (HHC)',
  'Cada sesión de asistencia cuenta sus minutos por cada persona que marcó; lo registrado a mano, sus minutos por cada asistente; la capacitación por QR, las horas de cada evaluación. «Otras» junta la retroalimentación, los simulacros y las horas que se reportaron en el día sin decir de qué tipo. La «seguridad vial» se declara por semana: OBRASST no tiene ese tipo de sesión.'); }
function estAnx3(c, R){ c.innerHTML = estAnxHtml(estAnx3Cols(), R, 'Anexo 3 · Herramientas de SST',
  'Actos y condiciones = los reportes de cada empresa más las observaciones que la principal le dejó. Felicitaciones, sugerencias, auditorías y monitoreos se declaran por semana.'); }

/* ── el Anexo 3.1: las observaciones ────────────────────────────────────────────── */
var EST_OF = { t:'', e:'', q:'' };
function estObs(c, R){
  var L = (EST.obs || []).filter(function(o){ return o.f >= R.d0 && o.f <= R.d1 && (EST.emp === 'todas' || (EST.emp === 'subs' ? o.k !== 'propia' : o.k === EST.emp)); });
  var tipos = {}, emps = {}; L.forEach(function(o){ tipos[o.t] = (tipos[o.t] || 0) + 1; emps[o.obs] = (emps[o.obs] || 0) + 1; });
  var F = L.filter(function(o){ return (!EST_OF.t || o.t === EST_OF.t) && (!EST_OF.e || o.obs === EST_OF.e) && (!EST_OF.q || (o.d + ' ' + (o.lugar || '') + ' ' + (o.quien || '')).toLowerCase().indexOf(EST_OF.q.toLowerCase()) > -1); });
  var abiertas = L.filter(function(o){ return !/cerr|levant|valid/i.test(String(o.est || '')); }).length;
  var h = '<div class="rej est-kpi">' + cifra('Observaciones', _estN(L.length), esc(R.t), '') + cifra('Actos', _estN(tipos.Acto || 0), '', '') + cifra('Condiciones', _estN(tipos['Condición'] || 0), '', '') +
    cifra('Sin cerrar', _estN(abiertas), abiertas ? 'por levantar o validar' : 'todas cerradas', abiertas ? 'ojo' : 'ok') + '</div>';
  h += '<div class="est-graf2"><div class="tarj"><div class="tarj-cuerpo"><h3>Por empresa observada</h3>' + estHoriz(Object.keys(emps).map(function(k){ return [k, emps[k]]; }).sort(function(a, b){ return b[1] - a[1]; })) + '</div></div>' +
    '<div class="tarj"><div class="tarj-cuerpo"><h3>Por tipo</h3>' + estHoriz([['Actos', tipos.Acto || 0], ['Condiciones', tipos['Condición'] || 0]], { c:EST_COL[3] }) + '</div></div></div>';
  h += '<div class="tarj"><div class="tarj-cab"><div><h2>Anexo 3.1 · Observaciones</h2><p class="sub">Las que la principal deja a cada empresa (con foto, riesgo y plazo) y los reportes de actos y condiciones de cada una. Llegan solas.</p></div>' +
    '<div class="herr"><select id="eo-t"><option value="">Actos y condiciones</option><option' + (EST_OF.t === 'Acto' ? ' selected' : '') + '>Acto</option><option' + (EST_OF.t === 'Condición' ? ' selected' : '') + '>Condición</option></select>' +
    '<select id="eo-e"><option value="">Todas las empresas</option>' + Object.keys(emps).sort().map(function(k){ return '<option' + (EST_OF.e === k ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select>' +
    '<input type="search" id="eo-q" placeholder="Buscar…" value="' + esc(EST_OF.q) + '"></div></div>' +
    (F.length ? '<div class="tabla-caja"><table class="est-t est-obs"><thead><tr><th>Fecha</th><th>Reporta</th><th>Observada</th><th>Frente / lugar</th><th>Descripción</th><th>Origen</th><th>Tipo</th><th>Plan de acción</th><th>Cierre</th><th>Quién reporta</th><th>Estado</th></tr></thead><tbody>' +
      F.map(function(o){ return '<tr><td>' + esc(_estDMA(o.f)) + '</td><td>' + esc(o.rep || '') + '</td><td><b>' + esc(o.obs || '') + '</b></td><td>' + esc(o.lugar || '') + '</td><td>' + esc(o.d || '') + '</td><td>' + esc(o.o || '') + '</td><td>' + esc(o.t || '') + '</td>' +
        '<td>' + esc(o.plan || '') + '</td><td>' + esc(_estDMA(o.fc)) + '</td><td>' + esc(o.quien || '') + '</td><td>' + esc(o.est || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="vacio"><b>Ninguna en este periodo</b>Cuando alguien observe o reporte, aparece aquí.</div>') + '</div>';
  c.innerHTML = h;
  $('eo-t').onchange = function(){ EST_OF.t = this.value; estObs(c, R); }; $('eo-e').onchange = function(){ EST_OF.e = this.value; estObs(c, R); };
  var q = $('eo-q'); q.oninput = function(){ EST_OF.q = q.value; clearTimeout(EST_OF.r); EST_OF.r = setTimeout(function(){ estObs(c, R); var q2 = $('eo-q'); if(q2){ q2.focus(); q2.setSelectionRange(q2.value.length, q2.value.length); } }, 250); };
}

/* ── los objetivos y metas: IF, IA e inspecciones salen solos; lo demás se anota (programado y ejecutado de cada mes) ── */
function estObjLista(){ var c = EST.cfg || {}; return Array.isArray(c.obj) && c.obj.length ? c.obj : EST_OBJ_BASE.map(function(o){ return JSON.parse(JSON.stringify(o)); }); }
function estObjValor(o, m){
  var a = EST.anio, ks = estKs(EST.emp), d1 = _estISO(new Date(a, m, 0, 12)), d0 = a + '-' + ('0' + m).slice(-2) + '-01', hoy = (EST.j && EST.j.hoy) || HOY;
  if(d0 > hoy) return null;
  if(o.auto === 'if') return estDe(ks, d0, d1)['if'];
  if(o.auto === 'ia') return estDe(ks, d0, d1).ia;
  var x = ((o.m || {})[m]) || {};
  if(o.auto === 'insp'){ var e = estDe(ks, d0, d1).insp; return x.p ? e / x.p : null; }
  return (x.p && x.e != null && x.e !== '') ? (+x.e) / (+x.p) : null;
}
function estObj(c, R){
  var L = estObjLista(), meta = (EST.cfg && EST.cfg.meta) || EST_META;
  var h = '<div class="tarj"><div class="tarj-cab"><div><h2>Cumplimiento de objetivos y metas de SST ' + EST.anio + '</h2><p class="sub">El IF y el IA salen solos de las horas y los accidentes; las inspecciones, de las que se registran. En lo demás anota lo programado y lo ejecutado de cada mes (o cámbialo cuando quieras).</p></div>' +
    '<div class="herr"><label class="check" style="margin:0"><input type="checkbox" id="eo-sinm"' + ((EST.cfg && EST.cfg.ifSinMortal) ? ' checked' : '') + '><span>El IF sin los mortales</span></label></div></div>' +
    '<div class="tabla-caja"><table class="est-t est-objt"><thead><tr><th>Indicador</th><th>Fórmula</th><th>Meta</th>' + EST_MESES.map(function(n){ return '<th class="num">' + n.slice(0, 3) + '</th>'; }).join('') + '</tr></thead><tbody>' +
    L.map(function(o, i){
      return '<tr><td><b>' + esc(o.n) + '</b>' + (o.auto ? '<small class="est-s">sale solo</small>' : '') + '</td><td class="est-s">' + esc(o.f || '') + '</td><td>' + esc(o.meta || '') + '</td>' + EST_MESES.map(function(_, k){
        var m = k + 1, v = estObjValor(o, m), x = ((o.m || {})[m]) || {};
        var tx = v == null ? '—' : (o.auto === 'if' || o.auto === 'ia' ? _estI(v) : Math.round(v * 100) + ' %');
        var mal = v != null && ((o.auto === 'if' && v > meta['if']) || (o.auto === 'ia' && v > meta.ia) || (!/^i[fa]$/.test(o.auto || '') && v < estMetaNum(o.meta)));
        return '<td class="num' + (mal ? ' est-mal' : (v != null ? ' est-ok' : '')) + '">' + (o.auto === 'if' || o.auto === 'ia' ? tx : '<button type="button" class="bt-link" data-ob="' + i + '|' + m + '" title="Programado ' + esc(x.p == null ? '—' : x.p) + ' · ejecutado ' + esc(o.auto === 'insp' ? 'de la app' : (x.e == null ? '—' : x.e)) + '">' + tx + '</button>') + '</td>'; }).join('') + '</tr>'; }).join('') +
    '</tbody></table></div><p class="est-nota">Toca un mes para anotar lo programado y lo ejecutado. La meta en % se compara sola: en rojo lo que no llega.</p></div>';
  c.innerHTML = h;
  $('eo-sinm').onchange = function(){ EST.cfg = EST.cfg || {}; EST.cfg.ifSinMortal = this.checked; estCfgGuardar().then(function(){ toast('Guardado.'); estPintar(); }, function(){ toast('No se pudo guardar.'); }); };
  Array.prototype.forEach.call(c.querySelectorAll('[data-ob]'), function(b){ b.onclick = function(){
    var p = b.getAttribute('data-ob').split('|'), i = +p[0], m = +p[1], o = L[i], x = ((o.m || {})[m]) || {};
    abrirHoja(o.n, EST_MESES[m - 1] + ' ' + EST.anio, '<div class="campo"><label for="ob-p">Programado</label><input id="ob-p" type="number" min="0" step="1" value="' + esc(x.p == null ? '' : x.p) + '"></div>' +
      (o.auto === 'insp' ? '<p class="ayuda">Lo ejecutado sale de las inspecciones registradas: ' + _estN(estDe(estKs(EST.emp), EST.anio + '-' + ('0' + m).slice(-2) + '-01', _estISO(new Date(EST.anio, m, 0, 12))).insp) + '.</p>' :
       '<div class="campo"><label for="ob-e">Ejecutado</label><input id="ob-e" type="number" min="0" step="1" value="' + esc(x.e == null ? '' : x.e) + '"></div>'),
      '<button type="button" class="bt" id="ob-ok">Guardar</button>', { id:'est-ob' });
    $('ob-ok').onclick = function(){
      var pv = $('ob-p').value, ev = $('ob-e') ? $('ob-e').value : null;
      EST.cfg = EST.cfg || {}; EST.cfg.obj = L; o.m = o.m || {}; o.m[m] = { p:pv === '' ? null : +pv, e:ev === '' || ev == null ? null : +ev };
      estCfgGuardar().then(function(){ cerrarHoja(); toast('Guardado.'); estPintar(); }, function(){ toast('No se pudo guardar. Revisa tu conexión.'); });
    };
  }; });
}
function estMetaNum(t){ var m = /([0-9]+(?:[.,][0-9]+)?)\s*%/.exec(String(t || '')); return m ? parseFloat(m[1].replace(',', '.')) / 100 : 0; }

/* ── las entregas por semana: qué llegó de cada empresa y qué falta; y declarar lo que no lleva en OBRASST ── */
function estCargaV(c, R){
  var E = estEmpresas().filter(function(e){ return EST.emp === 'todas' || (EST.emp === 'subs' ? e.k !== 'propia' : e.k === EST.emp); });
  var hoy = (EST.j && EST.j.hoy) || HOY, S = estSemanas(R.d0, R.d1 > hoy ? hoy : R.d1);
  if(S.length > 9) S = S.slice(-9);
  var cel = function(k, s){
    var D = ((EST.j && EST.j.dias) || {})[k] || {}, C = _estCarga(k)[s], o = estDe([k], s, _estMas(s, 6));
    var app = false; for(var i = 0; i < 7; i++){ var x = D[_estMas(s, i)]; if(x && (x.hob || x.hst)){ app = true; break; } }
    var cl = C ? 'azul' : (app ? 'ok' : 'ojo'), et = C ? 'declarada' : (app ? 'de la app' : 'sin horas');
    return '<td><button type="button" class="est-celda ' + cl + '" data-cg="' + esc(k) + '|' + s + '"><b>' + _estH(o.hht) + '</b><small>' + et + '</small></button></td>';
  };
  var h = '<div class="tarj"><div class="tarj-cab"><div><h2>Entregas por semana</h2><p class="sub">Las horas hombre de cada empresa, semana a semana. Verde: llegan solas de su OBRASST · azul: las declaró · ámbar: no hay horas de esa semana. Toca una celda para ver o declarar lo de esa semana (solo lo que no lleva en OBRASST).</p></div></div>' +
    '<div class="tabla-caja"><table class="est-t est-cg"><thead><tr><th>Empresa</th>' + S.map(function(s){ return '<th>S' + _estNumSem(s) + '<small class="est-s">' + _estDM(s) + '</small></th>'; }).join('') + '</tr></thead><tbody>' +
    E.map(function(e){ return '<tr><td><b>' + esc(estNom(e.k)) + '</b></td>' + S.map(function(s){ return cel(e.k, s); }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' +
    '<p class="est-nota">Cada subcontrata puede declarar su semana ella misma, desde su OBRASST (Indicadores › Estadística de SST › Entregas por semana): llega aquí al instante. Lo declarado reemplaza a lo de la app solo en el dato que se escribe.</p></div>';
  c.innerHTML = h;
  Array.prototype.forEach.call(c.querySelectorAll('[data-cg]'), function(b){ b.onclick = function(){ var p = b.getAttribute('data-cg').split('|'); estDeclarar(p[0], p[1]); }; });
}
function estDeclarar(k, s){
  var C = _estCarga(k)[s] || {}, o = estDe([k], s, _estMas(s, 6)), D = ((EST.j && EST.j.dias) || {})[k] || {};
  var app = {}; for(var i = 0; i < 7; i++){ var x = D[_estMas(s, i)] || {}; for(var f in x){ if(EST_MAX[f]) app[f] = Math.max(app[f] || 0, +x[f] || 0); else app[f] = (app[f] || 0) + (+x[f] || 0); } }
  var h = '<p class="sub">Semana ' + _estNumSem(s) + ' · del ' + _estDMA(s) + ' al ' + _estDMA(_estMas(s, 6)) + '. Al lado de cada dato, lo que ya llegó de su OBRASST. Escribe solo lo que no lleva ahí (o lo que hay que corregir); lo vacío se queda con lo de la app.' +
    (C._por ? ' Lo último lo declaró ' + esc(C._por) + '.' : '') + '</p>' +
    EST_DECL.map(function(g){ return '<h3 class="est-h3">' + esc(g.g) + '</h3><div class="est-decl">' + g.c.map(function(x){
      return '<label><span>' + esc(x[1]) + '</span><input type="number" min="0" step="0.01" data-dc="' + x[0] + '" value="' + esc(C[x[0]] == null ? '' : C[x[0]]) + '"><small>' + (app[x[0]] ? 'app: ' + _estH(app[x[0]]) : '') + '</small></label>'; }).join('') + '</div>'; }).join('') +
    '<p class="msg mal" id="dc-msg"></p>';
  abrirHoja(estNom(k), 'Lo de la semana · HHT ' + _estH(o.hht), h, '<button type="button" class="bt sec" id="dc-borrar">Quitar lo declarado</button><button type="button" class="bt" id="dc-ok">Guardar la semana</button>', { ancha:true, id:'est-dc' });
  var guardar = function(vaciar){
    var d = {}; if(!vaciar) Array.prototype.forEach.call(document.querySelectorAll('[data-dc]'), function(inp){ if(inp.value !== '') d[inp.getAttribute('data-dc')] = inp.value; });
    $('dc-ok').disabled = true;
    sbRpc('sst_est_carga_poner', { p:{ emp:String(YO.obra.id), k:k, semana:s, datos:d, n:(typeof cadYo === 'function' ? cadYo() : (YO.nombre || '')) } }).then(function(r){
      if(!r || !r.ok){ $('dc-ok').disabled = false; $('dc-msg').textContent = r && r.motivo === 'numero' ? 'Revisa el número de «' + r.campo + '»: solo números, con hasta dos decimales.' : (r && r.motivo === 'semana' ? 'Esa semana todavía no llega.' : 'No se pudo guardar.'); return; }
      cerrarHoja(); toast(vaciar ? 'Listo: esa semana vuelve a lo de la app.' : 'Semana guardada: ya cuenta en la estadística.');
      estTraer(true).then(estPintar);
    }, function(){ $('dc-ok').disabled = false; $('dc-msg').textContent = 'No se pudo guardar. Revisa tu conexión.'; });
  };
  $('dc-ok').onclick = function(){ guardar(false); }; $('dc-borrar').onclick = function(){ guardar(true); };
}

/* ── el informe del mes: la carátula (sus textos, con un borrador hecho con los números) ── */
function estTxtClave(){ return EST.anio + '-' + ('0' + EST.mes).slice(-2); }
function estBorrador(){
  var a = EST.anio, m = EST.mes, d0 = a + '-' + ('0' + m).slice(-2) + '-01', d1 = _estISO(new Date(a, m, 0, 12)), ks = estKs(EST.emp), P = estDe(ks, d0, d1), A = estDe(ks, a + '-01-01', d1);
  var meta = (EST.cfg && EST.cfg.meta) || EST_META, subs = estKs('subs').filter(function(k){ return estDe([k], d0, d1).hht > 0; }).length, pr = estDe(['propia'], d0, d1);
  var mes = EST_MESES[m - 1].toLowerCase(), acc = P.mortal + P.incap + P.pp + P.tp;
  var res = 'En ' + mes + ' se trabajaron ' + _estH(P.hht) + ' horas hombre' + (EST.emp === 'todas' && subs ? ' (' + _estH(pr.hht) + ' de la obra y ' + _estH(P.hht - pr.hht) + ' de ' + subs + (subs === 1 ? ' subcontratista' : ' subcontratistas') + ')' : '') +
    ', con un promedio de ' + _estN(P.n) + ' trabajadores. ' + (acc ? 'Se registraron ' + acc + (acc === 1 ? ' accidente incapacitante' : ' accidentes incapacitantes') + ' con ' + _estN(P.dias) + ' días perdidos. ' : 'No se registraron accidentes incapacitantes. ') +
    (P.leve ? 'Hubo ' + P.leve + (P.leve === 1 ? ' accidente leve. ' : ' accidentes leves. ') : '') + 'El IF acumulado del año es ' + _estI(A['if']) + ' (meta ≤ ' + _estN(meta['if'], 1) + ') y el IA acumulado ' + _estI(A.ia) + ' (meta ≤ ' + _estN(meta.ia, 1) + ').';
  var desv = (A['if'] > meta['if'] || A.ia > meta.ia) ? 'El ' + (A['if'] > meta['if'] ? 'IF' : 'IA') + ' acumulado supera su meta: revisar las causas de los accidentes del periodo y sus medidas.' : (acc ? 'Los accidentes del mes se investigaron y sus medidas se siguen en el registro de accidentes.' : 'No se reportaron desviaciones de los objetivos de accidentabilidad en el mes.');
  var act = ['Horas hombre de capacitación: ' + _estH(P.hhc) + '.', 'Inspecciones: ' + _estN(P.insp) + (P.chk ? ' y ' + _estN(P.chk) + ' checklists de equipos.' : '.'), 'ATS: ' + _estN(P.ats) + ' · PETAR: ' + _estN(P.petar) + '.',
    'Actos y condiciones subestándar reportados y observados: ' + _estN(P.acto + P.oa) + ' actos y ' + _estN(P.cond + P.oc) + ' condiciones.'].concat(P.sim ? ['Simulacros: ' + P.sim + '.'] : []).join('\n');
  return { res:res, desv:desv, act:act, ctrl:'', concl:'' };
}
function estInforme(c, R){
  if(EST.per !== 'mes'){ c.innerHTML = '<div class="vacio"><b>El informe es del mes</b>Elige «Mes» arriba.</div>'; return; }
  var k = estTxtClave(), T = ((EST.cfg || {}).txt || {})[k] || {}, B = estBorrador(), v = function(x){ return T[x] != null ? T[x] : B[x]; };
  var campos = [['res', '6. Resultados estadísticos (compara con los objetivos)'], ['desv', '7. Análisis de las causas de las desviaciones'], ['act', '8. Principales actividades desarrolladas'],
    ['ctrl', '9. Controles de ingeniería aplicados en la verificación de riesgos críticos'], ['concl', '10. Conclusiones y recomendaciones']];
  c.innerHTML = '<div class="tarj"><div class="tarj-cab"><div><h2>Informe de ' + esc(R.t) + ' · su carátula</h2><p class="sub">El borrador sale de los números del mes: léelo y corrígelo. Va en la primera hoja del Excel.</p></div></div><div class="tarj-cuerpo">' +
    campos.map(function(x){ return '<div class="campo"><label for="et-' + x[0] + '">' + esc(x[1]) + (T[x[0]] == null && B[x[0]] ? ' <small class="est-s">borrador</small>' : '') + '</label><textarea id="et-' + x[0] + '" rows="' + (x[0] === 'act' ? 5 : 3) + '" maxlength="3000">' + esc(v(x[0])) + '</textarea></div>'; }).join('') +
    '<div class="fila-c"><div class="campo"><label for="et-nom">Responsable del registro</label><input id="et-nom" maxlength="80" value="' + esc(T.nom || (YO.nombre || '')) + '"></div><div class="campo"><label for="et-car">Cargo</label><input id="et-car" maxlength="80" value="' + esc(T.car || '') + '"></div></div>' +
    '<div class="acciones"><button type="button" class="bt sec" id="et-borr">Volver al borrador</button><button type="button" class="bt" id="et-ok">Guardar</button></div></div></div>';
  var g = function(vacio){
    EST.cfg = EST.cfg || {}; EST.cfg.txt = EST.cfg.txt || {};
    var o = {}; if(!vacio){ campos.forEach(function(x){ o[x[0]] = $('et-' + x[0]).value; }); o.nom = $('et-nom').value; o.car = $('et-car').value; }
    EST.cfg.txt[k] = o;
    estCfgGuardar().then(function(){ toast(vacio ? 'Listo: vuelve el borrador.' : 'Guardado.'); estPintar(); }, function(){ toast('No se pudo guardar.'); });
  };
  $('et-ok').onclick = function(){ g(false); }; $('et-borr').onclick = function(){ g(true); };
}

/* ══ EL EXCEL ═══════════════════════════════════════════════════════════════════════════════
   Un .xlsx de verdad, hecho aquí (sin librerías): con sus fórmulas vivas (si cambias un número, se recalcula) y su valor ya
   calculado. Las hojas, como las del cliente: la carátula, los objetivos, los anexos 1, 2, 3 y 3.1, el consolidado mes a mes,
   las subcontratistas mes a mes, la hoja semanal de cada empresa y los datos en una tabla (para Power BI o una tabla dinámica). */
var EXS = { n:0, b:1, h:2, i:3, d1:4, d2:5, p:6, t:7, ti:8, ti2:9, ti3:10, gr:11, f:12, w:13, nb:14, st:15 };
function _exCol(c){ var s = ''; c++; while(c > 0){ var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; }
function _exEsc(t){ return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); }
function ExHoja(nombre){ this.n = String(nombre).replace(/[\[\]\*\?\/\\:]/g, ' ').slice(0, 31); this.F = {}; this.W = {}; this.M = []; this.mr = 0; this.mc = 0; this.cong = null; this.filtro = null; }
ExHoja.prototype.c = function(c, r, v, s, f){ (this.F[r] = this.F[r] || {})[c] = { v:v, s:s || 0, f:f || null }; if(r > this.mr) this.mr = r; if(c > this.mc) this.mc = c; return this; };
ExHoja.prototype.u = function(c1, r1, c2, r2, v, s){ for(var r = r1; r <= r2; r++) for(var c = c1; c <= c2; c++) this.c(c, r, (r === r1 && c === c1) ? v : null, s); if(c2 > c1 || r2 > r1) this.M.push(_exCol(c1) + r1 + ':' + _exCol(c2) + r2); return this; };
ExHoja.prototype.xml = function(){
  var s = this, h = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<dimension ref="A1:' + _exCol(Math.max(0, this.mc)) + Math.max(1, this.mr) + '"/><sheetViews><sheetView workbookViewId="0" showGridLines="0">' +
    (this.cong ? '<pane xSplit="' + this.cong[0] + '" ySplit="' + this.cong[1] + '" topLeftCell="' + _exCol(this.cong[0]) + (this.cong[1] + 1) + '" activePane="bottomRight" state="frozen"/>' : '') + '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>';
  var ws = Object.keys(this.W).map(Number).sort(function(a, b){ return a - b; });
  if(ws.length) h += '<cols>' + ws.map(function(c){ return '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + s.W[c] + '" customWidth="1"/>'; }).join('') + '</cols>';
  h += '<sheetData>';
  Object.keys(this.F).map(Number).sort(function(a, b){ return a - b; }).forEach(function(r){
    var F = s.F[r]; h += '<row r="' + r + '">';
    Object.keys(F).map(Number).sort(function(a, b){ return a - b; }).forEach(function(c){
      var x = F[c], ref = _exCol(c) + r;
      if(x.f){ h += (typeof x.v === 'number' && isFinite(x.v)) ? '<c r="' + ref + '" s="' + x.s + '"><f>' + _exEsc(x.f) + '</f><v>' + x.v + '</v></c>' : '<c r="' + ref + '" s="' + x.s + '" t="str"><f>' + _exEsc(x.f) + '</f><v>' + _exEsc(x.v == null ? '' : x.v) + '</v></c>'; }
      else if(x.v == null || x.v === '') h += '<c r="' + ref + '" s="' + x.s + '"/>';
      else if(typeof x.v === 'number' && isFinite(x.v)) h += '<c r="' + ref + '" s="' + x.s + '"><v>' + x.v + '</v></c>';
      else h += '<c r="' + ref + '" s="' + x.s + '" t="inlineStr"><is><t xml:space="preserve">' + _exEsc(x.v) + '</t></is></c>';
    });
    h += '</row>';
  });
  h += '</sheetData>' + (this.filtro ? '<autoFilter ref="' + this.filtro + '"/>' : '') + (this.M.length ? '<mergeCells count="' + this.M.length + '">' + this.M.map(function(m){ return '<mergeCell ref="' + m + '"/>'; }).join('') + '</mergeCells>' : '') +
    '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
  return h;
};
function _exEstilos(){
  var B = '<border><left style="thin"><color rgb="FFBFC7D2"/></left><right style="thin"><color rgb="FFBFC7D2"/></right><top style="thin"><color rgb="FFBFC7D2"/></top><bottom style="thin"><color rgb="FFBFC7D2"/></bottom><diagonal/></border>';
  /* el orden es el de EXS */
  var xf = [['0', 0, 0, 0, ''], ['0', 1, 0, 0, ''], ['0', 2, 2, 1, '<alignment horizontal="center" vertical="center" wrapText="1"/>'], ['3', 0, 0, 1, ''], ['166', 0, 0, 1, ''], ['4', 0, 0, 1, ''],
    ['9', 0, 0, 1, ''], ['0', 0, 0, 1, '<alignment vertical="top" wrapText="1"/>'], ['3', 1, 3, 1, ''], ['4', 1, 3, 1, ''], ['9', 1, 3, 1, ''], ['0', 1, 4, 1, ''], ['14', 0, 0, 1, '<alignment horizontal="center"/>'],
    ['0', 0, 0, 0, '<alignment vertical="top" wrapText="1"/>'], ['0', 1, 3, 1, ''], ['0', 3, 0, 0, '']];
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="1"><numFmt numFmtId="166" formatCode="#,##0.0"/></numFmts>' +
    '<fonts count="4"><font><sz val="10"/><name val="Calibri"/></font><font><b/><sz val="10"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF1F4E79"/><name val="Calibri"/></font></fonts>' +
    '<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F4E79"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFDDEBF7"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEDEDED"/></patternFill></fill></fills>' +
    '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' + B + '</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="' + xf.length + '">' + xf.map(function(x){ return '<xf numFmtId="' + x[0] + '" fontId="' + x[1] + '" fillId="' + x[2] + '" borderId="' + x[3] + '" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"' + (x[4] ? ' applyAlignment="1">' + x[4] + '</xf>' : '/>'); }).join('') + '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
}
var _EX_CRC = null;
function _exCrc(u){ if(!_EX_CRC){ _EX_CRC = []; for(var n = 0; n < 256; n++){ var c = n; for(var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); _EX_CRC[n] = c >>> 0; } }
  var r = 0xFFFFFFFF; for(var i = 0; i < u.length; i++) r = _EX_CRC[(r ^ u[i]) & 255] ^ (r >>> 8); return (r ^ 0xFFFFFFFF) >>> 0; }
function _exZip(A){
  var enc = new TextEncoder(), P = [], C = [], off = 0;
  A.forEach(function(a){
    var nb = enc.encode(a.n), d = enc.encode(a.x), crc = _exCrc(d), lh = new Uint8Array(30 + nb.length), v = new DataView(lh.buffer);
    v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint32(14, crc, true); v.setUint32(18, d.length, true); v.setUint32(22, d.length, true); v.setUint16(26, nb.length, true); lh.set(nb, 30);
    var ch = new Uint8Array(46 + nb.length), w = new DataView(ch.buffer);
    w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x0800, true); w.setUint32(16, crc, true); w.setUint32(20, d.length, true); w.setUint32(24, d.length, true); w.setUint16(28, nb.length, true); w.setUint32(42, off, true); ch.set(nb, 46);
    P.push(lh, d); C.push(ch); off += lh.length + d.length;
  });
  var tam = C.reduce(function(s, x){ return s + x.length; }, 0), fin = new Uint8Array(22), f = new DataView(fin.buffer);
  f.setUint32(0, 0x06054b50, true); f.setUint16(8, A.length, true); f.setUint16(10, A.length, true); f.setUint32(12, tam, true); f.setUint32(16, off, true);
  return new Blob(P.concat(C, [fin]), { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function exLibro(hojas){
  var A = [
    { n:'[Content_Types].xml', x:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      hojas.map(function(_, i){ return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>' },
    { n:'_rels/.rels', x:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { n:'xl/workbook.xml', x:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>' +
      hojas.map(function(h, i){ return '<sheet name="' + _exEsc(h.n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>' },
    { n:'xl/_rels/workbook.xml.rels', x:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      hojas.map(function(_, i){ return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
      '<Relationship Id="rId' + (hojas.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
    { n:'xl/styles.xml', x:_exEstilos() }
  ];
  hojas.forEach(function(h, i){ A.push({ n:'xl/worksheets/sheet' + (i + 1) + '.xml', x:h.xml() }); });
  return _exZip(A);
}

/* ── las columnas de su plantilla semanal (la de cada subcontratista en su Excel), con las del consolidado ──
   a: cómo se junta en un total de tiempo ('prom': el promedio de lo que tiene gente; si no, la suma); f: su fórmula */
function estXT(){
  var conM = !(EST.cfg && EST.cfg.ifSinMortal), ati = '({incap}+{pp}+{tp}' + (conM ? '+{mortal})' : ')');
  return [
    { k:'n', t:'Nro. de trabajadores', v:function(o){ return o.n; }, a:'prom', s:'d1' },
    { k:'hht', t:'HHT', v:function(o){ return o.hht; }, s:'d1' },
    { k:'inc', t:'Incidentes', v:function(o){ return o.inc; } },
    { k:'incp', t:'Incidentes peligrosos', v:function(o){ return o.incp; } },
    { k:'leve', t:'Acc. leves', v:function(o){ return o.leve; } },
    { k:'tr', t:'Acc. con trabajo restringido', v:function(o){ return o.tr; } },
    { k:'incap', t:'Acc. incap. total temporal', v:function(o){ return o.incap; } },
    { k:'pp', t:'Acc. incap. parcial permanente', v:function(o){ return o.pp; } },
    { k:'tp', t:'Acc. incap. total permanente', v:function(o){ return o.tp; } },
    { k:'mortal', t:'Mortales', v:function(o){ return o.mortal; } },
    { k:'dias', t:'Días perdidos', v:function(o){ return o.dias; } },
    { k:'if', t:'IF', f:'IF({hht}>0,' + ati + '*1000000/{hht},0)', s:'d2', c:function(v){ return v.hht > 0 ? (v.incap + v.pp + v.tp + (conM ? v.mortal : 0)) * 1e6 / v.hht : 0; } },
    { k:'is', t:'IS', f:'IF({hht}>0,{dias}*1000000/{hht},0)', s:'d2', c:function(v){ return v.hht > 0 ? v.dias * 1e6 / v.hht : 0; } },
    { k:'ia', t:'IA', f:'{if}*{is}/1000', s:'d2', c:function(v){ return v['if'] * v.is / 1000; } },
    { k:'hhc', t:'HHC', v:function(o){ return o.hhc; }, s:'d1' },
    { k:'acto', t:'Actos subestándar', v:function(o){ return o.acto + o.oa; } },
    { k:'cond', t:'Condiciones subestándar', v:function(o){ return o.cond + o.oc; } },
    { k:'sug', t:'Sugerencias', v:function(o){ return o.sug; } },
    { k:'felic', t:'Felicitaciones', v:function(o){ return o.felic; } },
    { k:'insp', t:'Inspecciones', v:function(o){ return o.insp; } },
    { k:'pal', t:'Actividades del PAL', v:function(o){ return o.pal; } },
    { k:'sim', t:'Simulacros', v:function(o){ return o.sim; } },
    { k:'ats', t:'ATS', v:function(o){ return o.ats; } },
    { k:'petar', t:'PETAR', v:function(o){ return o.petar; } },
    { k:'chk', t:'Checklists de equipos', v:function(o){ return o.chk; } }
  ];
}
/* una fórmula con {k} → la celda de esa columna en la fila r; y su valor, calculado igual que Excel */
function _exF(f, pos, r){ return f.replace(/\{(\w+)\}/g, function(_, k){ return _exCol(pos[k]) + r; }); }
/* el valor de una columna calculada (lo mismo que su fórmula de Excel) */
function _exVal(x, val){ var v = x.c ? x.c(val) : 0; return isFinite(v) ? v : 0; }
var _EXST = { i:3, d1:4, d2:5, p:6 }, _EXSTT = { i:8, d1:9, d2:9, p:10 };
/* una fila de datos de la plantilla: escribe los valores y las fórmulas; devuelve los valores (con los calculados) */
function _exFilaXT(h, r, c0, XT, o, tot){
  var pos = {}, val = {};
  XT.forEach(function(x, i){ pos[x.k] = c0 + i; });
  XT.forEach(function(x){ if(!x.f) val[x.k] = +x.v(o) || 0; });
  XT.forEach(function(x){ if(x.f) val[x.k] = _exVal(x, val); });
  XT.forEach(function(x){
    var st = (tot ? _EXSTT : _EXST)[x.s || 'i'];
    if(x.f) h.c(pos[x.k], r, val[x.k], st, _exF(x.f, pos, r)); else h.c(pos[x.k], r, Math.round(val[x.k] * 100) / 100, st);
  });
  return val;
}
/* una fila de total: cada dato con su fórmula sobre las filas de sus partes (suma, o el promedio de lo que tiene gente) */
function _exFilaTot(h, r, c0, XT, rs, val, modo){
  var pos = {}; XT.forEach(function(x, i){ pos[x.k] = c0 + i; });
  var rango = function(col){
    var L = rs.slice().sort(function(a, b){ return a - b; }), seguido = L.every(function(x, i){ return !i || x === L[i - 1] + 1; });
    return seguido ? _exCol(col) + L[0] + ':' + _exCol(col) + L[L.length - 1] : L.map(function(x){ return _exCol(col) + x; }).join(',');
  };
  XT.forEach(function(x){
    var st = _EXSTT[x.s || 'i'];
    if(x.f){ h.c(pos[x.k], r, val[x.k], st, _exF(x.f, pos, r)); return; }
    if(!rs.length){ h.c(pos[x.k], r, 0, st); return; }
    var rg = rango(pos[x.k]);
    if(x.a === 'prom' && modo !== 'suma') h.c(pos[x.k], r, val[x.k], st, rs.length > 1 && rg.indexOf(',') < 0 ? 'IFERROR(AVERAGEIF(' + rg + ',">0"),0)' : 'IFERROR(AVERAGE(' + rg + '),0)');
    else h.c(pos[x.k], r, val[x.k], st, 'SUM(' + rg + ')');
  });
}
/* los valores de un total, como los calcula su fórmula */
function _exTotVal(XT, filas, modo){
  var val = {};
  XT.forEach(function(x){
    if(x.f) return;
    var L = filas.map(function(v){ return +v[x.k] || 0; });
    if(x.a === 'prom' && modo !== 'suma'){ var p = L.filter(function(v){ return v > 0; }); val[x.k] = p.length ? p.reduce(function(a, b){ return a + b; }, 0) / p.length : 0; }
    else val[x.k] = L.reduce(function(a, b){ return a + b; }, 0);
    val[x.k] = Math.round(val[x.k] * 100) / 100;
  });
  XT.forEach(function(x){ if(x.f) val[x.k] = _exVal(x, val); });
  return val;
}
function _exCab(h, r, c0, XT, pre){
  (pre || []).forEach(function(t, i){ h.c(c0 - pre.length + i, r, t, EXS.h); });
  XT.forEach(function(x, i){ h.c(c0 + i, r, x.t, EXS.h); h.W[c0 + i] = Math.max(h.W[c0 + i] || 0, x.k === 'hht' || x.k === 'hhc' ? 11 : 9.5); });
}
function _exTit(h, t, sub){ h.c(0, 1, t, EXS.st); if(sub) h.c(0, 2, sub, EXS.n); }
/* el rango del año que entra en el Excel: del 01/01 al fin del periodo (sin pasar de hoy) */
function _exHasta(R){ var hoy = (EST.j && EST.j.hoy) || HOY; return R.d1 > hoy ? hoy : R.d1; }

/* ── las hojas ── */
function _exCaratula(R){
  var h = new ExHoja('Carátula'), ks = estKs(EST.emp), P = estDe(ks, R.d0, R.d1), A = estDe(ks, R.a0, R.d1), meta = (EST.cfg && EST.cfg.meta) || EST_META;
  var mesK = EST.per === 'mes' ? estTxtClave() : '', T = mesK ? ((((EST.cfg || {}).txt || {})[mesK]) || {}) : {}, B = mesK ? estBorrador() : {};
  var v = function(x){ return T[x] != null ? T[x] : (B[x] || ''); };
  h.W[0] = 34; h.W[1] = 18; h.W[2] = 18; h.W[3] = 18; h.W[4] = 18;
  _exTit(h, 'Informe estadístico de seguridad y salud en el trabajo', R.t);
  var r = 4, fila = function(a, b, st){ h.c(0, r, a, EXS.nb); h.u(1, r, 4, r, b, st || EXS.t); r++; };
  fila('Obra / proyecto', (YO.obra && YO.obra.nombre) || '');
  fila('Empresas', EST.emp === 'todas' ? 'Todas (tu obra y sus subcontratas)' : (EST.emp === 'subs' ? 'Solo las subcontratas' : estNom(EST.emp)));
  fila('Periodo', R.t + ' (del ' + _estDMA(R.d0) + ' al ' + _estDMA(R.d1) + ')');
  fila('Hecho el', _estDMA((EST.j && EST.j.hoy) || HOY) + ' con OBRASST');
  r++;
  h.u(0, r, 4, r, 'Resumen', EXS.h); r++;
  [['', 'Del periodo', 'Acumulado ' + EST.anio, 'Meta', ''], ['Horas hombre trabajadas (HHT)', P.hht, A.hht, '', ''], ['Trabajadores (promedio)', P.n, '', '', ''], ['Accidentes incapacitantes (TT, PP, TP)', P.incap + P.pp + P.tp, A.incap + A.pp + A.tp, '', ''],
   ['Accidentes mortales', P.mortal, A.mortal, '', ''], ['Días perdidos', P.dias, A.dias, '', ''], ['Índice de frecuencia (IF)', P['if'], A['if'], meta['if'], ''], ['Índice de severidad (IS)', P.is, A.is, '', ''],
   ['Índice de accidentabilidad (IA)', P.ia, A.ia, meta.ia, ''], ['Horas hombre capacitadas (HHC)', P.hhc, A.hhc, '', ''], ['Inspecciones', P.insp, A.insp, '', '']].forEach(function(L, i){
    L.slice(0, 4).forEach(function(x, c){ var idx = /^Índice/.test(L[0]); h.c(c, r, typeof x === 'number' ? Math.round(x * 100) / 100 : x, i === 0 ? EXS.h : (c === 0 ? EXS.nb : (typeof x === 'number' ? (idx ? EXS.d2 : EXS.d1) : EXS.t))); });
    r++;
  });
  r++;
  [['res', '6. Resultados estadísticos'], ['desv', '7. Análisis de las causas de las desviaciones'], ['act', '8. Principales actividades desarrolladas'], ['ctrl', '9. Controles de ingeniería aplicados en la verificación de riesgos críticos'], ['concl', '10. Conclusiones y recomendaciones']].forEach(function(x){
    if(!mesK) return;
    h.u(0, r, 4, r, x[1], EXS.gr); r++;
    var tx = v(x[0]) || '—'; h.u(0, r, 4, r + 2, tx, EXS.t); r += 3;
  });
  if(mesK){ r++; fila('Responsable del registro', T.nom || (YO.nombre || '')); fila('Cargo', T.car || ''); fila('Firma', ''); }
  return h;
}
function _exAnexo(nombre, titulo, cols, R, nota){
  var h = new ExHoja(nombre), F = estFilas(R), pos = {}, gs = [], last = null;
  _exTit(h, titulo, R.t + ' · lo acumulado, del 01/01 al ' + _estDMA(R.d1));
  cols.forEach(function(c, i){ pos[c.k] = i + 1; if(c.g !== last){ gs.push({ g:c.g, c0:i + 1, c1:i + 1 }); last = c.g; } else gs[gs.length - 1].c1 = i + 1; });
  h.W[0] = 30; cols.forEach(function(c, i){ h.W[i + 1] = 11; });
  h.u(0, 4, 0, 5, 'Empresa', EXS.h); gs.forEach(function(g){ h.u(g.c0, 4, g.c1, 4, g.g, EXS.h); }); cols.forEach(function(c, i){ h.c(i + 1, 5, c.t, EXS.h); });
  var r = 6, filasDato = [];
  var escribir = function(x, tot, rs){
    var val = {}; cols.forEach(function(c){ val[c.k] = +c.v(x.P, x.A) || 0; });
    h.c(0, r, x.n, tot ? EXS.nb : EXS.t);
    cols.forEach(function(c){
      var st = tot ? _EXSTT[c.d === 2 ? 'd2' : (c.d === 1 ? 'd1' : 'i')] : _EXST[c.d === 2 ? 'd2' : (c.d === 1 ? 'd1' : 'i')];
      if(c.f) h.c(pos[c.k], r, Math.round(val[c.k] * 100) / 100, st, _exF(c.f, pos, r));
      else if(tot && rs && rs.length) h.c(pos[c.k], r, Math.round(val[c.k] * 100) / 100, st, 'SUM(' + rs.map(function(z){ return _exCol(pos[c.k]) + z; }).join(',') + ')');
      else h.c(pos[c.k], r, Math.round(val[c.k] * 100) / 100, st);
    });
    return r++;
  };
  F.grupos.forEach(function(g){
    h.u(0, r, cols.length, r, g.t, EXS.gr); r++;
    var rs = g.filas.map(function(x){ return escribir(x, false); }); filasDato = filasDato.concat(rs);
    if(g.tot) escribir(g.tot, true, rs);
  });
  if(F.total) escribir(F.total, true, filasDato);
  if(nota){ r++; h.u(0, r, Math.min(cols.length, 14), r + 1, nota, EXS.w); }
  h.cong = [1, 5];
  return h;
}
function _exObjetivos(){
  var h = new ExHoja('Objetivos y metas'), L = estObjLista();
  _exTit(h, 'Cumplimiento de objetivos y metas de SST ' + EST.anio, 'El IF y el IA salen de las horas y los accidentes; las inspecciones, de las registradas; lo demás, de lo programado y ejecutado que se anotó.');
  h.W[0] = 36; h.W[1] = 40; h.W[2] = 10;
  ['Indicador', 'Fórmula', 'Meta'].concat(EST_MESES.map(function(n){ return n.slice(0, 3); })).forEach(function(t, i){ h.c(i, 4, t, EXS.h); if(i > 2) h.W[i] = 8; });
  L.forEach(function(o, i){
    var r = 5 + i; h.c(0, r, o.n, EXS.nb); h.c(1, r, o.f || '', EXS.t); h.c(2, r, o.meta || '', EXS.t);
    for(var m = 1; m <= 12; m++){ var v = estObjValor(o, m); h.c(2 + m, r, v == null ? '' : Math.round(v * (o.auto === 'if' || o.auto === 'ia' ? 100 : 10000)) / (o.auto === 'if' || o.auto === 'ia' ? 100 : 10000), v == null ? EXS.t : (o.auto === 'if' || o.auto === 'ia' ? EXS.d2 : EXS.p)); }
  });
  return h;
}
function _exObs(R){
  var h = new ExHoja('ANX3.1 Observaciones'), L = (EST.obs || []).filter(function(o){ return o.f >= R.d0 && o.f <= R.d1 && (EST.emp === 'todas' || (EST.emp === 'subs' ? o.k !== 'propia' : o.k === EST.emp)); });
  _exTit(h, 'Anexo 3.1 · Observaciones de actos y condiciones subestándar', R.t);
  var C = [['Fecha', 11], ['Reporta', 18], ['Empresa observada', 22], ['Frente / lugar', 18], ['Descripción', 46], ['Origen', 14], ['Tipo', 11], ['Plan de acción', 34], ['Fecha de cierre', 11], ['Quién reporta', 20], ['Estado', 12]];
  C.forEach(function(x, i){ h.c(i, 4, x[0], EXS.h); h.W[i] = x[1]; });
  L.forEach(function(o, i){ var r = 5 + i;
    [_estDMA(o.f), o.rep || '', o.obs || '', o.lugar || '', o.d || '', o.o || '', o.t || '', o.plan || '', _estDMA(o.fc), o.quien || '', o.est || ''].forEach(function(v, c){ h.c(c, r, v, EXS.t); }); });
  if(!L.length) h.c(0, 5, 'Ninguna en este periodo.', EXS.n);
  else h.filtro = 'A4:' + _exCol(C.length - 1) + (4 + L.length);
  h.cong = [0, 4];
  return h;
}
/* el consolidado: mes a mes, las subcontratas, tu obra y el total (el total = las dos, con fórmula) */
function _exConsolidado(R){
  var h = new ExHoja('Consolidado ' + EST.anio), XT = estXT(), a = EST.anio, hasta = _exHasta(R), c0 = 1;
  _exTit(h, 'Consolidado ' + a + ' · estadística mensual de SST', 'Del 01/01 al ' + _estDMA(hasta) + '. El total es la suma de la obra y las subcontratas; los índices se calculan con sus horas (no se suman). El personal del año es el promedio de los meses con gente.');
  h.W[0] = 14;
  var bloques = [], r = 4, M = [];
  for(var m = 1; m <= 12; m++){ var d0 = a + '-' + ('0' + m).slice(-2) + '-01'; if(d0 > hasta) break; var d1 = _estISO(new Date(a, m, 0, 12)); M.push([m, d0, d1 > hasta ? hasta : d1]); }
  var grupos = [];
  if(estKs('subs').length) grupos.push(['Subcontratistas', estKs('subs')]);
  grupos.push(['Tu obra', ['propia']]);
  grupos.forEach(function(g){
    h.u(0, r, XT.length, r, g[0], EXS.gr); r++; _exCab(h, r, c0, XT, ['Mes']); r++;
    var rs = [], vals = [];
    M.forEach(function(x){ h.c(0, r, EST_MESES[x[0] - 1], EXS.t); vals.push(_exFilaXT(h, r, c0, XT, estDe(g[1], x[1], x[2]))); rs.push(r); r++; });
    h.c(0, r, 'Acumulado ' + a, EXS.nb); var tv = _exTotVal(XT, vals); _exFilaTot(h, r, c0, XT, rs, tv); r++;
    bloques.push({ rs:rs, vals:vals, tot:r - 1, tv:tv }); r++;
  });
  if(bloques.length > 1){
    h.u(0, r, XT.length, r, 'Total del proyecto (subcontratistas + tu obra)', EXS.gr); r++; _exCab(h, r, c0, XT, ['Mes']); r++;
    var pos = {}; XT.forEach(function(x, i){ pos[x.k] = c0 + i; });
    var rs2 = [], vals2 = [];
    M.forEach(function(x, i){
      h.c(0, r, EST_MESES[x[0] - 1], EXS.t);
      var val = {}; XT.forEach(function(c){ if(!c.f) val[c.k] = Math.round(((+bloques[0].vals[i][c.k] || 0) + (+bloques[1].vals[i][c.k] || 0)) * 100) / 100; }); XT.forEach(function(c){ if(c.f) val[c.k] = _exVal(c, val); });
      XT.forEach(function(c){ var col = _exCol(pos[c.k]), st = _EXST[c.s || 'i'];
        h.c(pos[c.k], r, val[c.k], st, c.f ? _exF(c.f, pos, r) : col + bloques[0].rs[i] + '+' + col + bloques[1].rs[i]); });
      rs2.push(r); vals2.push(val); r++;
    });
    h.c(0, r, 'Acumulado ' + a, EXS.nb); _exFilaTot(h, r, c0, XT, rs2, _exTotVal(XT, vals2)); r++;
  }
  h.cong = [1, 0];
  return h;
}
/* las subcontratistas: cada mes, cada una (como su hoja «Sub contratistas»), y el resumen del mes con SUMIFS */
function _exSubs(R){
  var h = new ExHoja('Sub contratistas'), XT = estXT(), a = EST.anio, hasta = _exHasta(R), c0 = 3, S = estKs('subs');
  _exTit(h, 'Subcontratistas ' + a + ' · mes a mes', 'Una fila por empresa y mes (lista para filtrar o una tabla dinámica). Abajo, el total de cada mes con SUMIFS.');
  h.W[0] = 6; h.W[1] = 12; h.W[2] = 30;
  var r = 4; _exCab(h, r, c0, XT, ['N.° mes', 'Mes', 'Empresa']); var r0 = r + 1; r++;
  for(var m = 1; m <= 12; m++){
    var d0 = a + '-' + ('0' + m).slice(-2) + '-01'; if(d0 > hasta) break; var d1 = _estISO(new Date(a, m, 0, 12)); if(d1 > hasta) d1 = hasta;
    S.forEach(function(k){ var o = estDe([k], d0, d1); if(!o.hht && !o.n && !o.hhc && !o.acto && !o.insp && !o.ats) return;
      h.c(0, r, m, EXS.i); h.c(1, r, EST_MESES[m - 1], EXS.t); h.c(2, r, estNom(k), EXS.t); _exFilaXT(h, r, c0, XT, o); r++; });
  }
  var r1 = r - 1; if(r1 >= r0) h.filtro = 'A4:' + _exCol(c0 + XT.length - 1) + r1;
  r += 2; h.u(0, r, c0 + XT.length - 1, r, 'Total de las subcontratistas por mes', EXS.gr); r++; _exCab(h, r, c0, XT, ['N.° mes', 'Mes', '']); r++;
  var pos = {}; XT.forEach(function(x, i){ pos[x.k] = c0 + i; });
  for(m = 1; m <= 12; m++){
    d0 = a + '-' + ('0' + m).slice(-2) + '-01'; if(d0 > hasta) break; d1 = _estISO(new Date(a, m, 0, 12)); if(d1 > hasta) d1 = hasta;
    var o = estDe(S, d0, d1), val = {};
    XT.forEach(function(x){ if(!x.f) val[x.k] = Math.round((+x.v(o) || 0) * 100) / 100; }); XT.forEach(function(x){ if(x.f) val[x.k] = _exVal(x, val); });
    h.c(0, r, m, EXS.i); h.c(1, r, EST_MESES[m - 1], EXS.nb); h.c(2, r, '', EXS.t);
    XT.forEach(function(x){ var col = _exCol(pos[x.k]), st = _EXSTT[x.s || 'i'];
      h.c(pos[x.k], r, val[x.k], st, x.f ? _exF(x.f, pos, r) : (r1 >= r0 ? 'SUMIFS(' + col + r0 + ':' + col + r1 + ',$A$' + r0 + ':$A$' + r1 + ',$A' + r + ')' : '0')); });
    r++;
  }
  h.cong = [3, 4];
  return h;
}
/* la hoja de una empresa: sus semanas (cortadas en el cambio de mes, «01 al 04»), el total de cada mes y el del periodo */
function _exEmpresa(k, R, usados){
  var nom = estNom(k), XT = estXT(), a = EST.anio, hasta = _exHasta(R), c0 = 4;
  var base = nom.replace(/[\[\]\*\?\/\\:]/g, ' ').slice(0, 28), n = base, i = 2; while(usados[n.toLowerCase()]){ n = base.slice(0, 25) + ' (' + i++ + ')'; } usados[n.toLowerCase()] = 1;
  var h = new ExHoja(n);
  _exTit(h, nom + ' · estadística semanal ' + a, k === 'propia' ? 'Tu obra' : 'Subcontratista' + (((estEmpresas().filter(function(e){ return e.k === k; })[0]) || {}).ruc ? ' · RUC ' + estEmpresas().filter(function(e){ return e.k === k; })[0].ruc : ''));
  h.W[0] = 6; h.W[1] = 11; h.W[2] = 12; h.W[3] = 8;
  var r = 4; _exCab(h, r, c0, XT, ['N.° mes', 'Mes', 'Semana', 'Sem.']); r++;
  var r0 = r, vals = [], pos = {}; XT.forEach(function(x, j){ pos[x.k] = c0 + j; });
  estTramos(a + '-01-01', hasta).forEach(function(t){
    var o = estDe([k], t[0], t[1]), m = +t[0].slice(5, 7);
    h.c(0, r, m, EXS.i); h.c(1, r, EST_MESES[m - 1], EXS.t); h.c(2, r, t[0].slice(8) + ' al ' + t[1].slice(8), EXS.t); h.c(3, r, _estNumSem(t[2]), EXS.i);
    vals.push({ m:m, v:_exFilaXT(h, r, c0, XT, o) }); r++;
  });
  var r1 = r - 1;
  r += 1; h.u(0, r, c0 + XT.length - 1, r, 'Total de cada mes (con SUMIFS sobre las semanas; el personal es el promedio de las semanas con gente)', EXS.gr); r++; _exCab(h, r, c0, XT, ['N.° mes', 'Mes', '', '']); r++;
  var meses = []; vals.forEach(function(x){ if(meses.indexOf(x.m) < 0) meses.push(x.m); });
  var rm = [], vm = [];
  meses.forEach(function(m){
    var tv = _exTotVal(XT, vals.filter(function(x){ return x.m === m; }).map(function(x){ return x.v; }));
    h.c(0, r, m, EXS.i); h.c(1, r, EST_MESES[m - 1], EXS.nb); h.c(2, r, '', EXS.t); h.c(3, r, '', EXS.t);
    XT.forEach(function(x){ var col = _exCol(pos[x.k]), st = _EXSTT[x.s || 'i'], R1 = col + r0 + ':' + col + r1, RM = '$A$' + r0 + ':$A$' + r1;
      h.c(pos[x.k], r, tv[x.k], st, x.f ? _exF(x.f, pos, r) : (x.a === 'prom' ? 'IFERROR(AVERAGEIFS(' + R1 + ',' + RM + ',$A' + r + ',' + R1 + ',">0"),0)' : 'SUMIFS(' + R1 + ',' + RM + ',$A' + r + ')')); });
    rm.push(r); vm.push(tv); r++;
  });
  /* el periodo: lo sumado de las semanas; el personal, el promedio de todas las semanas con gente */
  var tp = _exTotVal(XT, vals.map(function(x){ return x.v; }));
  h.c(0, r, '', EXS.t); h.c(1, r, 'Periodo ' + a, EXS.nb); h.c(2, r, '', EXS.t); h.c(3, r, '', EXS.t);
  XT.forEach(function(x){ var col = _exCol(pos[x.k]), st = _EXSTT[x.s || 'i'];
    h.c(pos[x.k], r, tp[x.k], st, x.f ? _exF(x.f, pos, r) : (x.a === 'prom' ? 'IFERROR(AVERAGEIF(' + col + r0 + ':' + col + r1 + ',">0"),0)' : 'SUM(' + col + r0 + ':' + col + r1 + ')')); });
  h.cong = [4, 4];
  return h;
}
/* los datos, en una tabla larga (una fila por empresa, tramo de semana e indicador): para Power BI o una tabla dinámica */
var EST_DATOS_IND = [['hob', 'HH obreros', 'Horas'], ['hst', 'HH empleados', 'Horas'], ['hht', 'HHT', 'Horas'], ['nob', 'Obreros', 'Personal'], ['nst', 'Empleados', 'Personal'], ['n', 'Trabajadores', 'Personal'],
  ['inc', 'Incidentes', 'Accidentabilidad'], ['incp', 'Incidentes peligrosos', 'Accidentabilidad'], ['leve', 'Accidentes leves', 'Accidentabilidad'], ['tr', 'Acc. con trabajo restringido', 'Accidentabilidad'],
  ['incap', 'Acc. incap. total temporal', 'Accidentabilidad'], ['pp', 'Acc. incap. parcial permanente', 'Accidentabilidad'], ['tp', 'Acc. incap. total permanente', 'Accidentabilidad'], ['mortal', 'Accidentes mortales', 'Accidentabilidad'],
  ['ati', 'Accidentes para el IF', 'Accidentabilidad'], ['dias', 'Días perdidos', 'Accidentabilidad'], ['dano', 'Daño material', 'Accidentabilidad'], ['eo', 'Enfermedades ocupacionales', 'Accidentabilidad'],
  ['hhc', 'HHC total', 'Capacitación']].concat(EST_HHC.map(function(x){ return ['hc.' + x[0], 'HHC · ' + x[1].replace(/^[a-k]\) /, ''), 'Capacitación']; })).concat([
  ['pets', 'PETS', 'Herramientas'], ['iperc', 'IPERC', 'Herramientas'], ['petar', 'PETAR', 'Herramientas'], ['ats', 'ATS', 'Herramientas'], ['chk', 'Checklists de equipos', 'Herramientas'], ['insp', 'Inspecciones', 'Herramientas'],
  ['acto', 'Actos subestándar (reportes)', 'RALS'], ['oa', 'Actos subestándar (observados por la principal)', 'RALS'], ['cond', 'Condiciones subestándar (reportes)', 'RALS'], ['oc', 'Condiciones subestándar (observadas por la principal)', 'RALS'],
  ['felic', 'Felicitaciones', 'RALS'], ['sug', 'Sugerencias', 'RALS'], ['pal', 'Actividades del PAL', 'Gestión'], ['aud', 'Auditorías', 'Gestión'], ['mon', 'Monitoreos', 'Gestión'], ['sim', 'Simulacros', 'Gestión']]);
function _exDatos(R){
  var h = new ExHoja('Datos'), a = EST.anio, hasta = _exHasta(R), E = estEmpresas(), r = 2;
  var C = [['Desde', 11], ['Hasta', 11], ['Año', 6], ['N.° mes', 7], ['Mes', 11], ['Semana', 7], ['Empresa', 30], ['RUC', 13], ['Grupo', 14], ['Categoría', 15], ['Indicador', 34], ['Valor', 11], ['Cómo se junta', 14], ['Origen', 11]];
  C.forEach(function(x, i){ h.c(i, 1, x[0], EXS.h); h.W[i] = x[1]; });
  E.forEach(function(e){
    var Ck = _estCarga(e.k);
    estTramos(a + '-01-01', hasta).forEach(function(t){
      var o = estDe([e.k], t[0], t[1]), m = +t[0].slice(5, 7), dec = Ck[t[2]] ? 'Declarado' : 'OBRASST';
      EST_DATOS_IND.forEach(function(x){
        var v = x[0].indexOf('hc.') === 0 ? o.hc[x[0].slice(3)] : o[x[0]]; v = +v || 0; if(!v) return;
        [t[0], t[1], a, m, EST_MESES[m - 1], _estNumSem(t[2]), estNom(e.k), e.ruc || '', e.k === 'propia' ? 'Tu obra' : 'Subcontratista', x[2], x[1], Math.round(v * 100) / 100, x[2] === 'Personal' ? 'Promedio' : 'Suma', dec]
          .forEach(function(val, c){ h.c(c, r, val, c === 11 ? EXS.d2 : (typeof val === 'number' ? EXS.i : EXS.t)); });
        r++;
      });
    });
  });
  h.filtro = 'A1:' + _exCol(C.length - 1) + Math.max(1, r - 1); h.cong = [0, 1];
  return h;
}
function _exDiccionario(){
  var h = new ExHoja('Diccionario');
  _exTit(h, 'Cómo leer la hoja «Datos»', 'Una fila por empresa, por tramo de semana (la semana se corta en el cambio de mes) y por indicador; solo lo que no es cero.');
  var L = [['Desde / Hasta', 'El tramo de la semana (fechas, AAAA-MM-DD).'], ['Semana', 'El número de semana del año (ISO, de lunes a domingo).'], ['Grupo', '«Tu obra» o «Subcontratista».'],
    ['Cómo se junta', 'Suma: se suma entre semanas y empresas. Promedio: el personal no se suma entre semanas; en un mes es el promedio de las semanas con gente (y se suma entre empresas).'],
    ['Origen', 'OBRASST: llegó de los registros de la empresa. Declarado: esa semana la empresa (o su supervisor) declaró uno o más datos, que reemplazan a los de la app.'],
    ['IF', 'Suma de «Accidentes para el IF» × 1 000 000 / suma de HHT (del rango que elijas).'], ['IS', 'Suma de «Días perdidos» × 1 000 000 / suma de HHT.'], ['IA', 'IF × IS / 1000.'],
    ['Power BI', 'Obtener datos › Excel › hoja «Datos». Columnas de valor: «Valor»; para el IF y el IS, crea medidas con las fórmulas de arriba (no sumes índices).']];
  h.W[0] = 18; h.W[1] = 100;
  L.forEach(function(x, i){ h.c(0, 4 + i, x[0], EXS.nb); h.c(1, 4 + i, x[1], EXS.t); });
  var r = 6 + L.length; h.c(0, r, 'Indicador', EXS.h); h.c(1, r, 'Categoría', EXS.h); r++;
  EST_DATOS_IND.forEach(function(x){ h.c(0, r, x[1], EXS.t); h.c(1, r, x[2], EXS.t); r++; });
  return h;
}
/* el libro entero (o solo los datos) */
function estExcel(datosSolo){
  if(!EST.j){ toast('Todavía se está juntando la estadística.'); return; }
  var R = estRango(), H = [], nombre;
  try {
    if(datosSolo){ H = [_exDatos(R), _exDiccionario()]; nombre = 'Estadistica SST ' + EST.anio + ' - datos para Power BI.xlsx'; }
    else {
      H.push(_exCaratula(R), _exObjetivos(),
        _exAnexo('ANX1', 'Anexo 1 · Estadística de SST: horas, personal y accidentabilidad', estAnx1Cols(), R, 'IF = accidentes incapacitantes' + ((EST.cfg && EST.cfg.ifSinMortal) ? '' : ' y mortales') + ' × 1 000 000 / HHT · IS = días perdidos × 1 000 000 / HHT · IA = IF × IS / 1000. Lo acumulado se calcula con lo acumulado.'),
        _exAnexo('ANX2', 'Anexo 2 · Horas hombre capacitadas (HHC)', estAnx2Cols(), R),
        _exAnexo('ANX3', 'Anexo 3 · Herramientas de SST', estAnx3Cols(), R),
        _exObs(R), _exConsolidado(R));
      if(estKs('subs').length) H.push(_exSubs(R));
      var usados = {}; H.forEach(function(x){ usados[x.n.toLowerCase()] = 1; });
      estKs(EST.emp === 'subs' ? 'subs' : (EST.emp === 'todas' ? 'todas' : EST.emp)).forEach(function(k){ H.push(_exEmpresa(k, R, usados)); });
      H.push(_exDatos(R), _exDiccionario());
      nombre = 'Estadistica SST ' + R.t + (EST.emp === 'todas' ? '' : ' - ' + (EST.emp === 'subs' ? 'subcontratas' : estNom(EST.emp))) + '.xlsx';
    }
  } catch(e){ toast('No se pudo armar el Excel.'); if(window.console) console.error(e); return; }
  var blob = exLibro(H);
  if(typeof bajarBlob === 'function'){ var dw = typeof DOCW === 'object' ? DOCW : null; if(dw) dw.bajando = true; try { bajarBlob(blob, nombreArchivo(nombre)); } finally { if(dw) dw.bajando = false; } }
  return blob;
}

/* ══ LA PRESENTACIÓN ══════════════════════════════════════════════════════════════════════
   Las gráficas del periodo, una por lámina, a pantalla completa (flechas o toques para pasar). «Imprimir / PDF» saca una lámina
   por página, en horizontal. */
var EST_PR = { i:0, L:[] };
function estLaminas(){
  var R = estRango(), ks = estKs(EST.emp), P = estDe(ks, R.d0, R.d1), A = estDe(ks, R.a0, R.d1), a = EST.anio, E = estEmpresas(), meta = (EST.cfg && EST.cfg.meta) || EST_META;
  var hoy = (EST.j && EST.j.hoy) || HOY, quien = EST.emp === 'todas' ? 'Tu obra y sus subcontratas' : (EST.emp === 'subs' ? 'Las subcontratas' : estNom(EST.emp));
  var M = EST_MESES.map(function(n){ return n.slice(0, 3); }), mk = EST_MESES.map(function(_, i){ return [a + '-' + ('0' + (i + 1)).slice(-2) + '-01', _estISO(new Date(a, i + 1, 0, 12))]; });
  var ult = hoy.slice(0, 7) < a + '-01' ? 0 : (+hoy.slice(0, 4) > a ? 12 : +hoy.slice(5, 7));
  var L = [];
  var lam = function(t, cuerpo, pie){ L.push('<section class="est-lam"><header><small>' + esc(quien + ' · ' + R.t) + '</small><h2>' + esc(t) + '</h2></header><div class="est-lam-c">' + cuerpo + '</div>' + (pie ? '<footer>' + esc(pie) + '</footer>' : '') + '</section>'); };
  L.push('<section class="est-lam est-lam-0"><div><small>Estadística de seguridad y salud en el trabajo</small><h1>' + esc(R.t) + '</h1><p>' + esc((YO.obra && YO.obra.nombre) || '') + '</p><p>' + esc(quien) + '</p><p class="est-s">Del 01/01 al ' + esc(_estDMA(R.d1 > hoy ? hoy : R.d1)) + ' · hecho con OBRASST</p></div></section>');
  lam('Los números del periodo', '<div class="rej est-kpi">' +
    cifra('HHT del periodo', _estH(P.hht), _estH(P.hob) + ' obreros · ' + _estH(P.hst) + ' empleados', '') + cifra('HHT acumuladas', _estH(A.hht), 'del año', '') +
    cifra('Trabajadores', _estN(P.n), 'promedio del periodo', '') + cifra('HHC', _estH(P.hhc), 'horas de capacitación', '') +
    cifra('IF acumulado', _estI(A['if']), 'meta ≤ ' + _estN(meta['if'], 1), A['if'] > meta['if'] ? 'mal' : 'ok') + cifra('IS acumulado', _estI(A.is), _estN(A.dias) + ' días perdidos', A.is > 0 ? 'ojo' : 'ok') +
    cifra('IA acumulado', _estI(A.ia), 'meta ≤ ' + _estN(meta.ia, 1), A.ia > meta.ia ? 'mal' : 'ok') + cifra('Accidentes incapacitantes', _estN(P.incap + P.pp + P.tp + P.mortal), _estN(P.leve) + ' leves · ' + _estN(P.inc) + ' incidentes', (P.incap + P.pp + P.tp + P.mortal) ? 'mal' : 'ok') + '</div>');
  var sH = (EST.emp === 'todas' && E.length > 1) ? [{ n:'Tu obra', v:mk.map(function(m){ return estDe(['propia'], m[0], m[1]).hht; }), c:EST_COL[0] }, { n:'Subcontratas', v:mk.map(function(m){ return estDe(estKs('subs'), m[0], m[1]).hht; }), c:EST_COL[1] }]
    : [{ n:'HHT', v:mk.map(function(m){ return estDe(ks, m[0], m[1]).hht; }) }];
  lam('Horas hombre trabajadas, mes a mes', estBarras(M, sH, { w:900, h:380, t:'HHT por mes' }));
  var ifA = [], isA = [], iaA = []; mk.forEach(function(m, i){ if(i >= ult){ ifA.push(null); isA.push(null); iaA.push(null); return; } var x = estDe(ks, a + '-01-01', m[1]); ifA.push(x['if']); isA.push(x.is); iaA.push(x.ia); });
  lam('Índices acumulados del año', estLineas(M, [{ n:'IF acumulado', v:ifA, c:EST_COL[3] }, { n:'IS acumulado', v:isA, c:EST_COL[4] }, { n:'IA acumulado', v:iaA, c:EST_COL[5] }], { w:900, h:360, meta:meta['if'], t:'Índices' }),
    'IF = accidentes incapacitantes' + ((EST.cfg && EST.cfg.ifSinMortal) ? '' : ' y mortales') + ' × 1 000 000 / HHT · IS = días perdidos × 1 000 000 / HHT · IA = IF × IS / 1000');
  lam('Horas de capacitación (HHC)', '<div class="est-graf2"><div>' + estHoriz(EST_HHC.map(function(x){ return [x[1].replace(/^[a-k]\) /, ''), P.hc[x[0]]]; }), { c:EST_COL[2] }) + '</div><div>' +
    estBarras(M, [{ n:'HHC', v:mk.map(function(m){ return estDe(ks, m[0], m[1]).hhc; }), c:EST_COL[2] }], { w:520, h:300, t:'HHC por mes' }) + '</div></div>');
  lam('Pirámide de Bird', '<div class="est-lam-bird">' + estBird(P) + '</div>');
  if(E.length > 1 && EST.emp === 'todas' || EST.emp === 'subs'){
    var F = E.filter(function(e){ return EST.emp === 'todas' || e.k !== 'propia'; }).map(function(e){ return { k:e.k, o:estDe([e.k], R.d0, R.d1), a:estDe([e.k], R.a0, R.d1) }; }).sort(function(x, y){ return y.o.hht - x.o.hht; });
    lam('HHT por empresa', estHoriz(F.slice(0, 16).map(function(x){ return [estNom(x.k), x.o.hht]; })), F.length > 16 ? 'Las 16 con más horas; las demás, en el Excel.' : '');
    lam('Actos y condiciones subestándar por empresa', estBarras(F.slice(0, 14).map(function(x){ return estNom(x.k); }), [{ n:'Actos', v:F.slice(0, 14).map(function(x){ return x.o.acto + x.o.oa; }), c:EST_COL[3] }, { n:'Condiciones', v:F.slice(0, 14).map(function(x){ return x.o.cond + x.o.oc; }), c:EST_COL[1] }], { w:900, h:360 }));
    lam('Cada empresa', '<table class="est-t"><thead><tr><th>Empresa</th><th class="num">Personal</th><th class="num">HHT</th><th class="num">HHC</th><th class="num">IF año</th><th class="num">IS año</th><th class="num">IA año</th><th class="num">Insp.</th><th class="num">Actos</th><th class="num">Cond.</th></tr></thead><tbody>' +
      F.slice(0, 14).map(function(x){ return '<tr><td>' + esc(estNom(x.k)) + '</td><td class="num">' + _estN(x.o.n) + '</td><td class="num">' + _estH(x.o.hht) + '</td><td class="num">' + _estH(x.o.hhc) + '</td><td class="num' + (x.a['if'] > meta['if'] ? ' est-mal' : '') + '">' + _estI(x.a['if']) + '</td><td class="num">' + _estI(x.a.is) + '</td><td class="num' + (x.a.ia > meta.ia ? ' est-mal' : '') + '">' + _estI(x.a.ia) + '</td><td class="num">' + _estN(x.o.insp) + '</td><td class="num">' + _estN(x.o.acto + x.o.oa) + '</td><td class="num">' + _estN(x.o.cond + x.o.oc) + '</td></tr>'; }).join('') + '</tbody></table>',
      F.length > 14 ? 'Las 14 con más horas; todas, en el Excel.' : '');
  }
  lam('Herramientas de SST', '<div class="rej est-kpi">' + [['ATS', P.ats], ['PETAR', P.petar], ['PETS', P.pets], ['IPERC', P.iperc], ['Inspecciones', P.insp], ['Checklists de equipos', P.chk], ['Actos subestándar', P.acto + P.oa], ['Condiciones subestándar', P.cond + P.oc]]
    .map(function(x){ return cifra(x[0], _estN(x[1]), '', ''); }).join('') + '</div>');
  return L;
}
function estPresentacion(){
  if(!EST.j){ toast('Todavía se está juntando la estadística.'); return; }
  _estCss(); EST_PR.L = estLaminas(); EST_PR.i = 0;
  var v = document.createElement('div'); v.id = 'est-pres-v'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', 'Presentación de la estadística'); v.tabIndex = -1;
  v.innerHTML = '<div class="est-pres-bar"><span id="est-pres-n"></span><button type="button" class="bt sec" id="est-pres-imp">Imprimir / PDF</button><button type="button" class="bt sec" id="est-pres-x" aria-label="Cerrar">✕</button></div>' +
    '<div class="est-pres-in" id="est-pres-in"></div><button type="button" class="est-pres-ant" id="est-pres-a" aria-label="Anterior">‹</button><button type="button" class="est-pres-sig" id="est-pres-s" aria-label="Siguiente">›</button>' +
    '<div class="est-pres-todas" id="est-pres-todas">' + EST_PR.L.join('') + '</div>';
  document.body.appendChild(v); document.body.classList.add('est-presentando');
  var ver = function(){ $('est-pres-in').innerHTML = EST_PR.L[EST_PR.i]; $('est-pres-n').textContent = (EST_PR.i + 1) + ' / ' + EST_PR.L.length; };
  var ir = function(d){ EST_PR.i = Math.max(0, Math.min(EST_PR.L.length - 1, EST_PR.i + d)); ver(); };
  var cerrar = function(){ document.removeEventListener('keydown', tec); v.remove(); document.body.classList.remove('est-presentando'); if(document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function(){}); };
  var tec = function(e){ if(e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' '){ e.preventDefault(); ir(1); } else if(e.key === 'ArrowLeft' || e.key === 'PageUp'){ e.preventDefault(); ir(-1); } else if(e.key === 'Escape') cerrar(); };
  document.addEventListener('keydown', tec);
  $('est-pres-a').onclick = function(){ ir(-1); }; $('est-pres-s').onclick = function(){ ir(1); }; $('est-pres-x').onclick = cerrar; $('est-pres-imp').onclick = function(){ window.print(); };
  var x0 = null; v.addEventListener('touchstart', function(e){ x0 = e.touches[0].clientX; }, { passive:true });
  v.addEventListener('touchend', function(e){ if(x0 == null) return; var dx = e.changedTouches[0].clientX - x0; if(Math.abs(dx) > 50) ir(dx < 0 ? 1 : -1); x0 = null; });
  ver(); v.focus();
  if(v.requestFullscreen) v.requestFullscreen().catch(function(){});
}

/* ── sus estilos ── */
function _estCss(){
  if($('est-css')) return;
  var st = document.createElement('style'); st.id = 'est-css';
  st.textContent =
    '.est-fil{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 12px}.est-fil select{width:auto;margin:0;padding:6px 10px}.est-fil .seg{margin:0}' +
    '.est-per{font-weight:600;color:var(--tinta);margin-left:auto}' +
    '.est-tabs{flex-wrap:wrap;max-width:100%}' +
    '.est-kpi{margin-bottom:14px}' +
    '.est-graf2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:14px;margin:0 0 14px}.est-graf2 .tarj{margin:0}.est-graf2 h3,.est-h3{margin:0 0 8px;font-size:14px;color:var(--tinta)}' +
    '.est-svg{width:100%;height:auto;display:block;overflow:visible}.est-g{stroke:var(--raya);stroke-width:1}.est-t{fill:var(--gris);font-size:10.5px;font-family:var(--f)}.est-v{fill:var(--texto);font-weight:600}' +
    '.est-meta{stroke:var(--mal);stroke-width:1.4;stroke-dasharray:5 4}.est-mt{fill:var(--mal);font-weight:600}' +
    '.est-ley{display:flex;flex-wrap:wrap;gap:12px;font-size:12px;color:var(--gris);margin-top:4px}.est-ley i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;vertical-align:-1px}' +
    '.est-hz{display:flex;flex-direction:column;gap:6px}.est-hz-f{display:grid;grid-template-columns:minmax(90px,38%) 1fr auto;gap:8px;align-items:center;font-size:12.5px}' +
    '.est-hz-n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--texto)}.est-hz-b{background:var(--fondo);border-radius:3px;height:12px;overflow:hidden}.est-hz-b i{display:block;height:100%;border-radius:3px}' +
    '.est-hz-f b{font-variant-numeric:tabular-nums;color:var(--tinta);min-width:3em;text-align:right}' +
    '.est-bird-n{fill:#fff;font-weight:700;font-size:13px;font-family:var(--f)}.est-bird-t{fill:var(--texto);font-size:12px}' +
    'table.est-t{width:100%;border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums}table.est-t th,table.est-t td{padding:6px 8px;border-bottom:1px solid var(--raya);text-align:left;vertical-align:top}' +
    'table.est-t th{background:var(--fondo);color:var(--tinta);font-weight:600;font-size:11.5px}table.est-t .num{text-align:right;white-space:nowrap}table.est-t tr.clic{cursor:pointer}table.est-t tr.clic:hover td{background:var(--azul-f)}' +
    '.est-anx table.est-t th,.est-anx table.est-t td{border:1px solid var(--raya)}.est-q{min-width:180px;position:sticky;left:0;background:var(--panel);z-index:1}th.est-q{background:var(--fondo)}.est-gh{text-align:center!important}' +
    'tr.est-grp td{background:var(--fondo);font-weight:700;color:var(--tinta)}tr.est-sub td{background:var(--azul-f);font-weight:600}tr.est-tot td{background:var(--tinta);color:#fff;font-weight:700}tr.est-tot td.est-q{background:var(--tinta)}' +
    '.est-nota{font-size:12px;color:var(--gris);margin:10px 0 0;line-height:1.5}.tarj>.est-nota{padding:0 16px 14px}.est-s{display:block;font-size:11px;color:var(--gris);font-weight:400}' +
    '.est-mal{color:var(--mal)!important;font-weight:700}.est-ok{color:var(--ok)}.est-nada{color:var(--gris);font-size:13px}' +
    '.est-celda{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;align-items:center;min-width:74px;padding:6px 8px;border-radius:8px;border:1px solid var(--raya)}' +
    '.est-celda b{font-size:13px;font-variant-numeric:tabular-nums}.est-celda small{font-size:10.5px}.est-celda:focus-visible{outline:2px solid var(--azul)}' +
    '.est-celda.ok{background:var(--ok-f);color:var(--ok)}.est-celda.azul{background:var(--azul-f);color:var(--azul)}.est-celda.ojo{background:var(--ojo-f);color:var(--ojo)}' +
    '.est-cg td{padding:4px}.est-decl{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px 12px;margin-bottom:12px}' +
    '.est-decl label{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--texto)}.est-decl input{margin:0}.est-decl small{color:var(--gris);font-size:11px;min-height:1em}' +
    '.est-obs td{max-width:320px}.est-objt td{white-space:normal}' +
    /* la presentación */
    '#est-pres-v{position:fixed;inset:0;z-index:9000;background:#0b1e29;color:#fff;display:flex;flex-direction:column;outline:none}' +
    '.est-pres-bar{display:flex;gap:8px;align-items:center;justify-content:flex-end;padding:10px 14px}.est-pres-bar span{margin-right:auto;color:#9fb3c0;font-size:13px}' +
    '.est-pres-in{flex:1;display:flex;align-items:center;justify-content:center;padding:0 56px 24px;min-height:0;overflow:auto}' +
    '.est-pres-ant,.est-pres-sig{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:64px;border:0;border-radius:10px;background:rgba(255,255,255,.08);color:#fff;font-size:30px;cursor:pointer}' +
    '.est-pres-ant{left:8px}.est-pres-sig{right:8px}.est-pres-todas{display:none}' +
    '.est-lam{background:var(--panel);color:var(--texto);border-radius:12px;width:min(1100px,100%);aspect-ratio:16/9;max-height:100%;padding:28px 34px;display:flex;flex-direction:column;gap:14px;overflow:hidden}' +
    '.est-lam header small{color:var(--gris);font-size:12px;letter-spacing:.04em;text-transform:uppercase}.est-lam h2{margin:2px 0 0;font-size:24px;color:var(--tinta)}' +
    '.est-lam-c{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center}.est-lam footer{font-size:11.5px;color:var(--gris)}.est-lam .est-svg{max-height:100%}' +
    '.est-lam-0{justify-content:center;background:var(--tinta);color:#fff;border-top:6px solid var(--casco)}.est-lam-0 h1{font-size:40px;margin:6px 0 10px}.est-lam-0 small{color:#9fb3c0;text-transform:uppercase;letter-spacing:.06em}.est-lam-0 p{margin:4px 0;font-size:17px}.est-lam-0 .est-s{color:#9fb3c0;font-size:13px}' +
    '.est-lam-bird{max-width:640px;margin:0 auto;width:100%}' +
    '@media (max-width:700px){.est-pres-in{padding:0 8px 12px}.est-lam{aspect-ratio:auto;padding:18px}.est-pres-ant,.est-pres-sig{display:none}.est-per{margin-left:0}}' +
    '@media print{body.est-presentando>*:not(#est-pres-v){display:none!important}#est-pres-v{position:static;background:#fff}.est-pres-bar,.est-pres-in,.est-pres-ant,.est-pres-sig{display:none!important}' +
    '.est-pres-todas{display:block!important}.est-lam{width:100%;aspect-ratio:auto;height:180mm;border-radius:0;break-after:page;page-break-after:always;box-shadow:none}@page{size:A4 landscape;margin:10mm}}';
  document.head.appendChild(st);
}
