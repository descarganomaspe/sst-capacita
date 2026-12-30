/* 31/12/2026 · CORREGIR UNA OBSERVACIÓN (portal/levanta.html, obrasstapp.com/levanta#…)
   La abre quien tiene que corregir, sin cuenta y sin instalar nada: ve qué se observó con su foto, toma la foto de cómo quedó y la manda. Quien
   inspeccionó la revisa en su app y la da por levantada. Lo que se ve aquí es solo la observación: nada de firmas ni de otras personas. */
(function(){
  'use strict';
  var SB = 'https://gwjjkknuiumgysezeatz.supabase.co', K = document.documentElement.getAttribute('data-k'), C = document.getElementById('cuerpo'), T = (location.hash || '').replace(/^#/, ''), D = null, F = {}, DEMO = T === 'ejemplo', Q = '';
  try{ Q = localStorage.getItem('obrasst_lev_q') || ''; }catch(_q){}
  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function pide(fn, p){ return fetch(SB + '/rest/v1/rpc/' + fn, { method:'POST', credentials:'omit', cache:'no-store', headers:{ apikey:K, Authorization:'Bearer ' + K, 'Content-Type':'application/json' }, body:JSON.stringify({ p:p }) }).then(function(r){ return r.ok ? r.json() : Promise.reject(r.status); }); }
  function fecha(s){ var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function hoy(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function no(ic, t, s){ C.innerHTML = '<div class="no"><div class="ic" aria-hidden="true">' + ic + '</div><h1>' + t + '</h1><p class="sub">' + s + '</p></div>'; }
  function carga(){
    if(DEMO){ D = { ok:true, obra:'Constructora Ejemplo (ejemplo)', tema:'Andamio de la Torre A', fecha:hoy(), lugar:'Torre A · Piso 3', l:[{ hi:0, t:'Andamio sin baranda en el lado sur', obs:'Falta la baranda intermedia en dos cuerpos.', plazo:hoy(), e:'falta' }] }; pinta(); return; }
    if(!/^[a-f0-9]{32}$/.test(T)){ no('🔗', 'El enlace está incompleto', 'Vuelve a abrirlo desde el mensaje que te mandaron.'); return; }
    pide('sst_lev_abre', { t:T }).then(function(j){ if(!j || !j.ok){ no('🔗', j && j.motivo === 'vencio' ? 'Este enlace ya venció' : 'Este enlace ya no sirve', 'Pídele uno nuevo a quien te lo mandó.'); return; } D = j; pinta(); }, function(){ no('📶', 'No se pudo abrir', 'Revisa tu internet y vuelve a intentarlo.'); });
  }
  function pinta(){
    var L = D.l || [], fal = L.filter(function(x){ return x.e === 'falta' || x.e === 'devuelta'; }).length;
    C.innerHTML = '<h1>' + (fal ? (fal === 1 ? 'Hay algo por corregir' : 'Hay ' + fal + ' cosas por corregir') : (L.every(function(x){ return x.e === 'cerrada'; }) ? 'Todo quedó corregido' : 'Listo, ya lo mandaste')) + '</h1><p class="sub">' + esc(D.obra || '') + (D.lugar ? ' · ' + esc(D.lugar) : '') + '</p><p class="sub">' + esc(D.tema || '') + (D.fecha ? ' · ' + fecha(D.fecha) : '') + '</p>' +
      L.map(function(x){
        var f = F[x.hi], ven = x.plazo && x.plazo < hoy(), h = '<section class="ob' + (x.e === 'cerrada' || x.e === 'llego' ? ' ok' : (x.e === 'devuelta' ? ' mal' : '')) + '" data-hi="' + x.hi + '"><h2>' + esc(x.t || 'Observación') + '</h2>' + (x.obs && x.obs !== x.t ? '<p>' + esc(x.obs) + '</p>' : '') + (x.acc ? '<p><b>Qué hay que hacer:</b> ' + esc(x.acc) + '</p>' : '') +
          (x.plazo && (x.e === 'falta' || x.e === 'devuelta') ? '<span class="plazo' + (ven ? ' v' : '') + '">' + (ven ? 'Venció el ' : 'Hasta el ') + fecha(x.plazo) + '</span>' : '') + (x.foto ? '<span class="et">Así estaba</span><img src="' + esc(x.foto) + '" alt="Foto de lo observado">' : '');
        if(x.e === 'cerrada') return h + '<div class="listo">✓ Ya quedó corregida. Gracias.</div></section>';
        if(x.e === 'llego') return h + '<div class="listo">✓ Tu foto llegó. Quien inspeccionó la está revisando.</div><button type="button" class="bt" data-a="otra">Mandar otra foto</button></section>';
        if(x.e === 'devuelta') h += '<div class="dev"><b>Todavía falta:</b> ' + esc(x.nota || '') + '</div>';
        h += '<span class="et">Cómo quedó</span>' + (f ? '<img src="' + f + '" alt="Foto de cómo quedó">' : '') + '<input type="file" accept="image/*" capture="environment" id="f' + x.hi + '" hidden><input type="file" accept="image/*" id="g' + x.hi + '" hidden>' +
          (f ? '<label for="q' + x.hi + '">Tu nombre</label><input id="q' + x.hi + '" maxlength="80" autocomplete="name" value="' + esc(Q) + '"><label for="t' + x.hi + '">Qué se hizo <small>(si quieres)</small></label><textarea id="t' + x.hi + '" maxlength="500"></textarea><button type="button" class="bt uno" data-a="manda">Mandar</button><button type="button" class="bt" data-a="foto">Tomar otra foto</button>'
             : '<button type="button" class="bt uno" data-a="foto">📷 Tomar la foto</button><button type="button" class="bt" data-a="gal">Elegir de mis fotos</button>');
        return h + '<p class="msg" role="status"></p></section>';
      }).join('');
  }
  function achica(f){ return new Promise(function(si, mal){ var u = URL.createObjectURL(f), im = new Image(); im.onload = function(){ var k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'), q = .8, d; c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); do{ d = c.toDataURL('image/jpeg', q); q -= .15; }while(d.length > 850000 && q > .2); si(d); }; im.onerror = function(){ URL.revokeObjectURL(u); mal(); }; im.src = u; }); }
  C.addEventListener('change', function(ev){ var m = /^[fg](\d+)$/.exec(ev.target.id || ''); if(!m || !ev.target.files || !ev.target.files[0]) return; var ms = ev.target.closest('.ob').querySelector('.msg'); achica(ev.target.files[0]).then(function(d){ F[m[1]] = d; pinta(); }, function(){ ms.className = 'msg mal'; ms.textContent = 'Esa foto no se pudo abrir. Prueba con otra.'; }); });
  C.addEventListener('click', function(ev){
    var b = ev.target.closest('[data-a]'); if(!b) return; var S = b.closest('.ob'), hi = +S.getAttribute('data-hi'), a = b.getAttribute('data-a'), x = D.l.filter(function(z){ return z.hi === hi; })[0], ms = S.querySelector('.msg');
    if(a === 'foto'){ document.getElementById('f' + hi).click(); return; } if(a === 'gal'){ document.getElementById('g' + hi).click(); return; } if(a === 'otra'){ x.e = 'falta'; pinta(); return; }
    var q = document.getElementById('q' + hi), n = q.value.replace(/\s+/g, ' ').trim(), tx = document.getElementById('t' + hi).value.trim(); if(n.length < 3){ ms.className = 'msg mal'; ms.textContent = 'Escribe tu nombre.'; q.focus(); return; }
    Q = n; try{ localStorage.setItem('obrasst_lev_q', n); }catch(_s){} b.disabled = true; ms.className = 'msg'; ms.textContent = 'Mandando…';
    var fin = function(){ x.e = 'llego'; delete F[hi]; pinta(); var s = C.querySelector('[data-hi="' + hi + '"]'); if(s) s.scrollIntoView({ block:'center' }); };
    if(DEMO){ setTimeout(fin, 500); return; }
    pide('sst_lev_manda', { t:T, hi:hi, foto:F[hi], tx:tx, q:n }).then(function(j){ if(j && j.ok){ fin(); return; } if(j && j.motivo === 'cerrada'){ x.e = 'cerrada'; pinta(); return; } b.disabled = false; ms.className = 'msg mal'; ms.textContent = j && j.motivo === 'vencio' ? 'Este enlace ya venció: pide uno nuevo.' : 'No se pudo mandar. Inténtalo otra vez.'; }, function(){ b.disabled = false; ms.className = 'msg mal'; ms.textContent = 'Sin internet: tu foto sigue aquí. Vuelve a tocar «Mandar».'; });
  });
  window.addEventListener('hashchange', function(){ location.reload(); });
  carga();
})();
