/* portal/envios.js · ENVIAR DOCUMENTOS CON UN ENLACE QUE VENCE SOLO (30/12/2026)
   Marcelo: «función web para el envío de documentos con enlace temporal. El remitente será el correo de la cuenta; ingresa el correo del destinatario y define la cantidad de días;
   cumplido el plazo, el enlace se anula. Únicamente Plan Gestión y Plan Supervisor; en el Supervisor, menos peso y menos días».
   · Los límites los dice el servidor (sst_envio_lista → tope). Los archivos suben a un balde privado con direcciones firmadas (función «envio»).
   · El correo: si el servidor tiene su dominio de correo, sale solo; si no, se abre el correo de la propia persona con todo escrito: así el remitente es de verdad su cuenta.
   · Quien recibe entra a obrasstapp.com/envio#… sin cuenta (portal/envio.html). Servidor: sql/2026-12-31-11-envios.sql. */
var ENV = { caja:null, emp:'', j:null, err:'', f:[], para:'', asunto:'', nota:'', dias:0, yendo:false, pct:0, msg:'', hecho:null, solo:null };
var ENV_EXT = /\.(pdf|docx?|xlsx?|xlsm|pptx?|csv|txt|rtf|odt|ods|jpe?g|png|webp|heic|gif|tiff?|zip|rar|7z|dwg|dxf|kmz|kml|mp4|mov|mp3|m4a|msg|eml)$/i;
function envMot(r){
  var k = (r && r.tope) || (ENV.j && ENV.j.tope) || {}, n = r && r.n ? '«' + r.n + '»' : '';
  return ({ sin_sesion:'Tu sesión venció: vuelve a entrar.', plan:'Tu plan no trae el envío de documentos.', para:'Escribe a quién se lo mandas.', para_mal:'Revisa los correos: hay uno mal escrito.', para_muchos:'Hasta 10 correos por envío.',
    dias:'Tu plan deja el enlace abierto hasta ' + k.dias + ' días.', archivos:'Agrega al menos un archivo.', archivos_muchos:'Hasta ' + k.n + ' archivos por envío. Si son más, júntalos en un ZIP.', tipo:n + ' no se puede mandar: es un tipo de archivo que podría dañar una computadora.',
    vacio:n + ' está vacío.', peso_uno:n + ' pesa demasiado: cada archivo, hasta ' + k.mb1 + ' MB.', peso:'Juntos pesan demasiado: tu plan manda hasta ' + k.mb + ' MB por envío.', vivos:'Ya tienes ' + k.vivos + ' enlaces abiertos. Anula uno o espera a que venza.',
    muy_seguido:'Van muchos envíos hoy. Inténtalo mañana.', lleno:'Ahora no hay sitio para más archivos. Inténtalo más tarde o avísanos a ' + SOPORTE + '.', lleno_mes:'Este mes ya se llegó al tope de envíos del servidor. Avísanos a ' + SOPORTE + ' y lo vemos.', faltan:'No llegaron todos los archivos. Vuelve a intentarlo.', vencido:'Pasó mucho tiempo. Empieza otra vez.' })[(r && r.motivo) || ''] || 'No se pudo. Revisa tu conexión e inténtalo otra vez.';
}
function envMB(b){ b = +b || 0; return b < 1048576 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(b < 10485760 ? 1 : 0).replace('.', ',') + ' MB'; }
function envHora(t){ var d = new Date(t), q = function(n){ return ('0' + n).slice(-2); }; return isNaN(d) ? '' : q(d.getDate()) + '/' + q(d.getMonth() + 1) + '/' + d.getFullYear() + ' a las ' + q(d.getHours()) + ':' + q(d.getMinutes()); }
function envQueda(t){ var h = (new Date(t) - Date.now()) / 36e5; return h <= 0 ? 'vencido' : (h < 1 ? 'vence en menos de una hora' : (h < 24 ? 'vence en ' + Math.floor(h) + (Math.floor(h) === 1 ? ' hora' : ' horas') : 'vence en ' + Math.round(h / 24) + (Math.round(h / 24) === 1 ? ' día' : ' días'))); }
function envEnlace(t){ return (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? location.origin + location.pathname.replace(/[^\/]*$/, '') + 'envio.html' : 'https://obrasstapp.com/envio') + '#' + t; }
function envPeso(){ return ENV.f.reduce(function(a, x){ return a + x.size; }, 0); }
function envDemo(){ return !!(window.OBRASST_DEMO && window.OBRASST_DEMO.rpc); }
function envFn(b){ return envDemo() ? Promise.resolve({ ok:true, correo:false }) : sbFetch(SB.url + '/functions/v1/envio', { method:'POST', body:JSON.stringify(b) }).then(function(r){ return r.json(); }); }

function envVista(caja){
  _envCss(); ENV.caja = caja; var e = String((YO.obra || {}).id || ''); if(ENV.emp !== e){ ENV.emp = e; ENV.j = null; ENV.f = []; ENV.hecho = null; ENV.msg = ''; ENV.dias = 0; }
  if(!ENV.j) caja.innerHTML = '<div class="vacio">Cargando…</div>'; else envPinta(); envTraer();
}
function envTraer(){
  var e = ENV.emp;
  return Promise.all([sbRpc('sst_envio_lista', { p:{ emp:e } }), ENV.solo == null ? envFn({ accion:'puede' }).then(function(r){ return !!(r && r.correo); }, function(){ return false; }) : ENV.solo]).then(function(r){
    if(ENV.emp !== e) return; ENV.solo = r[1]; ENV.err = r[0] && r[0].ok ? '' : envMot(r[0]); ENV.j = r[0] && r[0].ok ? r[0] : null; if(!ENV.yendo) envPinta();
  }, function(){ ENV.err = 'No se pudo cargar. Revisa tu conexión.'; if(!ENV.yendo) envPinta(); });
}
function envVivo(){ return ENV.caja && ENV.caja.isConnected && VISTA.actual === 'envios'; }
function envPinta(){
  if(!envVivo()) return; var c = ENV.caja, j = ENV.j;
  if(!j){ c.innerHTML = '<div class="vacio">' + esc(ENV.err || 'Cargando…') + (ENV.err ? '<br><button type="button" class="bt sec" id="env-re">Reintentar</button>' : '') + '</div>'; if($('env-re')) $('env-re').onclick = function(){ ENV.err = ''; envVista(c); }; return; }
  var k = j.tope;
  if(!k){ c.innerHTML = '<div class="tarj"><div class="tarj-cuerpo env-no"><b>📤 Manda documentos con un enlace que vence solo</b><p>Subes los archivos, pones el correo de quien los recibe y cuántos días va a estar abierto. Cumplido el plazo, el enlace se anula.</p><p>Viene en los planes <b>Supervisor SST</b> y <b>Gestión SST</b>.</p><button type="button" class="bt" id="env-plan">Ver los planes</button></div></div>' + envLista(j); $('env-plan').onclick = function(){ navegar('plan'); }; envAtarLista(); return; }
  if(!ENV.dias || ENV.dias > k.dias) ENV.dias = Math.min(3, k.dias);
  c.innerHTML = '<div class="env-dos"><section class="tarj"><div class="tarj-cuerpo">' + (ENV.hecho ? envHecho() : envForm(k, j)) + '</div></section><section class="tarj"><div class="tarj-cab"><div><h2>Tus envíos</h2><small>' + esc('Los de tu equipo en esta obra') + '</small></div></div><div class="tarj-cuerpo">' + envLista(j) + '</div></section></div>';
  if(ENV.hecho) envAtarHecho(); else envAtarForm(k); envAtarLista();
}
function envForm(k, j){
  var ops = [1, 2, 3, 7, 15, 30].filter(function(d){ return d <= k.dias; }), P = envPeso(), lleno = P > k.mb * 1048576;
  return '<h2 class="env-h">Nuevo envío</h2><label class="env-suelta" id="env-suelta" for="env-f"><span aria-hidden="true">📎</span><b>Elige tus archivos o suéltalos aquí</b><small>PDF, Word, Excel, fotos, planos o ZIP · hasta ' + k.mb + ' MB por envío' + (k.mb1 < k.mb ? ', cada archivo hasta ' + k.mb1 + ' MB' : '') + '</small><input type="file" id="env-f" multiple></label>' +
    (ENV.f.length ? '<ul class="env-fs">' + ENV.f.map(function(x, i){ return '<li><span><b>' + esc(x.name) + '</b><small>' + envMB(x.size) + '</small></span><button type="button" class="bt-link" data-env-x="' + i + '" aria-label="Quitar ' + esc(x.name) + '">Quitar</button></li>'; }).join('') + '</ul><div class="env-peso' + (lleno ? ' mal' : '') + '"><i style="width:' + Math.min(100, P / (k.mb * 1048576) * 100).toFixed(1) + '%"></i></div><p class="ayuda" style="margin:4px 0 12px">' + envMB(P) + ' de ' + k.mb + ' MB</p>' : '') +
    '<div class="campo"><label>De</label><div class="env-de">' + esc(j.correo || '') + '</div></div>' +
    '<div class="campo"><label for="env-para">Para</label><input id="env-para" inputmode="email" autocomplete="off" maxlength="900" placeholder="cliente@empresa.com" value="' + esc(ENV.para) + '"><p class="ayuda">Si son varios, sepáralos con una coma.</p></div>' +
    '<div class="campo"><label for="env-as">Asunto <small>(opcional)</small></label><input id="env-as" maxlength="140" value="' + esc(ENV.asunto) + '"></div>' +
    '<div class="campo"><label for="env-no">Mensaje <small>(opcional)</small></label><textarea id="env-no" rows="3" maxlength="1000">' + esc(ENV.nota) + '</textarea></div>' +
    '<div class="campo"><label>¿Cuántos días va a estar abierto?</label><div class="env-ds" role="group">' + ops.map(function(d){ return '<button type="button" class="' + (d === ENV.dias ? 'on' : '') + '" aria-pressed="' + (d === ENV.dias) + '" data-env-d="' + d + '">' + d + (d === 1 ? ' día' : ' días') + '</button>'; }).join('') + '</div><p class="ayuda">Se cierra solo el ' + esc(envHora(Date.now() + ENV.dias * 864e5)) + '. Después nadie puede abrirlo y los archivos se borran.</p></div>' +
    (ENV.yendo ? '<div class="env-peso va"><i id="env-bar" style="width:' + ENV.pct + '%"></i></div><p class="ayuda" id="env-pct" role="status">Subiendo… ' + ENV.pct + ' %</p>' : '') + '<div class="msg mal" id="env-msg" role="alert"' + (ENV.msg ? '' : ' hidden') + '>' + esc(ENV.msg) + '</div>' +
    '<button type="button" class="bt" id="env-va"' + (ENV.yendo ? ' disabled' : '') + '>' + (ENV.yendo ? 'Subiendo…' : (ENV.solo ? 'Enviar' : 'Subir y crear el enlace')) + '</button>';
}
function envGuarda(){ [['env-para', 'para'], ['env-as', 'asunto'], ['env-no', 'nota']].forEach(function(p){ var x = $(p[0]); if(x) ENV[p[1]] = x.value; }); }
function envDi(t){ ENV.msg = t || ''; var m = $('env-msg'); if(m){ m.textContent = ENV.msg; m.hidden = !t; } }
function envAgrega(L, k){
  envGuarda(); ENV.msg = ''; [].forEach.call(L || [], function(x){ if(!ENV_EXT.test(x.name)){ ENV.msg = envMot({ motivo:'tipo', n:x.name }); return; } if(!x.size){ ENV.msg = envMot({ motivo:'vacio', n:x.name }); return; } if(x.size > k.mb1 * 1048576){ ENV.msg = envMot({ motivo:'peso_uno', n:x.name }); return; }
    if(ENV.f.length >= k.n){ ENV.msg = envMot({ motivo:'archivos_muchos' }); return; } if(!ENV.f.some(function(z){ return z.name === x.name && z.size === x.size; })) ENV.f.push(x); });
  if(!ENV.msg && envPeso() > k.mb * 1048576) ENV.msg = envMot({ motivo:'peso' }); envPinta();
}
function envAtarForm(k){
  var s = $('env-suelta'), f = $('env-f'); f.onchange = function(){ envAgrega(f.files, k); };
  ['dragenter', 'dragover'].forEach(function(e){ s.addEventListener(e, function(ev){ ev.preventDefault(); s.classList.add('encima'); }); }); ['dragleave', 'drop'].forEach(function(e){ s.addEventListener(e, function(ev){ ev.preventDefault(); s.classList.remove('encima'); }); }); s.addEventListener('drop', function(ev){ envAgrega(ev.dataTransfer && ev.dataTransfer.files, k); });
  [].forEach.call(ENV.caja.querySelectorAll('[data-env-x]'), function(b){ b.onclick = function(){ envGuarda(); ENV.f.splice(+b.getAttribute('data-env-x'), 1); ENV.msg = ''; envPinta(); }; });
  [].forEach.call(ENV.caja.querySelectorAll('[data-env-d]'), function(b){ b.onclick = function(){ envGuarda(); ENV.dias = +b.getAttribute('data-env-d'); envPinta(); }; });
  $('env-va').onclick = envManda;
}
function envCorreos(){ return ENV.para.split(/[\s,;]+/).map(function(x){ return x.trim().toLowerCase(); }).filter(Boolean); }
function envSube(u, f, va){
  return new Promise(function(ok, mal){ var x = new XMLHttpRequest(); x.open('PUT', u); x.setRequestHeader('Content-Type', f.type || 'application/octet-stream'); x.setRequestHeader('x-upsert', 'true'); x.upload.onprogress = function(e){ va(e.loaded); }; x.onload = function(){ x.status < 300 ? ok() : mal({ motivo:'faltan' }); }; x.onerror = function(){ mal({ motivo:'red' }); }; x.send(f); });
}
function envManda(){
  if(ENV.yendo) return; envGuarda(); var k = ENV.j.tope, P = envCorreos(); envDi('');
  if(!ENV.f.length) return envDi(envMot({ motivo:'archivos' })); if(envPeso() > k.mb * 1048576) return envDi(envMot({ motivo:'peso' })); if(!P.length){ $('env-para').focus(); return envDi(envMot({ motivo:'para' })); }
  if(P.some(function(x){ return !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(x); })){ $('env-para').focus(); return envDi(envMot({ motivo:'para_mal' })); }
  ENV.yendo = true; ENV.pct = 0; envPinta(); var id = '', T = envPeso(), ya = 0, F = ENV.f.slice();
  var pct = function(n){ ENV.pct = Math.min(99, Math.round(n / T * 100)); var b = $('env-bar'), t = $('env-pct'); if(b) b.style.width = ENV.pct + '%'; if(t) t.textContent = 'Subiendo… ' + ENV.pct + ' %'; };
  sbRpc('sst_envio_crear', { p:{ emp:ENV.emp, para:P, asunto:ENV.asunto.trim(), nota:ENV.nota.trim(), dias:ENV.dias, archivos:F.map(function(x){ return { n:x.name, peso:x.size }; }) } }).then(function(r){
    if(!r || !r.ok) return Promise.reject(r); id = r.id; return envFn({ accion:'subir', id:id });
  }).then(function(r){
    if(!r || !r.ok) return Promise.reject(r); if(envDemo()) return;
    return F.reduce(function(c, f, i){ return c.then(function(){ return envSube(r.l[i], f, function(n){ pct(ya + n); }).then(function(){ ya += f.size; pct(ya); }); }); }, Promise.resolve());
  }).then(function(){ return sbRpc('sst_envio_listo', { p:{ id:id } }); }).then(function(r){
    if(!r || !r.ok) return Promise.reject(r); var h = { id:id, token:r.token, vence:r.vence, para:P, asunto:ENV.asunto.trim(), nota:ENV.nota.trim(), n:F.length, correo:'' };
    return (ENV.solo ? envFn({ accion:'correo', id:id }).then(function(z){ if(z && z.ok) h.correo = 'solo'; }, function(){}) : Promise.resolve()).then(function(){ ENV.hecho = h; ENV.f = []; ENV.para = ''; ENV.asunto = ''; ENV.nota = ''; ENV.yendo = false; envPinta(); envSube1(); envTraer(); });
  }).catch(function(e){ ENV.yendo = false; ENV.msg = envMot(e); envPinta(); });
}
/* el resultado queda arriba, a la vista (en el celular la página estaba abajo, en el botón) */
function envSube1(){ var h = ENV.caja && ENV.caja.querySelector('.env-h'), r = h && h.getBoundingClientRect(); if(r && (r.top < 80 || r.top > window.innerHeight - 160)) window.scrollBy(0, r.top - Math.min(220, window.innerHeight / 3)); }
/* lo que se escribe en su propio correo */
function envTexto(h){ var u = envEnlace(h.token); return { as:h.asunto || (h.n === 1 ? 'Te envío un documento' : 'Te envío ' + h.n + ' documentos'), tx:(h.nota ? h.nota + '\n\n' : '') + (h.n === 1 ? 'Ábrelo aquí:' : 'Ábrelos aquí:') + '\n' + u + '\n\nEl enlace vence el ' + envHora(h.vence) + '.' }; }
function envCorreoUrl(q, h){
  var t = envTexto(h), E = encodeURIComponent, p = h.para.join(',');
  if(q === 'gmail') return 'https://mail.google.com/mail/?authuser=' + E((ENV.j || {}).correo || '') + '&view=cm&fs=1&to=' + E(p) + '&su=' + E(t.as) + '&body=' + E(t.tx);
  if(q === 'live' || q === 'office') return 'https://outlook.' + (q === 'live' ? 'live' : 'office') + '.com/mail/0/deeplink/compose?to=' + E(p) + '&subject=' + E(t.as) + '&body=' + E(t.tx);
  return 'mailto:' + p.split(',').map(E).join(',').replace(/%40/g, '@') + '?subject=' + E(t.as) + '&body=' + E(t.tx.replace(/\n/g, '\r\n'));
}
function envHecho(){
  var h = ENV.hecho, d = String((ENV.j || {}).correo || '').split('@')[1] || '', q = /^gmail\.com$|^googlemail/.test(d) ? 'gmail' : (/^(hotmail|outlook|live|msn)\./.test(d) ? 'live' : 'mailto'), N = { gmail:'Gmail', live:'Outlook', office:'Outlook del trabajo', mailto:'mi programa de correo' };
  return '<h2 class="env-h">✓ ' + (h.correo ? 'Enviado' : 'Tu enlace está listo') + '</h2><p class="ayuda" style="margin:0 0 12px">' + (h.correo ? 'Le llegó a ' + esc(h.para.join(', ')) + '. Si responde, te escribe a ti.' : 'Falta mandarlo: se abre tu correo con todo escrito, y sale de tu propia cuenta.') + ' Se cierra solo el <b>' + esc(envHora(h.vence)) + '</b>.</p>' +
    (h.correo ? '' : '<a class="bt" target="_blank" rel="noopener" id="env-mail" href="' + esc(envCorreoUrl(q, h)) + '">✉ Enviarlo con ' + N[q] + '</a><p class="env-otros">O con ' + ['gmail', 'live', 'office', 'mailto'].filter(function(x){ return x !== q; }).map(function(x){ return '<a target="_blank" rel="noopener" href="' + esc(envCorreoUrl(x, h)) + '">' + N[x] + '</a>'; }).join(' · ') + '</p>') +
    '<div class="campo"><label for="env-lk">El enlace</label><input id="env-lk" readonly value="' + esc(envEnlace(h.token)) + '"></div><div class="acciones" style="justify-content:flex-start;flex-wrap:wrap"><button type="button" class="bt sec" id="env-cop">Copiar el enlace</button><button type="button" class="bt sec" id="env-otro">Hacer otro envío</button></div>';
}
function envCopia(u){ (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function(){ toast('Enlace copiado.'); }, function(){ var i = $('env-lk'); if(i){ i.focus(); i.select(); } toast('Cópialo con Ctrl + C.'); }); }
function envAtarHecho(){ $('env-lk').onfocus = function(){ this.select(); }; $('env-cop').onclick = function(){ envCopia(envEnlace(ENV.hecho.token)); }; $('env-otro').onclick = function(){ ENV.hecho = null; ENV.msg = ''; envPinta(); }; }
function envLista(j){
  if(!j.l || !j.l.length) return '<div class="vacio"><b>Todavía no envías nada</b>Aquí queda cada envío: quién lo abrió y cuándo vence.</div>';
  return '<ul class="env-l">' + j.l.map(function(x, i){ var vivo = x.e === 'vivo';
    return '<li class="' + (vivo ? '' : 'no') + '"><div><b>' + esc(x.asunto || (x.ar || []).join(', ')) + '</b><small>Para ' + esc((x.para || []).join(', ')) + (x.mio ? '' : ' · lo envió ' + esc(x.de)) + '</small><small>' + (x.ar || []).length + ((x.ar || []).length === 1 ? ' archivo' : ' archivos') + ' · ' + envMB(x.peso) + ' · ' + esc(envHora(x.creado)) + '</small>' +
      '<span class="env-ps"><span class="pill ' + (vivo ? 'ok' : 'gris') + '">' + (vivo ? envQueda(x.vence) : (x.e === 'anulado' ? 'anulado' : 'vencido')) + '</span>' + (x.baj ? '<span class="pill azul">bajado ' + x.baj + (x.baj === 1 ? ' vez' : ' veces') + '</span>' : (x.abierto ? '<span class="pill azul">abierto el ' + esc(envHora(x.abierto)) + '</span>' : (vivo ? '<span class="pill ojo">sin abrir</span>' : ''))) + '</span></div>' +
      (vivo ? '<div class="env-ac">' + (x.token ? '<button type="button" class="bt sec chico" data-env-c="' + i + '">Copiar enlace</button>' : '') + (x.mio || YO.dueno || YO.rol === 'lider' ? '<button type="button" class="bt sec chico" data-env-a="' + i + '">Anular</button>' : '') + '</div>' : '') + '</li>'; }).join('') + '</ul>';
}
function envAtarLista(){
  var L = (ENV.j || {}).l || [];
  [].forEach.call(ENV.caja.querySelectorAll('[data-env-c]'), function(b){ b.onclick = function(){ envCopia(envEnlace(L[+b.getAttribute('data-env-c')].token)); }; });
  [].forEach.call(ENV.caja.querySelectorAll('[data-env-a]'), function(b){ b.onclick = function(){ var x = L[+b.getAttribute('data-env-a')];
    confirmar('¿Anular este envío?', 'El enlace deja de abrir ahora mismo y los archivos se borran de OBRASST. Los que ya bajó, los conserva.', { si:'Sí, anular', no:'Dejarlo' }).then(function(si){ if(!si) return; envGuarda(); sbRpc('sst_envio_anular', { p:{ id:x.id } }).then(function(r){ if(!r || !r.ok) return toast(envMot(r)); if(ENV.hecho && ENV.hecho.id === x.id) ENV.hecho = null; toast('Enlace anulado.'); envTraer(); }, function(){ toast(envMot()); }); }); }; });
}
function _envCss(){
  if($('env-css')) return; var s = document.createElement('style'); s.id = 'env-css';
  s.textContent = '.env-dos{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:16px;align-items:start}@media(max-width:980px){.env-dos{grid-template-columns:minmax(0,1fr)}}.env-h{margin:0 0 12px;font-size:17px}.env-suelta{display:block;text-align:center;border:2px dashed var(--raya2,#CBD5E1);border-radius:14px;padding:20px 14px;cursor:pointer;margin:0 0 12px}.env-suelta:hover,.env-suelta.encima,.env-suelta:focus-within{border-color:var(--tinta);background:var(--fondo)}.env-suelta>span{font-size:24px}.env-suelta b{display:block;color:var(--tinta);font-size:15px}.env-suelta small{display:block;color:var(--gris);font-size:12.5px;line-height:1.4;margin-top:2px}.env-suelta input{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}' +
    '.env-fs{list-style:none;margin:0 0 8px;padding:0}.env-fs li{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--raya)}.env-fs li>span{min-width:0}.env-fs b{display:block;font-size:14px;font-weight:600;overflow-wrap:anywhere;color:var(--tinta)}.env-fs small{color:var(--gris);font-size:12.5px}.env-peso{height:7px;border-radius:9px;background:var(--fondo);border:1px solid var(--raya);overflow:hidden}.env-peso i{display:block;height:100%;background:var(--ok,#1E8E5A)}.env-peso.mal i{background:var(--mal,#C6323A)}.env-peso.va i{background:var(--casco,#F5B700);transition:width .2s}' +
    '.env-de{padding:9px 12px;border-radius:9px;background:var(--fondo);border:1px solid var(--raya);font-size:14.5px;overflow-wrap:anywhere}.env-ds{display:flex;flex-wrap:wrap;gap:7px}.env-ds button{font:inherit;font-size:14px;min-height:40px;padding:7px 14px;border-radius:99px;border:1px solid var(--raya2,#CBD5E1);background:var(--panel,#fff);color:inherit;cursor:pointer}.env-ds button.on{border-color:#D99E00;background:rgba(245,183,0,.18);font-weight:700}.env-otros{font-size:13px;color:var(--gris);margin:10px 0 16px}.env-no b{color:var(--tinta)}.env-no>b{font-size:16px}' +
    '.env-l{list-style:none;margin:0;padding:0}.env-l li{display:flex;gap:10px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;padding:11px 0;border-bottom:1px solid var(--raya)}.env-l li:last-child{border-bottom:0}.env-l li>div:first-child{flex:1 1 230px;min-width:0}.env-l b{display:block;color:var(--tinta);font-size:14.5px;overflow-wrap:anywhere}.env-l small{display:block;color:var(--gris);font-size:12.5px;overflow-wrap:anywhere}.env-l li.no b{opacity:.65}.env-ps{display:flex;gap:6px;flex-wrap:wrap;margin-top:5px}.env-ac{display:flex;gap:6px}';
  document.head.appendChild(s);
}
