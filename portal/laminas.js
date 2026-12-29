/* portal/laminas.js · las láminas de los temas de OBRASST (portada, foto señalada, norma, punto por punto). Lo arma herr/laminas.py desde la app: no editar a mano */
var LAMINAS = (function(){
var OP = {}, LS = { cfg:'c' }, S = {}, SECTORES = [{ id:'' }];
function leer(){ return { cap:OP.quien || '' }; }
function escA(x){ return esc(x); }
function empleador(){ return { razon:OP.empresa || '' }; }
function sectorActivo(){ return OP.sector || ''; }
function sectorDe(){ return { nombre:OP.sectorN || 'Todos los sectores' }; }
function nombreTema(id){ return OP.nombre || TEMAS[id].tema; }
function preguntasDe(id){ return TEMAS[id].preguntas || []; }
var PRES_ABREV=['art','arts','num','inc','ss','ej','sr','sra','ing','aprox','max','min',
                'pag','fig','etc','no','nº','n°','dr','av','ley','ds','rm','ntp'];
var PRES_TIPO={concepto:'Concepto', criterio:'Criterio', reaccion:'Qué se hace', calculo:'Cálculo',
  una:'Una correcta', varias:'Varias correctas', vf:'Verdadero o falso', orden:'Ordenar los pasos', relacion:'Relacionar', escribir:'Escribir la respuesta'};
var CAP_PUNTOS = {"SST-AL-01":[{"x":60,"y":26,"r":7,"lx":19,"ly":14,"t":"El anclaje va por encima del hombro"},{"x":60,"y":72,"r":7,"lx":19,"ly":86,"t":"Plataforma completa, no una tabla suelta"}],"SST-AL-02":[{"x":33,"y":38,"r":7,"lx":18,"ly":76,"t":"Plataforma completa, baranda y rodapié"}],"SST-AL-03":[{"x":47,"y":30,"r":7,"lx":20,"ly":74,"t":"Dentro de la canastilla y anclado a ella"}],"SST-AL-04":[{"x":40,"y":13,"r":6,"lx":25,"ly":72,"t":"La escalera se amarra arriba"}],"SST-AL-05":[{"x":20,"y":62,"r":8,"lx":62,"ly":26,"t":"Abertura tapada o con baranda"}],"SST-AL-06":[{"x":53,"y":48,"r":8,"lx":19,"ly":20,"t":"Anclado antes de encender el arco"}],"SST-AL-07":[{"x":66,"y":50,"r":8,"lx":20,"ly":22,"t":"El rescate se planea antes de subir"}],"SST-HID-05":[{"x":62,"y":64,"r":8,"lx":19,"ly":26,"t":"Baranda perimetral y pasarela"}],"SST-MIN-05":[{"x":44,"y":51,"r":6,"lx":19,"ly":22,"t":"Anclado y fuera de la línea de caída"}],"SST-IZ-01":[{"x":55,"y":47,"r":9,"lx":18,"ly":20,"t":"Eslingas y aparejos con certificado vigente"},{"x":35,"y":82,"r":8,"lx":16,"ly":50,"t":"Zona acordonada: nadie debajo de la carga"}],"SST-IZ-02":[{"x":70,"y":48,"r":7,"lx":38,"ly":20,"t":"La carga no pasa por encima de la gente"}],"SST-IZ-03":[{"x":52,"y":52,"r":8,"lx":19,"ly":20,"t":"Nadie camina debajo de la carga"}],"SST-IZ-04":[{"x":25,"y":60,"r":7,"lx":66,"ly":24,"t":"Terreno compactado y planchas de reparto"}],"SST-IZ-05":[{"x":33,"y":52,"r":8,"lx":19,"ly":20,"t":"Pasillos demarcados y vigía en la maniobra"}],"SST-IZ-06":[{"x":40,"y":57,"r":9,"lx":19,"ly":22,"t":"Aparejo sin tarjeta vigente no se usa"}],"SST-TC-01":[{"x":57,"y":62,"r":7,"lx":85,"ly":38,"t":"Extintor al lado del trabajo"},{"x":33,"y":80,"r":8,"lx":17,"ly":34,"t":"Manta ignífuga bajo la chispa"}],"SST-TC-02":[{"x":19,"y":52,"r":7,"lx":58,"ly":20,"t":"Botellas paradas y aseguradas con cadena"}],"SST-TC-03":[{"x":56,"y":50,"r":8,"lx":19,"ly":22,"t":"Careta facial, no solo lentes"}],"SST-TC-04":[{"x":40,"y":60,"r":8,"lx":76,"ly":26,"t":"Manta ignífuga y vigía de fuego"}],"SST-EX-01":[{"x":74,"y":62,"r":8,"lx":42,"ly":88,"t":"Extintor señalizado y sin nada delante"},{"x":66,"y":45,"r":7,"lx":24,"ly":20,"t":"Se revisa y se anota en su tarjeta"}],"SST-EX-02":[{"x":47,"y":47,"r":7,"lx":76,"ly":26,"t":"CO2 para tableros: no deja residuo"}],"SST-EX-03":[{"x":45,"y":66,"r":8,"lx":19,"ly":26,"t":"Se ataca la base del fuego, no la llama"}],"SST-PA-01":[{"x":73,"y":78,"r":7,"lx":82,"ly":32,"t":"Botiquín completo y a la mano"},{"x":40,"y":73,"r":8,"lx":18,"ly":26,"t":"Primero la escena segura, después la víctima"}],"SST-PA-02":[{"x":48,"y":60,"r":8,"lx":19,"ly":22,"t":"Guantes puestos y presión directa"}],"SST-PA-03":[{"x":52,"y":60,"r":8,"lx":19,"ly":22,"t":"La cabeza no se mueve sin collarín"}],"SST-PA-04":[{"x":57,"y":45,"r":7,"lx":19,"ly":22,"t":"Ducha y lavaojos siempre despejados"}],"SST-CON-31":[{"x":92,"y":41,"r":7,"lx":52,"ly":12,"t":"La señal verde marca la ruta de salida"},{"x":42,"y":57,"r":9,"lx":16,"ly":88,"t":"En fila y por la escalera, sin correr"}],"SST-MIN-31":[{"x":11,"y":21,"r":8,"lx":46,"ly":10,"t":"La vía de escape está señalizada"},{"x":84,"y":47,"r":9,"lx":45,"ly":86,"t":"Refugio minero con aire, agua y comunicación"}],"SST-IND-31":[{"x":94,"y":24,"r":6,"lx":50,"ly":9,"t":"Salida de emergencia señalizada"},{"x":46,"y":79,"r":9,"lx":16,"ly":92,"t":"El pasillo demarcado se mantiene libre"}],"SST-CON-02":[{"x":52,"y":40,"r":7,"lx":19,"ly":16,"t":"Casco con barbiquejo, puesto todo el turno"},{"x":30,"y":58,"r":8,"lx":78,"ly":24,"t":"Chaleco reflectivo: te ven antes de tocarte"}],"SST-HID-02":[{"x":50,"y":50,"r":8,"lx":19,"ly":20,"t":"Ropa ignífuga y detector de gases"}],"SST-IND-02":[{"x":57,"y":52,"r":8,"lx":19,"ly":20,"t":"En la línea el EPP no se saca ni un minuto"}],"SST-MIN-02":[{"x":57,"y":53,"r":8,"lx":19,"ly":20,"t":"Casco con lámpara y respirador"}],"SST-CON-03":[{"x":43,"y":42,"r":7,"lx":16,"ly":80,"t":"Bloqueo y tarjeta en el interruptor"},{"x":73,"y":32,"r":8,"lx":84,"ly":80,"t":"Careta facial y guantes dieléctricos"}],"SST-HID-03":[{"x":48,"y":46,"r":7,"lx":70,"ly":22,"t":"Equipo Ex: la tapa va con todos los pernos"}],"SST-IND-03":[{"x":57,"y":52,"r":7,"lx":19,"ly":22,"t":"Bloqueo y tarjeta antes de abrir"}],"SST-MIN-03":[{"x":68,"y":48,"r":8,"lx":19,"ly":22,"t":"Traje para arco eléctrico"}],"SST-CON-07":[{"x":42,"y":18,"r":8,"lx":15,"ly":52,"t":"Trípode de rescate montado antes de entrar"},{"x":78,"y":50,"r":8,"lx":62,"ly":88,"t":"El vigía se queda afuera, nunca entra"}],"SST-HID-07":[{"x":38,"y":25,"r":8,"lx":74,"ly":80,"t":"Trípode montado antes de entrar"}],"SST-IND-07":[{"x":73,"y":55,"r":8,"lx":22,"ly":82,"t":"El vigía no entra ni se va"}],"SST-MIN-07":[{"x":57,"y":72,"r":8,"lx":22,"ly":26,"t":"Reja sobre la tolva, siempre puesta"}],"SST-PC-01":[{"x":72,"y":63,"r":7,"lx":80,"ly":24,"t":"La baranda protege a todos, no a uno"},{"x":40,"y":80,"r":8,"lx":21,"ly":40,"t":"Paso peatonal delimitado con conos"}],"SST-IP-01":[{"x":52,"y":54,"r":9,"lx":18,"ly":18,"t":"El ATS se llena en el frente y con la cuadrilla"}],"SST-CON-13":[{"x":46,"y":55,"r":8,"lx":19,"ly":20,"t":"El ATS lo firma quien va a trabajar"}],"SST-HID-13":[{"x":52,"y":53,"r":8,"lx":19,"ly":20,"t":"Sin permiso firmado no se empieza"}],"SST-IND-13":[{"x":60,"y":50,"r":8,"lx":19,"ly":20,"t":"La matriz se revisa en el frente, no en la oficina"}],"SST-MIN-13":[{"x":45,"y":55,"r":8,"lx":76,"ly":26,"t":"El ATS se llena en la bocamina"}],"SST-EM-01":[{"x":50,"y":40,"r":8,"lx":19,"ly":82,"t":"Salida señalizada e iluminada"}],"SST-CO-01":[{"x":66,"y":58,"r":8,"lx":20,"ly":22,"t":"La charla se dicta, se registra y se firma"}],"SST-RI-01":[{"x":50,"y":50,"r":8,"lx":19,"ly":22,"t":"Sin inducción no se entra a la obra"}],"SST-SS-01":[{"x":55,"y":48,"r":8,"lx":19,"ly":22,"t":"La elección se hace por votación y con acta"}],"SST-HS-01":[{"x":45,"y":58,"r":9,"lx":19,"ly":20,"t":"Trato respetuoso: el empleador está obligado a garantizarlo"}]};
function presLim(txt,max){
  var w=String(txt||'').replace(/\s+/g,' ').trim().split(' ').filter(Boolean);
  if(!w.length) return '';
  if(w.length<=max) return w.join(' ');
  var corte=-1;
  for(var i=Math.min(max, w.length)-1; i>=Math.ceil(max*0.5); i--){
    if(/[,;:.]$/.test(w[i])){ corte=i; break; }
  }
  if(corte>0) return w.slice(0,corte+1).join(' ').replace(/[,;:]$/,'');
  var pri=w.join(' ').split(/(?<=\.)\s/)[0];
  return pri.replace(/\.$/,'');
}
function presCuerpo(txt){
  var h='', ul=[];
  function cierraUl(){ if(ul.length){ h+='<ul>'+ul.map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul>'; ul=[]; } }
  String(txt||'').split('\n').forEach(function(l){
    l=l.trim(); if(!l) return;
    if(l.charAt(0)==='•' || l.charAt(0)==='-'){ ul.push(l.slice(1).trim()); return; }
    cierraUl();
    if(/^\([a-d]\)/.test(l)) return;
    h+='<p>'+esc(l)+'</p>';
  });
  cierraUl();
  return h;
}
function presTitulo(q){
  var t=String(q.opciones[q.correcta]||'').replace(/\s+/g,' ').trim();
  if(t.split(' ').length<=18) return t.replace(/[.;:]+$/,'');
  return presLim(t, 14);
}
function capFotoId(id){
  var s=String(id||'');
  if(CAP_IMG[s]) return s;
  if(/^SST-AL-/.test(s)) return 'SST-AL-01';
  if(/^SST-IZ-/.test(s)) return 'SST-IZ-01';
  if(/^SST-TC-/.test(s)) return 'SST-TC-01';
  if(/^SST-EX-/.test(s)) return 'SST-EX-01';
  if(/^SST-PA-/.test(s)) return 'SST-PA-01';
  if(s==='SST-EC-01') return 'SST-HID-07';
  if(s==='SST-EC-02') return 'SST-CON-07';
  if(s==='SST-EC-03') return 'SST-IND-07';
  if(s==='SST-JT-01') return 'SST-CO-01';
  if(s==='SST-CB-01') return 'SST-SS-01';
  if(s==='SST-RG-01') return 'SST-RI-01';
  if(s==='SST-NA-01') return 'SST-IP-01';
  if(s==='SST-TE-01') return 'SST-IND-03';
  if(s==='SST-TE-02') return 'SST-CON-03';
  if(s==='SST-TE-03') return 'SST-MIN-03';
  if(s==='SST-TE-04') return 'SST-HID-03';
  if(/^SST-EP-/.test(s)){
    if(s==='SST-EP-02') return 'SST-TC-03';
    if(s==='SST-EP-03') return 'SST-IND-02';
    if(s==='SST-EP-04') return 'SST-IND-07';
    if(s==='SST-EP-05') return 'SST-IZ-06';
    if(s==='SST-EP-06') return 'SST-MIN-02';
    if(s==='SST-EP-07') return 'SST-HID-02';
    return 'SST-CON-02';
  }
  var m=s.match(/^SST-[A-Z]{3}-(\d+)$/);
  if(m){
    if(m[1]==='02') return 'SST-CON-02';
    if(m[1]==='03') return 'SST-CON-03';
    if(m[1]==='05') return 'SST-AL-01';
    if(m[1]==='07') return 'SST-CON-07';
    if(m[1]==='13') return 'SST-IP-01';
    if(m[1]==='31') return 'SST-HID-02';
  }
  return '';
}
function capSVG(pts){
  var W=720, H=538, g='';
  (pts||[]).forEach(function(p){
    var cx=p.x*W/100, cy=p.y*H/100, r=p.r*W/100;
    var lx=p.lx*W/100, ly=p.ly*H/100;
    var dx=cx-lx, dy=cy-ly, d=Math.sqrt(dx*dx+dy*dy)||1;
    var ux=dx/d, uy=dy/d;
    var x1=lx+ux*38, y1=ly+uy*38, x2=cx-ux*(r+9), y2=cy-uy*(r+9);
    g+='<circle cx="'+cx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="'+(r+4).toFixed(1)+'" fill="none" stroke="rgba(11,42,58,.55)" stroke-width="2"/>';
    g+='<circle cx="'+cx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="'+r.toFixed(1)+'" fill="none" stroke="#FFC53D" stroke-width="4.5"/>';
    if(d>r+56) g+='<line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'" stroke="#FFC53D" stroke-width="4" stroke-linecap="round" marker-end="url(#cap-fl)"/>';
  });
  if(!g) return '';
  return '<svg viewBox="0 0 720 538" role="presentation" aria-hidden="true">'+
    '<defs><marker id="cap-fl" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">'+
    '<path d="M0,0 L10,5 L0,10 Z" fill="#FFC53D"/></marker></defs>'+g+'</svg>';
}
function capFoto(id, alt){
  var k=capFotoId(id); if(!k || !CAP_IMG[k]) return '';
  var pts=CAP_PUNTOS[k]||[];
  return '<figure class="cap-foto"><img src="'+CAP_IMG[k]+'" alt="'+escA(alt||'Fotografía de obra')+'" loading="lazy">'+
    capSVG(pts)+
    pts.map(function(p){ return '<span class="cap-nota" style="--x:'+p.lx+'%;--y:'+p.ly+'%">'+esc(p.t)+'</span>'; }).join('')+
    '</figure>';
}
function capHero(id, alt){
  var k=capFotoId(id); if(!k || !CAP_IMG[k]) return '';
  return '<div class="cap-hero"><img src="'+CAP_IMG[k]+'" alt="'+escA(alt||'')+'" loading="lazy"></div>';
}
function presDiapos(id){
  var t=TEMAS[id], P=preguntasDe(id), cfg=leer(LS.cfg,{}), d=[];
  var nom=nombreTema(id);
  var sec=sectorDe(t.sector==='*'? (sectorActivo()||SECTORES[0].id) : t.sector).nombre;
  var emp=(typeof empleador==='function') ? empleador() : {};
  var quien=cfg.cap||'';
  var conFoto=!!capFotoId(id);
  d.push({cl:'portada'+(conFoto?' con-foto':''), extra:capHero(id, nom), h:'<div class="eti">Capacitación en seguridad y salud en el trabajo</div><h1>'+esc(nom)+'</h1>'+
         '<p class="pres-sub">'+esc(t.escenario||'')+'</p>'+
         '<div class="datos">'+
           '<div><div class="k">Sector</div><div class="v">'+esc(sec)+'</div></div>'+
           '<div><div class="k">Expositor</div><div class="v">'+esc(quien||'—')+'</div></div>'+
           '<div><div class="k">Fecha</div><div class="v">'+esc(fechaLarga(hoyISO()))+'</div></div>'+
           '<div><div class="k">Contenido</div><div class="v">'+P.length+' puntos · evaluación al final</div></div>'+
           (emp.razon?('<div><div class="k">Empresa</div><div class="v">'+esc(emp.razon)+'</div></div>'):'')+
         '</div>'});
  var intro=t.intro||t.escenario||'';
  var fo=capFoto(id, nom);
  var metas='<ul><li>Reconocer el peligro antes de empezar la tarea.</li>'+
            '<li>Aplicar el control que manda la norma, en ese orden.</li>'+
            '<li>Saber qué hacer cuando algo ya pasó.</li></ul>';
  if(fo){
    d.push({cl:'', h:'<div class="eti">Objetivo de la sesión</div><h2>'+esc(presLim(t.escenario||nom,12))+'</h2>'+fo+
           '<p class="cap-pie">Lo señalado en la foto es lo que hay que revisar antes de empezar.</p>'});
    d.push({cl:'', h:'<div class="eti">De qué se trata</div><h2>'+esc(presLim(nom,12))+'</h2>'+presCuerpo(intro)+metas});
  } else {
    d.push({cl:'', h:'<div class="eti">Objetivo de la sesión</div><h2>'+esc(presLim(t.escenario||nom,12))+'</h2>'+
           presCuerpo(intro)+metas});
  }
  var normas=[], vistas={};
  P.forEach(function(q){
    String(q.norma||'').split(/\s·\s|;\s/).forEach(function(x){
      x=x.trim(); var k=x.toLowerCase().replace(/\s+/g,' ');
      if(x && !vistas[k]){ vistas[k]=1; normas.push(x); }
    });
  });
  if(normas.length) d.push({cl:'', h:'<div class="eti">Base normativa</div><h2>Lo que manda la ley en este tema</h2>'+
         '<ul>'+normas.slice(0,9).map(function(x){ return '<li>'+esc(x)+'</li>'; }).join('')+'</ul>'+
         '<p class="pres-pie">Cada punto de la sesión cita el artículo del que sale. Lo que no está en una norma no se enseña como obligación.</p>'});
  P.forEach(function(q,i){
    var tipo=q.tipo||'concepto';
    if(q.propia && typeof mpPresOps==='function'){
      d.push({cl:'t-propia', estado:'preg', h:'<div class="eti"><span>Punto '+(i+1)+' de '+P.length+'</span><span class="chip">'+esc(PRES_TIPO[tipo]||'Pregunta')+'</span></div>'+
        '<div class="enun" data-sin-trad>'+esc(q.enunciado)+'</div>'+mpPresOps(q)+
        '<div class="toque">Toca para ver la respuesta ▸</div>'+
        '<div class="resp" data-sin-trad>'+mpPresResp(q)+presCuerpo(q.explicacion)+'</div>'});
      return;
    }
    var ops='<div class="ops">'+['a','b','c','d'].map(function(L){
      if(q.opciones[L]==null) return '';
      return '<div class="pop"'+(L===q.correcta?' data-ok="1"':'')+'><span class="L">'+L+'</span><span>'+esc(q.opciones[L])+'</span></div>';
    }).join('')+'</div>';
    var h='<div class="eti"><span>Punto '+(i+1)+' de '+P.length+'</span><span class="chip">'+esc(PRES_TIPO[tipo]||tipo)+'</span></div>'+
      '<div class="enun">'+esc(q.enunciado)+'</div>'+ops+
      '<div class="toque">Toca para ver la respuesta ▸</div>'+
      '<div class="resp"><h2>'+esc(presTitulo(q))+'</h2>'+
        (q.calculo ? ('<div class="formula">'+esc(q.calculo)+'</div>') : '')+
        presCuerpo(q.explicacion)+
        (q.norma ? ('<div class="norma">📜 '+esc(q.norma)+'</div>') : '')+
        (q.tip ? ('<div class="tip"><b>Tip de campo · </b>'+esc(q.tip)+'</div>') : '')+
      '</div>';
    d.push({cl:'t-'+tipo, estado:'preg', h:h});
  });
  var tips=P.map(function(q,i){ return q.tip? {n:i+1, t:q.tip} : null; }).filter(Boolean);
  if(tips.length){
    d.push({cl:'', h:'<div class="eti">Para recordar</div><h2>Lo que se lleva cada uno a la tarea</h2>'+
      '<div class="tips">'+tips.map(function(x){ return '<div><b>Punto '+x.n+'</b>'+esc(x.t)+'</div>'; }).join('')+'</div>'});
  }
  d.push({cl:'', h:'<div class="eti">Cierre</div><h2>Ahora la evaluación</h2>'+
         '<ul><li>Cada trabajador responde las '+P.length+' preguntas en su propio celular.</li>'+
         '<li>Al terminar firma con el dedo en la pantalla.</li>'+
         '<li>La constancia sale en PDF con la nota, la firma y el folio de verificación.</li>'+
         '<li>Mínimo para aprobar: '+Math.ceil(P.length*0.7)+' de '+P.length+'.</li></ul>'+
         '<p class="pres-pie">'+esc(nom)+' · '+esc(sec)+'</p>'});
  return d;
}
return { css:'.pry-l{color:#0B2A3A; --pn:#0B2A3A; --po:#F5B700; --pg:#5B6B75; --pl:#EEF3F6; --pok:#1F7A49; --pmal:#B23136; --pt-con:#0B2A3A; --pt-cri:#0E7C86; --pt-rea:#C2410C; --pt-cal:#B7791F}.pry-l .dia{display:none;position:absolute;inset:0;padding:34px 40px 96px 46px;overflow-y:auto; flex-direction:column;justify-content:flex-start;opacity:0;transform:translateY(10px)}.pry-l .dia > .cuerpo{margin:auto 0;width:100%}.pry-l .dia > .cuerpo.largo p{font-size:clamp(16px,2.1vw,21px)}.pry-l .dia > .cuerpo.largo li{font-size:clamp(16px,2.1vw,21px)}.pry-l .dia.on{display:flex;animation:pryIn .38s ease forwards}@keyframes pryIn{to{opacity:1;transform:none}}.pry-l .dia::before{content:"";position:absolute;left:0;top:0;bottom:0;width:8px;background:var(--pt,var(--po))}.pry-l .dia.t-concepto{--pt:var(--pt-con)}.pry-l .dia.t-criterio{--pt:var(--pt-cri)}.pry-l .dia.t-reaccion{--pt:var(--pt-rea)}.pry-l .dia.t-calculo{--pt:var(--pt-cal)}.pry-l .eti{font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:var(--pt,var(--po));font-weight:800;margin-bottom:12px; display:flex;align-items:center;gap:10px}.pry-l .eti .chip{background:var(--pl);color:var(--pg);border-radius:999px;padding:3px 10px;letter-spacing:.04em;font-weight:700;font-size:12px;text-transform:none}.pry-l h1{font-size:clamp(34px,7vw,66px);line-height:1.06;letter-spacing:-.025em;margin:0 0 16px;font-weight:800;color:var(--pn);max-width:22ch}.pry-l h2{font-size:clamp(26px,4.6vw,44px);line-height:1.16;letter-spacing:-.018em;margin:0 0 16px;font-weight:800;color:var(--pn);max-width:30ch}.pry-l ul{margin:0;padding-left:0;list-style:none}.pry-l li{font-size:clamp(18px,2.6vw,25px);line-height:1.4;margin:0 0 10px;padding-left:26px;position:relative;color:#1F2E38}.pry-l li::before{content:"";position:absolute;left:0;top:.62em;width:11px;height:11px;border-radius:50%;background:var(--pt,var(--po))}.pry-l p{font-size:clamp(18px,2.6vw,25px);line-height:1.45;margin:0 0 12px;color:#1F2E38;max-width:62ch}.pry-l .pres-sub{color:var(--pg);font-size:clamp(17px,2.4vw,24px)}.pry-l .pres-pie{margin-top:16px;color:var(--pg);font-size:clamp(14px,1.8vw,18px);line-height:1.45}.pry-l .norma{display:inline-flex;align-items:center;gap:8px;margin-top:14px;padding:8px 14px;border-radius:10px; background:var(--pl);color:var(--pn);font-size:clamp(14px,1.8vw,17px);font-weight:600}.pry-l .tip{margin-top:16px;padding:14px 16px;border-radius:14px;background:#FFF8E1;border-left:5px solid var(--po); font-size:clamp(16px,2.2vw,21px);line-height:1.45;color:#3D3312}.pry-l .tip b{color:#7A5A00}.pry-l .formula{margin:6px 0 14px;padding:14px 18px;border-radius:14px;background:#0B2A3A;color:#FFE9A8; font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:clamp(17px,2.6vw,26px);line-height:1.4; overflow-x:auto;white-space:pre-wrap}.pry-l .enun{font-size:clamp(21px,3.2vw,32px);line-height:1.32;font-weight:700;color:var(--pn);margin:0 0 18px;max-width:40ch}.pry-l .ops{display:grid;gap:10px;grid-template-columns:1fr 1fr}@media (max-width:760px){ .pry-l .ops{grid-template-columns:1fr} .pry-l .dia{padding:26px 22px 96px 28px} }.pry-l .pop{display:flex;gap:12px;align-items:flex-start;padding:13px 15px;border-radius:14px;border:1.5px solid #DCE4EA;background:#fff; font-size:clamp(16px,2.2vw,21px);line-height:1.38;color:#1F2E38;transition:all .3s ease}.pry-l .pop .L{flex:0 0 auto;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-weight:800; background:var(--pl);color:var(--pn);font-size:15px}.pry-l .dia[data-estado="resp"] .pop{opacity:.42}.pry-l .dia[data-estado="resp"] .pop[data-ok]{opacity:1;border-color:var(--pok);background:#EAF6EF;box-shadow:0 0 0 3px rgba(31,122,73,.18)}.pry-l .dia[data-estado="resp"] .pop[data-ok] .L{background:var(--pok);color:#fff}.pry-l .resp{display:none;margin-top:22px;padding-top:18px;border-top:1px solid #E6ECF0}.pry-l .dia[data-estado="resp"] .resp{display:block;animation:pryIn .4s ease}.pry-l .dia[data-estado="preg"] .toque{margin-top:14px;font-size:14px;color:var(--pg);letter-spacing:.06em;text-transform:uppercase;font-weight:700}.pry-l .dia[data-estado="resp"] .toque{display:none}.pry-l .dia.portada{background:linear-gradient(135deg,#fff 0%,#F4F7F9 100%)}.pry-l .dia.portada::before{width:14px;background:var(--po)}.pry-l .portada .datos{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-top:26px;max-width:760px}.pry-l .portada .datos > div{padding:12px 14px;border-radius:12px;background:#fff;border:1px solid #E6ECF0}.pry-l .portada .datos .k{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--pg);font-weight:800}.pry-l .portada .datos .v{font-size:clamp(16px,2vw,20px);font-weight:700;color:var(--pn);margin-top:3px}.pry-l .tips{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}.pry-l .tips > div{padding:14px 16px;border-radius:14px;background:#FFF8E1;border-left:5px solid var(--po);font-size:clamp(15px,1.9vw,19px);line-height:1.4;color:#3D3312}.pry-l .tips b{display:block;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:#7A5A00;margin-bottom:4px}.pry-l .cap-foto{position:relative;margin:8px 0 0;width:auto;max-width:100%;height:min(56vh,560px);aspect-ratio:720/538; border-radius:18px;overflow:hidden;background:#0B2A3A;box-shadow:0 12px 32px rgba(11,42,58,.20)}.pry-l .cap-foto img{width:100%;height:100%;object-fit:cover;display:block}.pry-l .cap-foto svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.pry-l .cap-nota{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%); max-width:min(34%, calc(2 * var(--x)), calc(200% - 2 * var(--x))); background:rgba(11,42,58,.92);color:#fff;border-left:4px solid var(--po); border-radius:12px;padding:9px 12px;font-size:clamp(12px,1.5vw,17px);line-height:1.3; font-weight:700;text-align:left;box-shadow:0 6px 18px rgba(0,0,0,.35)}.pry-l .cap-pie{margin-top:10px;color:var(--pg);font-size:clamp(13px,1.6vw,16px)}.pry-l .portada .cap-hero{position:absolute;right:0;top:0;bottom:0;width:38%;overflow:hidden}.pry-l .portada .cap-hero img{width:100%;height:100%;object-fit:cover;display:block}.pry-l .portada .cap-hero::after{content:"";position:absolute;inset:0; background:linear-gradient(to right,#F4F7F9 0%,rgba(244,247,249,.35) 34%,rgba(244,247,249,0) 60%)}.pry-l .dia.portada.con-foto > .cuerpo{max-width:64%}@media (max-width:900px){ .pry-l .portada .cap-hero{display:none} .pry-l .dia.portada.con-foto > .cuerpo{max-width:100%} .pry-l .cap-nota{max-width:min(46%, calc(2 * var(--x)), calc(200% - 2 * var(--x)));padding:6px 9px} }', de:function(id, op){ OP = op || {}; return presDiapos(id); } };
})();
