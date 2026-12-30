/* ═══════════════════════════════════════════════════════════════════════════
   OBRASST · PORTAL WEB · Hojas escaneadas en el editor de PDF (30/12/2026)
   Marcelo: «a veces hay PDF de imagen… hay que analizar la letra de cada imagen y poder editarlo, según su estilo, formato, tamaño, sin
   perder la exactitud… y poder mover firmas o duplicarlas… y si deja un hueco después de moverlo, ver la posibilidad de arreglarlo».
   Cómo se hace: pdf-foto-w.js separa la foto en renglones, líneas y firmas; el lector de letras (Tesseract, guardado aquí mismo en pdfocr/)
   dice qué texto es; aquí se halla con qué letra y tamaño está escrito y dónde empieza cada carácter. Con eso, cada renglón pasa a ser un
   objeto del editor como cualquier otro. Lo que no se cambia NO se vuelve a escribir: siguen siendo los puntos de la foto. Al cambiar una
   letra se usa esa misma letra tomada de otra parte de la hoja si la hay; si no, la letra más parecida. El hueco se rellena con su fondo.
   Todo pasa en el equipo de quien lo usa: la hoja no se manda a ningún lado.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(G){
  'use strict';
  var M = G.PDF_MOTOR, V = '?v=7', url = function(k, d){ return typeof G.pdfFotoUrl === 'function' ? G.pdfFotoUrl(k) : d; }, BASE = G.PDF_FOTO_BASE || 'pdfocr/', ID0 = 100000;
  var CP = {}; (function(){ var u = new Uint8Array(256), i, t, c; for(i = 0; i < 256; i++) u[i] = i; t = new TextDecoder('windows-1252').decode(u); for(i = 32; i < 256; i++){ c = t.charCodeAt(i); if(c > 31 && !(c > 126 && c < 160)) CP[t[i]] = i; } })();
  function guion(src, listo){ if(listo()) return Promise.resolve(); return new Promise(function(si, no){ var s = document.createElement('script'); s.src = src; s.onload = function(){ if(listo()) si(); else no(new Error('no cargó ' + src)); }; s.onerror = function(){ no(new Error('No se pudo traer el lector de letras. Revisa tu conexión.')); }; document.head.appendChild(s); }); }

  /* ══ LAS LETRAS QUE SE COMPARAN Y SE ESCRIBEN ══ k Calibri · m Cambria · a Arial · t Times · c Courier · n Arial Narrow · v Verdana */
  var NOM = { k: 'Calibri', m: 'Cambria', a: 'Arial', t: 'Times New Roman', c: 'Courier New', n: 'Arial Narrow', v: 'Verdana' }, STDG = { a: 'H', t: 'T', c: 'C' }, FF = null, pF = null;
  function letras(){
    if(pF) return pF;
    pF = guion(url('l', BASE + 'letras.js'), function(){ return !!G.PDF_LETRAS; }).then(function(){
      var F2 = {}, L = []; Object.keys(G.PDF_LETRAS).forEach(function(k){
        var b = atob(G.PDF_LETRAS[k]), u = new Uint8Array(b.length), n = +k[1]; for(var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); F2[k] = ttf(u);
        [new FontFace('ob' + k, u.buffer.slice(0)), new FontFace('ob' + k[0], u.buffer.slice(0), { weight: n & 1 ? '700' : '400', style: n & 2 ? 'italic' : 'normal' })].forEach(function(f){ L.push(f.load().then(function(x){ document.fonts.add(x); })); });
      });
      return Promise.all(L).then(function(){ FF = F2; });
    }); pF.catch(function(){ pF = null; }); return pF;
  }
  /* las medidas de cada carácter, leídas de la letra misma */
  function ttf(u){
    var d = new DataView(u.buffer, u.byteOffset, u.length), T = {}, n = d.getUint16(4), i; for(i = 0; i < n; i++){ var p = 12 + i * 16; T[String.fromCharCode(u[p], u[p+1], u[p+2], u[p+3])] = d.getUint32(p + 8); }
    var em = d.getUint16(T.head + 18), loc = d.getInt16(T.head + 50), nh = d.getUint16(T.hhea + 34), cm = T.cmap, ns = d.getUint16(cm + 2), st = 0; for(i = 0; i < ns; i++){ var o = cm + d.getUint32(cm + 4 + i * 8 + 4); if(d.getUint16(o) === 4) st = o; }
    var sc = d.getUint16(st + 6) / 2, gid = function(c){ for(var s = 0; s < sc; s++){ if(d.getUint16(st + 14 + s * 2) < c) continue; var a = d.getUint16(st + 16 + sc * 2 + s * 2); if(a > c) return 0; var de = d.getInt16(st + 16 + sc * 4 + s * 2), rp = st + 16 + sc * 6 + s * 2, r = d.getUint16(rp); if(!r) return (c + de) & 65535; var g = d.getUint16(rp + r + (c - a) * 2); return g ? (g + de) & 65535 : 0; } return 0; };
    var m = {}, W = []; Object.keys(CP).forEach(function(ch){ var g = gid(ch.charCodeAt(0)); if(!g && ch !== ' ') return; var w = d.getUint16(T.hmtx + Math.min(g, nh - 1) * 4) / em, a = loc ? d.getUint32(T.loca + g * 4) : d.getUint16(T.loca + g * 2) * 2, b = loc ? d.getUint32(T.loca + g * 4 + 4) : d.getUint16(T.loca + g * 2 + 2) * 2, r = { w: w, x0: 0, y0: 0, x1: 0, y1: 0, v: b <= a }; if(!r.v){ var q = T.glyf + a; r.x0 = d.getInt16(q + 2) / em; r.y0 = d.getInt16(q + 4) / em; r.x1 = d.getInt16(q + 6) / em; r.y1 = d.getInt16(q + 8) / em; } m[ch] = r; W[CP[ch]] = w; });
    return { u: u, m: m, W: W, asc: d.getInt16(T.hhea + 4) / em, des: d.getInt16(T.hhea + 6) / em, bb: [0, 2, 4, 6].map(function(k){ return Math.round(d.getInt16(T.head + 36 + k) * 1000 / em); }), it: d.getInt32(T.post + 4) / 65536 };
  }
  function estilo(b, i){ return (b ? 1 : 0) + (i ? 2 : 0); }
  function glifo(k, ch){ var f = FF && FF[k]; if(!f) return null; if(ch === '\t') ch = ' '; var g = f.m[ch]; if(!g) return null; return { f: 'ttf:' + k, c: String.fromCharCode(CP[ch]), w: g.w }; }
  /* la letra, metida en el PDF (letra simple TrueType, con sus medidas) */
  function enDoc(doc, k){
    var c = doc.context, f = FF[k], w = [], i; for(i = 32; i < 256; i++) w.push(Math.round((f.W[i] || 0) * 1000)); var nm = 'OBRAAA+Obrasst' + k[0].toUpperCase() + ['', '-Bold', '-Italic', '-BoldItalic'][+k[1]];
    var ff = c.register(c.flateStream(f.u, { Length1: f.u.length })), fd = c.register(c.obj({ Type: 'FontDescriptor', FontName: nm, Flags: 32 + (k[0] === 'c' ? 1 : 0) + (+k[1] & 2 ? 64 : 0), FontBBox: f.bb, ItalicAngle: Math.round(f.it), Ascent: Math.round(f.asc * 1000), Descent: Math.round(f.des * 1000), CapHeight: 700, StemV: +k[1] & 1 ? 140 : 80, FontFile2: ff }));
    return { ref: c.register(c.obj({ Type: 'Font', Subtype: 'TrueType', BaseFont: nm, FirstChar: 32, LastChar: 255, Widths: w, FontDescriptor: fd, Encoding: 'WinAnsiEncoding' })) };
  }

  /* ══ EL QUE TRABAJA LOS PUNTOS (aparte, para no trabar la pantalla) ══ */
  var wk = null, nn = 0, esp = {};
  function obrero(m, T){
    if(!wk){ wk = new Worker(url('w', 'pdf-foto-w.js')); wk.onmessage = function(ev){ var e = esp[ev.data.n]; delete esp[ev.data.n]; if(!e) return; if(ev.data.e) e[1](new Error(ev.data.e)); else e[0](ev.data.r); }; wk.onerror = function(ev){ var E = esp; esp = {}; wk = null; for(var k in E) E[k][1](new Error('No se pudo analizar la hoja' + (ev && ev.message ? ': ' + ev.message : ''))); }; }
    return new Promise(function(si, no){ m.n = ++nn; esp[m.n] = [si, no]; wk.postMessage(m, T || []); });
  }
  /* ══ EL LECTOR DE LETRAS ══ */
  var pT = null;
  function lector(){
    if(pT) return pT;
    pT = guion(BASE + 'tesseract.min.js' + V, function(){ return !!G.Tesseract; }).then(function(){ var u = function(f){ return new URL(BASE + f, document.baseURI).href; };
      return G.Tesseract.createWorker('spa', 1, { workerPath: u('worker.min.js'), corePath: u('tesseract-core-simd-lstm.wasm.js'), langPath: u('').replace(/\/$/, ''), workerBlobURL: false, gzip: true, cacheMethod: 'none', errorHandler: function(){} }); });
    pT.catch(function(){ pT = null; }); return pT;
  }

  /* ══ LA HOJA COMO IMAGEN ══ (C.pag: quién la entrega; se vuelve a pedir si hizo falta soltarla) */
  function imagen(C){
    return C.pag().then(function(page){
      if(C.rot == null) C.rot = (page.rotate + (C.rot0 || 0)) % 360; var v1 = page.getViewport({ scale: 1, rotation: C.rot });
      if(!C.esc){ var tope = G.innerWidth <= 760 || (navigator.deviceMemory && navigator.deviceMemory <= 3) ? 9e6 : 18e6; C.esc = Math.min(306 / 72, Math.sqrt(tope / (v1.width * v1.height))); }
      var vp = page.getViewport({ scale: C.esc, rotation: C.rot }), W = Math.round(vp.width), H = Math.round(vp.height), cv = document.createElement('canvas'), g = -(C.gira || 0) * Math.PI / 180, c = Math.cos(g), s = Math.sin(g), tr = [c, s, -s, c, W/2 - c*W/2 + s*H/2, H/2 - s*W/2 - c*H/2]; cv.width = W; cv.height = H; var x = cv.getContext('2d', { willReadFrequently: true });
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
      return page.render({ canvasContext: x, viewport: vp, transform: C.gira ? tr : null, annotationMode: 0 }).promise.then(function(){ var D = x.getImageData(0, 0, W, H); cv.width = cv.height = 1; C.W = W; C.H = H; C.P = M.inv(M.mul(vp.transform, C.gira ? tr : M.ID)); C.u = C.esc * 72 / 300; return D; });
    });
  }
  var vivas = [];   /* solo dos hojas quedan enteras en la memoria */
  function sube(C, mide){
    return imagen(C).then(function(D){ return obrero({ k: 'hoja', id: C.id, W: C.W, H: C.H, u: C.u, px: D.data.buffer, mide: !!mide }, [D.data.buffer]); }).then(function(r){
      if(r.torcida){ C.gira = r.torcida; return sube(C, false); }
      vivas = vivas.filter(function(x){ return x !== C.id; }); vivas.push(C.id); while(vivas.length > 2) obrero({ k: 'suelta', id: vivas.shift() }); return r; });
  }
  function pide(C, m){ m.id = C.id; return obrero(m).then(function(r){ if(!r || !r.falta) return r; if(!C.sub){ C.sub = sube(C, false).then(function(){ return (C.rep || []).reduce(function(s, q){ return s.then(function(){ return obrero({ k: 'reparte', id: C.id, q: q }); }); }, Promise.resolve()); }).then(function(){ return Promise.all((C.mol || []).map(function(q){ return obrero({ k: 'molde', id: C.id, q: q }); })); }).then(function(){ return obrero({ k: 'dibujos', id: C.id, ac: C.ac0 }); }); C.sub.catch(function(){}).then(function(){ C.sub = null; }); } return C.sub.then(function(){ return obrero(m); }); }); }

  /* ══ LEER UNA HOJA ══ */
  var idC = 0;
  function respira(){ return new Promise(function(r){ setTimeout(r, 0); }); }
  function lee(pag, op){
    var C = { id: 'h' + (++idC), pag: pag, rot0: op.rot || 0, objs: [], porId: {}, pz: {}, pa: {}, bco: {}, bk: {} }, di = op.dice || function(){}, pr = [letras(), lector()], B, L0; pr.forEach(function(p){ p.catch(function(){}); });
    di(.02, 'Preparando la hoja');
    return sube(C, true).then(function(r){
      C.R = r.R; C.reglas = r.reglas.map(function(q){ return M.caja([M.pto(C.P, q.x0, q.y0), M.pto(C.P, q.x1 + 1, q.y1 + 1)]); }); di(.2, 'Buscando los renglones'); B = r.R.filter(function(x){ return !x.guion; });
      /* cada renglón, derecho y a un tamaño parejo: así se lee mejor lo chico */
      return obrero({ k: 'gris', id: C.id, L: B.map(function(x){ x.e = Math.max(.25, Math.min(4, 22 / Math.max(6, x.a))); return { id: x.id, e: x.e, g: x.ver ? 2 : 0 }; }) });
    }).then(function(L){ L0 = L; return Promise.all(pr); }).then(function(p){ return leeTodo(p[1], B, L0, di, .24, .8); }).then(function(){
      /* los de lado también se prueban al revés (de arriba abajo) */
      var V2 = B.filter(function(x){ return x.ver && x.cf < 78; }); if(!V2.length) return;
      return obrero({ k: 'gris', id: C.id, L: V2.map(function(x){ return { id: x.id, e: x.e, g: 1 }; }) }).then(function(L){ var ant = V2.map(function(x){ return { tx: x.tx, cf: x.cf, pl: x.pl }; }); return pT.then(function(t){ return leeTodo(t, V2, L, function(){}, 0, 1); }).then(function(){ var may = 0; B.forEach(function(x){ if(!x.ver) return; var k = V2.indexOf(x); if(k < 0) may++; else may += x.cf > ant[k].cf ? -1 : 1; }); V2.forEach(function(x, i){ if(x.cf > ant[i].cf + (may > 0 ? 22 : 2)) x.g = 1; else { x.tx = ant[i].tx; x.cf = ant[i].cf; x.pl = ant[i].pl; } }); }); });
    }).then(function(){
      di(.82, 'Reconociendo la letra'); C.R.forEach(function(x){ if(x.guion || /^[-–—]$/.test(x.tx)){ x.guion = true; x.tx = '-'; x.cf = 90; x.pl = []; } if(x.ver) x.g = x.g || 2; });
      C.ok = C.R.filter(vale); return obrero({ k: 'gris', id: C.id, L: C.ok.map(function(x){ return { id: x.id, e: 1, g: x.g || 0 }; }) });
    }).then(function(L){ C.ok.forEach(function(x, i){ x.gr = L[i]; }); return hallaLetra(C, di); }).then(function(){
      /* lo que no se parece a ninguna letra es un dibujo o parte de una firma */
      C.ok = C.ok.filter(function(x){ return x.guion || x.f.s > (x.cf < 45 && x.t.length < 40 ? .5 : (x.t.length < 4 ? .42 : (x.t.length < 8 ? .3 : .12))); }); C.ac0 = C.ok.map(function(x){ return x.id; }); return rescata(C).catch(function(e){ if(G.console) console.warn('pdf-foto', e); }); }).then(function(){ C.ac0 = C.ok.map(function(x){ return x.id; }); return obrero({ k: 'dibujos', id: C.id, ac: C.ac0 });
    }).then(function(D){ C.ok = C.ok.filter(function(x){ return D.abs.indexOf(x.id) < 0; }); C.D = D.d; arma(C); di(1, ''); return C; });
  }
  function vale(x){ var t = (x.tx || '').trim(), bu, bn; if(!t) return false; bu = (t.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]/g) || []).length; bn = (t.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ().,:;*\/%°#+–-]/g) || []).length; if(!bu) return x.guion || (/^[-–—•·*°%().:/]+$/.test(t) && x.cf > 60 && t.length < 4); if(bn < t.length * .82) return false; if(x.c === 2) return x.cf >= 72 && t.length > 2 && bu > t.length * .6; if(t.length < 3) return x.cf >= 45 || (/^[0-9A-ZÁÉÍÓÚÑ]{1,2}$/.test(t) && x.cf >= 25); return x.cf >= 45 || bu > 1; }
  function lamina(L, w, h){ var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var x = cv.getContext('2d'), I = x.createImageData(w, h), D = I.data; D.fill(255); L.forEach(function(o){ var g = o.g; for(var y = 0; y < g.h; y++) for(var z = 0; z < g.w; z++){ var v = g.g[y * g.w + z]; if(!v) continue; var k = ((y + o.y) * w + z + 24) * 4; D[k] = D[k+1] = D[k+2] = 255 - v * 255; } }); x.putImageData(I, 0, 0); return cv; }
  function renglonesDe(d){ var o = []; (d.blocks || []).forEach(function(b){ (b.paragraphs || []).forEach(function(p){ (p.lines || []).forEach(function(l){ o.push(l); }); }); }); return o; }
  function palabras(l, pl){ l.words.forEach(function(w){ var t = w.text.trim(); if(t) pl.push({ t: t, c: w.confidence, x0: w.bbox.x0 - 24, x1: w.bbox.x1 - 24 }); }); }
  function cuenta(x){ x.pl.sort(function(a, b){ return a.x0 - b.x0; }); x.tx = x.pl.map(function(w){ return w.t; }).join(' '); var n = 0, s = 0; x.pl.forEach(function(w){ n += w.t.length; s += w.c * w.t.length; }); x.cf = n ? s / n : 0; return x; }
  /* muchos renglones en una sola imagen, uno debajo de otro: se leen juntos y cada uno vuelve a su sitio */
  function leeTodo(tw, B, L, di, p0, p1){
    var gr = [], act = null, n = 0; B.forEach(function(x, i){ var g = L[i]; x.tx = ''; x.cf = 0; x.pl = []; if(!act || act.h + g.h + 34 > 1500 || act.l.length >= 26){ act = { h: 20, w: 0, l: [] }; gr.push(act); } act.l.push({ x: x, g: g, y: act.h }); act.h += g.h + 34; act.w = Math.max(act.w, g.w); });
    var s = tw.setParameters({ tessedit_pageseg_mode: '6', user_defined_dpi: '300' });
    gr.forEach(function(G1){ s = s.then(function(){ return tw.recognize(lamina(G1.l, G1.w + 48, G1.h), {}, { blocks: true, text: false }); }).then(function(r){
      renglonesDe(r.data).forEach(function(l){ var cy = (l.bbox.y0 + l.bbox.y1) / 2, o = null; G1.l.forEach(function(q){ if(cy >= q.y - 14 && cy <= q.y + q.g.h + 14 && (!o || Math.abs(cy - q.y - q.g.h / 2) < Math.abs(cy - o.y - o.g.h / 2))) o = q; }); if(o) palabras(l, o.x.pl); });
      G1.l.forEach(function(o){ cuenta(o.x); }); n += G1.l.length; di(p0 + (p1 - p0) * .9 * n / B.length, 'Leyendo las letras'); }); });
    /* lo que salió dudoso se lee de nuevo, solo */
    return s.then(function(){ var mal = []; gr.forEach(function(G1){ G1.l.forEach(function(o){ if(o.x.cf < 70 && o.g.w > 8) mal.push(o); }); }); mal = mal.slice(0, 60); if(!mal.length) return; var q = tw.setParameters({ tessedit_pageseg_mode: '7' });
      mal.forEach(function(o, k){ q = q.then(function(){ return tw.recognize(lamina([{ g: o.g, y: 20 }], o.g.w + 48, o.g.h + 40), {}, { blocks: true, text: false }); }).then(function(r){ var a = { pl: [] }; renglonesDe(r.data).forEach(function(l){ palabras(l, a.pl); }); cuenta(a); if(a.cf > o.x.cf){ o.x.pl = a.pl; o.x.tx = a.tx; o.x.cf = a.cf; } di(p0 + (p1 - p0) * (.9 + .1 * (k + 1) / mal.length), 'Leyendo las letras'); }); }); return q; });
  }

  /* ══ QUÉ LETRA ES, DE QUÉ TAMAÑO Y DÓNDE ESTÁ CADA CARÁCTER ══ */
  function normaT(t){ return t.replace(/[’‘´`]/g, "'").replace(/[“”„]/g, '"').replace(/—/g, '–').split('').map(function(c){ return CP[c] ? c : c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }).filter(function(c){ return CP[c]; }).join(''); }
  function medida(k, t){ var f = FF[k], x = 0, a = 1e9, b = -1e9, y0 = 1e9, y1 = -1e9, p = []; for(var i = 0; i < t.length; i++){ var g = f.m[t[i]] || f.m['?']; p.push(x); if(!g.v){ a = Math.min(a, x + g.x0); b = Math.max(b, x + g.x1); y0 = Math.min(y0, g.y0); y1 = Math.max(y1, g.y1); } x += g.w; } return { p: p, a: a, b: b, y0: y0, y1: y1, w: x }; }
  function tinta(gr){ if(gr.tb) return gr.tb; var x0 = gr.w, x1 = -1, y0 = gr.h, y1 = -1; for(var y = 0; y < gr.h; y++) for(var x = 0; x < gr.w; x++) if(gr.g[y * gr.w + x] > .3){ if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; } return gr.tb = { x0: x0, x1: x1 + 1, y0: y0, y1: y1 + 1 }; }
  var lz = null;
  function dibuja(k, t, w, h, sx, sy, x, y){ lz = lz || document.createElement('canvas'); if(lz.width < w || lz.height < h){ lz.width = Math.max(lz.width, w); lz.height = Math.max(lz.height, h); } var c = lz.getContext('2d', { willReadFrequently: true }), i; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#000'; c.font = '100px ob' + k; if('fontKerning' in c) c.fontKerning = 'none'; c.setTransform(sx / 100, 0, 0, sy / 100, x, y); c.fillText(t, 0, 0); var D = c.getImageData(0, 0, w, h).data, o = new Float32Array(w * h); for(i = 0; i < o.length; i++) o[i] = 1 - D[i * 4] / 255; return o; }
  function pareci(a, b, n){ var i, sa = 0, sb = 0; for(i = 0; i < n; i++){ sa += a[i]; sb += b[i]; } var ma = sa / n, mb = sb / n, p = 0, q = 0, r = 0; for(i = 0; i < n; i++){ var u = a[i] - ma, v = b[i] - mb; p += u * v; q += u * u; r += v * v; } return { c: q && r ? p / Math.sqrt(q * r) : 0, d: sa && sb ? sa / sb : 1 }; }
  /* qué tan bien calza el renglón con una letra: el largo y el alto tienen que dar el mismo tamaño, y el dibujo tiene que caer encima */
  function prueba(x, k){
    var gr = x.gr, tb = tinta(gr), t = x.t, m = medida(k, t); if(!(m.b > m.a) || tb.x1 <= tb.x0) return null; var iw = Math.max(1, tb.x1 - tb.x0 - .4), ih = Math.max(1, tb.y1 - tb.y0 - .4), sx = iw / (m.b - m.a), sy = ih / (m.y1 - m.y0); if(t.length < 3) sx = Math.max(sy * .9, Math.min(sy * 1.1, sx));
    var X = tb.x0 + .2 - m.a * sx, Y = tb.y0 + .2 + m.y1 * sy, p = pareci(gr.g, dibuja(k, t, gr.w, gr.h, sx, sy, X, Y), gr.w * gr.h);
    return { k: k, sx: sx, sy: sy, X: X, Y: Y, m: m, c: p.c, d: p.d, s: p.c - Math.min(.35, .35 * Math.abs(Math.log(sx / sy))) - .16 * Math.min(1, Math.abs(Math.log(p.d / 1.05))) };
  }
  function hallaLetra(C, di){
    var ok, T = Object.keys(FF); C.ok.forEach(function(x){ x.t = normaT(x.tx).replace(/\s+/g, ' ').trim(); }); C.ok = ok = C.ok.filter(function(x){ return x.t && tinta(x.gr).x1 > tinta(x.gr).x0; });
    /* primero, con los renglones más largos y claros: qué letra manda en la hoja */
    var L = ok.filter(function(x){ return x.t.length >= 8 && x.cf > 75; }).sort(function(a, b){ return Math.min(60, b.t.length) * b.cf - Math.min(60, a.t.length) * a.cf; }).slice(0, 26), v = {}, s = Promise.resolve(); if(!L.length) L = ok.slice(0, 10);
    L.forEach(function(x, i){ s = s.then(function(){ var mj = {}; T.forEach(function(k){ if(+k[1] > 1) return; var r = prueba(x, k); if(r) mj[k[0]] = Math.max(mj[k[0]] == null ? -1 : mj[k[0]], r.s); }); for(var k in mj) v[k] = (v[k] || 0) + mj[k] * Math.min(40, x.t.length); if(i % 4 === 3){ di(.82 + .08 * i / L.length, 'Reconociendo la letra'); return respira(); } }); });
    return s.then(function(){
      var or = Object.keys(v).sort(function(a, b){ return v[b] - v[a]; }); if(!or.length) or = ['a', 't', 'k']; C.fam = or[0]; C.votos = v; var ta = L.map(function(x){ return prueba(x, or[0] + '0'); }).filter(Boolean).map(function(r){ return r.sx; }).sort(function(a, b){ return a - b; }); C.tamT = ta[ta.length >> 1];
      var q = Promise.resolve(); ok.forEach(function(x, i){ q = q.then(function(){
        /* «co» o «CO»: con estas letras solo el alto lo dice */
        if(/^[^a-zñáéíóú]*[cosvwxz]+[^a-zñáéíóú]*$/i.test(x.t) && !/\d/.test(x.t)){ var t1 = x.t, tM = t1.toUpperCase(), tm = t1.toLowerCase(), rM, rm; x.t = tM; rM = prueba(x, or[0] + '0'); x.t = tm; rm = prueba(x, or[0] + '0'); x.t = t1; if(rM && rm){ if(/^[a-z]+$/i.test(t1)){ if(C.tamT) x.t = Math.abs(Math.log(rM.sy / C.tamT)) < Math.abs(Math.log(rm.sy / C.tamT)) ? tM : tm; } else x.t = rM.s > rm.s ? tM : tm; } }
        x.pr = {}; (x.t.length < 4 ? [or[0]] : or.slice(0, 3)).forEach(function(f){ [0, 1, 2, 3].forEach(function(e){ if(e > 1 && x.t.length < 5) return; var r = prueba(x, f + e); if(r) x.pr[f + e] = r; }); }); if(i % 12 === 11){ di(.9 + .08 * i / ok.length, 'Reconociendo la letra'); return respira(); } }); });
      return q;
    }).then(function(){
      /* tamaños: en un renglón largo el ancho dice el tamaño con mucha más precisión que el alto; los cortos toman el tamaño de los largos */
      var F0 = C.fam, u = [], junto = function(){ u = []; var g = []; ok.forEach(function(x){ var f = x.f, r; if(x.guion || !f || f.k[0] !== F0) return; r = f.sx / f.sy; if(x.t.length < 6 || r < .84 || r > 1.16 || f.c < .4) return; g.push({ s: f.sx, x: x, p: x.t.length }); }); g.sort(function(a, b){ return a.s - b.s; }); g.forEach(function(a){ var z = u[u.length-1]; if(z && a.s / z.s < 1.022){ z.sp += a.s * a.p; z.p += a.p; z.s = z.sp / z.p; z.l.push(a.x); } else u.push({ s: a.s, sp: a.s * a.p, p: a.p, l: [a.x] }); }); },
        lejos = function(s){ var m = .12; u.forEach(function(q){ if(q.p > 60) m = Math.min(m, Math.abs(Math.log(s / q.s))); }); return m; },
        /* negrita o no: cuánta tinta tiene, y si con esa letra el renglón da uno de los tamaños de la hoja */
        elige = function(con){ ok.forEach(function(x){ if(x.guion) return; var P = x.pr, c = function(r){ return Math.abs(Math.log(r.d)) * .5 + (con && x.t.length > 7 ? lejos(r.sx) * 6 : 0) - r.c * .3 + (x.t.length < 4 && r.k[1] === '1' ? .07 : 0); }, a = P[F0 + '0'], b = P[F0 + '1'], i0 = P[F0 + '2'], i1 = P[F0 + '3'], m = a && b ? (c(b) < c(a) ? b : a) : a || b; if(!m){ x.f = null; return; } [i0, i1].forEach(function(r){ if(r && r.c > Math.max(a ? a.c : 0, b ? b.c : 0) + .06 && (m === a || m === b || c(r) < c(m))) m = r; });
          var o = null; for(var k in P) if(k[0] !== F0 && (!o || P[k].s > o.s)) o = P[k]; if(o && o.c > .55 && (x.t.length > 13 || apoyo[o.k[0]] > 1) && o.s > m.s + (x.t.length > 24 || apoyo[o.k[0]] > 1 ? .09 : .17) && !(con && lejos(m.sx) < .015 && o.c < m.c + .2)) m = o; x.f = m; }); };
      var apoyo = {}; ok.forEach(function(x){ if(x.guion || x.t.length < 14) return; var a = null, o = null; for(var k in x.pr) if(k[0] === F0){ if(!a || x.pr[k].s > a.s) a = x.pr[k]; } else if(!o || x.pr[k].s > o.s) o = x.pr[k]; if(a && o && o.c > .6 && o.s > a.s + .12) apoyo[o.k[0]] = (apoyo[o.k[0]] || 0) + 1; }); C.apoyo = apoyo;
      elige(false); junto(); elige(true); junto();
      ok.forEach(function(x){ if(!x.f) x.f = { k: F0 + '0', sx: x.a, sy: x.a, X: 0, Y: x.gr.h, m: medida(F0 + '0', x.t), s: 0, c: 0 }; });
      C.tams = u.map(function(z){ return [z.s, z.p]; });
      ok.forEach(function(x){ if(x.guion) return; if(x.pr) x.pr = null; var f = x.f, z = null, cy = (f.m.y1 + f.m.y0) / 2, cx = (f.m.a + f.m.b) / 2, n; u.forEach(function(q){ if(q.l.indexOf(x) > -1) z = q; }); if(!z){ var md = .13, base = x.t.length < 6 ? f.sy : (f.sx + f.sy) / 2; u.forEach(function(q){ var d = Math.abs(Math.log(q.s / base)) - Math.min(.03, q.p / 4000); if(d < md){ md = d; z = q; } }); } n = z ? z.s : (x.t.length < 6 ? f.sy : f.sx); f.Y += (n - f.sy) * cy; f.sy = n; if(x.t.length < 6 || Math.abs(f.sx / n - 1) > .16){ f.X += (f.sx - n) * cx; f.sx = n; } });
      ok.forEach(function(x){ if(!x.guion) return; var cy = (x.y0 + x.y1) / 2, mj = null, md = 1e9; ok.forEach(function(z){ if(z.guion || z.ver) return; var d = Math.abs((z.y0 + z.y1) / 2 - cy) * 3 + Math.abs((z.x0 + z.x1) / 2 - (x.x0 + x.x1) / 2) * .5; if(d < md){ md = d; mj = z; } }); var s = mj ? mj.f.sy : x.a, k = mj ? mj.f.k : C.fam + '0', m = medida(k, '-'), tb = tinta(x.gr); x.f = { k: k, sx: s, sy: s, m: m, X: (tb.x0 + tb.x1) / 2 - (m.a + m.b) / 2 * s, Y: (tb.y0 + tb.y1) / 2 + (m.y0 + m.y1) / 2 * s, s: 1 }; });
      ok.forEach(function(x){ guiones(x); parte(x); estilos(x, F0); });
      /* colores: los casi iguales son el mismo */
      var cs = []; ok.slice().sort(function(a, b){ return b.t.length - a.t.length; }).forEach(function(x){ var c = cs.filter(function(z){ return Math.abs(z[0]-x.col[0]) < 34 && Math.abs(z[1]-x.col[1]) < 34 && Math.abs(z[2]-x.col[2]) < 34; })[0]; if(!c) cs.push(c = x.col.slice()); x.hex = M.hexDe(c.map(function(z){ return z / 255; })); });
    });
  }
  var DUDA = ['*°', '"°', 'lI1|', '0O', '5S', '8B', '°º', 'gq'];
  /* dónde empieza y termina cada letra: la cuenta de la letra hallada, corregida con los espacios en blanco que se ven en la foto */
  function parte(x){
    var gr = x.gr, f = x.f, t = x.t, n = t.length, co = new Float32Array(gr.w), i, y, j; for(y = 0; y < gr.h; y++) for(i = 0; i < gr.w; i++) co[i] += gr.g[y * gr.w + i];
    var F = FF[f.k], tb = tinta(gr), s = f.sx, pos = f.m.p.map(function(p){ return f.X + p * s; }), pal = [], a = 0; for(i = 0; i <= n; i++) if(i === n || t[i] === ' '){ if(i > a) pal.push([a, i]); a = i + 1; }
    var caj = function(k){ var g = F.m[t[k]] || F.m['?']; return [pos[k] + g.x0 * s, pos[k] + g.x1 * s]; };
    /* los espacios entre palabras */
    var hue = [], h0 = -1; for(i = Math.floor(tb.x0); i <= tb.x1; i++){ var bl = i >= tb.x1 || co[i] < .25; if(bl && h0 < 0) h0 = i; if(!bl && h0 >= 0){ hue.push([h0, i]); h0 = -1; } }
    var ini = [tb.x0], fin = []; for(i = 1; i < pal.length; i++){ var e0 = caj(pal[i-1][1] - 1)[1], e1 = caj(pal[i][0])[0], cen = (e0 + e1) / 2, mj = null, md = 1e9; hue.forEach(function(h){ if(h[1] - h[0] < s * .09 || h[0] < ini[i-1]) return; var d = Math.abs((h[0] + h[1]) / 2 - cen) - (h[1] - h[0]) * .6; if(d < md){ md = d; mj = h; } }); if(mj && md < s * .7){ fin.push(mj[0]); ini.push(mj[1]); } else { fin.push(e0); ini.push(e1); } } fin.push(tb.x1);
    var cor = new Array(n + 1);
    pal.forEach(function(p, w){
      var c0 = caj(p[0])[0], c1 = caj(p[1] - 1)[1], k = c1 > c0 ? (fin[w] - ini[w]) / (c1 - c0) : 1, b0 = pos[p[0]]; if(!(k > .7 && k < 1.4)) k = 1; for(j = p[0]; j < p[1]; j++) pos[j] = ini[w] - (c0 - b0) * k + (pos[j] - b0) * k;
      cor[p[0]] = ini[w];
      for(j = p[0] + 1; j < p[1]; j++){ var A = caj(j - 1)[1], B = caj(j)[0], ce = (A + B) / 2, m1 = Math.max(1, s * .13), bj = ce, bv = 1e9; for(i = Math.max(Math.ceil(cor[j-1] + 1), Math.round(ce - m1)); i <= Math.min(gr.w - 1, Math.round(ce + m1)); i++){ var vv = co[i] + Math.abs(i + .5 - ce) / s * 1.5; if(vv < bv){ bv = vv; bj = i + .5; } } cor[j] = bj; }
    });
    x.pos = pos; x.lim = {}; pal.forEach(function(p, w){ for(j = p[0]; j < p[1]; j++) x.lim[j] = [cor[j], j + 1 < p[1] ? cor[j+1] : fin[w]]; });
    /* las que se confunden (° y *, l e I, 0 y O): gana la que más se parece a lo que se ve */
    if(!x.guion) for(j = 0; j < n; j++) DUDA.forEach(function(g){
      if(g.indexOf(t[j]) < 0 || (t[j] === '°' && g !== '°º')) return; if(/^(0O|5S|8B|gq)$/.test(g) && confia(x, j) > 80) return; var c = g.split(''), le = /[a-zñáéíóúA-ZÑÁÉÍÓÚ]/, nu = /[0-9]/, p = t[j-1] || ' ', q = t[j+1] || ' ', um = g === '*°' || g === '"°' ? .04 : .12;
      if(g === 'lI1|'){ if(le.test(p) || le.test(q)) c = ['l', 'I']; else if(nu.test(p) || nu.test(q) || q === '.') { c = ['1', t[j]]; um = -.1; } else um = t[j] === '1' ? .15 : .03; if(c.indexOf(t[j]) < 0) c.push(t[j]); if(t[j] === '1' && le.test(q) && p === ' ') um = .02; }
      var r = c.map(function(z){ return { c: z, v: pareceA(x, j, z, true) }; }).sort(function(a1, b1){ return b1.v - a1.v; }), ya = r.filter(function(z){ return z.c === t[j]; })[0]; if(um < 0){ r.sort(function(a1){ return a1.c === '1' ? -1 : 1; }); }
      if(r[0].c !== t[j] && r[0].v > ya.v + um){ (x.camb = x.camb || []).push(t[j] + r[0].c + (r[0].v - ya.v).toFixed(2)); t = x.t = t.slice(0, j) + r[0].c + t.slice(j + 1); } });
  }
  /* un guion entre dos números que el lector se saltó («012 2026»): se ve en la foto como un trazo corto a media altura */
  function guiones(x){
    var t = x.t, f = x.f, gr = x.gr; if(x.guion || !/[0-9A-Za-z] [0-9A-Za-z]/.test(t)) return; var F = FF[f.k], s = f.sx, cam = false;
    for(var k = 1; k < t.length - 1; k++){ if(t[k] !== ' ') continue; var A = F.m[t[k-1]], B = F.m[t[k+1]]; if(!A || !B) continue; var a = Math.max(0, Math.round(f.X + (f.m.p[k-1] + A.x1) * s - s * .12)), b = Math.min(gr.w, Math.round(f.X + (f.m.p[k+1] + B.x0) * s + s * .2)), y0 = Math.round(f.Y - f.sy * .42), y1 = Math.round(f.Y - f.sy * .13), i, y, run = 0, ini = -1, mj = 0, bl = 0;
      for(i = a; i <= b; i++){ var en = 0, fu = 0; if(i < b) for(y = 0; y < gr.h; y++){ var v = gr.g[y * gr.w + i]; if(v > .35){ if(y >= y0 && y <= y1) en++; else fu++; } } if(en && !fu){ if(ini < 0) ini = i; run = i - ini + 1; } else { if(ini >= 0 && bl && !fu && run > mj) mj = run; ini = -1; run = 0; bl = !en && !fu ? 1 : 0; } }
      if(mj > s * .16 && mj < s * .5){ t = t.slice(0, k) + '-' + t.slice(k + 1); cam = true; } }
    if(cam){ x.t = t; var r = prueba(x, f.k); if(r){ r.sy = f.sy; r.sx = f.sx; x.f = r; x.f.X = tinta(gr).x0 + .2 - r.m.a * r.sx; x.f.Y = f.Y; } }
  }
  /* una palabra en negrita o cursiva dentro de un renglón que no lo es */
  function estilos(x, F0){
    x.sub = null; if(x.guion || x.f.k[0] !== F0 || x.t.length < 5) return; var gr = x.gr, t = x.t, pal = [], a = 0, i, n = t.length; for(i = 0; i <= n; i++) if(i === n || t[i] === ' '){ if(i > a) pal.push({ a: a, z: i }); a = i + 1; } 
    var cur = +x.f.k[1], vot = [0, 0, 0, 0]; pal.forEach(function(p){ var x0 = Math.max(0, Math.floor(x.lim[p.a][0])), x1 = Math.min(gr.w, Math.ceil(x.lim[p.z-1][1])), w = x1 - x0, h = gr.h, A = new Float32Array(w * h), y, z, T = t.slice(p.a, p.z), mj = null; if(w < 3) { p.e = cur; return; } for(y = 0; y < h; y++) for(z = 0; z < w; z++) A[y * w + z] = gr.g[y * gr.w + x0 + z];
      [0, 1, 2, 3].forEach(function(e){ var m = medida(F0 + e, T); if(!(m.b > m.a)) return; var sx = (w - .4) / (m.b - m.a), q = pareci(A, dibuja(F0 + e, T, w, h, sx, x.f.sy, .2 - m.a * sx, x.f.Y), w * h), co = Math.abs(Math.log(q.d)) * .5 + Math.abs(Math.log(sx / x.f.sy)) * 1.2 - q.c * .5 + (e > 1 ? .05 : 0); p[e] = co; if(!mj || co < mj[0]) mj = [co, e]; }); p.e = mj ? mj[1] : cur; vot[p.e] += p.z - p.a; });
    var may = vot.indexOf(Math.max.apply(null, vot)); if(may !== cur){ var ve = 0, vn = 0; pal.forEach(function(p){ if(p[cur] == null || p[may] == null) return; ve += (p[cur] - p[may]) * (p.z - p.a); vn += p.z - p.a; }); if(!vn || ve / vn < .07) may = cur; }
    if(may !== cur){ var r = prueba(x, F0 + may); if(!r) return; r.sy = x.f.sy; if(Math.abs(r.sx / r.sy - 1) > .1) r.sx = r.sy; r.Y = x.f.Y; x.f = r; parte(x); }
    /* solo si es claro, y no por una palabrita suelta */
    if(pal.length < 3 || n < 14) return; var G = []; pal.forEach(function(p){ var e = p.e !== may && p[may] - p[p.e] > .1 ? p.e : may, u = G[G.length-1]; if(u && u.e === e){ u.z = p.z; u.d += p[may] - p[p.e]; } else G.push({ a: p.a, z: p.z, e: e, d: p[may] - p[p.e] }); }); G = G.map(function(g){ if(g.e !== may && g.z - g.a < 4 && g.d < .22) g.e = may; return g; }); var J = []; G.forEach(function(g){ var u = J[J.length-1]; if(u && u.e === g.e) u.z = g.z; else J.push(g); }); if(J.length > 1) x.sub = J;
  }
  function confia(x, j){ var k = 0; for(var i = 0; i < x.pl.length; i++){ k += normaT(x.pl[i].t).length + 1; if(j < k) return x.pl[i].c; } return 100; }
  function pareceA(x, j, ch, libre, kk){   /* 0…1: cuánto se parece la letra j de la foto al carácter ch */
    var gr = x.gr, f = x.f, L = x.lim[j]; if(!L) return 0; var a = Math.max(0, Math.floor(L[0])), b = Math.min(gr.w, Math.ceil(L[1])), w = b - a, k3 = kk || f.k, g = FF[k3].m[ch]; if(w < 2 || !g) return 0; var A = new Float32Array(w * gr.h), i, y, x0 = w, x1 = -1; for(y = 0; y < gr.h; y++) for(i = 0; i < w; i++){ var v = A[y * w + i] = gr.g[y * gr.w + a + i]; if(v > .3){ if(i < x0) x0 = i; if(i > x1) x1 = i; } } if(x1 < 0) return 0;
    var X = libre ? (x0 + x1 + 1) / 2 - (g.x0 + g.x1) / 2 * f.sx : x.pos[j] - a; return pareci(A, dibuja(k3, ch, w, gr.h, f.sx, f.sy, X, f.Y), w * gr.h).c;
  }

  /* ══ LETRAS DEBAJO DE UNA FIRMA NEGRA ══ La franja se lee otra vez con todo; si lo leído calza con la letra y el tamaño de los pedazos que sí se
     ven, se sabe dónde va cada carácter y esos puntos vuelven al texto. Lo demás es la firma. */
  function rescata(C){
    C.rep = []; C.mol = []; var L = C.ok.filter(function(x){ return !x.ver && !x.guion && x.c === 1 && x.t.length > 1 && x.f.s > .4; }); if(!L.length) return Promise.resolve();
    var fr = L.map(function(x){ var y = x.gr.y0 + x.f.Y, em = x.f.sy; return { id: x.id, x0: x.x0, x1: x.x1, y0: Math.round(y - em * .82), y1: Math.round(y + em * .26), em: em, y: y, x: x }; });
    return obrero({ k: 'cruces', id: C.id, ac: C.ac0, L: fr.map(function(q){ return { id: q.id, x0: q.x0, x1: q.x1, y0: q.y0, y1: q.y1, em: q.em }; }) }).then(function(R){
      var g = []; R.forEach(function(r){ var q = fr.filter(function(z){ return z.id === r.id; })[0], u = g.filter(function(z){ return Math.abs(z.y - q.y) < q.em * .18 && Math.abs(z.em / q.em - 1) < .08 && r.x0 <= z.x1 + q.em && r.x1 >= z.x0 - q.em; })[0]; if(u){ u.x0 = Math.min(u.x0, r.x0); u.x1 = Math.max(u.x1, r.x1); u.l.push(q); } else g.push({ y: q.y, em: q.em, x0: r.x0, x1: r.x1, y0: q.y0, y1: q.y1, l: [q] }); });
      /* los pedazos del mismo renglón que caen dentro de la franja */
      g.forEach(function(u){ fr.forEach(function(q){ if(u.l.indexOf(q) < 0 && Math.abs(u.y - q.y) < q.em * .18 && q.x1 > u.x0 && q.x0 < u.x1) u.l.push(q); }); u.l.sort(function(a, b){ return a.x0 - b.x0; }); }); g = g.slice(0, 14); var s = pT.then(function(t){ return t.setParameters({ tessedit_pageseg_mode: '7' }); });
      g.forEach(function(u){ s = s.then(function(){ return uno(C, u, true); }).then(function(si){ return si || uno(C, u, false); }); }); return s;
    });
  }
  function uno(C, u, borra){
    var mm = Math.round(u.em * .3), libre = {}, todo = null, q = { x0: u.x0 - mm, x1: u.x1 + mm, y0: u.y0, y1: u.y1, ids: u.l.map(function(z){ return z.id; }), libre: libre, em: u.em }; C.R.forEach(function(r){ if(C.ac0.indexOf(r.id) < 0) libre[r.id] = 1; });
    return obrero({ k: 'banda', id: C.id, q: q }).then(function(b0){ todo = b0; if(!borra) return b0; q.borra = true; return obrero({ k: 'banda', id: C.id, q: q }); }).then(function(b){
      var e = Math.max(.25, Math.min(4, 46 / u.em)), nw = Math.round(b.w * e), nh = Math.round(b.h * e), G2 = new Float32Array(nw * nh); for(var y = 0; y < nh; y++) for(var x = 0; x < nw; x++) G2[y * nw + x] = b.g[Math.min(b.h - 1, (y / e) | 0) * b.w + Math.min(b.w - 1, (x / e) | 0)];
      return pT.then(function(t){ return t.recognize(lamina([{ g: { w: nw, h: nh, g: G2 }, y: 24 }], nw + 48, nh + 48), {}, { blocks: true, text: false }); }).then(function(r){
        b = todo; var a = { pl: [] }; renglonesDe(r.data).forEach(function(l){ palabras(l, a.pl); }); cuenta(a); var T = normaT(a.tx).replace(/\s+/g, ' ').trim(), prin = u.l.slice().sort(function(m, n){ return n.x.t.length - m.x.t.length; })[0].x, tot = u.l.reduce(function(m, z){ return m + z.x.t.replace(/ /g, '').length; }, 0); var nada = a.cf < 45 || T.replace(/ /g, '').length <= tot; if(nada && borra) return;
        if(nada){ /* no falta ninguna letra, pero la firma les pasa por encima: se guarda la forma de cada una para completarlas si la firma se mueve */ var k = new Uint8Array(b.w * b.h), buen = true; u.l.forEach(function(z){ var D = z.x, i0 = 0; for(var i = 0; i <= D.t.length; i++) if(i === D.t.length || D.t[i] === ' '){ if(i > i0){ var A = dibuja(D.f.k, D.t.slice(i0, i), b.w, b.h, D.f.sx, D.f.sy, D.gr.x0 + D.pos[i0] - q.x0, u.y - q.y0), n = 0, c = 0; for(var j = 0; j < A.length; j++) if(A[j] > .4){ k[j] = 1; if(A[j] > .55){ n++; if(b.g[j] > .22) c++; } } if(!n || c / n < .72) buen = false; } i0 = i + 1; } }); if(!buen) return; var Q = { x0: q.x0, y0: q.y0, w: b.w, h: b.h, m: k }; C.mol.push(Q); return obrero({ k: 'molde', id: C.id, q: Q }); }
        /* los pedazos que ya se leían tienen que estar, en orden */
        var de = 0, si = u.l.every(function(z){ var t = z.x.t, k = T.indexOf(t, de); if(k < 0 && t.length > 3){ k = T.indexOf(t.slice(0, -1), de); if(k < 0) k = T.indexOf(t.slice(1), de) - 1; } if(k < 0 && t.length < 3) return true; if(k < 0) return false; z.k = k; de = k + t.length; return true; }); if(!si) return; var ip = u.l.filter(function(z){ return z.x === prin; })[0].k; if(ip == null || ip < 0) return;
        var F = FF[prin.f.k], f = prin.f, s = f.sx, m = medida(f.k, T), X = prin.gr.x0 + f.X - m.p[ip] * s - q.x0, Y = u.y - q.y0, mal = 0, bien = 0, mask = new Uint8Array(b.w * b.h), ya = []; u.l.forEach(function(z){ if(z.k != null) for(var j = 0; j < z.x.t.length; j++) ya[z.k + j] = z.x.gr.x0 + z.x.pos[j] - q.x0; });
        /* palabra por palabra: se corre un poquito hasta que calce con lo que se ve */
        var a0 = 0; for(var i = 0; i <= T.length; i++) if(i === T.length || T[i] === ' '){ if(i > a0) pal(a0, i); a0 = i + 1; }
        function pal(p, z){ var fijo = null; for(var j = p; j < z; j++) if(ya[j] != null){ fijo = ya[j] - m.p[j] * s; break; } var base = fijo == null ? X : fijo, mj = null, ran = fijo == null ? .3 : .05; for(var dx = -ran; dx <= ran + 1e-9; dx += .05){ var D = dibuja(f.k, T.slice(p, z), b.w, b.h, s, f.sy, base + m.p[p] * s + dx * s, Y), n = 0, c = 0; for(j = 0; j < D.length; j++) if(D[j] > .55){ n++; if(b.g[j] > .22) c++; } if(n && (!mj || c / n > mj.v)) mj = { v: c / n, D: D, dx: dx }; } if(!mj) return; if(mj.v < .84){ mal += z - p; return; } bien += z - p; X = base + mj.dx * s; for(j = 0; j < mj.D.length; j++) if(mj.D[j] > .12) mask[j] = 1; }
        if(mal || !bien) return;
        return obrero({ k: 'reparte', id: C.id, q: { ids: q.ids, x0: q.x0, y0: q.y0, w: b.w, h: b.h, m: mask, em: u.em } }).then(function(R){ if(!R) return; C.rep.push({ ids: q.ids, x0: q.x0, y0: q.y0, w: b.w, h: b.h, m: mask, em: u.em });
          return obrero({ k: 'gris', id: C.id, L: [{ id: R.id, e: 1, g: 0 }] }).then(function(L){ var x = R; x.gr = L[0]; x.t = T; x.tx = T; x.cf = a.cf; x.pl = a.pl; x.g = 0; x.hex = prin.hex; x.f = { k: f.k, sx: s, sy: f.sy, s: f.s, c: f.c, m: m, X: X + q.x0 - x.gr.x0, Y: u.y - x.gr.y0 }; parte(x); x.cf = Math.min(x.cf, 80); C.R = C.R.filter(function(z){ return q.ids.indexOf(z.id) < 0; }).concat([x]); C.ok = C.ok.filter(function(z){ return q.ids.indexOf(z.id) < 0; }).concat([x]); C.ac0 = C.ok.map(function(z){ return z.id; }); return true; }); });
      });
    });
  }

  /* ══ DE RENGLONES Y DIBUJOS A OBJETOS DEL EDITOR ══ */
  function estado(ctm, hex){ var c = M.rgbDe(hex || '#000000'); return { ctm: ctm, fc: c.map(function(v){ return +v.toFixed(3); }).join(' ') + ' rg', fcs: '', frgb: c, sc: '0 G', scs: '', srgb: [0, 0, 0], lw: 0, J: 0, j: 0, M: 10, d: '[] 0', gsn: [], Tc: 0, Tw: 0, Tz: 100, TL: 0, Tfs: 1, Tr: 0, Ts: 0, clip: [-1e6, -1e6, 1e6, 1e6], clipR: true }; }
  function arma(C){
    C.ok.forEach(function(x){
      var f = x.f, gr = x.gr, s = f.sx, x0 = gr.x0, y0 = gr.y0, P = x.sub || [{ a: 0, z: x.t.length, e: +f.k[1] }];
      /* del renglón derecho a la foto: de costado (2: se lee de abajo hacia arriba; 1: de arriba hacia abajo) */
      var U = !x.ver ? [1, 0, 0, 1, x0, y0] : (x.g === 1 ? [0, 1, -1, 0, x0 + gr.h, y0] : [0, -1, 1, 0, x0, y0 + gr.w]);
      P.forEach(function(sb, np){
        var e = sb.e, F = FF[f.k[0] + e], o = { t: 'txt', es: { r: x.id }, id: ID0 + x.id * 20 + np, ops: [], col: x.hex, b: !!(e & 1), i: !!(e & 2), cf: x.cf, x: x, parte: P.length > 1 };
        o.U = U; o.R = M.mul(M.mul([s, 0, 0, -f.sy, 0, f.Y], U), C.P);
        var gl = [], j, u; for(j = sb.a; j < sb.z; j++){ var ch = x.t[j], L = x.lim[j]; if(!L){ u = gl[gl.length-1]; if(u && u.c != null) gl.push({ c: null, u: ' ', s: u.s + u.w, w: .2 }); continue; } var so = x.pos[j] / s, g = F.m[ch] || F.m['?']; u = gl[gl.length-1]; if(u) u.w = Math.max(.05, so - u.s); gl.push({ c: j, u: ch, s: so, w: g.w, a: L[0] / s, z: L[1] / s }); if(j + 1 < sb.z && x.t[j+1] === ' ') gl.push({ c: null, u: ' ', s: so + g.w, w: .2 }); }
        gl = gl.filter(function(z, k){ return !(z.c == null && k && gl[k-1].c == null); }); if(!gl.length) return; gl.forEach(function(z, k){ if(z.c == null) return; if(k === 0) z.a -= np ? .05 : .5; else if(gl[k-1].c == null) z.a -= .06; if(k === gl.length - 1) z.z += np < P.length - 1 ? .05 : .5; else if(gl[k+1].c == null) z.z += .06; });
        o.gl = gl; o.largo = gl[gl.length-1].s + gl[gl.length-1].w; o.tam = Math.hypot(o.R[2], o.R[3]); o.s0 = gl[0].s; o.s1 = o.largo; o.pg = {}; gl.forEach(function(z){ if(z.c != null) o.pg[z.c] = z; }); o.tx = gl.map(function(z){ return z.u; }).join('');
        o.f = { es: o, C: C, nm: 'es' + o.id, nom: NOM[f.k[0]], fam: NOM[f.k[0]], base: '', gen: f.k[0], b: o.b, i: o.i, u: {}, w: {}, dw: 0, rev: {}, visto: {}, asc: Math.min(.95, Math.max(.72, F.asc * .95)), des: Math.max(-.28, F.des), n1: true };
        o.st = estado(M.ID, x.hex); o.st.f = o.f; o.q = [M.pto(o.R, o.s0, o.f.des), M.pto(o.R, o.s1, o.f.des), M.pto(o.R, o.s1, o.f.asc), M.pto(o.R, o.s0, o.f.asc)]; o.cj = M.caja(o.q); pon(C, o);
        /* el banco: esa misma letra, para escribir con ella en otro renglón */
        if(x.cf > 86) gl.forEach(function(z){ if(z.c == null || !/[0-9A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(z.u)) return; var k = f.k[0] + e + x.hex + z.u; (C.bco[k] = C.bco[k] || []).push({ o: o, c: z.c, g: z }); });
      });
    });
    (C.D || []).forEach(function(d){ pon(C, dibujo(C, { d: d.id }, [d.x0, d.y0, d.x1, d.y1], ID0 + 50000 + d.id)); });
  }
  function dibujo(C, que, b, id){ var k = M.mul([b[2] - b[0] + 1, 0, 0, -(b[3] - b[1] + 1), b[0], b[3] + 1], C.P), o = { t: 'img', es: que, id: id, st: estado(k), caja: b }; o.st.lw = 1; o.q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(function(v){ return M.pto(k, v[0], v[1]); }); o.cj = M.caja(o.q); return o; }
  function pon(C, o){ C.objs.push(o); C.porId[o.id] = o; }
  /* la firma o el sello que se encierra a mano */
  function zona(C, z, todo){ return pide(C, { k: 'zona', z: z, todo: todo }).then(function(r){ if(!r) return null; C.nz = (C.nz || 0) + 1; var o = dibujo(C, { z: r.cj, todo: !!todo }, r.cj, ID0 + 80000 + C.nz); o.suelto = true; pon(C, o); return o; }); }

  /* esa misma letra en otra parte de la hoja: mismo tipo, mismo color, casi el mismo tamaño y que de verdad se le parezca */
  function delBanco(f, ch, b, i){
    var C = f.C, o = f.es, k = f.gen + estilo(b, i) + o.col + ch, L = C.bco[k]; if(!L) return null; var kk = k + Math.round(o.tam * 10) + (o.x.ver ? 'v' : ''); if(C.bk[kk] !== undefined) return C.bk[kk];
    var mj = null, mv = .8; L.filter(function(z){ return Math.abs(z.o.tam / o.tam - 1) < .05 && z.o.x.ver === o.x.ver; }).slice(0, 30).forEach(function(z){ var e = limpia(z.o.x, z.c); if(!e) return; var v = pareceA(z.o.x, z.c, ch, true, f.gen + estilo(b, i)); if(v > mv){ mv = v; mj = z; } });
    if(!mj) return C.bk[kk] = null; var x = mj.o.x, li = limpia(x, mj.c), s = x.f.sx, k2 = 'b' + mj.c; mj.o.pg[k2] = { c: k2, u: ch, s: mj.g.s, w: mj.g.w, a: (li[0] - 1.2) / s, z: (li[1] + 1.2) / s };
    return C.bk[kk] = { f: mj.o.f, c: k2, w: FF[f.gen + estilo(b, i)].m[ch].w };
  }
  /* ¿esa letra está suelta (sin tocar a las de al lado)? devuelve dónde empieza y termina su tinta */
  function limpia(x, j){ var L = x.lim[j], gr = x.gr; if(!L) return null; var a = Math.max(0, Math.floor(L[0])), b = Math.min(gr.w, Math.ceil(L[1])), c = [], i, y; for(i = a - 1; i <= b; i++){ var s = 0; if(i >= 0 && i < gr.w) for(y = 0; y < gr.h; y++) s += gr.g[y * gr.w + i]; c.push(s); } var i0 = 1, i1 = c.length - 2; while(i0 < i1 && c[i0] < .3) i0++; while(i1 > i0 && c[i1] < .3) i1--; if(c[i0 - 1] > .3 || c[i1 + 1] > .3 || i1 - i0 < 1) return null; for(i = i0 + 1; i < i1; i++) if(c[i] < .15) return null; return [a - 1 + i0, a + i1]; }

  /* ══ LOS PEDAZOS ══ (recorte sin fondo y parche), listos antes de escribir el PDF */
  function clav(q){ return q.r ? 'r' + q.r : (q.d ? 'd' + q.d : 'z' + q.z.join('_') + (q.todo ? 't' : '')); }
  function trozo(C, que){ var k = clav(que); return C.pz[k] ? Promise.resolve(C.pz[k]) : pide(C, { k: 'pieza', que: que }).then(function(r){ if(r) r.k = k; return C.pz[k] = r; }); }
  function tapa(C, que, tr){ var k = clav(que) + (tr ? '-' + tr.map(function(t){ return t.map(Math.round).join('a'); }).join('y') : ''); return C.pa[k] ? Promise.resolve(C.pa[k]) : pide(C, { k: 'parche', que: que, tramos: tr || null }).then(function(r){ if(r) r.k = 'p' + k; return C.pa[k] = r; }); }
  /* una imagen con transparencia, dentro del PDF */
  function enPdf(ctx, z, hex, rapido){ var n = z.w * z.h, a = new Uint8Array(n), c = new Uint8Array(n * 3), i, h = hex ? M.rgbDe(hex).map(function(v){ return Math.round(v * 255); }) : null; for(i = 0; i < n; i++){ a[i] = z.px[i*4+3]; for(var k = 0; k < 3; k++) c[i*3+k] = h ? h[k] : z.px[i*4+k]; } var f = function(b, d){ return ctx.register(rapido ? ctx.stream(b, d) : ctx.flateStream(b, d)); }, sm = f(a, { Type: 'XObject', Subtype: 'Image', Width: z.w, Height: z.h, ColorSpace: 'DeviceGray', BitsPerComponent: 8 }); return f(c, { Type: 'XObject', Subtype: 'Image', Width: z.w, Height: z.h, ColorSpace: 'DeviceRGB', BitsPerComponent: 8, SMask: sm }); }
  /* el recorte como imagen suelta (para llevarlo a otra hoja) */
  function lienzo(z){ var c = document.createElement('canvas'); c.width = z.w; c.height = z.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(z.px), z.w, z.h), 0, 0); return c; }

  G.PDF_FOTO = { lee: lee, letras: letras, listas: function(){ return !!FF; }, glifo: glifo, enDoc: enDoc, estilo: estilo, NOM: NOM, STDG: STDG, delBanco: delBanco, trozo: trozo, tapa: tapa, enPdf: enPdf, lienzo: lienzo, zona: zona, CP: CP, medidas: function(k){ return FF && FF[k]; } };
})(typeof window !== 'undefined' ? window : globalThis);
