/* 31/12/2026 · EL CASCO QUE SE LLENA · lo mismo en la app y en la web (en index.html va dentro del bloque CARGA)
   Marcelo: «cuando se esté guardando un archivo en la nube o celular, o descargando, que aparezca una animación de carga con su porcentaje; puede ser un casco llenándose de color… entendible: lo verán
   trabajadores de 20 a 80 años». El porcentaje es el de verdad: los bytes que ya subieron o bajaron. Sale solo si la persona acaba de tocar algo y demora; lo que se sincroniza solo, no molesta. */
var CARGA = (function(){
  'use strict';
  var L = [], el = null, tFin = 0, tVer = 0, toque = 0, visto = 0, modo = 'sube', nat = window.fetch, TR = function(s){ try{ return typeof trad === 'function' ? trad(s) : s; }catch(e){ return s; } };
  ['pointerdown', 'keydown', 'change', 'drop'].forEach(function(e){ window.addEventListener(e, function(){ toque = Date.now(); }, true); });
  var CASCO = 'M12 78c0-31 21-54 48-54s48 23 48 54z', ALA = 'M4 78h112a5 5 0 0 1 5 5v3a6 6 0 0 1-6 6H5a6 6 0 0 1-6-6v-3a5 5 0 0 1 5-5z';
  function css(){
    if(document.getElementById('carga-css')) return; var s = document.createElement('style'); s.id = 'carga-css';
    s.textContent = '#carga{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translate(-50%,16px);width:min(400px,calc(100vw - 24px));box-sizing:border-box;z-index:2147483000;display:grid;grid-template-columns:96px minmax(0,1fr);gap:16px;align-items:center;padding:16px 18px;border-radius:18px;background:#0B2A3A;color:#fff;border:1px solid rgba(255,255,255,.14);box-shadow:0 18px 50px rgba(0,0,0,.42);font-family:inherit;opacity:0;transition:opacity .22s,transform .22s;pointer-events:none}#carga.va{opacity:1;transform:translate(-50%,0)}' +
      '#carga svg{display:block;width:96px;height:auto;overflow:visible}#carga .cg-n{transition:transform .28s ease-out}#carga b{display:block;font-size:30px;line-height:1;font-weight:800;font-variant-numeric:tabular-nums;color:#F5B700}#carga strong{display:block;margin:7px 0 0;font-size:17px;line-height:1.25;font-weight:700;color:#fff}#carga small{display:block;margin:3px 0 0;font-size:14px;line-height:1.3;color:#C3D3DD;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#carga .cg-ok{opacity:0;transform:scale(.6);transform-origin:60px 58px;transition:opacity .2s,transform .28s}#carga.ok .cg-ok{opacity:1;transform:none}#carga.ok b{color:#5FE0A0}#carga.mal b{color:#FF9B94;font-size:21px}@media (prefers-reduced-motion:reduce){#carga,#carga .cg-n,#carga .cg-ok{transition:none}}'; document.head.appendChild(s);
  }
  function abre(){
    clearTimeout(tFin); css(); if(el && el.isConnected) { el.className = 'va'; return; }
    el = document.createElement('div'); el.id = 'carga'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); el.setAttribute('data-sin-trad', '');
    el.innerHTML = '<svg viewBox="-2 14 124 80" aria-hidden="true"><defs><clipPath id="cg-c"><path d="' + CASCO + '"/><path d="' + ALA + '"/><path d="M50 18h20v12H50z"/></clipPath></defs><g fill="#1D4256"><path d="' + CASCO + '"/><path d="' + ALA + '"/><path d="M50 18h20v12H50z"/></g><g clip-path="url(#cg-c)"><rect class="cg-n" x="-2" y="14" width="124" height="84" fill="#F5B700"/></g><g fill="none" stroke="#0B2A3A" stroke-width="3" stroke-linecap="round"><path d="M48 77V27M72 77V27M30 77c0-18 4-31 10-40M90 77c0-18-4-31-10-40" opacity=".55"/><path d="M8 78h104"/></g><g class="cg-ok"><circle cx="60" cy="58" r="19" fill="#1E9E63" stroke="#fff" stroke-width="3"/><path d="M51 58.500l6.500 6.500L70 52" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/></g></svg><div><b></b><strong></strong><small></small></div>';
    document.body.appendChild(el); nivel(0); void el.offsetWidth; el.className = 'va'; visto = Date.now();
  }
  function nivel(p){ var r = el && el.querySelector('.cg-n'); if(r) r.style.transform = 'translateY(' + (84 * (1 - Math.max(0, Math.min(1, p)))) + 'px)'; }
  function di(a, b, c){ if(!el) return; var t = el.querySelectorAll('b,strong,small'); t[0].textContent = a; t[1].textContent = TR(b); t[2].textContent = c || ''; t[2].style.display = c ? '' : 'none'; }
  function mb(n){ return n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB'; }
  function pinta(){
    if(!L.length || !el) return; var h = 0, t = 0, ig = false; L.forEach(function(x){ h += x.h; t += x.t; if(!x.t) ig = true; }); var p = ig ? null : Math.min(1, h / t);
    nivel(p == null ? .5 : p); di(p == null ? '…' : Math.floor(p * 100) + ' %', modo === 'sube' ? 'Guardando en la nube' : 'Descargando', p == null ? mb(h) : mb(h) + ' ' + TR('de') + ' ' + mb(t));
  }
  function empieza(m, total){ var x = { h:0, t:total || 0 }; if(!L.length) modo = m; L.push(x); clearTimeout(tFin); if(el && el.isConnected && el.className.indexOf('va') > -1){ el.className = 'va'; pinta(); } else { clearTimeout(tVer); tVer = setTimeout(function(){ if(L.length){ abre(); pinta(); } }, 350); } return x; }
  function cierra(ms){ clearTimeout(tFin); tFin = setTimeout(function(){ if(!el) return; var e = el; e.classList.remove('va'); setTimeout(function(){ if(!L.length && el === e && e.className.indexOf('va') < 0){ e.remove(); el = null; } }, 260); }, ms); }
  function acaba(x, ok){
    x.fin = 1; x.mal = !ok; x.h = x.t || x.h; if(el) pinta(); if(L.some(function(y){ return !y.fin; })) return; var mal = L.some(function(y){ return y.mal; }), hay = !!(el && el.isConnected); L = []; clearTimeout(tVer); if(!hay) return;
    /* si viene otro archivo enseguida, sigue en el mismo casco */
    clearTimeout(tFin); tFin = setTimeout(function(){ if(L.length || !el) return; if(mal){ nivel(0); el.className = 'va mal'; di(TR('No se completó'), 'Revisa tu señal e inténtalo otra vez'); cierra(3200); } else listo(modo === 'sube' ? 'Guardado en tu obra' : 'Documento listo'); }, 420);
  }
  function listo(t, sub){ clearTimeout(tVer); abre(); requestAnimationFrame(function(){ nivel(1); }); el.className = 'va ok'; di('100 %', t, sub); cierra(1900); }
  /* un archivo que se armó aquí y se fue a Descargas */
  function bajado(nombre){ if(L.length) return; listo('Está en tus Descargas', nombre || ''); }
  document.addEventListener('click', function(e){ var a = e.target && e.target.closest ? e.target.closest('a[download]') : null; if(a && /^(blob|data):/.test(a.href || '')) setTimeout(function(){ bajado(a.download || ''); }, 120); }, true);
  function subir(url, o){
    return new Promise(function(si, no){
      var X = new XMLHttpRequest(), c = o.headers || {}, x = empieza('sube', o.body.size), H; X.open(o.method || 'POST', url, true); X.responseType = 'blob';
      if(typeof Headers === 'function' && c instanceof Headers) c.forEach(function(v, k){ X.setRequestHeader(k, v); }); else Object.keys(c).forEach(function(k){ if(c[k] != null) X.setRequestHeader(k, c[k]); });
      X.upload.onprogress = function(e){ if(e.lengthComputable){ x.h = e.loaded; x.t = Math.max(1, e.total); if(el) pinta(); } };
      X.onload = function(){ acaba(x, X.status >= 200 && X.status < 300); H = new Headers(); String(X.getAllResponseHeaders() || '').trim().split(/\r?\n/).forEach(function(l){ var i = l.indexOf(':'); if(i > 0) try{ H.append(l.slice(0, i).trim(), l.slice(i + 1).trim()); }catch(_h){} }); var nulo = [101, 204, 205, 304].indexOf(X.status) > -1; si(new Response(nulo ? null : X.response, { status:X.status || 200, headers:H })); };
      X.onerror = function(){ acaba(x, false); no(new TypeError('Failed to fetch')); }; X.onabort = function(){ acaba(x, false); var e; try{ e = new DOMException('Aborted', 'AbortError'); }catch(_d){ e = new Error('Aborted'); e.name = 'AbortError'; } no(e); };
      if(o.signal){ if(o.signal.aborted) return X.abort(); o.signal.addEventListener('abort', function(){ X.abort(); }); } X.send(o.body);
    });
  }
  function bajar(url, o){
    return nat.call(window, url, o).then(function(r){
      var t = +r.headers.get('content-length') || 0; if(!r.ok || !r.body || !r.body.getReader || t && t < 60000 || /^(image|application\/json)/.test(r.headers.get('content-type') || '')) return r;
      var x = empieza('baja', r.headers.get('content-encoding') ? 0 : t), R = r.body.getReader(), S = new ReadableStream({ pull:function(c){ return R.read().then(function(z){ if(z.done){ acaba(x, true); c.close(); return; } x.h += z.value.length; if(x.t && x.h > x.t) x.t = x.h; if(el) pinta(); c.enqueue(z.value); }, function(e){ acaba(x, false); c.error(e); }); }, cancel:function(m){ acaba(x, true); return R.cancel(m); } });
      return new Response(S, { status:r.status, statusText:r.statusText, headers:r.headers });
    });
  }
  function reciente(){ return Date.now() - toque < 12000 && document.visibilityState !== 'hidden'; }
  window.fetch = function(u, o){
    try{ var s = typeof u === 'string' ? u : '', m = String((o && o.method) || 'GET').toUpperCase(), i = s.indexOf('/storage/v1/object/');
      if(i > -1 && !window.OBRASST_DEMO && s.indexOf('/object/list/') < 0 && reciente()){ if((m === 'POST' || m === 'PUT') && o.body instanceof Blob && o.body.size > 30000) return subir(s, o); if(m === 'GET' && typeof ReadableStream === 'function' && /\.(pdf|xlsx?|docx?|pptx?|zip)(\?|$)/i.test(s)) return bajar(s, o); }
    }catch(_c){} return nat.apply(this === undefined ? window : this, arguments);
  };
  return { listo:listo, bajado:bajado, empieza:empieza, acaba:acaba, pinta:pinta, abre:abre };
})();
