/* portal/prog-subir.js · SUBIR MI PROGRAMA, COMO LO TENGA (25/12/2026) · la web lo usa entero; la app, solo el lector (psuLee)
   Marcelo: «¿me dices cómo copiar las filas? Yo no me tengo que adaptar a ti, tú te tienes que adaptar al formato de mi programa. Dale al usuario dos opciones: en su mismo
   formato, sin cambiar nada, o en el formato de OBRASST; de igual manera se cumpliría. Subir el Excel, PDF o Word, o jalar el archivo, y que se plasme en los programas».

   · SE SUELTA EL ARCHIVO y aquí se averigua todo: en qué hoja está el programa, dónde van los doce meses (ENE…DIC, E F M A…, fechas, meses partidos en semanas o en P y E),
     cuál columna es la actividad, el responsable, a quién va, la frecuencia; las filas dobles P / E; lo marcado con letras, con un ✓ o solo con color.
   · EN MI MISMO FORMATO: el archivo se guarda sin tocarle un byte (sst_doc «ges-prog», d.fmt = 'propio', d.arch = { u, n, k, h, map }) y es lo que se ve, se baja y se publica.
     Las actividades leídas viven en los mismos «items» de siempre: por eso lo ejecutado se cuenta solo, igual que en el de OBRASST. «Con lo ejecutado» pone la E en su
     casilla (d.arch.map dice dónde está cada actividad y cada mes) en una copia, nunca en el original.
   · EN EL FORMATO DE OBRASST: las mismas filas, en la hoja de OBRASST; el original queda guardado también. Se cambia de uno a otro cuando se quiera. */
var PSU = { L:[], P:[], i:0 };
var PSU_MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
var _PS_MES = { jan:0, apr:3, aug:7, sep:8, dec:11 };
function _psN(s){ s = String(s == null ? '' : s); try{ s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }catch(_n){} return s.toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim(); }
function _psE(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(q){ return '&#' + q.charCodeAt(0) + ';'; }); }
function _psMes(x){
  var t = _psN(x), m = /^(enero|ene|jan|febrero|feb|marzo|mar|abril|abr|apr|mayo|may|junio|jun|julio|jul|agosto|ago|aug|setiembre|septiembre|sept|set|sep|octubre|oct|noviembre|nov|diciembre|dic|dec)( (de |del )?(20)?\d\d)?$/.exec(t); if(m){ var k = m[1].slice(0, 3); return k in _PS_MES ? _PS_MES[k] : PSU_MES.indexOf(k); }
  m = /^01 (\d\d) 20\d\d$/.exec(t); return m ? +m[1] - 1 : -1;
}
/* ══ 1 · ABRIR EL ARCHIVO ══ → { k:'xlsx'|'docx'|'pdf'|'csv', hojas:[{ n, G:[[{ x, f, b, h, v }]] }], X } · x texto · f color de fondo · b negrita · h, v: tapada por una celda combinada */
function psuZip(u8){
  var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), n = u8.length, fin = -1, L = [], td = new TextDecoder('utf-8'), i;
  for(i = n - 22; i >= Math.max(0, n - 65557); i--) if(dv.getUint32(i, true) === 0x06054b50){ fin = i; break; }
  if(fin < 0) return null; var c = dv.getUint16(fin + 10, true), o = dv.getUint32(fin + 16, true);
  for(i = 0; i < c && o + 46 <= n; i++){ if(dv.getUint32(o, true) !== 0x02014b50) break; var nl = dv.getUint16(o + 28, true), lo = dv.getUint32(o + 42, true), d0 = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), cs = dv.getUint32(o + 20, true);
    L.push({ n:td.decode(u8.subarray(o + 46, o + 46 + nl)), nb:u8.slice(o + 46, o + 46 + nl), fl:dv.getUint16(o + 8, true), m:dv.getUint16(o + 10, true), t:dv.getUint32(o + 12, true), crc:dv.getUint32(o + 16, true), cs:cs, us:dv.getUint32(o + 24, true), d:u8.subarray(d0, d0 + cs) }); o += 46 + nl + dv.getUint16(o + 30, true) + dv.getUint16(o + 32, true); }
  return L;
}
function _psInfla(e){ if(e.m === 0) return Promise.resolve(e.d); if(e.m !== 8 || typeof DecompressionStream !== 'function') return Promise.reject(e.m === 8 ? 'sin_unzip' : 'zip'); return new Response(new Blob([e.d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then(function(b){ return new Uint8Array(b); }); }
function _psTx(Z, re){ var o = {}, td = new TextDecoder('utf-8'); return Promise.all(Z.filter(function(e){ return re.test(e.n); }).map(function(e){ return _psInfla(e).then(function(b){ o[e.n] = td.decode(b); }); })).then(function(){ return o; }); }
/* el mismo zip con unos archivos cambiados: lo demás se copia tal cual, comprimido como estaba */
function psuZipCon(Z, cam){
  var T = _psCrcT(), par = [], cen = [], of = 0, te = new TextEncoder();
  Z.forEach(function(e){
    var x = cam[e.n], d = e.d, m = e.m, crc = e.crc, us = e.us; if(x != null){ d = te.encode(x); m = 0; us = d.length; crc = -1; for(var i = 0; i < d.length; i++) crc = T[(crc ^ d[i]) & 255] ^ (crc >>> 8); crc = (crc ^ -1) >>> 0; }
    var h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), fl = e.fl & ~8;
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, fl, true); h.setUint16(8, m, true); h.setUint32(10, e.t, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, us, true); h.setUint16(26, e.nb.length, true);
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, fl, true); c.setUint16(10, m, true); c.setUint32(12, e.t, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, us, true); c.setUint16(28, e.nb.length, true); c.setUint32(42, of, true);
    par.push(h.buffer, e.nb, d); cen.push(c.buffer, e.nb); of += 30 + e.nb.length + d.length;
  });
  var tc = cen.reduce(function(a, b){ return a + (b.byteLength || b.length); }, 0), f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, Z.length, true); f.setUint16(10, Z.length, true); f.setUint32(12, tc, true); f.setUint32(16, of, true);
  return new Blob(par.concat(cen, [f.buffer]));
}
function _psCrcT(){ if(PSU.crc) return PSU.crc; var t = new Int32Array(256); for(var n = 0; n < 256; n++){ var c = n; for(var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return PSU.crc = t; }
function _psXml(t){ return new DOMParser().parseFromString(String(t || '<x/>'), 'application/xml'); }
function _psT(el, n){ return el ? [].slice.call(el.getElementsByTagNameNS('*', n)) : []; }
function _psH(el, n){ return el ? [].filter.call(el.childNodes, function(c){ return c.localName === n; }) : []; }
/* → Promise<lectura>; rechaza con: foto · xls · doc · zip · sin_unzip · pdf · grande */
function psuLee(file){
  var ext = ((/\.([a-z0-9]{2,5})$/i.exec(file.name || '') || [])[1] || '').toLowerCase();
  if((file.size || 0) > 25 * 1024 * 1024) return Promise.reject('grande');
  return file.arrayBuffer().then(function(ab){
    var u = new Uint8Array(ab);
    if(/^(jpe?g|png|webp|gif|bmp|heic|heif)$/.test(ext) || /^image\//.test(file.type || '')) return { k:'img', hojas:[] };
    if(u[0] === 0x25 && u[1] === 0x50) return psuPdfLee(u);
    if(u[0] === 0xD0 && u[1] === 0xCF) return Promise.reject(/^doc/.test(ext) ? 'doc' : 'xls');
    if(u[0] === 0x50 && u[1] === 0x4B){ var Z = psuZip(u); if(!Z) return Promise.reject('zip'); if(Z.some(function(e){ return e.n === 'xl/workbook.xml'; })) return psuXlsx(Z); if(Z.some(function(e){ return e.n === 'word/document.xml'; })) return psuDocx(Z); return Promise.reject('zip'); }
    var t = ''; try{ t = new TextDecoder('utf-8', { fatal:true }).decode(u); }catch(_u){ t = new TextDecoder('windows-1252').decode(u); }
    var F = t.replace(/^\uFEFF/, '').split(/\r?\n/), sep = ['\t', ';', ',', '|'].sort(function(a, b){ return F.slice(0, 15).join('').split(b).length - F.slice(0, 15).join('').split(a).length; })[0];
    return { k:'csv', hojas:[{ n:'', G:F.map(function(l){ return l.split(sep).map(function(c){ return { x:c.replace(/^"|"$/g, '').trim(), f:'' }; }); }) }] };
  });
}
var PSU_NO = { foto:'Es una foto: se guarda tal cual, pero no se le pueden leer las filas.', xls:'Es un Excel antiguo (.xls): ábrelo y guárdalo como .xlsx, y vuelve a subirlo.', doc:'Es un Word antiguo (.doc): ábrelo y guárdalo como .docx, y vuelve a subirlo.', zip:'No es un Excel, un Word ni un PDF.', sin_unzip:'Este navegador no abre Excel ni Word: usa Chrome o Edge al día.', pdf:'No se pudo abrir ese PDF: puede tener clave o estar dañado.', grande:'Pesa más de 25 MB: comprímelo.' };
/* ── Excel ── */
var _PS_IX = '000000FFFFFFFF000000FF000000FFFFFF00FF00FF00FFFF000000FFFFFFFF000000FF000000FFFFFF00FF00FF00FFFF8000000080000000808080008000800080800C0C0C08080809999FF993366FFFFCCCCFFFF660066FF80800066CCCCCCFF000080FF00FFFFFF0000FFFF80008080000000808000 00FF00CCFFCCFFFFCCFFCCFFFF9999CCFFFF99CCCC99FFFFCC993366FF33CCCC99CC00FFCC00FF9900FF6600666699969696003366339966003300333300993300993366333399333333'.replace(' ', '');
function _psTinte(h, t){ if(!t) return h; return h.match(/../g).map(function(c){ var v = parseInt(c, 16); v = t < 0 ? v * (1 + t) : v + (255 - v) * t; return ('0' + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join('').toUpperCase(); }
function _psCol(r){ var m = /^([A-Z]+)(\d+)$/.exec(r || ''), c = 0; if(!m) return null; for(var i = 0; i < m[1].length; i++) c = c * 26 + m[1].charCodeAt(i) - 64; return [c - 1, +m[2] - 1]; }
function _psLet(c){ var s = ''; c++; while(c){ s = String.fromCharCode(65 + (c - 1) % 26) + s; c = Math.floor((c - 1) / 26); } return s; }
function _psNum(v, f){
  if(!f || /general/i.test(f)){ return /\.\d{7,}$/.test(v) ? String(Math.round(+v * 1e4) / 1e4) : v; }
  var q = f.replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''), n = +v; if(isNaN(n)) return v;
  if(/[dy]|m{3}|mm?[\/\-]/i.test(q) && n > 20000 && n < 80000){ var d = new Date(Math.round((n - 25569) * 864e5)), D = d.getUTCDate(), M = d.getUTCMonth(), Y = d.getUTCFullYear(), me = PSU_MES[M]; if(!/d/i.test(q)) return (/m{4}/i.test(q) ? ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'][M] : me) + (/y/i.test(q) ? '-' + (/y{3}/i.test(q) ? Y : String(Y).slice(2)) : ''); return ('0' + D).slice(-2) + '/' + ('0' + (M + 1)).slice(-2) + '/' + Y; }
  var de = (/\.([0#]+)/.exec(q) || ['', ''])[1].length; if(/%/.test(q)) return (n * 100).toFixed(de) + '%'; if(/0/.test(q)){ var s = n.toFixed(de); return /,/.test(q) ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : s; } return v;
}
function psuXlsx(Z){
  return _psTx(Z, /^xl\/(workbook|sharedStrings|styles)\.xml$|^xl\/_rels\/workbook\.xml\.rels$|^xl\/theme\/theme1\.xml$|^xl\/worksheets\/([^\/]+\.xml|_rels\/.+)$|^xl\/drawings\/([^\/]+\.xml|_rels\/.+)$/).then(function(z){
    var ss = _psT(_psXml(z['xl/sharedStrings.xml']), 'si').map(function(si){ return _psT(si, 't').filter(function(t){ return !(t.parentNode && t.parentNode.localName === 'rPh'); }).map(function(t){ return t.textContent; }).join(''); });
    var th = {}, tm = _psT(_psXml(z['xl/theme/theme1.xml']), 'clrScheme')[0], TH = []; if(tm) [].forEach.call(tm.childNodes, function(c){ if(c.nodeType !== 1) return; var k = [].filter.call(c.childNodes, function(q){ return q.nodeType === 1; })[0]; TH.push(k ? (k.getAttribute('lastClr') || k.getAttribute('val') || '000000') : '000000'); }); [1, 0, 3, 2, 4, 5, 6, 7, 8, 9, 10, 11].forEach(function(q, i){ th[i] = TH[q]; });
    var col = function(e){ if(!e) return ''; var r = e.getAttribute('rgb'), t = e.getAttribute('theme'), i = e.getAttribute('indexed'), v = ''; if(r) v = r.slice(-6).toUpperCase(); else if(t != null && t !== '') v = th[+t] || ''; else if(i != null && i !== '' && +i < 64) v = _PS_IX.substr(+i * 6, 6); return v && /^[0-9A-F]{6}$/i.test(v) ? _psTinte(v.toUpperCase(), parseFloat(e.getAttribute('tint') || 0)) : ''; };
    var S = _psXml(z['xl/styles.xml']), nf = {}, B = { 9:'0%', 10:'0.00%', 1:'0', 2:'0.00', 3:'#,##0', 4:'#,##0.00', 14:'d/m/y', 15:'d-mmm-yy', 16:'d-mmm', 17:'mmm-yy', 22:'d/m/y' }; _psT(S, 'numFmt').forEach(function(n){ nf[n.getAttribute('numFmtId')] = n.getAttribute('formatCode') || ''; });
    var at = function(e, k){ return e ? e.getAttribute(k) : null; }, si = function(e, k){ var x = _psH(e, k)[0]; return !!x && !/^(0|false|none)$/.test(at(x, 'val') || ''); };
    var fo = _psH(_psT(S, 'fonts')[0], 'font').map(function(f){ return { z:+at(_psH(f, 'sz')[0], 'val') || 11, b:si(f, 'b'), i:si(f, 'i'), u:si(f, 'u'), c:col(_psH(f, 'color')[0]), n:at(_psH(f, 'name')[0], 'val') || '' }; });
    var fi = _psH(_psT(S, 'fills')[0], 'fill').map(function(f){ var p = _psT(f, 'patternFill')[0]; if(!p) return ''; var t = at(p, 'patternType'); return !t || t === 'none' ? '' : (t === 'gray125' ? '' : col(_psH(p, 'fgColor')[0]) || col(_psH(p, 'bgColor')[0])); });
    var bo = _psH(_psT(S, 'borders')[0], 'border').map(function(b){ var o = {}; [['left', 'left'], ['right', 'right'], ['top', 'top'], ['bottom', 'bottom']].forEach(function(k){ var e = _psH(b, k[0])[0], s = at(e, 'style'); if(s) o[k[1]] = (/medium/.test(s) ? 2 : (/thick|double/.test(s) ? 3 : 1)) + 'px ' + (/dash/i.test(s) ? 'dashed' : (/dot|hair/i.test(s) ? 'dotted' : 'solid')) + ' #' + (col(_psH(e, 'color')[0]) || '000000'); }); return o; });
    var XF = _psH(_psT(S, 'cellXfs')[0], 'xf').map(function(x){ var a = _psH(x, 'alignment')[0], id = at(x, 'numFmtId'); return { fo:fo[+at(x, 'fontId') || 0] || {}, f:fi[+at(x, 'fillId') || 0] || '', bo:bo[+at(x, 'borderId') || 0] || {}, h:at(a, 'horizontal') || '', v:at(a, 'vertical') || 'bottom', w:/1|true/.test(at(a, 'wrapText') || ''), r:+at(a, 'textRotation') || 0, nf:nf[id] || B[id] || '' }; });
    var rel = {}, hs = []; _psT(_psXml(z['xl/_rels/workbook.xml.rels']), 'Relationship').forEach(function(r){ rel[r.getAttribute('Id')] = String(r.getAttribute('Target') || '').replace(/^\/?(xl\/)?/, 'xl/'); });
    _psT(_psXml(z['xl/workbook.xml']), 'sheet').forEach(function(s){ var id = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'); if(z[rel[id]] && !/hidden/i.test(s.getAttribute('state') || '')) hs.push({ n:s.getAttribute('name') || '', r:rel[id] }); });
    return { k:'xlsx', Z:Z, z:z, XF:XF, hojas:hs.map(function(h){
      var d = _psXml(z[h.r]), G = [], al = {}, an = [], sf = _psT(d, 'sheetFormatPr')[0], M = [];
      _psT(d, 'col').forEach(function(c){ var a = +c.getAttribute('min') - 1, b = Math.min(+c.getAttribute('max') - 1, 200), w = c.getAttribute('hidden') === '1' ? 0 : +c.getAttribute('width') || 9; for(var i = a; i <= b; i++) an[i] = w; });
      _psT(d, 'row').slice(0, 1500).forEach(function(row, ri){
        var r0 = (parseInt(row.getAttribute('r'), 10) || ri + 1) - 1, f = G[r0] = G[r0] || [], k = 0; if(r0 > 2500) return; if(row.getAttribute('hidden') === '1') al[r0] = 0; else if(row.getAttribute('ht')) al[r0] = +row.getAttribute('ht');
        _psH(row, 'c').forEach(function(c){ var p = _psCol(c.getAttribute('r')), ci = p ? p[0] : k, t = c.getAttribute('t'), v = (_psH(c, 'v')[0] || {}).textContent || '', x = '', s = +c.getAttribute('s') || 0, F = XF[s] || {}; k = ci + 1; if(ci > 180) return;
          if(t === 's') x = ss[parseInt(v, 10)] || ''; else if(t === 'inlineStr') x = _psT(c, 't').map(function(y){ return y.textContent; }).join(''); else if(t === 'e') x = ''; else if(t === 'b') x = v === '1' ? 'VERDADERO' : 'FALSO'; else if(t === 'str') x = v; else x = v === '' ? '' : _psNum(v, F.nf);
          /* un ✓ escrito con Wingdings es una letra rara: se lee como lo que se ve */
          if(/wingdings/i.test((F.fo || {}).n || '') && x.length === 1) x = { 'ü':'✓', 'û':'✗', 'n':'■', 'l':'●', 'ý':'☒', 'þ':'☑' }[x] || x;
          f[ci] = { x:String(x).replace(/\r/g, ''), f:F.f === 'FFFFFF' ? '' : F.f || '', b:!!(F.fo || {}).b, s:s, nu:!t || t === 'n' }; });
      });
      _psT(d, 'mergeCell').slice(0, 5000).forEach(function(m){ var p = String(m.getAttribute('ref') || '').split(':'), a = _psCol(p[0]), b = _psCol(p[1]); if(!a || !b || a[1] >= G.length + 5) return; M.push([a[1], a[0], Math.min(b[1], 2500), Math.min(b[0], 180)]); });
      return { n:h.n, ruta:h.r, G:_psPega(G, M), M:M, an:an, al:al, aw:+(sf && sf.getAttribute('defaultColWidth')) || +(sf && sf.getAttribute('baseColWidth')) || 10.7, ah:+(sf && sf.getAttribute('defaultRowHeight')) || 15 };
    }) };
  });
}
/* lo combinado se repite en las celdas que tapa, marcado con h (al costado) y v (hacia abajo) */
function _psPega(G, M){
  var n = G.length, i, j, w = 0; for(i = 0; i < n; i++){ G[i] = G[i] || []; w = Math.max(w, G[i].length); }
  M.forEach(function(m){ var o = (G[m[0]] || [])[m[1]]; if(!o) return; for(var r = m[0]; r <= m[2] && r < G.length; r++) for(var c = m[1]; c <= m[3]; c++) if(r !== m[0] || c !== m[1]) G[r][c] = { x:o.x, f:o.f, b:o.b, s:(G[r][c] || {}).s, h:c > m[1] ? c - m[1] : 0, v:r > m[0] ? r - m[0] : 0 }; w = Math.max(w, m[3] + 1); });
  for(i = 0; i < n; i++) for(j = 0; j < w; j++) if(!G[i][j]) G[i][j] = { x:'', f:'' };
  while(G.length && !G[G.length - 1].some(function(c){ return c.x || c.f; })) G.pop(); return G;
}
/* ── Word: cada tabla es una hoja; lo que va antes de ella, sus títulos ── */
function psuDocx(Z){
  return _psTx(Z, /^word\/(document|styles|header\d*)\.xml$|^word\/_rels\/.+$/).then(function(z){
    var W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', at = function(e, k){ return e ? (e.getAttributeNS(W, k) || e.getAttribute('w:' + k) || '') : ''; }, tx = function(el){ var t = ''; (function rec(x){ [].forEach.call(x.childNodes, function(c){ var n = c.localName; if(n === 't') t += c.textContent; else if(n === 'tab') t += ' '; else if(n === 'br' || n === 'cr') t += '\n'; else if(n === 'p' && t && !/\n$/.test(t)){ t += '\n'; rec(c); } else if(n !== 'del' && n !== 'instrText' && n !== 'Fallback' && c.childNodes && c.childNodes.length) rec(c); }); })(el); return t.trim(); };
    var hojas = [], tit = [], cu = _psT(_psXml(z['word/document.xml']), 'body')[0], nt = 0; Object.keys(z).forEach(function(k){ if(/header/.test(k) && !/_rels/.test(k)) _psT(_psXml(z[k]), 'p').forEach(function(p){ var t = tx(p); if(t) tit.push([{ x:t, f:'' }]); }); });
    (function rec(n){ [].forEach.call(n ? n.childNodes : [], function(ch){ var k = ch.localName; if(k === 'p'){ var t = tx(ch); if(t) tit.push([{ x:t, f:'' }]); } else if(k === 'sdt' || k === 'sdtContent') rec(ch); else if(k === 'tbl'){
      var G = [], M = [], ab = {}; _psH(ch, 'tr').forEach(function(tr, r){ var c = 0; G[r] = []; var gb = _psT(_psH(tr, 'trPr')[0], 'gridBefore')[0]; if(gb) c = +at(gb, 'val') || 0; _psH(tr, 'tc').forEach(function(tc){ var pr = _psH(tc, 'tcPr')[0], sp = pr ? parseInt(at(_psH(pr, 'gridSpan')[0], 'val'), 10) || 1 : 1, vm = pr && _psH(pr, 'vMerge')[0], sh = pr && _psH(pr, 'shd')[0], f = sh ? at(sh, 'fill') : '';
        var sig = vm && at(vm, 'val') !== 'restart'; if(sig && ab[c]) ab[c][2] = r; else { G[r][c] = { x:tx(tc), f:/^[0-9A-F]{6}$/i.test(f) && !/^f{6}$/i.test(f) ? f.toUpperCase() : '', b:_psT(tc, 'b').length > 0 }; ab[c] = [r, c, r, c + sp - 1]; M.push(ab[c]); } c += sp; }); });
      M = M.filter(function(m){ return m[2] > m[0] || m[3] > m[1]; }); hojas.push({ n:'', t:nt++, G:tit.concat(_psPega(G, M)), des:tit.length }); tit = tit.slice(-6); } }); })(cu);
    return { k:'docx', Z:Z, z:z, hojas:hojas };
  });
}
/* ── PDF: calco.js da las letras con su sitio y las líneas; aquí se arma la tabla que se ve ── */
function psuPdfLee(u8){
  return (typeof cargarCalcoP === 'function' ? cargarCalcoP() : cargarCalco()).then(function(){ return calcoHojas(u8, 12); }).then(function(H){
    if(!H.some(function(P){ return P.seg.length > 6; })) return { k:'pdf', hojas:[], esc:true, pg:H };
    var G = [], pos = [], cab = null, tit = []; H.forEach(function(P, p){
      var F = _psPdfMeses(P); if(!F && !cab){ _psPdfFilas(P.seg).forEach(function(f){ tit.push(f.map(function(s){ return { x:s.s, f:'' }; })); }); return; }
      if(F && !cab) _psPdfFilas(P.seg.filter(function(s){ return s.y < F.y - F.h; })).forEach(function(f){ tit.push(f.map(function(s){ return { x:s.s, f:'' }; })); });
      if(F) cab = F; _psPdfTabla(P, p, cab, !!F, G, pos);
    });
    if(!cab) return { k:'pdf', pg:H, hojas:tit.length ? [{ n:'', G:tit }] : [] };
    var ex = []; if(cab.sub.length) for(var m9 = 0; m9 < 12; m9++){ var g9 = cab.rg[m9]; ex[m9] = g9 ? cab.sub.filter(function(x){ return x > g9[0] && x < g9[1]; })[0] : null; }
    return { k:'pdf', pg:H, hojas:[{ n:'', mx:cab.mx, ex:ex, G:tit.concat(G), pos:tit.map(function(){ return null; }).concat(pos), des:tit.length }] };
  }, function(){ return Promise.reject('pdf'); });
}
/* la celda que rodea un punto, aunque esté pintada: la línea es lo que se distingue del fondo de ahí */
function _psG(P, x, y){ x = Math.round(x * CALCO.S); y = Math.round(y * CALCO.S); return x < 0 || y < 0 || x >= P.W || y >= P.H ? 255 : P.gr[y * P.W + x]; }
function _psCel(P, x, y, ya){
  var B = [], a, b; for(a = -2; a <= 2; a++) for(b = -2; b <= 2; b++) B.push(_psG(P, x + a * .7, y + b * .7)); B.sort(function(p, q){ return p - q; }); var n = 0, bs = 255; B.forEach(function(v){ var k = B.filter(function(w){ return Math.abs(w - v) < 12; }).length; if(k >= n){ n = k; bs = v; } });
  var dif = function(X, Y){ return Math.abs(_psG(P, X, Y) - bs) > 36; }, linea = function(X, Y, ve){ var l = ve ? 5 : 9, m = 0, c = 0; for(var i = -l; i <= l; i += .5){ if(ve ? dif(X, Y + i) || dif(X + .5, Y + i) : dif(X + i, Y) || dif(X + i, Y + .5)){ c++; m = Math.max(m, c); } else c = 0; } return m >= l * 4 * .96; };
  var ray = function(dx, dy, t){ for(var i = 1; i <= t; i += .5){ var X = x + dx * i, Y = y + dy * i; if(X <= 1 || Y <= 1 || X >= P.w - 1 || Y >= P.h - 1) return i; if(dif(X, Y) && linea(X, Y, !!dx)) return i; } return t; };
  var l = ray(-1, 0, P.w), r = ray(1, 0, P.w), t = ray(0, -1, P.h), d = ray(0, 1, P.h), R = { x:x - l, y:y - t, w:l + r, h:t + d };
  /* cayó encima de una letra: se prueba al lado */
  if(!ya && (R.w < 6 || R.h < 5)) [[0, -3.2], [0, 3.2], [-4, 0], [4, 0], [-9, -2.6], [9, 2.6]].forEach(function(o){ if(R.w > 6 && R.h > 5) return; var q = _psCel(P, x + o[0], y + o[1], 1); if(q.w > R.w && q.h > R.h) R = q; });
  return R;
}
/* ¿hay un cuadro pintado entre a y b, en la franja de una fila? (dice qué tan ancho) */
function _psPint(P, a, b, y, h){ var m = 0, c = 0, fb = 0, nb = 0; for(var x = a; x <= b; x += .5){ var o = 0, t = 0; for(var q = .22; q < .8; q += .11){ t++; if(_psG(P, x, y + h * q) < 242) o++; } nb++; if(o === t){ c++; fb++; m = Math.max(m, c); } else c = 0; } return m >= 7 ? fb / nb : 0; }
function _psPdfFilas(S){ var R = []; S.slice().sort(function(a, b){ return a.y - b.y || a.x - b.x; }).forEach(function(s){ var r = R[R.length - 1]; if(r && Math.abs(r[0].y - s.y) < Math.max(2.5, s.h * .4)) r.push(s); else R.push([s]); }); R.forEach(function(r){ r.sort(function(a, b){ return a.x - b.x; }); }); return R; }
function _psPdfMeses(P){
  /* los meses escritos de pie: se juntan en una fila aunque midan distinto */
  var gir = P.seg.filter(function(s){ return s.r && _psMes(s.s) >= 0; }).sort(function(a, b){ return a.x - b.x; }), filas = _psPdfFilas(P.seg); if(gir.length >= 6) filas.unshift(gir);
  var mej = null; filas.forEach(function(f){
    var L = []; f.forEach(function(s){ var w = s.s.split(/\s+/), t = w.join(' ').length || 1, a = 0; w.forEach(function(q){ L.push({ s:q, x:s.x + s.w * (a + q.length / 2) / t, y:s.y, h:s.h }); a += q.length + 1; }); });
    var M = [], u = {}; L.forEach(function(q){ var m = _psMes(q.s); if(m >= 0 && u[m] == null){ u[m] = 1; M.push({ m:m, x:q.x }); } });
    if(M.length < 6){ var ini = L.map(function(q){ return _psN(q.s); }).join('|').indexOf('e|f|m|a|m|j|j|a|s|o|n|d'); if(ini >= 0){ var k = L.map(function(q){ return _psN(q.s); }).join('|').slice(0, ini).split('|').length - 1; M = L.slice(k, k + 12).map(function(q, i){ return { m:i, x:q.x }; }); } }
    if(M.length >= 6 && (!mej || M.length > mej.M.length)) mej = { y:f[0].y, h:f[0].h, M:M.sort(function(a, b){ return a.x - b.x; }) };
  }); return mej;
}
function _psPdfTabla(P, p, C, con, G, pos){
  var X = C.M.map(function(q){ return q.x; }), pa = [], i; for(i = 1; i < X.length; i++) pa.push((X[i] - X[i - 1]) / (C.M[i].m - C.M[i - 1].m || 1)); pa.sort(function(a, b){ return a - b; }); var paso = pa[Math.floor(pa.length / 2)] || 20, x0 = X[0] - paso / 2, x1 = X[X.length - 1] + paso / 2;
  var en = function(s, c){ var m = s.y - s.h * .35, cx = s.x + s.w / 2; return m > c.y && m < c.y + c.h && cx > c.x && cx < c.x + c.w; }, une = function(L){ return L.sort(function(a, b){ return Math.abs(a.y - b.y) > 3 ? a.y - b.y : a.x - b.x; }).map(function(s){ return s.s; }).join(' ').replace(/(\w)- (?=[a-záéíóúñ])/g, '$1'); };
  /* las columnas de la izquierda y de la derecha, por las líneas del título */
  if(con){
    var cy = C.y - C.h * .35, cel = _psCel(P, X[0], cy), K = [], D = [], mejor = -1; C.top = cel.h < 160 && cel.h > 8 ? cel.y : C.y - 40; C.fin = C.y + 4;
    /* dónde acaba el título: la primera línea (o cambio de color) que cruza los meses */
    var bz = [], xx9; for(xx9 = x0; xx9 < x1; xx9 += 3) bz.push(_psG(P, xx9, C.y + 1.2)); bz.sort(function(a, b){ return a - b; }); bz = bz[Math.floor(bz.length / 2)]; for(var yy9 = C.y + 1; yy9 < C.y + 70; yy9 += .5){ var n9 = 0, t9 = 0; for(xx9 = x0 + 2; xx9 < x1 - 2; xx9 += 2){ t9++; if(Math.abs(_psG(P, xx9, yy9) - bz) > 25) n9++; } if(n9 > t9 * .75){ C.fin = yy9 + .5; break; } }
    /* las columnas se miden en el título y en las primeras filas, y vale donde se vean más (un título oscuro tapa sus líneas) */
    [cy, C.fin + 5, C.fin + 13, C.fin + 23, C.fin + 35, C.fin + 50].forEach(function(yy, vy){
      if(yy > P.h - 8) return; var k = [], d = [], g = [], x, t = 0, a = x0, z = x1;
      for(var i = 0; i < 12; i++){ var c1 = C.M.filter(function(q){ return q.m === i; })[0]; if(!c1) continue; var qc = _psCel(P, c1.x, yy); if(vy && qc.w < paso * .7){ var q9 = [qc.x, qc.x + qc.w], w9 = 0; while(q9[0] > c1.x - paso * .5 && w9++ < 6){ var qi = _psCel(P, q9[0] - 2, yy); if(qi.x < c1.x - paso * .62 || qi.w < 3) break; q9[0] = qi.x; } w9 = 0; while(q9[1] < c1.x + paso * .4 && w9++ < 6){ var qd = _psCel(P, q9[1] + 2, yy); if(qd.x + qd.w > c1.x + paso * .62 || qd.w < 3) break; q9[1] = qd.x + qd.w; } qc = { x:q9[0], w:q9[1] - q9[0] }; } if(qc.w > paso * .6 && qc.w < paso * 1.7) g[i] = [qc.x, qc.x + qc.w]; }
      if(g[C.M[0].m]) a = g[C.M[0].m][0]; if(g[C.M[C.M.length - 1].m]) z = g[C.M[C.M.length - 1].m][1];
      x = a - 3; while(x > 8 && t++ < 60){ var q = _psCel(P, x, yy); if(q.x < 2) break; if(q.w > 7 && q.h > 6 && q.x + q.w < a + 6){ k.unshift({ a:q.x, b:Math.min(q.x + q.w, k.length ? k[0].a : a + 2) }); x = q.x - 3; } else x -= 2.5; }
      x = z + 3; t = 0; while(x < P.w - 8 && t++ < 40){ var q2 = _psCel(P, x, yy); if(q2.x + q2.w > P.w - 2) break; if(q2.w > 7 && q2.h > 6 && q2.x > z - 6){ d.push({ a:q2.x, b:q2.x + q2.w }); x = q2.x + q2.w + 3; } else x += 2.5; }
      var v = k.length + d.length + g.filter(Boolean).length + (vy ? 0 : .5); if(k.length && v > mejor){ mejor = v; K = k; D = d; C.rg = g; }
    });
    C.rg = C.rg || []; var an9 = C.rg.filter(Boolean).map(function(g){ return g[1] - g[0]; }).sort(function(a, b){ return a - b; }), me9 = an9[Math.floor(an9.length / 2)] || paso; for(i = 0; i < 12; i++){ var g9 = C.rg[i]; if(g9 && Math.abs(g9[1] - g9[0] - me9) < me9 * .15) continue; var pr9 = C.rg[i - 1], nx9 = C.rg[i + 1]; if(pr9) C.rg[i] = [pr9[1], pr9[1] + me9]; else if(nx9 && Math.abs(nx9[1] - nx9[0] - me9) < me9 * .15) C.rg[i] = [nx9[0] - me9, nx9[0]]; else if(g9) delete C.rg[i]; if(!C.M.some(function(q){ return q.m === i; })) delete C.rg[i]; }
    if(C.rg[C.M[0].m]) x0 = C.rg[C.M[0].m][0]; if(C.rg[C.M[C.M.length - 1].m]) x1 = C.rg[C.M[C.M.length - 1].m][1];
    C.lin = K.length > 0; if(!K.length){ var iz = P.seg.filter(function(s){ return Math.abs(s.y - C.y) < 9 && s.x + s.w < x0 + 2; }).sort(function(a, b){ return a.x - b.x; }); K = iz.map(function(s, j){ return { a:j ? (iz[j - 1].x + iz[j - 1].w + s.x) / 2 : 0, b:x0 }; }); K.forEach(function(k, j){ if(K[j + 1]) k.b = K[j + 1].a; }); if(!K.length) K = [{ a:0, b:x0 }]; }
    C.K = K; C.D = D; C.x0 = x0; var top = C.y - 40, fila = function(k){ var q = C.lin ? _psCel(P, (k.a + k.b) / 2, cy) : null; if(q && (q.w > (k.b - k.a) * 1.3 || q.w < (k.b - k.a) * .6)) q = { x:k.a - 1, y:C.top - 1, w:k.b - k.a + 2, h:C.fin - C.top + 2 }; return une(P.seg.filter(function(s){ var cx = s.x + s.w / 2; return q ? en(s, q) : cx > k.a && cx < k.b && s.y > top && s.y < C.fin + 1; })); };
    var cb = K.map(function(k){ return { x:fila(k), f:'' }; }).concat(Array.apply(null, Array(12)).map(function(_, m){ return { x:PSU_MES[m], f:'' }; }), D.map(function(k){ return { x:fila(k), f:'' }; })); G.push(cb); pos.push(null); C.sub = [];
    /* debajo del título, P y E o las semanas: es la fila donde las demás columnas todavía son su título */
    if(C.lin) for(var vz = 0; vz < 2; vz++){ var ys = C.fin + 4, nk = K.reduce(function(a, b){ return b.b - b.a > a.b - a.a ? b : a; }), qn = _psCel(P, (nk.a + nk.b) / 2, ys), qs = _psCel(P, (C.rg[C.M[0].m] || [X[0] - 2])[0] + 2, ys); if(qn.y > cy || qs.h > 60) break; C.fin = qs.y + qs.h; P.seg.forEach(function(s){ if(s.y > qs.y && s.y - s.h * .35 < C.fin && _psMarca(_psN(s.s)) === 'E') C.sub.push(s.x + s.w / 2); }); }
  }
  x0 = C.x0;
  var mx = []; for(i = 0; i < 12; i++){ var c0 = C.M.filter(function(q){ return q.m === i; })[0]; mx[i] = C.rg && C.rg[i] ? (C.rg[i][0] + C.rg[i][1]) / 2 : (c0 ? c0.x : X[0] + (i - C.M[0].m) * paso); } if(con) C.mx = mx;
  /* los cuadros de un mes: puede venir partido en semanas o en P y E */
  var hy = 0, hh = 0, mes = function(m, y){ var g = C.rg[m] || [C.mx[m] - paso / 2, C.mx[m] + paso / 2], a = g[0] + 1, b = g[1] - 1.5, t = [], f = 0, xx = a + 1, n = 0; while(xx < b && n++ < 8){ var c = _psCel(P, xx, y), S = P.seg.filter(function(s){ return en(s, c); }).map(function(s){ return s.s; }).join(' '); if(c.w > paso * 1.8 && c.h > 5){ if(c.x < C.x0 - 4) return { an:c }; if(!_psPint(P, a, b, hy, hh)) return { an:c }; break; } if(S) t.push(C.sub.some(function(z){ return z > c.x && z < c.x + c.w; }) ? 'E' : S); xx = Math.max(xx + 3, c.x + c.w + 1.5); } f = _psPint(P, a + .5, b - .5, hy, hh); return { x:C.sub.length && t.indexOf('E') > -1 ? 'E' : t.join(' '), f:f ? 'C0C0C0' : '' }; };
  if(C.lin){
    var y = con ? C.fin + 3 : 6, vis = [], ig = function(a, b){ return Math.abs(a.x - b.x) < 4 && Math.abs(a.y - b.y) < 3.5; }; while(y < P.h - 6){
      /* la franja de esta fila: por un cuadro de los meses que no esté pintado */
      var c = null; C.M.some(function(q){ var g = C.rg[q.m] || [q.x - 3, q.x + 3]; return [.5, .2, .8].some(function(z){ var X = g[0] + (g[1] - g[0]) * z; if(_psG(P, X, y) < 235) return false; var e = _psCel(P, X, y); if(e.w > paso * 1.8) { c = c || e; return false; } if(e.h < 5) return false; c = e; return true; }); });
      if(!c || c.w > paso * 1.8) [].concat(C.M.map(function(q){ return C.mx[q.m]; }), C.K.map(function(k){ return (k.a + k.b) / 2; })).forEach(function(X){ var e = _psCel(P, X, y); if(e.h >= 5 && (!c || e.h < c.h)) c = e; }); if(!c || c.h < 5){ y += 2; continue; } if(c.y < 2 || c.y + c.h > P.h - 2 || c.h > 260){ y += 6; continue; }
      hy = c.y; hh = c.h; var ym = c.y + c.h / 2, F = C.K.map(function(k){ var q = _psCel(P, (k.a + k.b) / 2, ym), an = q.x + q.w > x0 + 4; return { x:une(P.seg.filter(function(s){ return en(s, q); })), f:!an && _psPint(P, q.x + 2, q.x + q.w - 2, hy, hh) > .9 ? 'C0C0C0' : '', v:vis.some(function(z){ return ig(z, q); }) ? 1 : 0, id:q, an:an }; });
      vis = F.map(function(k){ return k.id; }); for(var z = 1; z < F.length; z++) if(ig(F[z].id, F[z - 1].id)) F[z].h = 1;
      var ME = []; for(i = 0; i < 12; i++) ME.push(mes(i, ym)); var anc = ME.filter(function(q){ return q.an; }).length > 6; ME = ME.map(function(q){ return q.an ? { x:anc ? '' : une(P.seg.filter(function(s){ return en(s, q.an); })), f:'', h:anc ? 9 : 1 } : q; });
      var DE = C.D.map(function(k){ var q = _psCel(P, (k.a + k.b) / 2, ym); return { x:une(P.seg.filter(function(s){ return en(s, q); })), f:'', h:q.x < k.a - 5 ? 1 : 0 }; });
      if(F.concat(ME).some(function(q){ return q.x || q.f; })){ G.push(F.concat(ME, DE)); pos.push({ p:p, y:ym, h:c.h }); } y = c.y + c.h + 2;
    }
  } else {
    /* sin líneas: por renglones */
    _psPdfFilas(P.seg.filter(function(s){ return s.y > (con ? C.y + 3 : 0); })).forEach(function(r){ var F = C.K.map(function(k){ return { x:une(r.filter(function(s){ var cx = s.x + s.w / 2; return cx >= k.a && cx < k.b; })), f:'' }; }), ME = []; for(i = 0; i < 12; i++) ME.push({ x:r.filter(function(s){ return Math.abs(s.x + s.w / 2 - C.mx[i]) < paso / 2; }).map(function(s){ return s.s; }).join(' '), f:'' }); var u = G[G.length - 1], uno = F.filter(function(q){ return q.x; });
      if(!ME.some(function(q){ return q.x; }) && uno.length && u && pos[pos.length - 1] && r[0].y - pos[pos.length - 1].yu < r[0].h * 1.5 && !/^\d+[.)]?\s/.test(uno[0].x)){ F.forEach(function(q, j){ if(q.x) u[j].x = (u[j].x + ' ' + q.x).trim(); }); pos[pos.length - 1].yu = r[0].y; return; }
      G.push(F.concat(ME)); pos.push({ p:p, y:r[0].y - r[0].h * .35, h:r[0].h * 1.4, yu:r[0].y }); });
  }
}
/* ══ 2 · ENTENDER LA TABLA ══ op: { n, resp } si la persona dijo qué columna es cuál */
var _PS_FR = [['mensual', /mensual|cada mes|1 mes|todos los meses/], ['semanal', /semanal|cada semana/], ['diaria', /diari/], ['bimestral', /bimestral|cada (2|dos) meses|bimensual/], ['trimestral', /trimestral|cada (3|tres) meses/], ['semestral', /semestral|cada (6|seis) meses/], ['anual', /\banual|una vez al ano|1 vez al ano/]];
function _psFrec(t){ t = _psN(t); if(!t || t.length > 60) return ''; var r = _PS_FR.filter(function(f){ return f[1].test(t); })[0]; return r ? r[0] : ''; }
function _psPat(fr, d){ var p = { bimestral:2, trimestral:3, semestral:6, anual:12 }[fr] || 1, m = [], i; for(i = 0; i < 12; i++) m.push(i >= d && (i - d) % p === 0 ? 1 : 0); return m; }
/* la frecuencia que dicen los meses marcados */
function psuFrec(m){ var L = []; m.forEach(function(v, i){ if(v) L.push(i); }); if(L.length > 9) return 'mensual'; if(L.length === 1) return 'anual'; if(L.length < 2) return ''; var p = L[1] - L[0]; for(var i = 2; i < L.length; i++) if(L[i] - L[i - 1] !== p) return ''; return { 1:'mensual', 2:'bimestral', 3:'trimestral', 6:'semestral' }[p] || ''; }
function _psMarca(t){ t = t.replace(/^\d[\d ]* /, ''); return /^(p|pr|prog|programad[oa]s?|planificad[oa]s?|planead[oa]s?)$/.test(t) ? 'P' : (/^(e|ej|ejec|ejecutad[oa]s?|r|real|realizad[oa]s?|cumplid[oa]s?)$/.test(t) ? 'E' : ''); }
function _psCab(G, i){
  var f = G[i], pos = {}, n = 0, j; f.forEach(function(c, j){ if(!c || c.h) return; var m = _psMes(c.x); if(m >= 0 && pos[m] == null){ pos[m] = j; n++; } });
  var ks = Object.keys(pos).map(Number).sort(function(a, b){ return a - b; }); if(n >= 5 && ks.every(function(m, q){ return !q || pos[m] > pos[ks[q - 1]]; })) return pos;
  var L = []; f.forEach(function(c, j){ if(c && !c.h && String(c.x).trim()) L.push([_psN(c.x), j]); }); var s = L.map(function(q){ return q[0]; }), un = function(a){ for(j = 0; j + 12 <= s.length; j++){ var ok = true; for(var k = 0; k < 12 && ok; k++) ok = s[j + k] === a[k]; if(ok){ pos = {}; for(k = 0; k < 12; k++) pos[k] = L[j + k][1]; return pos; } } return null; };
  var r = un('efmamjjasond'.split('')); if(r) return r; r = un(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']); if(r && [i - 1, i - 2].some(function(q){ return G[q] && G[q].some(function(c){ return /\bmes|cronograma|program|ano\b/.test(_psN(c.x)); }); })) return r; return null;
}
function _psRolN(t){ return /^actividad/.test(t) ? 10 : /^(tema|curso|capacitacion|nombre del? (curso|tema|capacitacion|actividad)|titulo del)/.test(t) ? 9 : /^(que se |inspeccion|simulacro|campana|monitoreo|agente|auditoria|evento|tipo de (inspeccion|simulacro|monitoreo|auditoria|agente))/.test(t) ? 8 : /actividad|tema\b/.test(t) ? 7.5 : /^(descripcion|detalle|nombre|concepto|elemento|equipo|item a)/.test(t) ? 7 : /^(accion|proceso|area a auditar|objetivos? especifico)/.test(t) ? 5 : /^(objetivo|programa|tarea)/.test(t) ? 3 : 0; }
var _PS_ROL = [['resp', /^responsable|^a cargo|^encargad|^ejecutor|responsable$/], ['resp2', /^(expositor|capacitador|instructor|facilitador|proveedor|quien (lo )?hace)/], ['a', /^(dirigid|participante|publico|poblacion|a quien|alcance|personal|puestos?|escenario|lema|asistente)/], ['h', /^(horas?|hrs|duracion|tiempo|hh|n (de )?horas|h h)\b/], ['fr', /^(frecuencia|periodicidad)/], ['f', /^(fecha|mes( programado)?$|cuando|programacion|periodo|cronograma|plazo)/], ['g', /^(linea|eje|elemento|componente|grupo|objetivo|area tematica|tipo|modulo|categoria|programa|item del sistema|requisito)/], ['obs', /^(observ|comentario|evidencia|medio de verif|registro|recurso|nota)/]];
var _PS_TOT = /^(total|sub ?total|suma|porcentaje|% |%$|(% )?(de )?cumplimiento|avance|n (de )?actividades|numero de|indicador|meta\b|formula|resultado|acumulado)/, _PS_FIN = /^(elaborad[oa]|revisad[oa]|aprobad[oa]|firma|leyenda|v b|vobo|nota\b|cargo\b|nombre y)/;
function psuAnaliza(h, op){
  op = op || {}; var G = h.G, S = [], i, j, R = { items:[], seg:[], col:[], meta:_psDatos(h, 0), ops:[] };
  for(i = 0; i < G.length; i++){ var p = _psCab(G, i); if(p) S.push({ i:i, p:p }); }
  if(!S.length) return _psSinMeses(h, op, R);
  R.meta = _psDatos(h, S[0].i); var ult = null, gr = '', ant = null;
  S.forEach(function(s, si){
    var fin = si + 1 < S.length ? S[si + 1].i : G.length, ks = Object.keys(s.p).map(Number).sort(function(a, b){ return s.p[a] - s.p[b]; }), C = [], w = 1; if(fin <= s.i + 1) return;
    ks.forEach(function(m, q){ var a = s.p[m], b = a, lim = q + 1 < ks.length ? s.p[ks[q + 1]] : G[0].length; while(b + 1 < lim && ((G[s.i][b + 1] || {}).h || (!String((G[s.i][b + 1] || {}).x || '').trim() && q + 1 < ks.length))) b++; if(q + 1 === ks.length && b - a + 1 > w && !(G[s.i][a + 1] || {}).h) b = a + w - 1; w = Math.max(w, b - a + 1); C[m] = [a, b, -1, []]; });
    var m0 = Math.min.apply(null, ks.map(function(m){ return C[m][0]; })), m1 = Math.max.apply(null, ks.map(function(m){ return C[m][1]; })), ini = s.i + 1;
    /* debajo de los meses: P y E, o las semanas */
    for(var k = 0; k < 3 && ini < fin; k++){ var F = G[ini], n = 0, bien = 0, iz = false; for(j = m0; j <= m1; j++) if(F[j] && !F[j].h && F[j].x.trim()){ n++; if(/^(p|e|r|c|x|pr|ej|prog\w*|ejec\w*|real\w*|plan\w*|s ?\d{1,2}|sem\w* ?\d{1,2}|\d{1,2}|i{1,3}|iv|v|\d(ra|da|ta|era)( sem\w*)?|q ?[12]|%|v|j|l|m|d)$/.test(_psN(F[j].x))) bien++; } for(j = 0; j < m0; j++) if(F[j] && F[j].x.trim() && !F[j].v) iz = true; if(iz || n < ks.length || bien < n * .9) break;
      for(j = m0; j <= m1; j++){ var q = _psMarca(_psN((F[j] || {}).x || '')); if(q) ks.forEach(function(m){ if(j >= C[m][0] && j <= C[m][1]){ if(q === 'E') C[m][2] = j; } }); } ini++; }
    /* los títulos de las demás columnas */
    var T = {}, rol = {}; for(j = 0; j < G[s.i].length; j++){ if(j >= m0 && j <= m1) continue; var t = []; for(i = Math.max(h.des || 0, s.i - 2); i < ini; i++){ var c = G[i][j]; if(!c || !c.x.trim()) continue; if(i < s.i && !((G[s.i][j] || {}).v || !((G[s.i][j] || {}).x || '').trim())) continue; if(i < s.i && c.h && j > 0 && c.x.length > 40) continue; if(t.indexOf(c.x.trim()) < 0) t.push(c.x.trim()); } T[j] = t.join(' '); }
    if(si && ant && !Object.keys(T).some(function(j){ return _psRolN(_psN(T[j])) >= 5; })) T = ant.T; 
    var est = {}; Object.keys(T).forEach(function(j){ var L = [], nu = 0, pe = 0; for(i = ini; i < fin; i++){ var c = G[i][j]; if(!c || c.v || c.h) continue; var x = c.x.trim(); if(!x) continue; L.push(x.length); if(/^[\d.,%\s]+$/.test(x)) nu++; if(_psMarca(_psN(x))) pe++; } est[j] = { n:L.length, l:L.length ? L.reduce(function(a, b){ return a + b; }, 0) / L.length : 0, nu:L.length ? nu / L.length : 0, pe:L.length ? pe / L.length : 0 }; });
    var cN = -1, me = -1; Object.keys(T).forEach(function(j){ j = +j; if(est[j].pe > .8 && est[j].n > 1){ rol[j] = 'pe'; return; } if(est[j].nu > .8) return; var v = _psRolN(_psN(T[j])); if(v && est[j].l > 3 && v > me){ me = v; cN = j; } });
    if(cN < 0){ var ml = 5; Object.keys(T).forEach(function(j){ j = +j; if(j < m0 && !rol[j] && est[j].nu < .5 && est[j].l > ml){ ml = est[j].l; cN = j; } }); }
    if(op.n != null) cN = op.n; if(cN < 0) return; Object.keys(T).forEach(function(j){ j = +j; if(j === cN || rol[j]) return; var t = _psN(T[j]), r = est[j].nu > .8 && !/^(h|dur|tiem)/.test(t) ? null : _PS_ROL.filter(function(x){ return x[1].test(t); })[0]; if(r && !Object.keys(rol).some(function(q){ return rol[q] === r[0]; }) && est[j].n) rol[j] = r[0]; }); 
    var de = function(r){ var k = Object.keys(rol).filter(function(j){ return rol[j] === r; })[0]; return k == null ? -1 : +k; }, cR = op.resp != null ? op.resp : (de('resp') > -1 ? de('resp') : de('resp2')), cA = de('a'), cH = de('h'), cF = de('fr'), cG = de('g'), cO = de('obs'), cP = de('pe');
    if(!si || !R.col.length){ R.col = Object.keys(T).filter(function(j){ return est[j].n; }).map(function(j){ return { j:+j, t:T[j] || 'Columna ' + _psLet(+j) }; }); R.cN = cN; R.cR = cR; } ant = { T:T };
    /* los colores: cuál es el fondo, y qué dice la leyenda */
    var fo = {}, tot = 0, nT = 0, nC = 0, ley = {}, kin = {}; for(i = ini; i < fin; i++) ks.forEach(function(m){ for(var j = C[m][0]; j <= C[m][1]; j++){ var c = G[i][j]; if(!c) continue; tot++; if(c.f) fo[c.f] = (fo[c.f] || 0) + 1; var x = c.x.trim(); if(x && !c.h && x.length < 14 && x !== '0'){ nT++; kin[/[✓✔√☑]/.test(x) ? 'v' : 'o'] = 1; } } }); Object.keys(fo).forEach(function(f){ if(fo[f] > tot * .97) fo[f] = -1; else nC += fo[f]; });
    G.forEach(function(F){ F.forEach(function(c, j){ var q = _psMarca(_psN(c.x)); if(!q || j >= m0 && j <= m1 && F !== G[0] && c.x.length < 3) return; [c, F[j - 1], F[j + 1]].some(function(z){ if(z && z.f && !z.x.trim() || z === c && c.f){ if(!ley[z.f]) ley[z.f] = q; return true; } }); }); });
    var usaF = nC && (!nT || nT < nC * .2), soloV = kin.v && !kin.o, zi = R.seg.length; R.seg.push(C.map ? ks.reduce(function(a, m){ a[m] = C[m].slice(0, 3); return a; }, []) : []);
    var val = function(c, E, base){ var x = String(c.x || '').trim(), t = _psN(x); if(!x || /^([-–—.]+|0|0%|n ?a|no)$/i.test(x)){ if(!usaF || !c.f || fo[c.f] === -1 || c.f === base) return 0; return E || ley[c.f] === 'E' ? 2 : 1; } if(E) return 2; if(/[✓✔√☑]/.test(x)) return soloV ? 1 : 2; if(/^(e|ej|ejec\w*|r|real\w*|ok|si|hecho|cumplid\w*|100%?|p ?e|p r|x e)$/.test(t)) return 2; return x.length < 15 ? 1 : 0; };
    for(i = ini; i < fin; i++){
      var F2 = G[i], nc = F2[cN] || { x:'' }, izq = [], tp = ''; for(j = 0; j < F2.length; j++){ if(j >= m0 && j <= m1) continue; var c3 = F2[j]; if(!c3 || c3.h || !c3.x.trim()) continue; var z = _psMarca(_psN(c3.x)); if(z && j !== cN && (cP < 0 || j === cP)){ tp = z; continue; } if(!c3.v) izq.push({ j:j, x:c3.x.trim(), b:c3.b, f:c3.f }); }
      var largo = (F2[m0] || {}).h && String(F2[m0].x || '').trim() && F2[m0].h > m0 - m0 && F2[m0].h >= 1 && (m0 - F2[m0].h) < m0 && (F2[m1] || {}).h, m = [], base = nc.f || '', hay = 0; for(k = 0; k < 12; k++){ var v = 0; if(C[k] && !largo) for(j = C[k][0]; j <= C[k][1]; j++) if(F2[j] && F2[j].h < 9 || F2[j] && !F2[j].h) v = Math.max(v, val(F2[j], tp === 'E' || C[k][2] === j, base)); m.push(v); if(v) hay++; }
      var nom = String(nc.x || '').replace(/\s+/g, ' ').trim(), t1 = _psN((izq[0] || {}).x || ''), tx1 = izq.filter(function(q){ return !/^[\d.\s]+$/.test(q.x); }); if(!izq.length && !hay && !tp) continue;
      if(_PS_FIN.test(t1) || izq.some(function(q){ return /^(elaborado|revisado|aprobado) por/.test(_psN(q.x)); })){ if(R.items.length) break; continue; } if((_PS_TOT.test(t1) || _PS_TOT.test(_psN((tx1[0] || {}).x || ''))) && !(nom && !_PS_TOT.test(_psN(nom)) && nom.length > 14)) continue;
      if(!tp && _psMarca(_psN(nom))){ tp = _psMarca(_psN(nom)); nom = ''; m = m.map(function(v){ return v && tp === 'E' ? 2 : v; }); }
      var tt = tx1[0] ? tx1[0].x.replace(/\s+/g, ' ') : ''; if(!hay && !tp && tx1.length === 1 && tt.length > 2 && (largo || nc.h || tx1[0].j !== cN || (tt === tt.toUpperCase() && /[A-ZÁÉÍÓÚÑ]{4}/.test(tt)) || (tx1[0].f && !(G[i + 1] && G[i + 1][cN] && G[i + 1][cN].f === tx1[0].f)))){ gr = tt.replace(/^[\dIVX]+(\.\d+)*[.)\-]*\s+/, '').replace(/[:.]$/, ''); continue; }
      if(ult && ((nc.v && ult.fN === i - nc.v) || (!nom && (tp || hay)))){ m.forEach(function(v, q){ if(v) ult.m[q] = Math.max(ult.m[q], v); }); if(tp === 'E') ult.fe = i; else if(ult.v1 == null) ult.v1 = i; continue; }
      if(!nom || nom.length < 3 || /^[\d\s.,%]+$/.test(nom) || nc.h) continue;
      var celda = function(j){ return j > -1 && F2[j] && !F2[j].h ? F2[j].x.replace(/\s+/g, ' ').trim() : ''; }, fr = _psFrec(celda(cF)), g = celda(cG) || gr; if(!hay && fr && cF > -1) m = _psPat(fr, 0);
      ult = { n:nom.replace(/^\d{1,3}(\.\d{1,2}){0,3}[.)\-]*\s+(?=[A-ZÁÉÍÓÚÑ])/, '').slice(0, 160), resp:(celda(cR) || (R.items.length ? '' : '')).slice(0, 100), a:celda(cA).slice(0, 100), h:(celda(cH).match(/\d+([.,]\d+)?/) || [''])[0].replace(',', '.'), fr:fr, g:g.slice(0, 60), obs:celda(cO).slice(0, 200), m:m, z:zi, f:i, fe:tp === 'E' ? i : -1, fN:i }; R.items.push(ult);
    }
  });
  return _psCierra(R);
}
/* un programa sin los doce meses en columnas: con su fecha, su mes o su frecuencia */
function _psSinMeses(h, op, R){
  var G = h.G, mej = null; G.slice(0, 60).forEach(function(F, i){ var n = -1, v = 0, r = {}; F.forEach(function(c, j){ if(!c || c.h) return; var t = _psN(c.x); if(!t || t.length > 50) return; var q = _psRolN(t); if(q > v){ v = q; n = j; } else { var z = _PS_ROL.filter(function(x){ return x[1].test(t); })[0]; if(z && r[z[0]] == null) r[z[0]] = j; } }); if(n > -1 && v >= 5 && (r.f != null || r.fr != null) && (!mej || v > mej.v)) mej = { i:i, v:v, n:n, r:r }; }); if(!mej) return R;
  var r = mej.r, F0 = G[mej.i]; if(op.n != null) mej.n = op.n; if(op.resp != null) r.resp = op.resp; R.meta = _psDatos(h, mej.i); R.col = F0.map(function(c, j){ return { j:j, t:c.x.trim(), h:c.h }; }).filter(function(c){ return c.t && !c.h; }); R.cN = mej.n; R.cR = r.resp == null ? (r.resp2 == null ? -1 : r.resp2) : r.resp; R.sin = 1;
  for(var i = mej.i + 1; i < G.length; i++){ var F = G[i], c = function(j){ return j == null || !F[j] ? '' : F[j].x.replace(/\s+/g, ' ').trim(); }, n = c(mej.n), t = _psN(n); if(_PS_FIN.test(t) && R.items.length) break; if(!n || n.length < 3 || _PS_TOT.test(t) || (F[mej.n] || {}).v || (F[mej.n] || {}).h || /^[\d\s.,%]+$/.test(n)) continue; var fr = _psFrec(c(r.fr)) || _psFrec(c(r.f)), m = _psFechas(c(r.f)); if(!m.some(Boolean) && fr) m = _psPat(fr, 0);
    R.items.push({ n:n.replace(/^\d{1,3}(\.\d{1,2}){0,3}[.)\-]*\s+(?=[A-ZÁÉÍÓÚÑ])/, '').slice(0, 160), resp:c(R.cR).slice(0, 100), a:c(r.a).slice(0, 100), h:(c(r.h).match(/\d+([.,]\d+)?/) || [''])[0].replace(',', '.'), fr:fr, g:c(r.g).slice(0, 60), obs:c(r.obs).slice(0, 200), m:m, z:-1, f:i, fe:-1 }); }
  return _psCierra(R);
}
function _psFechas(t){
  var m = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], s = String(t || ''), n = _psN(s), k; s.replace(/\b\d{1,2}[\/.\-](\d{1,2})[\/.\-]\d{2,4}\b/g, function(_, q){ if(+q > 0 && +q < 13) m[+q - 1] = 1; }); if(m.some(Boolean)) return m;
  var L = []; n.split(' ').forEach(function(w){ k = _psMes(w); if(k >= 0) L.push(k); }); if(L.length === 2 && (/[a-z]\.?\s*(-|–|\ba\b|\bal\b|hasta)\s*[a-z]/i.test(s)) && !/,|\by\b/.test(s) && L[1] > L[0]) for(k = L[0]; k <= L[1]; k++) m[k] = 1; else L.forEach(function(q){ m[q] = 1; }); return m;
}
/* sin repetidos: lo ejecutado se cuenta por el nombre */
function _psCierra(R){
  var v = {}; R.items = R.items.slice(0, 200); if(R.items.some(function(x){ return x.fe > -1; })) R.items.forEach(function(x){ if(x.fe < 0 && x.v1 != null) x.fe = x.v1; }); R.items.forEach(function(x){ x.con = x.m.some(Boolean); if(!x.fr) x.fr = psuFrec(x.m); }); R.items = R.items.filter(function(x){ var k = _psN(x.n), o = v[k]; if(!o){ v[k] = x; return true; } if(_psN(o.g) === _psN(x.g) && _psN(o.resp) === _psN(x.resp) && _psN(o.a) === _psN(x.a)){ x.m.forEach(function(q, i){ o.m[i] = Math.max(o.m[i], q); }); return false; } var ex = [x.g, x.a, x.resp].filter(function(q){ return q && _psN(q) !== _psN(o.g) && _psN(q) !== _psN(o.a) && _psN(q) !== _psN(o.resp); })[0], i = 2; x.n = (x.n + ' · ' + (ex || i)).slice(0, 160); while(v[_psN(x.n)]) x.n = x.n.replace(/ · [^·]*$/, '') + ' · ' + (++i); v[_psN(x.n)] = x; return true; });
  return R;
}
/* lo que dice arriba de la tabla: objetivo, alcance, meta, código, versión, año… */
var _PS_DAT = [['obj', /^objetivos?( general(es)?)?$/, 500], ['alc', /^alcance$/, 240], ['meta', /^metas?$/, 200], ['ind', /^indicador(es)?$/, 200], ['cod', /^(codigo|cod)$/, 40], ['ver', /^(version|revision|rev|ver)$/, 12], ['aprob', /^(fecha( de (aprobacion|emision|elaboracion))?)$/, 20], ['rec', /^recursos$/, 200], ['pres', /^presupuesto$/, 120]];
function _psDatos(h, tope){
  var o = { tit:'' }, T = [], G = h.G.slice(0, tope || 25); G.forEach(function(F){ F.forEach(function(c, j){ if(!c || c.h || c.v || !c.x.trim()) return; var x = c.x.replace(/[ \t]+/g, ' ').trim(); T.push(x); var p = /^([^:]{3,40}):\s*([\s\S]*)$/.exec(x), l = _psN(p ? p[1] : x), d = _PS_DAT.filter(function(q){ return q[1].test(l); })[0]; if(!d || o[d[0]]) return; var v = p && p[2].trim(); if(!v) for(var k = j + 1; k < F.length && !v; k++) if(F[k] && !F[k].h && F[k].x.trim()) v = F[k].x.trim(); if(v && _psMes(v) < 0) o[d[0]] = v.slice(0, d[2]); }); });
  var t = T.join(' · '); o.tit = T.filter(function(x){ return /programa|plan|cronograma|matriz/i.test(x) && x.length < 160; })[0] || ''; o.anio = (/\b(20[2-4]\d)\b/.exec(o.tit) || /\b(20[2-4]\d)\b/.exec((h.n || '') + ' ' + t) || [])[1] || ''; o.tx = _psN([h.n, o.tit, t].join(' ').slice(0, 900));
  if(o.aprob){ var f = /(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/.exec(o.aprob); o.aprob = f && +f[2] < 13 ? (+f[3] < 100 ? 2000 + +f[3] : f[3]) + '-' + ('0' + f[2]).slice(-2) + '-' + ('0' + f[1]).slice(-2) : ''; } return o;
}
function psuTipo(R, nom){
  var pesa = function(t, k){ var s = {}; [['cap', /capacita|entrenamiento|induccion|charla/g], ['insp', /inspecci/g], ['sim', /simulacro/g], ['camp', /campana/g], ['mon', /monitoreo|agentes? (fisico|quimico|ocupacional)|higiene ocupacional/g], ['aud', /auditori/g]].forEach(function(q){ var n = (t.match(q[1]) || []).length; if(n) s[q[0]] = Math.min(n, 3) * k; }); return s; }, S = {}, sum = function(o){ Object.keys(o).forEach(function(k){ S[k] = (S[k] || 0) + o[k]; }); };
  var t = _psN(nom), ti = _psN((R.hn || '') + ' ' + (R.meta.tit || '')), sst = /anual de (seguridad|sst|ssoma|actividades)|plan anual|programa anual (de )?(seguridad|sst|ssoma)|(^| )paa?s?st( |$)|gestion de (sst|seguridad)/; sum(pesa(ti, 6)); sum(pesa(t, 4)); var m = Object.keys(S).sort(function(a, b){ return S[b] - S[a]; })[0]; if(m && !(sst.test(ti) && !pesa(ti, 1)[m])) return m;
  if(sst.test(ti + ' ' + t)) return 'sst'; var c = {}; R.items.forEach(function(x){ Object.keys(pesa(_psN(x.n), 1)).forEach(function(k){ c[k] = (c[k] || 0) + 1; }); }); m = Object.keys(c).sort(function(a, b){ return c[b] - c[a]; })[0]; if(m && c[m] > R.items.length * .6) return m; if((R.meta.tx || '').match(/dirigido a|expositor|tema/)) return 'cap'; return 'sst';
}
/* todos los programas que trae un archivo */
function psuProgs(X, nom){ var L = []; (X.hojas || []).forEach(function(h, i){ var R = psuAnaliza(h); if(R.items.length < 2) return; R.hn = h.n; L.push({ h:i, R:R, tipo:psuTipo(R, nom) }); });
  /* de un Word partido en dos páginas, o una hoja que sigue: el mismo programa */
  if(X.k === 'docx') L = L.reduce(function(o, p){ var u = o[o.length - 1]; if(u && u.R.seg.length && p.R.seg.length && u.tipo === p.tipo && JSON.stringify(u.R.seg[0]) === JSON.stringify(p.R.seg[0]) && !p.R.meta.tit) return u.R.items = u.R.items.concat(p.R.items.map(function(x){ x.t = p.h; return x; })), o; o.push(p); return o; }, []); return L; }

/* ══ 3 · SU ARCHIVO, TAL CUAL ══
   d.arch = { u, n, k, s, map } · map: dónde está cada actividad y cada mes: { h (hoja), z:[[12 × [col, hasta, colE]]], f:{ idActividad:[z, fila, filaE] } }; en el PDF, f:{ id:[hoja, y, yE] } y x, xe por mes */
function psuMapa(X, P, ids){
  var h = X.hojas[P.h], M = { h:P.h, f:{}, e:{} }, r1 = function(v){ return v == null ? null : Math.round(v * 10) / 10; }; if(!h) return null;
  /* e: los meses que su archivo ya traía como ejecutados (ahí no se escribe nada) */
  P.R.items.forEach(function(x, i){ var L = []; x.m.forEach(function(v, m){ if(v === 2) L.push(m); }); if(L.length) M.e[ids[i]] = L; });
  if(X.k === 'pdf'){ if(!h.mx) return null; M.x = h.mx.map(r1); M.xe = (h.ex || []).map(r1); P.R.items.forEach(function(x, i){ var a = (h.pos || [])[x.f], b = x.fe > -1 ? h.pos[x.fe] : null; if(a) M.f[ids[i]] = [a.p, r1(a.y), b && b.p === a.p ? r1(b.y) : null]; }); return M; }
  if(X.k !== 'xlsx' && X.k !== 'docx' || !P.R.seg.length) return null;
  M.z = P.R.seg; P.R.items.forEach(function(x, i){ M.f[ids[i]] = x.t != null && x.t !== P.h ? [x.z, x.f, x.fe, x.t] : [x.z, x.f, x.fe]; }); return M;
}
/* en qué casilla va la E de una actividad en un mes: { r, c, solo } (solo: su formato tiene un sitio para lo ejecutado) */
function _psSitio(G, M, id, m){
  var f = M.f[id], z = f && M.z && M.z[f[0]] && M.z[f[0]][m]; if(!z || !G[f[1]]) return null; var c = z[0]; for(var j = z[0]; j <= z[1]; j++){ var q = G[f[1]][j]; if(q && j !== z[2] && (String(q.x).trim() || (q.f && q.f !== (G[f[1]][z[0]] || {}).f))){ c = j; break; } }
  if(f[2] > -1) return { r:f[2], c:c, solo:1 }; if(z[2] > -1) return { r:f[1], c:z[2], solo:1 }; return { r:f[1], c:c };
}
/* lo ejecutado, como lista: [[idActividad, mes]] */
function psuHechas(d, H, progs){ var L = []; (d.items || []).forEach(function(it){ progFila(it, d.tipo, H, progs, d.anio).forEach(function(c, m){ if(c.e) L.push([it.id, m]); }); }); return L; }
function _psYa(M, q){ return !!(M.e && M.e[q[0]] && M.e[q[0]].indexOf(q[1]) > -1); }
/* { 'fila:col': 'E' } para la vista, en la hoja (o tabla) i */
function _psCapa(X, A, L, i){ var o = {}, M = A && A.map; if(!M || !M.z) return o; (L || []).forEach(function(q){ var f = M.f[q[0]]; if(!f || _psYa(M, q) || (f[3] == null ? M.h : f[3]) !== i) return; var G = X.hojas[i] && X.hojas[i].G, s = G && _psSitio(G, M, q[0], q[1]); if(s && !/^e|✓|✔/i.test(String((G[s.r][s.c] || {}).x || '').trim())) o[s.r + ':' + s.c] = 1; }); return o; }
function _psBytes(Z, n){ var e = Z.filter(function(q){ return q.n === n; })[0]; return e ? _psInfla(e) : Promise.resolve(null); }
function _psRuta(b, t){ if(/^\//.test(t)) return t.slice(1); var p = b.split('/').slice(0, -1); String(t).split('/').forEach(function(x){ if(x === '..') p.pop(); else if(x !== '.') p.push(x); }); return p.join('/'); }
function _psRels(z, n){ var o = {}, p = n.split('/'), f = p.pop(); _psT(_psXml(z[p.join('/') + '/_rels/' + f + '.rels']), 'Relationship').forEach(function(r){ o[r.getAttribute('Id')] = _psRuta(n, r.getAttribute('Target') || ''); }); return o; }
function _psImg(Z, n){ var t = /\.png$/i.test(n) ? 'image/png' : (/\.jpe?g$/i.test(n) ? 'image/jpeg' : (/\.gif$/i.test(n) ? 'image/gif' : '')); return !t ? Promise.resolve('') : _psBytes(Z, n).then(function(b){ return b ? new Promise(function(ok){ var r = new FileReader(); r.onload = function(){ ok(r.result); }; r.readAsDataURL(new Blob([b], { type:t })); }) : ''; }); }
/* la hoja de Excel como se ve en Excel: sus anchos, sus altos, sus colores, sus bordes, lo combinado y su logo */
function psuXlsxVer(X, i, capa){
  var h = X.hojas[i], G = h.G, cm = 0, r, c, W = [], H = [], T = {}, B = [], ro = []; G.forEach(function(F){ F.forEach(function(q, j){ if(q.x || q.f || (q.s && Object.keys((X.XF[q.s] || {}).bo || {}).length)) cm = Math.max(cm, j); }); });
  for(c = 0; c <= cm; c++) W.push(Math.round((h.an[c] != null ? h.an[c] : h.aw) * 7 + (h.an[c] === 0 ? 0 : 5))); for(r = 0; r < G.length; r++) H.push(Math.round((h.al[r] != null ? h.al[r] : h.ah) * 4 / 3)); h.M.forEach(function(m){ T[m[0] + ':' + m[1]] = m; });
  for(r = 0; r < G.length; r++){ if(!H[r]) continue; var f = []; for(c = 0; c <= cm; c++){ if(!W[c]) continue; var q = G[r][c]; if(q.h || q.v) continue; var x = X.XF[q.s] || {}, F = x.fo || {}, bo = Object.assign({}, x.bo || {}), m = T[r + ':' + c], al = x.h === 'center' || x.h === 'centerContinuous' ? 'center' : (x.h === 'right' ? 'right' : (x.h ? 'left' : (q.nu && q.x ? 'right' : 'left'))), st = '';
      if(m){ var qe = (X.XF[(G[m[2]] && G[m[2]][m[3]] || {}).s] || {}).bo || {}; if(qe.right) bo.right = qe.right; if(qe.bottom) bo.bottom = qe.bottom; }
      Object.keys(bo).forEach(function(k){ st += 'border-' + k + ':' + bo[k] + ';'; }); if(x.f) st += 'background:#' + x.f + ';'; if(F.c && F.c !== '000000') st += 'color:#' + F.c + ';'; if(F.b) st += 'font-weight:700;'; if(F.i) st += 'font-style:italic;'; if(F.u) st += 'text-decoration:underline;'; if(F.z && F.z !== 11) st += 'font-size:' + Math.round(F.z * 4 / 3 * 10) / 10 + 'px;'; if(F.n && !/calibri|aptos|wingdings/i.test(F.n)) st += 'font-family:' + _psE(F.n.replace(/["';]/g, '')) + ',Calibri,Arial,sans-serif;'; st += 'text-align:' + al + ';vertical-align:' + (x.v === 'center' ? 'middle' : (x.v === 'top' ? 'top' : 'bottom')) + ';'; if(!x.w) st += 'white-space:nowrap;';
      var gi = x.r === 90 || x.r === 255 || x.r === 180, tx = _psE(q.x).replace(/\n/g, '<br>'); if(gi && tx) tx = '<span class="psu-gi"' + (x.r === 180 ? ' style="transform:none"' : '') + '>' + tx + '</span>';
      var ee = capa && capa[r + ':' + c]; f.push('<td style="' + st + '"' + (m ? (m[3] > m[1] ? ' colspan="' + (Math.min(m[3], cm) - c + 1 - W.slice(c, m[3] + 1).filter(function(w){ return !w; }).length) + '"' : '') + (m[2] > m[0] ? ' rowspan="' + (Math.min(m[2], G.length - 1) - r + 1 - H.slice(r, m[2] + 1).filter(function(w){ return !w; }).length) + '"' : '') : '') + (ee ? ' class="psu-si"' : '') + '>' + tx + (ee ? '<i class="psu-e" title="Ejecutado, según lo que registró la obra">E</i>' : '') + '</td>'); } ro.push('<tr style="height:' + H[r] + 'px">' + f.join('') + '</tr>'); }
  var tot = W.reduce(function(a, b){ return a + b; }, 0), rs = _psRels(X.z, h.ruta), dn = Object.keys(rs).map(function(k){ return rs[k]; }).filter(function(n){ return /drawings\/drawing/.test(n) && X.z[n]; })[0], im = Promise.resolve([]);
  if(dn){ var dr = _psRels(X.z, dn), sum = function(L, n){ return L.slice(0, n).reduce(function(a, b){ return a + b; }, 0); }; im = Promise.all(_psT(_psXml(X.z[dn]), 'pic').map(function(p){ var a = p.parentNode, bl = _psT(p, 'blip')[0], id = bl && (bl.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed') || bl.getAttribute('r:embed')), fr = _psH(a, 'from')[0], to = _psH(a, 'to')[0], ex = _psH(a, 'ext')[0], n = function(e, k){ return +((_psH(e, k)[0] || {}).textContent || 0); }; if(!fr || !dr[id]) return ''; var L = sum(W, n(fr, 'col')) + n(fr, 'colOff') / 9525, t = sum(H, n(fr, 'row')) + n(fr, 'rowOff') / 9525, w = ex ? ex.getAttribute('cx') / 9525 : (to ? sum(W, n(to, 'col')) + n(to, 'colOff') / 9525 - L : 100), hh = ex ? ex.getAttribute('cy') / 9525 : (to ? sum(H, n(to, 'row')) + n(to, 'rowOff') / 9525 - t : 50); return _psImg(X.Z, dr[id]).then(function(u){ return u ? '<img alt="" src="' + u + '" style="left:' + Math.round(L) + 'px;top:' + Math.round(t) + 'px;width:' + Math.round(w) + 'px;height:' + Math.round(hh) + 'px">' : ''; }); })); }
  return im.then(function(I){ return { w:tot, html:'<div class="psu-xl" style="width:' + tot + 'px"><table style="width:' + tot + 'px"><colgroup>' + W.filter(Boolean).map(function(w){ return '<col style="width:' + w + 'px">'; }).join('') + '</colgroup>' + ro.join('') + '</table>' + I.join('') + '</div>' }; });
}
/* el Word: sus párrafos, sus tablas con sus anchos y sus colores, y sus imágenes */
function psuDocxVer(X, capas){
  var W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', at = function(e, k){ return e ? (e.getAttributeNS(W, k) || e.getAttribute('w:' + k) || '') : ''; }, IM = {}, nt = 0, doc = _psXml(X.z['word/document.xml']), sec = _psT(doc, 'pgSz'), sz = sec[sec.length - 1], w = Math.round((+at(sz, 'w') || 11906) / 15), mg = _psT(doc, 'pgMar')[0], ml = Math.round((+at(mg, 'left') || 1440) / 15);
  var usa = function(n){ var R = _psRels(X.z, n), L = Object.keys(R).filter(function(k){ return /media\//.test(R[k]); }); return Promise.all(L.map(function(k){ return _psImg(X.Z, R[k]).then(function(u){ IM[n + k] = u; }); })); }, hd = Object.keys(X.z).filter(function(k){ return /^word\/header\d*\.xml$/.test(k); }).slice(0, 1);
  return Promise.all(['word/document.xml'].concat(hd).map(usa)).then(function(){
    var par = function(p, n){ var pr = _psH(p, 'pPr')[0], jc = at(_psH(pr, 'jc')[0], 'val'), es = at(_psH(pr, 'pStyle')[0], 'val'), h = ''; (function rec(x, b){ [].forEach.call(x.childNodes, function(c){ var k = c.localName; if(k === 'r'){ var rp = _psH(c, 'rPr')[0], s = '', on = function(t){ var e = _psH(rp, t)[0]; return e && !/^(0|false)$/.test(at(e, 'val')); }, z = +at(_psH(rp, 'sz')[0], 'val'), co = at(_psH(rp, 'color')[0], 'val'); if(on('b')) s += 'font-weight:700;'; if(on('i')) s += 'font-style:italic;'; if(z) s += 'font-size:' + Math.round(z / 2 * 4 / 3 * 10) / 10 + 'px;'; if(/^[0-9A-F]{6}$/i.test(co)) s += 'color:#' + co + ';'; var t = ''; [].forEach.call(c.childNodes, function(q){ var y = q.localName; if(y === 't') t += _psE(q.textContent); else if(y === 'tab') t += '&emsp;'; else if(y === 'br') t += '<br>'; else if(y === 'drawing' || y === 'pict'){ var bl = _psT(q, 'blip')[0], ex = _psT(q, 'extent')[0], id = bl && (bl.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed') || bl.getAttribute('r:embed')); if(IM[n + id]) t += '<img alt="" src="' + IM[n + id] + '" style="max-width:100%;' + (ex ? 'width:' + Math.round(ex.getAttribute('cx') / 9525) + 'px' : '') + '">'; } }); h += s ? '<span style="' + s + '">' + t + '</span>' : t; } else if(k !== 'pPr' && k !== 'del' && c.childNodes) rec(c); }); })(p); return '<p style="' + (jc && jc !== 'both' ? 'text-align:' + ({ center:'center', right:'right', end:'right' }[jc] || 'left') + ';' : '') + (/^(heading|title|ttulo|titulo)/i.test(es) ? 'font-weight:700;font-size:18px;' : '') + '">' + (h || '&nbsp;') + '</p>'; };
    var tab = function(t, n, capa, des){ var gr = _psH(_psH(t, 'tblGrid')[0], 'gridCol').map(function(g){ return Math.round((+at(g, 'w') || 800) / 15); }), AR = [], F = _psH(t, 'tr').map(function(tr, r){ var c = 0, L = []; AR[r] = {}; _psH(tr, 'tc').forEach(function(tc){ var pr = _psH(tc, 'tcPr')[0], sp = parseInt(at(_psH(pr, 'gridSpan')[0], 'val'), 10) || 1, vm = _psH(pr, 'vMerge')[0], sh = at(_psH(pr, 'shd')[0], 'fill'), va = at(_psH(pr, 'vAlign')[0], 'val'); if(vm && at(vm, 'val') !== 'restart'){ for(var q = r - 1; q >= 0; q--) if(AR[q][c]){ AR[q][c].rs++; break; } c += sp; return; } var o = { sp:sp, rs:1, c:c, r:r, st:(/^[0-9A-F]{6}$/i.test(sh) ? 'background:#' + sh + ';' : '') + (va === 'center' ? 'vertical-align:middle;' : ''), h:cuerpo(tc, n) }; AR[r][c] = o; L.push(o); c += sp; }); return L; }); return '<table><colgroup>' + gr.map(function(g){ return '<col style="width:' + g + 'px">'; }).join('') + '</colgroup>' + F.map(function(L){ return '<tr>' + L.map(function(o){ var e = capa && capa[(o.r + des) + ':' + o.c]; return '<td colspan="' + o.sp + '" rowspan="' + o.rs + '"' + (e ? ' class="psu-si"' : '') + ' style="' + o.st + '">' + o.h + (e ? '<i class="psu-e">E</i>' : '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'; };
    var cuerpo = function(el, n, raiz){ return [].map.call(el ? el.childNodes : [], function(c){ var k = c.localName; if(k === 'p') return par(c, n); if(k === 'tbl'){ if(!raiz) return tab(c, n); var i = X.hojas.map(function(h){ return h.t; }).indexOf(nt); nt++; return tab(c, n, (capas || {})[i], i > -1 ? X.hojas[i].des : 0); } if(k === 'sdt' || k === 'sdtContent') return cuerpo(c, n, raiz); return ''; }).join(''); };
    var h = hd.map(function(n){ return '<div class="psu-hd">' + cuerpo(_psT(_psXml(X.z[n]), 'hdr')[0], n) + '</div>'; }).join(''); return { w:w, html:'<div class="psu-wd" style="width:' + w + 'px;padding:34px ' + ml + 'px">' + h + cuerpo(_psT(doc, 'body')[0], 'word/document.xml', true) + '</div>' };
  });
}
/* una copia de su archivo con la E en su casilla; lo demás, igual → Promise<Blob> */
function psuConE(ab, k, A, L){
  var M = A && A.map, u = new Uint8Array(ab); L = (L || []).filter(function(q){ return M && !_psYa(M, q); }); if(!M || !L.length) return Promise.resolve(new Blob([ab]));
  if(k === 'xlsx') return psuXlsx(psuZip(u)).then(function(X){
    var h = X.hojas[M.h], d = _psXml(X.z[h.ruta]), NS = d.documentElement.namespaceURI, FI = {}, cam = {}; _psT(d, 'row').forEach(function(r, i){ FI[(parseInt(r.getAttribute('r'), 10) || i + 1) - 1] = r; });
    L.forEach(function(q){ var s = _psSitio(h.G, M, q[0], q[1]), ro = s && FI[s.r]; if(!ro) return; var ref = _psLet(s.c) + (s.r + 1), cs = _psH(ro, 'c'), c = cs.filter(function(e){ return e.getAttribute('r') === ref; })[0], x = String((h.G[s.r][s.c] || {}).x || '').trim(); if(/^e|✓|✔|\/e$/i.test(x)) return; if(!c){ c = d.createElementNS(NS, 'c'); c.setAttribute('r', ref); ro.insertBefore(c, cs.filter(function(e){ return (_psCol(e.getAttribute('r')) || [0])[0] > s.c; })[0] || null); } while(c.firstChild) c.removeChild(c.firstChild); c.setAttribute('t', 'inlineStr'); var is = d.createElementNS(NS, 'is'), t = d.createElementNS(NS, 't'); t.textContent = s.solo || !x ? 'E' : x + '/E'; is.appendChild(t); c.appendChild(is); });
    cam[h.ruta] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + new XMLSerializer().serializeToString(d.documentElement); var wb = X.z['xl/workbook.xml']; cam['xl/workbook.xml'] = /<([a-z]+:)?calcPr/.test(wb) ? wb.replace(/<((?:[a-z]+:)?calcPr)((?:(?! fullCalcOnLoad=)[^>])*?)(\/?)>/, '<$1$2 fullCalcOnLoad="1"$3>') : wb; return new Blob([psuZipCon(X.Z, cam)], { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  });
  if(k === 'docx') return psuDocx(psuZip(u)).then(function(X){
    var d = _psXml(X.z['word/document.xml']), W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', T = [], cam = {}; (function rec(n){ [].forEach.call(n ? n.childNodes : [], function(c){ if(c.localName === 'tbl') T.push(c); else if(/^sdt/.test(c.localName || '')) rec(c); }); })(_psT(d, 'body')[0]);
    L.forEach(function(q){ var f = M.f[q[0]]; if(!f) return; var h = X.hojas[f[3] == null ? M.h : f[3]], s = _psSitio(h.G, M, q[0], q[1]); if(!s) return; var x = String((h.G[s.r][s.c] || {}).x || '').trim(); if(/^e|✓|✔|\/e$/i.test(x)) return; var tr = _psH(T[h.t], 'tr')[s.r - h.des], c = 0, tc = null; _psH(tr, 'tc').forEach(function(e){ var g = _psT(_psH(e, 'tcPr')[0], 'gridSpan')[0], n = g ? +(g.getAttributeNS(W, 'val') || g.getAttribute('w:val')) || 1 : 1; if(s.c >= c && s.c < c + n) tc = e; c += n; }); var p = tc && _psH(tc, 'p')[0]; if(!p) return; var r = d.createElementNS(W, 'w:r'), t = d.createElementNS(W, 'w:t'), v = _psH(p, 'r')[0], rp = v && _psH(v, 'rPr')[0]; if(rp) r.appendChild(rp.cloneNode(true)); t.textContent = s.solo || !x ? 'E' : '/E'; r.appendChild(t); p.appendChild(r); });
    cam['word/document.xml'] = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + new XMLSerializer().serializeToString(d.documentElement); return new Blob([psuZipCon(X.Z, cam)], { type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  });
  if(k === 'pdf') return (typeof cargarCalcoP === 'function' ? cargarCalcoP() : cargarCalco()).then(_cLib).then(function(PL){ return PL.PDFDocument.load(u, { ignoreEncryption:true }).then(function(doc){ return doc.embedFont(PL.StandardFonts.HelveticaBold).then(function(F){
    var PG = doc.getPages(), paso = 99; for(var i = 1; i < 12; i++) paso = Math.min(paso, Math.abs(M.x[i] - M.x[i - 1]) || 99);
    L.forEach(function(q){ var f = M.f[q[0]], g = f && PG[f[0]]; if(!g) return; var a, b = f[2] != null ? f[2] : f[1]; if(f[2] != null) a = M.x[q[1]]; else if((M.xe || [])[q[1]] != null) a = M.xe[q[1]]; else a = M.x[q[1]] + paso * .27; var z = Math.min(8, paso * .42), c = g.getCropBox(), R = ((g.getRotation().angle % 360) + 360) % 360; a -= F.widthOfTextAtSize('E', z) / 2; b += z * .36; var p = R === 90 ? [c.x + b, c.y + a] : (R === 180 ? [c.x + c.width - a, c.y + b] : (R === 270 ? [c.x + c.width - b, c.y + c.height - a] : [c.x + a, c.y + c.height - b])); g.drawText('E', { x:p[0], y:p[1], size:z, font:F, color:PL.rgb(.04, .42, .23), rotate:PL.degrees(R) }); });
    return doc.save().then(function(b){ return new Blob([b], { type:'application/pdf' }); }); }); }); });
  return Promise.resolve(new Blob([ab]));
}
function _psuCss(){
  if(document.getElementById('psu-css')) return; var s = document.createElement('style'); s.id = 'psu-css';
  s.textContent = '.psu-drop{display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;border:2px dashed var(--raya2,#b9c6cf);border-radius:14px;padding:26px 16px;cursor:pointer;background:var(--fondo,#f4f7f9);margin:0}.psu-drop i{font-style:normal;font-size:28px;line-height:1}.psu-drop b{font-size:16px;color:var(--tinta)}.psu-drop span{color:var(--gris);font-size:13px;max-width:64ch}.psu-drop.sobre,.psu-drop:hover,.psu-drop:focus-within{border-color:#0B2A3A}.psu-drop b,.psu-drop span{display:block}.psu-drop>div{display:grid;gap:4px;justify-items:center}.psu-drop .bt{margin-top:8px;color:#fff;display:inline-flex}' +
    '.psu-drop.fila{flex-direction:row;text-align:left;padding:14px 18px;gap:14px;margin:0 0 14px}.psu-drop.fila div{flex:1;min-width:0;justify-items:start}.psu-drop.fila b,.psu-drop.fila span{display:block}.psu-drop.fila .bt{margin:0;flex:0 0 auto;display:inline-flex}@media(max-width:640px){.psu-drop.fila{flex-wrap:wrap}.psu-drop.fila .bt{width:100%;justify-content:center}}' +
    '.psu-l{display:flex;gap:8px;overflow-x:auto;padding:0 0 4px;margin:0 0 14px}.psu-l button{flex:0 0 auto;max-width:260px;text-align:left;font:inherit;border:1px solid var(--raya);background:var(--panel);border-radius:11px;padding:9px 13px;cursor:pointer;color:var(--texto)}.psu-l button.on{border-color:#0B2A3A;box-shadow:inset 0 0 0 1px #0B2A3A}.psu-l b{display:block;font-size:13.5px;color:var(--tinta);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.psu-l small{display:block;color:var(--gris);font-size:12px}.psu-l small.ok{color:var(--ok)}.psu-l small.mal{color:var(--mal)}' +
    '.psu-q{display:grid;grid-template-columns:minmax(0,1.6fr) 110px minmax(0,1.4fr);gap:12px;align-items:end;margin:0 0 12px}.psu-q .campo{margin:0}@media(max-width:700px){.psu-q{grid-template-columns:minmax(0,1fr) 96px}.psu-q .campo:last-child:nth-child(3){grid-column:1/-1}}' +
    '.psu-dos{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0 0 14px;border:0;padding:0}@media(max-width:700px){.psu-dos{grid-template-columns:1fr}}.psu-dos label{display:flex;gap:11px;align-items:flex-start;border:1px solid var(--raya2,#cbd6dd);border-radius:13px;padding:14px;cursor:pointer;margin:0;background:var(--panel)}.psu-dos label:has(input:checked){border-color:#0B2A3A;box-shadow:inset 0 0 0 1px #0B2A3A;background:#F4F9FC}.psu-dos input{width:18px;height:18px;flex:0 0 auto;margin:2px 0 0}.psu-dos b{display:block;color:var(--tinta);font-size:15px}.psu-dos small{display:block;color:var(--gris);font-size:13px;line-height:1.45;margin-top:3px;font-weight:400}' +
    '.psu-v{border:1px solid var(--raya);border-radius:12px;background:#e9eef1;overflow:auto;max-height:62vh;padding:12px;position:relative}.psu-v>.psu-z{background:#fff;margin:0 auto;box-shadow:0 1px 5px rgba(11,42,58,.18);overflow:hidden}.psu-xl{position:relative;background:#fff;color:#000;font:14.67px/1.2 Calibri,Carlito,Arial,sans-serif;padding:0}.psu-xl table{table-layout:fixed;border-collapse:collapse;border:0;margin:0}.psu-xl td{padding:0 2px;overflow:visible;border:0;color:inherit;font-size:inherit;position:relative;line-height:1.2;background:none}.psu-xl td br{line-height:1}.psu-xl img{position:absolute;max-width:none}.psu-gi{writing-mode:vertical-rl;transform:rotate(180deg);display:inline-block;white-space:nowrap}' +
    '.psu-wd{background:#fff;color:#000;font:14.67px/1.3 Calibri,Carlito,Arial,sans-serif;box-sizing:border-box}.psu-wd p{margin:0 0 6px;color:inherit;font-size:inherit}.psu-wd table{border-collapse:collapse;margin:0 0 10px;table-layout:fixed;max-width:100%}.psu-wd td{border:1px solid #000;padding:2px 6px;vertical-align:top;color:inherit;font-size:inherit;position:relative;overflow-wrap:anywhere;background:none}.psu-wd td p{margin:0}' +
    '.psu-e{position:absolute;right:1px;bottom:0;font:700 10px/13px Arial,sans-serif;font-style:normal;background:#0B6B3A;color:#fff;border-radius:3px;padding:0 3px;transform:none}.psu-hs{display:flex;gap:4px;flex-wrap:wrap;margin:8px 0 0}.psu-hs button{font:inherit;font-size:12.5px;border:1px solid var(--raya);background:var(--panel);border-radius:8px;padding:5px 10px;cursor:pointer;color:var(--texto)}.psu-hs button.on{background:#0B2A3A;color:#fff;border-color:#0B2A3A}' +
    '.psu-t{width:100%;border-collapse:collapse;font-size:13px}.psu-t th{position:sticky;top:0;background:#FAFBFC;text-align:left;font-size:11.5px;color:var(--gris);font-weight:600;padding:8px;border-bottom:1px solid var(--raya);z-index:1}.psu-t td{padding:7px 8px;border-bottom:1px solid var(--raya);vertical-align:top;color:var(--texto)}.psu-t td b{color:var(--tinta);font-weight:600;display:block}.psu-t td small{color:var(--gris)}.psu-t .m{width:26px;text-align:center;padding:7px 1px}.psu-t .m i{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:5px;font-style:normal;font-size:11px;font-weight:700;background:#D6E8F3;color:#12506B}.psu-t .m i.e{background:#CFEBD9;color:#0B6B3A}.psu-t .g td{background:#F4F6F8;font-size:11.5px;text-transform:uppercase;letter-spacing:.03em;color:var(--gris);font-weight:600}' +
    '.psu-tb{border:1px solid var(--raya);border-radius:12px;overflow:auto;max-height:62vh;background:var(--panel)}.psu-ab{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:0 0 10px}.psu-ab .seg{margin:0}.psu-ab p{margin:0;color:var(--gris);font-size:13px;flex:1 1 240px}.pg-arch{font-size:12.5px;color:var(--gris);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pg-arch b{font-weight:600;color:var(--tinta)}';
  document.head.appendChild(s);
}
/* pinta el archivo en una caja, a la medida · op: { capa:[[id, mes]], h } */
function psuVer(caja, ab, k, X, A, op){
  _psuCss(); op = op || {}; var poner = function(q){ if(!caja.isConnected) return; var z = Math.max(caja.clientWidth < 560 ? .66 : .42, Math.min(1.15, (caja.clientWidth - 26) / q.w)); caja.className = 'psu-v'; caja.innerHTML = '<div class="psu-z" style="zoom:' + z.toFixed(3) + ';width:' + q.w + 'px">' + q.html + '</div>'; };
  if(k === 'img'){ var u = URL.createObjectURL(new Blob([ab])); caja.className = 'psu-v'; caja.innerHTML = '<img alt="Tu programa" src="' + u + '" style="max-width:100%;display:block;margin:0 auto">'; return Promise.resolve(); }
  if(k === 'pdf') return (op.capa && op.capa.length ? psuConE(ab, k, A, op.capa) : Promise.resolve(new Blob([ab]))).then(function(b){ caja.className = 'pdfv'; return pdfVistaP(caja, b); });
  if(k === 'csv') { caja.className = 'psu-v'; caja.innerHTML = '<div class="psu-z"><table class="psu-t">' + X.hojas[0].G.slice(0, 400).map(function(F){ return '<tr>' + F.map(function(c){ return '<td>' + _psE(c.x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>'; return Promise.resolve(); }
  return (X ? Promise.resolve(X) : (k === 'docx' ? psuDocx : psuXlsx)(psuZip(new Uint8Array(ab)))).then(function(X){
    if(k === 'docx'){ var C = {}; X.hojas.forEach(function(_, i){ C[i] = _psCapa(X, A, op.capa, i); }); return psuDocxVer(X, C).then(poner); }
    var i = op.h != null ? op.h : (A && A.map ? A.map.h : 0); if(!X.hojas[i]) i = 0; return psuXlsxVer(X, i, _psCapa(X, A, op.capa, i)).then(function(q){ poner(q); if(X.hojas.length > 1 && caja.isConnected){ var v = caja.nextElementSibling; if(!v || !v.classList.contains('psu-hs')){ v = document.createElement('div'); v.className = 'psu-hs'; caja.parentNode.insertBefore(v, caja.nextSibling); } v.innerHTML = X.hojas.map(function(h, j){ return '<button type="button" data-hj="' + j + '"' + (j === i ? ' class="on"' : '') + '>' + _psE(h.n) + '</button>'; }).join(''); v.onclick = function(e){ var b = e.target.closest('[data-hj]'); if(b) psuVer(caja, ab, k, X, A, Object.assign({}, op, { h:+b.getAttribute('data-hj') })); }; } });
  });
}

/* ══ 4 · LA PANTALLA (solo la web) ══ */
var PSU_K = { xlsx:['📗', 'Excel'], docx:['📘', 'Word'], pdf:['📕', 'PDF'], csv:['📗', 'lista'], img:['🖼️', 'foto'] };
function psuZona(id, tit, sub, cl){ _psuCss(); return '<label class="psu-drop' + (cl ? ' ' + cl : '') + '" id="' + id + '"><i aria-hidden="true">📥</i><div><b>' + tit + '</b><span>' + sub + '</span></div><span class="bt chico">Elegir archivo</span><input type="file" id="' + id + '-f" multiple accept=".xlsx,.xlsm,.docx,.pdf,.csv,.xls,.doc,image/*" style="position:absolute;opacity:0;width:1px;height:1px"></label>'; }
function psuZonaOn(id, al){ var z = $(id), i = $(id + '-f'); if(!z) return; i.onchange = function(){ var L = [].slice.call(i.files || []); i.value = ''; if(L.length) al(L); }; ['dragenter', 'dragover'].forEach(function(k){ z.addEventListener(k, function(e){ e.preventDefault(); z.classList.add('sobre'); }); }); ['dragleave', 'drop'].forEach(function(k){ z.addEventListener(k, function(e){ e.preventDefault(); z.classList.remove('sobre'); }); }); z.addEventListener('drop', function(e){ var L = [].slice.call((e.dataTransfer || {}).files || []); if(L.length) al(L); }); }
/* tipo: el programa desde el que se pidió ('' si se suelta en general) · fs: los archivos, si ya se soltaron · op.al(): al terminar */
function psuAbrir(tipo, anio, fs, op){
  _gesCss(); _papCss(); _pgCss(); _psuCss(); op = op || {}; PSU.L = []; PSU.P = []; PSU.i = 0; PSU.tipo = tipo || ''; PSU.anio = String(anio || ANIO); PSU.al = op.al || null; PSU.yendo = false; PSU.ver = 'arch';
  var T = tipo ? progTipo(tipo) : null, plan = T && _pgPlanDe(T); if(plan){ toast('Este programa se abre con el plan ' + (plan.n || 'siguiente') + '.'); return; }
  abrirHoja(T ? 'Subir mi ' + T.n.charAt(0).toLowerCase() + T.n.slice(1) : 'Subir mis programas', 'Como lo tengas: Excel, Word o PDF. No tienes que cambiarle nada', '<div id="psu-c"></div><div class="msg" id="psu-m" role="status"></div>', '<button type="button" class="bt sec" id="psu-otro" hidden>＋ Otro archivo</button><button type="button" class="bt sec" id="psu-cor" hidden>Guardar y corregir las filas</button><button type="button" class="bt" id="psu-ok" hidden>Guardar</button>',
    { ancha:true, clase:'pg-h', sinFoco:true, sucio:function(){ return PSU.P.some(function(P){ return !P.listo; }); } });
  $('psu-otro').onclick = function(){ var i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = '.xlsx,.xlsm,.docx,.pdf,.csv,image/*'; i.onchange = function(){ psuSumar([].slice.call(i.files)); }; i.click(); };
  $('psu-ok').onclick = function(){ psuGuardar(false); }; $('psu-cor').onclick = function(){ psuGuardar(true); };
  progTraer(true).then(function(F){ PSU.F = F; if(PSU.P.length) psuPinta(); }, function(){ PSU.F = null; }); progDesignados().then(function(d){ PSU.des = d || {}; }, function(){});
  if(fs && fs.length) psuSumar(fs); else psuPinta();
}
function psuSumar(fs){
  var c = $('psu-c'); if(!c) return; if(!PSU.P.length) c.innerHTML = '<div class="vacio" style="padding:46px 14px"><b>Leyendo ' + (fs.length === 1 ? '«' + esc(fs[0].name) + '»' : fs.length + ' archivos') + '…</b>Buscamos sus actividades y sus meses.</div>'; _psuMsg('');
  var mal = [];
  fs.slice(0, 12).reduce(function(p, f){ return p.then(function(){ return Promise.all([psuLee(f), f.arrayBuffer()]).then(function(r){
      var X = r[0], a = { f:f, ab:r[1], X:X, k:X.k }, L = []; try{ L = psuProgs(X, f.name); }catch(e){ if(window.console) console.warn('psu', e); }
      if(!L.length) L = [{ h:0, R:{ items:[], seg:[], col:[], meta:X.hojas[0] ? _psDatos(X.hojas[0], 0) : {} }, tipo:PSU.tipo || psuTipo({ items:[], meta:{ tit:'' } }, f.name), nada:1 }];
      var pri = PSU.P.length; L.forEach(function(P){ P.a = a; P.anio = P.R.meta.anio || PSU.anio; P.fmt = 'propio'; P.que = 'cambia'; if(+P.anio < 2020 || +P.anio > +ANIO + 1) P.anio = PSU.anio; PSU.P.push(P); });
      /* si se pidió desde la tarjeta de un programa y el archivo trae uno solo, es ese */
      if(PSU.tipo && L.length === 1) L[0].tipo = PSU.tipo; else if(PSU.tipo && !pri){ var k = L.map(function(P){ return P.tipo; }).indexOf(PSU.tipo); if(k > 0) PSU.i = k; }
    }, function(e){ mal.push('«' + f.name + '»: ' + (PSU_NO[e] || 'no se pudo abrir.')); }); }); }, Promise.resolve()).then(function(){ if(!$('psu-c')) return; psuPinta(); if(mal.length) _psuMsg(mal.join(' '), 'mal'); });
}
function _psuMsg(t, k){ var m = $('psu-m'); if(m){ m.className = 'msg ' + (k || ''); m.textContent = t || ''; } }
function _psuYa(P){ return PSU.F ? progDe(PSU.F, P.tipo, P.anio) : null; }
function _psuPlural(P){ var n = P.R.items.length, T = progTipo(P.tipo); return n + ' ' + (n === 1 ? T.una : T.varias); }
function psuPinta(){
  var c = $('psu-c'); if(!c) return; var P = PSU.P[PSU.i], fal = PSU.P.filter(function(q){ return !q.listo; }).length;
  ['psu-otro', 'psu-ok', 'psu-cor'].forEach(function(k){ $(k).hidden = !P; });
  if(!P){ c.innerHTML = psuZona('psu-z', 'Suelta aquí tu programa', 'Excel, Word o PDF, con tus títulos y tus columnas como estén. También puedes soltar varios a la vez, o un Excel con varios programas en sus hojas.') + '<p class="ayuda" style="margin:12px 0 0">OBRASST busca solo las actividades, los meses y los responsables. Antes de guardar lo ves y eliges si se queda en tu formato o pasa al de OBRASST.</p>'; psuZonaOn('psu-z', psuSumar); return; }
  if(P.listo && fal){ PSU.i = PSU.P.findIndex(function(q){ return !q.listo; }); P = PSU.P[PSU.i]; }
  var T = progTipo(P.tipo), R = P.R, pr = 0, ej = 0, ya = _psuYa(P), A = P.a, K = PSU_K[A.k] || ['📄', '']; R.items.forEach(function(x){ x.m.forEach(function(v){ if(v) pr++; if(v === 2) ej++; }); }); var sin = !pr ? 0 : R.items.filter(function(x){ return !x.con && !x.m.some(Boolean); }).length;
  var h = PSU.P.length > 1 ? '<div class="psu-l" role="tablist">' + PSU.P.map(function(q, i){ return '<button type="button" role="tab" data-pi="' + i + '" class="' + (i === PSU.i ? 'on' : '') + '" aria-selected="' + (i === PSU.i) + '"><b>' + progTipo(q.tipo).ic + ' ' + esc(progTipo(q.tipo).n) + '</b><small class="' + (q.listo ? 'ok' : (q.err ? 'mal' : '')) + '">' + (q.listo ? '✓ Guardado' : (q.err ? 'No se guardó' : _psuPlural(q))) + '</small></button>'; }).join('') + '</div>' : '';
  h += '<div class="psu-q"><div class="campo"><label for="psu-t">Es el…</label><select id="psu-t">' + PROG_TIPOS.map(function(t){ var pl = _pgPlanDe(t); return '<option value="' + t.k + '"' + (t.k === P.tipo ? ' selected' : '') + (pl ? ' disabled' : '') + '>' + esc(t.n) + (pl ? ' 🔒' : '') + '</option>'; }).join('') + '</select></div>' +
    '<div class="campo"><label for="psu-y">Del año</label><select id="psu-y">' + [+ANIO + 1, +ANIO, +ANIO - 1, +ANIO - 2].concat([+P.anio]).filter(function(y, i, L){ return L.indexOf(y) === i; }).sort().reverse().map(function(y){ return '<option' + (String(y) === P.anio ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select></div>' +
    (ya ? '<div class="campo"><label for="psu-w">Ya hay uno, con ' + gesPlural((ya.d.items || []).length, 'fila', 'filas') + '</label><select id="psu-w"><option value="cambia"' + (P.que === 'cambia' ? ' selected' : '') + '>Poner este en su lugar</option>' + (R.items.length ? '<option value="suma"' + (P.que === 'suma' ? ' selected' : '') + '>Sumarle lo que no tenga</option>' : '') + '</select></div>' : '') + '</div>';
  if(R.items.length) h += '<div class="aviso ok" id="psu-r" style="margin:0 0 14px"><b>Encontramos ' + _psuPlural(P) + '</b>' + (pr ? ', con ' + pr + ' ' + progGen(P.tipo, pr === 1 ? 'programada' : 'programadas') + ' en el año' + (ej ? ' y ' + ej + ' ya ' + progGen(P.tipo, ej === 1 ? 'ejecutada' : 'ejecutadas') : '') : '') + '.' + (sin ? ' En ' + sin + ' no vimos ningún mes marcado: revísalas en «Lo que leímos».' : '') + '</div>';
  else h += '<div class="aviso ojo" id="psu-r" style="margin:0 0 14px"><b>' + (A.k === 'img' || A.X.esc ? 'Es una imagen: sus filas no se pueden leer.' : 'No encontramos la tabla de los meses.') + '</b> Tu archivo se guarda igual, tal cual. Para que el cumplimiento se cuente solo, después marca sus actividades con «Guardar y corregir las filas».</div>';
  h += '<fieldset class="psu-dos"><label><input type="radio" name="psu-f" value="propio"' + (P.fmt === 'propio' ? ' checked' : '') + '><span><b>' + K[0] + ' En mi mismo formato</b><small>Se queda tal cual, sin cambiarle nada: tus títulos, tus columnas y tu logo. OBRASST cuenta solo lo que se va cumpliendo y lo marca en su casilla.</small></span></label>' +
    '<label><input type="radio" name="psu-f" value="obrasst"' + (P.fmt === 'obrasst' ? ' checked' : '') + (R.items.length ? '' : ' disabled') + '><span><b>🟦 En el formato de OBRASST</b><small>Pasamos tus actividades a nuestra hoja, con sus doce meses y sus firmas. El cumplimiento se cuenta igual, y tu archivo también queda guardado.</small></span></label></fieldset>' +
    '<div class="psu-ab"><div class="seg" role="tablist"><button type="button" role="tab" data-ve="arch" class="' + (PSU.ver === 'arch' ? 'on' : '') + '">Así se ve</button>' + (R.items.length ? '<button type="button" role="tab" data-ve="lei" class="' + (PSU.ver === 'lei' ? 'on' : '') + '">Lo que leímos</button>' : '') + '</div><p id="psu-vt"></p>' + (PSU.P.length > 1 ? '<button type="button" class="bt-link" id="psu-qu">No subir este</button>' : '') + '</div><div id="psu-v"></div>';
  c.innerHTML = h; if($('psu-qu')) $('psu-qu').onclick = function(){ PSU.P.splice(PSU.i, 1); PSU.i = Math.min(PSU.i, PSU.P.length - 1); _psuMsg(''); psuPinta(); }; $('psu-ok').textContent = fal > 1 ? 'Guardar los ' + fal : 'Guardar'; $('psu-cor').textContent = fal > 1 ? 'Guardar este y corregir sus filas' : 'Guardar y corregir las filas';
  c.onclick = function(e){ var b = e.target.closest('[data-pi]'); if(b){ PSU.i = +b.getAttribute('data-pi'); psuPinta(); return; } b = e.target.closest('[data-ve]'); if(b){ PSU.ver = b.getAttribute('data-ve'); Array.prototype.forEach.call(c.querySelectorAll('[data-ve]'), function(x){ x.className = x === b ? 'on' : ''; }); _psuVista(P); } };
  $('psu-t').onchange = function(){ P.tipo = this.value; P.que = 'cambia'; psuPinta(); }; $('psu-y').onchange = function(){ P.anio = this.value; psuPinta(); }; if($('psu-w')) $('psu-w').onchange = function(){ P.que = this.value; };
  Array.prototype.forEach.call(c.querySelectorAll('[name=psu-f]'), function(q){ q.onchange = function(){ P.fmt = q.value; if(PSU.ver === 'arch') _psuVista(P); }; }); _psuVista(P);
}
function _psuVista(P){
  var v = $('psu-v'), t = $('psu-vt'), A = P.a; if(!v) return; v.className = ''; v.innerHTML = ''; if(v.nextElementSibling && v.nextElementSibling.classList.contains('psu-hs')) v.nextElementSibling.remove();
  if(PSU.ver === 'lei' && P.R.items.length){
    t.textContent = 'Lo ejecutado se cuenta por el nombre de cada fila.'; var R = P.R, g = null, op = function(sel, no){ return (no ? '<option value="-1">Ninguna</option>' : '') + R.col.map(function(c){ return '<option value="' + c.j + '"' + (c.j === sel ? ' selected' : '') + '>' + esc(c.t.slice(0, 50)) + '</option>'; }).join(''); };
    v.innerHTML = (R.col.length > 1 ? '<div class="fila-c ya-al" style="margin:0 0 10px"><div class="campo"><label for="psu-cn">La columna del nombre es</label><select id="psu-cn">' + op(R.cN) + '</select></div><div class="campo"><label for="psu-cr">La del responsable es</label><select id="psu-cr">' + op(R.cR == null ? -1 : R.cR, 1) + '</select></div></div>' : '') +
      '<div class="psu-tb"><table class="psu-t"><thead><tr><th>N.º</th><th style="min-width:210px">' + esc(_pgfCols(P.tipo).n) + '</th>' + PSU_MES.map(function(m){ return '<th class="m">' + m.charAt(0).toUpperCase() + m.slice(1) + '</th>'; }).join('') + '</tr></thead><tbody>' + R.items.map(function(x, i){ var h = x.g && x.g !== g ? '<tr class="g"><td colspan="14">' + esc(x.g) + '</td></tr>' : ''; g = x.g; return h + '<tr><td>' + (i + 1) + '</td><td><b>' + esc(x.n) + '</b><small>' + esc([x.resp, x.a, x.h ? x.h + ' h' : ''].filter(Boolean).join(' · ')) + '</small></td>' + x.m.map(function(q){ return '<td class="m">' + (q ? '<i class="' + (q === 2 ? 'e' : '') + '">' + (q === 2 ? 'E' : 'P') + '</i>' : '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    var re = function(){ var N = psuAnaliza(P.a.X.hojas[P.h], { n:+$('psu-cn').value, resp:+$('psu-cr').value }); if(N.items.length){ N.hn = P.R.hn; P.R = N; psuPinta(); } else { toast('Con esa columna no sale ninguna fila.'); _psuVista(P); } }; if($('psu-cn')){ $('psu-cn').onchange = re; $('psu-cr').onchange = re; } return;
  }
  if(P.fmt === 'obrasst'){ t.textContent = 'La hoja de OBRASST con tus actividades.'; v.className = 'pdfv'; v.innerHTML = '<div class="pdfv-msg">Armando la hoja…</div>'; var d = _psuDoc(P, null); d.arch = { n:P.a.f.name }; Promise.all([progHechos(P.anio)]).then(function(r){ return progPdf(d, r[0], [{ id:'x', d:d }], {}); }).then(function(S){ if($('psu-v') === v && P.fmt === 'obrasst' && PSU.ver === 'arch') pdfVistaP(v, S.blob); }, function(){ if(v.isConnected) v.innerHTML = '<div class="pdfv-msg">No se pudo armar la hoja. Revisa tu conexión.</div>'; }); return; }
  t.textContent = 'Tu archivo: ' + A.f.name + '. Se guarda sin tocarlo.'; psuVer(v, A.ab, A.k, A.k === 'pdf' || A.k === 'img' ? null : A.X, { map:{ h:P.h } }, {}).catch(function(){ v.className = ''; v.innerHTML = '<div class="vacio">No se pudo mostrar aquí, pero se guarda igual.</div>'; });
}
/* lo leído, como programa · ya: el que había (se conserva lo suyo: lo «no corresponde», sus fotos, sus firmas) */
function _psuDoc(P, ya){
  var m = P.R.meta || {}, d = progVacio(P.tipo, P.anio, PSU.des || {}), por = {}, suma = ya && P.que === 'suma'; if(ya){ d = progLimpio(ya.d); d.items.forEach(function(x){ if(!x.ref) por[_pgLlave(x.n)] = x; }); }
  if(!suma){ ['obj', 'alc', 'meta', 'ind', 'cod', 'ver', 'aprob', 'rec', 'pres'].forEach(function(k){ if(m[k]) d[k] = m[k]; }); }
  var N = P.R.items.map(function(x){ var v = por[_pgLlave(x.n)], o = v ? Object.assign({}, v) : { id:_pgId() }; o.n = x.n; o.resp = x.resp || o.resp || ''; o.a = x.a || o.a || ''; o.h = x.h || o.h || ''; o.fr = (P.tipo === 'insp' || P.tipo === 'mon') ? (x.fr || o.fr || '') : (o.fr || ''); o.g = x.g || o.g || ''; o.obs = o.obs || x.obs || ''; o.m = x.m.map(function(q, i){ return Math.max(q, v && v.m[i] === 2 && q ? 2 : 0, suma && v ? v.m[i] : 0); }); return o; });
  if(suma){ var en = {}; N.forEach(function(x){ en[_pgLlave(x.n)] = x; }); d.items = d.items.map(function(x){ var q = !x.ref && en[_pgLlave(x.n)]; if(q) delete en[_pgLlave(x.n)]; return q || x; }).concat(N.filter(function(x){ return en[_pgLlave(x.n)]; })); }
  else if(N.length) d.items = N; else if(!ya) d.items = [];
  if(P.tipo === 'cap') N.forEach(function(x){ if(!x.al) x.al = {}; });   /* se cumple cuando la reciban todos a los que va dirigida (se cambia en «Cómo se da») */
  if(P.tipo === 'insp' && typeof ipwTiposDe === 'function' && IPW.fmt && IPW.obra === (YO.obra || {}).id) N.forEach(function(x){ var t = ipwTiposDe(x.n); if(t.length) x.al = Object.assign({}, x.al || {}, { t:t }); });
  P.ids = N.map(function(x){ return x.id; }); return progLimpio(d);
}
function _psuUno(P){
  var A = P.a; P.err = false; if(!A.u) A.u = subirArchivoP('programas', A.f).catch(function(e){ A.u = null; return Promise.reject(e); });
  return A.u.then(function(url){ return progTraer(true).then(function(F){ PSU.F = F; var ya = progDe(F, P.tipo, P.anio), d = _psuDoc(P, ya), T = progTipo(P.tipo);
    d.fmt = P.fmt; d.arch = { u:url, n:String(A.f.name).slice(0, 140), k:A.k, s:A.f.size || 0, f:hoyISO(), map:null }; try{ d.arch.map = P.R.items.length ? psuMapa(A.X, P, P.ids) : null; }catch(_m){} if(ya) d.cambio = new Date().toISOString(); else { d.por = gesQuien(); d.cuando = new Date().toISOString(); }
    var t = JSON.stringify(d), nom = progNombre(P.tipo, P.anio); return (ya ? sbPatch('sst_doc?id=eq.' + encodeURIComponent(ya.id), { nombre:nom, nota:t }) : sbPostP('sst_doc', { empresa:YO.obra.id, hoja:PROG_HOJA, nombre:nom, nota:t })).then(function(r){ if(Array.isArray(r) && !r.length) return Promise.reject({ portal:'Esta cuenta no puede guardarlo en esta obra.' }); PROGD.filas = null; try{ guardar(_pgfLlave(P.tipo, P.anio), null); }catch(_g){} P.listo = true; return T; }); }); });
}
function psuGuardar(corrige){
  if(PSU.yendo) return; var act = PSU.P[PSU.i], L = corrige ? [act] : PSU.P.filter(function(P){ return !P.listo; }), v = {}, rep = ''; if(!L.length) return;
  L.forEach(function(P){ var k = P.tipo + P.anio; if(v[k]) rep = progNombre(P.tipo, P.anio); v[k] = 1; }); if(rep){ _psuMsg('Hay dos archivos marcados como «' + rep + '»: elige en «Es el…» cuál es cada uno, o toca «No subir este».', 'mal'); return; }
  var pide = L.filter(function(P){ return _psuYa(P) && P.que === 'cambia'; }), sigue = pide.length ? confirmar(pide.length === 1 ? '¿Poner este en lugar del que ya hay?' : '¿Reemplazar ' + pide.length + ' programas que ya hay?', pide.map(function(P){ return progNombre(P.tipo, P.anio); }).join(', ') + ': sus filas pasan a ser las de tu archivo. Lo ya registrado en la obra no se toca y se sigue contando.', { si:'Sí, reemplazar' }) : Promise.resolve(true);
  sigue.then(function(si){ if(!si) return; PSU.yendo = true; $('psu-ok').disabled = $('psu-cor').disabled = true; _psuMsg('Guardando…', 'gris'); var mal = null, n = 0;
    L.reduce(function(p, P){ return p.then(function(){ return P.tipo === 'insp' ? cargarInspProg().then(function(){ IPW.anio = P.anio; return ipwTraer(); }).catch(function(){}) : null; }).then(function(){ return _psuUno(P).then(function(){ n++; }, function(e){ P.err = true; mal = e; }); }); }, Promise.resolve()).then(function(){
      PSU.yendo = false; if(typeof VISTA.recargar === 'function') VISTA.recargar(true); if(!$('psu-ok')){ if(PSU.al) PSU.al(); return; } $('psu-ok').disabled = $('psu-cor').disabled = false;
      if(mal){ psuPinta(); _psuMsg('No se pudo guardar. ' + (mal === 'muy-grande' ? 'El archivo pesa más de 25 MB.' : porQueFallo(mal)), 'mal'); return; }
      if(corrige){ var t = act.tipo, y = act.anio; PSU.P = []; cerrarHoja(); progAbrir(t, y, { paso:'acts' }); return; }
      /* 28/12/2026 · el de inspecciones: falta decir con qué formato se hace cada una */
      var ins = L.filter(function(P){ return P.tipo === 'insp' && P.R.items.length; })[0]; if(ins){ var yi = ins.anio; PSU.P = []; cerrarHoja(); toast(n === 1 ? 'Guardado. Ahora elige con qué formato se hace cada inspección.' : 'Guardados. Ahora elige con qué formato se hace cada inspección.'); progAbrir('insp', yi, { paso:'fmt' }); return; }
      /* y el de capacitación: con qué tema se da cada una y cuándo cuenta */
      var cps = L.filter(function(P){ return P.tipo === 'cap' && P.R.items.length; })[0]; if(cps){ var yc = cps.anio; PSU.P = []; cerrarHoja(); toast(n === 1 ? 'Guardado. Ahora mira cómo se da cada capacitación.' : 'Guardados. Ahora mira cómo se da cada capacitación.'); progAbrir('cap', yc, { paso:'fmt' }); return; }
      var y2 = L[0].anio; PSU.P = []; cerrarHoja(); toast(n === 1 ? 'Listo: tu programa ya está en «Programas del año».' : 'Listo: tus ' + n + ' programas ya están en «Programas del año».'); if(PSU.al) PSU.al(); else if(VISTA.actual === 'programas' && PROGW.anio !== y2){ PROGW.anio = y2; PROGW.pinta(); }
    }); });
}
/* ── un programa guardado en su formato: verlo, bajarlo, publicarlo ── */
var _PSU_AB = {};
function psuBytes(u){ if(!_PSU_AB[u]){ _PSU_AB[u] = fetch(u, { credentials:'omit' }).then(function(r){ return r.ok ? r.arrayBuffer() : Promise.reject(r.status); }); _PSU_AB[u].catch(function(){ delete _PSU_AB[u]; }); } return _PSU_AB[u].then(function(b){ return b.slice(0); }); }
/* con el avance o como se subió, dentro de una caja; D = { d, H, progs } */
function psuPropio(caja, D, avance){ var A = D.d.arch, L = avance ? psuHechas(D.d, D.H, D.progs) : []; caja.className = ''; caja.innerHTML = '<div class="vacio" style="padding:40px 14px">Abriendo tu archivo…</div>'; if(caja.nextElementSibling && caja.nextElementSibling.classList.contains('psu-hs')) caja.nextElementSibling.remove(); return psuBytes(A.u).then(function(ab){ if(caja.isConnected) return psuVer(caja, ab, A.k, null, A, { capa:L }); }).catch(function(){ if(caja.isConnected){ caja.className = ''; caja.innerHTML = '<div class="vacio"><b>No se pudo abrir tu archivo aquí</b><a href="' + esc(A.u) + '" target="_blank" rel="noopener">Ábrelo en otra pestaña ↗</a></div>'; } }); }
function psuBaja(D, avance, bt){ var A = D.d.arch; if(bt) bt.disabled = true; return psuBytes(A.u).then(function(ab){ return avance ? psuConE(ab, A.k, A, psuHechas(D.d, D.H, D.progs)) : new Blob([ab]); }).then(function(b){ if(bt) bt.disabled = false; var v = DOCW.bajando; DOCW.bajando = true; try{ bajarBlob(b, avance ? A.n.replace(/(\.[a-z0-9]+)$/i, ' - avance ' + hoyISO().split('-').reverse().join('-') + '$1') : A.n); }finally{ DOCW.bajando = v; } }, function(){ if(bt) bt.disabled = false; toast('No se pudo bajar. Revisa tu conexión.'); }); }
