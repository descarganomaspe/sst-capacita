/* portal/gestion-doc.js · ESTÁNDARES, PROCEDIMIENTOS, OTROS DOCUMENTOS DE LA GESTIÓN Y «SUBIR LO MÍO» (25/12/2026)
   Marcelo: «agrega el tema de estándares, procedimientos, y la opción de agregar o editar que tomarían en consideración para la empresa… jalar el
   Excel, PDF o Word y que lo lea OBRASST y lo adapte al formato que tiene o al de OBRASST, como desee el usuario, y antes de publicarlo que le dé una
   revisada, pero buena… vista normal… se agrega, se borra… Y todo conectado: si se actualiza ahí, también en los QR».

   · UN DOCUMENTO, UNA FILA. Los estándares, procedimientos y otros: sst_doc, hoja «gdoc» (nota: el JSON de gdoLimpio). El IPERC y los PETS se guardan
     donde siempre («iperc-lb», «pets-ob», portal/iperc-pets.js): lo leído entra a la misma matriz de la que salen el PDF, la app y las evaluaciones.
   · DOS FORMATOS, LOS MISMOS DATOS. «Mi formato» conserva los títulos, las columnas y el orden de la empresa; «Formato OBRASST» los acomoda en sus
     secciones. Se cambia de uno a otro cuando se quiera, sin perder nada.
   · PUBLICAR pone el PDF en la carpeta de la obra: la que abre el cartel QR, la app del trabajador y la matriz de documentos. Al publicar otra versión,
     la anterior sale de la carpeta y queda en el control de cambios.
   · Lo que la empresa considera en su gestión (y los documentos que agrega) va en sst_doc, hoja «gst-cfg». */
var GDO = { ed:null, cola:[], para:'', cfg:null, cfgFila:null, obra:null, filas:null, t:0, sub:{} };
var GDO_HOJA = 'gdoc', GDO_CFG = 'gst-cfg';
var GDO_ROL = [['elab', 'Elaborado por'], ['rev', 'Revisado por'], ['apr', 'Aprobado por']];
/* k · nombre · carpeta · su pestaña · su cartel QR · plantilla */
var GDO_T = [
  { k:'iperc', n:'IPERC de línea base', ic:'📙', c:'iperc', v:'iperc-lb', q:'iperc', ip:'ipl' },
  { k:'pets', n:'PETS', ic:'📘', c:'pets', v:'pets', q:'pets', ip:'pets', pl:['obj', 'alc', 'refs', 'defs', 'resp', 'pers', 'epp', 'eq', 'pel', 'pro', 'restr', 'regs'] },
  { k:'est', n:'Estándar', nn:'Estándares', ic:'📐', c:'estandares', v:'estandares', q:'estandares', pl:['obj', 'alc', 'refs', 'defs', 'resp', 'pro', 'epp', 'restr', 'regs'] },
  { k:'proc', n:'Procedimiento', nn:'Procedimientos', ic:'📋', c:'procedim', v:'procedim', q:'procedim', pl:['obj', 'alc', 'refs', 'defs', 'resp', 'epp', 'eq', 'pel', 'pro', 'restr', 'regs'] },
  { k:'politica', n:'Política', ic:'📜', c:'politicas', v:'politica', q:'politica' },
  { k:'risst', n:'RISST', ic:'📕', c:'risst', v:'risst', q:'risst' },
  { k:'plan', n:'Plan de emergencia', ic:'🚨', c:'plan-emergencia', v:'sig-otros', q:'emergencia' },
  { k:'anual', n:'Plan anual de SST', ic:'📗', c:'prog-anual', v:'sig-otros', q:'plan' }
];
/* lo que es un programa (con sus meses) va a «Programas del año» */
var GDO_PROG = [['sst', 'Programa anual de SST'], ['cap', 'Programa de capacitación'], ['insp', 'Programa de inspecciones'], ['sim', 'Programa de simulacros'], ['camp', 'Programa de campañas'], ['mon', 'Programa de monitoreo'], ['aud', 'Programa de auditorías']];
var GDO_SEC = [
  ['obj', 'Objetivo', /^(objetivos?|finalidad|proposito)( |$)/], ['alc', 'Alcance', /^(alcances?|ambito de aplicacion|campo de aplicacion)( |$)/],
  ['refs', 'Referencias legales y normas', /^(referencias?|base legal|marco legal|marco normativo|documentos? (de )?referencia|normativa|normas|requisitos legales)( |$)/],
  ['defs', 'Definiciones', /^(definicion(es)?|terminos|glosario|abreviaturas?|conceptos)( |$)/], ['resp', 'Responsabilidades', /^(responsab\w*|responsables?|funciones)( |$)/],
  ['pers', 'Personal', /^(personal|recursos humanos|requerimiento de personal)( |$)/],
  ['epp', 'Equipos de protección personal', /^(epp|equipos? (de )?proteccion|proteccion personal|elementos de proteccion)/],
  ['eq', 'Equipos, herramientas y materiales', /^(equipos?|herramientas?|materiales?|recursos|maquinaria)( |$)/],
  ['pel', 'Peligros, riesgos y controles', /^((identificacion de )?peligros?|riesgos?|analisis de riesgos?|evaluacion de riesgos?|medidas de control|controles)( |$)/],
  ['restr', 'Restricciones', /^(restriccion(es)?|prohibicion(es)?|esta prohibido)( |$)/],
  ['regs', 'Registros', /^(registros?|formatos?|documentos asociados|documentacion)( |$)/],
  ['pro', 'Desarrollo', /^(desarrollo|procedimientos?|descripcion|metodologia|estandar(es)?|requisitos|ejecucion|actividades|pasos|proceso|secuencia|condiciones generales|disposiciones)( |$)/],
  ['anx', 'Anexos', /^anexos?( |$)/]
];
/* las columnas del IPERC en el formato de OBRASST: dato · título · ancho */
var GDO_IPC = [['proc', 'Proceso', 140], ['act', 'Actividad', 130], ['tar', 'Tarea', 130], ['pue', 'Puesto', 100], ['rut', 'R / NR', 52], ['pel', 'Peligro', 170], ['rie', 'Riesgo', 150], ['con', 'Consecuencia', 140],
  ['i.a', 'A', 34], ['i.b', 'B', 34], ['i.c', 'C', 34], ['i.d', 'D', 34], ['i.s', 'S', 34], ['i.n', 'Nivel (A, M, B)', 60], ['i.niv', 'Nivel de riesgo', 92],
  ['eli', 'Eliminación', 130], ['sus', 'Sustitución', 130], ['ing', 'Controles de ingeniería', 170], ['adm', 'Controles administrativos', 200], ['epp', 'EPP', 150],
  ['r.a', 'A', 34], ['r.b', 'B', 34], ['r.c', 'C', 34], ['r.d', 'D', 34], ['r.s', 'S', 34], ['r.n', 'Nivel (A, M, B)', 60], ['r.niv', 'Riesgo que queda', 92], ['resp', 'Responsable', 110]];
var GDO_CAMPO = [['', 'Otro dato (se conserva)'], ['num', 'N.°'], ['proc', 'Proceso'], ['act', 'Actividad'], ['tar', 'Tarea'], ['pue', 'Puesto'], ['rut', 'Rutinaria o no'], ['pel', 'Peligro'], ['rie', 'Riesgo'], ['con', 'Consecuencia'], ['leg', 'Requisito legal'],
  ['i.a', 'Personas expuestas (A)'], ['i.b', 'Procedimientos (B)'], ['i.c', 'Capacitación (C)'], ['i.d', 'Exposición (D)'], ['i.ip', 'Probabilidad'], ['i.s', 'Severidad (S)'], ['i.nr', 'Probabilidad × severidad'], ['i.n', 'Nivel A, M o B'], ['i.niv', 'Nivel de riesgo'], ['i.sig', 'Significativo'],
  ['eli', 'Eliminación'], ['sus', 'Sustitución'], ['ing', 'Control de ingeniería'], ['adm', 'Control administrativo'], ['epp', 'EPP'], ['resp', 'Responsable'], ['plazo', 'Plazo'],
  ['r.a', 'Residual: A'], ['r.b', 'Residual: B'], ['r.c', 'Residual: C'], ['r.d', 'Residual: D'], ['r.ip', 'Residual: probabilidad'], ['r.s', 'Residual: severidad'], ['r.nr', 'Residual: P × S'], ['r.n', 'Residual: A, M o B'], ['r.niv', 'Residual: nivel'], ['r.sig', 'Residual: significativo']];

function gdoNrm(s){ return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function gdoId(){ return 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function gdoTipos(){ return GDO_T.concat(((GDO.cfg || {}).tipos || []).map(function(x){ return { k:x.k, n:x.n, ic:x.ic || '📄', c:x.k, v:'sig-otros', q:'g-' + x.k.slice(4), propio:1 }; })); }
function gdoTipo(k){ return gdoTipos().filter(function(t){ return t.k === k; })[0] || GDO_T[3]; }
function gdoSinNum(t){ return String(t || '').replace(/^\s*(\d{1,2}(\.\d{1,2}){0,3}|[ivxlc]{1,5}|[a-z])[.)\-–:]*\s+(?=\S)/i, function(m){ return /^\s*(\d|[ivxlc]+[.)]|[a-z][.)])/i.test(m) ? '' : m; }).replace(/[:.\s]+$/, '').trim(); }
function gdoSecDe(t){ var n = gdoNrm(gdoSinNum(t)); if(!n || n.length > 70) return null; for(var i = 0; i < GDO_SEC.length; i++) if(GDO_SEC[i][2].test(n)) return GDO_SEC[i]; return null; }

/* ══ 1 · LEER EL ARCHIVO ══ → [{k:'p', x, ti, li} | {k:'t', f:[[…]]}] y, del Excel, sus hojas */
function gdoLeer(file){
  var ext = ((/\.([a-z0-9]{2,5})$/i.exec(file.name || '') || [])[1] || '').toLowerCase();
  if(/^(jpe?g|png|webp|heic|heif|gif|bmp)$/.test(ext) || /^image\//.test(file.type || '')) return Promise.reject('foto');
  return file.arrayBuffer().then(function(ab){
    var u = new Uint8Array(ab);
    if(u[0] === 0x25 && u[1] === 0x50 && u[2] === 0x44 && u[3] === 0x46) return gdoPdfEls(ab);
    if(u[0] === 0xD0 && u[1] === 0xCF) return Promise.reject(/^doc/.test(ext) ? 'doc' : 'xls');
    if(!(u[0] === 0x50 && u[1] === 0x4B)){ var fl = _ipTextoFilas(_ipTexto(u), ext); return { tipo:'texto', els:gdoFilasEls(fl), hojas:[{ n:file.name, v:fl, h:fl }] }; }
    return _ipUnzip(u, /^(word\/(document|header\d*|footer\d*|styles)\.xml|xl\/workbook\.xml|xl\/sharedStrings\.xml|xl\/styles\.xml|xl\/_rels\/workbook\.xml\.rels|xl\/worksheets\/[^\/]+\.xml)$/).then(function(z){
      if(z['word/document.xml']) return gdoDocxEls(z);
      if(z['xl/workbook.xml']){ var H = gdoXlsxHojas(z), E = []; H.forEach(function(h){ if(H.length > 1 && h.v.length) E.push({ k:'p', x:h.n, ti:true }); E = E.concat(gdoFilasEls(h.v)); }); return { tipo:'excel', els:E, hojas:H }; }
      return Promise.reject('zip');
    });
  });
}
var GDO_NO = { foto:'Es una foto: no se puede leer su texto. Súbela tal cual.', xls:'Es un Excel antiguo (.xls): ábrelo y guárdalo como .xlsx, y vuelve a soltarlo.', doc:'Es un Word antiguo (.doc): ábrelo y guárdalo como .docx, y vuelve a soltarlo.',
  pdf_sin_texto:'Es un PDF escaneado: es una imagen y no trae texto que leer. Súbelo tal cual, o suelta el Word o el Excel del que salió.', pdf:'No se pudo abrir ese PDF: puede tener clave o estar dañado.', zip:'No es un Excel, un Word ni un PDF.', sin_unzip:'Este navegador no abre Excel ni Word: usa Chrome o Edge al día.', vacio:'El archivo no trae texto.' };
/* filas de celdas → párrafos (una sola celda con algo) y tablas (dos o más, seguidas) */
function gdoFilasEls(filas){
  var out = [], t = null, cierra = function(){ if(!t) return; var us = {}; t.forEach(function(f){ f.forEach(function(c, i){ if(c) us[i] = 1; }); }); var ix = Object.keys(us).map(Number).sort(function(a, b){ return a - b; });
    if(t.length === 1 && ix.length <= 2) out.push({ k:'p', x:t[0].filter(Boolean).join(' ') }); else out.push({ k:'t', f:t.map(function(f){ return ix.map(function(i){ return f[i] || ''; }); }) }); t = null; };
  (filas || []).forEach(function(f){
    var c = [].slice.call(f || []).map(function(x){ return ipArea(x, 4000); }), n = c.filter(Boolean).length;
    if(!n){ cierra(); return; }
    if(n === 1 && !(t && c.length > 2 && t[0].length > 2 && c[0] === '')){ var x = c.filter(Boolean)[0]; cierra(); out.push({ k:'p', x:x, ti:!!(f.titulo) || gdoEsTitulo(x), li:!!f.lista }); return; }
    (t = t || []).push(c);
  });
  cierra(); return out;
}
function gdoEsTitulo(x){
  x = String(x || '').trim(); if(x.length < 3 || x.length > 110 || /[?;,]$/.test(x)) return false;
  var s = gdoSinNum(x), ma = s.replace(/[^A-Za-zÁÉÍÓÚÑÜáéíóúñü]/g, ''); if(/:\s*\S/.test(s)) return false; var l = ma.replace(/[^A-Za-zÁÉÍÓÚÑÜáéíóúñü]/g, '');
  if(l.length >= 4 && l.replace(/[^A-ZÁÉÍÓÚÑÜ]/g, '').length / l.length >= 0.85) return true;
  return s.length <= 60 && !!gdoSecDe(x) && s.split(/\s+/).length <= 7 && !/\.$/.test(x);
}
/* ── Word: párrafos y tablas, con lo combinado en su sitio ── */
function gdoDocxEls(z){
  var W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', at = function(e, k){ return e ? (e.getAttributeNS(W, k) || e.getAttribute('w:' + k) || '') : ''; }, hij = function(e, k){ return [].filter.call(e.childNodes, function(c){ return c.localName === k; }); };
  var est = {}; try{ _ipTag(_ipXml(z['word/styles.xml'] || ''), 'style').forEach(function(s){ var n = _ipTag(s, 'name')[0]; est[at(s, 'styleId')] = gdoNrm(at(n, 'val')); }); }catch(_e){}
  var tx = function(el){ var t = ''; (function rec(x){ [].forEach.call(x.childNodes, function(c){ var n = c.localName; if(n === 't') t += c.textContent; else if(n === 'tab') t += ' '; else if(n === 'br' || n === 'cr') t += '\n'; else if(n === 'p' && t && !/\n$/.test(t)){ t += '\n'; rec(c); } else if(n !== 'del' && n !== 'instrText' && c.childNodes && c.childNodes.length) rec(c); }); })(el); return ipArea(t, 6000); };
  var out = [], num = 0;
  var tabla = function(tb){
    var F = [], arr = {};
    hij(tb, 'tr').forEach(function(tr){
      var f = [], c = 0;
      hij(tr, 'tc').forEach(function(tc){
        var pr = hij(tc, 'tcPr')[0], sp = pr ? parseInt(at(hij(pr, 'gridSpan')[0], 'val'), 10) || 1 : 1, vm = pr && hij(pr, 'vMerge')[0], t = tx(tc);
        if(vm && at(vm, 'val') !== 'restart') t = arr[c] || ''; else arr[c] = t;
        f[c] = t; for(var i = 1; i < sp; i++) f[c + i] = ''; c += sp;
      });
      F.push(f);
    });
    return F;
  };
  (function rec(n){ [].forEach.call(n.childNodes, function(ch){
    var k = ch.localName;
    if(k === 'p'){
      var x = tx(ch); if(!x) return;
      var pr = hij(ch, 'pPr')[0], e = pr ? est[at(hij(pr, 'pStyle')[0], 'val')] || gdoNrm(at(hij(pr, 'pStyle')[0], 'val')) : '', li = (pr && hij(pr, 'numPr').length > 0) || /^(list|lista)/.test(e);
      if(/^(toc|tdc|indice)/.test(e)) return;
      var rs = _ipTag(ch, 'r').filter(function(r){ return _ipTag(r, 't').length; }), neg = rs.length && rs.every(function(r){ var p = hij(r, 'rPr')[0], b = p && hij(p, 'b')[0]; return b && !/^(0|false)$/.test(at(b, 'val')); });
      var ti = /^(heading|titulo|title|encabezado de|ttulo)/.test(e) || gdoEsTitulo(x) || (neg && x.length <= 90 && !/[.;,]$/.test(x));
      out.push({ k:'p', x:x, ti:ti, li:!!li && !ti, nv:/heading [2-9]|titulo ?[2-9]|ttulo ?[2-9]/.test(e) ? 2 : 1 });
    }else if(k === 'tbl'){ var F = tabla(ch); if(F.length) out.push({ k:'t', f:F, w:1 }); }
    else if(k === 'sdt' || k === 'sdtContent' || k === 'customXml') rec(ch);
  }); })(_ipTag(_ipXml(z['word/document.xml']), 'body')[0] || { childNodes:[] });
  /* la cabecera de la hoja (código, versión) */
  var cab = Object.keys(z).filter(function(k){ return /^word\/header/.test(k); }).map(function(k){ try{ return _ipTag(_ipXml(z[k]), 'p').map(tx).join(' '); }catch(_x){ return ''; } }).join(' ');
  if(!out.length) return Promise.reject('vacio');
  return { tipo:'word', els:out, cab:cab, hojas:out.filter(function(e){ return e.k === 't'; }).map(function(e){ return { n:'', v:e.f, h:e.f }; }) };
}
/* ── Excel: cada hoja en filas; v = lo combinado hacia abajo repetido, h = también hacia el costado (para leer los títulos) ── */
function gdoXlsxHojas(z){
  var ss = z['xl/sharedStrings.xml'] ? _ipTag(_ipXml(z['xl/sharedStrings.xml']), 'si').map(function(si){ return _ipTag(si, 't').filter(function(t){ return !(t.parentNode && t.parentNode.localName === 'rPh'); }).map(function(t){ return t.textContent; }).join(''); }) : [];
  var rel = {}, nom = [], fec = {};
  try{ _ipTag(_ipXml(z['xl/_rels/workbook.xml.rels'] || ''), 'Relationship').forEach(function(r){ rel[r.getAttribute('Id')] = String(r.getAttribute('Target') || '').replace(/^\/?(xl\/)?/, 'xl/'); }); }catch(_r){}
  try{ var st = _ipXml(z['xl/styles.xml'] || ''), pro = {}; _ipTag(st, 'numFmt').forEach(function(n){ pro[n.getAttribute('numFmtId')] = n.getAttribute('formatCode') || ''; }); var xf = _ipTag(st, 'cellXfs')[0];
    if(xf) _ipTag(xf, 'xf').forEach(function(x, i){ var id = x.getAttribute('numFmtId'); if((id >= 14 && id <= 17) || id === '22' || /[dmy]{1,4}[\/\-. ][dmy]/i.test(String(pro[id] || '').replace(/"[^"]*"|\[[^\]]*\]/g, ''))) fec[i] = 1; }); }catch(_s){}
  _ipTag(_ipXml(z['xl/workbook.xml']), 'sheet').forEach(function(s){ var id = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'); if(rel[id] && z[rel[id]] && !/hidden/i.test(s.getAttribute('state') || '')) nom.push([s.getAttribute('name') || '', rel[id]]); });
  var col = function(r){ var m = /^([A-Z]+)(\d+)$/.exec(r), c = 0; if(!m) return null; for(var i = 0; i < m[1].length; i++) c = c * 26 + m[1].charCodeAt(i) - 64; return [c - 1, +m[2] - 1]; };
  return nom.map(function(N){
    var d = _ipXml(z[N[1]]), V = [];
    _ipTag(d, 'row').slice(0, 3000).forEach(function(row, ri){
      var r0 = (parseInt(row.getAttribute('r'), 10) || ri + 1) - 1, f = V[r0] = V[r0] || [], k = 0;
      _ipTag(row, 'c').forEach(function(c){
        var p = col(c.getAttribute('r') || ''), ci = p ? p[0] : k, t = c.getAttribute('t'), v = (_ipTag(c, 'v')[0] || {}).textContent || '', x = '';
        if(t === 's') x = ss[parseInt(v, 10)] || ''; else if(t === 'inlineStr') x = _ipTag(c, 't').map(function(y){ return y.textContent; }).join(''); else if(t === 'e') x = ''; else if(t === 'b') x = v === '1' ? 'Sí' : 'No'; else x = v;
        if(!t && v && fec[c.getAttribute('s')] && +v > 20000 && +v < 80000){ var q = new Date(Math.round((+v - 25569) * 864e5)); x = ('0' + q.getUTCDate()).slice(-2) + '/' + ('0' + (q.getUTCMonth() + 1)).slice(-2) + '/' + q.getUTCFullYear(); }
        else if((!t || t === 'n') && /^-?\d+\.\d{6,}$/.test(x)) x = String(Math.round(+x * 100) / 100);
        if(ci < 120) f[ci] = String(x).replace(/\r/g, '').trim(); k = ci + 1;
      });
    });
    for(var i = 0; i < V.length; i++){ V[i] = V[i] || []; for(var j = 0; j < V[i].length; j++) if(V[i][j] === undefined) V[i][j] = ''; }
    var H = V.map(function(f){ return f.slice(); });
    _ipTag(d, 'mergeCell').slice(0, 4000).forEach(function(m){
      var p = String(m.getAttribute('ref') || '').split(':'), a = col(p[0] || ''), b = col(p[1] || ''); if(!a || !b || !V[a[1]]) return; var x = V[a[1]][a[0]]; if(!x) return;
      for(var r = a[1]; r <= Math.min(b[1], V.length - 1); r++) for(var c = a[0]; c <= Math.min(b[0], 119); c++){ H[r][c] = x; if(c === a[0]) V[r][c] = x; }
    });
    while(V.length && !V[V.length - 1].some(Boolean)){ V.pop(); H.pop(); }
    return { n:N[0], v:V, h:H };
  }).filter(function(h){ return h.v.length; });
}
/* ── PDF con texto: los renglones de cada hoja, sin lo que se repite arriba y abajo, y sus tablas por la posición de las columnas ── */
function gdoPdfEls(ab){
  return pdfjsA().then(function(lib){ return lib.getDocument({ data:new Uint8Array(ab), isEvalSupported:false }).promise; }).then(function(doc){
    var n = Math.min(doc.numPages || 0, 60), pg = [], cad = Promise.resolve();
    for(var p = 1; p <= n; p++) (function(p){ cad = cad.then(function(){ return doc.getPage(p).then(function(g){ var vp = g.getViewport({ scale:1 }); return g.getTextContent().then(function(tc){ pg.push(_gdoPdfLineas(tc.items || [], vp)); }); }); }); })(p);
    return cad.then(function(){ try{ doc.destroy(); }catch(_d){} return _gdoPdfArma(pg); });
  }, function(){ return Promise.reject('pdf'); });
}
function _gdoPdfLineas(items, vp){
  var t = vp.transform, I = items.filter(function(i){ return i && String(i.str || '').trim(); }).map(function(i){ var m = i.transform, x = t[0] * m[4] + t[2] * m[5] + t[4], y = t[1] * m[4] + t[3] * m[5] + t[5]; return { s:String(i.str), x:x, y:y, w:i.width || 0, h:Math.hypot(m[2], m[3]) || 10 }; });
  I.sort(function(a, b){ return Math.abs(a.y - b.y) > 1 ? a.y - b.y : a.x - b.x; });
  var L = [];
  I.forEach(function(i){ var l = L[L.length - 1]; if(l && Math.abs(l.y - i.y) <= Math.max(2, Math.min(l.h, i.h) * 0.45)) l.i.push(i); else L.push({ y:i.y, h:i.h, i:[i] }); });
  L.forEach(function(l){ l.i.sort(function(a, b){ return a.x - b.x; }); l.h = Math.max.apply(null, l.i.map(function(i){ return i.h; }));
    var c = [], fin = -99; l.i.forEach(function(i){ var g = i.x - fin; if(c.length && g <= Math.max(5, i.h * 0.9)) { var u = c[c.length - 1]; u.s += (g > i.h * 0.12 && !/\s$/.test(u.s) && !/^\s/.test(i.s) ? ' ' : '') + i.s; u.b = i.x + i.w; } else c.push({ s:i.s, a:i.x, b:i.x + i.w }); fin = i.x + i.w; }); l.c = c; l.x = c.map(function(q){ return q.s.trim(); }).join(' '); });
  return { L:L, W:vp.width, H:vp.height };
}
function _gdoPdfArma(pg){
  var tot = 0, rep = {}, llave = function(l){ return gdoNrm(l.x).replace(/\d+/g, '#'); };
  pg.forEach(function(p){ var ya = {}; p.L.forEach(function(l){ tot += l.x.length; var k = llave(l); if(!ya[k] && (l.y < p.H * 0.18 || l.y > p.H * 0.9)){ ya[k] = 1; rep[k] = (rep[k] || 0) + 1; } }); });
  if(tot < 40) return Promise.reject('pdf_sin_texto');
  var cab = pg[0] ? pg[0].L.filter(function(l){ return l.y < pg[0].H * 0.2; }).map(function(l){ return l.x; }).join(' ') : '', corta = Math.max(2, Math.ceil(pg.length * 0.5)), els = [], hojas = [], hs = [], todo = [];
  pg.forEach(function(p){ p.L = p.L.filter(function(l){ return !(pg.length > 1 && rep[llave(l)] >= corta) && !/^(pag(ina)?\.? ?)?\d+( ?(de|\/) ?\d+)?$/i.test(gdoNrm(l.x)); }); p.L.forEach(function(l){ hs.push(l.h); }); });
  hs.sort(function(a, b){ return a - b; }); var med = hs[Math.floor(hs.length / 2)] || 10;
  pg.forEach(function(p){
    var i = 0;
    while(i < p.L.length){
      /* una tabla: tres renglones seguidos o más partidos en columnas */
      var j = i, con = 0; while(j < p.L.length && (p.L[j].c.length > 1 || (con > 1 && j + 1 < p.L.length && p.L[j + 1].c.length > 1 && p.L[j].b !== 0))){ if(p.L[j].c.length > 1) con++; j++; }
      if(con >= 3){ var F = _gdoPdfTabla(p.L.slice(i, j)); if(F){ els.push({ k:'t', f:F }); todo = todo.concat(F); i = j; continue; } }
      var l = p.L[i], u = els[els.length - 1], x = l.x.replace(/\s+/g, ' ').trim(), ti = gdoEsTitulo(x) || (l.h > med * 1.2 && x.length < 90), vi = /^[-•·▪●➢►✓]\s*/.test(x);
      if(!ti && !vi && u && u.k === 'p' && !u.ti && !/^\(?(\d{1,2}|[a-z])[.)]/i.test(x) && (/^[a-záéíóúñ(,]/.test(x) || !/[.:;!?]$/.test(u.x)) && u.x.length > 30) u.x += ' ' + x;
      else els.push({ k:'p', x:vi ? x.replace(/^[-•·▪●➢►✓]\s*/, '') : x, ti:ti, li:vi });
      i++;
    }
  });
  hojas = els.filter(function(e){ return e.k === 't'; }).map(function(e){ return { n:'', v:e.f, h:e.f }; });
  /* la misma tabla que sigue en la hoja siguiente: se junta si tiene las mismas columnas */
  var jun = []; hojas.forEach(function(h){ var u = jun[jun.length - 1]; if(u && u.v[0].length === h.v[0].length) { var c0 = u.v[0].map(gdoNrm).join('|'); u.v = u.v.concat(h.v.filter(function(f, i){ return !(i < 3 && f.map(gdoNrm).join('|') === c0); })); u.h = u.v; } else jun.push({ n:'', v:h.v.slice(), h:h.v }); });
  return { tipo:'pdf', els:els, cab:cab, hojas:jun };
}
function _gdoPdfTabla(L){
  var a = Math.min.apply(null, L.map(function(l){ return l.c[0].a; })), b = Math.max.apply(null, L.map(function(l){ return l.c[l.c.length - 1].b; })), n = Math.ceil(b - a) + 2, cu = new Array(n).fill(0), ll = L.filter(function(l){ return l.c.length > 1; });
  ll.forEach(function(l){ l.c.forEach(function(c){ for(var x = Math.max(0, Math.floor(c.a - a)); x < Math.min(n, Math.ceil(c.b - a)); x++) cu[x]++; }); });
  var R = [], en = -1, um = ll.length > 12 ? Math.floor(ll.length * 0.04) : 0; for(var x = 0; x <= n; x++){ if(x < n && cu[x] > um){ if(en < 0) en = x; } else if(en >= 0){ R.push([a + en, a + x]); en = -1; } }
  /* rendijas de menos de 3 puntos no separan columnas */
  R = R.reduce(function(o, r){ var u = o[o.length - 1]; if(u && r[0] - u[1] < 3) u[1] = r[1]; else o.push(r); return o; }, []);
  if(R.length < 2 || R.length > 45) return null;
  var F = [], ant = null, dif = []; L.forEach(function(l, i){ if(i) dif.push(l.y - L[i - 1].y); }); var mn = dif.slice().sort(function(p, q){ return p - q; })[Math.floor(dif.length * 0.3)] || 10;
  L.forEach(function(l, i){
    var f = R.map(function(){ return ''; });
    l.c.forEach(function(c){ var m = (c.a + c.b) / 2, k = 0, d = 1e9; R.forEach(function(r, q){ var e = m < r[0] ? r[0] - m : (m > r[1] ? m - r[1] : 0); if(e < d){ d = e; k = q; } }); f[k] = (f[k] ? f[k] + ' ' : '') + c.s.trim(); });
    var g = i ? l.y - L[i - 1].y : 99;
    /* renglón que sigue de la celda de arriba: va pegado y no empieza fila */
    if(ant && g < mn * 1.45 && !f[0] && f.filter(Boolean).length < ant.filter(Boolean).length + 1) f.forEach(function(t, k){ if(t) ant[k] = ant[k] ? ant[k] + ' ' + t : t; });
    else { F.push(f); ant = f; }
  });
  return F.length > 1 ? F : null;
}

/* ══ 2 · QUÉ ES, SU CÓDIGO, SU VERSIÓN Y SU FECHA ══ */
function gdoAdivina(R, nombre){
  var t = gdoNrm(nombre) + ' ' + R.els.slice(0, 14).map(function(e){ return gdoNrm(e.k === 'p' ? e.x : e.f.slice(0, 3).map(function(f){ return f.join(' '); }).join(' ')); }).join(' '), nm = gdoNrm(nombre), mes = 0;
  (R.hojas || []).forEach(function(h){ h.h.slice(0, 25).forEach(function(f){ var s = {}; f.forEach(function(c){ var m = /^(ene|feb|mar|abr|may|jun|jul|ago|set|sep|oct|nov|dic)[a-z.]*$/.exec(gdoNrm(c)); if(m) s[m[1]] = 1; }); mes = Math.max(mes, Object.keys(s).length); }); });
  if(mes >= 6 || /program/.test(nm)){ var p = /capacita|entrena/.test(t) ? 'cap' : /inspec/.test(t) ? 'insp' : /simulacr/.test(t) ? 'sim' : /campan/.test(t) ? 'camp' : /monitoreo/.test(t) ? 'mon' : /auditor/.test(t) ? 'aud' : 'sst'; if(mes >= 6) return 'prog:' + p; }
  if(gdoIpCabeza(R)) return 'iperc';
  var ord = [[/reglamento interno|\brisst\b/, 'risst'], [/\bpets?\b|procedimiento escrito de trabajo/, 'pets'], [/^politica|\bpolitica (de|del|integrada|sst|contra)/, 'politica'], [/plan .{0,30}(emergencia|contingencia)|respuesta ante emergencia/, 'plan'], [/plan (y programa )?anual/, 'anual'], [/\bestandar/, 'est'], [/procedimiento|instructivo/, 'proc']];
  for(var v = 0; v < 2; v++){ var q = v ? t : nm; for(var i = 0; i < ord.length; i++) if(ord[i][0].test(q)) return ord[i][1]; }
  return 'proc';
}
function gdoMeta(R, nombre){
  var nm = typeof fpLeerNombre === 'function' ? fpLeerNombre(nombre) : { c:'', n:String(nombre || '').replace(/\.[a-z0-9]+$/i, ''), v:'' }, tx = [R.cab || ''].concat(R.els.slice(0, 12).map(function(e){ return e.k === 'p' ? e.x : e.f.slice(0, 8).map(function(f){ return f.join(' '); }).join(' '); })).join(' ').replace(/\s+/g, ' ').slice(0, 3000), m;
  var o = { cod:nm.c || '', ver:'', fecha:'' };
  if(!o.cod && (m = /c[oó]digo\s*[:.]?\s*([A-Z0-9][A-Z0-9.\-\/]{3,30})/i.exec(tx)) && /\d/.test(m[1])) o.cod = m[1].toUpperCase();
  if(!o.cod && (m = /\b([A-Z]{2,8}(?:-[A-Z0-9]{1,10}){1,5}-?\d{1,4})\b/.exec(tx))) o.cod = m[1];
  if((m = /(?:versi[oó]n|revisi[oó]n|\brev\.?|\bver\.?)\s*(?:n[°º.o]*)?\s*[:.]?\s*0*(\d{1,2})\b/i.exec(tx)) && +m[1] > 0) o.ver = ipVer(m[1]); else if(nm.v) o.ver = ipVer(nm.v);
  if((m = /(?:fecha[^0-9]{0,30})(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/i.exec(tx))){ var y = +m[3]; if(y < 100) y += 2000; if(+m[2] <= 12 && +m[1] <= 31 && y > 1999 && y < 2100) o.fecha = y + '-' + ('0' + +m[2]).slice(-2) + '-' + ('0' + +m[1]).slice(-2); }
  o.tit = String(nm.n || '').replace(/\s*\(\d+\)$/, '').trim();
  return o;
}

/* TODO EN MAYÚSCULAS → como se escribe (con las siglas en su sitio) */
function gdoFrase(t){ t = String(t || '').trim(); var l = t.replace(/[^A-Za-zÁÉÍÓÚÑÜáéíóúñü]/g, ''); if(!l || l.replace(/[^A-ZÁÉÍÓÚÑÜ]/g, '').length / l.length < 0.8) return t;
  t = t.toLowerCase().replace(/\b(sst|ssoma|epps?|pets|petar|iperc|ats|sig|risst|msds|iso|gerencia|loto|sctr|emo|cso)\b/g, function(m){ return m === 'gerencia' ? m : m.toUpperCase(); }); return t.charAt(0).toUpperCase() + t.slice(1); }
/* los títulos sueltos del comienzo, antes de la primera sección, son el nombre del documento */
function gdoTituloDe(B){
  var i = 0, t = []; while(i < B.length && i < 4 && gdoBlqVacio(B[i]) && !/^\s*\d/.test(B[i].hp) && !(gdoSecDe(B[i].hp) && B[i].hp.split(/\s+/).length < 3)) t.push(B[i++].hp);
  var x = t.join(' ').replace(/\s+/g, ' ').trim(); if(!t.length || i >= B.length || x.length < 6 || x.length > 200) return ''; B.splice(0, i); B.forEach(function(b, k){ b.o = k; });
  return gdoFrase(x.replace(/^\s*((procedimiento escrito de trabajo seguro|pets)( *\(?pets\)?)?|est[aá]ndar( de seguridad)?( (de|para))?)\s*[:\-–]?\s*(?=\S{4})/i, '')).replace(/^./, function(c){ return c.toUpperCase(); }).slice(0, 140);
}
/* ══ 3 · LAS SECCIONES DE UN DOCUMENTO ══ */
function gdoBloques(R, tit){
  var B = [], b = null, nv = function(h){ b = { id:gdoId() + B.length, hp:h || '', ho:'', s:'', o:B.length, p:[] }; B.push(b); return b; }, admin = /^(codigo|version|revision|fecha|pagina|paginas|elaborado|revisado|aprobado|logo)/, T = gdoNrm(tit);
  R.els.forEach(function(e, i){
    if(e.k === 't'){
      var F = e.f.filter(function(f){ return f.some(Boolean); }); if(!F.length) return;
      var pl = F.map(function(f){ return f.join(' '); }).join(' ');
      /* el cuadro de la cabecera (logo, código, versión) no es contenido: esos datos ya van arriba */
      if(i < 4 && F.length <= 7 && pl.length < 420 && /c[oó]digo|versi[oó]n|revisi[oó]n|p[aá]gina/i.test(pl) && !gdoSecDe(F[0][0])) return;
      /* las firmas del final las pone el documento nuevo */
      if(i > R.els.length - 5 && F.length <= 6 && /elaborad/i.test(pl) && /aprobad/i.test(pl)) return;
      if(!b) nv(''); b.p.push({ t:'t', v:F.map(function(f){ return f.map(function(x){ return ipArea(x, 1500); }); }) }); return;
    }
    var x = String(e.x || '').trim(); if(!x) return;
    if(i < 8 && (admin.test(gdoNrm(x)) && x.length < 60 || (T && gdoNrm(x) === T))) return;
    if(/^(indice|contenido|tabla de contenidos?)$/.test(gdoNrm(x)) || /\.{5,}\s*\d+$/.test(x)) return;
    if(e.ti){ nv(x.replace(/\s*\n\s*/g, ' ')); return; }
    if(!b) nv(''); var u = b.p[b.p.length - 1]; if(!u || u.t !== 'x') b.p.push(u = { t:'x', v:'' }); u.v += (u.v ? '\n' : '') + (e.li ? '- ' : '') + x;
  });
  /* dos títulos seguidos sin texto entre medio: se quedan (capítulo y su primer punto) */
  return B.filter(function(q){ return q.hp || q.p.length; }).slice(0, 150);
}
/* a las secciones de OBRASST: cada una a su sitio; las que no son de la lista se quedan debajo de la que venía antes */
function gdoAcomoda(B, T){
  var ant = '', ya = {}, pl = T.pl || [];
  B.slice().sort(function(a, b){ return a.o - b.o; }).forEach(function(b){ var S = b.sf ? null : gdoSecDe(b.hp), k = S && (pl.indexOf(S[0]) > -1 || S[0] === 'anx') ? S[0] : '';
    /* dentro del desarrollo, un título como «Equipos» a mitad de los pasos sigue siendo parte del desarrollo */
    if(k && ya[k]) k = ''; if(k){ ya[k] = 1; ant = k; b.s = k; b.ho = b.hoe || gdoSecN(k, T); } else { b.s = ''; b.ho = b.hoe || gdoFrase(gdoSinNum(b.hp)); } b._z = ant || (pl[0] === 'obj' ? '0' : ''); });
  pl.forEach(function(k){ if(!ya[k]) B.push({ id:gdoId() + k, hp:gdoSecN(k, T), ho:gdoSecN(k, T), s:k, o:9000 + pl.indexOf(k), ad:1, p:[{ t:'x', v:'' }], _z:k }); });
  var pos = function(b){ return b._z === '0' ? -1 : (b._z === 'anx' ? 99 : pl.indexOf(b._z)); };
  B.sort(function(a, b){ return pos(a) - pos(b) || (b.s ? 1 : 0) - (a.s ? 1 : 0) || a.o - b.o; }); B.forEach(function(b){ delete b._z; }); return B;
}
function gdoSecN(k, T){ if(k === 'pro') return T.k === 'est' ? 'Requisitos del estándar' : 'Procedimiento'; return (GDO_SEC.filter(function(s){ return s[0] === k; })[0] || ['', k])[1]; }
function gdoBlqVacio(b){ return !(b.p || []).some(function(q){ return q.t === 't' ? (q.v || []).some(function(f){ return f.some(Boolean); }) : String(q.v || '').trim(); }); }
function gdoLineas(bs){ var L = []; bs.forEach(function(b){ if(!b.s && b.hp) L.push(gdoSinNum(b.ho || b.hp)); b.p.forEach(function(q){ if(q.t === 't') q.v.forEach(function(f, i){ if(i || !/^(n|n o|item|nro|descripcion|epp|equipo|paso)/.test(gdoNrm(f[0]))) L.push(f.filter(Boolean).join(': ')); }); else String(q.v).split('\n').forEach(function(l){ l = l.replace(/^\s*([-•·▪●*]|\d{1,3}(\.\d{1,3})*[.)-])\s*/, '').trim(); if(l) L.push(l); }); }); }); return L; }
/* de las secciones a los datos del PETS (los pasos, el EPP, los peligros): con eso se arman su evaluación y lo que ve la app */
function gdoAPets(d){
  var B = JSON.parse(JSON.stringify(d.pro.blq)), T = gdoTipo('pets'), G = {}, z = '';
  gdoAcomoda(B, T).forEach(function(b){ if(b.s) z = b.s; if(!z) return; (G[z] = G[z] || []).push(b); });
  var L = function(k){ return gdoLineas(G[k] || []); }, tx = function(k){ return L(k).join('\n'); }, tab = function(k){ var r = null; (G[k] || []).forEach(function(b){ b.p.forEach(function(q){ if(!r && q.t === 't' && q.v.length > 1 && q.v[0].length > 1) r = q.v; }); }); return r; };
  var par = function(k, a, b){ var t = tab(k); if(t) return t.slice(1).map(function(f){ var o = {}; o[a] = f[0]; o[b] = f.slice(1).filter(Boolean).join(' '); return o; }); return L(k).map(function(l){ var m = /^([^:]{2,80}):\s*(.+)$/.exec(l), o = {}; o[a] = m ? m[1] : l.slice(0, 80); o[b] = m ? m[2] : ''; return o; }); };
  d.obj = tx('obj'); d.alc = tx('alc'); d.refs = L('refs'); d.defs = par('defs', 't', 'd'); d.resp = par('resp', 'q', 'd'); d.epp = L('epp'); d.restr = L('restr'); d.regs = L('regs');
  d.pers = (tab('pers') || []).length ? tab('pers').slice(1).map(function(f){ var n = f.filter(function(x){ return /^\d{1,3}$/.test(x); })[0]; return { c:f.filter(function(x){ return x && !/^\d+$/.test(x); })[0] || '', n:n || 0, req:f.filter(function(x){ return x && !/^\d+$/.test(x); }).slice(1).join(' ') }; }) : L('pers').map(function(l){ return { c:l }; });
  d.eq = []; d.her = []; d.mat = []; var ce = 'eq'; (G.eq || []).forEach(function(b){ var n = gdoNrm(b.hp); if(/^herramienta/.test(n)) ce = 'her'; else if(/^material/.test(n)) ce = 'mat'; else if(/^equipo/.test(n)) ce = 'eq'; gdoLineas([Object.assign({}, b, { s:'x' })]).forEach(function(l){ var m = /^(equipos|herramientas|materiales)\s*:?\s*(.*)$/i.exec(l); if(m){ ce = { e:'eq', h:'her', m:'mat' }[m[1].charAt(0).toLowerCase()]; l = m[2]; } if(l) (l.length < 160 && l.split(',').every(function(x){ return x.trim().length < 40; }) ? l.split(',') : [l]).forEach(function(x){ x = x.trim().replace(/\.$/, ''); if(x) d[ce].push(x); }); }); });
  var tp = tab('pel'); d.pel = tp ? tp.slice(1).map(function(f){ var g = /^(n|item|nro)/.test(gdoNrm(tp[0][0])) ? f.slice(1) : f; return { p:g[0], r:g[1], c:g.slice(2).filter(Boolean).join(' ') }; }) : L('pel').map(function(l){ return { p:l }; });
  var tr = tab('pro'); if(tr){ var c = tr[0].map(gdoNrm), iT = -1, iR = -1, iC = -1; c.forEach(function(x, i){ if(iR < 0 && /riesgo|peligro/.test(x)) iR = i; else if(iC < 0 && /control|medida|prevent/.test(x)) iC = i; else if(iT < 0 && /paso|actividad|etapa|descripcion|secuencia|que se hace|tarea|procedimiento/.test(x) && !/^(n|nro|paso n|item)$/.test(x) && tr.slice(1).some(function(f){ return String(f[i] || '').length > 5; })) iT = i; });
    if(iT < 0) iT = tr[0].length > 1 && tr.slice(1).every(function(f){ return /^\d*\.?$/.test(f[0] || ''); }) ? 1 : 0; d.pasos = tr.slice(1).map(function(f){ return { t:f[iT], rie:iR > -1 ? f[iR] : '', ctl:iC > -1 ? f[iC] : '' }; }); }
  else d.pasos = L('pro').map(function(l){ return { t:l }; });
  return d;
}
/* y de los datos del PETS a secciones, para verlo y editarlo entero */
function gdoDePets(d){
  var T = gdoTipo('pets'), li = function(a){ return [{ t:'x', v:(a || []).map(function(x){ return '- ' + x; }).join('\n') }]; }, tb = function(c, f){ return f.length ? [{ t:'t', v:[c].concat(f) }] : [{ t:'x', v:'' }]; };
  var P = { obj:[{ t:'x', v:d.obj || '' }], alc:[{ t:'x', v:d.alc || '' }], refs:li(d.refs), defs:tb(['Término', 'Qué es'], (d.defs || []).map(function(x){ return [x.t, x.d]; })), resp:tb(['Quién', 'Su responsabilidad'], (d.resp || []).map(function(x){ return [x.q, x.d]; })),
    pers:tb(['Cargo', 'Cantidad', 'Requisitos'], (d.pers || []).map(function(x){ return [x.c, x.n ? String(x.n) : '', x.req || '']; })), epp:li(d.epp),
    eq:[{ t:'x', v:[['Equipos', d.eq], ['Herramientas', d.her], ['Materiales', d.mat]].filter(function(q){ return (q[1] || []).length; }).map(function(q){ return q[0] + ':\n' + q[1].map(function(x){ return '- ' + x; }).join('\n'); }).join('\n') }],
    pel:tb(['Peligro', 'Riesgo', 'Medidas de control'], (d.pel || []).map(function(x){ return [x.p, x.r, x.c]; })), pro:tb(['Qué se hace', 'Riesgos', 'Cómo se controla'], (d.pasos || []).map(function(x){ return [x.t, x.rie, x.ctl]; })), restr:li(d.restr), regs:li(d.regs) };
  return T.pl.map(function(k, i){ return { id:gdoId() + k, hp:gdoSecN(k, T), ho:gdoSecN(k, T), s:k, o:i, p:P[k] }; });
}

/* ══ 4 · LA MATRIZ IPERC: encontrar sus títulos y saber qué es cada columna ══ */
var GDO_IPR = [['num', /^(n|no|nro|item|n o|numero|num)$/], ['proc', /^(macro)?proceso|^etapa|^fase|^subproceso/], ['tar', /^tareas?( |$)|^subactividad/], ['act', /^actividad(es)?( |$)/], ['pue', /^(puesto|cargo|ocupacion)/], ['rut', /rutinari|^(r|nr|r nr)$|^tipo de actividad/],
  ['leg', /requisito(s)? legal|base legal|marco legal|^normativ/], ['sig', /significativ/], ['niv', /^(nivel|grado|clasificacion|valoracion|interpretacion|categoria)( de(l)?)?( riesgo)?|^nr$|nivel de riesgo/], ['nr', /^(p|ip|prob\w*) ?x? ?(is|s|sev\w*|c)$|probabilidad x|^puntaje|^riesgo ?(p x|px)|^valor( del)? riesgo|^magnitud/],
  ['a', /personas expuestas|n(o|umero)? de personas|^a$|^pe$|^ipe$/], ['b', /procedimientos? existentes?|indice de procedimiento|^b$|^ip$|^ipr$/], ['c', /^(indice de )?capacitacion|^c$|^ic$/], ['d', /exposicion al riesgo|indice de exposicion|^d$|^ie$|^ier$/], ['ip', /probabilidad|^p$/], ['s', /severidad|^s$|^is$|^gravedad/],
  ['con', /^(consecuencia|dano|danos|efecto|lesion)/], ['pel', /peligro|^fuente|agente|^factor/], ['eli', /^eliminacion|^eliminar/], ['sus', /^sustitu/], ['ing', /ingenier/], ['adm', /administrativ|senaliz|advertencia/], ['epp', /^epps?$|equipos? de proteccion|proteccion personal/],
  ['rie', /^riesgos?( asociad\w*| de seguridad)?$|evento peligroso|^descripcion del riesgo|^suceso/], ['adm', /^(medidas?|controles?|control(es)? (existentes?|actual(es)?|propuest\w*|a implementar))( |$)/], ['resp', /^responsable/], ['plazo', /^(plazo|fecha)/]];
function gdoIpCabeza(R){
  var mejor = null;
  (R.hojas || []).forEach(function(h, hi){
    for(var i = 0; i < Math.min(h.h.length, 60); i++) for(var n = 1; n <= 3 && i + n <= h.h.length; n++){
      var C = gdoIpCols(h.h.slice(i, i + n)); if(!C) continue; var k = {}, p = 0; C.forEach(function(c){ if(c.f && !k[c.f]){ k[c.f] = 1; p++; } });
      if(!k.pel || (!k.rie && !k.con) || p < 4) continue; if(!mejor || p > mejor.p) mejor = { p:p, h:hi, i:i, n:n, cols:C };
    }
  });
  return mejor;
}
function gdoIpCols(F){
  var nc = Math.max.apply(null, F.map(function(f){ return f.length; })), us = {}, out = [], largo = 0;
  for(var j = 0; j < nc; j++){
    var pz = []; F.forEach(function(f){ var x = String(f[j] || '').replace(/\s+/g, ' ').trim(); if(x && pz[pz.length - 1] !== x) pz.push(x); });
    var t = pz[pz.length - 1] || '', arr = gdoNrm(pz.join(' ')), n = gdoNrm(t), k = ''; if(t.length > 90) largo++;
    if(t) for(var q = 0; q < GDO_IPR.length && !k; q++) if(GDO_IPR[q][1].test(n)) k = GDO_IPR[q][0];
    /* «Índice de probabilidad (A+B+C+D)» no es A; «Riesgo residual» es el nivel que queda */
    if(k === 'rie' && us.rie) k = ''; if(/residual/.test(n) && /^(rie|)$/.test(k)) k = 'niv';
    if(k){ var ev = /^(a|b|c|d|ip|s|nr|niv|sig)$/.test(k); if(ev){ var res = /residual|controlad|final|despues/.test(arr); k = ((res || us['i.' + k]) ? 'r.' : 'i.') + k; } if(us[k]) k = ''; else us[k] = 1; }
    out.push({ n:pz.length > 1 && t.length < 4 ? t : t, g:pz.length > 1 ? pz[0] : '', f:k, j:j });
  }
  return largo > 1 ? null : out;
}
function gdoIpDe(R, M){
  var h = R.hojas[M.h], cols = M.cols, V = h.v, H = h.h, d = { filas:[], pro:null, met:'rm050' }, uso = cols.map(function(){ return 0; }), filas = [], banda = '', ult = {}, vac = 0, fin = /^(elaborado|revisado|aprobado|leyenda|criterios?( de| $)|nota|observaciones|firma|matriz de evaluacion|estimacion|indice de|tabla )/;
  for(var r = M.i + M.n; r < V.length; r++){
    var f = cols.map(function(c){ return String(V[r][c.j] || '').trim(); }), n = f.filter(Boolean).length; if(!n){ if(++vac > 6) break; continue; } vac = 0;
    var uno = f.filter(Boolean)[0]; if(fin.test(gdoNrm(uno)) && filas.length) break;
    /* los títulos repetidos en otra hoja, o la fila de las letras */
    if(cols.filter(function(c, i){ return f[i] && gdoNrm(f[i]) === gdoNrm(c.n); }).length >= Math.min(4, n)) continue;
    var hz = H[r] || [], distintos = {}; cols.forEach(function(c){ if(hz[c.j]) distintos[hz[c.j]] = 1; });
    if((n === 1 || Object.keys(distintos).length === 1) && uno.length < 140 && !/^\d+$/.test(uno)){ banda = gdoSinNum(uno); ult = {}; continue; }
    filas.push({ f:f, b:banda }); f.forEach(function(x, i){ if(x) uso[i]++; }); if(filas.length >= IPL_TOPE) break;
  }
  if(!filas.length) return null;
  /* las columnas sin título y sin datos no pasan */
  var ok = cols.map(function(c, i){ return !!(c.n || uso[i]); }), C = cols.filter(function(c, i){ return ok[i]; }), F = filas.map(function(q){ return { b:q.b, f:q.f.filter(function(x, i){ return ok[i]; }) }; }), ix = {}; C.forEach(function(c, i){ if(c.f) ix[c.f] = i; });
  var nv = ix['i.niv']; if(ix['i.a'] == null && nv != null && F.every(function(q){ return !q.f[nv] || /^(a|m|b|alto|medio|bajo)$/.test(gdoNrm(q.f[nv])); }) && F.some(function(q){ return q.f[nv]; })) d.met = 'ds024';
  if(F.some(function(q){ return q.b; }) && ix.proc == null){ C.unshift({ n:'Proceso', f:'proc' }); F.forEach(function(q){ q.f.unshift(q.b); }); ix = {}; C.forEach(function(c, i){ if(c.f) ix[c.f] = i; }); }
  d.pro = { cols:C.map(function(c){ var n = c.n; if(/^r\./.test(c.f) && C.some(function(z){ return z !== c && z.n === n; })) n = n + ' (residual)'; return { n:n || '—', f:c.f }; }) };
  /* la probabilidad como la suma A + B + C + D (4 a 12), si su matriz la lleva así: el riesgo que queda suele venir solo con ella */
  d.suma = ix['i.a'] != null || C.some(function(c){ return /\.ip$/.test(c.f) && /indice de probabilidad|a b c d/.test(gdoNrm(c.n)); });
  F.forEach(function(q){
    /* lo que se escribió una vez para varias filas (proceso, actividad, tarea) se repite */
    ['proc', 'act', 'tar', 'pue'].forEach(function(k, z){ var i = ix[k]; if(i == null) return; if(q.f[i]){ if(ult[k] !== q.f[i]) ['proc', 'act', 'tar', 'pue'].slice(z + 1).forEach(function(w){ delete ult[w]; }); ult[k] = q.f[i]; } else if(ult[k] && (q.f[ix.pel] || q.f[ix.rie])) q.f[i] = ult[k]; });
    if(q.f[ix.pel] || q.f[ix.rie] || q.f[ix.con]){ var o = { id:ipId(), ini:{}, res:{}, ctl:{}, x:q.f }; C.forEach(function(c, i){ if(c.f) gdoIpPon(d, o, c.f, q.f[i], i); }); d.filas.push(o); }
  });
  d.total = F.length; return d.filas.length ? d : null;
}
function gdoNivK(v){ v = gdoNrm(v); return /^(a|alto)$/.test(v) ? 'A' : (/^(m|medio)$/.test(v) ? 'M' : (/^(b|bajo)$/.test(v) ? 'B' : '')); }
/* poner un dato en la fila (y en su columna del formato propio) */
function gdoIpPon(d, f, k, v, desde){
  v = String(v == null ? '' : v); var m = /^(i|r)\.([a-z]+)$/.exec(k);
  if(m){ var e = f[m[1] === 'i' ? 'ini' : 'res'] = f[m[1] === 'i' ? 'ini' : 'res'] || {}; if(/^[abcds]$/.test(m[2])){ var n = iplIdx(v); if(n && /^\s*[123]\s*$/.test(v)) e[m[2]] = n; else delete e[m[2]]; } else if(m[2] === 'ip' && d.suma){ var ps = parseInt(v, 10); if(ps >= 4 && ps <= 12) e.p = ps; else delete e.p; } else if(m[2] === 'n' || (m[2] === 'niv' && d.met === 'ds024')){ var z = gdoNivK(v); if(z) e.n = z; else delete e.n; } }
  else if(/^(eli|sus|ing|adm|epp)$/.test(k)){ f.ctl = f.ctl || {}; f.ctl[k] = v; }
  else if(k === 'rut') f.rut = /^(nr|no)/.test(gdoNrm(v)) ? 'NR' : 'R';
  else if(k === 'plazo'){ var q = /(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/.exec(v); f.plazo = q ? q[3] + '-' + ('0' + q[2]).slice(-2) + '-' + ('0' + q[1]).slice(-2) : ''; }
  else if(k && k !== 'num') f[k] = v;
  if(d.pro) d.pro.cols.forEach(function(c, i){ if(i === desde || (c.f && c.f === k)){ f.x = f.x || []; f.x[i] = v; } });
}
function gdoIpVal(d, f, k){
  var m = /^(i|r)\.([a-z]+)$/.exec(k); if(!m){ if(/^(eli|sus|ing|adm|epp)$/.test(k)) return (f.ctl || {})[k] || ''; return f[k] || ''; }
  var e = f[m[1] === 'i' ? 'ini' : 'res'] || {}; if(m[2] === 'niv'){ var ev = iplEv(e, d.met, d.sig); return ev ? ev.niv.n + (ev.nr ? ' · ' + ev.nr : '') : ''; } return e[m[2]] || '';
}
function gdoIpNiv(d, f, q){ var ev = iplEv(q === 'i' ? f.ini : f.res, d.met, d.sig); return ev ? ev.niv : null; }

/* ══ 5 · GUARDAR Y PUBLICAR ══ */
function gdoLimpio(d){
  d = (d && typeof d === 'object') ? d : {}; var pro = ipProLimpio(d.pro) || { blq:[] }, T = gdoTipo(d.t);
  return { k:GDO_HOJA, t:ipTx(d.t, 24), tit:ipTx(d.tit, 140) || T.n, cod:ipTx(d.cod, 40), ver:ipVer(d.ver), fecha:ipFecha(d.fecha), formato:d.formato === 'propio' || !T.pl ? 'propio' : 'obrasst', pro:pro, orig:ipOrigLimpio(d.orig),
    firmas:_ipFirmas(d.firmas, GDO_ROL), hist:ipHistLimpia(d.hist), pub:ipPubLimpia(d.pub), cam:d.cam ? 1 : 0, al:String(d.al || '').slice(0, 30), por:ipTx(d.por, 80) };
}
function gdoRoles(T){ return T.ip === 'pets' ? PETS_ROLES : (T.ip === 'ipl' ? IPL_ROLES : GDO_ROL); }
function gdoCargar(){ return Promise.all([cargarIpets(), cargarInspProg(), typeof fpLeerNombre === 'function' ? true : _cargarJS('formatos-propios.js?v=' + (FPROP_VER || '0'), function(){ return typeof fpLeerNombre === 'function'; })]).then(function(){ return gdoCfg(); }); }
function gdoCfg(fresco){
  var o = (YO.obra || {}).id; if(!fresco && GDO.cfg && GDO.obra === o) return Promise.resolve(GDO.cfg);
  return traer('sst_doc', '&hoja=eq.' + GDO_CFG + '&select=id,nota&order=creado.asc', 1).then(function(r){ if(GDO.obra !== o){ GDO.filas = null; GDO.ed = null; GDO.cola = []; } GDO.obra = o; var c = r && r[0] ? nota(r[0].nota) : null; GDO.cfgFila = r && r[0] ? r[0].id : null;
    GDO.cfg = { tipos:((c && c.tipos) || []).filter(function(x){ return x && /^gst-[a-z0-9]{4,12}$/.test(x.k) && x.n; }), no:((c && c.no) || []) }; return GDO.cfg; });
}
function gdoCfgGuardar(){
  var n = JSON.stringify({ v:1, tipos:GDO.cfg.tipos, no:GDO.cfg.no });
  return (GDO.cfgFila ? sbPatch('sst_doc?id=eq.' + encodeURIComponent(GDO.cfgFila), { nota:n }) : sbPostP('sst_doc', { empresa:YO.obra.id, hoja:GDO_CFG, nombre:'Lo que considera la gestión', url:null, nota:n })).then(function(r){ if(Array.isArray(r) && !r.length) return Promise.reject(403); if(!GDO.cfgFila && r && r[0]) GDO.cfgFila = r[0].id; return true; });
}
function gdoTraer(fresco){
  var o = (YO.obra || {}).id; if(!fresco && GDO.filas && GDO.obra === o && Date.now() - GDO.t < 15000) return Promise.resolve(GDO.filas);
  return traer('sst_doc', '&hoja=eq.' + GDO_HOJA + '&select=id,nota,creado&order=creado.desc', 300).then(function(r){ GDO.t = Date.now(); GDO.filas = (r || []).map(function(x){ var d = gdoLimpio(nota(x.nota)); d._fila = x.id; d._creado = x.creado; return d; }); return GDO.filas; });
}
/* lo que se guarda, según lo que es */
function gdoPaquete(ed){
  var T = gdoTipo(ed.t), d = ed.d; d.al = new Date().toISOString(); d.por = String((typeof TOK === 'object' && TOK && TOK.correo) || '').slice(0, 80);
  if(T.ip === 'ipl'){ var y = iplLimpio(d); return { hoja:IPL_HOJA, d:y }; }
  if(T.ip === 'pets'){ if(d.pro && d.pro.blq) gdoAPets(d); var p = petsLimpio(Object.assign({}, d, { formato:d.formato === 'propio' ? 'propio' : (d.formato === 'anexo10' ? 'anexo10' : 'completo') })); if(p.formato !== 'propio') p.pro = p.pro ? { blq:p.pro.blq.filter(function(b){ return !b.ad || !gdoBlqVacio(b); }) } : undefined; return { hoja:PETS_HOJA, d:p }; }
  return { hoja:GDO_HOJA, d:gdoLimpio(d) };
}
function gdoGuardar(sola){
  var ed = GDO.ed; if(!ed) return Promise.resolve(false); if(ed.guardando) return ed.guardando.then(function(){ return ed.sucio ? gdoGuardar(sola) : true; });
  clearTimeout(ed.timer); gdoEstado('Guardando…'); ed.sucio = false;
  var orig = (!ed.d.orig && ed.f) ? subirArchivoP('docs', ed.f).then(function(u){ ed.d.orig = { u:u, n:ed.f.name }; }, function(){ return null; }) : Promise.resolve();
  ed.guardando = orig.then(function(){ var P = gdoPaquete(ed), cu = { nombre:P.d.tit, nota:JSON.stringify(P.d) };
    return ed.fila ? _ipkwEscribir('PATCH', 'sst_doc?id=eq.' + encodeURIComponent(ed.fila), cu) : _ipkwEscribir('POST', 'sst_doc', Object.assign({ empresa:YO.obra.id, hoja:P.hoja, url:null }, cu)); })
    .then(function(r){ var x = Array.isArray(r) ? r[0] : null; if(!x || !x.id) return Promise.reject({ status:403 }); ed.fila = x.id; ed.guardando = null; GDO.filas = null; if(typeof IPW === 'object' && IPW.t) IPW.t = {}; if(ed.cola) ed.cola.est = 'Guardado como borrador'; gdoEstado(ed.sucio ? 'Cambios sin guardar' : 'Guardado ' + _ipkwHora(Date.now())); return true; })
    .catch(function(e){ ed.guardando = null; ed.sucio = true; gdoEstado('Sin guardar', 1); if(!sola) gdoMsg(_ipkwMotivo(e), 'mal'); return false; });
  return ed.guardando;
}
function gdoCambio(){ var ed = GDO.ed; if(!ed) return; ed.sucio = true; ed.d.cam = 1; gdoEstado('Cambios sin guardar'); clearTimeout(ed.timer); if(ed.fila) ed.timer = setTimeout(function(){ gdoGuardar(true); }, 3000); clearTimeout(ed.tr); ed.tr = setTimeout(gdoRevPinta, 700); }
function gdoEstado(t, mal){ var e = $('gdo-est'); if(e){ e.textContent = t; e.className = 'gdo-est' + (mal ? ' mal' : ''); } }
function gdoMsg(t, cl){ var m = $('gdo-msg'); if(m){ m.className = 'msg ' + (cl || ''); m.textContent = t || ''; if(t) try{ m.scrollIntoView({ block:'nearest' }); }catch(_s){} } else if(t) toast(t); }
function gdoPdf(ed, C){ var T = gdoTipo(ed.t), P = gdoPaquete(ed).d; return T.ip === 'ipl' ? iplPdf(P, C) : (T.ip === 'pets' ? petsPdf(P, C) : ipProPdfBlq(P, C, { que:T.n, roles:GDO_ROL })); }
function gdoNombre(T, d){ return T.ip ? ipetsNombreDoc(d, T.ip) : ipTx((d.cod ? d.cod + ' · ' : '') + d.tit + ' · v' + d.ver, 180); }
function gdoVer(){ var ed = GDO.ed; toast('Armando el PDF…'); Promise.all([cargarEvPDF(), ipkwCtx(true)]).then(function(r){ var b = gdoPdf(ed, r[1]).output('blob'), u = URL.createObjectURL(b); if(!window.open(u, '_blank')) bajarBlob(b, nombreArchivo(gdoNombre(gdoTipo(ed.t), ed.d)) + '.pdf'); setTimeout(function(){ URL.revokeObjectURL(u); }, 120000); }).catch(function(e){ try{ console.warn('gdo pdf', e); }catch(_w){} toast('No se pudo armar el PDF.'); }); }
function gdoPublicar(){
  var ed = GDO.ed, d = ed.d, T = gdoTipo(ed.t), F = d.firmas || {}, A = F.apr || {}, mal = gdoRevisar(ed).filter(function(x){ return x.n === 'mal'; });
  if(!String(A.n || '').trim() || !A.f){ gdoMsg('Para publicarlo falta quién lo aprobó y la fecha de aprobación (arriba, en sus datos).', 'mal'); var e0 = $('gdo-apr-n'); if(e0) e0.focus(); return; }
  var viejo = d.pub && d.pub.id ? d.pub : null, nueva = viejo && viejo.ver === d.ver;
  var cu = '<p style="margin-top:0">El PDF va a la carpeta «' + esc(gdoCarpN(T)) + '» de la obra: lo abre su cartel QR, lo ve tu gente en la app y entra a la matriz de documentos.' + (viejo ? ' La versión publicada sale de la carpeta y queda en el control de cambios.' : '') + '</p>' +
    (mal.length ? '<div class="aviso ojo"><b>Todavía ' + (mal.length === 1 ? 'falta algo' : 'faltan ' + mal.length + ' cosas') + ':</b><ul style="margin:6px 0 0;padding-left:18px">' + mal.slice(0, 6).map(function(x){ return '<li>' + esc(x.t) + '</li>'; }).join('') + '</ul></div>' : '') +
    (viejo ? '<div class="campo"><label for="gdp-c">Qué cambió</label><input id="gdp-c" maxlength="300" placeholder="Se agregó el control de…"></div>' + (nueva ? '<label class="chk"><input type="checkbox" id="gdp-v" checked> Pasa a la versión ' + esc(ipVerSig(d.ver)) + '</label>' : '') : '') + '<div class="msg" id="gdp-m"></div>';
  abrirHoja('Publicar «' + d.tit + '»', 'Versión ' + d.ver, cu, '<button type="button" class="bt sec" id="gdp-no">Seguir revisando</button><button type="button" class="bt" id="gdp-si">' + (mal.length ? 'Publicar así' : 'Publicar') + '</button>', { sinFoco:true });
  $('gdp-no').onclick = function(){ cerrarHoja(); };
  $('gdp-si').onclick = function(){
    var b = this, m = $('gdp-m'), cam = $('gdp-c') ? ipTx($('gdp-c').value, 300) : ''; b.disabled = true; m.className = 'msg gris'; m.textContent = 'Armando el PDF y subiéndolo…';
    if(viejo){ if($('gdp-v') && $('gdp-v').checked){ d.hist = ipetsHistVigente(Object.assign({}, d, { firmas:{} })); d.ver = ipVerSig(d.ver); } d.hist = (d.hist || []).filter(function(h){ return h.ver !== d.ver; }).concat([{ ver:d.ver, cambio:cam || 'Actualización' }]); }
    var url = '', nom = '';
    gdoGuardar().then(function(ok){ return ok ? Promise.all([cargarEvPDF(), ipkwCtx(true)]) : Promise.reject('sin_guardar'); }).then(function(r){
      nom = gdoNombre(T, d); var bl = gdoPdf(ed, r[1]).output('blob'), f; try{ f = new File([bl], nombreArchivo(nom) + '.pdf', { type:'application/pdf' }); }catch(_f){ f = bl; f.name = nombreArchivo(nom) + '.pdf'; } return subirArchivoP('docs', f);
    }).then(function(u){ url = u; return _ipkwEscribir('POST', 'sst_doc', { empresa:YO.obra.id, hoja:T.c, nombre:nom, url:u, nota:'Armado en OBRASST · versión ' + d.ver + ' · aprobada el ' + ipDma(A.f) }); })
      .then(function(r){ var x = r && r[0]; if(!x || !x.id) return Promise.reject({ status:403 }); return (viejo && String(viejo.id) !== String(x.id) ? sbDelP('sst_doc?id=eq.' + encodeURIComponent(viejo.id)).catch(function(){ return null; }) : Promise.resolve()).then(function(){ d.pub = { id:String(x.id), url:url, ver:d.ver, al:new Date().toISOString(), nombre:nom }; d.hist = ipetsHistVigente(d); d.cam = 0; ed.sucio = true; return gdoGuardar(); }); })
      .then(function(){ d.cam = 0; if(ed.cola) ed.cola.est = 'Publicado'; cerrarHoja(); gdoListo(ed, T); }, function(e){ b.disabled = false; m.className = 'msg mal'; m.textContent = e === 'sin_guardar' ? ($('gdo-msg') && $('gdo-msg').textContent) || 'No se pudo guardar. Revisa tu conexión.' : 'No se pudo publicar: ' + _ipkwMotivo(e); });
  };
}
/* publicado: a dónde llegó y qué sigue */
function gdoListo(ed, T){
  var d = ed.d, q = GDO.cola.filter(function(x){ return x !== ed.cola && !/^(Publicado|Subido)/.test(x.est) && !x.err; })[0];
  abrirHoja('Publicado', d.tit + ' · versión ' + d.ver, '<ul class="gdo-listo"><li>📁 En «Documentos ▸ ' + esc(gdoCarpN(T)) + '».</li><li>▣ Lo abre su cartel QR: el que ya está pegado sirve igual.</li><li>📱 Tu gente lo lee en la app.</li><li>🗂 Está en la matriz de documentos, con su código y su versión.</li>' + (T.ip ? '<li>📝 En la app se arma su evaluación con ' + (T.ip === 'pets' ? 'sus pasos' : 'sus peligros') + '.</li>' : '') + '</ul>',
    '<button type="button" class="bt sec" id="gdl-qr">▣ Ver su cartel QR</button>' + (q ? '<button type="button" class="bt" id="gdl-sig">Revisar el siguiente</button>' : '<button type="button" class="bt" id="gdl-ok">Listo</button>'), { sinFoco:true });
  $('gdl-qr').onclick = function(){ cerrarHoja(); navegar('qr'); }; if($('gdl-ok')) $('gdl-ok').onclick = function(){ cerrarHoja(); GDO.ed = null; navegar(T.v); }; if($('gdl-sig')) $('gdl-sig').onclick = function(){ cerrarHoja(); gdoAbrirCola(q); };
  gdoPinta();
}
function gdoCarpN(T){ return T.propio ? T.n : ((DC_CARPETAS.filter(function(c){ return c.h === T.c; })[0] || {}).t || T.nn || T.n); }

/* ══ 6 · LA REVISADA ══ n: 'mal' (falta) · 'ojo' (mira) ; ir: el id de lo que hay que mirar */
function gdoRevisar(ed){
  var d = ed.d, T = gdoTipo(ed.t), R = [], add = function(n, t, ir){ R.push({ n:n, t:t, ir:ir }); }, F = d.firmas || {}, hoy = hoyISO();
  if(!String(d.tit || '').trim()) add('mal', 'Falta el nombre.', 'gdo-tit'); if(!String(d.cod || '').trim()) add('ojo', 'No tiene código: la auditoría lo pide.', 'gdo-cod'); if(!d.fecha) add('ojo', 'Falta la fecha de elaboración.', 'gdo-fecha');
  if(!(F.apr || {}).n) add('mal', 'Falta quién lo aprobó.', 'gdo-apr-n'); if(!(F.apr || {}).f) add('mal', 'Falta la fecha de aprobación.', 'gdo-apr-f'); else if(F.apr.f > hoy) add('mal', 'La fecha de aprobación es de un día que todavía no llega.', 'gdo-apr-f'); else if(d.fecha && F.apr.f < d.fecha) add('ojo', 'Se aprobó antes de la fecha de elaboración.', 'gdo-apr-f');
  if(d.fecha && (Date.now() - Date.parse(d.fecha)) / 864e5 > 370) add('ojo', 'Tiene más de un año: ' + (T.ip === 'ipl' ? 'el IPERC se actualiza una vez al año como mínimo.' : 'conviene revisarlo.'), 'gdo-fecha');
  var todo = '';
  if(T.ip === 'ipl'){
    var g = { pel:[], rie:[], ctl:[], ev:[], sube:[], dup:[], res:[] }, vis = {};
    d.filas.forEach(function(f, i){ var c = f.ctl || {}, hay = c.eli || c.sus || c.ing || c.adm || c.epp, a = iplEv(f.ini, d.met, d.sig), b = iplEv(f.res, d.met, d.sig); if(!f.pel) g.pel.push(i); if(!f.rie && !f.con) g.rie.push(i); if(!hay) g.ctl.push(i); if(!a) g.ev.push(i); if(a && a.sig && !b) g.res.push(i);
      if(a && b && (a.nr ? b.nr > a.nr : 'BMA'.indexOf(b.niv.k) > 'BMA'.indexOf(a.niv.k))) g.sube.push(i); var k = gdoNrm([f.act, f.tar, f.pel, f.rie].join('|')); if(k.length > 8 && vis[k] != null) g.dup.push(i); vis[k] = i; todo += ' ' + [f.pel, f.rie, f.con, c.eli, c.sus, c.ing, c.adm, c.epp].concat(f.x || []).join(' '); });
    var p = function(n, L, t){ if(L.length) add(n, (L.length === 1 ? 'La fila ' + (L[0] + 1) : L.length + ' filas') + ' ' + t + (L.length > 1 ? ' (' + L.slice(0, 6).map(function(x){ return x + 1; }).join(', ') + (L.length > 6 ? '…' : '') + ').' : '.'), 'gdo-f' + L[0]); };
    if(!d.filas.length) add('mal', 'La matriz está vacía.'); p('mal', g.pel, 'sin peligro'); p('mal', g.rie, 'sin riesgo ni consecuencia'); p('mal', g.ctl, 'sin ninguna medida de control');
    if(d.pro){ var cn = -1, dis = []; d.pro.cols.forEach(function(c, i){ if(c.f === 'i.niv') cn = i; }); if(cn > -1) d.filas.forEach(function(f, i){ var e = iplEv(f.ini, d.met, d.sig), x = gdoNrm((f.x || [])[cn]); if(e && x && /[a-z]{3}/.test(x) && x.indexOf(gdoNrm(e.niv.n)) < 0) dis.push(i); }); p('ojo', dis, 'con un nivel distinto del que sale de su cálculo: se pone el calculado'); }
    if(g.ev.length === d.filas.length && d.filas.length && d.formato === 'propio') add('ojo', 'La evaluación va como la escribiste: tu método no usa los índices A, B, C, D y S de la R.M. 050-2013-TR.'); else p('mal', g.ev, 'sin evaluar');
    if(g.res.length < d.filas.length) p('ojo', g.res, 'con riesgo significativo y sin el riesgo que queda'); p('mal', g.sube, 'con más riesgo después de los controles que antes'); p('ojo', g.dup, 'repetida' + (g.dup.length > 1 ? 's' : ''));
    var soloEpp = d.filas.filter(function(f){ var c = f.ctl || {}; return c.epp && !c.eli && !c.sus && !c.ing && !c.adm; }).length; if(soloEpp) add('ojo', soloEpp + (soloEpp === 1 ? ' fila controla' : ' filas controlan') + ' solo con EPP: es la última medida de la jerarquía.');
  }else{
    var B = (d.pro || {}).blq || [], hay = {}, pr = d.formato === 'propio'; B.forEach(function(b){ var S = b.s && d.formato !== 'propio' ? [b.s] : gdoSecDe(b.hp), v = gdoBlqVacio(b); if(S && (!v || gdoHijos(B, b, pr))) hay[S[0]] = 1; if(v && !b.ad && (b.hp || b.ho) && !gdoHijos(B, b, pr)) add('ojo', '«' + (d.formato === 'propio' ? b.hp : b.ho || b.hp).slice(0, 60) + '» está vacío.', 'gdo-b' + b.id); todo += ' ' + b.hp + ' ' + b.p.map(function(q){ return q.t === 't' ? q.v.map(function(f){ return f.join(' '); }).join(' ') : q.v; }).join(' '); });
    if(!todo.trim()) add('mal', 'El documento está vacío.');
    (T.pl ? ({ pets:['obj', 'alc', 'epp', 'pro', 'restr'], est:['obj', 'alc', 'resp', 'pro'], proc:['obj', 'alc', 'resp', 'pro'] }[T.k] || []) : []).forEach(function(k){ if(!hay[k]) add(k === 'pro' ? 'mal' : 'ojo', 'No se ve su «' + gdoSecN(k, T) + '».', 'gdo-b' + ((B.filter(function(b){ return b.s === k; })[0] || {}).id || '')); });
    var tn = gdoNrm(todo);
    if(T.k === 'politica') [[/mejora continua/, 'la mejora continua'], [/legal|normativ|norma|requisito/, 'el cumplimiento de las normas'], [/consult|particip/, 'la consulta y participación de los trabajadores'], [/proteccion|proteger|prevencion|prevenir/, 'la protección de los trabajadores']].forEach(function(x){ if(!x[0].test(tn)) add('ojo', 'No menciona ' + x[1] + ' (Ley 29783, art. 23).'); });
    if(T.k === 'risst') [[/objetivo/, 'los objetivos y alcances'], [/compromiso|politica/, 'el liderazgo, los compromisos y la política'], [/atribucion|obligacion/, 'las atribuciones y obligaciones'], [/estandar/, 'los estándares de seguridad en las operaciones'], [/emergencia/, 'la preparación y respuesta a emergencias']].forEach(function(x){ if(!x[0].test(tn)) add('ojo', 'No se ven ' + x[1].replace(/^(los|las|el|la) /, '$1 ') + ' (D.S. 005-2012-TR, art. 74).'); });
  }
  if(/_{4,}|\.{6,}|\bx{4,}\b|\[(completar|nombre|empresa|fecha|insertar)[^\]]*\]/i.test(todo)) add('ojo', 'Quedó un espacio por llenar (rayas o puntos).');
  /* el nombre de otra empresa: lo que pasa al traer un documento de la obra anterior */
  var mia = gdoNrm((IPW.ctx || {}).razon || ''), ot = {}, re = /((?:[A-ZÁÉÍÓÚÑ&][\wÁÉÍÓÚÑáéíóúñ&.]*\s+){1,5})(S\.?\s?A\.?\s?C\.?|S\.?\s?A\.?(?=[\s,.;)]|$)|E\.?I\.?R\.?L\.?|S\.?R\.?L\.?)/g, m; while((m = re.exec(todo))){ var nm = (m[1] + m[2]).replace(/\s+/g, ' ').trim(), kk = gdoNrm(m[1]); if(kk.length > 2 && (!mia || (mia.indexOf(kk) < 0 && kk.indexOf(mia.split(' ')[0]) < 0))) ot[nm] = 1; }
  Object.keys(ot).slice(0, 3).forEach(function(n){ add('ojo', 'Nombra a «' + n.slice(0, 60) + '»: ¿es de otra empresa?'); });
  return R;
}
function gdoHijos(B, b, pr){ var i = B.indexOf(b), s = B[i + 1]; return !!(s && !(pr ? gdoSecDe(s.hp) : s.s) && !gdoBlqVacio(s)); }
function gdoRevPinta(){
  var c = $('gdo-rev'), ed = GDO.ed; if(!c || !ed) return; var R = gdoRevisar(ed), m = R.filter(function(x){ return x.n === 'mal'; }).length;
  c.innerHTML = '<h3>' + (R.length ? (m ? '⚠ Antes de publicar' : '👀 Mira esto') : '✓ Todo en orden') + '</h3>' + (R.length ? '<ul>' + R.map(function(x, i){ return '<li class="' + x.n + '">' + (x.ir ? '<button type="button" data-rv="' + i + '">' + esc(x.t) + '</button>' : esc(x.t)) + '</li>'; }).join('') + '</ul>' : '<p>Dale una última leída y publícalo.</p>');
  Array.prototype.forEach.call(c.querySelectorAll('[data-rv]'), function(b){ b.onclick = function(){ var e = $(R[+b.getAttribute('data-rv')].ir); if(!e) return; try{ e.scrollIntoView({ block:'center', behavior:'smooth' }); }catch(_s){ e.scrollIntoView(); } e.classList.add('gdo-mira'); setTimeout(function(){ e.classList.remove('gdo-mira'); }, 1800); if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) e.focus({ preventScroll:true }); }; });
}

/* ══ 7 · SUBIR LO MÍO ══ */
function gdoCss(){
  if($('gdo-css')) return; var s = document.createElement('style'); s.id = 'gdo-css';
  s.textContent = '.gdo-drop{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;border:2px dashed var(--raya2);border-radius:16px;padding:34px 18px;background:var(--panel);cursor:pointer}.gdo-drop:hover,.gdo-drop.sobre{border-color:var(--azul);background:var(--azul-f)}.gdo-drop i{font-style:normal;font-size:34px;line-height:1}.gdo-drop b{font-size:18px;color:var(--tinta)}.gdo-drop span{color:var(--gris);font-size:14px;max-width:60ch}.gdo-drop .bt{color:#fff}.gdo-drop input{display:none}' +
    '.gdo-pasos{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;list-style:none;padding:0;margin:14px 0 0}.gdo-pasos li{border:1px solid var(--raya);border-radius:12px;padding:12px 14px;font-size:13.5px;color:var(--gris);background:var(--panel)}.gdo-pasos b{display:block;color:var(--tinta);font-size:14.5px}' +
    '.gdo-cola{list-style:none;margin:16px 0 0;padding:0;display:grid;gap:8px}.gdo-cola li{display:grid;grid-template-columns:minmax(0,1fr) 230px auto;gap:12px;align-items:center;border:1px solid var(--raya);border-radius:12px;padding:12px 14px;background:var(--panel)}.gdo-cola b{overflow-wrap:anywhere}.gdo-cola small{display:block;color:var(--gris);margin-top:2px}.gdo-cola small.mal{color:var(--mal)}.gdo-cola .acciones{margin:0;flex-wrap:nowrap}' +
    '.gdo-barra{position:sticky;top:60px;z-index:30;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;background:var(--panel);border:1px solid var(--raya);border-radius:12px;padding:10px 14px;margin:0 0 14px;box-shadow:0 2px 10px rgba(11,42,58,.07)}.gdo-barra .t{flex:1 1 220px;min-width:0}.gdo-barra .t b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--tinta);font-size:15.5px}.gdo-est{font-size:12.5px;color:var(--gris)}.gdo-est.mal{color:var(--mal)}' +
    '.gdo-fmt{display:inline-flex;border:1px solid var(--raya2);border-radius:99px;padding:3px;background:var(--fondo)}.gdo-fmt button{border:0;background:none;font:inherit;font-size:13.5px;font-weight:600;color:var(--gris);border-radius:99px;padding:7px 14px;cursor:pointer}.gdo-fmt .on{background:#0B2A3A;color:#fff}' +
    '.gdo-dat{display:grid;grid-template-columns:repeat(12,1fr);gap:10px 12px}.gdo-dat .campo{margin:0;grid-column:span 3;min-width:0}.gdo-dat input{width:100%;min-width:0;box-sizing:border-box}.gdo-dat .g6{grid-column:span 6}.gdo-dat .g2{grid-column:span 2}.gdo-dat .g4{grid-column:span 4}.gdo-dat h4{grid-column:1/-1;margin:6px 0 -4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--gris2)}' +
    '.gdo-dos{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;align-items:start}.gdo-dos.una{grid-template-columns:minmax(0,1fr)}.gdo-rev{position:sticky;top:140px;border:1px solid var(--raya);border-radius:12px;background:var(--panel);padding:14px 16px;font-size:13.5px}.gdo-rev h3{margin:0 0 8px;font-size:15px;color:var(--tinta)}.gdo-rev ul{list-style:none;margin:0;padding:0;display:grid;gap:6px;max-height:60vh;overflow:auto}.gdo-rev li{border-left:3px solid #D79A14;padding:2px 0 2px 9px;line-height:1.45}.gdo-rev li.mal{border-color:var(--mal)}.gdo-rev li button{border:0;background:none;padding:0;font:inherit;color:inherit;text-align:left;cursor:pointer;text-decoration:underline;text-decoration-color:var(--raya2);text-underline-offset:3px}.gdo-dos.una .gdo-rev{position:static;margin:0 0 14px}.gdo-dos.una .gdo-rev ul{grid-template-columns:repeat(auto-fit,minmax(280px,1fr));max-height:180px}' +
    '.gdo-doc{border:1px solid var(--raya);border-radius:12px;background:var(--panel);padding:26px 30px}.gdo-s{border-bottom:1px solid var(--raya);padding:0 0 16px;margin:0 0 16px}.gdo-s:last-child{border:0;margin:0}.gdo-sh{display:flex;gap:8px;align-items:center}.gdo-sh .num{color:var(--gris2);font-weight:700;font-size:16px}.gdo-sh input{flex:1;min-width:0;border:1px solid transparent;background:none;font:inherit;font-size:17px;font-weight:700;color:var(--tinta);padding:6px 8px;border-radius:8px}.gdo-sh input:hover{border-color:var(--raya)}.gdo-sh input:focus{border-color:var(--azul);background:#fff}.gdo-ic{border:1px solid var(--raya);background:var(--panel);border-radius:8px;min-width:32px;height:32px;padding:0 8px;cursor:pointer;color:var(--gris);font:inherit;font-size:13px}.gdo-ic:hover{border-color:#0B2A3A;color:var(--tinta)}.gdo-ic.q:hover{border-color:var(--mal);color:var(--mal)}' +
    '.gdo-x{width:100%;border:1px solid transparent;background:none;font:inherit;font-size:15px;line-height:1.65;color:var(--texto);padding:8px;border-radius:8px;resize:none;overflow:hidden;min-height:44px;display:block}.gdo-x:hover{border-color:var(--raya)}.gdo-x:focus{border-color:var(--azul);background:#fff}.gdo-mas{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;opacity:.75}.gdo-s:hover .gdo-mas,.gdo-s:focus-within .gdo-mas{opacity:1}' +
    '.gdo-tw{overflow:auto;border:1px solid var(--raya);border-radius:10px;margin:8px 0;background:var(--panel)}.gdo-tw.alta{max-height:calc(100vh - 170px);min-height:320px}.gdo-t{border-collapse:separate;border-spacing:0;font-size:14px;min-width:100%}.gdo-t th,.gdo-t td{border-right:1px solid var(--raya);border-bottom:1px solid var(--raya);vertical-align:top;padding:0;text-align:left;background:var(--panel)}.gdo-t th{position:sticky;top:0;z-index:3;background:#F2F5F7;font-size:12.5px;text-transform:none;letter-spacing:0}.gdo-t [contenteditable]{min-height:36px;padding:8px 9px;outline:0;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.45}.gdo-t [contenteditable]:focus{box-shadow:inset 0 0 0 2px var(--azul);background:#fff}.gdo-t th [contenteditable]{font-weight:700;color:var(--tinta)}.gdo-t th select{display:block;width:calc(100% - 10px);margin:0 5px 5px;font-size:11.5px;padding:3px 4px;color:var(--gris)}.gdo-t .c [contenteditable],.gdo-t .c{text-align:center}.gdo-t td.auto{padding:8px;font-weight:700;font-size:12.5px;text-align:center}.gdo-t .m{position:sticky;left:0;z-index:2;width:74px;min-width:74px;background:#F8FAFB;text-align:center;font-size:12px;color:var(--gris)}.gdo-t th.m{z-index:4}.gdo-t .m div{display:flex;gap:2px;justify-content:center;padding:6px 2px}.gdo-t .m button{border:0;background:none;cursor:pointer;font-size:14px;line-height:1;padding:4px 5px;color:var(--gris);border-radius:5px}.gdo-t .m button:hover{background:#E4EBEF;color:var(--tinta)}.gdo-t .gr th{top:0;height:26px;text-align:center;background:#0B2A3A;color:#fff;padding:4px;font-size:11.5px}.gdo-t .gr + tr th{top:26px}' +
    '.gdo-mira{animation:gdo-m 1.8s ease-out}@keyframes gdo-m{0%,60%{box-shadow:0 0 0 3px #F5B700}100%{box-shadow:none}}.gdo-listo{list-style:none;margin:0;padding:0;display:grid;gap:9px;font-size:15px}.gdo-li{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;padding:14px 16px;border-top:1px solid var(--raya)}.gdo-li:first-child{border-top:0}.gdo-li>div:first-child{flex:1 1 260px;min-width:0}.gdo-li b{overflow-wrap:anywhere}.gdo-li small{display:block;color:var(--gris);margin-top:2px}.gdo-li .acciones{margin:0}.gdo-op{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:4px 14px}' +
    'body.gdo-ancho .cab,body.gdo-ancho #rail{display:none}body.gdo-ancho #portal.on{grid-template-columns:minmax(0,1fr)}body.gdo-ancho #tabs,body.gdo-ancho #area-cab{display:none}@media(max-width:1100px){.gdo-dos{grid-template-columns:1fr}.gdo-rev{position:static;order:-1}}@media(max-width:760px){.gdo-dat .campo,.gdo-dat .g2,.gdo-dat .g4,.gdo-dat .g6{grid-column:span 12}.gdo-doc{padding:16px 12px}.gdo-pasos{grid-template-columns:1fr}.gdo-cola li{grid-template-columns:1fr}.gdo-barra{position:static}.gdo-dat{grid-template-columns:repeat(12,minmax(0,1fr))}.gdo-sh{flex-wrap:wrap}.gdo-sh input{flex:1 1 100%;order:3}.gdo-cola .acciones{flex-wrap:wrap}}';
  document.head.appendChild(s);
}
/* la puerta: desde cualquier pestaña de Gestión SIG (para = qué es, si ya se sabe) */
function gdoIr(para){ gdoSoltar(function(){ GDO.ed = null; GDO.para = para || ''; navegar('sig-doc'); }); }
/* lo que se estaba revisando y no se guardó */
function gdoSoltar(fn){
  var ed = GDO.ed; if(!ed || !ed.sucio) return fn();
  if(ed.fila) return gdoGuardar(true).then(fn);
  confirmar('¿Dejar «' + ed.d.tit + '» sin guardar?', 'Lo leíste, pero todavía no se guarda. Si sales, se pierde lo que corregiste.', { si:'Salir sin guardar', no:'Seguir revisando', mal:true }).then(function(s){ if(s){ ed.sucio = false; fn(); } });
}
function gdoVista(caja){ gdoCss(); GDO.caja = caja; cargando(caja); gdoCargar().then(function(){ if(!caja.isConnected) return; ipkwCtx(false).catch(function(){}); gdoPinta(); }, function(){ fallo(caja, 0); }); }
function gdoPinta(){ var c = GDO.caja; if(!c || !c.isConnected || VISTA.actual !== 'sig-doc') return; document.body.classList.toggle('gdo-ancho', !!GDO.ed); if(GDO.ed) gdoEditor(c); else gdoSubir(c); }
function gdoOpT(sel){ return gdoTipos().map(function(t){ return '<option value="' + t.k + '"' + (sel === t.k ? ' selected' : '') + '>' + esc(t.n) + '</option>'; }).join('') + '<optgroup label="Programas del año">' + GDO_PROG.map(function(p){ return '<option value="prog:' + p[0] + '"' + (sel === 'prog:' + p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</optgroup>'; }
function gdoSubir(c){
  var ac = $('acciones'); if(ac) ac.innerHTML = '<button type="button" class="bt sec" id="gdo-res">‹ Gestión SIG</button>'; if($('gdo-res')) $('gdo-res').onclick = function(){ navegar(GDO.para && GDO.para.indexOf('prog') ? gdoTipo(GDO.para).v : 'sig-res'); };
  var T = GDO.para && GDO.para.indexOf('prog') ? gdoTipo(GDO.para) : null;
  c.innerHTML = '<label class="gdo-drop" id="gdo-drop"><i aria-hidden="true">📥</i><b>' + (T ? 'Suelta aquí tu ' + esc(T.n) : 'Suelta aquí los documentos de tu gestión') + '</b><span>Excel, Word o PDF. Puedes soltar varios a la vez: OBRASST los lee, reconoce qué es cada uno y los deja listos para revisar. Nada se publica hasta que tú lo digas.</span><span class="bt" style="margin-top:8px">Elegir archivos</span><input type="file" id="gdo-f" multiple accept=".xlsx,.xlsm,.docx,.pdf,.csv,.txt,.xls,.doc,image/*"></label>' +
    '<ol class="gdo-pasos"><li><b>1 · Se lee</b>El IPERC, los PETS, los estándares, los procedimientos, la política, el reglamento, los planes y los programas del año.</li><li><b>2 · Eliges el formato</b>El tuyo, con tus títulos y columnas, o el de OBRASST. Cambias de uno a otro sin perder nada.</li><li><b>3 · Lo revisas y se publica</b>Lo corriges en grande, te avisamos qué falta, y llega al cartel QR y a la app.</li></ol>' +
    '<ul class="gdo-cola" id="gdo-cola"></ul>';
  var z = $('gdo-drop'), i = $('gdo-f'); i.onchange = function(){ gdoSumar(i.files); i.value = ''; };
  ['dragenter', 'dragover'].forEach(function(k){ z.addEventListener(k, function(e){ e.preventDefault(); z.classList.add('sobre'); }); }); ['dragleave', 'drop'].forEach(function(k){ z.addEventListener(k, function(e){ e.preventDefault(); z.classList.remove('sobre'); }); }); z.addEventListener('drop', function(e){ if(e.dataTransfer) gdoSumar(e.dataTransfer.files); });
  gdoCola();
}
function gdoSumar(fs){
  var L = [].slice.call(fs || []).slice(0, 20).map(function(f){ var x = { f:f, t:GDO.para || '', est:'Leyendo…' }; if(f.size > 25 * 1024 * 1024){ x.est = 'Pesa más de 25 MB.'; x.err = 'peso'; } return x; }); GDO.cola = GDO.cola.concat(L); gdoCola();
  L.reduce(function(p, x){ return p.then(function(){ if(x.err) return; return gdoLeer(x.f).then(function(R){ x.R = R; if(!x.t) x.t = gdoAdivina(R, x.f.name); x.est = gdoResumen(x); }, function(e){ x.err = GDO_NO[e] ? e : 'zip'; if(!x.t) x.t = gdoAdivina({ els:[], hojas:[] }, x.f.name); x.est = GDO_NO[x.err]; }).then(gdoCola); }); }, Promise.resolve()).then(function(){ var b = L.filter(function(x){ return !x.err; }); if(L.length === 1 && b.length && VISTA.actual === 'sig-doc' && !GDO.ed && b[0].t.indexOf('prog') !== 0) gdoAbrirCola(b[0]); });
}
function gdoResumen(x){ var R = x.R, M = x.t === 'iperc' ? gdoIpCabeza(R) : null; if(x.t === 'iperc'){ var d = M && gdoIpDe(R, M); return d ? 'Leído: ' + d.filas.length + (d.filas.length === 1 ? ' peligro' : ' peligros') : 'No se reconoció la tabla del IPERC: mira si tiene una columna «Peligro».'; } if(x.t.indexOf('prog:') === 0) return 'Es un programa, con sus meses: eliges si se queda en tu formato o pasa al de OBRASST.'; var n = gdoBloques(R, '').length; return 'Leído: ' + n + (n === 1 ? ' sección' : ' secciones'); }
function gdoCola(){
  var c = $('gdo-cola'); if(!c) return;
  c.innerHTML = GDO.cola.map(function(x, i){ var listo = /^(Publicado|Subido|Guardado)/.test(x.est); return '<li><div><b>' + esc(x.f.name) + '</b><small' + (x.err ? ' class="mal"' : '') + '>' + (listo ? '✓ ' : '') + esc(x.est) + '</small></div><select data-gt="' + i + '" aria-label="Qué es"' + (listo ? ' disabled' : '') + '>' + gdoOpT(x.t) + '</select><div class="acciones">' + (x.R || x.ed ? '<button type="button" class="bt chico" data-ga="' + i + '">' + (listo ? 'Abrir' : 'Revisar') + '</button>' : '') + (listo || x.t.indexOf('prog') === 0 ? '' : '<button type="button" class="bt sec chico" data-gs="' + i + '" title="Se publica el archivo, sin leerlo">Subir tal cual</button>') + '<button type="button" class="gdo-ic q" data-gq="' + i + '" aria-label="Quitar de la lista">✕</button></div></li>'; }).join('');
  var on = function(a, fn){ Array.prototype.forEach.call(c.querySelectorAll('[' + a + ']'), function(b){ b[a === 'data-gt' ? 'onchange' : 'onclick'] = function(){ fn(GDO.cola[+b.getAttribute(a)], b); }; }); };
  on('data-gt', function(x, b){ x.t = b.value; x.ed = null; if(x.R) x.est = gdoResumen(x); gdoCola(); }); on('data-ga', gdoAbrirCola); on('data-gq', function(x){ GDO.cola.splice(GDO.cola.indexOf(x), 1); gdoCola(); });
  on('data-gs', function(x, b){ b.disabled = true; var T = gdoTipo(x.t); x.est = 'Subiendo…'; subirArchivoP('docs', x.f).then(function(u){ var n = typeof _dcNombreDe === 'function' ? _dcNombreDe(x.f) : x.f.name; return sbPostP('sst_doc', { empresa:YO.obra.id, hoja:T.c, nombre:String(n || T.n).slice(0, 120), url:u, nota:null }); }).then(function(){ x.err = null; x.est = 'Subido tal cual a «' + gdoCarpN(T) + '»: ya lo abre su cartel QR'; gdoCola(); }, function(e){ x.est = 'No se pudo subir. ' + porQueFallo(e); gdoCola(); }); });
}
function gdoAbrirCola(x){
  if(x.t.indexOf('prog:') === 0){
    /* 25/12/2026 · en su formato o en el de OBRASST: portal/prog-subir.js */
    var L = GDO.cola.filter(function(q){ return q.t.indexOf('prog:') === 0 && !/^Guardado/.test(q.est); }); psuIr('psuAbrir', L.length > 1 ? '' : x.t.slice(5), ANIO, L.map(function(q){ return q.f; }), { al:function(){ L.forEach(function(q){ q.est = 'Guardado en «Programas del año»'; }); gdoCola(); } }); return;
  }
  if(!x.ed || x.ed.t !== x.t){
    var T = gdoTipo(x.t), m = gdoMeta(x.R, x.f.name), d, F = {}; gdoRoles(T).forEach(function(r){ F[r[0]] = { n:'', c:'' }; });
    var base = { tit:m.tit || T.n, cod:m.cod, ver:m.ver || '01', fecha:m.fecha || '', formato:'propio', firmas:F, hist:[{ ver:m.ver || '01', cambio:'Se pasó a OBRASST' }] };
    if(T.ip === 'ipl'){ var C = gdoIpCabeza(x.R), q = C && gdoIpDe(x.R, C); if(!q){ toast('No se reconoció la tabla del IPERC en «' + x.f.name + '». Elige qué es, o súbelo tal cual.'); return; } d = Object.assign(iplLimpio(Object.assign({}, base, q)), {}); }
    else { var bq = gdoBloques(x.R, m.tit), tt = gdoTituloDe(bq); d = Object.assign({ t:T.k, pro:{ blq:bq } }, base); if(tt) d.tit = tt; d = T.ip ? petsLimpio(d) : gdoLimpio(d); }
    x.ed = { t:T.k, d:d, f:x.f, fila:null, sucio:true, cola:x };
  }
  GDO.ed = x.ed; if(VISTA.actual === 'sig-doc') gdoPinta(); else navegar('sig-doc'); try{ window.scrollTo(0, 0); }catch(_s){}
}
/* abrir uno guardado: un «gdoc», o un IPERC o un PETS de los suyos */
function gdoAbrir(t, d, fila){ gdoSoltar(function(){ var x = JSON.parse(JSON.stringify(d)); delete x._fila; delete x._creado; if(t === 'pets' && x.formato !== 'propio') x.pro = { blq:gdoDePets(x) }; GDO.ed = { t:t, d:x, fila:fila, sucio:false }; if(VISTA.actual === 'sig-doc') gdoPinta(); else navegar('sig-doc'); }); }
function gdoNuevo(t){
  var T = gdoTipo(t);
  preguntar('Nuevo: ' + T.n.toLowerCase(), 'Empieza con sus secciones listas para llenar. Si ya lo tienes en Excel, Word o PDF, mejor súbelo.', { etiqueta:'Nombre', placeholder:T.k === 'est' ? 'Trabajos en altura' : (T.k === 'proc' ? 'Control de ingreso de equipos' : 'Nombre del documento'), maximo:140, minimo:3, corto:'Escribe un nombre de 3 letras o más.' }, { si:'Empezar' }).then(function(n){
    if(!n) return; n = ipTx(n, 140); ipkwCtx(false).catch(function(){ return {}; }).then(function(C){ var B = gdoAcomoda([], { k:T.k, pl:T.pl || ['obj', 'alc', 'resp', 'pro', 'regs'] }); B.forEach(function(b, i){ b.o = i; b.ad = 0; if(b.s === 'obj') b.p[0].v = 'Establecer ' + (T.k === 'est' ? 'los requisitos mínimos' : 'los pasos y los controles') + ' de «' + n + '»' + (C.obra ? ' en ' + C.obra : '') + ', para prevenir accidentes y enfermedades.'; if(b.s === 'alc') b.p[0].v = 'Todo el personal propio y de las subcontratas que participe.'; });
      var U = {}; (GDO.filas || []).forEach(function(x){ U[x.cod] = 1; }); var pre = { est:'EST-', proc:'PRO-' }[T.k] || 'DOC-', k = 1; while(U[pre + ('0' + k).slice(-2)]) k++;
      GDO.ed = { t:T.k, fila:null, sucio:true, d:gdoLimpio({ t:T.k, tit:n, cod:pre + ('0' + k).slice(-2), ver:'01', fecha:hoyISO(), formato:T.pl ? 'obrasst' : 'propio', pro:{ blq:B }, hist:[{ ver:'01', cambio:'Elaboración del documento' }] }) }; navegar('sig-doc'); }); });
}

/* ══ 8 · LA REVISIÓN, EN GRANDE ══ */
function gdoEditor(c){
  var ed = GDO.ed, d = ed.d, T = gdoTipo(ed.t), ip = T.ip === 'ipl', F = d.firmas || {}, R = gdoRoles(T), fm = ip || T.pl;
  var campo = function(id, et, v, cl, x){ return '<div class="campo ' + (cl || '') + '"><label for="gdo-' + id + '">' + et + '</label><input id="gdo-' + id + '" data-gd="' + (x || id) + '" value="' + esc(v || '') + '"' + (/fecha|-f$/.test(id) ? ' type="date"' : ' maxlength="140"') + '></div>'; };
  c.innerHTML = '<div class="gdo-barra"><button type="button" class="bt sec chico" id="gdo-volver">‹ Volver</button><div class="t"><b id="gdo-bt">' + T.ic + ' ' + esc(d.tit) + '</b><span class="gdo-est" id="gdo-est">' + (ed.fila ? (d.pub ? (d.cam ? 'Publicado, con cambios sin publicar' : 'Publicado · versión ' + esc(d.pub.ver)) : 'Borrador') : 'Todavía sin guardar') + '</span></div>' +
    (fm ? '<div class="gdo-fmt" role="group" aria-label="Formato"><button type="button" data-fm="propio" class="' + (d.formato === 'propio' ? 'on' : '') + '"' + (d.pro && (d.pro.cols || d.pro.blq) ? '' : ' hidden') + '>Mi formato</button><button type="button" data-fm="obrasst" class="' + (d.formato !== 'propio' ? 'on' : '') + '">Formato OBRASST</button></div>' : '') +
    '<button type="button" class="bt sec" id="gdo-pdf">Ver el PDF</button><button type="button" class="bt sec" id="gdo-gua">Guardar</button><button type="button" class="bt" id="gdo-pub">' + (d.pub ? 'Publicar los cambios' : 'Publicar') + '</button></div><div class="msg" id="gdo-msg"></div>' +
    '<details class="tarj" style="padding:14px 18px;margin:0 0 14px" open><summary style="cursor:pointer;font-weight:600">Sus datos' + (ed.f || d.orig ? ' <button type="button" class="bt sec chico" id="gdo-or" style="margin-left:8px">Abrir el original</button>' : '') + '</summary><div class="gdo-dat" style="margin-top:12px">' +
    campo('tit', 'Nombre', d.tit, 'g6') + campo('cod', 'Código', d.cod, 'g2') + campo('ver', 'Versión', d.ver, 'g2') + campo('fecha', 'Elaborado el', d.fecha, 'g2') +
    R.map(function(r){ var f = F[r[0]] || {}, u = r[0] === 'apr', k = r[0]; return campo(k + '-n', r[1], f.n, u ? 'g4' : (R.length > 3 ? 'g2' : 'g4'), 'firmas.' + k + '.n') + campo(k + '-c', 'Cargo', f.c, 'g2', 'firmas.' + k + '.c') + (u ? campo(k + '-f', 'Aprobado el', f.f, 'g3', 'firmas.' + k + '.f') : ''); }).join('') + '</div></details>' +
    '<div class="gdo-dos' + (ip ? ' una' : '') + '">' + (ip ? '<aside class="gdo-rev" id="gdo-rev"></aside><div id="gdo-cu"></div>' : '<div id="gdo-cu"></div><aside class="gdo-rev" id="gdo-rev"></aside>') + '</div>';
  $('gdo-volver').onclick = function(){ gdoSoltar(function(){ var x = GDO.ed; GDO.ed = null; if(x && x.cola && GDO.cola.length > 1) gdoPinta(); else { document.body.classList.remove('gdo-ancho'); navegar(T.v); } }); };
  $('gdo-pdf').onclick = gdoVer; $('gdo-pub').onclick = gdoPublicar; $('gdo-gua').onclick = function(){ var b = this; b.disabled = true; gdoGuardar().then(function(ok){ b.disabled = false; if(ok){ gdoMsg(''); toast('Guardado'); } }); };
  if($('gdo-or')) $('gdo-or').onclick = function(e){ e.preventDefault(); if(ed.f && !/\.(xlsx?|docx?|xlsm|csv)$/i.test(ed.f.name)) window.open(URL.createObjectURL(ed.f), '_blank'); else if(ed.f) bajarBlob(ed.f, ed.f.name); else window.open(d.orig.u, '_blank', 'noopener'); };
  Array.prototype.forEach.call(c.querySelectorAll('[data-gd]'), function(i){ i.oninput = i.onchange = function(){ var p = i.getAttribute('data-gd').split('.'); if(p.length === 1){ d[p[0]] = i.value; if(p[0] === 'tit') $('gdo-bt').textContent = T.ic + ' ' + i.value; } else { d.firmas = d.firmas || {}; var f = d.firmas[p[1]] = d.firmas[p[1]] || {}; f[p[2]] = i.value; if(p[1] === 'apr' && f.n && f.f) f.via = 'papel'; } gdoCambio(); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-fm]'), function(b){ b.onclick = function(){ gdoFormato(b.getAttribute('data-fm')); }; });
  gdoCuerpo(); gdoRevPinta();
}
function gdoFormato(k){
  var ed = GDO.ed, d = ed.d, T = gdoTipo(ed.t), pr = k === 'propio'; if((d.formato === 'propio') === pr) return;
  if(T.ip === 'ipl') d.formato = pr ? 'propio' : 'obra';
  else { var B = d.pro.blq; if(pr){ B = B.filter(function(b){ return !b.ad || !gdoBlqVacio(b); }); B.sort(function(a, b){ return a.o - b.o; }); d.pro.blq = B; } else d.pro.blq = gdoAcomoda(B, T); d.formato = pr ? 'propio' : (T.ip === 'pets' ? 'completo' : 'obrasst'); }
  gdoCambio(); gdoEditor(GDO.caja);
}
function gdoCuerpo(){ var T = gdoTipo(GDO.ed.t); if(T.ip === 'ipl') gdoMatriz(); else gdoSecciones(); }
function gdoCE(attr, v){ return '<div contenteditable="true" ' + attr + ' spellcheck="true">' + esc(v || '') + '</div>'; }
function gdoTxtDe(e){ return String(e.innerText || '').replace(/\u00a0/g, ' ').replace(/\n$/, ''); }
/* pegar en una celda: solo el texto */
function gdoPegaTexto(c){ c.onpaste = function(e){ var x = e.target.closest && e.target.closest('[contenteditable]'); if(!x) return; e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); }; }
/* ── un documento por secciones ── */
function gdoSecciones(){
  var c = $('gdo-cu'), ed = GDO.ed, d = ed.d, pr = d.formato === 'propio', B = d.pro.blq, T = ipBlqTitulos(Object.assign({}, d, { pro:{ blq:B.map(function(b){ return Object.assign({}, b, { hp:'·', ho:'·' }); }) } }));
  c.innerHTML = '<div class="gdo-doc">' + B.map(function(b, i){
    return '<section class="gdo-s" id="gdo-b' + b.id + '"><div class="gdo-sh">' + (pr ? '' : '<span class="num">' + esc(String(T[i]).replace('·', '').trim()) + '</span>') + '<input data-h="' + i + '" value="' + esc(pr ? b.hp : (b.ho || b.hp)) + '" placeholder="Título de la sección" aria-label="Título de la sección" maxlength="220">' +
      '<button type="button" class="gdo-ic" data-mv="' + i + ',-1" aria-label="Subir la sección"' + (i ? '' : ' disabled') + '>↑</button><button type="button" class="gdo-ic" data-mv="' + i + ',1" aria-label="Bajar la sección"' + (i < B.length - 1 ? '' : ' disabled') + '>↓</button><button type="button" class="gdo-ic q" data-sq="' + i + '" aria-label="Borrar la sección">✕</button></div>' +
      b.p.map(function(q, j){
        if(q.t !== 't') return '<textarea class="gdo-x" data-x="' + i + ',' + j + '" rows="1" placeholder="Escribe aquí. Una línea que empieza con «- » sale como lista." aria-label="Texto">' + esc(q.v) + '</textarea>';
        var nc = Math.max.apply(null, q.v.map(function(f){ return f.length; }).concat([1]));
        return '<div class="gdo-tw" data-tb="' + i + ',' + j + '"><table class="gdo-t"><thead><tr><th class="m"><button type="button" data-tq="1" title="Borrar la tabla" aria-label="Borrar la tabla">🗑</button></th>' + Array.apply(null, { length:nc }).map(function(_, k){ return '<th style="min-width:' + (nc > 6 ? 110 : 150) + 'px">' + gdoCE('data-c="0,' + k + '"', (q.v[0] || [])[k]) + (nc > 1 ? '<button type="button" class="gdo-ic q" data-cq="' + k + '" style="margin:0 6px 6px;height:24px;min-width:24px;font-size:11px" title="Borrar la columna" aria-label="Borrar la columna">✕</button>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
          q.v.slice(1).map(function(f, r){ return '<tr><td class="m"><div><button type="button" data-fa="' + (r + 1) + '" title="Agregar una fila debajo" aria-label="Agregar una fila debajo">＋</button><button type="button" data-fq="' + (r + 1) + '" title="Borrar la fila" aria-label="Borrar la fila">✕</button></div></td>' + Array.apply(null, { length:nc }).map(function(_, k){ return '<td>' + gdoCE('data-c="' + (r + 1) + ',' + k + '"', f[k]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div><div class="gdo-mas"><button type="button" class="gdo-ic" data-ff="' + i + ',' + j + '">＋ Fila</button><button type="button" class="gdo-ic" data-cc="' + i + ',' + j + '">＋ Columna</button></div>';
      }).join('') +
      '<div class="gdo-mas"><button type="button" class="gdo-ic" data-ax="' + i + '">＋ Texto</button><button type="button" class="gdo-ic" data-at="' + i + '">＋ Tabla</button><button type="button" class="gdo-ic" data-as="' + i + '">＋ Sección debajo</button></div></section>';
  }).join('') + (B.length ? '' : '<div class="acciones"><button type="button" class="bt" data-as="-1">＋ Agregar una sección</button></div>') + '</div>';
  var ta = function(t){ t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }, re = function(){ gdoCambio(); var y = window.scrollY; gdoSecciones(); window.scrollTo(0, y); }, on = function(a, fn){ Array.prototype.forEach.call(c.querySelectorAll('[' + a + ']'), function(b){ b.onclick = function(){ fn(b.getAttribute(a), b); }; }); }, par = function(s){ s = s.split(','); return [+s[0], +s[1]]; };
  Array.prototype.forEach.call(c.querySelectorAll('.gdo-x'), ta); gdoPegaTexto(c);
  c.oninput = function(e){ var x = e.target, a; if((a = x.getAttribute('data-h')) != null){ var b = B[+a]; if(pr) b.hp = x.value; else { b.ho = x.value; b.hoe = x.value; if(b.ad) b.hp = x.value; } }
    else if((a = x.getAttribute('data-x'))){ a = par(a); B[a[0]].p[a[1]].v = x.value; ta(x); } else if((a = x.getAttribute('data-c'))){ var t = par(x.closest('[data-tb]').getAttribute('data-tb')), q = par(a), v = B[t[0]].p[t[1]].v; (v[q[0]] = v[q[0]] || [])[q[1]] = gdoTxtDe(x); } else return; gdoCambio(); };
  var orden = function(){ if(pr) B.forEach(function(b, i){ b.o = i; }); };
  on('data-mv', function(s){ var a = par(s), x = B.splice(a[0], 1)[0]; B.splice(a[0] + a[1], 0, x); orden(); re(); });
  on('data-sq', function(i){ var b = B[+i]; (gdoBlqVacio(b) ? Promise.resolve(true) : confirmar('¿Borrar «' + (gdoSinNum(pr ? b.hp : b.ho || b.hp) || 'esta sección') + '»?', 'Se borra con todo su texto.', { si:'Borrar', mal:true })).then(function(s){ if(s){ B.splice(B.indexOf(b), 1); re(); } }); });
  on('data-ax', function(i){ B[+i].p.push({ t:'x', v:'' }); re(); }); on('data-at', function(i){ B[+i].p.push({ t:'t', v:[['Columna 1', 'Columna 2'], ['', '']] }); re(); });
  on('data-as', function(i){ B.splice(+i + 1, 0, { id:gdoId(), hp:'', ho:'', s:'', sf:1, o:i > -1 && B[+i] ? B[+i].o + 0.5 : 0, p:[{ t:'x', v:'' }] }); orden(); re(); var h = $('gdo-cu').querySelector('[data-h="' + (+i + 1) + '"]'); if(h) h.focus(); });
  on('data-ff', function(s){ var a = par(s), v = B[a[0]].p[a[1]].v; v.push((v[0] || ['']).map(function(){ return ''; })); re(); }); on('data-cc', function(s){ var a = par(s); B[a[0]].p[a[1]].v.forEach(function(f){ f.push(''); }); re(); });
  var tb = function(b){ var t = par(b.closest('[data-tb]').getAttribute('data-tb')); return [B[t[0]].p, t[1]]; };
  on('data-fa', function(r, b){ var t = tb(b), v = t[0][t[1]].v; v.splice(+r + 1, 0, v[0].map(function(){ return ''; })); re(); }); on('data-fq', function(r, b){ var t = tb(b); t[0][t[1]].v.splice(+r, 1); re(); }); on('data-cq', function(k, b){ var t = tb(b); t[0][t[1]].v.forEach(function(f){ f.splice(+k, 1); }); re(); });
  on('data-tq', function(_, b){ confirmar('¿Borrar esta tabla?', 'Se borra con todas sus filas.', { si:'Borrar', mal:true }).then(function(s){ if(s){ var t = tb(b); t[0].splice(t[1], 1); re(); } }); });
}
/* ── la matriz IPERC, en su formato o en el de OBRASST ── */
function gdoIpColumnas(d){ var mi = d.met === 'ds024'; return GDO_IPC.filter(function(c){ return mi ? !/^(i|r)\.[abcds]$/.test(c[0]) : !/^(i|r)\.n$/.test(c[0]); }); }
function gdoMatriz(){
  var c = $('gdo-cu'), ed = GDO.ed, d = ed.d, pr = d.formato === 'propio', C = pr ? null : gdoIpColumnas(d), W = pr ? ipProAnchos(d.pro.cols.map(function(x){ return x.n; }), d.filas.slice(0, 80).map(function(f, i){ return d.pro.cols.map(function(_, k){ return ipProVal(d, f, k); }); })) : null;
  var cab = pr ? '<tr><th class="m">Fila</th>' + d.pro.cols.map(function(x, i){ return '<th style="min-width:' + Math.round(Math.max(54, W[i] * 8)) + 'px">' + gdoCE('data-hc="' + i + '"', x.n) + '<select data-hf="' + i + '" aria-label="Qué es esta columna" title="Qué es esta columna">' + GDO_CAMPO.map(function(q){ return '<option value="' + q[0] + '"' + (q[0] === x.f ? ' selected' : '') + '>' + q[1] + '</option>'; }).join('') + '</select><button type="button" class="gdo-ic q" data-hq="' + i + '" style="margin:0 5px 6px;height:24px;font-size:11px">Borrar</button></th>'; }).join('') + '</tr>'
    : '<tr class="gr"><th class="m"></th>' + [[8, 'El peligro'], [d.met === 'ds024' ? 2 : 6, 'Evaluación inicial'], [5, 'Medidas de control'], [d.met === 'ds024' ? 2 : 6, 'Después de los controles'], [1, '']].map(function(g){ return '<th colspan="' + g[0] + '">' + g[1] + '</th>'; }).join('') + '</tr><tr><th class="m">Fila</th>' + C.map(function(x){ return '<th style="min-width:' + x[2] + 'px;padding:7px 8px" title="' + esc((GDO_CAMPO.filter(function(q){ return q[0] === x[0]; })[0] || ['', ''])[1]) + '">' + esc(x[1]) + '</th>'; }).join('') + '</tr>';
  c.innerHTML = '<div class="fila-c" style="gap:10px;align-items:end;margin:0 0 8px;display:flex;flex-wrap:wrap"><div class="campo" style="margin:0;min-width:240px"><label for="gdo-met">Cómo se evalúa</label><select id="gdo-met"><option value="rm050">Probabilidad × severidad (R.M. 050-2013-TR)</option><option value="ds024"' + (d.met === 'ds024' ? ' selected' : '') + '>Alto, medio o bajo (D.S. 024-2016-EM)</option></select></div>' +
    '<span class="ayuda" style="flex:1 1 240px">' + (pr ? 'Son tus columnas y tus títulos. Debajo de cada una dice qué dato es: así la app también lo entiende.' : 'A, B, C, D y S van del 1 al 3; el nivel se calcula solo.') + '</span>' + (pr ? '<button type="button" class="bt sec chico" id="gdo-hc">＋ Columna</button>' : '') + '<button type="button" class="bt sec chico" id="gdo-xls">⬇ Excel</button><button type="button" class="bt sec chico" id="gdo-ff">＋ Fila</button></div>' +
    '<div class="gdo-tw alta"><table class="gdo-t"><thead>' + cab + '</thead><tbody id="gdo-tb"></tbody></table></div><p class="ayuda" id="gdo-nf"></p>';
  gdoFilasPinta(); gdoPegaTexto(c);
  c.oninput = function(e){ var x = e.target, a; if((a = x.getAttribute('data-hc')) != null){ d.pro.cols[+a].n = gdoTxtDe(x).replace(/\n/g, ' '); gdoCambio(); return; } a = x.getAttribute && x.getAttribute('data-c'); if(!a) return; a = a.split('|'); var f = d.filas[+a[0]], v = gdoTxtDe(x), k; if(!f) return; if(pr){ k = d.pro.cols[+a[1]].f; f.x = f.x || []; f.x[+a[1]] = v; if(k) gdoIpPon(d, f, k, v, +a[1]); } else { k = a[1]; gdoIpPon(d, f, k, v); } if(/^(i|r)\./.test(k)) gdoNivPinta(+a[0]); gdoCambio(); };
  c.onclick = function(e){ var b = e.target.closest && e.target.closest('button'), a; if(!b) return;
    if((a = b.getAttribute('data-fa')) != null || b.id === 'gdo-ff'){ if(d.filas.length >= IPL_TOPE){ toast('Hasta ' + IPL_TOPE + ' filas por matriz.'); return; } var i = a == null ? d.filas.length : +a + 1, u = d.filas[i - 1] || {}, n = { id:ipId(), ini:{}, res:{}, ctl:{}, x:[] }; ['proc', 'act', 'tar'].forEach(function(k){ if(u[k]) gdoIpPon(d, n, k, u[k]); }); d.filas.splice(i, 0, n); gdoCambio(); gdoFilasPinta(); var t = $('gdo-f' + i); if(t){ t.scrollIntoView({ block:'center' }); var z = t.querySelectorAll('[contenteditable]')[u.act ? 3 : 0]; if(z) z.focus({ preventScroll:true }); } }
    else if((a = b.getAttribute('data-fq')) != null){ var f = d.filas[+a]; d.filas.splice(+a, 1); gdoCambio(); gdoFilasPinta(); gdoDeshacer('Fila borrada.', function(){ d.filas.splice(+a, 0, f); gdoCambio(); gdoFilasPinta(); }); }
    else if((a = b.getAttribute('data-hq')) != null) confirmar('¿Borrar la columna «' + d.pro.cols[+a].n + '»?', 'Sale de tu formato en todas las filas.', { si:'Borrar', mal:true }).then(function(s){ if(!s) return; d.pro.cols.splice(+a, 1); d.filas.forEach(function(f){ if(f.x) f.x.splice(+a, 1); }); gdoCambio(); gdoMatriz(); });
    else if(b.id === 'gdo-hc'){ d.pro.cols.push({ n:'Columna nueva', f:'' }); gdoCambio(); gdoMatriz(); var w = c.querySelector('.gdo-tw'); w.scrollLeft = w.scrollWidth; }
    else if(b.id === 'gdo-xls'){ Promise.all([cargarEvPDF(), ipkwCtx(false)]).then(function(r){ var P = gdoPaquete(ed).d; bajarBlob(iplXls(P, r[1]), nombreArchivo(gdoNombre(gdoTipo('iperc'), P)) + '.xlsx'); }).catch(function(){ toast('No se pudo armar el Excel.'); }); } };
  c.onchange = function(e){ var x = e.target, a; if(x.id === 'gdo-met'){ d.met = x.value; d.sig = d.met === 'ds024' ? 'M' : 'mod'; gdoCambio(); gdoMatriz(); return; } if((a = x.getAttribute('data-hf')) != null){ var k = x.value; d.pro.cols.forEach(function(q, i){ if(k && q.f === k && i !== +a) q.f = ''; }); d.pro.cols[+a].f = k; if(k) d.filas.forEach(function(f){ gdoIpPon(d, f, k, (f.x || [])[+a] || '', +a); }); gdoCambio(); gdoMatriz(); } };
}
function gdoDeshacer(t, fn){ var v = $('gdo-des'); if(v) v.remove(); v = document.createElement('div'); v.id = 'gdo-des'; v.setAttribute('role', 'status'); v.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9990;background:#0B2A3A;color:#fff;border-radius:99px;padding:10px 12px 10px 18px;display:flex;gap:12px;align-items:center;box-shadow:0 8px 24px rgba(0,0,0,.25)'; v.innerHTML = '<span>' + esc(t) + '</span><button type="button" class="bt chico">Deshacer</button>'; document.body.appendChild(v); v.querySelector('button').onclick = function(){ v.remove(); fn(); }; setTimeout(function(){ if(v.isConnected) v.remove(); }, 7000); }
function gdoFilasPinta(){
  var ed = GDO.ed, d = ed.d, pr = d.formato === 'propio', C = pr ? null : gdoIpColumnas(d), t = $('gdo-tb'); if(!t) return;
  t.innerHTML = d.filas.map(function(f, i){
    return '<tr id="gdo-f' + i + '"><td class="m"><div><span>' + (i + 1) + '</span><button type="button" data-fa="' + i + '" title="Agregar una fila debajo" aria-label="Agregar una fila debajo de la ' + (i + 1) + '">＋</button><button type="button" data-fq="' + i + '" title="Borrar la fila" aria-label="Borrar la fila ' + (i + 1) + '">✕</button></div></td>' +
      (pr ? d.pro.cols.map(function(c, k){ if(c.f === 'num') return '<td class="auto">' + (i + 1) + '</td>'; if(IP_PRO_AUTO.test(c.f) && iplEv(c.f.charAt(0) === 'i' ? f.ini : f.res, d.met, d.sig)) return gdoNivTd(d, f, c.f.charAt(0), c.f, k); return '<td' + (/^(i|r)\.|^num$|^rut$/.test(c.f) ? ' class="c"' : '') + '>' + gdoCE('data-c="' + i + '|' + k + '"', (f.x || [])[k]) + '</td>'; }).join('')
        : C.map(function(c){ if(/\.niv$/.test(c[0])) return gdoNivTd(d, f, c[0].charAt(0), c[0]); return '<td' + (c[2] < 70 ? ' class="c"' : '') + '>' + gdoCE('data-c="' + i + '|' + c[0] + '"', c[0] === 'rut' ? f.rut || 'R' : String(gdoIpVal(d, f, c[0]))) + '</td>'; }).join('')) + '</tr>'; }).join('') || '<tr><td class="m"></td><td colspan="30" style="padding:20px">Sin filas: toca «＋ Fila».</td></tr>';
  $('gdo-nf').textContent = d.filas.length + (d.filas.length === 1 ? ' fila' : ' filas') + (d.filas.length >= IPL_TOPE ? ' (el tope por matriz)' : '');
}
function gdoNivTd(d, f, q, campo, k){ var ev = iplEv(q === 'i' ? f.ini : f.res, d.met, d.sig), n = ev && ev.niv, tx = !ev ? '—' : k == null ? n.n + (ev.nr ? ' · ' + ev.nr : '') : ipProVal(d, f, k); return '<td class="auto" data-niv="' + campo + '"' + (k == null ? '' : ' data-nk="' + k + '"') + (n && /niv$/.test(campo) ? ' style="background:' + n.f + ';color:' + n.t + '"' : '') + '>' + esc(tx) + '</td>'; }
function gdoNivPinta(i){ var tr = $('gdo-f' + i), d = GDO.ed.d, f = d.filas[i]; if(!tr) return; Array.prototype.forEach.call(tr.querySelectorAll('[data-niv]'), function(td){ var c = td.getAttribute('data-niv'), k = td.getAttribute('data-nk'), x = document.createElement('tbody'); x.innerHTML = '<tr>' + gdoNivTd(d, f, c.charAt(0), c, k == null ? null : +k) + '</tr>'; td.replaceWith(x.querySelector('td')); }); }

/* ══ 9 · LAS PESTAÑAS: estándares, procedimientos y otros documentos ══ */
function gdoLista(caja, v){
  gdoCss(); cargando(caja); document.body.classList.remove('gdo-ancho');
  gdoCargar().then(function(){ var L = gdoTipos().filter(function(t){ return t.v === v; }); return Promise.all([gdoTraer(true), traer('sst_doc', '&hoja=in.(' + L.map(function(t){ return t.c; }).join(',') + ')&select=id,hoja,nombre,url,nota,creado&order=creado.desc', 400)]).then(function(r){ if(caja.isConnected && VISTA.actual === v) gdoListaPinta(caja, v, L, r[0], r[1] || []); }); }).catch(function(e){ fallo(caja, e); });
  VISTA.recargar = function(){ gdoLista(caja, v); };
}
function gdoListaPinta(caja, v, L, D, A){
  var T = L[0], ac = $('acciones'), otros = v === 'sig-otros';
  if(ac) ac.innerHTML = '<button type="button" class="bt sec" id="gdo-n">' + (otros ? '＋ Agregar un tipo de documento' : '＋ Nuevo') + '</button><button type="button" class="bt" id="gdo-s">⬆ Subir ' + (otros ? 'los míos' : 'el mío') + '</button>';
  if($('gdo-n')) $('gdo-n').onclick = function(){ if(otros) gdoTipoNuevo(); else gdoNuevo(T.k); }; if($('gdo-s')) $('gdo-s').onclick = function(){ gdoIr(otros ? '' : T.k); };
  caja.innerHTML = L.map(function(t){
    var mios = D.filter(function(d){ return d.t === t.k; }), pub = {}; mios.forEach(function(d){ if(d.pub) pub[d.pub.id] = 1; }); var arch = A.filter(function(x){ return x.hoja === t.c && x.url && !pub[x.id]; });
    var f = mios.map(function(d){ var E = d.pub ? (d.cam ? ['ojo', 'Cambios sin publicar'] : ['ok', 'Publicado']) : ['gris', 'Borrador']; return '<div class="gdo-li"><div><b>' + esc(d.tit) + '</b><small>' + [d.cod ? esc(d.cod) : 'sin código', 'versión ' + esc(d.ver), esc(ipDma(d.fecha)), d.formato === 'propio' && t.pl ? 'con tu formato' : ''].filter(Boolean).join(' · ') + '</small></div><span class="pill ' + E[0] + '">' + E[1] + '</span><div class="acciones"><button type="button" class="bt chico" data-ed="' + d._fila + '">Editar</button>' + (d.pub && d.pub.url ? '<a class="bt sec chico" href="' + esc(d.pub.url) + '" target="_blank" rel="noopener">PDF</a>' : '') + '<button type="button" class="bt sec chico" data-qu="' + d._fila + '">Quitar</button></div></div>'; }).join('') +
      arch.map(function(x){ return '<div class="gdo-li"><div><b>' + esc(x.nombre || t.n) + '</b><small>Archivo subido tal cual · ' + esc(ipDma(String(x.creado).slice(0, 10))) + '</small></div><div class="acciones"><a class="bt sec chico" href="' + esc(x.url) + '" target="_blank" rel="noopener">Abrir</a><button type="button" class="bt sec chico" data-qa="' + esc(x.id) + '">Quitar</button></div></div>'; }).join('');
    return '<div class="tarj" style="margin:0 0 14px"><div class="tarj-cab"><div><h2>' + t.ic + ' ' + esc(t.propio ? t.n : t.nn || t.n) + '</h2><p class="sub">' + (mios.length + arch.length ? 'Los publicados los abre su cartel QR y los lee tu gente en la app.' : 'Todavía no hay ninguno.') + '</p></div><div class="acciones">' + (otros ? '<button type="button" class="bt sec chico" data-nu="' + t.k + '">＋ Nuevo</button><button type="button" class="bt sec chico" data-su="' + t.k + '">⬆ Subir</button>' + (t.propio ? '<button type="button" class="bt sec chico" data-te="' + t.k + '">Cambiar nombre</button>' : '') : '') + '<button type="button" class="bt sec chico" data-ir-qr="1">▣ Cartel QR</button></div></div><div class="tarj-cuerpo" style="padding:0">' + f + '</div></div>'; }).join('') +
    (otros ? '<p class="ayuda">Agrega los que tu empresa considere en su gestión: el manual del sistema, el plan de calidad, el código de conducta… Cada tipo tiene su carpeta y su cartel QR.</p>' : '');
  var on = function(a, fn){ Array.prototype.forEach.call(caja.querySelectorAll('[' + a + ']'), function(b){ b.onclick = function(){ fn(b.getAttribute(a)); }; }); }, re = function(){ GDO.filas = null; gdoLista(caja, v); };
  on('data-ed', function(i){ var d = D.filter(function(x){ return x._fila === i; })[0]; if(d) gdoAbrir(d.t, d, i); }); on('data-nu', gdoNuevo); on('data-su', gdoIr); on('data-ir-qr', function(){ navegar('qr'); }); on('data-te', gdoTipoNuevo);
  on('data-qu', function(i){ var d = D.filter(function(x){ return x._fila === i; })[0]; if(!d) return; confirmar('¿Quitar «' + d.tit + '»?', d.pub ? 'También sale de su carpeta, de su cartel QR y de la app.' : 'Es un borrador: todavía no está publicado.', { si:'Quitar', mal:true }).then(function(s){ if(!s) return; Promise.all([sbDelP('sst_doc?id=eq.' + encodeURIComponent(i)), d.pub ? sbDelP('sst_doc?id=eq.' + encodeURIComponent(d.pub.id)) : null]).then(function(){ toast('Quitado'); re(); }, function(e){ toast('No se pudo quitar. ' + porQueFallo(e)); }); }); });
  on('data-qa', function(i){ var x = A.filter(function(y){ return String(y.id) === i; })[0]; if(x) quitarDocP({ id:x.id, hoja:x.hoja, nombre:x.nombre }); });
}
/* un tipo de documento de la empresa: su nombre; tiene su carpeta y su cartel */
function gdoTipoNuevo(k){
  var x = k ? GDO.cfg.tipos.filter(function(t){ return t.k === k; })[0] : null; if(!x && GDO.cfg.tipos.length >= 12){ toast('Hasta 12 tipos propios.'); return; }
  preguntar(x ? 'Cambiar su nombre' : 'Un tipo de documento de tu gestión', 'Así se llamará su carpeta y su cartel QR.', { etiqueta:'Nombre', placeholder:'Manual del sistema integrado', valor:x ? x.n : '', maximo:60, minimo:3, corto:'Escribe un nombre de 3 letras o más.' }, { si:'Guardar' }).then(function(n){ if(!n) return; n = ipTx(n, 60); if(x) x.n = n; else GDO.cfg.tipos.push({ k:'gst-' + Math.random().toString(36).slice(2, 10), n:n, ic:'📄' }); gdoCfgGuardar().then(function(){ toast('Guardado'); if(VISTA.recargar) VISTA.recargar(); }, function(e){ GDO.cfg = null; toast('No se pudo guardar. ' + porQueFallo(e)); }); });
}
/* qué considera la empresa en su gestión: lo que no, sale del resumen (no se borra nada) */
function gdoPersonaliza(tarj){
  gdoCargar().then(function(){
    abrirHoja('Qué considera tu gestión', 'Lo que desmarques sale del resumen; no se borra nada', '<div class="gdo-op">' + tarj.map(function(t){ return '<label class="chk"><input type="checkbox" data-no="' + esc(t.id) + '"' + (GDO.cfg.no.indexOf(t.id) < 0 ? ' checked' : '') + '> ' + t.ic + ' ' + esc(t.n) + '</label>'; }).join('') + '</div><h3 style="font-size:15px;margin:18px 0 6px">Tus tipos de documento</h3>' + (GDO.cfg.tipos.length ? '<ul class="ges-l">' + GDO.cfg.tipos.map(function(x){ return '<li>' + esc(x.n) + '</li>'; }).join('') + '</ul>' : '<p class="ayuda" style="margin:0">Todavía ninguno propio.</p>') + '<button type="button" class="bt sec chico" id="gdp-t" style="margin-top:8px">＋ Agregar un tipo de documento</button><div class="msg" id="gdp-ms"></div>', '<button type="button" class="bt" id="gdp-ok">Guardar</button>', { sinFoco:true });
    $('gdp-t').onclick = function(){ cerrarHoja(); setTimeout(function(){ navegar('sig-otros'); gdoTipoNuevo(); }, 80); };
    $('gdp-ok').onclick = function(){ var b = this; b.disabled = true; GDO.cfg.no = [].slice.call(document.querySelectorAll('[data-no]')).filter(function(i){ return !i.checked; }).map(function(i){ return i.getAttribute('data-no'); }); gdoCfgGuardar().then(function(){ cerrarHoja(); if(VISTA.actual === 'sig-res') navegar('sig-res'); }, function(e){ b.disabled = false; $('gdp-ms').className = 'msg mal'; $('gdp-ms').textContent = 'No se pudo guardar. ' + porQueFallo(e); }); };
  }, function(){ toast('No se pudo abrir. Inténtalo otra vez.'); });
}
