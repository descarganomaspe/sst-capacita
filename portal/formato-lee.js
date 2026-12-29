/* portal/formato-lee.js · LEER EL FORMATO DE LA EMPRESA SOLO, SIN SEÑALAR NADA (29/12/2026) · lo usan la web y la app
   Marcelo: «las empresas subirán sus propios formatos de inspección en Word, PDF o Excel… sin errores de interpretación (evitar que una celda informativa, como la
   fecha, sea reconocida como un punto a verificar)… se descarta un mapeo manual tedioso, celda por celda… en formatos de 40 ítems».
   Antes se leía el TEXTO, renglón por renglón, y se adivinaba por las palabras. Ahora se lee la HOJA, como la lee una persona:
   · 1 · Excel y Word se pasan a hoja (PDF) aquí mismo, con sus celdas, sus colores, su logo y sus bordes; el PDF ya es la hoja.
   · 2 · se encuentran sus celdas (del Excel y el Word se saben; del PDF, por sus líneas).
   · 3 · se busca DÓNDE SE MARCA (C·NC·NA, Sí·No, B·M, los días…). Un punto es la fila que tiene su casilla para marcar en blanco. Lo que no la tiene no es un punto:
         es un título, un dato (Fecha, Obra, Placa…: se llena solo o se escribe al empezar), una firma o la leyenda.
   · 4 · también la hoja que lleva un equipo por fila y lo que se revisa en columnas (extintores, arneses).
   El resultado sirve para el celular (los puntos, en su orden) y para escribir encima de la misma hoja (el «calco» de calco.js). Necesita calco.js y, para Excel y Word, prog-subir.js. */
var FML = { T:null };
function _fmR(v){ return Math.round(v * 10) / 10; }
/* ══ 1 · EXCEL Y WORD → SU HOJA EN PDF ══ → { bytes, pg:[{ w, h, cel, T }], hojas:[nombres], hoja } */
function _fmCaja(html, W){
  _psuCss(); var h = document.createElement('div'), s; h.style.cssText = 'all:initial;position:absolute;left:-30000px;top:0;width:' + W + 'px'; document.body.appendChild(h); s = h.attachShadow({ mode:'open' });
  s.innerHTML = '<style>' + document.getElementById('psu-css').textContent + '.psu-wd p,.psu-xl td{-webkit-text-size-adjust:none;text-size-adjust:none}</style>' + html; return { h:h, s:s };
}
function _fmRgb(c){ var m = /rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[, /]+([\d.]+))?/.exec(c || ''); return !m || (m[4] != null && +m[4] === 0) ? null : [m[1] / 255, m[2] / 255, m[3] / 255]; }
/* los renglones de un elemento, con su sitio en la pantalla: [{ s, x, y, w, h, z (letra), b, i, c, r (girado) }] */
function _fmLineas(el, sin){
  var L = [], w = document.createTreeWalker(el, 4), n, R = document.createRange(), e, st = new Map();
  while((n = w.nextNode())){
    if(!n.nodeValue.trim()) continue; e = n.parentElement; if(sin && e.closest(sin) !== el.closest(sin)) continue; var S = st.get(e); if(!S){ var q = getComputedStyle(e), gi = e.closest('.psu-gi'); S = { z:parseFloat(q.fontSize), b:+q.fontWeight >= 600, i:q.fontStyle === 'italic', c:_fmRgb(q.color), u:/underline/.test(q.textDecorationLine), r:gi ? 1 : 0 }; st.set(e, S); }
    var pon = function(s, a){ var u = L[L.length - 1]; if(a.width < .5 && a.height < .5) return; if(u && u.n === n && (S.r ? Math.abs(u.x - a.left) < 2 : Math.abs(u.y - a.top) < 2 && a.left - u.x - u.w < S.z)){ u.s += ' ' + s; if(S.r){ var b = Math.max(u.y + u.h, a.bottom); u.y = Math.min(u.y, a.top); u.h = b - u.y; } else u.w = a.right - u.x; return; } L.push({ n:n, s:s, x:a.left, y:a.top, w:a.width, h:a.height, z:S.z, b:S.b, i:S.i, c:S.c, u:S.u, r:S.r }); };
    R.selectNodeContents(n); var todo = R.getClientRects(); if(todo.length === 1 && !/\S\s{2,}\S/.test(n.nodeValue)){ var li = n.nodeValue.trim(); if(li !== n.nodeValue){ R.setStart(n, n.nodeValue.indexOf(li)); R.setEnd(n, n.nodeValue.indexOf(li) + li.length); todo = R.getClientRects(); if(!todo.length) continue; } pon(n.nodeValue.replace(/\s+/g, ' ').trim(), todo[0]); continue; }
    var re = /\S+/g, m; while((m = re.exec(n.nodeValue))){ R.setStart(n, m.index); R.setEnd(n, m.index + m[0].length); var rs = R.getClientRects(); if(rs.length) pon(m[0], rs[0]); }
  }
  return L;
}
var _FM_RARO = /[\u2610\u25a1\u25a2\u2611\u2612\u2713\u2714\u2717\u2718\u25a0\u25cf\u25cb\u2022]/;
/* op: { pw, ph, mt, mb, ml, mr, k (px → pt), cx (centrar), una (todo en una hoja), hd (cabecera que se repite, en px) } · filas: lo que no se parte entre dos hojas */
function _fmPinta(raiz, filas, op){
  return _cLib().then(function(PL){ return PL.PDFDocument.create().then(function(doc){ return Promise.all(['Helvetica', 'HelveticaBold', 'HelveticaOblique', 'HelveticaBoldOblique'].map(function(k){ return doc.embedFont(PL.StandardFonts[k]); })).then(function(F){
    var o0 = raiz.getBoundingClientRect(), k = op.k, alto = (op.ph - op.mt - op.mb) / k, PG = [], A = [], u = null, y0 = filas.length ? filas[0].t : 0, p = 0, G = [];
    /* filas que comparten una celda combinada van juntas */
    filas.forEach(function(f){ if(u && f.t < u.b - 2 && u.b - u.t < alto * .5){ u.L.push(f); u.b = Math.max(u.b, f.b); } else { u = { t:f.t, b:f.b, L:[f] }; G.push(u); } });
    G.forEach(function(g){ if((g.b - y0 > alto + 1 && g.t > y0 + 2) || g.L[0].salto){ p++; y0 = g.t; } g.L.forEach(function(f){ f.p = p; f.y0 = y0; }); });
    var nx = function(n){ while(PG.length <= n) PG.push({ pg:doc.addPage([op.pw, op.ph]), w:op.pw, h:op.ph, cel:[], T:[] }); return PG[n]; }, X = function(x){ return op.ml + (op.cx || 0) + (x - o0.left - (op.x0 || 0)) * k; };
    nx(p); var IM = [];
    var pinta = function(el, f, pag, dy){   /* dy: de dónde se mide y en qué altura de la hoja cae */
      var P = nx(pag), pg = P.pg, Y = function(y){ return dy(y); }, H = op.ph, col = function(c){ return PL.rgb(c[0], c[1], c[2]); };
      var txt = function(l, C){
        var F0 = F[(l.b ? 1 : 0) + (l.i ? 2 : 0)], z = l.z * k, c = l.c && (l.c[0] + l.c[1] + l.c[2]) > 0 ? col(l.c) : PL.rgb(0, 0, 0), x = X(l.x), w = l.w * k, ya = Y(l.y), h = l.h * k, s = l.s, t;
        P.T.push({ s:s, x:x, y:l.r ? ya + h : ya + h * .78, w:l.r ? z : w, h:l.r ? h : z, r:l.r }); if(C) C.T.push(P.T[P.T.length - 1]); if(!C || !C.g0) P.T[P.T.length - 1].b = l.b;
        if(!l.r && _FM_RARO.test(s)){ var tot = 0, med = s.split('').map(function(q){ var v = _FM_RARO.test(q) ? z * .8 : F0.widthOfTextAtSize(_cTx(q) || ' ', z); tot += v; return v; }), e = w / (tot || 1), a = x, by = H - (ya + h * .78); s.split('').forEach(function(q, i){ var v = med[i] * e, d = z * .62; if(/[\u2610\u25a1\u25a2\u2611\u2612]/.test(q)){ pg.drawRectangle({ x:a + 1, y:by, width:d, height:d, borderWidth:.7, borderColor:c }); if(q !== '\u2610' && q !== '\u25a1' && q !== '\u25a2') pg.drawText('x', { x:a + 1.6, y:by + 1, size:d, font:F0, color:c }); } else if(/[\u2713\u2714]/.test(q)){ pg.drawLine({ start:{ x:a + 1, y:by + d * .4 }, end:{ x:a + d * .4, y:by }, thickness:1, color:c }); pg.drawLine({ start:{ x:a + d * .4, y:by }, end:{ x:a + d, y:by + d }, thickness:1, color:c }); } else if(/[\u2717\u2718]/.test(q)) pg.drawText('x', { x:a, y:by, size:z, font:F0, color:c }); else if(/[\u25a0\u25cf\u2022]/.test(q)) pg.drawCircle({ x:a + d * .45, y:by + d * .45, size:q === '\u2022' ? z * .12 : d * .4, color:c }); else if(q === '\u25cb') pg.drawCircle({ x:a + d * .45, y:by + d * .45, size:d * .42, borderWidth:.7, borderColor:c }); else { t = _cTx(q); if(t.trim()) pg.drawText(t, { x:a, y:by, size:z, font:F0, color:c }); } a += v; }); return; }
        t = _cTx(s); if(!t.trim()) return; var an = F0.widthOfTextAtSize(t, z), la = l.r ? h : w, sq = Math.max(60, Math.min(115, 100 * la / (an || 1)));
        pg.pushOperators(PL.pushGraphicsState(), PL.setCharacterSqueeze(sq)); if(l.r) pg.drawText(t, { x:x + w * .78, y:H - (ya + h), size:z, font:F0, color:c, rotate:PL.degrees(90) }); else pg.drawText(t, { x:x, y:H - (ya + h * .78), size:z, font:F0, color:c }); pg.pushOperators(PL.popGraphicsState());
        if(l.u && !l.r) pg.drawLine({ start:{ x:x, y:H - (ya + h * .86) }, end:{ x:x + w, y:H - (ya + h * .86) }, thickness:.6, color:c });
      };
      var tds = el.tagName === 'TR' ? [].slice.call(el.children) : [], FO = [], BO = [], TX = []; BO.n0 = 0;
      var celda = function(td){
        var r = td.getBoundingClientRect(), s = getComputedStyle(td), bg = _fmRgb(s.backgroundColor), x = X(r.left), y = Y(r.top), w = r.width * k, h = Math.min(r.height * k, op.ph - op.mb + 8 - y), C = { x:_fmR(x), y:_fmR(y), w:_fmR(w), h:_fmR(h), T:[], g:bg ? Math.round((bg[0] * 3 + bg[1] * 6 + bg[2]) * 25.5) : 255 }; if(w < 1 || h < 1) return;
        if(bg && C.g < 254) FO.push(function(){ pg.drawRectangle({ x:x, y:H - y - h, width:w, height:h, color:col(bg) }); });
        [['Top', x, y, x + w, y], ['Bottom', x, y + h, x + w, y + h], ['Left', x, y, x, y + h], ['Right', x + w, y, x + w, y + h]].forEach(function(b){ var g = parseFloat(s['border' + b[0] + 'Width']) || 0, e = s['border' + b[0] + 'Style'], c = _fmRgb(s['border' + b[0] + 'Color']) || [0, 0, 0]; if(!g || e === 'none' || e === 'hidden') return; BO.push(function(){ pg.drawLine({ start:{ x:b[1], y:H - b[2] }, end:{ x:b[3], y:H - b[4] }, thickness:Math.max(.5, g * k * .8), color:col(c), dashArray:/dash|dot/.test(e) ? [2, 2] : undefined }); }); });
        if(BO.n0 !== BO.length || C.g < 254 || td.textContent.trim()) P.cel.push(C); BO.n0 = BO.length; TX.push(function(){ _fmLineas(td, 'td').forEach(function(l){ txt(l, C); }); }); [].forEach.call(td.querySelectorAll('td'), celda);
      };
      if(tds.length){ tds.forEach(celda); FO.concat(BO, TX).forEach(function(fn){ fn(); }); } else _fmLineas(el).forEach(function(l){ txt(l, null); });
    };
    filas.forEach(function(f){ pinta(f.e, f, f.p, function(y){ return op.mt + (y - f.y0) * k; }); });
    if(op.hd) for(var i = 0; i <= p; i++) op.hd.L.forEach(function(f){ pinta(f.e, f, i, function(y){ return op.hd.y + (y - op.hd.t) * k; }); });
    /* las imágenes, con la fila donde empiezan */
    [].forEach.call(raiz.querySelectorAll('img'), function(im){ var r = im.getBoundingClientRect(); if(r.width < 3 || !im.src) return; var hd = op.hd && im.closest('.psu-hd'), f = hd ? null : filas.filter(function(q){ return q.t <= r.top + 3; }).pop() || filas[0]; for(var j = hd ? 0 : (f ? f.p : 0), z = hd ? p : j; j <= z; j++) (function(j){ var y = hd ? op.hd.y + (r.top - op.hd.t) * k : op.mt + (r.top - (f ? f.y0 : 0)) * k; IM.push(function(){ return _fmImg(PL, doc, im.src).then(function(g){ if(g) nx(j).pg.drawImage(g, { x:X(r.left), y:op.ph - y - r.height * k, width:r.width * k, height:r.height * k }); }); }); })(j); });
    return IM.reduce(function(c, fn){ return c.then(fn); }, Promise.resolve()).then(function(){ return doc.save(); }).then(function(b){ return { bytes:b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), pg:PG.map(function(P){ return { w:P.w, h:P.h, cel:P.cel, T:P.T }; }) }; });
  }); }); });
}
var _FM_IM = {};
function _fmImg(PL, doc, src){
  return new Promise(function(ok){ var i = new Image(); i.onload = function(){ var a = Math.min(1, 1400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * a)); c.height = Math.max(1, Math.round(i.naturalHeight * a)); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL('image/png')); }; i.onerror = function(){ ok(''); }; i.src = src; }).then(function(u){ return u ? doc.embedPng(u) : null; }).catch(function(){ return null; });
}
/* las medidas de la página de Excel: papel, márgenes, orientación y si va ajustado a una hoja */
var _FM_PAP = { 1:[612, 792], 5:[612, 1008], 8:[841.89, 1190.55], 9:[595.28, 841.89], 11:[419.53, 595.28], 14:[612, 936] };
function _fmXlsx(X, i){
  var h = X.hojas[i], d = _psXml(X.z[h.ruta]), ps = _psT(d, 'pageSetup')[0], pm = _psT(d, 'pageMargins')[0], at = function(e, k, v){ var x = e && e.getAttribute(k); return x == null || x === '' ? v : x; }, fit = at(_psT(d, 'pageSetUpPr')[0], 'fitToPage', '0') !== '0', po = _psT(d, 'printOptions')[0];
  /* el área de impresión, si la tiene; y sin las filas y columnas vacías del final */
  var nd = 0, ar = null, all = _psT(_psXml(X.z['xl/workbook.xml']), 'sheet').map(function(s){ return s.getAttribute('name'); }); nd = all.indexOf(h.n); _psT(_psXml(X.z['xl/workbook.xml']), 'definedName').forEach(function(n){ if(/Print_Area/i.test(n.getAttribute('name') || '') && +n.getAttribute('localSheetId') === nd){ var m = /\$?([A-Z]+)\$?(\d+):\$?([A-Z]+)\$?(\d+)\s*$/.exec(n.textContent || ''); if(m) ar = [_psCol(m[1] + m[2]), _psCol(m[3] + m[4])]; } });
  var sal = {}; _psT(_psT(d, 'rowBreaks')[0], 'brk').forEach(function(b){ sal[+b.getAttribute('id')] = 1; });
  return psuXlsxVer(X, i, null, ar).then(function(q){
    var C = _fmCaja(q.html, q.w), raiz = C.s.querySelector('.psu-xl'), F = [].map.call(raiz.querySelectorAll('table>tbody>tr'), function(tr, j){ var r = tr.getBoundingClientRect(), b = r.bottom; [].forEach.call(tr.children, function(td){ if(td.rowSpan > 1) b = Math.max(b, td.getBoundingClientRect().bottom); }); return { e:tr, t:r.top, b:b, salto:!!sal[+tr.getAttribute('data-r')] && j > 0 }; });
    while(F.length && !F[F.length - 1].e.textContent.trim() && !F[F.length - 1].e.querySelector('td[style*="border-"]')) F.pop();
    var pap = _FM_PAP[+at(ps, 'paperSize', 9)] || _FM_PAP[9], ech = at(ps, 'orientation', '') === 'landscape', ml = +at(pm, 'left', .7) * 72, mr = +at(pm, 'right', .7) * 72, mt = +at(pm, 'top', .75) * 72, mb = +at(pm, 'bottom', .75) * 72, r0 = raiz.getBoundingClientRect(), W = 0; F.forEach(function(f){ [].forEach.call(f.e.children, function(td){ if(td.textContent.trim() || /border-|background/.test(td.getAttribute('style') || '')) W = Math.max(W, td.getBoundingClientRect().right - r0.left); }); }); W = W || q.w;
    /* si no dice cómo se imprime y es ancha, se echa la hoja */
    if(!ech && at(ps, 'orientation', '') === '' && W * .75 > (pap[0] - ml - mr) * 1.35) ech = true; if(ech) pap = [pap[1], pap[0]];
    var an = pap[0] - ml - mr, al = pap[1] - mt - mb, k = Math.min(.75 * (fit ? 1 : +at(ps, 'scale', 100) / 100), an / W), T = F.length ? F[F.length - 1].b - F[0].t : 1; if(k < .3 && an < 780){ ml = mr = 20; an = pap[0] - 40; k = an / W; } if(fit && at(ps, 'fitToHeight', '1') === '1' && T * k > al) k = Math.max(.32, al / T); else if(T * k > al && T * k < al * 1.12) k = al / T;
    return _fmPinta(raiz, F, { pw:pap[0], ph:pap[1], mt:mt, mb:mb, ml:ml, k:k, cx:at(po, 'horizontalCentered', '0') !== '0' || W * k < an * .98 && fit ? (an - W * k) / 2 : 0 }).then(function(R){ C.h.remove(); return R; }, function(e){ C.h.remove(); throw e; });
  });
}
function _fmDocx(X){
  var W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', at = function(e, k, v){ var x = e ? (e.getAttributeNS(W, k) || e.getAttribute('w:' + k)) : ''; return x === '' || x == null ? v : +x; }, d = _psXml(X.z['word/document.xml']), S = _psT(d, 'pgSz'), M = _psT(d, 'pgMar'), sz = S[S.length - 1], mg = M[M.length - 1], pw = at(sz, 'w', 11906) / 20, ph = at(sz, 'h', 16838) / 20, ml = at(mg, 'left', 1440) / 20, mt = Math.abs(at(mg, 'top', 1440)) / 20, mb = Math.abs(at(mg, 'bottom', 1440)) / 20, hy = at(mg, 'header', 708) / 20;
  return psuDocxVer(X).then(function(q){
    var C = _fmCaja(q.html, q.w), raiz = C.s.querySelector('.psu-wd'), uno = function(e){ if(e.tagName === 'TABLE') return [].map.call(e.querySelectorAll(':scope>tbody>tr'), function(tr){ var r = tr.getBoundingClientRect(), b = r.bottom; [].forEach.call(tr.children, function(td){ if(td.rowSpan > 1) b = Math.max(b, td.getBoundingClientRect().bottom); }); return { e:tr, t:r.top, b:b }; }); var r = e.getBoundingClientRect(); return [{ e:e, t:r.top, b:r.bottom, salto:!!e.querySelector('.psu-sp') }]; }, junta = function(L){ return [].reduce.call(L, function(a, e){ return a.concat(uno(e)); }, []); };
    var hd = raiz.querySelector('.psu-hd'), H = hd ? junta(hd.children).filter(function(f){ return f.e.textContent.trim() || f.e.querySelector('img'); }) : [], F = junta([].filter.call(raiz.children, function(e){ return !e.classList.contains('psu-hd'); })); while(F.length && !F[F.length - 1].e.textContent.trim() && !F[F.length - 1].e.querySelector('img,td')) F.pop();
    var k = .75, hh = H.length ? (H[H.length - 1].b - H[0].t) * k : 0, y1 = H.length ? Math.max(mt, hy + hh + 4) : mt, o = raiz.getBoundingClientRect();
    return _fmPinta(raiz, F, { pw:pw, ph:ph, mt:y1, mb:mb, ml:0, k:k, hd:H.length ? { L:H, t:H[0].t, y:hy } : null }).then(function(R){ C.h.remove(); return R; }, function(e){ C.h.remove(); throw e; });
  });
}
/* ══ 2 · LAS CELDAS DE UN PDF ══ por sus líneas y por donde cambia el color: P.cel = [{ x, y, w, h, T, g }] */
function fmlCeldas(P){
  if(P.cel && P.cel.length) return P.cel; var W = P.W, H = P.H, g = P.gr, S = CALCO.S, HL = [], VL = [], x, y, r, hu, e, C = [];
  var TX = (P.T || []).filter(function(t){ return !t.r; }), enH = function(y, a, b){ y /= S; a /= S; b /= S; return TX.some(function(t){ return y > t.y - t.h && y < t.y + t.h * .4 && a > t.x - 3 && b < t.x + t.w + 3; }); }, enV = function(x, a, b){ x /= S; a /= S; b /= S; return TX.some(function(t){ return x >= t.x - 1 && x <= t.x + t.w + 1 && a >= t.y - t.h * 1.1 && b <= t.y + t.h * .4; }); };
  for(y = 1; y < H; y++){ r = -1; hu = 0; for(x = 0; x <= W; x++){ e = x < W && Math.abs(g[y * W + x] - g[(y - 1) * W + x]) > 20; if(e){ if(r < 0) r = x; hu = 0; } else if(r >= 0 && (++hu > 2 || x === W)){ if(x - hu - r >= 18 && !enH(y, r, x - hu)) HL.push([y, r, x - hu]); r = -1; hu = 0; } } }
  for(x = 1; x < W; x++){ r = -1; hu = 0; for(y = 0; y <= H; y++){ e = y < H && Math.abs(g[y * W + x] - g[y * W + x - 1]) > 20; if(e){ if(r < 0) r = y; hu = 0; } else if(r >= 0 && (++hu > 2 || y === H)){ if(y - hu - r >= 14 && !enV(x, r, y - hu)) VL.push([x, r, y - hu]); r = -1; hu = 0; } } }
  if(HL.length > 9000 || VL.length > 9000) return P.cel = [];
  var gr = function(L){ var G = [], u = null; L.sort(function(a, b){ return a[0] - b[0]; }).forEach(function(l){ if(u && l[0] - u.b <= 3 && l[0] - u.a <= 5) { u.b = l[0]; u.L.push([l[1], l[2]]); } else G.push(u = { a:l[0], b:l[0], L:[[l[1], l[2]]] }); }); return G.map(function(q){ var M = []; q.L.sort(function(a, b){ return a[0] - b[0]; }).forEach(function(s){ var z = M[M.length - 1]; if(z && s[0] <= z[1] + 5) z[1] = Math.max(z[1], s[1]); else M.push(s.slice()); }); return { v:(q.a + q.b) / 2, L:M }; }); };
  var YL = gr(HL), XL = gr(VL), nx = XL.length - 1, ny = YL.length - 1; if(nx < 1 || ny < 1 || nx * ny > 60000) return P.cel = [];
  var cub = function(q, a, b){ var t = 0; q.L.forEach(function(s){ t += Math.max(0, Math.min(b, s[1] + 2) - Math.max(a, s[0] - 2)); }); return t >= (b - a) * .7; }, par = new Int32Array(nx * ny), i, j, raiz = function(a){ while(par[a] !== a) a = par[a] = par[par[a]]; return a; }; for(i = 0; i < par.length; i++) par[i] = i;
  for(j = 0; j < ny; j++) for(i = 0; i < nx; i++){ var id = j * nx + i, a; if(i && !cub(XL[i], YL[j].v, YL[j + 1].v)){ a = raiz(id - 1); par[raiz(id)] = a; } if(j && !cub(YL[j], XL[i].v, XL[i + 1].v)){ a = raiz(id - nx); par[raiz(id)] = a; } }
  var R = {}; for(j = 0; j < ny; j++) for(i = 0; i < nx; i++){ var z = raiz(j * nx + i), q = R[z] = R[z] || { x0:XL[i].v, x1:XL[i + 1].v, y0:YL[j].v, y1:YL[j + 1].v, a:0, ab:0 }; q.x0 = Math.min(q.x0, XL[i].v); q.x1 = Math.max(q.x1, XL[i + 1].v); q.y0 = Math.min(q.y0, YL[j].v); q.y1 = Math.max(q.y1, YL[j + 1].v); q.a += (XL[i + 1].v - XL[i].v) * (YL[j + 1].v - YL[j].v); if((!i && !cub(XL[0], YL[j].v, YL[j + 1].v)) || (i === nx - 1 && !cub(XL[nx], YL[j].v, YL[j + 1].v)) || (!j && !cub(YL[0], XL[i].v, XL[i + 1].v)) || (j === ny - 1 && !cub(YL[ny], XL[i].v, XL[i + 1].v))) q.ab = 1; }
  Object.keys(R).forEach(function(k){ var q = R[k], w = (q.x1 - q.x0) / S, h = (q.y1 - q.y0) / S; if(q.ab || w < 5 || h < 6 || q.a < (q.x1 - q.x0) * (q.y1 - q.y0) * .95) return; var m = [], u, v; for(u = 1; u < 8; u++) for(v = 1; v < 6; v++) m.push(g[Math.round(q.y0 + (q.y1 - q.y0) * v / 6) * W + Math.round(q.x0 + (q.x1 - q.x0) * u / 8)]); m.sort(function(a, b){ return a - b; }); var f = 255, n = 0; m.forEach(function(s){ var c = m.filter(function(t){ return Math.abs(t - s) < 7; }).length; if(c > n){ n = c; f = s; } }); C.push({ x:_fmR(q.x0 / S), y:_fmR(q.y0 / S), w:_fmR(w), h:_fmR(h), T:[], g:f }); });
  /* cada letra, en su celda (si un texto cruza de una celda a otra, se parte por palabras) */
  var en = function(x, y){ var r = null; C.forEach(function(c){ if(x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h && (!r || c.w * c.h < r.w * r.h)) r = c; }); return r; };
  (P.T || []).forEach(function(t){ var my = t.r ? (t.y + t.yb) / 2 - t.h * .35 : t.y - t.h * .35, c = en(t.x + Math.min(3, t.w / 2), my), d = t.r ? c : en(t.x + t.w - Math.min(3, t.w / 2), my); if(t.r){ c = en(t.x + t.w / 2, t.yb - 2) || c; if(c) c.T.push({ s:t.s, x:t.x, y:t.yb, w:t.w, h:t.w, r:1 }); return; } if(c && c === d){ c.T.push(t); return; }
    var n = t.s.length, re = /\S+/g, m; while((m = re.exec(t.s))){ var a = t.x + t.w * m.index / n, b = t.w * m[0].length / n, o = en(a + b / 2, my); if(o) o.T.push({ s:m[0], x:a, y:t.y, w:b, h:t.h }); } });
  return P.cel = C;
}
/* el texto de cada celda, en su orden, y sus renglones */
function _fmTexto(c){
  if(c.L) return c; var L = [], r; if(c.T.some(function(t){ return t.r; })){ c.L = c.T.map(function(t){ return { s:t.s.trim(), x:t.x, y:t.y, w:t.w, h:t.h, r:1 }; }).sort(function(a, b){ return Math.abs(a.x - b.x) > 3 ? a.x - b.x : b.y - a.y; }); c.r = 1; }
  else { c.T.slice().sort(function(a, b){ return a.y - b.y; }).forEach(function(t){ if(r && Math.abs(r.y - t.y) < Math.max(2.5, t.h * .4)) r.T.push(t); else L.push(r = { y:t.y, T:[t] }); }); c.L = L.map(function(q){ q.T.sort(function(a, b){ return a.x - b.x; }); var s = '', f = 0; q.T.forEach(function(t, i){ if(i && t.x - f > t.h * .14 && !/\s$/.test(s) && !/^\s/.test(t.s)) s += t.x - f > t.h * 2.2 ? '   ' : ' '; s += t.s; f = t.x + t.w; }); return { s:s.trim(), x:q.T[0].x, y:q.y, w:f - q.T[0].x, h:Math.max.apply(null, q.T.map(function(t){ return t.h; })), T:q.T }; }); }
  c.L = c.L.filter(function(l){ return l.s; }); c.s = c.L.map(function(l){ return l.s; }).join(' ').replace(/\s+/g, ' ').trim(); c.n = _cN(c.s); return c;
}
/* ══ 3 · ENTENDER LA HOJA ══ */
var _FM_NUM = /^(\d{1,3}([.,]\d{1,3})*[.)°º-]*|[ivxlc]{1,5}[.)]|[a-z][.)])$/i, _FM_VAC = /^[\s\-_()\[\].☐□○o…]*$/i;
/* qué es cada columna, por su título */
var _FM_ROL = [['num', /^(n|nro|no|num|numero|item|items|it|nº|orden)$/], ['obs', /^(observacion|observaciones|obs|comentario|comentarios|detalle de la observacion|hallazgos?|descripcion del hallazgo|evidencias?|sustento)\b/], ['norma', /^(norma|base legal|articulo|art|referencia( legal| normativa)?|requisito legal|codigo norma|ds \d)/], ['foto', /^(foto|fotos|imagen|registro fotografico)/], ['val', /^(cantidad|cant|stock|minimo|maximo|valor|medida|medicion|lectura|resultado de|fecha|vencimiento|f vencimiento|plazo|responsable|accion|acciones|medida correctiva|peso|unidad|und|um|serie|lote|marca|codigo)\b/], ['peso', /^(puntaje|ponderacion|pts|%)/]];
function _fmRol(n){ for(var i = 0; i < _FM_ROL.length; i++) if(_FM_ROL[i][1].test(n)) return _FM_ROL[i][0]; return 'txt'; }
/* lo que es un dato y no un punto, cuando va solo y corto */
var _FM_ADM = /^((lugar y )?fecha( y hora)?( de (la )?(inspeccion|revision|elaboracion|emision))?|hora( de (inicio|termino|inspeccion))?|firmas?( y sello| y nombre)?( del? [a-z ]{3,30})?|nombres?( y apellidos?| completo| y firma)?( del? [a-z ]{3,30})?|apellidos y nombres|cargo|puesto|dni|empresa( contratista)?|contratista|razon social|ruc|obra|proyecto|lugar|sede|area( de trabajo)?|frente( de trabajo)?|zona|sector|ubicacion|turno|placa|marca|modelo|serie|(n |nro |numero )?(de )?(serie|placa|interno)|codigo|version|revision|pagina|elaborado( por)?|revisado( por)?|aprobado( por)?|inspector|inspeccionado( por)?|realizado( por)?|supervisor( ssoma| sst| de [a-z ]{3,20})?|responsable( del? [a-z ]{3,25})?|operador|conductor|observaciones( generales)?|comentarios( generales)?|recomendaciones|conclusiones?|leyenda|nota|v b( [a-z ]{3,20})?|visto bueno|kilometraje|horometro)$/;
var _FM_TOT = /^(total|sub ?total|puntaje|porcentaje|promedio|suma|resultado (final|total)|calificacion( final)?|nota final|% de|cumplimiento total)\b/;
function _fmOp(n){ return _C_OP[n] || (/^(si|c|b|ok)( |$)/.test(n) && n.length < 14 && /^(si cumple|c cumple|b bueno|si s|ok conforme|c conforme)$/.test(n) ? 'C' : (/^(no cumple nc|nc no cumple|m malo|nc no conforme)$/.test(n) ? 'NC' : (/^(na no aplica|n a no aplica|no aplica na|no aplicable)$/.test(n) ? 'NA' : (/^r regular$/.test(n) ? 'R' : '')))); }
/* las columnas donde se marca: grupos de casillas de título que se tocan (C·NC·NA) o los días */
function _fmGrupos(H){
  var G = []; H.forEach(function(P, p){
    var C = P.cel.filter(function(c){ return c.n && c.w < 130 && c.h < 130; }), F = []; C.forEach(function(c){ var k = _fmOp(c.n), d = c.n in _C_DIA ? _C_DIA[c.n] + 1 : 0, m = /^\d{1,2}$/.test(c.n) && +c.n > 0 && +c.n < 32 ? +c.n : 0; if(k || d || m) F.push({ c:c, k:k, d:d, m:m }); });
    F.sort(function(a, b){ return a.c.y - b.c.y || a.c.x - b.c.x; }); var us = new Set();
    F.forEach(function(f){ if(us.has(f)) return; var L = [f], u = f, s; us.add(f); do{ s = F.filter(function(q){ return !us.has(q) && Math.abs(q.c.y + q.c.h / 2 - u.c.y - u.c.h / 2) < 4 && Math.abs(q.c.x - u.c.x - u.c.w) < 4; })[0]; if(s){ L.push(s); us.add(s); u = s; } } while(s);
      /* hacia la izquierda también (si se empezó por una del medio) */
      u = f; do{ s = F.filter(function(q){ return !us.has(q) && Math.abs(q.c.y + q.c.h / 2 - u.c.y - u.c.h / 2) < 4 && Math.abs(q.c.x + q.c.w - u.c.x) < 4; })[0]; if(s){ L.unshift(s); us.add(s); u = s; } } while(s);
      var nu = L.filter(function(q){ return q.m; }), da = L.filter(function(q){ return q.d; });
      if(nu.length >= 7 && nu[nu.length - 1].m - nu[0].m === nu.length - 1){ G.push({ p:p, tipo:'mes', y:f.c.y, y1:f.c.y + f.c.h, C:nu.map(function(q){ return { d:q.m, x:q.c.x, w:q.c.w }; }) }); return; }
      if(da.length >= 5){ var a = 0, D = da.map(function(q){ var d = q.d - 1; if(!d) d = a === 1 ? 2 : (a === 2 ? 3 : 2); a = d; return { d:d, x:q.c.x, w:q.c.w }; }).filter(function(q, i, z){ return !i || q.d > z[i - 1].d; }); if(D.length >= 5){ G.push({ p:p, tipo:'sem', y:f.c.y, y1:f.c.y + f.c.h, C:D }); return; } }
      var O = L.filter(function(q){ return q.k; }), tr = [], g = null; O.forEach(function(q){ if(!g || g.some(function(z){ return z.k === q.k; })) tr.push(g = []); g.push(q); });
      tr.forEach(function(t){ var k = t.map(function(q){ return q.k; }); if(k.indexOf('C') < 0 || k.indexOf('NC') < 0) return; G.push({ p:p, tipo:'opc', brm:t.some(function(q){ return /^(b|m|r|bueno|malo|regular|bien|mal)\b/.test(q.c.n); }), y:f.c.y, y1:f.c.y + f.c.h, C:t.map(function(q){ return { k:q.k, x:q.c.x, w:q.c.w, n:q.c.s }; }) }); });
    }); }); return G;
}
function _fmEn(P, x, y){ var r = null; P.cel.forEach(function(c){ if(x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h && (!r || c.w * c.h < r.w * r.h)) r = c; }); return r; }
/* las celdas de una franja (la fila), entre dos x */
function _fmFila(P, y0, y1, x0, x1){ var m = (y0 + y1) / 2; return P.cel.filter(function(c){ return c.y <= m && c.y + c.h >= m && c.x >= x0 - 2 && c.x + c.w <= x1 + 2; }).sort(function(a, b){ return a.x - b.x; }); }
function _fmLimpia(t){ return t.replace(/^\s*(\d{1,3}([.,]\d{1,3})+[.)-]*|\d{1,3}[.)-]+|[ivxlc]{1,5}[.)-]+|[a-z][.)]|[-–•●▪◦·*➢►✓✔☐□])\s+(?=\S)/i, '').replace(/[\s_.…]{3,}$/, '').replace(/\s+/g, ' ').trim(); }
/* → M: { tipo, esc, col|dia, fl:[{ p, y, h, x, w, t, num, k:'pto'|'tit'|'no', du }], ob, vc, mat, da, cx, op, fi, fs, ac, cod, rev, nombre } */
function fmlEntiende(H, op){
  op = op || {}; H.forEach(function(P){ fmlCeldas(P); P.cel.forEach(_fmTexto); });
  var M = { v:1, tipo:'opc', esc:'CNCNA', col:[], fl:[], ob:null, vc:[], da:[], cx:[], op:[], fi:[], us:H.map(function(){ return []; }) }, G = _fmGrupos(H), X = _fmMatriz(H, G);
  if(X) _fmMatPon(M, X, H); else if(G.length) _fmLista(M, H, G);
  if(!M.mat && !M.fl.some(function(f){ return f.k === 'pto'; })) _fmLetra(M, H);
  if(!M.mat && !M.fl.some(function(f){ return f.k === 'pto'; })) _fmRenglon(M, H);
  _fmDatos(M, H); _fmFirmas(M, H); _fmCabeza(M, H, op.nombre || ''); return M;
}
/* ── una lista: cada fila, un punto; a la derecha, sus casillas ── */
function _fmLista(M, H, G){
  /* el tipo que manda: los días si los hay; si no, el que se repite */
  var ti = G.some(function(g){ return g.tipo === 'mes'; }) ? 'mes' : (G.some(function(g){ return g.tipo === 'sem'; }) ? 'sem' : 'opc'); G = G.filter(function(g){ return g.tipo === ti; }).sort(function(a, b){ return a.p - b.p || a.y - b.y || a.C[0].x - b.C[0].x; }); M.tipo = ti; var us = new Set(), FL = [], VC = {}, OB = null;
  G.forEach(function(g){ if(us.has(g)) return; us.add(g); var x0 = g.C[0].x, x9 = g.C[g.C.length - 1].x + g.C[g.C.length - 1].w, cx = x0 + g.C[0].w / 2, w0 = g.C[0].w, otro = function(p, c){ return G.filter(function(q){ return q !== g && q.p === p && Math.abs(q.C[0].x - x0) < 6 && Math.abs(q.y - c.y) < 4; })[0]; };
    /* a la izquierda llega hasta el grupo anterior de la misma altura (dos listas, una al lado de la otra) */
    var iz = 0, de = 9999; G.forEach(function(q){ if(q.p !== g.p || Math.abs(q.y - g.y) > 4 || q === g) return; var f = q.C[q.C.length - 1]; if(f.x + f.w <= x0 + 1) iz = Math.max(iz, f.x + f.w); if(q.C[0].x >= x9 - 1) de = Math.min(de, q.C[0].x); });
    var CB = _fmCab(H[g.p], g, iz, x0), CD = _fmCab(H[g.p], g, x9, de).filter(function(c){ return de > 9000 || c.x + c.w <= de - 60; }), R = [], gen = CB.filter(function(c){ return c.rol === 'txt'; })[0], tg = gen && !/^(descripcion|aspectos?|puntos?|criterios?|requisitos?|elementos?|condicion(es)?|actividad(es)?|verificacion(es)?|detalle|preguntas?|partes?|componentes?|lista|items?|que se|equipo|lo que|inspeccion|parametros?|situacion|evaluacion)\b/.test(gen.n) ? gen.s : ''; if(tg) R.push({ p:g.p, y:g.y, h:g.y1 - g.y, x:gen.x, w:gen.w, t:_fmLimpia(tg), k:'tit', cab:1 });
    if(!R.length){ var ar = H[g.p].cel.filter(function(c){ return c.s && c.w > (x9 - iz) * .5 && _fmArr(c, Math.min.apply(null, CB.concat([{ y:g.y }]).map(function(q){ return q.y; }))) && c.x <= x0; })[0]; if(ar && G.length > 1 && ar.s.length < 90 && !/:|formato|codigo|version/.test(ar.n + (/:\s*$/.test(ar.s) ? ':' : ''))) R.push({ p:g.p, y:ar.y, h:ar.h, x:ar.x, w:ar.w, t:_fmLimpia(ar.s), k:'tit', cab:1 }); }
    M.us[g.p].push([Math.min.apply(null, CB.map(function(c){ return c.y; }).concat([g.y])), g.y1, iz, de]);
    for(var p = g.p; p < H.length; p++){ var P = H[p], y = p === g.p ? g.y1 + 2 : 0, y9 = y, c, van = 0;
      while(y < P.h){ c = _fmEn(P, cx, y); if(!c){ var sg = P.cel.filter(function(q){ return q.y > y && cx >= q.x && cx <= q.x + q.w; }).sort(function(a, b){ return a.y - b.y; })[0]; if(!sg) break; if(van && sg.y - y9 > 60 && !otro(p, sg)) { var ig = _fmFila(P, sg.y, sg.y + sg.h, x0, x9); if(ig.length < g.C.length) break; } y = sg.y + 1.5; continue; }
        var ot = otro(p, c); if(ot){ us.add(ot); y = c.y + c.h + 1.5; if(ot.y1 > y) y = ot.y1 + 1.5; y9 = y; var cb = _fmCab(P, ot, iz, x0), ge = cb.filter(function(q){ return q.rol === 'txt'; })[0], yo = Math.min.apply(null, cb.map(function(q){ return q.y; }).concat([ot.y])); M.us[p].push([yo, ot.y1, iz, de]); if(ge && ge.s && gen && ge.s !== gen.s) R.push({ p:p, y:ot.y, h:ot.y1 - ot.y, x:ge.x, w:ge.w, t:_fmLimpia(ge.s), k:'tit', cab:1 }); else { var su = P.cel.filter(function(q){ return q.s && q.w > (x9 - iz) * .5 && _fmArr(q, yo) && q.x <= x0; })[0]; if(su && !R.some(function(z){ return z.p === p && Math.abs(z.y - su.y) < 3; })) R.push({ p:p, y:su.y, h:su.h, x:su.x, w:su.w, t:_fmLimpia(su.s), k:'tit', cab:1 }); } continue; }
        var f = _fmFilaDe(P, p, c, g, iz, x0, CB); if(f){ R.push(f); if(f.ok) van++; if(f.en) y9 = c.y + c.h; } y = c.y + c.h + 1.5; }
      if(!van && p > g.p) break; }
    _fmClases(R); while(R.length && !/pto|fir/.test(R[R.length - 1].k)) R.pop(); H.forEach(function(P, p){ var L = R.filter(function(f){ return f.p === p; }); if(L.length) M.us[p].push([L[0].y, L[L.length - 1].y + L[L.length - 1].h, iz, de]); }); FL = FL.concat(R);
    if(!M.col.length && !M.dia){ var xc = function(q){ return Object.assign({}, q.k ? { k:q.k } : { d:q.d }, { x:_fmR(q.x + q.w / 2) }); }; if(ti === 'opc') M.col = g.C.map(xc); else M.dia = g.C.map(xc); M.x0 = x0; M.brm = g.brm; if(g.brm) M.esc = g.C.some(function(q){ return q.k === 'R'; }) ? 'BRM' : 'BMNA'; }
    else if(ti === 'opc' && Math.abs(M.x0 - x0) > 4) R.forEach(function(f){ f.c = {}; g.C.forEach(function(q){ f.c[q.k] = _fmR(q.x + q.w / 2); }); });
    /* las otras columnas: observaciones, y las que se llenan en cada punto (cantidad, fecha de vencimiento…) */
    var pt = R.filter(function(f){ return f.k === 'pto'; }); CD.concat(CB).forEach(function(c){ if(!pt.length || c.rol === 'num' || c.rol === 'foto') return; var vac = pt.filter(function(f){ var q = _fmEn(H[f.p], c.x + c.w / 2, f.y + f.h / 2); return q && !q.s && Math.abs(q.w - c.w) < 6; }).length; if(vac < pt.length * .8) return; if(c.rol === 'obs' || (c.x > x9 - 2 && c.rol === 'txt' && !OB && c.w > 60)){ if(!M.ob) M.ob = { x:_fmR(c.x + 2), w:_fmR(c.w - 4) }; else if(Math.abs(M.ob.x - c.x - 2) > 5) pt.forEach(function(f){ f.ob = { x:_fmR(c.x + 2), w:_fmR(c.w - 4) }; }); return; } if(!M.ob && c.x > x9 - 2 && c.w > 60 && /accion|medida/.test(c.n)){ M.ob = { x:_fmR(c.x + 2), w:_fmR(c.w - 4) }; return; } if(c.w < 22 || VC[c.n] || c.x < x0 && c.rol === 'txt') return; VC[c.n] = 1; M.vc.push({ n:c.s.slice(0, 40), x:_fmR(c.x + 2), w:_fmR(c.w - 4), t:/fecha|vencim|plazo|caduc/.test(c.n) ? 'fecha' : (/cantidad|cant|stock|numero|^n /.test(c.n) ? 'num' : 'txt') }); });
  });
  M.fl = FL;
}
function _fmArr(c, y){ return c.y + c.h < y + 3 && c.y + c.h > y - 14; }
/* los títulos de las columnas que hay a un lado de las casillas (pueden ocupar dos filas) */
function _fmCab(P, g, a, b){ var L = P.cel.filter(function(c){ return c.s && c.x >= a - 2 && c.x + c.w <= b + 2 && c.y <= g.y + (g.y1 - g.y) / 2 + 1 && c.y + c.h >= g.y1 - 4 && c.y + c.h <= g.y1 + 6; }).sort(function(p, q){ return p.x - q.x; }); if(!L.length) L = P.cel.filter(function(c){ return c.s && c.x >= a - 2 && c.x + c.w <= b + 2 && Math.abs(c.y + c.h - g.y) < 4; }).sort(function(p, q){ return p.x - q.x; }); return L.map(function(c){ return { x:c.x, y:c.y, w:c.w, h:c.h, s:c.s, n:c.n, rol:_fmRol(c.n) }; }); }
function _fmFilaDe(P, p, c, g, iz, x0, CB){
  var m = g.C.map(function(q){ return _fmEn(P, q.x + q.w / 2, c.y + c.h / 2); }), en = m.every(function(q, i){ return q && Math.abs(q.w - g.C[i].w) < Math.max(4, g.C[i].w * .15); }), va = en && m.every(function(q, i){ return !q.s || _FM_VAC.test(q.s) || _fmOp(q.n) === (g.C[i].k || '-') || q.n === _cN(g.C[i].n || '-'); }), L = _fmFila(P, c.y, c.y + c.h, iz, x0), num = '', cat = '', T = [];
  L.forEach(function(q){ if(!q.s) return; if(!num && _FM_NUM.test(q.s)){ num = q.s; return; } var r = CB.filter(function(z){ return Math.abs(z.x + z.w / 2 - q.x - q.w / 2) < Math.max(8, z.w * .3); })[0]; if(r && r.rol === 'num' && q.s.length < 9){ num = q.s; return; } if(r && /norma|foto|peso|val/.test(r.rol) && L.length > 1) return; if(q.h > c.h * 1.7 && q.h > c.h + 8){ cat = q.s; return; } T.push(q); });
  if(!T.length && !en){ T = L.filter(function(q){ return q.s; }).concat(c.s && c.x < x0 - 5 ? [c] : []); if(!T.length && c.s && c.w > g.C[0].w * 1.6) T = [c]; }
  if(!T.length) return null; var A = T.map(function(q){ return q.s; }), t = A.length === 1 ? A[0] : (A[0].length <= 40 && A[1].length >= 12 ? A[0].replace(/[:.\s]+$/, '') + ': ' + A.slice(1).join(' · ') : A.join(' · ')), nl = /^\s*(\d{1,3}([.,]\d{1,3})*)\s*[.)-]?\s+\S/.exec(t); if(!num && nl) num = nl[1]; var dp = /:\s*$/.test(t); t = _fmLimpia(t);
  if(t.length < 2 || !/[A-Za-zÁÉÍÓÚÑáéíóúñ]{2}/.test(t)) return null; var x = Math.min.apply(null, T.map(function(q){ return q.x; })), w = Math.max.apply(null, T.map(function(q){ return q.x + q.w; })) - x;
  return { p:p, y:_fmR(c.y), h:_fmR(c.h), x:_fmR(x), w:_fmR(w), t:t, num:num.replace(/[.)°º-]+$/, ''), cat:cat, g:T[0].g, ok:va, en:en, dp:dp, n:_cN(t) };
}
/* de cada fila: ¿es un punto, el título de un bloque o no va? */
function _fmClases(R){
  var F = R.filter(function(f){ return !f.cab; }), V = F.filter(function(f){ return f.ok; }), nu = V.filter(function(f){ return f.num; }).length, conN = nu >= V.length * .6 && nu > 2, dec = V.filter(function(f){ return /\d[.,]\d/.test(f.num); }).length, enD = dec >= V.length * .5 && dec > 1, gs = {}, g0 = 255, gm = 0; V.forEach(function(f){ var k = Math.round(f.g / 6); gs[k] = (gs[k] || 0) + 1; if(gs[k] > gm){ gm = gs[k]; g0 = f.g; } }); var may = V.filter(function(f){ return _ipMayusF(f.t); }).length > V.length * .7;
  F.forEach(function(f){
    if(!f.ok){ f.k = f.en ? 'no' : (f.t.length <= 110 && !_FM_ADM.test(f.n) && !_FM_TOT.test(f.n) && !/firma|^nota\b|leyenda|\b[a-z]{1,2}\s*[=:]\s*\w+.*\b[a-z]{1,2}\s*[=:]/i.test(f.t) ? 'tit' : 'no'); return; }
    var pin = Math.abs(f.g - g0) > 9, ent = /^\d+$|^[ivxlc]+$/i.test(f.num);
    if(_FM_TOT.test(f.n) && !(conN && f.num)) f.k = 'no';
    else if(enD && ent && f.t.length <= 90) f.k = 'tit';
    else if(conN && !f.num && (pin || _ipMayusF(f.t) || f.dp) && f.t.length <= 110 && !_FM_ADM.test(f.n)) f.k = 'tit';
    else if(!conN && pin && f.t.length <= 110 && (!may || pin)) f.k = 'tit';
    else if(!f.num && _FM_ADM.test(f.n)) f.k = /firma/.test(f.n) ? 'fir' : 'dat';
    else if(!conN && !f.num && !may && _ipMayusF(f.t) && f.t.length <= 60 && V.length > 5) f.k = 'tit';
    else { f.k = 'pto'; if(conN && !f.num){ f.du = 1; } } });
  /* un título sin puntos debajo no es un título: era un punto con su casilla */
  R.forEach(function(f, i){ if(f.k !== 'tit' || !f.ok || f.cab) return; var s = R.slice(i + 1).filter(function(q){ return q.k !== 'no'; })[0]; if(!s || s.k === 'tit'){ if(conN && !f.num && !enD) return; f.k = 'pto'; f.du = 1; } });
  /* la categoría que ocupa varias filas a la izquierda, como título */
  var u = ''; for(var i = 0; i < R.length; i++){ var f = R[i]; if(f.k === 'pto' && f.cat && f.cat !== u){ u = f.cat; R.splice(i, 0, { p:f.p, y:f.y, h:f.h, x:f.x, w:f.w, t:_fmLimpia(f.cat), k:'tit', cab:1, cat1:1 }); i++; } }
}
function _ipMayusF(s){ var l = String(s).replace(/[^A-Za-zÁÉÍÓÚÑÜáéíóúñü]/g, ''); return l.length > 2 && l.replace(/[^A-ZÁÉÍÓÚÑÜ]/g, '').length / l.length >= .8; }
/* ── una hoja con un equipo (o un trabajador) por fila: lo que se revisa va en las columnas ── */
var _FM_DAT = [['num', /^(n|nro|no|num|numero|item|orden|n de (extintor|orden))$/], ['obs', /observacion|comentario|hallazgo|condicion encontrada|recomendacion/], ['firma', /^firma/], ['foto', /^foto|evidencia/], ['codigo', /^(codigo|cod|tag|interno|placa|identificacion|n (de )?(interno|placa|identificacion|equipo|extintor|arnes|serie interna))\b/], ['serie', /serie|^s n$/], ['marca', /^marca( y? ?modelo)?$/], ['modelo', /^modelo/], ['tipo', /^(tipo|clase|agente|descripcion|equipo|herramienta|maquina|vehiculo|nombre del (equipo|producto))\b/], ['ubicacion', /^(ubicacion|area|lugar|frente|sector|zona|nivel|piso|ambiente)\b/], ['nombre', /nombre|apellido|trabajador|usuario|operador|asignado/], ['dni', /^(dni|documento|d n i)/], ['cargo', /^(cargo|puesto|ocupacion|especialidad)/], ['empresa', /^(empresa|contratista|razon social)/], ['resp', /^responsable/], ['vence', /^(proxim[ao]|vence|vencimiento|fecha de vencimiento|f vencimiento)( .{0,14}recarga)?$|^(vencimiento|vence)\b.*recarga/], ['hidro', /hidrostatica/], ['x', /^(capacidad|peso|kg|lb|libras|cantidad|color|talla|hora|turno|fecha|f |vencimiento|vence|proxim|ultim|recarga|prueba hidrostatica|p h |vigencia|vida util|unidad|accion|medida|plazo|estado del levantamiento|levantamiento|ano\b)/]];
function _fmMatriz(H, G){
  var mej = null; H.forEach(function(P, p){
    /* franjas de celdas de la misma altura, y seguidas */
    var B = {}, K; P.cel.forEach(function(c){ var k = Math.round(c.y) + ':' + Math.round(c.h), j = [k, (Math.round(c.y) - 1) + ':' + Math.round(c.h), (Math.round(c.y) + 1) + ':' + Math.round(c.h), Math.round(c.y) + ':' + (Math.round(c.h) + 1), Math.round(c.y) + ':' + (Math.round(c.h) - 1)].filter(function(q){ return B[q]; })[0] || k; (B[j] = B[j] || []).push(c); });
    K = Object.keys(B).map(function(k){ var L = B[k].sort(function(a, b){ return a.x - b.x; }); return { y:L[0].y, h:L[0].h, L:L, va:!L.some(function(c, i){ return /[A-Za-zÁÉÍÓÚÑáéíóúñ]{3}/.test(c.s) && !_fmOp(c.n); }) }; }).filter(function(b){ return b.L.length >= 4 && b.h < 70; }).sort(function(a, b){ return a.y - b.y; });
    var ig = function(a, b){ return a.L.length === b.L.length && a.L.every(function(c, i){ return Math.abs(c.x - b.L[i].x) < 2.5 && Math.abs(c.w - b.L[i].w) < 3; }); }, S = null;
    K.forEach(function(b){ if(!b.va){ S = null; return; } if(S && Math.abs(b.y - S.f) < 4 && ig(b, S.R[0])){ S.R.push(b); S.f = b.y + b.h; } else S = { p:p, R:[b], f:b.y + b.h }; if(S.R.length >= 3 && (!mej || (S.R.length * S.R[0].L.length > mej.R.length * mej.R[0].L.length && !(mej.mt && !S.mt)))){ S.C = _fmMatCab(P, S.R[0]); if(S.C && S.C.P.length >= 2) mej = S; } });
  });
  if(!mej) return null; var X = mej.C, F = mej.R.map(function(b){ return { p:mej.p, y:_fmR(b.y), h:_fmR(b.h) }; }); X.F = F; X.p = mej.p; X.f = mej.f; X.x0 = mej.R[0].L[0].x; X.x1 = mej.R[0].L[mej.R[0].L.length - 1].x + mej.R[0].L[mej.R[0].L.length - 1].w;
  /* la misma tabla en las hojas que siguen */
  for(var p = mej.p + 1; p < H.length; p++) H[p].cel.filter(function(c){ return Math.abs(c.x - X.x0) < 2.5 && Math.abs(c.w - mej.R[0].L[0].w) < 3; }).forEach(function(c){ var L = _fmFila(H[p], c.y, c.y + c.h, X.x0, X.x1); if(L.length === mej.R[0].L.length && !L.some(function(q){ return /[A-Za-z]{3}/.test(q.s); })) F.push({ p:p, y:_fmR(c.y), h:_fmR(c.h) }); });
  return X;
}
function _fmMatCab(P, b){
  var cab = function(c, y){ return P.cel.filter(function(q){ return Math.abs(q.y + q.h - y) < 4 && q.x <= c.x + c.w / 2 && q.x + q.w >= c.x + c.w / 2; }).sort(function(a, z){ return a.w - z.w; })[0]; }, O = { P:[], D:[], ob:null, y0:b.y }, u = null, brm = 0;
  b.L.forEach(function(c){
    var h = cab(c, b.y), n, k, x = _fmR(c.x + c.w / 2); if(!h || !h.s) return; O.y0 = Math.min(O.y0, h.y); k = _fmOp(h.n);
    if(k && c.w < 60){ var s = cab(h, h.y); if(s && s.s && !_fmOp(s.n)){ O.y0 = Math.min(O.y0, s.y); if(/^(b|m|bueno|malo|r)$/.test(h.n)) brm = 1; if(u && u.o === s && !u.c[k]) u.c[k] = x; else { u = { n:_fmLimpia(s.s), o:s, c:{} }; u.c[k] = x; O.P.push(u); } return; } }
    u = null; n = h.n; var r = (_FM_DAT.filter(function(q){ return q[1].test(n); })[0] || ['pto'])[0];
    if(r === 'num') return; if(r === 'obs'){ if(!O.ob) O.ob = { x:_fmR(c.x + 2), w:_fmR(c.w - 4) }; return; } if(r === 'firma' || r === 'foto') return;
    if(r === 'pto' && c.w < 95) O.P.push({ n:_fmLimpia(h.s).replace(/-\s+/g, ''), x:x }); else O.D.push({ n:_fmLimpia(h.s).slice(0, 40), k:r === 'pto' ? 'x' : r, x:_fmR(c.x + 2), w:_fmR(c.w - 4) });
  });
  /* el color del encabezado de arriba («Verificación: B/M») dice con qué letras se marca */
  O.brm = brm || P.cel.some(function(c){ return c.y < b.y && c.y > b.y - 220 && /\bb\b.{0,12}\bm\b|bueno.{0,20}malo/.test(c.n); }); O.reg = P.cel.some(function(c){ return c.y < b.y && c.y > b.y - 220 && /bueno.{0,24}regular|\bb r m\b/.test(c.n); }); O.P.forEach(function(q){ delete q.o; }); return O;
}
function _fmMatPon(M, X, H){ M.mat = { F:X.F, D:X.D }; M.ob = X.ob; if(X.brm) M.esc = X.P.some(function(q){ return q.c && q.c.R; }) || X.reg ? 'BRM' : 'BMNA'; M.fl = X.P.map(function(q){ return { p:X.p, y:X.y0, h:X.F[0].y - X.y0, x:(q.x || q.c.C || 0) - 8, w:16, t:q.n, num:'', k:'pto', m:1, mp:q.c ? { c:q.c } : { x:q.x } }; }); X.F.forEach(function(f){ M.us[f.p].push([f.y, f.y + f.h, X.x0 - 1, X.x1 + 1]); }); M.us[X.p].push([X.y0 - 1, X.f, X.x0 - 1, X.x1 + 1]); }
/* ── una sola columna para anotar («Estado», «Cumple», «C / NC / NA») ── */
function _fmLetra(M, H){
  var G = [], RE = /^(cumple|cumplimiento|conforme|conformidad|estado|condicion|verificacion|resultado|calificacion|evaluacion|check|marcar|ok|inspeccion|valoracion|respuesta|(si|c|b)( y| o)? ?(no|nc|m|r m)( o)? ?(na|n a)?)( [a-z ]{0,14})?$/; H.forEach(function(P, p){ P.cel.forEach(function(c){ if(!c.n || c.w > 130 || c.w < 14 || !RE.test(c.n)) return; var b = _fmEn(P, c.x + c.w / 2, c.y + c.h + 4); if(!b || b.s || Math.abs(b.w - c.w) > 4) return; G.push({ p:p, tipo:'opc', y:c.y, y1:c.y + c.h, brm:/\bb\b.*\bm\b|bueno/.test(c.n), C:[{ k:'L', x:c.x, w:c.w, n:c.s }] }); }); });
  if(!G.length) H.forEach(function(P, p){ /* sin título que lo diga: la primera columna angosta y vacía a la derecha de los textos */
    if(G.length) return; var T = {}; P.cel.forEach(function(c){ if(c.s || c.w > 130 || c.w < 14) return; var L = _fmFila(P, c.y, c.y + c.h, 0, c.x).pop(); if(!L || L.s.length < 9 || c.x - L.x - L.w > 4) return; var k = Math.round(c.x / 2); (T[k] = T[k] || []).push(c); }); var k = Object.keys(T).filter(function(k){ return T[k].length >= 4; }).sort(function(a, b){ return T[b].length - T[a].length; })[0]; if(!k) return; var c = T[k].sort(function(a, b){ return a.y - b.y; })[0], h = _fmEn(P, c.x + c.w / 2, c.y - 3); if(h && _fmRol(h.n) === 'val') return; G.push({ p:p, tipo:'opc', y:h && h.s ? h.y : c.y - 12, y1:c.y, C:[{ k:'L', x:c.x, w:c.w, n:h ? h.s : '' }] }); });
  if(G.length){ M.fl = []; M.vc = []; M.ob = null; M.col = []; _fmLista(M, H, G); }
}
/* dónde cae cada letra de un renglón */
var _fmCv = null; function _fmAncho(s){ if(!_fmCv){ _fmCv = document.createElement('canvas').getContext('2d'); _fmCv.font = '20px Arial'; } return _fmCv.measureText(s).width; }
function _fmLetras(T){ var s = '', X = [], f = null; T.forEach(function(t){ if(f != null && t.x - f > t.h * .14){ var n = t.x - f > t.h * 2 ? 3 : 1; for(var j = 0; j < n; j++){ s += ' '; X.push(f + (t.x - f) * j / n); } } var W = _fmAncho(t.s) || 1; for(var i = 0; i < t.s.length; i++){ s += t.s[i]; X.push(t.x + t.w * _fmAncho(t.s.slice(0, i)) / W); } f = t.x + t.w; }); X.push(f || 0); return { s:s, X:X }; }
/* los renglones de una hoja: los de las celdas y los sueltos */
function _fmRengs(P){
  if(P.rg) return P.rg; var O = []; P.cel.forEach(function(c){ if(!c.r) c.L.forEach(function(l){ O.push(Object.assign({ c:c, y:l.y, h:l.h }, _fmLetras(l.T || [l]))); }); }); var en = new Set(); P.cel.forEach(function(c){ c.T.forEach(function(t){ en.add(t); }); }); var L = [], r = null;
  (P.T || []).filter(function(t){ return !t.r && !en.has(t) && !_fmEn(P, t.x + 1, t.y - t.h * .35); }).sort(function(a, b){ return a.y - b.y || a.x - b.x; }).forEach(function(t){ if(r && Math.abs(r.y - t.y) < Math.max(2.5, t.h * .4)) r.T.push(t); else L.push(r = { y:t.y, T:[t] }); });
  L.forEach(function(q){ q.T.sort(function(a, b){ return a.x - b.x; }); O.push(Object.assign({ c:null, y:q.y, h:Math.max.apply(null, q.T.map(function(t){ return t.h; })), b:q.T[0].b }, _fmLetras(q.T))); }); return P.rg = O.sort(function(a, b){ return a.y - b.y || a.X[0] - b.X[0]; });
}
/* ── «… Sí ( ) No ( )» en el mismo renglón ── */
var _FM_CAJ = /\(\s*\)|\[\s*\]|[☐□▢]|_{2,6}/g;
function _fmCajas(r){ var B = [], m, re = new RegExp(_FM_CAJ.source, 'g'); while((m = re.exec(r.s))) B.push({ i:m.index, f:m.index + m[0].length, x:_fmR((r.X[m.index] + r.X[m.index + m[0].length]) / 2), g:/^_/.test(m[0]) }); return B; }
function _fmOps(r){   /* → { t (lo de antes), c:{ C:x… } } */
  var B = _fmCajas(r); if(B.length < 2) return null; var re = '(s[ií]|no|n\\/?a|c|nc|b|r|m|cumple|no cumple|no aplica|conforme|no conforme|bueno|malo|regular)', an = r.s.slice(0, B[0].i), D = new RegExp('(^|[\\s:.,;|-])' + re + '\\s*:?\\s*$', 'i').exec(an), o = {}, ini, n = 0;
  if(D){ ini = D.index + D[1].length; B.forEach(function(b, i){ var s = r.s.slice(i ? B[i - 1].f : ini, b.i), q = new RegExp('^\\W*' + re + '\\s*:?\\s*$', 'i').exec(s), k = q && _C_OP[_cN(q[1])]; if(k && !o[k]){ o[k] = b.x; n++; } }); }
  else { ini = B[0].i; B.forEach(function(b, i){ var s = r.s.slice(b.f, i + 1 < B.length ? B[i + 1].i : r.s.length), q = new RegExp('^\\s*' + re + '(?![a-záéíóúñ])', 'i').exec(s), k = q && _C_OP[_cN(q[1])]; if(k && !o[k]){ o[k] = b.x; n++; } }); }
  return n >= 2 && o.C && o.NC ? { t:r.s.slice(0, ini).trim(), c:o, brm:/\b(bueno|malo)\b|\bb\s*\(/i.test(r.s) } : null;
}
function _fmRenglon(M, H){
  var R = []; H.forEach(function(P, p){ var pre = null; _fmRengs(P).forEach(function(r){
    var o = _fmOps(r), t, x = r.X[0], w = r.X[r.X.length - 1] - x; if(o){ t = o.t; var cel = null, num = ''; if(t.length < 4 && r.c){ var L = _fmFila(P, r.c.y, r.c.y + r.c.h, 0, r.c.x).filter(function(q){ return q.s; }); L.forEach(function(q){ if(_FM_NUM.test(q.s) && !num) num = q.s; }); cel = L.filter(function(q){ return !_FM_NUM.test(q.s); }).pop(); if(cel){ t = cel.s; x = cel.x; w = cel.w; } } else if(t.length < 4 && pre && !pre.o){ t = pre.s.trim(); x = pre.X[0]; }
      var nl = /^\s*(\d{1,3}([.,]\d{1,3})*)\s*[.)-]?\s+\S/.exec(t); if(nl) num = nl[1]; t = _fmLimpia(t); if(t.length > 3){ R.push({ p:p, y:_fmR(r.c ? r.c.y : r.y - r.h), h:_fmR(r.c ? r.c.h : r.h * 1.4), x:_fmR(x), w:_fmR(w), t:t, num:num.replace(/[.)-]+$/, ''), g:255, ok:true, en:true, n:_cN(t), c:o.c }); if(o.brm) M.esc = o.c.R ? 'BRM' : 'BMNA'; } }
    else { t = r.s.trim(); if(/[A-Za-zÁ-ú]{3}/.test(t) && t.length <= 90 && !/_{3,}|:\s*\S/.test(t) && (_ipMayusF(t) || r.b || /^\d{1,2}[.)]\s/.test(t) || (r.c && r.c.g < 240))) R.push({ p:p, y:_fmR(r.c ? r.c.y : r.y - r.h), h:_fmR(r.c ? r.c.h : r.h * 1.4), x:_fmR(x), w:_fmR(w), t:_fmLimpia(t), num:'', g:r.c ? r.c.g : 255, ok:false, en:false, n:_cN(t) }); }
    pre = Object.assign({ o:o }, r); }); });
  if(R.filter(function(f){ return f.ok; }).length < 2) return; _fmClases(R); while(R.length && R[0].k !== 'pto' && (R[1] || {}).k !== 'pto') R.shift(); while(R.length && R[R.length - 1].k !== 'pto') R.pop();
  /* solo queda como título el que tiene puntos debajo */
  M.fl = R.filter(function(f, i){ return f.k === 'pto' || (R[i + 1] && R[i + 1].k === 'pto'); }); var a = M.fl.filter(function(f){ return f.c; })[0]; M.col = ['C', 'NC', 'NA', 'R'].filter(function(k){ return a.c[k]; }).map(function(k){ return { k:k, x:a.c[k] }; }); M.fl.forEach(function(f){ M.us[f.p].push([f.y, f.y + f.h, 0, 9999]); });
}
/* ── los datos de la cabecera: lo que va al lado (o debajo) de su rótulo ── */
var _FM_NOD = /^(codigo de formato|version|pagina|pag|revision|rev|elaborado|revisado|aprobado|fecha de (aprobacion|emision|elaboracion|version|vigencia|actualizacion)|vigencia|formato|leyenda|nota|importante|instrucciones|indicaciones|objetivo|referencia|datos|informacion|anexo|sistema)\b/;
function _fmDato(n){ n = n.replace(/^\d+ /, ''); var d = CALCO_DATOS.filter(function(x){ return x[2].test(n); })[0]; if(d) return d[0]; return (/^(fecha (y hora )?(de )?(la )?(inspeccion|revision|uso|verificacion|check list)|fecha dd mm.*|dia|semana( del)?)$/.test(n) ? 'fecha' : (/^(obra|proyecto|sede|unidad|centro de trabajo)( .{0,14})?$/.test(n) ? 'obra' : (/^(empresa|contrata|contratista|sub ?contratista)( .{0,24})?$/.test(n) ? 'empresa' : (/^(area|lugar|frente|ubicacion|zona|sector)( .{0,24})?$/.test(n) ? 'frente' : (/^(nombre )?(del? )?(inspector|operador|conductor|chofer|operario)( .{0,16})?$|^(inspeccionado|realizado|revisado|verificado|ejecutado|elaborado) por$|^responsable de (la )?(inspeccion|verificacion)$/.test(n) ? 'op' : (/^cargo( .{0,20})?$/.test(n) ? 'cargo' : (/^(responsable|supervisor|jefe|encargado)( del?)?( la)? (area|frente|trabajo|turno|campo|obra|zona)$|^residente( de obra)?$|^responsable$/.test(n) ? 'prod' : (/^(supervisor|responsable|jefe|encargado|prevencionista)( de)? (sst|ssoma|seguridad|hse|ssma)\b/.test(n) ? 'sst' : (/^placa( .{0,12})?$|^(codigo|n|numero)( del?)? (equipo|herramienta|tablero|andamio|extintor|vehiculo|maquina|arnes)$|^(equipo|tablero|andamio|vehiculo) n$|^codigo( del?)?( la)? (?!formato|documento)[a-z]{4,}$/.test(n) ? 'codigo' : (/^mes( y ano)?$/.test(n) ? 'mes' : '')))))))))); }
function _fmUsada(M, p, x, y){ return M.us[p].some(function(z){ return y > z[0] - 1 && y < z[1] + 1 && x >= z[2] - 1 && x <= z[3] + 1; }); }
function _fmDatos(M, H){
  var ya = {}, ult = M.fl.filter(function(f){ return f.k === 'pto'; }).reduce(function(a, f){ return !a || f.p > a.p || (f.p === a.p && f.y > a.y) ? f : a; }, null), des = function(p, y){ return ult && (p > ult.p || (p === ult.p && y > ult.y + ult.h)); }; if(M.mat) ult = M.mat.F[M.mat.F.length - 1]; M.pos = []; _fmAcciones(M, H);
  var pon = function(lab, p, x, y, w, z, h, du){
    var s = lab.replace(/^\s*\d+[.)]\s+/, '').replace(/[:\s._]+$/, '').replace(/\s+/g, ' ').trim(), n = _cN(s), k = _fmDato(n); if(!n || w < 16) return; var o = { p:p, x:_fmR(x), y:_fmR(y), w:_fmR(Math.min(w, 420)), s:_fmR(Math.max(6, Math.min(9.5, z))) }; if(h) o.h = _fmR(h);
    if(des(p, y) && /^(nombres?( y apellidos?)?|apellidos y nombres|fecha|cargo|dni|hora|firma)$/.test(n)){ M.pos.push(Object.assign({ n:n }, o)); return; }
    if(k && !ya[k]){ ya[k] = 1; M.da.push(Object.assign({ k:k }, o)); return; } if(k === 'fecha' && ya[k] && des(p, y)){ M.da.push(Object.assign({ k:k }, o)); return; } if(k && ya[k] && k !== 'nota') k = ''; if(k) return;
    if(_FM_NOD.test(n) || s.length > 46 || s.split(' ').length > 8 || !/[a-záéíóúñ]{2}/i.test(s) || _fmOp(n) || M.cx.length > 23 || M.cx.some(function(c){ return _cN(c.n) === n; })) return; M.cx.push(Object.assign({ n:s.charAt(0).toUpperCase() + (_ipMayusF(s) ? s.slice(1).toLowerCase() : s.slice(1)), t:/fecha|vence|vencimiento/.test(n) ? 'fecha' : (/^(n|numero|cantidad|kilometraje|horometro|peso|altura|n de .*)$/.test(n) ? 'num' : 'txt') }, o)); };
  M.fl.forEach(function(f){ if(f.k !== 'dat' || !H[f.p]) return; var d = _fmFila(H[f.p], f.y, f.y + f.h, f.x + f.w - 3, H[f.p].w).filter(function(q){ return !q.s; }); if(d.length) pon(f.t, f.p, d[0].x + 3, f.y + f.h / 2 + 3, d[d.length - 1].x + d[d.length - 1].w - d[0].x - 6, 8); f.k = 'no'; });
  H.forEach(function(P, p){
    P.cel.slice().sort(function(a, b){ return a.y - b.y || a.x - b.x; }).forEach(function(c){
      if(!c.s || c.r || _fmUsada(M, p, c.x + c.w / 2, c.y + c.h / 2) || c.L.length > 3) return; if(_FM_CAJ.test(c.s) && c.s.replace(new RegExp(_FM_CAJ.source, 'g'), '').trim().length > 2){ _FM_CAJ.lastIndex = 0; _fmMarcas(M, P, p, c); return; } _FM_CAJ.lastIndex = 0;
      var l = c.L[c.L.length - 1], z = l.h, dp = /:\s*$/.test(c.s), n = _cN(c.s); if(/:\s*\S/.test(c.s) || (/firma/.test(n) || _FM_FIR.test(n) && !dp) && des(p, c.y)) return; if(/^v ?b\b/.test(n)) return; if(/^(formato|registro|anexo)\b/.test(n)) return;
      var r = P.cel.filter(function(q){ return q !== c && Math.abs(q.x - c.x - c.w) < 5 && q.y <= c.y + c.h / 2 && q.y + q.h >= c.y + c.h / 2; })[0], kn = _fmDato(n), my = function(q){ return q.y + q.h / 2 + z * .35; };
      if(r && !r.s){ if(r.w < 16 || (!dp && !kn && c.w > P.w * .5)) return; if(!dp && !kn && !_fmFila(P, c.y, c.y + c.h, 0, P.w).some(function(q){ return q.s && (/:\s*$/.test(q.s) || _fmDato(q.n)); }) && c.g > 245) return; pon(c.s, p, r.x + 3, r.h > z * 3.4 ? r.y + z * 1.3 : my(r), r.w - 6, z, r.h > z * 3.4 ? r.h : 0); return; }
      var fr = c.x + c.w - l.x - l.w - 6, ab = kn === 'nota' && P.cel.filter(function(q){ return !q.s && Math.abs(q.y - c.y - c.h) < 4 && q.x < c.x + 5 && q.w > 80 && q.h > 13; })[0]; if(ab){ pon(c.s, p, ab.x + 4, ab.y + z * 1.3, ab.w - 8, z, ab.h); return; } if((dp || (kn && c.L.length === 1)) && fr > 34 && !(r && r.s && !dp)){ if(c.h > z * 3.2 && l.y - c.y < z * 2 && kn !== 'fecha'){ pon(c.s, p, c.x + 4, l.y + z * 1.35, c.w - 8, z, c.y + c.h - l.y - 3); return; } pon(c.s, p, l.x + l.w + 3, l.y, fr, z); return; }
      var b = P.cel.filter(function(q){ return Math.abs(q.y - c.y - c.h) < 4 && Math.abs(q.x - c.x) < 4 && Math.abs(q.w - c.w) < 8; })[0]; if(b && !b.s && (dp || kn || c.g < 250)) pon(c.s, p, b.x + 3, b.h > z * 3.4 ? b.y + z * 1.3 : my(b), b.w - 6, z, b.h > z * 3.4 ? b.h : 0); });
    /* los renglones sueltos: «Fecha: ______   Hora: ______» */
    _fmRengs(P).forEach(function(r){ if(_fmUsada(M, p, r.X[0], r.y - 2)) return; var re = /([^_…]{2,}?)\s*(_{3,}|\.{6,}|…{2,})/g, m, hay = 0, z = r.h; while((m = re.exec(r.s))){ var lab = m[1].replace(/^.*\s{3,}(?=\S)/, '').trim(); if(!/[A-Za-zÁ-ú]{2}/.test(lab)) continue; hay = 1; var a = m.index + m[0].length - m[2].length; pon(lab, p, r.X[a] + 2, r.y - .5, r.X[m.index + m[0].length] - r.X[a] - 3, z); }
      if(hay || r.c) return; var q = /^\s*([^:]{2,40}):\s*$/.exec(r.s); if(q && _fmDato(_cN(q[1]))){ var x = r.X[r.X.length - 1] + 3, s = _fmRengs(P).filter(function(o){ return o !== r && Math.abs(o.y - r.y) < 5 && o.X[0] > x; })[0]; pon(q[1], p, x, r.y, Math.min(260, (s ? s.X[0] : P.w - 40) - x - 4), z); } });
  });
}
/* «Planeada ( )  No planeada ( )», «Día ( ) Noche ( )»: lo que se marca en la cabecera */
function _fmMarcas(M, P, p, c){
  var L = []; _fmRengs(P).filter(function(r){ return r.c === c; }).forEach(function(r){ var B = _fmCajas(r); if(!B.length) return; var an = B[0].i > 1; B.forEach(function(b, i){ var s = (an ? r.s.slice(i ? B[i - 1].f : 0, b.i) : r.s.slice(b.f, i + 1 < B.length ? B[i + 1].i : r.s.length)).replace(/[:\s.,;/-]+$/, '').replace(/^[\s.,;/-]+/, '').trim(); if(an && !i && /:/.test(s)){ c.lb = s.split(':')[0]; s = s.split(':').pop().trim(); } if(s && s.length < 40) L.push({ t:s, x:b.x, y:_fmR(r.y - r.h * .35), h:_fmR(r.h * 1.2) }); }); }); if(!L.length) return;
  var izq = P.cel.filter(function(q){ return Math.abs(q.x + q.w - c.x) < 5 && q.s && q.y <= c.y + c.h / 2 && q.y + q.h >= c.y + c.h / 2; })[0], n = (c.lb || (izq ? izq.s : '')).replace(/[:\s]+$/, '').trim(), que = '', K = L.map(function(o){ var k = _cN(o.t); return /^(no planeada|no programada|no planificada|inopinada|imprevista|opinada|no anunciada|especial|extraordinaria)/.test(k) ? 'no' : (/^(planeada|programada|planificada|planeado|programado|rutinaria|periodica)/.test(k) ? 'prog' : (/^(dia|diurno|manana|1er turno)$/.test(k) ? 'dia' : (/^(noche|nocturno|tarde|2do turno)$/.test(k) ? 'noche' : ''))); });
  if(K.indexOf('prog') > -1) que = 'clase'; else if(K.indexOf('dia') > -1 && K.indexOf('noche') > -1) que = 'turno'; M.op.push({ p:p, que:que, n:que ? '' : (n ? n.charAt(0).toUpperCase() + (_ipMayusF(n) ? n.slice(1).toLowerCase() : n.slice(1)) : 'Marca lo que corresponde').slice(0, 46), o:L.map(function(o, i){ return { t:o.t, k:K[i], x:o.x, y:o.y, h:o.h }; }) });
}
/* ── el cuadro de acciones correctivas del final: se llena con lo que no cumplió ── */
function _fmAcciones(M, H){
  H.forEach(function(P, p){ if(M.ac) return; P.cel.forEach(function(c){ if(M.ac || !c.s || !/^(condicion|hallazgo|observacion|desviacion|no conformidad|descripcion|deficiencia|incumplimiento)/.test(c.n) || _fmUsada(M, p, c.x + c.w / 2, c.y + c.h / 2)) return; var L = _fmFila(P, c.y, c.y + c.h, 0, P.w).filter(function(q){ return q.s && Math.abs(q.h - c.h) < 6; }), C = { h:{ x:_fmR(c.x + 2), w:_fmR(c.w - 4) } }; L.forEach(function(q){ var k = /accion|medida|correcc|levantamiento/.test(q.n) ? 'a' : (/responsable|encargado/.test(q.n) ? 'r' : (/fecha|plazo/.test(q.n) ? 'f' : (/estado|cumplim/.test(q.n) ? 'e' : (/^(n|item|nro|no)$/.test(q.n) ? 'n' : '')))); if(q !== c && k && !C[k]) C[k] = { x:_fmR(q.x + 2), w:_fmR(q.w - 4) }; }); if(!C.a && !C.r) return;
      var F = [], y = c.y + c.h + 2, d; while((d = _fmEn(P, c.x + c.w / 2, y)) && !d.s && Math.abs(d.w - c.w) < 5 && F.length < 40){ F.push({ y:_fmR(d.y), h:_fmR(d.h) }); y = d.y + d.h + 2; } if(!F.length) return; M.ac = { p:p, F:F, C:C }; M.us[p].push([c.y, F[F.length - 1].y + F[F.length - 1].h, 0, P.w]); }); });
}
/* ── las firmas ── */
var _FM_FIR = /firma|^v ?b\b|visto bueno|^(operador|operario|conductor|inspector|electricista|supervisor|residente|jefe|capataz|prevencionista|elaborado|revisado|aprobado|inspeccionado|realizado|verificado)\b/;
function _fmFirmas(M, H){
  var f1 = M.fl.filter(function(f){ return f.k === 'fir'; })[0], f0 = null; if(f1){ if(M.dia) M.fs = { p:f1.p, y:f1.y, h:f1.h }; else { var fd = _fmFila(H[f1.p], f1.y, f1.y + f1.h, f1.x + f1.w - 3, H[f1.p].w).filter(function(q){ return !q.s; }); if(fd.length) f0 = { n:f1.n, p:f1.p, Z:{ x:fd[0].x, y:f1.y, w:fd[fd.length - 1].x + fd[fd.length - 1].w - fd[0].x, h:f1.h } }; } f1.k = 'no'; }
  var ult = M.mat ? M.mat.F[M.mat.F.length - 1] : M.fl.filter(function(f){ return f.k === 'pto'; }).reduce(function(a, f){ return !a || f.p > a.p || (f.p === a.p && f.y > a.y) ? f : a; }, null), C = f0 ? [f0] : [], RE = _FM_FIR;
  H.forEach(function(P, p){ var va = function(y){ return !ult ? y > P.h * .5 : (p > ult.p || (p === ult.p && y > ult.y + ult.h - 2)); };
    P.cel.forEach(function(c){ if(!c.s || !va(c.y) || !RE.test(c.n) || c.s.length > 70 || _fmUsada(M, p, c.x + c.w / 2, c.y + c.h / 2)) return; var lib = function(q){ return q && !q.s && q.h >= 13 && q.w > 36; }, l = c.L[0], u = c.L[c.L.length - 1], X = P.cel.filter(function(q){ return Math.abs(q.y + q.h - c.y) < 4 && Math.abs(q.x + q.w / 2 - c.x - c.w / 2) < 8; })[0], D = P.cel.filter(function(q){ return Math.abs(q.x - c.x - c.w) < 5 && q.y <= c.y + c.h / 2 && q.y + q.h >= c.y + c.h / 2; })[0], B = P.cel.filter(function(q){ return Math.abs(q.y - c.y - c.h) < 4 && Math.abs(q.x + q.w / 2 - c.x - c.w / 2) < 8; })[0], Z = null;
      if(lib(X) && X.h >= 15) Z = X; else if(lib(D)) Z = D; else if(lib(B) && B.h >= 15) Z = B; else if(l.y - l.h - c.y > 15) Z = { x:c.x, y:c.y, w:c.w, h:l.y - l.h - c.y }; else if(c.y + c.h - u.y > 17) Z = { x:c.x, y:u.y + 2, w:c.w, h:c.y + c.h - u.y - 2 }; else if(c.x + c.w - u.x - u.w > 60) Z = { x:u.x + u.w + 4, y:c.y, w:c.x + c.w - u.x - u.w - 4, h:c.h }; if(Z) C.push({ n:c.n, p:p, Z:Z, c:c }); });
    _fmRengs(P).forEach(function(r){ if(r.c || !va(r.y)) return; r.s.split(/\s{3,}/).reduce(function(i, t){ var a = r.s.indexOf(t, i), n = _cN(t); if(t && RE.test(n) && t.length < 60 && !/:.*_{3}/.test(t)){ var x = r.X[a], w = r.X[Math.min(r.X.length - 1, a + t.length)] - x, m = Math.max(w, 90); C.push({ n:n, p:p, Z:{ x:x + w / 2 - m / 2, y:r.y - r.h - 40, w:m, h:38 } }); } return a + t.length; }, 0); }); });
  var S = [], rol = function(n){ return /sst|ssoma|seguridad|prevenc|hse|ssma/.test(n) ? 'sst' : (/area|produccion|residente|capataz|campo|jefe|maestro|frente|encargado|revisado|aprobado|v ?b|visto/.test(n) || /supervisor|responsable/.test(n) && !/inspec/.test(n) ? 'prod' : 'op'); };
  C.forEach(function(q){ if(S.length > 2) return; var r = rol(q.n); if(S.some(function(s){ return s.r === r; })){ r = ['op', 'prod', 'sst'].filter(function(k){ return !S.some(function(s){ return s.r === k; }); })[0]; } if(!r || S.some(function(s){ return s.p === q.p && Math.abs(s.x - q.Z.x) < 6 && Math.abs(s.y - q.Z.y) < 12; })) return; var h = Math.min(54, q.Z.h - 2), w = Math.min(230, q.Z.w - 6); S.push({ r:r, p:q.p, x:_fmR(q.Z.x + (q.Z.w - w) / 2), y:_fmR(q.Z.y + (q.Z.h - h) / 2), w:_fmR(w), h:_fmR(h), z0:q.Z.x, z1:q.Z.x + q.Z.w }); });
  /* «Nombre:», «Cargo:», «Fecha:» debajo de cada firma: son de quien firma ahí */
  (M.pos || []).forEach(function(d){ var s = S.filter(function(q){ return q.p === d.p && d.x > q.z0 - 6 && d.x < q.z1 + 6; }).sort(function(a, b){ return Math.abs(a.y - d.y) - Math.abs(b.y - d.y); })[0], k = /^fecha/.test(d.n) ? 'fecha' : (/^hora/.test(d.n) ? 'hora' : (/^dni/.test(d.n) ? '' : (/^cargo/.test(d.n) ? (s ? { op:'cargo', prod:'prodc', sst:'sstc' }[s.r] : 'cargo') : (/firma/.test(d.n) ? '' : (s ? s.r : 'op'))))); if(!k) return; var o = { k:k, p:d.p, x:d.x, y:d.y, w:d.w, s:d.s }; if(M.da.some(function(q){ return q.k === k && q.p === d.p && Math.abs(q.x - d.x) < 4 && Math.abs(q.y - d.y) < 4; })) return; M.da.push(o); });
  M.fi = S.map(function(q){ return { r:q.r, p:q.p, x:q.x, y:q.y, w:q.w, h:q.h }; }); delete M.pos;
  M.da = M.da.filter(function(d){ return !M.fi.some(function(f){ return f.p === d.p && d.x < f.x + f.w && d.x + d.w > f.x && d.y > f.y && d.y - d.s < f.y + f.h; }); });
}
/* ── su código, su versión y su nombre ── */
function _fmCabeza(M, H, arch){
  var P = H[0], y9 = (M.fl.filter(function(f){ return f.p === 0; })[0] || { y:P.h * .4 }).y, T = []; P.cel.forEach(function(c){ if(c.s && c.y < y9 && !c.r) T.push({ s:c.s, n:c.n, h:Math.max.apply(null, c.L.map(function(l){ return l.h; })), c:c }); }); _fmRengs(P).forEach(function(r){ if(!r.c && r.y < y9) T.push({ s:r.s.replace(/\s+/g, ' ').trim(), n:_cN(r.s), h:r.h }); });
  var der = function(t){ var c = t.c, q = c && P.cel.filter(function(z){ return Math.abs(z.x - c.x - c.w) < 5 && Math.abs(z.y + z.h / 2 - c.y - c.h / 2) < 5; })[0]; return q ? q.s : ''; };
  T.forEach(function(t){ var c = /\bc[oó]d(?:igo|\.)?\s*(?:del? (?:formato|documento))?\s*[:.]?\s*([A-Z0-9][A-Z0-9._\-\/]{2,39})/i.exec(t.s), v = /\b(?:versi[oó]n|ver|rev|revisi[oó]n)\.?\s*(?:n[°º.]*)?\s*:?\s*(\d{1,3})(?!\d|\/)/i.exec(t.s); if(!c && /^c[oó]d(igo|\.)?\s*:?$/i.test(t.s)) c = [0, der(t)]; if(!v && /^(versi[oó]n|rev(isi[oó]n)?\.?)\s*:?$/i.test(t.s)) v = /^()?\s*(\d{1,3})/.exec(der(t)) ? [0, /(\d{1,3})/.exec(der(t))[1]] : null; if(c && /\d/.test(c[1] || '') && !M.cod) M.cod = c[1].toUpperCase().replace(/[.\-\/]+$/, ''); if(v && !M.rev) M.rev = ('0' + (+v[1])).slice(-2); });
  var N = T.filter(function(t){ return t.s.length > 6 && t.s.length < 110 && !/^(codigo|cod|version|pagina|fecha|sistema (integrado )?de gestion|formato$|registro$)/.test(t.n) && !/:\s*$/.test(t.s) && !/\d{2}\/\d{2}\/\d{4}/.test(t.s); }).map(function(t){ return { s:t.s, v:t.h + (/inspec|check|lista|verific|control|revisi/.test(t.n) ? 4 : 0) + (_ipMayusF(t.s) ? .5 : 0) }; }).sort(function(a, b){ return b.v - a.v; })[0];
  if(N){ var s = N.s.replace(/^(formato|registro)( de)?\s*:?\s*/i, function(m, a, d){ return /inspec|check/i.test(N.s) ? '' : m; }).trim(); M.nombre = (_ipMayusF(s) ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase().replace(/\b(epp|sst|ssoma|petar|ats|iperc)\b/g, function(q){ return q.toUpperCase(); }) : s).slice(0, 100); }
}
/* lo que se guarda: los puntos en bloques y el calco (dónde se escribe cada cosa) */
function fmlCal(M, H){
  var B = [], b = null, it = [], n = 0; M.fl.forEach(function(f){ if(f.k === 'tit'){ b = [f.t.slice(0, 80), []]; B.push(b); return; } if(f.k !== 'pto') return; if(!b){ b = ['', []]; B.push(b); } b[1].push(f.t.slice(0, 300)); var z = { p:f.p, y:_fmR(f.y + f.h / 2), h:_fmR(f.h) }; if(f.c) z.c = f.c; if(f.ob) z.ob = f.ob; it.push(z); n++; });
  B = B.filter(function(q){ return q[1].length; }); var c = { v:2, pg:H.map(function(P){ return { w:_fmR(P.w), h:_fmR(P.h) }; }), tipo:M.mat ? 'mat' : M.tipo, it:it, ob:M.ob || null, da:M.da, fi:M.fi }; if(M.dia && !M.mat) c.dia = M.dia; else c.col = M.mat ? [] : M.col; if(M.mat) c.mat = { F:M.mat.F, D:M.mat.D, P:M.fl.filter(function(f){ return f.k === 'pto'; }).map(function(f){ return f.mp; }) }; ['vc', 'cx', 'op'].forEach(function(k){ if(M[k] && M[k].length) c[k] = M[k]; }); if(M.ac) c.ac = M.ac; if(M.fs) c.fs = M.fs; return { b:B, cal:c, n:n };
}
/* ══ 4 · DE UN ARCHIVO A TODO ══ → { bytes, H, M, k, hojas, hoja, foto } */
function fmlLee(file, hoja){
  var ex = ((/\.([a-z0-9]{2,5})$/i.exec(file.name || '') || [])[1] || '').toLowerCase(), img = /^image\//.test(file.type || '') || /^(jpe?g|png|webp)$/.test(ex); if(img) return calcoDeFoto(file).then(function(u){ return { bytes:u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength), foto:true, k:'foto' }; });
  return file.arrayBuffer().then(function(ab){ var u = new Uint8Array(ab.slice(0, 4)); if(u[0] === 0x25 && u[1] === 0x50) return { bytes:ab, k:'pdf' };
    return psuLee(file).then(function(X){ if(X.k !== 'xlsx' && X.k !== 'docx') return Promise.reject('zip'); if(X.k === 'docx') return _fmDocx(X).then(function(R){ return Object.assign(R, { k:'docx' }); }); if(hoja != null) return _fmXlsx(X, hoja).then(function(R){ return Object.assign(R, { k:'xlsx', hojas:X.hojas.map(function(h){ return h.n; }), hoja:hoja }); });
      /* la hoja del libro que más puntos tiene */
      var mj = null; return X.hojas.slice(0, 12).reduce(function(cad, h, i){ return cad.then(function(){ if((mj && mj.n > 7 && i > 3) || h.G.length < 3) return; return _fmXlsx(X, i).then(function(R){ return calcoHojas(R.bytes).then(function(H){ H.forEach(function(P, p){ if(R.pg[p]) P.cel = R.pg[p].cel; }); var M = fmlEntiende(H, { nombre:file.name }), n = M.fl.filter(function(f){ return f.k === 'pto'; }).length; if(!mj || n > mj.n) mj = { n:n, R:Object.assign(R, { k:'xlsx', H:H, M:M, hojas:X.hojas.map(function(q){ return q.n; }), hoja:i }) }; }); }).catch(function(){}); }); }, Promise.resolve()).then(function(){ return mj ? mj.R : Promise.reject('vacio'); }); }); })
    .then(function(R){ if(R.M) return R; return calcoHojas(R.bytes).then(function(H){ if(R.pg) H.forEach(function(P, p){ if(R.pg[p]) P.cel = R.pg[p].cel; }); if(R.k === 'pdf' && H.reduce(function(n, P){ return n + P.seg.length; }, 0) < 8){ R.foto = true; return R; } R.H = H; R.M = fmlEntiende(H, { nombre:file.name }); return R; }); });
}
/* de una lista de nombres (las inspecciones del programa), la que dice lo mismo: «Botiquines» y «Inspección de botiquín de primeros auxilios» */
function fmlParece(L, N){
  var NO = /^(de|del|la|las|los|el|en|y|a|al|para|con|por|inspeccion|inspecciones|check|list|lista|checklist|verificacion|formato|registro|control|mensual|semanal|diario|diaria|trimestral|bimestral|anual|pre|uso|general)$/, P = function(n){ return _cN(n).split(' ').filter(function(w){ return w.length > 2 && !NO.test(w); }).map(function(w){ return w.length > 5 ? w.replace(/(ciones|cion|es|s)$/, '') : w.replace(/s$/, ''); }); }, m = null, v = 0;
  N.forEach(function(n){ var a = P(n || ''); if(!a.length) return; L.forEach(function(x){ var b = P(x), k; if(!b.length) return; var co = b.filter(function(w){ return a.some(function(z){ return z === w || (w.length > 4 && z.length > 4 && (z.indexOf(w) === 0 || w.indexOf(z) === 0)); }); }).length; k = co / Math.min(a.length, b.length) + co / Math.max(a.length, b.length) * .5; if(co && (co === b.length || co === a.length) && k > v){ v = k; m = x; } }); });
  return m;
}
