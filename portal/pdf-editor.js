/* ═══════════════════════════════════════════════════════════════════════════
   OBRASST · PORTAL WEB · La pantalla del editor de PDF (30/12/2026)
   La pestaña «Editar» de las Herramientas PDF (pdf-estudio.js): la hoja en grande y, sobre ella, cada texto, imagen y línea del PDF se
   agarra y se edita, se mueve, se borra o se cambia de color. Quien lee y escribe el PDF es pdf-motor.js; aquí está el mouse, el teclado y
   los botones. Lo que se ve en la hoja es el PDF de verdad, vuelto a armar después de cada cambio.
   Cada página guarda sus cambios en pg.ed = { v, q:{id:1}, it:[…], an:{…}, corte } (pequeño: por eso «Deshacer» es solo volver al anterior).
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var X = null, M = null;   /* X: el puente con pdf-estudio.js · M: el motor */
  var E = { i: 0, h: 'sel', sel: [], zoom: 0, vp: null, hoja: null, obs: [], cv: null, clip: null, col: { txt: '#000000', res: '#FFE34D', sub: '#D11A1A', tac: '#D11A1A', bor: '#D11A1A', rel: '', gr: 1.5 }, tn: { fam: 'H', tam: 12, col: '#000000', b: false, i: false, al: 'i' }, mini: true, seq: 0 };
  var esc = function(s){ return X.esc(s); }, $ = function(id){ return document.getElementById(id); };
  var FAMS = [['H', 'Arial'], ['T', 'Times New Roman'], ['C', 'Courier'], ['k', 'Tipo Calibri'], ['m', 'Tipo Cambria'], ['n', 'Tipo Arial Narrow'], ['v', 'Tipo Verdana']], NUEVAS = /^[kmnv]$/, CSSF = { k: 'obk, Calibri, Carlito, sans-serif', m: 'obm, Cambria, Caladea, serif', n: 'obn, "Arial Narrow", sans-serif', v: 'obv, Verdana, sans-serif', a: 'oba, Arial, sans-serif', t: 'obt, "Times New Roman", serif', c: 'obc, "Courier New", monospace', H: 'Arial, "Liberation Sans", Helvetica, sans-serif', T: '"Times New Roman", "Liberation Serif", Times, serif', C: '"Courier New", "Liberation Mono", Courier, monospace' };
  var _n = 1; function nid(){ return 'x' + (_n++) + Date.now().toString(36); }
  function clon(o){ return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function pag(){ return X.ST.paginas[E.i]; }
  function edDe(pg){ return pg.ed || (pg.ed = { v: '', q: {}, it: [], an: {} }); }
  function itemDe(r){ var pg = pag(); return r && r[0] === 'i' && pg && pg.ed ? pg.ed.it.filter(function(x){ return 'i' + x.id === r; })[0] : null; }
  function origen(r){ return r && r[0] === 'o' && E.hoja ? E.hoja.porId[+r.slice(1)] : null; }
  /* lo elegido, como si ya fuera un objeto suelto (sin tocar todavía el PDF) */
  function comoItem(r){ var it = itemDe(r); if(it) return it; var o = origen(r); return o ? { t: 'org', o: o.id, m: [1, 0, 0, 1, 0, 0] } : null; }
  function claseDe(r){ if(!r) return ''; if(r[0] === 'a') return 'anot'; var it = comoItem(r); if(!it) return ''; if(it.t === 'org') return E.hoja.porId[it.o] ? E.hoja.porId[it.o].t : ''; return it.t; }
  function esTexto(r){ return claseDe(r) === 'txt'; }

  /* ── cambiar algo: una foto para «Deshacer», el cambio, y la hoja otra vez ── */
  function cambia(fn, pg){
    pg = pg || pag(); X.guarda(); var ed = edDe(pg); ed.q = ed.q || {}; ed.it = ed.it || []; ed.an = ed.an || {}; fn(ed); ed.v = nid(); if(pg === pag()){ E.sel = E.sel.filter(function(r){ return existe(r, pg); }); repinta(); }
  }
  function existe(r, pg){ pg = pg || pag(); var ed = pg.ed || {}; if(r[0] === 'i') return (ed.it || []).some(function(x){ return 'i' + x.id === r; }); if(r[0] === 'o') return !(ed.q || {})[r.slice(1)]; return (ed.an || {})[r.slice(1)] !== 'x'; }
  /* saca un objeto del PDF de su sitio y lo vuelve un objeto suelto */
  function toma(ed, r){
    if(r[0] === 'i') return ed.it.filter(function(x){ return 'i' + x.id === r; })[0] || null;
    if(r[0] !== 'o') return null; var o = E.hoja.porId[+r.slice(1)]; if(!o) return null; ed.q[o.id] = 1; var it = { id: nid(), t: 'org', o: o.id, m: [1, 0, 0, 1, 0, 0] }; ed.it.push(it); E.sel = E.sel.map(function(z){ return z === r ? 'i' + it.id : z; }); return it;
  }
  function conSel(fn){ var S = E.sel.slice(); if(!S.length) return; cambia(function(ed){ S.forEach(function(r){ var it = toma(ed, r); if(it) fn(it, ed); }); }); }

  /* ══ LA PANTALLA ══ */
  var IC = {
    sel: '<path d="M5 3l14 8-6 1.6L10 19z"/>', txt: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>', img: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/>', firma: '<path d="M3 17c3-1 4-9 6-9s0 9 2 9 2-5 4-5 1 4 6 3M3 21h18"/>',
    res: '<path d="M9 14l7-9 4 3-7 9-4 .5z"/><path d="M4 21h12"/>', sub: '<path d="M7 4v7a5 5 0 0010 0V4M5 21h14"/>', tac: '<path d="M4 12h16M17 7c-1-2-3-3-5-3-3 0-5 1.500-5 4M7 17c1 2 3 3 5 3 3 0 5-1.500 5-4"/>', tapar: '<rect x="4" y="7" width="16" height="10" rx="1" fill="#fff"/><path d="M4 20h16" stroke-dasharray="2 2"/>',
    linea: '<path d="M5 19L19 5"/>', flecha: '<path d="M5 19L19 5M11 5h8v8"/>', rect: '<rect x="4" y="6" width="16" height="12"/>', elipse: '<ellipse cx="12" cy="12" rx="9" ry="6.500"/>', lapiz: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>',
    rec: '<path d="M7 2v15h15M2 7h15v15"/>', frente: '<rect x="4" y="4" width="11" height="11" rx="1" fill="currentColor"/><path d="M19 10v10H9"/>', fondo: '<path d="M4 14V4h10"/><rect x="9" y="9" width="11" height="11" rx="1"/><path d="M12 12.500h5M12 16.500h5"/>', zona: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" /><rect x="9" y="9" width="6" height="6"/>', dup: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/>', giro: '<path d="M20 11a8 8 0 10-2.300 6M20 5v6h-6"/>', quita: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', busca: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l5 5"/>', ocr: '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><path d="M8 16l4-9 4 9M9.500 13h5"/>', toma: '<path d="M4 15c2-1 3-8 5-8s0 7 2 7 2-4 3-4 1 3 4 2"/><path d="M3 20h4M10 20h4M17 20h4M3 4h4M10 4h4M17 4h4"/>', foto: '<rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="12" cy="12.500" r="3.500"/><path d="M8 6l1.500-2h5L16 6"/>', baja: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>', par: '<path d="M4 6h16M4 10h16M4 14h16M4 18h9"/>', check: '<path d="M4 13l5 5L20 6"/>'
  };
  function ic(k){ return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[k] || '') + '</svg>'; }
  function bt(k, t, tit, cl){ return '<button type="button" class="pe-t' + (cl || '') + (E.h === k ? ' on' : '') + '" data-ped="h-' + k + '" title="' + esc(tit) + '"' + (E.h === k ? ' aria-pressed="true"' : '') + '>' + ic(k) + '<span>' + t + '</span></button>'; }
  function ba(a, k, t, tit, cl){ return '<button type="button" class="pe-t' + (cl || '') + '" data-ped="' + a + '" title="' + esc(tit) + '">' + ic(k) + '<span>' + t + '</span></button>'; }
  function dedo(){ try{ return matchMedia('(hover:none) and (pointer:coarse)').matches; }catch(_d){ return false; } }   /* celular o tableta */
  function cinta(){
    if(!X.ST.paginas.length) return '';
    return '<div class="pe-cinta">' +
      '<div class="pe-g">' + bt('sel', 'Editar', 'Agarra cualquier texto, imagen o línea del PDF (V)') + '</div>' +
      '<div class="pe-g">' + bt('txt', 'Texto', 'Escribir un texto nuevo (T)') + ba('img', 'img', 'Imagen', 'Agregar una foto, un logo o un sello') + ba('firma', 'firma', 'Firma', 'Subir o dibujar tu firma') + bt('toma', 'Tomar firma', 'Encierra una firma o un sello de la hoja: se despega sin el papel, para moverlo o copiarlo') + '</div>' +
      '<div class="pe-g">' + bt('res', 'Resaltar', 'Pasa el mouse sobre el texto') + bt('sub', 'Subrayar', 'Pasa el mouse sobre el texto') + bt('tac', 'Tachar', 'Pasa el mouse sobre el texto') + bt('tapar', 'Tapar', 'Cubre una zona con el color del fondo') + '</div>' +
      '<div class="pe-g">' + bt('linea', 'Línea', 'Dibuja una línea') + bt('flecha', 'Flecha', 'Dibuja una flecha') + bt('rect', 'Recuadro', 'Dibuja un recuadro') + bt('elipse', 'Círculo', 'Dibuja un círculo') + bt('lapiz', 'Lápiz', 'Dibuja a mano') + '</div>' +
      '<div class="pe-g">' + bt('rec', 'Recortar', 'Recortar la hoja') + bt('zona', 'Copiar zona', 'Copia un pedazo de la hoja y pégalo en esta u otra hoja') + ba('dup', 'dup', 'Duplicar hoja', 'Pone una copia de esta hoja a continuación') + ba('giro', 'giro', 'Girar', 'Gira la hoja') + ba('quita', 'quita', 'Quitar hoja', 'Saca esta hoja del documento') + '</div>' +
      '<div class="pe-g">' + ba('busca', 'busca', 'Buscar y cambiar', 'Busca un texto en todo el PDF y cámbialo (Ctrl+F)') + (E.hoja && !E.hoja.foto && E.hoja.objs.some(function(o){ return o.t === 'img' || o.t === 'form'; }) ? ba('ocr', 'ocr', 'Leer foto', 'Reconoce las letras y las firmas de una hoja escaneada, para poder editarlas') : '') + '</div></div>';
  }
  function css(){
    if($('pe-css')) return; var st = document.createElement('style'); st.id = 'pe-css';
    st.textContent = '#pdfe-body.pe-si{padding:0;overflow:hidden;display:flex}.pe-cinta{display:flex;gap:4px 0;flex-wrap:wrap;width:100%}.pe-g{display:flex;gap:1px;padding:0 6px;border-right:1px solid #E3E8EC}.pe-g:first-child{padding-left:0}.pe-g:last-child{border-right:0}' +
      '.pe-t{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:46px;padding:5px 4px;border:1px solid transparent;border-radius:8px;background:transparent;color:#0B2A3A;font:600 11px/1.2 var(--f,system-ui,sans-serif);cursor:pointer;white-space:nowrap}.pe-t:hover{background:#EEF3F6}.pe-t.on{background:#FFF3C4;border-color:#E0A800}.pe-t.pri{background:#F5B700}.pe-t:focus-visible,.pe-b:focus-visible{outline:2px solid #1D5487;outline-offset:1px}' +
      '.pe{flex:1;display:flex;min-width:0;min-height:0}.pe-mini{width:138px;flex:none;overflow:auto;background:#E3E9ED;border-right:1px solid #CFD9E0;padding:8px}.pe-mini[hidden]{display:none}.pe-m{display:block;width:100%;border:2px solid transparent;border-radius:8px;background:none;padding:4px;cursor:pointer;text-align:center;font:600 11.5px var(--f,system-ui);color:#43535E;margin-bottom:4px}.pe-m.on{border-color:#F5B700;background:#FFF9E3}.pe-m.sobre{border-color:#2563A8;border-style:dashed}.pe-m canvas{display:block;margin:0 auto 3px;max-width:100%;background:#fff;box-shadow:0 1px 4px rgba(11,42,58,.25)}' +
      '.pe-mid{flex:1;display:flex;flex-direction:column;min-width:0;position:relative}.pe-fmt{height:49px;flex:none;background:#fff;border-bottom:1px solid #DCE3E8;padding:0 10px;display:flex;white-space:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;gap:5px;align-items:center;font-size:13px;color:#43535E}.pe-fmt>*{flex:none}.pe-fmt>span.t{font-weight:700;color:#0B2A3A;margin-right:2px}.pe-fmt .sep{width:1px;height:24px;background:#E3E8EC;margin:0 3px}' +
      '.pe-b{min-width:32px;height:32px;padding:0 9px;border:1px solid #C9D3DA;border-radius:7px;background:#fff;color:#0B2A3A;font:600 12.5px var(--f,system-ui);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;white-space:nowrap}.pe-b svg{width:17px;height:17px}.pe-b:hover{background:#F1F5F8}.pe-b.on{background:#FFF3C4;border-color:#E0A800}.pe-b.pri{background:#F5B700;border-color:#E0A800}.pe-b.pel{color:#B91C1C}.pe-b:disabled{opacity:.45}' +
      '#pdfe-modal .pe-in{height:32px;width:auto;margin:0;border:1px solid #C9D3DA;border-radius:7px;padding:0 7px;font:500 13px var(--f,system-ui);background:#fff;color:#0B2A3A}#pdfe-modal .pe-in.n{width:62px}#pdfe-modal .pe-col{width:34px;height:32px;min-height:0;padding:2px;margin:0;border:1px solid #C9D3DA;border-radius:7px;background:#fff;cursor:pointer}.pe-pal{display:inline-flex;gap:3px;align-items:center}.pe-pal button{width:22px;height:22px;border-radius:50%;border:1px solid rgba(11,42,58,.25);cursor:pointer;padding:0}.pe-pal button.on{outline:2px solid #0B2A3A;outline-offset:1px}' +
      '.pe-sc{flex:1;overflow:auto;background:#BFCAD2;display:flex;padding:18px;outline:0}.pe-pa{position:relative;margin:auto;background:#fff;box-shadow:0 4px 18px rgba(11,42,58,.3);flex:none}.pe-pa canvas{display:block}.pe-ov{position:absolute;inset:0;overflow:visible;touch-action:pan-x pan-y pinch-zoom}.pe-ov.dib{touch-action:none;cursor:crosshair}.pe-ov.txt{cursor:text}.pe-ov.mov{cursor:move}' +
      '.pe-hv{position:absolute;border:1px dashed #2563A8;background:rgba(37,99,168,.07);pointer-events:none}.pe-se{position:absolute;border:1.5px solid #1D6FD1;touch-action:none;cursor:move}.pe-se.varios{border-style:dashed}.pe-s1{position:absolute;border:1px solid rgba(29,111,209,.7);pointer-events:none}.pe-as{position:absolute;width:11px;height:11px;margin:-6px 0 0 -6px;background:#fff;border:1.5px solid #1D6FD1;border-radius:2px;touch-action:none;z-index:2}.pe-as::after{content:"";position:absolute;inset:-9px}.pe-as.gi{border-radius:50%;cursor:grab;background:#F5B700}' +
      '.pe-gh{position:absolute;pointer-events:none;opacity:.88;transform-origin:0 0;z-index:3}.pe-lz{position:absolute;border:1px solid #1D6FD1;background:rgba(29,111,209,.12);pointer-events:none}.pe-li{position:absolute;background:#D6246E;pointer-events:none;z-index:4}.pe-ta{position:absolute;left:0;top:0;margin:0!important;border:0!important;outline:1.5px solid #1D6FD1;padding:0!important;resize:none;overflow:hidden;transform-origin:0 0;z-index:5;border-radius:0!important;box-shadow:none!important;min-height:0!important;max-width:none!important;width:auto;box-sizing:content-box!important}' +
      '.pe-lee{position:absolute;left:50%;transform:translateX(-50%);bottom:52px;background:#0B2A3A;color:#fff;border-radius:10px;padding:9px 14px 11px;font-size:13px;z-index:6;display:flex;flex-direction:column;gap:3px;min-width:min(290px,86%);pointer-events:none}.pe-lee i{display:block;height:5px;border-radius:9px;background:rgba(255,255,255,.22);overflow:hidden;margin-top:3px}.pe-lee u{display:block;height:100%;width:0;background:#F5B700;transition:width .25s}' +
      '.pe-som{position:absolute;inset:0;pointer-events:none;z-index:3}.pe-cor{position:absolute;border:2px solid #F5B700;box-shadow:0 0 0 9999px rgba(8,34,47,.5);cursor:move;touch-action:none;z-index:3}.pe-clipa{position:absolute;inset:0;overflow:hidden;z-index:3}' +
      '.pe-pie{background:#fff;border-top:1px solid #DCE3E8;padding:5px 12px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;font-size:12.5px;color:#43535E}.pe-esp{position:absolute;right:14px;top:58px;background:#0B2A3A;color:#fff;font-size:12px;border-radius:99px;padding:4px 11px;z-index:6}.pe-esp[hidden]{display:none}.pe-nota{position:absolute;left:50%;transform:translateX(-50%);bottom:52px;width:max-content;max-width:min(560px,92%);box-sizing:border-box;background:#0B2A3A;color:#fff;border-radius:10px;padding:9px 40px 9px 14px;font-size:13px;z-index:6}.pe-nota button{position:absolute;right:4px;top:3px;border:0;background:none;color:#fff;font-size:16px;width:32px;height:32px;cursor:pointer}' +
      '#pe-dlg{position:fixed;inset:0;z-index:9990;background:rgba(8,34,47,.6);display:flex;align-items:center;justify-content:center;padding:14px}#pe-dlg>div{background:#fff;color:#0B2A3A;border-radius:14px;width:min(560px,96vw);max-height:92vh;overflow:auto;padding:18px}#pe-dlg h3{margin:0 0 10px;font-size:18px}#pe-dlg p{margin:0 0 10px;font-size:13.5px;color:#4A5B66}#pe-dlg canvas.fi{width:100%;height:200px;border:1.5px dashed #A9B8C3;border-radius:10px;touch-action:none;display:block;cursor:crosshair}#pe-dlg .f{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}#pe-dlg label{display:flex;gap:7px;align-items:center;font-size:13.5px;font-weight:500}#pdfe-modal #pe-dlg input[type=checkbox]{width:18px;height:18px;margin:0}#pe-dlg .gu{border:1px solid #C9D3DA;border-radius:10px;background:#fff;padding:6px;cursor:pointer}#pe-dlg .gu img{height:60px;display:block}' +
      '@media(max-width:760px){#pdfe-modal .pdfe-cab .pdfe-btn{padding:5px 8px;font-size:12px}.pe-cinta{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}.pe-g{padding:0 5px}.pe-mini{position:absolute;z-index:8;left:0;top:0;bottom:0;box-shadow:4px 0 18px rgba(11,42,58,.3)}.pe-sc{padding:10px}.pe-t{min-width:54px}.pe-as{width:15px;height:15px;margin:-8px 0 0 -8px}}';
    document.head.appendChild(st);
  }
  function pinta(body){
    css(); if(!X.ST.paginas.length) return; if(E.i >= X.ST.paginas.length) E.i = X.ST.paginas.length - 1; if(E.i < 0) E.i = 0;
    if(E.uid && (!pag() || pag().uid !== E.uid)){ var k = -1; X.ST.paginas.forEach(function(p, i){ if(p.uid === E.uid) k = i; }); if(k >= 0) E.i = k; }
    if(!$('pe-pa')){
      if(E.mini && window.innerWidth <= 760) E.mini = false;
      body.innerHTML = '<div class="pe"><div class="pe-mini" id="pe-mini"' + (E.mini ? '' : ' hidden') + ' aria-label="Hojas del documento"></div><div class="pe-mid"><div class="pe-fmt" id="pe-fmt"></div><div class="pe-esp" id="pe-esp" hidden>Actualizando…</div><div class="pe-sc" id="pe-sc" tabindex="0" aria-label="Hoja en edición"><div class="pe-pa" id="pe-pa"><canvas id="pe-cv"></canvas><div class="pe-ov" id="pe-ov"></div></div></div><div class="pe-pie" id="pe-pie"></div></div></div><input type="file" id="pe-fimg" accept="image/*" hidden multiple>';
      engancha(body); E.cv = null; E.vmini = '';
    }
    E.sel = E.sel.filter(function(r){ return pag().uid === E.uid && existe(r); });
    minis(); pie(); repinta();
  }
  function minis(){
    var c = $('pe-mini'); if(!c || c.hidden) return; var P = X.ST.paginas, L = P.map(function(p){ return p.uid; }).join();
    if(E.vmini !== L){ E.vmini = L; c.innerHTML = P.map(function(p, i){ return '<button type="button" class="pe-m" draggable="true" data-pm="' + i + '" aria-label="Hoja ' + (i + 1) + '"><canvas width="110" height="150"></canvas>' + (i + 1) + '</button>'; }).join(''); X.arrastrable(c, '.pe-m', 'data-pm', function(a, b){ X.guarda(); var z = X.ST.paginas.splice(a, 1)[0]; X.ST.paginas.splice(b, 0, z); E.uid = z.uid; E.i = b; X.refresca(); }); }
    Array.prototype.forEach.call(c.children, function(b, i){ b.classList.toggle('on', i === E.i); if(i === E.i && E.ultMini !== E.i){ E.ultMini = E.i; try{ b.scrollIntoView({ block: 'nearest' }); }catch(_e){} } });
    if(E.pintandoMini) return; E.pintandoMini = true;
    (function sigue(){
      var cc = $('pe-mini'); if(!cc || cc.hidden){ E.pintandoMini = false; return; }
      var tope = cc.scrollTop + cc.clientHeight + 700, piso = cc.scrollTop - 700, h = null, pg; Array.prototype.some.call(cc.children, function(b, i){ var p = X.ST.paginas[i], k = p && p.uid + '|' + ((p.ed && p.ed.v) || '') + '|' + p.rot + '|' + p.fuenteIdx; if(!p || b.getAttribute('data-k') === k || b.offsetTop > tope || b.offsetTop < piso) return false; b.setAttribute('data-k', k); h = b; pg = p; return true; });
      if(!h){ E.pintandoMini = false; return; }
      X.pagina(pg).then(function(page){ var v = page.getViewport({ scale: 1, rotation: (page.rotate + pg.rot) % 360 }), e = Math.min(110 / v.width, 150 / v.height) * Math.min(2, window.devicePixelRatio || 1), vp = page.getViewport({ scale: e, rotation: (page.rotate + pg.rot) % 360 }), t = document.createElement('canvas'); t.width = Math.max(1, vp.width | 0); t.height = Math.max(1, vp.height | 0); return page.render({ canvasContext: t.getContext('2d'), viewport: vp }).promise.then(function(){ var cv = h.querySelector('canvas'); if(!cv) return; cv.width = t.width; cv.height = t.height; cv.style.width = Math.round(t.width / Math.min(2, window.devicePixelRatio || 1)) + 'px'; cv.getContext('2d').drawImage(t, 0, 0); }); }).catch(function(){}).then(function(){ setTimeout(sigue, 8); });
    })();
  }
  function pie(){
    var c = $('pe-pie'); if(!c) return; var N = X.ST.paginas.length, z = Math.round((E.esc || 1) / 1.3333 * 100);
    c.innerHTML = '<button type="button" class="pe-b' + (E.mini ? ' on' : '') + '" data-ped="mini" title="Ver u ocultar las hojas">▤ Hojas</button><span class="sep"></span><button type="button" class="pe-b" data-ped="ant" aria-label="Hoja anterior"' + (E.i ? '' : ' disabled') + '>‹</button><span>Hoja <b>' + (E.i + 1) + '</b> de ' + N + '</span><button type="button" class="pe-b" data-ped="sig" aria-label="Hoja siguiente"' + (E.i < N - 1 ? '' : ' disabled') + '>›</button><span class="sep"></span><button type="button" class="pe-b" data-ped="menos" aria-label="Alejar">−</button><span style="min-width:44px;text-align:center">' + z + ' %</span><button type="button" class="pe-b" data-ped="mas" aria-label="Acercar">+</button><button type="button" class="pe-b" data-ped="ajusta">Ajustar</button>';
  }
  function ir(i){ if(E.edt) cierraTexto(true); if(i < 0 || i >= X.ST.paginas.length) return Promise.resolve(); E.i = i; E.uid = pag().uid; E.sel = []; if(E.h === 'rec' || E.h === 'recimg') E.h = 'sel'; E.rc = null; var s = $('pe-sc'); if(s) s.scrollTop = 0; minis(); pie(); return repinta(); }

  /* ── dibujar la hoja: siempre el PDF ya armado con sus cambios ── */
  function repinta(){
    var pg = pag(), id = ++E.seq, sc = $('pe-sc'); if(!pg || !sc) return Promise.resolve(); if(E.uid !== pg.uid){ E.uid = pg.uid; E.hoja = null; }
    var esp = $('pe-esp'); clearTimeout(E.tEsp); E.tEsp = setTimeout(function(){ if(id === E.seq && esp) esp.hidden = false; }, 350);
    var sinCorte = E.h === 'rec';
    return X.hoja(pg).then(function(H){
      if(id !== E.seq) return; E.hoja = H; M = window.PDF_MOTOR;
      return X.pagina(pg, sinCorte).then(function(page){
        if(id !== E.seq) return; var rot = (page.rotate + pg.rot) % 360, v0 = page.getViewport({ scale: 1, rotation: rot }), e = E.zoom || Math.max(.3, Math.min((sc.clientWidth - (window.innerWidth <= 760 ? 22 : 44)) / v0.width, window.innerWidth <= 760 ? 9 : 1.9)); E.esc = e;
        var dp = Math.min(2, window.devicePixelRatio || 1); while(v0.width * e * dp * v0.height * e * dp > 2.4e7) dp *= .8;
        var vp = page.getViewport({ scale: e, rotation: rot }), vr = page.getViewport({ scale: e * dp, rotation: rot }), t = document.createElement('canvas'); t.width = Math.max(1, Math.round(vr.width)); t.height = Math.max(1, Math.round(vr.height));
        return page.render({ canvasContext: t.getContext('2d', { willReadFrequently: true }), viewport: vr }).promise.then(function(){
          if(id !== E.seq || !pag()) return; var pa = $('pe-pa'); if(!pa) return; var cv = pa.querySelector('canvas'); t.id = 'pe-cv'; t.style.width = Math.round(vp.width) + 'px'; t.style.height = Math.round(vp.height) + 'px'; pa.replaceChild(t, cv); pa.style.width = Math.round(vp.width) + 'px'; pa.style.height = Math.round(vp.height) + 'px';
          E.vp = vp; E.V = vp.transform.slice(); E.dp = dp; E.cv = t; clearTimeout(E.tEsp); if(esp) esp.hidden = true; quitaFantasma(); listar(); sobre(); fmt(); pie(); minis(); aviso1();
        });
      });
    }).catch(function(e){ clearTimeout(E.tEsp); if(esp) esp.hidden = true; if(e && e.cifrado){ protegido(); return; } if(window.console) console.error('pdf-editor', e); X.aviso('No se pudo mostrar esta hoja: ' + (e && e.message ? e.message : e), 'mal'); });
  }
  function protegido(){ var b = $('pdfe-body'); if(b){ b.classList.remove('pe-si'); b.innerHTML = '<div class="pdfe-drop" data-pe="abrir-local"><i>🔒</i><b>Este PDF tiene la protección de quien lo hizo</b>Se puede leer, pero no cambiar. Pide el archivo sin protección (o vuelve a guardarlo tú, si es tuyo) y ábrelo aquí.</div>'; } }
  function aviso1(){ var H = E.hoja, pg = pag(); if(!H) return; if(H.escaneada && !H.foto){ var f = X.foto(pg); if(!f || f.va) lee(false); else if(f.mal && E.avisoEsc !== pg.uid){ E.avisoEsc = pg.uid; nota('No se pudieron leer las letras de esta hoja escaneada. Toca <b>Leer foto</b> para intentarlo otra vez.'); } } else quitaLee(); }
  /* ── una hoja escaneada: se leen sus letras y sus firmas, y desde ahí se editan como cualquier otra ── */
  function quitaLee(){ var v = $('pe-lee'); if(v) v.remove(); }
  function lee(pedido){
    var pg = pag(), H = E.hoja; if(!H) return; if(H.foto){ if(pedido) X.aviso('Esta hoja ya está leída: toca un texto o una firma.', 'ok'); return; }
    if(pedido && !H.escaneada && !H.objs.some(function(o){ return o.t === 'img' || o.t === 'form'; })){ X.aviso('Esta hoja no tiene ninguna foto: sus textos ya se pueden editar.', 'ok'); return; }
    var uid = pg.uid, mio = function(){ return vivo2() && pag() && pag().uid === uid; }, m = document.querySelector('.pe-mid'), v = $('pe-lee'); if(!v && m){ v = document.createElement('div'); v.id = 'pe-lee'; v.className = 'pe-lee'; v.setAttribute('role', 'status'); v.innerHTML = '<b>Hoja escaneada</b><span></span><i><u></u></i>'; m.appendChild(v); }
    var dice = function(p, t){ var w = $('pe-lee'); if(!w || !mio()) return; w.querySelector('span').textContent = (t || 'Leyendo') + '… ' + Math.round(p * 100) + ' %'; w.querySelector('u').style.width = Math.round(p * 100) + '%'; }; dice(.01, 'Preparando la hoja');
    X.leeFoto(pg, dice).then(function(C){ if(!mio()) return; quitaLee(); X.hoja(pag()).then(function(H2){ if(!mio()) return; E.hoja = H2; listar(); sobre(); fmt(); X.cinta(); var nt = C.objs.filter(function(o){ return o.t === 'txt'; }).length, nd = C.objs.length - nt; if(E.avisoEsc !== uid){ E.avisoEsc = uid; nota(nt ? '<b>Hoja leída.</b> ' + nt + ' textos' + (nd ? ' y ' + nd + (nd === 1 ? ' firma o dibujo' : ' firmas o dibujos') : '') + (dedo() ? '. Toca un texto y luego «Cambiar».' : '. Doble clic en un texto para cambiarlo.') + ' Una firma se arrastra o se copia, y su hueco se rellena solo.' : 'En esta foto no se reconoció texto. Con <b>Tomar firma</b> puedes encerrar lo que quieras mover.'); } }); }, function(er){ if(window.console) console.error('pdf-foto', er); if(!mio()) return; quitaLee(); nota('No se pudieron leer las letras de esta hoja: ' + esc(er && er.message ? er.message : er) + '. Toca <b>Leer foto</b> para intentarlo otra vez.'); });
  }
  function vivo2(){ return !!($('pe-pa') && X.ST.tab === 'edit'); }
  function nota(h){ var m = document.querySelector('.pe-mid'); if(!m) return; var v = m.querySelector('.pe-nota'); if(v) v.remove(); v = document.createElement('div'); v.className = 'pe-nota'; v.setAttribute('role', 'status'); v.innerHTML = h + '<button type="button" aria-label="Cerrar">✕</button>'; v.querySelector('button').onclick = function(){ v.remove(); }; m.appendChild(v); setTimeout(function(){ if(v.isConnected) v.remove(); }, 12000); }

  /* ── qué hay en la hoja y dónde (en la pantalla) ── */
  function aP(p){ return M.pto(E.V, p[0], p[1]); }
  function cajaP(q){ return M.caja(q.map(aP)); }
  function listar(){
    var H = E.hoja, ed = pag().ed || {}, q = ed.q || {}, an = ed.an || {}, O = [];
    (ed.it || []).slice().reverse().forEach(function(it){ var c = H.cuadro(it); if(!c) return; var o = it.t === 'org' ? H.porId[it.o] : null; O.push({ r: 'i' + it.id, t: o ? o.t : it.t, q: c, b: cajaP(c), it: true, fondo: o && o.fondo }); });
    H.anots().forEach(function(a){ var v = an[a.i]; if(v === 'x') return; var c = v ? a.q.map(function(p){ return M.pto(v, p[0], p[1]); }) : a.q; O.push({ r: 'a' + a.i, t: 'anot', q: c, b: cajaP(c), k: a.k }); });
    var g = []; H.objs.forEach(function(o){ if(q[o.id] || o.t === 'ocr' || o.suelto || (H.foto && !o.es && o.t === 'img' && o.fondo)) return; g.push({ r: 'o' + o.id, t: o.t, q: o.q, b: cajaP(o.q), fondo: o.fondo, n: o.id }); });
    g.reverse(); g.sort(function(a, b){ return (a.t === 'txt' ? 0 : 1) - (b.t === 'txt' ? 0 : 1) || (a.t === 'fig' ? 1 : 0) - (b.t === 'fig' ? 1 : 0) || area(a.b) - area(b.b); });
    E.obs = O.concat(g);
  }
  function area(b){ return Math.max(1, b[2] - b[0]) * Math.max(1, b[3] - b[1]); }
  function enP(r){ for(var i = 0; i < E.obs.length; i++) if(E.obs[i].r === r) return E.obs[i]; return null; }
  function toca(x, y, hondo){ var i, o, t; for(i = 0; i < E.obs.length; i++){ o = E.obs[i]; if(o.fondo && !hondo) continue; t = o.t === 'fig' || o.t === 'forma' ? 4 : 2; if(x < o.b[0] - t || x > o.b[2] + t || y < o.b[1] - t || y > o.b[3] + t) continue; return o; } return null; }
  function xy(ev){ var r = $('pe-ov').getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
  function div(cl, b, p){ var d = document.createElement('div'); d.className = cl; if(b){ d.style.left = b[0] + 'px'; d.style.top = b[1] + 'px'; d.style.width = (b[2] - b[0]) + 'px'; d.style.height = (b[3] - b[1]) + 'px'; } (p || $('pe-ov')).appendChild(d); return d; }
  function cajaSel(){ var q = []; E.sel.forEach(function(r){ var o = enP(r); if(o) q.push([o.b[0], o.b[1]], [o.b[2], o.b[3]]); }); return q.length ? M.caja(q) : null; }

  /* ── lo que se dibuja encima: el marco de lo elegido y sus agarres ── */
  function sobre(){
    var ov = $('pe-ov'); if(!ov) return; Array.prototype.slice.call(ov.children).forEach(function(c){ if(!c.classList.contains('pe-ta')) c.remove(); });
    ov.className = 'pe-ov' + (E.h === 'sel' ? '' : (E.h === 'txt' ? ' dib txt' : ' dib'));
    if(E.h === 'rec' || E.h === 'recimg'){ recPinta(); return; }
    if(E.edt) return; var b = cajaSel(); if(!b) return;
    if(E.sel.length > 1) E.sel.forEach(function(r){ var o = enP(r); if(o) div('pe-s1', o.b); });
    var s = div('pe-se' + (E.sel.length > 1 ? ' varios' : ''), [b[0] - 3, b[1] - 3, b[2] + 3, b[3] + 3]), r = E.sel[0], cl = E.sel.length === 1 ? claseDe(r) : 'varios', it = itemDe(r);
    s.setAttribute('data-as', 'mueve'); if(cl === 'marca' || cl === 'anot') return;
    var W = b[2] - b[0] + 6, H = b[3] - b[1] + 6, P = [];
    if(it && it.t === 'forma' && (it.k === 'linea' || it.k === 'flecha')){ it.p.forEach(function(p, i){ var z = aP(M.pto(it.m || M.ID, p[0], p[1])); P.push(['p' + i, z[0] - b[0] + 3, z[1] - b[1] + 3, 'crosshair']); }); }
    else {
      P = [['nw', 0, 0, 'nwse-resize'], ['ne', W, 0, 'nesw-resize'], ['se', W, H, 'nwse-resize'], ['sw', 0, H, 'nesw-resize']];
      if(cl === 'img' || cl === 'fig' || cl === 'forma' || cl === 'form') P.push(['n', W / 2, 0, 'ns-resize'], ['s', W / 2, H, 'ns-resize']);
      if((cl === 'img' || cl === 'fig' || cl === 'forma' || cl === 'form') || (it && it.t === 'txt')) P.push(['w', 0, H / 2, 'ew-resize'], ['e', W, H / 2, 'ew-resize']);
      if(E.sel.length === 1) P.push(['gi', W / 2, -24, 'grab']);
    }
    P.forEach(function(p){ var a = document.createElement('div'); a.className = 'pe-as' + (p[0] === 'gi' ? ' gi' : ''); a.setAttribute('data-as', p[0]); a.style.left = (p[1] - 1.5) + 'px'; a.style.top = (p[2] - 1.5) + 'px'; a.style.cursor = p[3]; if(p[0] === 'gi') a.title = 'Girar'; s.appendChild(a); });
  }
  /* un pedazo de la hoja tal como se ve, para moverlo con el mouse */
  function pedazo(b){ var d = E.dp, x = Math.max(0, Math.floor(b[0] * d)), y = Math.max(0, Math.floor(b[1] * d)), w = Math.min(E.cv.width - x, Math.ceil((b[2] - b[0]) * d) + 1), h = Math.min(E.cv.height - y, Math.ceil((b[3] - b[1]) * d) + 1), c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); if(w > 0 && h > 0) c.getContext('2d').drawImage(E.cv, x, y, w, h, 0, 0, w, h); return c; }
  function fantasma(b){ quitaFantasma(); var c = pedazo(b); c.className = 'pe-gh'; c.style.left = b[0] + 'px'; c.style.top = b[1] + 'px'; c.style.width = (b[2] - b[0]) + 'px'; c.style.height = (b[3] - b[1]) + 'px'; $('pe-ov').appendChild(c); return c; }
  function quitaFantasma(){ Array.prototype.forEach.call(document.querySelectorAll('.pe-gh,.pe-lz,.pe-li'), function(x){ x.remove(); }); }
  /* el color que más se repite alrededor o debajo de una zona: para tapar y para escribir sin que se note */
  function fondoDe(b){ if(!E.cv) return '#ffffff'; var d = E.dp, x = Math.max(0, (b[0] - 2) * d | 0), y = Math.max(0, (b[1] - 2) * d | 0), w = Math.min(E.cv.width - x, Math.max(2, (b[2] - b[0] + 4) * d | 0)), h = Math.min(E.cv.height - y, Math.max(2, (b[3] - b[1] + 4) * d | 0)); if(w < 1 || h < 1) return '#ffffff'; var D = E.cv.getContext('2d').getImageData(x, y, w, h).data, C = {}, mj = '', n = 0, paso = Math.max(1, Math.floor(w * h / 6000)) * 4; for(var i = 0; i < D.length; i += paso){ var k = (D[i] >> 2) + ',' + (D[i+1] >> 2) + ',' + (D[i+2] >> 2); C[k] = (C[k] || 0) + 1; if(C[k] > n){ n = C[k]; mj = i; } } return M.hexDe([D[mj] / 255, D[mj+1] / 255, D[mj+2] / 255]); }

  /* ══ LA BARRA DE LO ELEGIDO ══ */
  var PAL = ['#000000', '#D11A1A', '#1155CC', '#0A7A3A', '#E07B00', '#FFFFFF'], PRES = ['#FFE34D', '#A6F08A', '#8FD8FF', '#FFB3A7'];
  function pal(a, act, L1){ return '<span class="pe-pal">' + (L1 || PAL).map(function(c){ return '<button type="button" data-ped="' + a + '" data-c="' + c + '" style="background:' + c + '"' + (String(act || '').toLowerCase() === c.toLowerCase() ? ' class="on"' : '') + ' aria-label="Color ' + c + '"></button>'; }).join('') + '<input type="color" class="pe-col" data-pec="' + a + '" value="' + (/^#[0-9a-f]{6}$/i.test(act || '') ? act : '#000000') + '" aria-label="Otro color" title="Otro color"></span>'; }
  function b1(a, t, tit, on, cl){ return '<button type="button" class="pe-b' + (on ? ' on' : '') + (cl ? ' ' + cl : '') + '" data-ped="' + a + '" title="' + esc(tit) + '">' + t + '</button>'; }
  function datosTxt(){
    var it = E.edt ? E.edt.it : comoItem(E.sel.filter(esTexto)[0]); if(!it) return null; var o = it.t === 'org' ? E.hoja.porId[it.o] : null, v = function(k){ return it[k] == null ? (o ? o[k] : false) : it[k]; };
    var m = it.m || M.ID, k = Math.sqrt(Math.abs(m[0]*m[3] - m[1]*m[2])), of = o || (/^o:/.test(it.fam || '') ? E.hoja.porId[+it.fam.slice(2)] : null);
    return { it: it, o: o, fam: o ? 'doc' : (of ? 'doc' : it.fam), nf: of ? of.f.fam : '', foto: !!(of && of.es), tam: (o ? o.tam : it.tam) * k, b: !!v('b'), i: !!v('i'), u: !!it.u, ta: !!it.ta, col: it.col || (o ? o.col : '#000000') || '#000000', al: it.al || 'i', txt: it.t === 'txt' };
  }
  function barraTxt(d, nuevo){
    return '<select class="pe-in" data-pes="fam" aria-label="Letra">' + (d.nf ? '<option value="doc"' + (d.fam === 'doc' ? ' selected' : '') + '>' + esc(d.nf) + (d.foto ? ' (como en la hoja)' : ' (la del PDF)') + '</option>' : '') + FAMS.map(function(f){ return '<option value="' + f[0] + '"' + (d.fam === f[0] ? ' selected' : '') + '>' + f[1] + '</option>'; }).join('') + '</select>' +
      b1('tam-', 'A−', 'Más chico') + '<input type="number" class="pe-in n" data-pes="tam" min="3" max="300" step="0.5" value="' + (Math.round(d.tam * 10) / 10) + '" aria-label="Tamaño">' + b1('tam+', 'A+', 'Más grande') +
      b1('b', '<b>N</b>', 'Negrita (Ctrl+B)', d.b) + b1('i', '<i>K</i>', 'Cursiva (Ctrl+I)', d.i) + b1('u', '<u>S</u>', 'Subrayado (Ctrl+U)', d.u) + b1('ta', '<s>T</s>', 'Tachado', d.ta) + pal('col', d.col) +
      (nuevo || d.txt ? '<span class="sep"></span>' + [['i', 'Izq.'], ['c', 'Centro'], ['d', 'Der.'], ['j', 'Just.']].map(function(a){ return b1('al-' + a[0], a[1], 'Alinear', d.al === a[0]); }).join('') : '');
  }
  function fmt(){
    var c = $('pe-fmt'); if(!c) return; if(c.contains(document.activeElement) && /^(SELECT|INPUT)$/.test(document.activeElement.tagName) && document.activeElement.type !== 'color' && E.fmtFijo) return; var h = '', S = E.sel, n = S.length, H = E.h, d;
    var com = function(){ return '<span class="sep"></span>' + b1('duplica', ic('dup'), 'Duplicar en esta misma hoja (Ctrl+D)') + b1('frente', ic('frente'), 'Traer al frente: encima de todo') + b1('fondo', ic('fondo'), 'Enviar al fondo: detrás de todo') + b1('borra', ic('quita') + 'Borrar', 'Borrar lo elegido (Supr)', false, 'pel'); };
    if(E.bus){ c.innerHTML = barraBusca(); return; }
    if(E.edt){ h = '<span class="t">Escribiendo</span>' + barraTxt(datosTxt()) + '<span class="sep"></span>' + b1('listo', '✓ Listo', 'Terminar (Esc cancela)', false, 'pri'); }
    else if(H === 'rec') h = '<span class="t">Recortar la hoja</span>Mueve los bordes del marco.' + b1('rec-auto', 'Quitar márgenes blancos', 'Ajusta el marco a lo que está escrito') + '<select class="pe-in" id="pe-rec-a" aria-label="A qué hojas"><option value="una">solo esta hoja</option><option value="todas">todas las hojas</option></select>' + b1('rec-ok', '✓ Recortar', 'Recortar', false, 'pri') + ((pag().ed || {}).corte ? b1('rec-no', 'Volver a la hoja completa', 'Quita el recorte') : '') + b1('cancela', 'Cancelar', 'No recortar');
    else if(H === 'recimg') h = '<span class="t">Recortar la imagen</span>Mueve los bordes: queda lo de adentro.' + b1('rei-ok', '✓ Recortar', 'Recortar', false, 'pri') + b1('cancela', 'Cancelar', 'No recortar');
    else if(H === 'toma') h = '<span class="t">Tomar firma</span>Encierra la firma o el sello: se despega de la hoja sin el papel, listo para moverlo o copiarlo.' + b1('cancela', 'Listo', 'Volver a editar');
    else if(H === 'zona') h = '<span class="t">Copiar zona</span>Encierra el pedazo que quieres copiar: queda aquí mismo, listo para moverlo. En otra hoja, pégalo con Ctrl+V.' + b1('zona-toda', 'Copiar la hoja entera aquí', 'Pone una copia chica de esta hoja dentro de ella misma') + b1('cancela', 'Listo', 'Volver a editar');
    else if(H === 'txt') h = '<span class="t">Texto nuevo</span>Toca donde va, o dibuja su caja.' + barraTxt({ fam: E.tn.fam, tam: E.tn.tam, b: E.tn.b, i: E.tn.i, u: E.tn.u, ta: E.tn.ta, col: E.tn.col, al: E.tn.al }, true);
    else if(H === 'res' || H === 'sub' || H === 'tac') h = '<span class="t">' + { res: 'Resaltar', sub: 'Subrayar', tac: 'Tachar' }[H] + '</span>Pasa el mouse sobre el texto, como un plumón.' + pal('colh', E.col[H], H === 'res' ? PRES : null) + b1('cancela', 'Listo', 'Volver a editar');
    else if(H === 'tapar') h = '<span class="t">Tapar</span>Encierra lo que quieres cubrir: toma solo el color del fondo.' + b1('cancela', 'Listo', 'Volver a editar');
    else if(H !== 'sel') h = '<span class="t">' + { linea: 'Línea', flecha: 'Flecha', rect: 'Recuadro', elipse: 'Círculo', lapiz: 'Lápiz' }[H] + '</span>' + pal('bor', E.col.bor) + grosor(E.col.gr) + (H === 'rect' || H === 'elipse' ? relleno(E.col.rel) : '') + b1('cancela', 'Listo', 'Volver a editar');
    else if(!n) h = '<span class="t">Editar</span>' + (dedo() ? 'Toca un texto y luego «Cambiar».' : 'Toca un texto, una imagen o una línea para moverlo. Con doble clic en un texto, lo cambias. Para elegir varios, encierra con el mouse.');
    else {
      var cl = S.map(claseDe), tt = cl.every(function(x){ return x === 'txt'; }), r = S[0], it = comoItem(r);
      if(tt){ d = datosTxt(); h = (n === 1 ? b1('escribe', '✏️ Cambiar', 'También con doble clic', false, 'pri') + (d.o && E.hoja.parrafo(d.o.id, sinEste(d.o.id)) ? b1('parrafo', ic('par') + 'Párrafo', 'Edita el párrafo completo: las líneas se acomodan solas') : '') : '<span class="t">' + n + ' textos</span>' + b1('une', ic('par') + 'Unir en un párrafo', 'Los vuelve un solo texto')) + barraTxt(d) + '<span class="sep"></span>' + '<span title="Resaltar">Resaltar</span>' + pal('resalta', '', PRES).replace(/<input.*$/, '</span>') + com(); }
      else if(n === 1 && cl[0] === 'img' && it && it.t === 'org' && E.hoja.porId[it.o].es) h = '<span class="t">Firma, sello o dibujo</span>' + b1('copia', ic('zona') + 'Copiar', 'Copiar para pegarla en esta u otra hoja (Ctrl+C, Ctrl+V)') + opac(it) + com();
      else if(n === 1 && cl[0] === 'img') h = '<span class="t">Imagen</span>' + b1('sinfondo', ic('firma') + 'Quitar papel', 'Quita el fondo blanco: queda solo el trazo de la firma o el sello') + b1('recimg', ic('rec') + 'Recortar', 'Recortar la imagen') + (it && it.rec ? b1('rec-quita', 'Quitar recorte', 'Vuelve la imagen completa') : '') + b1('img-cambia', ic('img') + 'Cambiar', 'Pone otra imagen en el mismo lugar') + b1('g90', ic('giro') + 'Girar', 'Gira la imagen 90°') + b1('esp', '⇋ Voltear', 'Voltea la imagen') + opac(it) + com();
      else if(n === 1 && cl[0] === 'forma') h = '<span class="t">Dibujo</span>' + (it.bor ? 'Línea ' + pal('fbor', it.bor) + grosor(it.gr) : '') + (it.k === 'rect' || it.k === 'elipse' ? relleno(it.rel) : '') + opac(it) + com();
      else if(n === 1 && cl[0] === 'marca') h = '<span class="t">' + { res: 'Resaltado', sub: 'Subrayado', tac: 'Tachado' }[it.k] + '</span>' + pal('mcol', it.col, it.k === 'res' ? PRES : null) + b1('borra', ic('quita') + 'Quitar', 'Quitar (Supr)', false, 'pel');
      else if(n === 1 && cl[0] === 'fig'){ var o = E.hoja.porId[it.o]; h = '<span class="t">' + (o.rel && !o.bor ? 'Fondo o línea' : 'Dibujo') + '</span>' + (trazosDe(r).length > 1 ? b1('trazos', ic('firma') + 'Elegir todo el trazo', 'Elige todas las partes de esta firma o dibujo') : '') + (o.rel ? 'Relleno ' + pal('figr', it.colR || o.colR) : '') + (o.bor ? 'Línea ' + pal('figb', it.colB || o.colB) : '') + com(); }
      else if(n === 1 && cl[0] === 'anot') h = '<span class="t">Nota, sello o casilla</span>' + b1('borra', ic('quita') + 'Borrar', 'Borrar (Supr)', false, 'pel');
      else h = '<span class="t">' + n + ' elementos</span>' + b1('copia', ic('zona') + 'Copiar', 'Copiar (Ctrl+C)') + com();
      if(n > 1) h += '<span class="sep"></span>Alinear ' + [['x0', '⇤', 'A la izquierda'], ['xc', '↔', 'Al centro'], ['x1', '⇥', 'A la derecha'], ['y0', '⤒', 'Arriba'], ['y1', '⤓', 'Abajo']].map(function(a){ return b1('ali-' + a[0], a[1], a[2]); }).join('');
    }
    c.innerHTML = h;
  }
  function sinEste(id){ var q = clon((pag().ed || {}).q || {}); delete q[id]; return q; }
  function grosor(g){ return '<select class="pe-in" data-pes="gr" aria-label="Grosor">' + [.5, 1, 1.5, 2, 3, 5, 8].map(function(x){ return '<option value="' + x + '"' + (x === +g ? ' selected' : '') + '>' + x + ' pt</option>'; }).join('') + '</select>'; }
  function relleno(c){ return '<span>Relleno</span>' + b1('rel0', 'Sin', 'Sin relleno', !c) + pal('rel', c); }
  function opac(it){ var o = Math.round((it && it.op != null ? it.op : 1) * 100); return '<select class="pe-in" data-pes="op" aria-label="Transparencia">' + [100, 80, 60, 40, 20].map(function(x){ return '<option value="' + x + '"' + (x === o ? ' selected' : '') + '>' + (x === 100 ? 'Sólido' : x + ' %') + '</option>'; }).join('') + '</select>'; }

  /* ══ ACCIONES ══ */
  function pantAUser(S){ return M.mul(M.mul(E.V, S), M.inv(E.V)); }   /* un movimiento en la pantalla, en medidas de la hoja */
  function mueveSel(S, sin){
    var D = pantAUser(S), R = E.sel.slice(), dentro = sin ? [] : marcasDe(R); cambia(function(ed){ R.concat(dentro).forEach(function(r){ if(r[0] === 'a'){ var k = r.slice(1); ed.an[k] = M.mul(ed.an[k] || M.ID, D); return; } var it = toma(ed, r); if(it) it.m = M.mul(it.m || M.ID, D); }); });
  }
  /* el resaltado o subrayado que está sobre un texto se va con él */
  function marcasDe(R){ var T = R.map(enP).filter(function(o){ return o && o.t === 'txt'; }); if(!T.length) return []; return E.obs.filter(function(o){ return o.t === 'marca' && R.indexOf(o.r) < 0 && T.some(function(t){ var c = M.cruza(o.b, [t.b[0] - 3, t.b[1] - 3, t.b[2] + 3, t.b[3] + 3]); return c[2] > c[0] && c[3] > c[1] && area(c) > area(o.b) * .75; }); }).map(function(o){ return o.r; }); }
  function borraSel(){ if(!E.sel.length) return; var R = E.sel.concat(marcasDe(E.sel)); E.sel = []; cambia(function(ed){ R.forEach(function(r){ if(r[0] === 'a') ed.an[r.slice(1)] = 'x'; else if(r[0] === 'o') ed.q[r.slice(1)] = 1; else ed.it = ed.it.filter(function(x){ return 'i' + x.id !== r; }); }); }); X.aviso(R.length === 1 ? 'Borrado. Con «Deshacer» vuelve.' : 'Se borraron ' + R.length + ' elementos. Con «Deshacer» vuelven.', 'ok'); }
  function duplicaSel(dx, dy){ var R = E.sel.filter(function(r){ return r[0] !== 'a'; }); if(!R.length) return; var D = pantAUser([1, 0, 0, 1, dx == null ? 14 : dx, dy == null ? 14 : dy]), N = []; cambia(function(ed){ R.forEach(function(r){ var it = clon(comoItem(r)); it.id = nid(); it.m = M.mul(it.m || M.ID, D); if(it.t === 'org' && !it.z) it.z = 'frente'; ed.it.push(it); N.push('i' + it.id); }); E.sel = N; }); }
  function copiaSel(){ var R = E.sel.filter(function(r){ return r[0] !== 'a'; }); if(!R.length) return ''; var pg = pag(), b = cajaSel(), L1 = R.map(function(r){ return clon(comoItem(r)); }); var solo = L1.some(function(x){ return x.t === 'org' && E.hoja.porId[x.o].t !== 'txt'; });
    E.clip = { k: pg.fuenteIdx + ':' + pg.pageIdx, L: L1.map(function(x){ return { mismo: x, otro: otraHoja(x) }; }), ts: nid(), n: 0 }; if(solo) (R.length === 1 && dePapel(L1[0]) ? dePapel(L1[0])(b) : zonaImg(b)).then(function(im){ if(E.clip) E.clip.foto = im; }); X.aviso(R.length === 1 ? 'Copiado: pégalo con Ctrl+V, en esta hoja o en otra.' : R.length + ' elementos copiados.', 'ok'); return R.map(textoDe).filter(Boolean).join('\n'); }
  function dePapel(it){ var o = it.t === 'org' && E.hoja.porId[it.o], C = E.hoja.foto; if(!o || !o.es || o.t !== 'img' || !C) return null; return function(b){ return window.PDF_FOTO.trozo(C, o.es).then(function(z){ return guardaCanvas(window.PDF_FOTO.lienzo(z), true); }).then(function(im){ im.b = b; return im; }); }; }
  function textoDe(r){ var it = comoItem(r); if(!it) return ''; if(it.t === 'txt') return it.tx; if(it.t === 'org'){ var o = E.hoja.porId[it.o]; return o.t === 'txt' ? (it.tx == null ? o.tx : it.tx).trim() : ''; } return ''; }
  /* para pegar en otra hoja: el texto va con una letra de siempre */
  function otraHoja(x){ x = clon(x); if(x.t === 'org'){ var o = E.hoja.porId[x.o]; if(o.t !== 'txt') return null; return aCaja(x, sale(o.f.gen)); } if(x.t === 'txt' && /^o:/.test(x.fam)){ var o2 = E.hoja.porId[+x.fam.slice(2)]; x.fam = o2 ? sale(o2.f.gen) : 'H'; } return x; }
  function sale(g){ return { a: 'H', t: 'T', c: 'C' }[g] || g; }
  function pega(){ var C = E.clip, pg = pag(); if(!C) return; C.n++; var igual = C.k === pg.fuenteIdx + ':' + pg.pageIdx, D = pantAUser([1, 0, 0, 1, igual ? 14 * C.n : 0, igual ? 14 * C.n : 0]), N = [];
    if(!igual && C.L.some(function(x){ return !x.otro; })){ if(C.foto) poneImagen(C.foto.id, C.foto.b); return; }
    cambia(function(ed){ C.L.forEach(function(x){ var it = clon(igual ? x.mismo : x.otro); it.id = nid(); it.m = M.mul(it.m || M.ID, D); if(it.t === 'org') it.z = 'frente'; ed.it.push(it); N.push('i' + it.id); }); E.sel = N; }); }
  /* un texto del PDF pasa a ser una caja de texto (varias líneas, otra letra…), en el mismo sitio */
  function aCaja(it, fam){ var o = E.hoja.porId[it.o], hx = Math.hypot(o.R[0], o.R[1]), c = E.hoja.coloca(it), f = o.f, asc = fam === 'doc' ? Math.max(.72, f.asc) : .8, R1 = [o.R[0]/hx, o.R[1]/hx, o.R[2]/o.tam, o.R[3]/o.tam, 0, 0], p = M.pto(o.R, c.x0, asc); R1[4] = p[0]; R1[5] = p[1];
    return { id: it.id || nid(), t: 'txt', tx: it.tx == null ? o.tx.replace(/\s+$/, '') : it.tx, fam: fam === 'doc' ? 'o:' + o.id : fam, tam: o.tam, b: it.b == null ? o.b : it.b, i: it.i == null ? o.i : it.i, u: it.u, ta: it.ta, col: it.col || o.col || '#000000', tr: it.tr, al: 'i', an: 0, m: M.mul(R1, it.m || M.ID) }; }
  function cambiaEn(ed, viejo, nuevo){ nuevo.id = viejo.id; ed.it[ed.it.indexOf(viejo)] = nuevo; return nuevo; }
  function escala(it, k){ /* el tamaño de la letra, sin moverla de su línea */ if(it.t === 'txt'){ it.tam = Math.max(2, Math.round(it.tam * k * 100) / 100); if(it.an) it.an *= k; return; } var o = E.hoja.porId[it.o], c = E.hoja.coloca(it), p = M.pto(M.mul(o.R, it.m || M.ID), c.x0, 0); it.m = M.mul(it.m || M.ID, [k, 0, 0, k, p[0] * (1 - k), p[1] * (1 - k)]); }
  /* aplica algo a un texto; si hay un pedazo marcado mientras se escribe, solo a ese pedazo */
  function estilo(k, v){
    if(E.h === 'txt' && !E.edt){ E.tn[k] = v; fmt(); return; }
    if(E.edt){ var ta = E.edt.ta, a = ta.selectionStart, z = ta.selectionEnd; if(a !== z && !(a === 0 && z === ta.value.length)){ E.edt.it.tr = (E.edt.it.tr || []).concat([{ a: a, z: z }]); E.edt.it.tr[E.edt.it.tr.length - 1][k] = v; E.edt.tr = true; E.edt.base = ta.value; cierraTexto(true); return; } E.edt.it[k] = v; if(E.edt.it.tr) E.edt.it.tr.forEach(function(t){ delete t[k]; }); E.edt.toco = true; vistete(); fmt(); ta.focus(); return; }
    conSel(function(it){ if(claseDe('i' + it.id) !== 'txt') return; it[k] = v; if(it.tr) it.tr.forEach(function(t){ delete t[k]; }); });
  }
  function accion(a, b, ev){
    var c = b && b.getAttribute('data-c'), d, r = E.sel[0], P = X.ST.paginas, pg = pag();
    if(/^h-/.test(a)){ var k = a.slice(2); if(E.edt) cierraTexto(true); if((k === 'res' || k === 'sub' || k === 'tac') && E.h === 'sel' && E.sel.some(esTexto)) marcaSel(k); herr(E.h === k && k !== 'sel' ? 'sel' : k); return; }
    if(E.edt && ['listo', 'b', 'i', 'u', 'ta', 'col', 'tam+', 'tam-', 'al-i', 'al-c', 'al-d', 'al-j'].indexOf(a) < 0) cierraTexto(true);
    switch(a){
      case 'mini': E.mini = !E.mini; $('pe-mini').hidden = !E.mini; E.vmini = ''; minis(); pie(); repinta(); return;
      case 'ant': ir(E.i - 1); return; case 'sig': ir(E.i + 1); return;
      case 'mas': case 'menos': zoom(a === 'mas' ? 1.25 : .8); return; case 'ajusta': E.zoom = 0; repinta(); return;
      case 'cancela': E.rc = null; herr('sel'); return; case 'listo': cierraTexto(true); return;
      case 'baja': X.descarga(); return;
      case 'dup': X.guarda(); var cp = clon(pg); cp.uid = X.uid(); cp.sel = false; P.splice(E.i + 1, 0, cp); E.uid = cp.uid; E.i++; X.refresca(); X.aviso('Hoja duplicada: estás en la copia.', 'ok'); return;
      case 'giro': X.guarda(); pg.rot = (pg.rot + 90) % 360; X.refresca(); return;
      case 'quita': if(P.length < 2){ X.vaciar(); return; } X.guarda(); P.splice(E.i, 1); E.sel = []; E.i = Math.min(E.i, P.length - 1); E.uid = pag().uid; X.refresca(); X.aviso('Hoja quitada. Con «Deshacer» vuelve.', 'ok'); return;
      case 'img': E.fimg = ''; $('pe-fimg').click(); return; case 'img-cambia': E.fimg = r; $('pe-fimg').click(); return; case 'firma': dlgFirma(); return;
      case 'busca': E.bus = E.bus ? null : { t: '', p: '', L: [], k: -1 }; fmt(); if(E.bus){ var bi = $('pe-bus'); if(bi) bi.focus(); } return; case 'bus-x': E.bus = null; fmt(); return; case 'bus-s': busca(1); return; case 'bus-1': cambiaUno(); return; case 'bus-t': cambiaTodos(); return;
      case 'b': case 'i': case 'u': case 'ta': if(E.h === 'txt' && !E.edt) estilo(a, !E.tn[a]); else { d = datosTxt(); if(d) estilo(a, !d[a]); } return;
      case 'col': estilo('col', c); return;
      case 'tam+': case 'tam-': if(E.h === 'txt' && !E.edt){ E.tn.tam = Math.max(4, E.tn.tam + (a === 'tam+' ? 1 : -1)); fmt(); return; } d = datosTxt(); if(d) tamano(Math.max(2, Math.round(d.tam) + (a === 'tam+' ? 1 : -1))); return;
      case 'al-i': case 'al-c': case 'al-d': case 'al-j': estilo('al', a.slice(3)); return;
      case 'escribe': if(r) escribe(r); return; case 'parrafo': parrafo(r); return; case 'une': une(); return;
      case 'resalta': marcaSel('res', c); return;
      case 'colh': E.col[E.h] = c; fmt(); return; case 'bor': E.col.bor = c; fmt(); return;
      case 'rel': case 'rel0': if(E.h !== 'sel'){ E.col.rel = a === 'rel0' ? '' : c; fmt(); } else conSel(function(it){ it.rel = a === 'rel0' ? '' : c; if(!it.rel && !it.bor) it.bor = '#000000'; }); return;
      case 'fbor': conSel(function(it){ it.bor = c; }); return; case 'mcol': conSel(function(it){ it.col = c; }); return; case 'figr': conSel(function(it){ it.colR = c; }); return; case 'figb': conSel(function(it){ it.colB = c; }); return;
      case 'duplica': duplicaSel(); return; case 'copia': copiaSel(); return; case 'ocr': lee(true); return; case 'sinfondo': sinPapel(r); return; case 'trazos': E.sel = trazosDe(r); sobre(); fmt(); return; case 'borra': borraSel(); return;
      case 'frente': case 'fondo': conSel(function(it, ed){ it.z = a; ed.it.splice(ed.it.indexOf(it), 1); if(a === 'fondo') ed.it.unshift(it); else ed.it.push(it); }); return;
      case 'g90': giraSel(90); return; case 'esp': d = enP(r); if(d){ var cx = (d.b[0] + d.b[2]) / 2; mueveSel([-1, 0, 0, 1, 2 * cx, 0]); } return;
      case 'recimg': recImg(); return; case 'rec-quita': conSel(function(it){ it.rec = null; }); return; case 'rei-ok': recImgOk(); return;
      case 'rec-auto': recAuto(); return; case 'rec-ok': recOk(($('pe-rec-a') || {}).value === 'todas'); return; case 'rec-no': E.rc = null; E.h = 'sel'; cambia(function(ed){ ed.corte = null; }); X.cinta(); return;
      case 'zona-toda': d = [0, 0, E.vp.width, E.vp.height]; zonaImg(d).then(function(im){ poneImagen(im.id, [d[2] * .25, d[3] * .25, d[2] * .75, d[3] * .75]); herr('sel', true); }); return;
    }
    if(/^ali-/.test(a)) alinea(a.slice(4));
  }
  function tamano(t){ if(!(t >= 2)) return; if(E.h === 'txt' && !E.edt){ E.tn.tam = t; return; } var d = datosTxt(); if(!d) return; if(E.edt){ escala(E.edt.it, t / d.tam); E.edt.toco = true; vistete(); fmt(); return; } conSel(function(it){ if(claseDe('i' + it.id) !== 'txt') return; var o = it.t === 'org' ? E.hoja.porId[it.o] : null, m = it.m || M.ID; escala(it, t / ((o ? o.tam : it.tam) * Math.sqrt(Math.abs(m[0]*m[3] - m[1]*m[2])))); }); }
  function conLetras(fn){ var F = window.PDF_FOTO; if(F && F.listas()) return fn(); X.traeFoto().then(function(){ return window.PDF_FOTO.letras(); }).then(fn, function(e){ X.aviso(e && e.message || String(e), 'mal'); }); }
  function familia(f, ya){ if(NUEVAS.test(f) && !ya){ conLetras(function(){ familia(f, true); }); return; } if(E.h === 'txt' && !E.edt){ E.tn.fam = f; return; } var fn = function(it, ed){ var o = it.t === 'org' ? E.hoja.porId[it.o] : null; if(o){ if(o.t !== 'txt' || f === 'doc') return it; return aCaja(it, f); } if(it.t !== 'txt') return it; if(f !== 'doc') it.fam = f; else if(it.fo) it.fam = it.fo; return it; };
    if(E.edt){ var old = E.edt.it; if(/^o:/.test(old.fam || '')) old.fo = old.fam; old.tx = E.edt.ta.value; E.edt.it = fn(old); E.edt.toco = true; vistete(); fmt(); return; }
    conSel(function(it, ed){ if(/^o:/.test(it.fam || '')) it.fo = it.fam; var n = fn(it); if(n !== it) cambiaEn(ed, it, n); }); }
  function giraSel(g){ var o = enP(E.sel[0]); if(!o) return; var cx = (o.b[0] + o.b[2]) / 2, cy = (o.b[1] + o.b[3]) / 2; mueveSel(giro(g, cx, cy)); }
  function giro(g, cx, cy){ var a = g * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy]; }
  function alinea(k){ var b = cajaSel(), R = E.sel.slice(); if(!b) return; cambia(function(ed){ R.forEach(function(r){ var o = enP(r); if(!o || r[0] === 'a') return; var dx = 0, dy = 0; if(k === 'x0') dx = b[0] - o.b[0]; if(k === 'x1') dx = b[2] - o.b[2]; if(k === 'xc') dx = (b[0] + b[2] - o.b[0] - o.b[2]) / 2; if(k === 'y0') dy = b[1] - o.b[1]; if(k === 'y1') dy = b[3] - o.b[3]; var it = toma(ed, r); if(it) it.m = M.mul(it.m || M.ID, pantAUser([1, 0, 0, 1, dx, dy])); }); }); }
  function marcaSel(k, c){ var Q = E.sel.filter(esTexto).map(function(r){ var it = comoItem(r), H = E.hoja; if(it.t === 'txt'){ var L1 = {}, out = []; H.letras(it).forEach(function(g){ (L1[g.l] = L1[g.l] || []).push(g.q); }); for(var n in L1) out.push(tira(L1[n])); return out; } return [H.cuadro(it)]; }); cambia(function(ed){ Q.forEach(function(q){ ed.it.push({ id: nid(), t: 'marca', k: k, qs: q, col: c || E.col[k], m: [1, 0, 0, 1, 0, 0] }); }); }); }
  function tira(Q){ return [Q[0][0], Q[Q.length-1][1], Q[Q.length-1][2], Q[0][3]]; }
  function herr(k, quieto){ E.h = k; if(k !== 'sel') { E.sel = []; } E.rc = null; X.cinta(); if(k === 'rec'){ repinta(); return; } if(!quieto){ sobre(); fmt(); } if(E.vRec){ E.vRec = false; repinta(); } }
  function zoom(k, ev){ var sc = $('pe-sc'), a = E.esc || 1, n = Math.max(.3, Math.min(6, a * k)), r = sc.getBoundingClientRect(), px = ev ? ev.clientX - r.left : r.width / 2, py = ev ? ev.clientY - r.top : r.height / 2, fx = (sc.scrollLeft + px) / Math.max(1, sc.scrollWidth), fy = (sc.scrollTop + py) / Math.max(1, sc.scrollHeight); if(n === a) return; E.zoom = n; repinta().then(function(){ sc.scrollLeft = fx * sc.scrollWidth - px; sc.scrollTop = fy * sc.scrollHeight - py; }); }

  /* ══ ESCRIBIR SOBRE LA HOJA ══ */
  function parrafo(r){
    var it = comoItem(r); if(!it || it.t !== 'org') return; var p = E.hoja.parrafo(it.o, sinEste(it.o)); if(!p) return; p.it.id = nid();
    abreTexto(p.it, { quita: p.ids.map(function(x){ return 'o' + x; }).concat(r[0] === 'i' ? [r] : []) });
  }
  function une(){ var L1 = E.sel.filter(esTexto).map(function(r){ var o = enP(r); return { r: r, it: comoItem(r), b: o.b }; }).sort(function(a, b){ return Math.abs(a.b[1] - b.b[1]) < (a.b[3] - a.b[1]) * .5 ? a.b[0] - b.b[0] : a.b[1] - b.b[1]; }); if(L1.length < 2) return; var p = L1[0], c = p.it.t === 'org' ? aCaja(p.it, 'doc') : clon(p.it), tx = '', ant = null; L1.forEach(function(x){ var t = textoDe(x.r).trim(); if(ant && Math.abs(ant.b[1] - x.b[1]) > (x.b[3] - x.b[1]) * .5 && x.b[1] - ant.b[3] > (x.b[3] - x.b[1]) * .9) tx += '\n'; tx += (tx && !/\n$/.test(tx) ? ' ' : '') + t; ant = x; });
    var B = M.caja([].concat.apply([], L1.map(function(x){ return [[x.b[0], x.b[1]], [x.b[2], x.b[3]]]; }))), k = Math.hypot(c.m[0], c.m[1]) * E.esc; c.id = nid(); c.tx = tx; c.tr = null; c.an = (B[2] - B[0]) / k + c.tam * .1; if(L1.length > 1 && L1[1].b[1] > p.b[1]) c.lh = Math.max(1, Math.min(2.5, (L1[1].b[1] - p.b[1]) / (c.tam * k))); c.m = M.mul(c.m, pantAUser([1, 0, 0, 1, B[0] - p.b[0], 0])); abreTexto(c, { quita: L1.map(function(x){ return x.r; }) }); }
  function escribe(r, pto1){ var it = comoItem(r); if(!it || claseDe(r) !== 'txt') return; it = clon(it); if(!it.id) it.id = nid(); E.sel = [r]; var d = datosTxt();
    if(window.innerWidth <= 760 && d && d.tam * E.esc < 12){ E.zoom = Math.min(4, 15 / d.tam); repinta().then(function(){ centra(r); abreTexto(it, { de: r }); }); return; }   /* en el celular la hoja se acerca para poder leer lo que se escribe */
    abreTexto(it, { de: r, p: pto1 }); }
  function centra(r){ var o = enP(r), sc = $('pe-sc'), pa = $('pe-pa'); if(!o) return; sc.scrollLeft = Math.max(0, pa.offsetLeft - sc.offsetLeft + o.b[0] - 24); sc.scrollTop = Math.max(0, pa.offsetTop - sc.offsetTop + o.b[1] - sc.clientHeight / 3); }
  function matCss(e){   /* de la caja (en puntos, hacia abajo) a la pantalla */
    var it = e.it, m = it.m || M.ID; if(it.t === 'txt') return M.mul(M.mul([1, 0, 0, -1, 0, 0], m), E.V);
    var o = E.hoja.porId[it.o], hx = Math.hypot(o.R[0], o.R[1]), c0 = E.hoja.coloca(it).x0, R1 = [o.R[0]/o.tam, o.R[1]/o.tam, o.R[2]/o.tam, o.R[3]/o.tam, o.R[4], o.R[5]]; return M.mul(M.mul(M.mul([1, 0, 0, -1, c0 * o.tam, o.f.asc * o.tam], R1), m), E.V);
  }
  function abreTexto(it, op){
    if(E.edt) cierraTexto(true); E.sel = op.de ? [op.de] : []; var ta = document.createElement('textarea'), o = it.t === 'org' ? E.hoja.porId[it.o] : null; ta.className = 'pe-ta'; ta.spellcheck = false; ta.setAttribute('aria-label', 'Texto');
    ta.value = it.t === 'txt' ? it.tx : (it.tx == null ? o.tx.replace(/\s+$/, '') : it.tx); E.edt = { it: it, ta: ta, op: op, v0: ta.value, toco: !!op.quita || !!op.nuevo };
    var qs = (op.quita || (op.de ? [op.de] : [])).map(enP).filter(Boolean), B = qs.length ? M.caja([].concat.apply([], qs.map(function(x){ return [[x.b[0], x.b[1]], [x.b[2], x.b[3]]]; }))) : null; E.edt.bg = B ? fondoDe(B) : 'transparent';
    sobre(); if(B && (op.quita || (op.de && !op.nuevo))){ var tp = div('pe-tapa', [B[0] - 1, B[1] - 1, B[2] + 1, B[3] + 1]); tp.style.cssText += ';position:absolute;background:' + E.edt.bg; E.edt.tapa = tp; } $('pe-ov').appendChild(ta); vistete(); fmt();
    ta.oninput = function(){ mide(); }; ta.onkeydown = function(ev){ ev.stopPropagation(); if(ev.key === 'Escape'){ ev.preventDefault(); cierraTexto(false); } else if(ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)){ ev.preventDefault(); cierraTexto(true); } else if((ev.ctrlKey || ev.metaKey) && /^[biu]$/i.test(ev.key)){ ev.preventDefault(); accion(ev.key.toLowerCase()); } };
    ['pointerdown', 'mousedown', 'dblclick', 'click'].forEach(function(t){ ta.addEventListener(t, function(ev){ ev.stopPropagation(); }); });
    ta.focus({ preventScroll: true }); if(op.nuevo || op.todo) ta.select(); else { var n = ta.value.length; if(op.p){ var L1 = E.hoja.letras(it), bx = n, md = 1e9; if(it.t === 'org' && it.tx == null) L1.forEach(function(g, i){ var a = aP(g.q[0]), z = aP(g.q[1]), d = Math.abs((a[0] + z[0]) / 2 - op.p[0]); if(d < md){ md = d; bx = i + (op.p[0] > (a[0] + z[0]) / 2 ? 1 : 0); } }); var so = (it.t === 'org' && it.tx == null) ? posReal(o, bx) : n; ta.setSelectionRange(so, so); } else ta.setSelectionRange(n, n); }
  }
  function posReal(o, k){ var c = 0, v = 0; for(var i = 0; i < o.gl.length; i++){ if(v >= k) break; if(o.gl[i].u.trim()) v++; c += o.gl[i].u.length; } return c; }
  function cssLetra(it){ var o = it.t === 'org' ? E.hoja.porId[it.o] : (/^o:/.test(it.fam || '') ? E.hoja.porId[+it.fam.slice(2)] : null); return o && o.es ? CSSF[o.f.gen] : o ? '"' + o.f.fam.replace(/"/g, '') + '", "' + o.f.nom.replace(/"/g, '') + '", ' + CSSF[o.f.gen] : CSSF[it.fam] || CSSF.H; }
  function vistete(){
    var e = E.edt; if(!e) return; var ta = e.ta, it = e.it, d = datosTxt(), o = d.o, tam = o ? o.tam : it.tam; e.tam = tam; ta.style.fontFamily = cssLetra(it); ta.style.fontSize = tam + 'px'; ta.style.fontWeight = d.b ? '700' : '400'; ta.style.fontStyle = d.i ? 'italic' : 'normal'; ta.style.textDecoration = [d.u ? 'underline' : '', d.ta ? 'line-through' : ''].join(' ').trim() || 'none'; ta.style.color = d.col; ta.style.background = e.op.nuevo ? 'rgba(255,255,255,.75)' : e.bg; ta.style.textAlign = { i: 'left', c: 'center', d: 'right', j: 'justify' }[it.al || 'i'];
    var f = it.t === 'org' ? o.f.asc - o.f.des : (it.lh || 1.2); ta.style.lineHeight = (f * tam) + 'px'; ta.style.whiteSpace = it.an ? 'pre-wrap' : 'pre'; ta.style.letterSpacing = '0px';
    if(o || it.fam){ var cx = document.createElement('canvas').getContext('2d'); cx.font = (d.i ? 'italic ' : '') + (d.b ? '700 ' : '') + '100px ' + cssLetra(it); e.cx = cx; e.ls = 0; var t = it.t === 'org' ? (it.tx == null ? o.tx : it.tx) : it.tx.split('\n')[0], n = t.length; if(n > 1 && !it.an && !e.op.nuevo){ var c = it.t === 'org' ? E.hoja.coloca(it) : null, w = c ? (c.x1 - c.x0) * tam : E.hoja.arma(it).W; if(it.t === 'org' || t === it.tx) e.ls = Math.max(-.12 * tam, Math.min(.2 * tam, (w - cx.measureText(t).width / 100 * tam) / n)); } ta.style.letterSpacing = e.ls + 'px'; }
    var R = matCss(e); if(it.t === 'txt'){ var a = E.hoja.arma(it), g = (a.lh - (a.asc - a.des)) / 2 * tam; R = M.mul([1, 0, 0, 1, 0, -g], R); } ta.style.transform = 'matrix(' + R.map(function(v){ return +v.toFixed(5); }).join(',') + ')'; mide();
  }
  function mide(){ var e = E.edt; if(!e) return; var ta = e.ta, it = e.it, tam = e.tam; if(it.an){ ta.style.width = it.an + 'px'; ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; if(e.tapa && !e.op.nuevo) ta.style.minHeight = (parseFloat(e.tapa.style.height) / Math.max(.01, E.esc)) + 'px'; return; } var L1 = ta.value.split('\n'), w = 0; L1.forEach(function(l){ w = Math.max(w, e.cx.measureText(l).width / 100 * tam + l.length * e.ls); }); ta.style.width = (w + tam * .35 + 2) + 'px'; ta.style.height = (parseFloat(ta.style.lineHeight) * L1.length) + 'px'; }
  function cierraTexto(ok, fuera){
    var e = E.edt; if(!e) return; E.edt = null; var v = e.ta.value.replace(/\r/g, ''), it = e.it, op = e.op, o = it.t === 'org' ? E.hoja.porId[it.o] : null; e.ta.onblur = null; e.ta.remove(); if(e.tapa) e.tapa.remove();
    if(op.nuevo) E.h = 'sel';
    if(!ok || (!e.toco && !e.tr && v === e.v0) || (op.nuevo && !v.trim())){ if(fuera) E.sel = []; sobre(); fmt(); X.cinta(); return; }
    if(it.tr && v !== e.v0 && !e.tr) it.tr = corre(it.tr, e.v0, v);
    var cola = o && it.tx == null ? o.tx.slice(o.tx.replace(/\s+$/, '').length) : '';
    if(o && v.indexOf('\n') > -1){ it.tx = v; it = aCaja(it, 'doc'); } else if(it.t === 'txt') it.tx = v; else if(v !== e.v0) it.tx = v + cola;
    var falta = E.hoja[it.t === 'org' ? 'coloca' : 'arma'](it).falta;
    cambia(function(ed){
      var s = (op.quita || []).concat(op.de ? [op.de] : []), pos = -1; s.forEach(function(r){ if(r[0] === 'o') ed.q[r.slice(1)] = 1; else ed.it = ed.it.filter(function(x, i){ if('i' + x.id === r){ pos = i; return false; } return true; }); });
      if(!v.trim()){ E.sel = []; return; } if(pos >= 0) ed.it.splice(pos, 0, it); else ed.it.push(it); E.sel = fuera ? [] : ['i' + it.id];
    });
    X.cinta(); if(falta) X.aviso('Estos caracteres no se pueden escribir en el PDF y salieron como «?»: ' + Array.from(falta).filter(function(c, i, A){ return A.indexOf(c) === i; }).join(' '), 'mal');
  }
  /* si se cambió el texto, lo que estaba coloreado sigue en su palabra */
  function corre(tr, a, b){ var p = 0; while(p < a.length && p < b.length && a[p] === b[p]) p++; var s = 0; while(s < a.length - p && s < b.length - p && a[a.length-1-s] === b[b.length-1-s]) s++; var d = b.length - a.length, f = function(x){ return x <= p ? x : (x >= a.length - s ? x + d : Math.min(x, b.length - s)); }; return tr.map(function(t){ var n = clon(t); n.a = f(t.a); n.z = f(t.z); return n; }).filter(function(t){ return t.z > t.a; }); }

  /* ══ IMÁGENES Y FIRMA ══ */
  function leeImagen(f, op){ op = op || {};
    return new Promise(function(si, no){ var u = typeof f === 'string' ? f : URL.createObjectURL(f), im = new Image(); im.onload = function(){ if(typeof f !== 'string') URL.revokeObjectURL(u); si(im); }; im.onerror = function(){ no(new Error('Esa imagen no se puede abrir (usa JPG o PNG).')); }; im.src = u; }).then(function(im){
      var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, 2400 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height);
      if(op.firma) c = limpiaFirma(c); else { var D = null, alfa = false; if(!/jpe?g/i.test(f.type || '')){ D = x.getImageData(0, 0, c.width, c.height).data; for(var i = 3; i < D.length; i += 4 * 7) if(D[i] < 250){ alfa = true; break; } } op.png = alfa || (/png/i.test(f.type || '') && c.width * c.height < 900000); }
      return guardaCanvas(c, op.firma || op.png); });
  }
  function guardaCanvas(c, png){ return new Promise(function(si, no){ c.toBlob(function(b){ if(!b){ no(new Error('No se pudo preparar la imagen.')); return; } b.arrayBuffer().then(function(ab){ var id = nid(); X.imgs[id] = { bytes: new Uint8Array(ab), mime: png ? 'image/png' : 'image/jpeg', w: c.width, h: c.height }; si({ id: id, w: c.width, h: c.height, c: c }); }, no); }, png ? 'image/png' : 'image/jpeg', .9); }); }
  /* la foto de una firma en papel: se va el papel y queda el trazo */
  function limpiaFirma(c, ref){
    var x = c.getContext('2d', { willReadFrequently: true }), I = x.getImageData(0, 0, c.width, c.height), D = I.data, W = c.width, H = c.height, i, l, his = new Uint32Array(256), n = 0, ya = false; for(i = 0; i < D.length; i += 4){ if(D[i+3] < 200){ ya = true; } l = (D[i] * 3 + D[i+1] * 6 + D[i+2]) / 10 | 0; his[l]++; n++; }
    if(!ya){ var ac = 0, papel = 255; for(i = 255; i >= 0; i--){ ac += his[i]; if(ac > n * .5){ papel = i; break; } } var a1 = papel * .84, a0 = papel * .55; for(i = 0; i < D.length; i += 4){ l = (D[i] * 3 + D[i+1] * 6 + D[i+2]) / 10; var al = l >= a1 ? 0 : (l <= a0 ? 1 : (a1 - l) / (a1 - a0)); D[i+3] = Math.round(al * 255); } }
    var x0 = W, y0 = H, x1 = 0, y1 = 0; for(var y = 0; y < H; y++) for(var z = 0; z < W; z++) if(D[(y * W + z) * 4 + 3] > 60){ if(z < x0) x0 = z; if(z > x1) x1 = z; if(y < y0) y0 = y; if(y > y1) y1 = y; } if(x1 <= x0 || y1 <= y0) return c; x.putImageData(I, 0, 0);
    if(ref){ ref.x = x0 - 4; ref.y = y0 - 4; } var r = document.createElement('canvas'), p = 4; r.width = x1 - x0 + 1 + 2 * p; r.height = y1 - y0 + 1 + 2 * p; r.getContext('2d').drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, p, p, x1 - x0 + 1, y1 - y0 + 1); return r;
  }
  function poneImagen(id, b){ var it = { id: nid(), t: 'img', img: id, m: M.mul([b[2] - b[0], 0, 0, -(b[3] - b[1]), b[0], b[3]], M.inv(E.V)) }; E.h = 'sel'; E.sel = ['i' + it.id]; cambia(function(ed){ ed.it.push(it); E.sel = ['i' + it.id]; }); X.cinta(); }
  function centro(im, anchoPt){ var sc = $('pe-sc'), pa = $('pe-pa').getBoundingClientRect(), r = sc.getBoundingClientRect(), w = Math.min(anchoPt * E.esc, E.vp.width * .8), h = w * im.h / im.w; if(h > E.vp.height * .7){ h = E.vp.height * .7; w = h * im.w / im.h; } var cx = Math.max(w / 2, Math.min(E.vp.width - w / 2, (Math.max(r.left, pa.left) + Math.min(r.right, pa.right)) / 2 - pa.left)), cy = Math.max(h / 2, Math.min(E.vp.height - h / 2, (Math.max(r.top, pa.top) + Math.min(r.bottom, pa.bottom)) / 2 - pa.top)); return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]; }
  function traeImagenes(F, p){ var s = Promise.resolve(); Array.prototype.forEach.call(F, function(f, n){ s = s.then(function(){ return leeImagen(f).then(function(im){ var b = centro(im, 240); if(p) b = [p[0] - (b[2]-b[0])/2, p[1] - (b[3]-b[1])/2, p[0] + (b[2]-b[0])/2, p[1] + (b[3]-b[1])/2]; poneImagen(im.id, b.map(function(v){ return v + n * 16; })); }); }); }); return s.catch(function(e){ X.aviso(e.message || String(e), 'mal'); }); }
  function otraImagen(r, f){ leeImagen(f).then(function(im){ var o = enP(r); if(!o) return; var w = o.b[2] - o.b[0], h = o.b[3] - o.b[1], k = Math.min(w / im.w, h / im.h), W = im.w * k, H = im.h * k, cx = (o.b[0] + o.b[2]) / 2, cy = (o.b[1] + o.b[3]) / 2, it = { id: nid(), t: 'img', img: im.id, m: M.mul([W, 0, 0, -H, cx - W/2, cy + H/2], M.inv(E.V)) }; E.sel = []; cambia(function(ed){ if(r[0] === 'o') ed.q[r.slice(1)] = 1; else ed.it = ed.it.filter(function(x){ return 'i' + x.id !== r; }); ed.it.push(it); E.sel = ['i' + it.id]; }); }).catch(function(e){ X.aviso(e.message || String(e), 'mal'); }); }
  function zonaImg(b){ var pg = pag(); b = [Math.max(0, b[0]), Math.max(0, b[1]), Math.min(E.vp.width, b[2]), Math.min(E.vp.height, b[3])]; var e = E.esc; return X.pagina(pg).then(function(page){ var k = Math.min(3.2, 5200 / Math.max(b[2] - b[0], b[3] - b[1]) * e), vp = page.getViewport({ scale: k, rotation: (page.rotate + pg.rot) % 360, offsetX: -b[0] / e * k, offsetY: -b[1] / e * k }), c = document.createElement('canvas'); c.width = Math.max(1, Math.round((b[2] - b[0]) / e * k)); c.height = Math.max(1, Math.round((b[3] - b[1]) / e * k)); return page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise.then(function(){ return guardaCanvas(c, true); }); }).then(function(im){ im.b = b; return im; }); }
  /* las partes sueltas de una firma dibujada con líneas: las que se tocan entre sí */
  function trazosDe(r){ var o0 = enP(r); if(!o0) return []; var T = E.obs.filter(function(o){ if(o.t !== 'fig' || o.fondo) return false; var w = o.b[2] - o.b[0], h = o.b[3] - o.b[1]; return !((w < 2.5 || h < 2.5) && Math.max(w, h) > 60) && w < E.vp.width * .5 && h < E.vp.height * .4; }), S = [o0], cr = true; if(T.indexOf(o0) < 0 || T.length > 1500) return [r]; while(cr && S.length < 600){ cr = false; T.forEach(function(o){ if(S.indexOf(o) > -1) return; if(S.some(function(s){ return o.b[0] <= s.b[2] + 3 && o.b[2] >= s.b[0] - 3 && o.b[1] <= s.b[3] + 3 && o.b[3] >= s.b[1] - 3; })){ S.push(o); cr = true; } }); } return S.map(function(o){ return o.r; }); }
  /* a una firma que entró como foto con su papel blanco se le quita el papel, en el mismo sitio */
  function sinPapel(r){
    var o = enP(r), it = comoItem(r); if(!o || !it) return; var pg = pag(), e = E.esc, b = [Math.max(0, o.b[0]), Math.max(0, o.b[1]), Math.min(E.vp.width, o.b[2]), Math.min(E.vp.height, o.b[3])], q = {}; E.hoja.objs.forEach(function(z){ q[z.id] = 1; });
    var i2 = clon(it); i2.id = 'solo'; i2.op = null; var solo = { fuenteIdx: pg.fuenteIdx, pageIdx: pg.pageIdx, rot: pg.rot, uid: 'solo', ed: { v: nid(), q: q, it: [i2], an: {} } }; E.hoja.anots().forEach(function(a){ solo.ed.an[a.i] = 'x'; });
    X.pagina(solo).then(function(page){ var k = Math.min(4, 3000 / Math.max(b[2] - b[0], b[3] - b[1]) * e), vp = page.getViewport({ scale: k, rotation: (page.rotate + pg.rot) % 360, offsetX: -b[0] / e * k, offsetY: -b[1] / e * k }), c = document.createElement('canvas'); c.width = Math.max(1, Math.round((b[2] - b[0]) / e * k)); c.height = Math.max(1, Math.round((b[3] - b[1]) / e * k)); return page.render({ canvasContext: c.getContext('2d', { willReadFrequently: true }), viewport: vp }).promise.then(function(){ var z = {}, d = limpiaFirma(c, z); return guardaCanvas(d, true).then(function(im){ var s = e / k, x0 = b[0] + (z.x || 0) * s, y0 = b[1] + (z.y || 0) * s, n = { id: nid(), t: 'img', img: im.id, op: it.op, m: M.mul([im.w * s, 0, 0, -im.h * s, x0, y0 + im.h * s], M.inv(E.V)) }; E.sel = []; cambia(function(ed){ if(r[0] === 'o') ed.q[r.slice(1)] = 1; else ed.it = ed.it.filter(function(x){ return 'i' + x.id !== r; }); ed.it.push(n); E.sel = ['i' + n.id]; }); X.aviso('Listo: quedó solo el trazo, sin el papel.', 'ok'); }); }); }).catch(function(er){ X.aviso('No se pudo: ' + (er && er.message || er), 'mal'); });
  }
  /* lo que se encierra con «Tomar firma»: en una hoja escaneada se despega de verdad; en otra hoja, se copia sin su papel */
  function tomaZona(B){
    var H = E.hoja, C = H.foto; if(!C){ if(H.escaneada){ X.aviso('Espera a que termine de leerse la hoja.', 'info'); lee(false); return; }
      zonaImg(B).then(function(im){ var z = {}, d = limpiaFirma(im.c, z); return guardaCanvas(d, true).then(function(i2){ var s = (B[2] - B[0]) / im.w; poneImagen(i2.id, [B[0] + (z.x || 0) * s + 16, B[1] + (z.y || 0) * s + 16, B[0] + ((z.x || 0) + i2.w) * s + 16, B[1] + ((z.y || 0) + i2.h) * s + 16]); X.aviso('Copiada sin el papel: arrástrala a su lugar.', 'ok'); }); }).catch(function(er){ X.aviso(er && er.message || String(er), 'mal'); }); return; }
    var P1 = M.mul(M.inv(E.V), M.inv(C.P)), c = M.caja([M.pto(P1, B[0], B[1]), M.pto(P1, B[2], B[3])]); quitaFantasma();
    window.PDF_FOTO.zona(C, c, false).then(function(o){ return o || window.PDF_FOTO.zona(C, c, true); }).then(function(o){ if(!o){ X.aviso('Ahí no hay ningún trazo. Encierra la firma completa.', 'mal'); return; } H.ponFoto(C); var it = { id: nid(), t: 'org', o: o.id, m: [1, 0, 0, 1, 0, 0] }; E.h = 'sel'; cambia(function(ed){ ed.q[o.id] = 1; ed.it.push(it); E.sel = ['i' + it.id]; }); X.cinta(); X.aviso('Firma tomada: arrástrala, o duplícala con Ctrl+D.', 'ok'); }).catch(function(er){ X.aviso(er && er.message || String(er), 'mal'); });
  }
  function dlgFirma(){
    var g = document.createElement('div'); g.id = 'pe-dlg'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); g.setAttribute('aria-label', 'Tu firma'); var gu = ''; try{ gu = localStorage.getItem('sstp_pdf_firma') || ''; }catch(_e){} if(!/^data:image\/png;base64,/.test(gu)) gu = '';
    g.innerHTML = '<div><h3>Tu firma</h3>' + (gu ? '<p style="margin-bottom:4px">La que guardaste en este equipo:</p><div class="f" style="margin:0 0 12px"><button type="button" class="gu" data-f="usa"><img src="' + gu + '" alt="Tu firma guardada"></button><button type="button" class="pe-b" data-f="olvida">Olvidarla</button></div>' : '') + '<p>Dibújala aquí con el mouse o el dedo, o sube una foto de tu firma en papel: el fondo blanco se quita solo.</p><canvas class="fi" width="1040" height="400"></canvas><div class="f"><button type="button" class="pe-b" data-f="limpia">Limpiar</button><button type="button" class="pe-b" data-f="sube">' + ic('img') + 'Subir foto o imagen</button>' + pal('fcol', '#10264D', ['#10264D', '#000000', '#1155CC']) + '</div><div class="f"><label><input type="checkbox" id="pe-f-g"> Guardarla en este equipo para la próxima vez</label></div><p style="margin:10px 0 0;font-size:12.5px">Es la imagen de tu firma; no reemplaza a una firma digital con certificado.</p><div class="f" style="justify-content:flex-end"><button type="button" class="pe-b" data-f="no">Cancelar</button><button type="button" class="pe-b pri" data-f="pon">Poner en la hoja</button></div><input type="file" accept="image/*" hidden></div>';
    $('pdfe-modal').appendChild(g); var cv = g.querySelector('canvas'), x = cv.getContext('2d', { willReadFrequently: true }), tr = [], act = null, col = '#10264D', fi = g.querySelector('input[type=file]');
    var pt = function(ev){ var r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) * cv.width / r.width, (ev.clientY - r.top) * cv.height / r.height]; };
    var dib = function(){ x.clearRect(0, 0, cv.width, cv.height); x.strokeStyle = x.fillStyle = col; x.lineWidth = 5; x.lineCap = x.lineJoin = 'round'; tr.forEach(function(p){ x.beginPath(); if(p.length < 3){ x.arc(p[0][0], p[0][1], 3, 0, 7); x.fill(); return; } x.moveTo(p[0][0], p[0][1]); for(var i = 1; i < p.length - 1; i++) x.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i+1][0]) / 2, (p[i][1] + p[i+1][1]) / 2); x.stroke(); }); };
    cv.onpointerdown = function(ev){ act = [pt(ev)]; tr.push(act); try{ cv.setPointerCapture(ev.pointerId); }catch(_c){} dib(); }; cv.onpointermove = function(ev){ if(act){ act.push(pt(ev)); dib(); } }; cv.onpointerup = cv.onpointercancel = function(){ act = null; };
    var fin = function(im){ if(g.querySelector('#pe-f-g') && g.querySelector('#pe-f-g').checked) try{ localStorage.setItem('sstp_pdf_firma', im.c.toDataURL('image/png')); }catch(_s){} g.remove(); poneImagen(im.id, centro(im, 150)); }, mal = function(e){ X.aviso(e.message || String(e), 'mal'); };
    fi.onchange = function(){ if(fi.files[0]) leeImagen(fi.files[0], { firma: true }).then(fin, mal); };
    g.addEventListener('keydown', function(ev){ ev.stopPropagation(); if(ev.key === 'Escape') g.remove(); });
    g.addEventListener('change', function(ev){ if(ev.target.getAttribute('data-pec') === 'fcol'){ ev.stopPropagation(); col = ev.target.value; dib(); } });
    g.addEventListener('click', function(ev){ ev.stopPropagation(); if(ev.target === g){ g.remove(); return; } var c = ev.target.closest('[data-ped="fcol"]'); if(c){ col = c.getAttribute('data-c'); Array.prototype.forEach.call(g.querySelectorAll('[data-ped="fcol"]'), function(z){ z.classList.toggle('on', z === c); }); dib(); return; } var b = ev.target.closest('[data-f]'); if(!b) return; var a = b.getAttribute('data-f'); if(a === 'no') g.remove(); if(a === 'limpia'){ tr = []; dib(); } if(a === 'sube') fi.click(); if(a === 'olvida'){ try{ localStorage.removeItem('sstp_pdf_firma'); }catch(_r){} g.remove(); dlgFirma(); } if(a === 'usa') leeImagen(gu, { firma: true }).then(fin, mal); if(a === 'pon'){ if(!tr.length){ X.aviso('Dibuja tu firma o sube su foto.', 'mal'); return; } var c2 = limpiaFirma(cv); guardaCanvas(c2, true).then(fin, mal); } });
    setTimeout(function(){ var b = g.querySelector('[data-f="usa"],[data-f="sube"]'); if(b) b.focus(); }, 20);
  }

  /* ══ RECORTAR ══ la hoja (rec) o una imagen (recimg): E.rc = marco en la pantalla ══ */
  function recPinta(){
    if(E.h === 'rec' && !E.rc){ var ed = pag().ed || {}, b = ed.corte ? cajaP([[ed.corte[0], ed.corte[1]], [ed.corte[2], ed.corte[3]]]) : [0, 0, E.vp.width, E.vp.height]; E.rc = b; E.vRec = true; }
    if(!E.rc) return; var ca = div('pe-clipa'), d = div('pe-cor', [E.rc[0], E.rc[1], E.rc[2], E.rc[3]], ca); d.setAttribute('data-as', 'r-mueve'); var W = E.rc[2] - E.rc[0], H = E.rc[3] - E.rc[1], ov = $('pe-ov');
    [['nw', 0, 0, 'nwse-resize'], ['n', W/2, 0, 'ns-resize'], ['ne', W, 0, 'nesw-resize'], ['e', W, H/2, 'ew-resize'], ['se', W, H, 'nwse-resize'], ['s', W/2, H, 'ns-resize'], ['sw', 0, H, 'nesw-resize'], ['w', 0, H/2, 'ew-resize']].forEach(function(p){ var a = document.createElement('div'); a.className = 'pe-as'; a.style.zIndex = 5; a.setAttribute('data-as', 'r-' + p[0]); a.style.left = (E.rc[0] + p[1]) + 'px'; a.style.top = (E.rc[1] + p[2]) + 'px'; a.style.cursor = p[3]; ov.appendChild(a); });
  }
  function recAuto(){ var D = E.cv.getContext('2d').getImageData(0, 0, E.cv.width, E.cv.height), W = D.width, H = D.height, d = D.data, x0 = W, y0 = H, x1 = 0, y1 = 0; for(var y = 0; y < H; y++) for(var x = 0; x < W; x++){ var i = (y * W + x) * 4; if(d[i] < 244 || d[i+1] < 244 || d[i+2] < 244){ if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; } } if(x1 <= x0){ X.aviso('Esta hoja está en blanco.', 'mal'); return; } var p = 10; E.rc = [Math.max(0, x0 / E.dp - p), Math.max(0, y0 / E.dp - p), Math.min(E.vp.width, x1 / E.dp + p), Math.min(E.vp.height, y1 / E.dp + p)]; sobre(); }
  function recOk(todas){
    var r = E.rc, W = E.vp.width, H = E.vp.height; if(!r || r[2] - r[0] < 12 || r[3] - r[1] < 12) return; var f = [r[0] / W, r[1] / H, r[2] / W, r[3] / H], L1 = todas ? X.ST.paginas : [pag()]; if(f[0] < .002 && f[1] < .002 && f[2] > .998 && f[3] > .998){ X.aviso('Mueve los bordes del marco para recortar.', 'mal'); return; }
    X.guarda(); var s = Promise.resolve(); X.aviso('Recortando…', 'info');
    L1.forEach(function(pg){ s = s.then(function(){ return X.pagina(pg, true); }).then(function(page){ var vp = page.getViewport({ scale: 1, rotation: (page.rotate + pg.rot) % 360 }), I = M.inv(vp.transform), a = M.pto(I, f[0] * vp.width, f[1] * vp.height), b = M.pto(I, f[2] * vp.width, f[3] * vp.height), ed = edDe(pg); ed.corte = M.caja([a, b]); ed.v = nid(); }); });
    s.then(function(){ E.rc = null; E.h = 'sel'; E.vRec = false; E.zoom = 0; X.cinta(); repinta(); X.aviso(todas ? 'Se recortaron las ' + L1.length + ' hojas. Con «Deshacer» vuelven.' : 'Hoja recortada. Con «Deshacer» vuelve.', 'ok'); }, function(e){ X.aviso('No se pudo recortar: ' + e, 'mal'); });
  }
  function matImg(it){ if(it.t === 'img') return it.m; var o = E.hoja.porId[it.o]; return M.mul(o.st.ctm, it.m || M.ID); }
  function recImg(){ var r = E.sel[0], it = comoItem(r); if(!it) return; var m = M.mul(matImg(it), E.V); if(Math.min(Math.hypot(m[0], m[1]) && Math.abs(m[0] * m[1]) / (m[0]*m[0] + m[1]*m[1]), 1) > .002){ X.aviso('Para recortarla, primero deja la imagen derecha (sin inclinar).', 'mal'); return; } E.rcR = r; E.rc = enP(r).b.slice(); E.h = 'recimg'; sobre(); fmt(); }
  function recImgOk(){ var r = E.rcR, rc = E.rc, it0 = comoItem(r); if(!it0) return; var I = M.inv(M.mul(matImg(it0), E.V)), c = M.caja([M.pto(I, rc[0], rc[1]), M.pto(I, rc[2], rc[3])]), v = it0.rec || [0, 0, 1, 1]; c = M.cruza(c, v); if(c[2] - c[0] < .01 || c[3] - c[1] < .01) return; E.rc = null; E.h = 'sel'; E.sel = [r]; conSel(function(it){ it.rec = c.map(function(z){ return +z.toFixed(5); }); }); X.cinta(); }

  /* ══ BUSCAR Y CAMBIAR en todo el PDF ══ */
  function barraBusca(){ var b = E.bus; return '<span class="t">Buscar</span><input class="pe-in" id="pe-bus" style="width:170px" value="' + esc(b.t) + '" placeholder="Texto que buscas"><span>cambiar por</span><input class="pe-in" id="pe-pon" style="width:170px" value="' + esc(b.p) + '" placeholder="Texto nuevo">' + b1('bus-s', 'Siguiente', 'Va al siguiente (Enter)', false, 'pri') + b1('bus-1', 'Cambiar este', 'Cambia solo el que está marcado') + b1('bus-t', 'Cambiar todos', 'En todas las hojas') + '<span id="pe-bus-n">' + (b.n == null ? '' : (b.n ? (b.k + 1) + ' de ' + b.n : 'No está')) + '</span>' + b1('bus-x', '✕', 'Cerrar'); }
  function leeBus(){ var a = $('pe-bus'), p = $('pe-pon'); if(a) E.bus.t = a.value; if(p) E.bus.p = p.value; }
  function halla(){ var t = E.bus.t.toLowerCase(), P = X.ST.paginas, L1 = [], s = Promise.resolve(); if(!t) return Promise.resolve([]); var sin = 0; P.forEach(function(pg, i){ s = s.then(function(){ return X.hoja(pg); }).then(function(H){ if(!H.escaneada || H.foto || (X.foto(pg) || {}).mal) return H; if(++sin > 30) return H; /* una hoja escaneada se lee antes de buscar en ella */ return X.leeFoto(pg, function(p){ X.aviso('Leyendo la hoja escaneada ' + (i + 1) + ' de ' + P.length + '… ' + Math.round(p * 100) + ' %', 'info'); }).then(function(){ return X.hoja(pg); }, function(){ return H; }); }).then(function(H){ var ed = pg.ed || {}, q = ed.q || {}, m = function(r, tx, y, x){ if(tx.toLowerCase().indexOf(t) > -1) L1.push({ i: i, r: r, tx: tx, y: y, x: x }); }; H.objs.forEach(function(o){ if(o.t === 'txt' && !q[o.id] && !o.suelto) m('o' + o.id, o.tx, -o.cj[3], o.cj[0]); }); (ed.it || []).forEach(function(it){ var o = it.t === 'org' ? H.porId[it.o] : null, tx = it.t === 'txt' ? it.tx : (o && o.t === 'txt' ? (it.tx == null ? o.tx : it.tx) : null); if(tx == null) return; var c = M.caja(H.cuadro(it)); m('i' + it.id, tx, -c[3], c[0]); }); }); }); return s.then(function(){ return L1.sort(function(a, b){ return a.i - b.i || (Math.abs(a.y - b.y) > 4 ? a.y - b.y : a.x - b.x); }); }); }
  function busca(d){ leeBus(); if(!E.bus.t) return Promise.resolve(); return halla().then(function(L1){ var b = E.bus; if(!b) return; if(b.ult !== b.t){ b.ult = b.t; b.k = -1; L1.some(function(x, i){ if(x.i >= E.i){ b.k = i - 1; return true; } return false; }); } b.n = L1.length; b.L = L1; if(!L1.length){ b.k = -1; fmt(); return; } b.k = ((b.k + d) % L1.length + L1.length) % L1.length; var x = L1[b.k]; return (x.i === E.i ? Promise.resolve() : ir(x.i)).then(function(){ E.sel = [x.r]; sobre(); fmt(); muestra(x.r); var c = $('pe-bus'); if(c) c.focus({ preventScroll: true }); }); }); }
  function muestra(r){ var o = enP(r), sc = $('pe-sc'), pa = $('pe-pa'); if(!o) return; var y = pa.offsetTop - sc.offsetTop + o.b[1]; if(y < sc.scrollTop + 40 || y > sc.scrollTop + sc.clientHeight - 80) sc.scrollTop = Math.max(0, y - sc.clientHeight / 2); }
  function reemp(tx, a, b){ var l = tx.toLowerCase(), k = a.toLowerCase(), o = '', i = 0, j, n = 0; while((j = l.indexOf(k, i)) > -1){ o += tx.slice(i, j) + b; i = j + a.length; n++; } return { t: o + tx.slice(i), n: n }; }
  function ponTx(ed, x, a, b){ var it, r = x.r; if(r[0] === 'o'){ it = { id: nid(), t: 'org', o: +r.slice(1), m: [1, 0, 0, 1, 0, 0] }; ed.q[it.o] = 1; ed.it.push(it); } else it = ed.it.filter(function(z){ return 'i' + z.id === r; })[0]; if(!it) return 0; var n = reemp(x.tx, a, b); if(it.tr) it.tr = corre(it.tr, x.tx, n.t); it.tx = n.t; return n.n; }
  function cambiaUno(){ leeBus(); var b = E.bus, x = b.L && b.L[b.k]; if(!x || b.ult !== b.t || x.i !== E.i || !existe(x.r)){ busca(1); return; } E.sel = []; cambia(function(ed){ ponTx(ed, x, b.t, b.p); }); b.k--; busca(1); }
  function cambiaTodos(){ leeBus(); var b = E.bus; if(!b.t) return; halla().then(function(L1){ if(!L1.length){ b.n = 0; fmt(); return; } X.guarda(); var n = 0, T = {}; L1.forEach(function(x){ var pg = X.ST.paginas[x.i], ed = edDe(pg); ed.q = ed.q || {}; ed.it = ed.it || []; n += ponTx(ed, x, b.t, b.p); T[x.i] = pg; }); for(var k in T) T[k].ed.v = nid(); E.sel = []; b.n = null; b.ult = ''; fmt(); repinta(); X.aviso('Se cambió ' + n + (n === 1 ? ' vez' : ' veces') + ' en ' + Object.keys(T).length + (Object.keys(T).length === 1 ? ' hoja.' : ' hojas.'), 'ok'); }); }

  /* ══ EL MOUSE, EL DEDO Y EL TECLADO ══ */
  function engancha(body){
    var ov = $('pe-ov'), sc = $('pe-sc'), g = null;   /* g: el gesto en curso */
    var hov = null, quitaHov = function(){ if(hov){ hov.remove(); hov = null; } };
    ov.addEventListener('pointermove', function(ev){ if(g || E.edt || E.h !== 'sel' || ev.pointerType === 'touch'){ if(E.h !== 'sel') quitaHov(); return; } if(ev.target !== ov && ev.target !== hov){ quitaHov(); return; } var p = xy(ev), o = toca(p[0], p[1]); quitaHov(); ov.classList.toggle('mov', !!o); if(o) hov = div('pe-hv', [o.b[0] - 2, o.b[1] - 2, o.b[2] + 2, o.b[3] + 2]); });
    ov.addEventListener('pointerleave', quitaHov);
    ov.addEventListener('pointerdown', function(ev){
      if(ev.button || !E.vp || !E.hoja) return; if(E.edt){ cierraTexto(true, true); ev.preventDefault(); return; } quitaHov(); sc.focus({ preventScroll: true }); var p = xy(ev), as = ev.target.getAttribute && ev.target.getAttribute('data-as'), t = ev.pointerType === 'touch';
      g = { p0: p, p: p, as: as, t: t, id: ev.pointerId };
      if(as){ g.k = as.slice(0, 2) === 'r-' ? 'rec' : (as === 'mueve' ? 'mueve' : (as === 'gi' ? 'gira' : (/^p\d/.test(as) ? 'punta' : 'escala'))); if(g.k === 'mueve'){ var enc = toca(p[0], p[1]); if(ev.shiftKey && enc && E.sel.length > 1){ E.sel = E.sel.filter(function(r){ return r !== enc.r; }); sobre(); fmt(); g = null; return; } g.dentro = enc; } if(g.k === 'rec') g.rc = E.rc.slice(); }
      else if(E.h === 'sel'){ var o = toca(p[0], p[1]); if(o){ if(ev.shiftKey || ev.ctrlKey || ev.metaKey){ E.sel = E.sel.indexOf(o.r) > -1 ? E.sel.filter(function(r){ return r !== o.r; }) : E.sel.concat([o.r]); sobre(); fmt(); g = null; return; } g.o = o; g.k = (o.t === 'fig' || t) ? 'pica' : 'toma'; if(g.k === 'toma'){ E.sel = [o.r]; sobre(); fmt(); } } else g.k = 'lazo'; if(t && (g.k === 'lazo' || g.k === 'pica')){ g.k = g.k === 'lazo' ? 'nada' : 'pica'; return; } }
      else g.k = 'dibuja'; if(E.h === 'lapiz') g.pts = [p];
      ev.preventDefault(); try{ ov.setPointerCapture(ev.pointerId); }catch(_c){}
    });
    ov.addEventListener('pointermove', function(ev){ if(!g || ev.pointerId !== g.id) return; var p = xy(ev); g.p = p; if(!g.va && Math.hypot(p[0] - g.p0[0], p[1] - g.p0[1]) < (g.t ? 7 : 3)) return; g.va = true; arrastra(g, p, ev); });
    var suelta = function(ev, mal){ if(!g || (ev && ev.pointerId !== g.id)) return; var G = g; g = null; if(mal){ quitaFantasma(); sobre(); return; } G.p = ev ? xy(ev) : G.p; termina(G, ev); };
    ov.addEventListener('pointerup', function(ev){ suelta(ev); }); ov.addEventListener('pointercancel', function(ev){ suelta(ev, true); });
    ov.addEventListener('dblclick', function(ev){ if(E.edt || E.h !== 'sel') return; var p = xy(ev), o = toca(p[0], p[1], true); if(!o) return; if(o.t === 'txt'){ E.sel = [o.r]; escribe(o.r, p); } else { E.sel = [o.r]; sobre(); fmt(); } });
    sc.addEventListener('wheel', function(ev){ if(ev.ctrlKey || ev.metaKey){ ev.preventDefault(); zoom(ev.deltaY < 0 ? 1.15 : .87, ev); return; }
      /* al llegar al final de la hoja, la rueda sigue con la siguiente */
      if(E.edt || E.rc) return; var abajo = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2, arriba = sc.scrollTop <= 1, t = Date.now(); if(!((ev.deltaY > 0 && abajo) || (ev.deltaY < 0 && arriba))){ E.rue = 0; E.rueT = t; return; } if(t - (E.rueT || 0) < 160 && !E.rue) { E.rueT = t; return; } E.rue = (E.rue || 0) + Math.abs(ev.deltaY); if(E.rue < 180 || t - (E.rueI || 0) < 500) return; E.rue = 0; E.rueI = t; var d = ev.deltaY > 0 ? 1 : -1; if(E.i + d < 0 || E.i + d >= X.ST.paginas.length) return; ir(E.i + d).then(function(){ if(d < 0) sc.scrollTop = sc.scrollHeight; }); }, { passive: false });
    sc.addEventListener('pointerdown', function(ev){ if(ev.target !== sc) return; if(E.edt) cierraTexto(true, true); else if(E.sel.length){ E.sel = []; sobre(); fmt(); } });
    $('pe-mini').addEventListener('click', function(ev){ var b = ev.target.closest('[data-pm]'); if(b){ ir(+b.getAttribute('data-pm')); if(window.innerWidth <= 760){ E.mini = false; $('pe-mini').hidden = true; pie(); } } }); $('pe-mini').addEventListener('scroll', function(){ clearTimeout(E.tM); E.tM = setTimeout(minis, 90); });
    $('pe-fimg').onchange = function(){ var F = Array.prototype.slice.call(this.files || []); this.value = ''; if(!F.length) return; if(E.fimg) otraImagen(E.fimg, F[0]); else traeImagenes(F); };
    var fm = $('pe-fmt'); fm.addEventListener('mousedown', function(ev){ if(E.edt && !/^(SELECT|INPUT|OPTION)$/.test(ev.target.tagName)) ev.preventDefault(); });
    fm.addEventListener('change', function(ev){ var t = ev.target, k = t.getAttribute('data-pes'), c = t.getAttribute('data-pec'); if(c){ var f = document.createElement('i'); f.setAttribute('data-c', t.value); accion(c, f); return; } if(k === 'fam') familia(t.value); if(k === 'tam') tamano(parseFloat(String(t.value).replace(',', '.'))); if(k === 'op') conSel(function(it){ it.op = t.value / 100; }); if(k === 'gr'){ if(E.h !== 'sel') E.col.gr = +t.value; else conSel(function(it){ it.gr = +t.value; }); } if(E.edt) E.edt.ta.focus(); });
    fm.addEventListener('keydown', function(ev){ ev.stopPropagation(); if(ev.key === 'Enter'){ if(ev.target.id === 'pe-bus' || ev.target.id === 'pe-pon'){ ev.preventDefault(); if(ev.target.id === 'pe-pon') cambiaUno(); else busca(ev.shiftKey ? -1 : 1); } else if(ev.target.getAttribute('data-pes') === 'tam'){ ev.preventDefault(); tamano(parseFloat(ev.target.value)); } } if(ev.key === 'Escape'){ E.bus = null; fmt(); sc.focus(); } });
    clearTimeout(E.tR); if(!E.vent){ E.vent = true; window.addEventListener('resize', function(){ if(!vivo()) return; clearTimeout(E.tR); E.tR = setTimeout(function(){ if(vivo() && !E.zoom && !E.edt) repinta(); }, 250); }); document.addEventListener('keydown', tecla); document.addEventListener('copy', copiar); document.addEventListener('cut', copiar); document.addEventListener('paste', pegar); }
  }
  function vivo(){ var p = $('pe-pa'), m = $('pdfe-modal'); return !!(p && m && !m.hidden && X.ST.tab === 'edit' && !$('pe-dlg') && !$('pdfe-gd')); }
  function lineaGuia(b){   /* se pega a los bordes y centros de lo demás, y al centro de la hoja */
    var T = 5, mx = [[b[0], 0], [(b[0] + b[2]) / 2, 0], [b[2], 0]], my = [[b[1], 0], [(b[1] + b[3]) / 2, 0], [b[3], 0]], dx = null, dy = null, X1 = [E.vp.width / 2], Y1 = [E.vp.height / 2]; E.obs.forEach(function(o){ if(E.sel.indexOf(o.r) > -1 || o.fondo || o.t === 'marca' || E.obs.length > 900) return; X1.push(o.b[0], o.b[2]); Y1.push(o.b[1], o.b[3]); });
    mx.forEach(function(m){ X1.forEach(function(x){ var d = x - m[0]; if(Math.abs(d) <= T && (!dx || Math.abs(d) < Math.abs(dx[0]))) dx = [d, x]; }); }); my.forEach(function(m){ Y1.forEach(function(y){ var d = y - m[0]; if(Math.abs(d) <= T && (!dy || Math.abs(d) < Math.abs(dy[0]))) dy = [d, y]; }); }); return [dx, dy]; }
  function arrastra(g, p, ev){
    var dx = p[0] - g.p0[0], dy = p[1] - g.p0[1], b, L1;
    if(g.k === 'toma' || g.k === 'mueve'){
      if(ev.shiftKey){ if(Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; } b = g.b || (g.b = cajaSel()); if(!g.gh){ g.gh = fantasma(b); var s = document.querySelector('.pe-se'); if(s) s.style.opacity = .35; }
      Array.prototype.forEach.call(document.querySelectorAll('.pe-li'), function(x){ x.remove(); }); if(!ev.altKey){ L1 = lineaGuia([b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy]); if(L1[0]){ dx += L1[0][0]; div('pe-li', [L1[0][1], 0, L1[0][1] + 1, E.vp.height]); } if(L1[1]){ dy += L1[1][0]; div('pe-li', [0, L1[1][1], E.vp.width, L1[1][1] + 1]); } }
      g.d = [dx, dy]; g.gh.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; return;
    }
    if(g.k === 'escala'){
      b = g.b || (g.b = cajaSel()); if(!g.gh) g.gh = fantasma(b); var a = g.as, cl = E.sel.length === 1 ? claseDe(E.sel[0]) : 'varios', it = itemDe(E.sel[0]), W = Math.max(1, b[2] - b[0]), H = Math.max(1, b[3] - b[1]), sx = 1, sy = 1, ox = /w/.test(a) ? b[2] : b[0], oy = /n/.test(a) ? b[3] : b[1];
      if(/e/.test(a)) sx = Math.max(.03, (W + dx) / W); if(/w/.test(a)) sx = Math.max(.03, (W - dx) / W); if(/s/.test(a)) sy = Math.max(.03, (H + dy) / H); if(/n/.test(a) && a !== 'w' && a !== 'e') sy = Math.max(.03, (H - dy) / H);
      if(a.length === 2 && !(cl === 'forma' ? !ev.shiftKey : (cl === 'fig' ? !ev.shiftKey : false))){ var k = Math.max(sx, sy); if(sx < 1 && sy < 1) k = Math.min(sx, sy) < 1 ? Math.max(sx, sy) : k; sx = sy = k; }
      if(it && it.t === 'txt' && a.length === 1){ g.ancho = [a, sx]; }
      g.S = [sx, 0, 0, sy, ox * (1 - sx), oy * (1 - sy)]; g.gh.style.transform = 'matrix(' + sx + ',0,0,' + sy + ',' + (ox - b[0]) * (1 - sx) + ',' + (oy - b[1]) * (1 - sy) + ')'; return;
    }
    if(g.k === 'gira'){ b = g.b || (g.b = cajaSel()); if(!g.gh) g.gh = fantasma(b); var cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, an = Math.atan2(p[1] - cy, p[0] - cx) * 180 / Math.PI + 90; if(ev.shiftKey) an = Math.round(an / 15) * 15; else [0, 90, 180, 270, -90].forEach(function(z){ if(Math.abs(an - z) < 3) an = z; }); g.S = giro(an, cx, cy); g.gh.style.transform = 'translate(' + (cx - b[0]) + 'px,' + (cy - b[1]) + 'px) rotate(' + an + 'deg) translate(' + (b[0] - cx) + 'px,' + (b[1] - cy) + 'px)'; return; }
    if(g.k === 'punta'){ var o0 = itemDe(E.sel[0]), q = o0.p.map(function(v){ return aP(M.pto(o0.m || M.ID, v[0], v[1])); }); q[+g.as[1]] = recta(ev, q[1 - g.as[1]], p); g.q = q; traza(o0.k, q, o0); return; }
    if(g.k === 'rec'){ var r = g.rc.slice(), s2 = g.as.slice(2), lim = E.h === 'recimg' ? enP(E.rcR).b : [0, 0, E.vp.width, E.vp.height]; if(s2 === 'mueve'){ dx = Math.max(lim[0] - r[0], Math.min(lim[2] - r[2], dx)); dy = Math.max(lim[1] - r[1], Math.min(lim[3] - r[3], dy)); r = [r[0] + dx, r[1] + dy, r[2] + dx, r[3] + dy]; } else { if(/w/.test(s2)) r[0] = Math.max(lim[0], Math.min(r[2] - 12, r[0] + dx)); if(/e/.test(s2)) r[2] = Math.min(lim[2], Math.max(r[0] + 12, r[2] + dx)); if(/n/.test(s2)) r[1] = Math.max(lim[1], Math.min(r[3] - 12, r[1] + dy)); if(/s/.test(s2)) r[3] = Math.min(lim[3], Math.max(r[1] + 12, r[3] + dy)); } E.rc = r; sobre(); return; }
    b = [Math.min(g.p0[0], p[0]), Math.min(g.p0[1], p[1]), Math.max(g.p0[0], p[0]), Math.max(g.p0[1], p[1])];
    if(g.k === 'pica' && !g.t) g.k = 'lazo';
    if(g.k === 'lazo'){ Array.prototype.forEach.call(document.querySelectorAll('.pe-lz'), function(x){ x.remove(); }); div('pe-lz', b); g.b = b; return; }
    if(g.k === 'dibuja'){
      if(E.h === 'res' || E.h === 'sub' || E.h === 'tac'){ g.qs = barrido(g.p0, p); Array.prototype.forEach.call(document.querySelectorAll('.pe-lz'), function(x){ x.remove(); }); if(g.qs.length) g.qs.forEach(function(q){ var c = cajaP(q), d = div('pe-lz', c); d.style.background = E.h === 'res' ? E.col.res : 'transparent'; d.style.mixBlendMode = 'multiply'; d.style.border = '0'; if(E.h === 'sub') d.style.borderBottom = '2px solid ' + E.col.sub; if(E.h === 'tac') d.style.background = 'linear-gradient(transparent 46%,' + E.col.tac + ' 46%,' + E.col.tac + ' 54%,transparent 54%)'; }); else div('pe-lz', b); g.b = b; return; }
      if(E.h === 'lapiz'){ g.pts.push(p); traza('lapiz', g.pts, { bor: E.col.bor, gr: E.col.gr }); return; }
      if(E.h === 'linea' || E.h === 'flecha'){ g.q = [g.p0, recta(ev, g.p0, p)]; traza(E.h, g.q, { bor: E.col.bor, gr: E.col.gr }); return; }
      if(ev.shiftKey && (E.h === 'rect' || E.h === 'elipse')){ var z = Math.max(b[2] - b[0], b[3] - b[1]); b = [p[0] < g.p0[0] ? g.p0[0] - z : g.p0[0], p[1] < g.p0[1] ? g.p0[1] - z : g.p0[1], p[0] < g.p0[0] ? g.p0[0] : g.p0[0] + z, p[1] < g.p0[1] ? g.p0[1] : g.p0[1] + z]; }
      g.b = b; Array.prototype.forEach.call(document.querySelectorAll('.pe-lz'), function(x){ x.remove(); }); var dv = div('pe-lz', b); if(E.h === 'elipse') dv.style.borderRadius = '50%'; if(E.h === 'rect' || E.h === 'elipse'){ dv.style.borderColor = E.col.bor; dv.style.background = E.col.rel || 'transparent'; }
    }
  }
  function recta(ev, a, p){ if(!ev.shiftKey){ if(Math.abs(p[1] - a[1]) < 4) return [p[0], a[1]]; if(Math.abs(p[0] - a[0]) < 4) return [a[0], p[1]]; return p; } var d = Math.hypot(p[0] - a[0], p[1] - a[1]), an = Math.round(Math.atan2(p[1] - a[1], p[0] - a[0]) / (Math.PI / 4)) * Math.PI / 4; return [a[0] + d * Math.cos(an), a[1] + d * Math.sin(an)]; }
  function traza(k, q, o){ var ov = $('pe-ov'), s = ov.querySelector('svg.pe-gh'); if(!s){ s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'pe-gh'); s.style.cssText = 'left:0;top:0;width:100%;height:100%;overflow:visible'; ov.appendChild(s); } s.innerHTML = '<polyline fill="none" stroke="' + (o.bor || '#000') + '" stroke-width="' + Math.max(1, (o.gr || 1) * E.esc) + '" stroke-linecap="round" stroke-linejoin="round" points="' + q.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '"/>'; }
  /* las letras que quedan dentro de lo barrido; si no hay letras (una foto), la zona tal cual */
  function barrido(a, b){
    var x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]), out = [], H = E.hoja, ed = pag().ed || {}, q = ed.q || {}, hay = false;
    var ve = function(it){ var L1 = {}; H.letras(it).forEach(function(g){ var c = cajaP(g.q), cy = (c[1] + c[3]) / 2, h = c[3] - c[1]; if(c[2] - c[0] < .2 && h < .2) return; var ov = Math.min(c[3], y1) - Math.max(c[1], y0); if(!(cy >= y0 && cy <= y1) && !(y1 - y0 < h && ov > -.01 && ov >= (y1 - y0) * .5)) return; hay = true; var cx = (c[0] + c[2]) / 2; if(cx < x0 || cx > x1) return; (L1[g.l] = L1[g.l] || []).push(g.q); }); for(var k in L1) out.push(tira(L1[k])); };
    H.objs.forEach(function(o){ if((o.t === 'txt' || (o.t === 'ocr' && !H.foto)) && !q[o.id] && !o.suelto) ve({ t: 'org', o: o.id }); }); (ed.it || []).forEach(function(it){ if(it.t === 'txt' || (it.t === 'org' && H.porId[it.o] && H.porId[it.o].t === 'txt')) ve(it); }); return out;
  }
  function deP(p){ return M.pto(M.inv(E.V), p[0], p[1]); }
  function rectQ(b){ return [[b[0], b[3]], [b[2], b[3]], [b[2], b[1]], [b[0], b[1]]].map(deP); }
  function agrega(it, sigue){ it.id = nid(); it.m = it.m || [1, 0, 0, 1, 0, 0]; cambia(function(ed){ ed.it.push(it); E.sel = sigue ? [] : ['i' + it.id]; }); }
  function termina(g, ev){
    if(!g.va){
      if(g.k === 'pica'){ var ya = E.sel.length === 1 && E.sel[0] === g.o.r; E.sel = [g.o.r]; if(ya && g.o.t === 'txt'){ escribe(g.o.r, g.p); return; } sobre(); fmt(); return; }
      if(g.k === 'mueve'){ var o = g.dentro; if(o && E.sel.length > 1){ E.sel = [o.r]; sobre(); fmt(); return; } if(E.sel.length === 1 && esTexto(E.sel[0]) && g.t){ escribe(E.sel[0], g.p); } return; }
      if(g.k === 'lazo' || g.k === 'nada'){ if(E.sel.length){ E.sel = []; sobre(); fmt(); } return; }
      if(g.k === 'dibuja' && E.h === 'txt'){ nuevoTexto([g.p0[0], g.p0[1], 0, 0]); return; }
      if(g.k === 'dibuja' && (E.h === 'res' || E.h === 'sub' || E.h === 'tac')){ var o2 = toca(g.p[0], g.p[1]); if(o2 && o2.t === 'txt'){ E.sel = [o2.r]; var k0 = E.h; marcaSel(k0); E.sel = []; } return; }
      quitaFantasma(); return;
    }
    if(g.k === 'nada') return;
    if((g.k === 'toma' || g.k === 'mueve') && g.d){ if(Math.abs(g.d[0]) + Math.abs(g.d[1]) < .5){ quitaFantasma(); sobre(); return; } if(ev && (ev.ctrlKey || ev.metaKey)) duplicaSel(g.d[0], g.d[1]); else mueveSel([1, 0, 0, 1, g.d[0], g.d[1]]); return; }
    if(g.k === 'escala' && g.S){ if(g.ancho){ var a = g.ancho; conSel(function(it){ var A = E.hoja.arma(it), w0 = Math.max(A.W, it.tam * .3), w1 = Math.max(it.tam, w0 * a[1]); if(a[0] === 'w') it.m = M.mul([1, 0, 0, 1, w0 - w1, 0], it.m); it.an = w1; }); return; } mueveSel(g.S); return; }
    if(g.k === 'gira' && g.S){ mueveSel(g.S); return; }
    if(g.k === 'punta' && g.q){ conSel(function(it){ it.p = g.q.map(deP); it.m = [1, 0, 0, 1, 0, 0]; }); return; }
    if(g.k === 'lazo' && g.b){ var b = g.b; E.sel = E.obs.filter(function(o){ return !o.fondo && o.b[0] >= b[0] - 1 && o.b[1] >= b[1] - 1 && o.b[2] <= b[2] + 1 && o.b[3] <= b[3] + 1; }).map(function(o){ return o.r; }); quitaFantasma(); sobre(); fmt(); return; }
    if(g.k !== 'dibuja') return; var h = E.h, c = E.col;
    if(h === 'txt'){ quitaFantasma(); nuevoTexto(g.b); return; }
    if(h === 'res' || h === 'sub' || h === 'tac'){ var qs = g.qs && g.qs.length ? g.qs : (!E.hoja.objs.some(function(o){ return o.t === 'txt'; }) ? [rectQ(g.b)] : []); if(!qs.length){ quitaFantasma(); return; } agrega({ t: 'marca', k: h, qs: qs, col: c[h] }, true); return; }
    if(h === 'lapiz'){ var P = g.pts, S = [P[0]]; P.forEach(function(p){ var u = S[S.length - 1]; if(Math.hypot(p[0] - u[0], p[1] - u[1]) > 1.6) S.push(p); }); if(S.length < 2) S.push([S[0][0] + 1, S[0][1]]); agrega({ t: 'forma', k: 'lapiz', p: S.map(deP), bor: c.bor, gr: c.gr }, true); return; }
    if(h === 'linea' || h === 'flecha'){ if(g.q){ E.h = 'sel'; agrega({ t: 'forma', k: h, p: g.q.map(deP), bor: c.bor, gr: c.gr }); X.cinta(); } return; }
    if(!g.b || g.b[2] - g.b[0] < 3 || g.b[3] - g.b[1] < 3){ quitaFantasma(); return; }
    if(h === 'zona'){ var B = g.b; zonaImg(B).then(function(im){ E.clip = { k: '', L: [{ otro: null }], foto: im, n: 0 }; poneImagen(im.id, [B[0] + 18, B[1] + 18, B[2] + 18, B[3] + 18]); X.aviso('Zona copiada: arrástrala a su lugar. En otra hoja, Ctrl+V.', 'ok'); }); return; }
    if(h === 'toma'){ tomaZona(g.b); return; }
    if(h === 'tapar'){ agrega({ t: 'forma', k: 'rect', p: rectQ(g.b), rel: fondoDe(g.b), bor: '', gr: 0 }, true); return; }
    E.h = 'sel'; agrega({ t: 'forma', k: h, p: rectQ(g.b), bor: c.bor, rel: c.rel, gr: c.gr }); X.cinta();
  }
  function nuevoTexto(b){ var t = E.tn, k = E.esc, y = b[2] - b[0] > 20 ? b[1] : b[1] - t.tam * k * .6, it = { id: nid(), t: 'txt', tx: '', fam: t.fam, tam: t.tam, b: t.b, i: t.i, u: t.u, ta: t.ta, col: t.col, al: t.al, an: b[2] - b[0] > 20 ? (b[2] - b[0]) / k : 0, m: M.mul([k, 0, 0, -k, b[0], y], M.inv(E.V)) }; abreTexto(it, { nuevo: true }); }

  function tecla(ev){
    if(!vivo()) return; var t = ev.target, esc1 = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable), k = ev.key, c = ev.ctrlKey || ev.metaKey, l = String(k).toLowerCase();
    if(c && l === 'f'){ ev.preventDefault(); if(!E.bus) accion('busca'); return; } if(esc1) return;
    if(k === 'Escape'){ if(E.h !== 'sel'){ E.rc = null; herr('sel'); } else if(E.sel.length){ E.sel = []; sobre(); fmt(); } return; }
    if(c && l === 'a'){ ev.preventDefault(); E.sel = E.obs.filter(function(o){ return !o.fondo; }).map(function(o){ return o.r; }); sobre(); fmt(); return; }
    if(c && l === 'd'){ ev.preventDefault(); duplicaSel(); return; }
    if(c && /^[biu]$/.test(l) && E.sel.some(esTexto)){ ev.preventDefault(); accion(l); return; }
    if(c && (k === '+' || k === '=')){ ev.preventDefault(); zoom(1.25); return; } if(c && k === '-'){ ev.preventDefault(); zoom(.8); return; } if(c && k === '0'){ ev.preventDefault(); E.zoom = 0; repinta(); return; }
    if(c || ev.altKey) return;
    if((k === 'Delete' || k === 'Backspace') && E.sel.length){ ev.preventDefault(); borraSel(); return; }
    if(/^Arrow/.test(k) && E.sel.length){ ev.preventDefault(); var d = (ev.shiftKey ? 10 : 1) * E.esc, dx = k === 'ArrowLeft' ? -d : (k === 'ArrowRight' ? d : 0), dy = k === 'ArrowUp' ? -d : (k === 'ArrowDown' ? d : 0); mueveSel([1, 0, 0, 1, dx, dy]); return; }
    if(k === 'Enter' && E.sel.length === 1 && esTexto(E.sel[0]) && !(t && t.tagName === 'BUTTON')){ ev.preventDefault(); escribe(E.sel[0]); return; }
    if(k === 'PageDown'){ ev.preventDefault(); ir(E.i + 1); return; } if(k === 'PageUp'){ ev.preventDefault(); ir(E.i - 1); return; }
    if(l === 'v') herr('sel'); if(l === 't') herr('txt');
  }
  function enTexto(ev){ var t = ev.target; return !vivo() || E.edt || (t && t.closest && t.closest('input,textarea,[contenteditable]')); }
  function copiar(ev){ if(enTexto(ev) || !E.sel.length) return; var t = copiaSel(); ev.clipboardData.setData('text/plain', t || ' '); ev.clipboardData.setData('application/x-obrasst-pdf', E.clip ? E.clip.ts : ''); ev.preventDefault(); if(ev.type === 'cut') borraSel(); }
  function pegar(ev){ if(enTexto(ev)) return; var D = ev.clipboardData; if(!D) return; ev.preventDefault(); var F = Array.prototype.filter.call(D.files || [], function(f){ return /^image\//.test(f.type); }), t = D.getData('text/plain'); if(E.clip && (D.getData('application/x-obrasst-pdf') || !E.clip.ts) && !F.length){ pega(); return; } if(F.length){ traeImagenes(F); return; } if(t && t.trim()){ var im = { w: 10, h: 1 }, b = centro(im, 300), it = { t: 'txt', tx: t.replace(/\r/g, '').trim().slice(0, 5000), fam: E.tn.fam, tam: E.tn.tam, col: E.tn.col, al: 'i', an: 300, m: M.mul([E.esc, 0, 0, -E.esc, b[0], b[1]], M.inv(E.V)) }; agrega(it); } else if(E.clip) pega(); }

  window.PDF_EDITOR = {
    cierraTexto: function(){ if(E.edt) cierraTexto(true); },
    conecta: function(x){ X = x; }, pinta: function(b){ pinta(b); }, cinta: function(){ return cinta(); }, clic: function(b, ev){ accion(b.getAttribute('data-ped'), b, ev); }, ir: function(i){ E.i = i; E.uid = X.ST.paginas[i] ? X.ST.paginas[i].uid : ''; E.sel = []; },
    cierra: function(){ if(E.edt) cierraTexto(true); E.rc = null; E.h = 'sel'; E.bus = null; }, nuevo: function(){ E.i = 0; E.uid = ''; E.sel = []; E.zoom = 0; E.h = 'sel'; E.edt = null; E.bus = null; }, suelta: function(F, ev){ var p = ev && $('pe-ov') ? xy(ev) : null; return traeImagenes(F, p); }, E: E
  };
})();
