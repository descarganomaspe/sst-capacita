/* portal/cap-prog.js · LAS CAPACITACIONES DEL PROGRAMA (28/12/2026) · la web
   Marcelo: «una vez realizada la inspección se coloca ejecutado en el programa, tanto en el de OBRASST o el propio de la empresa. Misma metodología para el programa de
   capacitaciones y las capacitaciones que se darán… flujo limpio, ordenado, que no falle».
   · el paso «Cómo se da» del programa: con qué tema (de OBRASST, propio o solo asistencia), con qué hoja de asistencia y a cuántos les tiene que llegar;
   · «Las del programa», arriba de «Programar capacitación»: las que tocan este mes, cuántos ya la recibieron, quiénes faltan y las tres formas de darla;
   · lo ejecutado lo cuenta el servidor (sst_prog_cap): asistencia tomada con OBRASST, evaluaciones aprobadas y lo registrado con nombres. La hoja en papel, sin nombres, suma por cuántos la firmaron. */
var CPP = { obra:'', mes:'', p:null, id:null, av:null, gente:null, propios:[], fmt:null, caja:null, n:0 };
function _cppCss(){
  if($('cpp-css')) return; var s = document.createElement('style'); s.id = 'cpp-css';
  s.textContent = '.ges-bts{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.ipw-mes{min-width:130px;text-align:center;text-transform:capitalize}.cpp-l{list-style:none;margin:0;padding:0}.cpp-l>li{display:grid;grid-template-columns:minmax(180px,1fr) minmax(210px,1.15fr) 356px;gap:10px 18px;align-items:center;padding:14px 0;border-top:1px solid var(--raya)}.cpp-l>li:first-child{border-top:0}.cpp-l li>div>b{display:block}.cpp-l small{color:var(--gris);display:block}.cpp-l.cpp-p>li{grid-template-columns:minmax(170px,.9fr) minmax(220px,1.2fr) minmax(210px,1fr);align-items:start}.cpp-l .campo{margin:0}.cpp-v{display:flex;gap:10px;align-items:center;margin:0 0 4px}.cpp-v i{flex:1;height:6px;border-radius:9px;background:var(--raya);overflow:hidden}.cpp-v u{display:block;height:100%;background:var(--ok);border-radius:9px}.cpp-b{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}.cpp-l details summary{cursor:pointer;color:var(--azul);font-size:13px}.cpp-l details ul{margin:6px 0 0;padding:0 0 0 16px;font-size:13px;columns:2 190px}.cpp-hj{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:end;margin:0 0 6px}.cpp-hj .campo{margin:0;flex:1 1 260px;max-width:440px}' +
    '@media(max-width:860px){.cpp-l>li,.cpp-l.cpp-p>li{grid-template-columns:minmax(0,1fr)}.cpp-b{justify-content:flex-start}}';
  document.head.appendChild(s);
}
/* todo lo que hace falta: el programa, lo ejecutado, los temas y a quién le toca */
function cppTraer(fresco, anio){
  var o = (YO.obra || {}).id, y = String(anio || CPP.mes || hoyISO()).slice(0, 4);
  return Promise.all([progTraer(fresco), sbRpc('sst_prog_cap', { p:{ emp:o, anio:+y } }).then(function(j){ return (j && j.ok && j.items) || null; }, function(){ return null; }), cargarCatalogo().catch(function(){ return null; }),
    CPP.obra === o && CPP.gente && CPP.gy === y && Date.now() - CPP.gt < 3e5 ? CPP.gente : matProgMios().then(function(D){ return matProgCalc({ hoy:D.hoy, anio:y, prog:[], gente:D.gente, cons:[] }).filas; }, function(){ return []; }),
    typeof _pcPropios === 'function' ? _pcPropios().catch(function(){ return []; }) : [], estadoLeerP('formatos').catch(function(){ return null; })]).then(function(r){
    if(CPP.obra === o && CPP.gy !== y) CPP.firma = '';
    var f = progDe(r[0], 'cap', y); CPP.obra = o; CPP.p = f ? f.d : null; CPP.id = f ? f.id : null; CPP.av = r[1]; CPP.gente = r[3] || []; CPP.gy = y; CPP.gt = Date.now(); CPP.propios = r[4] || []; CPP.fmt = (r[5] && r[5].valor && typeof r[5].valor === 'object') ? r[5].valor : {}; return CPP; });
}
function cppFrente(x){ return String(x || '').split(' · ')[0].trim(); }
/* a quiénes les toca una fila (su «Dirigido a») */
function cppToca(it){ var q = dirigidoLee(it.a), al = it.al || {}; return (CPP.gente || []).filter(function(x){ return dirigidoToca(q, x) && (!al.f || nrm(cppFrente(x.ubicacion)) === nrm(al.f)); }); }
/* ── el tema de OBRASST que le corresponde a un nombre: el que se llama igual; si no, el que trae todas sus palabras ── */
var _CPP_NO = /^(de|del|la|las|los|el|en|y|a|al|para|con|por|un|una|sobre|su|sus|uso|manejo|capacitacion|curso|taller|entrenamiento|charla|tema|basico|basica|general|seguridad|trabajo|trabajos|correcto|correcta|adecuado|adecuada|cuidado|segura|seguro|importancia|prevencion|riesgo|riesgos)$/;
function _cppR(w){ return w.length > 5 ? w.replace(/(ciones|cion|es|s|a|o|as|os)$/, '') : w.replace(/s$/, ''); }
function cppTemaNombre(id){ if(!id || id === 'no') return ''; var p = (CPP.propios || []).filter(function(x){ return x.id === id; })[0]; return p ? p.titulo : (CAT_IX.tema[id] ? temaNombreP(id) : ''); }
function cppVisibles(){ var s = sectorObraP(), l = (typeof CATALOGO !== 'undefined' && CATALOGO.temas) || []; return l.filter(function(t){ return t[3] === '*' || t[3] === s; }); }
function cppAdivina(n){
  var k = (' ' + nrm(n) + ' ').replace(/ epps? /g, ' equipos de proteccion personal ').trim(), W = k.split(' ').filter(function(w){ return w.length > 2 && !_CPP_NO.test(w); }).map(_cppR), mejor = null, n50 = 0, P = (CPP.propios || []).filter(function(x){ return nrm(x.titulo) === k; })[0]; if(P) return P.id; if(!k) return '';
  cppVisibles().forEach(function(t){ var a = nrm(t[1]), b = nrm(temaNombreP(t[0])), v = 0; if(b === k) v = 100; else if(a === k) v = 90; else if(W.length && W.every(function(w){ return (' ' + b).indexOf(' ' + w) > -1; })) v = 50 - Math.min(40, b.split(' ').length - W.length) + (b.indexOf(k) === 0 ? 5 : 0); if(!v) return; if(v < 80) n50++; if(!mejor || v > mejor.v) mejor = { v:v, id:t[0] }; });
  /* si varios temas tienen esas palabras y ninguno se llama así, no se adivina: lo elige la persona */
  return mejor && (mejor.v >= 80 || n50 === 1) ? mejor.id : '';
}
/* con qué se da: { id, sug (lo propuso OBRASST), n } · id '' = todavía nada · 'no' = solo asistencia */
function cppTemaDe(it){ var al = it.al || {}; if(al.d) return { id:al.d, n:al.d === 'no' ? 'Solo asistencia' : (cppTemaNombre(al.d) || 'Tema quitado') }; var g = cppAdivina(it.n); return { id:g, sug:!!g, n:cppTemaNombre(g) }; }
/* todos los temas, agrupados por familia: para «Otro…» */
function cppOpciones(){
  var G = {}, o = []; cppVisibles().forEach(function(t){ var f = (CATALOGO.familias && (CATALOGO.familias.filter ? (CATALOGO.familias.filter(function(x){ return x[0] === t[4]; })[0] || [])[1] : CATALOGO.familias[t[4]])) || (t[4] ? t[4].charAt(0).toUpperCase() + t[4].slice(1) : 'Otros'); if(!G[f]){ G[f] = []; o.push(f); } G[f].push(t); });
  return o.sort(function(a, b){ return String(a).localeCompare(String(b), 'es'); }).map(function(f){ return '<optgroup label="' + esc(f) + '">' + G[f].map(function(t){ return '<option value="t:' + esc(t[0]) + '">' + esc(temaNombreP(t[0])) + '</option>'; }).join('') + '</optgroup>'; }).join('');
}

/* ══ EL PASO «CÓMO SE DA» ══ */
function cppPaso(c){
  if(!c || !PGF) return; _cppCss(); var yo = PGF;
  return cppTraer(false, yo.anio).then(function(){ if(c.isConnected && PGF === yo) cppPasoPinta(c); }, function(){ if(c.isConnected) c.innerHTML = '<div class="vacio">No se pudo cargar. Revisa tu conexión.</div>'; });
}
function cppPasoPinta(c){
  var L = PGF.d.items.filter(function(x){ return !x.ref && gesTxt(x.n); }); if(!L.length){ c.innerHTML = '<div class="vacio"><b>Primero pon tus capacitaciones</b>En el paso «Actividades»: escríbelas, elígelas de la lista o sube tu programa.</div>'; return; }
  c.innerHTML = '<div class="aviso" style="margin:0 0 14px"><b>Así se da cada capacitación.</b> Cuando la reciben todos los de «Dirigido a», sale sola como ejecutada en el programa, en tu formato o en el nuestro.</div>' + cppHojaHTML() +
    '<ul class="cpp-l cpp-p">' + L.map(function(x, i){
      var T = cppTemaDe(x), al = x.al || {}, D = cppToca({ a:x.a, al:{} }), G = {}, fr = [], pro = /^P-/.test(T.id); D.forEach(function(p){ var f = cppFrente(p.ubicacion), k = nrm(f); if(!k) return; if(!G[k]){ G[k] = { f:f, n:0 }; fr.push(G[k]); } G[k].n++; }); if(al.f && !G[nrm(al.f)]) fr.push({ f:al.f, n:0 });
      var falta = D.length ? '' : dirigidoFalta(dirigidoLee(x.a), CPP.gente || []), v = al.u ? 'u' : (al.f ? 'f:' + al.f : (al.p ? 'p' + al.p : ''));
      return '<li><div><b>' + esc(x.n) + '</b><small>' + esc([gesTxt(x.a) || 'Todo el personal', x.h ? x.h + ' h' : '', x.resp].filter(Boolean).join(' · ')) + '</small></div>' +
        '<div class="campo"><label for="cp-t' + i + '">Se da con ' + (pro ? '<span class="pill ok">Tu tema</span>' : (T.id && T.id !== 'no' ? '<span class="pill gris">OBRASST</span>' : '')) + '</label><select id="cp-t' + i + '" data-ct="' + i + '">' +
          '<optgroup label="Tema de OBRASST, con su evaluación">' + (T.id && T.id !== 'no' && !pro ? '<option value="t:' + esc(T.id) + '" selected>' + esc(T.n) + '</option>' : '') + '<option value="otro">' + (T.id ? 'Otro tema…' : 'Elegir el tema…') + '</option></optgroup>' +
          '<optgroup label="Tu tema, con tus preguntas">' + (CPP.propios || []).map(function(p){ return '<option value="t:' + esc(p.id) + '"' + (T.id === p.id ? ' selected' : '') + '>' + esc(p.titulo) + '</option>'; }).join('') + '<option value="nuevo">＋ Crear uno con mis preguntas…</option></optgroup>' +
          '<option value="no"' + (!T.id || T.id === 'no' ? ' selected' : '') + '>Con mi propio material: solo asistencia</option></select>' + (T.sug ? '<small>Lo elegimos por el nombre: cámbialo si no es.</small>' : '') + '</div>' +
        '<div class="campo"><label for="cp-c' + i + '">Sale ejecutada</label><select id="cp-c' + i + '" data-cc="' + i + '"><option value="">Cuando la reciban todos' + (D.length ? ' (' + D.length + ')' : '') + '</option><option value="p90"' + (v === 'p90' ? ' selected' : '') + '>Cuando la reciban 9 de cada 10' + (D.length ? ' (' + Math.ceil(D.length * .9) + ')' : '') + '</option>' + (al.p && al.p !== 90 ? '<option value="p' + al.p + '" selected>Cuando la reciba el ' + al.p + ' %</option>' : '') +
          (fr.length > 1 || al.f ? fr.map(function(g){ return '<option value="f:' + esc(g.f) + '"' + (nrm(al.f || '') === nrm(g.f) ? ' selected' : '') + '>Cuando la reciban los de ' + esc(g.f) + ' (' + g.n + ')</option>'; }).join('') : '') + '<option value="u"' + (al.u ? ' selected' : '') + '>Con darla una vez</option></select>' + (falta ? '<small>' + esc(falta) + ' Mientras tanto se cumple con darla una vez.</small>' : (!D.length ? '<small>Todavía no hay personal cargado: se cumple con darla una vez.</small>' : '')) + '</div></li>'; }).join('') + '</ul>';
  c.onchange = function(ev){
    var s = ev.target, i = s.getAttribute('data-cc'); if(i != null){ var it = L[+i], a = progAl(it.al || {}); delete a.f; delete a.u; delete a.p; if(s.value === 'u') a.u = 1; else if(/^p\d+$/.test(s.value)) a.p = +s.value.slice(1); else if(s.value.indexOf('f:') === 0) a.f = s.value.slice(2); it.al = a; _pgfCambio(); return; }
    if(s.id === 'cpp-hoja'){ cppHojaCambia(s, c); return; }
    i = s.getAttribute('data-ct'); if(i == null) return; var x = L[+i], v = s.value, b = progAl(x.al || {});
    if(v === 'otro'){ var id = s.id; s.outerHTML = '<select id="' + id + '" data-ct="' + i + '"><option value="">Elige el tema…</option>' + cppOpciones() + '</select>'; try{ $(id).focus(); $(id).showPicker && $(id).showPicker(); }catch(_f){} return; }
    if(v === 'nuevo'){ var va = function(){ var y0 = PGF.anio; if(typeof mpwAbrir !== 'function') return toast('Se crea en «Programar capacitación».'); cerrarHoja(); mpwAbrir({ titulo:gesTxt(x.n), volver:function(id, tit){ progAbrir('cap', y0, { paso:'fmt', tema:id ? { id:x.id, d:id, t:[tit] } : null }); } }); }; if(PGF.sucio) _pgfGuardar(true).then(function(ok){ if(ok) va(); else cppPasoPinta(c); }); else va(); return; }
    if(!v) return; delete b.d; delete b.t; if(v === 'no') b.d = 'no'; else { b.d = v.slice(2); b.t = cppNombres(b.d); } x.al = b; _pgfCambio(); cppPasoPinta(c);
  };
}
/* cómo puede llamarse ese tema en una evaluación: con y sin su variante */
function cppNombres(id){ var t = CAT_IX.tema[id], n = cppTemaNombre(id); return t ? (t[2] ? [t[1] + ' · ' + t[2]] : [t[1]]) : (n ? [n] : []); }

/* ══ LA HOJA DE ASISTENCIA: la de OBRASST o la de la empresa, igualita ══ una para todas las capacitaciones (sst_estado «formatos», asis) */
function cppHojaHTML(){
  var A = (CPP.fmt || {}).asis, mia = !!(A && A.url && A.on !== false);
  return '<div class="cpp-hj"><div class="campo"><label for="cpp-hoja">La hoja de asistencia sale en ' + (mia ? '<span class="pill ok">Tu formato</span>' : '<span class="pill gris">OBRASST</span>') + '</label><select id="cpp-hoja"><option value="ob"' + (mia ? '' : ' selected') + '>Registro de asistencia de OBRASST, con tu logo y tu código</option>' +
    (A && A.url ? '<option value="mia"' + (mia ? ' selected' : '') + '>El de tu empresa: ' + esc(A.n || 'tu hoja') + '</option>' : '') + '<option value="sube">⬆ ' + (A && A.url ? 'Cambiar el de tu empresa' : 'Subir el de tu empresa') + ' (PDF o foto)…</option></select></div>' + (mia ? '<button type="button" class="bt sec chico" onclick="cppHojaVer()">👁 Ver cómo sale</button>' : '') + '</div>';
}
function cppHojaPon(fn){ return estadoLeerP('formatos').then(function(r){ var v = (r && r.valor && typeof r.valor === 'object') ? r.valor : { items:{} }; if(!v.items) v.items = {}; fn(v); return estadoEscribirP('formatos', v).then(function(){ CPP.fmt = v; return v; }); }); }
function cppHojaCambia(s, c){
  if(s.value === 'sube'){ var vu = function(){ var y0 = PGF && PGF.anio; cerrarHoja(); cppHojaSubir(function(){ if(y0) progAbrir('cap', y0, { paso:'fmt' }); }); }; if(PGF && PGF.sucio) _pgfGuardar(true).then(function(ok){ if(ok) vu(); else cppPasoPinta(c); }); else vu(); return; }
  s.disabled = true; cppHojaPon(function(v){ if(v.asis){ v.asis.on = s.value === 'mia'; v.asis.t = Date.now(); } }).then(function(){ toast(s.value === 'mia' ? 'Listo: la asistencia sale en tu hoja.' : 'Listo: la asistencia sale en la hoja de OBRASST.'); if(c.isConnected) cppPasoPinta(c); }, function(){ s.disabled = false; toast('No se pudo guardar. Revisa tu conexión.'); });
}

/* ══ LAS DEL PROGRAMA, ESTE MES ══ */
function cppItems(){ return ((CPP.p || {}).items || []).filter(function(x){ return x && !x.ref && gesTxt(x.n); }); }
function cppCel(it, m){ var v = CPP.av && CPP.av[it.id] && CPP.av[it.id][m]; return { v:v || null, ok:+it.m[m] === 2 || !!(v && v.ok) }; }
function cppProgramadas(caja, callado){
  _cppCss(); CPP.caja = caja; if(!CPP.mes || CPP.mes.length < 7) CPP.mes = MES; var n = ++CPP.n;
  return cppTraer(true).then(function(){ if(n !== CPP.n || !caja.isConnected) return; var fi = JSON.stringify([CPP.mes, CPP.p, CPP.av, (CPP.gente || []).length]); if(callado && fi === CPP.firma) return; CPP.firma = fi; cppPinta(); }, function(){ if(caja.isConnected) caja.innerHTML = ''; });
}
function cppPinta(){
  var c = CPP.caja, ym = CPP.mes, m = +ym.slice(5, 7) - 1, T = cppItems(), es = ym === MES, L = T.filter(function(x){ return +x.m[m] >= 1; }).map(function(x){ return Object.assign({ x:x, m:m }, cppCel(x, m)); }), ok = L.filter(function(o){ return o.ok; }).length;
  var h = '<div class="tarj"><div class="tarj-cab"><div><h2>Las de tu programa</h2><p class="sub">Lo ejecutado sale solo en el programa cuando la reciben todos a los que va dirigida.</p></div><span class="ges-bts"><button type="button" class="bt sec chico" data-cpm="-1" aria-label="Mes anterior">‹</button><b class="ipw-mes">' + esc(DC_MESES[m] + ' ' + ym.slice(0, 4)) + '</b><button type="button" class="bt sec chico" data-cpm="1" aria-label="Mes siguiente">›</button></span></div><div class="tarj-cuerpo">';
  if(!T.length) h += '<div class="vacio"><b>Todavía no hay programa de capacitación ' + esc(ym.slice(0, 4)) + '</b>Dice qué se capacita cada mes y a quiénes. Sube el tuyo en Excel, Word o PDF, o ármalo eligiendo de una lista.<div class="acciones" style="justify-content:center;margin-top:12px"><button type="button" class="bt" id="cpp-subep">⬆ Subir el mío</button><button type="button" class="bt sec" id="cpp-arma">Armarlo aquí</button></div></div>';
  else if(!L.length) h += '<div class="vacio"><b>Nada programado para este mes</b>El programa tiene ' + T.length + (T.length === 1 ? ' capacitación' : ' capacitaciones') + ' en otros meses.</div>';
  else h += '<p style="margin:0 0 4px"><b style="font-size:16px">' + (ok === L.length ? '¡Mes cumplido!' : (es ? (L.length === 1 ? 'Este mes toca ' : 'Este mes tocan ') : (L.length === 1 ? 'Tocaba ' : 'Tocaban ')) + L.length + (L.length === 1 ? ' capacitación' : ' capacitaciones')) + '</b> · ' + ok + ' de ' + L.length + (ok === 1 ? ' ejecutada' : ' ejecutadas') + '</p><ul class="cpp-l">' + L.map(function(o, i){ return cppFila(o, i, ym); }).join('') + '</ul>';
  /* lo que quedó de los dos meses anteriores: se completa y cuenta para su mes */
  var an = []; if(es) T.forEach(function(x){ if(+x.m[m] >= 1) return; for(var j = m - 1; j >= 0 && j >= m - 2; j--) if(+x.m[j] >= 1){ var q = cppCel(x, j); if(!q.ok && !cppCel(x, m).ok) an.push(Object.assign({ x:x, m:j }, q)); break; } });
  CPP.filas = L.concat(an); if(an.length) h += '<h3 class="ipw-tt">Quedaron pendientes</h3><ul class="cpp-l">' + an.map(function(o, i){ return cppFila(o, L.length + i, ym.slice(0, 5) + ('0' + (o.m + 1)).slice(-2)); }).join('') + '</ul>';
  if(T.length) h += '<div class="ges-bts" style="margin-top:14px"><button type="button" class="bt sec chico" id="cpp-prog">✎ Cambiar el programa</button><button type="button" class="bt sec chico" id="cpp-fmts">🎓 Cómo se da cada una</button></div>';
  c.innerHTML = h + '</div></div>'; var on = function(id, f){ if($(id)) $(id).onclick = f; }, y = ym.slice(0, 4), cada = function(s, f){ Array.prototype.forEach.call(c.querySelectorAll('[' + s + ']'), function(b){ b.onclick = function(){ f(b.getAttribute(s), b); }; }); };
  cada('data-cpm', function(d){ var x = new Date(+y, m + (+d), 1), v = CPP.mes; CPP.mes = x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2); if(CPP.mes.slice(0, 4) === v.slice(0, 4)) cppPinta(); else cppProgramadas(c); });
  cada('data-cpr', function(i){ cppRegistrar(CPP.filas[+i]); }); cada('data-cpa', function(i){ cppALaApp(CPP.filas[+i]); }); cada('data-cpq', function(i){ cppAsistencia(CPP.filas[+i]); });
  on('cpp-subep', function(){ psuIr('psuAbrir', 'cap', y, null, { al:function(){ cppProgramadas(CPP.caja); } }); }); on('cpp-arma', function(){ progAbrir('cap', y); }); on('cpp-prog', function(){ progAbrir('cap', y); }); on('cpp-fmts', function(){ progAbrir('cap', y, { paso:'fmt' }); });
}
function cppFila(o, i, ym){
  var x = o.x, v = o.v, T = cppTemaDe(x), paso = ym < MES, fal = (v && v.fal) || [], R = (v && v.r) || [], cl = { asis:'Asistencia', eval:'Evaluación', papel:'Hoja firmada' };
  var est = v && v.t && !(x.al || {}).u ? '<div class="cpp-v"><span class="pill ' + (o.ok ? 'ok' : (v.h ? 'ojo' : (paso ? 'mal' : 'gris'))) + '">' + (o.ok ? 'Ejecutada' : 'Van ' + v.h + ' de ' + v.t) + '</span><i><u style="width:' + Math.round(100 * v.h / v.t) + '%"></u></i></div>' + (o.ok && v.h < v.t && !fal.length ? '' : '') : '<span class="pill ' + (o.ok ? 'ok' : (paso ? 'mal' : 'gris')) + '">' + (o.ok ? 'Ejecutada' : (paso ? 'No se dio' : 'Falta')) + '</span>' + (o.ok && !v ? ' <small style="display:inline">marcada en el programa</small>' : '');
  if(fal.length && v.h) est += '<details><summary>' + (fal.length === 1 ? 'Falta 1' : 'Faltan ' + (v.t - v.h)) + ': ' + esc(fal.slice(0, 2).map(function(p){ return p.n; }).join(' · ')) + (v.t - v.h > 2 ? '…' : '') + '</summary><ul>' + fal.map(function(p){ return '<li>' + esc(p.n) + '</li>'; }).join('') + (v.t - v.h > fal.length ? '<li>y ' + (v.t - v.h - fal.length) + ' más</li>' : '') + '</ul></details>';
  if(R.length) est += '<small>' + R.slice(0, 3).map(function(r){ return (r.u && /^https?:/.test(r.u) ? '<a href="' + esc(r.u) + '" target="_blank" rel="noopener">' + cl[r.k] + '</a>' : cl[r.k]) + ' ' + esc(fechaCorta(r.f)) + (r.n ? ' · ' + r.n + (r.n === 1 ? ' persona' : ' personas') : ''); }).join('<br>') + (R.length > 3 ? '<br>y ' + (R.length - 3) + ' más' : '') + '</small>';
  return '<li><div><b>' + esc(x.n) + '</b><small>' + esc([paso && ym !== CPP.mes ? 'Tocaba en ' + String(DC_MESES[o.m]).toLowerCase() : '', gesTxt(x.a) || 'Todo el personal', x.h ? x.h + ' h' : '', x.resp].filter(Boolean).join(' · ')) + '</small></div><div>' + est + '</div><div class="cpp-b">' +
    (o.ok || ym > MES ? '' : (T.id !== 'no' ? '<button type="button" class="bt chico" data-cpa="' + i + '" title="Rinden su evaluación en su celular o con un QR">📱 Que la rindan</button>' : '') + '<button type="button" class="bt ' + (T.id !== 'no' ? 'sec ' : '') + 'chico" data-cpq="' + i + '" title="En persona, tomando asistencia con la app">📷 Tomar asistencia</button><button type="button" class="bt sec chico" data-cpr="' + i + '" title="Ya se dio: con sus nombres o su hoja firmada">✍ Ya se dio</button>') + '</div></li>';
}
function cppYm(o){ return String(CPP.mes).slice(0, 5) + ('0' + (o.m + 1)).slice(-2); }
/* ya se dio: el registro de siempre, con su tema puesto y para su mes */
function cppRegistrar(o){ var ym = cppYm(o), hoy = hoyISO(); gesIr('capForm', null, { tipo:/induc/.test(nrm(o.x.n)) ? 'induccion' : 'capacitacion', tema:o.x.n, min:Math.round((parseFloat(String(o.x.h).replace(',', '.')) || 1) * 60), dicta:'', fecha:ym === hoy.slice(0, 7) ? hoy : '', prog:o.x.id, pm:ym }); }
/* que la rindan en su celular (o con el QR): solo a los que faltan */
function cppALaApp(o){
  var T = cppTemaDe(o.x), D = cppToca(o.x), F = {}, fal = (o.v && o.v.fal) || [], van = o.v ? o.v.h : 0, para; fal.forEach(function(p){ F[String(p.d || '').replace(/\D/g, '') || nrm(p.n)] = 1; });
  if(van && fal.length) para = { k:'trab', v:D.filter(function(p){ return F[String(p.doc || '').replace(/\D/g, '') || nrm(p.nombre)]; }).map(function(p){ return p.id; }) };
  else para = !D.length || D.length === (CPP.gente || []).length ? { k:'todos' } : { k:'trab', v:D.map(function(p){ return p.id; }) };
  abrirProgramar({ tema:T.id && T.id !== 'no' ? T.id : '', para:para, pg:o.x.id, pm:cppYm(o) === hoyISO().slice(0, 7) ? '' : cppYm(o), titulo:'Programar «' + o.x.n + '»', sub:(van ? 'Les falta a ' + (o.v.t - van) + ': ' : 'Dirigida a ' + (gesTxt(o.x.a) || 'todo el personal') + '. ') + 'Elige el día. Al aprobarla se cuenta sola en el programa.' });
}
/* en persona: la app, en esa capacitación */
function cppAsistencia(o){ if(YO.demo) return toast('Ejemplo: aquí se abre la app en esa capacitación, para tomar asistencia.'); var a = $('bt-app'); window.open((a ? a.href : '../').split('#')[0] + '?ir=cap:' + encodeURIComponent(o.x.id) + ':' + YO.obra.id, '_blank', 'noopener'); }
/* ── subir la hoja de asistencia de la empresa y revisarla ── */
function cppAsis(){ return typeof casRevisar === 'function' ? Promise.resolve(true) : cargarCalcoP().then(function(){ return _cargarJS('calco-asis.js?v=' + (CALCASIS_VER || '0'), function(){ return typeof casRevisar === 'function'; }); }); }
function cppHojaSubir(listo){
  abrirHoja('La hoja de asistencia de tu empresa', 'Se queda tal cual: OBRASST solo escribe los nombres, los datos y las firmas en su lugar', '<label class="psu-drop" id="cph-z" style="display:flex;align-items:center;gap:14px;border:2px dashed var(--raya2);border-radius:14px;padding:22px;cursor:pointer"><i aria-hidden="true" style="font-size:26px;font-style:normal">📥</i><div style="flex:1"><b style="display:block">Suelta aquí tu hoja en blanco</b><span class="tenue">En PDF. También una foto derecha o un escaneo.</span></div><span class="bt chico">Elegir archivo</span><input type="file" id="cph-f" accept="application/pdf,image/*,.pdf,.doc,.docx,.xls,.xlsx" style="position:absolute;opacity:0;width:1px;height:1px"></label><div id="cph-c" style="margin-top:14px"></div><div class="msg" id="cph-m" role="status"></div>', '', { ancha:true, clase:'pg-h', sinFoco:true });
  var z = $('cph-z'), f = $('cph-f'), va = function(a){ if(a) cppHojaLee(a, listo); }; f.onchange = function(){ va(f.files && f.files[0]); }; ['dragenter', 'dragover'].forEach(function(k){ z.addEventListener(k, function(e){ e.preventDefault(); z.style.borderColor = 'var(--azul)'; }); }); z.addEventListener('dragleave', function(){ z.style.borderColor = ''; }); z.addEventListener('drop', function(e){ e.preventDefault(); z.style.borderColor = ''; va(e.dataTransfer && e.dataTransfer.files[0]); });
}
function cppHojaLee(a, listo){
  var m = $('cph-m'); m.className = 'msg gris'; m.textContent = 'Leyendo tu hoja…';
  cppAsis().then(function(){ return casLeer(a); }).then(function(ab){ if(!$('cph-c')) return; m.textContent = ''; $('cph-z').style.display = 'none';
    return casRevisar($('cph-c'), { bytes:ab }, function(as){ var b = $('cph-c').querySelector('[data-a=ok]'); if(b){ b.disabled = true; b.textContent = 'Guardando…'; }
      var nom = String(a.name || 'Asistencia').replace(/\.[a-z0-9]{2,5}$/i, '').slice(0, 90); subirArchivoP('formatos', new File([ab], nom.replace(/[^A-Za-z0-9 _.-]/g, '_') + '.pdf', { type:'application/pdf' })).then(function(u){ return cppHojaPon(function(v){ v.asis = { url:u, as:as, n:nom, on:true, t:Date.now() }; }); }).then(function(){ cerrarHoja(); toast('Listo: desde ahora la asistencia sale en tu hoja, en la app y aquí.'); if(listo) listo(); }, function(){ if(b){ b.disabled = false; b.textContent = 'Está igual: usar esta hoja'; } toast('No se pudo guardar. Revisa tu conexión.'); }); },
      function(){ $('cph-c').innerHTML = ''; $('cph-z').style.display = 'flex'; $('cph-f').value = ''; }); }).catch(function(e){ if(!$('cph-m')) return; m.className = 'msg mal'; m.textContent = (typeof CAS_NO === 'object' && CAS_NO[e]) || 'No se pudo abrir ese archivo. Guárdalo como PDF e inténtalo otra vez.'; });
}
function cppHojaVer(){ var A = (CPP.fmt || {}).asis; if(!A || !A.url) return; toast('Llenándola con un ejemplo…'); cppAsis().then(function(){ return calcoBytes(A.url); }).then(function(b){ return casPdf(b, A.as, casEjemplo()); }).then(function(b){ var u = URL.createObjectURL(new Blob([b], { type:'application/pdf' })); window.open(u, '_blank'); }, function(){ toast('No se pudo abrir. Revisa tu conexión.'); }); }
