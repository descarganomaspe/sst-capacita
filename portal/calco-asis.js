/* portal/calco-asis.js · LA HOJA DE ASISTENCIA DE LA EMPRESA, IGUALITA (28/12/2026) · lo usan la web (para subirla y revisarla) y la app (para sacar el PDF)
   Lo mismo que calco.js hace con un check list, para el registro de capacitación: el PDF de la empresa es el fondo, tal cual, y aquí se averigua dónde va cada cosa: las filas
   de los participantes (y sus columnas: nombre, documento, cargo, área, empresa, hora, firma, observación), los datos de la cabecera, el tipo que se marca con X y las firmas.
   Si no alcanzan las filas, la hoja se repite. Usa los medidores de calco.js (calcoHojas, _cCelda, _cRayo, _cVacia, _cN…).
   «as»: { v:1, pg:[{w,h}], fl:[{p,y,h}], bl:[{ n:{x,w}, doc, cargo, area, emp, hora, firma, obs, nota, num }], por:filas de cada bloque, da:[{k,p,x,y,w,s}], ti:[{k,p,x,y,h}], fi:[{r,p,x,y,w,h}] } */
var CAS_COL = [['n', /^(apellidos? y nombres?|nombres? y apellidos?|nombres?( completos?)?|participantes?|trabajador(es)?|asistentes?|colaborador(es)?)( completos?)?( del?( los)? .{0,24})?$/], ['doc', /^((n|no|nro|numero)( de)? )?(d n i|dni|documento|doc|cedula|c e|dni ce|dni c e)( o ce| ce| de identidad| identidad)?( n)?$/], ['cargo', /^(cargo|puesto|ocupacion|categoria|especialidad)( de trabajo)?$|^(cargo|puesto) .{0,12}$|^area (y )?(cargo|puesto)$/], ['area', /^(area|frente|seccion|departamento|area de trabajo|lugar)$/],
  ['emp', /^(empresa|contratista|razon social|compania|cia|sub ?contratista|empresa contratista)$/], ['hora', /^hora( de)?( ingreso| llegada)?$/], ['firma', /^firmas?( del? .{0,16})?$/], ['obs', /^(observacion(es)?|obs|comentarios?)$/], ['nota', /^(nota|calificacion|puntaje)$/], ['num', /^(n|no|nro|item|num|it|numero)$/]];
var CAS_DA = [['tema', 'Tema', /^(temas?( tratados?| de la capacitacion| a tratar| desarrollados?)?|nombre (del curso|de la capacitacion|de la actividad|del tema)|titulo( del curso)?|curso|asunto)$/], ['fecha', 'Fecha', /^fecha( de( la)? (capacitacion|realizacion|actividad))?$/], ['hi', 'Hora de inicio', /^(hora( de)? inicio|inicio|hora inicial|desde|h inicio)$/], ['hf', 'Hora de término', /^(hora( de)? (termino|fin|final|cierre|culminacion)|termino|fin|hora final|hasta|h (fin|termino))$/], ['dur', 'Duración', /^(duracion|(n|no|nro|numero)?( de)? ?horas?( de capacitacion)?|total( de)? horas|tiempo)$/],
  ['expo', 'Quien la dio', /^((nombre|nombres)( y apellidos?)?( del?)?( la)? )?(expositor|capacitador|instructor|facilitador|ponente|entrenador|relator)(a|es|as)?( o (entrenador|capacitador|instructor|expositor))?$|^dictad[oa] por$/], ['expoc', 'Su cargo', /^cargo( del?)?( (expositor|capacitador|instructor))$/], ['lugar', 'Lugar', /^(lugar|ubicacion|sede|frente|area|lugar de (la )?capacitacion)$/], ['obra', 'Obra', /^(obra|proyecto|obra o proyecto|centro de trabajo|unidad)$/],
  ['empresa', 'Razón social', /^(razon social( o denominacion social)?|empresa|empleador|denominacion social)$/], ['ruc', 'RUC', /^(ruc|r u c|n de ruc)$/], ['dom', 'Domicilio', /^(domicilio|direccion)( direccion distrito.*)?$/], ['act', 'Actividad económica', /^(tipo de )?actividad economica$/], ['ntrab', 'N.° de trabajadores', /^((n|no|nro|numero)( de)? )?trabajadores( en el centro (de trabajo|laboral))?$/], ['nasis', 'Cuántos asistieron', /^((n|no|nro|numero|total|cantidad)( de)? )?(participantes|asistentes)$/], ['reg', 'N.° de registro', /^((n|no|nro|numero)( de)? )?registro( n)?$/], ['nota', 'Observaciones', /^observaciones?( generales)?$/], ['resp', 'Responsable del registro', /^responsable( del registro)?$/], ['respc', 'Cargo del responsable', null], ['fecha2', 'Fecha del registro', null]];
var CAS_TI = [['induccion', /^induccion$/], ['capacitacion', /^capacitacion(es)?$/], ['entrenamiento', /^entrenamiento$/], ['simulacro', /^simulacros?( de emergencia)?$/], ['charla', /^charlas?( de 5 minutos| diaria| de seguridad)?$/], ['taller', /^talleres?$|^taller$/], ['reunion', /^reunion(es)?$/], ['difusion', /^difusion$/], ['sensibilizacion', /^sensibilizacion$/], ['otra', /^otros?$|^otras?$/]];
var CAS_TI_N = { induccion:'Inducción', capacitacion:'Capacitación', entrenamiento:'Entrenamiento', simulacro:'Simulacro', charla:'Charla', taller:'Taller', reunion:'Reunión', difusion:'Difusión', sensibilizacion:'Sensibilización', otra:'Otro' };
function _casR(v){ return Math.round(v * 10) / 10; }
/* los rótulos partidos en dos renglones («APELLIDOS Y / NOMBRES») se leen juntos si están en la misma celda */
function _casCab(P, s){ var c = _cCelda(P, s.x + s.w / 2, s.y - s.h * .35), L = P.seg.filter(function(o){ var m = o.y - o.h * .35, cx = o.x + o.w / 2; return cx > c.x && cx < c.x + c.w && m > c.y && m < c.y + c.h; }).sort(function(a, b){ return Math.abs(a.y - b.y) > 3 ? a.y - b.y : a.x - b.x; }); return { c:c, n:_cN(L.map(function(o){ return o.s; }).join(' ')) }; }
function _casCol(n){ n = n.replace(/ (completos?|capacitados?|de los capacitados)$/, ''); for(var i = 0; i < CAS_COL.length; i++) if(CAS_COL[i][1].test(n)) return CAS_COL[i][0]; return ''; }
/* la tabla de participantes: la cabecera con «nombres» y, debajo, sus filas */
function _casTabla(P, p){
  var mejor = null, visto = {};
  P.seg.forEach(function(s){ if(!/nombre|participante|trabajador|asistente|colaborador/.test(s.n)) return; var q = _casCab(P, s), k = Math.round(q.c.x) + ':' + Math.round(q.c.y); if(visto[k] || _casCol(q.n) !== 'n' || q.c.w < 50 || q.c.h > 70) return; visto[k] = 1;
    /* sus vecinas de la misma cabecera, a los dos lados */
    var yc = q.c.y + q.c.h / 2, C = [{ k:'n', c:q.c }], x = q.c.x - 3, g = 0, d; while(x > 8 && g++ < 14){ d = _cCelda(P, x, yc); if(d.w < 5) { x -= 2; continue; } C.unshift({ c:d }); x = d.x - 3; } x = q.c.x + q.c.w + 3; g = 0; while(x < P.w - 8 && g++ < 24){ d = _cCelda(P, x, yc); if(d.w < 5){ x += 2; continue; } C.push({ c:d }); x = d.x + d.w + 3; }
    C.forEach(function(z){ if(!z.k){ var t = P.seg.filter(function(o){ var m = o.y - o.h * .35, cx = o.x + o.w / 2; return cx > z.c.x && cx < z.c.x + z.c.w && m > z.c.y - 1 && m < z.c.y + z.c.h + 1; }).sort(function(a, b){ return Math.abs(a.y - b.y) > 3 ? a.y - b.y : a.x - b.x; }).map(function(o){ return o.s; }).join(' '); z.k = _casCol(_cN(t)); } });
    /* las filas: hacia abajo, mientras la celda del nombre tenga el mismo ancho */
    var F = [], y = q.c.y + q.c.h + 2.5, cx = q.c.x + q.c.w / 2, fin = 0; while(y < P.h - 6 && F.length < 120){ d = _cCelda(P, cx, y); if(d.h < 7){ y += 2; if(++fin > 6) break; continue; } if(Math.abs(d.w - q.c.w) > 4 || d.h > 64) break; var hay = P.seg.some(function(o){ var m = o.y - o.h * .35, ox = o.x + o.w / 2; return ox > d.x && ox < d.x + d.w && m > d.y && m < d.y + d.h; }); if(hay) break; F.push({ p:p, y:_casR(d.y), h:_casR(d.h) }); y = d.y + d.h + 2.5; fin = 0; }
    if(F.length > 1 && (!mejor || F.length * C.length > mejor.F.length * mejor.C.length)) mejor = { F:F, C:C, y0:q.c.y };
  }); if(!mejor) return null;
  /* dos listas, una al lado de la otra: cada «nombres» abre su bloque */
  var B = [], num = null; mejor.C.forEach(function(z){ if(z.k === 'n' && (!B.length || B[B.length - 1].n)){ B.push({}); if(num) B[B.length - 1].num = num; num = null; } if(z.k === 'num' && B.length && B[B.length - 1].n && B[B.length - 1].firma){ num = { x:_casR(z.c.x), w:_casR(z.c.w) }; return; } if(!z.k) return; if(!B.length) B.push({}); var b = B[B.length - 1]; if(!b[z.k]) b[z.k] = { x:_casR(z.c.x), w:_casR(z.c.w) }; });
  mejor.B = B.filter(function(b){ return b.n; }); return mejor;
}
/* el sitio de un dato: a la derecha de su rótulo; si no hay, en la celda de abajo */
function _casSitio(P, s, abajo){
  var fin = s.x + s.w + 3, yb = s.y - s.h * .35, l = _cRayo(P, fin, yb, 1, 0, P.w), x = fin, y = s.y, w = l - 3, sig = P.seg.filter(function(o){ return o !== s && Math.abs(o.y - s.y) < 5 && o.x > s.x + s.w; }).sort(function(a, b){ return a.x - b.x; })[0]; if(sig) w = Math.min(w, sig.x - fin - 4);
  var vd = _cVacia(P, fin + l + 3, yb), q = _casCab(P, s), va = _cVacia(P, q.c.x + q.c.w / 2, q.c.y + q.c.h + 4);
  /* el rótulo llena su celda y debajo hay una vacía del mismo ancho: es una cabecera (los formatos de la RM 050) */
  if(va && Math.abs(va.w - q.c.w) < 5 && (abajo || !(vd && Math.abs(vd.y - q.c.y) < 3 && Math.abs(vd.h - q.c.h) < 3))) return { x:va.x + 3, y:va.y + va.h / 2 + 3, w:va.w - 6 };
  if(vd && !(sig && sig.x < fin + l) && (w < 60 || vd.w > w * 1.6)) return { x:vd.x + 3, y:vd.y + vd.h / 2 + 3, w:vd.w - 6 };
  return w < 28 && !/:$/.test(s.s) || w < 16 ? null : { x:x, y:y, w:w };
}
/* una casillita suelta (□) a la derecha o a la izquierda de su palabra */
function _casCuadro(P, x, y, dir, tope){
  var i, x1 = null, x2 = null; for(i = 1; i < tope; i += .5) if(_cOsc(P, x + i * dir, y)){ x1 = x + i * dir; break; } if(x1 == null) return null; while(_cOsc(P, x1, y) && Math.abs(x1 - x) < tope + 4) x1 += .5 * dir;
  for(i = 3; i < 26; i += .5) if(_cOsc(P, x1 + i * dir, y)){ x2 = x1 + i * dir; break; } if(x2 == null) return null; var cx = (x1 + x2) / 2, t = null, b = null; for(i = 1; i < 16; i += .5){ if(t == null && _cOsc(P, cx, y - i)) t = y - i; if(b == null && _cOsc(P, cx, y + i)) b = y + i; } return t != null && b != null && b - t > 4 && b - t < 26 ? { x:cx - 5, y:(t + b) / 2 - 5, w:10, h:10 } : null;
}
function casArmar(H){
  var as = { v:1, pg:H.map(function(P){ return { w:_casR(P.w), h:_casR(P.h) }; }), fl:[], bl:[], da:[], ti:[], fi:[] }, TB = [], ya = {};
  H.forEach(function(P, p){ var t = _casTabla(P, p); if(t){ TB[p] = t; as.fl = as.fl.concat(t.F); if(!as.bl.length || t.B.length > as.bl.length) as.bl = t.B; } });
  H.forEach(function(P, p){ var t = TB[p], y0 = t ? t.y0 - 2 : 1e6, y1 = t ? t.F[t.F.length - 1].y + t.F[t.F.length - 1].h : -1;
    P.seg.forEach(function(s){
      if(t && s.y > y0 && s.y < y1 + 2) return; var q = _casCab(P, s), n = _cN(s.s.split(':')[0]);
      /* el tipo, para marcar con X: a su lado hay una casilla vacía */
      var ti = CAS_TI.filter(function(z){ return z[1].test(_cN(s.s)); })[0];
      if(ti && s.h < 14 && !as.ti.some(function(z){ return z.k === ti[0]; }) && !/:$/.test(s.s.trim())){
        var ym = s.y - s.h * .35, der = _cVacia(P, q.c.x + q.c.w + 4, ym), aba = _cVacia(P, q.c.x + q.c.w / 2, q.c.y + q.c.h + 4), l0 = _cRayo(P, s.x - 2, ym, -1, 0, 40), izq = l0 < 38 ? _cCelda(P, s.x - 2 - l0 - 3, ym) : null, c = der && der.w < 90 && der.h < 40 ? der : (aba && aba.h < 40 ? aba : (izq && izq.w > 4 && izq.w < 26 && izq.h < 26 ? izq : null));
        if(!c || (c.w > 40 && c !== der && c !== aba)) c = null; if(!c || c === der && c.w > 60) c = _casCuadro(P, s.x + s.w, ym, 1, 46) || _casCuadro(P, s.x, ym, -1, 26) || c;
        if(c){ as.ti.push({ k:ti[0], p:p, x:_casR(c.x + c.w / 2), y:_casR(c.y + c.h / 2), h:_casR(Math.min(c.h, 16)) }); return; } }
      if(/:\s*\S/.test(s.s)) return; var tras = t && s.y > y1 ? { nombre:'resp', nombres:'resp', 'nombre y apellidos':'resp', 'nombres y apellidos':'resp', cargo:'respc', fecha:'fecha2' }[n] : '', d = tras ? CAS_DA.filter(function(z){ return z[0] === tras; })[0] : CAS_DA.filter(function(z){ return z[2] && (z[2].test(n) || z[2].test(q.n)); })[0]; if(!d || ya[d[0]] || (d[0] === 'nota' && t && s.y < y1)) return; if(d[0] === 'dur' && !/hora|durac|tiempo/.test(n)) return;
      /* después de la lista: el bloque del responsable (Nombre, Cargo, Fecha, Firma) */
      if(t && s.y > y1 && d[0] === 'resp' && P.seg.some(function(o){ return o.y > s.y && o.y < s.y + 40 && /^nombres?( y apellidos)?$/.test(o.n); })) return;
      var z = _casSitio(P, s, /^(empresa|ruc|dom|act|ntrab|expo|dur|resp)$/.test(d[0])); if(!z) return; ya[d[0]] = 1; as.da.push({ k:d[0], p:p, x:_casR(z.x), y:_casR(z.y), w:_casR(Math.min(z.w, 420)), s:_casR(Math.max(6.5, Math.min(9.5, s.h))) });
    });
    /* las firmas, fuera de la tabla: la de quien la dio y la del responsable del registro */
    P.seg.forEach(function(s){ if(t && s.y > y0 && s.y < y1 + 2) return; if(!/^firma|^v ?b\b/.test(s.n) || as.fi.length > 1) return;
      var ex = /capacita|exposi|instruct|entrena|facilit|ponente/.test(s.n) || (t && s.y < y0), r = as.fi.some(function(f){ return f.r === 'expo'; }) ? 'resp' : (ex || !(t && s.y > y1) ? 'expo' : 'resp'), q = _casCab(P, s), va = _cVacia(P, q.c.x + q.c.w / 2, q.c.y + q.c.h + 6), fin = s.x + s.w + 3, l = _cRayo(P, fin, s.y - s.h * .35, 1, 0, P.w), vd = _cVacia(P, fin + l + 3, s.y - s.h * .35), b = null, dos = /:\s*$/.test(s.s), ray = _cRayo(P, s.x + s.w / 2, s.y - s.h - .5, 0, -1, 16);
      /* «______ / Firma del expositor»: va encima de la raya */
      if(!dos && ray < 14 && !(va && va.h >= 14 && va.h < 90 && Math.abs(va.w - q.c.w) < 6)){ var li = s.y - s.h - .5 - ray, lx = _cRayo(P, s.x + s.w / 2, li - 14, -1, 0, 80), lr = _cRayo(P, s.x + s.w / 2, li - 14, 1, 0, 80), al = Math.min(34, _cRayo(P, s.x + s.w / 2, li - 2, 0, -1, 40) - 1); if(al > 12) b = { x:s.x + s.w / 2 - Math.min(70, lx) + 2, y:li - al, w:Math.min(70, lx) + Math.min(70, lr) - 4, h:al }; }
      if(b) ; else if(dos && l > 55) b = { x:fin, y:Math.max(q.c.y + .5, s.y - 24), w:Math.min(180, l - 6), h:Math.min(28, q.c.h > 60 ? 26 : q.c.h - 1) }; else if(va && va.h >= 14 && va.h < 90) b = { x:va.x + 2, y:va.y + 1, w:va.w - 4, h:va.h - 2 }; else if(vd && vd.h >= 14 && vd.w > 40) b = { x:vd.x + 2, y:vd.y + 1, w:vd.w - 4, h:vd.h - 2 }; else if(l > 55 && q.c.h >= 14) b = { x:fin, y:q.c.y + 1, w:l - 6, h:q.c.h - 2 };
      else { var up = _cRayo(P, s.x + s.w / 2, s.y - s.h - 1, 0, -1, 60); if(up > 16) b = { x:s.x + s.w / 2 - 55, y:s.y - s.h - up + 2, w:110, h:up - 4 }; } if(!b) return; b.h = Math.min(46, b.h); b.w = Math.min(190, b.w); as.fi.push({ r:r, p:p, x:_casR(b.x), y:_casR(b.y), w:_casR(b.w), h:_casR(b.h) }); }); });
  /* un dato no cae encima de una firma */
  as.da = as.da.filter(function(d){ return !as.fi.some(function(f){ return f.p === d.p && d.x < f.x + f.w && d.x + d.w > f.x && d.y > f.y && d.y - d.s < f.y + f.h; }); });
  return as;
}
/* D: { v:{tema, fecha, hi, hf, …}, tipo, gente:[{ n, doc, cargo, area, emp, hora, firma, obs }], fe, fr } → Uint8Array */
function casPdf(bytes, as, D){
  return _cLib().then(function(PL){ return PL.PDFDocument.load(bytes, { ignoreEncryption:true }).then(function(base){ return PL.PDFDocument.create().then(function(doc){ return Promise.all([doc.embedFont(PL.StandardFonts.Helvetica), doc.embedFont(PL.StandardFonts.HelveticaBold)]).then(function(F){
    var cabe = Math.max(1, as.fl.length * Math.max(1, as.bl.length)), G = D.gente || [], hojas = Math.max(1, Math.ceil(G.length / cabe)), azul = PL.rgb(.06, .16, .42), neg = PL.rgb(.08, .1, .13), idx = base.getPageIndices(), cad = Promise.resolve();
    for(var k = 0; k < hojas; k++) (function(k){ cad = cad.then(function(){ return doc.copyPages(base, idx); }).then(function(PG){ PG.forEach(function(p){ doc.addPage(p); });
      var U = function(p, a, b){ var g = PG[p], c = g.getCropBox(), R = ((g.getRotation().angle % 360) + 360) % 360; return R === 90 ? [c.x + b, c.y + a] : (R === 180 ? [c.x + c.width - a, c.y + b] : (R === 270 ? [c.x + c.width - b, c.y + c.height - a] : [c.x + a, c.y + c.height - b])); };
      var tx = function(p, s, a, b, t, w, f, col){ s = _cTx(s); if(!s || !PG[p]) return; f = f || F[0]; while(w && t > 4.6 && f.widthOfTextAtSize(s, t) > w) t -= .2; while(w && s.length > 3 && f.widthOfTextAtSize(s, t) > w) s = s.slice(0, -1); var q = U(p, a, b); PG[p].drawText(s, { x:q[0], y:q[1], size:t, font:f, color:col || azul, rotate:PL.degrees(PG[p].getRotation().angle) }); };
      var li = function(p, a, b, c, d, g, col){ if(!PG[p]) return; var q = U(p, a, b), z = U(p, c, d); PG[p].drawLine({ start:{ x:q[0], y:q[1] }, end:{ x:z[0], y:z[1] }, thickness:g || 1.1, color:col || azul, lineCap:1 }); };
      var firma = function(tr, p, f){ if(!tr || !tr.p || !tr.p.length) return; var th = tr.h || 380, z = Math.min(f.w / 1000, f.h / th), ox = f.x + (f.w - 1000 * z) / 2, oy = f.y + (f.h - th * z) / 2; tr.p.forEach(function(s){ for(var i = 2; i + 1 < s.length; i += 2) li(p, ox + s[i - 2] * z, oy + s[i - 1] * z, ox + s[i] * z, oy + s[i + 1] * z, .8, neg); }); };
      (as.da || []).forEach(function(d){ var v = (D.v || {})[d.k]; if(v != null && v !== '') tx(d.p, String(v) + (d.k === 'nasis' || hojas < 2 || d.k !== 'reg' ? '' : ' (' + (k + 1) + '/' + hojas + ')'), d.x, d.y, d.s || 8.5, d.w); });
      var t = (as.ti || []).filter(function(z){ return z.k === D.tipo; })[0] || (D.tipo && (as.ti || []).filter(function(z){ return z.k === ({ retro:'otra', parada:'otra', charla:'capacitacion', taller:'entrenamiento', sensibilizacion:'capacitacion', difusion:'capacitacion' }[D.tipo] || 'otra'); })[0]); if(t){ var r = Math.max(2.6, Math.min(4.4, t.h * .3)); li(t.p, t.x - r, t.y - r, t.x + r, t.y + r, 1.3); li(t.p, t.x + r, t.y - r, t.x - r, t.y + r, 1.3); }
      (as.fi || []).forEach(function(f){ firma(f.r === 'expo' ? D.fe : (D.fr || D.fe), f.p, f); });
      G.slice(k * cabe, (k + 1) * cabe).forEach(function(g, i){ var b = as.bl[Math.floor(i / as.fl.length)], f = as.fl[i % as.fl.length], ty = f.y + f.h / 2 + 2.7, te = Math.min(8, Math.max(5.5, f.h * .52)), ce = function(c, s, neg2){ if(c && s) tx(f.p, s, c.x + 2.5, ty, te, c.w - 5, neg2 ? F[1] : F[0]); };
        ce(b.num, b.nv ? '' : String(k * cabe + i + 1)); ce(b.n, g.n); ce(b.doc, g.doc); ce(b.cargo, g.cargo || (b.area ? '' : g.area)); ce(b.area, g.area || (b.cargo ? '' : g.cargo)); ce(b.emp, g.emp); ce(b.hora, g.hora); ce(b.obs, g.obs); ce(b.nota, g.nota); if(b.firma) firma(g.firma, f.p, { x:b.firma.x + 2, y:f.y + 1, w:b.firma.w - 4, h:f.h - 2 }); });
    }); })(k);
    return cad.then(function(){ return doc.save(); });
  }); }); }); });
}
/* las columnas de una fila, de izquierda a derecha (para decir qué va en cada una) */
function casColumnas(P, f){
  var yc = f.y + f.h / 2, C = [], x = f.x != null ? f.x : P.w / 2, d = _cCelda(P, x, yc), g = 0, z; C.push({ x:_casR(d.x), w:_casR(d.w) }); x = d.x - 3; while(x > 8 && g++ < 16){ z = _cCelda(P, x, yc); if(z.w < 5){ x -= 2; continue; } C.unshift({ x:_casR(z.x), w:_casR(z.w) }); x = z.x - 3; } x = d.x + d.w + 3; g = 0; while(x < P.w - 8 && g++ < 24){ z = _cCelda(P, x, yc); if(z.w < 5){ x += 2; continue; } C.push({ x:_casR(z.x), w:_casR(z.w) }); x = z.x + z.w + 3; }
  return C.filter(function(c){ return c.w >= 12 && c.x > 3 && c.x + c.w < P.w - 3; }).slice(0, 14);
}
/* las filas, desde la primera casilla del nombre hacia abajo */
function casFilas(P, x, y){
  var a = _cCelda(P, x, y), F = [], c = a, cx, k, q, d; if(a.w < 40 || a.h < 7 || a.h > 70) return null; cx = a.x + a.w / 2;
  while(c && F.length < 90){ F.push({ y:_casR(c.y), h:_casR(c.h) }); d = null; for(k = 0; k < 4 && !d; k++){ q = c.y + c.h + 4 + k * 1.5 < P.h - 5 ? _cCelda(P, cx, c.y + c.h + 4 + k * 1.5) : null; if(q && q.h >= 7 && q.h < 70 && Math.abs(q.w - a.w) < Math.max(4, a.w * .05)) d = q; } c = d; }
  return { f:F, a:a };
}
/* los números ya impresos en la hoja no se escriben encima */
function casNumeros(H, as){ as.bl.forEach(function(b){ if(!b.num || !as.fl.length) return; var f = as.fl[0], P = H[f.p]; b.nv = P.seg.some(function(o){ var m = o.y - o.h * .35, cx = o.x + o.w / 2; return cx > b.num.x && cx < b.num.x + b.num.w && m > f.y && m < f.y + f.h; }) ? 1 : 0; if(!b.nv) delete b.nv; }); return as; }
function casEjemplo(){
  var tr = { h:380, p:[[120, 250, 200, 90, 260, 280, 330, 120, 420, 260, 520, 160, 640, 230, 860, 170]] }, N = ['Pérez Soto, Juan', 'Quispe Rojas, Ana', 'Huamán León, Luis', 'Torres Díaz, Rosa', 'Flores Vega, Raúl', 'Ramos Inga, Eva', 'Castro Paz, Iván'], C = ['Operario', 'Oficial', 'Peón', 'Capataz'];
  return { tipo:'capacitacion', fe:tr, fr:tr, v:{ tema:'Trabajos en altura (ejemplo)', fecha:'15/01/2027', hi:'07:30', hf:'09:30', dur:'2 h', expo:'Rosa Ejemplo', expoc:'Supervisora de SST', lugar:'Torre A', obra:'Obra de ejemplo', empresa:'Tu empresa S.A.C.', ruc:'20000000001', dom:'Av. de ejemplo 123, Lima', act:'Construcción', ntrab:'42', nasis:String(N.length), reg:'ASI-2027-0001', nota:'', resp:'Rosa Ejemplo', respc:'Supervisora de SST', fecha2:'15/01/2027' },
    gente:N.map(function(n, i){ return { n:n + ' (ejemplo)', doc:'4000000' + (i + 1), cargo:C[i % 4], area:'Torre A', emp:'Tu empresa', hora:'07:3' + (i % 6), firma:tr, obs:i === 4 ? 'Llegó 07:34' : '' }; }) };
}

/* ══ SUBIRLA Y REVISARLA (la web y la app) ══ D: { bytes, as? } · al(as) cuando la aprueba · no() */
function casRevisar(caja, D, al, no){
  _calcoCss(); if(!document.getElementById('cas-css')){ var st = document.createElement('style'); st.id = 'cas-css'; st.textContent = '.clc-l .cas-c{display:flex;align-items:center;gap:8px;margin:0;padding:6px 12px;border-top:1px solid #edf1f3}.clc-l .cas-c i{font-style:normal;flex:none;width:22px;font-weight:700;color:#1b5fa8}.clc-l .cas-c select{flex:1;min-height:38px;margin:0}'; document.head.appendChild(st); } var T = _cT; caja.innerHTML = '<div class="clco"><p>' + _cE(T('Leyendo tu formato…')) + '</p></div>';
  return calcoHojas(D.bytes, 3).then(function(H){
    var as = D.as ? JSON.parse(JSON.stringify(D.as)) : casArmar(H), E = { sel:null, z:window.innerWidth < 600 ? 1.6 : 1, lleno:true, pide:null, LL:null }; if(!as.fl.length && H.every(function(P){ return P.seg.length < 8; })) H.forEach(function(P){ P.foto = true; for(var i = 0; i < P.gr.length; i++) if(P.gr[i] < 200 && P.gr[i] > 150) P.gr[i] = 201; });
    if(as.fl.length) casNumeros(H, as); else E.lleno = false;
    var nom = { n:'Nombres', doc:'Documento', cargo:'Cargo', area:'Área', emp:'Empresa', hora:'Hora', firma:'Firma', obs:'Observación', nota:'Nota', num:'N.°' };
    /* sin letras que leer (una foto, un escaneo): se toca la primera casilla del nombre y las filas se encuentran solas */
    function pideNombre(){ E.pide = { t:'<b>' + _cE(T('Toca la primera casilla vacía donde va el nombre')) + '</b>', f:function(p, x, y){ var R = casFilas(H[p], x, y); if(!R || R.f.length < 2){ E.pide = null; E.av = 'No se ven bien las líneas de esa casilla. Prueba con una foto más derecha y con luz, o con el PDF.'; return; } E.av = 'Encontramos sus filas. Ahora di qué va en cada columna y agrega los datos de arriba.'; as.fl = R.f.map(function(f){ return { p:p, y:f.y, h:f.h }; }); as.bl = [{ n:{ x:_casR(R.a.x), w:_casR(R.a.w) } }]; } }; }
    if(!as.fl.length) pideNombre();
    function cols(){ var f = as.fl[0], b = as.bl[0]; return f && as.bl.length === 1 ? casColumnas(H[f.p], { x:b.n.x + b.n.w / 2, y:f.y, h:f.h }) : []; }
    function hoja(){ return casPdf(D.bytes, as, casEjemplo()).then(function(b){ return calcoHojas(b, H.length); }).then(function(L){ E.LL = L; }); }
    function pinta(){
      var ok = as.fl.length > 0, W = 100 * E.z, z0 = caja.querySelector('.clc-hs'), sy = z0 ? z0.scrollTop : 0, sx = z0 ? z0.scrollLeft : 0, cap = as.fl.length * Math.max(1, as.bl.length), b0 = as.bl[0] || {}, CC = E.lleno ? [] : cols();
      caja.innerHTML = '<div class="clco"><div class="clc-top"><div class="clc-e' + (ok ? '' : ' mal') + '"><b>' + (ok ? '✓ ' + _cE(T('Entran')) + ' ' + cap + ' ' + _cE(T('personas por hoja')) : _cE(T('No encontramos la lista de participantes'))) + '</b><span>' + _cE(T(ok ? 'La hoja es la tuya, sin cambios. Lo azul lo escribe OBRASST. Si algo no cae en su lugar, toca «Corregir» y arrástralo.' : 'Tiene que tener una tabla con «Apellidos y nombres» y sus filas vacías. Lo mejor es el PDF en blanco. Si es una foto, toca la primera casilla vacía donde va el nombre.')) + '</span></div>' +
        (ok ? '<button type="button" data-a="lleno" class="' + (E.lleno ? '' : 'on') + '">' + _cE(T(E.lleno ? '✎ Corregir' : '👁 Verlo lleno')) + '</button>' : '') + '<button type="button" data-a="menos" aria-label="Achicar">−</button><button type="button" data-a="mas" aria-label="Agrandar">＋</button></div>' + (E.av ? '<div class="clc-av">' + _cE(T(E.av)) + '</div>' : '') + (E.pide ? '<div class="clc-av">' + E.pide.t + ' <button type="button" data-a="nopide">' + _cE(T('Cancelar')) + '</button></div>' : '') +
        '<div class="clc-c"' + (E.lleno ? ' style="grid-template-columns:minmax(0,1fr)"' : '') + '><div class="clc-hs">' + H.map(function(P, p){ return '<div class="clc-h" data-p="' + p + '" style="width:' + W + '%;max-width:' + Math.round(P.w * 1.7 * E.z) + 'px"></div>'; }).join('') + '</div><div class="clc-l"' + (E.lleno ? ' hidden' : '') + '><h4>' + _cE(T('Qué va en cada columna de la lista')) + '</h4>' + CC.map(function(c, i){ var k0 = Object.keys(nom).filter(function(k){ return b0[k] && Math.abs(b0[k].x - c.x) < 4; })[0] || ''; return '<label class="cas-c"><i>' + (i + 1) + '</i><select data-col="' + i + '"><option value="">' + _cE(T('Nada')) + '</option>' + Object.keys(nom).map(function(k){ return '<option value="' + k + '"' + (k === k0 ? ' selected' : '') + '>' + _cE(T(nom[k])) + '</option>'; }).join('') + '</select></label>'; }).join('') + (CC.length ? [] : Object.keys(nom)).map(function(k){ return b0[k] ? '<button type="button"><i>✓</i><span>' + _cE(T(nom[k])) + '</span></button>' : ''; }).join('') +
        '<h4>' + _cE(T('Los datos y las firmas')) + '</h4>' + as.da.map(function(d, i){ return '<button type="button" data-d="' + i + '"><i>✓</i><span>' + _cE(T((CAS_DA.filter(function(x){ return x[0] === d.k; })[0] || [])[1] || d.k)) + '</span></button>'; }).join('') + as.fi.map(function(d, i){ return '<button type="button" data-f="' + i + '"><i>✍</i><span>' + _cE(T(d.r === 'expo' ? 'Firma de quien la dio' : 'Firma del responsable')) + '</span></button>'; }).join('') + (as.ti.length ? '<button type="button"><i>✓</i><span>' + _cE(T('El tipo, con X')) + ' (' + as.ti.length + ')</span></button>' : '') + '<button type="button" data-a="dato"><i>＋</i><span>' + _cE(T('Agregar un dato o una firma')) + '</span></button></div></div>' +
        '<div class="clc-pie"><button type="button" class="pri" data-a="ok"' + (ok && b0.n ? '' : ' disabled') + '>' + _cE(T('Está igual: usar esta hoja')) + '</button>' + (E.sel ? '<button type="button" data-a="quita">' + _cE(T('Quitar lo elegido')) + '</button>' : '') + '<button type="button" data-a="no">' + _cE(T('Volver')) + '</button></div></div>';
      H.forEach(function(P, p){ var h = caja.querySelector('.clc-h[data-p="' + p + '"]'), c = document.createElement('canvas'), src = E.lleno && E.LL && E.LL[p] ? E.LL[p].cv : P.cv; c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); h.appendChild(c); if(!E.lleno) marcas(h, P, p); });
      var z = caja.querySelector('.clc-hs'); z.scrollTop = sy; z.scrollLeft = sx; ata();
    }
    function caj(h, P, cl, x, y, w, a, tx, sel){ var e = document.createElement('div'); e.className = 'clc-m ' + cl + (sel ? ' sel' : ''); e.style.cssText = 'left:' + (100 * x / P.w) + '%;top:' + (100 * y / P.h) + '%;width:' + (100 * w / P.w) + '%;height:' + (100 * a / P.h) + '%'; e.innerHTML = tx; h.appendChild(e); return e; }
    function es(q, i){ return !!(E.sel && E.sel.q === q && E.sel.i === i); }
    function marcas(h, P, p){
      as.bl.forEach(function(b){ var L = as.fl.filter(function(f){ return f.p === p; }); if(!L.length) return; Object.keys(nom).forEach(function(k){ if(b[k]) caj(h, P, 'it', b[k].x, L[0].y, b[k].w, L[L.length - 1].y + L[L.length - 1].h - L[0].y, _cE(T(nom[k])), false).style.pointerEvents = 'none'; }); });
      as.ti.forEach(function(t, i){ if(t.p === p) mueve(caj(h, P, 'co', t.x - 5, t.y - 5, 10, 10, '<i>' + _cE(T(CAS_TI_N[t.k])) + '</i>', es('ti', i)), P, 'ti', i, function(dx, dy){ t.x = _casR(t.x + dx); t.y = _casR(t.y + dy); }); });
      as.da.forEach(function(d, i){ if(d.p === p) mueve(caj(h, P, 'da', d.x, d.y - (d.s || 8) - 1, d.w, (d.s || 8) + 4, _cE(T((CAS_DA.filter(function(x){ return x[0] === d.k; })[0] || [])[1] || d.k)) + '<u></u>', es('da', i)), P, 'da', i, function(dx, dy, tam){ if(tam) d.w = _casR(Math.max(16, d.w + dx)); else { d.x = _casR(d.x + dx); d.y = _casR(d.y + dy); } }); });
      as.fi.forEach(function(d, i){ if(d.p === p) mueve(caj(h, P, 'fi', d.x, d.y, d.w, d.h, '✍ ' + _cE(T(d.r === 'expo' ? 'Quien la dio' : 'Responsable')) + '<u></u>', es('fi', i)), P, 'fi', i, function(dx, dy, tam){ if(tam){ d.w = _casR(Math.max(24, d.w + dx)); d.h = _casR(Math.max(12, d.h + dy)); } else { d.x = _casR(d.x + dx); d.y = _casR(d.y + dy); } }); });
      h.onclick = function(ev){ if(!E.pide) return; var b = h.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * P.w, y = (ev.clientY - b.top) / b.height * P.h, f = E.pide.f; E.pide = null; f(p, _casR(x), _casR(y)); pinta(); };
    }
    function mueve(e, P, q, i, fn){ e.onpointerdown = function(ev){ if(E.pide) return; ev.preventDefault(); ev.stopPropagation(); var b = e.parentNode.getBoundingClientRect(), k = P.w / b.width, x = ev.clientX, y = ev.clientY, tam = ev.target.tagName === 'U', mv = false; e.setPointerCapture(ev.pointerId);
      e.onpointermove = function(m){ var dx = (m.clientX - x) * k, dy = (m.clientY - y) * k; if(!mv && Math.hypot(dx, dy) < 2) return; mv = true; x = m.clientX; y = m.clientY; fn(dx, dy, tam); if(tam){ e.style.width = (parseFloat(e.style.width) + 100 * dx / P.w) + '%'; if(q === 'fi') e.style.height = (parseFloat(e.style.height) + 100 * dy / P.h) + '%'; } else { e.style.left = (parseFloat(e.style.left) + 100 * dx / P.w) + '%'; e.style.top = (parseFloat(e.style.top) + 100 * dy / P.h) + '%'; } };
      e.onpointerup = e.onpointercancel = function(){ e.onpointermove = null; E.sel = { q:q, i:i }; pinta(); }; }; }
    function lleno(b){ if(b){ b.disabled = true; b.textContent = T('Llenándolo…'); } return hoja().then(function(){ E.lleno = true; E.sel = null; pinta(); }, function(){ E.lleno = false; pinta(); }); }
    function ata(){
      Array.prototype.forEach.call(caja.querySelectorAll('[data-col]'), function(s){ s.onchange = function(){ var c = cols()[+s.getAttribute('data-col')], b = as.bl[0]; Object.keys(b).forEach(function(k){ if(b[k] && b[k].x != null && Math.abs(b[k].x - c.x) < 4) delete b[k]; }); if(s.value) b[s.value] = { x:c.x, w:c.w }; casNumeros(H, as); pinta(); }; });
      Array.prototype.forEach.call(caja.querySelectorAll('.clc-l [data-d],.clc-l [data-f]'), function(b){ b.onclick = function(){ var q = b.hasAttribute('data-d') ? 'da' : 'fi', i = +(b.getAttribute('data-d') || b.getAttribute('data-f')); E.sel = { q:q, i:i }; pinta(); }; });
      Array.prototype.forEach.call(caja.querySelectorAll('[data-a]'), function(b){ b.onclick = function(ev){ ev.stopPropagation(); var a = b.getAttribute('data-a');
        if(a === 'mas'){ E.z = Math.min(3, E.z + .4); pinta(); } else if(a === 'menos'){ E.z = Math.max(.6, E.z - .4); pinta(); } else if(a === 'nopide'){ E.pide = null; if(!as.fl.length) pideNombre(); pinta(); } else if(a === 'no') no && no(); else if(a === 'ok') al(as);
        else if(a === 'quita'){ as[E.sel.q].splice(E.sel.i, 1); E.sel = null; pinta(); }
        else if(a === 'dato'){ E.que = 'tema'; E.pide = { t:'<b>' + _cE(T('¿Qué va?')) + '</b> <select id="cas-que">' + CAS_DA.map(function(x){ return '<option value="' + x[0] + '">' + _cE(T(x[1])) + '</option>'; }).join('') + '<option value="f:expo">' + _cE(T('Firma de quien la dio')) + '</option><option value="f:resp">' + _cE(T('Firma del responsable')) + '</option></select> ' + _cE(T('Después toca en la hoja dónde empieza.')), f:function(p, x, y){ if(/^f:/.test(E.que)) as.fi.push({ r:E.que.slice(2), p:p, x:x, y:y, w:110, h:30 }); else as.da.push({ k:E.que, p:p, x:x, y:y, w:130, s:8.5 }); } }; pinta(); var q = document.getElementById('cas-que'); q.onchange = function(){ E.que = q.value; }; }
        else if(a === 'lleno'){ if(E.lleno){ E.lleno = false; pinta(); } else lleno(b); } }; });
    }
    if(as.fl.length) return lleno().then(function(){ return as; }); pinta(); return as;
  }, function(){ caja.innerHTML = '<div class="clco"><p>' + _cE(T('No se pudo abrir ese archivo. Guárdalo como PDF e inténtalo otra vez.')) + '</p><button type="button" data-a="no">' + _cE(T('Volver')) + '</button></div>'; caja.querySelector('[data-a]').onclick = function(){ no && no(); }; });
}
/* el archivo elegido → sus bytes (una foto se vuelve PDF); Excel y Word: que lo guarde como PDF, para que salga igual */
function casLeer(f){
  if(/\.(xlsx?|xlsm|docx?|csv)$/i.test(f.name || '')) return Promise.reject('office'); if(f.size > 12e6) return Promise.reject('grande');
  var img = /^image\//.test(f.type || '') || /\.(jpe?g|png|webp)$/i.test(f.name || ''); return img ? calcoDeFoto(f).then(function(u){ return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength); }) : f.arrayBuffer();
}
var CAS_NO = { office:'Para que salga igual, ábrelo y guárdalo como PDF (Archivo › Guardar como › PDF), y sube ese PDF en blanco.', grande:'Pesa más de 12 MB: comprímelo.' };
