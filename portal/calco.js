/* portal/calco.js · EL FORMATO DE LA EMPRESA, IGUALITO (25/12/2026) · lo usan la web y la app (la app lo pide a portal/calco.js, como pdf.js)
   Marcelo: «el formato que suba tiene que ser igualito, no me modifiques nada, ni el tamaño de las celdas… los ítems, los datos, las firmas, el código, la
   versión, el logo, horizontal o vertical… previsualizarlo antes de aceptar y ver si subieron todos sus ítems».
   El PDF original no se rehace: es el fondo, tal cual (pdf-lib escribe encima). Aquí se averigua DÓNDE va cada cosa: la fila de cada punto, las columnas donde se
   marca (C·NC·NA, Sí·No, o los días), los datos (fecha, placa, operador…) y las firmas. Se ve lleno con un ejemplo, se corrige arrastrando y se aprueba.
   Un «calco» (cal): { v:1, url, pg:[{w,h}], col:[{k,x}] | dia:[{d,x}], tipo:'opc'|'sem'|'mes', it:[{p,y,h}|null] (uno por punto, en su orden), ob:{x,w}|null,
   da:[{k,p,x,y,w,s,t?}], fi:[{r,p,x,y,w,h}] }. Medidas en puntos de PDF, desde arriba a la izquierda, como se ve la hoja. */
var CALCO = { S:2 };
var CALCO_DATOS = [['fecha', 'Fecha', /^fecha( de (la )?(inspeccion|revision|uso))?$/], ['hora', 'Hora', /^hora( de (la )?inspeccion)?$/], ['codigo', 'Código del equipo', /^(codigo|cod|n|nro|numero|codigo interno)( del? (equipo|la herramienta|herramienta|vehiculo|maquina))?$|^placa$|^equipo n$|^tag$/], ['tipo', 'Equipo', /^(equipo|herramienta|tipo( de (equipo|herramienta|vehiculo))?|maquina|vehiculo|descripcion( del equipo)?)$/],
  ['marca', 'Marca', /^marca$/], ['modelo', 'Modelo', /^modelo$/], ['marcam', 'Marca y modelo', /^marca (y )?modelo$/], ['serie', 'N.° de serie', /^(n |nro |numero )?(de )?serie$/], ['obra', 'Obra', /^(obra|proyecto|obra o proyecto|nombre de la obra)$/], ['empresa', 'Empresa', /^(empresa|contratista|razon social|empresa contratista)$/],
  ['frente', 'Frente o ubicación', /^(frente|area|lugar|ubicacion|area o frente|frente de trabajo|lugar de (trabajo|la inspeccion)|zona|sector)$/], ['op', 'Quien inspecciona', /^(operador|operario|conductor|nombre del? (operador|operario|conductor|trabajador|inspector)|inspeccionado por|realizado por|inspector|responsable de la inspeccion|usuario)$/], ['cargo', 'Su cargo', /^(cargo|puesto|cargo del inspector)$/],
  ['sst', 'Supervisor de SST', /^(supervisor( de)? (sst|ssoma|seguridad)|prevencionista)$/], ['prod', 'Responsable de producción', /^(supervisor|capataz|residente|supervisor inmediato|responsable del area|jefe inmediato)$/], ['nota', 'Observaciones', /^(observaciones?( generales)?|comentarios?|notas?|recomendaciones)$/], ['turno', 'Turno', /^turno$/]];
var CALCO_FI = [['op', 'Firma de quien inspecciona'], ['prod', 'Firma de Producción'], ['sst', 'Firma de SST']];
function _cN(s){ s = String(s || ''); try{ s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }catch(_n){} return s.toLowerCase().replace(/[°º#]/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim(); }
function _cE(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(q){ return '&#' + q.charCodeAt(0) + ';'; }); }
function _cJs(){ return typeof pdfjsA === 'function' ? pdfjsA() : pdfjsP(); }
function _cBase(){ return /\/portal\/[^\/]*$/.test(location.pathname) || typeof YO === 'object' && !document.getElementById('p-emp-home') ? '' : 'portal/'; }
function _cLib(){
  if(window.PDFLib) return Promise.resolve(window.PDFLib); if(CALCO.lib) return CALCO.lib;
  CALCO.lib = new Promise(function(ok, mal){ var s = document.createElement('script'); s.src = _cBase() + 'pdflib/pdf-lib.min.js?v=1.17.1'; s.onload = function(){ window.PDFLib ? ok(window.PDFLib) : mal('pdflib'); }; s.onerror = function(){ mal('pdflib'); }; document.head.appendChild(s); });
  CALCO.lib.catch(function(){ CALCO.lib = null; }); return CALCO.lib;
}
/* una foto o un escaneo → un PDF de una hoja, sin tocar la imagen (A4 de pie o echada, según la foto) */
function calcoDeFoto(file){
  return Promise.all([_cLib(), new Promise(function(ok, mal){ var u = URL.createObjectURL(file), im = new Image(); im.onload = function(){ var k = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(function(b){ b ? b.arrayBuffer().then(function(ab){ ok({ ab:ab, w:c.width, h:c.height }); }) : mal('foto'); }, 'image/jpeg', .9); }; im.onerror = function(){ mal('foto'); }; im.src = u; })]).then(function(z){
    return z[0].PDFDocument.create().then(function(d){ return d.embedJpg(z[1].ab).then(function(j){ var ec = z[1].w > z[1].h, W = ec ? 841.89 : 595.28, H = ec ? 595.28 : 841.89, k = Math.min(W / z[1].w, H / z[1].h), w = z[1].w * k, h = z[1].h * k, p = d.addPage([W, H]); p.drawImage(j, { x:(W - w) / 2, y:(H - h) / 2, width:w, height:h }); return d.save(); }); }); });
}
/* ── leer la hoja: sus letras (con su sitio) y su dibujo (para encontrar las líneas) ── */
function calcoHojas(bytes, max){
  return _cJs().then(function(L){ return L.getDocument({ data:new Uint8Array(bytes).slice(), isEvalSupported:false }).promise; }).then(function(pdf){
    var out = [], n = Math.min(pdf.numPages, max || 6), cad = Promise.resolve();
    for(var i = 1; i <= n; i++) (function(i){ cad = cad.then(function(){ return pdf.getPage(i); }).then(function(pg){
      var v = pg.getViewport({ scale:1 }), V = pg.getViewport({ scale:CALCO.S }), c = document.createElement('canvas'); c.width = Math.ceil(V.width); c.height = Math.ceil(V.height); var g = c.getContext('2d', { willReadFrequently:true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      return pg.render({ canvasContext:g, viewport:V }).promise.then(function(){ return pg.getTextContent(); }).then(function(t){
        var T = []; (t.items || []).forEach(function(it){ if(!String(it.str || '').trim()) return; var m = it.transform, a = v.transform, x = a[0] * m[4] + a[2] * m[5] + a[4], y = a[1] * m[4] + a[3] * m[5] + a[5], h = Math.hypot(m[2], m[3]) || it.height || 8, vx = a[0] * m[0] + a[2] * m[1], vy = a[1] * m[0] + a[3] * m[1]; if(Math.abs(vy) > Math.abs(vx) * 2){ var up = vy < 0, le = it.width; T.push({ s:it.str, x:up ? x - h : x, y:(up ? y - le / 2 : y + le / 2) + h * .35, w:h, h:h, r:1, yb:up ? y : y + le }); return; } T.push({ s:it.str, x:x, y:y, w:it.width, h:h }); });
        var d = g.getImageData(0, 0, c.width, c.height).data, gr = new Uint8Array(c.width * c.height); for(var q = 0, z = 0; q < d.length; q += 4) gr[z++] = (d[q] * 3 + d[q + 1] * 6 + d[q + 2]) / 10;
        out.push({ w:v.width, h:v.height, seg:_cSeg(T), gr:gr, W:c.width, H:c.height, cv:c }); }); }); })(i);
    return cad.then(function(){ out.total = pdf.numPages; return out; });
  });
}
/* los trozos de texto de cada renglón, partidos donde hay un espacio grande */
function _cSeg(T){
  var R = []; T.slice().sort(function(a, b){ return a.y - b.y || a.x - b.x; }).forEach(function(t){ var r = R[R.length - 1]; if(r && Math.abs(r.y - t.y) < Math.max(2, t.h * .35)) r.l.push(t); else R.push({ y:t.y, l:[t] }); });
  var S = []; R.forEach(function(r){ var c = null; r.l.sort(function(a, b){ return a.x - b.x; }).forEach(function(t){ var gap = c ? t.x - (c.x + c.w) : 99; if(c && !t.r && !c.r && gap < Math.max(4, t.h * .75)){ c.s += (gap > t.h * .12 && !/\s$/.test(c.s) ? ' ' : '') + t.s; c.w = t.x + t.w - c.x; c.h = Math.max(c.h, t.h); } else { c = { s:t.s, x:t.x, y:t.y, w:t.w, h:t.h, r:t.r, yb:t.yb }; S.push(c); } }); });
  S.forEach(function(s){ s.s = s.s.replace(/\s+/g, ' ').trim(); s.n = _cN(s.s); }); return S;
}
/* desde un punto, hasta la línea más cercana en una dirección (en puntos); las letras no cuentan como línea */
function _cOsc(P, x, y){ x = Math.round(x * CALCO.S); y = Math.round(y * CALCO.S); return x >= 0 && y >= 0 && x < P.W && y < P.H && P.gr[y * P.W + x] < 200; }
function _cEsLinea(P, x, y, vert, largo){ var n = 0, m = 0, i, d = largo; for(i = -d; i <= d; i += .5){ if(vert ? (_cOsc(P, x, y + i) || _cOsc(P, x + .5, y + i) || (P.foto && (_cOsc(P, x + 1, y + i) || _cOsc(P, x - .5, y + i)))) : (_cOsc(P, x + i, y) || _cOsc(P, x + i, y + .5) || (P.foto && (_cOsc(P, x + i, y + 1) || _cOsc(P, x + i, y - .5))))){ n++; m = Math.max(m, n); } else n = 0; } return m >= largo * 4 * .96; }
function _cRayo(P, x, y, dx, dy, tope){ for(var i = 1; i <= tope; i += .5){ var a = x + dx * i, b = y + dy * i; if(a <= 1 || b <= 1 || a >= P.w - 1 || b >= P.h - 1) return i; if(_cOsc(P, a, b) && _cEsLinea(P, a, b, !!dx, dx ? 5 : 9)) return i; } return tope; }
function _cCelda(P, x, y){ var l = _cRayo(P, x, y, -1, 0, P.w), r = _cRayo(P, x, y, 1, 0, P.w), t = _cRayo(P, x, y, 0, -1, P.h), b = _cRayo(P, x, y, 0, 1, P.h); return { x:x - l, y:y - t, w:l + r, h:t + b }; }
function _cVacia(P, x, y){ if(x > P.w - 20) return null; var c = _cCelda(P, x, y); return c.w > 24 && c.h > 9 && c.h < 130 && !P.seg.some(function(o){ var m = o.y - o.h * .35; return o.x + o.w > c.x + 1 && o.x < c.x + c.w && m > c.y && m < c.y + c.h; }) ? c : null; }
/* ── averiguar dónde va cada cosa ── */
var _C_OP = { c:'C', cumple:'C', conforme:'C', si:'C', ok:'C', b:'C', bueno:'C', bien:'C', bc:'C', buen:'C', 'buen estado':'C', 'si cumple':'C', aprobado:'C', nc:'NC', 'no cumple':'NC', 'no conforme':'NC', no:'NC', m:'NC', malo:'NC', mal:'NC', 'mal estado':'NC', desaprobado:'NC', na:'NA', 'n a':'NA', 'no aplica':'NA', np:'NA', r:'R', regular:'R' };
var _C_DIA = { l:1, lu:1, lun:1, lunes:1, m:0, ma:2, mar:2, martes:2, mi:3, mie:3, x:3, miercoles:3, j:4, ju:4, jue:4, jueves:4, v:5, vi:5, vie:5, viernes:5, s:6, sa:6, sab:6, sabado:6, d:7, do:7, dom:7, domingo:7 };
function _cColumnas(H){
  var mej = null;
  H.forEach(function(P, p){ P.seg.forEach(function(s0){
    var fila = P.seg.filter(function(s){ return Math.abs(s.y - s0.y) < 7; }).sort(function(a, b){ return a.x - b.x; }), op = {}, D = [], N = [];
    fila.forEach(function(s){ var c = s.x + s.w / 2, k = _C_OP[s.n]; if(k && !op[k]) op[k] = c; if(s.n in _C_DIA) D.push({ n:s.n, x:c }); if(/^\d{1,2}$/.test(s.n) && +s.n >= 1 && +s.n <= 31) N.push({ d:+s.n, x:c }); });
    var dias = null, v = 0; if(D.length >= 5){ var u = 0; dias = D.map(function(q){ var d = _C_DIA[q.n]; if(!d) d = u === 1 ? 2 : (u === 2 ? 3 : 2); u = d; return { d:d, x:q.x }; }); dias = dias.filter(function(q, i){ return !i || q.d > dias[i - 1].d; }); if(dias.length >= 5) v = 20 + dias.length; }
    var nu = N.filter(function(q, i){ return !i || q.d === N[i - 1].d + 1; }); if(nu.length >= 7 && 20 + nu.length > v){ dias = nu; v = 20 + nu.length; }
    var o = Object.keys(op).length; if(!v && op.C && op.NC) v = o * 3;
    if(v && (!mej || v > mej.v)) mej = v > 20 ? { v:v, p:p, y:s0.y, tipo:dias[dias.length - 1].d > 7 ? 'mes' : 'sem', dia:dias } : { v:v, p:p, y:s0.y, tipo:'opc', col:['C', 'NC', 'NA', 'R'].filter(function(k){ return op[k]; }).map(function(k){ return { k:k, x:op[k] }; }), ob:(fila.filter(function(s){ return /^(observacion|observaciones|obs|comentario|comentarios|detalle|accion correctiva)\b/.test(s.n); })[0] || null) };
  }); }); return mej;
}
/* los puntos, leídos de la propia tabla: cada fila es la celda donde se marca, y su texto es lo que hay a la izquierda en esa misma fila (aunque ocupe dos renglones) */
function calcoTabla(H){
  var C = _cColumnas(H); if(!C) return null; var xs = (C.col || C.dia).map(function(q){ return q.x; }), x1 = Math.min.apply(null, xs), w0 = 0, B = [], b = null, it = [], P0 = H[C.p], y0 = C.y + 2, c0 = _cCelda(P0, x1, C.y - 3), y;
  if(c0.w > 5 && c0.w < 130 && c0.h < 120){ y0 = c0.y + c0.h; w0 = c0.w; }
  for(var p = C.p; p < H.length; p++){ var P = H[p]; y = p === C.p ? y0 + 3 : 6; while(y < P.h - 6){
    var c = _cCelda(P, x1, y); if(c.h < 5){ y += 2; continue; } var fin = c.y + c.h;
    var L = P.seg.filter(function(s){ var m = s.y - s.h * .35; return m > c.y && m < fin && s.x + s.w / 2 < x1; }), en = P.seg.filter(function(s){ var m = s.y - s.h * .35, cx = s.x + s.w / 2; return m > c.y && m < fin && cx > c.x && cx < c.x + c.w; });
    if(w0 && Math.abs(c.w - w0) < 3 && c.h < 95 && !en.length && L.length){
      var G = {}; L.forEach(function(s){ var q = _cCelda(P, s.x + 1, s.y - s.h - .5), k = Math.round(q.x); (G[k] = G[k] || []).push(s); });
      var t = Object.keys(G).map(function(k){ return G[k].sort(function(a, d){ return Math.abs(a.y - d.y) > 3 ? a.y - d.y : a.x - d.x; }).map(function(s){ return s.s; }).join(' '); }).sort(function(a, d){ return d.length - a.length; })[0].replace(/^\s*\d{1,3}(\.\d{1,2})*\s*[.)\-–]*\s+(?=\S)/, '').trim();
      if(t.length > 3 && /[a-záéíóúñ]{3}/i.test(t)){ if(!b){ b = ['', []]; B.push(b); } b[1].push(t.slice(0, 240)); it.push({ p:p, y:Math.round((c.y + c.h / 2) * 10) / 10, h:Math.round(c.h * 10) / 10 }); }
    } else if(it.length && w0 && c.w > w0 * 1.6 && c.h < 40 && c.x < x1 - w0 * 2 && en.concat(L).length){ var tt = L.concat(en).sort(function(a, d){ return a.x - d.x; }).map(function(s){ return s.s; }).join(' ').trim(); if(tt.length > 2 && tt.length < 90 && !/firma|observaci|nombre|fecha/i.test(tt)){ b = [tt, []]; B.push(b); } }
    y = fin + 2;
  } }
  B = B.filter(function(q){ return q[1].length; }); return it.length > 1 ? { b:B, it:it, C:C } : null;
}
/* pts: los puntos, en orden (los que se leyeron o se escribieron) */
function calcoArmar(H, pts){
  var Tb = calcoTabla(H), pT = Tb ? Tb.b.reduce(function(a, b){ return a.concat(b[1]); }, []) : [], igT = Tb && pT.length === pts.length && pT.every(function(t, i){ return _cN(t) === _cN(pts[i]); });
  var C = _cColumnas(H) || { tipo:'opc', col:[], p:0, y:0 }, xs = (C.col || C.dia || []).map(function(q){ return q.x; }), x1 = xs.length ? Math.min.apply(null, xs) : 0, cal = { v:1, pg:H.map(function(P){ return { w:Math.round(P.w * 10) / 10, h:Math.round(P.h * 10) / 10 }; }), tipo:C.tipo, it:[], ob:null, da:[], fi:[] };
  if(C.tipo === 'opc') cal.col = C.col; else cal.dia = C.dia;
  var todo = []; H.forEach(function(P, p){ P.seg.forEach(function(s){ todo.push({ p:p, s:s }); }); }); var desde = 0, r1 = function(v){ return Math.round(v * 10) / 10; };
  if(igT) cal.it = Tb.it; else pts.forEach(function(t){
    var n = _cN(t).replace(/^\d+ /, ''), k = n.slice(0, 26), hit = -1, i;
    for(var v = 0; v < 2 && hit < 0; v++) for(i = v ? 0 : desde; i < todo.length; i++){ var q = todo[i].s.n.replace(/^\d+ /, ''); if(q.length > 5 && (q.indexOf(k) === 0 || (k.indexOf(q.slice(0, 26)) === 0 && q.length > 9))){ hit = i; break; } }
    if(hit < 0){ cal.it.push(null); return; } desde = hit + 1; var z = todo[hit], P = H[z.p], yc = z.s.y - z.s.h * .35, ce = x1 ? _cCelda(P, x1, yc) : { y:yc - 7, h:14 }; if(ce.h > 90 || ce.h < 5) ce = { y:yc - 7, h:14 };
    cal.it.push({ p:z.p, y:r1(ce.y + ce.h / 2), h:r1(ce.h) });
  });
  /* la columna se centra en su celda, no en su letra */
  var ref = cal.it.filter(Boolean)[0]; if(ref) (cal.col || cal.dia).forEach(function(q){ var c = _cCelda(H[ref.p], q.x, ref.y); if(c.w > 5 && c.w < 130) q.x = r1(c.x + c.w / 2); else q.x = r1(q.x); });
  if(C.ob && ref){ var co = _cCelda(H[ref.p], C.ob.x + C.ob.w / 2, ref.y); cal.ob = { x:r1(co.x + 2), w:r1(co.w - 4) }; }
  /* los datos: lo que va al lado (o debajo) de su rótulo */
  var ya = {}, yTab = ref ? cal.it.filter(Boolean).reduce(function(a, b){ return b.p < a.p || (b.p === a.p && b.y < a.y) ? b : a; }) : null, ul = cal.it.filter(Boolean).reduce(function(a, b){ return !a || b.p > a.p || (b.p === a.p && b.y > a.y) ? b : a; }, null);
  H.forEach(function(P, p){ P.seg.forEach(function(s){
    var enTabla = yTab && ul && ((p === yTab.p && s.y > yTab.y - 4 && (p < ul.p || s.y < ul.y + 6)) || (p > yTab.p && p < ul.p) || (p === ul.p && p > yTab.p && s.y < ul.y + 6)); if(enTabla || (C.y && p === C.p && Math.abs(s.y - C.y) < 9)) return;
    var cab = s.s.split(':')[0], n = _cN(cab), d = CALCO_DATOS.filter(function(x){ return x[2].test(n); })[0]; if(!d || ya[d[0]]) return; if(/:\s*\S/.test(s.s)) return;   /* ya trae algo escrito: es del formato */
    var fin = s.x + s.w + 3, yb = s.y - s.h * .35, l = _cRayo(P, fin, yb, 1, 0, P.w), x = fin, y = s.y, w = l - 3, sig = P.seg.filter(function(o){ return o !== s && Math.abs(o.y - s.y) < 5 && o.x > s.x + s.w; }).sort(function(a, b){ return a.x - b.x; })[0]; if(sig) w = Math.min(w, sig.x - fin - 4);
    var vd = _cVacia(P, fin + l + 3, yb); if(vd && !(sig && sig.x < fin + l) && (w < 60 || vd.w > w * 1.6)){ x = vd.x + 3; w = vd.w - 6; y = vd.y + vd.h / 2 + 3; } else if(w < 28 && !/:$/.test(s.s)) return;
    if(w < 16) return; ya[d[0]] = 1; cal.da.push({ k:d[0], p:p, x:r1(x), y:r1(y), w:r1(Math.min(w, 330)), s:r1(Math.max(6.5, Math.min(9.5, s.h))) });
  }); });
  /* las firmas: el espacio libre arriba (o debajo) de su rótulo, después de los puntos */
  H.forEach(function(P, p){ P.seg.forEach(function(s){
    if(ul && (p < ul.p || (p === ul.p && s.y < ul.y + 6))) return; if(!ul && s.y < P.h * .55) return; if(!/firma|v ?b\b|^(operador|operario|conductor|inspector|supervisor|residente|capataz|prevencionista|elaborado|revisado|aprobado|inspeccionado|realizado)/.test(s.n)) return;
    var r = /sst|ssoma|seguridad|prevenc/.test(s.n) ? 'sst' : (/produccion|residente|capataz|campo|jefe|maestro|supervisor|revisado|aprobado|v ?b/.test(s.n) ? 'prod' : 'op'); if(cal.fi.some(function(f){ return f.r === r; })){ r = ['op', 'prod', 'sst'].filter(function(k){ return !cal.fi.some(function(f){ return f.r === k; }); })[0]; if(!r) return; }
    var cx = s.x + s.w / 2, up = _cRayo(P, cx, s.y - s.h - 1, 0, -1, 90), dn = _cRayo(P, cx, s.y + 3, 0, 1, 90), ar = up >= dn, h = Math.min(48, (ar ? up : dn) - 3), ym = ar ? s.y - s.h - 1 - h / 2 : s.y + 3 + h / 2, vd = _cVacia(P, s.x + s.w + _cRayo(P, s.x + s.w + 1, s.y - s.h * .35, 1, 0, 90) + 4, s.y - s.h * .35);
    if(vd && vd.h >= 14 && vd.w > 40 && Math.min(48, vd.h) * Math.min(170, vd.w) > h * s.w * 1.2){ cal.fi.push({ r:r, p:p, x:r1(vd.x + 3), y:r1(vd.y + Math.max(1.5, (vd.h - 48) / 2)), w:r1(Math.min(200, vd.w - 6)), h:r1(Math.min(48, vd.h - 3)) }); return; }
    if(h < 12) return;
    var lx = _cRayo(P, cx, ym, -1, 0, 85), rx = _cRayo(P, cx, ym, 1, 0, 85); cal.fi.push({ r:r, p:p, x:r1(cx - lx + 3), y:r1(ym - h / 2), w:r1(lx + rx - 6), h:r1(h) });
  }); });
  cal.da = cal.da.filter(function(d){ return !cal.fi.some(function(f){ return f.p === d.p && d.x < f.x + f.w && d.x + d.w > f.x && d.y > f.y && d.y - d.s < f.y + f.h; }); });
  return cal;
}
/* ── lo que se escribe ── */
function calcoValores(r, x, em){
  var f = String(r.fecha || '').slice(0, 10).split('-').reverse().join('/'), s = r.sst || {}, p = r.prod || {}; x = x || {}; em = em || {};
  return { fecha:f, hora:r.hora || '', codigo:x.codigo || r.codigo || '', tipo:x.tipo || r.tipo || '', marca:x.marca || '', modelo:x.modelo || '', marcam:[x.marca, x.modelo].filter(Boolean).join(' '), serie:x.serie || '', obra:em.obra || '', empresa:em.empresa || '', frente:x.ubicacion || r.ubicacion || '', op:r.op_nombre || r.nombre || '', cargo:r.op_cargo || r.cargo || '',
    sst:s.n || '', prod:p.n || '', nota:r.nota || '', turno:r.hora ? (+String(r.hora).slice(0, 2) >= 18 || +String(r.hora).slice(0, 2) < 6 ? 'Noche' : 'Día') : '' };
}
function _cTx(s){ return String(s == null ? '' : s).replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x20-\x7e\u00a1-\u00ff]/g, ''); }
/* recs: uno, o los de la misma semana o mes si el papel tiene los días · pts: los puntos del formato, en el orden de cal.it */
function calcoPdf(bytes, cal, pts, recs, x, em, fotos){
  return _cLib().then(function(PL){ return PL.PDFDocument.load(bytes, { ignoreEncryption:true }).then(function(doc){ return Promise.all([doc.embedFont(PL.StandardFonts.Helvetica), doc.embedFont(PL.StandardFonts.HelveticaBold)]).then(function(F){
    var PG = doc.getPages(), azul = PL.rgb(.06, .16, .42), neg = PL.rgb(.08, .1, .13), r0 = recs[recs.length - 1], V = calcoValores(r0, x, em);
    var U = function(p, a, b){ var g = PG[p], c = g.getCropBox(), R = ((g.getRotation().angle % 360) + 360) % 360; return R === 90 ? [c.x + b, c.y + a] : (R === 180 ? [c.x + c.width - a, c.y + b] : (R === 270 ? [c.x + c.width - b, c.y + c.height - a] : [c.x + a, c.y + c.height - b])); };
    var tx = function(p, s, a, b, t, w, f, col){ s = _cTx(s); if(!s || !PG[p]) return; f = f || F[0]; while(w && t > 5 && f.widthOfTextAtSize(s, t) > w) t -= .25; while(w && s.length > 3 && f.widthOfTextAtSize(s, t) > w) s = s.slice(0, -1); var q = U(p, a, b), R = PG[p].getRotation().angle; PG[p].drawText(s, { x:q[0], y:q[1], size:t, font:f, color:col || azul, rotate:PL.degrees(R) }); };
    var li = function(p, a, b, c, d, g, col){ if(!PG[p]) return; var q = U(p, a, b), z = U(p, c, d); PG[p].drawLine({ start:{ x:q[0], y:q[1] }, end:{ x:z[0], y:z[1] }, thickness:g || 1.1, color:col || azul, lineCap:1 }); };
    var marca = function(p, a, b, h, que){ var t = Math.max(2.4, Math.min(4, h * .3)); if(que === 'X'){ li(p, a - t, b - t, a + t, b + t, 1.2); li(p, a + t, b - t, a - t, b + t, 1.2); } else if(que === 'V'){ li(p, a - t, b, a - t * .25, b + t * .8, 1.2); li(p, a - t * .25, b + t * .8, a + t, b - t * .9, 1.2); } else { var z = Math.min(7, h * .6); tx(p, que, a - F[1].widthOfTextAtSize(que, z) / 2, b + z * .35, z, 0, F[1]); } };
    var firma = function(tr, f){ if(!tr || !tr.p || !tr.p.length) return false; var th = tr.h || 380, k = Math.min(f.w / 1000, f.h / th), ox = f.x + (f.w - 1000 * k) / 2, oy = f.y + (f.h - th * k) / 2; tr.p.forEach(function(s){ for(var i = 2; i + 1 < s.length; i += 2) li(f.p, ox + s[i - 2] * k, oy + s[i - 1] * k, ox + s[i] * k, oy + s[i + 1] * k, .9, neg); }); return true; };
    recs.forEach(function(r){
      var por = {}; (r.puntos || []).forEach(function(q){ por[_cN(q.t)] = q; }); var dia = 0; if(cal.tipo !== 'opc'){ var fe = String(r.fecha || '').slice(0, 10), w = new Date(fe + 'T12:00:00').getDay() || 7; dia = cal.tipo === 'mes' ? +fe.slice(8) : w; }
      pts.forEach(function(t, i){ var z = cal.it[i], q = por[_cN(t)] || null; if(!z || !q || !q.e) return;
        if(cal.tipo === 'opc'){ var e = q.e === 'B' ? 'C' : (q.e === 'M' ? 'NC' : q.e), c = (cal.col || []).filter(function(y){ return y.k === e; })[0]; if(c) marca(z.p, c.x, z.y, z.h, 'X'); else if(cal.col && cal.col[0]) marca(z.p, cal.col[0].x, z.y, z.h, e); if(q.o && cal.ob) tx(z.p, q.o, cal.ob.x, z.y + 2.5, 7.5, cal.ob.w); }
        else { var d = (cal.dia || []).filter(function(y){ return y.d === dia; })[0]; if(d) marca(z.p, d.x, z.y, z.h, q.e === 'C' || q.e === 'B' ? 'V' : (q.e === 'NC' || q.e === 'M' ? 'X' : 'NA')); } });
    });
    var obs = recs.reduce(function(a, r){ return a.concat((r.puntos || []).filter(function(q){ return q.o && !cal.ob; }).map(function(q){ return (cal.tipo !== 'opc' ? String(r.fecha || '').slice(8, 10) + '/' + String(r.fecha || '').slice(5, 7) + ' ' : '') + q.t.slice(0, 40) + ': ' + q.o; })); }, []);
    (cal.da || []).forEach(function(d){ var v = d.k === 'txt' ? d.t : (d.k === 'nota' ? [V.nota].concat(obs).filter(Boolean).join(' · ') : V[d.k]); tx(d.p, v, d.x, d.y, d.s || 8.5, d.w); });
    (cal.fi || []).forEach(function(f){ var q = f.r === 'op' ? (r0.op_firma || r0.firma) : ((r0[f.r] || {}).f || (r0[f.r] || {}).firma), n = f.r === 'op' ? V.op : V[f.r], con = n && !(cal.da || []).some(function(d){ return d.k === f.r; }), ok = firma(q && q.p ? q : null, { p:f.p, x:f.x, y:f.y, w:f.w, h:f.h - (con && f.h > 20 ? 7 : 0) }); if(con) tx(f.p, n, f.x, f.y + f.h - 1, 6, f.w, null, neg); });
    /* las fotos, en una hoja aparte al final: el formato no se toca */
    var L = []; if(fotos) recs.forEach(function(r){ (r.fotos || []).forEach(function(u){ u = u && u.u || u; var z = fotos[u]; if(z && z.du) L.push(z); }); });
    return L.slice(0, 24).reduce(function(cad, z, i){ return cad.then(function(){ return (/^data:image\/png/.test(z.du) ? doc.embedPng(z.du) : doc.embedJpg(z.du)).then(function(im){ var pg = i % 4 === 0 ? doc.addPage([595.28, 841.89]) : doc.getPages()[doc.getPageCount() - 1], cx = 40 + (i % 2) * 262, cy = 800 - Math.floor((i % 4) / 2) * 380; if(i % 4 === 0) pg.drawText(_cTx('Fotos de la inspección · ' + [V.codigo, V.fecha].filter(Boolean).join(' · ')), { x:40, y:808, size:10, font:F[1], color:neg }); var k = Math.min(250 / im.width, 350 / im.height); pg.drawImage(im, { x:cx, y:cy - im.height * k, width:im.width * k, height:im.height * k }); }, function(){}); }); }, Promise.resolve()).then(function(){ return doc.save(); });
  }); }); });
}
/* los que van en la misma hoja: los de la semana o el mes, si el papel tiene los días */
function calcoGrupos(cal, L){
  if(!cal || cal.tipo === 'opc') return L.map(function(r){ return [r]; }); var G = {}, o = [];
  L.forEach(function(r){ var f = String(r.fecha || '').slice(0, 10), k = f.slice(0, 7); if(cal.tipo === 'sem'){ var d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() - ((d.getDay() || 7) - 1)); k = d.toISOString().slice(0, 10); } if(!G[k]){ G[k] = []; o.push(k); } G[k].push(r); }); return o.map(function(k){ return G[k]; });
}
/* el PDF de una inspección (o de varias), en el formato de la empresa si ese formato está calcado; si no, null (y sale el de siempre) */
function calcoDe(k, propias){ var x = (propias || []).filter(function(y){ return y && y.k === k; })[0]; return x && x.cal && x.cal.url && (x.cal.it || []).some(Boolean) ? x : null; }
var _CAL_B = {};
function calcoBytes(u){ if(!_CAL_B[u]){ _CAL_B[u] = fetch(u, { credentials:'omit' }).then(function(r){ return r.ok ? r.arrayBuffer() : Promise.reject(r.status); }); _CAL_B[u].catch(function(){ delete _CAL_B[u]; }); } return _CAL_B[u].then(function(b){ return b.slice(0); }); }
function calcoPuntos(x){ return (x.b || []).reduce(function(a, b){ return a.concat((b && b[1]) || []); }, []); }
function calcoHoja(x, recs, eq, em, fotos){ return calcoBytes(x.cal.url).then(function(b){ return calcoPdf(b, x.cal, calcoPuntos(x), recs, eq, em, fotos); }); }

/* ══ EL PAPEL ESCANEADO: no tiene letras que leer, pero sí sus líneas ══ Se toca la casilla del primer punto y las filas y las columnas se encuentran solas;
   cada fila sale recortada y al lado se escribe su punto. al({ b, pts, cal }) */
function calcoCasillas(P, x, y){
  var a = _cCelda(P, x, y); if(a.w < 6 || a.w > 140 || a.h < 7 || a.h > 100) return null; var F = [], C = [], cx = a.x + a.w / 2, i, c, yy = a.y + a.h / 2;
  for(i = 0, c = a; i < 90 && c; i++){ F.push({ y:c.y + c.h / 2, h:c.h }); var ny = c.y + c.h + 4, d = null, k; for(k = 0; k < 4 && !d; k++){ var q = ny + k * 1.5 < P.h - 5 ? _cCelda(P, cx, ny + k * 1.5) : null; if(q && q.h >= 7 && q.h < 100 && Math.abs(q.w - a.w) < Math.max(3, a.w * .12)) d = q; } c = d; }
  for(i = 0, c = a; i < 31 && c; i++){ C.push(c.x + c.w / 2); var nx = c.x + c.w + 4, e = null; for(k = 0; k < 4 && !e; k++){ var z = nx + k * 1.5 < P.w - 5 ? _cCelda(P, nx + k * 1.5, yy) : null; if(z && z.w >= 6 && Math.abs(z.w - a.w) < Math.max(4, a.w * .22)) e = z; } c = e; }
  return { f:F, c:C, izq:a.x };
}
function calcoPapel(caja, D, al, no){
  _calcoCss(); var T = _cT, E = { p:0, z:window.innerWidth < 600 ? 2 : 1, r:null, tipo:'', L:[] }; caja.innerHTML = '<div class="clco"><p>' + _cE(T('Preparando tu papel…')) + '</p></div>';
  return calcoHojas(D.bytes, 3).then(function(H){
    H.forEach(function(P){ P.foto = true; for(var i = 0; i < P.gr.length; i++) if(P.gr[i] < 200 && P.gr[i] > 150) P.gr[i] = 201; });
    var r1 = function(v){ return Math.round(v * 10) / 10; };
    function lee(){ Array.prototype.forEach.call(caja.querySelectorAll('[data-f]'), function(t){ E.L[+t.getAttribute('data-f')] = t.value; }); }
    function pinta(){
      var P = H[E.p], R = E.r, n = R ? R.c.length : 0;
      caja.innerHTML = '<div class="clco"><div class="clc-top"><div class="clc-e"><b>' + _cE(T(R ? 'Escribe lo que dice cada fila' : 'Toca la casilla donde se marca el primer punto')) + '</b><span>' + _cE(T(R ? 'Encontramos sus filas. Deja vacías las que no sean un punto.' : 'La del primer punto de la lista, en la columna «Cumple» o «Sí» (o la del primer día). Las demás se encuentran solas.')) + '</span></div>' + (H.length > 1 ? '<button type="button" data-a="hoja">' + _cE(T('Hoja')) + ' ' + (E.p + 1) + '/' + H.length + '</button>' : '') + (R ? '<button type="button" data-a="otra">' + _cE(T('Tocar otra casilla')) + '</button>' : '<button type="button" data-a="menos" aria-label="Achicar">−</button><button type="button" data-a="mas" aria-label="Agrandar">＋</button>') + '</div>' + (E.m ? '<div class="clc-av">' + _cE(T(E.m)) + '</div>' : '') +
        (R ? '<div class="clc-av">' + _cE(T('¿Cómo se marca?')) + ' <select data-a="tipo">' + [['opc', 'Cumple · No cumple' + (n > 2 ? ' · No aplica' : '')], ['sem', 'Por día, de lunes a domingo'], ['mes', 'Por día, del 1 al 31']].map(function(o){ return '<option value="' + o[0] + '"' + (E.tipo === o[0] ? ' selected' : '') + '>' + _cE(T(o[1])) + '</option>'; }).join('') + '</select></div><div class="clc-fs">' + R.f.map(function(f, i){ return '<label><i>' + (i + 1) + '</i><canvas data-r="' + i + '"></canvas><input data-f="' + i + '" data-opc="no" maxlength="300" value="' + _cE(E.L[i] || '') + '" placeholder="' + _cE(T('Lo que dice esta fila')) + '"></label>'; }).join('') + '</div>' : '<div class="clc-hs"><div class="clc-h" style="width:' + 100 * E.z + '%;max-width:' + Math.round(P.w * 1.7 * E.z) + 'px;cursor:crosshair"></div></div>') +
        '<div class="clc-pie">' + (R ? '<button type="button" class="pri" data-a="ok">' + _cE(T('Seguir')) + '</button>' : '') + '<button type="button" data-a="no">' + _cE(T('Volver')) + '</button></div></div>';
      if(R) Array.prototype.forEach.call(caja.querySelectorAll('[data-r]'), function(c){ var f = R.f[+c.getAttribute('data-r')], k = CALCO.S, w = Math.max(60, R.izq) * k, h = f.h * k; c.width = w; c.height = h; c.getContext('2d').drawImage(P.cv, 0, (f.y - f.h / 2) * k, w, h, 0, 0, w, h); });
      else { var h = caja.querySelector('.clc-h'), c = document.createElement('canvas'); c.width = P.cv.width; c.height = P.cv.height; c.getContext('2d').drawImage(P.cv, 0, 0); h.appendChild(c); h.onclick = function(ev){ var b = h.getBoundingClientRect(), R2 = calcoCasillas(P, (ev.clientX - b.left) / b.width * P.w, (ev.clientY - b.top) / b.height * P.h); if(!R2 || R2.f.length < 2){ E.m = 'No se ven bien las líneas de esa casilla. Toca justo en su centro, o escribe los puntos a mano y señálalos después.'; E.fallo = true; pinta(); return; } E.m = ''; E.r = R2; E.tipo = R2.c.length > 12 ? 'mes' : (R2.c.length > 4 ? 'sem' : 'opc'); pinta(); }; }
      Array.prototype.forEach.call(caja.querySelectorAll('[data-a]'), function(b){ var a = b.getAttribute('data-a'); if(a === 'tipo'){ b.onchange = function(){ E.tipo = b.value; }; return; } b.onclick = function(){ lee();
        if(a === 'mas') E.z = Math.min(3, E.z + .5); else if(a === 'menos') E.z = Math.max(1, E.z - .5); else if(a === 'hoja') { E.p = (E.p + 1) % H.length; E.r = null; } else if(a === 'otra') E.r = null; else if(a === 'no') return no && no();
        else if(a === 'ok'){ var it = [], pts = []; E.r.f.forEach(function(f, i){ var t = String(E.L[i] || '').replace(/\s+/g, ' ').trim(); if(t.length > 1){ pts.push(t); it.push({ p:E.p, y:r1(f.y), h:r1(f.h) }); } }); if(!pts.length){ E.m = 'Escribe al menos un punto.'; pinta(); return; }
          var c = E.r.c, cal = { v:1, pg:H.map(function(P){ return { w:r1(P.w), h:r1(P.h) }; }), tipo:E.tipo, it:it, ob:null, da:[], fi:[] }; if(E.tipo === 'opc'){ cal.col = ['C', 'NC', 'NA'].slice(0, c.length).map(function(k, i){ return { k:k, x:r1(c[i]) }; }); } else cal.dia = c.slice(0, E.tipo === 'sem' ? 7 : 31).map(function(x, i){ return { d:i + 1, x:r1(x) }; });
          return al({ pts:pts, cal:cal }); }
        pinta(); }; });
    }
    pinta();
  }, function(){ caja.innerHTML = '<p>' + _cE(T('No se pudo abrir esa foto. Tómala otra vez.')) + '</p>'; });
}
/* un archivo → lo que se puede hacer con él: { bytes, pts, b, foto } (PDF con texto: sus puntos leídos de la tabla · foto o PDF escaneado: foto:true) */
function calcoLeer(f){
  var img = /^image\//.test(f.type || '') || /\.(jpe?g|png|webp)$/i.test(f.name || ''); return (img ? calcoDeFoto(f).then(function(u){ return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength); }) : f.arrayBuffer()).then(function(ab){
    if(img) return { bytes:ab, foto:true }; return calcoHojas(ab).then(function(H){ var letras = H.reduce(function(n, P){ return n + P.seg.length; }, 0); if(letras < 8) return { bytes:ab, foto:true }; var t = calcoTabla(H), o = { bytes:ab, b:t ? t.b : null }; H[0].seg.forEach(function(s, i){ var c = /^c[oó]d(?:igo|\.)?\s*:?\s*([A-Z0-9][A-Z0-9._\-\/]{3,39})$/i.exec(s.s), v = /^(?:versi[oó]n|ver|rev|revisi[oó]n)\.?\s*:?\s*(\d{1,3})$/i.exec(s.s); if(c && /\d/.test(c[1]) && !o.cod) o.cod = c[1].toUpperCase(); if(v && !o.rev) o.rev = ('0' + (+v[1])).slice(-2); }); return o; }); });
}
/* si los puntos cambiaron, cada uno sigue en su fila */
function calcoReubica(cal, antes, ahora){ var c = JSON.parse(JSON.stringify(cal)), u = {}; c.it = ahora.map(function(t){ var k = _cN(t), i, r = null; for(i = 0; i < antes.length; i++) if(!u[i] && _cN(antes[i]) === k){ u[i] = 1; r = cal.it[i]; break; } return r; }); return c; }

/* ══ LA REVISIÓN: el papel con todo puesto, para corregir arrastrando y aprobar ══
   D: { bytes, pts, cal? } · al(cal) cuando lo aprueba · no() si vuelve atrás */
function _calcoCss(){
  if(document.getElementById('calco-css')) return; var s = document.createElement('style'); s.id = 'calco-css';
  s.textContent = '.clco{color:#0b2a3a}.clc-top{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin:0 0 12px}.clc-e{flex:1 1 240px;font-size:15px}.clc-e b{display:block;font-size:17px}.clc-e.mal b{color:#b3261e}.clco button{font:inherit;width:auto;margin:0;min-height:40px;padding:8px 14px;border-radius:10px;border:1.5px solid #cfd8de;background:#fff;color:#0b2a3a;cursor:pointer}.clco button.on,.clco button.pri{background:#0b2a3a;border-color:#0b2a3a;color:#fff;font-weight:700}.clc-c{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;align-items:start}.clc-hs{overflow:auto;max-height:78vh;background:#e6ebee;border-radius:12px;padding:12px}.clc-h{position:relative;margin:0 auto 14px;background:#fff;box-shadow:0 2px 12px rgba(11,42,58,.18);touch-action:pan-x pan-y}.clc-h canvas{display:block;width:100%;height:auto}' +
    '.clc-m{position:absolute;box-sizing:border-box;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}.clc-m.it{border:1.5px solid rgba(27,95,168,.55);background:rgba(27,95,168,.08);border-radius:4px;display:flex;align-items:center;justify-content:center;font:700 11px/1 sans-serif;color:#1b5fa8}.clc-m.da{border:1.5px dashed #1c7a4c;background:rgba(28,122,76,.09);border-radius:4px;color:#1c7a4c;font:600 10px/1.1 sans-serif;padding:1px 3px;overflow:hidden;white-space:nowrap}.clc-m.fi{border:1.5px dashed #b7791f;background:rgba(245,183,0,.12);border-radius:6px;color:#8a5a12;font:600 10px/1.2 sans-serif;padding:3px}.clc-m.co{width:0!important;border-left:2px dashed rgba(179,38,30,.65);overflow:visible}.clc-m.co>i{position:absolute;top:-19px;left:-13px;min-width:26px;text-align:center;background:#b3261e;color:#fff;border-radius:5px;font:700 11px/17px sans-serif;padding:0 3px}.clc-m.sel{outline:3px solid #f5b700;z-index:3}.clc-m u{position:absolute;right:-7px;bottom:-7px;width:16px;height:16px;border-radius:50%;background:#f5b700;border:2px solid #fff;cursor:nwse-resize}' +
    '.clc-l{max-height:78vh;overflow:auto;border:1px solid #dfe6ea;border-radius:12px;background:#fff}.clc-l h4{margin:0;padding:11px 12px 6px;font-size:13px;color:#5b6b76}.clc-l>button{display:flex!important;gap:8px;width:100%!important;text-align:left;border:0!important;border-top:1px solid #edf1f3!important;border-radius:0!important;font-size:13.5px;padding:8px 12px!important}.clc-l>button i{font-style:normal;flex:none;width:22px;font-weight:700;color:#1c7a4c}.clc-l>button.falta i,.clc-l>button.falta{color:#b3261e}.clc-l>button.on{background:#fff7dc!important;color:#0b2a3a}.clc-fs{border:1px solid #dfe6ea;border-radius:12px;background:#fff;max-height:70vh;overflow:auto}.clc-fs label{display:grid;grid-template-columns:26px minmax(0,1fr) minmax(0,1fr);gap:6px 10px;align-items:center;margin:0;padding:8px 10px;border-top:1px solid #edf1f3;color:inherit}.clc-fs label:first-child{border:0}.clc-fs i{font-style:normal;font-weight:700;color:#1b5fa8}.clc-fs canvas{width:100%;height:auto;max-height:80px;object-fit:contain;object-position:left}.clc-fs input{margin:0;width:100%;box-sizing:border-box;min-height:40px}@media(max-width:640px){.clc-fs label{grid-template-columns:26px minmax(0,1fr)}.clc-fs input{grid-column:1/-1}}.clc-pie{position:sticky;bottom:0;background:#fff;padding:10px 0;z-index:5;display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0}.clc-av{background:#fff7dc;border-left:4px solid #f5b700;border-radius:8px;padding:9px 12px;font-size:14px;margin:0 0 12px}.clc-av select{font:inherit;padding:8px;border-radius:8px;max-width:100%}@media(max-width:860px){.clc-c{grid-template-columns:minmax(0,1fr)}.clc-l{max-height:none}.clc-hs{max-height:62vh}}';
  document.head.appendChild(s);
}
function _cT(s){ return typeof trad === 'function' ? trad(s) : s; }
function calcoRevisar(caja, D, al, no){
  _calcoCss(); caja.innerHTML = '<div class="clco"><p>' + _cE(_cT('Leyendo tu formato…')) + '</p></div>';
  return calcoHojas(D.bytes).then(function(H){
    var cal = D.cal ? JSON.parse(JSON.stringify(D.cal)) : calcoArmar(H, D.pts), E = { sel:null, z:window.innerWidth < 600 ? 2 : 1, lleno:false, pide:null };
    while(cal.it.length < D.pts.length) cal.it.push(null);
    var T = _cT, r1 = function(v){ return Math.round(v * 10) / 10; }, opN = { C:'C', NC:'NC', NA:'NA', R:'R' }, dN = ['', 'L', 'M', 'M', 'J', 'V', 'S', 'D'];
    function falt(){ return cal.it.filter(function(z){ return !z; }).length; }
    function fila0(){ return cal.it.filter(Boolean).reduce(function(a, b){ return !a || b.p < a.p || (b.p === a.p && b.y < a.y) ? b : a; }, null); }
    function pinta(){
      var f = falt(), sinC = !(cal.col || cal.dia || []).length, W = 100 * E.z, y0 = caja.querySelector('.clc-hs'), sy = y0 ? y0.scrollTop : 0, sx = y0 ? y0.scrollLeft : 0;
      caja.innerHTML = '<div class="clco"><div class="clc-top"><div class="clc-e' + (f || sinC ? ' mal' : '') + '"><b>' + (sinC ? _cE(T('Falta decir en qué columna se marca')) : (f ? (D.pts.length - f) + ' ' + _cE(T('de')) + ' ' + D.pts.length + ' ' + _cE(T('puntos en su sitio')) : '✓ ' + _cE(T('Están los')) + ' ' + D.pts.length + ' ' + _cE(T('puntos')))) + '</b><span>' + _cE(T('El papel es el tuyo, sin cambios. Lo de color es dónde escribe OBRASST: arrástralo si no cae en su lugar.')) + '</span></div>' +
        '<button type="button" data-a="lleno" class="' + (E.lleno ? 'on' : '') + '">' + _cE(T(E.lleno ? 'Seguir corrigiendo' : '👁 Verlo lleno')) + '</button><button type="button" data-a="menos" aria-label="Achicar">−</button><button type="button" data-a="mas" aria-label="Agrandar">＋</button></div>' +
        (E.pide ? '<div class="clc-av">' + E.pide.t + ' <button type="button" data-a="nopide">' + _cE(T('Cancelar')) + '</button></div>' : '') + (H.total > H.length ? '<div class="clc-av">' + _cE(T('Tu PDF tiene más de 6 hojas: se usan las primeras 6.')) + '</div>' : '') +
        '<div class="clc-c"' + (E.lleno ? ' style="grid-template-columns:minmax(0,1fr)"' : '') + '><div class="clc-hs">' + H.map(function(P, p){ return '<div class="clc-h" data-p="' + p + '" style="width:' + W + '%;max-width:' + Math.round(P.w * 1.7 * E.z) + 'px"></div>'; }).join('') + '</div>' +
        '<div class="clc-l"' + (E.lleno ? ' hidden' : '') + '><h4>' + _cE(T('Los puntos')) + '</h4>' + D.pts.map(function(t, i){ return '<button type="button" data-i="' + i + '" class="' + (cal.it[i] ? '' : 'falta') + (E.sel && E.sel.q === 'it' && E.sel.i === i ? ' on' : '') + '"><i>' + (cal.it[i] ? (i + 1) : '!') + '</i><span>' + _cE(t) + (cal.it[i] ? '' : ' · ' + _cE(T('toca y señala su fila'))) + '</span></button>'; }).join('') +
        '<h4>' + _cE(T('Las columnas donde se marca')) + '</h4>' + (cal.tipo === 'opc' ? ['C', 'NC', 'NA'].map(function(k){ var c = (cal.col || []).filter(function(x){ return x.k === k; })[0]; return '<button type="button" data-c="' + k + '" class="' + (c || k === 'NA' ? '' : 'falta') + '"><i>' + (c ? '✓' : (k === 'NA' ? '–' : '!')) + '</i><span>' + _cE(T({ C:'Cumple', NC:'No cumple', NA:'No aplica' }[k])) + (c ? '' : ' · ' + _cE(T('toca y señala su columna'))) + '</span></button>'; }).join('') : '<button type="button"><i>✓</i><span>' + _cE(T(cal.tipo === 'sem' ? 'Una hoja por semana: cada día en su columna' : 'Una hoja por mes: cada día en su columna')) + '</span></button>') +
        '<h4>' + _cE(T('Los datos y las firmas')) + '</h4>' + (cal.da || []).map(function(d, i){ var n = CALCO_DATOS.filter(function(x){ return x[0] === d.k; })[0]; return '<button type="button" data-d="' + i + '"><i>✓</i><span>' + _cE(T(n ? n[1] : d.t)) + '</span></button>'; }).join('') + (cal.fi || []).map(function(d, i){ return '<button type="button" data-f="' + i + '"><i>✍</i><span>' + _cE(T(CALCO_FI.filter(function(x){ return x[0] === d.r; })[0][1])) + '</span></button>'; }).join('') + '<button type="button" data-a="dato"><i>＋</i><span>' + _cE(T('Agregar un dato o una firma')) + '</span></button></div></div>' +
        '<div class="clc-pie"><button type="button" class="pri" data-a="ok"' + (sinC || !cal.it.some(Boolean) ? ' disabled' : '') + '>' + _cE(T(f ? 'Usarlo así' : 'Está igual: usar este formato')) + '</button>' + (E.sel ? '<button type="button" data-a="quita">' + _cE(T('Quitar lo elegido')) + '</button>' : '') + '<button type="button" data-a="no">' + _cE(T('Volver')) + '</button></div></div>';
      H.forEach(function(P, p){ var h = caja.querySelector('.clc-h[data-p="' + p + '"]'), c = document.createElement('canvas'), src = E.lleno && E.LL ? E.LL[p].cv : P.cv; c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); h.appendChild(c); if(!E.lleno) marcas(h, P, p); });
      var z = caja.querySelector('.clc-hs'); z.scrollTop = sy; z.scrollLeft = sx; ata();
    }
    function caj(h, P, cl, x, y, w, a, tx, sel){ var e = document.createElement('div'); e.className = 'clc-m ' + cl + (sel ? ' sel' : ''); e.style.cssText = 'left:' + (100 * x / P.w) + '%;top:' + (100 * y / P.h) + '%;width:' + (100 * w / P.w) + '%;height:' + (100 * a / P.h) + '%'; e.innerHTML = tx; h.appendChild(e); return e; }
    function es(q, i){ return !!(E.sel && E.sel.q === q && E.sel.i === i); }
    function marcas(h, P, p){
      var C = cal.col || cal.dia || [], x0 = C.length ? Math.min.apply(null, C.map(function(c){ return c.x; })) : P.w * .8, F0 = fila0();
      cal.it.forEach(function(z, i){ if(z && z.p === p) mueve(caj(h, P, 'it', x0 - (C.length > 1 ? Math.min(40, Math.abs(C[1].x - C[0].x) / 2) : 12) - 19, z.y - Math.min(7, z.h / 2), 18, Math.min(14, z.h), String(i + 1), es('it', i)), P, 'it', i, function(dx, dy){ z.y = r1(z.y + dy); }); });
      var L = cal.it.filter(function(z){ return z && z.p === p; }); if(L.length || (!F0 && p === 0)){ var a = L.length ? Math.min.apply(null, L.map(function(z){ return z.y - z.h / 2; })) : 60, b = L.length ? Math.max.apply(null, L.map(function(z){ return z.y + z.h / 2; })) : P.h - 60; C.forEach(function(c, i){ mueve(caj(h, P, 'co', c.x, a, 0, b - a, '<i>' + (c.k ? opN[c.k] : (cal.tipo === 'sem' ? dN[c.d] : c.d)) + '</i>', es('co', i)), P, 'co', i, function(dx){ c.x = r1(c.x + dx); }); }); }
      (cal.da || []).forEach(function(d, i){ if(d.p === p){ var n = CALCO_DATOS.filter(function(x){ return x[0] === d.k; })[0]; mueve(caj(h, P, 'da', d.x, d.y - (d.s || 8) - 1, d.w, (d.s || 8) + 4, _cE(T(n ? n[1] : d.t)) + '<u></u>', es('da', i)), P, 'da', i, function(dx, dy, tam){ if(tam) d.w = r1(Math.max(16, d.w + dx)); else { d.x = r1(d.x + dx); d.y = r1(d.y + dy); } }); } });
      (cal.fi || []).forEach(function(d, i){ if(d.p === p) mueve(caj(h, P, 'fi', d.x, d.y, d.w, d.h, '✍ ' + _cE(T({ op:'Quien inspecciona', prod:'Producción', sst:'SST' }[d.r])) + '<u></u>', es('fi', i)), P, 'fi', i, function(dx, dy, tam){ if(tam){ d.w = r1(Math.max(24, d.w + dx)); d.h = r1(Math.max(12, d.h + dy)); } else { d.x = r1(d.x + dx); d.y = r1(d.y + dy); } }); });
      h.onclick = function(ev){ if(!E.pide) return; var b = h.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * P.w, y = (ev.clientY - b.top) / b.height * P.h, f = E.pide.f; E.pide = null; f(p, r1(x), r1(y), P); pinta(); };
    }
    function mueve(e, P, q, i, fn){ e.onpointerdown = function(ev){ if(E.pide) return; ev.preventDefault(); ev.stopPropagation(); var b = e.parentNode.getBoundingClientRect(), k = P.w / b.width, x = ev.clientX, y = ev.clientY, tam = ev.target.tagName === 'U', mv = false; e.setPointerCapture(ev.pointerId);
      e.onpointermove = function(m){ var dx = (m.clientX - x) * k, dy = (m.clientY - y) * k; if(!mv && Math.hypot(dx, dy) < 2) return; mv = true; x = m.clientX; y = m.clientY; fn(dx, dy, tam); if(tam){ e.style.width = (parseFloat(e.style.width) + 100 * dx / P.w) + '%'; if(q === 'fi') e.style.height = (parseFloat(e.style.height) + 100 * dy / P.h) + '%'; } else { if(q !== 'it') e.style.left = (parseFloat(e.style.left) + 100 * dx / P.w) + '%'; if(q !== 'co') e.style.top = (parseFloat(e.style.top) + 100 * dy / P.h) + '%'; } };
      e.onpointerup = e.onpointercancel = function(){ e.onpointermove = null; E.sel = { q:q, i:i }; pinta(); }; }; }
    function centra(p, y){ var h = caja.querySelector('.clc-h[data-p="' + p + '"]'), z = caja.querySelector('.clc-hs'); if(h && z) z.scrollTop = h.offsetTop + h.offsetHeight * y / H[p].h - z.clientHeight / 2; }
    function ata(){
      Array.prototype.forEach.call(caja.querySelectorAll('.clc-l [data-i]'), function(b){ b.onclick = function(){ var i = +b.getAttribute('data-i'); E.sel = { q:'it', i:i }; if(cal.it[i]){ E.pide = null; pinta(); centra(cal.it[i].p, cal.it[i].y); } else { E.pide = { t:'<b>' + _cE(T('Toca en la hoja la fila de:')) + '</b> ' + _cE(D.pts[i]), f:function(p, x, y, P){ var c = _cCelda(P, x, y); if(c.h > 60 || c.h < 5) c = { y:y - 7, h:14 }; cal.it[i] = { p:p, y:r1(c.y + c.h / 2), h:r1(c.h) }; var x1 = (cal.col || cal.dia || []).map(function(q){ return q.x; }).sort(function(a, b){ return a - b; })[0], R = x1 ? calcoCasillas(P, x1, y) : null, j; if(R) for(j = 1; j < R.f.length && i + j < cal.it.length && !cal.it[i + j]; j++) cal.it[i + j] = { p:p, y:r1(R.f[j].y), h:r1(R.f[j].h) }; var s = cal.it.findIndex(function(q){ return !q; }); E.sel = s < 0 ? null : { q:'it', i:s }; } }; pinta(); } }; });
      Array.prototype.forEach.call(caja.querySelectorAll('.clc-l [data-c]'), function(b){ b.onclick = function(){ var k = b.getAttribute('data-c'); E.pide = { t:'<b>' + _cE(T('Toca en la hoja la columna de:')) + '</b> ' + _cE(k), f:function(p, x, y, P){ var c = _cCelda(P, x, y); cal.col = (cal.col || []).filter(function(q){ return q.k !== k; }).concat([{ k:k, x:c.w > 5 && c.w < 130 ? r1(c.x + c.w / 2) : x }]); } }; pinta(); }; });
      Array.prototype.forEach.call(caja.querySelectorAll('.clc-l [data-d],.clc-l [data-f]'), function(b){ b.onclick = function(){ var q = b.hasAttribute('data-d') ? 'da' : 'fi', i = +(b.getAttribute('data-d') || b.getAttribute('data-f')), z = cal[q][i]; E.sel = { q:q, i:i }; pinta(); centra(z.p, z.y); }; });
      Array.prototype.forEach.call(caja.querySelectorAll('[data-a]'), function(b){ b.onclick = function(ev){ ev.stopPropagation(); var a = b.getAttribute('data-a');
        if(a === 'mas'){ E.z = Math.min(3, E.z + .4); pinta(); } else if(a === 'menos'){ E.z = Math.max(.6, E.z - .4); pinta(); } else if(a === 'nopide'){ E.pide = null; pinta(); } else if(a === 'no'){ no && no(); }
        else if(a === 'quita'){ var s = E.sel; if(s.q === 'it') cal.it[s.i] = null; else if(s.q === 'co'){ (cal.col || cal.dia).splice(s.i, 1); } else cal[s.q].splice(s.i, 1); E.sel = null; pinta(); }
        else if(a === 'dato'){ E.pide = { t:'<b>' + _cE(T('¿Qué va?')) + '</b> <select id="clc-que">' + CALCO_FI.filter(function(x){ return !(cal.fi || []).some(function(f){ return f.r === x[0]; }); }).map(function(x){ return '<option value="f:' + x[0] + '">' + _cE(T(x[1])) + '</option>'; }).join('') + CALCO_DATOS.map(function(x){ return '<option value="' + x[0] + '">' + _cE(T(x[1])) + '</option>'; }).join('') + '</select> ' + _cE(T('Después toca en la hoja dónde empieza.')), f:function(p, x, y){ var v = E.que || 'fecha'; if(/^f:/.test(v)) (cal.fi = cal.fi || []).push({ r:v.slice(2), p:p, x:x, y:y, w:110, h:36 }); else (cal.da = cal.da || []).push({ k:v, p:p, x:x, y:y, w:120, s:8.5 }); } }; pinta(); var q = document.getElementById('clc-que'); E.que = q.value; q.onchange = function(){ E.que = q.value; }; }
        else if(a === 'ok') al(cal);
        else if(a === 'lleno'){ if(E.lleno){ E.lleno = false; pinta(); return; } b.disabled = true; b.textContent = T('Llenándolo…'); var tr = { h:380, p:[[120, 250, 200, 90, 260, 280, 330, 120, 420, 260, 520, 160, 640, 230, 860, 170]] }, hoy = new Date(), f = hoy.getFullYear() + '-' + ('0' + (hoy.getMonth() + 1)).slice(-2) + '-' + ('0' + hoy.getDate()).slice(-2);
          calcoPdf(D.bytes, cal, D.pts, [{ fecha:f, hora:'07:15', puntos:D.pts.map(function(t, i){ return { t:t, e:i % 7 === 3 ? 'NC' : (i % 9 === 5 ? 'NA' : 'C'), o:i % 7 === 3 ? 'Ejemplo de observación' : '' }; }), op_nombre:'Juan Pérez (ejemplo)', op_cargo:'Operario', op_firma:tr, prod:{ n:'Luis Rojas (ejemplo)', f:tr }, sst:{ n:'Ana Soto (ejemplo)', f:tr }, nota:'' }], { codigo:'EQ-001', tipo:'Equipo de ejemplo', marca:'Marca', modelo:'Modelo', serie:'12345', ubicacion:'Torre A' }, { obra:'Obra de ejemplo', empresa:'Tu empresa' }).then(function(by){ return calcoHojas(by); }).then(function(L){ E.LL = L; E.lleno = true; pinta(); }, function(){ b.disabled = false; b.textContent = T('No se pudo. Inténtalo otra vez.'); }); }
      }; });
    }
    pinta(); return cal;
  }, function(){ caja.innerHTML = '<div class="clco"><p>' + _cE(_cT('No se pudo abrir ese PDF. Vuelve a guardarlo como PDF e inténtalo otra vez.')) + '</p><button type="button" data-a="no">' + _cE(_cT('Volver')) + '</button></div>'; caja.querySelector('[data-a]').onclick = function(){ no && no(); }; });
}
