/* portal/envio-ver.js · quien recibe un envío (obrasstapp.com/envio#…): sin cuenta, ve quién se lo manda, qué trae y hasta cuándo, y lo baja (30/12/2026).
   El enlace va después del «#»: no viaja a ningún registro de visitas. Los archivos los firma la función «envio», por dos minutos. */
(function(){
  'use strict';
  var U = 'https://gwjjkknuiumgysezeatz.supabase.co', K = document.documentElement.getAttribute('data-k') || '', T = (location.hash || '').slice(1).toLowerCase(), J = null, C = document.getElementById('cuerpo');
  if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.ENVIO_PRUEBA) U = window.ENVIO_PRUEBA;
  function e(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  function mb(b){ b = +b || 0; return b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(b < 10485760 ? 1 : 0).replace('.', ',') + ' MB'; }
  function hora(t){ var d = new Date(t), q = function(n){ return ('0' + n).slice(-2); }; return q(d.getDate()) + '/' + q(d.getMonth() + 1) + '/' + d.getFullYear() + ' a las ' + q(d.getHours()) + ':' + q(d.getMinutes()); }
  function pide(ruta, b){ return fetch(U + ruta, { method:'POST', headers:{ apikey:K, Authorization:'Bearer ' + K, 'Content-Type':'application/json' }, body:JSON.stringify(b) }).then(function(r){ return r.json(); }); }
  function no(ic, t, s){ C.innerHTML = '<div class="tarj no"><span class="ic" aria-hidden="true">' + ic + '</span><h1>' + t + '</h1><p>' + s + '</p></div>'; }
  function malo(r){
    var m = (r && r.motivo) || '', de = r && r.de ? e(r.de) : 'quien te lo mandó';
    if(m === 'vencido') no('⌛', 'Este enlace ya venció', 'Era temporal' + (r.vence ? ' y se cerró el ' + e(hora(r.vence)) : '') + '. Pídele a ' + de + ' que te lo mande otra vez.');
    else if(m === 'anulado') no('🔒', 'Este enlace se anuló', 'Lo cerró ' + de + '. Si todavía necesitas los documentos, pídeselos otra vez.');
    else no('🔎', 'Este enlace no existe', 'Revisa que esté completo, tal como te llegó.');
  }
  function ini(n){ var w = String(n || '').trim().split(/\s+/); return ((w[0] || '?').charAt(0) + ((w[1] || '').charAt(0))).toUpperCase(); }
  function pinta(){
    var n = J.ar.length;
    C.innerHTML = '<div class="tarj"><div class="de"><span class="ini" aria-hidden="true">' + e(ini(J.de)) + '</span><div><h1>' + e(J.de) + ' te envió ' + (n === 1 ? 'un documento' : n + ' documentos') + '</h1><p>' + e([J.empresa, J.correo].filter(Boolean).join(' · ')) + '</p></div></div>' +
      (J.asunto ? '<h2>' + e(J.asunto) + '</h2>' : '') + (J.nota ? '<p class="nota">' + e(J.nota) + '</p>' : '') +
      '<ul>' + J.ar.map(function(x, i){ return '<li><span><b>' + e(x.n) + '</b><small>' + mb(x.peso) + '</small></span><button type="button" class="bt' + (n === 1 ? ' uno' : '') + '" data-i="' + i + '">Descargar</button></li>'; }).join('') + '</ul>' +
      (n > 1 ? '<button type="button" class="bt todo" id="todo">Descargar los ' + n + ' · ' + mb(J.peso) + '</button>' : '') + '<p class="msg" id="msg" role="status"></p><p class="vence">⏳ Abierto hasta el <b>' + e(hora(J.vence)) + '</b>. Después el enlace se anula solo.</p></div>';
    [].forEach.call(C.querySelectorAll('[data-i]'), function(b){ b.onclick = function(){ baja([+b.getAttribute('data-i')], b); }; });
    var t = document.getElementById('todo'); if(t) t.onclick = function(){ baja(J.ar.map(function(_, i){ return i; }), t); };
  }
  function baja(L, b){
    var m = document.getElementById('msg'), t = b.textContent; b.disabled = true; m.className = 'msg'; m.textContent = 'Preparando la descarga…';
    L.reduce(function(c, i, k){ return c.then(function(){ if(L.length > 1) m.textContent = 'Descargando ' + (k + 1) + ' de ' + L.length + '…';
      return pide('/functions/v1/envio', { accion:'bajar', t:T, i:i }).then(function(r){ if(!r || !r.ok) return Promise.reject(r); var a = document.createElement('a'); a.href = r.u; a.download = r.n || ''; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); return new Promise(function(ok){ setTimeout(ok, L.length > 1 ? 1400 : 300); }); }); }); }, Promise.resolve())
      .then(function(){ b.disabled = false; b.textContent = t; m.className = 'msg ok'; m.textContent = 'Listo: míralo en tus descargas.'; }, function(r){ b.disabled = false; b.textContent = t; if(r && r.motivo === 'vencido'){ entra(); return; } m.className = 'msg mal'; m.textContent = r && r.motivo === 'muchas' ? 'Este envío ya se descargó muchas veces. Pídele a quien te lo mandó un enlace nuevo.' : (r && r.motivo === 'lleno_mes' ? 'Por ahora no se puede descargar: se llegó al tope del mes. Pídeselo por otro medio a quien te lo mandó.' : 'No se pudo descargar. Revisa tu conexión e inténtalo otra vez.'); });
  }
  function entra(){
    if(!/^[0-9a-f]{32}$/.test(T)){ malo(); return; }
    pide('/rest/v1/rpc/sst_envio_ver', { p:{ t:T } }).then(function(r){ if(!r || !r.ok || !r.ar){ malo(r); return; } J = r; document.title = r.de + ' te envió documentos · OBRASST'; pinta(); }, function(){ C.innerHTML = '<div class="tarj no"><h1>No se pudo abrir</h1><p>Revisa tu conexión.</p><button type="button" class="bt" id="re">Reintentar</button></div>'; document.getElementById('re').onclick = entra; });
  }
  window.addEventListener('hashchange', function(){ T = (location.hash || '').slice(1).toLowerCase(); entra(); }); entra();
})();
