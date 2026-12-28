/* ═══ EL ARCHIVO DE LA OBRA, EN LA WEB (08/10/2026) ══════════════════════════════════════════════════════
   Marcelo: «Los documentos escaneados, en las carpetas correspondientes, tienen que aparecer en la web también,
   al igual que las fotos (si es que el líder lo autoriza), pero los escaneados mmh también, quizás no quieran.
   En la web, se podrá previsualizar, editar el PDF su nombre, moverlo a una carpeta, etc, hasta tener la opción
   de unir PDF con los que se tiene, entre 1 a 100 PDF si gusta a la vez, tener orden en ello. Colócalo de modo
   profesional y ordenado ese sector.»

   Todo vive donde ya vivía: cada archivo es una fila de sst_doc (su «hoja» es su carpeta) con el archivo en el
   balde de la obra. Nada de esto tiene un lado web aparte:
   · Los ESCANEOS de la app: hoja «asistencia», su tipo dentro de la nota («fecha|clase|firmas[|pdfN|miniatura]»),
     igual que los sube y los mueve la app (subirEscaneo, escMoverA). Aquí salen por tipo, como en la app.
   · Las FOTOS DE OBRA: hoja «fotos». Las guarda la app desde la cámara con sello («Guardar en la obra»).
   · Lo demás: las carpetas de siempre (DC_CARPETAS), los carteles QR propios y lo que no tiene carpeta.
   «Qué se ve en la web» (sst_estado, clave «docs_web»): los escaneos sí (se apagan si el líder quiere), las fotos
   no hasta que el líder lo autorice. Lo cambia solo quien registró la empresa o su colíder (el servidor también lo
   frena: sql/2026-11-01-docs-web.sql). En la app no cambia nada: cada cosa sigue en su carpeta.
   Ver (PDF con pdf.js, fotos tal cual), cambiar el nombre, mover de carpeta, descargar (uno o un ZIP), quitar y
   UNIR EN UN PDF (de 1 a 100, en el orden que se elija, con índice y números de página si se quiere) con pdf-lib
   (pdflib/, licencia MIT): todo en el navegador; el resultado se descarga y, si pesa 25 MB o menos (el tope por
   archivo), se guarda en la carpeta que se elija.

   09/10/2026 · Marcelo: «No veo el tema de la sección de los PDF escaneados desde el celular, ni la opción donde debería
   elegir si salen los escaneados sí/no y las fotos sí/no, y el tema de unir PDF… después de unir el PDF, que se eliminen
   los documentos unidos o descargarlo para la laptop y eliminarlos… también comprimir esa unión para que pese menos, y
   obviamente, la previsualización». Todo estaba, pero escondido: «Unir» salía solo al marcar archivos, los escaneos
   solo si ya había alguno y «Qué se ve en la web» solo para el líder. Ahora:
   · la pestaña «Escaneos y fotos» (Documentos y avisos): este mismo archivo, solo con lo que llega de la app (DC.modo
     'esc'), y desde ahí se suben también los escaneados en la computadora, cada uno en su tipo (arcSubirEscaneos);
   · arriba, siempre, lo que se ve en la web (escaneos sí/no, fotos sí/no): el líder lo cambia ahí mismo, los demás
     ven quién lo decide; y la carpeta «Escaneos de la app» sale aunque esté vacía, diciendo cómo se llena;
   · «⧉ Unir en un PDF», siempre a la vista: sin nada marcado, se eligen ahí mismo («＋ Del archivo de la obra»);
   · el peso del PDF (ARC_PESOS): tal cual, liviano (el de fábrica) o muy liviano. Se achica lo que es imagen —las
     hojas escaneadas y las fotos—, página por página con pdf.js; un PDF con texto (Word, Excel) queda tal cual, y si
     achicarlo no ahorra, también;
   · al terminar se VE antes de nada (la vista previa), y recién ahí: descargarlo, guardarlo en la carpeta, o volver a
     cambiar el orden; y qué hacer con los originales: dejarlos, quitarlos (y liberar su espacio del plan) o bajarlos
     en un ZIP a la computadora y después quitarlos. Quitar ahora borra también el archivo del balde (_arcLiberar),
     no solo su fila: antes el archivo se quedaba y seguía contando en el espacio del plan.
   ═════════════════════════════════════════════════════════════════════════════════════════════════════════ */

/* los tipos de escaneo de la app (ESC_CLASE_ET): armar.py comprueba que sean los mismos y en el mismo orden */
var ARC_CLASES=[['charla','Reunión de inicio de jornada'], ['difusion','Difusión'], ['capacitacion','Capacitación'], ['induccion','Inducción'], ['liderazgo','Reporte de liderazgo'],
  ['inspeccion','Inspección'], ['permiso','Permiso de trabajo'], ['ats','ATS'], ['epp','Entrega de EPP'], ['simulacro','Simulacro'],
  ['reunion','Reunión'], ['acta','Acta'], ['inspcomite','Inspección del comité'], ['reporte','Reporte de acto o condición'], ['otro','Otro']];
var ARC_CLAVE='docs_web';
var ARC_TOPE_UNIR=100;                    /* Marcelo: «entre 1 a 100 PDF» */
var ARC_TOPE_BYTES=250*1024*1024;         /* lo que se baja para unir, en total: más que eso no lo aguanta un navegador */
var ARC_TOPE_GUARDAR=25*1024*1024;        /* el tope por archivo de la obra (DC_TOPE) */
var PDFLIB_V='1.17.1';
var ARC={ carpeta:'*', buscar:'', orden:'nuevo', sel:[], cfg:{escaneos:true, fotos:false}, cfgDe:null, cfgPide:null, cfgLeida:false,
          vista:[], abierto:null, unir:null, menu:null, _lib:null, ocupado:false, peso:'liviano' };
/* 09/10/2026 · el peso del PDF unido. ppp: los puntos por pulgada a los que se dibuja cada hoja escaneada; q: la calidad
   del JPG; lado: el lado mayor de una foto, en píxeles (una A4 a esos ppp) */
var ARC_PESOS=[
  { k:'tal',     n:'Tal cual',              d:'Cada página como viene. Pesa lo que suman los originales.' },
  { k:'liviano', n:'Liviano (recomendado)', d:'Las hojas escaneadas y las fotos se achican (150 ppp): se leen y se imprimen bien. Los PDF con texto, como los de Word o Excel, quedan tal cual.', ppp:150, q:0.72, lado:1754 },
  { k:'minimo',  n:'Muy liviano',           d:'Para mandarlo por WhatsApp o por correo (110 ppp): en la pantalla se lee bien; impreso, un poco menos nítido.', ppp:110, q:0.6, lado:1290 }
];
function arcPeso(k){ for(var i=0;i<ARC_PESOS.length;i++) if(ARC_PESOS[i].k===k) return ARC_PESOS[i]; return ARC_PESOS[1]; }
/* un PDF que pesa más que esto por página es, casi seguro, de hojas escaneadas o fotos: ese se achica */
var ARC_ESC_POR_PAG=110*1024;

var _ARC_CSS_MIAS='.arc-mias{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px;padding:10px 12px;border:1px dashed var(--raya);border-radius:10px;background:var(--panel)}'+
  '.arc-mias .bt{margin:0}.arc-mias-t{font-size:12.5px;color:var(--gris);flex:1 1 220px}'+
  /* 28/10/2026 · las subcarpetas, con su sangría (MIS-CARPETAS) */
  '.arc-c.arc-n2{padding-left:24px}.arc-c.arc-n3{padding-left:38px}.arc-c .arc-sub{flex:0 0 auto;color:var(--gris);margin-right:-2px}'+
  /* 5/11/2026 · V7.10 · dónde estás, la cuadrícula de subcarpetas (con su color y su ⋮) y el menú de cada una */
  '.arc-migas{display:flex;flex-wrap:wrap;gap:2px 4px;align-items:center;margin:0 0 10px;font-size:13.5px;color:var(--gris)}'+
  '.arc-migas button{border:0;background:none;color:var(--azul);cursor:pointer;font:inherit;padding:3px 5px;border-radius:6px}'+
  '.arc-migas button:hover{background:var(--fondo)}.arc-migas b{color:var(--texto);font-weight:600;padding:3px 5px}'+
  '.arc-subs{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;margin:0 0 12px}'+
  '.arc-sub-c{display:flex;align-items:stretch;min-width:0;border:1px solid var(--raya);border-left:5px solid var(--arc-col,var(--raya2));border-radius:10px;background:var(--panel);overflow:hidden}'+
  '.arc-sub-a{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:2px;border:0;background:none;padding:10px 12px;cursor:pointer;font:inherit;color:var(--texto);text-align:left}'+
  '.arc-sub-a span{font-weight:600;max-width:100%;overflow-wrap:anywhere}.arc-sub-a small{color:var(--gris);font-size:12px}'+
  '.arc-sub-a:hover,.arc-sub-m:hover{background:var(--fondo)}'+
  '.arc-sub-m{flex:0 0 auto;width:38px;border:0;border-left:1px solid var(--raya);background:none;cursor:pointer;font-size:18px;color:var(--gris)}'+
  '.arc-sub-a:focus-visible,.arc-sub-m:focus-visible,.arc-migas button:focus-visible,.arc-pop button:focus-visible{outline:2px solid var(--azul);outline-offset:-2px}'+
  '.arc-pop{position:absolute;z-index:60;width:240px;max-width:calc(100vw - 16px);display:flex;flex-direction:column;padding:6px;border:1px solid var(--raya);border-radius:10px;background:var(--panel);box-shadow:var(--sombra)}'+
  '.arc-pop button{border:0;background:none;text-align:left;padding:9px 10px;border-radius:7px;cursor:pointer;font:inherit;color:var(--texto)}'+
  '.arc-pop button:hover{background:var(--fondo)}'+
  '.arc-cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:4px 10px}'+
  '.arc-col-m{display:inline-block;width:14px;height:14px;border-radius:4px;border:1px solid var(--raya2);vertical-align:-2px}';
function _arcCss(){
  if($('arc-css')) return;
  var s=document.createElement('style'); s.id='arc-css';
  s.textContent=
    /* la barra de lo elegido se queda arriba al bajar por la lista: la tarjeta no puede recortar (overflow) */
    '#t-docs.tarj{overflow:visible}'+_ARC_CSS_MIAS+_ARC_CSS_ORDEN+_ARC_CSS_AUTO+
    '.arc-cab{display:flex; align-items:flex-start; justify-content:space-between; gap:10px 16px; flex-wrap:wrap; padding:14px 18px; border-bottom:1px solid var(--raya)}'+
    '.arc-cab h2{font-size:15px} .arc-cab .sub{font-size:13px; color:var(--gris); margin:2px 0 0; font-variant-numeric:tabular-nums}'+
    '.arc-cab-acc{display:flex; gap:8px; flex-wrap:wrap}'+
    '.arc-oculto{margin:12px 18px 0; display:flex; align-items:center; justify-content:space-between; gap:8px 12px; flex-wrap:wrap}'+
    '.arc-oculto .bt{flex:0 0 auto}'+
    '.arc-cuerpo{display:grid; grid-template-columns:236px minmax(0,1fr); min-height:320px}'+
    '.arc-arbol{border-right:1px solid var(--raya); padding:10px 8px 16px; background:#FBFCFD; max-height:72vh; overflow:auto; border-bottom-left-radius:12px}'+
    '.arc-g{font-size:11px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; color:var(--gris); margin:14px 10px 4px}'+
    '.arc-g:first-child{margin-top:4px}'+
    '.arc-c{-webkit-appearance:none; appearance:none; display:flex; align-items:center; gap:8px; width:100%; text-align:left; background:none; border:0;'+
      ' border-radius:7px; padding:6px 10px; cursor:pointer; color:var(--texto); font-size:13.5px; line-height:1.3}'+
    '.arc-c:hover{background:var(--fondo)}'+
    '.arc-c.on{background:var(--azul-f); color:var(--azul); font-weight:500}'+
    '.arc-c span{flex:1 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap}'+
    '.arc-c small{flex:0 0 auto; font-size:12px; color:var(--gris); font-variant-numeric:tabular-nums}'+
    '.arc-c.on small{color:var(--azul)}'+
    '.arc-c.g-todo{font-weight:600}'+
    '.arc-c.arc-g{margin:14px 0 2px; padding:5px 10px; font-size:11px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; color:var(--gris)}'+
    '.arc-c.arc-g.on{color:var(--azul)}'+
    '.arc-c.arc-solo{margin-top:10px}'+
    '.arc-m{display:none; padding:12px 14px 0}'+
    '.arc-m label{font-size:12px; margin:0 0 4px; display:block; color:var(--gris)}'+
    '.arc-m select{width:100%}'+
    '.arc-lista{min-width:0; display:flex; flex-direction:column}'+
    '.arc-barra{display:flex; align-items:center; gap:10px; padding:12px 14px; border-bottom:1px solid var(--raya); flex-wrap:wrap}'+
    '.arc-barra input[type=search]{flex:1 1 220px; min-width:0}'+
    '.arc-barra select{flex:0 0 auto; width:auto}'+
    '.arc-todos{display:inline-flex; align-items:center; gap:6px; font-size:13px; color:var(--gris); margin:0; cursor:pointer; white-space:nowrap}'+
    '.arc-univ-wrap{max-height:55vh;overflow-y:auto;border:1px solid var(--raya);border-radius:10px;padding:8px;margin:10px 0;background:#FAFBFC}'+
    '.arc-univ-sec{margin:8px 0 4px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--gris);padding:4px 6px}'+
    '.arc-univ-item{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:8px;cursor:pointer;font-size:13px;color:var(--texto);transition:background .15s}'+
    '.arc-univ-item:hover{background:var(--fondo)}'+
    '.arc-univ-item.sel{background:var(--azul-f);color:var(--azul);font-weight:600}'+
    '.arc-univ-item[disabled]{opacity:.45;cursor:not-allowed;pointer-events:none}'+
    '.arc-univ-item small{color:var(--gris);margin-left:auto;font-size:11.5px;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
    '.arc-univ-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px}'+
    '.arc-sub-c{position:relative}'+
    '.arc-sub-c .arc-sub-mv{font-size:11px;padding:3px 7px;border-radius:6px;margin-right:2px}'+
    '.panel-grid-2col{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:12px 0}'+
    '@media(max-width:640px){.panel-grid-2col{grid-template-columns:1fr}}'+
    '.panel-foto-card{border:1px solid var(--raya);border-radius:12px;background:var(--panel);overflow:hidden;display:flex;flex-direction:column}'+
    '.panel-foto-thumb{width:100%;aspect-ratio:4/3;background:#111;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden}'+
    '.panel-foto-thumb img{width:100%;height:100%;object-fit:contain}'+
    '.panel-foto-badge{position:absolute;top:8px;left:8px;background:var(--tinta);color:#fff;font-size:11px;font-weight:700;padding:3px 8px;border-radius:6px}'+
    '.panel-foto-body{padding:10px 12px;display:flex;flex-direction:column;gap:8px;flex:1}'+
    '.panel-foto-pie{font-size:12.5px;font-family:var(--letra);width:100%;border:1px solid var(--raya);border-radius:6px;padding:6px 8px;resize:vertical}'+
    '.panel-foto-acc{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:auto}'+
    '.arc-sel{display:flex; align-items:center; gap:8px; flex-wrap:wrap; padding:10px 14px; background:var(--tinta); color:#fff; position:sticky; top:0; z-index:3}'+
    '.arc-sel b{font-weight:600; margin-right:auto; font-variant-numeric:tabular-nums}'+
    '.arc-sel .bt.sec{background:transparent; color:#fff; border-color:rgba(255,255,255,.45)}'+
    '.arc-sel .bt.sec:hover{background:rgba(255,255,255,.12)}'+
    '.arc-sel .bt.sec:disabled{opacity:.45; cursor:not-allowed}'+
    '.arc-sel .bt.sec.mal{border-color:#F3B4B8; color:#FFD9DB}'+
    '.arc-ul{list-style:none; margin:0; padding:0}'+
    '.arc-f{display:grid; grid-template-columns:auto 52px minmax(0,1fr) auto; align-items:center; gap:12px; padding:10px 14px; border-bottom:1px solid var(--raya)}'+
    '.arc-f:last-child{border-bottom:0}'+
    '.arc-f:hover{background:#FAFBFC}'+
    '.arc-f.sel{background:var(--azul-f)}'+
    '.arc-f input[type=checkbox]{width:17px; height:17px; margin:0; accent-color:var(--tinta); cursor:pointer}'+
    '.arc-mini{-webkit-appearance:none; appearance:none; width:52px; height:52px; border-radius:8px; border:1px solid var(--raya); background:var(--fondo);'+
      ' display:grid; place-items:center; overflow:hidden; padding:0; cursor:pointer}'+
    '.arc-mini img{width:100%; height:100%; object-fit:cover; display:block}'+
    '.arc-tipo{font:600 10.5px/1 var(--mono); letter-spacing:.04em; padding:5px 6px; border-radius:5px; color:#fff; background:var(--gris)}'+
    '.arc-tipo.pdf{background:#B42318} .arc-tipo.img{background:#0F766E} .arc-tipo.word{background:#1D4ED8} .arc-tipo.excel{background:#15803D}'+
    '.arc-tipo.ppt{background:#C2410C} .arc-tipo.enlace{background:#475569}'+
    '.arc-nom{min-width:0}'+
    '.arc-tit{-webkit-appearance:none; appearance:none; background:none; border:0; padding:0; margin:0; text-align:left; cursor:pointer; color:var(--tinta);'+
      ' font-weight:500; font-size:14px; line-height:1.35; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; display:block}'+
    '.arc-tit:hover{text-decoration:underline}'+
    '.arc-nom small{display:block; color:var(--gris); font-size:12.5px; margin-top:2px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-variant-numeric:tabular-nums}'+
    '.arc-acc{display:flex; align-items:center; gap:6px}'+
    '.arc-mas{-webkit-appearance:none; appearance:none; width:34px; height:32px; border-radius:7px; border:1px solid var(--raya2); background:var(--panel);'+
      ' cursor:pointer; color:var(--tinta); font-size:17px; line-height:1; padding:0}'+
    '.arc-mas:hover{background:var(--fondo)}'+
    '.arc-menu{position:fixed; z-index:60; min-width:210px; background:var(--panel); border:1px solid var(--raya2); border-radius:10px;'+
      ' box-shadow:0 12px 32px -12px rgba(11,42,58,.35); padding:6px}'+
    '.arc-menu button{-webkit-appearance:none; appearance:none; display:block; width:100%; text-align:left; background:none; border:0; border-radius:7px;'+
      ' padding:8px 10px; cursor:pointer; font-size:13.5px; color:var(--texto)}'+
    '.arc-menu button:hover, .arc-menu button:focus-visible{background:var(--fondo)}'+
    '.arc-menu button.mal{color:var(--mal)}'+
    '.arc-menu hr{border:0; border-top:1px solid var(--raya); margin:5px 2px}'+
    '.arc-vacio{padding:40px 18px; text-align:center; color:var(--gris); font-size:14px}'+
    '.arc-vacio b{display:block; color:var(--texto); font-weight:500; margin-bottom:4px}'+
    '.arc-pie{padding:10px 14px; border-top:1px solid var(--raya); font-size:12.5px; color:var(--gris); font-variant-numeric:tabular-nums}'+
    /* la vista de uno */
    '.arc-ver-img{display:grid; place-items:center; background:var(--fondo); border:1px solid var(--raya); border-radius:10px; padding:10px; margin:0 0 12px}'+
    '.arc-ver-img img{max-width:100%; max-height:66vh; object-fit:contain; border-radius:4px; display:block}'+
    '.arc-ver-otro{display:grid; justify-items:center; gap:10px; text-align:center; padding:30px 16px; background:var(--fondo); border:1px solid var(--raya);'+
      ' border-radius:10px; margin:0 0 12px; color:var(--gris); font-size:13.5px}'+
    '.arc-ver-otro .arc-tipo{font-size:14px; padding:9px 11px; border-radius:8px}'+
    '.arc-dl{display:grid; grid-template-columns:max-content minmax(0,1fr); gap:5px 16px; margin:0; font-size:13px}'+
    '.arc-dl dt{color:var(--gris)} .arc-dl dd{margin:0; min-width:0; overflow-wrap:anywhere}'+
    '.arc-nav{display:flex; gap:6px; margin-right:auto}'+
    /* mover */
    '.arc-mv-nota{font-size:12.5px; color:var(--gris); margin:4px 0 0}'+
    /* «qué se ve en la web» */
    '.arc-sw{display:grid; grid-template-columns:auto minmax(0,1fr); gap:4px 12px; align-items:start; padding:12px 14px; border:1px solid var(--raya);'+
      ' border-radius:10px; margin:0 0 10px; cursor:pointer}'+
    '.arc-sw input{width:18px; height:18px; margin:2px 0 0; accent-color:var(--tinta)}'+
    '.arc-sw b{display:block; color:var(--tinta); font-weight:600; font-size:14px}'+
    '.arc-sw small{display:block; color:var(--gris); font-size:12.5px; line-height:1.45; margin-top:2px}'+
    /* unir */
    '.arc-u-orden{display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin:0 0 8px; font-size:12.5px; color:var(--gris)}'+
    '.arc-u-lista{list-style:none; margin:0 0 10px; padding:0; border:1px solid var(--raya); border-radius:10px; max-height:46vh; overflow:auto}'+
    '.arc-u-lista li{display:grid; grid-template-columns:28px auto minmax(0,1fr) auto; align-items:center; gap:10px; padding:8px 10px; border-bottom:1px solid var(--raya);'+
      ' background:var(--panel)}'+
    '.arc-u-lista li:last-child{border-bottom:0}'+
    '.arc-u-lista li.arrastra{opacity:.45}'+
    '.arc-u-lista li.sobre{box-shadow:inset 0 2px 0 var(--azul)}'+
    '.arc-u-n{font:600 12px/1 var(--mono); color:var(--gris); text-align:right; font-variant-numeric:tabular-nums}'+
    '.arc-u-lista b{display:block; font-weight:500; font-size:13.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap}'+
    '.arc-u-lista small{display:block; font-size:12px; color:var(--gris); overflow:hidden; text-overflow:ellipsis; white-space:nowrap}'+
    '.arc-u-lista li[draggable=true]{cursor:grab}'+
    '.arc-u-b{display:flex; gap:4px}'+
    '.arc-u-b button{-webkit-appearance:none; appearance:none; width:30px; height:28px; border-radius:6px; border:1px solid var(--raya2); background:var(--panel);'+
      ' cursor:pointer; color:var(--tinta); font-size:13px; line-height:1; padding:0}'+
    '.arc-u-b button:hover{background:var(--fondo)} .arc-u-b button:disabled{opacity:.35; cursor:default}'+
    '.arc-u-no{font-size:12.5px; color:var(--gris); margin:0 0 12px}'+
    '.arc-op{display:flex; align-items:flex-start; gap:9px; font-size:13.5px; margin:0 0 8px; cursor:pointer}'+
    '.arc-op input{width:16px; height:16px; margin:2px 0 0; accent-color:var(--tinta)}'+
    '.arc-prog{height:8px; border-radius:99px; background:var(--fondo); border:1px solid var(--raya); overflow:hidden; margin:10px 0 6px}'+
    '.arc-prog i{display:block; height:100%; width:0; background:var(--tinta); transition:width .2s}'+
    '.arc-prog-t{font-size:12.5px; color:var(--gris); font-variant-numeric:tabular-nums; overflow:hidden; text-overflow:ellipsis; white-space:nowrap}'+
    '.arc-res{border:1px solid #BFE3CE; background:var(--ok-f); border-radius:10px; padding:14px; margin:0 0 12px}'+
    '.arc-res b{color:var(--ok); font-size:14.5px; display:block; margin:0 0 4px}'+
    '.arc-res .acc{display:flex; gap:8px; flex-wrap:wrap; margin:10px 0 0}'+
    /* 09/10/2026 · lo que se ve en la web, siempre a la vista */
    '.arc-web{display:flex; align-items:center; gap:6px 8px; flex-wrap:wrap; padding:10px 18px; border-bottom:1px solid var(--raya); font-size:13px; background:#FBFCFD}'+
    '.arc-web-t{color:var(--gris); margin-right:2px}'+
    '.arc-chip{display:inline-flex; align-items:center; gap:5px; padding:3px 9px; border-radius:99px; font-size:12.5px; font-weight:500; border:1px solid var(--raya2)}'+
    '.arc-chip.si{background:var(--ok-f); color:var(--ok); border-color:#BFE3CE} .arc-chip.no{background:var(--fondo); color:var(--gris)}'+
    '.arc-web-q{color:var(--gris); font-size:12.5px; margin-left:auto}'+
    '.arc-web .bt{margin-left:auto}'+
    '.arc-cab-acc .bt{white-space:nowrap}'+
    '.arc-c.vacia small{opacity:.6}'+
    '.arc-vacio .acc{display:flex; gap:8px; justify-content:center; flex-wrap:wrap; margin-top:12px}'+
    /* elegir del archivo, dentro de «Unir» */
    '.arc-u-el{border:1px solid var(--raya2); border-radius:10px; padding:10px; margin:0 0 12px; background:#FBFCFD}'+
    '.arc-u-el-cab{display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin:0 0 8px}'+
    '.arc-u-el-cab input[type=search]{flex:1 1 200px; min-width:0}'+
    '.arc-u-el ul{list-style:none; margin:0; padding:0; max-height:34vh; overflow:auto; border:1px solid var(--raya); border-radius:8px; background:var(--panel)}'+
    '.arc-u-el li label{display:grid; grid-template-columns:auto auto minmax(0,1fr); align-items:center; gap:9px; padding:7px 10px; border-bottom:1px solid var(--raya); cursor:pointer; margin:0}'+
    '.arc-u-el li:last-child label{border-bottom:0}'+
    '.arc-u-el li input{width:16px; height:16px; margin:0; accent-color:var(--tinta)}'+
    '.arc-u-el b{display:block; font-weight:500; font-size:13px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap}'+
    '.arc-u-el small{display:block; font-size:12px; color:var(--gris); overflow:hidden; text-overflow:ellipsis; white-space:nowrap}'+
    '.arc-u-el p{font-size:12.5px; color:var(--gris); margin:8px 0 0}'+
    /* el peso */
    '.arc-pesos{display:grid; gap:6px; margin:4px 0 12px}'+
    '.arc-pesos label{display:grid; grid-template-columns:auto minmax(0,1fr); gap:3px 9px; align-items:start; padding:9px 11px; border:1px solid var(--raya); border-radius:9px; cursor:pointer; margin:0}'+
    '.arc-pesos label.on{border-color:var(--tinta); box-shadow:inset 0 0 0 1px var(--tinta)}'+
    '.arc-pesos input{width:16px; height:16px; margin:2px 0 0; accent-color:var(--tinta)}'+
    '.arc-pesos b{font-weight:600; font-size:13.5px} .arc-pesos small{display:block; color:var(--gris); font-size:12.5px; line-height:1.45}'+
    /* el resultado: la vista previa y lo que sigue */
    '.arc-res .pdfv{margin:10px 0 0; max-height:52vh; overflow:auto; background:var(--panel)}'+
    '.arc-res .peso{color:var(--texto)}'+
    '.arc-limpia{border:1px solid var(--raya2); border-radius:10px; padding:14px; margin:0 0 12px}'+
    '.arc-limpia h3{font-size:14px; margin:0 0 2px} .arc-limpia > p{font-size:12.5px; color:var(--gris); margin:0 0 10px}'+
    '.arc-limpia .acc{display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-top:4px}'+
    '.arc-limpia .msg{margin-top:8px}'+
    /* subir escaneos desde la computadora */
    '.arc-se-lista{list-style:none; margin:0 0 12px; padding:0; border:1px solid var(--raya); border-radius:10px; max-height:36vh; overflow:auto}'+
    '.arc-se-lista li{display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:10px; align-items:center; padding:8px 10px; border-bottom:1px solid var(--raya)}'+
    '.arc-se-lista li:last-child{border-bottom:0}'+
    '.arc-se-lista input[type=text]{width:100%; min-width:0}'+
    '.arc-se-lista small{font-size:12px; color:var(--gris); white-space:nowrap}'+
    '@media (max-width:760px){'+
      '.arc-cuerpo{grid-template-columns:minmax(0,1fr)}'+
      '.arc-arbol{display:none}'+
      '.arc-m{display:block}'+
      '.arc-f{grid-template-columns:auto 44px minmax(0,1fr); grid-template-areas:"ck mini nom" "ck mini acc"; gap:4px 10px}'+
      '.arc-f > input{grid-area:ck} .arc-f .arc-mini{grid-area:mini; width:44px; height:44px} .arc-f .arc-nom{grid-area:nom} .arc-f .arc-acc{grid-area:acc}'+
      '.arc-nom small{white-space:normal}'+
      '.arc-u-lista li{grid-template-columns:22px minmax(0,1fr) auto} .arc-u-lista li .arc-tipo{display:none}'+
    '}';
  document.head.appendChild(s);
}

/* ── lo de cada fila ─────────────────────────────────────────────────────────────────────────────────── */
function _arcJefe(){ var r=String((YO.obra||{}).rol||''); return r==='dueno' || r==='colider'; }
/* lote 15 · las hojas que son de una capacitación (y sus minutos de siempre, los de la app: CATALOGO.asisMin) */
var ARC_CAP={ charla:1, difusion:1, capacitacion:1, induccion:1 };
function _arcCapMin(k){
  try{ var M=(typeof CATALOGO!=='undefined' && CATALOGO && CATALOGO.asisMin) || null; if(M && M[k]) return M[k]; }catch(e){}
  return { charla:10, difusion:15, capacitacion:60, induccion:60 }[k] || 30;
}
function _arcClaseEt(k){ for(var i=0;i<ARC_CLASES.length;i++) if(ARC_CLASES[i][0]===k) return ARC_CLASES[i][1]; return 'Otro'; }
function _arcClaseOk(k){ return ARC_CLASES.some(function(c){ return c[0]===k; }); }
function _arcFechaOk(s){ return /^\d{4}-\d{2}-\d{2}$/.test(String(s||'')); }
/* la nota de un escaneo, como la arma y la lee la app: fecha|clase|firmas[|pdfN|miniatura] */
function arcNotaEsc(f){
  var t=String((f && f.nota)||'').split('|');
  var pdf=/^pdf\d*$/.test(t[3]||'') || /\.pdf($|\?)/i.test(String((f && f.url)||''));
  return { fecha:_arcFechaOk(t[0]) ? t[0] : '', clase:_arcClaseOk(t[1]) ? t[1] : (t[1] ? 'otro' : 'charla'), firmas:parseInt(t[2], 10)||0,
           pdf:pdf, pags:pdf ? (parseInt(String(t[3]||'').slice(3), 10)||0) : 0, mini:(pdf && /^https?:\/\//i.test(t[4]||'')) ? t[4] : '' };
}
function _arcNotaEscTexto(n){
  return (n.fecha||'')+'|'+n.clase+'|'+(n.firmas||0)+(n.pdf ? '|pdf'+(n.pags||'')+'|'+(n.mini||'') : '');
}
/* el tipo de archivo, por su dirección (o, en los escaneos, por su nota) */
function _arcExt(u){ var p=String(u||'').split(/[?#]/)[0]; try{ p=decodeURIComponent(p); }catch(_d){} var m=p.match(/\.([a-z0-9]{2,5})$/i); return m ? m[1].toLowerCase() : ''; }
function _arcNuestro(u){ return /^data:/i.test(u||'') || /\/storage\/v1\/object\/public\//.test(String(u||'')); }
function arcTipo(f){
  var u=String((f && f.url)||'');
  if(!u) return 'nada';
  if(/^data:image\//i.test(u)) return 'img';
  if(/^data:application\/pdf/i.test(u)) return 'pdf';
  if(f.hoja==='asistencia') return arcNotaEsc(f).pdf ? 'pdf' : 'img';
  var e=_arcExt(u);
  if(e==='pdf') return 'pdf';
  if(/^(jpe?g|png|webp|gif|bmp|heic|heif)$/.test(e)) return 'img';
  if(/^(docx?|odt|rtf)$/.test(e)) return 'word';
  if(/^(xlsx?|xlsm|ods|csv)$/.test(e)) return 'excel';
  if(/^(pptx?|odp)$/.test(e)) return 'ppt';
  if(f.hoja==='fotos') return 'img';
  if(/^https?:\/\//i.test(u) && !_arcNuestro(u)) return 'enlace';
  return 'otro';
}
var ARC_TIPO_ET={ pdf:'PDF', img:'Foto', word:'Word', excel:'Excel', ppt:'PowerPoint', enlace:'Enlace', otro:'Archivo', nada:'Sin archivo' };
var ARC_TIPO_SIG={ pdf:'PDF', img:'JPG', word:'DOC', excel:'XLS', ppt:'PPT', enlace:'URL', otro:'ARCH', nada:'—' };
/* de qué carpeta es, cómo se llama, a qué grupo va, qué se puede hacer con él */
/* 09/10/2026 · el día de aquí de lo que trae hora («creado»): lo subido a las 10 p. m. de Lima ya es mañana en UTC, y el
   archivo mostraba mañana (como lo arregló fechaLarga en la lista de antes). Una fecha sola queda igual. */
function _arcDia(s){
  s=String(s||'');
  if(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s)){ var t=new Date(s); if(!isNaN(t)) return t.getFullYear()+'-'+dos(t.getMonth()+1)+'-'+dos(t.getDate()); }
  return s.slice(0,10);
}
function arcInfo(f){
  if(f._arc) return f._arc;
  var h=String(f.hoja||''), I={ tipo:arcTipo(f), fecha:_arcDia(f.creado), det:'', mini:'' };
  if(h==='asistencia'){
    var n=arcNotaEsc(f);
    I.k='esc'; I.key='esc:'+n.clase; I.t=_arcClaseEt(n.clase); I.g='Escaneos de la app'; I.esc=n;
    if(n.fecha) I.fecha=n.fecha;
    I.det=(n.firmas ? n.firmas+' firma'+(n.firmas===1?'':'s') : '')+(n.pdf && n.pags ? (n.firmas ? ' · ' : '')+n.pags+' página'+(n.pags===1?'':'s') : '');
    I.mini = n.pdf ? n.mini : (I.tipo==='img' ? f.url : '');
    I.editable=true;
  } else if(h==='fotos'){
    I.k='foto'; I.key='fotos'; I.t='Fotos de obra'; I.g='Fotos de obra'; I.mini=(I.tipo==='img' ? f.url : ''); I.editable=true;
  } else if(h.indexOf('inf8:')===0 && _arcInfoInf(f, I)){
    /* 23/11/2026 · el informe mensual (año › mes › sus 8 carpetas) */
  } else {
    var d=dcCarpetaDe(h);
    if(d.c){
      I.k='doc'; I.key=d.base; I.t=d.c.t; I.g=_dcGrupo(d.c); I.editable=true;
      if(d.c.mia && d.c.tr) I.tr=d.c.tr;       /* 28/10/2026 · la subcarpeta, con su camino («Permisos › Octubre») */
      if(d.base==='ma-informe' || d.base==='simulacro') I.det=d.sub;
      else if(d.base==='certificados' && h!=='certificados') I.det=String(d.t).replace(/^Certificados · /, '');
    } else if(d.propio){ I.k='propio'; I.key=h; I.t=d.t; I.g='Carteles QR propios'; I.editable=true; }
    else { I.k='otro'; I.key='~'+h; I.t=d.t; I.g='Otros'; I.editable=false; }
    if(I.tipo==='img') I.mini=f.url;
  }
  f._arc=I; return I;
}
function arcVisible(f){ var k=arcInfo(f).k; return !((k==='esc' && !ARC.cfg.escaneos) || (k==='foto' && !ARC.cfg.fotos)); }
function arcFila(id){ var x=null; (DC.filas||[]).forEach(function(f){ if(!x && String(f.id)===String(id)) x=f; }); return x; }
function _arcSeUne(f){ var t=arcInfo(f).tipo; return (t==='pdf' || t==='img') && !!f.url; }
function _arcSub(f){
  var I=arcInfo(f), p=[];
  p.push(I.k==='esc' ? 'Escaneo · '+I.t : (I.tr || I.t));
  if(I.det) p.push(I.det);
  if(I.fecha) p.push(fechaLarga(I.fecha));
  p.push(ARC_TIPO_ET[I.tipo]||'Archivo');
  var nt=_arcNotaCorta(f); if(nt) p.push(nt);
  if(I.inf && I.inf.de && I.inf.c==='otros'){ var dn=_arcInfDe(I.inf.de); if(dn) p.push('estaba en '+dn); }
  return p.join(' · ');
}
/* la nota de un documento, si es corta y es para leer («Versión 2», el lugar de la foto, «Unión de 5 documentos…») */
function _arcNotaCorta(f){
  if(!f || f.hoja==='asistencia' || !f.nota) return '';
  var t=String(f.nota).replace(/\s+/g, ' ').trim();
  return (t.length<=90 && !/^[\[{]/.test(t) && !/^\d{4}-\d{2}-\d{2}$/.test(t) && t.indexOf('|')<0 && !/^informe:/.test(t)) ? t : '';
}
function _arcIcono(f, chico){
  var I=arcInfo(f);
  if(I.mini) return '<img src="'+esc(I.mini)+'" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'arc-tipo '+I.tipo+'\',textContent:\''+ARC_TIPO_SIG[I.tipo]+'\'}))">';
  return '<span class="arc-tipo '+I.tipo+'">'+(I.tipo==='enlace' ? '🔗' : ARC_TIPO_SIG[I.tipo])+'</span>';
}

/* ── «qué se ve en la web»: lo decide el líder ───────────────────────────────────────────────────────── */
function arcCfgTraer(fresco){
  var oid=(YO.obra||{}).id;
  if(!fresco && ARC.cfgDe===oid && ARC.cfgLeida) return Promise.resolve(ARC.cfg);
  if(ARC.cfgPide && ARC.cfgDe===oid) return ARC.cfgPide;
  ARC.cfgDe=oid;
  var p=estadoLeerP(ARC_CLAVE).then(function(fila){
    if(ARC.cfgPide===p) ARC.cfgPide=null;
    if((YO.obra||{}).id!==oid) return ARC.cfg;
    var v=(fila && fila.valor && typeof fila.valor==='object') ? fila.valor : {};
    ARC.cfg={ escaneos:v.escaneos!==false, fotos:v.fotos===true, quien:String(v.quien||fila && fila.quien || ''), cuando:String(v.cuando||fila && fila.actualizado || '') };
    ARC.cfgLeida=true; return ARC.cfg;
  }, function(){ if(ARC.cfgPide===p) ARC.cfgPide=null; ARC.cfgLeida=true; return ARC.cfg; });
  ARC.cfgPide=p; return p;
}
function arcCfgAbrir(){
  if(!_arcJefe()) return;
  var c=ARC.cfg;
  var cuerpo='<p class="ayuda" style="margin:0 0 14px">Lo que el equipo guarda desde la app, ¿se ve también aquí, en la web? Lo decides tú, como líder de la obra.</p>'+
    '<label class="arc-sw" for="arc-cfg-esc"><input type="checkbox" id="arc-cfg-esc"'+(c.escaneos?' checked':'')+'>'+
      '<span><b>Escaneos de la app</b><small>Las hojas firmadas que el equipo escanea —charlas, ATS, inducciones, permisos…—, cada una en su carpeta.</small></span></label>'+
    '<label class="arc-sw" for="arc-cfg-fot"><input type="checkbox" id="arc-cfg-fot"'+(c.fotos?' checked':'')+'>'+
      '<span><b>Fotos de obra</b><small>Las fotos con fecha, hora y ubicación que el equipo guarda en la obra desde la cámara de la app.</small></span></label>'+
    '<p class="ayuda">En la app no cambia nada: cada cosa sigue en su carpeta. Esto decide solo lo que se muestra en la web.'+
      (c.quien ? ' Lo cambió por última vez '+esc(c.quien)+(c.cuando ? ', el '+esc(fechaLarga(c.cuando)) : '')+'.' : '')+'</p>'+
    '<div class="msg" id="arc-cfg-msg"></div>';
  abrirHoja('Qué se ve en la web', 'Archivo de la obra', cuerpo, '<button type="button" class="bt" id="arc-cfg-si">Guardar</button>', {sinFoco:true});
  $('arc-cfg-si').onclick=function(){
    var b=this, m=$('arc-cfg-msg'), v={ escaneos:!!$('arc-cfg-esc').checked, fotos:!!$('arc-cfg-fot').checked,
      quien:String((TOK && TOK.correo)||'').slice(0,80), cuando:new Date().toISOString() };
    b.disabled=true; m.className='msg gris'; m.textContent='Guardando…';
    estadoEscribirP(ARC_CLAVE, v).then(function(){
      ARC.cfg={ escaneos:v.escaneos, fotos:v.fotos, quien:v.quien, cuando:v.cuando }; ARC.cfgLeida=true; ARC.cfgDe=(YO.obra||{}).id;
      cerrarHoja(); toast('Listo: así se ve el archivo de la obra en la web');
      ARC.sel=[]; arcPintar(); try{ _dcPintarCola(); }catch(_c){}
    }, function(e){
      b.disabled=false; m.className='msg mal';
      m.textContent=(e===401 || e===403) ? 'Solo quien registró la empresa o su colíder puede cambiar esto.' : 'No se pudo guardar. Revisa tu conexión e inténtalo otra vez.';
    });
  };
}

/* ── las carpetas de la izquierda: solo las que tienen algo, en el orden de la app ───────────────────── */
function _arcOrdenGrupo(I){
  if(I.k==='esc') return 0;
  if(I.k==='foto') return 1;
  if(typeof DC_MIAS_G!=='undefined' && I.g===DC_MIAS_G) return 5;
  if(I.k==='doc') return _arcOrdenDeGrupo(I.g);
  return I.k==='propio' ? 900 : 950;
}
/* el lugar de un grupo de carpetas: el de las carpetas de siempre; los de las secciones del menú sin carpetas de siempre, después */
function _arcOrdenDeGrupo(g){
  for(var i=0;i<DC_CARPETAS.length;i++) if(_dcGrupo(DC_CARPETAS[i])===g) return 10+i;
  if(typeof DC_SUP_SECC!=='undefined') for(var j=0;j<DC_SUP_SECC.length;j++) if(DC_SUP_SECC[j].g===g) return 10+DC_CARPETAS.length+j;
  return 10+DC_CARPETAS.length+50;
}
function _arcOrdenItem(I){
  if(I.k==='esc'){ for(var i=0;i<ARC_CLASES.length;i++) if('esc:'+ARC_CLASES[i][0]===I.key) return i; return 99; }
  if(I.k==='doc'){
    if(/^mia-/.test(I.key) && typeof dcMias==='function'){ var M=dcMias(); for(var m=0;m<M.length;m++) if(M[m].h===I.key) return m; return 999; }
    for(var j=0;j<DC_CARPETAS.length;j++) if(DC_CARPETAS[j].h===I.key) return j; return 999;
  }
  return 0;
}
function _arcArbol(vis){
  var G={}, L=[], existe={};
  vis.forEach(function(f){
    var I=arcInfo(f), gg=_arcG(I);
    if(!G[gg]){ G[gg]={ g:gg, o:_arcGOrden(gg, I), items:[], por:{}, n:0 }; L.push(G[gg]); existe['g:'+gg]=1; }
    var g=G[gg]; g.n++;
    if(I.k==='inf' && !_arcModoEsc()) return;   /* sus años y sus meses se arman abajo */
    if(!g.por[I.key]){ g.por[I.key]={ key:I.key, t:_arcItemT(I), n:0, o:_arcOrdenCat(I), nivel:_arcNivelDe(I.key) }; g.items.push(g.por[I.key]); existe[I.key]=1; }
    g.por[I.key].n++;
  });
  /* 23/11/2026 · las 5 carpetas de seguridad salen siempre, aunque estén vacías (el orden no cambia y se puede soltar ahí) */
  if(!_arcModoEsc()) ARC_CATS.forEach(function(c, i){
    var gl=arcCatEt(c.k);
    if(!G[gl]){ G[gl]={ g:gl, o:1+i, items:[], por:{}, n:0, vacia:true }; L.push(G[gl]); existe['g:'+gl]=1; }
  });
  /* 23/11/2026 · el informe mensual: cada año y, adentro, sus meses (este y el anterior salen siempre) */
  if(!_arcModoEsc()){
    var gI=G[ARC_INF_G];
    if(!gI){ gI=G[ARC_INF_G]={ g:ARC_INF_G, o:8, items:[], por:{}, n:0, vacia:true }; L.push(gI); existe['g:'+ARC_INF_G]=1; }
    var porMes={}; vis.forEach(function(f){ var P=(arcInfo(f).k==='inf') ? arcInfo(f).inf : null; if(P) porMes[P.ym]=(porMes[P.ym]||0)+1; });
    var anios={};
    _arcInfMeses(vis).forEach(function(ym){
      var a=ym.slice(0, 4);
      if(!anios[a]){ anios[a]={ key:'inf:'+a, t:a, n:0, o:-(+a)*100, nivel:1 }; gI.items.push(anios[a]); existe['inf:'+a]=1; }
      anios[a].n+=porMes[ym]||0;
      gI.items.push({ key:'inf:'+ym, t:ARC_MESES[(+ym.slice(5, 7) || 1)-1], n:porMes[ym]||0, o:-(+a)*100+(13-(+ym.slice(5, 7))), nivel:2 }); existe['inf:'+ym]=1;
    });
  }
  /* 09/10/2026 · «Escaneos de la app» (y «Fotos de obra», si el líder las deja ver) salen aunque todavía no tengan nada:
     así se sabe dónde caen y, al abrirlas, cómo se llenan */
  if(_arcModoEsc() && ARC.cfg.escaneos && !G['Escaneos de la app']){ G['Escaneos de la app']={ g:'Escaneos de la app', o:0, items:[], por:{}, n:0, vacia:true }; L.push(G['Escaneos de la app']); existe['g:Escaneos de la app']=1; }
  if(_arcModoEsc() && ARC.cfg.fotos && !G['Fotos de obra']){ G['Fotos de obra']={ g:'Fotos de obra', o:1, items:[{ key:'fotos', t:'Fotos de obra', n:0, o:0 }], por:{}, n:0, vacia:true }; L.push(G['Fotos de obra']); existe['fotos']=1; existe['g:Fotos de obra']=1; }
  /* 13/10/2026 · «Mis carpetas»: todas, aunque estén vacías (se crean para llenarlas); y el grupo sale aunque todavía no
     haya ninguna, si el plan deja crearlas */
  if(!_arcModoEsc() && typeof dcMias==='function'){
    var M=dcMias();
    if(M.length || dcMiasPuede()){
      var gM=G[DC_MIAS_G];
      if(!gM){ gM=G[DC_MIAS_G]={ g:DC_MIAS_G, o:(_arcModoEsc() ? 5 : 9), items:[], por:{}, n:0, vacia:true, mias:true }; L.push(gM); existe['g:'+DC_MIAS_G]=1; }
      gM.mias=true;
    }
    /* 28/10/2026 · también las subcarpetas y las de las secciones del menú (en el grupo de su sección), aunque estén vacías */
    M.forEach(function(c){
      var Ic={ k:'doc', key:c.h, g:c.g }, gl=_arcG(Ic), gx=G[gl];
      if(!gx){
        if(gl===DC_MIAS_G && !gM) return;
        gx=G[gl]={ g:gl, o:(gl===DC_MIAS_G ? _arcGOrden(gl, Ic) : _arcGOrden(gl, Ic)), items:[], por:{}, n:0, vacia:true }; L.push(gx); existe['g:'+gl]=1;
      }
      if(gl===DC_MIAS_G) gx.mias=true; else gx.secc=true;
      /* las subcarpetas van pegadas a la suya: el lugar es el de la de más arriba, y adentro el del árbol */
      var top=c, nn=0; while(top && top.p && String(top.p).indexOf('s:')!==0 && nn++<10){ var up=dcMiasDe(top.p); if(!up) break; top=up; }
      var pu=_arcOrdenPuesto(top.h || ('mia-'+top.id));
      var oc=(gl===DC_MIAS_G || _arcModoEsc()) ? c.o : ((pu>-1 ? -10000+pu : 600+(+top.o||0))+((+c.o||0)-(+top.o||0))/1000);
      var tc=(!_arcModoEsc() && String(((ARC.orden5 && ARC.orden5.a) || {})[c.h]||'').trim()) || c.t;
      if(!gx.por[c.h]){ gx.por[c.h]={ key:c.h, t:tc, n:0, o:oc, nivel:c.nivel||1 }; gx.items.push(gx.por[c.h]); existe[c.h]=1; }
      else { gx.por[c.h].o=oc; gx.por[c.h].nivel=c.nivel||1; gx.por[c.h].t=tc; }
    });
  }
  L.sort(function(a, b){ return a.o-b.o || a.g.localeCompare(b.g, 'es'); });
  L.forEach(function(g){ g.items.sort(function(a, b){ return a.o-b.o || String(a.t).localeCompare(String(b.t), 'es', {sensitivity:'base'}); }); });
  return { grupos:L, existe:existe };
}
/* el nivel de una carpeta propia en el árbol (1 = la de arriba); las demás, 1 */
function _arcNivelDe(key){
  if(!/^mia-/.test(String(key||'')) || typeof dcMiasDe!=='function') return 1;
  var c=dcMiasDe(String(key).slice(4)); return (c && c.nivel) || 1;
}
/* ¿es de la app (escaneo o foto de obra)? En la pestaña «Escaneos y fotos» (DC.modo 'esc') solo sale eso */
function _arcDeLaApp(f){ var k=arcInfo(f).k; return k==='esc' || k==='foto'; }
function _arcModoEsc(){ return typeof DC!=='undefined' && DC && DC.modo==='esc'; }
/* lo que se ve en la web, siempre a la vista: el líder lo cambia aquí mismo; los demás ven quién lo decide */
function _arcFranjaWeb(){
  var c=ARC.cfg, j=_arcJefe();
  return '<div class="arc-web" id="arc-web"><span class="arc-web-t">En la web se ven:</span>'+
    '<span class="arc-chip '+(c.escaneos ? 'si' : 'no')+'">'+(c.escaneos ? '✓' : '✕')+' Escaneos de la app</span>'+
    '<span class="arc-chip '+(c.fotos ? 'si' : 'no')+'">'+(c.fotos ? '✓' : '✕')+' Fotos de obra</span>'+
    (j ? '<button type="button" class="bt sec chico" id="arc-web-b">Cambiar</button>' : '<span class="arc-web-q">Lo decide el líder de la obra</span>')+'</div>';
}
function _arcDeCarpeta(f){
  var I=arcInfo(f);
  if(String(ARC.carpeta).indexOf('inf:')===0) return _arcInfCalza(f);
  return ARC.carpeta==='*' || I.key===ARC.carpeta || ('g:'+_arcG(I))===ARC.carpeta;
}
function _arcCalza(f){
  var q=_dcNorm(ARC.buscar); if(!q) return true;
  var I=arcInfo(f), t=_dcNorm([f.nombre, I.t, I.det, I.g, ARC_TIPO_ET[I.tipo], _arcNotaCorta(f)].join(' '));
  return q.split(' ').every(function(p){ return t.indexOf(p)>-1; });
}
function _arcClaveFecha(f){ return arcInfo(f).fecha+'|'+String(f.creado||''); }
function _arcOrdenar(L){
  var o=ARC.orden, nom=function(a, b){ return String(a.nombre||'').localeCompare(String(b.nombre||''), 'es', {sensitivity:'base', numeric:true}); };
  L.sort(function(a, b){
    if(o==='nombre') return nom(a, b);
    if(o==='carpeta') return arcInfo(a).t.localeCompare(arcInfo(b).t, 'es', {sensitivity:'base'}) || nom(a, b);
    var x=_arcClaveFecha(a), y=_arcClaveFecha(b);
    return o==='viejo' ? (x<y ? -1 : x>y ? 1 : 0) : (x<y ? 1 : x>y ? -1 : 0);
  });
  return L;
}
function _arcNombreCarpeta(k, A){
  if(k==='*') return _arcModoEsc() ? 'Todos los escaneos y fotos' : 'Todo el archivo';
  if(k.indexOf('g:')===0) return k.slice(2);
  var t=k; A.grupos.forEach(function(g){ g.items.forEach(function(it){ if(it.key===k) t=it.t; }); }); return t;
}

/* ── la vista ─────────────────────────────────────────────────────────────────────────────────────────── */
function arcPintar(){
  var t=$('t-docs'); if(!t) return;
  _arcCss();
  /* lo que llega por detrás (otro celular que sube algo) repinta: el menú abierto sigue si su fila sigue, y quien
     escribía en «Buscar» no pierde el cursor */
  if(ARC.menu && !arcFila(ARC.menu.id)) _arcMenuCerrar();
  var ae=document.activeElement, busca=(ae && ae.id==='arc-buscar') ? [ae.selectionStart, ae.selectionEnd] : null;
  var mEsc=_arcModoEsc(), todas=(DC.filas||[]).filter(function(f){ return !mEsc || _arcDeLaApp(f); }), vis=todas.filter(arcVisible), ocE=0, ocF=0;
  todas.forEach(function(f){ if(arcVisible(f)) return; if(arcInfo(f).k==='esc') ocE++; else ocF++; });
  /* 23/11/2026 · «Abrir la carpeta» desde el informe guardado */
  if(window.ARC_IR && !mEsc){ ARC.carpeta=String(window.ARC_IR); ARC.infRuta=Array.isArray(window.ARC_RUTA) ? window.ARC_RUTA : []; window.ARC_IR=null; window.ARC_RUTA=null; }
  /* 23/11/2026 · «Informe mensual» abre el año en curso */
  if(ARC.carpeta==='g:'+ARC_INF_G && !mEsc){ ARC.carpeta='inf:'+new Date().getFullYear(); ARC.infRuta=[]; }
  var A=_arcArbol(vis); ARC._A=A;
  /* 29/12/2026 · la que se pidió desde «Buscar»: se abre cuando llegan los documentos (CARGO-WEB) */
  if(window.ARC_PIDE && A.existe[window.ARC_PIDE]){ ARC.carpeta=window.ARC_PIDE; window.ARC_PIDE=null; }
  if(ARC.carpeta!=='*' && !A.existe[ARC.carpeta]) ARC.carpeta='*';
  var ids={}; vis.forEach(function(f){ ids[String(f.id)]=1; });
  ARC.sel=ARC.sel.filter(function(id){ return ids[id]; });
  var nE=vis.filter(function(f){ return arcInfo(f).k==='esc'; }).length, nF=vis.filter(function(f){ return arcInfo(f).k==='foto'; }).length;
  var sub=vis.length+' '+(vis.length===1 ? 'archivo' : 'archivos')+(nE ? ' · '+nE+' '+(nE===1?'escaneo':'escaneos') : '')+(nF ? ' · '+nF+' '+(nF===1?'foto':'fotos')+' de obra' : '');
  var h='<div class="arc-cab"><div><h2>'+(mEsc ? 'Escaneos y fotos de la app' : 'Archivo de la obra')+'</h2><p class="sub" id="arc-cuantos">'+esc(sub)+'</p></div>'+
        '<div class="arc-cab-acc">'+(mEsc ? '' : '<button type="button" class="bt sec chico" id="arc-orden5" title="En cuál de las 5 carpetas de seguridad va cada carpeta">🗂️ Ordenar carpetas</button>')+
        '<button type="button" class="bt sec chico" onclick="abrirPdfVentana()" title="Se abre en otra ventana: sigue abierta aunque cierres el portal">📄 Herramientas PDF: dividir, unir, foliar…</button>'+
        '<button type="button" class="bt chico" id="arc-unir" title="Une PDF y fotos en un solo PDF, en el orden que elijas">⧉ Unir en un PDF</button>'+
        (_arcJefe() ? '<button type="button" class="bt sec chico" id="arc-cfg">⚙ Qué se ve en la web</button>' : '')+'</div></div>';
  h+=_arcFranjaWeb();
  if(_arcJefe() && (ocE || ocF)){
    var q=[]; if(ocE) q.push(ocE+' '+(ocE===1?'escaneo':'escaneos')); if(ocF) q.push(ocF+' '+(ocF===1?'foto':'fotos')+' de obra');
    var n1=(ocE+ocF===1), fem=!ocE;
    h+='<div class="aviso ojo arc-oculto" id="arc-oculto"><span><b>'+esc(q.join(' y '))+'</b> '+(fem ? (n1?'guardada':'guardadas') : (n1?'guardado':'guardados'))+
       ' desde la app no se '+(n1?'muestra':'muestran')+' en la web: así lo dejaste. En la app '+(n1?'sigue':'siguen')+' en su carpeta.</span>'+
       '<button type="button" class="bt sec chico" id="arc-oculto-b">Cambiar</button></div>';
  }
  /* las carpetas: a la izquierda en la computadora, un menú en el celular */
  var tTodo=mEsc ? 'Todos los escaneos y fotos' : 'Todo el archivo';
  var arbol='<button type="button" class="arc-c g-todo'+(ARC.carpeta==='*'?' on':'')+'" data-k="*"><span>'+tTodo+'</span><small>'+vis.length+'</small></button>';
  var menu='<option value="*">'+tTodo+' ('+vis.length+')</option>';
  A.grupos.forEach(function(g){
    var solo=!g.mias && !g.secc && (g.items.length===1 && g.items[0].t===g.g);
    if(solo){
      var it0=g.items[0];
      arbol+='<button type="button" class="arc-c arc-solo'+(ARC.carpeta===it0.key?' on':'')+'" data-k="'+esc(it0.key)+'"><span>'+esc(it0.t)+'</span><small>'+it0.n+'</small></button>';
      menu+='<option value="'+esc(it0.key)+'"'+(ARC.carpeta===it0.key?' selected':'')+'>'+esc(it0.t)+' ('+it0.n+')</option>';
      return;
    }
    /* 23/11/2026 · cada carpeta de seguridad se despliega o se guarda (▸/▾); la abierta, siempre desplegada */
    var pleg=_arcPlegada(g);
    arbol+='<div class="arc-gw'+(pleg ? ' plegada' : '')+'"><div class="arc-gh">'+
      (mEsc ? '' : '<button type="button" class="arc-plie" data-plie="'+esc(g.g)+'" aria-expanded="'+(pleg ? 'false' : 'true')+'" aria-label="'+(pleg ? 'Desplegar' : 'Guardar')+' «'+esc(g.g)+'»">'+(pleg ? '▸' : '▾')+'</button>')+
      '<button type="button" class="arc-c arc-g'+(ARC.carpeta==='g:'+g.g?' on':'')+(g.vacia?' vacia':'')+'" data-k="g:'+esc(g.g)+'" title="Todo lo de «'+esc(g.g)+'»"><span>'+esc(g.g)+'</span><small>'+g.n+'</small></button></div><div class="arc-gi">';
    menu+='<optgroup label="'+esc(g.g)+'"><option value="g:'+esc(g.g)+'"'+(ARC.carpeta==='g:'+g.g?' selected':'')+'>Todo · '+esc(g.g)+' ('+g.n+')</option>';
    g.items.forEach(function(it){
      /* 28/10/2026 · las subcarpetas, con sangría */
      var nv=Math.min(3, Math.max(1, it.nivel||1));
      arbol+='<button type="button" class="arc-c'+(nv>1 ? ' arc-n'+nv : '')+(ARC.carpeta===it.key?' on':'')+'" data-k="'+esc(it.key)+'" data-nivel="'+nv+'">'+(nv>1 ? '<i class="arc-sub" aria-hidden="true">└</i>' : '')+'<span>'+esc(it.t)+'</span><small>'+it.n+'</small></button>';
      menu+='<option value="'+esc(it.key)+'"'+(ARC.carpeta===it.key?' selected':'')+'>'+(nv>1 ? new Array(nv).join('\u00a0\u00a0')+'└ ' : '')+esc(it.t)+' ('+it.n+')</option>';
    });
    arbol+='</div></div>';
    menu+='</optgroup>';
  });
  h+='<div class="arc-cuerpo"><nav class="arc-arbol" id="arc-arbol" aria-label="Carpetas">'+arbol+'</nav>'+
     '<div class="arc-lista"><div class="arc-m"><label for="arc-carpeta-m">Carpeta</label><select id="arc-carpeta-m">'+menu+'</select></div>'+
       '<div id="arc-mias" hidden></div>'+
       '<div class="arc-barra"><label class="arc-todos" for="arc-todos"><input type="checkbox" id="arc-todos"> Todos</label>'+
         '<button type="button" class="bt sec chico" id="arc-btn-todos" style="margin-left:2px">Seleccionar todo</button>'+
         (!mEsc && !/^mia-/.test(ARC.carpeta) && _arcCarpetaMovible(ARC.carpeta) ? '<button type="button" class="bt sec chico" id="arc-mv-carpeta" title="Llevar esta carpeta, con sus documentos, a otro sector o dentro de otra carpeta">📂 Mover carpeta</button>' : '')+
         '<input type="search" id="arc-buscar" placeholder="Buscar por nombre o carpeta" aria-label="Buscar en el archivo" value="'+esc(ARC.buscar)+'">'+
         '<select id="arc-orden" aria-label="Ordenar">'+[['nuevo','Más nuevos primero'], ['viejo','Más antiguos primero'], ['nombre','Por nombre (A-Z)'], ['carpeta','Por carpeta']].map(function(o){
           return '<option value="'+o[0]+'"'+(ARC.orden===o[0]?' selected':'')+'>'+o[1]+'</option>'; }).join('')+'</select></div>'+
       '<div id="arc-sel"></div><div id="arc-filas"></div><div class="arc-pie" id="arc-pie" hidden></div></div></div>';
  t.innerHTML=h;
  if($('arc-cfg')) $('arc-cfg').onclick=arcCfgAbrir;
  if($('arc-orden5')) $('arc-orden5').onclick=arcOrdenAbrir;
  if($('arc-mv-carpeta')) $('arc-mv-carpeta').onclick=function(){ arcMoverCarpeta(ARC.carpeta); };
  if($('arc-oculto-b')) $('arc-oculto-b').onclick=arcCfgAbrir;
  if($('arc-web-b')) $('arc-web-b').onclick=arcCfgAbrir;
  /* «Unir» con lo marcado (PDF y fotos); sin nada marcado, se eligen dentro */
  $('arc-unir').onclick=function(){
    var ids=ARC.sel.filter(function(id){ var f=arcFila(id); return f && _arcSeUne(f); });
    arcUnirAbrir(ids, { elegir:!ids.length });
  };
  Array.prototype.forEach.call(t.querySelectorAll('#arc-arbol [data-plie]'), function(b){
    b.onclick=function(){ _arcPlegar(b.getAttribute('data-plie')); };
  });
  _arcSoltarEn(t.querySelectorAll('#arc-arbol .arc-c[data-k]'));
  Array.prototype.forEach.call(t.querySelectorAll('#arc-arbol [data-k]'), function(b){
    b.onclick=function(){ var k=b.getAttribute('data-k'); ARC.carpeta=k; ARC.infRuta=[]; arcPintar(); try{ $('arc-arbol').querySelector('[data-k="'+k.replace(/"/g, '\\"')+'"]').focus(); }catch(_f){} };
  });
  $('arc-carpeta-m').onchange=function(){ ARC.carpeta=this.value; ARC.infRuta=[]; arcPintar(); };
  var tB=null;
  $('arc-buscar').oninput=function(){ var v=this.value; if(tB) clearTimeout(tB); tB=setTimeout(function(){ ARC.buscar=v; _arcPintarLista(); }, 140); };
  $('arc-orden').onchange=function(){ ARC.orden=this.value; _arcPintarLista(); };
  $('arc-todos').onchange=function(){
    var on=this.checked;
    if(on) ARC.vista.forEach(function(id){ if(ARC.sel.indexOf(id)<0) ARC.sel.push(id); });
    else ARC.sel=ARC.sel.filter(function(id){ return ARC.vista.indexOf(id)<0; });
    _arcPintarLista();
  };
  if($('arc-btn-todos')) $('arc-btn-todos').onclick=function(){
    var c=$('arc-todos');
    if(c){
      c.checked=!c.checked;
      var on=c.checked;
      if(on) ARC.vista.forEach(function(id){ if(ARC.sel.indexOf(id)<0) ARC.sel.push(id); });
      else ARC.sel=ARC.sel.filter(function(id){ return ARC.vista.indexOf(id)<0; });
      _arcPintarLista();
    }
  };
  var F=$('arc-filas');
  F.addEventListener('click', function(ev){
    var b=ev.target.closest ? ev.target.closest('[data-acc]') : null; if(!b) return;
    var li=b.closest('[data-id]'); if(!li) return;
    var id=li.getAttribute('data-id'), acc=b.getAttribute('data-acc');
    if(acc==='ver') arcVer(id); else if(acc==='menu') _arcMenuAbrir(b, id);
  });
  F.addEventListener('change', function(ev){
    var c=ev.target; if(!c || !c.classList || !c.classList.contains('arc-ck')) return;
    var id=c.getAttribute('data-ck'), i=ARC.sel.indexOf(id);
    if(c.checked && i<0) ARC.sel.push(id); if(!c.checked && i>-1) ARC.sel.splice(i, 1);
    var li=c.closest('[data-id]'); if(li) li.classList.toggle('sel', c.checked);
    _arcPintarSel(); _arcPintarTodos();
  });
  _arcPintarLista();
  _arcMiasBarra();
  if(_arcEnInf()) _arcInfExplorador();
  /* también se suelta en las carpetas de arriba (las tarjetas y la ruta) */
  try{ var cm=$('arc-mias'); if(cm) _arcSoltarEn(cm.querySelectorAll('.arc-sub-a, .arc-migas [data-k], .arc-migas [data-ik]')); }catch(_s){}
  if(busca){ var bi=$('arc-buscar'); try{ bi.focus(); bi.setSelectionRange(busca[0], busca[1]); }catch(_b){} }
}
/* 5/11/2026 · V7.10 · Módulo 6 (Marcelo): «muestra una barra de ruta arriba (📁 Documentos raíz › 📂 02. Seguridad › 📂 Charlas
   Firmadas)» y «dentro de cualquier carpeta, primero la cuadrícula de sus subcarpetas (con ⋮ en cada una: ✏️ Cambiar nombre,
   🎨 Cambiar color/etiqueta, 📂 Mover dentro de otra carpeta o 🗑️ Eliminar), y debajo los archivos de esa carpeta». */
function _arcMigas(X, S, F){
  var cad=[], x=X, n=0;
  while(x && n++<10){ cad.unshift(x); x=(x.p && x.p.indexOf('s:')!==0) ? dcMiasDe(x.p) : null; }
  var S2=X ? (X.sec ? _dcSecc(X.sec) : null) : S, g=S2 ? S2.g : DC_MIAS_G;
  /* 23/11/2026 · la ruta pasa por su carpeta de seguridad (la de más arriba de la cadena) */
  if(!_arcModoEsc()){ var x0=cad.length ? cad[0] : null; g=x0 ? _arcG({ k:'doc', key:'mia-'+x0.id, g:x0.g }) : (F ? _arcG({ k:'doc', key:F.h, g:F.g }) : g); }
  var P=[['*', '📁 Documentos'], ['g:'+g, '📂 '+g]];
  if(F && !X) P.push([F.h, '📂 '+F.t]);
  cad.forEach(function(c2){ P.push(['mia-'+c2.id, '📂 '+c2.t]); });
  return '<nav class="arc-migas" aria-label="Dónde estás">'+P.map(function(q, i){
    return (i ? '<span aria-hidden="true">›</span>' : '')+(i===P.length-1 ? '<b aria-current="page">'+esc(q[1])+'</b>' :
      '<button type="button" data-k="'+esc(q[0])+'">'+esc(q[1])+'</button>'); }).join('')+'</nav>';
}
function _arcSubsHTML(L){
  if(!L || !L.length) return '';
  return '<div class="arc-subs" id="arc-subs">'+L.map(function(x){
    var col=dcMiasColorHex(x.col||''), n=dcMiasDocs(x.id), hs=dcMiasHijas(x.id).length;
    return '<div class="arc-sub-c"'+(col ? ' style="--arc-col:'+col+'"' : '')+'><button type="button" class="arc-sub-a" data-k="mia-'+esc(x.id)+'"><span>📂 '+esc(x.t)+'</span>'+
      '<small>'+n+' '+(n===1 ? 'documento' : 'documentos')+(hs ? ' · '+hs+' '+(hs===1 ? 'subcarpeta' : 'subcarpetas') : '')+'</small></button>'+
      (dcMiasPuede() ? '<button type="button" class="arc-sub-m" data-mia-m="'+esc(x.id)+'" aria-label="Opciones de «'+esc(x.t)+'»" aria-haspopup="menu">⋮</button>' : '')+'</div>';
  }).join('')+'</div>';
}
function _arcMiaMenu(b, id){
  var X=dcMiasDe(id); if(!X) return;
  var pop=$('arc-mia-pop'); if(pop) pop.remove();
  pop=document.createElement('div'); pop.id='arc-mia-pop'; pop.className='arc-pop'; pop.setAttribute('role', 'menu');
  pop.innerHTML=[['nombre', '✏️ Cambiar nombre'], ['color', '🎨 Cambiar color/etiqueta'], ['mover', '📂 Mover carpeta'], ['quita', '🗑️ Eliminar']].map(function(o){
    return '<button type="button" role="menuitem" data-q="'+o[0]+'">'+o[1]+'</button>'; }).join('');
  document.body.appendChild(pop);
  var r=b.getBoundingClientRect();
  pop.style.top=(r.bottom+window.scrollY+4)+'px'; pop.style.left=Math.max(8, Math.min(window.innerWidth-250, r.right+window.scrollX-240))+'px';
  var cerrar=function(){ pop.remove(); document.removeEventListener('click', fuera, true); document.removeEventListener('keydown', tecla, true); };
  var fuera=function(ev){ if(!pop.contains(ev.target) && ev.target!==b) cerrar(); };
  var tecla=function(ev){ if(ev.key==='Escape'){ ev.stopPropagation(); cerrar(); try{ b.focus(); }catch(_f){} } };
  setTimeout(function(){ document.addEventListener('click', fuera, true); document.addEventListener('keydown', tecla, true); }, 0);
  pop.onclick=function(ev){ var q=ev.target.closest ? ev.target.closest('[data-q]') : null; if(!q) return; cerrar(); _arcMiaAccion(X, q.getAttribute('data-q')); };
  try{ pop.querySelector('button').focus(); }catch(_f){}
}
function _arcMiaAccion(X, q){
  function falla(e){ toast(typeof e==='string' && e!=='nada' ? e : 'No se pudo guardar. Revisa tu conexión.'); }
  if(q==='nombre') preguntar('Cambiar el nombre', 'Los documentos se quedan donde están.', { etiqueta:'Nombre', maximo:60, valor:X.t, minimo:2, corto:'Escribe el nombre de la carpeta.' }).then(function(n){
    if(!n) return; dcMiasRenombrar(X.id, n).then(function(){ arcPintar(); toast('Listo: ahora se llama «'+String(n).trim()+'».'); }, falla); });
  if(q==='quita'){
    if(dcMiasHijas(X.id).length){ toast('«'+X.t+'» tiene subcarpetas: quita primero las de adentro.'); return; }
    if(dcMiasDocs(X.id)){ toast('«'+X.t+'» tiene documentos: muévelos a otra carpeta o quítalos primero.'); return; }
    confirmar('¿Quitar «'+X.t+'»?', 'Está vacía. Se quita de la web y de la app.', { si:'Sí, quitarla', mal:true }).then(function(ok){
      if(!ok) return;
      dcMiasQuitar(X.id).then(function(){ if(ARC.carpeta==='mia-'+X.id) ARC.carpeta=X.p ? (X.p.indexOf('s:')===0 ? 'g:'+X.g : 'mia-'+X.p) : 'g:'+DC_MIAS_G; arcPintar(); toast('Carpeta quitada.'); }, falla); });
  }
  if(q==='color'){
    abrirHoja('Color · '+X.t, 'Para encontrarla rápido: el color sale en su borde', '<div class="arc-cols">'+DC_MIAS_COLORES.map(function(c){
      return '<label class="chk"><input type="radio" name="arc-col" value="'+esc(c[0])+'"'+((X.col||'')===c[0] ? ' checked' : '')+'><span><i class="arc-col-m" style="background:'+(c[2] || 'transparent')+'"></i> '+esc(c[1])+'</span></label>'; }).join('')+'</div>',
      '<button type="button" class="bt" id="arc-col-ok">Guardar</button>', {sinFoco:true});
    $('arc-col-ok').onclick=function(){ var v=(document.querySelector('input[name=arc-col]:checked') || {}).value || '';
      dcMiasColor(X.id, v).then(function(){ cerrarHoja(); arcPintar(); toast('Listo: el color quedó.'); }, function(e){ if(e==='nada'){ cerrarHoja(); return; } falla(e); }); };
  }
  if(q==='mover'){
    arcMoverCarpeta(X.id);
  }
}
/* la barra de las carpetas propias (28/10/2026: también en las secciones del menú y dentro de cada carpeta, con sus
   subcarpetas): con «Mis carpetas», una sección del menú o una carpeta propia abierta */
function _arcMiasBarra(){
  var c=$('arc-mias'); if(!c) return;
  var k=String(ARC.carpeta||''), enMias=(typeof DC_MIAS_G!=='undefined') && k==='g:'+DC_MIAS_G;
  var S=(k.indexOf('g:')===0 && typeof _dcSeccDeGrupo==='function') ? _dcSeccDeGrupo(k.slice(2)) : null;
  var X=(/^mia-/.test(k) && typeof dcMiasDe==='function') ? dcMiasDe(k.slice(4)) : null;
  /* una carpeta de siempre de una de esas secciones (por ejemplo «Difusiones»): también se le agrega una al lado */
  var F=null;
  if(!S && !X && k.indexOf(':')<0 && typeof _dcCarpeta==='function' && typeof _dcSeccDeGrupo==='function'){ var cc=_dcCarpeta(k); if(cc && !cc.mia){ S=_dcSeccDeGrupo(_dcGrupo(cc)); if(S) F=cc; } }
  /* 23/11/2026 · una de las 5 carpetas de seguridad abierta: «＋ Nueva carpeta» aquí mismo (queda en esta) */
  var C=null;
  if(!S && !X && !enMias && k.indexOf('g:')===0 && !_arcModoEsc()) ARC_CATS.forEach(function(x){ if(arcCatEt(x.k)===k.slice(2)) C=x; });
  if(C){
    if(typeof dcMiasPuede!=='function' || !dcMiasPuede()){ c.innerHTML=''; c.hidden=true; return; }
    c.hidden=false;
    /* sus carpetas propias de primer nivel, como en Windows: cada una con su ⋮ */
    var propias=dcMias().filter(function(x){ return x.nivel===1 && _arcCatClave({ k:'doc', key:x.h, g:x.g })===C.k; });
    c.innerHTML='<div class="arc-mias"><button type="button" class="bt chico" id="arc-cat-nueva">＋ Nueva carpeta en «'+esc(arcCatEt(C.k))+'»</button>'+
      '<span class="arc-mias-t">Sale también en la app, en «Mis carpetas». Si después quieres que se vea en otra, «🗂️ Ordenar carpetas».</span></div>'+_arcSubsHTML(propias);
    c.onclick=function(ev){
      var b=ev.target.closest ? ev.target.closest('[data-k],[data-mia-m],[data-mia-mv]') : null; if(!b || !c.contains(b)) return;
      if(b.hasAttribute('data-mia-mv')){ arcMoverCarpeta(b.getAttribute('data-mia-mv')); return; }
      if(b.hasAttribute('data-mia-m')){ _arcMiaMenu(b, b.getAttribute('data-mia-m')); return; }
      ARC.carpeta=b.getAttribute('data-k'); arcPintar();
    };
    $('arc-cat-nueva').onclick=function(){ arcMiasNueva('', C.k); };
    return;
  }
  if(_arcModoEsc() || !(enMias || S || X)){ c.innerHTML=''; c.hidden=true; return; }
  c.hidden=false;
  /* V7.10 · la ruta (📁 Documentos › 📂 la sección › 📂 la carpeta…) y, adentro, primero sus subcarpetas (cada una con su ⋮) */
  var mg=_arcMigas(X, S, F), subs=F ? '' : _arcSubsHTML(dcMiasHijas(X ? X.id : (S ? 's:'+S.k : '')));
  c.onclick=function(ev){
    var b=ev.target.closest ? ev.target.closest('[data-k],[data-mia-m],[data-mia-mv]') : null; if(!b || !c.contains(b)) return;
    if(b.hasAttribute('data-mia-mv')){ arcMoverCarpeta(b.getAttribute('data-mia-mv')); return; }
    if(b.hasAttribute('data-mia-m')){ _arcMiaMenu(b, b.getAttribute('data-mia-m')); return; }
    ARC.carpeta=b.getAttribute('data-k'); arcPintar();
  };
  if(!dcMiasPuede()){
    c.innerHTML=mg+'<div class="arc-mias"><span class="arc-mias-t">🔒 Crear, nombrar y ordenar tus propias carpetas (y sus subcarpetas): desde el plan Gestión SST. Lo que ya tienen adentro se sigue viendo.</span></div>'+subs;
    return;
  }
  var h=mg+'<div class="arc-mias">';
  if(X){
    var her=dcMiasHijas(X.p), i=-1; her.forEach(function(x, j){ if(x.id===X.id) i=j; });
    h+=(X.nivel<DC_MIAS_NIVELES ? '<button type="button" class="bt chico" data-mia="sub">＋ Subcarpeta</button>' : '')+
       '<button type="button" class="bt sec chico" data-mia="nombre">Cambiar el nombre</button>'+
       '<button type="button" class="bt sec chico" data-mia="color">🎨 Color</button>'+
       '<button type="button" class="bt sec chico" data-mia="mover">📂 Mover</button>'+
       '<button type="button" class="bt sec chico" data-mia="sube" aria-label="Subir la carpeta"'+(i<=0 ? ' disabled' : '')+'>↑</button>'+
       '<button type="button" class="bt sec chico" data-mia="baja" aria-label="Bajar la carpeta"'+(i<0 || i===her.length-1 ? ' disabled' : '')+'>↓</button>'+
       '<button type="button" class="bt sec chico" data-mia="quita">Quitar la carpeta</button>';
  } else if(S){
    h+='<button type="button" class="bt chico" data-mia="nueva">＋ Nueva carpeta en «'+esc(S.n)+'»</button>'+
       '<span class="arc-mias-t">Sale también en la app, en «Mis carpetas», dentro de «'+esc(S.n)+'».</span>';
  } else {
    var M=dcMiasHijas('');
    h+='<button type="button" class="bt chico" data-mia="nueva">＋ Nueva carpeta</button>'+
       '<span class="arc-mias-t">'+(M.length ? 'Abre una para crearle subcarpetas, cambiarle el nombre, ordenarla o quitarla.' :
         'Tus propias carpetas, con el nombre que quieras, y dentro de cada una sus subcarpetas. Lo que subas con una abierta va a ella, y salen también en la app.')+'</span>';
  }
  c.innerHTML=h+'</div>'+subs;
  function falla(e){ toast(typeof e==='string' && e!=='nada' ? e : 'No se pudo guardar. Revisa tu conexión.'); }
  Array.prototype.forEach.call(c.querySelectorAll('[data-mia]'), function(b){
    b.onclick=function(){
      var q=b.getAttribute('data-mia');
      if(q==='nueva'){ arcMiasNueva(S ? 's:'+S.k : ''); return; }
      if(!X) return;
      if(q==='sub'){ arcMiasNueva(X.id); return; }
      if(q==='color' || q==='mover'){ _arcMiaAccion(X, q); return; }
      if(q==='nombre') preguntar('Cambiar el nombre', 'Los documentos se quedan donde están.', { etiqueta:'Nombre', maximo:60, valor:X.t, minimo:2, corto:'Escribe el nombre de la carpeta.' }).then(function(n){
        if(!n) return; dcMiasRenombrar(X.id, n).then(function(){ arcPintar(); toast('Listo: ahora se llama «'+String(n).trim()+'».'); }, falla); });
      if(q==='sube' || q==='baja') dcMiasMover(X.id, q==='sube' ? -1 : 1).then(function(){ arcPintar(); }, falla);
      if(q==='quita'){
        if(dcMiasHijas(X.id).length){ toast('«'+X.t+'» tiene subcarpetas: quita primero las de adentro.'); return; }
        if(dcMiasDocs(X.id)){ toast('«'+X.t+'» tiene documentos: muévelos a otra carpeta o quítalos primero.'); return; }
        confirmar('¿Quitar «'+X.t+'»?', 'Está vacía. Se quita de la web y de la app.', { si:'Sí, quitarla', mal:true }).then(function(ok){
          if(!ok) return;
          dcMiasQuitar(X.id).then(function(){ ARC.carpeta=X.p ? (X.p.indexOf('s:')===0 ? 'g:'+X.g : 'mia-'+X.p) : 'g:'+DC_MIAS_G; arcPintar(); toast('Carpeta quitada.'); }, falla); });
      }
    };
  });
}
/* «Nueva carpeta»: su nombre y dónde va (Mis carpetas, dentro de otra, o una sección del menú del supervisor) */
function arcMiasNueva(pDef, cat){
  pDef=String(pDef||'');
  var M=dcMias(), ops=[['', 'Mis carpetas']];
  M.forEach(function(c){ if(c.nivel<DC_MIAS_NIVELES) ops.push([c.id, (c.sec ? (_dcSecc(c.sec)||{}).g+' › ' : 'Mis carpetas › ')+c.tr]); });
  var secs=DC_SUP_SECC.map(function(S){ return ['s:'+S.k, S.g]; });
  var opt=function(x){ return '<option value="'+esc(x[0])+'"'+(x[0]===pDef ? ' selected' : '')+'>'+esc(x[1])+'</option>'; };
  var cuerpo='<div class="campo"><label for="arcmn-n">Nombre</label><input id="arcmn-n" maxlength="60" autocomplete="off" placeholder="Permisos de trabajo de octubre"></div>'+
    '<div class="campo"><label for="arcmn-p">Dónde va</label><select id="arcmn-p"><optgroup label="Mis carpetas">'+ops.map(opt).join('')+'</optgroup>'+
    '<optgroup label="En una sección de siempre">'+secs.map(opt).join('')+'</optgroup></select></div>'+
    '<p class="ayuda" style="margin:0">Sale en la web y en la app de todo el equipo. Dentro de una carpeta, es su subcarpeta (hasta 3 niveles).</p>'+
    '<div class="msg" id="arcmn-msg"></div>';
  abrirHoja('Nueva carpeta', 'Carpetas de la obra', cuerpo, '<button type="button" class="bt" id="arcmn-si">Crear</button>', {sinFoco:true});
  /* sin quitarle el foco a un campo de esta hoja en el que ya se está escribiendo */
  setTimeout(function(){ try{ var a=document.activeElement; if(!(a && /^arcmn-/.test(a.id||''))) $('arcmn-n').focus(); }catch(_f){} }, 30);
  $('arcmn-n').onkeydown=function(ev){ if(ev.key==='Enter'){ ev.preventDefault(); $('arcmn-si').click(); } };
  $('arcmn-si').onclick=function(){
    var b=this, m=$('arcmn-msg'), n=String($('arcmn-n').value||'').replace(/\s+/g,' ').trim(), p=String($('arcmn-p').value||'');
    if(n.length<2){ m.className='msg mal'; m.textContent='Escribe el nombre de la carpeta.'; $('arcmn-n').focus(); return; }
    b.disabled=true; m.className='msg gris'; m.textContent='Creando…';
    dcMiasNueva(n, p).then(function(nid){
      /* 23/11/2026 · creada desde una de las 5 (y no dentro de otra ni de una sección): queda en esa */
      var fija=(cat && !p && _arcCatDe(cat)) ? arcOrdenTraer().then(function(v){
        var w={ v:1, m:JSON.parse(JSON.stringify(v.m||{})), n:JSON.parse(JSON.stringify(v.n||{})) }; w.m['mia-'+nid]=cat;
        return estadoEscribirP(ARC_ORDEN_CLAVE, w).then(function(){ ARC.orden5=w; }, function(){});
      }) : Promise.resolve();
      return fija.then(function(){
        cerrarHoja(); ARC.carpeta='mia-'+nid; arcPintar();
        toast('Carpeta «'+n+'» creada. Lo que subas ahora va a ella.');
      });
    }, function(e){ b.disabled=false; m.className='msg mal'; m.textContent=(typeof e==='string' && e!=='nada') ? e : 'No se pudo crear. Revisa tu conexión.'; });
  };
}
function _arcLista(){
  var mEsc=_arcModoEsc(), vis=(DC.filas||[]).filter(function(f){ return !mEsc || _arcDeLaApp(f); }).filter(arcVisible).filter(_arcDeCarpeta), L=vis.filter(_arcCalza);
  return { total:vis.length, filas:_arcOrdenar(L) };
}
function _arcPintarLista(){
  var F=$('arc-filas'); if(!F) return;
  var R=_arcLista(), L=R.filas;
  ARC.vista=L.map(function(f){ return String(f.id); });
  if(!L.length){
    var mEsc=_arcModoEsc(), nada=!(DC.filas||[]).some(function(f){ return (!mEsc || _arcDeLaApp(f)) && arcVisible(f); });
    var enEsc=(ARC.carpeta==='g:Escaneos de la app' || String(ARC.carpeta).indexOf('esc:')===0), enFot=(ARC.carpeta==='fotos' || ARC.carpeta==='g:Fotos de obra');
    var x;
    if(ARC.buscar) x='<b>Nada con «'+esc(ARC.buscar)+'»</b>Prueba con otra palabra, o busca en todo el archivo.';
    else if(mEsc && !ARC.cfg.escaneos && !ARC.cfg.fotos) x='<b>Los escaneos y las fotos de la app no se muestran en la web</b>'+(_arcJefe() ? 'Así lo dejaste. En la app siguen en su carpeta.' : 'Así lo decidió el líder de la obra. En la app siguen en su carpeta.')+
      (_arcJefe() ? '<div class="acc"><button type="button" class="bt chico" data-vacio="cfg">Mostrarlos aquí</button></div>' : '');
    else if(enEsc || (mEsc && nada)) x='<b>Todavía no hay escaneos'+(enEsc && ARC.carpeta!=='g:Escaneos de la app' ? ' de este tipo' : '')+'</b>'+
      'Se hacen en la app: <b>Escanear</b> → la hoja firmada (charla, ATS, permiso, inducción…) se guarda en su tipo y sale aquí sola. '+
      'También puedes subir aquí arriba los que escaneaste en la computadora.';
    else if(_arcEnInf()) x=(ARC.infRuta[0] ? '<b>Esta carpeta está vacía</b>Toca «⬆ Subir aquí» y elige los archivos: quedan en esta carpeta del informe.' :
      '<b>Abre una carpeta</b>Arriba están las carpetas del informe: entra a una para ver y subir sus archivos.');
    else if(enFot) x='<b>Todavía no hay fotos de obra</b>Se toman en la app, con la cámara con sello: fecha, hora y ubicación. Al guardarlas «en la obra», salen aquí.';
    else x=nada ? '<b>Todavía no hay documentos</b>Arrástralos aquí arriba, o súbelos desde la app en su carpeta: salen en los dos lados.' : '<b>Nada en esta carpeta</b>';
    F.innerHTML='<div class="arc-vacio">'+x+'</div>';
    var bv=F.querySelector('[data-vacio="cfg"]'); if(bv) bv.onclick=arcCfgAbrir;
  } else {
    F.innerHTML='<ul class="arc-ul" aria-label="Archivos">'+L.map(function(f){
      var id=String(f.id), s=ARC.sel.indexOf(id)>-1, n=f.nombre||'Documento';
      return '<li class="arc-f'+(s?' sel':'')+'" data-id="'+esc(id)+'">'+
        '<input type="checkbox" class="arc-ck" data-ck="'+esc(id)+'" data-ms-doc-chk'+(s?' checked':'')+' aria-label="Elegir «'+esc(n)+'»">'+
        '<button type="button" class="arc-mini" data-acc="ver" tabindex="-1" aria-hidden="true">'+_arcIcono(f)+'</button>'+
        '<div class="arc-nom"><button type="button" class="arc-tit" data-acc="ver" title="'+esc(n)+'">'+esc(n)+'</button><small>'+esc(_arcSub(f))+'</small></div>'+
        '<div class="arc-acc">'+
          (/\.pdf/i.test(f.url || f.nombre || '') ? '<button type="button" class="bt sec chico" onclick="abrirPdfVentana({url:\''+escA(f.url||'')+'\', nombre:\''+escA(f.nombre||'')+'\', hoja:\''+escA(f.hoja||'')+'\'})">✂️ Editar / Dividir</button>' : '')+
          '<button type="button" class="bt sec chico" data-acc="ver">Ver</button>'+
          '<button type="button" class="arc-mas" data-acc="menu" aria-haspopup="menu" aria-label="Más acciones para «'+esc(n)+'»">⋯</button></div></li>';
    }).join('')+'</ul>';
  }
  try{ _arcJalable(F); }catch(_j){}
  var pie=$('arc-pie');
  if(pie){ var filtra=(ARC.buscar && R.total!==L.length); pie.hidden=!filtra; pie.textContent=filtra ? 'Se ven '+L.length+' de '+R.total+' en «'+_arcNombreCarpeta(ARC.carpeta, ARC._A||{grupos:[]})+'».' : ''; }
  _arcPintarSel(); _arcPintarTodos();
}
function _arcPintarTodos(){
  var c=$('arc-todos'); if(!c) return;
  var n=ARC.vista.filter(function(id){ return ARC.sel.indexOf(id)>-1; }).length;
  c.checked=(n>0 && n===ARC.vista.length); c.indeterminate=(n>0 && n<ARC.vista.length); c.disabled=!ARC.vista.length;
}
function _arcElegidas(){ return ARC.sel.map(arcFila).filter(Boolean); }
function _arcPintarSel(){
  var c=$('arc-sel'); if(!c) return;
  var L=_arcElegidas();
  if(!L.length){ c.className=''; c.innerHTML=''; return; }
  var ed=L.filter(function(f){ return arcInfo(f).editable; }).length, un=L.filter(_arcSeUne).length, baja=L.filter(function(f){ return !!f.url && arcInfo(f).tipo!=='enlace'; }).length;
  c.className='arc-sel';
  /* debajo de la barra de arriba del portal (que también se queda fija) */
  var barra=document.querySelector('#portal .barra'); c.style.top=(barra ? Math.round(barra.getBoundingClientRect().height) : 0)+'px';
  c.innerHTML='<b>'+L.length+' '+(L.length===1 ? 'archivo seleccionado' : 'archivos seleccionados')+'</b>'+
    '<button type="button" class="bt sec chico" id="arc-s-mover"'+(ed?'':' disabled')+'>📂 Mover a…</button>'+
    '<button type="button" class="bt sec chico" id="arc-s-unir"'+(un?'':' disabled')+' title="'+(un ? 'Une los PDF y las fotos elegidos en un solo PDF' : 'Elige PDF o fotos')+'">Unir en un PDF</button>'+
    '<button type="button" class="bt sec chico" id="arc-s-bajar"'+(baja?'':' disabled')+'>Descargar</button>'+
    '<button type="button" class="bt sec chico mal" id="arc-s-quitar"'+(ed?'':' disabled')+'>Quitar</button>'+
    '<button type="button" class="bt sec chico" id="arc-s-no" aria-label="Cancelar">✕ Cancelar</button>';
  $('arc-s-unir').onclick=function(){ arcUnirAbrir(ARC.sel.slice()); };
  $('arc-s-mover').onclick=function(){ arcMover(ARC.sel.slice()); };
  $('arc-s-bajar').onclick=function(){ arcBajar(ARC.sel.slice(), this); };
  $('arc-s-quitar').onclick=function(){ arcQuitar(ARC.sel.slice()); };
  $('arc-s-no').onclick=function(){ ARC.sel=[]; _arcPintarLista(); };
}

/* ── el menú «⋯» de cada fila ─────────────────────────────────────────────────────────────────────────── */
function _arcMenuCerrar(){
  var m=$('arc-menu'); if(m) m.remove();
  if(ARC.menu){ document.removeEventListener('mousedown', ARC.menu.fuera, true); document.removeEventListener('keydown', ARC.menu.tecla, true);
    window.removeEventListener('resize', ARC.menu.cierra); window.removeEventListener('scroll', ARC.menu.cierra, true);
    var b=ARC.menu.boton; ARC.menu=null; return b; }
  return null;
}
function _arcMenuAbrir(boton, id){
  var yaEra=(ARC.menu && ARC.menu.id===id); _arcMenuCerrar(); if(yaEra) return;
  var f=arcFila(id); if(!f) return; var I=arcInfo(f);
  var it=[];
  it.push(['ver', 'Ver']);
  if(I.editable){ it.push(['nombre', 'Cambiar el nombre']); it.push(['mover', 'Mover a otra carpeta']); }
  if(f.url) it.push(I.tipo==='enlace' ? ['abrir', 'Abrir el enlace ↗'] : ['bajar', 'Descargar']);
  if(_arcSeUne(f)) it.push(['unir', 'Unir en un PDF…']);
  if(I.editable){ it.push(['-']); it.push(['quitar', 'Quitar', 'mal']); }
  var m=document.createElement('div'); m.className='arc-menu'; m.id='arc-menu'; m.setAttribute('role', 'menu');
  m.innerHTML=it.map(function(x){ return x[0]==='-' ? '<hr>' : '<button type="button" role="menuitem" data-m="'+x[0]+'"'+(x[2]?' class="'+x[2]+'"':'')+'>'+esc(x[1])+'</button>'; }).join('');
  document.body.appendChild(m);
  var w=m.offsetWidth, hh=m.offsetHeight;
  var ubica=function(r){
    var x=Math.max(8, Math.min(r.right-w, window.innerWidth-w-8)), y=r.bottom+6;
    if(y+hh>window.innerHeight-8) y=Math.max(8, r.top-hh-6);
    m.style.left=x+'px'; m.style.top=y+'px';
  };
  ubica(boton.getBoundingClientRect());
  /* al desplazar la página (el desplazamiento suave también), el menú sigue a su botón; se cierra si el botón sale de
     la pantalla, si ya no está, o si cambia el tamaño de la ventana */
  var cierra=function(ev){
    if(ev && ev.type==='scroll' && boton.isConnected){
      var q=boton.getBoundingClientRect();
      if(q.bottom>0 && q.top<window.innerHeight){ ubica(q); return; }
    }
    _arcMenuCerrar();
  };
  ARC.menu={ id:id, boton:boton, cierra:cierra,
    fuera:function(ev){ if(!m.contains(ev.target) && ev.target!==boton) _arcMenuCerrar(); },
    tecla:function(ev){
      if(ev.key==='Escape'){ ev.preventDefault(); ev.stopPropagation(); var b=_arcMenuCerrar(); try{ if(b) b.focus(); }catch(_e){} return; }
      if(ev.key==='ArrowDown' || ev.key==='ArrowUp'){
        ev.preventDefault(); var bs=[].slice.call(m.querySelectorAll('button')), i=bs.indexOf(document.activeElement);
        i = ev.key==='ArrowDown' ? (i+1)%bs.length : (i<=0 ? bs.length-1 : i-1); bs[i].focus();
      }
    } };
  document.addEventListener('mousedown', ARC.menu.fuera, true); document.addEventListener('keydown', ARC.menu.tecla, true);
  window.addEventListener('resize', cierra); window.addEventListener('scroll', cierra, true);
  m.addEventListener('click', function(ev){
    var b=ev.target.closest ? ev.target.closest('[data-m]') : null; if(!b) return;
    var q=b.getAttribute('data-m'); _arcMenuCerrar();
    if(q==='ver') arcVer(id); else if(q==='nombre') arcRenombrar(id); else if(q==='mover') arcMover([id]);
    else if(q==='bajar') arcBajar([id]); else if(q==='abrir') window.open(f.url, '_blank', 'noopener');
    else if(q==='unir') arcUnirAbrir([id]); else if(q==='panel-foto') abrirEnviarPanelFotografico(f); else if(q==='quitar') arcQuitar([id]);
  });
  try{ m.querySelector('button').focus(); }catch(_f){}
}

/* ── ver uno: el PDF página por página, la foto entera; ‹ › para pasar al de al lado ──────────────────── */
function arcVer(id){
  var f=arcFila(id); if(!f) return;
  var I=arcInfo(f), u=String(f.url||''), sid=String(f.id), i=ARC.vista.indexOf(sid);
  ARC.abierto=sid;
  var cuerpo='';
  if(I.tipo==='pdf' && u) cuerpo+='<div class="pdfv" id="arc-ver-pdf" aria-label="Vista previa del PDF"></div>';
  else if(I.tipo==='img' && u) cuerpo+='<div class="arc-ver-img"><img src="'+esc(u)+'" alt="'+esc(f.nombre||'Foto')+'"></div>';
  else cuerpo+='<div class="arc-ver-otro"><span class="arc-tipo '+I.tipo+'">'+(I.tipo==='enlace' ? '🔗' : ARC_TIPO_SIG[I.tipo])+'</span><span>'+
    (I.tipo==='enlace' ? 'Es un enlace: se abre en su sitio (Drive, YouTube…).' : (I.tipo==='nada' ? 'Este registro no tiene archivo.' :
     'La vista previa no está disponible para '+(I.tipo==='otro' ? 'este tipo de archivo' : 'un '+ARC_TIPO_ET[I.tipo])+': descárgalo para abrirlo.'))+'</span>'+
    (u ? (I.tipo==='enlace' ? '<a class="bt sec chico" href="'+esc(u)+'" target="_blank" rel="noopener">Abrir el enlace ↗</a>' : '<button type="button" class="bt sec chico" id="arc-ver-bajar2">Descargar</button>') : '')+'</div>';
  var dl=[['Carpeta', (I.g!==I.t ? I.g+' › ' : '')+(I.tr || I.t)+(I.det ? ' · '+I.det : '')]];
  if(I.fecha) dl.push([I.k==='esc' ? 'Fecha de la hoja' : 'Fecha', fechaLarga(I.fecha)]);
  dl.push(['Tipo', ARC_TIPO_ET[I.tipo]+(I.k==='esc' && I.esc.pdf && I.esc.pags ? ' de '+I.esc.pags+' página'+(I.esc.pags===1?'':'s') : '')]);
  if(f.creado) dl.push(['Subido', fechaLarga(f.creado)+' · '+hace(f.creado)]);
  if(I.k!=='esc' && f.nota && String(f.nota).length<300 && !/^\s*[\[{]/.test(String(f.nota))) dl.push(['Nota', String(f.nota)]);
  cuerpo+='<dl class="arc-dl">'+dl.map(function(x){ return '<dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd>'; }).join('')+'</dl>';
  var pie='<div class="arc-nav"><button type="button" class="bt sec chico" id="arc-ver-ant"'+(i>0?'':' disabled')+' aria-label="El anterior">‹</button>'+
          '<button type="button" class="bt sec chico" id="arc-ver-sig"'+(i>-1 && i<ARC.vista.length-1?'':' disabled')+' aria-label="El siguiente">›</button></div>'+
    (I.editable ? '<button type="button" class="bt sec chico" id="arc-ver-nom">Cambiar el nombre</button><button type="button" class="bt sec chico" id="arc-ver-mov">Mover</button>' : '')+
    (u && I.tipo!=='enlace' ? '<button type="button" class="bt sec chico" id="arc-ver-bajar">Descargar</button>' : '')+

    (I.editable ? '<button type="button" class="bt sec chico" id="arc-ver-quitar" style="color:var(--mal)">Quitar</button>' : '');
  abrirHoja(f.nombre||'Documento', _arcSub(f)+(i>-1 ? ' · '+(i+1)+' de '+ARC.vista.length : ''), cuerpo, pie, {clase:'pdf', sinFoco:true});
  var ir=function(d){ var j=ARC.vista.indexOf(sid)+d; if(j>=0 && j<ARC.vista.length) arcVer(ARC.vista[j]); };
  $('arc-ver-ant').onclick=function(){ ir(-1); }; $('arc-ver-sig').onclick=function(){ ir(1); };
  if($('arc-ver-nom')) $('arc-ver-nom').onclick=function(){ arcRenombrar(sid); };
  if($('arc-ver-mov')) $('arc-ver-mov').onclick=function(){ arcMover([sid]); };
  if($('arc-ver-bajar')) $('arc-ver-bajar').onclick=function(){ arcBajar([sid], this); };
  if($('arc-ver-panel')) $('arc-ver-panel').onclick=function(){ abrirEnviarPanelFotografico(f); };
  if($('arc-ver-bajar2')) $('arc-ver-bajar2').onclick=function(){ arcBajar([sid], this); };
  if($('arc-ver-quitar')) $('arc-ver-quitar').onclick=function(){ arcQuitar([sid]); };
  if($('arc-ver-pdf')) pdfVistaP($('arc-ver-pdf'), u);
  if(!ARC._tecla){ ARC._tecla=true; document.addEventListener('keydown', _arcVerTecla); }
  setTimeout(function(){ try{ var x=$('hoja-x'); if(x) x.focus(); }catch(_f){} }, 30);
}
function _arcVerTecla(ev){
  if((ev.key!=='ArrowLeft' && ev.key!=='ArrowRight') || !HOJA.abierta || !ARC.abierto || !$('arc-ver-ant') || !$('dialogo-fondo').hidden) return;
  var a=document.activeElement; if(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
  var b=$(ev.key==='ArrowLeft' ? 'arc-ver-ant' : 'arc-ver-sig'); if(b && !b.disabled){ ev.preventDefault(); b.click(); }
}
/* tras cambiar algo: la lista al día y, si estaba abierto, se vuelve a abrir con lo nuevo */
function _arcTrasCambio(reabrir){
  arcPintar();
  if(reabrir && HOJA.abierta && ARC.abierto===String(reabrir) && arcFila(reabrir)) arcVer(reabrir);
}

/* ── cambiar el nombre ────────────────────────────────────────────────────────────────────────────────── */
function arcRenombrar(id){
  var f=arcFila(id); if(!f || !arcInfo(f).editable) return;
  preguntar('Cambiar el nombre', 'Con este nombre lo ve todo el equipo, aquí y en la app.',
    {valor:f.nombre||'', maximo:120, minimo:3, corto:'El nombre necesita al menos 3 letras.', etiqueta:'Nombre'}).then(function(v){
    if(v==null) return;
    v=String(v).replace(/\s+/g, ' ').trim().slice(0, 120);
    if(!v || v===f.nombre) return;
    sbPatch('sst_doc?id=eq.'+_enc(f.id), {nombre:v}).then(function(rows){
      if(Array.isArray(rows) && !rows.length) return Promise.reject('sin_fila');
      f.nombre=v; delete f._arc;
      toast('Nombre cambiado: así sale también en la app');
      _arcTrasCambio(f.id);
    }).catch(function(e){ toast(e==='sin_fila' ? 'No se pudo: esta cuenta no puede cambiarlo, o ya no está.' : 'No se pudo cambiar el nombre. Revisa tu conexión.'); });
  });
}

/* ── mover a otra carpeta (una o varias) ──────────────────────────────────────────────────────────────── */
/* el menú de carpetas de destino: los tipos de escaneo, «Fotos de obra» y las carpetas de siempre (las que el plan
   tiene). Lo que no se ve en la web (según el líder) no se ofrece: lo movido ahí desaparecería de aquí. */
function _arcSelDestino(id, val, op){
  op=op||{};
  var h='<select id="'+id+'" aria-label="Carpeta">'+(op.descargar ? '<option value="">Solo descargarlo (no se guarda en la obra)</option>' : '<option value="">— ¿a qué carpeta? —</option>');
  if(ARC.cfg.escaneos) h+='<optgroup label="Escaneos de la app">'+ARC_CLASES.map(function(c){
    return '<option value="esc:'+c[0]+'"'+(val==='esc:'+c[0]?' selected':'')+'>Escaneos · '+esc(c[1])+'</option>'; }).join('')+'</optgroup>';
  /* 23/11/2026 · las carpetas del informe del mes abierto (o del mes en curso) */
  if(!op.descargar && _arcInf8().length){
    /* 23/11/2026 · el mes se elige aparte (cualquier mes, no solo este): aquí va «@» */
    h+='<optgroup label="'+esc(ARC_INF_G+' (el mes, abajo)')+'">'+_arcInf8().map(function(c, i){
      var v=ARC_INF_PRE+'@:'+c.k;
      return '<option value="'+esc(v)+'"'+(val===v?' selected':'')+'>'+esc((i+1)+'. '+c.n)+'</option>'+c.items.map(function(it){
        var v2=v+':'+it[0]; return '<option value="'+esc(v2)+'"'+(val===v2?' selected':'')+'>\u00a0\u00a0└ '+esc(it[1])+'</option>'; }).join(''); }).join('')+'</optgroup>';
  }
  var grupos=[], por={};
  _dcCarpetas().forEach(function(c){ if(op.sinFotos && c.h==='fotos') return; var g=_dcGrupo(c); if(!por[g]){ por[g]=[]; grupos.push(g); } por[g].push(c); });
  h+=grupos.map(function(g){ return '<optgroup label="'+esc(g)+'">'+por[g].map(function(c){
    return '<option value="'+esc(c.h)+'"'+(c.h===val?' selected':'')+'>'+esc(c.tr||c.t)+'</option>'; }).join('')+'</optgroup>'; }).join('');
  return h+'</select>';
}
/* la nota que lleva un escaneo cuando sale a una carpeta de documentos: legible en la app («Escaneo · Charla de 5 min · 02/10/2026») */
function _arcNotaHumana(f){
  var I=arcInfo(f), p=['Escaneo · '+I.t];
  if(I.esc && I.esc.fecha) p.push(fechaLarga(I.esc.fecha));
  if(I.esc && I.esc.firmas) p.push(I.esc.firmas+' firma'+(I.esc.firmas===1?'':'s'));
  return p.join(' · ');
}
/* qué le cambia a una fila ir a «dest»: {cambio}, {igual} o {salta: por qué no} */
function _arcMoverUna(f, dest, r){
  var I=arcInfo(f), tipo=I.tipo;
  if(dest.indexOf('inf8:')===0){
    if(String(f.hoja)===dest) return {igual:1};
    return {cambio: I.k==='esc' ? {hoja:dest, nota:_arcNotaHumana(f)} : {hoja:dest}};
  }
  if(dest.indexOf('esc:')===0){
    var k=dest.slice(4);
    if(I.k==='esc'){ if(I.esc.clase===k) return {igual:1}; var n={}; for(var q in I.esc) n[q]=I.esc[q]; n.clase=k; return {cambio:{nota:_arcNotaEscTexto(n)}}; }
    if(tipo!=='pdf' && tipo!=='img') return {salta:'a los escaneos van solo PDF y fotos'};
    var fe=_arcFechaOk(I.fecha) ? I.fecha : _arcDia(f.creado);
    return {cambio:{hoja:'asistencia', nota:_arcNotaEscTexto({fecha:fe, clase:k, firmas:0, pdf:tipo==='pdf', pags:0, mini:''})}};
  }
  if(dest==='fotos'){
    if(I.k==='foto') return {igual:1};
    if(tipo!=='img') return {salta:'a «Fotos de obra» van solo fotos'};
    return {cambio: I.k==='esc' ? {hoja:'fotos', nota:_arcNotaHumana(f)} : {hoja:'fotos'}};
  }
  if(String(f.hoja)===r.h) return {igual:1};
  return {cambio: I.k==='esc' ? {hoja:r.h, nota:_arcNotaHumana(f)} : {hoja:r.h}};
}
/* de a pocos a la vez: el servidor no recibe cien pedidos juntos */
function _arcDeAPocos(L, n, fn){
  var i=0, res=new Array(L.length);
  function uno(){ if(i>=L.length) return Promise.resolve(); var k=i++; return Promise.resolve().then(function(){ return fn(L[k], k); })
    .then(function(v){ res[k]={ok:true, v:v}; }, function(e){ res[k]={ok:false, e:e}; }).then(uno); }
  var w=[]; for(var j=0;j<Math.min(n, L.length);j++) w.push(uno());
  return Promise.all(w).then(function(){ return res; });
}
/* ══ 24/11/2026 · MOVER A… (DOCUMENTOS, WEB): UN SOLO SELECTOR CON TODOS LOS SECTORES ═══════════════════════════════
   Marcelo (requerimiento, punto 3): mover varios archivos o una carpeta completa a cualquier carpeta de cualquier sector,
   con un buscador de carpetas por su ruta («Medio Ambiente › 2026 › Noviembre»), «＋ Nueva subcarpeta aquí» y sin poder
   meter una carpeta dentro de sí misma. Los sectores son las 5 carpetas de seguridad (y aparte el informe mensual y «Mis
   carpetas»). Nada se copia ni cambia de modelo: un archivo cambia de carpeta (su hoja); una carpeta propia cambia de
   lugar en el árbol (mis_carpetas) y cualquier carpeta puede cambiar de sector (docs_orden), como «🗂️ Ordenar carpetas».
   En el servidor va de una sola vez (sst_docs_mover_lote, sst_carpeta_mover; sql/2026-11-24-docs-mover.sql); sin ese
   SQL, como antes: archivo por archivo y con lo de siempre. */
/* todos los lugares a los que se puede llevar algo: [{ id, t, ruta, sec (clave del sector o ''), tipo, nivel, ... }] */
function arcDestinos(){
  var L=[], porCat={}, M=(typeof dcMias==='function') ? dcMias() : [];
  ARC_CATS.forEach(function(c){ porCat[c.k]=[]; });
  var otros=[], mias=[];
  var pon=function(cat, x){ if(cat && porCat[cat]) porCat[cat].push(x); else otros.push(x); };
  /* las carpetas de siempre (las que no piden más datos y las que sí: mes, simulacro, certificado) */
  _dcCarpetas().forEach(function(c){
    if(c.mia) return;
    var I={ k:'doc', key:c.h, g:c.g };
    pon(_arcCatClave(I), { id:c.h, t:String(((ARC.orden5 && ARC.orden5.a) || {})[c.h] || '').trim() || c.t, tipo:'doc', c:c, nivel:1, mueve:true });
  });
  /* los escaneos de la app, por su tipo */
  if(ARC.cfg && ARC.cfg.escaneos) ARC_CLASES.forEach(function(x){
    var key='esc:'+x[0]; pon(_arcCatClave({ k:'esc', key:key, esc:{ clase:x[0] } }), { id:key, t:'Escaneos · '+x[1], tipo:'esc', nivel:1, mueve:true });
  });
  /* las propias, en su árbol (la de arriba decide el sector) */
  /* las secciones del menú del supervisor (Charlas, Comité…): solo para llevar ahí una carpeta propia */
  if(typeof DC_SUP_SECC!=='undefined') DC_SUP_SECC.forEach(function(S){
    var cat=(typeof ARC_CAT_SECC!=='undefined' && ARC_CAT_SECC[S.k]) || '';
    pon(cat, { id:'s:'+S.k, t:S.n+' (sección)', tipo:'secc', nivel:1 });
  });
  M.forEach(function(x){
    var cat=_arcCatClave({ k:'doc', key:'mia-'+x.id, g:x.g });
    var S=x.sec && _dcSecc(x.sec);
    var d={ id:'mia-'+x.id, mia:x.id, t:x.t, tipo:'mia', nivel:x.nivel || 1, p:x.p, tr:(S ? S.n+' › ' : '')+(x.tr || x.t), mueve:true };
    if(cat) pon(cat, d); else mias.push(d);
  });
  var orden=function(a, b){ return String(a.t).localeCompare(String(b.t), 'es', { sensitivity:'base' }); };
  ARC_CATS.forEach(function(c){
    var et=arcCatEt(c.k);
    L.push({ id:'cat:'+c.k, t:et, ruta:et, tipo:'sector', cat:c.k, nivel:0 });
    var hijos=porCat[c.k].filter(function(x){ return x.tipo!=='mia'; }).sort(orden);
    var pm=porCat[c.k].filter(function(x){ return x.tipo==='mia'; });
    hijos.forEach(function(x){ x.ruta=et+' › '+x.t; x.sec=c.k; L.push(x); });
    pm.forEach(function(x){ x.ruta=et+' › '+x.tr; x.sec=c.k; L.push(x); });
  });
  /* el informe mensual: el mes se elige aparte */
  L.push({ id:'inf', t:ARC_INF_G, ruta:ARC_INF_G, tipo:'infg', nivel:0 });
  _arcInf8().forEach(function(c, i){
    L.push({ id:ARC_INF_PRE+'@:'+c.k, t:(i+1)+'. '+c.n, ruta:ARC_INF_G+' › '+(i+1)+'. '+c.n, tipo:'inf', nivel:1 });
    (c.items || []).forEach(function(it){ L.push({ id:ARC_INF_PRE+'@:'+c.k+':'+it[0], t:it[1], ruta:ARC_INF_G+' › '+(i+1)+'. '+c.n+' › '+it[1], tipo:'inf', nivel:2 }); });
  });
  /* «Mis carpetas» (las propias sin sector) */
  L.push({ id:'mias', t:DC_MIAS_G, ruta:DC_MIAS_G, tipo:'raiz', nivel:0 });
  mias.forEach(function(x){ x.ruta=DC_MIAS_G+' › '+(x.tr || x.t); L.push(x); });
  L.push({ id:'aparte', t:'Aparte (fuera de las 5)', ruta:'Aparte', tipo:'aparte', nivel:0 });
  otros.sort(orden).forEach(function(x){ x.ruta='Aparte › '+x.t; L.push(x); });
  return L;
}
/* el selector: op = { titulo, sub, modo:'archivos'|'carpeta', clave (la carpeta que se mueve), alElegir(dest, extra, boton, msg) } */
function arcElegirDestino(op){
  op=op||{};
  var D=arcDestinos(), sel=null, q='', st=_dcEstado(''), modoC=op.modo==='carpeta', clave=String(op.clave||'');
  var miaId=/^mia-/.test(clave) ? clave.slice(4) : '';
  var v=(typeof _dcMiasValor==='function') ? _dcMiasValor(DC.mias) : { c:{} };
  /* qué se puede elegir: archivos → cualquier carpeta; una carpeta → un sector, «Mis carpetas» o (si es propia) otra propia */
  var vale=function(d){
    if(!modoC) return d.tipo!=='sector' && d.tipo!=='infg' && d.tipo!=='raiz' && d.tipo!=='aparte' && d.tipo!=='secc';
    if(d.tipo==='sector' || d.tipo==='aparte') return true;
    if(!miaId) return false;
    if(d.tipo==='raiz' || d.tipo==='secc') return true;
    if(d.tipo!=='mia' || d.mia===miaId) return false;
    if(_dcMiasDentroDe(v, miaId, d.mia)) return false;
    return (d.nivel || 1) + _dcMiasAltura(v, miaId) <= DC_MIAS_NIVELES;
  };
  var bloqueada=function(d){ return modoC && miaId && d.tipo==='mia' && (d.mia===miaId || _dcMiasDentroDe(v, miaId, d.mia)); };
  function lista(){
    var nq=_dcNorm(q);
    var vis=D.filter(function(d){ return !nq || _dcNorm(d.ruta).indexOf(nq)>-1; });
    if(!vis.length) return '<div class="vacio" style="padding:16px"><b>Ninguna carpeta con «'+esc(q)+'»</b>Prueba con otra palabra, o elige un sector y crea ahí la carpeta.</div>';
    return vis.map(function(d){
      var ok=vale(d), bl=bloqueada(d), cab=d.nivel===0, on=sel && sel.id===d.id, aqui=op.aqui && op.aqui===d.id;
      return '<button type="button" class="arcu-i'+(cab ? ' cab' : '')+(on ? ' on' : '')+(bl ? ' bl' : '')+'" data-u="'+esc(d.id)+'"'+(ok ? '' : ' aria-disabled="true"')+
        ' style="padding-left:'+(10+Math.min(3, d.nivel||0)*16)+'px">'+(cab ? '📁 ' : (d.nivel>1 ? '└ ' : ''))+'<span>'+esc(d.t)+'</span>'+
        (nq && !cab ? '<small>'+esc(d.ruta)+'</small>' : '')+(bl ? '<small>la que se mueve</small>' : (aqui ? '<small>ahora está aquí</small>' : ''))+'</button>';
    }).join('');
  }
  var cuerpo='<div class="campo"><label for="arcu-q">Buscar una carpeta en cualquier sector</label><input type="search" id="arcu-q" autocomplete="off" placeholder="Ej.: Medio Ambiente › Noviembre, RISST, Permisos…"></div>'+
    '<div class="arcu-l" id="arcu-l" role="listbox" aria-label="Carpetas de destino">'+lista()+'</div>'+
    '<div class="arcu-pie"><span id="arcu-dest" class="ayuda">'+(modoC ? 'Elige el sector o la carpeta a la que va.' : 'Elige la carpeta a la que van.')+'</span>'+
      '<button type="button" class="bt sec chico" id="arcu-nueva" hidden>＋ Nueva subcarpeta aquí</button></div>'+
    '<div class="dc-extra campo" id="arcu-ex" hidden></div>'+
    '<div class="campo" id="arcu-mes-c" hidden><label for="arcu-imes">Mes del informe</label><select id="arcu-imes">'+_arcMesesOpc()+'</select></div>'+
    (modoC ? '' : '<p class="arc-mv-nota">A los escaneos van PDF y fotos; a «Fotos de obra», solo fotos.</p>')+'<div class="msg" id="arcu-msg"></div>';
  abrirHoja(op.titulo || 'Mover a…', op.sub || 'A cualquier carpeta de la obra', cuerpo, '<button type="button" class="bt" id="arcu-ok" disabled>📂 Mover aquí</button>', { sinFoco:true, ancha:true });
  _arcuCss();
  var L=$('arcu-l');
  var pinta=function(){ L.innerHTML=lista(); };
  /* las carpetas del informe mensual llegan con informe.js (se trae una vez) */
  if(!modoC && !_arcInf8().length && typeof cargarInforme==='function') cargarInforme().then(function(){
    if(!$('arcu-l') || !_arcInf8().length) return; D=arcDestinos(); if(sel) D.forEach(function(x){ if(x.id===sel.id) sel=x; }); pinta(); }, function(){});
  /* dónde se puede crear una subcarpeta: un sector, «Mis carpetas», una sección o una propia (hasta 3 niveles) */
  var ctx=null;
  var creaEn=function(d){ return !!d && dcMiasPuede() && (d.tipo==='sector' || d.tipo==='raiz' || d.tipo==='secc' || (d.tipo==='mia' && (d.nivel||1)<DC_MIAS_NIVELES && !bloqueada(d))); };
  var nueva=function(d){ ctx=creaEn(d) ? d : null; var b=$('arcu-nueva'); b.hidden=!ctx; if(ctx) b.textContent='＋ Nueva subcarpeta en «'+ctx.t+'»'; };
  var elige=function(d){
    sel=d; pinta();
    $('arcu-ok').disabled=!d;
    $('arcu-dest').innerHTML=d ? '<b>Destino:</b> '+esc(d.ruta) : '';
    nueva(d);
    var ex=$('arcu-ex'), c=d && d.c;
    st=_dcEstado(c ? c.h : '');
    if(ex){ var eh=(!modoC && c && c.tipo) ? _dcExtra('arcu', st) : ''; ex.innerHTML=eh; ex.hidden=!eh; if(eh) _dcCablearExtra('arcu', st); }
    $('arcu-mes-c').hidden=!(d && d.tipo==='inf');
    var m=$('arcu-msg'); m.className='msg'; m.textContent='';
  };
  $('arcu-q').oninput=function(){ q=this.value; pinta(); };
  setTimeout(function(){ try{ $('arcu-q').focus(); }catch(_f){} }, 40);
  L.onclick=function(ev){
    var b=ev.target.closest('[data-u]'); if(!b) return;
    var id=b.getAttribute('data-u'), d=null; D.forEach(function(x){ if(x.id===id) d=x; });
    if(!d) return;
    if(!vale(d)){ var m=$('arcu-msg'); m.className='msg mal'; nueva(d);
      m.textContent=bloqueada(d) ? 'No se puede mover una carpeta dentro de sí misma ni de una de las suyas.' : (modoC ? (miaId ? 'Ahí no: así quedarían más de '+DC_MIAS_NIVELES+' niveles de carpetas, o no es una carpeta propia.' : 'Esta carpeta es de las de siempre: se cambia de sector, no se mete dentro de otra.') : 'Elige una carpeta de adentro'+(ctx ? ', o crea una aquí.' : '.'));
      return; }
    elige(d);
  };
  $('arcu-nueva').onclick=function(){
    var c0=ctx; if(!c0) return;
    var p=c0.tipo==='mia' ? c0.mia : (c0.tipo==='secc' ? c0.id : ''), cat=c0.tipo==='sector' ? c0.cat : '';
    preguntar('Nueva carpeta en «'+c0.t+'»', 'Sale también en la app, en «Mis carpetas».', { etiqueta:'Nombre', maximo:60, minimo:2, corto:'Escribe el nombre de la carpeta.' }).then(function(n){
      if(!n) return;
      dcMiasNueva(n, p).then(function(nid){
        return (cat ? arcSectorPoner('mia-'+nid, cat) : Promise.resolve()).then(function(){
          D=arcDestinos(); v=_dcMiasValor(DC.mias); var d=null; D.forEach(function(x){ if(x.id==='mia-'+nid) d=x; });
          q=''; $('arcu-q').value=''; if(d && vale(d)) elige(d); else pinta();
          toast('Carpeta «'+String(n).trim()+'» creada.');
        });
      }, function(e){ toast(typeof e==='string' && e!=='nada' ? e : 'No se pudo crear la carpeta. Revisa tu conexión.'); });
    });
  };
  $('arcu-ok').onclick=function(){
    if(!sel) return;
    var ex={ st:st };
    if(sel.tipo==='inf') ex.mes=String(($('arcu-imes') || {}).value || '');
    op.alElegir(sel, ex, this, $('arcu-msg'));
  };
}
function _arcuCss(){
  if(document.getElementById('arcu-css')) return;
  var s=document.createElement('style'); s.id='arcu-css';
  s.textContent='.arcu-l{max-height:46vh; overflow:auto; border:1px solid var(--raya); border-radius:10px; padding:4px; background:var(--panel)}'+
    '.arcu-i{display:flex; align-items:baseline; justify-content:flex-start; gap:8px; min-height:0; line-height:1.35; width:100%; text-align:left; border:0; background:none; font:inherit; font-size:13.5px; color:var(--texto); padding:7px 10px; border-radius:8px; cursor:pointer}'+
    '.arcu-l .arcu-i{margin:0}.arcu-i:hover{background:var(--fondo)}.arcu-l .arcu-i.cab{font-weight:700; margin-top:6px}.arcu-l .arcu-i.cab:first-child{margin-top:0}.arcu-i.on{background:var(--azul-f); color:var(--azul); font-weight:600}'+
    '.arcu-i[aria-disabled="true"]{color:var(--gris)}.arcu-i.cab[aria-disabled="true"]{color:var(--texto)}.arcu-i.bl{opacity:.5}.arcu-i>span{flex:0 1 auto; text-align:left}.arcu-i small{margin-left:auto; color:var(--gris); font-size:11.5px; font-weight:400; text-align:right}'+
    '.arcu-pie{display:flex; gap:10px; align-items:center; justify-content:space-between; flex-wrap:wrap; margin:10px 0 4px}';
  document.head.appendChild(s);
}
/* el sector de una carpeta (docs_orden): 'sig'|'ma'|'rae'|'so'|'seg', 'aparte' o '' (la de fábrica) */
function arcSectorPoner(key, cat){
  return arcOrdenTraer().then(function(o5){
    var w={ v:1, m:JSON.parse(JSON.stringify(o5.m||{})), n:JSON.parse(JSON.stringify(o5.n||{})), a:JSON.parse(JSON.stringify(o5.a||{})), o:JSON.parse(JSON.stringify(o5.o||{})) };
    if(cat) w.m[key]=cat; else delete w.m[key];
    delete w.o[key];
    return estadoEscribirP(ARC_ORDEN_CLAVE, w).then(function(){ ARC.orden5=w; });
  });
}
/* «Mover a…» de los archivos elegidos */
function arcMover(ids){
  var L=ids.map(arcFila).filter(function(f){ return f && arcInfo(f).editable; });
  if(!L.length){ toast('Eso no se puede mover desde aquí.'); return; }
  var uno=(L.length===1);
  var go=function(){ arcElegirDestino({ titulo:uno ? 'Mover «'+(L[0].nombre||'documento')+'»' : 'Mover '+L.length+' archivos', sub:uno ? 'Ahora está en «'+arcInfo(L[0]).t+'». Se mueve aquí y en la app de todo el equipo.' : 'Se mueven aquí y en la app de todo el equipo.',
    alElegir:function(d, ex, b, m){
      var dest=d.id, r={ h:'' };
      if(d.tipo==='inf'){ if(!/^\d{4}-\d{2}$/.test(ex.mes||'')){ m.className='msg mal'; m.textContent='Elige el mes del informe.'; return; } dest=ARC_INF_PRE+ex.mes+dest.slice(ARC_INF_PRE.length+1); }
      else if(d.tipo==='mia') r={ h:dest };
      else if(d.tipo==='doc' && d.id!=='fotos'){ ex.st.h=d.c.h; r=_dcHoja(ex.st); if(r.err){ m.className='msg mal'; m.textContent=r.err; return; } dest=r.h; }
      var plan=L.map(function(f){ return { f:f, x:_arcMoverUna(f, dest, r) }; });
      var van=plan.filter(function(p){ return p.x.cambio; }), saltan=plan.filter(function(p){ return p.x.salta; });
      var etq=d.ruta;
      if(!van.length){ m.className='msg mal'; m.textContent=saltan.length ? 'No se movió nada: '+saltan[0].x.salta+'.' : 'Ya '+(uno?'está':'están')+' en «'+etq+'».'; return; }
      b.disabled=true; m.className='msg gris'; m.textContent='Moviendo…';
      _arcMoverLote(van).then(function(R){
        ARC.sel=ARC.sel.filter(function(id){ return !R.movidos[id]; });
        return (R.ok && r.nuevo ? dcSubcAgregar([r.nuevo]).catch(function(){ return false; }) : Promise.resolve()).then(function(){
          if(R.ok) toast(R.ok===1 ? 'Movido a «'+etq+'»' : R.ok+' archivos movidos a «'+etq+'»');
          var qx=[];
          if(saltan.length) qx.push(saltan.length+' no '+(saltan.length===1?'va':'van')+' ahí ('+saltan[0].x.salta+')');
          if(R.mal) qx.push(R.mal+' no se '+(R.mal===1?'pudo':'pudieron')+' mover: revisa tu conexión o tu permiso en esta obra');
          if(qx.length){ b.disabled=false; b.textContent='Cerrar'; b.onclick=cerrarHoja; m.className='msg mal'; m.textContent=(R.ok ? 'Se movieron '+R.ok+'. ' : '')+qx.join('. ')+'.'; }
          else cerrarHoja();
          if(R.ok){ arcPintar(); if(VISTA.recargar) VISTA.recargar(true); }
        });
      });
    } }); };
  if(DC.subc) go(); else dcSubcTraer().then(go, go);
}
/* de una sola vez en el servidor (todo o nada); sin el SQL, archivo por archivo como antes */
function _arcMoverLote(van){
  var aplica=function(p){ for(var k in p.x.cambio) p.f[k]=p.x.cambio[k]; delete p.f._arc; };
  var uno=function(){
    var movidos={};
    return _arcDeAPocos(van, 4, function(p){
      return sbPatch('sst_doc?id=eq.'+_enc(p.f.id), p.x.cambio).then(function(rows){
        if(Array.isArray(rows) && !rows.length) return Promise.reject('sin_fila');
        aplica(p); movidos[String(p.f.id)]=1;
      });
    }).then(function(res){ var ok=res.filter(function(x){ return x.ok; }).length; return { ok:ok, mal:res.length-ok, movidos:movidos }; });
  };
  if(van.length>500 || typeof sbRpc!=='function') return uno();
  var cambios=van.map(function(p){ var c={ id:String(p.f.id), hoja:p.x.cambio.hoja || p.f.hoja }; if('nota' in p.x.cambio) c.nota=p.x.cambio.nota; return c; });
  return sbRpc('sst_docs_mover_lote', { p_emp:YO.obra.id, p_cambios:cambios }).then(function(j){
    if(j && j.ok){ var mv={}; van.forEach(function(p){ aplica(p); mv[String(p.f.id)]=1; }); return { ok:van.length, mal:0, movidos:mv }; }
    if(j && j.motivo) return { ok:0, mal:van.length, movidos:{} };
    return uno();
  }, function(e){ return (e===404 || e===400) ? uno() : { ok:0, mal:van.length, movidos:{} }; });
}
/* qué carpeta abierta se puede mover: las propias, los escaneos por tipo y las de siempre (no el informe ni «Todo») */
function _arcCarpetaMovible(k){
  k=String(k||'');
  if(/^mia-/.test(k)) return dcMiasPuede() && !!dcMiasDe(k.slice(4));
  if(/^esc:/.test(k)) return true;
  if(!k || k==='*' || /^(g:|inf:|inf8:)/.test(k)) return false;
  return _dcCarpetas().some(function(c){ return c.h===k && !c.mia; });
}
/* «📂 Mover carpeta»: una propia (con sus documentos y sus subcarpetas) o cualquiera a otro sector */
function arcMoverCarpeta(clave){
  clave=String(clave||''); if(!/^mia-|^esc:|:/.test(clave) && typeof dcMiasDe==='function' && dcMiasDe(clave)) clave='mia-'+clave;
  var X=/^mia-/.test(clave) ? dcMiasDe(clave.slice(4)) : null;
  var nom=X ? X.t : _arcNombreCarpeta(clave, ARC._A || { grupos:[] });
  if(/^mia-/.test(clave) && !X){ toast('No se encontró la carpeta.'); return; }
  var m5=(ARC.orden5 && ARC.orden5.m) || {}, aqui=m5[clave] ? (m5[clave]==='aparte' ? 'aparte' : 'cat:'+m5[clave]) : (X ? (X.p ? (String(X.p).indexOf('s:')===0 ? X.p : 'mia-'+X.p) : 'mias') : '');
  if(!X && !aqui){ var cf=_arcCatClave(/^esc:/.test(clave) ? { k:'esc', key:clave, esc:{ clase:clave.slice(4) } } : { k:'doc', key:clave, g:(_dcCarpeta(clave)||{}).g }); aqui=cf ? 'cat:'+cf : 'aparte'; }
  arcElegirDestino({ modo:'carpeta', clave:clave, aqui:aqui, titulo:'Mover carpeta «'+nom+'»', sub:X ? 'Con sus documentos y sus subcarpetas, aquí y en la app' : 'A otro sector: sus documentos van con ella',
    alElegir:function(d, ex, b, m){
      var padre=null, sector=null;
      if(d.tipo==='sector'){ sector=d.cat; if(X) padre=''; }
      else if(d.tipo==='aparte'){ sector='aparte'; if(X) padre=''; }
      else if(d.tipo==='raiz'){ padre=''; sector=''; }
      else if(d.tipo==='secc'){ padre=d.id; sector=''; }
      else if(d.tipo==='mia'){ padre=d.mia; sector=''; }
      b.disabled=true; m.className='msg gris'; m.textContent='Moviendo…';
      var listo=function(){ cerrarHoja(); arcPintar(); if(VISTA.recargar) VISTA.recargar(true); toast('Listo: «'+nom+'» se movió a «'+d.ruta+'».'); };
      var falla=function(e){ b.disabled=false; m.className='msg mal'; m.textContent=typeof e==='string' && e!=='nada' ? e : 'No se pudo mover. Revisa tu conexión o tu permiso en esta obra.'; };
      var MOT={ dentro_de_si_misma:'No se puede mover una carpeta dentro de sí misma ni de una de las suyas.', niveles:'Así quedarían más de '+DC_MIAS_NIVELES+' niveles de carpetas.',
        nombre_repetido:'Ahí ya hay una carpeta con ese nombre.', no_esta:'Esa carpeta ya no está.' };
      /* sin el SQL: lo de siempre (el árbol de las propias y el orden de las 5) */
      var antes=function(){ return (X && padre!==null ? dcMiasReubicar(X.id, padre).catch(function(e){ if(e==='nada') return; throw e; }) : Promise.resolve()).then(function(){ return sector!==null ? arcSectorPoner(clave, sector) : null; }); };
      sbRpc('sst_carpeta_mover', { p_emp:YO.obra.id, p_clave:clave, p_padre:padre, p_sector:sector }).then(function(j){
        if(j && j.ok) return Promise.all([dcMiasTraer(), arcOrdenTraer()]).then(listo);
        if(j && j.motivo) return falla(MOT[j.motivo] || '');
        return antes().then(listo, falla);
      }, function(e){ if(e===404 || e===400) antes().then(listo, falla); else falla(''); });
    } });
}

/* ══ ENVIAR AL PANEL FOTOGRÁFICO DEL INFORME ═══════════════════════════════════════════════════════════════════ */
function abrirEnviarPanelFotografico(f){
  if(!f) return;
  var mesesOpc = '';
  var ymHoy = (hoyISO() || '').slice(0, 7);
  for(var m = 0; m < 12; m++){
    var d = new Date(); d.setMonth(d.getMonth() - m);
    var ym = d.toISOString().slice(0, 7);
    var nom = (typeof INF_MESES === 'object' && INF_MESES) ? INF_MESES[d.getMonth()] + ' ' + d.getFullYear() : ym;
    mesesOpc += '<option value="' + ym + '"' + (ym === ymHoy ? ' selected' : '') + '>' + esc(nom) + '</option>';
  }

  var pieInicial = f.nombre ? String(f.nombre).replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').trim() : '';

  var cuerpo = '<div class="campo">' +
    '<label for="pan-sec">Sección del Panel Fotográfico</label>' +
    '<select id="pan-sec">' +
      '<option value="capacitacion">a. Capacitación (Reunión de inicio de jornada, capacitaciones, pausas activas)</option>' +
      '<option value="control">b. Control Operacional (Inspecciones, señalización, delimitación, equipos)</option>' +
      '<option value="emergencia">c. Preparación y Respuesta a Emergencias (Extintores, botiquín, simulacros)</option>' +
      '<option value="epp">d. EPP y EPC (Uso de EPP por puesto y protecciones colectivas)</option>' +
      '<option value="bienestar">e. Bienestar, Salud Ocupacional y Difusión (Periódico mural, boletines, comedor)</option>' +
      '<option value="ambiente">f. Medio Ambiente (Residuos NTP 900.058, almacén MATPEL, MSDS, kit antiderrame)</option>' +
    '</select>' +
    '</div>' +
    '<div class="campo">' +
    '<label for="pan-pie">Descripción / Pie de foto</label>' +
    '<input type="text" id="pan-pie" class="campo" maxlength="160" placeholder="ej. Reunión de inicio de jornada · Frente Torre A" value="' + escA(pieInicial) + '">' +
    '</div>' +
    '<div class="campo">' +
    '<label for="pan-mes">Periodo (Mes del informe)</label>' +
    '<select id="pan-mes">' + mesesOpc + '</select>' +
    '</div>' +
    '<div class="msg" id="pan-msg"></div>';

  abrirHoja('📸 Enviar al Panel Fotográfico', 'Aparece en el informe mensual y en el Excel por secciones.', cuerpo,
    '<button type="button" class="bt" id="pan-ok">Guardar en el Panel</button>' +
    '<button type="button" class="bt sec" id="pan-no">✕ Cancelar</button>',
    { sinFoco: true }
  );

  if($('pan-no')) $('pan-no').onclick = cerrarHoja;

  if($('pan-ok')){
    $('pan-ok').onclick = function(){
      var btn = this, msg = $('pan-msg');
      var secc = $('pan-sec').value;
      var pie = ($('pan-pie').value || '').trim() || pieInicial || 'Panel fotográfico SST';
      var periodo = $('pan-mes').value;

      btn.disabled = true;
      if(msg){ msg.className = 'msg gris'; msg.textContent = 'Guardando en el Panel…'; }

      var meta = { panel: true, secc: secc, pie: pie, periodo: periodo, t: Date.now() };
      var notaTexto = JSON.stringify(meta);

      sbPatch('sst_doc?id=eq.' + _enc(f.id), { nota: notaTexto }).then(function(){
        f.nota = notaTexto;
        cerrarHoja();
        toast('Listo: Foto enviada al Panel Fotográfico (' + secc + ').');
        arcPintar();
      }).catch(function(err){
        btn.disabled = false;
        if(msg){ msg.className = 'msg mal'; msg.textContent = 'No se pudo guardar. Revisa tu conexión.'; }
      });
    };
  }
}

/* ── quitar (uno o varios): de la carpeta, aquí y en la app ───────────────────────────────────────────── */
/* 09/10/2026 · y el archivo, del balde: antes se borraba solo la fila y el archivo se quedaba, contando en el espacio del
   plan sin que nadie lo viera. La ruta dentro del balde sale de su dirección pública; solo se borra lo que está en la
   carpeta de ESTA obra (el servidor también lo frena: sst_arch_borra) y que ninguna otra fila usa (la miniatura de un
   escaneo en PDF va con él). */
function _arcRuta(u){
  var m=String(u||'').match(/\/storage\/v1\/object\/public\/msds\/([^?#]+)/); if(!m) return '';
  var r=m[1]; try{ r=decodeURIComponent(r); }catch(_d){}
  return r;
}
function _arcRutasDe(f){
  var l=[f.url]; if(f.hoja==='asistencia'){ var n=arcNotaEsc(f); if(n.mini) l.push(n.mini); }
  return l.map(_arcRuta).filter(Boolean);
}
function _arcLiberar(filas){
  var oid=String((YO.obra||{}).id||''), ids={}, rutas={};
  if(!oid) return Promise.resolve({ n:0, pedidos:0 });
  filas.forEach(function(f){ ids[String(f.id)]=1; _arcRutasDe(f).forEach(function(r){ if(r.indexOf(oid+'/')===0) rutas[r]=1; }); });
  /* lo que otra fila de la obra sigue usando, no se toca */
  (DC.filas||[]).forEach(function(f){ if(!ids[String(f.id)]) _arcRutasDe(f).forEach(function(r){ delete rutas[r]; }); });
  var L=Object.keys(rutas);
  if(!L.length) return Promise.resolve({ n:0, pedidos:0 });
  var urls=filas.map(function(f){ return String(f.url||''); }).filter(function(u){ return /^https?:\/\//.test(u) && u.indexOf(',')<0 && u.indexOf('"')<0; });
  /* y por las dudas, en el servidor (una fila que esta lista no trae: otra hoja con el mismo archivo) */
  var otra=urls.length ? sbGet('sst_doc?empresa=eq.'+_enc(oid)+'&select=id,url&url=in.('+urls.map(function(u){ return _enc('"'+u+'"'); }).join(',')+')').then(function(rows){
      (Array.isArray(rows) ? rows : []).forEach(function(r){ if(r && !ids[String(r.id)]){ var x=_arcRuta(r.url); if(x) delete rutas[x]; } });
    }, function(){ return null; }) : Promise.resolve();
  return otra.then(function(){
    var Q=Object.keys(rutas); if(!Q.length) return { n:0, pedidos:0 };
    return sbFetch(SB.url+'/storage/v1/object/msds', { method:'DELETE', body:JSON.stringify({ prefixes:Q }) }).then(function(r){
      if(!r.ok) return { n:0, pedidos:Q.length, mal:r.status };
      return r.json().then(function(j){ return { n:Array.isArray(j) ? j.length : 0, pedidos:Q.length }; }, function(){ return { n:Q.length, pedidos:Q.length }; });
    }, function(){ return { n:0, pedidos:Q.length, mal:'red' }; });
  });
}
/* borra las filas (de 40 en 40) y después sus archivos; devuelve { fuera:{id:1}, n, mal, libres } */
function _arcBorrarFilas(L){
  var tandas=[]; for(var i=0;i<L.length;i+=40) tandas.push(L.slice(i, i+40));
  var fuera={};
  return _arcDeAPocos(tandas, 2, function(T){
    return sbDelP('sst_doc?id=in.('+T.map(function(f){ return _enc(f.id); }).join(',')+')').then(function(rows){
      var conId=(Array.isArray(rows) ? rows : []).filter(function(r){ return r && r.id!=null; });
      /* 204 (sin cuerpo): se borró lo pedido; con cuerpo: solo lo que volvió */
      if(!conId.length && Array.isArray(rows) && rows.length===1 && rows[0] && rows[0].id==null) T.forEach(function(f){ fuera[String(f.id)]=1; });
      else conId.forEach(function(r){ fuera[String(r.id)]=1; });
    });
  }).then(function(){
    var idas=L.filter(function(f){ return fuera[String(f.id)]; }), n=idas.length;
    return (n ? _arcLiberar(idas) : Promise.resolve({ n:0, pedidos:0 })).then(function(lib){
      DC.filas=(DC.filas||[]).filter(function(f){ return !fuera[String(f.id)]; });
      ARC.sel=ARC.sel.filter(function(id){ return !fuera[id]; });
      return { fuera:fuera, n:n, mal:L.length-n, libres:lib };
    });
  });
}
function arcQuitar(ids){
  var L=ids.map(arcFila).filter(function(f){ return f && arcInfo(f).editable; });
  if(!L.length){ toast('Eso no se puede quitar desde aquí.'); return; }
  var uno=(L.length===1);
  confirmar(uno ? '¿Quitar «'+(L[0].nombre||'este archivo')+'»?' : '¿Quitar '+L.length+' archivos?',
            (uno ? 'Sale de la carpeta «'+arcInfo(L[0]).t+'», aquí y en la app de todo el equipo, y se libera su espacio.' : 'Salen de sus carpetas, aquí y en la app de todo el equipo, y se libera su espacio.')+' No se puede deshacer.',
            {si:'Sí, quitar', mal:true}).then(function(si){
    if(!si) return;
    _arcBorrarFilas(L).then(function(r){
      if(HOJA.abierta && ARC.abierto && r.fuera[ARC.abierto]) cerrarHoja();
      arcPintar();
      if(r.n) toast(r.n===1 ? 'Quitado de la carpeta' : r.n+' archivos quitados');
      if(r.mal) toast(r.n ? 'Se quitaron '+r.n+'; '+r.mal+' no se pudieron (revisa tu conexión o tu permiso).' : 'No se pudo quitar: esta cuenta no puede, o ya no estaba.');
      if(r.n && VISTA.recargar) VISTA.recargar(true);
    });
  });
}

/* ── descargar: uno tal cual; varios, en un ZIP ───────────────────────────────────────────────────────── */
function _arcDataBlob(u){
  var p=String(u).split(','), tipo=(p[0].match(/data:([^;,]+)/)||[])[1]||'application/octet-stream', b64=/;base64/i.test(p[0]);
  var s=b64 ? atob(p[1]||'') : decodeURIComponent(p[1]||''), a=new Uint8Array(s.length);
  for(var i=0;i<s.length;i++) a[i]=s.charCodeAt(i);
  return new Blob([a], {type:tipo});
}
function _arcBlob(f){
  var u=String(f.url||'');
  if(/^data:/i.test(u)){ try{ return Promise.resolve(_arcDataBlob(u)); }catch(e){ return Promise.reject('dato'); } }
  return fetch(u, {credentials:'omit'}).then(function(r){ return r.ok ? r.blob() : Promise.reject(r.status); });
}
/* el nombre de un archivo que se descarga: sin tildes ni signos fuera del ASCII (con esos, algunos navegadores lo
   guardan como «download»); «·» pasa a «-» */
function _arcNombreSano(t){
  return nombreArchivo(t).replace(/\s*·\s*/g, ' - ').replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').replace(/^[\s.-]+|[\s.-]+$/g, '').slice(0, 110) || 'documento';
}
function _arcNombreBajar(f){
  var I=arcInfo(f), u=String(f.url||''), ext=_arcExt(u);
  if(/^data:/i.test(u)){ var mt=(u.match(/^data:([^;,]+)/)||[])[1]||''; ext=mt==='image/png' ? 'png' : (mt==='application/pdf' ? 'pdf' : 'jpg'); }
  if(!ext) ext=(I.tipo==='pdf' ? 'pdf' : (I.tipo==='img' ? 'jpg' : ''));
  var n=_arcNombreSano(f.nombre||'documento');
  if(ext && !new RegExp('\\.'+ext+'$', 'i').test(n)) n+='.'+ext;
  return n;
}
function arcBajar(ids, boton){
  var L=ids.map(arcFila).filter(function(f){ return f && f.url && arcInfo(f).tipo!=='enlace'; });
  if(!L.length){ toast('No hay archivos para descargar (los enlaces se abren en su sitio).'); return; }
  if(L.length===1){
    var f=L[0];
    if(boton) boton.disabled=true;
    _arcBlob(f).then(function(b){ bajarBlob(b, _arcNombreBajar(f)); toast('Descargado: '+_arcNombreBajar(f)); },
      function(){ try{ window.open(f.url, '_blank', 'noopener'); }catch(_w){} toast('No se pudo bajar aquí: se abrió en otra pestaña.'); })
      .then(function(){ if(boton) boton.disabled=false; });
    return;
  }
  if(ARC.ocupado) return; ARC.ocupado=true;
  var antes=boton ? boton.textContent : '';
  var pon=function(t){ if(boton){ boton.disabled=true; boton.textContent=t; } };
  _arcZipDe(L, function(i, n){ pon('Armando el ZIP '+i+'/'+n+'…'); }).then(function(z){
    ARC.ocupado=false; if(boton){ boton.disabled=false; boton.textContent=antes; }
    if(!z.n){ toast('No se pudo bajar ninguno. Revisa tu conexión.'); return; }
    bajarBlob(z.blob, _arcNombreZip());
    toast(z.n+' archivos en un ZIP'+(z.fallos.length ? ' · '+z.fallos.length+' no se pudieron bajar' : ''));
  });
}
function _arcNombreZip(){ return 'Archivo de la obra - '+_arcNombreSano(nombreObraP()||'obra')+' - '+fechaLarga(hoyISO()).replace(/\//g, '-')+'.zip'; }
/* el ZIP de esas filas: { blob, n, ids:{los que entraron}, fallos:[nombres] } */
function _arcZipDe(L, avance){
  var usados={}, archivos=[], fallos=[], ids={}, total=0;
  return L.reduce(function(cad, f, i){
    return cad.then(function(){
      if(avance) avance(i+1, L.length);
      if(total>ARC_TOPE_BYTES){ fallos.push(f.nombre||'documento'); return; }
      return _arcBlob(f).then(function(b){ return b.arrayBuffer(); }).then(function(ab){
        total+=ab.byteLength;
        var n=_arcNombreBajar(f), base=n, k=2;
        while(usados[n.toLowerCase()]){ n=base.replace(/(\.[a-z0-9]{2,5})?$/i, ' ('+(k++)+')$1'); }
        usados[n.toLowerCase()]=1; archivos.push({n:n, b:new Uint8Array(ab)}); ids[String(f.id)]=1;
      }, function(){ fallos.push(f.nombre||'documento'); });
    });
  }, Promise.resolve()).then(function(){
    return { blob:archivos.length ? _arcZip(archivos) : null, n:archivos.length, ids:ids, fallos:fallos };
  });
}
var _ARC_CRC=null;
function _arcCrc(u8){
  if(!_ARC_CRC){ _ARC_CRC=new Uint32Array(256); for(var n=0;n<256;n++){ var c=n; for(var k=0;k<8;k++) c=(c&1) ? (0xEDB88320^(c>>>1)) : (c>>>1); _ARC_CRC[n]=c>>>0; } }
  var x=0xFFFFFFFF; for(var i=0;i<u8.length;i++) x=_ARC_CRC[(x^u8[i])&0xFF]^(x>>>8);
  return (x^0xFFFFFFFF)>>>0;
}
/* un ZIP sin comprimir (los PDF y las fotos ya vienen comprimidos): nombres en UTF-8 */
function _arcZip(archivos){
  var enc=new TextEncoder(), partes=[], central=[], off=0, d=new Date();
  var hora=((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xFFFF, dia=(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xFFFF;
  archivos.forEach(function(a){
    var nb=enc.encode(a.n), crc=_arcCrc(a.b), L=new DataView(new ArrayBuffer(30)), C=new DataView(new ArrayBuffer(46));
    L.setUint32(0, 0x04034b50, true); L.setUint16(4, 20, true); L.setUint16(6, 0x0800, true); L.setUint16(8, 0, true); L.setUint16(10, hora, true); L.setUint16(12, dia, true);
    L.setUint32(14, crc, true); L.setUint32(18, a.b.length, true); L.setUint32(22, a.b.length, true); L.setUint16(26, nb.length, true); L.setUint16(28, 0, true);
    partes.push(new Uint8Array(L.buffer), nb, a.b);
    C.setUint32(0, 0x02014b50, true); C.setUint16(4, 20, true); C.setUint16(6, 20, true); C.setUint16(8, 0x0800, true); C.setUint16(10, 0, true); C.setUint16(12, hora, true);
    C.setUint16(14, dia, true); C.setUint32(16, crc, true); C.setUint32(20, a.b.length, true); C.setUint32(24, a.b.length, true); C.setUint16(28, nb.length, true);
    C.setUint16(30, 0, true); C.setUint16(32, 0, true); C.setUint16(34, 0, true); C.setUint16(36, 0, true); C.setUint32(38, 0, true); C.setUint32(42, off, true);
    central.push(new Uint8Array(C.buffer), nb);
    off+=30+nb.length+a.b.length;
  });
  var tamC=0; central.forEach(function(x){ tamC+=x.length; });
  var E=new DataView(new ArrayBuffer(22));
  E.setUint32(0, 0x06054b50, true); E.setUint16(8, archivos.length, true); E.setUint16(10, archivos.length, true); E.setUint32(12, tamC, true); E.setUint32(16, off, true);
  return new Blob(partes.concat(central, [new Uint8Array(E.buffer)]), {type:'application/zip'});
}

/* ═══ UNIR EN UN PDF ═══════════════════════════════════════════════════════════════════════════════════
   De 1 a 100 (PDF o fotos), de la obra o de la computadora, en el orden que se elija. Los PDF entran con todas sus
   páginas tal cual (pdf-lib copia las páginas, no las vuelve a dibujar); cada foto, en una hoja A4 (de pie o
   echada, según la foto), centrada. Si se pide: una hoja de índice al inicio y el número de cada página. Lo que no
   se pudo leer (un PDF con contraseña, un enlace que no baja) se salta y se dice cuál. */
function cargarPdfLib(){
  if(window.PDFLib) return Promise.resolve(window.PDFLib);
  if(ARC._lib) return ARC._lib;
  ARC._lib=_cargarJS('pdflib/pdf-lib.min.js?v='+PDFLIB_V, function(){ return !!window.PDFLib; }).then(function(){ return window.PDFLib; });
  ARC._lib.catch(function(){ ARC._lib=null; });
  return ARC._lib;
}
function _arcItemDe(f){
  var I=arcInfo(f);
  return { id:String(f.id), n:f.nombre||'Documento', tipo:I.tipo, sub:(I.k==='esc' ? 'Escaneo · ' : '')+I.t+(I.fecha ? ' · '+fechaLarga(I.fecha) : ''), fecha:_arcClaveFecha(f), f:f };
}
function arcUnirAbrir(ids, op){
  op=op||{};
  var filas=(ids||[]).map(arcFila).filter(Boolean), va=filas.filter(_arcSeUne), no=filas.filter(function(f){ return !_arcSeUne(f); });
  var viejo=ARC.unir, pc=(viejo && !viejo.hecho) ? viejo.items.filter(function(x){ return x.file; }) : [];
  /* 09/10/2026 · sin nada elegido ya no se frena: se abre con «Del archivo de la obra» a la vista */
  if(!va.length && !pc.length && !op.elegir){ toast('Para unir, elige PDF o fotos.'); return; }
  var k={}; va.forEach(function(f){ var I=arcInfo(f); k[I.key]=I; });
  var ks=Object.keys(k), uno=(ks.length===1) ? k[ks[0]] : null;
  var dest='';
  if(uno && uno.k==='esc' && ARC.cfg.escaneos) dest=uno.key;
  else if(uno && uno.k==='doc' && _dcCarpetas().some(function(c){ return c.h===uno.key; })) dest=uno.key;
  ARC.unir={ items:va.map(_arcItemDe).concat(pc), no:no, nombre:(uno ? uno.t : 'Documentos unidos')+' · '+fechaLarga(hoyISO()), dest:dest,
             st:_dcEstado(dest.indexOf('esc:')===0 ? '' : dest), indice:false, numerar:false, corriendo:false, cancelar:false, hecho:null, arrastra:-1,
             peso:ARC.peso || 'liviano', elegir:!!(op.elegir || (!va.length && !pc.length)), busca:'', marca:{} };
  if(dest.indexOf('esc:')===0) ARC.unir.st.h=dest;
  abrirHoja('Unir en un PDF', va.length ? 'Con los PDF y las fotos que elegiste' : 'Elige los PDF y las fotos, y el orden', '<div id="arc-u-cuerpo"></div>',
    _arcUnirPieForm(), {sinFoco:true});
  _arcUnirForm();
}
function _arcUnirPieForm(){ return '<button type="button" class="bt sec" id="arc-u-no">Cancelar</button><button type="button" class="bt" id="arc-u-si">Unir</button>'; }
function _arcUnirForm(){
  var U=ARC.unir, c=$('arc-u-cuerpo'); if(!c || !U) return;
  var ex=_dcExtra('arcu', U.st);
  c.innerHTML=
    '<p class="ayuda" style="margin:0 0 10px">Se unen en este orden, de arriba abajo: cámbialo con ↑ ↓ o arrastrándolos. De 1 a '+ARC_TOPE_UNIR+' archivos, PDF o fotos.</p>'+
    '<div class="arc-u-orden"><span>Ordenar:</span><button type="button" class="bt sec chico" data-ord="fecha">Por fecha</button>'+
      '<button type="button" class="bt sec chico" data-ord="nombre">Por nombre</button><button type="button" class="bt sec chico" data-ord="vuelta">Al revés</button></div>'+
    '<ol class="arc-u-lista" id="arc-u-lista" aria-label="El orden en que se unen"></ol>'+
    '<div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin:0 0 6px"><button type="button" class="bt sec chico" id="arc-u-del"'+(U.elegir ? ' aria-expanded="true"' : ' aria-expanded="false"')+'>＋ Del archivo de la obra</button>'+
      '<label class="bt sec chico" for="arc-u-pc">＋ De tu computadora</label>'+
      '<input type="file" id="arc-u-pc" multiple accept="application/pdf,.pdf,image/jpeg,image/png,.jpg,.jpeg,.png" class="pi-oculto"><span class="ayuda" id="arc-u-cuenta" style="margin:0"></span></div>'+
    '<div class="arc-u-el" id="arc-u-el"'+(U.elegir ? '' : ' hidden')+'></div>'+
    (U.no.length ? '<p class="arc-u-no">No entran (solo se unen PDF y fotos): '+U.no.map(function(f){ return '«'+esc(f.nombre||'documento')+'» ('+esc(ARC_TIPO_ET[arcInfo(f).tipo])+')'; }).join(', ')+'.</p>' : '')+
    '<div class="campo" style="margin-top:14px"><label for="arc-u-nom">Nombre del PDF</label><input id="arc-u-nom" maxlength="120" value="'+esc(U.nombre)+'"></div>'+
    '<div class="campo"><label for="arcu-c">Guardarlo también en</label>'+_arcSelDestino('arcu-c', U.st.h, {descargar:true, sinFotos:true})+'</div>'+
    '<div class="dc-extra campo" id="arcu-ex"'+(ex ? '' : ' hidden')+'>'+ex+'</div>'+
    '<p class="arc-mv-nota" style="margin:-6px 0 12px">Primero lo ves. Después lo descargas y, si pesa 25 MB o menos, lo guardas en esa carpeta: aquí y en la app.</p>'+
    '<div class="campo" style="margin-bottom:4px"><label>Peso del PDF</label></div>'+
    '<div class="arc-pesos" role="radiogroup" aria-label="Peso del PDF">'+ARC_PESOS.map(function(P){
      return '<label class="'+(U.peso===P.k ? 'on' : '')+'" for="arc-u-p-'+P.k+'"><input type="radio" name="arc-u-peso" id="arc-u-p-'+P.k+'" value="'+P.k+'"'+(U.peso===P.k ? ' checked' : '')+'>'+
        '<span><b>'+esc(P.n)+'</b><small>'+esc(P.d)+'</small></span></label>'; }).join('')+'</div>'+
    '<label class="arc-op" for="arc-u-ind"><input type="checkbox" id="arc-u-ind"'+(U.indice?' checked':'')+'><span>Una hoja de <b>índice</b> al inicio: cada documento con la página donde empieza</span></label>'+
    '<label class="arc-op" for="arc-u-num"><input type="checkbox" id="arc-u-num"'+(U.numerar?' checked':'')+'><span><b>Numerar las páginas</b>, abajo al centro («3 / 47»)</span></label>'+
    '<div id="arc-u-prog" hidden><div class="arc-prog"><i id="arc-u-barra"></i></div><div class="arc-prog-t" id="arc-u-prog-t"></div></div>'+
    '<div class="msg" id="arc-u-msg"></div>';
  $('arc-u-nom').oninput=function(){ U.nombre=this.value; };
  $('arc-u-ind').onchange=function(){ U.indice=this.checked; };
  $('arc-u-num').onchange=function(){ U.numerar=this.checked; };
  Array.prototype.forEach.call(c.querySelectorAll('input[name="arc-u-peso"]'), function(r){ r.onchange=function(){
    if(!r.checked) return; U.peso=r.value; ARC.peso=r.value;
    Array.prototype.forEach.call(c.querySelectorAll('.arc-pesos label'), function(l){ l.classList.toggle('on', l.getAttribute('for')==='arc-u-p-'+r.value); });
  }; });
  $('arc-u-del').onclick=function(){ U.elegir=!U.elegir; this.setAttribute('aria-expanded', U.elegir ? 'true' : 'false'); _arcUnirElegir(); if(U.elegir){ try{ $('arc-u-q').focus(); }catch(_f){} } };
  _arcUnirElegir();
  var go=function(){ _dcCablear('arcu', U.st, function(){ var m=$('arc-u-msg'); if(m && /mal/.test(m.className)){ m.className='msg'; m.textContent=''; } }); };
  if(DC.subc) go(); else dcSubcTraer().then(go, go);
  $('arc-u-pc').onchange=function(){ _arcUnirSumarPC(this.files); this.value=''; };
  Array.prototype.forEach.call(c.querySelectorAll('[data-ord]'), function(b){ b.onclick=function(){
    var o=b.getAttribute('data-ord');
    if(o==='vuelta') U.items.reverse();
    else U.items.sort(function(x, y){ return o==='nombre' ? String(x.n).localeCompare(String(y.n), 'es', {sensitivity:'base', numeric:true}) : (x.fecha<y.fecha ? -1 : x.fecha>y.fecha ? 1 : 0); });
    _arcUnirLista();
  }; });
  $('arc-u-no').onclick=function(){ if(U.corriendo){ U.cancelar=true; this.disabled=true; this.textContent='Cancelando…'; } else cerrarHoja(); };
  $('arc-u-si').onclick=_arcUnirIr;
  _arcUnirLista();
}
function _arcUnirSumarPC(files){
  var U=ARC.unir; if(!U) return;
  var malos=[];
  Array.prototype.forEach.call(files||[], function(f){
    var pdf=/pdf/i.test(f.type||'') || /\.pdf$/i.test(f.name||''), img=/^image\/(jpeg|png)$/i.test(f.type||'') || /\.(jpe?g|png)$/i.test(f.name||'');
    if(!pdf && !img){ malos.push(f.name+' (no es PDF ni foto)'); return; }
    if(!(f.size>0)){ malos.push(f.name+' (está vacío)'); return; }
    U.items.push({ id:'pc-'+Date.now()+'-'+Math.random().toString(36).slice(2, 7), n:String(f.name||'archivo').replace(/\.[a-z0-9]{2,5}$/i, ''), tipo:pdf ? 'pdf' : 'img',
                   sub:'De tu computadora · '+_dcPeso(f.size), fecha:_arcDia(new Date(f.lastModified||Date.now()).toISOString())+'|', file:f });
  });
  _arcUnirLista();
  var m=$('arc-u-msg'); if(m){ m.className=malos.length ? 'msg mal' : 'msg'; m.textContent=malos.length ? 'No entran: '+malos.join(', ')+'.' : ''; }
}
/* 09/10/2026 · «＋ Del archivo de la obra»: los PDF y las fotos que se ven en la web, con buscador; los marcados se suman
   al final de la lista (en el orden en que se marcaron) */
var ARC_ELEGIR_MAX=150;
function _arcUnirElegir(){
  var U=ARC.unir, c=$('arc-u-el'); if(!c || !U) return;
  c.hidden=!U.elegir || !!U.corriendo; if(c.hidden){ c.innerHTML=''; return; }
  var ya={}; U.items.forEach(function(it){ ya[String(it.id)]=1; });
  var q=_dcNorm(U.busca||''), pal=q ? q.split(' ') : [];
  var L=(DC.filas||[]).filter(arcVisible).filter(_arcSeUne).filter(function(f){ return !ya[String(f.id)]; });
  if(_arcModoEsc()) L.sort(function(a, b){ return (_arcDeLaApp(b) ? 1 : 0)-(_arcDeLaApp(a) ? 1 : 0); });
  if(pal.length) L=L.filter(function(f){ var I=arcInfo(f), t=_dcNorm([f.nombre, I.t, I.g, I.det, I.fecha ? fechaLarga(I.fecha) : ''].join(' ')); return pal.every(function(p){ return t.indexOf(p)>-1; }); });
  L=_arcOrdenar(L.slice());
  var n=Object.keys(U.marca).filter(function(id){ return U.marca[id]; }).length, ver=L.slice(0, ARC_ELEGIR_MAX);
  var foco=(document.activeElement && document.activeElement.id==='arc-u-q') ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
  c.innerHTML='<div class="arc-u-el-cab"><input type="search" id="arc-u-q" placeholder="Buscar por nombre, carpeta o fecha" aria-label="Buscar en el archivo" value="'+esc(U.busca||'')+'">'+
      '<button type="button" class="bt chico" id="arc-u-el-si"'+(n ? '' : ' disabled')+'>'+(n ? 'Agregar '+n : 'Agregar')+'</button></div>'+
    (ver.length ? '<ul aria-label="PDF y fotos del archivo">'+ver.map(function(f){
      var id=String(f.id), I=arcInfo(f);
      return '<li><label><input type="checkbox" data-el="'+esc(id)+'"'+(U.marca[id] ? ' checked' : '')+'><span class="arc-tipo '+I.tipo+'">'+ARC_TIPO_SIG[I.tipo]+'</span>'+
        '<span style="min-width:0"><b title="'+esc(f.nombre||'')+'">'+esc(f.nombre||'Documento')+'</b><small>'+esc(_arcSub(f))+'</small></span></label></li>'; }).join('')+'</ul>'
      : '<p>'+(pal.length ? 'Nada con «'+esc(U.busca)+'».' : 'No quedan PDF ni fotos para sumar.')+'</p>')+
    (L.length>ver.length ? '<p>Se ven '+ver.length+' de '+L.length+': escribe para encontrar los demás.</p>' : '');
  var qi=$('arc-u-q'), tq=null;
  qi.oninput=function(){ var v=this.value; if(tq) clearTimeout(tq); tq=setTimeout(function(){ U.busca=v; _arcUnirElegir(); }, 160); };
  if(foco){ try{ qi.focus(); qi.setSelectionRange(foco[0], foco[1]); }catch(_s){} }
  Array.prototype.forEach.call(c.querySelectorAll('[data-el]'), function(k){ k.onchange=function(){
    var id=k.getAttribute('data-el'); if(k.checked) U.marca[id]=Date.now(); else delete U.marca[id];
    var m=Object.keys(U.marca).length, b=$('arc-u-el-si'); if(b){ b.disabled=!m; b.textContent=m ? 'Agregar '+m : 'Agregar'; }
  }; });
  $('arc-u-el-si').onclick=function(){
    var ids=Object.keys(U.marca).sort(function(a, b){ return U.marca[a]-U.marca[b]; });
    ids.map(arcFila).filter(function(f){ return f && _arcSeUne(f); }).forEach(function(f){ U.items.push(_arcItemDe(f)); });
    U.marca={}; _arcUnirLista(); _arcUnirElegir();
    var m=$('arc-u-msg'); if(m && /mal/.test(m.className)){ m.className='msg'; m.textContent=''; }
  };
}
function _arcUnirLista(){
  var U=ARC.unir, ol=$('arc-u-lista'); if(!ol || !U) return;
  var n=U.items.length, quieto=U.corriendo;
  ol.innerHTML=n ? U.items.map(function(it, i){
    return '<li data-i="'+i+'"'+(quieto ? '' : ' draggable="true"')+'><span class="arc-u-n">'+(i+1)+'</span><span class="arc-tipo '+it.tipo+'">'+ARC_TIPO_SIG[it.tipo]+'</span>'+
      '<span style="min-width:0"><b title="'+esc(it.n)+'">'+esc(it.n)+'</b><small>'+esc(it.sub||'')+'</small></span>'+
      '<span class="arc-u-b"><button type="button" data-u="sube" aria-label="Subir «'+esc(it.n)+'»"'+(i && !quieto?'':' disabled')+'>↑</button>'+
        '<button type="button" data-u="baja" aria-label="Bajar «'+esc(it.n)+'»"'+(i<n-1 && !quieto?'':' disabled')+'>↓</button>'+
        '<button type="button" data-u="fuera" aria-label="Sacar «'+esc(it.n)+'»"'+(quieto?' disabled':'')+'>✕</button></span></li>';
  }).join('') : '<li style="display:block; color:var(--gris); font-size:13px">Todavía no hay nada que unir: súmalos con «＋ Del archivo de la obra» o «＋ De tu computadora».</li>';
  var cu=$('arc-u-cuenta'); if(cu) cu.textContent=n+' de '+ARC_TOPE_UNIR+' como máximo';
  var si=$('arc-u-si');
  if(si && !U.corriendo && !U.hecho){
    si.textContent=n ? 'Unir '+(n===1 ? 'en un PDF' : 'los '+n+' en un PDF') : 'Unir'; si.disabled=!n || n>ARC_TOPE_UNIR;
    var m=$('arc-u-msg'); if(m && n>ARC_TOPE_UNIR){ m.className='msg mal'; m.textContent='Son '+n+': el tope para unir es '+ARC_TOPE_UNIR+'. Saca '+(n-ARC_TOPE_UNIR)+'.'; }
  }
  if(quieto) return;
  Array.prototype.forEach.call(ol.querySelectorAll('[data-u]'), function(b){ b.onclick=function(){
    var i=+b.closest('[data-i]').getAttribute('data-i'), q=b.getAttribute('data-u'), L=U.items;
    if(q==='sube' && i>0){ L.splice(i-1, 0, L.splice(i, 1)[0]); _arcUnirLista(); try{ ol.querySelector('[data-i="'+(i-1)+'"] [data-u="sube"]').focus(); }catch(_e){} }
    else if(q==='baja' && i<L.length-1){ L.splice(i+1, 0, L.splice(i, 1)[0]); _arcUnirLista(); try{ ol.querySelector('[data-i="'+(i+1)+'"] [data-u="baja"]').focus(); }catch(_e){} }
    else if(q==='fuera'){ L.splice(i, 1); _arcUnirLista(); _arcUnirElegir(); }
  }; });
  /* arrastrar para ordenar (en la computadora) */
  Array.prototype.forEach.call(ol.querySelectorAll('li[draggable]'), function(li){
    li.addEventListener('dragstart', function(ev){ U.arrastra=+li.getAttribute('data-i'); li.classList.add('arrastra'); try{ ev.dataTransfer.effectAllowed='move'; ev.dataTransfer.setData('text/plain', String(U.arrastra)); }catch(_d){} });
    li.addEventListener('dragend', function(){ li.classList.remove('arrastra'); U.arrastra=-1; Array.prototype.forEach.call(ol.querySelectorAll('.sobre'), function(x){ x.classList.remove('sobre'); }); });
    li.addEventListener('dragover', function(ev){ if(U.arrastra<0) return; ev.preventDefault(); li.classList.add('sobre'); });
    li.addEventListener('dragleave', function(){ li.classList.remove('sobre'); });
    li.addEventListener('drop', function(ev){
      ev.preventDefault(); var a=U.arrastra, b=+li.getAttribute('data-i'); if(a<0 || a===b) return;
      U.items.splice(b, 0, U.items.splice(a, 1)[0]); U.arrastra=-1; _arcUnirLista();
    });
  });
}
function _arcUnirIr(){
  var U=ARC.unir, m=$('arc-u-msg'); if(!U || U.corriendo) return;
  var nom=String(U.nombre||'').replace(/\s+/g, ' ').trim();
  if(nom.length<3){ m.className='msg mal'; m.textContent='Ponle un nombre al PDF.'; $('arc-u-nom').focus(); return; }
  if(!U.items.length){ m.className='msg mal'; m.textContent='No hay nada que unir.'; return; }
  if(U.items.length>ARC_TOPE_UNIR){ m.className='msg mal'; m.textContent='El tope para unir es '+ARC_TOPE_UNIR+'.'; return; }
  var d=String(U.st.h||''), r={h:''};
  if(d && d.indexOf('esc:')!==0){ r=_dcHoja(U.st); if(r.err){ m.className='msg mal'; m.textContent=r.err; return; } }
  U.nombre=nom.slice(0, 120); U.destino={ h:d ? (d.indexOf('esc:')===0 ? 'asistencia' : r.h) : '', clase:d.indexOf('esc:')===0 ? d.slice(4) : '', nuevo:r.nuevo || null,
    t:d ? (d.indexOf('esc:')===0 ? 'Escaneos · '+_arcClaseEt(d.slice(4)) : dcCarpetaDe(r.h).t) : '' };
  U.corriendo=true; U.cancelar=false;
  Array.prototype.forEach.call($('arc-u-cuerpo').querySelectorAll('input, select, .arc-u-orden button, label.bt, #arc-u-del'), function(x){ if(x.tagName==='LABEL') x.style.pointerEvents='none'; else x.disabled=true; });
  _arcUnirLista(); _arcUnirElegir();
  var si=$('arc-u-si'); si.disabled=true; si.textContent='Uniendo…';
  $('arc-u-prog').hidden=false; m.className='msg'; m.textContent='';
  _arcUnirCorrer(function(i, n, t){
    var b=$('arc-u-barra'), tt=$('arc-u-prog-t');
    if(b) b.style.width=Math.round(100*i/Math.max(1, n))+'%';
    if(tt) tt.textContent=t;
  }).then(function(res){
    U.corriendo=false;
    if(!res){ cerrarHoja(); toast('Cancelado: no se armó el PDF'); return; }
    U.hecho=res; _arcUnirListo(res);
  }, function(e){
    U.corriendo=false;
    var t=(e && e.nada) ? 'No se pudo unir ninguno'+(e.fallos && e.fallos.length ? ': '+e.fallos.map(function(x){ return '«'+x.n+'» ('+x.por+')'; }).join(', ') : '.')
         : (e && e.tope) ? 'Entre todos pasan de '+Math.round(ARC_TOPE_BYTES/1048576)+' MB: es demasiado para armarlo en el navegador. Une menos de una vez.'
         : (e==='sin_lib' ? 'No se pudo cargar lo que une los PDF. Revisa tu conexión e inténtalo otra vez.' : 'No se pudo armar el PDF. Inténtalo otra vez.');
    m.className='msg mal'; m.textContent=t; $('arc-u-prog').hidden=true;
    Array.prototype.forEach.call($('arc-u-cuerpo').querySelectorAll('input, select, .arc-u-orden button, label.bt, #arc-u-del'), function(x){ if(x.tagName==='LABEL') x.style.pointerEvents=''; else x.disabled=false; });
    var no=$('arc-u-no'); if(no){ no.disabled=false; no.textContent='Cancelar'; }
    _arcUnirLista(); _arcUnirElegir();
  });
}
function _arcBytesDe(it){
  if(it.file) return it.file.arrayBuffer();
  return _arcBlob(it.f).then(function(b){ return b.arrayBuffer(); });
}
function _arcEsPdf(u8){
  var tope=Math.min(u8.length-5, 1024);
  for(var i=0;i<tope;i++) if(u8[i]===0x25 && u8[i+1]===0x50 && u8[i+2]===0x44 && u8[i+3]===0x46 && u8[i+4]===0x2D) return true;
  return false;
}
/* la foto, derecha (respeta cómo se tomó) y en JPG de hasta 2480 px de lado (una A4 a 300 ppp): pesa poco y se ve bien.
   09/10/2026 · con «Liviano» o «Muy liviano», el lado y la calidad de ese peso */
function _arcFotoJpg(u8, lado, calidad){
  var blob=new Blob([u8]);
  var dib=(typeof createImageBitmap==='function') ? createImageBitmap(blob, {imageOrientation:'from-image'}).catch(function(){ return createImageBitmap(blob); })
    : new Promise(function(res, rej){ var im=new Image(), u=URL.createObjectURL(blob); im.onload=function(){ res(im); setTimeout(function(){ URL.revokeObjectURL(u); }, 1000); }; im.onerror=function(){ rej('foto'); }; im.src=u; });
  return dib.then(function(bm){
    var W=bm.width||bm.naturalWidth, H=bm.height||bm.naturalHeight; if(!W || !H) return Promise.reject('foto');
    var s=Math.min(1, (lado || 2480)/Math.max(W, H)), cv=document.createElement('canvas');
    cv.width=Math.max(1, Math.round(W*s)); cv.height=Math.max(1, Math.round(H*s));
    var x=cv.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(bm, 0, 0, cv.width, cv.height);
    try{ if(bm.close) bm.close(); }catch(_c){}
    return new Promise(function(res, rej){ cv.toBlob(function(b){ cv.width=1; cv.height=1; if(!b){ rej('foto'); return; } b.arrayBuffer().then(function(ab){ res(new Uint8Array(ab)); }, rej); }, 'image/jpeg', calidad || 0.9); });
  }, function(){ return Promise.reject('foto'); });
}
/* 09/10/2026 · ACHICAR UN PDF DE HOJAS ESCANEADAS: cada página se dibuja con pdf.js a los ppp del peso elegido y se guarda
   como JPG. Devuelve { pags:[{ jpg, w, h }], bytes } (w y h en puntos, ya con su giro), o null si no se pudo. Las
   páginas se dibujan una por una y el lienzo se suelta enseguida: un PDF de 60 hojas no llena la memoria. */
var ARC_LIENZO_MAX=2600;
function _arcRasterizar(u8, P, avance){
  if(typeof pdfjsP!=='function') return Promise.resolve(null);
  return pdfjsP().then(function(pdfjs){
    return pdfjs.getDocument({ data:new Uint8Array(u8), isEvalSupported:false }).promise;
  }).then(function(doc){
    var n=doc.numPages||0, out=[], bytes=0;
    var una=function(i){
      if(i>n) return Promise.resolve();
      if(ARC.unir && ARC.unir.cancelar) return Promise.resolve();
      if(avance) avance(i, n);
      return doc.getPage(i).then(function(pg){
        var v1=pg.getViewport({ scale:1 }), s=P.ppp/72, mx=Math.max(v1.width, v1.height)*s;
        if(mx>ARC_LIENZO_MAX) s*=ARC_LIENZO_MAX/mx;
        var vp=pg.getViewport({ scale:s }), cv=document.createElement('canvas');
        cv.width=Math.max(1, Math.round(vp.width)); cv.height=Math.max(1, Math.round(vp.height));
        var x=cv.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0, 0, cv.width, cv.height);
        return pg.render({ canvasContext:x, canvas:cv, viewport:vp }).promise.then(function(){
          return new Promise(function(ok, mal){ cv.toBlob(function(b){ cv.width=1; cv.height=1; b ? ok(b) : mal('jpg'); }, 'image/jpeg', P.q); });
        }).then(function(b){ return b.arrayBuffer(); }).then(function(ab){
          var j=new Uint8Array(ab); bytes+=j.length; out.push({ jpg:j, w:v1.width, h:v1.height });
          try{ pg.cleanup(); }catch(_c){}
          return una(i+1);
        });
      });
    };
    return una(1).then(function(){ try{ doc.destroy(); }catch(_d){} return (out.length===n && n) ? { pags:out, bytes:bytes } : null; },
                        function(){ try{ doc.destroy(); }catch(_d){} return null; });
  }).catch(function(){ return null; });
}
function _arcPorQue(e){
  var t=String((e && e.message) || e || '');
  if(/encrypt/i.test(t)) return 'tiene contraseña';
  if(e==='foto') return 'la foto no se pudo leer';
  if(typeof e==='number') return 'no se pudo bajar';
  if(/fetch|network|Failed/i.test(t)) return 'no se pudo bajar';
  return 'no se pudo leer';
}
var ARC_A4=[595.28, 841.89];
function _arcUnirCorrer(avance){
  var U=ARC.unir;
  return cargarPdfLib().catch(function(){ return Promise.reject('sin_lib'); }).then(function(P){
    return P.PDFDocument.create().then(function(out){
      var hechos=[], fallos=[], total=0, n=U.items.length, PZ=arcPeso(U.peso), achicados=0;
      return U.items.reduce(function(cad, it, i){
        return cad.then(function(){
          if(U.cancelar) return;
          avance(i, n, 'Uniendo '+(i+1)+' de '+n+' · «'+it.n+'»');
          return _arcBytesDe(it).then(function(ab){
            total+=ab.byteLength; if(total>ARC_TOPE_BYTES) return Promise.reject({tope:1});
            var u8=new Uint8Array(ab), ini=out.getPageCount(), pesaba=ab.byteLength;
            if(it.tipo==='pdf' && !_arcEsPdf(u8)) return Promise.reject('no_pdf');
            if(_arcEsPdf(u8)){
              return P.PDFDocument.load(u8, {updateMetadata:false}).then(function(src){
                var np=src.getPageCount();
                /* 09/10/2026 · ¿se achica? Solo si se pidió y si pesa como hojas escaneadas; y solo si de verdad ahorra */
                var achica=(PZ.ppp && np && pesaba/np>ARC_ESC_POR_PAG) ? _arcRasterizar(u8, PZ, function(p, t){ avance(i, n, 'Achicando «'+it.n+'» · hoja '+p+' de '+t); }) : Promise.resolve(null);
                return achica.then(function(R){
                  if(R && R.bytes<pesaba*0.85){
                    return R.pags.reduce(function(c2, pp){
                      return c2.then(function(){ return out.embedJpg(pp.jpg).then(function(img){ var pg=out.addPage([pp.w, pp.h]); pg.drawImage(img, { x:0, y:0, width:pp.w, height:pp.h }); }); });
                    }, Promise.resolve()).then(function(){ achicados++; return R.pags.length; });
                  }
                  return out.copyPages(src, src.getPageIndices()).then(function(ps){ ps.forEach(function(p){ out.addPage(p); }); return ps.length; });
                });
              }).then(function(np){ hechos.push({n:it.n, ini:ini, np:np, id:it.id, bytes:pesaba}); });
            }
            return _arcFotoJpg(u8, PZ.lado, PZ.q).then(function(j){ return out.embedJpg(j); }).then(function(img){
              var ech=img.width>img.height, W=ech ? ARC_A4[1] : ARC_A4[0], H=ech ? ARC_A4[0] : ARC_A4[1], M=24;
              var s=Math.min((W-2*M)/img.width, (H-2*M)/img.height), w=img.width*s, h=img.height*s;
              var pg=out.addPage([W, H]); pg.drawImage(img, {x:(W-w)/2, y:(H-h)/2, width:w, height:h});
              hechos.push({n:it.n, ini:ini, np:1, id:it.id, bytes:pesaba});
            });
          }).catch(function(e){ if(e && e.tope) return Promise.reject(e); fallos.push({n:it.n, por:_arcPorQue(e)}); });
        });
      }, Promise.resolve()).then(function(){
        if(U.cancelar) return null;
        if(!hechos.length) return Promise.reject({nada:1, fallos:fallos});
        avance(n, n, 'Armando el PDF…');
        return (U.indice ? _arcIndice(P, out, hechos) : Promise.resolve(0)).then(function(nInd){
          return (U.numerar ? _arcNumerar(P, out) : Promise.resolve()).then(function(){
            try{ out.setTitle(_arcTxt(U.nombre)); out.setCreator('OBRASST'); out.setProducer('OBRASST · pdf-lib'); out.setCreationDate(new Date()); out.setModificationDate(new Date()); }catch(_m){}
            return out.save({ useObjectStreams:true });
          }).then(function(u8){
            return { blob:new Blob([u8], {type:'application/pdf'}), pags:out.getPageCount(), hechos:hechos, fallos:fallos, indice:nInd, total:total, achicados:achicados, peso:PZ.k };
          });
        });
      });
    });
  });
}
/* el texto que va dentro del PDF: las letras de Helvetica (las del español entran todas) */
function _arcTxt(s){
  s=String(s==null ? '' : s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
  var o='';
  for(var i=0;i<s.length;i++){
    var ch=s.charAt(i), c=s.charCodeAt(i);
    if((c>=32 && c<=126) || (c>=160 && c<=255) || '–—•…€'.indexOf(ch)>-1){ o+=ch; continue; }
    var b=ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
    if(b.length===1 && b.charCodeAt(0)>=32 && b.charCodeAt(0)<=126) o+=b;
  }
  return o;
}
function _arcCorta(s, f, t, max){
  if(f.widthOfTextAtSize(s, t)<=max) return s;
  while(s.length>1 && f.widthOfTextAtSize(s+'…', t)>max) s=s.slice(0, -1);
  return s.replace(/\s+$/, '')+'…';
}
/* la hoja de índice: cada documento con la página donde empieza (ya contadas las del índice) */
function _arcIndice(P, out, hechos){
  return Promise.all([out.embedFont(P.StandardFonts.Helvetica), out.embedFont(P.StandardFonts.HelveticaBold)]).then(function(F){
    var f=F[0], fb=F[1], W=ARC_A4[0], H=ARC_A4[1], M=56, lh=18, arriba=H-M-84, porPag=Math.max(1, Math.floor((arriba-M)/lh));
    var nP=Math.ceil(hechos.length/porPag), tinta=P.rgb(0.043, 0.165, 0.227), gris=P.rgb(0.42, 0.49, 0.53), clara=P.rgb(0.72, 0.76, 0.79);
    var obra=_arcTxt(nombreObraP()||''), linea2=(obra ? obra+' · ' : '')+fechaLarga(hoyISO())+' · '+hechos.length+' documento'+(hechos.length===1?'':'s');
    for(var p=0;p<nP;p++){
      var pg=out.insertPage(p, [W, H]);
      pg.drawText(p ? 'Índice (sigue)' : 'Índice', {x:M, y:H-M-8, size:20, font:fb, color:tinta});
      pg.drawText(_arcCorta(_arcTxt(ARC.unir.nombre), f, 11.5, W-2*M), {x:M, y:H-M-32, size:11.5, font:f, color:tinta});
      pg.drawText(_arcCorta(_arcTxt(linea2), f, 9.5, W-2*M), {x:M, y:H-M-49, size:9.5, font:f, color:gris});
      pg.drawLine({start:{x:M, y:H-M-62}, end:{x:W-M, y:H-M-62}, thickness:0.6, color:clara});
      var y=arriba;
      for(var i=p*porPag; i<Math.min(hechos.length, (p+1)*porPag); i++){
        var h=hechos[i], num=String(h.ini+1+nP), pre=(i+1)+'.', wn=fb.widthOfTextAtSize(num, 10.5);
        var nom=_arcCorta(_arcTxt(h.n)||'Documento', f, 10.5, W-2*M-30-wn-24), wnom=f.widthOfTextAtSize(nom, 10.5);
        pg.drawText(pre, {x:M, y:y, size:10.5, font:f, color:gris});
        pg.drawText(nom, {x:M+30, y:y, size:10.5, font:f, color:tinta});
        var x0=M+30+wnom+6, x1=W-M-wn-6, wp=f.widthOfTextAtSize('.', 10.5), k=Math.floor((x1-x0)/(wp*1.6));
        for(var d=0; d<k; d++) pg.drawText('.', {x:x0+d*wp*1.6, y:y, size:10.5, font:f, color:clara});
        pg.drawText(num, {x:W-M-wn, y:y, size:10.5, font:fb, color:tinta});
        y-=lh;
      }
    }
    return nP;
  });
}
/* el número de cada página, abajo al centro, derecho aunque la página venga girada */
function _arcNumerar(P, out){
  return out.embedFont(P.StandardFonts.Helvetica).then(function(f){
    var ps=out.getPages(), N=ps.length, col=P.rgb(0.35, 0.4, 0.45);
    ps.forEach(function(pg, i){
      var t=(i+1)+' / '+N, s=8.5, w=f.widthOfTextAtSize(t, s), b=pg.getCropBox(), r=(((pg.getRotation().angle||0)%360)+360)%360, m=14, x, y, giro=0;
      if(r===90){ x=b.x+b.width-m; y=b.y+b.height/2-w/2; giro=90; }
      else if(r===180){ x=b.x+b.width/2+w/2; y=b.y+b.height-m; giro=180; }
      else if(r===270){ x=b.x+m; y=b.y+b.height/2+w/2; giro=270; }
      else { x=b.x+b.width/2-w/2; y=b.y+m-3; }
      pg.drawText(t, {x:x, y:y, size:s, font:f, color:col, rotate:P.degrees(giro)});
    });
  });
}
/* LISTO (09/10/2026): primero se VE. Desde aquí: descargarlo, guardarlo en la carpeta elegida (si pesa 25 MB o menos),
   volver a cambiar el orden o el peso, y decidir qué pasa con los documentos que se unieron (dejarlos, quitarlos y
   liberar su espacio, o bajarlos en un ZIP a la computadora y después quitarlos). Quitar los originales solo se ofrece
   cuando el PDF unido ya está a salvo: descargado o guardado en la obra. */
function _arcUnirListo(res){
  var U=ARC.unir, nombreA=_arcNombreSano(U.nombre)+'.pdf', D=U.destino||{h:''};
  U.bajado=false; U.guardado=''; U.limpio='';
  var porId={}; res.hechos.forEach(function(h){ if(h.id) porId[String(h.id)]=h; });
  /* los originales que se pueden quitar: los que vinieron del archivo de la obra (no de la computadora) y entraron */
  var orig=U.items.filter(function(it){ return !it.file && it.f && porId[String(it.id)] && arcInfo(it.f).editable && arcFila(it.id); }).map(function(it){ return it.f; });
  var pesanOrig=orig.reduce(function(s, f){ var h=porId[String(f.id)]; return s+((h && h.bytes) || 0); }, 0);
  var pie=$('hoja-pie');
  if(pie) pie.innerHTML='<button type="button" class="bt sec" id="arc-u-volver">← Cambiar el orden o el peso</button><button type="button" class="bt" id="arc-u-cerrar">Listo</button>';
  var achico=(res.achicados || (res.peso!=='tal' && res.blob.size<res.total*0.9));
  var h='<div class="arc-res"><b>✓ Listo: «'+esc(U.nombre)+'»</b><span class="peso">'+res.pags+' página'+(res.pags===1?'':'s')+' · <b style="display:inline;color:inherit;font-size:inherit">'+esc(_dcPeso(res.blob.size))+'</b> · '+
      res.hechos.length+' documento'+(res.hechos.length===1?'':'s')+(res.indice ? ' y el índice' : '')+
      (achico ? '. Los originales sumaban '+esc(_dcPeso(res.total))+'.' : '.')+'</span>'+
      '<div class="pdfv" id="arc-u-ver" aria-label="Vista previa del PDF unido"></div>'+
      '<div class="acc"><button type="button" class="bt chico" id="arc-u-bajar">⬇ Descargar el PDF</button>'+
      (D.h ? '<button type="button" class="bt sec chico" id="arc-u-guardar">Guardar en «'+esc(D.t)+'»</button>' : '')+'</div>'+
      '<p class="arc-mv-nota" id="arc-u-estado" style="margin:8px 0 0"></p></div>';
  if(res.fallos.length) h+='<div class="aviso ojo"><b>No entraron '+res.fallos.length+':</b> '+res.fallos.map(function(x){ return '«'+esc(x.n)+'» ('+esc(x.por)+')'; }).join(', ')+'.</div>';
  if(orig.length){
    h+='<div class="arc-limpia" id="arc-u-limpia"><h3>¿Y '+(orig.length===1 ? 'el documento que uniste' : 'los '+orig.length+' documentos que uniste')+'?</h3>'+
      '<p>'+(orig.length===1 ? 'Pesa ' : 'Pesan ')+esc(_dcPeso(pesanOrig))+' del espacio de tu plan, y ya '+(orig.length===1 ? 'está' : 'están')+' dentro del PDF unido.</p>'+
      '<label class="arc-op" for="arc-u-l-dejar"><input type="radio" name="arc-u-l" id="arc-u-l-dejar" value="dejar" checked><span><b>Dejarlos</b> en sus carpetas</span></label>'+
      '<label class="arc-op" for="arc-u-l-quitar"><input type="radio" name="arc-u-l" id="arc-u-l-quitar" value="quitar"><span><b>Quitarlos</b> y liberar su espacio</span></label>'+
      '<label class="arc-op" for="arc-u-l-zip"><input type="radio" name="arc-u-l" id="arc-u-l-zip" value="zip"><span><b>Bajarlos en un ZIP</b> a esta computadora y después quitarlos</span></label>'+
      '<p class="arc-mv-nota">Se quitan aquí y en la app de todo el equipo. No se puede deshacer.</p>'+
      '<div class="acc"><button type="button" class="bt sec chico" id="arc-u-aplicar">Aplicar</button></div><div class="msg" id="arc-u-l-msg"></div></div>';
  }
  $('arc-u-cuerpo').innerHTML=h;
  try{ pdfVistaP($('arc-u-ver'), res.blob, { max:60 }); }catch(_v){ $('arc-u-ver').innerHTML='<div class="pdfv-msg">La vista previa no está disponible aquí: descárgalo para verlo.</div>'; }
  var estado=function(){
    var e=$('arc-u-estado'); if(!e) return;
    var q=[];
    if(U.bajado) q.push('Ya se descargó como «'+nombreA+'».');
    if(U.guardado==='ok') q.push('Quedó también en «'+D.t+'»: ya sale en la app.');
    else if(U.guardado==='grande') q.push('Pesa más de 25 MB (el tope por archivo de la obra): no se puede guardar en «'+D.t+'». Descárgalo, o prueba con «Muy liviano».');
    else if(U.guardado==='yendo') q.push('Guardándolo en «'+D.t+'»…');
    else if(U.guardado) q.push('No se pudo guardar en «'+D.t+'»: '+U.guardado);
    if(!q.length) q.push(D.h ? 'Revísalo arriba. Descárgalo, guárdalo en «'+D.t+'», o las dos cosas.' : 'Revísalo arriba y descárgalo.');
    e.textContent=q.join(' ');
    var g=$('arc-u-guardar'); if(g){ g.disabled=(U.guardado==='ok' || U.guardado==='yendo' || U.guardado==='grande'); if(U.guardado==='ok') g.textContent='✓ Guardado en «'+D.t+'»'; }
    var ap=$('arc-u-aplicar'), lm=$('arc-u-l-msg'), aSalvo=(U.bajado || U.guardado==='ok');
    if(ap && !U.limpio){
      var r=(document.querySelector('input[name="arc-u-l"]:checked')||{}).value||'dejar';
      ap.disabled=(r==='quitar' && !aSalvo);
      if(lm){ lm.className=(r==='quitar' && !aSalvo) ? 'msg gris' : 'msg'; lm.textContent=(r==='quitar' && !aSalvo) ? 'Primero descarga el PDF unido o guárdalo en la obra: si no, al quitarlos te quedarías sin ellos.' : ''; }
    }
  };
  $('arc-u-bajar').onclick=function(){ bajarBlob(res.blob, nombreA); U.bajado=true; estado(); toast('Descargado: '+nombreA); };
  if($('arc-u-guardar')) $('arc-u-guardar').onclick=function(){
    if(res.blob.size>ARC_TOPE_GUARDAR){ U.guardado='grande'; estado(); return; }
    U.guardado='yendo'; estado();
    var file=new File([res.blob], nombreA, {type:'application/pdf'});
    subirArchivoP(D.h==='asistencia' ? 'asistencias' : 'docs', file).then(function(url){
      var nota=D.h==='asistencia' ? hoyISO()+'|'+(D.clase||'otro')+'|0|pdf'+res.pags+'|' : 'Unión de '+res.hechos.length+' documento'+(res.hechos.length===1?'':'s')+' · '+res.pags+' página'+(res.pags===1?'':'s');
      return sbPostP('sst_doc', {empresa:YO.obra.id, hoja:D.h, nombre:U.nombre, url:url, nota:nota}).then(function(rows){
        if(Array.isArray(rows) && !rows.length) return Promise.reject('sin_fila');
        return D.nuevo ? dcSubcAgregar([D.nuevo]).catch(function(){ return false; }) : true;
      });
    }).then(function(){
      U.guardado='ok'; estado(); ARC.sel=[]; toast('PDF unido: quedó en «'+D.t+'»');
      if(VISTA.recargar) VISTA.recargar(true);
    }, function(e){ U.guardado=(e==='sin_fila' || e===401 || e===403) ? 'esta cuenta no puede guardar en esta obra.' : (e==='muy-grande' ? 'pesa más de 25 MB.' : 'revisa tu conexión.'); estado(); });
  };
  Array.prototype.forEach.call(document.querySelectorAll('input[name="arc-u-l"]'), function(r){ r.onchange=estado; });
  if($('arc-u-aplicar')) $('arc-u-aplicar').onclick=function(){
    var b=this, r=(document.querySelector('input[name="arc-u-l"]:checked')||{}).value||'dejar', m=$('arc-u-l-msg');
    if(r==='dejar'){ U.limpio='dejar'; b.disabled=true; m.className='msg'; m.textContent='Se quedan en sus carpetas.'; return; }
    var quitar=function(L){
      m.className='msg gris'; m.textContent='Quitándolos…';
      return _arcBorrarFilas(L).then(function(x){
        U.limpio=r; arcPintar();
        var lib=x.libres || {};
        m.className=x.mal ? 'msg mal' : 'msg ok';
        m.textContent=(x.n ? 'Listo: '+(x.n===1 ? 'se quitó 1 documento' : 'se quitaron '+x.n+' documentos')+(lib.n ? ' y se liberó su espacio.' : '.') : 'No se quitó ninguno.')+
          (x.mal ? ' '+x.mal+' no se '+(x.mal===1 ? 'pudo' : 'pudieron')+' quitar: revisa tu conexión o tu permiso en esta obra.' : '')+
          (lib.pedidos && lib.n<lib.pedidos ? ' Algunos archivos no se pudieron borrar del almacenamiento.' : '');
        Array.prototype.forEach.call(document.querySelectorAll('input[name="arc-u-l"]'), function(x2){ x2.disabled=true; });
        if(x.n && VISTA.recargar) VISTA.recargar(true);
      });
    };
    var L=orig.filter(function(f){ return arcFila(f.id); });
    if(!L.length){ m.className='msg'; m.textContent='Ya no están en la obra.'; return; }
    if(r==='quitar'){
      if(!(U.bajado || U.guardado==='ok')){ estado(); return; }
      confirmar('¿Quitar '+(L.length===1 ? 'el documento unido' : 'los '+L.length+' documentos unidos')+'?', 'Salen de sus carpetas, aquí y en la app de todo el equipo, y se libera su espacio. El PDF unido los tiene a todos. No se puede deshacer.', {si:'Sí, quitarlos', mal:true}).then(function(si){
        if(!si) return; b.disabled=true; quitar(L);
      });
      return;
    }
    /* el ZIP primero; se quitan solo los que entraron en él */
    b.disabled=true; m.className='msg gris'; m.textContent='Armando el ZIP…';
    _arcZipDe(L, function(i, n){ m.textContent='Armando el ZIP '+i+' de '+n+'…'; }).then(function(z){
      if(!z.n){ b.disabled=false; m.className='msg mal'; m.textContent='No se pudo bajar ninguno: no se quitó nada. Revisa tu conexión.'; return; }
      bajarBlob(z.blob, _arcNombreZip());
      var van=L.filter(function(f){ return z.ids[String(f.id)]; });
      m.className='msg'; m.textContent='Se descargó el ZIP con '+z.n+' documento'+(z.n===1?'':'s')+(z.fallos.length ? ' ('+z.fallos.length+' no se pudieron bajar: esos se quedan)' : '')+'.';
      confirmar('¿Ya está el ZIP en tu computadora?', 'Revisa que se haya descargado («'+_arcNombreZip()+'»). Después se quitan de la obra '+(van.length===1 ? 'el documento' : 'los '+van.length+' documentos')+' que van en él, y se libera su espacio.', {si:'Sí, quitarlos', no:'Todavía no', mal:true}).then(function(si){
        if(!si){ b.disabled=false; m.className='msg'; m.textContent='No se quitó nada. Cuando quieras, vuelve a tocar «Aplicar».'; return; }
        quitar(van);
      });
    });
  };
  $('arc-u-volver').onclick=function(){
    if(U.guardado==='yendo') return;
    U.hecho=null; U.corriendo=false; U.cancelar=false;
    var p=$('hoja-pie'); if(p) p.innerHTML=_arcUnirPieForm();
    try{ pdfVistaCerrar(); }catch(_c){}
    _arcUnirForm();
  };
  $('arc-u-cerrar').onclick=function(){
    var fin=function(){ try{ pdfVistaCerrar(); }catch(_c){} cerrarHoja(); ARC.unir=null; ARC.sel=[]; arcPintar(); };
    if(U.bajado || U.guardado==='ok') return fin();
    confirmar('¿Cerrar sin descargar el PDF unido?', 'Todavía no lo descargaste ni lo guardaste en la obra: si cierras, se pierde y hay que volver a unirlo.', {si:'Cerrar igual', no:'Volver', mal:true}).then(function(si){ if(si) fin(); });
  };
  estado();
}

/* ═══ SUBIR ESCANEOS DESDE LA COMPUTADORA (09/10/2026) ═══════════════════════════════════════════════════
   En la pestaña «Escaneos y fotos»: los PDF o las fotos de hojas escaneadas en la computadora (o con otro escáner) van al
   mismo lugar que los de la app: hoja «asistencia», con su tipo y su fecha en la nota (fecha|clase|firmas[|pdfN|]), en la
   carpeta «asistencias» del balde. Salen aquí y en «Escaneos» de la app, en su tipo. */
function arcSubirEscaneos(files){
  var L=[], malos=[];
  Array.prototype.forEach.call(files||[], function(f){
    var pdf=/pdf/i.test(f.type||'') || /\.pdf$/i.test(f.name||''), img=/^image\/(jpeg|png)$/i.test(f.type||'') || /\.(jpe?g|png)$/i.test(f.name||'');
    if(!pdf && !img){ malos.push('«'+f.name+'» (no es PDF ni foto)'); return; }
    if(!(f.size>0)){ malos.push('«'+f.name+'» (está vacío)'); return; }
    if(f.size>ARC_TOPE_GUARDAR){ malos.push('«'+f.name+'» (pasa de 25 MB)'); return; }
    L.push({ f:f, pdf:pdf, n:String(f.name||'Escaneo').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Escaneo' });
  });
  if(!L.length){ toast(malos.length ? 'No entran: '+malos.join(', ') : 'Elige PDF o fotos.'); return; }
  var cuerpo='<p class="ayuda" style="margin:0 0 12px">Quedan en «Escaneos», en el tipo que elijas: aquí y en la app de todo el equipo.'+
      (ARC.cfg.escaneos ? '' : ' <b>Ojo:</b> hoy los escaneos no se muestran en la web (lo decidió el líder); en la app sí.')+'</p>'+
    '<div class="dos"><div class="campo"><label for="arc-se-clase">Tipo</label><select id="arc-se-clase">'+ARC_CLASES.map(function(c){ return '<option value="'+c[0]+'">'+esc(c[1])+'</option>'; }).join('')+'</select></div>'+
      '<div class="campo"><label for="arc-se-fecha">Fecha de la hoja</label><input type="date" id="arc-se-fecha" value="'+hoyISO()+'" max="'+hoyISO()+'"></div></div>'+
    /* 17/10/2026 · lote 15 · la hoja firmada de una charla, difusión, capacitación o inducción cuenta sola en capacitaciones */
    '<div id="arc-se-cap" hidden><div class="campo"><label for="arc-se-tema">Tema</label><input id="arc-se-tema" maxlength="160" autocomplete="off" placeholder="Uso de EPP · Trabajos en altura…"></div>'+
      '<div class="dos"><div class="campo"><label for="arc-se-min">Duración (minutos)</label><input type="number" id="arc-se-min" inputmode="numeric" min="1" max="1440" step="1"></div>'+
      '<div class="campo"><label for="arc-se-firmas">Cuántos firmaron</label><input type="number" id="arc-se-firmas" inputmode="numeric" min="1" max="2000" step="1"></div></div>'+
      '<p class="ayuda" style="margin:0 0 10px">Cuenta sola en «Capacitaciones realizadas», en el programa del año y en las horas hombre capacitadas. Si son varias hojas de la misma charla, súbelas juntas: cuentan como una.</p></div>'+
    '<ul class="arc-se-lista" aria-label="Los archivos">'+L.map(function(x, i){
      return '<li><span class="arc-tipo '+(x.pdf ? 'pdf' : 'img')+'">'+(x.pdf ? 'PDF' : 'JPG')+'</span><input type="text" id="arc-se-n-'+i+'" maxlength="120" value="'+esc(x.n)+'" aria-label="Nombre"><small>'+esc(_dcPeso(x.f.size))+'</small></li>'; }).join('')+'</ul>'+
    (malos.length ? '<p class="arc-u-no">No entran: '+malos.map(esc).join(', ')+'.</p>' : '')+
    '<div id="arc-se-prog" hidden><div class="arc-prog"><i id="arc-se-barra"></i></div><div class="arc-prog-t" id="arc-se-t"></div></div><div class="msg" id="arc-se-msg"></div>';
  abrirHoja(L.length===1 ? 'Subir un escaneo' : 'Subir '+L.length+' escaneos', 'Desde tu computadora', cuerpo,
    '<button type="button" class="bt sec" id="arc-se-no">Cancelar</button><button type="button" class="bt" id="arc-se-si">Subir</button>', {sinFoco:true});
  $('arc-se-no').onclick=cerrarHoja;
  var capVer=function(){
    var k=$('arc-se-clase').value, cap=!!ARC_CAP[k], c=$('arc-se-cap'); if(c) c.hidden=!cap;
    var mi=$('arc-se-min'); if(cap && mi && !mi._tocado) mi.value=_arcCapMin(k);
  };
  $('arc-se-clase').onchange=capVer; $('arc-se-min').oninput=function(){ this._tocado=true; };
  capVer();
  $('arc-se-si').onclick=function(){
    var b=this, m=$('arc-se-msg'), clase=$('arc-se-clase').value, fecha=$('arc-se-fecha').value||hoyISO();
    if(!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha>hoyISO()){ m.className='msg mal'; m.textContent='Revisa la fecha: no puede ser posterior a hoy.'; return; }
    var capO=null;
    if(ARC_CAP[clase]){
      var tema=String($('arc-se-tema').value||'').replace(/\s+/g, ' ').trim(), min=parseInt($('arc-se-min').value, 10)||0, nf=parseInt($('arc-se-firmas').value, 10)||0;
      var falta=function(t, id){ m.className='msg mal'; m.textContent=t; try{ $(id).focus(); }catch(e){} };
      if(tema.length<3) return falta('Escribe el tema: así cuenta en el registro y en el programa del año.', 'arc-se-tema');
      if(!(min>=1 && min<=1440)) return falta('¿Cuánto duró? Ponlo en minutos.', 'arc-se-min');
      if(!(nf>=1 && nf<=2000)) return falta('Pon cuántos firmaron: con eso salen las horas hombre capacitadas.', 'arc-se-firmas');
      capO={ tipo:clase, tema:tema.slice(0, 160), min:min, n:nf };
    }
    L.forEach(function(x, i){ var v=String(($('arc-se-n-'+i)||{}).value||'').replace(/\s+/g, ' ').trim(); x.n=(v.length>=3 ? v : x.n).slice(0, 120); });
    b.disabled=true; $('arc-se-no').disabled=true; $('arc-se-prog').hidden=false; m.className='msg'; m.textContent='';
    Array.prototype.forEach.call($('hoja-cuerpo').querySelectorAll('input, select'), function(x){ x.disabled=true; });
    var ok=0, mal=[];
    /* las páginas de un PDF (para la nota «pdfN»): con pdf-lib, si carga; si no, sin el número */
    var paginas=function(x){
      if(!x.pdf) return Promise.resolve(0);
      return cargarPdfLib().then(function(P){ return x.f.arrayBuffer().then(function(ab){ return P.PDFDocument.load(new Uint8Array(ab), { ignoreEncryption:true, updateMetadata:false }); }).then(function(d){ return d.getPageCount(); }); }).catch(function(){ return 0; });
    };
    L.reduce(function(cad, x, i){
      return cad.then(function(){
        $('arc-se-barra').style.width=Math.round(100*i/L.length)+'%'; $('arc-se-t').textContent='Subiendo '+(i+1)+' de '+L.length+' · «'+x.n+'»';
        return paginas(x).then(function(np){
          return subirArchivoP('asistencias', x.f).then(function(url){
            x.url=url;
            var nota=fecha+'|'+clase+'|'+(capO ? capO.n : 0)+(x.pdf ? '|pdf'+(np||'')+'|' : '');
            return sbPostP('sst_doc', { empresa:YO.obra.id, hoja:'asistencia', nombre:x.n, url:url, nota:nota }).then(function(rows){
              if(Array.isArray(rows) && !rows.length) return Promise.reject('sin_fila'); ok++;
            });
          });
        }).catch(function(e){ mal.push('«'+x.n+'» ('+(e==='muy-grande' ? 'pasa de 25 MB' : (e==='sin_fila' || e===401 || e===403 ? 'esta cuenta no puede subir en esta obra' : 'revisa tu conexión'))+')'); });
      });
    }, Promise.resolve()).then(function(){
      /* lote 15 · y su capacitación, con las hojas que subieron de evidencia */
      var subidas=L.filter(function(x){ return !!x.url; });
      if(!capO || !subidas.length) return;
      var d={ v:1, k:'cap', tipo:capO.tipo, fecha:fecha, hora:'', min:capO.min, tema:capO.tema, dicta:'', cargo:'', lugar:'', obs:'Hoja firmada subida en «Archivo».',
              sobre:null, minimo:null, gente:[], n:capO.n, ev:subidas.map(function(x){ return { u:x.url, n:x.n+(x.pdf ? '.pdf' : '.jpg') }; }),
              por:(typeof quienSoy==='function' ? String(YO.nombre || quienSoy() || '') : String(YO.nombre || '')).slice(0, 80), cuando:new Date().toISOString() };
      var tn=_arcClaseEt(capO.tipo);
      return sbPostP('sst_doc', { empresa:YO.obra.id, hoja:'ges-act', nombre:(tn+' realizada · '+capO.tema+' · '+fecha).slice(0, 180), nota:JSON.stringify(d) }).then(function(){
        capO.ok=true; try{ if(typeof GESA!=='undefined' && GESA) GESA.filas=null; }catch(e){}
      }, function(){ mal.push('la capacitación de «'+capO.tema+'» (las hojas sí subieron: regístrala en «Capacitaciones realizadas»)'); });
    }).then(function(){
      $('arc-se-barra').style.width='100%';
      if(ok){ ARC.carpeta='esc:'+clase; if(VISTA.recargar) VISTA.recargar(true); }
      if(!mal.length){ cerrarHoja(); toast((ok===1 ? 'Subido a «Escaneos · '+_arcClaseEt(clase)+'»' : ok+' escaneos subidos a «'+_arcClaseEt(clase)+'»')+(capO && capO.ok ? ' · y cuenta en capacitaciones' : '')); return; }
      $('arc-se-t').textContent=''; m.className='msg mal'; m.textContent=(ok ? 'Se subieron '+ok+'. ' : '')+'No se pudieron: '+mal.join(', ')+'.';
      $('arc-se-no').disabled=false; $('arc-se-no').textContent='Cerrar';
    });
  };
}

/* ═══ 23/11/2026 · LAS 5 CARPETAS DE SEGURIDAD Y EL INFORME MENSUAL, EN EL ARCHIVO ═══════════════════════════════════
   Marcelo: «el orden de las demás carpetas, quiero que sea más simple… las 5 carpetas de seguridad (S&I, MA, SI, RAE…),
   y ya tú sabes donde iría cada archivo, y también el usuario podría modificar o elegir el flujo de donde va cada archivo…
   sin alterar el flujo que se tiene» y «esa estructura quiero para el tema del informe… que aparezca en documentos para que
   el usuario pueda editar, como las carpetas de Windows», por año y por mes, sin el PAL.
   · Nada se mueve de lugar: cada archivo sigue en su hoja (la app la lee igual). Lo que cambia es CÓMO se agrupan aquí, a
     la izquierda: las carpetas de siempre, los escaneos de la app y las carpetas de las secciones caen cada una en una de
     las 5 (ARC_CATS); «Mis carpetas», el informe mensual y lo que no tiene carpeta van aparte.
   · «🗂️ Ordenar carpetas»: a qué carpeta de seguridad va cada una, y el nombre de las 5 (sst_estado «docs_orden»:
     { v:1, m:{ <carpeta>:<k> }, n:{ <k>:<nombre> } }). Lo de fábrica no se guarda: solo lo que se cambió.
   · El informe mensual: Informe mensual › año › mes › las 8 carpetas del informe (INF8, portal/informe.js) y sus
     subcarpetas. Cada archivo subido ahí es una fila de sst_doc con hoja «inf8:<AAAA-MM>:<carpeta>[:<subcarpeta>]»;
     se renombra, se mueve, se descarga y se quita como cualquier otro, y el ZIP del informe en 8 carpetas lo lleva. */
/* 23/11/2026 · el orden de Marcelo: 1. S&I, 2. MA, 3. RAE, 4. SO, 5. SI */
var ARC_CATS=[
  {k:'sig', s:'S&I', t:'Sistema Integrado'},
  {k:'ma', s:'MA', t:'Medio Ambiente'},
  {k:'rae', s:'RAE', t:'Respuesta ante Emergencias'},
  {k:'so', s:'SO', t:'Salud Ocupacional'},
  {k:'seg', s:'SI', t:'Sistema Informativo'}
];
var ARC_ORDEN_CLAVE='docs_orden', ARC_INF_G='Informe mensual', ARC_INF_PRE='inf8:';
ARC.orden5=ARC.orden5 || { v:1, m:{}, n:{}, a:{}, o:{} };
function _arcCatDe(k){ var r=null; ARC_CATS.forEach(function(c){ if(c.k===k) r=c; }); return r; }
function arcCatEt(k){ var c=_arcCatDe(k); if(!c) return ''; var n=String((ARC.orden5.n||{})[k]||'').trim(), i=ARC_CATS.indexOf(c)+1; return i+'. '+c.s+' · '+(n || c.t); }
/* dónde va cada carpeta de fábrica (lo que no está aquí: por su grupo de siempre) */
/* 23/11/2026 · SI es «Sistema Informativo» (las 5 carpetas de la app, EMP_ESTRUCTURA): charlas, capacitación, informes y
   registros de obra van ahí; S&I (Sistema Integrado) guarda políticas, IPERC, comité, actas y certificados. La clave 'seg' se queda. */
var ARC_CAT_ESC={ charla:'seg', difusion:'seg', capacitacion:'seg', induccion:'seg', liderazgo:'seg', inspeccion:'seg', permiso:'seg', ats:'seg', epp:'seg', otro:'seg',
  reunion:'sig', acta:'sig', simulacro:'rae' };
var ARC_CAT_GRUPO={ 'Sistema Integrado':'sig', 'Sistema Informativo':'seg', 'Certificados':'sig', 'Medio Ambiente':'ma', 'Salud Ocupacional':'so', 'Respuesta ante emergencias':'rae',
  'Charlas · menú del supervisor':'seg', 'Informe SSOMA · menú del supervisor':'seg', 'Comité o Subcomité · menú del supervisor':'sig', 'Registros de obra':'seg' };
var ARC_CAT_HOJA={ 'insp-antes-despues':'seg', fotos:'seg', sctr:'seg', vidaley:'seg', 'informe-mes':'seg', 'registro-evaluaciones':'seg', difusiones:'seg' };
var ARC_CAT_SECC={ charlas:'seg', informe:'seg', comite:'sig', registros:'seg' };
/* la de fábrica de una carpeta (su clave en el árbol), o '' si va aparte */
function _arcCatFabrica(I){
  if(I.k==='esc') return ARC_CAT_ESC[(I.esc||{}).clase] || 'seg';
  if(I.k==='foto') return 'seg';
  if(I.k==='propio') return 'sig';
  if(I.k==='doc'){
    if(/^mia-/.test(I.key)){
      var X=(typeof dcMiasDe==='function') ? dcMiasDe(I.key.slice(4)) : null;
      if(!X) return '';
      if(X.sec) return ARC_CAT_SECC[X.sec] || '';
      /* una subcarpeta va donde va la de arriba */
      if(X.p && String(X.p).indexOf('s:')!==0) return _arcCatClave({ k:'doc', key:'mia-'+X.p, g:'' });
      return '';
    }
    /* por su grupo de siempre (no el que se ve: sin Gestión SST salen bajo «Carteles QR» o «Carpetas anteriores») */
    var cc=(typeof _dcCarpeta==='function') ? _dcCarpeta(I.key) : null;
    return ARC_CAT_HOJA[I.key] || (cc && ARC_CAT_GRUPO[cc.g]) || ARC_CAT_GRUPO[I.g] || '';
  }
  if(I.k==='otro' && /asistencia/i.test(I.key)) return 'seg';
  return '';
}
function _arcCatClave(I){
  var m=ARC.orden5.m||{}, v=m[I.key];
  if(v==='aparte') return '';
  if(v && _arcCatDe(v)) return v;
  return _arcCatFabrica(I);
}
/* el grupo de la izquierda: en «Escaneos y fotos», el de siempre; aquí, su carpeta de seguridad */
function _arcG(I){
  if(_arcModoEsc()) return I.g;
  if(I.k==='inf') return ARC_INF_G;
  var k=_arcCatClave(I);
  return k ? arcCatEt(k) : I.g;
}
function _arcGOrden(g, I){
  if(_arcModoEsc()) return _arcOrdenGrupo(I);
  for(var i=0;i<ARC_CATS.length;i++) if(arcCatEt(ARC_CATS[i].k)===g) return 1+i;
  if(g===ARC_INF_G) return 8;
  if(typeof DC_MIAS_G!=='undefined' && g===DC_MIAS_G) return 9;
  return _arcOrdenGrupo(I)+20;
}
/* el orden dentro de una carpeta de seguridad: primero los escaneos, después las de siempre, después las propias */
function _arcOrdenCat(I){
  if(_arcModoEsc()) return _arcOrdenItem(I);
  var pu=_arcOrdenPuesto(I.key); if(pu>-1) return -10000+pu;
  if(I.k==='esc') return _arcOrdenItem(I);
  if(I.k==='foto') return 50;
  if(I.k==='doc') return (/^mia-/.test(I.key) ? 600 : 100)+_arcOrdenItem(I);
  return 900;
}
function _arcItemT(I){
  if(_arcModoEsc()) return I.t;
  var a=String(((ARC.orden5 && ARC.orden5.a) || {})[I.key]||'').trim();
  return a || (I.k==='esc' ? 'Escaneos · '+I.t : I.t);
}
/* el lugar que se le dio dentro de su carpeta de seguridad («🗂️ Ordenar carpetas»), o -1 */
function _arcOrdenPuesto(key){ var o=((ARC.orden5 && ARC.orden5.o) || {})[key]; return (typeof o==='number' && o>=0) ? o : -1; }
function arcOrdenTraer(){
  if(typeof estadoLeerP!=='function') return Promise.resolve(ARC.orden5);
  return estadoLeerP(ARC_ORDEN_CLAVE).then(function(f){
    var v=f && f.valor, ob=function(x){ return (x && typeof x==='object' && !Array.isArray(x)) ? x : {}; };
    ARC.orden5=(v && typeof v==='object' && !Array.isArray(v)) ? { v:1, m:ob(v.m), n:ob(v.n), a:ob(v.a), o:ob(v.o) } : { v:1, m:{}, n:{}, a:{}, o:{} };
    return ARC.orden5;
  }, function(){ return ARC.orden5; });
}

/* ── el informe mensual: año › mes › las 8 carpetas ─────────────────────────────────────────────────────────────── */
var ARC_MESES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Setiembre','Octubre','Noviembre','Diciembre'];
function _arcInfPartes(h){
  var p=String(h||'').slice(ARC_INF_PRE.length).split(':');
  if(!/^\d{4}-\d{2}$/.test(p[0]||'')) return null;
  /* 25/12/2026 · en su lugar de la estructura que manda hoy (mciLugar): el archivo no se mueve ni se copia */
  if(p[1] && typeof inf8Lugar==='function' && INFMC.obra===(YO.obra||{}).id){ var q=inf8Lugar(p[1], p[2]||''); if(q[2]) return { ym:p[0], c:q[0], i:q[1], de:[p[1], p[2]||''] }; }
  return { ym:p[0], c:p[1]||'', i:p[2]||'' };
}
function _arcInf8(){ return (typeof INF8!=='undefined' && Array.isArray(INF8)) ? INF8 : []; }
function _arcInfCarp(ck){ var r=null, n=0; _arcInf8().forEach(function(c, i){ if(c.k===ck){ r=c; n=i+1; } }); return r ? { c:r, n:n } : null; }
function _arcInfCarpT(ck){ var x=_arcInfCarp(ck); return x ? x.n+'. '+x.c.n : (ck || ''); }
function _arcInfSubT(ck, ik){ var x=_arcInfCarp(ck), t=ik; if(x) x.c.items.forEach(function(it){ if(it[0]===ik) t=it[1]; }); return t; }
/* cómo se llamaba la carpeta donde se subió, si la estructura de hoy no la tiene */
function _arcInfDe(d){
  var r=((typeof INFMC!=='undefined' && INFMC.M && INFMC.M.nombres) || {})[d[0]+(d[1] ? ':'+d[1] : '')] || '';
  if(!r && typeof INF8_BASE!=='undefined') INF8_BASE.forEach(function(c){ if(c.k!==d[0]) return; r=c.n; c.items.forEach(function(it){ if(it[0]===d[1]) r+=' › '+it[1]; }); });
  return r ? '«'+r+'»' : '';
}
function _arcMesEt(ym){ return ARC_MESES[(+String(ym).slice(5, 7) || 1)-1]+' '+String(ym).slice(0, 4); }
function _arcInfoInf(f, I){
  if(!_arcInf8().length && typeof cargarInforme==='function') ARC.infFalta=true;
  var P=_arcInfPartes(f.hoja); if(!P) return false;
  I.k='inf'; I.key='inf:'+P.ym; I.t=_arcMesEt(P.ym); I.g=ARC_INF_G; I.editable=true; I.inf=P;
  I.tr=ARC_INF_G+' › '+P.ym.slice(0, 4)+' › '+ARC_MESES[(+P.ym.slice(5, 7) || 1)-1]+(P.c ? ' › '+_arcInfCarpT(P.c) : '')+(P.i ? ' › '+_arcInfSubT(P.c, P.i) : '');
  if(I.tipo==='img') I.mini=f.url;
  return true;
}
/* los meses que salen siempre (este y el anterior) y los que tienen algo */
function _arcInfMeses(vis){
  var d=new Date(), ym=function(x){ return x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2); }, s={};
  s[ym(d)]=1; var a=new Date(d.getFullYear(), d.getMonth()-1, 1); s[ym(a)]=1;
  vis.forEach(function(f){ var P=_arcInfPartes(f.hoja); if(P) s[P.ym]=1; });
  return Object.keys(s).sort().reverse();
}
/* dónde se está dentro del mes abierto: [carpeta, subcarpeta] */
ARC.infRuta=ARC.infRuta || [];
function _arcEnInf(){ return /^inf:\d{4}(-\d{2})?$/.test(String(ARC.carpeta||'')); }
function _arcInfHoja(ym, ruta){ return ARC_INF_PRE+ym+(ruta[0] ? ':'+ruta[0] : '')+(ruta[1] ? ':'+ruta[1] : ''); }
/* ¿este archivo está en lo abierto (el año, el mes y la carpeta)? */
function _arcInfCalza(f){
  var P=_arcInfPartes(f.hoja); if(!P) return false;
  /* 23/11/2026 · como en Windows: cada carpeta muestra lo suyo (no lo de sus subcarpetas); el año, solo sus meses */
  var k=String(ARC.carpeta).slice(4);
  if(k.length===4) return false;
  if(P.ym!==k) return false;
  var r=ARC.infRuta;
  if(!r[0]) return !P.c;
  if(P.c!==r[0]) return false;
  return r[1] ? P.i===r[1] : !P.i;
}
/* el explorador: la ruta, las carpetas de adentro (como en Windows) y «Subir aquí» */
function _arcInfExplorador(){
  var c=$('arc-mias'); if(!c || !_arcEnInf()) return;
  /* los nombres de las carpetas llegaron después de leer los archivos: se vuelven a leer con sus nombres */
  if(ARC.infFalta && _arcInf8().length){ ARC.infFalta=false; (DC.filas||[]).forEach(function(f){ if(String(f.hoja||'').indexOf(ARC_INF_PRE)===0) delete f._arc; }); arcPintar(); return; }
  var k=String(ARC.carpeta).slice(4), ym=k.length===7 ? k : '', r=ARC.infRuta, L=_arcInf8();
  c.hidden=false;
  if(ym && typeof cargarInforme==='function' && (!L.length || (typeof INFMC!=='undefined' && INFMC.obra!==(YO.obra||{}).id))){
    c.innerHTML='<p class="ayuda">Abriendo las carpetas del informe…</p>';
    cargarInforme().then(function(){ (DC.filas||[]).forEach(function(f){ if(String(f.hoja||'').indexOf(ARC_INF_PRE)===0) delete f._arc; }); if(_arcEnInf()) arcPintar(); }, function(){ c.innerHTML='<p class="ayuda">No se pudieron abrir las carpetas del informe. Revisa tu conexión.</p>'; });
    return;
  }
  var cuenta=function(pre){ return (DC.filas||[]).filter(function(f){ if(String(f.hoja||'').indexOf(ARC_INF_PRE)!==0) return false; var q=_arcInfPartes(f.hoja); if(!q) return false; var hh=_arcInfHoja(q.ym, [q.c, q.i]); return hh===pre || hh.indexOf(pre+':')===0; }).length; };
  /* 23/11/2026 · lo llenado en papel y escaneado con la app: en su carpeta del mes, junto con lo digital (sin copia) */
  var papel=function(ck, ik, todo){ return ym ? _arcInfPapel(ym, ck, ik, todo) : []; };
  var P=[['g:'+ARC_INF_G, '📁 '+ARC_INF_G], ['inf:'+k.slice(0, 4), '📂 '+k.slice(0, 4)]];
  if(ym) P.push(['inf:'+ym, '📂 '+ARC_MESES[(+ym.slice(5, 7) || 1)-1], []]);
  if(ym && r[0]) P.push(['inf:'+ym, '📂 '+_arcInfCarpT(r[0]), [r[0]]]);
  if(ym && r[1]) P.push(['inf:'+ym, '📂 '+_arcInfSubT(r[0], r[1]), [r[0], r[1]]]);
  var h='<nav class="arc-migas" aria-label="Dónde estás">'+P.map(function(q, i){
    return (i ? '<span aria-hidden="true">›</span>' : '')+(i===P.length-1 ? '<b aria-current="page">'+esc(q[1])+'</b>' :
      '<button type="button" data-ik="'+esc(q[0])+'" data-ir="'+esc(JSON.stringify(q[2]||[]))+'">'+esc(q[1])+'</button>'); }).join('')+'</nav>';
  var hijas=[];
  if(!ym){
    _arcInfMeses(DC.filas||[]).filter(function(m){ return m.slice(0, 4)===k; }).forEach(function(m){ hijas.push({ t:ARC_MESES[(+m.slice(5, 7) || 1)-1], n:cuenta(ARC_INF_PRE+m), ik:'inf:'+m, ir:[] }); });
  } else if(!r[0]){
    L.forEach(function(x, i){ hijas.push({ t:(i+1)+'. '+x.n, n:cuenta(ARC_INF_PRE+ym+':'+x.k)+papel(x.k, '', true).length, ik:'inf:'+ym, ir:[x.k] }); });
  } else if(!r[1]){
    var X=_arcInfCarp(r[0]); if(X) X.c.items.forEach(function(it){ hijas.push({ t:it[1], n:cuenta(ARC_INF_PRE+ym+':'+r[0]+':'+it[0])+papel(r[0], it[0]).length, ik:'inf:'+ym, ir:[r[0], it[0]], ayuda:it[2] }); });
  }
  /* 23/11/2026 · lo que OBRASST pone solo al bajar (sin guardar copia): se ve en la tarjeta y adentro */
  hijas.forEach(function(x){ if(ym && x.ir.length) x.auto=_arcInfAuto(x.ir[0], x.ir[1]||'', !x.ir[1]); });
  if(hijas.length) h+='<div class="arc-subs">'+hijas.map(function(x){
    return '<div class="arc-sub-c"><button type="button" class="arc-sub-a" data-ik="'+esc(x.ik)+'" data-ir="'+esc(JSON.stringify(x.ir))+'"'+(x.ayuda ? ' title="'+esc(x.ayuda)+'"' : '')+'><span>📂 '+esc(x.t)+'</span>'+
      '<small>'+(x.n ? x.n+' '+(x.n===1 ? 'archivo' : 'archivos') : (x.auto && x.auto.length ? '' : 'vacía'))+(x.auto && x.auto.length ? (x.n ? ' · ' : '')+'<span class="arc-auto-b">✓ OBRASST</span>' : '')+'</small></button></div>'; }).join('')+'</div>';
  if(ym && !r[0]) h+=_arcInfMarco(ym, L, papel);
  if(ym && r[0]){
    var au=_arcInfAuto(r[0], r[1]||'', false);
    if(au.length) h+='<div class="arc-auto"><b>✓ Esto lo pone OBRASST al bajar el informe en carpetas</b><small>Sale de lo que la obra registró en la app y en la web; no se guarda una copia aparte (así no hay dos versiones).</small>'+
      '<ul>'+au.map(function(t){ return '<li>'+esc(t)+'</li>'; }).join('')+'</ul></div>';
  }
  /* 30/12/2026 · los check list diarios del mes, los que van en el informe */
  var _dj=ym && r[0]==='registros' && diaPuede() ? diaYa(ym) : null;
  if(ym && r[0]==='registros' && diaPuede() && (!r[1] || r[1]==='checklist' || (_dj && r[1]===_dj.cfg.en))) h+='<div id="arc-dia">'+diaTarj(ym, !!r[1])+'</div>';
  if(ym && r[0]){
    var pp=papel(r[0], r[1]||'', false);
    if(pp.length) h+='<div class="arc-auto arc-papel"><b>📄 En papel · escaneado con la app ('+pp.length+')</b><small>Va aquí solo, junto con lo digital, y cuenta igual en la estadística. El escaneo sigue en «Escaneos»: no hay copia.</small>'+
      '<ul>'+pp.map(function(f){ return '<li><a href="'+esc(f.url)+'" target="_blank" rel="noopener">'+esc(f.nombre||'Escaneo')+'</a></li>'; }).join('')+'</ul></div>';
  }
  var ayuda='';
  if(ym && r[1]){ var X2=_arcInfCarp(r[0]); if(X2) X2.c.items.forEach(function(it){ if(it[0]===r[1] && it[2]) ayuda=it[2]; }); }
  h+='<div class="arc-mias">'+
    (ym && r[0] ? '<button type="button" class="bt chico" id="arc-inf-sube">⬆ Subir aquí</button><input type="file" id="arc-inf-arch" multiple class="pi-oculto">' : '')+
    (ym ? '<button type="button" class="bt'+(r[0] ? ' sec' : '')+' chico" id="arc-inf-armar">📑 Armar el informe de '+esc(_arcMesEt(ym))+'</button>'+
          '<button type="button" class="bt sec chico" id="arc-inf-zip" title="Solo lo subido aquí (y el informe guardado), en sus carpetas">⬇ Bajar lo subido (ZIP)</button>' : '')+
    '<span class="arc-mias-t">'+esc(ayuda || (ym ? (r[0] ? 'Lo que subas aquí queda en esta carpeta. Para cambiarle el nombre, moverlo o quitarlo: «⋯» en cada archivo, o jálalo a otra carpeta.' :
      'Aquí va el informe que guardes («00 Informe…», uno por mes: guardarlo otra vez lo reemplaza) y, en las carpetas del informe, lo que subas a mano. Lo que OBRASST tiene del mes lo pone solo al armar el informe en 8 carpetas.') :
      'Cada mes con las carpetas de la estructura del informe.'))+'</span></div>';
  c.innerHTML=h;
  c.onclick=function(ev){
    var b=ev.target.closest ? ev.target.closest('[data-ik]') : null; if(!b || !c.contains(b)) return;
    var ik=b.getAttribute('data-ik'), ir=[]; try{ ir=JSON.parse(b.getAttribute('data-ir')||'[]'); }catch(_j){}
    ARC.carpeta=ik; ARC.infRuta=Array.isArray(ir) ? ir : []; ARC.sel=[]; arcPintar();
  };
  var bs=$('arc-inf-sube'), inp=$('arc-inf-arch');
  if(bs && inp){ bs.onclick=function(){ inp.click(); }; inp.onchange=function(){ var l=Array.prototype.slice.call(this.files||[]); this.value=''; arcInfSubir(l, _arcInfHoja(ym, r)); }; }
  if($('arc-dia')){ diaTarjAl($('arc-dia'), ym, arcPintar); if(!diaYa(ym)) diaMes(ym).then(function(j){ if(j && $('arc-dia')) arcPintar(); }); }
  if($('arc-inf-zip')) $('arc-inf-zip').onclick=function(){ arcInfZip(ym, this); };
  if($('arc-inf-armar')) $('arc-inf-armar').onclick=function(){ window.INFW_PIDE={ mes:ym, tipo:'sst' }; navegar('informe'); };
}
/* 25/12/2026 · Marcelo: «flujos concretos, limpios y ordenados para que esas carpetas se llenen». De quién es la estructura, lo que se acomodó solo
   cuando cambió, y quién llena cada carpeta (OBRASST, el papel escaneado o tú) */
function _arcInfMarco(ym, L, papel){
  var M=(typeof INFMC!=='undefined' && INFMC.obra===(YO.obra||{}).id && INFMC.M) || {}, C=typeof _infMcC==='function' ? _infMcC() : null, t='', d='';
  if(C && M.lado==='arriba'){ t='Estas carpetas las pide '+(M.de || 'tu principal'); d='«'+(M.nombre || 'Informe mensual')+'». Si las cambia, lo que ya subiste se acomoda solo: no hay que volver a cargarlo.'; }
  else if(C){ t='Estas carpetas son de tu estructura'; d='«'+(M.nombre || 'Informe mensual')+'». Si la cambias, o tu principal manda la suya, lo que ya subiste se acomoda solo.'; }
  else { t='Las 8 carpetas de OBRASST, mientras no haya otra estructura'; d='Avanza tranquilo: si tu principal pide otras carpetas, lo que ya subiste pasa solo a las nuevas. No se borra ni se duplica nada.'; }
  var pas=0, sin=0, sub={};
  (DC.filas||[]).forEach(function(f){ var P=String(f.hoja||'').indexOf(ARC_INF_PRE)===0 ? _arcInfPartes(f.hoja) : null; if(!P || P.ym!==ym || !P.c) return; var k=P.c+'|'+P.i; sub[k]=(sub[k]||0)+1; if(P.de){ if(P.c==='otros') sin++; else pas++; } });
  var fu={}; (C||[]).forEach(function(c){ (c.items||[]).forEach(function(i){ if(i.tipo==='app') fu[c.k+'|'+i.k]='✓ OBRASST, con lo registrado en la app'; else if(i.tipo==='fotos') fu[c.k+'|'+i.k]='📸 Las de tu panel fotográfico'; }); });
  var fila=function(c, ci, it){
    var ik=it ? it[0] : '', k=c.k+'|'+ik, au=_arcInfAuto(c.k, ik, false), np=papel(c.k, ik).length, ns=sub[k]||0; if(!it && !au.length && !np && !ns) return '';
    var q=[]; if(au.length) q.push('✓ OBRASST: '+au.join(', ')); else if(fu[k]) q.push(fu[k]); if(np) q.push('📄 '+np+' en papel'); if(ns) q.push('⬆ '+ns+(ns===1 ? ' subido' : ' subidos'));
    return '<tr><td>'+(it ? esc(it[1]) : '<i>En la carpeta</i>')+'</td><td class="'+(q.length ? 'ya' : 'fa')+'">'+(q.length ? esc(q.join(' · ')) : 'Lo subes tú, o lo escaneas con la app')+'</td><td><button type="button" class="bt sec chico" data-ik="inf:'+esc(ym)+'" data-ir="'+esc(JSON.stringify(ik ? [c.k, ik] : [c.k]))+'">Abrir</button></td></tr>'; };
  return '<div class="arc-marco"><b>'+esc(t)+'</b><small>'+esc(d)+'</small>'+
    (pas ? '<p>✓ '+(pas===1 ? '1 archivo que estaba en otra estructura ya está en su lugar nuevo.' : pas+' archivos que estaban en otra estructura ya están en su lugar nuevo.')+'</p>' : '')+
    (sin ? '<p>'+(sin===1 ? '1 archivo no tiene' : sin+' archivos no tienen')+' un lugar en esta estructura: '+(sin===1 ? 'está' : 'están')+' en <button type="button" class="arc-link" data-ik="inf:'+esc(ym)+'" data-ir="[&quot;otros&quot;]">«'+esc((_arcInfCarp('otros')||{c:{n:'Lo demás de OBRASST'}}).c.n)+'»</button>. Déjalo ahí o muévelo.</p>' : '')+
    '<details'+(ARC.infMapa ? ' open' : '')+' ontoggle="ARC.infMapa=this.open"><summary>¿Quién llena cada carpeta?</summary><div class="arc-mapa"><table>'+L.map(function(c, ci){ return '<tr><th colspan="3">'+(ci+1)+'. '+esc(c.n)+'</th></tr>'+fila(c, ci, null)+c.items.map(function(it){ return fila(c, ci, it); }).join(''); }).join('')+'</table></div></details></div>';
}
/* los escaneos en papel de un mes que van a una carpeta del informe (inf8PapelDe, de informe.js) */
function _arcInfPapel(ym, ck, ik, todo){
  if(typeof inf8PapelDe!=='function') return [];
  return (DC.filas||[]).filter(function(f){
    if(f.hoja!=='asistencia' || !f.url) return false;
    var q=inf8PapelDe(f); return !!(q && q.ym===ym && (!ck || q.ck===ck) && (todo || (q.ik||'')===(ik||'')));
  });
}
function arcInfSubir(files, hoja){
  if(!files.length) return;
  var malos=files.filter(function(f){ return f.size>DC_TOPE || /^video\//i.test(f.type||''); });
  var L=files.filter(function(f){ return malos.indexOf(f)<0; });
  if(malos.length) toast(malos.length===1 ? '«'+malos[0].name+'» pesa más de 25 MB o es un video: no sube.' : malos.length+' archivos pesan más de 25 MB o son videos: no suben.');
  if(!L.length) return;
  var ok=0; toast('Subiendo '+L.length+' '+(L.length===1 ? 'archivo' : 'archivos')+'…');
  _arcDeAPocos(L, 2, function(f){
    return subirArchivoP('docs', f).then(function(url){
      return sbPostP('sst_doc', { empresa:YO.obra.id, hoja:hoja, nombre:String(f.name||'Documento').replace(/\s+/g, ' ').trim().slice(0, 120), url:url, nota:null });
    }).then(function(rows){ if(Array.isArray(rows) && !rows.length) return Promise.reject('sin_fila'); ok++; });
  }).then(function(){
    var mal=L.length-ok;
    toast(mal ? (ok ? ok+' subidos; '+mal+' no: revisa tu conexión o tu permiso en esta obra.' : 'No subió ninguno: revisa tu conexión o tu permiso en esta obra.') :
      (ok===1 ? 'Subido a «'+_arcInfRutaT(hoja)+'».' : ok+' archivos subidos a «'+_arcInfRutaT(hoja)+'».'));
    if(VISTA.recargar) VISTA.recargar(true);
  });
}
function _arcInfRutaT(hoja){ var P=_arcInfPartes(hoja); if(!P) return ARC_INF_G; return (P.i ? _arcInfSubT(P.c, P.i) : _arcInfCarpT(P.c)); }
/* el mes en un ZIP: las 8 carpetas con sus subcarpetas (también las vacías) y lo subido en su lugar */
function arcInfZip(ym, boton){
  var L=_arcInf8(); if(!L.length) return;
  var filas=(DC.filas||[]).filter(function(f){ var P=_arcInfPartes(f.hoja); return P && P.ym===ym && f.url && arcInfo(f).tipo!=='enlace'; });
  /* 23/11/2026 · y lo escaneado en papel del mes, en su carpeta */
  var papelDe={}; _arcInfPapel(ym, '', '', true).forEach(function(f){ var q=inf8PapelDe(f); papelDe[f.id]={ ym:ym, c:q.ck, i:q.ik }; filas.push(f); });
  var dos=function(n){ return (n<10 ? '0' : '')+n; }, dn=function(t){ return String(t).replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim(); }, raiz='Informe '+_arcMesEt(ym)+'/';
  var dirs=[], dirDe=function(P){ if(!P.c) return raiz; var i=0, x=null; L.forEach(function(c, j){ if(c.k===P.c){ x=c; i=j+1; } }); if(!x) return raiz+'Otros/';
    var d=raiz+dos(i)+' '+dn(x.n)+'/'; if(P.i) x.items.forEach(function(it){ if(it[0]===P.i) d+=dn(it[1])+'/'; }); return d; };
  L.forEach(function(c, j){ var d=raiz+dos(j+1)+' '+dn(c.n)+'/'; dirs.push({ n:d, b:new Uint8Array(0) }); c.items.forEach(function(it){ dirs.push({ n:d+dn(it[1])+'/', b:new Uint8Array(0) }); }); });
  if(boton) boton.disabled=true;
  var usados={};
  _arcDeAPocos(filas, 3, function(f){
    return _arcBlob(f).then(function(b){ return b.arrayBuffer(); }).then(function(ab){
      var d=dirDe(papelDe[f.id] || _arcInfPartes(f.hoja)), n=_arcNombreBajar(f), k=d+n, q=1;
      while(usados[k]){ q++; k=d+n.replace(/(\.[^.]+)?$/, ' ('+q+')$1'); } usados[k]=1;
      return { n:k, b:new Uint8Array(ab) };
    });
  }).then(function(res){
    var arch=dirs.concat(res.filter(function(x){ return x.ok; }).map(function(x){ return x.v; })), mal=res.filter(function(x){ return !x.ok; }).length;
    var z=_arcZip(arch);
    if(boton) boton.disabled=false;
    bajarBlob(z, 'Informe '+_arcMesEt(ym)+' - carpetas.zip');
    toast(mal ? 'Listo, pero '+mal+' no se pudieron bajar: revisa tu conexión.' : 'Listo: las carpetas de '+_arcMesEt(ym)+' con lo subido.');
  }, function(){ if(boton) boton.disabled=false; toast('No se pudo armar el ZIP. Revisa tu conexión.'); });
}

/* ── «🗂️ Ordenar carpetas»: a cuál de las 5 va cada una, y sus nombres ─────────────────────────────────────────── */
function arcOrdenAbrir(){
  /* las carpetas que hay (con archivos o propias), cada una con su carpeta de seguridad, su lugar y su nombre */
  var filas=[], vistos={}, o5=ARC.orden5 || {};
  (DC.filas||[]).forEach(function(f){
    var I=arcInfo(f); if(I.k==='inf' || vistos[I.key]) return; vistos[I.key]=1;
    filas.push({ key:I.key, base:(I.k==='esc' ? 'Escaneos · '+I.t : I.t), fab:_arcCatFabrica(I), cat:_arcCatClave(I), mia:false });
  });
  if(typeof dcMias==='function') dcMias().forEach(function(c){ if(c.nivel!==1 || vistos[c.h]) return; vistos[c.h]=1;
    var I={ k:'doc', key:c.h, g:c.g }; filas.push({ key:c.h, base:c.t, fab:_arcCatFabrica(I), cat:_arcCatClave(I), mia:true, id:c.id }); });
  filas.forEach(function(x){ x.nom=String(((o5.a||{})[x.key])||'').trim() || x.base; x.pu=_arcOrdenPuesto(x.key); });
  var ST={ filas:filas, n:{} };
  ARC_CATS.forEach(function(c){ ST.n[c.k]=String((o5.n||{})[c.k]||c.t); });
  /* el orden de partida: el guardado; si no, el de la izquierda */
  var A=ARC._A || { grupos:[] }, pos={};
  A.grupos.forEach(function(g){ g.items.forEach(function(it, i){ pos[it.key]=i; }); });
  filas.sort(function(a, b){ return (a.pu>-1 ? a.pu : 1000+(pos[a.key]||0))-(b.pu>-1 ? b.pu : 1000+(pos[b.key]||0)); });
  var cats=ARC_CATS.map(function(c){ return c.k; }).concat(['aparte']);
  function etC(k){ return k==='aparte' ? 'Aparte (fuera de las 5)' : (ARC_CATS.indexOf(_arcCatDe(k))+1)+'. '+_arcCatDe(k).s+' · '+(ST.n[k]||_arcCatDe(k).t); }
  function pinta(){
    var h='<p class="ayuda" style="margin:0 0 6px">Nada cambia de lugar: los archivos siguen en su carpeta (también en la app). Aquí ordenas cómo se ven: el nombre de las 5, en cuál va cada carpeta, en qué orden y con qué nombre.</p>'+
      '<p class="ayuda" style="margin:0 0 10px">Para pasar archivos de una carpeta a otra: jálalos en la lista y suéltalos en la carpeta.</p>';
    cats.forEach(function(k){
      var L=ST.filas.filter(function(x){ return (x.cat||'aparte')===k; });
      if(k==='aparte' && !L.length) return;
      h+='<div class="seccion arco-cat"><h3>'+(k==='aparte' ? 'Aparte (fuera de las 5)' :
          (ARC_CATS.indexOf(_arcCatDe(k))+1)+'. '+esc(_arcCatDe(k).s)+' · <input id="arco-n-'+k+'" maxlength="40" value="'+esc(ST.n[k])+'" aria-label="Nombre de '+esc(_arcCatDe(k).s)+'" style="flex:1; margin:0">')+'</h3>';
      if(!L.length) h+='<p class="ayuda">Todavía no tiene carpetas.</p>';
      L.forEach(function(x, i){
        var j=ST.filas.indexOf(x);
        h+='<div class="arco-fila"><button type="button" class="bt sec chico" data-sube="'+j+'" aria-label="Subir «'+esc(x.nom)+'»"'+(i===0 ? ' disabled' : '')+'>↑</button>'+
          '<button type="button" class="bt sec chico" data-baja="'+j+'" aria-label="Bajar «'+esc(x.nom)+'»"'+(i===L.length-1 ? ' disabled' : '')+'>↓</button>'+
          '<input data-nom="'+j+'" maxlength="60" value="'+esc(x.nom)+'" aria-label="Nombre de la carpeta" title="'+(x.mia ? 'Cambia su nombre también en la app' : 'De fábrica: «'+esc(x.base)+'» (en la app sigue con ese nombre)')+'">'+
          '<select data-cat="'+j+'" aria-label="A qué carpeta de seguridad va">'+cats.map(function(c){ return '<option value="'+c+'"'+((x.cat||'aparte')===c ? ' selected' : '')+'>'+esc(etC(c))+'</option>'; }).join('')+'</select></div>';
      });
      h+='</div>';
    });
    h+='<div class="msg" id="arco-msg"></div>';
    $('hoja-cuerpo').innerHTML=h;
    var cuerpo=$('hoja-cuerpo');
    var lee=function(){
      ARC_CATS.forEach(function(c){ var e=$('arco-n-'+c.k); if(e) ST.n[c.k]=String(e.value||'').replace(/\s+/g, ' ').trim() || c.t; });
      Array.prototype.forEach.call(cuerpo.querySelectorAll('[data-nom]'), function(e){ var x=ST.filas[+e.getAttribute('data-nom')]; if(x) x.nom=String(e.value||'').replace(/\s+/g, ' ').trim() || x.base; });
    };
    cuerpo.onclick=function(ev){
      var b=ev.target.closest ? ev.target.closest('[data-sube],[data-baja]') : null; if(!b) return;
      lee();
      var j=+(b.getAttribute('data-sube') || b.getAttribute('data-baja')), x=ST.filas[j], dir=b.hasAttribute('data-sube') ? -1 : 1;
      var L=ST.filas.filter(function(y){ return (y.cat||'aparte')===(x.cat||'aparte'); }), i=L.indexOf(x), y=L[i+dir]; if(!y) return;
      var a=ST.filas.indexOf(x), c=ST.filas.indexOf(y); ST.filas[a]=y; ST.filas[c]=x;
      pinta();
      try{ cuerpo.querySelector('[data-'+(dir<0 ? 'sube' : 'baja')+'="'+ST.filas.indexOf(x)+'"]').focus(); }catch(_f){}
    };
    cuerpo.onchange=function(ev){
      var e=ev.target; if(!e || !e.hasAttribute || !e.hasAttribute('data-cat')) return;
      lee(); var x=ST.filas[+e.getAttribute('data-cat')]; x.cat=e.value==='aparte' ? '' : e.value;
      /* al final de la nueva */
      ST.filas.splice(ST.filas.indexOf(x), 1); ST.filas.push(x); pinta();
    };
    ST.lee=lee;
  }
  abrirHoja('Ordenar carpetas', 'Las 5 carpetas de seguridad', '', '<button type="button" class="bt sec" id="arco-fab">Volver a lo de fábrica</button><button type="button" class="bt" id="arco-si">Guardar</button>', {sinFoco:true});
  pinta();
  var guarda=function(v, b, renombres){
    var m=$('arco-msg'); b.disabled=true; m.className='msg gris'; m.textContent='Guardando…';
    estadoEscribirP(ARC_ORDEN_CLAVE, v).then(function(){
      ARC.orden5=v;
      /* las carpetas propias cambian su nombre de verdad (también en la app) */
      return (renombres||[]).reduce(function(cad, x){ return cad.then(function(){ return dcMiasRenombrar(x.id, x.nom).catch(function(){}); }); }, Promise.resolve());
    }).then(function(){ cerrarHoja(); toast('Listo: así se ordenan las carpetas para todo el equipo.'); arcPintar(); },
      function(e){ b.disabled=false; m.className='msg mal'; m.textContent=(e===401 || e===403) ? 'Tu cuenta no puede cambiar el orden en esta obra.' : 'No se pudo guardar. Revisa tu conexión e inténtalo otra vez.'; });
  };
  $('arco-si').onclick=function(){
    ST.lee();
    var v={ v:1, m:{}, n:{}, a:{}, o:{} }, ren=[], cuenta={};
    ARC_CATS.forEach(function(c){ if(ST.n[c.k] && ST.n[c.k]!==c.t) v.n[c.k]=ST.n[c.k].slice(0, 40); });
    ST.filas.forEach(function(x){
      if((x.cat||'')!==(x.fab||'')) v.m[x.key]=x.cat || 'aparte';
      var k=x.cat||'aparte'; cuenta[k]=(cuenta[k]||0); v.o[x.key]=cuenta[k]++;
      if(x.nom!==x.base){ if(x.mia) ren.push({ id:x.id, nom:x.nom.slice(0, 60) }); else v.a[x.key]=x.nom.slice(0, 60); }
    });
    guarda(v, this, ren);
  };
  $('arco-fab').onclick=function(){ guarda({ v:1, m:{}, n:{}, a:{}, o:{} }, this, []); };
}

/* ── 23/11/2026 · desplegar o guardar cada carpeta de seguridad (se recuerda en este navegador) ─────────────────── */
var ARC_PLEG_LS='sstp_arc_plegadas';
function _arcPlegSet(){ try{ var v=JSON.parse(localStorage.getItem(ARC_PLEG_LS)||'null'); return (v && typeof v==='object') ? v : null; }catch(e){ return null; } }
/* de entrada todas guardadas, menos la que tiene lo abierto; lo que el usuario abrió o guardó, así queda */
function _arcPlegada(g){
  if(_arcModoEsc()) return false;
  var k=String(ARC.carpeta||'');
  if(k==='g:'+g.g || g.items.some(function(it){ return it.key===k; })) return false;
  var v=_arcPlegSet();
  if(v && Object.prototype.hasOwnProperty.call(v, g.g)) return !!v[g.g];
  return true;
}
function _arcPlegar(label){
  var A=ARC._A || { grupos:[] }, g=null; A.grupos.forEach(function(x){ if(x.g===label) g=x; });
  var v=_arcPlegSet() || {}, ahora=g ? _arcPlegada(g) : true;
  v[label]=!ahora;
  /* si se guarda la que tiene lo abierto, se vuelve a todo el archivo (si no, no se podría guardar) */
  if(!ahora && g && (ARC.carpeta==='g:'+label || g.items.some(function(it){ return it.key===ARC.carpeta; }))){ ARC.carpeta='*'; ARC.infRuta=[]; }
  try{ localStorage.setItem(ARC_PLEG_LS, JSON.stringify(v)); }catch(e){}
  arcPintar();
  try{ $('arc-arbol').querySelector('[data-plie="'+label.replace(/"/g, '\\"')+'"]').focus(); }catch(_f){}
}

/* ── 23/11/2026 · jalar un archivo a otra carpeta: se toma de la lista y se suelta en una carpeta (a la izquierda, o en
   las carpetas de arriba). Van los elegidos, si el que se jala está elegido; si no, solo ese. ─────────────────────── */
/* a qué carpeta lleva soltar en «key» (la clave del árbol o de una tarjeta): el destino de «Mover», o '' si no se puede */
function _arcDestinoDe(key, ir){
  key=String(key||'');
  if(key.indexOf('esc:')===0 || key==='fotos' || /^mia-/.test(key)) return key;
  if(/^inf:\d{4}-\d{2}$/.test(key)){ var r=Array.isArray(ir) ? ir : []; return r[0] ? _arcInfHoja(key.slice(4), r) : ''; }
  if(key.indexOf(':')>-1 || key.indexOf('~')===0 || key==='*') return '';
  var c=(typeof _dcCarpeta==='function') ? _dcCarpeta(key) : null;
  if(!c || c.tipo) return '';                      /* la de meses, la de simulacros y la de certificados piden más datos */
  return c.h;
}
function _arcMoverA(ids, dest, etq){
  var L=ids.map(arcFila).filter(function(f){ return f && arcInfo(f).editable; });
  if(!L.length || !dest) return;
  var plan=L.map(function(f){ return { f:f, x:_arcMoverUna(f, dest, { h:dest }) }; });
  var van=plan.filter(function(p){ return p.x.cambio; }), saltan=plan.filter(function(p){ return p.x.salta; });
  if(!van.length){ toast(saltan.length ? 'No se movió: '+saltan[0].x.salta+'.' : 'Ya está en «'+etq+'».'); return; }
  var movidos={};
  _arcDeAPocos(van, 4, function(p){
    return sbPatch('sst_doc?id=eq.'+_enc(p.f.id), p.x.cambio).then(function(rows){
      if(Array.isArray(rows) && !rows.length) return Promise.reject('sin_fila');
      for(var k in p.x.cambio) p.f[k]=p.x.cambio[k]; delete p.f._arc; movidos[String(p.f.id)]=1;
    });
  }).then(function(res){
    var ok=res.filter(function(x){ return x.ok; }).length, mal=res.length-ok;
    ARC.sel=ARC.sel.filter(function(id){ return !movidos[id]; });
    toast((ok ? (ok===1 ? 'Movido a «'+etq+'»' : ok+' archivos movidos a «'+etq+'»') : 'No se movió nada')+
      (saltan.length ? ' · '+saltan.length+' no '+(saltan.length===1 ? 'va' : 'van')+' ahí' : '')+(mal ? ' · '+mal+' no se pudieron mover (conexión o permiso)' : ''));
    arcPintar(); if(ok && VISTA.recargar) VISTA.recargar(true);
  });
}
function _arcArrastrando(ev){ try{ return Array.prototype.indexOf.call(ev.dataTransfer.types||[], 'text/arc-ids')>-1; }catch(e){ return false; } }
/* los lugares donde se puede soltar */
function _arcSoltarEn(nodos){
  Array.prototype.forEach.call(nodos||[], function(b){
    var key=b.getAttribute('data-k') || b.getAttribute('data-ik') || '', ir=[];
    try{ if(b.hasAttribute('data-ir')) ir=JSON.parse(b.getAttribute('data-ir')||'[]'); }catch(_j){}
    var dest=_arcDestinoDe(key, ir); if(!dest) return;
    var etq=String((b.querySelector('span')||b).textContent||'').replace(/^📂\s*/, '').trim();
    b.addEventListener('dragover', function(ev){ if(!_arcArrastrando(ev)) return; ev.preventDefault(); ev.dataTransfer.dropEffect='move'; b.classList.add('arc-suelta'); });
    b.addEventListener('dragleave', function(){ b.classList.remove('arc-suelta'); });
    b.addEventListener('drop', function(ev){
      if(!_arcArrastrando(ev)) return; ev.preventDefault(); b.classList.remove('arc-suelta');
      var ids=[]; try{ ids=JSON.parse(ev.dataTransfer.getData('text/arc-ids')||'[]'); }catch(_e){}
      _arcMoverA(ids, dest, etq);
    });
  });
}
function _arcJalable(F){
  Array.prototype.forEach.call(F.querySelectorAll('li.arc-f[data-id]'), function(li){
    var f=arcFila(li.getAttribute('data-id')); if(!f || !arcInfo(f).editable) return;
    li.setAttribute('draggable', 'true');
    li.addEventListener('dragstart', function(ev){
      var id=li.getAttribute('data-id'), ids=(ARC.sel.indexOf(id)>-1) ? ARC.sel.slice() : [id];
      try{ ev.dataTransfer.setData('text/arc-ids', JSON.stringify(ids)); ev.dataTransfer.setData('text/plain', (f.nombre||'documento')); ev.dataTransfer.effectAllowed='move'; }catch(_e){}
      document.body.classList.add('arc-jalando');
    });
    li.addEventListener('dragend', function(){ document.body.classList.remove('arc-jalando'); });
  });
}
var _ARC_CSS_ORDEN='.arc-gh{display:flex; align-items:center; gap:2px; margin:12px 0 2px}'+
  '.arc-gh .arc-c.arc-g{margin:0; flex:1 1 auto; text-transform:none; letter-spacing:0; font-size:13px; font-weight:600; color:var(--texto); padding:6px 8px}'+
  '.arc-gh .arc-c.arc-g span{white-space:normal; line-height:1.25}'+
  '.arc-gh .arc-c.arc-g.on{color:var(--azul)}'+
  '.arc-plie{flex:0 0 auto; width:26px; height:26px; border:0; background:none; border-radius:6px; cursor:pointer; color:var(--gris); font-size:12px}'+
  '.arc-plie:hover{background:var(--fondo); color:var(--texto)}'+
  '.arc-gw.plegada .arc-gi{display:none}'+
  '.arc-gw .arc-gi{padding-left:4px}'+
  'li.arc-f[draggable="true"]{cursor:grab}'+
  'body.arc-jalando .arc-arbol .arc-c[data-k], body.arc-jalando .arc-sub-a{outline:1px dashed rgba(11,42,58,.18); outline-offset:-2px}'+
  '.arc-suelta{background:var(--azul-f)!important; outline:2px solid var(--azul)!important; outline-offset:-2px}'+
  '.arco-fila{display:grid; grid-template-columns:auto auto minmax(0,1fr) minmax(0,190px); gap:6px; align-items:center; padding:6px 0; border-top:1px solid var(--raya)}'+
  '.arco-fila:first-of-type{border-top:0}'+
  '.arco-fila input, .arco-fila select{margin:0}'+
  '.arco-fila .bt{min-width:34px; padding:4px 0}'+
  '.arco-cat{margin-top:14px}'+
  '.arco-cat h3{display:flex; gap:8px; align-items:center}'+
  '@media (max-width:560px){ .arco-fila{grid-template-columns:auto auto minmax(0,1fr)} .arco-fila select{grid-column:1 / -1} }';
/* los meses para «Mover» al informe: desde hace 12 meses hasta el que viene, y los que ya tienen algo; el abierto (o este) elegido */
function _arcMesesOpc(){
  var d=new Date(), s={}, ym=function(x){ return x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2); };
  for(var i=-1;i<=12;i++) s[ym(new Date(d.getFullYear(), d.getMonth()-i, 1))]=1;
  (DC.filas||[]).forEach(function(f){ var P=_arcInfPartes(f.hoja); if(P) s[P.ym]=1; });
  var sel=(_arcEnInf() && String(ARC.carpeta).length===11) ? String(ARC.carpeta).slice(4) : ym(d);
  return Object.keys(s).sort().reverse().map(function(k){ return '<option value="'+k+'"'+(k===sel ? ' selected' : '')+'>'+esc(_arcMesEt(k))+'</option>'; }).join('');
}
/* ── 23/11/2026 · lo que OBRASST pone solo en cada carpeta del informe (INF8_SECC y los Excel de informe.js) ───────── */
var ARC_INF_EXTRA={ 'comite|acta':['Las actas del comité del mes'], 'estadistica|est_mes':['Estadística mensual SST (Excel)'],
  'estadistica|anexo_foto':['Panel fotográfico (Excel)'], 'estadistica|reg_trab':['Registro de trabajadores en obra (Excel)', 'El tareo del mes (Excel), si la obra marca tareo'] };
/* ck/ik: la carpeta y la subcarpeta; todo=true: también lo de sus subcarpetas (para la tarjeta de la carpeta) */
function _arcInfAuto(ck, ik, todo){
  var out=[], S=(typeof INF8_SECC!=='undefined') ? INF8_SECC : {}, nom={};
  if(typeof INF_SECC!=='undefined') INF_SECC.forEach(function(x){ nom[x.k]=x.n; });
  Object.keys(S).forEach(function(k){ var d=S[k]; if(d[0]!==ck) return; if(todo ? true : (d[1]||'')===ik) if(nom[k]) out.push(nom[k]+' (PDF)'); });
  Object.keys(ARC_INF_EXTRA).forEach(function(q){ var p=q.split('|'); if(typeof inf8Tr==='function') p=inf8Tr(p[0], p[1]); if(p[0]===ck && (todo || p[1]===ik)) out=out.concat(ARC_INF_EXTRA[q]); });
  return out.filter(function(t, i){ return out.indexOf(t)===i; });
}
var _ARC_CSS_AUTO='@media(max-width:420px){.acciones{flex-wrap:wrap}.acciones .bt{max-width:100%;white-space:normal}}.arc-marco{margin:12px 0 0;padding:12px 14px;border:1px solid var(--linea,#dfe6ea);border-radius:12px;background:var(--papel,#fff);font-size:14px}.arc-marco>small{display:block;color:var(--gris);font-size:13px;margin:2px 0 0}.arc-marco p{margin:6px 0 0}.arc-marco summary{cursor:pointer;font-weight:600;padding:8px 0 0}.arc-mapa{overflow-x:auto;margin-top:8px}.arc-mapa table{width:100%;border-collapse:collapse}.arc-mapa th{text-align:left;padding:10px 6px 4px;font-size:13.5px}.arc-mapa td{padding:6px;border-top:1px solid var(--linea,#e6ecef);vertical-align:middle}.arc-mapa td:last-child{width:1%;white-space:nowrap}.arc-mapa .ya{color:#17683B}.arc-mapa .fa{color:var(--gris)}.arc-link{background:none;border:0;padding:0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}@media(max-width:560px){.arc-mapa tr{display:flex;flex-wrap:wrap}.arc-mapa td:first-child{flex:1 1 100%;font-weight:600}.arc-mapa td:nth-child(2){flex:1;border-top:0}.arc-mapa td:last-child{border-top:0}}'+
  '.arc-auto{margin:10px 0 0; padding:10px 12px; border:1px solid #CFE8D8; background:#F3FBF6; border-radius:10px; font-size:13px}'+
  '.arc-auto b{display:block; color:#17683B} .arc-auto small{display:block; color:var(--gris); margin:2px 0 4px}'+
  '.arc-auto ul{margin:4px 0 0; padding-left:18px} .arc-auto li{margin:2px 0}'+
  '.arc-auto-b{color:#17683B; font-weight:600}';
