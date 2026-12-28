/* OBRASST · el portal · EL INFORME DE LAS SUBCONTRATAS, Y LOS ESTÁNDARES Y BOLETINES DE LA PRINCIPAL (15/10/2026, lote 12)
   Marcelo: «la principal, o sea el cliente, siempre pide informe a las subcontratas, y que en la plataforma y/o web les
   manden o armen la estructura del informe que serán carpetas o archivos… lo publica para las subcontratas, únicamente
   para los supervisores o jefes… y le sale tipo un porcentaje de cumplimiento… o que la principal tenga la opción de que
   sea automático la subida o que le presenten al último día del mes». Y «estándares, difusiones de boletines».
   Dos secciones del área «Supervisión»:
     · «Informes»: lo que pido (armar con una plantilla o desde cero, publicar, el tablero de todas mis subcontratas
       periodo a periodo, revisar por carpeta, aprobar y sellar, el ZIP con las carpetas tal cual, el panel fotográfico en
       PDF, el año) y lo que me piden (llenar, ordenar, presentar);
     · «Estándares y boletines»: publicar (con el acuse de cada subcontrata, la difusión a su gente con su firma y quién
       vio el boletín) y lo que me llegó.
   Todo por las funciones del servidor (sql/2026-11-26-informe.sql): quién puede qué lo decide el servidor. Lo común con la
   app (las plantillas, los nombres, la nomenclatura, el ZIP) va entre las marcas de abajo: lo pone armar.py desde
   informe-sub-base.js. Necesita portal/cadena.js (CADP, cadCorto). No editar la versión: la sella armar.py (INFSUB_VER). */
/* >>> INFSUB-BASE-INI (lo re-inyecta armar.py, no editar a mano) <<< */
/* ═══ EL INFORME DE LAS SUBCONTRATAS · LO COMÚN (15/10/2026, lote 12) ════════════════════════════════════════════
   Marcelo: «la principal, o sea el cliente, siempre pide informe a las subcontratas… el cliente arma las carpetas y qué
   documentos necesitaría en cada una, lo publica para las subcontratas, únicamente para los supervisores o jefes…
   y le sale tipo un porcentaje de cumplimiento del informe, a la subcontrata y a la principal». Y después: «reportes
   semanales (horas hombre por cada subcontrata que llena durante la semana) y cumplimientos esporádicos que lanza la
   principal… se sumaría para el informe mensual también».
   El mismo archivo en la app (lo inyecta armar.py en index.html) y dentro de portal/informe-sub.js (también armar.py):
     · lo que se puede pedir y cómo se llama (fotos, archivos, lo de la app, un dato);
     · las tres plantillas: el informe mensual (9 carpetas), el reporte semanal de horas hombre y el pedido con fecha;
     · el programa anual de la subcontrata (lo programado del mes, cumplido o no) y sus objetivos; la estancia corta;
     · los estados y los periodos (el mes, la semana, el día) en palabras;
     · la vista previa de la nomenclatura (el nombre de verdad lo pone el servidor, en orden: nadie renombra a mano);
     · el ZIP con las carpetas tal cual (sin comprimir: las fotos y los PDF ya vienen comprimidos).
   Servidor: sql/2026-11-26-informe.sql (funciones sst_inf_* y sst_est_*). */
var ISB_TIPO = { fotos:'Fotos', archivos:'Documento', app:'Registro de OBRASST', dato:'Un dato' };
var ISB_FUENTES = [
  ['ats', 'ATS'], ['asis:charla', 'Charlas de inicio de jornada'], ['asis:difusion', 'Difusiones'], ['asis:capacitacion', 'Capacitaciones'],
  ['asis:induccion', 'Inducciones'], ['asis:simulacro', 'Simulacros de emergencia'], ['asis:reunion', 'Reuniones semanales'],
  ['asis:sensibilizacion', 'Sensibilizaciones'], ['asis:taller', 'Talleres'], ['asis:entrenamiento', 'Entrenamientos'], ['asis:retro', 'Retroalimentaciones'],
  ['asis:parada', 'Paradas de seguridad'], ['asis:otra', 'Otras reuniones'],
  ['herramientas', 'Revisión del mes de herramientas y equipos'], ['equipos', 'Inspecciones de equipos con QR'], ['diarios', 'Check list diarios (cerrados, con sus tres firmas)'], ['inspecciones', 'Inspecciones de obra'],
  ['epp', 'Entregas de EPP'], ['reportes', 'Reportes de actos y condiciones'], ['incidentes', 'Incidentes y accidentes'], ['est', 'Estándares difundidos'],
  ['programa', 'Lo programado del mes (su programa anual)'], ['objetivos', 'Sus objetivos y metas'],
  /* 14/12/2026 · las capacitaciones evaluadas: lo de su matriz de seguimiento, solo (sql/2026-12-14-matseg-subcontratas.sql) */
  ['evaluaciones', 'Capacitaciones evaluadas (su matriz de seguimiento)']
];
var ISB_DATOS = [['hht', 'Horas hombre trabajadas'], ['hhc', 'Horas hombre de capacitación'], ['obreros', 'Obreros en obra'], ['staff', 'Staff en obra'], ['trab', 'Trabajadores en obra (obreros y staff)'], ['acc', 'Accidentes'], ['numero', 'Un número'], ['texto', 'Un texto']];
var ISB_FORMATOS = [['pdf', 'PDF'], ['excel', 'Excel'], ['word', 'Word'], ['foto', 'Foto']];
var ISB_EST = { sin_abrir:['Sin abrir', 'gris'], abierta:['Abierta', 'azul'], presentada:['Presentada', 'ojo'], observada:['Observada', 'mal'], aprobada:['Aprobada', 'ok'] };
var ISB_CADA = { mes:'Mensual', semana:'Semanal', una:'Con fecha' };
var ISB_MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
var ISB_MOTIVO = {
  sin_sesion:'Tu sesión venció: vuelve a entrar.', no_existe:'Eso ya no está (o no es de tu empresa).', solo_jefes:'Eso lo hace un jefe o un gerente de la obra.',
  sin_plan:'Pedir informes a tus subcontratas viene con el Control de contratistas (o un plan de arriba).', estructura:'Revisa las carpetas: cada una con su nombre y algo que pedir.',
  nombre:'Ponle un nombre (3 letras o más).', limite:'Revisa la fecha límite: desde hoy y hasta un año.', cierre:'Revisa el día de cierre.', para:'Elige al menos una subcontrata.',
  cada:'Lo mensual, lo semanal y lo que va con fecha no se cambian entre sí: arma uno nuevo.', tope:'Ya tienes muchos informes vivos: archiva los que ya no pides.',
  cerrada:'Ya se presentó: no se cambia.', item:'Eso no se puede subir ahí.', url:'El archivo no subió bien: vuelve a intentarlo.', conforme:'Esa carpeta ya está conforme: no se toca.',
  numero:'Escribe solo el número (con punto para los decimales).', que:'No se entendió qué cambiar.', nota:'Escribe qué falta o qué corregir (unas palabras).',
  carpeta:'Esa carpeta ya no está.', no_presentada:'Todavía no lo presentan (o ya se aprobó).', no_toca:'Ese periodo todavía no llega (o no te toca).',
  titulo:'Ponle un título.', fechas:'Revisa las fechas.', no_va:'Un boletín se ve en su mural: no se difunde como lectura.', sin_induccion:'Para difundirlo falta la inducción en el servidor.',
  datos:'No se entendió lo que se mandó.', sin_red:'Sin señal: inténtalo cuando tengas datos o wifi.', muy_grande:'El archivo pesa más de 25 MB.',
  corta:'Eso no se pide en una estancia corta.', dias:'Revisa los días: desde 1 y menos que el mes entero.', solo_mes:'La estancia corta va en el informe mensual.',
  vence:'Revisa hasta cuándo se pide: desde hoy en adelante.',
  nota_sin:'Escribe por qué no hubo (unas palabras).', hay:'Ya hay registros o archivos en ese pedido: no se puede marcar «No hubo».'
};
function isbMotivo(j, e){
  if(j && j.motivo && ISB_MOTIVO[j.motivo]) return ISB_MOTIVO[j.motivo];
  if(e === 'muy-grande') return ISB_MOTIVO.muy_grande;
  return (e === 0 || e === 'red' || e === 'sin_red' || (e && /fetch|network/i.test(String(e)))) ? ISB_MOTIVO.sin_red : 'No se pudo. Inténtalo otra vez.';
}
function isbFuenteN(f){ for(var i = 0; i < ISB_FUENTES.length; i++) if(ISB_FUENTES[i][0] === f) return ISB_FUENTES[i][1]; return 'Registro de OBRASST'; }
function isbDatoN(d){ for(var i = 0; i < ISB_DATOS.length; i++) if(ISB_DATOS[i][0] === d) return ISB_DATOS[i][1]; return 'Un dato'; }
function isbDos(n){ return (n < 10 ? '0' : '') + n; }
function isbIso(d){ return d.getUTCFullYear() + '-' + isbDos(d.getUTCMonth() + 1) + '-' + isbDos(d.getUTCDate()); }
/* el lunes de una semana ISO (el 4 de enero siempre cae en la semana 1) */
function isbLunes(y, w){ var d = new Date(Date.UTC(y, 0, 4)), dia = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() - dia + 1 + (w - 1) * 7); return d; }
/* el primer y el último día de un periodo: AAAA-MM · AAAA-Wss · AAAA-MM-DD */
function isbRango(p){
  p = String(p || '');
  var m = /^(\d{4})-(\d{2})$/.exec(p);
  if(m) return { d0:p + '-01', d1:p + '-' + isbDos(new Date(Date.UTC(+m[1], +m[2], 0)).getUTCDate()) };
  m = /^(\d{4})-W(\d{2})$/.exec(p);
  if(m){ var l = isbLunes(+m[1], +m[2]), dg = new Date(l.getTime() + 6 * 864e5); return { d0:isbIso(l), d1:isbIso(dg) }; }
  return { d0:p.slice(0, 10), d1:p.slice(0, 10) };
}
/* la semana ISO de una fecha (AAAA-Wss), como el servidor */
function isbSemanaDe(iso){
  var p = String(iso).split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])), dia = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dia);
  var y = d.getUTCFullYear(), w = Math.ceil(((d - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return y + '-W' + isbDos(w);
}
function isbFecha(iso){ var p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 && p[0] ? p[2] + '/' + p[1] + '/' + p[0] : ''; }
/* el periodo en palabras (para el portal; la app pone las fechas con números, aparte del texto) */
function isbPeriodoTx(p){
  p = String(p || '');
  if(/^\d{4}-\d{2}$/.test(p)) return ISB_MESES[+p.slice(5, 7) - 1] + ' ' + p.slice(0, 4);
  if(/^\d{4}-W\d{2}$/.test(p)){ var r = isbRango(p); return 'semana del ' + isbFecha(r.d0).slice(0, 5) + ' al ' + isbFecha(r.d1); }
  return isbFecha(p);
}
/* el periodo anterior o el siguiente */
function isbPeriodoMas(p, n){
  p = String(p || '');
  if(/^\d{4}-\d{2}$/.test(p)){ var d = new Date(Date.UTC(+p.slice(0, 4), +p.slice(5, 7) - 1 + n, 1)); return d.getUTCFullYear() + '-' + isbDos(d.getUTCMonth() + 1); }
  if(/^\d{4}-W\d{2}$/.test(p)){ var r = isbRango(p), x = new Date(Date.parse(r.d0 + 'T00:00:00Z') + n * 7 * 864e5); return isbSemanaDe(isbIso(x)); }
  return p;
}
function isbPct(v){ return (v == null || v === '' || isNaN(+v)) ? '—' : (Math.round(+v * 10) / 10) + ' %'; }
function isbPctCl(v){ v = +v || 0; return v >= 100 ? 'ok' : (v >= 70 ? 'ojo' : 'mal'); }
function isbNum(v){ var n = +v; if(v == null || v === '' || isNaN(n)) return ''; return (Math.round(n * 10) / 10).toString(); }
/* los formatos que acepta un pedido de archivos: para el «accept» del selector y para revisar antes de subir */
var ISB_EXT = { pdf:['pdf'], excel:['xls', 'xlsx', 'csv', 'ods'], word:['doc', 'docx', 'odt'], foto:['jpg', 'jpeg', 'png', 'heic', 'webp'] };
function isbAccept(formatos){
  if(!formatos || !formatos.length) return '';
  var a = []; formatos.forEach(function(f){ (ISB_EXT[f] || []).forEach(function(x){ a.push('.' + x); }); if(f === 'foto') a.push('image/*'); });
  return a.join(',');
}
function isbFormatoOk(formatos, nombre){
  if(!formatos || !formatos.length) return true;
  var x = (String(nombre || '').match(/\.([A-Za-z0-9]{2,5})$/) || [])[1]; x = String(x || '').toLowerCase();
  return formatos.some(function(f){ return (ISB_EXT[f] || []).indexOf(x) > -1; });
}
function isbExt(nombre){ return String((String(nombre || '').match(/\.([A-Za-z0-9]{2,5})$/) || [])[1] || '').toLowerCase(); }
/* la vista previa del nombre (el servidor pone el de verdad, con la misma regla): las piezas que eligió la principal y
   el número al final; año, mes y día, los del archivo si cae en el periodo (si no, los del primer día del periodo) */
function isbNomPrev(nom, ruc, periodo, n, ext, fecha){
  var r = isbRango(periodo || ''), f = (fecha && fecha >= r.d0 && fecha <= r.d1) ? fecha : r.d0;
  var num = n < 10 ? '0' + n : String(n), x = ext ? '.' + String(ext).toLowerCase() : '';
  if(!nom) return num + '-nombre-del-archivo' + x;
  var s = nom.s === '_' ? '_' : '-', p = [];
  if(nom.p) p.push(String(nom.p).replace(/[^A-Za-z0-9]/g, '').slice(0, 12));
  if(nom.r) p.push(ruc ? String(ruc).replace(/[^0-9A-Za-z]/g, '') : 'RUC');
  if(nom.a) p.push(String(f).slice(0, 4));
  if(nom.m) p.push(String(f).slice(5, 7));
  if(nom.d) p.push(String(f).slice(8, 10));
  p.push(num);
  return p.filter(Boolean).join(s) + x;
}
/* una llave nueva para una carpeta o un pedido: no cambia aunque se ordene (los archivos van atados a ella) */
function isbLlave(pre){ var s = pre || 'k'; for(var i = 0; i < 7; i++) s += 'abcdefghijkmnpqrstuvwxyz23456789'.charAt(Math.floor(Math.random() * 32)); return s; }
/* 30/12/2026 · las secciones del panel fotográfico de cada pedido: la subcontrata trae las de su panel, no las vuelve a subir */
var ISB_PF = { 'f-charlas':'a', fotos:'b', 'f-emergencia':'c', 'f-epp':'d', 'f-bienestar':'e' };
/* LAS PLANTILLAS: el informe mensual (8 carpetas), el reporte semanal de horas hombre y el pedido con fecha */
var ISB_PLANTILLAS = {
  mensual:{ nombre:'Informe mensual de SST', cada:'mes', modo:'cierre', cierre:0, suma:true, carpetas:[
    /* 19/10/2026 · lote 19 · el registro fotográfico por tema (Marcelo: «charlas, uso de EPPs, sistema de emergencia, servicios
       de bienestar… para central, igual decide eso para las subcontratas»): la principal cambia los temas al armar su pedido */
    { k:'panel', n:'Panel fotográfico', items:[
      { k:'f-charlas', n:'a. Capacitación', tipo:'fotos', min:2, desc:true, nom:{ p:'PF-A', r:true, a:true, m:true, d:false, s:'_' }, ayuda:'Reunión de inicio de jornada, capacitaciones y pausas activas.' },
      { k:'fotos', n:'b. Control Operacional', tipo:'fotos', min:4, desc:true, nom:{ p:'PF-B', r:true, a:true, m:true, d:false, s:'_' }, ayuda:'Inspecciones, señalización, delimitación, equipos y trabajos de alto riesgo.' },
      { k:'f-emergencia', n:'c. Preparación y Respuesta a Emergencias', tipo:'fotos', min:2, desc:true, nom:{ p:'PF-C', r:true, a:true, m:true, d:false, s:'_' }, ayuda:'Estaciones de emergencia, extintores, botiquín y simulacros.' },
      { k:'f-epp', n:'d. EPP y EPC', tipo:'fotos', min:2, desc:true, nom:{ p:'PF-D', r:true, a:true, m:true, d:false, s:'_' }, ayuda:'Uso de EPP por puesto y protecciones colectivas.' },
      { k:'f-bienestar', n:'e. Bienestar, Salud Ocupacional y Difusión', tipo:'fotos', min:1, desc:true, nom:{ p:'PF-E', r:true, a:true, m:true, d:false, s:'_' }, ayuda:'Periódico mural, boletines, comedor, servicios higiénicos y orden.' }] },
    { k:'cats', n:'ATS', items:[{ k:'ats', n:'ATS del mes', tipo:'app', fuente:'ats', min:20, papel:true, ayuda:'Los de la app entran solos; los de papel, escaneados.' }] },
    { k:'asistencia', n:'Registro de asistencia', items:[
      { k:'charlas', n:'Charlas de inicio de jornada', tipo:'app', fuente:'asis:charla', min:20, papel:true },
      { k:'difusiones', n:'Difusiones', tipo:'app', fuente:'asis:difusion', min:2, papel:true },
      { k:'capacitaciones', n:'Capacitaciones', tipo:'app', fuente:'asis:capacitacion', min:1, papel:true },
      { k:'evaluadas', n:'Capacitaciones evaluadas (su matriz de seguimiento)', tipo:'app', fuente:'evaluaciones', min:0, papel:false, ayuda:'Entran solas: cada evaluación que rinde su gente (en la app o por el QR) y lo que registra a mano. Su matriz completa se ve en «Empresas de la obra».' }] },
    { k:'cinsp', n:'Inspecciones', items:[
      { k:'herramientas', n:'Revisión del mes de herramientas y equipos', tipo:'app', fuente:'herramientas', min:0, papel:true, ayuda:'Se mide contra todos sus equipos con QR.' },
      { k:'equipos', n:'Inspecciones de equipos con QR', tipo:'app', fuente:'equipos', min:4, papel:true },
      { k:'obra', n:'Inspecciones de obra', tipo:'app', fuente:'inspecciones', min:4, papel:true }] },
    { k:'cepp', n:'Equipos de protección personal', items:[{ k:'entregas', n:'Entregas de EPP', tipo:'app', fuente:'epp', min:1, papel:true }] },
    { k:'creportes', n:'Reportes e incidentes', items:[
      { k:'actos', n:'Reportes de actos y condiciones', tipo:'app', fuente:'reportes', min:4, papel:true },
      { k:'incidentes', n:'Incidentes y accidentes', tipo:'app', fuente:'incidentes', min:0, papel:true }] },
    { k:'indicadores', n:'Indicadores', items:[
      { k:'hht', n:'Horas hombre trabajadas', tipo:'dato', dato:'hht' }, { k:'hhc', n:'Horas hombre de capacitación', tipo:'dato', dato:'hhc' },
      { k:'obreros', n:'Obreros en obra', tipo:'dato', dato:'obreros' }, { k:'staff', n:'Staff en obra', tipo:'dato', dato:'staff' },
      { k:'acc', n:'Accidentes del mes', tipo:'dato', dato:'acc' }] },
    { k:'documentos', n:'Documentos', items:[
      { k:'programa', n:'Programa mensual de SST', tipo:'archivos', min:1, formatos:['pdf', 'excel'], corta:false },
      { k:'estandares', n:'Estándares difundidos', tipo:'app', fuente:'est', min:0, papel:true }] },
    { k:'canual', n:'Programa anual y objetivos', items:[
      { k:'programado', n:'Lo programado del mes', tipo:'app', fuente:'programa', min:0, papel:true, corta:false,
        ayuda:'Sale solo de su programa anual: cada actividad del mes, cumplida o pendiente. Si la hicieron sin registrarla, suben su evidencia.' },
      { k:'objetivos', n:'Objetivos y metas del año', tipo:'app', fuente:'objetivos', min:1, papel:true, corta:false, ayuda:'Con el avance de su programa.' }] }] },
  /* 16/11/2026 · el informe mensual en 8 carpetas (la estructura que pasó Marcelo): la Central la elige para sus
     subcontratas, o la arma cada una. Mismos nombres que «En 8 carpetas» del informe de la web (portal/informe.js). */
  ocho:{ nombre:'Informe mensual en 8 carpetas', cada:'mes', modo:'cierre', cierre:0, suma:true, carpetas:[
    { k:'comite', n:'Comité de SST', items:[
      { k:'acta', n:'1. Acta de reunión', tipo:'archivos', min:1, formatos:['pdf'], ayuda:'El acta de la reunión del comité (o de la elección del supervisor de SST), con su código y su número de revisión.' },
      { k:'acta_entrega', n:'2. Entrega del acta', tipo:'archivos', min:1, formatos:['pdf'], ayuda:'El cargo de entrega del acta a los miembros.' },
      { k:'com_insp', n:'3. Inspección', tipo:'archivos', min:1, formatos:['pdf'], ayuda:'La inspección del comité del mes.' },
      { k:'trimestral', n:'4. Reporte trimestral', tipo:'archivos', min:0, formatos:['pdf'], ayuda:'El reporte trimestral al comité, el mes que toca.' }] },
    { k:'estadistica', n:'Estadística', items:[
      { k:'est_mes', n:'1. Estadística del mes', tipo:'archivos', min:1, formatos:['excel', 'pdf'], ayuda:'En el cuadro que te piden: horas hombre, trabajadores, accidentes e índices del mes.' },
      { k:'anexo_foto', n:'2. Anexo fotográfico', tipo:'fotos', min:4, desc:true, nom:{ p:'AF', r:true, a:true, m:true, d:false, s:'_' }, ayuda:'Fotos con su fecha y su hora.' },
      { k:'reg_trab', n:'3. Registro de trabajadores en obra', tipo:'archivos', min:1, formatos:['excel', 'pdf'] },
      { k:'estatus', n:'4. Estatus de programas', tipo:'archivos', min:1, formatos:['excel', 'pdf'], ayuda:'El avance del programa anual de SST y de los de inspecciones, capacitaciones y simulacros. Si hubo auditoría, su informe y su registro.' }] },
    { k:'simulacros', n:'Simulacros', items:[
      { k:'sim_inf', n:'1. Informe del simulacro', tipo:'archivos', min:0, formatos:['pdf'], ayuda:'De acuerdo a su programa.' },
      { k:'sim_asis', n:'1.1 Registro de asistencia', tipo:'app', fuente:'asis:simulacro', min:0, papel:true },
      { k:'sim_eval', n:'1.2 Evaluación del simulacro', tipo:'archivos', min:0 },
      { k:'sim_recuento', n:'1.3 Recuento de personal', tipo:'archivos', min:0 },
      { k:'sim_plan', n:'1.4 Plan de acción', tipo:'archivos', min:0, ayuda:'El plan de acción del simulacro del mes anterior.' }] },
    { k:'registros', n:'Control de registros', items:[
      { k:'reg_insp', n:'1. Inspecciones', tipo:'app', fuente:'inspecciones', min:1, papel:true, ayuda:'El cumplimiento del programa de inspecciones, en el formato de la RM 050-2013-TR. Si trabajan en más de una estación o frente, un PDF por cada uno.' },
      { k:'checklist', n:'2. Check list diarios', tipo:'app', fuente:'diarios', min:10, van:10, papel:true, ayuda:'Los que hace el trabajador antes de usar cada equipo, con sus fotos y sus tres firmas. 10 muestras, de equipos distintos.' },
      { k:'petar', n:'3. PETAR', tipo:'archivos', min:10, formatos:['pdf'], ayuda:'10 muestras, cerrados y con todas sus firmas.' },
      { k:'reg_ats', n:'4. ATS', tipo:'app', fuente:'ats', min:10, papel:true, ayuda:'10 muestras, bien cerrados y con todas sus firmas.' },
      { k:'reg_epp', n:'5. Registro de entrega de EPP', tipo:'app', fuente:'epp', min:1, papel:true, ayuda:'En el formato establecido. Si toca la ropa de temporada (por ejemplo, el uniforme de invierno), su entrega con registro fotográfico.' }] },
    { k:'capacitaciones', n:'Capacitaciones', items:[
      { k:'ihn', n:'1. IHN · Inducción del personal nuevo', tipo:'app', fuente:'asis:induccion', min:0, papel:true, ayuda:'El registro de la inducción. Sube aquí también su material (una vez al año) y la evaluación del personal nuevo.' },
      { k:'ce_prog', n:'2. CE programada', tipo:'app', fuente:'asis:capacitacion', min:1, papel:true, ayuda:'Según su programa y el del cliente. Tiempo mínimo: 45 minutos, o lo que diga su programa.' },
      { k:'ce_noprog', n:'3. CE no programada', tipo:'archivos', min:0, ayuda:'Aquí va también la capacitación específica del personal nuevo: la difusión del IPERC, los PETS y los peligros y riesgos de su puesto.' },
      { k:'sensib', n:'4. Sensibilización', tipo:'app', fuente:'asis:sensibilizacion', min:0, papel:true },
      { k:'taller', n:'5. Taller', tipo:'app', fuente:'asis:taller', min:0, papel:true },
      { k:'entrenam', n:'6. Entrenamiento', tipo:'app', fuente:'asis:entrenamiento', min:0, papel:true },
      { k:'parada', n:'7. Parada de seguridad', tipo:'app', fuente:'asis:parada', min:0, papel:true },
      { k:'reunion', n:'8. Reunión de SST y reunión semanal', tipo:'app', fuente:'asis:reunion', min:0, papel:true },
      { k:'vial', n:'9. Seguridad vial', tipo:'archivos', min:0 },
      { k:'difusion', n:'10. Difusión', tipo:'app', fuente:'asis:difusion', min:0, papel:true },
      { k:'rij', n:'11. RIJ · Charla de inicio de jornada', tipo:'app', fuente:'asis:charla', min:1, papel:true },
      { k:'cap_esp', n:'13. Capacitación específica programada', tipo:'archivos', min:0, ayuda:'Su material (PPT), el registro de cumplimiento del programa por persona (Excel del mes), y las evaluaciones y encuestas.' }] },
    { k:'salud', n:'Salud e higiene ocupacional', items:[
      { k:'enf_ocup', n:'1. Registro de enfermedades ocupacionales', tipo:'archivos', min:1, formatos:['pdf'] },
      { k:'emo', n:'2. Registro de entrega de exámenes médicos', tipo:'archivos', min:0, formatos:['pdf'] },
      { k:'monitoreos', n:'3. Monitoreos', tipo:'archivos', min:0, ayuda:'De acuerdo a su programa: el informe del monitoreo (por ejemplo, de iluminación) y su registro.' },
      { k:'chk_salud', n:'4. Check list de lineamientos de salud en el trabajo', tipo:'archivos', min:1, ayuda:'Cada mes, con el levantamiento de lo que salió «No cumple» el mes anterior.' },
      { k:'chk_matpel', n:'5. Check list del almacén de MATPEL', tipo:'archivos', min:1, ayuda:'La inspección del mes del almacén de materiales peligrosos.' }] },
    { k:'personal_nuevo', n:'Registros del personal nuevo', items:[
      { k:'lockers', n:'1. Registro de entrega de casilleros', tipo:'archivos', min:0, ayuda:'Solo del personal nuevo.' },
      { k:'risst', n:'2. Registro de entrega del RISST', tipo:'archivos', min:0, ayuda:'Solo del personal nuevo.' },
      { k:'instructivo', n:'3. Registro de entrega del instructivo de riesgos del puesto', tipo:'archivos', min:0, formatos:['pdf'], ayuda:'Solo del personal nuevo. OBRASST lo saca con las firmas de la inducción: Inducción › Recomendaciones de tu puesto › Registro de entrega del mes.' }] },
    { k:'otros', n:'Otros', items:[
      { k:'reunion_sub', n:'1. Participación en la reunión de subcontratistas', tipo:'archivos', min:1, ayuda:'La lista o el acta de la reunión del mes.' }] }] },
  semanal:{ nombre:'Reporte semanal de horas hombre', cada:'semana', modo:'cierre', cierre:1, suma:true, carpetas:[
    { k:'hh', n:'Horas hombre', items:[{ k:'hht', n:'Horas hombre de la semana', tipo:'dato', dato:'hht', ayuda:'Si llevan el tareo o el reporte semanal en OBRASST, ya salen solas.' },
                                       { k:'trab', n:'Trabajadores en la semana', tipo:'dato', dato:'numero' }] }] },
  fecha:{ nombre:'', cada:'una', modo:'cierre', cierre:0, suma:true, carpetas:[
    { k:'evidencias', n:'Evidencias', items:[{ k:'evidencias', n:'Evidencias de cumplimiento', tipo:'archivos', min:1, formatos:['pdf', 'foto'] }] }] }
};
function isbPlantilla(k){ var t = ISB_PLANTILLAS[k] || ISB_PLANTILLAS.mensual; return JSON.parse(JSON.stringify(t)); }
/* 30/12/2026 · los check list con el QR van en PDF a la carpeta: cuántos, lo dice quien los pide (0 = todos; sin decir, 10) */
function isbConPdf(it){ return !!it && it.tipo === 'app' && /^(diarios|equipos)$/.test(it.fuente || ''); }
function isbVan(it){ return it.van == null ? 10 : +it.van; }
/* lo que pide un pedido, en una línea */
function isbItemTx(it){
  if(!it) return '';
  var m = (it.min == null ? 1 : +it.min);
  if(it.tipo === 'fotos') return (m ? m + (m === 1 ? ' foto' : ' fotos') + ' como mínimo' : 'Fotos') + (it.desc ? ', con su descripción' : '');
  if(it.tipo === 'archivos') return (m ? m + (m === 1 ? ' archivo' : ' archivos') + ' como mínimo' : 'Archivos') +
    (it.formatos && it.formatos.length ? ' (' + it.formatos.map(function(f){ return { pdf:'PDF', excel:'Excel', word:'Word', foto:'foto' }[f] || f; }).join(', ') + ')' : '');
  if(it.tipo === 'app') return isbFuenteN(it.fuente) + (it.fuente === 'herramientas' && !m ? ': todos sus equipos' : (it.fuente === 'programa' && !m ? ': todo lo programado' : (m ? ': ' + m + ' como mínimo' : ''))) +
    (it.fuente === 'programa' ? '' : (it.papel === false ? ' · solo lo hecho en OBRASST' : ' · lo de OBRASST entra solo; lo de papel, escaneado')) + (isbConPdf(it) ? ' · a la carpeta ' + (isbVan(it) ? 'van ' + isbVan(it) : 'van todos') + ', en PDF' : '');
  return isbDatoN(it.dato);
}
/* ══ EL ZIP ══ (método «guardado»: sin comprimir. Cada archivo con su CRC-32 y su nombre en UTF-8) */
var _ISB_CRC = null;
function isbCrc32(u8){
  if(!_ISB_CRC){ _ISB_CRC = []; for(var n = 0; n < 256; n++){ var c = n; for(var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); _ISB_CRC[n] = c >>> 0; } }
  var crc = 0xFFFFFFFF; for(var i = 0; i < u8.length; i++) crc = _ISB_CRC[(crc ^ u8[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
function isbUtf8(s){ return (typeof TextEncoder !== 'undefined') ? new TextEncoder().encode(s) : new Uint8Array(unescape(encodeURIComponent(s)).split('').map(function(c){ return c.charCodeAt(0); })); }
/* entradas: [{ nombre:'carpeta/archivo.jpg', datos:Uint8Array | string }] → Blob (application/zip) */
function isbZip(entradas){
  var partes = [], central = [], off = 0, d = new Date();
  var hora = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2), dia = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  function u16(v){ return [v & 255, (v >>> 8) & 255]; }
  function u32(v){ return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
  var usados = {};
  entradas.forEach(function(e){
    var nom = String(e.nombre || 'archivo').replace(/\\/g, '/').replace(/^\/+/, '');
    var base = nom, k = 2; while(usados[nom.toLowerCase()]){ nom = base.replace(/(\.[^.\/]+)?$/, ' (' + (k++) + ')$1'); } usados[nom.toLowerCase()] = 1;
    var n8 = isbUtf8(nom), dat = typeof e.datos === 'string' ? isbUtf8(e.datos) : (e.datos instanceof Uint8Array ? e.datos : new Uint8Array(e.datos || 0));
    var crc = isbCrc32(dat);
    var cab = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(hora), u16(dia), u32(crc), u32(dat.length), u32(dat.length), u16(n8.length), u16(0));
    partes.push(new Uint8Array(cab), n8, dat);
    central.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(hora), u16(dia), u32(crc), u32(dat.length), u32(dat.length),
                                          u16(n8.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), n8);
    off += cab.length + n8.length + dat.length;
  });
  var tam = 0; central.forEach(function(c){ tam += c.length; });
  var fin = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(entradas.length), u16(entradas.length), u32(tam), u32(off), u16(0)));
  return new Blob(partes.concat(central, [fin]), { type:'application/zip' });
}
/* un nombre que sirve de carpeta o de archivo en cualquier sistema */
function isbCarpetaN(s){ return String(s || '').replace(/[\\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Carpeta'; }
/* >>> PANEL-SUB-BASE-INI (lo pone parches/panel-sub-1011.py; el mismo en la app y en portal/informe-sub.js) <<< */
/* 10/11/2026 · el panel fotográfico del informe de la subcontrata, más ordenado. Marcelo: «hazlo más ordenado, dónde se
   puede agregar más fotos con sus descripciones (editadas por el usuario), y tener la opción de agregar y editar».
   Por pedido (su título arriba), «Foto N» seguido en todo el panel, de a dos por fila y hasta tres filas por hoja, cada una
   en su recuadro con su descripción, su fecha y su nombre (el mismo del ZIP). Las fotos van chicas (no hace falta más y el
   PDF no pesa de más); la que no baja, no entra y se dice cuántas. Lo mismo en la app y en la web. */
function isbEsImg(a){ return /^image\//.test((a && a.tipo) || '') || /\.(jpe?g|png|webp|gif)$/i.test((a && a.nombre) || ''); }
/* las fotos del panel, en el orden del informe: carpeta por carpeta, pedido por pedido, como están ordenadas */
function isbPanelLista(e){
  var L = [], A = (e && e.archivos) || [];
  ((e && e.estructura || {}).carpetas || []).forEach(function(cp){
    (cp.items || []).forEach(function(it){
      A.forEach(function(a){ if(a.i === it.k && isbEsImg(a)) L.push({ a:a, cp:cp, it:it }); });
    });
  });
  return L;
}
function isbPanelNombre(e){ return isbCarpetaN('Panel fotográfico - ' + ((e && e.abajo_nombre) || '') + ' - ' + isbPeriodoTx((e && e.periodo) || '')) + '.pdf'; }
/* la foto, chica y en JPEG (sin transparencias: fondo blanco) */
/* 24/12/2026 · los archivos de los informes van al espacio privado: «gestion:<enlace>/<archivo>» (los de antes siguen con su enlace).
   Se abren con la sesión: isbHref/isbSrc dejan la marca y al pintar se cambia por el archivo de verdad. */
var ISB_PRIV = {}, ISB_MIME = { pdf:'application/pdf', jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', webp:'image/webp', heic:'image/heic', heif:'image/heif', doc:'application/msword', docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document', odt:'application/vnd.oasis.opendocument.text',
  xls:'application/vnd.ms-excel', xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ods:'application/vnd.oasis.opendocument.spreadsheet', csv:'text/csv' };
function isbEsPriv(u){ return /^gestion:/.test(String(u || '')); }
function isbUrl(u){
  u = String(u || ''); if(!isbEsPriv(u)) return Promise.resolve(u);
  if(!ISB_PRIV[u]) ISB_PRIV[u] = sbFetch(SB.url + '/storage/v1/object/authenticated/gestion/' + u.slice(8).split('/').map(encodeURIComponent).join('/'), { method:'GET' }).then(function(r){ return r.ok ? r.blob() : Promise.reject(r.status); })
    .then(function(b){ return URL.createObjectURL(b); }).catch(function(e){ delete ISB_PRIV[u]; return Promise.reject(e); });
  return ISB_PRIV[u];
}
function isbHref(u){ return isbEsPriv(u) ? 'href="#" data-isb-p="' + esc(u) + '" onclick="return isbAbrePriv(this)"' : 'href="' + esc(u) + '" target="_blank" rel="noopener"'; }
function isbSrc(u){
  if(!isbEsPriv(u)) return 'src="' + esc(u) + '"';
  clearTimeout(ISB_PRIV._t); ISB_PRIV._t = setTimeout(isbHidrata, 0);
  return 'src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" data-isb-i="' + esc(u) + '"';
}
function isbHidrata(){ Array.prototype.forEach.call(document.querySelectorAll('img[data-isb-i]'), function(im){ var u = im.getAttribute('data-isb-i'); im.removeAttribute('data-isb-i'); isbUrl(u).then(function(x){ im.src = x; }, function(){ im.alt = 'No se pudo abrir'; }); }); }
function isbAbrePriv(a){
  if(typeof docVerPDF === 'function' && typeof bajarBlob === 'function'){   /* la app: con su visor */
    var n = String(a.getAttribute('data-isb-p')).split('-').slice(1).join('-') || 'archivo';
    isbUrl(a.getAttribute('data-isb-p')).then(function(x){ return fetch(x); }).then(function(r){ return r.blob(); }).then(function(b){ if(/pdf/i.test(b.type || '') && docVerPDF(b, n)) return; bajarBlob(b, n); }, function(){ if(typeof tostada === 'function') tostada('No se pudo abrir. Revisa tu conexión.'); });
    return false;
  }
  var w = null; try{ w = window.open('', '_blank'); }catch(_w){}   /* se abre ya, en el toque: si no, el navegador la bloquea */
  isbUrl(a.getAttribute('data-isb-p')).then(function(x){ if(w) w.location.href = x; else { var l = document.createElement('a'); l.href = x; l.target = '_blank'; document.body.appendChild(l); l.click(); l.remove(); } }, function(){ if(w) w.close(); var t = 'No se pudo abrir. Revisa tu conexión.'; if(typeof toast === 'function') toast(t); else if(typeof tostada === 'function') tostada(t); });
  return false;
}
function isbSubePriv(enlace, blob, nombre){
  if(/^video\//i.test(blob.type || '') || (blob.size || 0) > 25 * 1048576) return Promise.reject('muy-grande');
  var n = String(nombre || 'archivo').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').slice(-110), ruta = enlace + '/inf-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + '-' + n;
  return sbFetch(SB.url + '/storage/v1/object/gestion/' + ruta, { method:'POST', body:blob, extra:{ 'Content-Type':ISB_MIME[(/\.([a-z0-9]+)$/i.exec(n) || [0, ''])[1].toLowerCase()] || blob.type || 'application/pdf', 'x-upsert':'false' } })
    .then(function(r){ return r.ok ? 'gestion:' + ruta : Promise.reject(r.status); });
}
function isbFotoChica(u, max){
  max = max || 1100;
  return isbUrl(u).then(function(x){ return fetch(x); }).then(function(r){ return r.ok ? r.blob() : Promise.reject(r.status); }).then(function(b){
    return new Promise(function(ok, no){
      var url = URL.createObjectURL(b), im = new Image();
      im.onload = function(){
        try{
          var w = im.naturalWidth || 4, h = im.naturalHeight || 3, k = Math.min(1, max / Math.max(w, h)), cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
          var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
          URL.revokeObjectURL(url); ok({ d:cv.toDataURL('image/jpeg', 0.8), w:cv.width, h:cv.height });
        }catch(x){ URL.revokeObjectURL(url); no(x); }
      };
      im.onerror = function(){ URL.revokeObjectURL(url); no('img'); };
      im.src = url;
    });
  });
}
/* arma el PDF con jsPDF (J): avance(k, n) mientras bajan las fotos. 'sin_fotos' si no hay; 'no_bajan' si ninguna bajó */
function isbPanelArmar(J, e, avance){
  var L = isbPanelLista(e), n = L.length;
  if(!n) return Promise.reject('sin_fotos');
  return L.reduce(function(cad, x, k){ return cad.then(function(){
    return isbFotoChica(x.a.u).then(function(im){ x.im = im; }, function(){ x.im = null; }).then(function(){ if(avance) try{ avance(k + 1, n); }catch(_a){} });
  }); }, Promise.resolve()).then(function(){
    if(!L.some(function(x){ return x.im; })) throw 'no_bajan';
    return isbPanelDoc(J, e, L);
  });
}
function isbPanelDoc(J, e, L){
  var doc = new J({ unit:'mm', format:'a4' }), W = 210, H = 297, M = 14, ABAJO = H - 14, gx = 6, gy = 5, cw = (W - 2 * M - gx) / 2, ih = 60, capH = 20, ch = ih + capH;
  var TINTA = [16, 42, 60], TEXTO = [33, 41, 48], GRIS = [104, 116, 126], RAYA = [200, 208, 214], FONDO = [243, 245, 247];
  function tinta(c){ doc.setTextColor(c[0], c[1], c[2]); }
  function relleno(c){ doc.setFillColor(c[0], c[1], c[2]); }
  function raya(c){ doc.setDrawColor(c[0], c[1], c[2]); }
  var ok = L.filter(function(x){ return x.im; }), fallan = L.length - ok.length;
  /* la cabecera, en la primera hoja */
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15); tinta(TINTA); doc.text('PANEL FOTOGRÁFICO', M, 20);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); tinta(TEXTO);
  var cab = [String(e.nombre || 'Informe') + ' · ' + isbPeriodoTx(e.periodo),
    String(e.abajo_nombre || '') + (e.ruc ? ' · RUC ' + e.ruc : ''),
    'Para: ' + String(e.arriba_nombre || ''),
    ok.length + (ok.length === 1 ? ' foto' : ' fotos') + (fallan ? ' (' + fallan + (fallan === 1 ? ' no se pudo bajar y no entra)' : ' no se pudieron bajar y no entran)') : '')];
  cab.forEach(function(t, k){ doc.text(String(t).slice(0, 120), M, 27 + k * 5); });
  var y = 27 + cab.length * 5 - 1;
  raya(RAYA); doc.setLineWidth(0.3); doc.line(M, y, W - M, y); y += 5;
  var num = 0, grupo = null, col = 0;
  function cabGrupo(x, sigue){
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); tinta(TINTA);
    var t = String(x.it.n || x.cp.n || '') + (sigue ? ' (continúa)' : '');
    doc.text(t, M, y + 4);
    if((x.cp.items || []).length > 1 && x.cp.n && x.cp.n !== x.it.n){
      var wt = doc.getTextWidth(t); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); tinta(GRIS); doc.text('· ' + String(x.cp.n), M + wt + 2, y + 4);
    }
    y += 8;
  }
  ok.forEach(function(x){
    if(x.it.k !== grupo){
      if(col){ y += ch + gy; col = 0; }
      if(y + 8 + ch > ABAJO){ doc.addPage(); y = 14; }
      grupo = x.it.k; cabGrupo(x, false);
    } else if(col === 0 && y + ch > ABAJO){ doc.addPage(); y = 14; cabGrupo(x, true); }
    num++;
    var x0 = M + col * (cw + gx), im = x.im, k = Math.min((cw - 4) / im.w, (ih - 4) / im.h), iw = im.w * k, ihh = im.h * k;
    relleno(FONDO); doc.rect(x0, y, cw, ih, 'F');
    try{ doc.addImage(im.d, 'JPEG', x0 + (cw - iw) / 2, y + (ih - ihh) / 2, iw, ihh); }catch(_i){}
    raya(RAYA); doc.setLineWidth(0.3); doc.rect(x0, y, cw, ch); doc.line(x0, y + ih, x0 + cw, y + ih);
    relleno(TINTA); doc.rect(x0, y, 17, 5.6, 'F');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(255, 255, 255); doc.text('Foto ' + num, x0 + 8.5, y + 3.9, { align:'center' });
    var d = String(x.a.d || '').replace(/\s+/g, ' ').trim();
    if(d){ doc.setFont('helvetica', 'bold'); doc.setFontSize(8.3); tinta(TEXTO); doc.text(doc.splitTextToSize(d, cw - 5).slice(0, 3), x0 + 2.5, y + ih + 4.4); }
    var pie = [x.a.f ? isbFecha(x.a.f) : '', String(x.a.nombre || '')].filter(Boolean).join(' · ');
    if(pie){ doc.setFont('helvetica', 'normal'); doc.setFontSize(6.8); tinta(GRIS); doc.text(doc.splitTextToSize(pie, cw - 5)[0] || '', x0 + 2.5, y + ch - 2); }
    col++; if(col === 2){ col = 0; y += ch + gy; }
  });
  var n = doc.getNumberOfPages(), pieH = (String(e.abajo_nombre || '') + ' · ' + isbPeriodoTx(e.periodo)).slice(0, 90);
  for(var i = 1; i <= n; i++){
    doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); tinta(GRIS);
    doc.text(pieH, M, H - 7); doc.text('OBRASST · ' + i + ' de ' + n, W - M, H - 7, { align:'right' });
  }
  return doc;
}
/* <<< PANEL-SUB-BASE-FIN >>> */
/* <<< INFSUB-BASE-FIN >>> */

var ISW = { caja:null, cual:'', tab:'', pant:'lista', p:{}, hist:[], ed:null, sube:0, zip:false, estTipo:'estandar', estArch:null };
var ISW_DETALLE = { carpetas:'Entre 1 y 20 carpetas.', carpeta_nombre:'Cada carpeta necesita su nombre.', carpeta_vacia:'Cada carpeta con algo que pedir (hasta 12).',
  muchos:'Hasta 80 pedidos en total.', pedido_nombre:'Cada pedido necesita su nombre.', tipo:'Revisa el tipo de cada pedido.', fuente:'Elige de qué parte de la app sale.',
  dato:'Elige qué dato es.', estructura:'Revisa las carpetas.' };
function iswMotivo(j, e){
  if(j && j.motivo === 'estructura' && j.detalle && ISW_DETALLE[j.detalle]) return ISW_DETALLE[j.detalle];
  return isbMotivo(j, e);
}
function iswIni(){ return (typeof CADP !== 'undefined' && CADP.ini && CADP.ini.ok && YO.obra && CADP.de === String(YO.obra.id)) ? CADP.ini : null; }
function iswGrado(){ var i = iswIni(); return (i && i.grado) || 0; }
function iswEmp(){ return YO.obra ? YO.obra.id : null; }
function iswPill(t, cl){ return '<span class="pill ' + (cl || 'gris') + '">' + esc(t) + '</span>'; }
function iswEst(e){ var x = ISB_EST[e] || ISB_EST.sin_abrir; return iswPill(x[0], x[1]); }
function iswVacio(t, s){ return '<div class="vacio"><b>' + esc(t) + '</b>' + (s ? esc(s) : '') + '</div>'; }
function iswBarra(v){ var n = Math.max(0, Math.min(100, Math.round(+v || 0))); return '<span class="isw-barra ' + isbPctCl(v) + '" title="' + n + ' de 100"><i style="width:' + n + '%"></i></span><b class="isw-pct">' + esc(isbPct(v)) + '</b>'; }
function iswHoy(){ var d = new Date(); return d.getFullYear() + '-' + isbDos(d.getMonth() + 1) + '-' + isbDos(d.getDate()); }
function iswHora(t){ var d = new Date(t); return isNaN(d) ? '' : isbFecha(d.getFullYear() + '-' + isbDos(d.getMonth() + 1) + '-' + isbDos(d.getDate())) + ' ' + isbDos(d.getHours()) + ':' + isbDos(d.getMinutes()); }
function iswMsg(id, t, mal){ var m = $(id); if(m){ m.textContent = t || ''; m.className = 'msg' + (mal ? ' mal' : ' ok'); } }
function _iswCss(){
  if($('isw-css')) return;
  var s = document.createElement('style'); s.id = 'isw-css';
  s.textContent = '.isw-seg{flex-wrap:wrap;max-width:100%}.isw-volver{margin:0 0 12px}.isw-sub{display:block;color:var(--gris);font-size:12px;font-weight:400;margin-top:2px}' +
    '.isw-barra{display:inline-block;vertical-align:middle;width:84px;height:8px;border-radius:99px;background:var(--fondo);overflow:hidden;margin-right:8px}' +
    '.isw-barra i{display:block;height:100%;border-radius:99px;background:var(--ok)}.isw-barra.ojo i{background:#C98A00}.isw-barra.mal i{background:var(--mal)}.isw-pct{font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.isw-acc{white-space:nowrap;text-align:right}.isw-acc .bt{margin-left:4px}.isw-nuevos{display:flex;gap:6px;flex-wrap:wrap}.isw-t td{vertical-align:top}.isw-pend td{background:var(--fondo);font-size:12.5px}' +
    '.isw-cuerpo{padding:14px 18px}.isw-fila{display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end;margin:0 0 10px}.isw-fila .campo{margin:0;min-width:150px;flex:1}' +
    '.isw-fila label.chk{display:flex;gap:6px;align-items:center;font-size:13.5px}.isw-op{display:flex;flex-direction:column;gap:6px;margin:0 0 12px}.isw-op label{display:flex;gap:8px;align-items:flex-start;font-size:14px;line-height:1.35}' +
    /* 15/10: el input de la hoja es width:100%: sin esto el círculo de «Para quiénes» se estiraba y empujaba su letra a la derecha */
    '.isw-op label input,.isw-emp-l label input{width:17px;height:17px;flex:0 0 auto;padding:0;margin:2px 0 0}' +
    '.isw-carp{border:1px solid var(--raya);border-radius:10px;margin:0 0 12px;background:var(--panel)}.isw-carp-cab{display:flex;gap:8px;align-items:center;padding:10px 12px;border-bottom:1px solid var(--raya);background:var(--fondo);border-radius:10px 10px 0 0}' +
    '.isw-carp-cab input{flex:1;font-weight:600}.isw-it{padding:10px 12px;border-top:1px dashed var(--raya)}.isw-it:first-of-type{border-top:0}.isw-it-cab{display:flex;gap:8px;align-items:center;flex-wrap:wrap}' +
    '.isw-it-cab input[data-f="n"]{flex:1;min-width:200px}.isw-it-op{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:8px;font-size:13px}.isw-it-op input[type=number]{width:70px}' +
    '.isw-prev{font-family:ui-monospace,Menlo,monospace;font-size:12.5px;background:var(--fondo);padding:3px 7px;border-radius:6px}.isw-mini{padding:4px 8px;font-size:12px;border-radius:6px}' +
    '.isw-ent-cab{display:flex;gap:18px;align-items:center;flex-wrap:wrap;padding:14px 18px}.isw-ent-cab h2{font-size:17px;margin:0}.isw-ent-cab .isw-big{font-size:30px;font-weight:700;font-variant-numeric:tabular-nums}' +
    '.isw-ent-acc{display:flex;gap:6px;flex-wrap:wrap;margin-left:auto}.isw-item{padding:12px 18px;border-top:1px solid var(--raya)}.isw-item-cab{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}' +
    '.isw-item-cab b{font-size:14px}.isw-item-cab .isw-n{margin-left:auto;color:var(--gris);font-size:12.5px}.isw-arch{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:10px 0 6px}' +
    '.isw-a{border:1px solid var(--raya);border-radius:9px;overflow:hidden;background:var(--panel);font-size:12px}.isw-a .isw-img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;background:var(--fondo)}' +
    '.isw-a .isw-doc{display:flex;align-items:center;justify-content:center;aspect-ratio:4/3;background:var(--fondo);font-size:26px;text-decoration:none}' +
    '.isw-a-tx{padding:6px 8px}.isw-a-tx b{display:block;word-break:break-all;font-size:11.5px;font-family:ui-monospace,Menlo,monospace}.isw-a-tx span{display:block;color:var(--gris);margin-top:2px}' +
    '.isw-a-acc{display:flex;gap:4px;padding:0 6px 6px}.isw-a-acc button{flex:1;padding:3px 0;font-size:12px;border-radius:6px;border:1px solid var(--raya2);background:var(--panel);cursor:pointer}' +
    '.isw-auto{list-style:none;margin:8px 0 0;padding:0;font-size:13px}.isw-auto li{padding:4px 0;border-top:1px solid var(--raya)}.isw-auto li:first-child{border-top:0}.isw-auto small{color:var(--gris)}' +
    '.isw-dato{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}.isw-dato input{width:160px}.isw-obs{background:var(--mal-f);color:var(--mal);border-radius:8px;padding:8px 10px;margin:8px 0 0;font-size:13px}' +
    '.isw-conf{background:var(--ok-f);color:var(--ok);border-radius:8px;padding:6px 10px;margin:8px 0 0;font-size:13px}.isw-ayuda{color:var(--gris);font-size:12.5px;margin:4px 0 0}' +
    '.isw-hh td,.isw-hh th{text-align:right;font-variant-numeric:tabular-nums}.isw-hh td:first-child,.isw-hh th:first-child{text-align:left}.isw-curva{display:block;width:100%;max-width:640px;height:auto}' +
    '.isw-hist{list-style:none;padding:0;margin:0;font-size:13px}.isw-hist li{padding:6px 0;border-top:1px solid var(--raya)}.isw-hist li:first-child{border-top:0}' +
    '.isw-emp-l{display:flex;flex-wrap:wrap;gap:6px 14px;margin:6px 0 0 24px}.isw-emp-l label{font-size:13.5px;display:flex;gap:6px;align-items:center}' +
    '.isw-segm{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.isw-segm button{font:inherit;font-size:13.5px;border:1px solid var(--raya2);background:var(--panel);color:inherit;border-radius:9px;padding:8px 12px;cursor:pointer}.isw-segm button[aria-pressed="true"]{background:#0B2A3A;border-color:#0B2A3A;color:#fff;font-weight:600}.isw-segm input[type=date]{width:auto}.isw-segm.chico{margin-top:8px}.isw-segm.chico button{font-size:12.5px;padding:5px 10px}' +
    '.isw-paso-n{display:flex;gap:12px;align-items:center;font-size:15px}.isw-paso-n .bt{width:40px;padding:6px 0;font-size:18px;line-height:1}.isw-paso-n span{min-width:120px;text-align:center}.isw-llega{margin:8px 0 0;padding:7px 10px;background:var(--fondo);border-radius:8px;font-size:12.5px;line-height:1.4;color:var(--gris)}.isw-llega b{color:var(--texto)}.isw-llega.isw-sug{background:var(--ojo-f);color:var(--texto)}' +
    '.isw-it-op select[data-f="fuente"]{max-width:min(420px,70vw)}.isw-cam{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px;font-size:13.5px}.isw-cam b.ok{color:var(--ok)}.isw-cam b.ojo{color:var(--ojo)}.isw-cam b.mal{color:var(--mal)}.isw-cam small{color:var(--gris)}' +
    '.isw-sello{font-family:ui-monospace,Menlo,monospace;font-size:12px;color:var(--gris)}.isw-cifras{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 14px}' +
    /* 10/11/2026 · las fotos por subir y las descripciones (PANEL-SUB) */
    '.isw-pend{margin:10px 0 0;padding:12px 14px;border:1px dashed var(--raya2);border-radius:10px;background:var(--fondo)}.isw-pend>b{font-size:13.5px}' +
    '.isw-a-ed textarea{display:block;width:100%;box-sizing:border-box;min-height:64px;margin:4px 0 0;font:inherit;font-size:12.5px;line-height:1.35;padding:6px 7px;border:1px solid var(--raya2);border-radius:7px;resize:vertical;background:var(--panel);color:var(--texto)}' +
    '.isw-a-tx span.isw-d{color:var(--texto);font-size:12.5px;line-height:1.35}' +
    /* 23/12/2026 · la portada, la entrega y el armador, más fáciles */
    '.isw-rev,.isw-tus,.isw-falta ul{list-style:none;margin:0;padding:0}.isw-rev li,.isw-tus li{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:12px 18px;border-top:1px solid var(--raya)}.isw-rev li:first-child,.isw-tus li:first-child{border-top:0}' +
    '.isw-rev small,.isw-tus small{display:block;color:var(--gris);font-size:12.5px;margin-top:2px}.isw-mat th{vertical-align:bottom}.isw-mat th small{display:block;font-weight:400;color:var(--gris);font-size:11.5px;text-transform:none;letter-spacing:0}' +
    '.isw-th{background:none;border:0;padding:0;font:inherit;font-weight:600;color:var(--tinta);text-align:left;cursor:pointer;text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--raya2)}' +
    '.isw-cel{display:block;width:100%;min-width:118px;text-align:left;border:1px solid transparent;border-radius:9px;padding:7px 10px;font:inherit;font-size:12.5px;cursor:pointer;background:var(--fondo);color:var(--texto)}.isw-cel b{display:block;font-size:13px}.isw-cel:hover,.isw-cel:focus-visible{border-color:currentColor}' +
    '.isw-cel.ok{background:var(--ok-f);color:var(--ok)}.isw-cel.rev{background:#0B2A3A;color:#fff}.isw-cel.obs{background:var(--ojo-f);color:var(--ojo)}.isw-cel.mal{background:var(--mal-f);color:var(--mal)}.isw-na{color:var(--gris);font-size:12px}' +
    '.isw-ley{display:flex;flex-wrap:wrap;gap:6px 16px;margin:0;padding:10px 18px 14px;font-size:12px;color:var(--gris)}.isw-ley span:before{content:"";display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:5px;vertical-align:-1px;background:var(--fondo);border:1px solid var(--raya2)}' +
    '.isw-ley .rev:before{background:#0B2A3A}.isw-ley .ok:before{background:var(--ok)}.isw-ley .obs:before{background:#C98A00}.isw-ley .mal:before{background:var(--mal)}.isw-c-mal{color:var(--mal);font-weight:600}.isw-c-ojo{color:var(--ojo);font-weight:600}' +
    '.isw-elige{display:grid;gap:8px}.isw-elige button{display:grid;grid-template-columns:34px 1fr;gap:10px;align-items:start;text-align:left;border:1px solid var(--raya);background:var(--panel);border-radius:10px;padding:12px;font:inherit;color:inherit;cursor:pointer}.isw-elige button:hover,.isw-elige button:focus-visible{border-color:var(--tinta)}' +
    '.isw-elige i{font-style:normal;font-size:22px;line-height:1}.isw-elige small{display:block;color:var(--gris);margin-top:2px;line-height:1.35}.isw-pasos{margin:10px 0 16px;padding-left:20px;display:grid;gap:8px;max-width:70ch}' +
    '.isw-guia{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin:0 0 16px;font-size:13px}.isw-guia span{display:flex;gap:8px;align-items:center;color:var(--texto)}.isw-guia i{flex:none;width:22px;height:22px;border-radius:50%;background:var(--fondo);border:1px solid var(--raya2);display:grid;place-items:center;font-style:normal;font-weight:600;font-size:12px}' +
    '.isw-h{font-size:18px;margin:0 0 10px}.isw-tj{padding:16px 18px}.isw-tj.obs{border-color:var(--mal)}.isw-tj-c{display:flex;gap:12px;justify-content:space-between;align-items:flex-start}.isw-tj-n{font-size:16px;display:block}.isw-tj small{color:var(--gris)}' +
    '.isw-tj-b{display:flex;gap:10px;align-items:center;margin:12px 0 6px}.isw-barra.larga{flex:1;width:auto;height:10px;margin:0}.isw-tj-q{margin:0 0 12px;font-size:14px}' +
    '.isw-arma{border-color:var(--azul)!important}.isw-sem{margin:14px 0 0}.isw-cl{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:9px}.isw-cl button{display:flex;gap:11px;align-items:flex-start;text-align:left;border:1px solid var(--raya);background:var(--panel);border-radius:10px;padding:11px 13px;font:inherit;color:inherit;cursor:pointer}.isw-cl i{font-style:normal;flex:none;width:24px;height:24px;border-radius:50%;border:1.5px solid var(--raya2);display:grid;place-items:center;font-size:12.5px;font-weight:700}.isw-cl [aria-pressed=true]{border-color:var(--azul)}.isw-cl [aria-pressed=true] i{background:var(--azul);border-color:var(--azul);color:#fff}.isw-cl small{display:block;color:var(--gris);font-size:12.5px;line-height:1.35}.isw-asa{cursor:grab;touch-action:none;padding:4px 6px;color:var(--gris);font-size:17px;user-select:none}.isw-num{min-width:18px;text-align:right}.isw-carp.va{opacity:.55}.isw-carp.ahi{outline:2px solid var(--azul);outline-offset:2px}.isw-paso{list-style:none;display:flex;flex-wrap:wrap;gap:6px 18px;margin:4px 0 8px;padding:0;font-size:13px;color:var(--gris)}.isw-paso li{display:flex;gap:7px;align-items:center}.isw-paso i{width:20px;height:20px;border-radius:50%;border:1px solid var(--raya2);display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:600}' +
    '.isw-paso .ya i{background:var(--ok);border-color:var(--ok);color:#fff}.isw-paso .aqui{color:var(--tinta);font-weight:600}.isw-paso .aqui i{background:#0B2A3A;border-color:#0B2A3A;color:#fff}' +
    '.isw-falta li{border-top:1px solid var(--raya)}.isw-falta li button{display:flex;gap:12px;justify-content:space-between;align-items:center;width:100%;text-align:left;background:none;border:0;padding:11px 18px;font:inherit;color:inherit;cursor:pointer}.isw-falta li button:hover{background:var(--fondo)}.isw-falta small{display:block;color:var(--gris);font-size:12px}.isw-falta em{font-style:normal;color:var(--ojo);font-weight:600;font-size:13px;text-align:right}' +
    '.isw-todas{display:flex;justify-content:space-between;align-items:center;margin:0 0 8px}.isw-plega{display:flex;gap:8px;align-items:center;background:none;border:0;padding:0;font:inherit;font-size:15px;font-weight:600;color:var(--tinta);cursor:pointer;text-align:left}.isw-fl{display:inline-block;transition:transform .15s;color:var(--gris)}[aria-expanded="true"]>.isw-fl{transform:rotate(90deg)}' +
    '.isw-dentro[hidden],.isw-cin[hidden]{display:none}.isw-mira{outline:3px solid #F5B700;outline-offset:-3px;border-radius:10px}.isw-fl-b{background:none;border:0;padding:4px 6px;cursor:pointer;font:inherit}.isw-cn{color:var(--gris);font-size:12.5px;white-space:nowrap}.isw-cres{margin:0;padding:8px 14px 10px;color:var(--gris);font-size:13px}' +
    '.isw-cf{font:inherit;text-align:left;cursor:pointer;color:inherit}.isw-cf:disabled{cursor:default;opacity:.75}.isw-cf[aria-pressed="true"]{outline:2px solid #0B2A3A;outline-offset:-1px}.isw-tenue{opacity:.32}.isw-per{display:block;background:none;border:0;padding:3px 0 0;font:inherit;font-size:11.5px;font-weight:500;color:#1F5FA8;cursor:pointer;text-transform:none;letter-spacing:0}' +
    '.isw-chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 16px}.isw-chips button{font:inherit;font-size:13px;border:1px solid var(--raya2);background:var(--panel);color:inherit;border-radius:99px;padding:6px 12px;cursor:pointer}.isw-chips button[aria-pressed="true"]{background:#0B2A3A;border-color:#0B2A3A;color:#fff}' +
    '.isw-cola{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:space-between;margin:0 0 14px;font-size:14px}.isw-sin{background:var(--fondo);border-radius:8px;padding:9px 12px;margin-top:8px;font-size:13.5px}.isw-sin small{color:var(--gris)}' +
    '.isw-it-cab select{width:auto;flex:none}.isw-pie-ed{position:sticky;bottom:0;z-index:5;box-shadow:0 -8px 22px rgba(11,42,58,.08)}.isw-mas{margin-top:8px}.isw-mas summary{cursor:pointer;font-size:13px;color:var(--gris)}.isw-pv{border-top:1px solid var(--raya);padding:10px 0}.isw-pv ul{margin:6px 0 0;padding-left:20px;font-size:14px}.isw-pv small{color:var(--gris)}.isw-pv .ay{display:block}' +
    '@media(prefers-reduced-motion:reduce){.isw-fl{transition:none}}@media(max-width:640px){.isw-rev li,.isw-tus li{flex-wrap:wrap}.isw-tj-c{flex-wrap:wrap}}';
  document.head.appendChild(s);
}

/* ══ la puerta ══════════════════════════════════════════════════════════════════════════════════════════════════ */
function iswPintar(cual, caja){
  _iswCss();
  if(ISW.cual !== cual){ ISW.pant = 'lista'; ISW.p = {}; ISW.hist = []; }
  ISW.caja = caja; ISW.cual = cual;
  if(!iswEmp()){ caja.innerHTML = iswVacio('Elige una obra', ''); return; }
  if(cual === 'est'){ if(typeof cargarDifusion === 'function'){ caja.innerHTML = '<div class="vacio">Cargando…</div>'; cargarDifusion().then(function(){ if(caja.isConnected) difPintar(caja); }, function(){ iswEst2(caja); }); return; } return iswEst2(caja); }
  iswRender();
}
function iswRender(){
  var c = ISW.caja; if(!c || !c.isConnected) return;
  if(typeof _cadAcc === 'function') _cadAcc('');
  var F = { lista:iswLista, editor:iswEditor, tablero:iswTablero, entrega:iswEntrega, anual:iswAnual }[ISW.pant] || iswLista;
  F(c);
  try{ window.scrollTo(0, 0); }catch(e){}
}
function iswIr(pant, p){ ISW.hist.push({ pant:ISW.pant, p:ISW.p }); ISW.pant = pant; ISW.p = p || {}; iswRender(); }
function iswVolver(){ var h = ISW.hist.pop() || { pant:'lista', p:{} }; ISW.pant = h.pant; ISW.p = h.p; iswRender(); }
function iswVolverBt(){ return '<div class="isw-volver"><button type="button" class="bt sec chico" id="isw-volver">← Volver</button></div>'; }
function iswAtarVolver(c){ var b = c.querySelector('#isw-volver'); if(b) b.onclick = function(){ if(ISW.pant === 'entrega' && typeof iswPendHay === 'function' && iswPendHay()){ confirmar('¿Sales sin subir las fotos?', 'Las que elegiste y no subiste se descartan.', { si:'Salir', mal:true }).then(function(s){ if(s){ iswPendSoltar(); ISW.edDesc = null; iswVolver(); } }); return; } if(ISW.ed && ISW.ed.cambio && ISW.pant === 'editor'){ confirmar('¿Sales sin guardar?', 'Lo que cambiaste en este informe se pierde.', { si:'Salir', mal:true }).then(function(s){ if(s){ ISW.ed = null; iswVolver(); } }); return; } iswVolver(); }; }
function iswPedir(c, fn, args, pinta){
  var pant = ISW.pant, cual = ISW.cual;
  c.innerHTML = '<div class="vacio">Cargando…</div>';
  return sbRpc(fn, args).then(function(j){
    if(!c.isConnected || ISW.pant !== pant || ISW.cual !== cual) return;
    if(!j || !j.ok){ c.innerHTML = (ISW.hist.length ? iswVolverBt() : '') + iswVacio('No se pudo cargar', iswMotivo(j)); iswAtarVolver(c); return; }
    pinta(j);
  }, function(e){ if(c.isConnected){ c.innerHTML = (ISW.hist.length ? iswVolverBt() : '') + iswVacio('No se pudo cargar', iswMotivo(null, e)); iswAtarVolver(c); } });
}

/* ══ 1 · LA LISTA: lo que pido y lo que me piden ═══════════════════════════════════════════════════════════════════ */
function iswLista(c){
  iswPedir(c, 'sst_inf_lista', { p:{ emp:iswEmp() } }, function(j){
    ISW.lista = j;
    var ini = iswIni(), soySub = ((ini && ini.arriba) || []).some(function(l){ return l.estado === 'activa'; });
    var pido = !!(j.puede_pedir || (j.arriba || []).length), piden = (j.abajo || []).length > 0 || soySub;
    var t = ISW.tab || (piden && !pido ? 'piden' : 'pido');
    if(t === 'piden' && !piden && pido) t = 'pido';
    ISW.tab = t;
    var h = '';
    /* 30/12/2026 · la semana de cada subcontrata sale sola: no es un pedido, es una pestaña */
    var sem = !!j.puede_pedir && typeof cargarSemSub === 'function', S = [].concat(pido ? [['pido', 'Lo que pido']] : [], sem ? [['semana', 'Gente y horas']] : [], piden ? [['piden', 'Lo que me piden']] : [], soySub && typeof cargarLegajos === 'function' ? [['sups', 'Mis supervisores']] : []); if(ISW.tab === 'sups' && soySub) t = 'sups'; if(t === 'semana' && !sem) t = ISW.tab = 'pido';
    if(S.length > 1) h += '<div class="seg isw-seg" role="tablist" aria-label="Qué ver">' + S.map(function(s){ return '<button type="button" role="tab" data-isw-tab="' + s[0] + '" aria-selected="' + (t === s[0]) + '" class="' + (t === s[0] ? 'on' : '') + '">' + s[1] + '</button>'; }).join('') + '</div>';
    h += '<div id="isw-l"></div>';
    c.innerHTML = h;
    Array.prototype.forEach.call(c.querySelectorAll('[data-isw-tab]'), function(b){ b.onclick = function(){ ISW.tab = b.getAttribute('data-isw-tab'); iswRender(); }; });
    var cc = $('isw-l');
    /* 30/12/2026 · desde «Informe de SST»: definir la estructura, usar la de OBRASST o abrir la que ya está */
    var ir = window.ISW_IR; window.ISW_IR = null;
    if(ir && ir.que === 'piden' && piden) t = ISW.tab = 'piden';
    if(ir && ir.que === 'ocho'){ iswNuevo('ocho'); return; }
    if(ir && ir.que === 'editar' && ir.id){ ISW.hist = []; iswEditar(ir.id); return; }
    if(ir && ir.que === 'elegir') setTimeout(iswElegirNuevo, 0);
    if(t === 'semana'){ if(typeof _cadAcc === 'function') _cadAcc(''); cc.innerHTML = '<div class="vacio">Cargando…</div>'; cargarSemSub().then(function(){ if(cc.isConnected) semPintar(cc); }, function(){ cc.innerHTML = iswVacio('No se pudo cargar', 'Revisa tu conexión y vuelve a entrar.'); }); }
    else if(t === 'sups'){ if(typeof _cadAcc === 'function') _cadAcc(''); cc.innerHTML = '<div class="vacio">Cargando…</div>'; cargarCumple().then(cargarLegajos).then(function(){ if(cc.isConnected) legMios(cc); }, function(){ cc.innerHTML = iswVacio('No se pudo cargar', 'Revisa tu conexión y vuelve a entrar.'); }); }
    else if(t === 'piden' && piden) iswPiden(cc, j); else iswPido(cc, j);
  });
}
/* ══ 23/12/2026 · Marcelo: «el tema de informes de subcontratas… que sea mucho más fácil manejarlo, entendible, ordenado, y sobre
   todo también para las subcontratas». La portada ya no es una tabla de informes: dice qué toca hacer hoy.
     · la principal: cuatro cifras, la lista de lo que espera su revisión y UN cuadro (cada subcontrata, cada informe) con su
       color; desde ahí se revisa, se recuerda a la que falta y se arma lo que se pide;
     · la subcontrata: una tarjeta por informe, lo más urgente primero, con lo que le falta en palabras y un solo botón. */
function iswDias(cierre){ if(!cierre) return null; var a = new Date(iswHoy() + 'T12:00:00'), b = new Date(String(cierre).slice(0, 10) + 'T12:00:00'); return Math.round((b - a) / 864e5); }
function iswCuando(cierre){
  var d = iswDias(cierre); if(d == null || isNaN(d)) return ['', ''];
  if(d < -1) return ['Venció hace ' + (-d) + ' días', 'mal']; if(d === -1) return ['Venció ayer', 'mal']; if(d === 0) return ['Cierra hoy', 'mal'];
  if(d === 1) return ['Cierra mañana', 'ojo']; return ['Cierra en ' + d + ' días', d <= 5 ? 'ojo' : 'gris'];
}
function iswResumenTx(x){ var c = ((x.estructura || {}).carpetas || []), n = c.reduce(function(s, k){ return s + (k.items || []).length; }, 0); return c.length ? c.length + (c.length === 1 ? ' carpeta' : ' carpetas') + ' · ' + n + (n === 1 ? ' pedido' : ' pedidos') : ''; }
var ISW_NUEVOS = [
  ['mensual', '📅', 'Informe mensual', 'El de siempre: panel fotográfico, ATS, asistencia, inspecciones, EPP, indicadores y documentos. Se pide todos los meses.'],
  ['ocho', '🗂', 'Informe mensual en 8 carpetas', 'Comité, estadística, simulacros, registros, capacitaciones, salud, personal nuevo y otros.'],
  ['fecha', '📌', 'Pedido con fecha', 'Algo puntual para un día: un certificado, unas fotos, un documento. Se pide una sola vez.']
];
function iswElegirNuevo(){
  abrirHoja('¿Qué quieres pedir?', 'Vienen armados: cambias lo que quieras antes de publicarlo.',
    '<div class="isw-elige"><button type="button" id="isw-arma" class="isw-arma"><i aria-hidden="true">🧩</i><span><b>Arma tu informe</b><small>Eliges tus carpetas, qué va en cada una y en qué orden. Hay carpetas listas para no empezar de cero.</small></span></button>' + ISW_NUEVOS.map(function(n){ return '<button type="button" data-nuevo="' + n[0] + '"><i aria-hidden="true">' + n[1] + '</i><span><b>' + esc(n[2]) + '</b><small>' + esc(n[3]) + '</small></span></button>'; }).join('') +
    '<button type="button" id="isw-copiar"><i aria-hidden="true">📋</i><span><b>Copiar de otra obra</b><small>El mismo que ya armaste en otra de tus obras.</small></span></button></div>' +
    '<div class="aviso isw-sem"><b>¿Y el reporte semanal?</b> No se pide: la gente, las horas trabajadas y las de capacitación salen solas de lo que cada subcontrata registra al día, y a la que le falta se le avisa. <button type="button" class="cum-lk df-lk" id="isw-versem">Ver la semana</button></div>');
  $('isw-arma').onclick = function(){ iswArma(); }; $('isw-versem').onclick = function(){ cerrarHoja(); ISW.tab = 'semana'; ISW.pant = 'lista'; iswRender(); };
  Array.prototype.forEach.call(document.querySelectorAll('.isw-elige [data-nuevo]'), function(b){ b.onclick = function(){ cerrarHoja(); iswNuevo(b.getAttribute('data-nuevo')); }; });
  var cp = $('isw-copiar'); if(cp) cp.onclick = function(){ cerrarHoja(); iswCopiar(); };
}
function iswRecordar(p, b){
  if(b) b.disabled = true;
  return sbRpc('sst_inf_recordar', { p:p }).then(function(j){
    if(!j || !j.ok){ if(b) b.disabled = false; toast(iswMotivo(j)); return; }
    if(j.demo){ toast('En la obra de ejemplo no se manda. En la tuya, le llega el aviso a su celular.'); return; }
    toast(j.n ? (j.n === 1 ? 'Recordatorio enviado' : 'Recordatorio enviado a ' + j.n + ' empresas') : (j.ya ? 'Ya se le recordó hoy' : 'Nadie tiene esto pendiente'));
    if(b && (j.n || j.ya)) b.textContent = '✓ Recordado hoy';
  }, function(e){ if(b) b.disabled = false; toast(iswMotivo(null, e)); });
}
function iswPido(c, j){
  var L = j.arriba || [], m = !!j.manda, quien = iswGrado() >= 3 ? 'contratistas' : 'subcontratas', una = iswGrado() >= 3 ? 'contratista' : 'subcontrata';
  if(!j.puede_pedir && !L.length){
    c.innerHTML = '<div class="tarj"><div class="tarj-cuerpo isw-cuerpo"><h2>Pedir informes a tus subcontratas</h2><p>Con el Control de contratistas (o un plan de arriba) armas las carpetas y lo que va en cada una, se lo publicas a tus subcontratas y ves el avance de cada una, mes a mes.</p></div></div>';
    return;
  }
  if(m && j.puede_pedir && typeof _cadAcc === 'function') _cadAcc('<button type="button" class="bt" id="isw-pedir">＋ Pedir un informe</button>');
  var pb = $('isw-pedir'); if(pb) pb.onclick = iswElegirNuevo;
  if(!L.length){
    c.innerHTML = '<div class="tarj"><div class="tarj-cuerpo isw-cuerpo"><h2>Todavía no pides nada</h2><ol class="isw-pasos"><li><b>Eliges qué pedir.</b> Viene armado; quitas o agregas lo que quieras.</li><li><b>Lo publicas.</b> Les sale a los jefes y supervisores de tus ' + quien + ', en la app y en la web.</li>' +
      '<li><b>Ellas lo llenan.</b> Lo que ya registran en OBRASST entra solo; suben lo que falta y lo presentan.</li><li><b>Tú revisas.</b> Carpeta por carpeta: conforme u observada. Al aprobar, queda sellado.</li></ol>' +
      (m ? '<button type="button" class="bt" id="isw-pedir2">＋ Pedir mi primer informe</button>' : '<p class="isw-ayuda">Lo arma un jefe o un gerente de la obra.</p>') + '</div></div>';
    var p2 = $('isw-pedir2'); if(p2) p2.onclick = iswElegirNuevo;
    return;
  }
  var pub = L.filter(function(x){ return x.estado === 'publicado'; });
  c.innerHTML = '<div id="isw-hoy"><div class="vacio">Revisando cómo va cada una…</div></div>' + iswTusInformes(L, m, quien);
  iswAtarTus(c);
  if(!pub.length){ $('isw-hoy').innerHTML = '<div class="aviso">Tienes un borrador sin publicar: nadie lo ve todavía. Ábrelo abajo y publícalo.</div>'; return; }
  /* un cuadro para todo: el tablero de cada informe publicado, junto */
  iswHoyTraer(c, pub.slice(0, 8), j, una, quien, m);
}
/* 23/12/2026 (2) · al cambiar de mes, lo que recién cierra no se pierde: hasta 10 días después se mira ese periodo, con un toque para pasar al actual */
function iswPerDe(x){
  var a = x.anterior, e = (ISW.per || {})[x.id];
  if(e) return e;
  return (a && ((a.abiertas || 0) + (a.presentadas || 0) + (a.observadas || 0)) > 0 && (iswDias(a.cierre) || 0) >= -10) ? a.periodo : (x.periodo || '');
}
function iswHoyTraer(c, T, j, una, quien, m){
  return Promise.all(T.map(function(x){ return sbRpc('sst_inf_tablero', { p:{ inf:x.id, periodo:iswPerDe(x) } }).then(function(r){ return r && r.ok ? r : null; }, function(){ return null; }); })).then(function(R){
    var d = $('isw-hoy'); if(!d || !c.isConnected || ISW.pant !== 'lista') return;
    iswHoyPintar(d, T, R, una, quien, m, j, c);
  });
}
/* el cuadro, en Excel (con sus colores): para la reunión de la obra */
function iswCuadroXls(T, R, E, orden){
  cargarCumple().then(function(){ _cumConXls(function(){
    var ES = { aprobada:['Aprobado', 'ok'], presentada:['Por revisar', 'ojo'], observada:['Observado', 'ojo'], abierta:['En plazo', 'gris'], sin_abrir:['En plazo', 'gris'] };
    var cols = [{ t:'Empresa', w:34 }, { t:'RUC', w:14, al:'center' }], tit = 'Informes de las subcontratas · ' + _cumObraN();
    T.forEach(function(x, k){ var p = R[k] ? isbPeriodoTx(R[k].periodo) : ''; cols.push({ t:x.nombre + ' · ' + p, w:20 }, { t:'Avance (%)', w:10, num:true }, { t:'Le falta', w:9, num:true }, { t:'Presentado', w:17, al:'center' }); });
    var filas = orden.map(function(id){ var F = [{ v:E[id].nombre, b:1 }, E[id].ruc || '']; T.forEach(function(x, k){ var f = E[id].c[k]; if(!f){ F.push({ v:'No se le pide', st:'gris' }, '', '', ''); return; }
      var z = f.vencido ? ['Venció sin presentar', 'mal'] : (ES[f.estado] || ES.abierta); F.push({ v:z[0], st:z[1] }, f.cumple == null ? '' : Math.round(+f.cumple), f.faltan || 0, f.presentado ? iswHora(f.presentado) + (f.tarde ? ' (fuera de plazo)' : '') : ''); }); return F; });
    bajarBlob(_cumXls([{ n:'Informes', tit:tit, sub:'Al ' + isbFecha(iswHoy()) + ' · sale de lo que cada subcontrata lleva en OBRASST', cols:cols, filas:filas }], tit), _cumArchivo('Informes de subcontratas ' + _cumObraN() + ' ' + iswHoy()) + '.xlsx');
  }); }, function(){ toast('No se pudo armar el Excel. Revisa tu conexión.'); });
}
function iswHoyPintar(d, T, R, una, quien, m, j, c){
  var E = {}, orden = [], rev = [], n = { rev:0, obs:0, falta:0, venc:0, ok:0 };
  T.forEach(function(x, k){ var r = R[k]; if(!r) return; (r.filas || []).forEach(function(f){
    if(!E[f.enlace]){ E[f.enlace] = { nombre:f.nombre, ruc:f.ruc, c:{} }; orden.push(f.enlace); }
    E[f.enlace].c[k] = f;
    var ab = f.estado === 'abierta' || f.estado === 'sin_abrir';
    if(f.estado === 'presentada') n.rev++; else if(f.estado === 'observada') n.obs++; else if(f.estado === 'aprobada') n.ok++;
    else if(ab && f.vencido) n.venc++; else if(ab) n.falta++;
  }); });
  /* lo que espera tu revisión, sea del periodo que sea (el servidor lo junta) */
  rev = ((j || {}).por_revisar || []).slice();
  if(!(j || {}).por_revisar) T.forEach(function(x, k){ var r = R[k]; if(r) (r.filas || []).forEach(function(f){ if(f.estado === 'presentada') rev.push({ entrega:f.entrega, inf:x.id, nombre:f.nombre, informe:x.nombre, periodo:r.periodo, cumple:f.cumple, tarde:f.tarde, presentado:f.presentado, sin:f.sin }); }); });
  n.rev = rev.length; ISW.cola = rev.filter(function(v){ return v.entrega; }).map(function(v){ return { entrega:v.entrega, nombre:v.nombre, informe:v.informe, periodo:v.periodo }; });
  if(!orden.length){ d.innerHTML = '<div class="tarj">' + iswVacio('Todavía no tienes ' + quien + ' activas', 'Invítalas desde el Tablero de la obra: en cuanto acepten, les llega lo que pides.') + '</div>'; return; }
  var peso = function(id){ var s = 0; Object.keys(E[id].c).forEach(function(k){ var f = E[id].c[k]; s += f.estado === 'presentada' ? 100 : (f.vencido ? 60 : (f.estado === 'observada' ? 30 : (f.estado === 'aprobada' ? 0 : 5))); }); return s; };
  orden.sort(function(a, b){ return peso(b) - peso(a) || String(E[a].nombre).localeCompare(String(E[b].nombre)); });
  var FT = ISW.filtro || '', cif = function(k, et, v, pie, cl){ return '<button type="button" class="cifra isw-cf' + (cl ? ' ' + cl : '') + '" data-ft="' + k + '" aria-pressed="' + (FT === k) + '"' + (v ? '' : ' disabled') + '><span class="et">' + esc(et) + '</span><span class="v">' + v + '</span><span class="pie">' + esc(pie) + '</span></button>'; };
  var h = '<div class="isw-cifras" role="group" aria-label="Filtrar el cuadro">' + cif('rev', 'Te toca revisar', n.rev, n.rev ? 'ya lo presentaron' : 'nada por ahora', n.rev ? 'ojo' : '') + cif('mal', 'Vencidos sin presentar', n.venc, n.venc ? 'recuérdales' : 'ninguno', n.venc ? 'mal' : '') +
    cif('ab', 'Por presentar', n.falta, 'todavía en plazo', '') + cif('obs', 'Observados', n.obs, n.obs ? 'esperan su corrección' : 'ninguno', '') + cif('ok', 'Aprobados', n.ok, 'de este periodo', '') + '</div>';
  if(rev.length) h += '<div class="tarj" id="isw-rev"><div class="tarj-cab"><div><h2>Te toca revisar</h2><p class="sub">Ya lo presentaron y esperan tu respuesta. El más antiguo, primero.</p></div>' + (ISW.cola.length > 1 ? '<button type="button" class="bt chico" data-ent="' + esc(ISW.cola[0].entrega) + '">Revisar uno tras otro (' + ISW.cola.length + ')</button>' : '') + '</div><ul class="isw-rev">' + rev.slice(0, 12).map(function(v){
    return '<li><div><b>' + esc(v.nombre) + '</b><small>' + esc(v.informe) + ' · ' + esc(isbPeriodoTx(v.periodo)) + ' · ' + esc(isbPct(v.cumple)) + (v.sin ? ' · declara ' + v.sin + ' «No hubo»' : '') + (v.presentado ? ' · presentado el ' + esc(iswHora(v.presentado)) : '') + (v.tarde ? ' · fuera de plazo' : '') + '</small></div>' +
      (v.entrega ? '<button type="button" class="bt sec chico" data-ent="' + esc(v.entrega) + '">Revisar</button>' : '<button type="button" class="bt sec chico" data-tab="' + esc(v.inf) + '">Ver</button>') + '</li>'; }).join('') + '</ul></div>';
  h += '<div class="tarj"><div class="tarj-cab"><div><h2>Cómo va cada ' + esc(una) + '</h2><p class="sub">Toca un cuadro para abrirlo, o una cifra de arriba para ver solo esas.</p></div><span class="isw-nuevos">' +
    (orden.length > 6 ? '<input type="search" id="isw-busca" placeholder="Buscar empresa" aria-label="Buscar empresa" style="width:170px">' : '') +
    ((n.venc || n.falta || n.obs) ? '<button type="button" class="bt sec chico" id="isw-rec-todas">🔔 Recordar a las que faltan</button>' : '') + '<button type="button" class="bt sec chico" id="isw-xls">Excel</button></span></div>' +
    '<div class="tabla-caja"><table class="isw-mat"><thead><tr><th>Empresa</th>' + T.map(function(x, k){ var r = R[k], cu = r ? iswCuando(r.cierre) : ['', '']; return '<th><button type="button" class="isw-th" data-tab="' + esc(x.id) + '" title="Ver este informe completo, periodo a periodo">' + esc(x.nombre) + '</button><small>' + (r ? esc(isbPeriodoTx(r.periodo)) + ' · <span class="isw-c-' + cu[1] + '">' + esc(cu[0]) + '</span>' : 'no se pudo leer') + '</small>' + (x.anterior && r ? '<button type="button" class="isw-per" data-per-de="' + esc(x.id) + '" data-per="' + esc(r.periodo === x.periodo ? x.anterior.periodo : x.periodo) + '">' + (r.periodo === x.periodo ? '‹ Ver ' + esc(isbPeriodoTx(x.anterior.periodo)) : 'Ver ' + esc(isbPeriodoTx(x.periodo)) + ' ›') + '</button>' : '') + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' +
    orden.map(function(id){ var e = E[id], debe = false, est = {};
      var cel = T.map(function(x, k){ var f = e.c[k]; if(!f) return '<td><span class="isw-na">No se le pide</span></td>';
        var ab = f.estado === 'abierta' || f.estado === 'sin_abrir'; if(ab || f.estado === 'observada') debe = true;
        var cl = f.estado === 'aprobada' ? 'ok' : (f.estado === 'presentada' ? 'rev' : (f.estado === 'observada' ? 'obs' : (f.vencido ? 'mal' : 'ab'))); est[cl] = 1;
        var tx = { ok:'Aprobado', rev:'Por revisar', obs:'Observado', mal:'Venció', ab:(+f.cumple > 0 ? 'Llenando' : 'No empieza') }[cl];
        return '<td><button type="button" class="isw-cel ' + cl + '"' + (f.entrega ? ' data-ent="' + esc(f.entrega) + '"' : ' data-tab="' + esc(x.id) + '"') + '><b>' + tx + '</b><span>' + (f.cumple != null ? esc(isbPct(f.cumple)) : '—') + (f.faltan ? ' · faltan ' + f.faltan : '') + '</span></button></td>'; }).join('');
      return '<tr data-est="' + Object.keys(est).join(' ') + '" data-nom="' + esc(iswNorm(e.nombre + ' ' + (e.ruc || ''))) + '"><td><b>' + esc(e.nombre) + '</b>' + (e.ruc ? '<span class="isw-sub">RUC ' + esc(e.ruc) + '</span>' : '') + '</td>' + cel + '<td class="isw-acc">' + (debe ? '<button type="button" class="bt sec chico" data-rec="' + esc(id) + '">🔔 Recordar</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div><p class="isw-ayuda" id="isw-nada" hidden style="padding:0 18px">Ninguna empresa con eso. Toca la cifra otra vez para ver todas.</p>' +
    '<p class="isw-ley"><span class="rev">Por revisar</span><span class="ok">Aprobado</span><span class="ab">En plazo</span><span class="obs">Observado: lo corrige ella</span><span class="mal">Venció sin presentar</span></p></div>';
  d.innerHTML = h;
  var filtra = function(){ var t = iswNorm(($('isw-busca') || {}).value || ''), v = 0, k = ISW.filtro || '';
    Array.prototype.forEach.call(d.querySelectorAll('.isw-mat tbody tr[data-nom]'), function(tr){ var ok = (!k || (' ' + tr.getAttribute('data-est') + ' ').indexOf(' ' + k + ' ') > -1) && (!t || tr.getAttribute('data-nom').indexOf(t) > -1); tr.hidden = !ok; if(ok) v++; });
    Array.prototype.forEach.call(d.querySelectorAll('.isw-cel'), function(b){ b.classList.toggle('isw-tenue', !!k && !b.classList.contains(k)); });
    Array.prototype.forEach.call(d.querySelectorAll('.isw-cf'), function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-ft') === k ? 'true' : 'false'); });
    var na = $('isw-nada'); if(na) na.hidden = v > 0; };
  Array.prototype.forEach.call(d.querySelectorAll('.isw-cf'), function(b){ b.onclick = function(){ var k = b.getAttribute('data-ft'), rv = $('isw-rev'); if(k === 'rev' && rv){ try{ rv.scrollIntoView({ behavior:'smooth', block:'start' }); }catch(_s){} return; } ISW.filtro = ISW.filtro === k ? '' : k; filtra(); }; });
  if($('isw-busca')) $('isw-busca').oninput = filtra;
  Array.prototype.forEach.call(d.querySelectorAll('[data-per-de]'), function(b){ b.onclick = function(){ ISW.per = ISW.per || {}; ISW.per[b.getAttribute('data-per-de')] = b.getAttribute('data-per'); b.disabled = true; ISW.filtro = ''; iswHoyTraer(c, T, j, una, quien, m); }; });
  if($('isw-xls')) $('isw-xls').onclick = function(){ iswCuadroXls(T, R, E, orden); };
  if(ISW.filtro) filtra();
  Array.prototype.forEach.call(d.querySelectorAll('[data-ent]'), function(b){ b.onclick = function(){ iswIr('entrega', { entrega:b.getAttribute('data-ent') }); }; });
  Array.prototype.forEach.call(d.querySelectorAll('[data-tab]'), function(b){ b.onclick = function(){ iswIr('tablero', { inf:b.getAttribute('data-tab') }); }; });
  var manda = function(enl, b){
    /* una empresa puede deber varios: un aviso por informe */
    var K = T.map(function(x, k){ return k; }).filter(function(k){ return R[k] && (!enl || (E[enl].c[k] && ['presentada', 'aprobada'].indexOf(E[enl].c[k].estado) < 0)); });
    b.disabled = true;
    return Promise.all(K.map(function(k){ var p = { inf:T[k].id, periodo:R[k].periodo }; if(enl) p.enlace = enl; return sbRpc('sst_inf_recordar', { p:p }).catch(function(){ return null; }); })).then(function(Q){
      var ok = Q.filter(function(q){ return q && q.ok; }), s = ok.reduce(function(a, q){ return a + (q.n || 0); }, 0), ya = ok.reduce(function(a, q){ return a + (q.ya || 0); }, 0);
      if(ok.some(function(q){ return q.demo; })){ b.disabled = false; toast('En la obra de ejemplo no se manda. En la tuya, les llega el aviso al celular.'); return; }
      if(!ok.length){ b.disabled = false; toast(isbMotivo(null, 'red')); return; }
      toast(s ? (s === 1 ? 'Recordatorio enviado' : s + ' recordatorios enviados') : (ya ? 'Ya se les recordó hoy' : 'Nadie tiene algo pendiente')); b.textContent = '✓ Recordado hoy';
    });
  };
  Array.prototype.forEach.call(d.querySelectorAll('[data-rec]'), function(b){ b.onclick = function(){ manda(b.getAttribute('data-rec'), b); }; });
  var rt = $('isw-rec-todas'); if(rt) rt.onclick = function(){ confirmar('¿Les recuerdas a todas las que faltan?', 'Les llega un aviso al celular con el nombre del informe y su cierre. Una vez al día por informe.', { si:'Recordar' }).then(function(s){ if(s) manda('', rt); }); };
}
/* los informes de una empresa, para su ficha («La obra hoy») */
function iswDeEmpresa(id, caja){
  sbRpc('sst_inf_lista', { p:{ emp:iswEmp() } }).then(function(j){
    var T = ((j && j.arriba) || []).filter(function(x){ return x.estado === 'publicado'; }).slice(0, 5);
    if(!caja.isConnected) return; if(!T.length){ caja.innerHTML = '<p class="cad-nada">Todavía no le pides informes.</p>'; return; }
    return Promise.all(T.map(function(x){ return sbRpc('sst_inf_tablero', { p:{ inf:x.id, periodo:iswPerDe(x) } }).catch(function(){ return null; }); })).then(function(R){
      if(!caja.isConnected) return;
      var h = R.map(function(r, k){ var f = r && r.ok && (r.filas || []).filter(function(z){ return z.enlace === id; })[0]; if(!f) return '';
        var cu = iswCuando(r.cierre), ab = ['presentada', 'aprobada'].indexOf(f.estado) < 0;
        return '<li><span>' + esc(T[k].nombre) + '<small>' + esc(isbPeriodoTx(r.periodo)) + ' · ' + esc(isbPct(f.cumple)) + (f.faltan ? ' · faltan ' + f.faltan : '') + (ab && cu[0] ? ' · ' + esc(cu[0].toLowerCase()) : '') + '</small></span>' + iswEst(f.estado) + (f.entrega ? ' <button type="button" class="bt sec chico" data-isw-ir="' + esc(f.entrega) + '">' + (f.estado === 'presentada' ? 'Revisar' : 'Ver') + '</button>' : '') + '</li>'; }).join('');
      caja.innerHTML = h ? '<ul class="cad-plana">' + h + '</ul>' : '<p class="cad-nada">Todavía no le pides informes.</p>';
      Array.prototype.forEach.call(caja.querySelectorAll('[data-isw-ir]'), function(b){ b.onclick = function(){ cerrarHoja(); iswAbrirEntrega(b.getAttribute('data-isw-ir')); }; });
    });
  }, function(){ if(caja.isConnected) caja.innerHTML = '<p class="cad-gris">No se pudieron traer.</p>'; });
}
/* abrir una entrega desde otra sección */
function iswAbrirEntrega(ent){ ISW.cual = 'inf'; ISW.hist = [{ pant:'lista', p:{} }]; ISW.pant = 'entrega'; ISW.p = { entrega:ent }; navegar('cad-inf'); }
function iswNorm(t){ return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function iswTusInformes(L, m, quien){
  return '<div class="tarj"><div class="tarj-cab"><div><h2>Lo que pides</h2><p class="sub">Cada informe con sus carpetas. Lo que cambies les llega a las entregas que siguen abiertas.</p></div></div><ul class="isw-tus">' + L.map(function(x){
    var pub = x.estado === 'publicado';
    return '<li><div><b>' + esc(x.nombre) + '</b> ' + (pub ? iswPill('Publicado', 'ok') : iswPill('Borrador: nadie lo ve', 'ojo')) + '<small>' + esc(ISB_CADA[x.cada] || '') + (x.cada === 'una' && x.limite ? ' · hasta el ' + esc(isbFecha(x.limite)) : '') + (x.cada !== 'una' ? (x.vence ? (x.vence < iswHoy() ? ' · <b>terminó el ' + esc(isbFecha(x.vence)) + '</b>: alárgalo en «Cambiar»' : ' · se pide hasta el ' + esc(isbFecha(x.vence))) : ' · todo el proyecto') : '') + (x.antes ? ' · ' + x.antes + (x.antes === 1 ? ' día' : ' días') + ' antes del cierre' + (x.cada === 'mes' ? ' de mes' : ' de semana') : '') +
      (pub ? ' · ' + ((x.presentadas || 0) + (x.aprobadas || 0)) + ' de ' + (x.empresas || 0) + ' presentaron' : '') + ((x.tarde || 0) ? ' · ' + x.tarde + ' fuera de plazo' : '') + (pub ? (x.recuerda === false ? ' · sin recordatorio automático' : '') : '') + (x.version > 1 ? ' · versión ' + x.version : '') + '</small></div>' +
      '<div class="isw-acc">' + (pub ? '<button type="button" class="bt sec chico" data-tab="' + esc(x.id) + '">Mes a mes</button>' : '') + (m ? '<button type="button" class="bt ' + (pub ? 'sec ' : '') + 'chico" data-ed="' + esc(x.id) + '">' + (pub ? 'Cambiar' : 'Terminar y publicar') + '</button>' : '') + '</div></li>'; }).join('') + '</ul></div>';
}
function iswAtarTus(c){
  Array.prototype.forEach.call(c.querySelectorAll('.isw-tus [data-tab]'), function(b){ b.onclick = function(){ iswIr('tablero', { inf:b.getAttribute('data-tab') }); }; });
  Array.prototype.forEach.call(c.querySelectorAll('.isw-tus [data-ed]'), function(b){ b.onclick = function(){ iswEditar(b.getAttribute('data-ed')); }; });
}
/* la subcontrata: lo más urgente primero, en palabras y con un solo botón */
function iswPiden(c, j){
  var L = (j.abajo || []).slice(), L2 = [], viejas = [];
  if(!L.length){ c.innerHTML = '<div class="tarj"><div class="tarj-cuerpo isw-cuerpo"><h2>Lo que te piden</h2><p>Todavía no te piden nada. Cuando la principal publique su informe (las carpetas y lo que va en cada una), te sale aquí y en la app, con lo de la app ya puesto.</p></div></div>'; return; }
  var toca = function(x){ return x.estado === 'abierta' || x.estado === 'observada' || x.estado === 'sin_abrir'; };
  L.forEach(function(x){ (x.pendientes || []).forEach(function(p){
    /* lo del periodo que recién cierra (hasta 10 días) o lo observado, con su tarjeta; lo más viejo, en su lista */
    if(p.entrega && (p.estado === 'observada' || (iswDias(p.cierre) || 0) >= -10)) L2.push(Object.assign({}, x, { periodo:p.periodo, estado:p.estado, entrega:p.entrega, cierre:p.cierre, cumple:p.cumple, faltan:p.faltan, pendientes:null })); else viejas.push({ x:x, p:p }); }); });
  L = L.concat(L2);
  L.sort(function(a, b){ return ((b.estado === 'observada') - (a.estado === 'observada')) || String(a.cierre || '9').localeCompare(String(b.cierre || '9')); });
  var P0 = L.filter(toca), pronto = function(x){ return x.estado === 'observada' || x.cada === 'una' || (iswDias(x.cierre) || 0) <= 7; }, P = P0.filter(pronto), C = P0.filter(function(x){ return !pronto(x); }), H = L.filter(function(x){ return !toca(x); });
  var h = '<div class="isw-guia" aria-label="Cómo funciona"><span><i>1</i>Lo que ya registras en OBRASST entra solo</span><span><i>2</i>Subes lo que falta</span><span><i>3</i>Lo presentas antes del cierre</span><span><i>4</i>' + esc((L[0] || {}).arriba_nombre || 'La principal') + ' lo revisa y te avisa</span></div>';
  h += '<h2 class="isw-h">' + (P.length ? (P.length === 1 ? 'Te toca presentar 1 informe' : 'Te toca presentar ' + P.length + ' informes') : '✓ Estás al día: nada por presentar esta semana') + '</h2>';
  var tarj = function(x){
    var cu = iswCuando(x.cierre), obs = x.estado === 'observada', f = +x.faltan || 0;
    return '<div class="tarj isw-tj' + (obs ? ' obs' : '') + '"><div class="isw-tj-c"><div><b class="isw-tj-n">' + esc(x.nombre) + '</b><small>' + esc(x.arriba_nombre || '') + ' · ' + esc(isbPeriodoTx(x.periodo)) + (x.modo === 'auto' ? ' · se presenta solo al cierre' : '') + '</small></div>' + iswPill(cu[0], cu[1]) + '</div>' +
      '<div class="isw-tj-b"><span class="isw-barra larga ' + (+x.cumple >= 100 ? 'ok' : ((iswDias(x.cierre) || 0) < 0 ? 'mal' : 'ojo')) + '"><i style="width:' + Math.max(0, Math.min(100, Math.round(+x.cumple || 0))) + '%"></i></span><b class="isw-pct">' + esc(isbPct(x.cumple)) + '</b></div>' +
      '<p class="isw-tj-q">' + (obs ? '⚠ <b>Te observaron algo.</b> Corrígelo y vuelve a presentarlo.' : (f ? 'Te ' + (f === 1 ? 'falta 1 cosa' : 'faltan ' + f + ' cosas') + ' por completar.' : '✓ Está completo: solo falta presentarlo.')) + '</p>' +
      '<div class="isw-tj-a"><button type="button" class="bt" data-ent="' + esc(x.entrega) + '">' + (obs ? 'Ver qué corregir' : (f ? 'Completar lo que falta' : 'Revisar y presentar')) + '</button></div></div>'; };
  h += P.map(tarj).join('');
  if(C.length) h += '<h2 class="isw-h" style="margin-top:20px">En curso: se va llenando</h2>' + C.map(function(x){ return tarj(x).replace('class="bt" data-ent', 'class="bt sec" data-ent').replace('Completar lo que falta', 'Ver cómo va'); }).join('');
  if(viejas.length) h += '<div class="tarj"><div class="tarj-cab"><div><h2>De periodos anteriores</h2><p class="sub">Quedaron sin presentar. Todavía los puedes entregar: salen como fuera de plazo.</p></div></div><ul class="isw-tus">' + viejas.map(function(v){
    return '<li><div><b>' + esc(v.x.nombre) + '</b> ' + iswEst(v.p.estado) + '<small>' + esc(isbPeriodoTx(v.p.periodo)) + (v.p.cumple != null ? ' · ' + esc(isbPct(v.p.cumple)) : '') + '</small></div><div class="isw-acc"><button type="button" class="bt sec chico" data-per="' + esc(v.x.inf) + '|' + esc(v.x.enlace) + '|' + esc(v.p.periodo) + '">Abrir</button></div></li>'; }).join('') + '</ul></div>';
  if(H.length) h += '<div class="tarj"><div class="tarj-cab"><div><h2>Ya presentados</h2><p class="sub">De este periodo.</p></div></div><ul class="isw-tus">' + H.map(function(x){
    return '<li><div><b>' + esc(x.nombre) + '</b> ' + (x.estado === 'aprobada' ? iswPill('Aprobado', 'ok') : iswPill('Lo están revisando', 'azul')) + '<small>' + esc(x.arriba_nombre || '') + ' · ' + esc(isbPeriodoTx(x.periodo)) + ' · ' + esc(isbPct(x.cumple)) + '</small></div><div class="isw-acc"><button type="button" class="bt sec chico" data-ent="' + esc(x.entrega) + '">Ver</button></div></li>'; }).join('') + '</ul></div>';
  c.innerHTML = h;
  Array.prototype.forEach.call(c.querySelectorAll('[data-ent]'), function(b){ b.onclick = function(){ iswIr('entrega', { entrega:b.getAttribute('data-ent') }); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-per]'), function(b){ b.onclick = function(){ var p = b.getAttribute('data-per').split('|'); iswIr('entrega', { inf:p[0], enlace:p[1], periodo:p[2] }); }; });
}

/* ══ 2 · ARMAR: con una plantilla o desde otra obra; las carpetas y lo que va en cada una ══════════════════════════ */
/* 30/12/2026 · Marcelo: «tipo arma tu informe, y crear carpetas para el informe, el orden y todo ello». Las carpetas listas son las de las dos plantillas, sin repetir */
function iswListas(){ var V = {}, L = []; ['mensual', 'ocho'].forEach(function(p){ isbPlantilla(p).carpetas.forEach(function(c){ var k = iswNorm(c.n); if(!V[k]){ V[k] = 1; L.push(c); } }); }); return L; }
function iswClona(c){ var x = JSON.parse(JSON.stringify(c)); x.k = isbLlave('c'); (x.items || []).forEach(function(i){ i.k = isbLlave('i'); }); return x; }
function iswArma(al){
  var L = iswListas(), S = [], cada = 'mes';
  abrirHoja(al ? 'Agregar carpetas' : 'Arma tu informe', al ? 'Toca las que quieras sumar. Después cambias lo que va adentro.' : 'Toca las carpetas en el orden en que las quieres. Después cambias lo que va adentro.',
    (al ? '' : '<b id="ia-t">¿Cada cuánto te lo entregan?</b><div class="isw-segm" role="group" aria-labelledby="ia-t" style="margin:6px 0 16px">' + [['mes', 'Cada mes'], ['semana', 'Cada semana'], ['una', 'Una sola vez']].map(function(o){ return '<button type="button" data-ia="' + o[0] + '" aria-pressed="' + (o[0] === cada) + '">' + o[1] + '</button>'; }).join('') + '</div>') +
    '<div class="isw-cl">' + L.map(function(c, i){ return '<button type="button" data-il="' + i + '" aria-pressed="false"><i></i><span><b>' + esc(c.n) + '</b><small>' + esc((c.items || []).slice(0, 4).map(function(t){ return t.n.replace(/^[\d.]+\s*|^[a-f]\.\s*/i, ''); }).join(', ')) + (c.items.length > 4 ? ' y ' + (c.items.length - 4) + ' más' : '') + '</small></span></button>'; }).join('') + '</div>' +
    '<div class="campo" style="margin-top:14px"><label for="ia-n">¿Falta una? Escribe su nombre</label><div class="isw-fila" style="margin:0"><input id="ia-n" maxlength="80" placeholder="Ej.: Izajes, Reuniones con el cliente…"><button type="button" class="bt sec" id="ia-mas">＋ Crear</button></div></div>',
    '<span class="isw-ayuda" id="ia-c" role="status"></span><button type="button" class="bt" id="ia-ok" disabled>' + (al ? 'Agregar' : 'Continuar') + '</button>', { ancha:true });
  var pinta = function(){ Array.prototype.forEach.call(document.querySelectorAll('[data-il]'), function(b){ var n = S.indexOf(L[+b.getAttribute('data-il')]); b.setAttribute('aria-pressed', String(n > -1)); b.querySelector('i').textContent = n > -1 ? n + 1 : ''; }); $('ia-c').textContent = S.length ? S.length + (S.length === 1 ? ' carpeta: ' : ' carpetas: ') + S.map(function(c){ return c.n; }).join(' → ') : 'Ninguna todavía'; $('ia-ok').disabled = !S.length; };
  var ata = function(){ Array.prototype.forEach.call(document.querySelectorAll('[data-il]'), function(b){ b.onclick = function(){ var c = L[+b.getAttribute('data-il')], n = S.indexOf(c); if(n > -1) S.splice(n, 1); else S.push(c); pinta(); }; }); }; ata(); pinta();
  Array.prototype.forEach.call(document.querySelectorAll('[data-ia]'), function(b){ b.onclick = function(){ cada = b.getAttribute('data-ia'); Array.prototype.forEach.call(document.querySelectorAll('[data-ia]'), function(z){ z.setAttribute('aria-pressed', String(z === b)); }); }; });
  $('ia-mas').onclick = function(){ var t = $('ia-n').value.trim(); if(t.length < 3){ $('ia-n').focus(); return; } var c = { k:'x', n:t, items:[{ k:'y', n:t, tipo:'archivos', min:1 }] }; L.push(c); S.push(c); var d = document.createElement('button'); d.type = 'button'; d.setAttribute('data-il', L.length - 1); d.innerHTML = '<i></i><span><b>' + esc(t) + '</b><small>Tu carpeta: adentro eliges qué se pide</small></span>'; document.querySelector('.isw-cl').appendChild(d); $('ia-n').value = ''; ata(); pinta(); };
  $('ia-n').onkeydown = function(e){ if(e.key === 'Enter'){ e.preventDefault(); $('ia-mas').onclick(); } };
  $('ia-ok').onclick = function(){ var C = S.map(iswClona); cerrarHoja(); if(al){ al(C); return; } iswNuevo(cada === 'mes' ? 'mensual' : (cada === 'semana' ? 'semanal' : 'fecha'), { nombre:cada === 'mes' ? 'Informe mensual de SST' : (cada === 'semana' ? 'Reporte semanal' : ''), cada:cada, carpetas:C }); };
}
function iswNuevo(k, desde){
  var t = isbPlantilla(k);
  ISW.ed = { id:null, nombre:t.nombre, cada:t.cada, modo:t.modo, cierre:t.cierre, antes:0, vence:'', suma:t.suma, limite:t.cada === 'una' ? '' : null, para:'todas', enlaces:[],
             carpetas:desde ? JSON.parse(JSON.stringify(desde.carpetas || [])) : t.carpetas, estado:'borrador', version:1, empresas:null, cambio:false };
  if(desde){ ISW.ed.nombre = desde.nombre || t.nombre; ISW.ed.cada = desde.cada || t.cada; if(ISW.ed.cada === 'una') ISW.ed.limite = ''; }
  iswIr('editor', {});
  iswEmpresas();
}
function iswEditar(id){
  ISW.caja.innerHTML = '<div class="vacio">Cargando…</div>';
  sbRpc('sst_inf_uno', { p:{ id:id } }).then(function(j){
    if(!j || !j.ok){ toast(iswMotivo(j)); iswRender(); return; }
    var i = j.inf;
    ISW.ed = { id:i.id, nombre:i.nombre, cada:i.cada, modo:i.modo, cierre:i.cierre, antes:+i.antes || 0, vence:i.vence || '', orig:JSON.parse(JSON.stringify((i.estructura || {}).carpetas || [])), suma:i.suma, recuerda:i.recuerda !== false, limite:i.limite || '', para:i.para, enlaces:(i.enlaces || []).slice(),
               carpetas:JSON.parse(JSON.stringify((i.estructura || {}).carpetas || [])), estado:i.estado, version:i.version, empresas:j.empresas || [], cambio:false, manda:j.manda };
    iswIr('editor', {});
  }, function(e){ toast(iswMotivo(null, e)); iswRender(); });
}
function iswEmpresas(){
  /* 01/12/2026 · el Mandante y el Estado (grado 3 y 4) piden a sus contratistas, que les llegan como «supervision» */
  var i = iswIni(), g = iswGrado(), E = ((i && i.abajo) || []).filter(function(l){ return (l.clase === 'subcontrata' || (g >= 3 && l.clase === 'supervision' && !l.incluida)) && (l.estado === 'activa' || l.estado === 'invitada'); })
    .map(function(l){ return { enlace:l.id, nombre:cadCorto(l.nombre || l.razon || ''), estado:l.estado }; });
  if(ISW.ed) ISW.ed.empresas = E;
}
function iswCopiar(){
  sbRpc('sst_inf_uno', { p:{ emp:iswEmp() } }).then(function(j){
    var L = (j && j.ok && j.otras) || [];
    if(!L.length){ toast('En tus otras obras todavía no hay informes para copiar.'); return; }
    abrirHoja('Copiar de otra obra', 'Se copia cómo está armado (las carpetas y lo que va en cada una); lo cambias antes de publicar.',
      '<div class="tabla-caja"><table><tbody>' + L.map(function(x, k){ return '<tr><td><b>' + esc(x.nombre) + '</b><span class="isw-sub">' + esc(x.obra) + ' · ' + esc(ISB_CADA[x.cada] || '') + ' · ' +
        ((x.estructura || {}).carpetas || []).length + ' carpetas</span></td><td class="isw-acc"><button type="button" class="bt chico" data-cp="' + k + '">Copiar</button></td></tr>'; }).join('') + '</tbody></table></div>');
    Array.prototype.forEach.call(document.querySelectorAll('[data-cp]'), function(b){ b.onclick = function(){
      var x = L[+b.getAttribute('data-cp')]; cerrarHoja();
      iswNuevo(x.cada === 'semana' ? 'semanal' : (x.cada === 'una' ? 'fecha' : 'mensual'), { nombre:x.nombre, cada:x.cada, carpetas:(x.estructura || {}).carpetas });
    }; });
  }, function(e){ toast(iswMotivo(null, e)); });
}
/* 28/12/2026 · Marcelo: «configuro qué va y cómo va en cada carpeta, pero eso no lo voy a hacer cada mes: la opción de cuánto tiempo estará este
   método, todo el proyecto, 6 meses, 12 meses… y si hubiera una modificación, se actualizaría únicamente». Se guarda la fecha hasta la que se pide. */
function iswFinDe(cada, n){   /* la fecha en que termina: n meses contando este */
  var h = iswHoy().split('-'), d = new Date(Date.UTC(+h[0], +h[1] - 1 + n, cada === 'mes' ? 0 : +h[2])); return isbIso(d);
}
function iswVigTx(E){
  var sem = E.cada === 'semana';
  if(!E.vence) return 'Se pide ' + (sem ? 'todas las semanas' : 'todos los meses') + ' mientras dure la obra. Lo dejas cuando quieras con «Archivar».';
  if(sem) return 'Se pide todas las semanas hasta el ' + isbFecha(E.vence) + '. Al terminar te queda aquí: lo alargas sin volver a armarlo.';
  var a = iswHoy().slice(0, 7), b = E.vence.slice(0, 7), n = (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5) - +a.slice(5)) + 1;
  if(n < 1) return 'Ya terminó: elige hasta cuándo se sigue pidiendo.';
  return (n === 1 ? '1 informe: ' + isbPeriodoTx(a) : n + ' informes: de ' + isbPeriodoTx(a) + ' a ' + isbPeriodoTx(b)) + '. Al terminar te queda aquí: lo alargas sin volver a armarlo.';
}
function iswVigHtml(E){
  var k = E.vig || (E.vence ? 'fecha' : 'todo'), O = [['todo', 'Todo el proyecto'], ['3', '3 meses'], ['6', '6 meses'], ['12', '12 meses'], ['fecha', 'Hasta una fecha']];
  return '<div class="isw-op"><b id="isw-vig-t">¿Hasta cuándo se pide así?</b><div class="isw-segm" role="group" aria-labelledby="isw-vig-t">' + O.map(function(o){ return '<button type="button" data-vig="' + o[0] + '" aria-pressed="' + (k === o[0]) + '">' + o[1] + '</button>'; }).join('') +
    (k === 'fecha' ? '<input type="date" id="isw-vence" aria-label="Hasta qué fecha" min="' + iswHoy() + '" value="' + esc(E.vence || '') + '">' : '') + '</div><p class="isw-ayuda" style="margin:0">' + esc(iswVigTx(E)) + '</p></div>';
}
/* «algunos jefes lo desean antes, 3, 4 o 5 días antes»: tres botones y un número, sin una lista larga; debajo, la fecha de verdad */
function iswCieTx(E){
  var per = E.cada === 'mes' ? iswHoy().slice(0, 7) : isbSemanaDe(iswHoy()), r = isbRango(per), mas = function(f, n){ return isbIso(new Date(Date.parse(f + 'T00:00:00Z') + n * 864e5)); };
  var a = +E.antes || 0, d = +E.cierre || 0, fin = a ? mas(r.d1, -a) : mas(r.d1, d), dia = ISW_DIAS[(new Date(fin + 'T00:00:00Z').getUTCDay() + 6) % 7];
  return 'El de ' + (E.cada === 'mes' ? isbPeriodoTx(per) : 'esta semana') + ' lo presentan hasta el ' + dia + ' ' + isbFecha(fin).slice(0, 5) + (a ? ' y trae lo hecho del ' + isbFecha(mas(r.d0, -a)).slice(0, 5) + ' al ' + isbFecha(fin).slice(0, 5) + '. Lo de los últimos días entra en el siguiente: no se pierde nada.' : '.');
}
function iswCieHtml(E){
  var mes = E.cada === 'mes', a = +E.antes || 0, d = +E.cierre || 0, k = E.cie || (a ? 'antes' : (d ? 'despues' : 'fin'));
  var O = mes ? [['antes', 'Antes de fin de mes'], ['fin', 'El último día del mes'], ['despues', 'Después, el mes siguiente']] : [['antes', 'Antes del domingo'], ['fin', 'El domingo'], ['despues', 'La semana siguiente']];
  var h = '<div class="isw-op"><b id="isw-cie-t">¿Cuándo te lo presentan?</b><div class="isw-segm" role="group" aria-labelledby="isw-cie-t">' + O.map(function(o){ return '<button type="button" data-cie="' + o[0] + '" aria-pressed="' + (k === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>';
  if(k !== 'fin' && mes) h += '<div class="isw-paso-n"><button type="button" class="bt sec" data-cien="-1" aria-label="Un día menos">−</button><span>' + (k === 'antes' ? '<b>' + a + '</b> ' + (a === 1 ? 'día antes' : 'días antes') : 'Hasta el día <b>' + d + '</b>') + '</span><button type="button" class="bt sec" data-cien="1" aria-label="Un día más">+</button></div>';
  if(k !== 'fin' && !mes) h += '<div class="isw-segm">' + (k === 'antes' ? [[3, 'Jueves'], [2, 'Viernes'], [1, 'Sábado']] : [[1, 'Lunes'], [2, 'Martes'], [3, 'Miércoles']]).concat((k === 'antes' ? a : d) > 3 ? [[k === 'antes' ? a : d, ISW_DIAS[k === 'antes' ? 6 - a : d - 1]]] : []).map(function(o){
    return '<button type="button" data-ciev="' + o[0] + '" aria-pressed="' + ((k === 'antes' ? a : d) === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>';
  return h + '<p class="isw-ayuda" style="margin:0">' + esc(iswCieTx(E)) + '</p></div>';
}
/* lo que cambió entre lo publicado y lo que se va a guardar, para enseñarlo antes de guardar y a la subcontrata después */
function iswCambios(A, B){
  var L = function(C){ var o = {}; (C || []).forEach(function(cp){ (cp.items || []).forEach(function(it){ o[it.k] = { n:it.n, c:cp.n, j:JSON.stringify(iswEstructura({ cada:'mes', carpetas:[{ k:'x', n:cp.n, items:[it] }] })) }; }); }); return o; }, a = L(A), b = L(B), r = { mas:[], menos:[], cam:[] };
  Object.keys(b).forEach(function(k){ if(!a[k]) r.mas.push(b[k]); else if(a[k].j !== b[k].j) r.cam.push(b[k]); });
  Object.keys(a).forEach(function(k){ if(!b[k]) r.menos.push(a[k]); });
  return r;
}
function iswCambiosHtml(x){
  var F = function(t, L, cl){ return (L || []).length ? '<li><b class="' + cl + '">' + t + '</b> ' + L.map(function(o){ return esc(o.n) + ' <small>(' + esc(o.c) + ')</small>'; }).join(' · ') + '</li>' : ''; };
  return '<ul class="isw-cam">' + F('Nuevo:', x.mas, 'ok') + F('Cambió:', x.cam, 'ojo') + F('Ya no va:', x.menos, 'mal') + '</ul>';
}
var ISW_DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
function iswEditor(c){
  var E = ISW.ed; if(!E){ iswVolver(); return; }
  if(!E.empresas) iswEmpresas();
  var ruc = null;   /* la vista previa dice «RUC»: va el de cada subcontrata */
  var h = iswVolverBt() + '<div class="tarj"><div class="tarj-cab"><div><h2>' + (E.id ? 'Editar el informe' : 'Nuevo: ' + esc(ISB_CADA[E.cada] || '').toLowerCase()) + '</h2>' +
    '<p class="sub">' + (E.estado === 'publicado' ? 'Se arma una sola vez y se repite solo. Cambia solo lo que haga falta: tus subcontratas ven qué es nuevo, y lo ya presentado queda como se entregó.' : 'Borrador: nadie lo ve hasta que lo publiques.' + (E.cada === 'una' ? '' : ' Se arma una sola vez: después se repite solo.')) + '</p></div>' +
    (E.estado === 'publicado' ? iswPill('Publicado', 'ok') : iswPill('Borrador', 'gris')) + '</div><div class="tarj-cuerpo isw-cuerpo">' +
    '<div class="isw-fila"><div class="campo"><label for="isw-nom">Nombre</label><input id="isw-nom" maxlength="100" value="' + esc(E.nombre || '') + '" placeholder="Informe mensual de SST"></div>' +
    (E.cada === 'una' ? '<div class="campo" style="max-width:200px"><label for="isw-lim">Fecha límite</label><input id="isw-lim" type="date" value="' + esc(E.limite || '') + '" min="' + iswHoy() + '"></div>' : '') +
    '</div></div></div>@@CARP@@<div class="tarj"><div class="tarj-cab"><div><h2>Cuándo, cómo y para quiénes</h2></div></div><div class="tarj-cuerpo isw-cuerpo">' + (E.cada === 'una' ? '' : iswVigHtml(E) + iswCieHtml(E)) +
    '<div class="isw-op" role="radiogroup" aria-label="Cómo se entrega"><b>Cómo se entrega</b>' +
    '<label><input type="radio" name="isw-modo" value="cierre"' + (E.modo !== 'auto' ? ' checked' : '') + '> <span><b>Me lo presentan</b> hasta el cierre. Mientras, ves su avance; presentado, todo el contenido.</span></label>' +
    '<label><input type="radio" name="isw-modo" value="auto"' + (E.modo === 'auto' ? ' checked' : '') + '> <span><b>Automático</b>: lo ves en vivo y, al cierre, se presenta solo con lo que haya.</span></label></div>' +
    '<div class="isw-op"><label class="chk"><input type="checkbox" id="isw-suma"' + (E.suma !== false ? ' checked' : '') + '> <span>' +
      (E.cada === 'mes' ? 'Sumar los pedidos con fecha del mes (salen como una carpeta más: «Lo que pidió la principal este mes»)' : 'Que cuente en el informe mensual') + '</span></label>' +
      '<label class="chk"><input type="checkbox" id="isw-recu"' + (E.recuerda !== false ? ' checked' : '') + '> <span>Recordarles solo a las que faltan: ' + (E.cada === 'semana' ? 'el día del cierre y al día siguiente' : '3 días antes, el día del cierre y al día siguiente') + '</span></label></div>' +
    '<div class="isw-op" role="radiogroup" aria-label="Para quiénes"><b>Para quiénes</b>' +
    '<label><input type="radio" name="isw-para" value="todas"' + (E.para !== 'algunas' ? ' checked' : '') + '> <span>Todas mis subcontratas (también las que entren después)</span></label>' +
    '<label><input type="radio" name="isw-para" value="algunas"' + (E.para === 'algunas' ? ' checked' : '') + '> <span>Algunas</span></label>' +
    '<div class="isw-emp-l" id="isw-emps"' + (E.para === 'algunas' ? '' : ' hidden') + '>' + ((E.empresas || []).length ? (E.empresas || []).map(function(x){
      return '<label><input type="checkbox" data-enl="' + esc(x.enlace) + '"' + (E.enlaces.indexOf(x.enlace) > -1 ? ' checked' : '') + '> ' + esc(x.nombre) + (x.estado !== 'activa' ? ' <small>(sin aceptar)</small>' : '') + '</label>'; }).join('')
      : '<small>Todavía no tienes subcontratas: invítalas desde «Empresas de la obra».</small>') + '</div></div>' +
    '</div></div>';
  h = h.replace('@@CARP@@', function(){ return '<div class="tarj"><div class="tarj-cab"><div><h2>Qué va en cada carpeta</h2><p class="sub">Arrastra ⠿ para cambiar el orden y toca ▸ para ver o cambiar lo que pides. En cada pedido eliges qué es: un documento o registro, fotos o un dato. Debajo te dice cómo te llega.</p></div><span class="isw-nuevos"><button type="button" class="bt sec chico" id="isw-previa">👁 Cómo lo verá la subcontrata</button><button type="button" class="bt sec chico" id="isw-mas-l">＋ Agregar carpetas</button></span></div><div class="isw-cuerpo">' +
    E.carpetas.map(function(cp, ci){ return iswCarpEd(cp, ci, ruc); }).join('') + '</div></div>'; });
  h += '<div class="tarj isw-pie-ed"><div class="tarj-cuerpo isw-cuerpo"><div class="isw-fila" style="align-items:center"><button type="button" class="bt" id="isw-pub">' + (E.estado === 'publicado' ? 'Guardar los cambios' : 'Publicar') + '</button>' +
    (E.estado !== 'publicado' ? '<button type="button" class="bt sec" id="isw-bor">Guardar como borrador</button>' : '') +
    (E.id ? '<button type="button" class="bt sec mal" id="isw-arch">Archivar</button>' : '') + '<span class="msg" id="isw-msg" role="status"></span></div></div></div>';
  c.innerHTML = h;
  iswAtarVolver(c);
  iswEdAtar(c);
}
function iswCarpEd(cp, ci, ruc){
  var E = ISW.ed || {}, ab = (E.ab || {})[cp.k], n = (cp.items || []).length; if(ab === undefined) ab = !cp.n || (E.carpetas || []).length <= 2;
  return '<div class="isw-carp" data-ci="' + ci + '"><div class="isw-carp-cab"><button type="button" class="isw-fl-b" data-cab="' + esc(cp.k) + '" aria-expanded="' + (ab ? 'true' : 'false') + '" aria-label="Ver lo que va en esta carpeta"><span class="isw-fl" aria-hidden="true">▸</span></button><span class="isw-asa" title="Arrastra para cambiar el orden" aria-hidden="true">⠿</span><b class="isw-num">' + (ci + 1) + '</b><input data-cf="n" maxlength="80" value="' + esc(cp.n || '') + '" aria-label="Nombre de la carpeta" placeholder="Nombre de la carpeta">' +
    '<span class="isw-cn">' + n + (n === 1 ? ' pedido' : ' pedidos') + '</span><button type="button" class="bt sec isw-mini" data-cm="-1" aria-label="Subir la carpeta">↑</button><button type="button" class="bt sec isw-mini" data-cm="1" aria-label="Bajar la carpeta">↓</button>' +
    '<button type="button" class="bt sec isw-mini" data-cq aria-label="Quitar la carpeta">Quitar</button></div>' +
    (ab ? '' : '<p class="isw-cres">' + (cp.items || []).map(function(it){ return esc(it.n || 'Sin nombre'); }).join(' · ') + '</p>') + '<div class="isw-cin"' + (ab ? '' : ' hidden') + '>' +
    (cp.items || []).map(function(it, ii){ return iswItemEd(it, ci, ii, ruc); }).join('') +
    '<div class="isw-it"><button type="button" class="bt sec chico" data-mas-i="' + ci + '">+ Algo que pedir</button></div></div></div>';
}
/* 23/12/2026 · lo que casi nunca se toca (el nombre de los archivos, la ayuda, la estancia corta), plegado */
function iswMasIni(it){ var ab = !!((ISW.ed || {}).mas || {})[it.k], tiene = [(it.formatos || []).length ? 'formatos' : '', it.plantilla ? 'tu formato' : '', it.nom ? 'nombre de archivo' : '', it.ayuda ? 'indicación' : ''].filter(Boolean).join(', ');
  return '<details class="isw-mas" data-mas-k="' + esc(it.k) + '"' + (ab ? ' open' : '') + '><summary>Más opciones' + (tiene ? ' <small>· tiene ' + tiene + '</small>' : '') + '</summary>'; }
/* 28/12/2026 · Marcelo: «archivos y de la app… muy ambiguo: la subcontrata igual usará la app, e igualmente se guarda tipo PDF».
   Ya no se elige entre «archivos» y «de la app»: se dice QUÉ es (un documento o registro, fotos, un dato) y, si es un registro que
   OBRASST junta solo, se elige de la lista. Debajo, en palabras, cómo te llega. Por dentro siguen los mismos cuatro tipos. */
var ISW_CLASES = [['doc', '📄 Documento o registro'], ['fotos', '📷 Fotos'], ['dato', '🔢 Un dato']];
var ISW_FTE_GRUPOS = [['Capacitación y charlas', /^asis:|^evaluaciones$/], ['Trabajo diario e inspecciones', /^(ats|herramientas|equipos|diarios|inspecciones|epp|reportes|incidentes)$/], ['Programa y documentos', /^(programa|objetivos|est)$/]];
/* si el nombre del pedido ya dice de qué registro se trata, se ofrece (nadie tiene que conocer la lista) */
function iswSugiere(n){
  n = ' ' + iswNorm(n) + ' ';
  var T = [['ats', /\bats\b|analisis de trabajo/], ['asis:charla', /charla|inicio de jornada|\brij\b/], ['asis:induccion', /induccion/], ['asis:simulacro', /asistencia.*simulacro/], ['asis:capacitacion', /capacitacion/], ['asis:difusion', /difusion/], ['asis:sensibilizacion', /sensibiliza/],
    ['asis:taller', /\btaller/], ['asis:entrenamiento', /entrenamiento/], ['asis:parada', /parada de seguridad/], ['epp', /entrega.*\bepp|\bepp.*entrega/], ['herramientas', /inspeccion mensual de (herramientas|equipos)/], ['diarios', /check ?list.*diari|inspeccion(es)? diari|pre ?uso/], ['inspecciones', /inspeccion/], ['incidentes', /incidente|accidente/], ['reportes', /actos y condiciones|reporte.*(acto|condicion)/], ['objetivos', /objetivos y metas/]];
  for(var i = 0; i < T.length; i++) if(T[i][1].test(n)) return T[i][0];
  return '';
}
function iswLlega(it){
  if(it.tipo === 'fotos') return 'Las suben desde el celular o la computadora' + (it.desc !== false ? ', cada una con su descripción' : '') + '. Salen también en su panel fotográfico en PDF.';
  if(it.tipo === 'dato') return /^(hht|hhc|obreros|staff|trab|acc)$/.test(it.dato || '') ? 'Sale solo de su día a día en OBRASST: es el mismo dato de la semana. Si no hay nada registrado, lo escriben.' : 'Lo escriben ellos.';
  if(it.tipo === 'archivos') return 'Lo suben ellos, venga de donde venga: escaneado, hecho en Excel o descargado de OBRASST.';
  if(it.fuente === 'programa') return 'Sale solo de su programa anual: lo cumplido y lo que falta. Si hicieron algo sin registrarlo, suben su evidencia.';
  if(it.papel === false) return 'Entra solo lo que registran en OBRASST. ⚠ Si alguno lo lleva en papel, no lo podrá entregar: marca la casilla para aceptarlo.';
  return 'Lo que registran en OBRASST entra solo, con su PDF. Lo que llevan en papel lo suben escaneado. Las dos formas cuentan juntas.';
}
function iswItemEd(it, ci, ii, ruc){
  var nom = it.nom || null, t = it.tipo, doc = t === 'archivos' || t === 'app', cl = doc ? 'doc' : t, sug = t === 'archivos' && !it.plantilla ? iswSugiere(it.n) : '';
  var h = '<div class="isw-it" data-ci="' + ci + '" data-ii="' + ii + '"><div class="isw-it-cab"><input data-f="n" maxlength="120" value="' + esc(it.n || '') + '" aria-label="Qué se pide" placeholder="Qué se pide">' +
    '<button type="button" class="bt sec isw-mini" data-im="-1" aria-label="Subir">↑</button><button type="button" class="bt sec isw-mini" data-im="1" aria-label="Bajar">↓</button><button type="button" class="bt sec isw-mini" data-iq aria-label="Quitar">×</button></div>' +
    '<div class="isw-segm chico" role="group" aria-label="Qué es">' + ISW_CLASES.map(function(k){ return '<button type="button" data-cl="' + k[0] + '" aria-pressed="' + (k[0] === cl) + '">' + k[1] + '</button>'; }).join('') + '</div><div class="isw-it-op">';
  if(doc) h += '<label>¿Cuál? <select data-f="fuente"><option value="">Otro documento: lo suben ellos</option>' + ISW_FTE_GRUPOS.map(function(g){ return '<optgroup label="' + g[0] + ' · OBRASST lo junta solo">' + ISB_FUENTES.filter(function(f){ return g[1].test(f[0]); }).map(function(f){
      return '<option value="' + f[0] + '"' + (t === 'app' && f[0] === it.fuente ? ' selected' : '') + '>' + esc(f[1]) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select></label>';
  if(t === 'dato') h += '<label>¿Cuál? <select data-f="dato">' + ISB_DATOS.map(function(d){ return '<option value="' + d[0] + '"' + (d[0] === it.dato ? ' selected' : '') + '>' + esc(d[1]) + '</option>'; }).join('') + '</select></label>';
  else h += '<label>Como mínimo <input type="number" min="0" max="500" data-f="min" value="' + (it.min == null ? 1 : it.min) + '"></label>' + (it.fuente === 'herramientas' ? '<small>0 = todos sus equipos</small>' : (it.fuente === 'programa' ? '<small>0 = todo lo programado del mes</small>' : ''));
  if(t === 'fotos') h += '<label class="chk"><input type="checkbox" data-f="desc"' + (it.desc !== false ? ' checked' : '') + '> Cada una con su descripción</label>';
  if(isbConPdf(it)) h += '<label>A la carpeta van <select data-f="van">' + [0, 5, 10, 15, 20, 30, 50, 100].concat([0, 5, 10, 15, 20, 30, 50, 100].indexOf(isbVan(it)) < 0 ? [isbVan(it)] : []).map(function(q){ return '<option value="' + q + '"' + (q === isbVan(it) ? ' selected' : '') + '>' + (q ? q + ' muestras' : 'todos') + '</option>'; }).join('') + '</select></label><small>En PDF, uno por equipo</small>';
  if(t === 'app' && it.fuente !== 'programa') h += '<label class="chk"><input type="checkbox" data-f="papel"' + (it.papel !== false ? ' checked' : '') + '> Acepto también lo de papel, escaneado</label>';
  h += '</div><p class="isw-llega"><b>Así te llega:</b> ' + esc(iswLlega(it)) + '</p>' +
    (sug ? '<p class="isw-llega isw-sug">💡 OBRASST ya junta solo «' + esc(isbFuenteN(sug)) + '». <button type="button" class="bt sec isw-mini" data-sug="' + sug + '">Usar eso</button></p>' : '') + iswMasIni(it);
  if(t === 'archivos') h += '<div class="isw-it-op"><span>Solo en:</span>' + ISB_FORMATOS.map(function(f){ return '<label class="chk"><input type="checkbox" data-fmt="' + f[0] + '"' + ((it.formatos || []).indexOf(f[0]) > -1 ? ' checked' : '') + '> ' + f[1] + '</label>'; }).join('') + '<small>Sin marcar = cualquiera</small></div><div class="isw-it-op">' +
      (it.plantilla ? '<span>Tu formato para llenar: <a href="' + esc(it.plantilla.url) + '" target="_blank" rel="noopener">' + esc(it.plantilla.archivo || 'formato') + '</a> <button type="button" class="bt sec isw-mini" data-plq>Quitar</button></span>'
        : '<label class="bt sec isw-mini" style="cursor:pointer">Subir tu formato para que lo llenen<input type="file" data-pl hidden></label>') + '</div>';
  if(t === 'fotos' || t === 'archivos'){
    h += '<div class="isw-it-op"><label class="chk"><input type="checkbox" data-f="connom"' + (nom ? ' checked' : '') + '> Que los archivos se llamen de una forma</label>';
    if(nom){
      h += '<label>Prefijo <input data-n="p" maxlength="12" value="' + esc(nom.p || '') + '" style="width:80px"></label>' +
        [['r', 'RUC'], ['a', 'Año'], ['m', 'Mes'], ['d', 'Día']].map(function(x){ return '<label class="chk"><input type="checkbox" data-n="' + x[0] + '"' + (nom[x[0]] ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('') +
        '<label>Separador <select data-n="s"><option value="_"' + (nom.s === '_' ? ' selected' : '') + '>_</option><option value="-"' + (nom.s !== '_' ? ' selected' : '') + '>-</option></select></label>' +
        '<span class="isw-prev" title="Así se llamará el primero">' + esc(isbNomPrev(nom, ruc, iswHoy().slice(0, 7), 1, t === 'fotos' ? 'jpg' : 'pdf')) + '</span>';
    }
    h += '</div>';
  }
  h += '<div class="isw-it-op"><label style="flex:1">Indicación <input data-f="ayuda" maxlength="240" value="' + esc(it.ayuda || '') + '" placeholder="Opcional: cómo lo quieres" style="width:100%"></label>' +
    (ISW.ed && ISW.ed.cada === 'mes' ? '<label class="chk" title="Si la subcontrata estuvo menos de un mes (7 o 15 días), ¿también se le pide esto? Los mínimos bajan en proporción a sus días."><input type="checkbox" data-f="corta"' + (it.corta === false ? '' : ' checked') + '> También en una estancia corta</label>' : '') + '</div></details></div>';
  return h;
}
function iswEdLeer(){
  var E = ISW.ed, c = ISW.caja; if(!E || !c) return;
  var n = $('isw-nom'); if(n) E.nombre = n.value;
  var l = $('isw-lim'); if(l) E.limite = l.value;
  var ve = $('isw-vence'); if(ve) E.vence = ve.value;
  var md = c.querySelector('input[name="isw-modo"]:checked'); if(md) E.modo = md.value;
  var su = $('isw-suma'); if(su) E.suma = su.checked;
  var rc = $('isw-recu'); if(rc) E.recuerda = rc.checked;
  var pa = c.querySelector('input[name="isw-para"]:checked'); if(pa) E.para = pa.value;
  E.enlaces = Array.prototype.map.call(c.querySelectorAll('[data-enl]:checked'), function(x){ return x.getAttribute('data-enl'); });
  Array.prototype.forEach.call(c.querySelectorAll('.isw-carp'), function(cd){
    var cp = E.carpetas[+cd.getAttribute('data-ci')]; if(!cp) return;
    var cn = cd.querySelector('[data-cf="n"]'); if(cn) cp.n = cn.value;
  });
  Array.prototype.forEach.call(c.querySelectorAll('.isw-it[data-ii]'), function(d){
    var cp = E.carpetas[+d.getAttribute('data-ci')], it = cp && cp.items[+d.getAttribute('data-ii')]; if(!it) return;
    function v(f){ var x = d.querySelector('[data-f="' + f + '"]'); return x ? (x.type === 'checkbox' ? x.checked : x.value) : undefined; }
    it.n = v('n');
    if(v('min') !== undefined) it.min = Math.max(0, Math.min(500, parseInt(v('min'), 10) || 0));
    if(v('desc') !== undefined) it.desc = v('desc');
    if(v('papel') !== undefined) it.papel = v('papel');
    if(v('fuente')) it.fuente = v('fuente');
    if(v('van') !== undefined) it.van = parseInt(v('van'), 10) || 0;
    if(v('dato') !== undefined) it.dato = v('dato');
    it.ayuda = v('ayuda') || '';
    if(v('corta') !== undefined){ if(v('corta')) delete it.corta; else it.corta = false; }
    var fm = d.querySelectorAll('[data-fmt]'); if(fm.length) it.formatos = Array.prototype.filter.call(fm, function(x){ return x.checked; }).map(function(x){ return x.getAttribute('data-fmt'); });
    if(it.nom){
      var p = d.querySelector('[data-n="p"]'); if(p) it.nom.p = p.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
      ['r', 'a', 'm', 'd'].forEach(function(k){ var x = d.querySelector('[data-n="' + k + '"]'); if(x) it.nom[k] = x.checked; });
      var s = d.querySelector('[data-n="s"]'); if(s) it.nom.s = s.value;
    }
  });
}
/* el orden, arrastrando la carpeta por su asa (con el dedo o el mouse); los botones ↑ ↓ siguen para el teclado */
function iswArrastra(c, mueve){
  Array.prototype.forEach.call(c.querySelectorAll('.isw-asa'), function(a){ a.onpointerdown = function(ev){
    var cd = a.closest('.isw-carp'), L = [].slice.call(c.querySelectorAll('.isw-carp')), de = L.indexOf(cd), va = de; ev.preventDefault(); try{ a.setPointerCapture(ev.pointerId); }catch(_e){} cd.classList.add('va');
    a.onpointermove = function(e){ va = de; L.forEach(function(x, i){ var r = x.getBoundingClientRect(); x.classList.remove('ahi'); if(e.clientY > r.top + r.height / 2 && i > de) va = Math.max(va, i); if(e.clientY < r.top + r.height / 2 && i < de) va = Math.min(va, i); }); if(va !== de) L[va].classList.add('ahi'); if(e.clientY < 90) window.scrollBy(0, -12); else if(e.clientY > innerHeight - 90) window.scrollBy(0, 12); };
    a.onpointerup = a.onpointercancel = function(){ a.onpointermove = null; cd.classList.remove('va'); L.forEach(function(x){ x.classList.remove('ahi'); }); if(va !== de) mueve(de, va); }; }; });
}
function iswEdAtar(c){
  var E = ISW.ed;
  /* 30/12/2026 · al mover o quitar, lo escrito ya se leyó: leerlo otra vez pondría los nombres de antes en el orden nuevo */
  function repinta(ya){ if(ya !== true) iswEdLeer(); E.cambio = true; var y = window.scrollY; iswEditor(c); try{ window.scrollTo(0, y); }catch(e){} }
  c.oninput = function(){ if(ISW.ed) ISW.ed.cambio = true; };
  Array.prototype.forEach.call(c.querySelectorAll('[data-cab]'), function(b){ b.onclick = function(){ var ab = b.getAttribute('aria-expanded') !== 'true', cam = E.cambio; E.ab = E.ab || {}; E.ab[b.getAttribute('data-cab')] = ab; repinta(); E.cambio = cam; }; });
  Array.prototype.forEach.call(c.querySelectorAll('.isw-mas'), function(d){ d.ontoggle = function(){ E.mas = E.mas || {}; E.mas[d.getAttribute('data-mas-k')] = d.open; }; });
  /* cuánto tiempo y cuándo */
  Array.prototype.forEach.call(c.querySelectorAll('[data-vig]'), function(b){ b.onclick = function(){ iswEdLeer(); var k = b.getAttribute('data-vig'); E.vig = k; E.vence = k === 'todo' ? '' : (k === 'fecha' ? (E.vence || iswFinDe(E.cada, 6)) : iswFinDe(E.cada, +k)); repinta(); }; });
  var ve = $('isw-vence'); if(ve) ve.onchange = repinta;
  Array.prototype.forEach.call(c.querySelectorAll('[data-cie]'), function(b){ b.onclick = function(){ var k = b.getAttribute('data-cie'), s = E.cada === 'semana'; E.cie = k; E.antes = k === 'antes' ? (+E.antes || (s ? 2 : 5)) : 0; E.cierre = k === 'despues' ? (+E.cierre || (s ? 1 : 3)) : 0; repinta(); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-cien]'), function(b){ b.onclick = function(){ var q = +E.antes ? 'antes' : 'cierre'; E[q] = Math.max(1, Math.min(10, (+E[q] || 1) + (+b.getAttribute('data-cien')))); repinta(); var o = c.querySelector('[data-cien="' + b.getAttribute('data-cien') + '"]'); if(o) o.focus(); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-ciev]'), function(b){ b.onclick = function(){ E[+E.antes ? 'antes' : 'cierre'] = +b.getAttribute('data-ciev'); repinta(); }; });
  var pv = $('isw-previa'); if(pv) pv.onclick = function(){ iswEdLeer(); iswPrevia(E); };
  Array.prototype.forEach.call(c.querySelectorAll('input[name="isw-para"]'), function(r){ r.onchange = function(){ var l = $('isw-emps'); if(l) l.hidden = r.value !== 'algunas' || !r.checked; E.cambio = true; }; });
  $('isw-mas-l').onclick = function(){ iswEdLeer(); iswArma(function(C){ E.ab = E.ab || {}; C.forEach(function(x){ E.ab[x.k] = C.length === 1; E.carpetas.push(x); }); repinta(); }); };
  iswArrastra(c, function(de, a){ iswEdLeer(); var x = E.carpetas.splice(de, 1)[0]; E.carpetas.splice(a, 0, x); repinta(true); });
  Array.prototype.forEach.call(c.querySelectorAll('.isw-carp'), function(cd){
    var ci = +cd.getAttribute('data-ci');
    Array.prototype.forEach.call(cd.querySelectorAll('[data-cm]'), function(b){ b.onclick = function(){ iswEdLeer(); var k = ci + (+b.getAttribute('data-cm')); if(k < 0 || k >= E.carpetas.length) return; var x = E.carpetas.splice(ci, 1)[0]; E.carpetas.splice(k, 0, x); repinta(true); }; });
    var q = cd.querySelector('[data-cq]'); if(q) q.onclick = function(){
      iswEdLeer(); if(E.carpetas.length <= 1){ toast('El informe necesita al menos una carpeta.'); return; }
      confirmar('¿Quitas la carpeta «' + (E.carpetas[ci].n || 'sin nombre') + '»?', 'Con todo lo que pide. Lo que ya subieron en entregas abiertas deja de contar.', { si:'Quitar', mal:true }).then(function(s){ if(s){ E.carpetas.splice(ci, 1); repinta(true); } });
    };
    var mi = cd.querySelector('[data-mas-i]'); if(mi) mi.onclick = function(){ iswEdLeer(); if(E.carpetas[ci].items.length >= 12){ toast('Hasta 12 pedidos por carpeta.'); return; } E.carpetas[ci].items.push({ k:isbLlave('i'), n:'', tipo:'archivos', min:1 }); repinta(); };
  });
  Array.prototype.forEach.call(c.querySelectorAll('.isw-it[data-ii]'), function(d){
    var ci = +d.getAttribute('data-ci'), ii = +d.getAttribute('data-ii'), L = E.carpetas[ci].items;
    var pon = function(it, tipo, fte){   /* al cambiar qué es, se va lo que ya no le toca y se queda el nombre y el mínimo */
      ['fuente', 'dato', 'formatos', 'plantilla', 'desc', 'papel'].forEach(function(k){ delete it[k]; }); if(tipo === 'app' || tipo === 'dato') delete it.nom; it.tipo = tipo;
      if(tipo === 'app'){ it.fuente = fte; it.papel = true; it.min = /^(programa|herramientas)$/.test(fte) ? 0 : (it.min == null ? 1 : it.min); } else if(tipo === 'dato'){ it.dato = 'numero'; delete it.min; } else { if(tipo === 'fotos') it.desc = true; it.min = it.min == null ? 1 : it.min; } };
    Array.prototype.forEach.call(d.querySelectorAll('[data-cl]'), function(b){ b.onclick = function(){ iswEdLeer(); var it = L[ii], k = b.getAttribute('data-cl'); if(b.getAttribute('aria-pressed') === 'true') return;
      var sg = k === 'doc' ? iswSugiere(it.n) : ''; pon(it, k === 'doc' ? (sg ? 'app' : 'archivos') : k, sg); repinta(); }; });
    var fu = d.querySelector('[data-f="fuente"]'); if(fu) fu.onchange = function(){ var x = fu.value; iswEdLeer(); if(!x) pon(L[ii], 'archivos'); else if(L[ii].tipo !== 'app') pon(L[ii], 'app', x); else L[ii].fuente = x; if(x && !String(L[ii].n || '').trim()) L[ii].n = isbFuenteN(x); repinta(); };
    var sg2 = d.querySelector('[data-sug]'); if(sg2) sg2.onclick = function(){ iswEdLeer(); pon(L[ii], 'app', sg2.getAttribute('data-sug')); repinta(); };
    var nn = d.querySelector('[data-f="n"]'); if(nn) nn.onchange = function(){ if(L[ii].tipo === 'archivos' && iswSugiere(nn.value) !== iswSugiere(L[ii].n)) repinta(); };
    ['desc', 'papel'].forEach(function(f){ var s = d.querySelector('[data-f="' + f + '"]'); if(s) s.onchange = repinta; });
    var dt = d.querySelector('[data-f="dato"]'); if(dt) dt.onchange = repinta;
    var cn = d.querySelector('[data-f="connom"]'); if(cn) cn.onchange = function(){ iswEdLeer(); L[ii].nom = cn.checked ? { p:'', r:true, a:true, m:true, d:false, s:'_' } : null; if(!L[ii].nom) delete L[ii].nom; repinta(); };
    Array.prototype.forEach.call(d.querySelectorAll('[data-n]'), function(x){ x.onchange = repinta; });
    Array.prototype.forEach.call(d.querySelectorAll('[data-im]'), function(b){ b.onclick = function(){ iswEdLeer(); var k = ii + (+b.getAttribute('data-im')); if(k < 0 || k >= L.length) return; var x = L.splice(ii, 1)[0]; L.splice(k, 0, x); repinta(true); }; });
    var q = d.querySelector('[data-iq]'); if(q) q.onclick = function(){ iswEdLeer(); if(L.length <= 1){ toast('Cada carpeta necesita algo que pedir: quita la carpeta.'); return; } L.splice(ii, 1); repinta(true); };
    var pl = d.querySelector('[data-pl]'); if(pl) pl.onchange = function(){
      var f = pl.files && pl.files[0]; if(!f) return;
      iswEdLeer(); toast('Subiendo tu formato…');
      subirArchivoP('informes', f).then(function(url){ L[ii].plantilla = { url:url, archivo:String(f.name || 'formato').slice(0, 120) }; repinta(); }, function(e){ toast(isbMotivo(null, e)); });
    };
    var plq = d.querySelector('[data-plq]'); if(plq) plq.onclick = function(){ iswEdLeer(); delete L[ii].plantilla; repinta(); };
  });
  $('isw-pub').onclick = function(){ iswGuardar(true); };
  var bo = $('isw-bor'); if(bo) bo.onclick = function(){ iswGuardar(false); };
  var ar = $('isw-arch'); if(ar) ar.onclick = function(){
    confirmar('¿Archivas «' + (E.nombre || '') + '»?', 'Ya no se pide a nadie. Lo que ya entregaron queda.', { si:'Archivar', mal:true }).then(function(s){
      if(!s) return;
      sbRpc('sst_inf_archivar', { p:{ id:E.id } }).then(function(j){ if(j && j.ok){ toast('Archivado'); ISW.ed = null; ISW.hist = []; ISW.pant = 'lista'; iswRender(); } else iswMsg('isw-msg', iswMotivo(j), true); },
        function(e){ iswMsg('isw-msg', iswMotivo(null, e), true); });
    });
  };
}
/* lo que verá la subcontrata, antes de publicar */
function iswPrevia(E){
  var T = E.carpetas || [], n = T.reduce(function(a, cp){ return a + (cp.items || []).length; }, 0), ap = T.reduce(function(a, cp){ return a + (cp.items || []).filter(function(it){ return it.tipo === 'app'; }).length; }, 0);
  abrirHoja('Cómo lo verá la subcontrata', (E.nombre || 'Tu informe') + ' · ' + (ISB_CADA[E.cada] || ''), '<p style="margin-top:0"><b>' + n + (n === 1 ? ' pedido' : ' pedidos') + '</b> en ' + T.length + (T.length === 1 ? ' carpeta' : ' carpetas') + '. ' + (ap ? '<b>' + ap + '</b> ' + (ap === 1 ? 'entra solo' : 'entran solos') + ' de lo que ya registra en OBRASST; lo demás lo sube.' : 'Todo lo sube la subcontrata.') + '</p>' +
    T.map(function(cp){ return '<div class="isw-pv"><b>📁 ' + esc(cp.n || 'Sin nombre') + '</b><ul>' + (cp.items || []).map(function(it){ return '<li>' + esc(it.n || 'Sin nombre') + ' <small>' + esc(isbItemTx(it)) + '' + '</small>' + (it.ayuda ? '<small class="ay">' + esc(it.ayuda) + '</small>' : '') + '</li>'; }).join('') + '</ul></div>'; }).join(''));
}
function iswEstructura(E){
  return { carpetas:E.carpetas.map(function(cp){
    return { k:cp.k || isbLlave('c'), n:String(cp.n || '').trim(), items:(cp.items || []).map(function(it){
      var o = { k:it.k || isbLlave('i'), n:String(it.n || '').trim(), tipo:it.tipo };
      if(it.tipo !== 'dato') o.min = it.min == null ? 1 : it.min;
      if(it.tipo === 'fotos') o.desc = it.desc !== false;
      if(it.tipo === 'app'){ o.fuente = it.fuente; o.papel = it.papel !== false; if(isbConPdf(it)) o.van = isbVan(it); }
      if(it.tipo === 'dato') o.dato = it.dato || 'numero';
      if(it.tipo === 'archivos'){ if(it.formatos && it.formatos.length) o.formatos = it.formatos; if(it.plantilla) o.plantilla = it.plantilla; }
      if((it.tipo === 'fotos' || it.tipo === 'archivos') && it.nom) o.nom = { p:String(it.nom.p || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 12), r:!!it.nom.r, a:!!it.nom.a, m:!!it.nom.m, d:!!it.nom.d, s:it.nom.s === '_' ? '_' : '-' };
      if(it.ayuda) o.ayuda = String(it.ayuda).trim();
      if(it.corta === false && E.cada === 'mes') o.corta = false;
      return o;
    }) };
  }) };
}
function iswGuardar(publicar){
  iswEdLeer();
  var E = ISW.ed;
  if(String(E.nombre || '').trim().length < 3){ iswMsg('isw-msg', ISB_MOTIVO.nombre, true); $('isw-nom').focus(); return; }
  if(E.cada === 'una' && !E.limite){ iswMsg('isw-msg', ISB_MOTIVO.limite, true); return; }
  if(E.para === 'algunas' && !E.enlaces.length){ iswMsg('isw-msg', ISB_MOTIVO.para, true); return; }
  var vacia = E.carpetas.filter(function(cp){ return !String(cp.n || '').trim() || cp.items.some(function(it){ return !String(it.n || '').trim(); }); })[0];
  if(vacia){
    E.ab = E.ab || {}; E.ab[vacia.k] = true; iswEditor(ISW.caja);
    iswMsg('isw-msg', 'Ponle nombre a cada carpeta y a cada pedido' + (vacia.n ? ': falta en «' + vacia.n + '»' : '') + '.', true);
    var _v = Array.prototype.filter.call(ISW.caja.querySelectorAll('.isw-carp input[data-cf="n"], .isw-carp input[data-f="n"]'), function(x){ return !x.value.trim() && x.offsetParent; })[0]; if(_v) _v.focus();
    return;
  }
  if(E.cada !== 'una' && E.vig === 'fecha' && !E.vence){ iswMsg('isw-msg', ISB_MOTIVO.vence, true); return; }
  var p = { emp:iswEmp(), nombre:E.nombre.trim(), cada:E.cada, modo:E.modo, cierre:E.cierre || 0, antes:E.antes || 0, vence:E.vence || null, suma:E.suma !== false, recuerda:E.recuerda !== false, para:E.para, enlaces:E.enlaces, estructura:iswEstructura(E) };
  if(E.id) p.id = E.id;
  if(E.cada === 'una') p.limite = E.limite;
  /* ya publicado y cambió lo que se pide: se enseña qué verán las subcontratas, y se les avisa si se quiere */
  var X = E.estado === 'publicado' && E.orig ? iswCambios(E.orig, E.carpetas) : null;
  if(X && X.mas.length + X.menos.length + X.cam.length){
    abrirHoja('Esto verán tus subcontratas', 'Solo cambia lo que tocaste; lo demás sigue igual y lo ya subido no se pierde.', iswCambiosHtml(X) + '<label class="chk" style="display:flex;gap:8px;align-items:center;margin:14px 0 0"><input type="checkbox" id="isw-avisa" checked style="width:17px;height:17px"> Avisarles ahora en su celular y en la web</label>',
      '<button type="button" class="bt sec" id="isw-cam-no">Seguir editando</button><button type="button" class="bt" id="isw-cam-si">Guardar los cambios</button>');
    $('isw-cam-no').onclick = cerrarHoja; $('isw-cam-si').onclick = function(){ p.avisa = !!($('isw-avisa') || {}).checked; cerrarHoja(); iswGuardarYa(E, p, publicar); };
    return;
  }
  iswGuardarYa(E, p, publicar);
}
function iswGuardarYa(E, p, publicar){
  var b = $('isw-pub'); if(b) b.disabled = true;
  iswMsg('isw-msg', 'Guardando…');
  sbRpc('sst_inf_guardar2', { p:p }).then(function(j){
    if(!j || !j.ok){ if(b) b.disabled = false; iswMsg('isw-msg', iswMotivo(j), true); return; }
    E.id = j.inf.id; E.version = j.inf.version; E.cambio = false;
    if(!publicar || j.inf.estado === 'publicado'){
      toast(j.inf.estado === 'publicado' ? 'Cambios guardados' + (j.avisadas ? ': ya les avisamos' : ': les llegan a las entregas abiertas') : 'Borrador guardado');
      ISW.ed = null; ISW.hist = []; ISW.pant = 'lista'; iswRender(); return;
    }
    return sbRpc('sst_inf_publicar', { p:{ id:j.inf.id } }).then(function(k){
      if(!k || !k.ok){ if(b) b.disabled = false; E.estado = 'borrador'; iswMsg('isw-msg', iswMotivo(k), true); return; }
      toast('Publicado: les llegó a ' + k.empresas + (k.empresas === 1 ? ' subcontrata' : ' subcontratas'));
      ISW.ed = null; ISW.hist = []; ISW.pant = 'tablero'; ISW.p = { inf:k.inf.id }; iswRender();
    });
  }, function(e){ if(b) b.disabled = false; iswMsg('isw-msg', iswMotivo(null, e), true); });
}

/* ══ 3 · EL TABLERO: todas mis subcontratas, periodo a periodo ══════════════════════════════════════════════════════ */
function iswTablero(c){
  var P = ISW.p;
  iswPedir(c, 'sst_inf_tablero', { p:{ inf:P.inf, periodo:P.periodo || '' } }, function(j){
    var _pz = { presentada:0, observada:2, abierta:1, sin_abrir:1, aprobada:3 };
    (j.filas || []).sort(function(a, b){ return (_pz[a.estado] - _pz[b.estado]) || ((b.vencido ? 1 : 0) - (a.vencido ? 1 : 0)); });
    var i = j.inf, F = j.filas || [], per = j.periodo, hht = ((i.estructura || {}).carpetas || []).some(function(cp){ return (cp.items || []).some(function(it){ return it.dato === 'hht'; }); });
    P.periodo = per;
    var pres = F.filter(function(f){ return f.estado === 'presentada' || f.estado === 'aprobada'; }).length, apr = F.filter(function(f){ return f.estado === 'aprobada'; }).length,
        obs = F.filter(function(f){ return f.estado === 'observada'; }).length, cs = F.filter(function(f){ return f.cumple != null; });
    var prom = cs.length ? cs.reduce(function(s, f){ return s + (+f.cumple || 0); }, 0) / cs.length : null;
    var h = iswVolverBt() + '<div class="tarj"><div class="tarj-cab"><div><h2>' + esc(i.nombre) + '</h2><p class="sub">' + esc(ISB_CADA[i.cada] || '') + ' · ' + (i.modo === 'auto' ? 'automático' : 'te lo presentan') +
      ' · cierra el ' + esc(isbFecha(j.cierre)) + '</p></div>' +
      (i.cada !== 'una' ? '<div class="isw-nuevos"><button type="button" class="bt sec chico" data-per="-1" aria-label="Periodo anterior">‹</button><b style="align-self:center;min-width:150px;text-align:center">' + esc(isbPeriodoTx(per)) + '</b>' +
        '<button type="button" class="bt sec chico" data-per="1" aria-label="Periodo siguiente"' + (per >= (i.cada === 'mes' ? iswHoy().slice(0, 7) : isbSemanaDe(iswHoy())) ? ' disabled' : '') + '>›</button></div>' : '') + '</div>' +
      '<div class="isw-cuerpo"><div class="isw-cifras">' + cifra('Presentadas', pres + ' de ' + F.length, apr ? apr + ' aprobadas' : 'ninguna aprobada todavía', '') + cifra('Observadas', String(obs), obs ? 'esperan su corrección' : 'ninguna', obs ? 'mal' : '') +
      cifra('Avance promedio', isbPct(prom), 'de todas, hoy', '') + '</div>';
    if(!F.length) h += iswVacio('Todavía no tienes subcontratas activas', 'Invítalas desde «Empresas de la obra»: en cuanto acepten, les llega.');
    else {
      h += '<div class="tabla-caja"><table class="isw-t"><thead><tr><th>Empresa</th><th>Estado</th><th>Avance</th><th>Presentado</th>' + (hht ? '<th class="num">Horas hombre</th>' : '') + '<th></th></tr></thead><tbody>' + F.map(function(f){
        return '<tr><td><b>' + esc(f.nombre) + '</b>' + (f.ruc ? '<span class="isw-sub">RUC ' + esc(f.ruc) + '</span>' : '') + '</td><td>' + iswEst(f.estado) + (f.vencido ? ' ' + iswPill('Venció', 'mal') : '') + (f.tarde ? ' ' + iswPill('Fuera de plazo', 'ojo') : '') + (f.dias ? ' ' + iswPill(f.dias + ' días', 'azul') : '') + '</td>' +
          '<td>' + (f.cumple != null ? iswBarra(f.cumple) : '—') + ((f.faltan || 0) ? '<span class="isw-sub">faltan ' + f.faltan + '</span>' : '') + '</td>' +
          '<td>' + (f.presentado ? esc(iswHora(f.presentado)) + (f.solo ? '<span class="isw-sub">sola, al cierre</span>' : '') : '—') + '</td>' +
          (hht ? '<td class="num">' + esc(isbNum(f.hht)) + '</td>' : '') +
          '<td class="isw-acc">' + (f.entrega ? '<button type="button" class="bt ' + (f.estado === 'presentada' ? '' : 'sec ') + 'chico" data-ent="' + esc(f.entrega) + '">' + (f.estado === 'presentada' ? 'Revisar' : 'Ver') + '</button>' : '') +
          (i.estado === 'publicado' && ['abierta', 'observada', 'sin_abrir'].indexOf(f.estado) > -1 ? '<button type="button" class="bt sec chico" data-rec="' + esc(f.enlace) + '">🔔 Recordar</button>' : '') +
          (i.cada === 'mes' ? '<button type="button" class="bt sec chico" data-anio="' + esc(f.enlace) + '">El año</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
      if(hht && i.cada === 'semana') h += iswCuadroHH(F);
      var hay = F.filter(function(f){ return f.entrega && (i.modo === 'auto' || f.estado === 'presentada' || f.estado === 'aprobada' || f.estado === 'observada'); });
      if(hay.length) h += '<div class="isw-fila" style="margin-top:12px"><button type="button" class="bt sec" id="isw-zip-todo">Descargar todo (ZIP)</button><span class="msg" id="isw-zmsg" role="status"></span></div>';
    }
    h += '</div></div>';
    c.innerHTML = h;
    iswAtarVolver(c);
    Array.prototype.forEach.call(c.querySelectorAll('[data-per]'), function(b){ b.onclick = function(){ P.periodo = isbPeriodoMas(per, +b.getAttribute('data-per')); iswRender(); }; });
    Array.prototype.forEach.call(c.querySelectorAll('[data-ent]'), function(b){ b.onclick = function(){ iswIr('entrega', { entrega:b.getAttribute('data-ent') }); }; });
    Array.prototype.forEach.call(c.querySelectorAll('[data-rec]'), function(b){ b.onclick = function(){ iswRecordar({ inf:i.id, periodo:per, enlace:b.getAttribute('data-rec') }, b); }; });
    Array.prototype.forEach.call(c.querySelectorAll('[data-anio]'), function(b){ b.onclick = function(){ iswIr('anual', { inf:i.id, enlace:b.getAttribute('data-anio'), anio:per.slice(0, 4) }); }; });
    var z = $('isw-zip-todo'); if(z) z.onclick = function(){ iswZipVarios(F.filter(function(f){ return f.entrega; }).map(function(f){ return f.entrega; }), isbCarpetaN(i.nombre + ' - ' + isbPeriodoTx(per)), 'isw-zmsg'); };
  });
}
/* el cuadro de horas hombre: cada subcontrata, sus últimas semanas (y el total de cada semana) */
function iswCuadroHH(F){
  var pers = {}; F.forEach(function(f){ (f.historial || []).forEach(function(x){ pers[x.periodo] = 1; }); });
  var P = Object.keys(pers).sort().slice(-8);
  if(!P.length) return '';
  var tot = P.map(function(){ return 0; });
  var h = '<h3 style="margin:18px 0 6px;font-size:14px">Horas hombre, semana a semana</h3><div class="tabla-caja"><table class="isw-hh"><thead><tr><th>Empresa</th>' +
    P.map(function(p){ return '<th>' + esc(isbFecha(isbRango(p).d0).slice(0, 5)) + '</th>'; }).join('') + '</tr></thead><tbody>';
  F.forEach(function(f){
    var por = {}; (f.historial || []).forEach(function(x){ por[x.periodo] = x; });
    h += '<tr><td>' + esc(f.nombre) + '</td>' + P.map(function(p, k){ var x = por[p], v = x && x.hht != null ? +x.hht : null; if(v != null) tot[k] += v;
      return '<td' + (x && x.estado === 'abierta' && v == null ? ' style="color:var(--gris)"' : '') + '>' + (v != null ? esc(isbNum(v)) : '—') + '</td>'; }).join('') + '</tr>';
  });
  return h + '<tr><td><b>Total</b></td>' + tot.map(function(v){ return '<td><b>' + esc(isbNum(v)) + '</b></td>'; }).join('') + '</tr></tbody></table></div>';
}

/* ══ 4 · LA ENTREGA: la llena la subcontrata; la revisa la principal ═══════════════════════════════════════════════ */
function iswEntrega(c){
  var P = ISW.p, args = P.entrega ? { entrega:P.entrega } : { inf:P.inf, enlace:P.enlace, periodo:P.periodo };
  iswPedir(c, 'sst_inf_ver', { p:args }, function(j){ P.entrega = j.entrega.id; ISW.ent = j.entrega; iswPintarEnt(c, j.entrega); });
}
/* 23/12/2026 · la entrega, ordenada: en qué paso va, qué falta (en palabras, con su botón) y las carpetas plegadas: abiertas las que
   necesitan algo; las completas (o ya conformes), cerradas. Lo que la persona abre o cierra se respeta mientras siga en la entrega. */
function iswPasoHtml(e){
  var k = e.estado === 'aprobada' ? 4 : (e.estado === 'presentada' ? 3 : (e.estado === 'observada' ? 1 : 1)), quien = e.lado === 'abajo';
  var P = [quien ? (e.estado === 'observada' ? 'Corriges lo observado' : 'Completas') : (e.estado === 'observada' ? 'Corrige lo observado' : 'La completa'), quien ? 'Presentas' : 'Presenta', quien ? 'La principal revisa' : 'Tú revisas', 'Aprobado y sellado'];
  return '<ol class="isw-paso">' + P.map(function(t, i){ var n = i + 1, cl = (k === 4 || n < k) ? 'ya' : (n === k ? 'aqui' : ''); return '<li class="' + cl + '"' + (n === k && k < 4 ? ' aria-current="step"' : '') + '><i>' + (cl === 'ya' ? '✓' : n) + '</i>' + esc(t) + '</li>'; }).join('') + '</ol>';
}
function iswPapel(e, it){ return (e.papel || []).indexOf(it.k) > -1; }
function iswFaltaTx(it, x, pap){
  var n = +x.n || 0, r = +x.req || 0;
  if(pap) return (n ? 'Van ' + n + ' de ' + r + '. ' : (r > 1 ? 'Faltan ' + r + '. ' : '')) + 'En esta obra va en papel: súbelo escaneado';
  if(it.tipo === 'dato') return 'Escribe el dato';
  if(it.tipo === 'fotos') return n ? 'Van ' + n + ' de ' + r + ' fotos' : (r === 1 ? 'Sube 1 foto' : 'Sube ' + r + ' fotos');
  if(it.tipo === 'archivos') return n ? 'Van ' + n + ' de ' + r + ' archivos' : (r === 1 ? 'Sube el archivo' : 'Sube ' + r + ' archivos');
  if(it.fuente === 'programa') return n ? 'Van ' + n + ' de ' + r + ': sube la evidencia' : 'Regístralo o sube su evidencia';
  if(it.fuente === 'objetivos') return 'Ármalos en «Objetivos y metas» o sube tu documento';
  return (n ? 'Van ' + n + ' de ' + r + '. ' : (r > 1 ? 'Faltan ' + r + '. ' : '')) + (it.papel === false ? 'Regístralo en la app' : 'Regístralo en la app o sube el papel escaneado') + (it.fuente === 'incidentes' || it.fuente === 'asis:simulacro' ? ', o marca «No hubo»' : '');
}
function iswFaltan(e){
  var cu = e.cuenta || {}, items = cu.items || {}, L = [];
  ((e.estructura || {}).carpetas || []).forEach(function(cp){
    var r = (e.carpetas || {})[cp.k] || {};
    if(e.dias && (cu.carpetas || {})[cp.k] == null) return;
    if(e.estado === 'observada'){ if(r.e === 'observado') L.push({ cp:cp, obs:r.nota || 'Revisa esta carpeta' }); return; }
    (cp.items || []).forEach(function(it){ var x = items[it.k] || {}; if(x.no_va || x.pct == null || +x.pct >= 100) return; L.push({ cp:cp, it:it, tx:iswFaltaTx(it, x, iswPapel(e, it)) }); });
  });
  return L;
}
function iswFaltanHtml(e){
  var L = iswFaltan(e); if(!e.puede) return '';
  if(!L.length) return '<div class="aviso ok" style="margin:0 0 14px">✓ <b>No falta nada.</b> Dale una mirada a las carpetas y preséntalo.</div>';
  return '<div class="tarj isw-falta"><div class="tarj-cab"><div><h2>' + (e.estado === 'observada' ? 'Lo que tienes que corregir' : (L.length === 1 ? 'Te falta 1 cosa' : 'Te faltan ' + L.length + ' cosas')) + '</h2><p class="sub">Toca una y te lleva a su sitio.</p></div></div><ul>' +
    L.slice(0, 40).map(function(f){ return '<li><button type="button" data-ir-c="' + esc(f.cp.k) + '"' + (f.it ? ' data-ir-i="' + esc(f.it.k) + '"' : '') + '><span><b>' + esc(f.it ? f.it.n : f.cp.n) + '</b><small>' + (f.it ? '📁 ' + esc(f.cp.n) : esc(f.obs)) + '</small></span><em>' + esc(f.it ? f.tx : 'Corregir') + ' ›</em></button></li>'; }).join('') + '</ul></div>';
}
function iswCarpAbierta(e, cp, pct, r){
  var A = ISW.abre || {}, k = e.id + ':' + cp.k; if(ISW.abreDe !== e.id){ ISW.abre = A = {}; ISW.abreDe = e.id; }
  if(A[k] !== undefined && !(e.revisa && r.e)) return A[k];
  /* la que llena: «Lo que te falta» ya lleva a cada una; se abren solas las observadas, o las que faltan si son una o dos.
     la que revisa: la primera sin revisar; al marcarla, se cierra y se abre la siguiente. */
  var C = ((e.estructura || {}).carpetas || []), cu = (e.cuenta || {}).carpetas || {}, R = e.carpetas || {};
  if(e.puede) return e.estado === 'observada' ? r.e === 'observado' : (!(+pct >= 100) && C.filter(function(x){ return cu[x.k] != null && !(+cu[x.k] >= 100); }).length <= 2);
  if(e.revisa){ var s = C.filter(function(x){ return !(e.dias && cu[x.k] == null) && !(R[x.k] || {}).e; })[0]; return !!s && s.k === cp.k; }
  return false;
}
function iswCarpAtar(c, e){
  function abre(k, v){ var d = c.querySelector('[data-carp="' + k + '"]'); if(!d) return null; var b = d.querySelector('.isw-plega'), q = d.querySelector('.isw-dentro'); if(!b || !q) return d; ISW.abre = ISW.abre || {}; ISW.abreDe = e.id; ISW.abre[e.id + ':' + k] = v; q.hidden = !v; b.setAttribute('aria-expanded', v ? 'true' : 'false'); return d; }
  Array.prototype.forEach.call(c.querySelectorAll('.isw-plega'), function(b){ b.onclick = function(){ abre(b.getAttribute('data-plega'), b.getAttribute('aria-expanded') !== 'true'); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-ir-c]'), function(b){ b.onclick = function(){
    var d = abre(b.getAttribute('data-ir-c'), true), i = b.getAttribute('data-ir-i'), t = (i && d && d.querySelector('[data-item="' + i + '"]')) || d; if(!t) return;
    try{ t.scrollIntoView({ behavior:'smooth', block:'center' }); }catch(_s){ t.scrollIntoView(); }
    t.classList.add('isw-mira'); setTimeout(function(){ t.classList.remove('isw-mira'); }, 1800);
  }; });
  var tg = $('isw-abre-todo'); if(tg) tg.onclick = function(){ var v = tg.getAttribute('data-v') === '1'; Array.prototype.forEach.call(c.querySelectorAll('.isw-plega'), function(b){ abre(b.getAttribute('data-plega'), v); }); tg.setAttribute('data-v', v ? '0' : '1'); tg.textContent = v ? 'Cerrar todas' : 'Abrir todas'; };
}
function iswPintarEnt(c, e){
  iswPendDe(e);   /* 10/11/2026 · las fotos por subir son de esta entrega (PANEL-SUB) */
  var cu = e.cuenta || {}, items = cu.items || {}, carp = cu.carpetas || {}, A = e.archivos || [], abajo = e.lado === 'abajo';
  var h = iswVolverBt() + '<div class="tarj"><div class="isw-ent-cab"><div><h2>' + esc(e.nombre) + ' · ' + esc(isbPeriodoTx(e.periodo)) + '</h2>' +
    '<p class="sub" style="margin:4px 0 0">' + esc(e.abajo_nombre || '') + (e.ruc ? ' · RUC ' + esc(e.ruc) : '') + ' · para ' + esc(e.arriba_nombre || 'la principal') + '</p>' +
    '<p style="margin:8px 0 0">' + iswEst(e.estado) + (e.tarde ? ' ' + iswPill('Fuera de plazo', 'ojo') : '') + (e.solo ? ' ' + iswPill('Se presentó sola al cierre', 'gris') : '') +
    (e.dias ? ' ' + iswPill('Estancia corta: ' + e.dias + (e.dias === 1 ? ' día' : ' días'), 'azul') : '') +
    ' <span class="isw-sub" style="display:inline">' + (e.vencido && (e.estado === 'abierta' || e.estado === 'observada') ? 'Venció el ' : 'Cierra el ') + esc(isbFecha(e.cierre)) + (e.corte ? ' · trae lo hecho del ' + esc(isbFecha(e.corte[0]).slice(0, 5)) + ' al ' + esc(isbFecha(e.corte[1]).slice(0, 5)) : '') + '</span></p></div>' +
    '<div><span class="isw-big">' + esc(isbPct(cu.total)) + '</span><span class="isw-sub">' + ((cu.faltan || 0) ? cu.faltan + (cu.faltan === 1 ? ' pedido por completar' : ' pedidos por completar') : 'todo completo') + '</span></div>' +
    '<div class="isw-ent-acc">' + (e.puede ? '<button type="button" class="bt" id="isw-presentar">' + (e.estado === 'observada' ? 'Presentar lo corregido' : 'Presentar') + '</button>' : '') +
    (e.revisa ? '<button type="button" class="bt" id="isw-aprobar">Todo conforme (aprobar)</button>' : '') +
    (e.ve && A.length ? '<button type="button" class="bt sec" id="isw-zip">Descargar (ZIP)</button>' : '') +
    (e.ve && A.some(function(a){ return /^image\//.test(a.tipo || '') || /\.(jpe?g|png)$/i.test(a.nombre || ''); }) ? '<button type="button" class="bt sec" id="isw-panel">Panel fotográfico (PDF)</button>' : '') +
    (e.cada === 'mes' ? '<button type="button" class="bt sec" id="isw-anio">El año</button>' : '') + '</div></div>';
  if(e.sello) h += '<div class="isw-cuerpo" style="padding-top:0"><span class="isw-sello">🔒 Aprobado y sellado' + (e.revisado_nombre ? ' por ' + esc(e.revisado_nombre) : '') + ' el ' + esc(iswHora(e.revisado)) + ' · huella ' + esc(String(e.sello).slice(0, 16)) + '…</span></div>';
  if(e.presentado && !e.sello) h += '<div class="isw-cuerpo" style="padding-top:0"><span class="isw-sub">Presentada por ' + esc(e.presentado_nombre || '') + ' el ' + esc(iswHora(e.presentado)) + '</span></div>';
  if(e.puede && e.cada === 'mes') h += '<div class="isw-cuerpo" style="padding-top:0"><div class="isw-fila" style="align-items:center;margin:0"><span>¿Estuvieron menos de un mes en la obra?</span>' +
    '<input id="isw-dias" type="number" min="1" max="30" inputmode="numeric" value="' + (e.dias || '') + '" placeholder="días" style="width:90px" aria-label="Días en la obra este mes">' +
    '<button type="button" class="bt sec chico" id="isw-dias-g">Guardar los días</button>' + (e.dias ? '<button type="button" class="bt sec chico" id="isw-dias-x">Fue el mes entero</button>' : '') +
    '</div><p class="isw-ayuda">En una estancia corta se pide lo que la principal marcó para eso, con los mínimos en proporción a sus días.</p></div>';
  h += '<div class="isw-cuerpo" style="padding-top:0">' + iswPasoHtml(e) + '<span class="msg" id="isw-emsg" role="status"></span></div></div>';
  if(e.cambios && e.lado === 'abajo') h += '<div class="aviso isw-camb" style="margin:0 0 14px"><b>' + esc(e.arriba_nombre || 'La principal') + ' actualizó este informe el ' + esc(isbFecha(e.cambios.f).slice(0, 5)) + '.</b> Lo que ya subiste sigue aquí.' + iswCambiosHtml(e.cambios) + '</div>';
  h += iswColaHtml(e) + iswFaltanHtml(e);
  if(e.revisa){ var _cs = ((e.estructura || {}).carpetas || []).filter(function(cp){ return !(e.dias && carp[cp.k] == null); }), _rv = _cs.filter(function(cp){ return ((e.carpetas || {})[cp.k] || {}).e; }).length;
    h += '<div class="aviso" style="margin:0 0 14px"><b>Revisaste ' + _rv + ' de ' + _cs.length + ' carpetas.</b> Marca cada una «Conforme» u «Observar». Si todo está bien, usa «Todo conforme (aprobar)»: queda sellado.' + ((e.cuenta || {}).sin ? '<br>Declara <b>' + e.cuenta.sin + '</b> como «No hubo este periodo»: mira su motivo en la carpeta.' : '') + '</div>'; }
  if(e.ve && ((e.estructura || {}).carpetas || []).length > 2) h += '<div class="isw-todas"><b>Las carpetas</b><button type="button" class="bt sec chico" id="isw-abre-todo" data-v="1">Abrir todas</button></div>';
  if(!e.ve){
    h += '<div class="tarj"><div class="tarj-cuerpo isw-cuerpo"><p>Esta entrega es <b>«Me lo presentan»</b>: verás lo que subieron cuando la presenten. Mientras, su avance por carpeta:</p><ul class="isw-auto">' +
      ((e.estructura || {}).carpetas || []).map(function(cp){ return '<li><b>' + esc(cp.n) + '</b> · ' + iswBarra(carp[cp.k]) + '</li>'; }).join('') + '</ul></div></div>';
  } else {
    ((e.estructura || {}).carpetas || []).forEach(function(cp){
      var r = (e.carpetas || {})[cp.k] || {};
      if(e.dias && carp[cp.k] == null){ h += '<div class="tarj" data-carp="' + esc(cp.k) + '"><div class="tarj-cab"><div><h2 style="color:var(--gris)">📁 ' + esc(cp.n) + '</h2></div>' + iswPill('No va en una estancia corta', 'gris') + '</div></div>'; return; }
      var ab = iswCarpAbierta(e, cp, carp[cp.k], r);
      h += '<div class="tarj" data-carp="' + esc(cp.k) + '"><div class="tarj-cab"><button type="button" class="isw-plega" data-plega="' + esc(cp.k) + '" aria-expanded="' + (ab ? 'true' : 'false') + '"><span class="isw-fl" aria-hidden="true">▸</span><span>📁 ' + esc(cp.n) + '</span></button><div class="isw-nuevos" style="align-items:center">' + iswBarra(carp[cp.k]) +
        (r.e === 'conforme' ? iswPill('Conforme', 'ok') : (r.e === 'observado' ? iswPill('Observado', 'mal') : '')) +
        (e.revisa ? '<button type="button" class="bt sec chico" data-rev="conforme" data-k="' + esc(cp.k) + '">Conforme</button><button type="button" class="bt sec chico" data-rev="observado" data-k="' + esc(cp.k) + '">Observar…</button>' : '') + '</div></div>' +
        (r.e === 'observado' ? '<div class="isw-cuerpo" style="padding-bottom:0"><div class="isw-obs"><b>Observado' + (r.n ? ' por ' + esc(r.n) : '') + ':</b> ' + esc(r.nota || '') + '</div></div>' : '') + '<div class="isw-dentro"' + (ab ? '' : ' hidden') + '>';
      (cp.items || []).forEach(function(it){ h += iswItemVer(e, cp, it, items[it.k] || {}, A.filter(function(a){ return a.i === it.k; }), r.e === 'conforme' && e.estado === 'observada'); });
      h += '</div></div>';
    });
    var mes = cu.mes;
    if(mes && (mes.items || []).length){
      h += '<div class="tarj"><div class="tarj-cab"><div><h2>Lo que pidió la principal este mes</h2><p class="sub">Los reportes semanales y los pedidos con fecha del mes: cuentan como una carpeta más.</p></div>' + iswBarra(carp._mes) + '</div><div class="isw-cuerpo"><ul class="isw-auto">' +
        mes.items.map(function(x){ return '<li><b>' + esc(x.n) + '</b> · ' + x.n_ok + ' de ' + x.de + (x.tipo === 'semana' ? ' semanas presentadas' : ' presentados') + ' · ' + esc(isbPct(x.pct)) +
          ((x.l || []).length ? '<ul class="isw-auto" style="margin-left:14px">' + x.l.map(function(u){ return '<li>' + esc(u.n) + ' <small>hasta el ' + esc(isbFecha(u.limite)) + '</small> ' + iswEst(u.e) + '</li>'; }).join('') + '</ul>' : '') + '</li>'; }).join('') +
        (mes.hht ? '<li>Horas hombre de las semanas del mes: <b>' + esc(isbNum(mes.hht)) + '</b></li>' : '') + '</ul></div></div>';
    }
    if((e.historial || []).length){
      var QUE = { presenta:'Presentó', corrige:'Presentó lo corregido', presenta_sola:'Se presentó sola al cierre', conforme:'Conforme', observado:'Observó', todas_conforme:'Aprobó todo', todas_observado:'Observó todo', estancia:'Estancia corta' };
      h += '<div class="tarj"><div class="tarj-cab"><h2>Historial</h2></div><div class="isw-cuerpo"><ul class="isw-hist">' + e.historial.slice().reverse().map(function(x){
        var cpn = x.c ? (((e.estructura || {}).carpetas || []).filter(function(cp){ return cp.k === x.c; })[0] || {}).n : '';
        return '<li><b>' + esc(QUE[x.que] || x.que) + '</b>' + (x.que === 'estancia' ? ' · ' + (x.dias ? x.dias + ' días' : 'el mes entero') : '') + (cpn ? ' · ' + esc(cpn) : '') + (x.pct != null ? ' · ' + esc(isbPct(x.pct)) : '') + ' <span class="isw-sub" style="display:inline">' + esc(x.n || '') + ' · ' + esc(iswHora(x.t)) + '</span>' + (x.nota ? '<div class="isw-ayuda">' + esc(x.nota) + '</div>' : '') + '</li>';
      }).join('') + '</ul></div></div>';
    }
  }
  c.innerHTML = h;
  iswAtarVolver(c);
  iswCarpAtar(c, e);
  iswEntAtar(c, e);
}
function iswEsImg(a){ return /^image\//.test(a.tipo || '') || /\.(jpe?g|png|webp|gif)$/i.test(a.nombre || ''); }
function iswNuevoP(e, it){ var x = e.lado === 'abajo' && e.cambios; return !x ? '' : ((x.mas || []).some(function(o){ return o.k === it.k; }) ? iswPill('Nuevo', 'azul') : ((x.cam || []).some(function(o){ return o.k === it.k; }) ? iswPill('Cambió', 'ojo') : '')); }
function iswItemVer(e, cp, it, x, A, bloqueada){
  var abre = e.puede && !bloqueada, auto = (e.auto || {})[it.k], txt = isbItemTx(it);
  if(x.no_va) return '<div class="isw-item" data-item="' + esc(it.k) + '"><div class="isw-item-cab"><b style="color:var(--gris)">' + esc(it.n) + '</b><span class="isw-n">' + iswPill('No va en una estancia corta', 'gris') + '</span></div></div>';
  var h = '<div class="isw-item" data-item="' + esc(it.k) + '"><div class="isw-item-cab"><b>' + esc(it.n) + '</b>' + iswNuevoP(e, it) + '<span class="isw-sub"style="display:inline">' + esc(txt) + '</span>' +
    '<span class="isw-n">' + (it.tipo === 'dato' ? '' : (x.n || 0) + (x.req ? ' de ' + x.req : '')) + ' ' + iswBarra(x.pct) + '</span></div>' + (it.ayuda ? '<p class="isw-ayuda">' + esc(it.ayuda) + '</p>' : '') + (iswPapel(e, it) ? '<p class="isw-ayuda">📄 <b>En esta obra va en papel:</b> ' + (abre ? 'súbelo escaneado.' : 'se sube escaneado.') + '</p>' : '');
  if(it.tipo === 'app' && it.fuente === 'programa'){
    var LP = (auto && auto.l) || [];
    h += '<p class="isw-ayuda">Programado: <b>' + ((auto && auto.de) || 0) + '</b> · cumplido: <b>' + (x.n || 0) + '</b>. Se cumple si lo registran en OBRASST con el mismo nombre, si lo marcan como hecho en su programa o si suben su evidencia.</p>';
    if(!LP.length) h += '<p class="isw-ayuda">No tiene nada programado en este periodo (o todavía no carga su programa anual en OBRASST).</p>';
    else h += '<ul class="isw-auto">' + LP.map(function(r){
      var ev = A.filter(function(a){ return a.ref === r.id; }), hecho = r.e || ev.length > 0;
      return '<li data-act="' + esc(r.id) + '">' + iswPill(hecho ? 'Cumplida' : 'Pendiente', hecho ? 'ok' : 'ojo') + ' <b>' + esc(r.t) + '</b> <small>' + esc(r.g || '') +
        (r.mano ? ' · marcada como hecha' : (r.e ? ' · registrada en OBRASST' : '')) + '</small>' +
        ev.map(function(a){ return ' <a ' + isbHref(a.u) + '>' + esc(a.nombre) + '</a>' + (abre ? ' <button type="button" class="bt sec isw-mini" data-qu-ev="' + esc(a.id) + '" aria-label="Quitar">×</button>' : ''); }).join('') +
        (abre && !r.e ? ' <label class="bt sec isw-mini" style="cursor:pointer">' + (ev.length ? 'Otra evidencia' : 'Subir su evidencia') + '<input type="file" data-sube="' + esc(it.k) + '" data-ref="' + esc(r.id) + '" accept="image/*,.pdf" hidden></label>' : '') + '</li>';
    }).join('') + '</ul>';
    A = A.filter(function(a){ return !a.ref; });
    if(!A.length) return h + '</div>';
  } else if(it.tipo === 'app' && it.fuente === 'objetivos'){
    var LO = (auto && auto.l) || [];
    h += LO.length ? '<ul class="isw-auto">' + LO.map(function(o){ return '<li><b>' + esc(o.t) + '</b>' + (o.meta ? ' <small>· meta: ' + esc(o.meta) + '</small>' : '') +
        (o.av != null ? ' · avance <b>' + o.av + ' %</b>' : ' <small>· sin avance (escrito a mano)</small>') + '</li>'; }).join('') + '</ul>'
      : '<p class="isw-ayuda">Todavía no tiene sus objetivos y metas del año en OBRASST: los arma en «Objetivos y metas», o sube su documento.</p>';
  } else if(it.tipo === 'app'){
    var L = (auto && auto.l) || [];
    h += '<p class="isw-ayuda">Ya entró solo desde OBRASST: <b>' + ((auto && auto.n) || 0) + '</b>' + (auto && auto.de != null ? ' de ' + auto.de + ' equipos' : '') + (abre && it.papel !== false && !iswPapel(e, it) ? '. ¿Llevas algo en papel? Súbelo escaneado (PDF o foto) y cuenta igual.' : '') + '</p>';
    if(auto && auto.sf) h += '<p class="isw-ayuda">⏳ ' + (auto.sf === 1 ? 'Hay 1 que no cuenta: le falta una firma o corregirlo.' : 'Hay ' + auto.sf + ' que no cuentan: les falta una firma o corregirlos.') + (e.lado === 'abajo' ? ' Están en «Check list diarios».' : '') + '</p>';
    if(L.length) h += '<ul class="isw-auto">' + L.slice(0, 8).map(function(r){ return '<li>' + esc(isbFecha(r.f)) + ' · ' + esc(r.t || '') + (r.g != null ? ' <small>· ' + r.g + (r.g === 1 ? ' persona' : ' personas') + '</small>' : '') +
      (r.p ? ' <small>· en papel</small>' : '') + (r.u ? ' <a href="' + esc(r.u) + '" target="_blank" rel="noopener">ver</a>' : '') + '</li>'; }).join('') + (L.length > 8 ? '<li><small>y ' + (L.length - 8) + ' más</small></li>' : '') + '</ul>';
  }
  if(it.tipo === 'dato'){
    var d = (e.datos || {})[it.k], v = x.v || null, app = v && v.o === 'app';
    h += '<div class="isw-dato">' + (v && v.v != null && v.v !== '' ? '<b style="font-size:16px">' + esc(it.dato === 'texto' ? v.v : isbNum(v.v)) + '</b>' + (it.dato === 'hht' ? ' h' : '') +
      ' <span class="isw-sub" style="display:inline">' + (app ? 'de lo que llevan en OBRASST' + (v.dias ? ' (' + v.dias + (v.dias === 1 ? ' día)' : ' días)') : '') + (it.dato === 'trab' && v.obra != null && v.lista && +v.lista !== +v.obra ? ' · en tu lista hay ' + v.lista : '') + (it.dato === 'acc' && v.inc != null ? ' · ' + v.inc + ' incidentes' : '') : (d && d.o === 'tareo' ? 'del tareo' : 'escrito')) + '</span>' : '<span class="isw-sub" style="display:inline">Sin dato</span>');
    /* 30/12/2026 · lo que sale del día a día no se escribe aquí: se corrige el día, y cambia en todos lados */
    if(abre && app && it.dato !== 'acc') h += ' <span class="isw-sub" style="display:inline">· ¿no cuadra? Corrige el día en «Horas hombre».</span>';
    else if(abre) h += ' <input data-dato="' + esc(it.k) + '" ' + (it.dato === 'texto' ? 'maxlength="200"' : 'inputmode="decimal"') + ' placeholder="' + (it.dato === 'texto' ? 'Escribe' : 'El número') + '" value="' + esc(d ? d.v : '') + '" aria-label="' + esc(it.n) + '">' +
      '<button type="button" class="bt sec chico" data-dato-g="' + esc(it.k) + '">Guardar</button>';
    h += '</div>';
  }
  if(it.tipo !== 'dato') h += iswArchHtml(e, it, A, abre);   /* 10/11/2026 · PANEL-SUB */
  if(abre && it.tipo !== 'dato' && (it.tipo !== 'app' || it.papel !== false)) h += '<div data-dedoc="' + esc(it.k) + '"></div>';
  return h + '</div>';
}
/* las observaciones de siempre, a un toque: se suman al texto y se puede escribir más */
var ISW_OBS = ['Falta la firma', 'No se lee: vuelve a escanearlo', 'Es de otro mes', 'Falta la fecha', 'No es lo que se pide', 'Está incompleto', 'Las fotos no tienen descripción', 'Es de otra obra'];
function iswObservar(e, k, fn){
  var cp = ((e.estructura || {}).carpetas || []).filter(function(x){ return x.k === k; })[0] || { items:[] };
  abrirHoja('Observar «' + (cp.n || '') + '»', 'Le llega a ' + (e.abajo_nombre || 'la subcontrata') + ' al celular. Lo demás queda como está.',
    '<b>¿Qué documento?</b><div class="isw-chips" id="isw-ob-i">' + (cp.items || []).map(function(it){ return '<button type="button" aria-pressed="false">' + esc(it.n) + '</button>'; }).join('') + '</div><b>¿Qué pasa?</b><div class="isw-chips" id="isw-ob-m">' + ISW_OBS.map(function(t){ return '<button type="button" aria-pressed="false">' + esc(t) + '</button>'; }).join('') + '</div>' +
    '<div class="campo"><label for="isw-ob-t">La observación</label><textarea id="isw-ob-t" rows="4" maxlength="400" placeholder="Toca arriba o escribe aquí"></textarea></div><span class="msg" id="isw-ob-x" role="status"></span>', '<button type="button" class="bt mal" id="isw-ob-si">Observar</button>');
  var arma = function(){ var g = function(id){ return Array.prototype.filter.call(document.querySelectorAll('#' + id + ' [aria-pressed="true"]'), Boolean).map(function(b){ return b.textContent; }); }, I = g('isw-ob-i'), M = g('isw-ob-m'); return (I.length ? I.join(', ') + ': ' : '') + M.map(function(t, i){ return i ? t.charAt(0).toLowerCase() + t.slice(1) : t; }).join('; ') + (M.length ? '.' : ''); }, ult = '';
  Array.prototype.forEach.call(document.querySelectorAll('.isw-chips button'), function(b){ b.onclick = function(){ b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); var t = $('isw-ob-t'), extra = t.value.indexOf(ult) === 0 ? t.value.slice(ult.length) : (ult ? t.value : ' ' + t.value); ult = arma().trim(); t.value = (ult + (extra.trim() ? ' ' + extra.trim() : '')).trim().slice(0, 400); }; });
  $('isw-ob-si').onclick = function(){ var v = $('isw-ob-t').value.trim(); if(v.length < 5){ iswMsg('isw-ob-x', 'Escribe qué falta (unas palabras).', true); return; } cerrarHoja(); fn(v); };
}
function iswColaHtml(e){
  if(e.lado !== 'arriba') return ''; var Q = ISW.cola || [], i = Q.map(function(x){ return x.entrega; }).indexOf(e.id), hecho = e.estado === 'aprobada' || (e.estado === 'observada' && !((e.estructura || {}).carpetas || []).some(function(cp){ return !(e.dias && ((e.cuenta || {}).carpetas || {})[cp.k] == null) && !((e.carpetas || {})[cp.k] || {}).e; }));
  var sg = Q.filter(function(x, k){ return k !== i && !x.listo; }); if(i > -1 && hecho) Q[i].listo = true;
  var s = sg.filter(function(x){ return Q.indexOf(x) > i; })[0] || sg[0]; if(!s) return hecho && i > -1 ? '<div class="aviso ok" style="margin:0 0 14px">✓ <b>No te queda ninguno por revisar.</b></div>' : '';
  return '<div class="isw-cola"><span>' + (hecho ? '✓ <b>Listo.</b> ' : '') + 'Te ' + (sg.length === 1 ? 'queda 1' : 'quedan ' + sg.length) + ' por revisar' + (hecho ? '' : ' después de este') + '</span><button type="button" class="bt ' + (hecho ? '' : 'sec ') + 'chico" id="isw-sig" data-e="' + esc(s.entrega) + '">Siguiente: ' + esc(s.nombre) + ' ›</button></div>';
}
/* 25/12/2026 · Marcelo: «para no tener doble data». Lo que ya está en Documentos › Informe mensual de ese mes se ofrece en su pedido: no se sube dos veces */
function iswDeDocs(c, e, rehacer, err){
  if(!e.puede || !/^\d{4}-\d{2}$/.test(e.periodo || '') || !c.querySelector('[data-dedoc]')) return;
  var id = (YO.obra || {}).id, D = ISW.dedoc && ISW.dedoc.k === e.id ? ISW.dedoc : null, norma = function(t){ return iswNorm(t).replace(/\.[a-z0-9]{2,5}$/, '').replace(/[^a-z0-9]+/g, ' ').trim(); };
  function pinta(){
    if(!document.body.contains(c)) return;
    var ya = {}; (e.archivos || []).forEach(function(a){ if(a.o) ya[norma(a.o)] = 1; });
    Array.prototype.forEach.call(c.querySelectorAll('[data-dedoc]'), function(q){
      var k = q.getAttribute('data-dedoc'), L = (D.m[k] || []).filter(function(f){ return !ya[norma(f.nombre)]; }), it = iswItemDe(e, k) || {};
      if(it.tipo === 'fotos') L = L.filter(function(f){ return /\.(jpe?g|png|webp)(\?|$)/i.test(f.url); }); else if(it.tipo === 'archivos') L = L.filter(function(f){ return isbFormatoOk(it.formatos, f.arch); });
      if(!L.length){ q.innerHTML = ''; return; }
      q.innerHTML = '<div class="isw-fila" style="margin:8px 0 0;align-items:center"><button type="button" class="bt chico">📂 Usar ' + (L.length === 1 ? 'el que ya está' : 'los ' + L.length + ' que ya están') + ' en Documentos</button><span class="isw-sub" style="display:inline">' + esc(L.slice(0, 3).map(function(f){ return f.nombre; }).join(' · ')) + (L.length > 3 ? ' y ' + (L.length - 3) + ' más' : '') + '</span></div>';
      var b = q.querySelector('button'); b.onclick = function(){
        var n = 0, ult = null; b.disabled = true;
        L.reduce(function(cad, f){ return cad.then(function(){ b.textContent = 'Trayendo ' + (n + 1) + ' de ' + L.length + '…';
          return fetch(f.url, { credentials:'omit' }).then(function(x){ return x.ok ? x.blob() : Promise.reject(); }).then(function(bl){ return iswSubirUno(e, k, new File([bl], f.arch, { type:bl.type || '', lastModified:Date.parse(f.creado) || Date.now() }), '', null); }).then(function(j){ n++; ult = j; }); }); }, Promise.resolve())
          .then(function(){ rehacer(ult); toast(n === 1 ? 'Listo: 1 archivo de Documentos' : 'Listo: ' + n + ' archivos de Documentos'); }, function(x){ if(ult) rehacer(ult); else b.disabled = false; err(x && x.j, x && !x.j ? x : null); });
      };
    });
  }
  if(D && D.m){ pinta(); return; }
  if(D) return;
  D = ISW.dedoc = { k:e.id, m:null };
  Promise.all([cargarInforme(), sbGet('sst_doc?empresa=eq.' + encodeURIComponent(id) + '&hoja=like.' + encodeURIComponent('inf8:' + e.periodo + ':*') + '&select=id,hoja,nombre,url,creado&order=creado.asc&limit=500')]).then(function(z){
    var C = (e.estructura || {}).carpetas || [], nom = (typeof INFMC !== 'undefined' && INFMC.obra === id && INFMC.M && INFMC.M.nombres) || {}; D.m = {};
    (z[1] || []).forEach(function(f){ if(!/^https?:/i.test(f.url || '')) return; var p = String(f.hoja).split(':'), q = mciLugar(C, p[2], p[3] || '', nom); if(!q[1]) return;
      var x = (String(f.url).split(/[?#]/)[0].match(/\.([a-z0-9]{2,5})$/i) || [])[1] || ''; f.arch = String(f.nombre || 'documento'); if(x && !new RegExp('\\.' + x + '$', 'i').test(f.arch)) f.arch += '.' + x; (D.m[q[1]] = D.m[q[1]] || []).push(f); });
    pinta();
  }, function(){ ISW.dedoc = null; });
}
function iswEntAtar(c, e){
  var sg = $('isw-sig'); if(sg) sg.onclick = function(){ ISW.p = { entrega:sg.getAttribute('data-e') }; iswRender(); };
  function rehacer(j){ if(j && j.ok && j.entrega){ ISW.ent = j.entrega; var y = window.scrollY; iswPintarEnt(c, j.entrega); try{ window.scrollTo(0, y); }catch(_e){} return true; } return false; }
  function err(j, x){ iswMsg('isw-emsg', iswMotivo(j, x), true); toast(iswMotivo(j, x)); }
  iswDeDocs(c, e, rehacer, err);
  Array.prototype.forEach.call(c.querySelectorAll('[data-sube]'), function(inp){ inp.onchange = function(){
    var k = inp.getAttribute('data-sube'), ref = inp.getAttribute('data-ref') || null, fs = Array.prototype.slice.call(inp.files || []); if(!fs.length) return;
    var it = iswItemDe(e, k); if(!it) return;
    if(it.tipo === 'archivos'){ var malos = fs.filter(function(f){ return !isbFormatoOk(it.formatos, f.name); }); if(malos.length){ var t = '«' + malos[0].name + '» no es del formato que piden (' + (it.formatos || []).join(', ') + ').'; iswMsg('isw-emsg', t, true); toast(t); inp.value = ''; return; } }
    /* 10/11/2026 · las fotos con descripción quedan «por subir», cada una con su casilla (PANEL-SUB) */
    if(it.tipo === 'fotos' && it.desc && !ref){ iswPendPoner(c, e, k, fs); inp.value = ''; return; }
    var hechos = 0, ultimo = null;
    iswMsg('isw-emsg', 'Subiendo ' + fs.length + (fs.length === 1 ? ' archivo…' : ' archivos…'));
    fs.reduce(function(cad, f){ return cad.then(function(){
      return iswSubirUno(e, k, f, '', ref).then(function(j){ hechos++; ultimo = j; iswMsg('isw-emsg', 'Subido ' + hechos + ' de ' + fs.length + '…'); });
    }); }, Promise.resolve()).then(function(){ if(ultimo) rehacer(ultimo); toast(hechos === 1 ? 'Subido: ' + (ultimo.nombre || '') : 'Subidos: ' + hechos); },
      function(x){ if(ultimo) rehacer(ultimo); err(x && x.j, x && !x.j ? x : null); });
  }; });
  Array.prototype.forEach.call(c.querySelectorAll('.isw-a[data-a]'), function(d){
    var id = d.getAttribute('data-a');
    function cambiar(p){ p.entrega = e.id; p.id = id; return sbRpc('sst_inf_archivo_cambiar', { p:p }).then(function(j){ if(!rehacer(j)) err(j); }, function(x){ err(null, x); }); }
    Array.prototype.forEach.call(d.querySelectorAll('[data-mv]'), function(b){ b.onclick = function(){ cambiar({ mover:+b.getAttribute('data-mv') }); }; });
    var de = d.querySelector('[data-de]'); if(de) de.onclick = function(){
      var a = (e.archivos || []).filter(function(x){ return x.id === id; })[0] || {};
      preguntar('La descripción', 'Dónde es y qué se ve.', { etiqueta:'Descripción', maximo:200, valor:a.d || '' }).then(function(v){ if(v !== null) cambiar({ descripcion:v }); });
    };
    var qu = d.querySelector('[data-qu]'); if(qu) qu.onclick = function(){ confirmar('¿Quitas este archivo?', 'Los que siguen se vuelven a numerar.', { si:'Quitar', mal:true }).then(function(s){ if(s) cambiar({ quitar:true }); }); };
  });
  Array.prototype.forEach.call(c.querySelectorAll('[data-qu-ev]'), function(b){ b.onclick = function(){
    confirmar('¿Quitas esta evidencia?', 'La actividad vuelve a quedar pendiente si no tiene otra.', { si:'Quitar', mal:true }).then(function(s){
      if(s) sbRpc('sst_inf_archivo_cambiar', { p:{ entrega:e.id, id:b.getAttribute('data-qu-ev'), quitar:true } }).then(function(j){ if(!rehacer(j)) err(j); }, function(x){ err(null, x); });
    });
  }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-sin]'), function(b){ b.onclick = function(){
    var it = iswItemDe(e, b.getAttribute('data-sin')) || {};
    preguntar('«' + it.n + '»: no hubo este periodo', 'Cuenta como completo y queda a tu nombre. La principal lo ve y lo puede observar.', { etiqueta:'Por qué no hubo', maximo:200, minimo:5, corto:ISB_MOTIVO.nota_sin, valor:it.fuente === 'incidentes' ? 'No hubo incidentes ni accidentes en el periodo.' : '' }, { si:'Declarar' }).then(function(v){
      if(v) sbRpc('sst_inf_sin', { p:{ entrega:e.id, item:it.k, nota:v } }).then(function(j){ if(!rehacer(j)) err(j); else toast('Declarado'); }, function(x){ err(null, x); }); });
  }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-sin-x]'), function(b){ b.onclick = function(){ sbRpc('sst_inf_sin', { p:{ entrega:e.id, item:b.getAttribute('data-sin-x'), quitar:true } }).then(function(j){ if(!rehacer(j)) err(j); }, function(x){ err(null, x); }); }; });
  /* 30/12/2026 · las fotos de esa sección, del panel fotográfico de la obra */
  Array.prototype.forEach.call(c.querySelectorAll('[data-pf-traer]'), function(b){ b.onclick = function(){
    var k = b.getAttribute('data-pf-traer'), s = ISB_PF[k], R = isbRango(e.periodo); if(!/^\d{4}-\d{2}-\d{2}$/.test(R.d0 || '')) R = { d0:MES + '-01', d1:hoyISO() };
    b.disabled = true; b.textContent = 'Buscando en tu panel…';
    cargarFotoRegP().then(function(){ return pfTraerMes(R.d0.slice(0, 7), true); }).then(function(P){
      var T = P.del.filter(function(x){ return x.d.fecha >= R.d0 && x.d.fecha <= R.d1 && pfSecDe(x.d, P.L) === s; }).slice(0, 30), j = null, n = 0;
      if(!T.length){ b.textContent = 'Tu panel no tiene fotos en esa sección'; return; }
      return T.reduce(function(cad, x){ return cad.then(function(){ return fetch(x.url).then(function(q){ return q.ok ? q.blob() : Promise.reject(); }).then(function(bl){ b.textContent = 'Trayendo ' + (n + 1) + ' de ' + T.length + '…'; return iswSubirUno(e, k, new File([bl], 'panel.jpg', { type:bl.type || 'image/jpeg', lastModified:Date.parse(x.d.fecha + 'T12:00:00') }), String(x.d.desc || pfSecc(s).n).slice(0, 200), null); }).then(function(z){ j = z; n++; }, function(er){ if(er && er.j) throw er; }); }); }, Promise.resolve()).then(function(){ if(!j) throw 0; rehacer(j); });
    }).catch(function(er){ b.disabled = false; b.textContent = '📸 Traer las de mi panel fotográfico'; err((er && er.j) || null, er); });
  }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-traer]'), function(b){ b.onclick = function(){ var k = b.getAttribute('data-traer'), a = (e.antes || {})[k] || {};
    confirmar('¿Usas lo de ' + isbPeriodoTx(a.periodo) + '?', 'Solo si el documento sigue vigente. La principal ve de qué periodo viene.', { si:'Usarlo' }).then(function(s){ if(s) sbRpc('sst_inf_traer', { p:{ entrega:e.id, item:k } }).then(function(j){ if(!rehacer(j)) err(j); else toast('Listo'); }, function(x){ err(null, x); }); }); }; });
  function estancia(d){ return sbRpc('sst_inf_estancia', { p:{ entrega:e.id, dias:d } }).then(function(j){ if(!rehacer(j)) err(j); else toast(d ? 'Estancia corta: ' + d + ' días' : 'El mes entero'); }, function(x){ err(null, x); }); }
  var dg = $('isw-dias-g'); if(dg) dg.onclick = function(){ var v = String(($('isw-dias') || {}).value || '').trim(); if(!v){ iswMsg('isw-emsg', ISB_MOTIVO.dias, true); return; } estancia(v); };
  var dx = $('isw-dias-x'); if(dx) dx.onclick = function(){ estancia(''); };
  Array.prototype.forEach.call(c.querySelectorAll('[data-dato-g]'), function(b){ b.onclick = function(){
    var k = b.getAttribute('data-dato-g'), inp = c.querySelector('[data-dato="' + k + '"]'), v = String(inp ? inp.value : '').trim().replace(',', '.');
    b.disabled = true;
    sbRpc('sst_inf_dato', { p:{ entrega:e.id, item:k, v:v, o:'mano' } }).then(function(j){ b.disabled = false; if(!rehacer(j)) err(j); else toast(v ? 'Guardado' : 'Borrado: vale lo de la app'); }, function(x){ b.disabled = false; err(null, x); });
  }; });
  var pr = $('isw-presentar'); if(pr) pr.onclick = function(){
    var cu = e.cuenta || {};
    confirmar(e.estado === 'observada' ? '¿Presentas lo corregido?' : '¿Presentas el informe?',
      'Va con ' + isbPct(cu.total) + ' de avance' + ((cu.faltan || 0) ? ' (faltan ' + cu.faltan + ')' : '') + '. Lo de la app queda como está hoy y ya no se cambia, salvo lo que te observen.', { si:'Presentar' }).then(function(s){
      if(!s) return;
      pr.disabled = true;
      sbRpc('sst_inf_presentar', { p:{ entrega:e.id } }).then(function(j){ if(!rehacer(j)){ pr.disabled = false; err(j); } else toast(j.entrega.tarde ? 'Presentado (fuera de plazo)' : 'Presentado'); }, function(x){ pr.disabled = false; err(null, x); });
    });
  };
  function revisar(p){ p.entrega = e.id; return sbRpc('sst_inf_revisar', { p:p }).then(function(j){ if(!rehacer(j)) err(j); else toast(j.entrega.estado === 'aprobada' ? 'Aprobado y sellado' : 'Anotado'); }, function(x){ err(null, x); }); }
  Array.prototype.forEach.call(c.querySelectorAll('[data-rev]'), function(b){ b.onclick = function(){
    var k = b.getAttribute('data-k');
    if(b.getAttribute('data-rev') === 'conforme') return revisar({ carpeta:k, e:'conforme' });
    iswObservar(e, k, function(v){ revisar({ carpeta:k, e:'observado', nota:v }); });
  }; });
  var ap = $('isw-aprobar'); if(ap) ap.onclick = function(){
    confirmar('¿Todo conforme?', 'Se aprueba y se sella: ya no se cambia. Si algo falta, mejor observa esa carpeta.', { si:'Aprobar' }).then(function(s){ if(s) revisar({ todas:true, e:'conforme' }); });
  };
  var z = $('isw-zip'); if(z) z.onclick = function(){ iswZipVarios([e.id], null, 'isw-emsg', e); };
  var pn = $('isw-panel'); if(pn) pn.onclick = function(){ iswPanelPedir(e); };
  iswPendAtar(c, e, rehacer, err);   /* 10/11/2026 · las fotos por subir y las descripciones (PANEL-SUB) */
  var an = $('isw-anio'); if(an) an.onclick = function(){ iswIr('anual', { inf:e.inf, enlace:e.enlace, anio:String(e.periodo).slice(0, 4) }); };
}
function iswItemDe(e, k){ var r = null; ((e.estructura || {}).carpetas || []).forEach(function(cp){ (cp.items || []).forEach(function(it){ if(it.k === k) r = it; }); }); return r; }

/* ══ 5 · LO QUE SE BAJA: el ZIP (las carpetas tal cual, con un índice) y el panel fotográfico en PDF ═══════════════ */
function iswBajarU8(url){ return isbUrl(url).then(function(x){ return fetch(x); }).then(function(r){ return r.ok ? r.arrayBuffer() : Promise.reject(r.status); }).then(function(b){ return new Uint8Array(b); }); }
function iswEntradas(e, raiz){
  var n = 0, E = [], idx = ['Carpeta;Pedido;Archivo;Descripción;Fecha'], cu = e.cuenta || {};
  var pre = raiz ? raiz + '/' : '';
  ((e.estructura || {}).carpetas || []).forEach(function(cp, ci){
    var dir = pre + isbDos(ci + 1) + ' ' + isbCarpetaN(cp.n);
    (cp.items || []).forEach(function(it){
      (e.archivos || []).filter(function(a){ return a.i === it.k; }).forEach(function(a){ n++; E.push({ dir:dir + ((cp.items || []).length > 1 ? '/' + isbCarpetaN(it.n) : ''), a:a }); idx.push([cp.n, it.n, a.nombre, a.d || '', a.f || ''].map(function(s){ return '"' + String(s).replace(/"/g, '""') + '"'; }).join(';')); });
      var au = (e.auto || {})[it.k];
      if(isbConPdf(it) && au && (au.l || []).some(function(r){ return /^i/.test(r.id || ''); })) E.push({ dir:dir + ((cp.items || []).length > 1 ? '/' + isbCarpetaN(it.n) : ''), dia:{ e:e, k:it.k }, txt:isbCarpetaN(it.n) });
      if(it.tipo === 'app' && au && (au.l || []).length) E.push({ dir:dir, txt:isbCarpetaN(it.n) + ' (de la app).csv',
        datos:'﻿Fecha;Qué;Personas;En papel\n' + au.l.map(function(r){ return [r.f || '', r.t || '', r.g != null ? r.g : '', r.p ? 'sí' : ''].map(function(s){ return '"' + String(s).replace(/"/g, '""') + '"'; }).join(';'); }).join('\n') });
    });
  });
  var res = 'Informe: ' + e.nombre + '\nEmpresa: ' + (e.abajo_nombre || '') + (e.ruc ? ' (RUC ' + e.ruc + ')' : '') + '\nPara: ' + (e.arriba_nombre || '') + '\nPeriodo: ' + isbPeriodoTx(e.periodo) +
    '\nEstado: ' + ((ISB_EST[e.estado] || [''])[0]) + (e.presentado ? ' · presentado el ' + iswHora(e.presentado) : '') + (e.sello ? '\nSello: ' + e.sello : '') + '\nAvance: ' + isbPct(cu.total) + '\n\n' +
    ((e.estructura || {}).carpetas || []).map(function(cp){ return cp.n + ': ' + isbPct((cu.carpetas || {})[cp.k]); }).join('\n') + '\n';
  E.push({ dir:pre.replace(/\/$/, ''), txt:'00 Resumen.txt', datos:res }, { dir:pre.replace(/\/$/, ''), txt:'00 Índice.csv', datos:'﻿' + idx.join('\n') });
  return E;
}
function iswZipVarios(ids, nombre, msg, una){
  if(ISW.zip) return; ISW.zip = true;
  iswMsg(msg, 'Juntando…');
  var ents = [], todas = [];
  (una ? Promise.resolve([una]) : ids.reduce(function(cad, id){ return cad.then(function(L){ return sbRpc('sst_inf_ver', { p:{ entrega:id } }).then(function(j){ if(j && j.ok && j.entrega.ve) L.push(j.entrega); return L; }, function(){ return L; }); }); }, Promise.resolve([])))
  .then(function(L){
    L.forEach(function(e){ iswEntradas(e, una ? '' : isbCarpetaN(e.abajo_nombre || 'Empresa')).forEach(function(x){ todas.push(x); }); });
    var tot = todas.filter(function(x){ return x.a; }).length, k = 0;
    return todas.reduce(function(cad, x){ return cad.then(function(){
      if(x.dia) return iswDiaEnts(x, ents, msg);
      if(!x.a){ ents.push({ nombre:(x.dir ? x.dir + '/' : '') + x.txt, datos:x.datos }); return; }
      return iswBajarU8(x.a.u).then(function(u8){ k++; iswMsg(msg, 'Bajando ' + k + ' de ' + tot + '…'); ents.push({ nombre:x.dir + '/' + x.a.nombre, datos:u8 }); },
        function(){ k++; ents.push({ nombre:x.dir + '/' + x.a.nombre + ' (no se pudo bajar).txt', datos:x.a.u }); });
    }); }, Promise.resolve());
  }).then(function(){
    var e = una || ISW.ent || {};
    bajarBlob(isbZip(ents), (nombre || isbCarpetaN((e.nombre || 'Informe') + ' - ' + (e.abajo_nombre || '') + ' - ' + isbPeriodoTx(e.periodo || ''))) + '.zip');
    iswMsg(msg, 'Listo: se bajó el ZIP.'); ISW.zip = false;
  }, function(x){ ISW.zip = false; iswMsg(msg, iswMotivo(null, x), true); });
}
/* >>> PANEL-SUB-WEB-INI (lo pone parches/panel-sub-1011.py) <<< */
/* 10/11/2026 · las fotos con su descripción. Marcelo: «dónde se puede agregar más fotos con sus descripciones (editadas por
   el usuario), y tener la opción de agregar y editar». En un pedido de fotos con descripción, las que se eligen quedan «por
   subir», cada una con su casilla para escribir dónde es y qué se ve, y se suben juntas; se pueden sumar otras o quitar
   alguna antes. Las ya subidas se describen todas de una vez («Escribir las descripciones que faltan» / «Editar las
   descripciones»), y una por una con ✎ como siempre. */
var ISW_DESC_PH = 'Dónde es y qué se ve. Ej.: charla de 5 minutos en el frente 2, antes del vaciado';
function iswPendDe(e){
  if(!ISW.pend || ISW.pend.e !== e.id){ iswPendSoltar(); ISW.pend = { e:e.id, m:{} }; ISW.edDesc = null; ISW.edVal = {}; }
  return ISW.pend;
}
function iswPendSoltar(k){
  if(!ISW.pend) return;
  Object.keys(ISW.pend.m).forEach(function(q){
    if(k != null && q !== k) return;
    (ISW.pend.m[q] || []).forEach(function(p){ try{ if(p.u) URL.revokeObjectURL(p.u); }catch(_u){} });
    delete ISW.pend.m[q];
  });
}
function iswPendHay(){ return !!(ISW.pend && Object.keys(ISW.pend.m).some(function(q){ return (ISW.pend.m[q] || []).length; })); }
/* lo escrito en las casillas, al estado (antes de volver a pintar) */
function iswPendLeer(c){
  Array.prototype.forEach.call(c.querySelectorAll('textarea[data-pd]'), function(t){
    var L = ISW.pend && ISW.pend.m[t.getAttribute('data-pk')], i = +t.getAttribute('data-pd'); if(L && L[i]) L[i].d = t.value;
  });
  Array.prototype.forEach.call(c.querySelectorAll('textarea[data-ed]'), function(t){ ISW.edVal = ISW.edVal || {}; ISW.edVal[t.getAttribute('data-ed')] = t.value; });
}
function iswRepintar(c, e, foco){
  var y = window.scrollY; iswPintarEnt(c, ISW.ent || e); try{ window.scrollTo(0, y); }catch(_e){}
  if(!foco) return;
  var L = c.querySelectorAll(foco), t = null;
  for(var i = 0; i < L.length; i++){ if(!L[i].value){ t = L[i]; break; } }
  t = t || L[0];
  if(t){ try{ t.scrollIntoView({ block:'center', behavior:'smooth' }); }catch(_s){} try{ t.focus({ preventScroll:true }); }catch(_f){} }
}
/* los archivos de un pedido: las fotos (o su casilla para describirlas), las por subir y los botones */
/* «No hubo»: para lo que este periodo no pasó (cero accidentes, ningún simulacro); no sale si ya hay algo */
function iswSinBt(e, it, A){ var x = ((e.cuenta || {}).items || {})[it.k] || {}; return (A.length || +x.n > 0 || !(+x.req > 0) || it.fuente === 'programa' || it.fuente === 'objetivos') ? '' : '<button type="button" class="bt sec chico" data-sin="' + esc(it.k) + '">No hubo este periodo</button>'; }
function iswArchHtml(e, it, A, abre){
  var h = '', P = abre && ISW.pend && ISW.pend.e === e.id ? (ISW.pend.m[it.k] || []) : [], ed = abre && it.desc && ISW.edDesc === it.k && A.length;
  if(A.length) h += '<div class="isw-arch">' + A.map(function(a, k){
    var img = iswEsImg(a);
    var vista = img ? '<a ' + isbHref(a.u) + '><img class="isw-img" ' + isbSrc(a.u) + ' alt="' + esc(a.d || a.nombre) + '" loading="lazy"></a>'
      : '<a class="isw-doc" ' + isbHref(a.u) + ' aria-label="Abrir ' + esc(a.nombre) + '">📄</a>';
    if(ed){
      var v = ISW.edVal && ISW.edVal[a.id] != null ? ISW.edVal[a.id] : (a.d || '');
      return '<div class="isw-a isw-a-ed" data-a="' + esc(a.id) + '">' + vista + '<div class="isw-a-tx"><b>' + esc(a.nombre) + '</b>' +
        '<textarea data-ed="' + esc(a.id) + '" maxlength="200" rows="3" aria-label="La descripción de ' + esc(a.nombre) + '" placeholder="' + esc(ISW_DESC_PH) + '">' + esc(v) + '</textarea></div></div>';
    }
    return '<div class="isw-a" data-a="' + esc(a.id) + '">' + vista +
      '<div class="isw-a-tx"><b>' + esc(a.nombre) + '</b>' + (a.d ? '<span class="isw-d">' + esc(a.d) + '</span>' : (abre && it.desc ? '<span style="color:var(--mal)">Falta su descripción</span>' : '')) + '</div>' +
      (abre ? '<div class="isw-a-acc"><button type="button" data-mv="-1" aria-label="Antes"' + (k ? '' : ' disabled') + '>◀</button><button type="button" data-mv="1" aria-label="Después"' + (k < A.length - 1 ? '' : ' disabled') + '>▶</button>' +
        '<button type="button" data-de aria-label="Descripción">✎</button><button type="button" data-qu aria-label="Quitar">×</button></div>' : '') + '</div>';
  }).join('') + '</div>';
  if(ed) return h + '<div class="isw-fila" style="margin:8px 0 0;align-items:center"><button type="button" class="bt sec chico" data-ed-no>Cancelar</button>' +
    '<button type="button" class="bt chico" data-ed-si>Guardar las descripciones</button><span class="msg" id="isw-ed-msg" role="status"></span></div>';
  if(P.length) return h + iswPendHtml(it, P);
  var sinh = ((e.datos || {})[it.k] || {}).sin === true && it.tipo !== 'dato' && ((((e.cuenta || {}).items || {})[it.k] || {}).sin);
  if(sinh) return h + '<div class="isw-sin"><b>No hubo este periodo.</b> ' + esc(e.datos[it.k].nota || '') + ' <small>· lo declara ' + esc(e.datos[it.k].n || '') + '</small>' + (abre ? ' <button type="button" class="bt sec chico" data-sin-x="' + esc(it.k) + '">Sí hubo: quitar esto</button>' : '') + '</div>';
  if(abre && (it.tipo !== 'app' || it.papel !== false || iswPapel(e, it))){
    var acc = it.tipo === 'fotos' ? 'image/*' : (it.tipo === 'archivos' ? isbAccept(it.formatos) : 'image/*,.pdf');
    var sin = it.desc ? A.filter(function(a){ return !String(a.d || '').trim(); }).length : 0;
    h += '<div class="isw-fila" style="margin:8px 0 0">' + (it.tipo === 'fotos' && ISB_PF[it.k] && !A.length ? '<button type="button" class="bt chico" data-pf-traer="' + esc(it.k) + '">📸 Traer las de mi panel fotográfico</button>' : '') + '<label class="bt sec chico" style="cursor:pointer">' +
      (it.tipo === 'fotos' ? (it.desc ? '+ Agregar fotos' : '+ Subir fotos') : (it.tipo === 'app' ? '+ Subir en papel (escaneado)' : '+ Subir archivo')) +
      '<input type="file" data-sube="' + esc(it.k) + '"' + (acc ? ' accept="' + esc(acc) + '"' : '') + ' multiple hidden></label>' +
      (it.desc && A.length ? '<button type="button" class="bt sec chico" data-ed-ir="' + esc(it.k) + '">' + (sin ? '✎ Escribir las descripciones que faltan (' + sin + ')' : '✎ Editar las descripciones') + '</button>' : '') +
      (it.plantilla ? '<a class="bt sec chico" href="' + esc(it.plantilla.url) + '" target="_blank" rel="noopener">Descargar el formato de la principal</a>' : '') +
      (!A.length && (e.antes || {})[it.k] ? '<button type="button" class="bt sec chico" data-traer="' + esc(it.k) + '">↺ Usar lo de ' + esc(isbPeriodoTx(e.antes[it.k].periodo)) + ' (' + e.antes[it.k].n + ')</button>' : '') + iswSinBt(e, it, A) + '</div>';
  } else if(abre && it.tipo === 'app' && iswSinBt(e, it, A)) h += '<div class="isw-fila" style="margin:8px 0 0">' + iswSinBt(e, it, A) + '</div>';
  else if(it.plantilla && e.lado === 'abajo') h += '<p class="isw-ayuda"><a href="' + esc(it.plantilla.url) + '" target="_blank" rel="noopener">Descargar el formato de la principal</a></p>';
  return h;
}
function iswPendHtml(it, P){
  var n = P.length, k = esc(it.k);
  return '<div class="isw-pend" data-pend="' + k + '"><b>' + n + (n === 1 ? ' foto por subir' : ' fotos por subir') + '</b>' +
    '<p class="isw-ayuda">Escribe en cada una dónde es y qué se ve: sale debajo de la foto en el panel fotográfico. La que no sepas ahora, la escribes después.</p>' +
    '<div class="isw-arch">' + P.map(function(p, i){
      return '<div class="isw-a isw-a-ed">' + (p.u ? '<img class="isw-img" src="' + esc(p.u) + '" alt="">' : '<span class="isw-doc">🖼️</span>') +
        '<div class="isw-a-tx"><b>' + esc(p.f.name || 'foto') + '</b><textarea data-pk="' + k + '" data-pd="' + i + '" maxlength="200" rows="3" aria-label="La descripción de ' + esc(p.f.name || 'la foto') + '" placeholder="' + esc(ISW_DESC_PH) + '">' + esc(p.d || '') + '</textarea></div>' +
        '<div class="isw-a-acc"><button type="button" data-pk="' + k + '" data-pq="' + i + '">Quitar</button></div></div>';
    }).join('') + '</div>' +
    '<div class="isw-fila" style="margin:10px 0 0;align-items:center"><label class="bt sec chico" style="cursor:pointer">+ Otras fotos<input type="file" data-sube="' + k + '" accept="image/*" multiple hidden></label>' +
    '<span style="flex:1"></span><button type="button" class="bt sec chico" data-pend-no="' + k + '">Cancelar</button>' +
    '<button type="button" class="bt chico" data-pend-si="' + k + '">' + (n === 1 ? 'Subir la foto' : 'Subir las ' + n + ' fotos') + '</button></div>' +
    '<span class="msg" data-pend-msg="' + k + '" role="status"></span></div>';
}
/* las elegidas, a «por subir» (hasta 40 a la vez) */
function iswPendPoner(c, e, k, fs){
  iswPendLeer(c);
  var P = iswPendDe(e), L = P.m[k] || (P.m[k] = []), malos = 0, mas = 0;
  fs.forEach(function(f){
    if(!/^image\//.test(f.type || '') && !/\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name || '')){ malos++; return; }
    if(L.length >= 40){ mas++; return; }
    var u = ''; try{ u = URL.createObjectURL(f); }catch(_u){}
    L.push({ f:f, u:u, d:'' });
  });
  if(!L.length) delete P.m[k];
  if(malos) toast(malos === 1 ? 'Un archivo no era una foto: no entra.' : malos + ' archivos no eran fotos: no entran.');
  else if(mas) toast('Hasta 40 fotos a la vez: sube estas y después las otras.');
  iswRepintar(c, e, '[data-pend="' + k + '"] textarea');
}
/* subir una (la foto, más chica) y anotarla en la entrega */
function iswSubirUno(e, k, f, desc, ref){
  var esImg = /^image\/(jpeg|png|webp)/.test(f.type || '');
  var listo = esImg ? achicarFoto(f, 1800, 0.82).then(function(b){ return new File([b], String(f.name || 'foto.jpg').replace(/\.[A-Za-z0-9]+$/, '') + '.jpg', { type:'image/jpeg' }); }, function(){ return f; }) : Promise.resolve(f);
  return listo.then(function(ff){ return isbSubePriv(e.enlace, ff, ff.name).then(function(url){
    var fe = f.lastModified ? new Date(f.lastModified) : null, fecha = fe ? fe.getFullYear() + '-' + isbDos(fe.getMonth() + 1) + '-' + isbDos(fe.getDate()) : null;
    return sbRpc('sst_inf_subir', { p:{ entrega:e.id, item:k, url:url, original:ff.name, descripcion:desc || null, fecha:fecha, peso:ff.size, tipo:ff.type, ref:ref || null } }).then(function(j){
      if(!j || !j.ok) throw { j:j };
      return j;
    });
  }); });
}
function iswPendSubir(c, e, k, rehacer, err){
  iswPendLeer(c);
  var L = (ISW.pend && ISW.pend.m[k]) || []; if(!L.length || ISW.pendSube) return;
  var caja = c.querySelector('[data-pend="' + k + '"]'), msg = caja ? caja.querySelector('[data-pend-msg]') : null;
  if(caja) Array.prototype.forEach.call(caja.querySelectorAll('button, input, textarea'), function(x){ x.disabled = true; });
  var tot = L.length, hechos = 0, ultimo = null;
  function dice(t){ if(msg){ msg.className = 'msg gris'; msg.textContent = t; } }
  ISW.pendSube = true; dice(tot === 1 ? 'Subiendo la foto…' : 'Subiendo 1 de ' + tot + '…');
  L.slice().reduce(function(cad, p){ return cad.then(function(){
    return iswSubirUno(e, k, p.f, String(p.d || '').replace(/\s+/g, ' ').trim().slice(0, 200), null).then(function(j){
      hechos++; ultimo = j;
      var i = L.indexOf(p); if(i >= 0){ try{ if(p.u) URL.revokeObjectURL(p.u); }catch(_u){} L.splice(i, 1); }
      if(hechos < tot) dice('Subiendo ' + (hechos + 1) + ' de ' + tot + '…');
    });
  }); }, Promise.resolve()).then(function(){
    ISW.pendSube = false; if(ISW.pend) delete ISW.pend.m[k];
    if(!ultimo || !rehacer(ultimo)) iswRepintar(c, e);
    toast(hechos === 1 ? 'Subida la foto' : 'Subidas las ' + hechos + ' fotos');
  }, function(x){
    ISW.pendSube = false; if(!L.length && ISW.pend) delete ISW.pend.m[k];
    if(!ultimo || !rehacer(ultimo)) iswRepintar(c, e);
    err(x && x.j, x && !x.j ? x : null);
  });
}
/* las descripciones de las ya subidas, todas de una vez: solo se guardan las que cambiaron */
function iswDescGuardar(c, e, b, rehacer, err){
  iswPendLeer(c);
  var A = e.archivos || [], cambios = [];
  Object.keys(ISW.edVal || {}).forEach(function(id){
    var a = A.filter(function(x){ return x.id === id; })[0]; if(!a) return;
    var v = String(ISW.edVal[id] || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if(v !== String(a.d || '').trim()) cambios.push({ id:id, v:v });
  });
  if(!cambios.length){ ISW.edDesc = null; ISW.edVal = {}; iswRepintar(c, e); toast('No cambiaste nada'); return; }
  var m = $('isw-ed-msg'); b.disabled = true; if(m){ m.className = 'msg gris'; m.textContent = 'Guardando…'; }
  var ultimo = null, hechos = 0;
  cambios.reduce(function(cad, x){ return cad.then(function(){
    return sbRpc('sst_inf_archivo_cambiar', { p:{ entrega:e.id, id:x.id, descripcion:x.v } }).then(function(j){ if(!j || !j.ok) throw { j:j }; ultimo = j; hechos++; });
  }); }, Promise.resolve()).then(function(){
    ISW.edDesc = null; ISW.edVal = {};
    if(!rehacer(ultimo)) iswRepintar(c, e);
    toast(hechos === 1 ? 'Guardada la descripción' : 'Guardadas ' + hechos + ' descripciones');
  }, function(x){
    b.disabled = false;
    if(ultimo) rehacer(ultimo);
    err(x && x.j, x && !x.j ? x : null);
  });
}
function iswPendAtar(c, e, rehacer, err){
  Array.prototype.forEach.call(c.querySelectorAll('[data-pq]'), function(b){ b.onclick = function(){
    iswPendLeer(c);
    var k = b.getAttribute('data-pk'), L = ISW.pend && ISW.pend.m[k], i = +b.getAttribute('data-pq'); if(!L || !L[i]) return;
    try{ if(L[i].u) URL.revokeObjectURL(L[i].u); }catch(_u){}
    L.splice(i, 1); if(!L.length) delete ISW.pend.m[k];
    iswRepintar(c, e);
  }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-pend-no]'), function(b){ b.onclick = function(){
    iswPendLeer(c);
    var k = b.getAttribute('data-pend-no'), L = (ISW.pend && ISW.pend.m[k]) || [];
    var fuera = function(){ iswPendSoltar(k); iswRepintar(c, e); };
    if(L.length > 1 || L.some(function(p){ return String(p.d || '').trim(); }))
      confirmar('¿Descartas estas fotos?', 'No se suben. Las que ya estaban subidas quedan como están.', { si:'Descartar', mal:true }).then(function(s){ if(s) fuera(); });
    else fuera();
  }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-pend-si]'), function(b){ b.onclick = function(){ iswPendSubir(c, e, b.getAttribute('data-pend-si'), rehacer, err); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-ed-ir]'), function(b){ b.onclick = function(){
    iswPendLeer(c); ISW.edDesc = b.getAttribute('data-ed-ir'); ISW.edVal = {}; iswRepintar(c, e, '[data-ed]');
  }; });
  var en = c.querySelector('[data-ed-no]'); if(en) en.onclick = function(){ ISW.edDesc = null; ISW.edVal = {}; iswRepintar(c, e); };
  var es = c.querySelector('[data-ed-si]'); if(es) es.onclick = function(){ iswDescGuardar(c, e, es, rehacer, err); };
}
/* el panel fotográfico en PDF: lo arma isbPanelArmar (lo mismo que la app); se ve primero y desde ahí se baja */
function iswPanelPdf(e){
  if(ISW.panel || !isbPanelLista(e).length) return;
  ISW.panel = true; iswMsg('isw-emsg', 'Armando el panel fotográfico…');
  cargarEvPDF().then(function(){
    var J = window.jspdf && window.jspdf.jsPDF; if(!J) throw 'sin_pdf';
    return isbPanelArmar(J, e, function(k, n){ iswMsg('isw-emsg', 'Bajando las fotos: ' + k + ' de ' + n + '…'); });
  }).then(function(doc){
    ISW.panel = false;
    bajarBlob(doc.output('blob'), isbPanelNombre(e));
    iswMsg('isw-emsg', 'Listo: el panel fotográfico.');
  }).catch(function(x){
    ISW.panel = false;
    iswMsg('isw-emsg', x === 'no_bajan' ? 'Las fotos no se pudieron bajar: revisa tu conexión e inténtalo otra vez.' : iswMotivo(null, x), true);
  });
}
/* antes de armarlo, si a la que lo presenta le faltan descripciones, se le dice */
function iswPanelPedir(e){
  var sin = e.puede ? isbPanelLista(e).filter(function(x){ return x.it.desc && !String(x.a.d || '').trim(); }).length : 0;
  if(!sin) return iswPanelPdf(e);
  confirmar(sin === 1 ? 'Una foto no tiene su descripción' : sin + ' fotos no tienen su descripción', 'Salen en el panel sin ella. Puedes escribirlas antes con «Escribir las descripciones que faltan» en su pedido.', { si:'Armar el panel igual' })
    .then(function(s){ if(s) iswPanelPdf(e); });
}
/* <<< PANEL-SUB-WEB-FIN >>> */

/* ══ 6 · EL AÑO: cada mes con su estado y su avance (la curva), lo de la app sumado y el ZIP del año ══════════════ */
function iswAnual(c){
  var P = ISW.p;
  iswPedir(c, 'sst_inf_anual', { p:{ inf:P.inf, enlace:P.enlace, anio:P.anio } }, function(j){
    var M = j.meses || [], por = {}; M.forEach(function(x){ por[x.periodo] = x; });
    var anio = j.anio, hoy = iswHoy().slice(0, 7);
    var meses = []; for(var m = 1; m <= 12; m++) meses.push(anio + '-' + isbDos(m));
    var pts = meses.map(function(p, k){ var x = por[p]; return x && x.cumple != null ? { k:k, v:+x.cumple } : null; }).filter(Boolean);
    var svg = '<svg class="isw-curva" viewBox="0 0 640 170" role="img" aria-label="El avance de cada mes"><g font-size="10" fill="currentColor" opacity=".55">' +
      [0, 50, 100].map(function(v){ var y = 140 - v * 1.2; return '<line x1="34" x2="630" y1="' + y + '" y2="' + y + '" stroke="currentColor" stroke-opacity=".2"/><text x="4" y="' + (y + 3) + '">' + v + ' %</text>'; }).join('') +
      meses.map(function(p, k){ return '<text x="' + (44 + k * 49) + '" y="160">' + ISB_MESES[k].slice(0, 3) + '</text>'; }).join('') + '</g>' +
      (pts.length ? '<polyline fill="none" stroke="var(--azul)" stroke-width="2.5" points="' + pts.map(function(q){ return (52 + q.k * 49) + ',' + (140 - q.v * 1.2); }).join(' ') + '"/>' +
        pts.map(function(q){ return '<circle cx="' + (52 + q.k * 49) + '" cy="' + (140 - q.v * 1.2) + '" r="4" fill="var(--azul)"/>'; }).join('') : '') + '</svg>';
    var nomK = {}; ((j.estructura || {}).carpetas || []).forEach(function(cp){ (cp.items || []).forEach(function(it){ nomK[it.k] = it.n; }); });
    var tot = Object.keys(j.totales || {}).filter(function(k){ return nomK[k]; });
    var h = iswVolverBt() + '<div class="tarj"><div class="tarj-cab"><div><h2>' + esc(j.nombre) + ' · ' + esc(anio) + '</h2><p class="sub">' + esc(j.empresa || '') + ' · el año, mes a mes</p></div>' +
      '<div class="isw-nuevos"><button type="button" class="bt sec chico" data-anio="-1">‹ ' + (+anio - 1) + '</button>' + (+anio < +hoy.slice(0, 4) ? '<button type="button" class="bt sec chico" data-anio="1">' + (+anio + 1) + ' ›</button>' : '') + '</div></div>' +
      '<div class="isw-cuerpo"><div class="isw-cifras">' + cifra('Promedio del año', isbPct(j.promedio), 'de lo presentado', '') + cifra('Meses presentados', String(M.filter(function(x){ return x.estado === 'presentada' || x.estado === 'aprobada'; }).length), 'de ' + M.length + ' abiertos', '') + '</div>' + svg +
      '<div class="tabla-caja"><table class="isw-t"><thead><tr><th>Mes</th><th>Estado</th><th>Avance</th><th>Presentado</th><th>Sello</th><th></th></tr></thead><tbody>' + meses.filter(function(p){ return p <= hoy || por[p]; }).map(function(p){
        var x = por[p];
        return '<tr><td>' + esc(isbPeriodoTx(p)) + '</td><td>' + (x ? iswEst(x.estado) + (x.tarde ? ' ' + iswPill('Fuera de plazo', 'ojo') : '') : iswEst('sin_abrir')) + '</td><td>' + (x && x.cumple != null ? iswBarra(x.cumple) : '—') + '</td>' +
          '<td>' + (x && x.presentado ? esc(iswHora(x.presentado)) : '—') + '</td><td>' + (x && x.sello ? '<span class="isw-sello">' + esc(x.sello) + '…</span>' : '') + '</td>' +
          '<td class="isw-acc">' + (x ? '<button type="button" class="bt sec chico" data-ent="' + esc(x.entrega) + '">Ver</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      (tot.length ? '<h3 style="margin:16px 0 6px;font-size:14px">En el año, de la app (lo presentado)</h3><ul class="isw-auto">' + tot.map(function(k){ return '<li>' + esc(nomK[k]) + ': <b>' + j.totales[k] + '</b></li>'; }).join('') + '</ul>' : '') +
      (M.some(function(x){ return x.estado === 'presentada' || x.estado === 'aprobada'; }) ? '<div class="isw-fila" style="margin-top:12px"><button type="button" class="bt sec" id="isw-zip-anio">Descargar el año (ZIP)</button><span class="msg" id="isw-amsg" role="status"></span></div>' : '') +
      '</div></div>';
    c.innerHTML = h;
    iswAtarVolver(c);
    Array.prototype.forEach.call(c.querySelectorAll('[data-anio]'), function(b){ b.onclick = function(){ P.anio = String(+anio + (+b.getAttribute('data-anio'))); iswRender(); }; });
    Array.prototype.forEach.call(c.querySelectorAll('[data-ent]'), function(b){ b.onclick = function(){ iswIr('entrega', { entrega:b.getAttribute('data-ent') }); }; });
    var z = $('isw-zip-anio'); if(z) z.onclick = function(){
      var ids = M.filter(function(x){ return x.estado === 'presentada' || x.estado === 'aprobada'; }).map(function(x){ return x.entrega; });
      iswZipAnio(ids, isbCarpetaN(j.nombre + ' ' + anio + ' - ' + (j.empresa || '')));
    };
  });
}
/* los check list diarios de una entrega, en PDF, a su carpeta del ZIP */
function iswDiaEnts(x, ents, msg){
  return diaPdfsEntrega(x.dia.e, x.dia.k, function(i, n){ iswMsg(msg, 'Armando los check list: ' + i + ' de ' + n + '…'); }).then(function(L){ L.forEach(function(p){ ents.push({ nombre:x.dir + '/' + p.n, datos:p.b }); }); },
    function(){ ents.push({ nombre:x.dir + '/' + x.txt + ' (no se pudieron armar).txt', datos:'No se pudieron armar los PDF. Vuelve a bajar el ZIP con buena señal.' }); });
}
function iswZipAnio(ids, nombre){
  if(ISW.zip) return; ISW.zip = true;
  var ents = [];
  iswMsg('isw-amsg', 'Juntando el año…');
  ids.reduce(function(cad, id){ return cad.then(function(){ return sbRpc('sst_inf_ver', { p:{ entrega:id } }).then(function(j){
    if(!(j && j.ok)) return;
    var e = j.entrega, raiz = String(e.periodo).slice(5, 7) + ' ' + isbPeriodoTx(e.periodo);
    return iswEntradas(e, raiz).reduce(function(c2, x){ return c2.then(function(){
      if(x.dia) return iswDiaEnts(x, ents, 'isw-amsg');
      if(!x.a){ ents.push({ nombre:(x.dir ? x.dir + '/' : '') + x.txt, datos:x.datos }); return; }
      return iswBajarU8(x.a.u).then(function(u8){ ents.push({ nombre:x.dir + '/' + x.a.nombre, datos:u8 }); iswMsg('isw-amsg', 'Bajando ' + ents.length + '…'); }, function(){ ents.push({ nombre:x.dir + '/' + x.a.nombre + ' (no se pudo bajar).txt', datos:x.a.u }); });
    }); }, Promise.resolve());
  }); }); }, Promise.resolve()).then(function(){ bajarBlob(isbZip(ents), nombre + '.zip'); iswMsg('isw-amsg', 'Listo: se bajó el ZIP del año.'); ISW.zip = false; },
    function(x){ ISW.zip = false; iswMsg('isw-amsg', iswMotivo(null, x), true); });
}

/* ══ 7 · LOS ESTÁNDARES Y LOS BOLETINES ═════════════════════════════════════════════════════════════════════════════ */
function iswEst2(c){
  c.innerHTML = '<div class="vacio">Cargando…</div>';
  sbRpc('sst_est_lista', { p:{ emp:iswEmp() } }).then(function(j){
    if(!c.isConnected || ISW.cual !== 'est') return;
    if(!j || !j.ok){ c.innerHTML = iswVacio('No se pudo cargar', iswMotivo(j)); return; }
    var pone = iswGrado() >= 1, h = '';
    if(pone && j.manda) h += iswEstForm();
    if(pone || (j.arriba || []).length) h += iswEstArriba(j);
    if((j.abajo || []).length) h += iswEstAbajo(j);
    if(!h) h = '<div class="tarj"><div class="tarj-cuerpo isw-cuerpo"><h2>Estándares y boletines</h2><p>Cuando la principal de tu obra publique un estándar o un boletín, te llega aquí y en la app: das el «Recibido», lo difundes a tu gente con su firma, y el boletín sale en tu mural.</p></div></div>';
    c.innerHTML = h;
    iswEstAtar(c, j);
  }, function(e){ if(c.isConnected) c.innerHTML = iswVacio('No se pudo cargar', iswMotivo(null, e)); });
}
function iswEstForm(){
  var t = ISW.estTipo, E = ((iswIni() || {}).abajo || []).filter(function(l){ return l.clase === 'subcontrata' && l.estado === 'activa'; });
  return '<div class="tarj"><div class="tarj-cab"><div><h2>Publicar a tus subcontratas</h2><p class="sub">Un estándar (lo confirman y lo difunden a su gente, que firma que lo leyó) o un boletín (sale en el mural de cada una).</p></div></div><div class="isw-cuerpo">' +
    '<div class="seg isw-seg" role="tablist" aria-label="Qué publicas"><button type="button" role="tab" data-et="estandar" aria-selected="' + (t === 'estandar') + '" class="' + (t === 'estandar' ? 'on' : '') + '">Estándar</button>' +
    '<button type="button" role="tab" data-et="boletin" aria-selected="' + (t === 'boletin') + '" class="' + (t === 'boletin' ? 'on' : '') + '">Boletín</button></div>' +
    '<div class="isw-fila"><div class="campo"><label for="ise-t">Título</label><input id="ise-t" maxlength="140" placeholder="' + (t === 'estandar' ? 'Estándar de trabajos en altura' : 'Boletín de seguridad de la semana') + '"></div>' +
    (t === 'estandar' ? '<div class="campo" style="max-width:170px"><label for="ise-c">Código</label><input id="ise-c" maxlength="40" placeholder="EST-SST-01"></div><div class="campo" style="max-width:110px"><label for="ise-v">Versión</label><input id="ise-v" maxlength="20" placeholder="1"></div>'
      : '<div class="campo" style="max-width:190px"><label for="ise-h">Sale en el mural hasta</label><input id="ise-h" type="date" min="' + iswHoy() + '"></div>') + '</div>' +
    '<div class="isw-fila"><label class="bt sec chico" style="cursor:pointer">' + (ISW.estArch ? 'Cambiar el archivo' : 'Elegir el archivo (PDF o imagen)') + '<input type="file" id="ise-f" accept=".pdf,image/*" hidden></label><span id="ise-fn">' + (ISW.estArch ? esc(ISW.estArch.name) : '') + '</span></div>' +
    (t === 'estandar' ? '<div class="isw-op"><label class="chk"><input type="checkbox" id="ise-d" checked> <span>Que lo difundan a su gente (cada uno lo lee y firma en su celular)</span></label></div>' : '') +
    '<div class="isw-op" role="radiogroup" aria-label="Para quiénes"><label><input type="radio" name="ise-para" value="todas" checked> <span>Todas mis subcontratas</span></label><label><input type="radio" name="ise-para" value="algunas"> <span>Algunas</span></label>' +
    '<div class="isw-emp-l" id="ise-emps" hidden>' + (E.length ? E.map(function(l){ return '<label><input type="checkbox" data-ise-enl="' + esc(l.id) + '"> ' + esc(cadCorto(l.nombre || '')) + '</label>'; }).join('') : '<small>Todavía no tienes subcontratas activas.</small>') + '</div></div>' +
    '<div class="isw-fila" style="align-items:center"><button type="button" class="bt" id="ise-pub">Publicar</button><span class="msg" id="ise-msg" role="status"></span></div></div></div>';
}
function iswEstArriba(j){
  var L = j.arriba || [];
  if(!L.length) return '';
  return '<div class="tarj"><div class="tarj-cab"><div><h2>Lo que publicaste</h2><p class="sub">Cada subcontrata con su acuse, su difusión y las firmas de su gente; el boletín, cuántos lo vieron.</p></div></div>' + L.map(function(s){
    var E = s.empresas || [];
    return '<div class="isw-item"><div class="isw-item-cab"><b>' + esc((s.codigo ? s.codigo + ' · ' : '') + s.titulo) + '</b>' + iswPill(s.tipo === 'boletin' ? 'Boletín' : 'Estándar', s.tipo === 'boletin' ? 'azul' : 'gris') +
      (s.version ? ' <span class="isw-sub" style="display:inline">versión ' + esc(s.version) + '</span>' : '') + (s.estado === 'retirado' ? ' ' + iswPill('Retirado', 'gris') : '') +
      '<span class="isw-n"><a href="' + esc(s.url) + '" target="_blank" rel="noopener">Ver el archivo</a>' + (s.estado === 'vigente' && j.manda ? ' <button type="button" class="bt sec chico" data-ret="' + esc(s.id) + '">Retirar</button>' : '') + '</span></div>' +
      '<p class="isw-ayuda">Publicado el ' + esc(iswHora(s.creado)) + (s.hasta ? ' · en el mural hasta el ' + esc(isbFecha(s.hasta)) : '') + '</p>' +
      (E.length ? '<div class="tabla-caja"><table class="isw-t"><thead><tr><th>Empresa</th><th>Recibido</th>' + (s.tipo === 'estandar' ? '<th>Difundido</th><th>Firmaron</th>' : '<th>Lo vieron</th>') + '</tr></thead><tbody>' + E.map(function(x){
        return '<tr><td>' + esc(x.nombre) + '</td><td>' + (x.recibido ? '✓ ' + esc(iswHora(x.recibido)) + (x.por ? '<span class="isw-sub">' + esc(x.por) + '</span>' : '') : iswPill('Sin acuse', 'ojo')) + '</td>' +
          (s.tipo === 'estandar' ? '<td>' + (x.difundido ? '✓ ' + esc(iswHora(x.difundido)) : '—') + '</td><td>' + (x.firmas != null ? x.firmas + ' de ' + (x.gente || 0) : '—') + '</td>'
            : '<td>' + (x.vistos != null ? x.vistos + (x.vistos === 1 ? ' persona' : ' personas') : '—') + '</td>') + '</tr>';
      }).join('') + '</tbody></table></div>' : '<p class="isw-ayuda">Todavía no le llegó a nadie (sin subcontratas activas).</p>') + '</div>';
  }).join('') + '</div>';
}
function iswEstAbajo(j){
  return '<div class="tarj"><div class="tarj-cab"><div><h2>Lo que te llegó</h2><p class="sub">De la principal (o quien te supervisa): da el «Recibido» y, si es un estándar, difúndelo a tu gente desde aquí o desde la app.</p></div></div>' + (j.abajo || []).map(function(s){
    return '<div class="isw-item"><div class="isw-item-cab"><b>' + esc((s.codigo ? s.codigo + ' · ' : '') + s.titulo) + '</b>' + iswPill(s.tipo === 'boletin' ? 'Boletín' : 'Estándar', s.tipo === 'boletin' ? 'azul' : 'gris') +
      '<span class="isw-n"><a href="' + esc(s.url) + '" target="_blank" rel="noopener">Ver el archivo</a></span></div><p class="isw-ayuda">De ' + esc(s.de || 'la principal') + ' · ' + esc(iswHora(s.creado)) + (s.version ? ' · versión ' + esc(s.version) : '') +
      (s.tipo === 'boletin' ? ' · sale en tu mural' + (s.hasta ? ' hasta el ' + esc(isbFecha(s.hasta)) : '') : '') + '</p><div class="isw-fila" style="margin:6px 0 0">' +
      (s.recibido ? '<span class="isw-conf">✓ Recibido el ' + esc(iswHora(s.recibido)) + '</span>' : '<button type="button" class="bt chico" data-rec="' + esc(s.id) + '|' + esc(s.enlace) + '">Recibido</button>') +
      (s.tipo === 'estandar' ? (s.difundido ? '<span class="isw-conf">✓ Difundido a tu gente el ' + esc(iswHora(s.difundido)) + ' (en la app: «Inducción y difusiones»)</span>'
        : (s.difundir ? '<button type="button" class="bt sec chico" data-dif="' + esc(s.id) + '|' + esc(s.enlace) + '">Difundir a mi gente</button>' : '')) : '') + '</div></div>';
  }).join('') + '</div>';
}
function iswEstAtar(c, j){
  Array.prototype.forEach.call(c.querySelectorAll('[data-et]'), function(b){ b.onclick = function(){ ISW.estTipo = b.getAttribute('data-et'); iswEst2(c); }; });
  var f = $('ise-f'); if(f) f.onchange = function(){ ISW.estArch = (f.files && f.files[0]) || null; var n = $('ise-fn'); if(n) n.textContent = ISW.estArch ? ISW.estArch.name : ''; };
  Array.prototype.forEach.call(c.querySelectorAll('input[name="ise-para"]'), function(r){ r.onchange = function(){ var l = $('ise-emps'); if(l) l.hidden = !(r.value === 'algunas' && r.checked); }; });
  var pub = $('ise-pub'); if(pub) pub.onclick = function(){
    var t = ($('ise-t').value || '').trim(), para = (c.querySelector('input[name="ise-para"]:checked') || {}).value || 'todas';
    if(t.length < 3){ iswMsg('ise-msg', ISB_MOTIVO.titulo, true); return; }
    if(!ISW.estArch){ iswMsg('ise-msg', 'Elige el archivo.', true); return; }
    var enl = Array.prototype.map.call(c.querySelectorAll('[data-ise-enl]:checked'), function(x){ return x.getAttribute('data-ise-enl'); });
    if(para === 'algunas' && !enl.length){ iswMsg('ise-msg', ISB_MOTIVO.para, true); return; }
    pub.disabled = true; iswMsg('ise-msg', 'Subiendo el archivo…');
    subirArchivoP('estandares', ISW.estArch).then(function(url){
      var p = { emp:iswEmp(), tipo:ISW.estTipo, titulo:t, url:url, archivo:ISW.estArch.name, para:para, enlaces:enl };
      if(ISW.estTipo === 'estandar'){ p.codigo = ($('ise-c').value || '').trim() || null; p.version = ($('ise-v').value || '').trim() || null; p.difundir = !!($('ise-d') || {}).checked; }
      else p.hasta = ($('ise-h').value || '') || null;
      return sbRpc('sst_est_poner', { p:p });
    }).then(function(r){
      pub.disabled = false;
      if(!r || !r.ok){ iswMsg('ise-msg', iswMotivo(r), true); return; }
      ISW.estArch = null; toast('Publicado: le llegó a ' + r.empresas + (r.empresas === 1 ? ' subcontrata' : ' subcontratas')); iswEst2(c);
    }, function(x){ pub.disabled = false; iswMsg('ise-msg', iswMotivo(null, x), true); });
  };
  Array.prototype.forEach.call(c.querySelectorAll('[data-ret]'), function(b){ b.onclick = function(){
    confirmar('¿Lo retiras?', 'Deja de pedirse a tus subcontratas; lo que ya confirmaron queda.', { si:'Retirar', mal:true }).then(function(s){
      if(s) sbRpc('sst_est_retirar', { p:{ id:b.getAttribute('data-ret') } }).then(function(r){ if(r && r.ok){ toast('Retirado'); iswEst2(c); } else toast(iswMotivo(r)); }, function(x){ toast(iswMotivo(null, x)); });
    });
  }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-rec]'), function(b){ b.onclick = function(){
    var p = b.getAttribute('data-rec').split('|'); b.disabled = true;
    sbRpc('sst_est_recibir', { p:{ id:p[0], enlace:p[1] } }).then(function(r){ if(r && r.ok){ toast('Recibido'); iswEst2(c); } else { b.disabled = false; toast(iswMotivo(r)); } }, function(x){ b.disabled = false; toast(iswMotivo(null, x)); });
  }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-dif]'), function(b){ b.onclick = function(){
    var p = b.getAttribute('data-dif').split('|');
    confirmar('¿Lo difundes a tu gente?', 'Se arma una difusión «lee y firma» con el documento: a cada uno le llega a su celular y firma que lo leyó. La principal ve cuántos firmaron.', { si:'Difundir' }).then(function(s){
      if(!s) return; b.disabled = true;
      sbRpc('sst_est_difundir', { p:{ id:p[0], enlace:p[1] } }).then(function(r){ if(r && r.ok){ toast('Difundido a tu gente'); iswEst2(c); } else { b.disabled = false; toast(iswMotivo(r)); } }, function(x){ b.disabled = false; toast(iswMotivo(null, x)); });
    });
  }; });
}
