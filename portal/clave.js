/* portal/clave.js · LA CONTRASEÑA, DOS VECES Y A LA VISTA (30/12/2026) · el mismo archivo para la app, la web, OBRASST Aliados y el ERP
   Marcelo: «agregar un segundo campo de confirmación; mostrar un mensaje claro ("No es la misma contraseña") si no coinciden; opción mostrar/ocultar en los campos».
   · CLV.ojo('id')            le pone a la casilla su botón «Ver / Ocultar»
   · CLV.par('id','id2')      lo mismo en las dos, y debajo de la segunda dice si es la misma mientras se escribe
   Quien envía el formulario compara por su cuenta: si este archivo no llega, la contraseña distinta igual no pasa. */
var CLV = (function(){
  'use strict';
  var OJO = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
  function T(x){ try{ return typeof trad === 'function' ? trad(x) : x; }catch(e){ return x; } }
  function el(x){ return typeof x === 'string' ? document.getElementById(x) : x; }
  function css(){
    if(document.getElementById('clv-css')) return; var s = document.createElement('style'); s.id = 'clv-css';
    s.textContent = '.clv{display:grid;grid-template-columns:minmax(0,1fr)}.clv>input{grid-area:1/1;margin:0!important;padding-right:98px!important;width:100%}.clv>input::-ms-reveal,.clv>input::-ms-clear{display:none}.clv>button{grid-area:1/1;justify-self:end;align-self:center;display:inline-flex;align-items:center;gap:5px;font:inherit;font-size:13px;font-weight:600;line-height:1;color:inherit;background:transparent;border:0;border-radius:9px;padding:0 10px;margin:0 4px 0 0;min-height:40px;width:auto;min-width:0;cursor:pointer;box-shadow:none}.clv>button:hover{background:rgba(120,140,152,.18)}.clv>button:focus-visible{outline:2px solid #1B5FA8;outline-offset:-2px}.clv-m{font-size:13.5px;font-weight:600;line-height:1.35;margin:4px 0 6px;min-height:19px}.clv-m.mal{color:var(--mal,#B42318)}.clv-m.ok{color:var(--ok,#17693F)}';
    document.head.appendChild(s);
  }
  function ojo(x){
    var i = el(x); if(!i || !i.parentNode) return null; if(i._clv) return i._clv; css();
    var cs = window.getComputedStyle(i), w = document.createElement('span'), b = document.createElement('button'); w.className = 'clv'; w.style.marginTop = cs.marginTop; w.style.marginBottom = cs.marginBottom;
    i.parentNode.insertBefore(w, i); w.appendChild(i); b.type = 'button'; w.appendChild(b);
    var pinta = function(){ var v = i.type === 'text'; b.innerHTML = OJO + (v ? '<path d="M4 20 20 4"/>' : '') + '</svg><span>' + T(v ? 'Ocultar' : 'Ver') + '</span>'; b.setAttribute('aria-label', T(v ? 'Ocultar contraseña' : 'Ver contraseña')); b.title = T(v ? 'Ocultar contraseña' : 'Ver contraseña'); b.setAttribute('aria-pressed', v ? 'true' : 'false'); };
    var pon = function(v){ i.type = v ? 'text' : 'password'; if(v){ i.setAttribute('autocapitalize', 'off'); i.setAttribute('spellcheck', 'false'); i.setAttribute('autocorrect', 'off'); } pinta(); };
    b.onclick = function(){ var p = i.selectionStart, q = i.selectionEnd; pon(i.type !== 'text'); try{ i.focus(); i.setSelectionRange(p, q); }catch(e){} };
    /* al enviar vuelve a taparse: que no quede escrita en la pantalla */
    if(i.form) i.form.addEventListener('submit', function(){ if(i.type === 'text') pon(false); });
    pinta(); return (i._clv = { caja:w, tapar:function(){ pon(false); }, pinta:pinta });
  }
  function par(x, y){
    var a = el(x), b = el(y); if(!a || !b) return; ojo(a); ojo(b); if(b._par){ b._par(); return; }
    /* su renglón siempre está: si apareciera al salir de la casilla, el botón de abajo se movería justo cuando lo tocan y no se enviaría */
    var m = document.createElement('p'); m.className = 'clv-m'; m.id = b.id + '-m'; m.setAttribute('role', 'status'); b._clv.caja.parentNode.insertBefore(m, b._clv.caja.nextSibling); b.setAttribute('aria-describedby', m.id); b._clv.caja.style.marginBottom = '0';
    var ver = function(fin){
      var p = a.value, q = b.value, t = '', c = '';
      if(q){ if(q === p){ t = 'Es la misma contraseña'; c = 'ok'; } else if(fin === true || p.indexOf(q) !== 0){ t = 'No es la misma contraseña'; c = 'mal'; } }
      m.className = 'clv-m ' + c; m.textContent = t ? (c === 'ok' ? '✓ ' : '✕ ') + T(t) : ''; b.setAttribute('aria-invalid', c === 'mal' ? 'true' : 'false');
    };
    a.addEventListener('input', function(){ ver(); }); b.addEventListener('input', function(){ ver(); }); b.addEventListener('blur', function(){ ver(true); }); b._par = ver;
  }
  return { ojo:ojo, par:par, tapar:function(){ Array.prototype.forEach.call(arguments, function(x){ var i = el(x); if(i && i._clv) i._clv.tapar(); }); } };
})();
