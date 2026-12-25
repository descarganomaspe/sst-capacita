/* ═══════════════════════════════════════════════════════════════════════════
   OBRASST · PORTAL WEB · Estudio PDF Integrado en Documentos
   Capacidades:
   - Soporte fluido para PDFs de 100+ hojas con renderizado progresivo por lotes
   - Selección: Todas / Ninguna / Invertir / Por números y rangos (ej. 1, 3, 5-12)
   - Dividir 1x1 (.zip) o unir marcadas (.pdf)
   - Insertar otro PDF antes o después de la página N exacta
   - Extraer hojas SIN modificar el original o MODIFICANDO el original (con Deshacer)
   - Edición interna de página: Texto, Imagen/Firma/Sello, Tapar/Blanquear, Resaltado, Rotar, Duplicar, Reordenar
   - Copiar hoja como imagen al portapapeles o aplanar hoja como imagen dentro del PDF
   - Convertir PDF -> Imágenes (PNG/JPG) e Imágenes -> PDF A4
   - Guardar directo en Documentos de Obra (sst_doc) con validación de seguridad y reintentos
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';

  var MAX_PDF_BYTES = 50 * 1024 * 1024;  /* 50 MB */
  var MAX_IMG_BYTES = 15 * 1024 * 1024;  /* 15 MB */
  /* 23/11/2026 · las librerías son las del propio sitio (portal/pdflib, portal/pdfjs y zip-mini.js): nada de un CDN de
     afuera, y la política de seguridad (netlify.toml) queda cerrada a 'self' */

  var ST = {
    abierto: false,
    cargando: false,
    nombre: 'documento.pdf',
    hojaDestino: 'General',
    fuentes: [],        /* [{ id, bytes:Uint8Array, pdfjsDoc, nombre }] */
    paginas: [],        /* [{ uid, fuenteIdx, pageIdx, rot, sel, ops:[], aplanadaDataUrl:null }] */
    historial: [],      /* snapshots para Deshacer */
    rehacer: [],        /* 23/12/2026 · lo deshecho, para Rehacer */
    ventana: false,     /* 23/12/2026 · abierta en su propia ventana (?herramienta=pdf) */
    editIdx: -1,        /* índice en ST.paginas del editor interno de página */
    herr: 'texto',      /* 'texto' | 'tapar' | 'resaltar' | 'imagen' */
    imgPendiente: null, /* { dataUrl, mime, w, h } */
    colaRender: [],
    renderActivo: false,
    imgsBuilder: [],    /* [{ id, file, dataUrl, nombre }] para Imágenes -> PDF */
    enVuelo: false
  };

  var _uidSeq = 1;
  function _uid(){ return 'pg' + (_uidSeq++) + '_' + Date.now().toString(36); }

  function _esc(s){
    return String(s == null ? '' : s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  function _urlSegura(u){
    var s = String(u || '').trim();
    return /^(https:\/\/|http:\/\/localhost|blob:|data:image\/(png|jpeg|jpg|webp);base64,)/i.test(s);
  }

  function _esPdfMagico(u8){
    return !!(u8 && u8.length >= 5 && u8[0] === 0x25 && u8[1] === 0x50 && u8[2] === 0x44 && u8[3] === 0x46 && u8[4] === 0x2D);
  }

  function _aviso(msg, tipo){
    if(typeof tostada === 'function'){ tostada(msg); return; }
    var el = document.getElementById('pdfe-estado');
    if(el){
      el.textContent = msg;
      el.style.color = tipo === 'mal' ? '#B91C1C' : (tipo === 'ok' ? '#15803D' : '#0B2A3A');
    } else if(tipo === 'mal'){
      alert(msg);
    }
  }

  function _empActiva(){
    if(typeof empActiva === 'function'){ var e = empActiva(); if(e && e.id) return e; }
    if(typeof EMP_ID !== 'undefined' && EMP_ID) return { id: EMP_ID, nombre: '' };
    try{
      var raw = localStorage.getItem('sst_emp_activa') || localStorage.getItem('LS_EMP');
      if(raw){ var j = JSON.parse(raw); if(j && j.id) return j; }
    }catch(_e){}
    return null;
  }

  function _fetchRetry(url, opts, intentos){
    intentos = intentos || 3;
    return fetch(url, opts || {}).then(function(r){
      if(!r.ok) throw new Error('HTTP ' + r.status);
      return r;
    }).catch(function(err){
      if(intentos <= 1) throw err;
      return new Promise(function(res){ setTimeout(res, 700 * (4 - intentos)); })
        .then(function(){ return _fetchRetry(url, opts, intentos - 1); });
    });
  }

  function _cargarScript(src, checkFn){
    if(checkFn()) return Promise.resolve();
    return new Promise(function(res, rej){
      var ex = document.querySelector('script[data-pdfe-src="' + src + '"]');
      if(ex){
        var t0 = Date.now();
        var iv = setInterval(function(){
          if(checkFn()){ clearInterval(iv); res(); }
          else if(Date.now() - t0 > 15000){ clearInterval(iv); rej(new Error('Tiempo agotado cargando librería PDF.')); }
        }, 120);
        return;
      }
      var sc = document.createElement('script');
      sc.src = src;
      sc.async = true;
      sc.setAttribute('data-pdfe-src', src);
      sc.onload = function(){ if(checkFn()) res(); else rej(new Error('Librería no disponible tras carga.')); };
      sc.onerror = function(){ rej(new Error('No se pudo cargar librería PDF (revisa conexión o CSP en netlify.toml).')); };
      document.head.appendChild(sc);
    });
  }

  function _asegurarLibs(){
    var lib = (typeof window.cargarPdfLib === 'function') ? window.cargarPdfLib()
            : _cargarScript('pdflib/pdf-lib.min.js?v=1.17.1', function(){ return !!window.PDFLib; });
    return lib.then(function(){
      if(typeof window.pdfjsP !== 'function') return Promise.reject(new Error('El visor de PDF no está disponible.'));
      return window.pdfjsP();
    }).then(function(m){
      window.pdfjsLib = m;
      if(typeof window.JSZip !== 'function') return Promise.reject(new Error('Falta zip-mini.js.'));
    });
  }


  /* 23/12/2026 · Marcelo: «algunas funciones no funcionan, como deshacer». Deshacer ahora guarda también el nombre (así
     se deshace abrir otro PDF o quitar el documento), tiene Rehacer, Ctrl+Z / Ctrl+Y, y está también dentro de la ventana
     de editar una página (antes esa ventana tapaba el botón y lo que se escribía en la hoja no se podía deshacer ahí). */
  function _foto(){
    return { nombre: ST.nombre, paginas: ST.paginas.map(function(p){
      return { uid: p.uid, fuenteIdx: p.fuenteIdx, pageIdx: p.pageIdx, rot: p.rot, sel: p.sel, aplanadaDataUrl: p.aplanadaDataUrl,
               ops: JSON.parse(JSON.stringify(p.ops || [])) };
    }) };
  }
  function _guardarSnapshot(){
    ST.historial.push(_foto());
    if(ST.historial.length > 40) ST.historial.shift();
    ST.rehacer = [];
    setTimeout(_botonesDeshacer, 0);
  }
  function _botonesDeshacer(){
    Array.prototype.forEach.call(document.querySelectorAll('[data-pe="deshacer"],[data-ed="deshacer"]'), function(b){ b.disabled = !ST.historial.length; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-pe="rehacer"],[data-ed="rehacer"]'), function(b){ b.disabled = !ST.rehacer.length; });
  }
  function _restaurar(f){
    ST.paginas = Array.isArray(f) ? f : f.paginas;
    if(!Array.isArray(f) && f.nombre) ST.nombre = f.nombre;
    if(typeof UTW === 'object' && UTW) UTW.fol = null;   /* el folio vuelve a leer el PDF tal como quedó */
    var tn = document.getElementById('pdfe-tit-nom'); if(tn) tn.textContent = ST.paginas.length ? ST.nombre + ' · ' + ST.paginas.length + ' páginas' : 'Ningún archivo abierto';
    var ov = document.getElementById('pdfe-ed-ov');
    if(ov && !ov.hidden){
      if(ST.paginas[ST.editIdx]){ _dibujarEditorCanvas(); _pintarListaOpsEditor(); } else { ov.hidden = true; }
    }
    _pintarCinta(); _pintarCuerpo(); _botonesDeshacer();
  }
  function _deshacer(){
    if(!ST.historial.length){ _aviso('No hay cambios por deshacer.', 'info'); return; }
    ST.rehacer.push(_foto());
    _restaurar(ST.historial.pop());
    _aviso('Último cambio deshecho.', 'ok');
  }
  function _rehacer(){
    if(!ST.rehacer.length){ _aviso('No hay nada que rehacer.', 'info'); return; }
    ST.historial.push(_foto());
    _restaurar(ST.rehacer.pop());
    _aviso('Cambio rehecho.', 'ok');
  }

  function _leerArchivoBytes(file){
    return new Promise(function(res, rej){
      var fr = new FileReader();
      fr.onload = function(){ res(new Uint8Array(fr.result)); };
      fr.onerror = function(){ rej(new Error('No se pudo leer el archivo seleccionado.')); };
      fr.readAsArrayBuffer(file);
    });
  }

  function _leerArchivoDataUrl(file){
    return new Promise(function(res, rej){
      var fr = new FileReader();
      fr.onload = function(){ res(String(fr.result || '')); };
      fr.onerror = function(){ rej(new Error('No se pudo leer la imagen.')); };
      fr.readAsDataURL(file);
    });
  }

  function _parsearRangos(txt, maxPag){
    var res = {};
    String(txt || '').split(',').forEach(function(part){
      var p = part.trim();
      if(!p) return;
      var m = /^(\d+)\s*-\s*(\d+)$/.exec(p);
      if(m){
        var a = Math.max(1, parseInt(m[1], 10)), b = Math.min(maxPag, parseInt(m[2], 10));
        if(a > b){ var tmp = a; a = b; b = tmp; }
        for(var k = a; k <= b; k++) res[k - 1] = true;
      } else if(/^\d+$/.test(p)){
        var n = parseInt(p, 10);
        if(n >= 1 && n <= maxPag) res[n - 1] = true;
      }
    });
    return res;
  }

  function _cargarPdfBytes(bytes, nombre, insertarEnPos){
    if(!_esPdfMagico(bytes)){
      _aviso('El archivo no es un PDF válido (encabezado %PDF- ausente).', 'mal');
      return Promise.resolve();
    }
    if(bytes.length > MAX_PDF_BYTES){
      _aviso('El PDF supera el límite de 50 MB permitido por seguridad.', 'mal');
      return Promise.resolve();
    }
    _aviso('Cargando y leyendo páginas del PDF…', 'info');
    return _asegurarLibs().then(function(){
      /* Copia defensiva porque pdfjs puede transferir el buffer al worker */
      var copiaParaPdfJs = new Uint8Array(bytes.length);
      copiaParaPdfJs.set(bytes);
      return window.pdfjsLib.getDocument({ data: copiaParaPdfJs }).promise.then(function(pdfDoc){
        var fIdx = ST.fuentes.length;
        ST.fuentes.push({ id: fIdx, bytes: bytes, pdfjsDoc: pdfDoc, nombre: nombre || 'documento.pdf' });
        var nuevas = [];
        for(var i = 0; i < pdfDoc.numPages; i++){
          nuevas.push({ uid: _uid(), fuenteIdx: fIdx, pageIdx: i, rot: 0, sel: false, ops: [], aplanadaDataUrl: null });
        }
        if(typeof insertarEnPos === 'number'){
          _guardarSnapshot();
          var pos = Math.max(0, Math.min(ST.paginas.length, insertarEnPos));
          Array.prototype.splice.apply(ST.paginas, [pos, 0].concat(nuevas));
          _aviso('Se insertaron ' + nuevas.length + ' páginas en la posición ' + (pos + 1) + '.', 'ok');
        } else {
          if(ST.paginas.length) _guardarSnapshot();   /* abrir otro PDF también se puede deshacer */
          ST.nombre = nombre || 'documento.pdf';
          ST.paginas = nuevas;
          if(typeof UTW === 'object' && UTW) UTW.fol = null;   /* el folio se pone al PDF recién abierto */
          _aviso('PDF listo: ' + nuevas.length + ' páginas cargadas.', 'ok');
        }
        var tn = document.getElementById('pdfe-tit-nom');
        if(tn) tn.textContent = ST.nombre + ' · ' + ST.paginas.length + ' páginas';
        _pintarCinta(); _pintarCuerpo();
      });
    }).catch(function(err){
      _aviso('No se pudo abrir el PDF: ' + (err && err.message ? err.message : err), 'mal');
    });
  }

  function _actualizarConteo(){
    var tot = ST.paginas.length;
    var mar = ST.paginas.filter(function(p){ return p.sel; }).length;
    var el = document.getElementById('pdfe-conteo');
    if(el) el.textContent = tot + ' páginas · ' + mar + ' marcadas';
    var inp = document.getElementById('pdfe-ins-pag');
    if(inp){ inp.max = Math.max(1, tot); if(parseInt(inp.value, 10) > tot) inp.value = Math.max(1, tot); }
  }

  function _pintarGrid(){
    var body = document.getElementById('pdfe-body');
    if(!body) return;
    if(['org', 'div', 'edit', 'conv'].indexOf(ST.tab) < 0){ _pintarCuerpo(); return; }
    _actualizarConteo();
    ST.colaRender = [];
    if(!ST.paginas.length){
      body.innerHTML = _dropHTML(ST.tab === 'div' ? 'Arrastra aquí el PDF que vas a dividir' : 'Arrastra aquí tu PDF desde el escritorio o una carpeta',
        'o haz clic para elegirlo · aparecen sus páginas al instante');
      return;
    }
    var ayuda = { org: 'Arrastra una página para cambiarla de lugar. Tócala para marcarla.', div: ST.div && ST.div.modo === 'extraer' ? 'Toca las hojas que quieres extraer: se marcan y su número aparece arriba. Con 🔍 la ves en grande.' : 'Toca una hoja para verla en grande.',
      edit: 'Toca la página que vas a editar.', conv: 'Marca las páginas a convertir; si no marcas ninguna, se convierten todas.' }[ST.tab] || '';
    var tam = _tam(), amplia = ST.tab === 'div' && !(ST.div && ST.div.modo === 'extraer');
    var h = '<div class="pdfe-tam"><p>' + ayuda + '</p><div role="radiogroup" aria-label="Tamaño de las hojas"><span>Tamaño de las hojas</span>' + [['s', 'Chicas'], ['m', 'Medianas'], ['l', 'Grandes']].map(function(t){
        return '<button type="button" role="radio" aria-checked="' + (tam === t[0]) + '" class="' + (tam === t[0] ? 'on' : '') + '" data-pe="tam" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div></div><div class="pdfe-grid t-' + tam + '" id="pdfe-grid">';
    ST.paginas.forEach(function(pg, i){
      var nOps = (pg.ops || []).length + (pg.aplanadaDataUrl ? 1 : 0);
      h += '<div class="pdfe-card' + (pg.sel ? ' sel' : '') + '" data-idx="' + i + '"' + (ST.tab === 'org' ? ' draggable="true"' : '') + '>' +
        '<div class="pdfe-thumb-wrap" data-pe="' + (amplia ? 'ampliar' : 'toggle-sel') + '" data-idx="' + i + '" title="' + (ST.tab === 'edit' ? 'Editar esta página' : (amplia ? 'Ver en grande' : 'Marcar o desmarcar')) + '">' +
          '<span class="pdfe-badge-num">' + (i + 1) + '</span>' +
          (nOps ? '<span class="pdfe-badge-ed">✏️ ' + nOps + '</span>' : '') +
          (pg.aplanadaDataUrl
            ? '<img src="' + pg.aplanadaDataUrl + '" alt="Página ' + (i + 1) + '">'
            : '<canvas id="pdfe-cv-' + pg.uid + '" width="160" height="210"></canvas>') +
          (ST.tab !== 'edit' ? '<button type="button" class="pdfe-lupa" data-pe="ampliar" data-idx="' + i + '" aria-label="Ver en grande la página ' + (i + 1) + '" title="Ver en grande">🔍</button>' : '') +
          (ST.tab !== 'edit' && !amplia ? '<span class="pdfe-chk" aria-hidden="true">' + (pg.sel ? '✓' : '') + '</span>' : '') +
        '</div>' +
        (ST.tab === 'org' ?
        '<div class="pdfe-card-ops">' +
          '<button type="button" class="pdfe-mini" data-pe="mover-izq" data-idx="' + i + '" title="Mover antes" aria-label="Mover antes">◀</button>' +
          '<button type="button" class="pdfe-mini" data-pe="rotar" data-idx="' + i + '" title="Girar 90°" aria-label="Girar">↻</button>' +
          '<button type="button" class="pdfe-mini" data-pe="duplicar" data-idx="' + i + '" title="Duplicar" aria-label="Duplicar">⧉</button>' +
          '<button type="button" class="pdfe-mini" data-pe="borrar-uno" data-idx="' + i + '" title="Quitar" aria-label="Quitar" style="color:#B91C1C">✕</button>' +
          '<button type="button" class="pdfe-mini" data-pe="mover-der" data-idx="' + i + '" title="Mover después" aria-label="Mover después">▶</button>' +
        '</div>' : '') +
        (ST.tab === 'conv' ? '<div class="pdfe-card-ops"><button type="button" class="pdfe-mini" data-pe="copiar-img" data-idx="' + i + '">📋 Copiar como imagen</button></div>' : '') +
      '</div>';
    });
    h += '</div>';
    body.innerHTML = h;
    if(ST.tab === 'org') _arrastrable(document.getElementById('pdfe-grid'), '.pdfe-card', 'data-idx', function(de, a){
      _guardarSnapshot(); var x = ST.paginas.splice(de, 1)[0]; ST.paginas.splice(a, 0, x); _pintarGrid();
    });
    ST.paginas.forEach(function(pg){
      if(!pg.aplanadaDataUrl) ST.colaRender.push(pg);
    });
    _procesarColaRender();
  }

  /* 23/12/2026 · Marcelo: «en esa partecita las hojas son muy chicas… agrandar más las hojas o que se apriete la hoja y se agrande la
     imagen». El tamaño se elige (y se recuerda); al dividir salen grandes; y cada hoja se abre en grande, con flechas y su marca. */
  function _tam(){
    if(!ST.tam){ var g = null; try{ g = localStorage.getItem('sstp_pdf_tam'); }catch(_g){} ST.tam = /^[sml]$/.test(g || '') ? g : ''; }
    return ST.tam || (ST.tab === 'div' ? 'l' : 'm');
  }
  function _ampliar(i){
    if(i < 0 || i >= ST.paginas.length) return;
    var v = document.getElementById('pdfe-amp'), pg = ST.paginas[i], marca = ST.tab === 'org' || ST.tab === 'conv' || ST.tab === 'div';
    if(!v){ v = document.createElement('div'); v.id = 'pdfe-amp'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); document.getElementById('pdfe-modal').appendChild(v); }
    if(ST.amp == null) ST.ampFoco = document.activeElement;
    ST.amp = i; var z = ST.ampZ || 1, id = ST.ampId = (ST.ampId || 0) + 1;
    v.hidden = false; v.setAttribute('aria-label', 'Página ' + (i + 1) + ' de ' + ST.paginas.length);
    v.innerHTML = '<div class="pdfe-amp-cab"><b>Página ' + (i + 1) + ' de ' + ST.paginas.length + '</b><span>' + (marca ? '<button type="button" class="pdfe-btn' + (pg.sel ? ' pri' : '') + '" data-pe="amp-marca">' + (pg.sel ? '✓ Marcada' : (ST.tab === 'div' ? 'Marcar para extraer' : 'Marcar esta hoja')) + '</button>' : '') +
      '<button type="button" class="pdfe-btn" data-pe="amp-menos" aria-label="Alejar"' + (z <= 1 ? ' disabled' : '') + '>−</button><button type="button" class="pdfe-btn" data-pe="amp-mas" aria-label="Acercar"' + (z >= 3 ? ' disabled' : '') + '>+</button><button type="button" class="pdfe-btn" data-pe="amp-cerrar">Cerrar</button></span></div>' +
      '<button type="button" class="pdfe-amp-ir izq" data-pe="amp-ant" aria-label="Página anterior"' + (i ? '' : ' disabled') + '>‹</button><div class="pdfe-amp-hoja" tabindex="0"><span class="pdfe-amp-esp">Abriendo la hoja…</span></div><button type="button" class="pdfe-amp-ir der" data-pe="amp-sig" aria-label="Página siguiente"' + (i < ST.paginas.length - 1 ? '' : ' disabled') + '>›</button>';
    var c = v.querySelector('.pdfe-amp-hoja'), alto = Math.max(300, c.clientHeight - 24), ancho = Math.max(260, c.clientWidth - 24);
    try{ c.focus({ preventScroll:true }); }catch(_f){}
    var pon = function(el, w0, h0){ if(ST.ampId !== id) return; var e = Math.min(ancho / w0, alto / h0) * z; el.style.width = Math.round(w0 * e) + 'px'; el.style.height = Math.round(h0 * e) + 'px'; c.innerHTML = ''; c.appendChild(el); };
    if(pg.aplanadaDataUrl){ var im = new Image(); im.alt = 'Página ' + (i + 1); im.onload = function(){ pon(im, im.naturalWidth, im.naturalHeight); }; im.src = pg.aplanadaDataUrl; return; }
    var src = ST.fuentes[pg.fuenteIdx]; if(!src || !src.pdfjsDoc) return;
    src.pdfjsDoc.getPage(pg.pageIdx + 1).then(function(page){
      var rot = (page.rotate + pg.rot) % 360, v0 = page.getViewport({ scale:1, rotation:rot }), dp = Math.min(2, window.devicePixelRatio || 1), e = Math.min(ancho / v0.width, alto / v0.height) * z * dp;
      e = Math.min(e, 5000 / Math.max(v0.width, v0.height));
      var vp = page.getViewport({ scale:e, rotation:rot }), cv = document.createElement('canvas'); cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
      return page.render({ canvasContext:cv.getContext('2d'), viewport:vp }).promise.then(function(){ pon(cv, v0.width, v0.height); });
    }).catch(function(){ if(ST.ampId === id) c.innerHTML = '<span class="pdfe-amp-esp">No se pudo abrir esta hoja.</span>'; });
  }
  function _ampCerrar(){ var v = document.getElementById('pdfe-amp'); if(v){ v.hidden = true; v.innerHTML = ''; } ST.amp = null; ST.ampZ = 1; try{ if(ST.ampFoco && ST.ampFoco.isConnected) ST.ampFoco.focus(); }catch(_f){} }
  function _ampTecla(ev){
    if(ST.amp == null) return;
    if(ev.key === 'Escape'){ ev.preventDefault(); ev.stopPropagation(); _ampCerrar(); }
    else if(ev.key === 'ArrowRight'){ ev.preventDefault(); ev.stopPropagation(); if(ST.amp < ST.paginas.length - 1) _ampliar(ST.amp + 1); }
    else if(ev.key === 'ArrowLeft'){ ev.preventDefault(); ev.stopPropagation(); if(ST.amp > 0) _ampliar(ST.amp - 1); }
  }
  document.addEventListener('keydown', _ampTecla, true);

  function _procesarColaRender(){
    if(ST.renderActivo || !ST.colaRender.length) return;
    ST.renderActivo = true;
    var pg = ST.colaRender.shift();
    var cv = document.getElementById('pdfe-cv-' + pg.uid);
    var src = ST.fuentes[pg.fuenteIdx];
    if(!cv || !src || !src.pdfjsDoc){
      ST.renderActivo = false;
      setTimeout(_procesarColaRender, 10);
      return;
    }
    src.pdfjsDoc.getPage(pg.pageIdx + 1).then(function(page){
      var vp0 = page.getViewport({ scale: 1, rotation: (page.rotate + pg.rot) % 360 });
      var T = { s:[200, 260], m:[300, 400], l:[440, 600] }[_tam()], dp = ST.paginas.length > 60 ? 1 : Math.min(1.5, window.devicePixelRatio || 1);   /* muchas hojas: sin el doble de puntos, para que no pese */
      var esc = Math.min(T[0] * dp / vp0.width, T[1] * dp / vp0.height);
      var vp = page.getViewport({ scale: esc, rotation: (page.rotate + pg.rot) % 360 });
      cv.width = Math.max(1, Math.floor(vp.width));
      cv.height = Math.max(1, Math.floor(vp.height));
      var ctx = cv.getContext('2d');
      return page.render({ canvasContext: ctx, viewport: vp }).promise;
    }).catch(function(){}).then(function(){
      ST.renderActivo = false;
      if(ST.colaRender.length) setTimeout(_procesarColaRender, 12);
    });
  }

  function _renderizarPaginaAltaRes(pg, escala){
    escala = escala || 2;
    if(pg.aplanadaDataUrl) return Promise.resolve(pg.aplanadaDataUrl);
    var src = ST.fuentes[pg.fuenteIdx];
    return src.pdfjsDoc.getPage(pg.pageIdx + 1).then(function(page){
      var vp = page.getViewport({ scale: escala, rotation: (page.rotate + pg.rot) % 360 });
      var cv = document.createElement('canvas');
      cv.width = Math.floor(vp.width);
      cv.height = Math.floor(vp.height);
      var ctx = cv.getContext('2d');
      return page.render({ canvasContext: ctx, viewport: vp }).promise.then(function(){
        return cv.toDataURL('image/png');
      });
    });
  }

  function _hexARgb(hex){
    var h = String(hex || '#08222F').replace('#', '');
    if(h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    var n = parseInt(h, 16) || 0;
    return window.PDFLib.rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
  }

  function _compilarPdfDeLista(listaPaginas){
    var PDFLib = window.PDFLib;
    var outDoc = null;
    var cargados = {};

    function cargarFuentePdfLib(fIdx){
      if(cargados[fIdx]) return Promise.resolve(cargados[fIdx]);
      return PDFLib.PDFDocument.load(ST.fuentes[fIdx].bytes, { ignoreEncryption: true }).then(function(doc){
        cargados[fIdx] = doc;
        return doc;
      });
    }

    return PDFLib.PDFDocument.create().then(function(doc){
      outDoc = doc;
      return outDoc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    }).then(function(fontBold){
      var seq = Promise.resolve();
      listaPaginas.forEach(function(pg){
        seq = seq.then(function(){
          if(pg.aplanadaDataUrl){
            return fetch(pg.aplanadaDataUrl).then(function(r){ return r.arrayBuffer(); }).then(function(ab){
              return outDoc.embedPng(ab);
            }).then(function(img){
              var p = outDoc.addPage([img.width, img.height]);
              p.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
              return p;
            });
          }
          return cargarFuentePdfLib(pg.fuenteIdx).then(function(srcDoc){
            return outDoc.copyPages(srcDoc, [pg.pageIdx]).then(function(copied){
              var p = copied[0];
              if(pg.rot){
                var cur = p.getRotation().angle || 0;
                p.setRotation(PDFLib.degrees((cur + pg.rot) % 360));
              }
              outDoc.addPage(p);
              return p;
            });
          });
        }).then(function(pdfPage){
          var ops = pg.ops || [];
          var sz = pdfPage.getSize();
          var opSeq = Promise.resolve();
          ops.forEach(function(op){
            opSeq = opSeq.then(function(){
              var x = (op.xPct / 100) * sz.width;
              var yTop = (op.yPct / 100) * sz.height;
              if(op.tipo === 'texto'){
                var fSize = Math.max(8, Math.min(72, Number(op.size) || 14));
                pdfPage.drawText(String(op.texto || ''), {
                  x: x, y: Math.max(4, sz.height - yTop - fSize),
                  size: fSize, font: fontBold, color: _hexARgb(op.color || '#08222F')
                });
              } else if(op.tipo === 'tapar' || op.tipo === 'resaltar'){
                var w = ((op.wPct || 25) / 100) * sz.width;
                var h = ((op.hPct || 6) / 100) * sz.height;
                pdfPage.drawRectangle({
                  x: x, y: Math.max(0, sz.height - yTop - h), width: w, height: h,
                  color: _hexARgb(op.tipo === 'tapar' ? '#FFFFFF' : '#FFC933'),
                  opacity: op.tipo === 'tapar' ? 1 : 0.38
                });
              } else if(op.tipo === 'imagen' && op.dataUrl){
                return fetch(op.dataUrl).then(function(r){ return r.arrayBuffer(); }).then(function(ab){
                  return /png/i.test(op.mime || op.dataUrl) ? outDoc.embedPng(ab) : outDoc.embedJpg(ab);
                }).then(function(img){
                  var iw = ((op.wPct || 25) / 100) * sz.width;
                  var ih = iw * (img.height / Math.max(1, img.width));
                  pdfPage.drawImage(img, { x: x, y: Math.max(0, sz.height - yTop - ih), width: iw, height: ih });
                });
              }
            });
          });
          return opSeq;
        });
      });
      return seq.then(function(){ return outDoc.save(); });
    });
  }

  function _descargarBlob(blob, nombre){
    var a = document.createElement('a');
    var u = URL.createObjectURL(blob);
    a.href = u;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(u); }, 4000);
    setTimeout(_avTrasBajar, 700);
  }

  function _nombreBase(){
    return String(ST.nombre || 'documento').replace(/\.pdf$/i, '').replace(/[^\w\-áéíóúÁÉÍÓÚñÑ ]+/g, '').trim() || 'documento';
  }

  function _paginasMarcadas(){
    return ST.paginas.filter(function(p){ return p.sel; });
  }

  function _dividirUnoPorUnoZip(){
    var sel = _paginasMarcadas();
    if(!sel.length){ _aviso('Marca al menos una hoja (o toca «Todas») para dividir.', 'mal'); return; }
    if(ST.enVuelo) return;
    ST.enVuelo = true;
    _aviso('Dividiendo ' + sel.length + ' hojas en archivos PDF individuales…', 'info');
    var zip = new window.JSZip();
    var base = _nombreBase();
    var seq = Promise.resolve();
    sel.forEach(function(pg, k){
      seq = seq.then(function(){
        var numStr = String(ST.paginas.indexOf(pg) + 1);
        while(numStr.length < 3) numStr = '0' + numStr;
        return _compilarPdfDeLista([pg]).then(function(bytes){
          zip.file(base + '_pag_' + numStr + '.pdf', bytes);
        });
      });
    });
    seq.then(function(){
      return zip.generateAsync({ type: 'blob' });
    }).then(function(blob){
      _descargarBlob(blob, base + '_dividido_' + sel.length + '_hojas.zip');
      _aviso('ZIP descargado con ' + sel.length + ' archivos PDF separados.', 'ok');
    }).catch(function(err){
      _aviso('Error al dividir PDF: ' + (err && err.message ? err.message : err), 'mal');
    }).then(function(){ ST.enVuelo = false; });
  }

  function _extraerHojas(modificarOriginal){
    var sel = _paginasMarcadas();
    if(!sel.length){ _aviso('Marca las hojas que deseas extraer.', 'mal'); return; }
    /* 23/12/2026 · «retirar todas las hojas» ya no se bloquea: se descargan y el documento queda vacío (Deshacer lo trae) */
    if(ST.enVuelo) return;
    ST.enVuelo = true;
    _aviso('Generando PDF con ' + sel.length + ' hojas extraídas…', 'info');
    _compilarPdfDeLista(sel).then(function(bytes){
      _descargarBlob(new Blob([bytes], { type: 'application/pdf' }), _nombreBase() + '_extraido_' + sel.length + 'p.pdf');
      if(modificarOriginal && sel.length >= ST.paginas.length){
        _vaciar();
        _aviso('Se descargaron todas las hojas y el documento quedó vacío (puedes usar Deshacer).', 'ok');
      } else if(modificarOriginal){
        _guardarSnapshot();
        ST.paginas = ST.paginas.filter(function(p){ return !p.sel; });
        _pintarGrid();
        _aviso('Hojas extraídas y quitadas del documento actual (puedes usar Deshacer).', 'ok');
      } else {
        _aviso('Hojas extraídas sin modificar el documento original.', 'ok');
      }
    }).catch(function(err){
      _aviso('No se pudo extraer: ' + (err && err.message ? err.message : err), 'mal');
    }).then(function(){ ST.enVuelo = false; });
  }

  function _exportarPdfAImagenes(){
    var sel = _paginasMarcadas();
    if(!sel.length) sel = ST.paginas.slice();
    if(!sel.length){ _aviso('No hay páginas cargadas.', 'mal'); return; }
    if(ST.enVuelo) return;
    ST.enVuelo = true;
    _aviso('Convirtiendo ' + sel.length + ' páginas a imágenes PNG…', 'info');
    var base = _nombreBase();
    if(sel.length === 1){
      _renderizarPaginaAltaRes(sel[0], 2).then(function(du){
        return fetch(du).then(function(r){ return r.blob(); });
      }).then(function(blob){
        _descargarBlob(blob, base + '_pag_' + (ST.paginas.indexOf(sel[0]) + 1) + '.png');
        _aviso('Imagen PNG descargada.', 'ok');
      }).catch(function(err){
        _aviso('Error al convertir a imagen: ' + err, 'mal');
      }).then(function(){ ST.enVuelo = false; });
      return;
    }
    var zip = new window.JSZip();
    var seq = Promise.resolve();
    sel.forEach(function(pg){
      seq = seq.then(function(){
        var numStr = String(ST.paginas.indexOf(pg) + 1);
        while(numStr.length < 3) numStr = '0' + numStr;
        return _renderizarPaginaAltaRes(pg, 1.8).then(function(du){
          zip.file(base + '_pag_' + numStr + '.png', du.split(',')[1], { base64: true });
        });
      });
    });
    seq.then(function(){ return zip.generateAsync({ type: 'blob' }); }).then(function(blob){
      _descargarBlob(blob, base + '_imagenes_' + sel.length + '.zip');
      _aviso('ZIP con ' + sel.length + ' imágenes PNG descargado.', 'ok');
    }).catch(function(err){
      _aviso('Error convirtiendo a imágenes: ' + err, 'mal');
    }).then(function(){ ST.enVuelo = false; });
  }

  function _copiarHojaComoImagen(idx){
    var pg = ST.paginas[idx];
    if(!pg) return;
    _aviso('Renderizando hoja ' + (idx + 1) + ' como imagen…', 'info');
    _renderizarPaginaAltaRes(pg, 2).then(function(du){
      return fetch(du).then(function(r){ return r.blob(); }).then(function(blob){
        if(navigator.clipboard && window.ClipboardItem){
          return navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]).then(function(){
            _aviso('Hoja ' + (idx + 1) + ' copiada al portapapeles como imagen PNG.', 'ok');
          });
        }
        _descargarBlob(blob, _nombreBase() + '_pag_' + (idx + 1) + '.png');
        _aviso('Imagen de la hoja ' + (idx + 1) + ' descargada.', 'ok');
      });
    }).catch(function(){
      _aviso('El navegador bloqueó el portapapeles; usa «PDF → Imágenes» para descargarla.', 'mal');
    });
  }

  function _abrirEditorPagina(idx){
    var pg = ST.paginas[idx];
    if(!pg) return;
    ST.editIdx = idx;
    var ov = document.getElementById('pdfe-ed-ov');
    if(!ov) return;
    ov.hidden = false;
    ov.innerHTML =
      '<div class="pdfe-ed-box">' +
        '<div class="pdfe-cab">' +
          '<b>✏️ Editando Página ' + (idx + 1) + '</b>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            '<button type="button" class="pdfe-btn" data-ed="deshacer" title="Deshacer (Ctrl+Z)"' + (ST.historial.length ? '' : ' disabled') + '>↩ Deshacer</button>' +
            '<button type="button" class="pdfe-btn" data-ed="rehacer" title="Rehacer (Ctrl+Y)"' + (ST.rehacer.length ? '' : ' disabled') + '>↪ Rehacer</button>' +
            '<button type="button" class="pdfe-btn" data-ed="aplanar-img">🖼️ Convertir esta hoja en imagen dentro del PDF</button>' +
            '<button type="button" class="pdfe-btn pri" data-ed="cerrar-ed">✓ Listo</button>' +
          '</div>' +
        '</div>' +
        '<div class="pdfe-ed-main">' +
          '<div class="pdfe-ed-stage"><div class="pdfe-canvas-wrap" id="pdfe-ed-wrap"><canvas id="pdfe-ed-cv"></canvas></div></div>' +
          '<div class="pdfe-ed-side">' +
            '<b style="font-size:13px">Herramienta (haz clic sobre la hoja para colocar)</b>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">' +
              '<button type="button" class="pdfe-btn' + (ST.herr === 'texto' ? ' pri' : '') + '" data-ed="h-texto">🔤 Texto</button>' +
              '<button type="button" class="pdfe-btn' + (ST.herr === 'tapar' ? ' pri' : '') + '" data-ed="h-tapar">⬜ Tapar</button>' +
              '<button type="button" class="pdfe-btn' + (ST.herr === 'resaltar' ? ' pri' : '') + '" data-ed="h-resaltar">🖍️ Resaltar</button>' +
              '<button type="button" class="pdfe-btn' + (ST.herr === 'imagen' ? ' pri' : '') + '" data-ed="h-imagen">🖼️ Firma / Img</button>' +
            '</div>' +
            '<div id="pdfe-ed-ctrl"></div>' +
            '<b style="font-size:12.5px;margin-top:6px">Elementos añadidos en esta hoja</b>' +
            '<div id="pdfe-ed-ops"></div>' +
            '<input type="file" id="pdfe-ed-imgfile" accept="image/png,image/jpeg" hidden>' +
          '</div>' +
        '</div>' +
      '</div>';

    _pintarControlesEditor();
    _dibujarEditorCanvas();
    ov.onclick = function(ev){
      var b = ev.target.closest('[data-ed]');
      if(!b) return;
      var a = b.getAttribute('data-ed');
      if(a === 'cerrar-ed'){ ov.hidden = true; _pintarGrid(); return; }
      if(a === 'deshacer'){ _deshacer(); return; }
      if(a === 'rehacer'){ _rehacer(); return; }
      if(a === 'h-texto'){ ST.herr = 'texto'; _abrirEditorPagina(ST.editIdx); return; }
      if(a === 'h-tapar'){ ST.herr = 'tapar'; _abrirEditorPagina(ST.editIdx); return; }
      if(a === 'h-resaltar'){ ST.herr = 'resaltar'; _abrirEditorPagina(ST.editIdx); return; }
      if(a === 'h-imagen'){ ST.herr = 'imagen'; _abrirEditorPagina(ST.editIdx); return; }
      if(a === 'subir-firma'){ var fi = document.getElementById('pdfe-ed-imgfile'); if(fi) fi.click(); return; }
      if(a === 'quitar-op'){
        var oi = parseInt(b.getAttribute('data-oi'), 10);
        _guardarSnapshot();
        ST.paginas[ST.editIdx].ops.splice(oi, 1);
        _dibujarEditorCanvas();
        _pintarListaOpsEditor();
        return;
      }
      if(a === 'aplanar-img'){
        _renderizarPaginaAltaRes(ST.paginas[ST.editIdx], 2).then(function(du){
          _guardarSnapshot();
          ST.paginas[ST.editIdx].aplanadaDataUrl = du;
          _dibujarEditorCanvas(); _botonesDeshacer();
          _aviso('Hoja convertida como imagen dentro del PDF.', 'ok');
        });
      }
    };
    var fi2 = document.getElementById('pdfe-ed-imgfile');
    if(fi2){
      fi2.onchange = function(){
        var f = fi2.files && fi2.files[0]; if(!f) return;
        if(f.size > MAX_IMG_BYTES){ _aviso('La imagen supera 15 MB.', 'mal'); return; }
        _leerArchivoDataUrl(f).then(function(du){
          ST.imgPendiente = { dataUrl: du, mime: f.type || 'image/png' };
          _aviso('Imagen lista. Ahora haz clic sobre la hoja donde quieres pegarla.', 'ok');
        });
      };
    }
    var wrap = document.getElementById('pdfe-ed-wrap');
    if(wrap){
      wrap.onclick = function(ev){
        var cv = document.getElementById('pdfe-ed-cv');
        if(!cv) return;
        var rect = cv.getBoundingClientRect();
        var xPct = Math.max(0, Math.min(96, ((ev.clientX - rect.left) / rect.width) * 100));
        var yPct = Math.max(0, Math.min(96, ((ev.clientY - rect.top) / rect.height) * 100));
        var curPg = ST.paginas[ST.editIdx];
        if(!curPg) return;
        if(ST.herr === 'texto'){
          var tx = String((document.getElementById('pdfe-tx-val') || {}).value || '').trim();
          if(!tx){ _aviso('Escribe primero el texto en el panel derecho.', 'mal'); return; }
          var sz = parseInt((document.getElementById('pdfe-tx-sz') || {}).value, 10) || 14;
          var col = (document.getElementById('pdfe-tx-col') || {}).value || '#08222F';
          _guardarSnapshot();
          curPg.ops.push({ tipo: 'texto', texto: tx, size: sz, color: col, xPct: xPct, yPct: yPct });
        } else if(ST.herr === 'tapar' || ST.herr === 'resaltar'){
          var wp = parseInt((document.getElementById('pdfe-bx-w') || {}).value, 10) || 26;
          var hp = parseInt((document.getElementById('pdfe-bx-h') || {}).value, 10) || 5;
          _guardarSnapshot();
          curPg.ops.push({ tipo: ST.herr, wPct: wp, hPct: hp, xPct: xPct, yPct: yPct });
        } else if(ST.herr === 'imagen'){
          if(!ST.imgPendiente){ _aviso('Primero elige una imagen o firma PNG/JPG en el panel derecho.', 'mal'); return; }
          var iw = parseInt((document.getElementById('pdfe-im-w') || {}).value, 10) || 24;
          _guardarSnapshot();
          curPg.ops.push({ tipo: 'imagen', dataUrl: ST.imgPendiente.dataUrl, mime: ST.imgPendiente.mime, wPct: iw, xPct: xPct, yPct: yPct });
        }
        _dibujarEditorCanvas();
        _pintarListaOpsEditor();
      };
    }
  }

  function _pintarControlesEditor(){
    var c = document.getElementById('pdfe-ed-ctrl'); if(!c) return;
    if(ST.herr === 'texto'){
      c.innerHTML =
        '<label style="font-size:12px;font-weight:700">Texto a insertar</label>' +
        '<input type="text" id="pdfe-tx-val" class="pdfe-in" style="width:100%" placeholder="Ej: APROBADO SSOMA">' +
        '<div style="display:flex;gap:6px;margin-top:6px">' +
          '<input type="number" id="pdfe-tx-sz" class="pdfe-in" style="width:76px" value="14" min="8" max="60" title="Tamaño">' +
          '<input type="color" id="pdfe-tx-col" class="pdfe-in" style="width:52px;padding:2px" value="#08222F">' +
        '</div>';
    } else if(ST.herr === 'tapar' || ST.herr === 'resaltar'){
      c.innerHTML =
        '<div style="display:flex;gap:6px">' +
          '<div><label style="font-size:11px;font-weight:700">Ancho %</label><input type="number" id="pdfe-bx-w" class="pdfe-in" style="width:100%" value="26" min="4" max="100"></div>' +
          '<div><label style="font-size:11px;font-weight:700">Alto %</label><input type="number" id="pdfe-bx-h" class="pdfe-in" style="width:100%" value="5" min="2" max="100"></div>' +
        '</div>';
    } else {
      c.innerHTML =
        '<button type="button" class="pdfe-btn osc" style="width:100%" data-ed="subir-firma">📎 Elegir imagen / firma PNG</button>' +
        '<label style="font-size:11px;font-weight:700;display:block;margin-top:6px">Ancho en hoja (%)</label>' +
        '<input type="number" id="pdfe-im-w" class="pdfe-in" style="width:100%" value="24" min="5" max="95">';
    }
    _pintarListaOpsEditor();
  }

  function _pintarListaOpsEditor(){
    var box = document.getElementById('pdfe-ed-ops'); if(!box) return;
    var ops = (ST.paginas[ST.editIdx] && ST.paginas[ST.editIdx].ops) || [];
    if(!ops.length){ box.innerHTML = '<small style="color:#64748B">Ningún elemento agregado todavía.</small>'; return; }
    box.innerHTML = ops.map(function(o, i){
      var lbl = o.tipo === 'texto' ? ('🔤 ' + o.texto.slice(0, 22)) : (o.tipo === 'tapar' ? '⬜ Blanqueo' : (o.tipo === 'resaltar' ? '🖍️ Resaltado' : '🖼️ Imagen/Firma'));
      return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;background:#fff;border:1px solid #E2E8F0;border-radius:8px;margin-bottom:5px;font-size:12px">' +
        '<span>' + _esc(lbl) + '</span>' +
        '<button type="button" class="pdfe-mini" style="flex:0;color:#B91C1C" data-ed="quitar-op" data-oi="' + i + '">✕</button>' +
      '</div>';
    }).join('');
  }

  function _dibujarEditorCanvas(){
    var pg = ST.paginas[ST.editIdx];
    var cv = document.getElementById('pdfe-ed-cv');
    if(!pg || !cv) return;
    _renderizarPaginaAltaRes(pg, 1.4).then(function(du){
      var img = new Image();
      img.onload = function(){
        cv.width = img.width; cv.height = img.height;
        var ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0);
        (pg.ops || []).forEach(function(op){
          var x = (op.xPct / 100) * cv.width;
          var y = (op.yPct / 100) * cv.height;
          if(op.tipo === 'texto'){
            ctx.fillStyle = op.color || '#08222F';
            ctx.font = 'bold ' + Math.round((op.size || 14) * 1.4) + 'px sans-serif';
            ctx.fillText(op.texto || '', x, y + Math.round((op.size || 14) * 1.4));
          } else if(op.tipo === 'tapar'){
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(x, y, (op.wPct / 100) * cv.width, (op.hPct / 100) * cv.height);
            ctx.strokeStyle = '#94A3B8'; ctx.strokeRect(x, y, (op.wPct / 100) * cv.width, (op.hPct / 100) * cv.height);
          } else if(op.tipo === 'resaltar'){
            ctx.fillStyle = 'rgba(255, 201, 51, 0.38)';
            ctx.fillRect(x, y, (op.wPct / 100) * cv.width, (op.hPct / 100) * cv.height);
          } else if(op.tipo === 'imagen' && op.dataUrl){
            var im2 = new Image();
            im2.onload = function(){
              var iw = (op.wPct / 100) * cv.width;
              var ih = iw * (im2.height / Math.max(1, im2.width));
              ctx.drawImage(im2, x, y, iw, ih);
            };
            im2.src = op.dataUrl;
          }
        });
      };
      img.src = du;
    });
  }

  function _abrirModalImagenesAPdf(){
    var ov = document.getElementById('pdfe-img-ov');
    if(!ov) return;
    ST.imgsBuilder = [];
    ov.hidden = false;
    function pintar(){
      ov.innerHTML =
        '<div class="pdfe-ed-box" style="max-width:740px;height:auto;max-height:86vh">' +
          '<div class="pdfe-cab"><b>🖼️ Convertir Imágenes a PDF</b><button type="button" class="pdfe-btn pel" data-ib="cerrar">✕ Cerrar</button></div>' +
          '<div style="padding:16px;overflow:auto">' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">' +
              '<button type="button" class="pdfe-btn osc" data-ib="agregar">➕ Seleccionar fotos (JPG/PNG)</button>' +
              '<select id="pdfe-ib-ori" class="pdfe-in"><option value="a4v">A4 Vertical</option><option value="a4h">A4 Horizontal</option><option value="auto">Ajustar a cada imagen</option></select>' +
              '<input type="text" id="pdfe-ib-nom" class="pdfe-in" style="flex:1;min-width:170px" placeholder="Nombre del PDF" value="imagenes_obra.pdf">' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px">' +
              (ST.imgsBuilder.length ? ST.imgsBuilder.map(function(it, i){
                return '<div style="border:1px solid #CBD5E1;border-radius:10px;padding:6px;background:#F8FAFC;text-align:center">' +
                  '<img src="' + it.dataUrl + '" style="width:100%;height:110px;object-fit:cover;border-radius:6px">' +
                  '<div style="font-size:11px;margin:4px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (i + 1) + '. ' + _esc(it.nombre) + '</div>' +
                  '<button type="button" class="pdfe-mini" style="color:#B91C1C" data-ib="quitar" data-i="' + i + '">Quitar</button>' +
                '</div>';
              }).join('') : '<p style="color:#64748B;grid-column:1/-1">Selecciona una o varias fotografías para generar el PDF.</p>') +
            '</div>' +
            '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px">' +
              '<button type="button" class="pdfe-btn" data-ib="crear-abrir">Abrir en Estudio PDF</button>' +
              '<button type="button" class="pdfe-btn pri" data-ib="crear-descargar">⬇️ Generar y Descargar PDF</button>' +
            '</div>' +
            '<input type="file" id="pdfe-ib-files" accept="image/png,image/jpeg,image/webp" multiple hidden>' +
          '</div>' +
        '</div>';
      var fi = document.getElementById('pdfe-ib-files');
      if(fi){
        fi.onchange = function(){
          var files = Array.prototype.slice.call(fi.files || []);
          var seq = Promise.resolve();
          files.forEach(function(f){
            if(f.size > MAX_IMG_BYTES) return;
            seq = seq.then(function(){
              return _leerArchivoDataUrl(f).then(function(du){
                ST.imgsBuilder.push({ id: _uid(), file: f, dataUrl: du, nombre: f.name });
              });
            });
          });
          seq.then(pintar);
        };
      }
    }
    pintar();
    ov.onclick = function(ev){
      var b = ev.target.closest('[data-ib]'); if(!b) return;
      var a = b.getAttribute('data-ib');
      if(a === 'cerrar'){ ov.hidden = true; return; }
      if(a === 'agregar'){ var fi = document.getElementById('pdfe-ib-files'); if(fi) fi.click(); return; }
      if(a === 'quitar'){ ST.imgsBuilder.splice(parseInt(b.getAttribute('data-i'), 10), 1); pintar(); return; }
      if(a === 'crear-abrir' || a === 'crear-descargar'){
        if(!ST.imgsBuilder.length){ _aviso('Agrega al menos una imagen.', 'mal'); return; }
        var ori = (document.getElementById('pdfe-ib-ori') || {}).value || 'a4v';
        var nom = ((document.getElementById('pdfe-ib-nom') || {}).value || 'imagenes_obra.pdf').trim();
        if(!/\.pdf$/i.test(nom)) nom += '.pdf';
        _construirPdfDesdeImagenes(ST.imgsBuilder.map(function(x){ return x.file; }), ori).then(function(bytes){
          ov.hidden = true;
          if(a === 'crear-descargar'){
            _descargarBlob(new Blob([bytes], { type: 'application/pdf' }), nom);
            _aviso('PDF generado desde ' + ST.imgsBuilder.length + ' imágenes.', 'ok');
          } else {
            _cargarPdfBytes(bytes, nom);
          }
        }).catch(function(err){ _aviso('Error creando PDF: ' + err, 'mal'); });
      }
    };
  }

  function _construirPdfDesdeImagenes(files, ori){
    ori = ori || 'a4v';
    return _asegurarLibs().then(function(){
      return window.PDFLib.PDFDocument.create().then(function(doc){
        var seq = Promise.resolve();
        files.forEach(function(f){
          seq = seq.then(function(){
            return _leerArchivoDataUrl(f).then(function(du){
              return new Promise(function(res, rej){
                var im = new Image();
                im.onload = function(){
                  var cv = document.createElement('canvas');
                  cv.width = im.naturalWidth; cv.height = im.naturalHeight;
                  cv.getContext('2d').drawImage(im, 0, 0);
                  var jpgUrl = cv.toDataURL('image/jpeg', 0.88);
                  fetch(jpgUrl).then(function(r){ return r.arrayBuffer(); }).then(function(ab){
                    return doc.embedJpg(ab);
                  }).then(function(eImg){
                    var pw = 595.28, ph = 841.89;
                    if(ori === 'a4h'){ pw = 841.89; ph = 595.28; }
                    else if(ori === 'auto'){ pw = eImg.width; ph = eImg.height; }
                    var pg = doc.addPage([pw, ph]);
                    var m = ori === 'auto' ? 0 : 24;
                    var sc = Math.min((pw - m * 2) / eImg.width, (ph - m * 2) / eImg.height);
                    var dw = eImg.width * sc, dh = eImg.height * sc;
                    pg.drawImage(eImg, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
                    res();
                  }, rej);
                };
                im.onerror = rej;
                im.src = du;
              });
            });
          });
        });
        return seq.then(function(){ return doc.save(); });
      });
    });
  }

  /* 23/12/2026 · «Guardar en Documentos» de la empresa: antes buscaba la obra con funciones de la app (empActiva, sbPost)
     que el portal no tiene, y pedía nombre y carpeta con ventanitas del navegador: no guardaba. Ahora usa la obra abierta
     en el portal (también en la ventana propia), sube con subirArchivoP y elige la carpeta de las de Documentos. */
  function _obraP(){ try{ if(typeof YO === 'object' && YO && YO.obra && YO.obra.id) return YO.obra; }catch(_y){} return null; }
  function _carpetasDocs(){
    var L = [];
    try{ if(typeof _dcCarpetas === 'function') L = _dcCarpetas().map(function(c){ return { h: c.h, t: c.t, g: c.g || 'Mis carpetas' }; }); }catch(_c){ L = []; }
    return L.filter(function(c){ return c && c.h && c.t; });
  }
  /* ══ 25/12/2026 · SIN CUENTA (desde la portada, en otra pestaña) ══ Marcelo: «obviamente saldrá descargar como opción, y un anuncio abajo de entra a
     tu cuenta para comenzar la gestión del proyecto, y así, anuncios de diferentes tipos». Sin sesión no sale «Guardar en Documentos»; se ven tres
     avisos de OBRASST: la barra de abajo (cambia sola), dos tarjetas en Inicio y uno al descargar. Todos abren otra pestaña: lo que se está
     armando no se pierde. Con sesión no sale ninguno. */
  var PDFE_AV = [
    { ic:'🏗️', t:'Entra a tu cuenta y empieza la gestión de tu obra', s:'ATS, EPP, capacitaciones e informes en un solo lugar.', b:'Entrar', u:'./#entrar', b2:'Crear cuenta', u2:'./#crear' },
    { ic:'✍️', t:'¿Todavía juntas ATS en papel?', s:'La cuadrilla firma con el dedo en el celular y sale en PDF.', b:'Ver cómo funciona', u:'./#como' },
    { ic:'📁', t:'Guarda este PDF en la carpeta de tu obra', s:'Con tu cuenta lo ve tu equipo, en la web y en la app.', b:'Crear cuenta', u:'./#crear' },
    { ic:'🔳', t:'Cada equipo con su QR', s:'Al escanearlo sale su check list y si está al día.', b:'Ver las funciones', u:'./#funciones' },
    { ic:'🤝', t:'¿Trabajas con contratistas?', s:'Sus documentos, su personal y sus observaciones, a la vista.', b:'Control de contratistas', u:'central.html' },
    { ic:'🦺', t:'¿Necesitas EPP, SCTR o exámenes médicos?', s:'Pide a proveedores en tu departamento.', b:'Pedir a proveedores', u:'marketplace.html' },
    { ic:'📱', t:'La app de la obra funciona sin internet', s:'Se registra en el sótano y se envía cuando vuelve la señal.', b:'Instalar la app', u:'../instalar/' },
    { ic:'▶️', t:'Mira qué es OBRASST', s:'Un minuto, con voz.', b:'Ver el video', u:'video.html' }
  ];
  function _sinCuenta(){ try{ return !!ST.ventana && !(TOK && TOK.access_token); }catch(_t){ return !!ST.ventana; } }
  function _avBt(u, t, cl){ return '<a class="pdfe-btn' + (cl ? ' ' + cl : '') + '" href="' + u + '" target="_blank" rel="noopener">' + t + '</a>'; }
  function _avBarra(){
    var c = document.getElementById('pdfe-av'); if(!c) return;
    if(!_sinCuenta() || ST.avNo){ c.hidden = true; return; }
    var x = PDFE_AV[(ST.avI || 0) % PDFE_AV.length]; c.hidden = false;
    c.innerHTML = '<span class="pdfe-av-ic" aria-hidden="true">' + x.ic + '</span><span class="pdfe-av-tx"><b>' + x.t + '</b><small>' + x.s + '</small></span><span class="pdfe-av-b">' + _avBt(x.u, x.b, 'pri') + (x.b2 ? _avBt(x.u2, x.b2, 'cl') : '') +
      '<button type="button" class="pdfe-av-x" data-pe="av-otro" aria-label="Ver otro aviso">›</button><button type="button" class="pdfe-av-x" data-pe="av-no" aria-label="Quitar los avisos">✕</button></span>';
  }
  function _avGira(){
    if(ST.avT) return;
    ST.avT = setInterval(function(){
      var c = document.getElementById('pdfe-av'); if(!c || c.hidden || document.hidden || c.matches(':hover') || c.contains(document.activeElement)) return;
      ST.avI = (ST.avI || 0) + 1; _avBarra();
    }, 12000);
  }
  function _avTarjetas(){
    if(!_sinCuenta()) return '';
    var n = Math.floor(Date.now() / 60000) % 3, L = [PDFE_AV[1 + n], PDFE_AV[4 + n]];
    return '<div class="pdfe-avs" aria-label="Avisos de OBRASST"><div class="pdfe-av-g"><b>Tu obra también se puede ordenar así de fácil</b><p>Con una cuenta de OBRASST llevas los ATS, el EPP, las capacitaciones y los informes. Para crearla basta tu correo y una contraseña.</p><p class="pdfe-av-b">' +
      _avBt('./#crear', 'Crear mi cuenta', 'pri') + _avBt('./#entrar', 'Ya tengo cuenta', 'cl') + '</p></div>' +
      L.map(function(x){ return '<a class="pdfe-av-c" href="' + x.u + '" target="_blank" rel="noopener"><i>' + x.ic + '</i><b>' + x.t + '</b><small>' + x.s + '</small><em>' + x.b + ' ›</em></a>'; }).join('') + '</div>';
  }
  /* al descargar: una sola vez por visita */
  function _avTrasBajar(){
    if(!_sinCuenta() || ST.avBajo) return; ST.avBajo = true;
    var d = document.createElement('div'); d.id = 'pdfe-av-d'; d.setAttribute('role', 'status');
    d.innerHTML = '<button type="button" class="pdfe-av-x" aria-label="Cerrar">✕</button><b>✅ Tu archivo ya se descargó</b><p>¿Es de una obra? Con tu cuenta lo guardas en su carpeta y lo ve tu equipo.</p><p class="pdfe-av-b">' + _avBt('./#entrar', 'Entrar', 'pri') + _avBt('./#crear', 'Crear cuenta') + '</p>';
    d.querySelector('button').onclick = function(){ d.remove(); };
    (document.getElementById('pdfe-caja') || document.body).appendChild(d);
  }
  /* con o sin cuenta: qué botones salen. Si entró en otra pestaña, al volver ya puede guardar, sin perder lo que tenía armado */
  function _cuentaPintar(){
    var sin = _sinCuenta(), g = document.querySelector('#pdfe-modal [data-pe="guardar-doc"]'), d = document.querySelector('#pdfe-modal .pdfe-cab [data-pe="descargar-todo"]'), e = document.getElementById('pdfe-b-entrar'), t = document.getElementById('pdfe-estado');
    if(g) g.hidden = sin; if(d) d.classList.toggle('pri', sin); if(e) e.hidden = !sin;
    if(t && sin && !ST.paginas.length) t.textContent = '🔒 Todo se hace en tu equipo: tus archivos no se suben.';
    if(!sin){ var x = document.getElementById('pdfe-av-d'); if(x) x.remove(); }
    _avBarra(); if(sin) _avGira();
  }
  function _cuentaVolvio(){
    if(!_sinCuenta() || typeof pdfCuentaTraer !== 'function') return;
    pdfCuentaTraer().then(function(si){ if(!si) return; _cuentaPintar(); if(ST.tab === 'inicio') _pintarCuerpo(); _aviso('Ya estás en tu cuenta: ahora también puedes guardar en Documentos.', 'ok'); });
  }
  function _guardarEnDocumentosObra(){
    if(!ST.paginas.length){ _aviso('No hay páginas para guardar.', 'mal'); return; }
    var o = _obraP();
    if(!o || typeof subirArchivoP !== 'function' || typeof sbPostP !== 'function'){
      _aviso(ST.ventana ? 'Para guardar en Documentos, entra a tu cuenta de OBRASST en este navegador y vuelve a abrir esta ventana.' : 'Entra a tu cuenta y abre una obra para guardar en Documentos.', 'mal');
      return;
    }
    if(document.getElementById('pdfe-gd')) return;
    var listo = (typeof dcMiasTraer === 'function') ? dcMiasTraer().catch(function(){ return null; }) : Promise.resolve(null);
    var gd = document.createElement('div'); gd.id = 'pdfe-gd';
    gd.innerHTML = '<div class="pdfe-gd-box" role="dialog" aria-label="Guardar en Documentos"><b style="font-size:16px">☁️ Guardar en Documentos</b>' +
      '<p style="margin:0;font-size:13px;color:#5B6B76">Se guarda en <b>' + _esc(o.nombre || 'tu obra') + '</b>: lo ve tu equipo, aquí y en la app.</p>' +
      '<label for="pdfe-gd-nom">Nombre del documento<input id="pdfe-gd-nom" class="pdfe-in" maxlength="160" value="' + _esc(_nombreBase()) + '"></label>' +
      '<label for="pdfe-gd-hoja">Carpeta<select id="pdfe-gd-hoja" class="pdfe-in"><option value="">Cargando las carpetas…</option></select></label>' +
      '<p id="pdfe-gd-msg" style="margin:0;font-size:13px;min-height:1.2em" role="alert"></p>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button type="button" class="pdfe-btn" data-gd="no">Cancelar</button>' +
      '<button type="button" class="pdfe-btn pri" data-gd="si">Guardar</button></div></div>';
    document.getElementById('pdfe-modal').appendChild(gd);
    var sel = document.getElementById('pdfe-gd-hoja'), msg = document.getElementById('pdfe-gd-msg');
    listo.then(function(){
      var L = _carpetasDocs(), grupos = [], porG = {};
      L.forEach(function(c){ if(!porG[c.g]){ porG[c.g] = []; grupos.push(c.g); } porG[c.g].push(c); });
      var hay = L.some(function(c){ return c.h === ST.hojaDestino; });
      sel.innerHTML = '<option value="">— Elige la carpeta —</option>' + grupos.map(function(g){
        return '<optgroup label="' + _esc(g) + '">' + porG[g].map(function(c){ return '<option value="' + _esc(c.h) + '"' + (hay && c.h === ST.hojaDestino ? ' selected' : '') + '>' + _esc(c.t) + '</option>'; }).join('') + '</optgroup>'; }).join('');
      if(!L.length){ sel.innerHTML = '<option value="">No se pudieron leer las carpetas</option>'; }
    });
    var cerrar = function(){ if(gd.parentNode) gd.parentNode.removeChild(gd); };
    gd.addEventListener('keydown', function(ev){ if(ev.key === 'Escape'){ ev.stopPropagation(); cerrar(); } });
    gd.onclick = function(ev){
      if(ev.target === gd){ cerrar(); return; }
      var bt = ev.target.closest('[data-gd]'); if(!bt) return;
      if(bt.getAttribute('data-gd') === 'no'){ cerrar(); return; }
      var nom = String(document.getElementById('pdfe-gd-nom').value || '').replace(/\.pdf$/i, '').replace(/\s+/g, ' ').trim(), hoja = sel.value;
      if(!nom){ msg.style.color = '#B91C1C'; msg.textContent = 'Ponle un nombre.'; return; }
      if(!hoja){ msg.style.color = '#B91C1C'; msg.textContent = 'Elige la carpeta.'; return; }
      if(ST.enVuelo) return;
      ST.enVuelo = true; bt.disabled = true; msg.style.color = '#0B2A3A'; msg.textContent = 'Armando el PDF y subiéndolo…';
      _compilarPdfDeLista(ST.paginas).then(function(bytes){
        if(bytes.length > 25 * 1024 * 1024) return Promise.reject('muy-grande');
        var f = new File([bytes], nom.replace(/[\\/:*?"<>|]+/g, '_') + '.pdf', { type: 'application/pdf' });
        return subirArchivoP('docs', f).then(function(url){
          return sbPostP('sst_doc', { empresa: o.id, hoja: hoja, nombre: nom.slice(0, 160), url: url, nota: 'Editado en Herramientas PDF · ' + ST.paginas.length + ' página' + (ST.paginas.length === 1 ? '' : 's') });
        });
      }).then(function(rows){
        if(Array.isArray(rows) && !rows.length) return Promise.reject('sin_permiso');
        ST.hojaDestino = hoja; cerrar();
        var t = (sel.options[sel.selectedIndex] || {}).text || hoja;
        _aviso('Guardado en «' + t + '» de Documentos.', 'ok');
        try{ if(typeof toast === 'function' && !ST.ventana) toast('Guardado en «' + t + '».'); }catch(_t){}
        /* la pestaña del portal que tenga Documentos abierto se pone al día */
        try{ if(window.BroadcastChannel){ var bc = new BroadcastChannel('obrasst-docs'); bc.postMessage({ hoja: hoja, obra: o.id }); bc.close(); } }catch(_b){}
      }).catch(function(e){
        bt.disabled = false; msg.style.color = '#B91C1C';
        msg.textContent = e === 'muy-grande' ? 'Pesa más de 25 MB (el tope por archivo de la obra). Quita páginas o descárgalo.'
          : e === 'sin_permiso' ? 'Esta cuenta no puede guardar en esta obra.'
          : (e && e.portal) ? e.portal : 'No se pudo guardar. Revisa tu conexión y vuelve a intentarlo.';
      }).then(function(){ ST.enVuelo = false; });
    };
    setTimeout(function(){ var n = document.getElementById('pdfe-gd-nom'); if(n){ n.focus(); n.select(); } }, 30);
  }

  /* ══ 18/12/2026 · LAS HERRAMIENTAS PDF, ORDENADAS «COMO NITRO» ═══════════════════════════════════════════════════
     Marcelo: «no entiendo dónde va cada cosa… más sencillo y práctico, como un Nitro 10, ordenado; dar la opción de jalar
     el archivo desde el escritorio y que se cargue solo; si voy a dividir y jalo el PDF, que salgan sus páginas y las
     opciones: dividir todas, extraer tales páginas (juntas o divididas); y unir, más entendible». Y «Utilitarios» se
     acopla aquí: ya no son dos lugares.
     Una sola ventana con una cinta de pestañas (Inicio · Organizar · Dividir · Unir · Editar · Foliar y firmar ·
     Convertir · Crear). En cualquier pestaña se puede soltar el archivo encima. Todo se hace en esta computadora. */
  var PDFE_TABS = [
    ['inicio', '🏠', 'Inicio'], ['org', '🗂️', 'Organizar'], ['div', '✂️', 'Dividir'], ['unir', '🧩', 'Unir'],
    ['edit', '✏️', 'Editar'], ['fol', '🔏', 'Foliar y firmar'], ['conv', '🔄', 'Convertir'], ['crear', '🖼️', 'Crear']
  ];
  var PDFE_QUE = {
    inicio: 'Elige qué quieres hacer, o suelta tu archivo aquí.',
    org: 'Ordena las páginas: arrástralas, gíralas, duplícalas o quítalas. Puedes insertar otro PDF donde quieras.',
    div: 'Suelta tu PDF: aparecen sus páginas y eliges cómo dividirlo.',
    unir: 'Suelta varios PDF y fotos, ordénalos y únelos en un solo PDF.',
    edit: 'Toca una página para escribir texto, poner una firma o un sello (imagen), tapar o resaltar.',
    fol: 'Folio en una esquina, un sello de texto («COPIA CONTROLADA», «RECIBIDO»…) y la imagen de una firma.',
    conv: 'PDF a imágenes (PNG) o fotos a PDF.',
    crear: 'Panel fotográfico (2 a 12 fotos por hoja) y etiquetas QR para imprimir.'
  };
  ST.tab = 'inicio';
  ST.unir = [];            /* [{ id, nombre, tipo:'pdf'|'img', bytes, file, paginas }] */
  ST.div = { modo: 'todas', rango: '', junto: 'uno', cada: 2, rangos: '' };

  function _inyectarEstilos(){
    if(document.getElementById('pdfe-css')) return;
    var st = document.createElement('style');
    st.id = 'pdfe-css';
    st.textContent =
      '#pdfe-modal,#pdfe-modal *{box-sizing:border-box}' +
      '#pdfe-modal{position:fixed;inset:0;z-index:9950;background:rgba(8,34,47,.72);display:flex;align-items:center;justify-content:center;padding:10px;font-family:var(--f,system-ui,sans-serif)}' +
      '#pdfe-modal[hidden],#pdfe-ed-ov[hidden],#pdfe-img-ov[hidden]{display:none!important}' +
      'html.pdfe-solo,html.pdfe-solo body{overflow:hidden!important}html.pdfe-solo #pdfe-modal{padding:0;background:#0B2A3A}' +
      'html.pdfe-solo .pdfe-caja{width:100vw;height:100vh;height:100dvh;border-radius:0;box-shadow:none}' +
      '#pdfe-gd{position:fixed;inset:0;z-index:9990;background:rgba(8,34,47,.6);display:flex;align-items:center;justify-content:center;padding:14px}' +
      '#pdfe-gd .pdfe-gd-box{background:#fff;color:#0B2A3A;border-radius:14px;width:min(520px,96vw);max-height:90vh;overflow:auto;padding:18px;display:flex;flex-direction:column;gap:10px}' +
      '#pdfe-gd label{font-size:12.5px;font-weight:700;display:block}#pdfe-gd .pdfe-in{width:100%;max-width:100%;margin-top:4px}' +
      '.pdfe-btn[disabled]{opacity:.45;cursor:not-allowed}' +
      '.pdfe-caja{background:#F4F6F8;color:#0B2A3A;width:min(1360px,99vw);height:min(94vh,960px);border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 64px rgba(0,0,0,.35);position:relative}' +
      '.pdfe-cab{background:#0B2A3A;color:#fff;padding:9px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}' +
      '.pdfe-cab b{font-size:15px}.pdfe-cab small{display:block;color:#9FB3C0;font-size:12px;font-weight:400;max-width:52ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.pdfe-cab .pdfe-btn{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.2);color:#fff}.pdfe-cab .pdfe-btn:hover{background:rgba(255,255,255,.18)}' +
      '.pdfe-cab .pdfe-btn.pri{background:#F5B700;border-color:#F5B700;color:#0B2A3A}' +
      '.pdfe-tabs{display:flex;gap:2px;background:#0B2A3A;padding:0 10px;overflow-x:auto}' +
      '.pdfe-tab{border:0;background:transparent;color:#C9D6DE;padding:9px 14px 10px;font-size:13.5px;font-weight:600;cursor:pointer;border-radius:8px 8px 0 0;white-space:nowrap}' +
      '.pdfe-tab:hover{color:#fff}.pdfe-tab.on{background:#F4F6F8;color:#0B2A3A}' +
      '.pdfe-cinta{background:#fff;border-bottom:1px solid #DCE3E8;padding:10px 14px;display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}' +
      '.pdfe-que{width:100%;font-size:12.5px;color:#5B6B76;margin:0 0 2px}' +
      '.pdfe-gr{display:flex;flex-wrap:wrap;gap:6px;align-items:flex-end;padding-right:12px;border-right:1px solid #E3E8EC}.pdfe-gr:last-child{border-right:0}' +
      '.pdfe-gr > span{width:100%;font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:#8A99A3;font-weight:700}' +
      '.pdfe-big{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:74px;padding:6px 8px;border:1px solid transparent;border-radius:8px;background:transparent;color:#0B2A3A;font-size:12px;font-weight:600;cursor:pointer}' +
      '.pdfe-big i{font-style:normal;font-size:22px;line-height:1}.pdfe-big:hover{background:#EEF3F6;border-color:#D5DEE4}.pdfe-big.pri{background:#FFF6D6;border-color:#F5B700}' +
      '.pdfe-btn{border:1px solid #C9D3DA;background:#fff;color:#0B2A3A;padding:7px 11px;border-radius:8px;font-size:12.5px;font-weight:600;cursor:pointer;white-space:nowrap}' +
      '.pdfe-btn:hover{background:#F1F5F8}.pdfe-btn.pri{background:#F5B700;border-color:#E0A800}.pdfe-btn.osc{background:#0B2A3A;border-color:#0B2A3A;color:#fff}.pdfe-btn.pel{color:#B91C1C}' +
      '.pdfe-btn:disabled,.pdfe-big:disabled{opacity:.45;cursor:not-allowed}' +
      '#pdfe-modal .pdfe-in{width:auto;max-width:100%}.pdfe-in{padding:6px 9px;border:1px solid #C9D3DA;border-radius:8px;font-size:13px;background:#fff;color:#0B2A3A;margin:0}' +
      '.pdfe-body{flex:1;overflow:auto;padding:14px;position:relative}' +
      '.pdfe-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}' +
      '.pdfe-card{background:#fff;border:2px solid #E2E8F0;border-radius:10px;padding:6px;display:flex;flex-direction:column;gap:5px;position:relative}' +
      '.pdfe-card.sel{border-color:#F5B700;background:#FFFBEB}.pdfe-card.arr{opacity:.4}.pdfe-card.sobre{border-color:#2563A8;border-style:dashed}' +
      '.pdfe-thumb-wrap{background:#E9EEF2;border-radius:6px;min-height:170px;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;position:relative}' +
      '.pdfe-thumb-wrap canvas,.pdfe-thumb-wrap img{max-width:100%;max-height:200px;display:block}' +
      '.pdfe-grid.t-m{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}.pdfe-grid.t-m .pdfe-thumb-wrap{min-height:260px}.pdfe-grid.t-m canvas,.pdfe-grid.t-m img{max-height:320px}' +
      '.pdfe-grid.t-l{grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr));gap:16px}.pdfe-grid.t-l .pdfe-thumb-wrap{min-height:380px}.pdfe-grid.t-l canvas,.pdfe-grid.t-l img{max-height:480px}' +
      '.pdfe-op input[type=radio]{width:auto;flex:none;margin:2px 0 0}.pdfe-tam{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;margin:0 2px 10px}.pdfe-tam p{margin:0;font-size:13px;color:#5B6B76}.pdfe-tam>div{display:flex;gap:4px;align-items:center;font-size:12.5px;color:#5B6B76}' +
      '.pdfe-tam button{border:1px solid #C9D3DA;background:#fff;color:#0B2A3A;border-radius:8px;padding:6px 10px;font:inherit;font-weight:600;cursor:pointer}.pdfe-tam button.on{background:#0B2A3A;border-color:#0B2A3A;color:#fff}' +
      '.pdfe-lupa{position:absolute;top:6px;right:6px;width:34px;height:34px;border-radius:9px;border:1px solid #C9D3DA;background:rgba(255,255,255,.94);font-size:16px;line-height:1;cursor:pointer}.pdfe-lupa:hover,.pdfe-lupa:focus-visible{border-color:#0B2A3A}.pdfe-lupa~.pdfe-badge-ed,.pdfe-badge-ed{right:46px}' +
      '#pdfe-amp{position:absolute;inset:0;z-index:30;background:rgba(8,28,39,.96);display:grid;grid-template:auto minmax(0,1fr)/56px minmax(0,1fr) 56px;color:#fff}#pdfe-amp[hidden]{display:none}' +
      '.pdfe-amp-cab{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:10px 14px}.pdfe-amp-cab span{display:flex;flex-wrap:wrap;gap:6px}' +
      '.pdfe-amp-hoja{overflow:auto;display:flex;padding:12px;outline:0}.pdfe-amp-hoja>*{margin:auto;background:#fff;flex:none}.pdfe-amp-hoja .pdfe-amp-esp{background:none;color:#C9D6DE}' +
      '.pdfe-amp-ir{border:0;background:transparent;color:#fff;font-size:44px;cursor:pointer}.pdfe-amp-ir:hover:not(:disabled){background:rgba(255,255,255,.1)}.pdfe-amp-ir:disabled{opacity:.25;cursor:default}@media(max-width:640px){#pdfe-amp{grid-template-columns:38px minmax(0,1fr) 38px}}' +
      '.pdfe-badge-num{position:absolute;top:5px;left:5px;background:rgba(11,42,58,.86);color:#fff;font-size:11px;font-weight:700;padding:1px 7px;border-radius:999px}' +
      '.pdfe-badge-ed{position:absolute;top:5px;right:5px;background:#F5B700;color:#0B2A3A;font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:999px}' +
      '.pdfe-chk{position:absolute;bottom:6px;right:6px;width:22px;height:22px;border-radius:6px;background:#fff;border:2px solid #9FB0BC;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:800;color:#0B2A3A}' +
      '.pdfe-card.sel .pdfe-chk{background:#F5B700;border-color:#E0A800}' +
      '.pdfe-card-ops{display:flex;gap:3px}' +
      '.pdfe-mini{border:1px solid #D5DEE4;background:#fff;color:#0B2A3A;border-radius:6px;padding:3px 0;font-size:12px;cursor:pointer;flex:1;text-align:center}.pdfe-mini:hover{background:#F1F5F8}' +
      '.pdfe-foot{background:#fff;border-top:1px solid #DCE3E8;padding:7px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:12.5px}' +
      '.pdfe-drop{border:2.5px dashed #A9B8C3;border-radius:14px;background:#fff;padding:34px 20px;text-align:center;color:#4A5B66;cursor:pointer}' +
      '.pdfe-drop b{display:block;font-size:17px;color:#0B2A3A;margin:6px 0}.pdfe-drop i{font-style:normal;font-size:38px}' +
      '.pdfe-drop:hover{border-color:#F5B700;background:#FFFCF0}' +
      '.pdfe-sobre{position:absolute;inset:0;z-index:30;background:rgba(245,183,0,.16);border:4px dashed #F5B700;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:800;color:#0B2A3A;pointer-events:none}' +
      '.pdfe-tareas{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;margin-top:16px}' +
      '.pdfe-tarea{display:flex;gap:10px;align-items:flex-start;text-align:left;background:#fff;border:1px solid #DCE3E8;border-radius:12px;padding:12px;cursor:pointer;color:#0B2A3A}' +
      '.pdfe-tarea:hover{border-color:#F5B700;box-shadow:0 4px 14px rgba(11,42,58,.08)}.pdfe-tarea i{font-style:normal;font-size:24px}.pdfe-tarea b{display:block;font-size:14px}.pdfe-tarea small{color:#5B6B76;font-size:12px}' +
      '.pdfe-op{display:flex;gap:8px;align-items:flex-start;padding:8px 10px;border:1px solid #DCE3E8;border-radius:10px;background:#fff;cursor:pointer;min-width:220px;flex:1}' +
      '.pdfe-op.on{border-color:#F5B700;background:#FFF9E3}.pdfe-op input{margin-top:3px}.pdfe-op b{display:block;font-size:13px}.pdfe-op small{color:#5B6B76;font-size:11.5px}' +
      '.pdfe-ops{display:flex;flex-wrap:wrap;gap:8px;width:100%}' +
      '.pdfe-lista{display:flex;flex-direction:column;gap:6px;max-width:860px}' +
      '.pdfe-fila{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #DCE3E8;border-radius:10px;padding:8px 10px}' +
      '.pdfe-fila.arr{opacity:.4}.pdfe-fila.sobre{border-color:#2563A8;border-style:dashed}' +
      '.pdfe-fila .n{font-weight:800;width:24px;text-align:center;color:#8A99A3}.pdfe-fila .nom{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.pdfe-fila .agarre{cursor:grab;color:#8A99A3;font-size:18px;padding:0 4px}.pdfe-fila img{width:38px;height:48px;object-fit:cover;border-radius:4px;border:1px solid #DCE3E8}' +
      '.pdfe-fila .ic{width:38px;height:48px;border-radius:4px;background:#FDECEC;color:#B91C1C;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800}' +
      '.pdfe-btn[hidden],.pdfe-av[hidden]{display:none!important}a.pdfe-btn{text-decoration:none;display:inline-block}' +
      '.pdfe-av{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;background:#0B2A3A;color:#fff;padding:10px 14px}.pdfe-av-ic{font-size:24px;line-height:1}.pdfe-av-tx{flex:1 1 260px;min-width:0}.pdfe-av-tx b{display:block;font-size:14.5px}.pdfe-av-tx small{display:block;color:#B5C8D3;font-size:12.5px}' +
      '.pdfe-av-b{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0}.pdfe-av .pdfe-btn.cl,.pdfe-av-g .pdfe-btn.cl{background:transparent;border-color:rgba(255,255,255,.35);color:#fff}.pdfe-av-x{border:0;background:transparent;color:inherit;font-size:17px;min-width:34px;min-height:34px;border-radius:8px;cursor:pointer}.pdfe-av-x:hover{background:rgba(127,150,165,.25)}' +
      '.pdfe-avs{display:grid;grid-template-columns:2fr 1fr 1fr;gap:12px;margin-top:22px}.pdfe-av-g{background:#0B2A3A;color:#fff;border-radius:14px;padding:18px 20px}.pdfe-av-g>b{font-size:17px}.pdfe-av-g p{margin:6px 0 14px;color:#C9D6DE;font-size:13.5px;max-width:56ch}.pdfe-av-g p.pdfe-av-b{margin:0}' +
      '.pdfe-av-c{display:flex;flex-direction:column;gap:4px;background:#fff;border:1px solid #DCE3E8;border-radius:14px;padding:16px;color:#0B2A3A;text-decoration:none}.pdfe-av-c:hover{border-color:#F5B700}.pdfe-av-c i{font-style:normal;font-size:24px}.pdfe-av-c b{font-size:14.5px}.pdfe-av-c small{color:#5B6B76;font-size:12.5px}.pdfe-av-c em{font-style:normal;font-weight:700;font-size:13px;margin-top:auto;padding-top:6px;color:#1D5487}' +
      '#pdfe-av-d{position:absolute;right:14px;bottom:110px;z-index:40;width:min(340px,calc(100% - 28px));background:#fff;color:#0B2A3A;border:1px solid #DCE3E8;border-top:4px solid #F5B700;border-radius:14px;box-shadow:0 18px 44px rgba(11,42,58,.25);padding:14px 16px}#pdfe-av-d>b{display:block;padding-right:30px;font-size:15px}#pdfe-av-d p{margin:6px 0 10px;font-size:13.5px;color:#4A5B66}#pdfe-av-d p.pdfe-av-b{margin:0}#pdfe-av-d>.pdfe-av-x{position:absolute;top:6px;right:6px}' +
      '@media(max-width:900px){.pdfe-avs{grid-template-columns:1fr 1fr}.pdfe-av-g{grid-column:1/-1}}@media(max-width:560px){.pdfe-avs{grid-template-columns:1fr}.pdfe-av{padding:8px 12px;gap:6px 10px}.pdfe-av-tx small{display:none}.pdfe-av-ic{font-size:20px}#pdfe-av-d{bottom:150px}}' +
      '.pdfe-incrus{background:#fff;border-radius:12px;padding:6px 14px}' +
      '#pdfe-ed-ov,#pdfe-img-ov{position:fixed;inset:0;z-index:9980;background:rgba(8,34,47,.82);display:flex;align-items:center;justify-content:center;padding:14px}' +
      '.pdfe-ed-box{background:#fff;width:min(1080px,96vw);height:min(90vh,860px);border-radius:14px;display:flex;flex-direction:column;overflow:hidden}' +
      '.pdfe-ed-box .pdfe-cab{background:#fff;color:#0B2A3A;border-bottom:1px solid #DCE3E8}' +
      '.pdfe-ed-main{flex:1;display:grid;grid-template-columns:1fr 290px;overflow:hidden}@media(max-width:860px){.pdfe-ed-main{grid-template-columns:1fr}}' +
      '.pdfe-ed-stage{background:#CBD5E1;overflow:auto;display:flex;align-items:flex-start;justify-content:center;padding:18px}' +
      '.pdfe-canvas-wrap{position:relative;display:inline-block;box-shadow:0 8px 28px rgba(0,0,0,.25);background:#fff;cursor:crosshair}' +
      '.pdfe-ed-side{border-left:1px solid #E2E8F0;padding:14px;overflow:auto;display:flex;flex-direction:column;gap:10px;background:#F8FAFC}' +
      '@media(max-width:700px){.pdfe-big{min-width:62px;font-size:11px}.pdfe-cab small{max-width:30ch}.pdfe-cinta{max-height:44vh;overflow:auto}.pdfe-caja{height:96vh}}';
    document.head.appendChild(st);
  }

  function _crearModalDOM(){
    var ex = document.getElementById('pdfe-modal');
    if(ex) return ex;
    var dv = document.createElement('div');
    dv.id = 'pdfe-modal';
    dv.hidden = true;
    dv.setAttribute('role', 'dialog'); dv.setAttribute('aria-label', 'Herramientas PDF');
    dv.innerHTML =
      '<div class="pdfe-caja" id="pdfe-caja">' +
        '<div class="pdfe-cab">' +
          '<div><b>📄 Herramientas PDF</b><small id="pdfe-tit-nom">Ningún archivo abierto</small></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
            '<button type="button" class="pdfe-btn" data-pe="abrir-local">📂 Abrir PDF</button>' +
            '<button type="button" class="pdfe-btn" data-pe="deshacer" title="Deshacer el último cambio (Ctrl+Z)" disabled>↩ Deshacer</button>' +
            '<button type="button" class="pdfe-btn" data-pe="rehacer" title="Rehacer (Ctrl+Y)" disabled>↪ Rehacer</button>' +
            '<button type="button" class="pdfe-btn" data-pe="descargar-todo">⬇️ Descargar</button>' +
            '<button type="button" class="pdfe-btn pri" data-pe="guardar-doc">☁️ Guardar en Documentos</button>' +
            '<a class="pdfe-btn" id="pdfe-b-entrar" href="./#entrar" target="_blank" rel="noopener" hidden>Entrar a mi cuenta</a>' +
            '<button type="button" class="pdfe-btn" data-pe="ventana" id="pdfe-b-ventana" title="Abrir las herramientas en su propia ventana">⧉ Otra ventana</button>' +
            '<button type="button" class="pdfe-btn" data-pe="cerrar" id="pdfe-b-cerrar" aria-label="Cerrar">✕</button>' +
          '</div>' +
        '</div>' +
        '<div class="pdfe-tabs" role="tablist">' + PDFE_TABS.map(function(t){
          return '<button type="button" role="tab" class="pdfe-tab" data-tab="' + t[0] + '">' + t[1] + ' ' + t[2] + '</button>'; }).join('') + '</div>' +
        '<div class="pdfe-cinta" id="pdfe-cinta"></div>' +
        '<div class="pdfe-body" id="pdfe-body"></div>' +
        '<div class="pdfe-av" id="pdfe-av" role="complementary" aria-label="Avisos de OBRASST" hidden></div>' +
        '<div class="pdfe-foot">' +
          '<span id="pdfe-estado" style="font-weight:600">🔒 Todo se hace en tu equipo: nada se sube, salvo que elijas «Guardar en Documentos».</span>' +
          '<span id="pdfe-conteo" style="color:#5B6B76"></span>' +
        '</div>' +
        '<input type="file" id="pdfe-file-base" accept="application/pdf,image/png,image/jpeg,image/webp" hidden>' +
        '<input type="file" id="pdfe-file-ins" accept="application/pdf" hidden>' +
        '<input type="file" id="pdfe-file-unir" accept="application/pdf,image/png,image/jpeg,image/webp" multiple hidden>' +
      '</div>' +
      '<div id="pdfe-ed-ov" hidden></div>' +
      '<div id="pdfe-img-ov" hidden></div>';
    document.body.appendChild(dv);
    _enlazarEventosModal(dv);
    return dv;
  }

  /* ── la cinta de cada pestaña ── */
  function _big(a, ic, t, cl, tit){ return '<button type="button" class="pdfe-big' + (cl ? ' ' + cl : '') + '" data-pe="' + a + '"' + (tit ? ' title="' + _esc(tit) + '"' : '') + '><i>' + ic + '</i>' + t + '</button>'; }
  function _hayPdf(){ return ST.paginas.length > 0; }
  /* 19/12/2026 · Marcelo: «quiero retirar un documento que he subido y sale "es la única página"… si lo quiero sacar, lo saco».
     Quitar la última página (o todas) cierra el documento; «Deshacer» lo trae de vuelta */
  function _vaciar(){
    if(!ST.paginas.length) return;
    _guardarSnapshot(); ST.paginas = [];
    var tn = document.getElementById('pdfe-tit-nom'); if(tn) tn.textContent = 'Ningún archivo abierto';
    _pintarCinta(); _pintarCuerpo();
    _aviso('Se quitó el documento. Si fue sin querer, toca «Deshacer».', 'ok');
  }
  /* 19/12/2026 · «que se tenga la opción de descargar» lo que se arma: un botón grande en cada pestaña que trabaja el PDF */
  function _bajarGr(){ return _hayPdf() ? '<div class="pdfe-gr"><span>El documento</span>' + _big('descargar-todo', '⬇️', 'Descargar PDF', 'pri', 'Descarga el PDF tal como está ahora') + _big('cerrar-doc', '✕', 'Quitar documento', '', 'Saca este documento de la mesa de trabajo') + '</div>' : ''; }
  function _pintarCinta(){
    var c = document.getElementById('pdfe-cinta'); if(!c) return;
    Array.prototype.forEach.call(document.querySelectorAll('#pdfe-modal .pdfe-tab'), function(b){ var on = b.getAttribute('data-tab') === ST.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    var h = '<p class="pdfe-que">' + _esc(PDFE_QUE[ST.tab] || '') + '</p>';
    var marcar = '<div class="pdfe-gr"><span>Marcar páginas</span>' + _big('sel-todas', '☑', 'Todas') + _big('sel-ninguna', '☐', 'Ninguna') + _big('sel-invertir', '⇄', 'Invertir') +
      '<input type="text" id="pdfe-rangos" class="pdfe-in" style="width:130px" placeholder="Ej.: 1, 3, 5-12" aria-label="Páginas a marcar">' + _big('sel-rango', '#', 'Marcar') + '</div>';
    if(ST.tab === 'inicio'){
      h += '<div class="pdfe-gr"><span>Empezar</span>' + _big('abrir-local', '📂', 'Abrir PDF', 'pri') + _big('ir-unir', '🧩', 'Unir archivos') + _big('abrir-imgs', '🖼️', 'Fotos a PDF') + '</div>';
    } else if(ST.tab === 'org'){
      h += marcar + '<div class="pdfe-gr"><span>Las marcadas</span>' + _big('rotar-sel', '↻', 'Girar') + _big('dup-sel', '⧉', 'Duplicar') + _big('borrar-sel', '🗑️', 'Quitar', '', 'Quitar las páginas marcadas') + '</div>' +
        '<div class="pdfe-gr"><span>Insertar otro PDF</span><select id="pdfe-ins-donde" class="pdfe-in" style="width:auto"><option value="despues">después de la pág.</option><option value="antes">antes de la pág.</option><option value="fin">al final</option></select>' +
        '<input type="number" id="pdfe-ins-pag" class="pdfe-in" style="width:64px" min="1" value="' + Math.max(1, ST.paginas.length) + '" aria-label="Página">' + _big('insertar-pdf', '➕', 'Insertar') + '</div>' + _bajarGr();
    } else if(ST.tab === 'div'){
      var D = ST.div, op = function(k, t, s, extra){ return '<label class="pdfe-op' + (D.modo === k ? ' on' : '') + '"><input type="radio" name="pdfe-dm" value="' + k + '"' + (D.modo === k ? ' checked' : '') + '><span><b>' + t + '</b><small>' + s + '</small>' + (extra || '') + '</span></label>'; };
      h += '<div class="pdfe-ops">' +
        op('todas', 'Dividir todas', 'Cada página en su propio PDF (se descargan juntas en un ZIP).') +
        op('extraer', 'Extraer páginas', 'Las que marques o escribas:', '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><input id="pdfe-dv-rango" class="pdfe-in" style="width:140px" placeholder="Ej.: 2, 5-8" value="' + _esc(D.rango) + '">' +
          '<select id="pdfe-dv-junto" class="pdfe-in"><option value="uno"' + (D.junto === 'uno' ? ' selected' : '') + '>juntas, en un PDF</option><option value="sep"' + (D.junto === 'sep' ? ' selected' : '') + '>cada una por separado</option></select></div>') +
        op('cada', 'Cada cierto número de páginas', 'Ej.: de 2 en 2 (pág. 1-2, 3-4…).', '<div style="margin-top:6px"><input type="number" id="pdfe-dv-cada" class="pdfe-in" style="width:70px" min="1" value="' + (D.cada || 2) + '"> páginas</div>') +
        op('rangos', 'Por rangos', 'Cada rango en su PDF. Ej.: 1-3; 4-10; 11-15', '<div style="margin-top:6px"><input id="pdfe-dv-rangos" class="pdfe-in" style="width:200px" placeholder="1-3; 4-10; 11-15" value="' + _esc(D.rangos) + '"></div>') +
        '</div><div class="pdfe-gr">' + _big('dividir', '✂️', 'Dividir y descargar', 'pri') + (D.modo === 'extraer' ? _big('extraer-mod', '✂️', 'Extraer y quitar', '', 'Descarga las páginas y las quita del documento abierto') : '') + '</div>' + _bajarGr();
    } else if(ST.tab === 'unir'){
      h += '<div class="pdfe-gr"><span>Archivos</span>' + _big('unir-agregar', '➕', 'Agregar PDF o fotos', 'pri') + _big('unir-vaciar', '🧹', 'Vaciar lista') + '</div>' +
        '<div class="pdfe-gr"><span>Resultado</span><input id="pdfe-unir-nom" class="pdfe-in" style="width:200px" placeholder="Nombre del PDF" value="' + _esc(ST.unirNom || 'documento_unido') + '">' +
        _big('unir-bajar', '⬇️', 'Unir y descargar', 'pri') + _big('unir-abrir', '🗂️', 'Unir y seguir editando') + '</div>';
    } else if(ST.tab === 'edit'){
      h += '<div class="pdfe-gr"><span>Cómo</span><p style="margin:0;font-size:13px;max-width:62ch">Toca una página. En la ventana que se abre eliges <b>Texto</b>, <b>Firma / imagen</b>, <b>Tapar</b> (blanquear) o <b>Resaltar</b>, y haces clic donde va.</p></div>' + _bajarGr();
    } else if(ST.tab === 'conv'){
      h += '<div class="pdfe-gr"><span>PDF a imágenes</span>' + _big('pdf-a-imgs', '🖼️', 'Páginas a PNG', '', 'Las marcadas, o todas si no marcaste ninguna') + '</div>' +
        '<div class="pdfe-gr"><span>Imágenes a PDF</span>' + _big('abrir-imgs', '📄', 'Fotos a PDF') + '</div>' + _bajarGr();
    } else if(ST.tab === 'fol' || ST.tab === 'crear'){
      if(ST.tab === 'crear') h += '<div class="pdfe-gr"><span>Qué crear</span>' + _big('crear-pan', '🖼️', 'Panel de fotos', ST.sub !== 'qr' ? 'pri' : '') + _big('crear-qr', '🔳', 'Etiquetas QR', ST.sub === 'qr' ? 'pri' : '') + '</div>';
    }
    c.innerHTML = h;
    c.onchange = function(ev){
      var t = ev.target;
      if(t.name === 'pdfe-dm'){ ST.div.modo = t.value; _pintarCinta(); if(ST.paginas.length) _pintarGrid(); return; }
      if(t.id === 'pdfe-dv-junto') ST.div.junto = t.value;
    };
    c.oninput = function(ev){
      var t = ev.target;
      if(t.id === 'pdfe-dv-rango'){ ST.div.rango = t.value; var m = _parsearRangos(t.value, ST.paginas.length); ST.paginas.forEach(function(p, i){ p.sel = !!m[i]; }); _marcarCards(); }
      if(t.id === 'pdfe-dv-cada') ST.div.cada = parseInt(t.value, 10) || 1;
      if(t.id === 'pdfe-dv-rangos') ST.div.rangos = t.value;
      if(t.id === 'pdfe-unir-nom') ST.unirNom = t.value;
    };
  }
  /* marcar una hoja (en la rejilla o en la vista grande): al dividir, marcar es «extraer» */
  function _marcaHoja(i){
    ST.paginas[i].sel = !ST.paginas[i].sel; _marcarCards();
    if(ST.tab !== 'div') return;
    ST.div.rango = _rangoDeMarcadas();
    if(ST.div.modo !== 'extraer'){ ST.div.modo = 'extraer'; _pintarCinta(); _pintarGrid(); } else { var ri = document.getElementById('pdfe-dv-rango'); if(ri) ri.value = ST.div.rango; }
  }
  function _marcarCards(){
    Array.prototype.forEach.call(document.querySelectorAll('#pdfe-body .pdfe-card'), function(cd){ var p = ST.paginas[+cd.getAttribute('data-idx')]; if(!p) return; cd.classList.toggle('sel', !!p.sel); var k = cd.querySelector('.pdfe-chk'); if(k) k.textContent = p.sel ? '✓' : ''; });
    _actualizarConteo();
  }
  /* el rango escrito a partir de lo marcado (1, 3, 5-8) */
  function _rangoDeMarcadas(){
    var L = [], out = [];
    ST.paginas.forEach(function(p, i){ if(p.sel) L.push(i + 1); });
    for(var i = 0; i < L.length; i++){ var a = L[i], b = a; while(i + 1 < L.length && L[i + 1] === b + 1){ b = L[++i]; } out.push(a === b ? String(a) : a + '-' + b); }
    return out.join(', ');
  }
  function _irTab(t){
    ST.tab = t; ST.sub = ST.sub || '';
    _pintarCinta(); _pintarCuerpo();
  }
  function _pintarCuerpo(){
    var body = document.getElementById('pdfe-body'); if(!body) return;
    if(ST.tab === 'inicio') return _pintarInicio(body);
    if(ST.tab === 'unir') return _pintarUnir(body);
    if(ST.tab === 'fol' || ST.tab === 'crear') return _pintarUtil(body);
    _pintarGrid();
  }
  function _dropHTML(t, s){
    return '<div class="pdfe-drop" data-pe="abrir-local"><i>📥</i><b>' + t + '</b>' + s + '</div>';
  }
  function _pintarInicio(body){
    _actualizarConteo();
    var tareas = [['div', '✂️', 'Dividir PDF', 'Todas las páginas por separado, o extraer las que elijas.'], ['unir', '🧩', 'Unir PDF y fotos', 'Varios archivos en uno, en el orden que quieras.'],
      ['org', '🗂️', 'Organizar páginas', 'Ordenar, girar, duplicar, quitar o insertar páginas.'], ['edit', '✏️', 'Editar páginas', 'Texto, firma o sello, tapar y resaltar.'],
      ['fol', '🔏', 'Foliar, sellar y firmar', 'Folio en la esquina, «COPIA CONTROLADA», firma.'], ['conv', '🔄', 'Convertir', 'PDF a imágenes y fotos a PDF.'],
      ['crear', '🖼️', 'Panel de fotos y QR', 'Panel fotográfico y etiquetas QR.']];
    var dedo = false; try{ dedo = matchMedia('(pointer:coarse)').matches; }catch(_m){}
    body.innerHTML = (dedo ? _dropHTML('Toca para elegir tu PDF', 'o tus fotos (JPG, PNG)') : _dropHTML('Arrastra aquí tu PDF desde el escritorio o una carpeta', 'o haz clic para elegirlo · también fotos (JPG, PNG)')) +
      (_hayPdf() ? '<p style="margin:12px 2px 0;font-size:13px">Tienes abierto <b>' + _esc(ST.nombre) + '</b> (' + ST.paginas.length + ' páginas). Elige qué hacer con él:</p>' : '') +
      '<div class="pdfe-tareas">' + tareas.map(function(x){ return '<button type="button" class="pdfe-tarea" data-ir="' + x[0] + '"><i>' + x[1] + '</i><span><b>' + x[2] + '</b><small>' + x[3] + '</small></span></button>'; }).join('') + '</div>' + _avTarjetas();
  }
  function _pintarUnir(body){
    _actualizarConteo();
    var L = ST.unir;
    var h = _dropHTML(L.length ? 'Suelta más archivos para agregarlos' : 'Arrastra aquí los PDF y las fotos que quieres unir', 'o haz clic para elegirlos · después ordénalos arrastrando');
    h = h.replace('data-pe="abrir-local"', 'data-pe="unir-agregar"');
    if(L.length){
      var tot = L.reduce(function(s, x){ return s + (x.paginas || 1); }, 0);
      h += '<p style="margin:14px 2px 6px;font-size:13px"><b>' + L.length + ' archivo' + (L.length === 1 ? '' : 's') + '</b> · ' + tot + ' página' + (tot === 1 ? '' : 's') + ' en total. Se unen en este orden (arrastra ☰ o usa las flechas):</p><div class="pdfe-lista" id="pdfe-lista">' +
        L.map(function(x, i){
          return '<div class="pdfe-fila" draggable="true" data-ui="' + i + '"><span class="agarre" title="Arrastra para ordenar">☰</span><span class="n">' + (i + 1) + '</span>' +
            (x.tipo === 'img' ? '<img src="' + x.du + '" alt="">' : '<span class="ic">PDF</span>') +
            '<span class="nom" title="' + _esc(x.nombre) + '">' + _esc(x.nombre) + '<small style="display:block;color:#5B6B76">' + (x.tipo === 'img' ? 'foto · 1 hoja A4' : (x.paginas + ' página' + (x.paginas === 1 ? '' : 's'))) + '</small></span>' +
            '<button type="button" class="pdfe-mini" style="flex:0 0 34px" data-pe="unir-sube" data-ui="' + i + '" aria-label="Subir">▲</button>' +
            '<button type="button" class="pdfe-mini" style="flex:0 0 34px" data-pe="unir-baja" data-ui="' + i + '" aria-label="Bajar">▼</button>' +
            '<button type="button" class="pdfe-mini" style="flex:0 0 34px;color:#B91C1C" data-pe="unir-quita" data-ui="' + i + '" aria-label="Quitar">✕</button></div>';
        }).join('') + '</div>';
    }
    body.innerHTML = h;
    _arrastrable(document.getElementById('pdfe-lista'), '.pdfe-fila', 'data-ui', function(de, a){ var x = ST.unir.splice(de, 1)[0]; ST.unir.splice(a, 0, x); _pintarUnir(body); });
  }
  function _pintarUtil(body){
    var tab = ST.tab === 'fol' ? 'fol' : (ST.sub === 'qr' ? 'qr' : 'pan');
    body.innerHTML = '<div class="pdfe-incrus" id="pdfe-util"><div class="vacio carga">Abriendo…</div></div>';
    _actualizarConteo();
    var p = (typeof cargarUtil === 'function') ? cargarUtil() : Promise.reject('sin_util');
    p.then(function(){
      var c = document.getElementById('pdfe-util'); if(!c) return;
      if(typeof _utCss === 'function') _utCss();
      if(typeof UTW === 'object'){ UTW.tab = tab; UTW.caja = c; }
      if(tab === 'fol') utFolPintar(c); else if(tab === 'qr') utQrPintar(c); else utPanPintar(c);
      /* si ya hay un PDF abierto aquí, el folio y la firma se le ponen a ese, sin volver a elegirlo */
      if(tab === 'fol' && _hayPdf() && !UTW.fol && typeof _utAbrirPdf === 'function'){
        _compilarPdfDeLista(ST.paginas).then(function(bytes){
          var f = new File([bytes], _nombreBase() + '.pdf', { type: 'application/pdf' });
          return _utAbrirPdf(f, 'ut-fol-msg', false);
        }).then(function(S2){ if(S2 && ST.tab === 'fol'){ UTW.fol = S2; utFolPintar(c); } }, function(){});
      }
    }, function(){ var c = document.getElementById('pdfe-util'); if(c) c.innerHTML = '<div class="aviso mal">No se pudo abrir esta herramienta. Revisa tu conexión y vuelve a intentarlo.</div>'; });
  }
  /* ordenar arrastrando (las páginas y la lista de Unir) */
  function _arrastrable(cont, sel, attr, mover){
    if(!cont) return;
    var de = null;
    cont.addEventListener('dragstart', function(ev){ var it = ev.target.closest(sel); if(!it) return; de = +it.getAttribute(attr); it.classList.add('arr'); try{ ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', 'pdfe'); }catch(_e){} });
    cont.addEventListener('dragend', function(){ de = null; Array.prototype.forEach.call(cont.querySelectorAll(sel), function(x){ x.classList.remove('arr', 'sobre'); }); });
    cont.addEventListener('dragover', function(ev){ if(de == null) return; ev.preventDefault(); ev.stopPropagation(); var it = ev.target.closest(sel); Array.prototype.forEach.call(cont.querySelectorAll(sel), function(x){ x.classList.toggle('sobre', x === it); }); });
    cont.addEventListener('drop', function(ev){ if(de == null) return; ev.preventDefault(); ev.stopPropagation(); var it = ev.target.closest(sel); if(!it) return; var a = +it.getAttribute(attr); if(a !== de) mover(de, a); de = null; });
  }

  /* ── los archivos que llegan (soltados o elegidos) ── */
  function _esImg(f){ return /^image\/(png|jpe?g|webp)$/i.test(f.type || '') || /\.(png|jpe?g|webp)$/i.test(f.name || ''); }
  function _esPdf(f){ return /pdf/i.test(f.type || '') || /\.pdf$/i.test(f.name || ''); }
  function _recibir(files){
    files = Array.prototype.slice.call(files || []).filter(function(f){ return _esPdf(f) || _esImg(f); });
    if(!files.length){ _aviso('Suelta un PDF o fotos (JPG, PNG).', 'mal'); return; }
    if(ST.tab === 'unir'){ _unirAgregar(files); return; }
    var pdfs = files.filter(_esPdf), imgs = files.filter(_esImg);
    if(pdfs.length > 1 || (pdfs.length && imgs.length)){ ST.tab = 'unir'; _unirAgregar(files); _pintarCinta(); return; }
    if(pdfs.length){
      if(ST.tab === 'org' && _hayPdf()){ _leerArchivoBytes(pdfs[0]).then(function(b){ _cargarPdfBytes(b, pdfs[0].name, ST.paginas.length); }); return; }
      _leerArchivoBytes(pdfs[0]).then(function(b){ return _cargarPdfBytes(b, pdfs[0].name); }).then(function(){
        if(_hayPdf() && ST.tab === 'inicio') _irTab('org'); else { _pintarCinta(); _pintarCuerpo(); }
      });
      return;
    }
    /* solo fotos: se arma el PDF (una por hoja A4) y se abre */
    _aviso('Armando un PDF con ' + imgs.length + ' foto' + (imgs.length === 1 ? '' : 's') + '…', 'info');
    _construirPdfDesdeImagenes(imgs, 'a4v').then(function(bytes){ return _cargarPdfBytes(new Uint8Array(bytes), 'fotos.pdf'); })
      .then(function(){ if(ST.tab === 'inicio') _irTab('org'); }, function(e){ _aviso('No se pudo armar el PDF: ' + e, 'mal'); });
  }
  function _unirAgregar(files){
    var seq = Promise.resolve();
    _aviso('Leyendo ' + files.length + ' archivo' + (files.length === 1 ? '' : 's') + '…', 'info');
    files.forEach(function(f){
      seq = seq.then(function(){
        if(_esImg(f)){
          if(f.size > MAX_IMG_BYTES){ _aviso('«' + f.name + '» pesa más de 15 MB: no se agregó.', 'mal'); return; }
          return _leerArchivoDataUrl(f).then(function(du){ ST.unir.push({ id: _uid(), nombre: f.name, tipo: 'img', file: f, du: du, paginas: 1 }); });
        }
        if(f.size > MAX_PDF_BYTES){ _aviso('«' + f.name + '» pesa más de 50 MB: no se agregó.', 'mal'); return; }
        return _leerArchivoBytes(f).then(function(b){
          if(!_esPdfMagico(b)){ _aviso('«' + f.name + '» no es un PDF válido.', 'mal'); return; }
          return _asegurarLibs().then(function(){ return window.PDFLib.PDFDocument.load(b, { ignoreEncryption: true }); }).then(function(d){
            ST.unir.push({ id: _uid(), nombre: f.name, tipo: 'pdf', bytes: b, paginas: d.getPageCount() });
          });
        });
      });
    });
    return seq.then(function(){
      _aviso(ST.unir.length + ' archivo' + (ST.unir.length === 1 ? '' : 's') + ' en la lista.', 'ok');
      if(ST.tab === 'unir') _pintarUnir(document.getElementById('pdfe-body'));
    }, function(e){ _aviso('No se pudo leer un archivo: ' + (e && e.message ? e.message : e), 'mal'); });
  }
  function _unirArmar(){
    return _asegurarLibs().then(function(){
      var P = window.PDFLib;
      return P.PDFDocument.create().then(function(out){
        var seq = Promise.resolve();
        ST.unir.forEach(function(x){
          seq = seq.then(function(){
            if(x.tipo === 'pdf') return P.PDFDocument.load(x.bytes, { ignoreEncryption: true }).then(function(src){
              return out.copyPages(src, src.getPageIndices()).then(function(pp){ pp.forEach(function(p){ out.addPage(p); }); });
            });
            return _construirPdfDesdeImagenes([x.file], 'a4v').then(function(b){ return P.PDFDocument.load(b); }).then(function(src){
              return out.copyPages(src, src.getPageIndices()).then(function(pp){ pp.forEach(function(p){ out.addPage(p); }); });
            });
          });
        });
        return seq.then(function(){ return out.save(); });
      });
    });
  }
  function _nomUnir(){ var n = String(ST.unirNom || 'documento_unido').trim().replace(/[\\/:*?"<>|]+/g, '-') || 'documento_unido'; return /\.pdf$/i.test(n) ? n : n + '.pdf'; }

  /* ── dividir ── */
  function _dividir(){
    if(!_hayPdf()){ _aviso('Primero suelta o abre el PDF que vas a dividir.', 'mal'); return; }
    if(ST.enVuelo) return;
    var D = ST.div, N = ST.paginas.length, grupos = [];
    if(D.modo === 'todas') ST.paginas.forEach(function(p, i){ grupos.push({ n: String(i + 1), l: [p] }); });
    else if(D.modo === 'extraer'){
      var m = _parsearRangos(D.rango || _rangoDeMarcadas(), N), L = ST.paginas.filter(function(p, i){ return m[i]; });
      if(!L.length){ _aviso('Escribe las páginas (ej.: 2, 5-8) o márcalas tocándolas.', 'mal'); return; }
      if(D.junto === 'uno') grupos.push({ n: 'pags_' + (D.rango || _rangoDeMarcadas()).replace(/\s+/g, '').replace(/,/g, '_'), l: L });
      else L.forEach(function(p){ grupos.push({ n: String(ST.paginas.indexOf(p) + 1), l: [p] }); });
    } else if(D.modo === 'cada'){
      var k = Math.max(1, D.cada || 1);
      for(var i = 0; i < N; i += k) grupos.push({ n: (i + 1) + '-' + Math.min(N, i + k), l: ST.paginas.slice(i, i + k) });
    } else {
      String(D.rangos || '').split(/[;\n]+/).forEach(function(r){ r = r.trim(); if(!r) return; var mm = _parsearRangos(r, N), L2 = ST.paginas.filter(function(p, j){ return mm[j]; }); if(L2.length) grupos.push({ n: r.replace(/\s+/g, '').replace(/,/g, '_'), l: L2 }); });
      if(!grupos.length){ _aviso('Escribe los rangos separados por punto y coma: 1-3; 4-10; 11-15', 'mal'); return; }
    }
    ST.enVuelo = true;
    var base = _nombreBase();
    if(grupos.length === 1){
      _aviso('Armando el PDF…', 'info');
      _compilarPdfDeLista(grupos[0].l).then(function(b){ _descargarBlob(new Blob([b], { type: 'application/pdf' }), base + '_' + grupos[0].n + '.pdf'); _aviso('Listo: se descargó el PDF con ' + grupos[0].l.length + ' página' + (grupos[0].l.length === 1 ? '' : 's') + '.', 'ok'); })
        .catch(function(e){ _aviso('No se pudo dividir: ' + e, 'mal'); }).then(function(){ ST.enVuelo = false; });
      return;
    }
    _aviso('Dividiendo en ' + grupos.length + ' PDF…', 'info');
    var zip = new window.JSZip(), seq = Promise.resolve();
    grupos.forEach(function(g){ seq = seq.then(function(){ return _compilarPdfDeLista(g.l).then(function(b){ var n = g.n; if(/^\d+$/.test(n)) while(n.length < 3) n = '0' + n; zip.file(base + '_' + n + '.pdf', b); }); }); });
    seq.then(function(){ return zip.generateAsync({ type: 'blob' }); }).then(function(blob){
      _descargarBlob(blob, base + '_dividido_' + grupos.length + '.zip');
      _aviso('Listo: ' + grupos.length + ' PDF en un ZIP.', 'ok');
    }).catch(function(e){ _aviso('No se pudo dividir: ' + e, 'mal'); }).then(function(){ ST.enVuelo = false; });
  }

  function _enlazarEventosModal(dv){
    var fb = dv.querySelector('#pdfe-file-base'), fi = dv.querySelector('#pdfe-file-ins'), fu = dv.querySelector('#pdfe-file-unir');
    fb.onchange = function(){ var L = Array.prototype.slice.call(fb.files || []); fb.value = ''; if(L.length) _recibir(L); };
    fu.onchange = function(){ var L = Array.prototype.slice.call(fu.files || []); fu.value = ''; if(L.length) _unirAgregar(L); };
    fi.onchange = function(){
      var f = fi.files && fi.files[0]; fi.value = ''; if(!f) return;
      var num = Math.max(1, parseInt((document.getElementById('pdfe-ins-pag') || {}).value, 10) || 1);
      var donde = (document.getElementById('pdfe-ins-donde') || {}).value || 'despues';
      var pos = donde === 'fin' ? ST.paginas.length : (donde === 'antes' ? num - 1 : num);
      _leerArchivoBytes(f).then(function(b){ _cargarPdfBytes(b, f.name, pos); });
    };
    /* soltar archivos en cualquier parte de la ventana */
    var caja = dv.querySelector('#pdfe-caja'), capa = null, cuenta = 0;
    var esArchivo = function(ev){ try{ return Array.prototype.indexOf.call(ev.dataTransfer.types || [], 'Files') > -1; }catch(_e){ return false; } };
    caja.addEventListener('dragenter', function(ev){ if(!esArchivo(ev)) return; ev.preventDefault(); cuenta++; if(!capa){ capa = document.createElement('div'); capa.className = 'pdfe-sobre'; capa.textContent = ST.tab === 'unir' ? 'Suelta para agregar a la lista' : 'Suelta tu archivo aquí'; caja.appendChild(capa); } });
    caja.addEventListener('dragover', function(ev){ if(!esArchivo(ev)) return; ev.preventDefault(); try{ ev.dataTransfer.dropEffect = 'copy'; }catch(_e){} });
    caja.addEventListener('dragleave', function(ev){ if(!esArchivo(ev)) return; if(--cuenta <= 0){ cuenta = 0; if(capa){ capa.remove(); capa = null; } } });
    caja.addEventListener('drop', function(ev){
      if(!esArchivo(ev)) return; ev.preventDefault(); cuenta = 0; if(capa){ capa.remove(); capa = null; }
      if(ST.tab === 'fol' || ST.tab === 'crear'){
        /* aquí manda la herramienta incrustada: si se soltó fuera de su recuadro, se lo pasamos a él */
        if(ev.target.closest && ev.target.closest('.ut-zona')) return;
        var inp = document.querySelector('#pdfe-util .ut-zona input[type=file]');
        if(inp){ try{ inp.files = ev.dataTransfer.files; inp.dispatchEvent(new Event('change', { bubbles: true })); }catch(_e){} }
        return;
      }
      _recibir(ev.dataTransfer.files);
    });
    document.addEventListener('keydown', function(ev){
      if(dv.hidden) return;
      /* Ctrl+Z / Ctrl+Y (y Ctrl+Mayús+Z), salvo mientras se escribe en una casilla */
      var t = ev.target, escribe = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
      if((ev.ctrlKey || ev.metaKey) && !ev.altKey && !escribe){
        var k = String(ev.key || '').toLowerCase();
        if(k === 'z' && !ev.shiftKey){ ev.preventDefault(); _deshacer(); return; }
        if(k === 'y' || (k === 'z' && ev.shiftKey)){ ev.preventDefault(); _rehacer(); return; }
      }
      if(ev.key === 'Escape' && !ST.ventana && document.getElementById('pdfe-ed-ov').hidden && document.getElementById('pdfe-img-ov').hidden && !document.getElementById('pdfe-gd')){ dv.hidden = true; ST.abierto = false; }
    });

    dv.addEventListener('click', function(ev){
      var tb = ev.target.closest('[data-tab]'); if(tb && dv.contains(tb) && tb.classList.contains('pdfe-tab')){ _irTab(tb.getAttribute('data-tab')); return; }
      var ir = ev.target.closest('[data-ir]'); if(ir){ _irTab(ir.getAttribute('data-ir')); return; }
      var b = ev.target.closest('[data-pe]');
      if(!b) return;
      var a = b.getAttribute('data-pe');
      var idx = parseInt(b.getAttribute('data-idx'), 10), ui = parseInt(b.getAttribute('data-ui'), 10);
      var marcadas = function(){ var s = _paginasMarcadas(); if(!s.length) _aviso('Primero marca páginas (tócalas, o usa «Todas»).', 'mal'); return s; };

      if(a === 'cerrar'){ if(ST.ventana){ _cerrarVentana(); return; } dv.hidden = true; ST.abierto = false; return; }
      if(a === 'av-otro'){ ST.avI = (ST.avI || 0) + 1; _avBarra(); return; }
      if(a === 'av-no'){ ST.avNo = true; _avBarra(); return; }
      if(a === 'abrir-local'){ fb.click(); return; }
      if(a === 'insertar-pdf'){ if(!_hayPdf()){ fb.click(); return; } fi.click(); return; }
      if(a === 'abrir-imgs'){ _abrirModalImagenesAPdf(); return; }
      if(a === 'ir-unir'){ _irTab('unir'); return; }
      if(a === 'deshacer'){ _deshacer(); return; }
      if(a === 'rehacer'){ _rehacer(); return; }
      if(a === 'ventana'){ if(abrirPdfVentana({ tab: ST.tab, hoja: ST.hojaDestino }) !== false){ dv.hidden = true; ST.abierto = false; } return; }
      if(a === 'tam'){ ST.tam = b.getAttribute('data-t'); try{ localStorage.setItem('sstp_pdf_tam', ST.tam); }catch(_l){} _pintarGrid(); return; }
      if(a === 'ampliar'){ ev.stopPropagation(); _ampliar(parseInt(b.getAttribute('data-idx'), 10)); return; }
      if(a === 'amp-cerrar'){ _ampCerrar(); return; }
      if(a === 'amp-ant'){ _ampliar(ST.amp - 1); return; }
      if(a === 'amp-sig'){ _ampliar(ST.amp + 1); return; }
      if(a === 'amp-mas'){ ST.ampZ = Math.min(3, (ST.ampZ || 1) + .5); _ampliar(ST.amp); return; }
      if(a === 'amp-menos'){ ST.ampZ = Math.max(1, (ST.ampZ || 1) - .5); _ampliar(ST.amp); return; }
      if(a === 'amp-marca'){ _marcaHoja(ST.amp); _ampliar(ST.amp); return; }
      if(a === 'sel-todas'){ ST.paginas.forEach(function(p){ p.sel = true; }); _marcarCards(); return; }
      if(a === 'sel-ninguna'){ ST.paginas.forEach(function(p){ p.sel = false; }); _marcarCards(); return; }
      if(a === 'sel-invertir'){ ST.paginas.forEach(function(p){ p.sel = !p.sel; }); _marcarCards(); return; }
      if(a === 'sel-rango'){ var mapa = _parsearRangos((document.getElementById('pdfe-rangos') || {}).value, ST.paginas.length); ST.paginas.forEach(function(p, i){ p.sel = !!mapa[i]; }); _marcarCards(); return; }
      if(a === 'toggle-sel' && !isNaN(idx) && ST.paginas[idx]){
        if(ST.tab === 'edit'){ _abrirEditorPagina(idx); return; }
        _marcaHoja(idx);
        return;
      }
      if(a === 'dividir'){ _dividir(); return; }
      if(a === 'extraer-mod'){ var m0 = _parsearRangos(ST.div.rango || _rangoDeMarcadas(), ST.paginas.length); ST.paginas.forEach(function(p, i){ p.sel = !!m0[i]; }); _extraerHojas(true); return; }
      if(a === 'pdf-a-imgs'){ if(!_hayPdf()){ _aviso('Primero abre o suelta un PDF.', 'mal'); return; } _exportarPdfAImagenes(); return; }
      if(a === 'guardar-doc'){ _guardarEnDocumentosObra(); return; }
      if(a === 'descargar-todo'){
        if(ST.tab === 'unir' && ST.unir.length){ b = { getAttribute: function(){ return 'unir-bajar'; } }; a = 'unir-bajar'; }
        else {
          if(!_hayPdf()){ _aviso('No hay un PDF abierto.', 'mal'); return; }
          _aviso('Armando el PDF…', 'info');
          _compilarPdfDeLista(ST.paginas).then(function(bytes){ _descargarBlob(new Blob([bytes], { type: 'application/pdf' }), _nombreBase() + '_editado.pdf'); _aviso('PDF descargado.', 'ok'); })
            .catch(function(err){ _aviso('No se pudo armar: ' + err, 'mal'); });
          return;
        }
      }
      if(a === 'rotar-sel'){ var s1 = marcadas(); if(!s1.length) return; _guardarSnapshot(); s1.forEach(function(p){ p.rot = (p.rot + 90) % 360; }); _pintarGrid(); return; }
      if(a === 'dup-sel'){ var s2 = marcadas(); if(!s2.length) return; _guardarSnapshot(); s2.slice().reverse().forEach(function(p){ var i0 = ST.paginas.indexOf(p), cp = JSON.parse(JSON.stringify(p)); cp.uid = _uid(); cp.sel = false; ST.paginas.splice(i0 + 1, 0, cp); }); _pintarGrid(); return; }
      if(a === 'borrar-sel'){
        var s3 = marcadas(); if(!s3.length) return;
        if(s3.length >= ST.paginas.length){ _vaciar(); return; }
        _guardarSnapshot(); ST.paginas = ST.paginas.filter(function(p){ return !p.sel; }); _pintarGrid(); _aviso(s3.length + ' página' + (s3.length === 1 ? '' : 's') + ' quitada' + (s3.length === 1 ? '' : 's') + ' (puedes deshacer).', 'ok'); return;
      }
      if(a === 'rotar' && ST.paginas[idx]){ _guardarSnapshot(); ST.paginas[idx].rot = (ST.paginas[idx].rot + 90) % 360; _pintarGrid(); return; }
      if(a === 'duplicar' && ST.paginas[idx]){ _guardarSnapshot(); var cp = JSON.parse(JSON.stringify(ST.paginas[idx])); cp.uid = _uid(); cp.sel = false; ST.paginas.splice(idx + 1, 0, cp); _pintarGrid(); return; }
      if(a === 'borrar-uno' && ST.paginas[idx]){ if(ST.paginas.length < 2){ _vaciar(); return; } _guardarSnapshot(); ST.paginas.splice(idx, 1); _pintarGrid(); return; }
      if(a === 'cerrar-doc'){ _vaciar(); return; }
      if(a === 'mover-izq' && idx > 0){ _guardarSnapshot(); var t1 = ST.paginas[idx]; ST.paginas[idx] = ST.paginas[idx - 1]; ST.paginas[idx - 1] = t1; _pintarGrid(); return; }
      if(a === 'mover-der' && idx < ST.paginas.length - 1){ _guardarSnapshot(); var t2 = ST.paginas[idx]; ST.paginas[idx] = ST.paginas[idx + 1]; ST.paginas[idx + 1] = t2; _pintarGrid(); return; }
      if(a === 'editar-pag' && ST.paginas[idx]){ _abrirEditorPagina(idx); return; }
      if(a === 'copiar-img' && ST.paginas[idx]){ _copiarHojaComoImagen(idx); return; }
      if(a === 'crear-pan' || a === 'crear-qr'){ ST.sub = a === 'crear-qr' ? 'qr' : 'pan'; _pintarCinta(); _pintarCuerpo(); return; }
      /* unir */
      if(a === 'unir-agregar'){ fu.click(); return; }
      if(a === 'unir-vaciar'){ ST.unir = []; _pintarUnir(document.getElementById('pdfe-body')); return; }
      if(a === 'unir-quita' && ST.unir[ui]){ ST.unir.splice(ui, 1); _pintarUnir(document.getElementById('pdfe-body')); return; }
      if((a === 'unir-sube' && ui > 0) || (a === 'unir-baja' && ui < ST.unir.length - 1)){ var j = a === 'unir-sube' ? ui - 1 : ui + 1, t = ST.unir[ui]; ST.unir[ui] = ST.unir[j]; ST.unir[j] = t; _pintarUnir(document.getElementById('pdfe-body')); return; }
      if(a === 'unir-bajar' || a === 'unir-abrir'){
        if(!ST.unir.length){ _aviso('Agrega primero los archivos (suéltalos aquí).', 'mal'); return; }
        if(ST.enVuelo) return; ST.enVuelo = true;
        _aviso('Uniendo ' + ST.unir.length + ' archivo' + (ST.unir.length === 1 ? '' : 's') + '…', 'info');
        var nom = _nomUnir();
        _unirArmar().then(function(bytes){
          if(a === 'unir-bajar'){ _descargarBlob(new Blob([bytes], { type: 'application/pdf' }), nom); _aviso('Listo: «' + nom + '» descargado.', 'ok'); return; }
          return _cargarPdfBytes(new Uint8Array(bytes), nom).then(function(){ _irTab('org'); });
        }).catch(function(e){ _aviso('No se pudo unir: ' + (e && e.message ? e.message : e), 'mal'); }).then(function(){ ST.enVuelo = false; });
        return;
      }
    });
  }

  function abrirEstudioPdf(opts){
    opts = opts || {};
    _inyectarEstilos();
    var dv = _crearModalDOM();
    dv.hidden = false;
    ST.abierto = true;
    ST.hojaDestino = opts.hoja || '';
    if(opts.ventana){ ST.ventana = true; document.documentElement.classList.add('pdfe-solo'); }
    var bv = document.getElementById('pdfe-b-ventana'); if(bv) bv.hidden = ST.ventana || !window.open;
    var bc = document.getElementById('pdfe-b-cerrar'); if(bc){ bc.title = ST.ventana ? 'Cerrar esta ventana' : 'Cerrar'; }
    setTimeout(_botonesDeshacer, 0); _cuentaPintar();
    if(opts.tab) ST.tab = opts.tab;
    if(opts.url){
      if(!_urlSegura(opts.url)){ _aviso('URL de documento bloqueada por seguridad.', 'mal'); return; }
      ST.fuentes = []; ST.paginas = []; if(!opts.tab) ST.tab = 'org';
      _pintarCinta(); _pintarCuerpo();
      _aviso('Abriendo el documento…', 'info');
      _fetchRetry(opts.url, {}, 3).then(function(r){ return r.arrayBuffer(); }).then(function(ab){
        return _cargarPdfBytes(new Uint8Array(ab), opts.nombre || 'documento.pdf');
      }).then(function(){ _pintarCinta(); }).catch(function(err){
        _aviso('No se pudo descargar el PDF: ' + (err && err.message ? err.message : err), 'mal');
      });
    } else if(opts.file){
      _pintarCinta(); _pintarCuerpo(); _recibir([opts.file]);
    } else {
      _pintarCinta(); _pintarCuerpo();
    }
  }

  /* ══ 23/12/2026 · LAS HERRAMIENTAS PDF EN SU PROPIA VENTANA ═══════════════════════════════════════════════════════
     Marcelo: «que se apriete el botón para abrir esa herramienta y se abra otra página completamente independiente…
     enlazada a la cuenta del usuario: cierro la página obrasst, pero esa herramienta va a estar ahí igualmente».
     Es el mismo portal con «?herramienta=pdf»: la misma cuenta (la sesión de este navegador), sin el resto del portal.
     Lo que se abre desde Documentos viaja por localStorage (nada en la dirección). */
  var PDFE_PASE = 'obrasst_pdf_pase';
  function abrirPdfVentana(opts){
    opts = opts || {};
    try{ localStorage.setItem(PDFE_PASE, JSON.stringify({ url: opts.url || '', nombre: opts.nombre || '', hoja: opts.hoja || '', tab: opts.tab || '', ts: Date.now() })); }catch(_e){}
    var w = null;
    try{ w = window.open(location.pathname.replace(/[^\/]*$/, '') + '?herramienta=pdf', '_blank'); }catch(_w){ w = null; }
    if(!w){
      try{ localStorage.removeItem(PDFE_PASE); }catch(_r){}
      abrirEstudioPdf(opts);   /* el navegador no dejó abrir otra ventana: se usa aquí mismo */
      _aviso('Tu navegador no dejó abrir otra ventana: las herramientas se abrieron aquí.', 'info');
      return false;
    }
    return true;
  }
  function _cerrarVentana(){
    try{ window.close(); }catch(_c){}
    setTimeout(function(){ _aviso('Puedes cerrar esta pestaña cuando quieras.', 'info'); }, 300);
  }
  /* en la ventana propia: lo que mandó la otra pestaña (si es de hace menos de un minuto) */
  function pdfVentanaArrancar(){
    var pase = null;
    try{ pase = JSON.parse(localStorage.getItem(PDFE_PASE) || 'null'); localStorage.removeItem(PDFE_PASE); }catch(_e){ pase = null; }
    if(pase && !(Date.now() - (+pase.ts || 0) < 60000)) pase = null;
    var ir = (/[?&]ir=(inicio|org|div|unir|edit|fol|conv|crear)(&|$)/.exec(location.search || '') || [])[1] || '';   /* desde la portada */
    var o = { ventana: true, tab: (pase && pase.tab) || ir || 'inicio', hoja: (pase && pase.hoja) || '' };
    if(pase && pase.url){ o.url = pase.url; o.nombre = pase.nombre; if(!pase.tab) o.tab = ''; }
    document.title = 'Herramientas PDF · OBRASST';
    abrirEstudioPdf(o);
    window.addEventListener('focus', _cuentaVolvio); document.addEventListener('visibilitychange', function(){ if(!document.hidden) _cuentaVolvio(); });
  }

  window.abrirPdfVentana = abrirPdfVentana;
  window.pdfVentanaArrancar = pdfVentanaArrancar;
  window.OBRASST_PDF_ESTUDIO = {
    abrir: abrirEstudioPdf,
    imagenesAPdfBytes: _construirPdfDesdeImagenes
  };
  window.abrirEstudioPdf = abrirEstudioPdf;
})();
