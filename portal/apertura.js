/* OBRASST · portal/apertura.js · 30/12/2026 · HOY EN LA OBRA, POR FRENTE
   Marcelo: «la obra puede tener diversos frentes… de qué frente son las subcontratas que hacen actividades, y pueden haber subcontratas que hagan en dos
   frentes con distinto staff»; «tener mapeado cuántas actividades de alto riesgo se tiene». Se mira por frente, por empresa o por alto riesgo, y el mes
   entero con su Excel y la hoja de cada una. Servidor: sql/2026-12-30-7-apertura.sql. El bloque común es el mismo de la app (index.html). */
/* >>> APERTURA-COMUN (30/12/2026) <<< lo mismo en la app y en la web: qué pide cada trabajo de alto riesgo, qué ya está hecho y la hoja en PDF */
var APE_R=[
  { k:'altura', q:'¿Hay trabajo en altura?', ic:'🧗', n:'Altura', p:'¿Con qué suben?', con:['Andamio', 'Escalera', 'Plataforma elevadora', 'Borde o losa', 'Techo o estructura'], re:/altura|andami|escalera|techo|losa|encofr|fachada|cielo ?raso|tarraj|columna|viga|estructura met/ },
  { k:'caliente', q:'¿Hay trabajo en caliente?', ic:'🔥', n:'En caliente', p:'¿Qué harán?', con:['Soldadura', 'Esmerilado o corte', 'Oxicorte'], re:/sold[ae]|esmeril|amolad|oxicorte|en caliente|corte de (fierro|metal|acero)/ },
  { k:'izaje', q:'¿Hay trabajo de izaje?', ic:'🏗️', n:'Izaje', p:'¿Con qué izan?', con:['Grúa torre', 'Grúa móvil', 'Camión grúa', 'Tecle o winche', 'Manual'], re:/izaje|izar|gr[uú]a|winche|tecle/ },
  { k:'excavacion', q:'¿Hay trabajo de excavación?', ic:'⛏️', n:'Excavación', p:'¿Cómo es?', con:['Zanja', 'Pozo o calicata', 'Con maquinaria', '1.50 m o más'], re:/excava|zanja|calicata|movimiento de tierra/ },
  { k:'electrico', q:'¿Hay trabajo eléctrico?', ic:'⚡', n:'Eléctrico', p:'¿Cómo trabajan?', con:['Sin energía, con bloqueo', 'Con energía', 'Tableros'], re:/el[eé]ctric|tablero|cablead|energiz|luminaria/ },
  { k:'confinado', q:'¿Hay trabajo en espacio confinado?', ic:'🕳️', n:'Espacio confinado', p:'¿Dónde entran?', con:['Cisterna o tanque', 'Pozo o buzón', 'Ducto o túnel'], re:/confinad|cisterna|tanque|buz[oó]n|ducto/ },
  { k:'equipo', q:'¿Hay trabajo con maquinaria pesada?', ic:'🚜', n:'Maquinaria pesada', p:'¿Cuál?', con:['Excavadora', 'Retroexcavadora', 'Cargador frontal', 'Volquete', 'Rodillo compactador', 'Montacargas'], re:/excavadora|retroexc|cargador|volquete|rodillo|montacarga|maquinaria/ }];
var APE_EQ={ 'Andamio':['Andamio'], 'Escalera':['Escalera'], 'Plataforma elevadora':['Plataforma elevadora', 'Plataforma tijera'], 'Soldadura':['Soldadora'], 'Esmerilado o corte':['Amoladora', 'Esmeril', 'Tronzadora'], 'Oxicorte':['Equipo de oxicorte'], 'Grúa torre':['Grúa torre'], 'Grúa móvil':['Grúa móvil', 'Grúa sobre orugas'],
  'Camión grúa':['Camión grúa'], 'Excavadora':['Excavadora'], 'Retroexcavadora':['Retroexcavadora'], 'Cargador frontal':['Cargador frontal', 'Minicargador'], 'Volquete':['Volquete'], 'Rodillo compactador':['Rodillo compactador'], 'Montacargas':['Montacargas'] };
function apeR(k){ for(var i=0;i<APE_R.length;i++) if(APE_R[i].k===k) return APE_R[i]; return { k:k, ic:'⚠️', n:k, con:[] }; }
/* lo que esos trabajos necesitan antes de empezar, y cómo va: ok, falta, ojo (hay algo por mirar) o papel (en esta obra se lleva en papel) */
function apeControles(a){
  var c=(a && a.ctl)||{}, na=c.na||[], pap=function(k){ return na.indexOf(k)>-1; }, L=[], E=[], R=(a && a.riesgos)||[]; if(!a || c.error) return L;
  L.push(pap('asistencia') ? { k:'asis', e:'papel', n:'Asistencia de la charla', d:'' } : (c.asis>1 && c.asis<a.total ? { k:'asis', e:'ojo', n:'Asistencia de la charla', d:'Firmaron '+c.asis+' de '+a.total } : { k:'asis', e:c.asis ? 'ok' : 'falta', n:'Asistencia de la charla', d:'' }));
  L.push(pap('ats') ? { k:'ats', e:'papel', n:'ATS', d:'' } : { k:'ats', e:c.ats ? 'ok' : (c.ats_otro ? 'ojo' : 'falta'), n:'ATS', d:!c.ats && c.ats_otro ? 'Hay un ATS de hoy que no dice este frente' : '' });
  R.forEach(function(r){ if(r.k!=='equipo' && r.k!=='quimico') L.push({ k:'ptr', r:r.k, e:pap('petar') ? 'papel' : ((c.ptr||{})[r.k] ? 'ok' : 'falta'), n:'Permiso de trabajo', d:apeR(r.k).n });
    if(r.k==='altura') E.push(['Arnés']); (r.con||[]).forEach(function(x){ if(APE_EQ[x]) E.push(APE_EQ[x]); }); });
  if(E.length){ var f=E.filter(function(g){ return !g.some(function(t){ return (c.chk||{})[t]; }); }).map(function(g){ return g[0]; }); L.push({ k:'chk', e:pap('equipos_qr') ? 'papel' : (f.length ? 'falta' : 'ok'), n:'Check list de equipos', d:(f.length ? f : E.map(function(g){ return g[0]; })).filter(function(x, i, A){ return A.indexOf(x)===i; }).join(', '), t:f[0]||'' }); }
  return L;
}
function apeFaltan(a){ return apeControles(a).filter(function(x){ return x.e==='falta' || x.e==='ojo'; }); }
/* la hoja: una por frente y por día, con la foto de la reunión */
function apePdf(a, ctx){
  var doc=new jspdf.jsPDF({ unit:'pt', format:'a4' }), W=595, M=42, y=46, an=W-2*M, s=ctx.sello||[], T=function(t){ return String(t==null ? '' : t).replace(/[^\u0000-\u00FF]/g, ''); };
  var salto=function(n){ if(y+n>800){ doc.addPage(); y=46; } };
  doc.setDrawColor(200, 208, 214); doc.setLineWidth(.7); doc.rect(M, y, an, 50); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(11, 42, 58); doc.text('APERTURA DE LABORES', M+12, y+22); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(90, 100, 110); doc.text(T(ctx.obra||''), M+12, y+38);
  doc.text([T(s[0] ? 'Código: '+s[0] : ''), T(s[0] && s[1] ? 'Versión: '+s[1] : '')].filter(Boolean), W-M-12, y+20, { align:'right' }); y+=50;
  var fila=function(P){ var w=an/P.length, h=28; P.forEach(function(p, i){ doc.rect(M+i*w, y, w, h); doc.setFontSize(7.5); doc.setTextColor(110, 120, 130); doc.setFont('helvetica', 'normal'); doc.text(T(p[0]), M+i*w+8, y+10); doc.setFontSize(10); doc.setTextColor(25, 32, 38); doc.setFont('helvetica', 'bold'); doc.text(doc.splitTextToSize(T(p[1]||'-'), w-16)[0], M+i*w+8, y+22); }); y+=h; };
  fila([['Frente de obra', a.frente], ['Empresa', ctx.empresa]]); fila([['Fecha', String(a.fecha||'').split('-').reverse().join('/')], ['Hora de inicio', String(a.hora||'').slice(0, 5)+' h'], ['Trabajadores', String(a.total||0)]].concat(a.cierre ? [['Hora de cierre', a.cierre.h+' h']] : []));
  fila([['Responsable de producción', (a.resp_prod||{}).nombre], ['Responsable de SST', (a.resp_sst||{}).nombre]]); fila([['Tema de la charla', (a.charlas||[]).length>1 ? a.charlas.map(function(x){ return x.t; }).join(' · ') : a.tema]]);
  var bloque=function(t, L){ salto(34); y+=20; doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(11, 42, 58); doc.text(T(t), M, y); y+=5; doc.line(M, y, W-M, y); y+=4; doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(35, 42, 48); L.forEach(function(l){ var Q=doc.splitTextToSize(T(l), an-10); salto(Q.length*13); y+=12; doc.text(Q, M+6, y); y+=(Q.length-1)*12; }); };
  bloque('Actividades del día', (a.actividades||[]).map(function(x, i){ return (i<9 ? '0' : '')+(i+1)+'. '+x.nombre; }));
  bloque('Trabajos de alto riesgo', (a.riesgos||[]).length ? a.riesgos.map(function(r){ return '- '+apeR(r.k).n+((r.con||[]).length ? ': '+r.con.join(', ') : '')+(r.n ? ' ('+r.n+(r.n===1 ? ' persona' : ' personas')+')' : ''); }) : ['Ninguno declarado para hoy.']);
  bloque('Personal por puesto', [(a.puestos||[]).map(function(p){ return p.puesto+' ('+p.n+')'; }).join('   ·   ')]);
  if(a.nota) bloque('Nota', [a.nota]); if(a.cierre && (a.cierre.otros||[]).length) bloque('Salida', [(a.total-a.cierre.otros.reduce(function(s, x){ return s+(+x.n||0); }, 0))+' a las '+a.cierre.h+' h'].concat(a.cierre.otros.map(function(x){ return x.n+' a las '+x.h+' h'; }))); if(a.cierre && a.cierre.nota) bloque('Novedad al cierre', [a.cierre.nota]);
  var f=(ctx.fotos||{})[a.foto]; if(f && f.du){ var w=Math.min(an, 340), h=w*(f.h||3)/(f.w||4); if(h>250){ h=250; w=h*(f.w||4)/(f.h||3); } salto(h+36); y+=20; doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(11, 42, 58); doc.text('Reunión de inicio de jornada', M, y); y+=8; doc.addImage(f.du, 'JPEG', M, y, w, h); y+=h+6; }
  salto(20); y+=14; doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120, 128, 136); doc.text(T('Enviada por '+(a.por_nombre||'-')), M, y);
  return doc;
}
/* el día de toda la obra, mirado por frente, por empresa y por alto riesgo */
function apeK(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function apeMapa(r){
  var A=[], S=(r && r.subs)||[], P=((r && r.propia)||{}).frentes||[], F=[], X={}, M={ esperan:[], noab:[], libres:[], emp:0, de:S.length+(P.length ? 1 : 0), gente:0, faltan:0 };
  P.forEach(function(a){ A.push({ e:r.propia.nombre||'', propia:true, a:a }); });
  S.forEach(function(s){ var L=s.frentes||[], v=s.apertura;
    /* la que llegó desde una app sin actualizar: sin frentes propios, sale con lo que dijo */
    if(!L.length && v && !v.sin_trabajo){ var R={}; (v.actividades||[]).forEach(function(x){ (x.riesgo||[]).forEach(function(k){ R[k]=1; }); }); L=[{ frente:((v.actividades||[]).filter(function(x){ return x.frente; })[0]||{}).frente||'Sin frente', hora:String(v.hora_inicio||'').slice(0, 5), actividades:v.actividades||[], riesgos:Object.keys(R).map(function(k){ return { k:k }; }), puestos:v.puestos||[], total:v.total||0, resp_sst:v.resp_sst||{}, resp_prod:v.resp_prod||{}, foto:v.foto_reunion||'', tema:'', fecha:v.fecha, por_nombre:v.por_nombre, ctl:{ error:true } }]; }
    L.forEach(function(a){ A.push({ e:s.nombre||'', ruc:s.ruc, a:a }); }); (s.esperan||[]).forEach(function(q){ if(L.length) M.esperan.push({ e:s.nombre||'', frente:q.frente, resp:q.resp||{} }); });
    if(!L.length) M.noab.push({ e:s.nombre||'', hora:s.hora, tarde:!!s.atrasada, libre:!!(v && v.sin_trabajo), toca:s.trabaja_hoy!==false }); });
  var E={}; A.forEach(function(x){ var k=apeK(x.a.frente); if(!X[k]){ X[k]={ n:x.a.frente, L:[], g:0, r:{} }; F.push(X[k]); } X[k].L.push(x); X[k].g+=+x.a.total||0; (x.a.riesgos||[]).forEach(function(q){ X[k].r[q.k]=1; }); E[x.e]=1; M.gente+=+x.a.total||0; x.f=x.a.cierre ? [] : apeFaltan(x.a); M.faltan+=x.f.length; });
  M.emp=Object.keys(E).length; M.A=A; M.F=F.sort(function(a, b){ return a.n.localeCompare(b.n, 'es', { numeric:true }); }); M.dentro=A.filter(function(x){ return !x.a.cierre; }).length;
  M.libres=((r && r.frentes)||[]).filter(function(n){ return !X[apeK(n)]; });
  M.R=APE_R.map(function(q){ return { k:q.k, L:A.filter(function(x){ return (x.a.riesgos||[]).some(function(z){ return z.k===q.k; }); }) }; }).filter(function(q){ return q.L.length; }); M.alto=M.R.reduce(function(n, q){ return n+q.L.length; }, 0);
  return M;
}
/* pedirle por WhatsApp a su responsable lo que falta antes de empezar */
function apePedir(x){ var c=String((x.a.resp_sst||{}).cel||'').replace(/\D/g, ''); if(c.length===9) c='51'+c; if(c.length<10 || !x.f.length) return ''; return 'https://wa.me/'+c+'?text='+encodeURIComponent('Buen día. En '+x.a.frente+' falta, antes de empezar: '+x.f.map(function(f){ return f.n+(f.d && f.k!=='ats' ? ': '+f.d : ''); }).join('; ')+'. ¿Lo completan, por favor?'); }
/* <<< APERTURA-COMUN-FIN >>> */
var APW = { r:null, v:'fre', fecha:'', mes:'', l:null, q:'', sello:{} };
function apwCss(){
  if($('apw-css')) return; var s=document.createElement('style'); s.id='apw-css';
  s.textContent='.apw-cab{display:flex;gap:10px 14px;align-items:center;flex-wrap:wrap;margin:0 0 14px}.apw-cab .seg{margin:0}.apw-cab label{margin:0;display:flex;gap:8px;align-items:center}.apw-cab input{width:auto;margin:0}.apw-cab .der{margin-left:auto;display:flex;gap:8px}.apw-n{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:0 0 14px}.apw-n div{background:var(--panel);border:1px solid var(--raya);border-radius:12px;padding:11px 14px}.apw-n b{display:block;font-size:23px;line-height:1.2;font-variant-numeric:tabular-nums}.apw-n small{color:var(--gris)}.apw-n .mal b{color:var(--mal)}' +
    '.apw-g{border:1px solid var(--raya);border-radius:12px;background:var(--panel);margin:0 0 14px;overflow:hidden}.apw-g>header{display:flex;gap:6px 14px;align-items:baseline;flex-wrap:wrap;padding:12px 16px;background:var(--fondo);border-bottom:1px solid var(--raya)}.apw-g>header b{font-size:16px}.apw-g>header small{color:var(--gris)}.apw-f{display:grid;grid-template-columns:96px minmax(190px,1.2fr) minmax(200px,1.5fr) minmax(210px,1.3fr);gap:16px;padding:14px 16px;border-top:1px solid var(--raya)}.apw-f:first-of-type{border-top:0}.apw-f img{width:96px;height:72px;object-fit:cover;border-radius:8px;display:block}.apw-f ul{margin:0;padding-left:17px}.apw-f li{margin:0 0 2px}.apw-f p{margin:4px 0 0}.apw-f .pill{margin:4px 4px 0 0;white-space:normal}.apw-k{display:flex;gap:7px;align-items:baseline;font-size:13.5px;margin:0 0 3px}.apw-k.falta,.apw-k.ojo{font-weight:600}.apw-k.ok,.apw-k.papel{color:var(--gris)}.apw-av{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;padding:9px 14px;border:1px solid var(--raya);border-radius:10px;background:var(--panel);margin:0 0 8px}' +
    '@media(max-width:900px){.apw-f{grid-template-columns:96px 1fr}.apw-f>:nth-child(n+3){grid-column:1/-1}.apw-cab .der{margin-left:0}}';
  document.head.appendChild(s);
}
var APW_E={ ok:'✅', falta:'⏳', ojo:'👀', papel:'📄' };
function apwPers(n){ return n+(n===1 ? ' persona' : ' personas'); }
function apwTel(p, t){ return p && p.nombre ? '<p>'+t+' '+esc(p.nombre)+(p.cel ? ' · <a href="tel:'+esc(p.cel)+'">'+esc(p.cel)+'</a>' : '')+'</p>' : ''; }
function apwPintar(caja){
  apwCss(); if(APW.v==='mes') return apwMes(caja);
  cargando(caja);
  sbRpc('sst_apertura_hoy', { p_emp:YO.obra.id, p_fecha:APW.fecha||hoyISO() }).then(function(r){
    if(!caja.isConnected) return;
    if(!r || !r.ok){ caja.innerHTML='<div class="aviso">'+((r && r.motivo)==='sin_central' ? '<b>Hoy en la obra</b> muestra cada frente con su apertura de labores: quiénes están, qué hacen y qué alto riesgo hay. Se abre desde la app: en el inicio sale «Abre tu día».' : 'No se pudo abrir. Revisa tu conexión e inténtalo otra vez.')+'</div>'; return; }
    APW.r=r; apwHoy(caja);
  }, function(){ fallo(caja); });
}
function apwCab(){
  return '<div class="apw-cab"><div class="seg" role="group" aria-label="Cómo verlo">'+[['fre', 'Por frente'], ['emp', 'Por empresa'], ['rie', 'Alto riesgo'], ['mes', 'El mes']].map(function(t){ return '<button type="button" data-apv="'+t[0]+'"'+(APW.v===t[0] ? ' class="on"' : '')+'>'+t[1]+'</button>'; }).join('')+'</div>' +
    (APW.v==='mes' ? '<label>Mes <input type="month" id="apw-mes" value="'+esc(APW.mes||MES)+'" max="'+esc(MES)+'"></label>' : '<label>Día <input type="date" id="apw-f" value="'+esc((APW.r||{}).fecha||hoyISO())+'" max="'+esc(hoyISO())+'"></label>') +
    '<span class="der">'+(APW.v==='mes' ? '<button type="button" class="bt sec chico" id="apw-xls">Bajar el Excel</button>' : '<button type="button" class="bt sec chico" id="apw-act">Actualizar</button>')+'</span></div>';
}
function apwLiga(caja){
  [].forEach.call(caja.querySelectorAll('[data-apv]'), function(b){ b.onclick=function(){ var m=APW.v==='mes', v=b.getAttribute('data-apv'); APW.v=v; if(v==='mes' || m || !APW.r) apwPintar(caja); else apwHoy(caja); }; });
  [].forEach.call(caja.querySelectorAll('[data-pdf]'), function(b){ b.onclick=function(){ apwPdf(APW.L[+b.getAttribute('data-pdf')], b); }; });
  var f=$('apw-f'), a=$('apw-act'), m=$('apw-mes'); if(f) f.onchange=function(){ APW.fecha=f.value; apwPintar(caja); }; if(a) a.onclick=function(){ apwPintar(caja); }; if(m) m.onchange=function(){ APW.mes=m.value; apwPintar(caja); };
}
/* «17:00 · 4 a las 20:00»: los que se quedaron salen aparte */
function apwCierre(a){ var c=a.cierre||{}; return (c.h||'')+((c.otros||[]).length ? ' · '+c.otros.map(function(o){ return o.n+' a las '+o.h; }).join(' · ') : ''); }
function apwTemas(a){ return (a.charlas||[]).length>1 ? a.charlas.map(function(q){ return q.t; }).join(' · ') : (a.tema||''); }
function apwFila(x, t, k){
  var a=x.a, i=APW.L.push({ a:a, e:x.e })-1, C=apeControles(a).filter(function(c){ return !k || c.k!=='ptr' || c.r===k; }), w=x.propia ? '' : apePedir(x);
  return '<div class="apw-f"><div>'+(a.foto ? '<a href="'+esc(a.foto)+'" target="_blank" rel="noopener" title="Ver la foto de la reunión"><img src="'+esc(a.foto)+'" alt="Reunión de inicio de jornada" loading="lazy"></a>' : '')+'</div>' +
    '<div><b>'+esc(t)+'</b><p>'+apwPers(+a.total||0)+' · desde las '+esc(a.hora||'')+'</p><p class="tenue">'+(a.puestos||[]).map(function(p){ return esc(p.puesto)+' ('+(+p.n||0)+')'; }).join(', ')+'</p>'+apwTel(a.resp_prod, 'Producción:')+apwTel(a.resp_sst, 'Seguridad:')+'</div>' +
    '<div><ul>'+(a.actividades||[]).map(function(q){ return '<li>'+esc(q.nombre)+'</li>'; }).join('')+'</ul>'+((a.riesgos||[]).length ? a.riesgos.map(function(q){ return '<span class="pill ojo">'+apeR(q.k).ic+' '+esc(apeR(q.k).n)+((q.con||[]).length ? ': '+esc(q.con.join(', ')) : '')+'</span>'; }).join('') : '<p class="tenue">Sin alto riesgo declarado</p>')+(a.tema ? '<p class="tenue">Charla: '+esc(apwTemas(a))+'</p>' : '')+(a.nota ? '<p class="tenue">'+esc(a.nota)+'</p>' : '')+'</div>' +
    '<div>'+(a.cierre ? '<p style="margin:0">🏁 Cerrado a las '+esc(apwCierre(a))+(a.cierre.nota ? '<br><span class="tenue">'+esc(a.cierre.nota)+'</span>' : '')+'</p>' : (a.ext ? '<p style="margin:0 0 6px">🌙 <b>Horario extendido: '+(+a.ext.n||0)+' hasta las '+esc(a.ext.h||'')+'</b>'+(a.ext.nota ? '<br><span class="tenue">'+esc(a.ext.nota)+'</span>' : '')+'</p>' : '')+C.map(function(c){ return '<div class="apw-k '+c.e+'"><span aria-hidden="true">'+APW_E[c.e]+'</span><span>'+esc(c.n)+(c.d && (c.e!=='ok' || c.k==='ptr') ? ': '+esc(c.d) : '')+(c.e==='papel' ? ' (en papel)' : '')+'</span></div>'; }).join('')) +
      '<p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">'+(w && !a.cierre ? '<a class="bt sec chico" href="'+esc(w)+'" target="_blank" rel="noopener">Pedir lo que falta</a>' : '')+'<button type="button" class="bt sec chico" data-pdf="'+i+'">PDF</button></p></div></div>';
}
function apwHoy(caja){
  var r=APW.r, M=apeMapa(r), v=APW.v, h=apwCab(); APW.L=[];
  var g=function(t, s, c){ return '<section class="apw-g"><header><b>'+t+'</b><small>'+s+'</small></header>'+c+'</section>'; };
  h+='<div class="apw-n">'+[[M.emp+(M.de>M.emp ? ' de '+M.de : ''), 'empresas trabajando'], [M.F.length, 'frentes activos'], [M.gente, 'personas'], [M.alto, 'trabajos de alto riesgo'], [M.faltan, 'por completar antes de empezar', M.faltan ? 'mal' : '']].map(function(x){ return '<div'+(x[2] ? ' class="'+x[2]+'"' : '')+'><b>'+x[0]+'</b><small>'+x[1]+'</small></div>'; }).join('')+'</div>';
  h+=M.noab.filter(function(x){ return x.tarde; }).map(function(x){ return '<div class="apw-av">🔴 <b>'+esc(x.e)+'</b> <span>no abrió su día. Su hora era '+esc(x.hora)+'.</span></div>'; }).join('')+M.esperan.map(function(x){ return '<div class="apw-av">📍 <b>'+esc(x.e)+'</b> <span>no abrió en <b>'+esc(x.frente)+'</b>, donde trabajó hace poco.</span>'+(x.resp.nombre ? ' <span class="tenue">'+esc(x.resp.nombre)+(x.resp.cel ? ' · <a href="tel:'+esc(x.resp.cel)+'">'+esc(x.resp.cel)+'</a>' : '')+'</span>' : '')+'</div>'; }).join('');
  if(!M.A.length) h+='<div class="aviso">'+((r.subs||[]).length || !r.central ? 'Nadie abrió su día'+(r.hoy ? ' todavía' : '')+'.' : 'Todavía no tienes subcontratas en esta obra. Invítalas en <a href="#cad" onclick="navegar(\'cad\');return false">Empresas de la obra</a>.')+'</div>';
  else if(v==='emp'){ var E={}, O=[]; M.A.forEach(function(x){ if(!E[x.e]){ E[x.e]=[]; O.push(x.e); } E[x.e].push(x); }); h+=O.map(function(n){ var L=E[n]; return g(esc(n), L.length+(L.length===1 ? ' frente' : ' frentes')+' · '+apwPers(L.reduce(function(s, x){ return s+(+x.a.total||0); }, 0)), L.map(function(x){ return apwFila(x, x.a.frente); }).join('')); }).join(''); }
  else if(v==='rie') h+=M.R.length ? M.R.map(function(q){ var m=q.L.filter(function(x){ return x.f.some(function(f){ return f.k==='ptr' && f.r===q.k; }); }).length; return g(apeR(q.k).ic+' '+esc(apeR(q.k).n), q.L.length+(q.L.length===1 ? ' lugar' : ' lugares')+(m ? ' · '+m+' sin su permiso' : ''), q.L.map(function(x){ return apwFila(x, x.a.frente+' · '+x.e, q.k); }).join('')); }).join('') : '<div class="aviso">Nadie declaró trabajos de alto riesgo ese día.</div>';
  else h+=M.F.map(function(f){ return g(esc(f.n), f.L.length+(f.L.length===1 ? ' empresa' : ' empresas')+' · '+apwPers(f.g)+(Object.keys(f.r).length ? ' · '+Object.keys(f.r).map(function(k){ return apeR(k).ic+' '+esc(apeR(k).n); }).join(' ') : ''), f.L.map(function(x){ return apwFila(x, x.e); }).join('')); }).join('')+(M.libres.length ? '<p class="tenue">Sin nadie abierto: '+esc(M.libres.join(', '))+'</p>' : '');
  var N=M.noab.filter(function(x){ return !x.tarde; }); if(N.length) h+='<p class="tenue">'+(r.hoy ? 'Todavía no abren: ' : 'No abrieron: ')+N.map(function(x){ return esc(x.e)+(x.libre || !x.toca ? ' (no trabaja ese día)' : ' ('+esc(x.hora)+')'); }).join(', ')+'</p>';
  caja.innerHTML=h; apwLiga(caja);
}
/* la hoja de una apertura, con el código que la empresa le puso en la app */
function apwSello(){
  var id=YO.obra.id; if(APW.sello[id]) return Promise.resolve(APW.sello[id]);
  return sbGet('sst_estado?empresa=eq.'+encodeURIComponent(id)+'&clave=eq.formatos&select=valor').then(function(q){ var it=(((q && q[0] && q[0].valor)||{}).items||{}).apertura||{}; return (APW.sello[id]=it.cod ? [it.cod, it.rev||'00'] : ['', '']); }, function(){ return ['', '']; });
}
function apwPdf(x, b){
  if(!x) return; if(b) b.disabled=true;
  Promise.all([cargarEvPDF(), cargarEqBase(), apwSello()]).then(function(q){ return IQB.cargarFotos([x.a.foto], 1000).then(function(fo){
    bajarBlob(apePdf(x.a, { obra:nombreObraP()||'', empresa:x.e, sello:q[2], fotos:fo }).output('blob'), 'Apertura '+x.a.fecha+' '+(x.a.frente+' '+x.e).replace(/[^\wáéíóúñÁÉÍÓÚÑ -]+/g, ' ').replace(/\s+/g, ' ').trim()+'.pdf'); if(b) b.disabled=false; }); })
    .catch(function(){ if(b) b.disabled=false; toast('No se pudo armar el PDF. Revisa tu conexión e inténtalo otra vez.'); });
}
/* el mes: una fila por frente y día */
function apwMes(caja){
  var mes=APW.mes||MES; cargando(caja);
  sbRpc('sst_apertura_mes', { p:{ emp:YO.obra.id, mes:mes } }).then(function(r){
    if(!caja.isConnected || APW.v!=='mes') return; if(!r || !r.ok){ fallo(caja); return; } var L=APW.l=r.l||[]; APW.L=L.map(function(a){ return { a:a, e:a.empresa||'' }; });
    var D={}, F={}, A=0, hh=0; L.forEach(function(a){ D[a.fecha]=1; F[apeK(a.frente)]=1; A+=(a.riesgos||[]).length; hh+=+a.total||0; });
    caja.innerHTML=apwCab()+(L.length ? '<div class="apw-n">'+[[L.length, 'aperturas'], [Object.keys(D).length, Object.keys(D).length===1 ? 'día' : 'días'], [Object.keys(F).length, 'frentes'], [A, 'trabajos de alto riesgo']].map(function(x){ return '<div><b>'+x[0]+'</b><small>'+x[1]+'</small></div>'; }).join('')+'</div>' +
      '<div class="tabla-caja"><table><thead><tr><th>Fecha</th><th>Frente</th><th>Empresa</th><th>Horario</th><th>Personas</th><th>Alto riesgo</th><th>Charla</th><th></th></tr></thead><tbody>'+L.map(function(a, i){ return '<tr><td>'+esc(String(a.fecha).split('-').reverse().join('/'))+'</td><td>'+esc(a.frente)+'</td><td>'+esc(a.empresa||'')+'</td><td>'+esc(a.hora)+(a.cierre ? ' a '+esc(a.cierre.h) : '')+'</td><td>'+(+a.total||0)+'</td><td>'+((a.riesgos||[]).map(function(q){ return esc(apeR(q.k).n); }).join(', ')||'—')+'</td><td>'+esc(a.tema||'')+'</td><td><button type="button" class="bt sec chico" data-pdf="'+i+'">PDF</button></td></tr>'; }).join('')+'</tbody></table></div>' : '<div class="aviso">Ese mes no hay aperturas.</div>');
    apwLiga(caja); var b=$('apw-xls'); if(b){ b.disabled=!L.length; b.onclick=function(){ apwExcel(L, mes, b); }; }
  }, function(){ fallo(caja); });
}
function apwExcel(L, mes, b){
  b.disabled=true; Promise.all([cargarEvPDF(), cargarEqBase()]).then(function(){
    var X=RCAP.xlsx, C=X.C, E=new X.Estilos(), h=new X.Hoja('Aperturas'), sT=E.xf({ b:true, sz:14, c:C.petroleo }), sC=E.xf({ b:true, sz:9, c:C.blanco, f:C.petroleo, h:'left', borde:true }), sX=E.xf({ sz:9, c:C.tinta, borde:true, wrap:true }), sN=E.xf({ sz:9, c:C.tinta, h:'center', borde:true });
    var co=['Fecha', 'Frente', 'Empresa', 'Inicio', 'Cierre', 'Personas', 'Personal por puesto', 'Actividades', 'Alto riesgo', 'Tema de la charla', 'Producción', 'Seguridad', 'Novedad']; h.activa=true; h.pie='Apertura de labores'; h.unir(0, 1, 7, 1, 'Apertura de labores · '+mes+' · '+(nombreObraP()||''), sT); h.altos[1]=22;
    co.forEach(function(c, i){ h.celda(i, 3, c, sC); }); [11, 20, 26, 8, 16, 9, 34, 40, 30, 30, 24, 24, 26].forEach(function(w, i){ h.anchos[i]=w; });
    L.slice().reverse().forEach(function(a, n){ [String(a.fecha).split('-').reverse().join('/'), a.frente, a.empresa||'', a.hora, a.cierre ? apwCierre(a) : '', +a.total||0, (a.puestos||[]).map(function(p){ return p.puesto+' ('+p.n+')'; }).join(', '), (a.actividades||[]).map(function(q){ return q.nombre; }).join(', '), (a.riesgos||[]).map(function(q){ return apeR(q.k).n+((q.con||[]).length ? ': '+q.con.join(', ') : ''); }).join('; ')||'Ninguno', apwTemas(a), (a.resp_prod||{}).nombre||'', (a.resp_sst||{}).nombre||'', (a.cierre||{}).nota||a.nota||''].forEach(function(v, i){ h.celda(i, 4+n, v, i>2 && i<6 ? sN : sX); }); });
    h.congelar={ c:0, r:3 }; h.filtro='A3:M'+(3+L.length); bajarBlob(X.libro([h], E, 'Apertura de labores'), ('Apertura de labores - '+(nombreObraP()||'obra')+' - '+mes).replace(/[^\wáéíóúñÁÉÍÓÚÑ -]+/g, ' ').replace(/\s+/g, ' ').trim()+'.xlsx'); b.disabled=false;
  }).catch(function(){ b.disabled=false; toast('No se pudo armar el Excel. Revisa tu conexión e inténtalo otra vez.'); });
}
