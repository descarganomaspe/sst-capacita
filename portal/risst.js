/* ══ 23/12/2026 · EL RISST, ARMADO COMO LA POLÍTICA ═════════════════════════════════════════════════════════════
   Marcelo: «falta la función de elaboración de RISST, igual que la política, así por favor, misma metodología».
   Lo que pide la ley (y nada inventado):
   · Ley N.° 29783, art. 34: las empresas con veinte o más trabajadores elaboran su Reglamento Interno de SST.
   · D.S. N.° 005-2012-TR, art. 74: su estructura mínima —a) objetivos y alcances; b) liderazgo, compromisos y la
     política de SST; c) atribuciones y obligaciones del empleador, de los supervisores, del Comité o Supervisor de SST,
     de los trabajadores y de los empleadores que les brindan servicios; d) estándares de SST en las operaciones;
     e) estándares de SST en los servicios y actividades conexas; f) preparación y respuesta a emergencias—.
   · D.S. N.° 005-2012-TR, art. 75: se entrega a cada trabajador, bajo cargo, también a los de intermediación,
     tercerización y modalidades formativas, y a quienes prestan servicios de manera esporádica en las instalaciones.
   Usa lo de politica.js (estilos, fechas, PDF): se carga primero. Se guarda en Documentos → «RISST» (su cartel QR). */
var RI = { d:null, caja:null };
var RI_LS = 'sstp_risst_';
var RI_NIVELES = [
  { k:'base', t:'Base', s:'Los seis capítulos del art. 74 con lo esencial. Para una empresa o una obra de riesgo bajo.' },
  { k:'completo', t:'Completo', s:'Suma los estándares de cada trabajo de alto riesgo que eliges, el control del documento y las sanciones.' },
  { k:'auditoria', t:'Para auditoría', s:'Suma la tabla de trazabilidad con el art. 74 y la lista de evidencias que pide el auditor.' }
];
/* los estándares de las operaciones (cap. IV): se eligen; el sector propone los suyos */
var RI_OPS = [
  ['altura', 'Trabajos en altura', ['Todo trabajo a partir de 1.80 m de altura se hace con permiso escrito, arnés de cuerpo entero y línea de vida anclada a un punto que resista la carga.', 'Las escaleras, andamios y plataformas se inspeccionan antes de usarse y llevan su tarjeta de estado.', 'Nadie sube sin su aptitud médica y su capacitación vigentes.']],
  ['excavacion', 'Excavaciones y zanjas', ['Antes de excavar se ubican las interferencias (agua, desagüe, electricidad, gas).', 'Las paredes se estabilizan (talud, entibado o escalonado) según el tipo de suelo y la profundidad, y el material se deja lejos del borde.', 'Se señaliza y se protege el borde; se dispone de un acceso y salida seguros.']],
  ['izaje', 'Izaje de cargas', ['Cada izaje tiene su plan, un operador y un rigger capacitados y acreditados.', 'Los accesorios (eslingas, grilletes, ganchos) se inspeccionan antes de usarse y se retiran si están dañados.', 'Nadie se ubica debajo de la carga suspendida; el área se delimita.']],
  ['electrico', 'Trabajos eléctricos', ['Solo personal calificado y autorizado interviene instalaciones eléctricas.', 'Antes de intervenir se desenergiza, se bloquea y se etiqueta, y se verifica la ausencia de tensión.', 'Las herramientas y extensiones se inspeccionan; se usan tableros con interruptor diferencial.']],
  ['caliente', 'Trabajos en caliente', ['Soldadura, corte y esmerilado se hacen con permiso escrito, retirando o protegiendo lo combustible.', 'Hay un extintor y un vigía durante el trabajo y hasta 30 minutos después.', 'Los cilindros de gases se almacenan y transportan en posición vertical, asegurados y con su capuchón.']],
  ['confinado', 'Espacios confinados', ['Se ingresa solo con permiso escrito, medición de la atmósfera y un vigía en el exterior.', 'Se ventila el espacio y se mantiene la comunicación con quien está adentro.', 'Hay un plan de rescate antes de ingresar.']],
  ['bloqueo', 'Bloqueo y etiquetado de energías', ['Toda energía peligrosa (eléctrica, mecánica, hidráulica, neumática, térmica) se aísla, se bloquea con candado personal y se etiqueta antes de intervenir un equipo.', 'Cada trabajador retira solo su propio candado.']],
  ['maquinaria', 'Maquinaria y equipos móviles', ['Cada equipo se inspecciona al inicio del turno con su check list.', 'Solo opera quien está autorizado; nadie se ubica en el radio de giro o el punto ciego.', 'Se respetan las vías de circulación y la velocidad establecida.']],
  ['quimicos', 'Productos químicos', ['Cada producto tiene su hoja de datos de seguridad (MSDS) a disposición y su rotulado.', 'Se almacenan según su compatibilidad, con contención para derrames.', 'Se usa el EPP que indica su hoja de seguridad.']],
  ['herramientas', 'Herramientas manuales y eléctricas', ['Se inspeccionan antes de usarse y se retiran las que estén dañadas.', 'Las herramientas eléctricas conservan sus guardas y su cable en buen estado.']],
  ['orden', 'Orden y limpieza', ['Las áreas de trabajo, accesos y vías de evacuación se mantienen libres y ordenadas.', 'Los residuos se segregan y se disponen en sus contenedores.']]
];
var RI_OPS_SECTOR = { construccion:['altura', 'excavacion', 'izaje', 'electrico', 'caliente', 'herramientas', 'orden'], mineria:['altura', 'izaje', 'electrico', 'confinado', 'bloqueo', 'maquinaria', 'quimicos', 'orden'],
  industria:['electrico', 'bloqueo', 'maquinaria', 'quimicos', 'herramientas', 'orden'], hidrocarburos:['caliente', 'confinado', 'electrico', 'bloqueo', 'quimicos', 'orden'], servicios:['electrico', 'herramientas', 'orden'] };
var RI_SERV = [
  ['oficinas', 'Oficinas', 'Los puestos con computadora se adecúan ergonómicamente (silla regulable, pantalla a la altura de los ojos, pausas activas).'],
  ['almacen', 'Almacenes', 'Los materiales se apilan de forma estable y a una altura segura; los montacargas los opera solo personal autorizado.'],
  ['comedor', 'Comedor y servicios higiénicos', 'Se mantienen limpios, con agua para lavarse las manos y alimentos conservados en condiciones higiénicas.'],
  ['transporte', 'Transporte de personal', 'Los vehículos tienen su revisión técnica y su seguro vigentes; el conductor tiene su licencia vigente, respeta las velocidades y todos usan el cinturón.'],
  ['mantenimiento', 'Mantenimiento', 'El mantenimiento se programa y se hace con los equipos detenidos, bloqueados y etiquetados.'],
  ['visitas', 'Visitas', 'Toda visita recibe una inducción de seguridad, usa el EPP del área y va acompañada.']
];
var RI_EMER = [
  ['incendio', 'Incendios', 'Se cuenta con extintores adecuados al tipo de fuego, inspeccionados cada mes y señalizados; ante un amago se da la alarma y se usa el extintor solo si es seguro.'],
  ['sismo', 'Sismos', 'Se identifican las zonas seguras y las rutas de evacuación; durante el sismo se ubica la zona segura y, al terminar, se evacúa al punto de reunión.'],
  ['auxilios', 'Primeros auxilios', 'Hay botiquines equipados y personal capacitado en primeros auxilios; se tiene a la mano los números de emergencia y del centro de salud más cercano.'],
  ['derrame', 'Derrames', 'Se cuenta con un kit antiderrames; se contiene, se limpia y se dispone el material contaminado como residuo peligroso.'],
  ['nino', 'Lluvias intensas y El Niño', 'Se vigilan los avisos del SENAMHI, se protegen los taludes y drenajes, y se suspenden los trabajos expuestos cuando hay alerta.']
];

function _riE(s){ return _polE(s); }
function _riClave(){ return RI_LS + (((typeof YO === 'object' && YO && YO.obra) || {}).id || 'x'); }
function _riLeer(){ try{ return (typeof leer === 'function' ? leer(_riClave(), null) : JSON.parse(localStorage.getItem(_riClave()) || 'null')); }catch(e){ return null; } }
function _riGuardar(){ try{ if(typeof guardar === 'function') guardar(_riClave(), RI.d); else localStorage.setItem(_riClave(), JSON.stringify(RI.d)); }catch(e){} }
function risstRecomendado(d){ if(d.audita) return 'auditoria'; var n = +d.trab || 0, alto = /^(construccion|mineria|hidrocarburos)$/.test(d.sector); return (alto || n >= 100) ? 'completo' : 'base'; }

/* ── el texto: los mismos bloques que lee politica.js (vista, PDF y Word) ── */
function risstArmar(d){
  var B = [], nv = d.nivel, razon = String(d.razon || '').trim() || '[Razón social]', S = POL_SECTORES[d.sector] || POL_SECTORES.construccion;
  var org = (+d.trab || 0) >= 20 || !(+d.trab) ? 'el Comité de Seguridad y Salud en el Trabajo' : 'el Supervisor de Seguridad y Salud en el Trabajo';
  var art = 0, A = function(t){ art++; return 'Artículo ' + art + '.° ' + t; };
  if(nv !== 'base') B.push({ k:'control', filas:[['Código', d.cod || 'SST-RIS-01'], ['Versión', d.ver || '01'], ['Aprobado', _polFecha(d.fecha)], ['Próxima revisión', _polFecha(_polMasUnAnio(d.fecha))]] });
  B.push({ k:'tit', t:'REGLAMENTO INTERNO DE SEGURIDAD Y SALUD EN EL TRABAJO' });
  B.push({ k:'emp', t:razon + (d.ruc ? ' · RUC ' + d.ruc : '') + (d.dom ? ' · ' + d.dom : '') });
  /* I */
  B.push({ k:'h2', t:'CAPÍTULO I · OBJETIVOS Y ALCANCES' });
  B.push({ k:'p', t:A('Objetivos. El presente reglamento tiene por objeto: a) garantizar las condiciones de seguridad y salvaguardar la vida, la integridad física y el bienestar de los trabajadores, mediante la prevención de los accidentes de trabajo y las enfermedades ocupacionales; b) promover una cultura de prevención de riesgos laborales en todos los trabajadores, incluidos los contratistas, proveedores, visitantes y otros que presten servicios en las instalaciones; c) proteger las instalaciones y la propiedad de la empresa; y d) estimular y fomentar un mejoramiento continuo de las condiciones de trabajo.') });
  B.push({ k:'p', t:A('Alcance. Este reglamento se aplica a todas las actividades, servicios y procesos que desarrolla ' + razon + (d.act ? ', dedicada a ' + d.act : '') + ', en ' + (String(d.alcance || '').trim() || 'todas sus sedes y obras') + '. Comprende a sus trabajadores, a los trabajadores de intermediación, tercerización y modalidades formativas, y a quienes presten servicios de manera esporádica en sus instalaciones.') });
  B.push({ k:'p', t:A('Base legal. Ley N.° 29783, Ley de Seguridad y Salud en el Trabajo, su reglamento aprobado por D.S. N.° 005-2012-TR y sus modificatorias' + (S.n ? ', ' + S.n : '') + ', y las demás normas que le sean aplicables.') });
  /* II */
  B.push({ k:'h2', t:'CAPÍTULO II · LIDERAZGO, COMPROMISOS Y POLÍTICA DE SEGURIDAD Y SALUD EN EL TRABAJO' });
  B.push({ k:'p', t:A('Liderazgo y compromisos. La alta dirección de ' + razon + ' asume el liderazgo del Sistema de Gestión de la Seguridad y Salud en el Trabajo y se compromete a: proveer los recursos necesarios para un ambiente de trabajo seguro y saludable; establecer programas de seguridad y salud con objetivos medibles; cumplir la normativa aplicable; y promover la consulta y participación de los trabajadores a través de ' + org + '.') });
  B.push({ k:'p', t:A('Política de seguridad y salud en el trabajo. La política de SST de la empresa, aprobada y firmada por la alta dirección, forma parte de este reglamento. Se difunde a todos los trabajadores, se publica en un lugar visible y se revisa por lo menos una vez al año. Sus principios son: proteger la seguridad y salud de todos los miembros de la organización previniendo lesiones, dolencias, enfermedades e incidentes; cumplir la normativa legal y los demás requisitos suscritos; garantizar la consulta y participación de los trabajadores; mejorar continuamente el desempeño del sistema; e integrarlo con los demás sistemas de gestión.') });
  /* III */
  B.push({ k:'h2', t:'CAPÍTULO III · ATRIBUCIONES Y OBLIGACIONES' });
  B.push({ k:'p', t:A('Del empleador. Son obligaciones de ' + razon + ': garantizar la seguridad y salud de los trabajadores en todo aspecto relacionado con su labor; identificar los peligros, evaluar los riesgos y aplicar las medidas de control; capacitar a los trabajadores en seguridad y salud al inicio de la relación laboral, durante su desempeño y cuando haya cambios en sus funciones o en la tecnología; proporcionar el equipo de protección personal adecuado y sin costo para el trabajador; practicar los exámenes médicos ocupacionales; investigar los accidentes, incidentes y enfermedades ocupacionales; y mantener los registros obligatorios del sistema de gestión.') });
  B.push({ k:'p', t:A('De los supervisores. Los supervisores y jefes de cada área verifican que los trabajos se hagan según los procedimientos y estándares de este reglamento; exigen el uso del equipo de protección personal; paralizan cualquier trabajo que represente un peligro inminente; y reportan e investigan los incidentes de su área.') });
  B.push({ k:'p', t:A('Del ' + (org.indexOf('Comité') > -1 ? 'Comité' : 'Supervisor') + ' de Seguridad y Salud en el Trabajo. ' + (org.indexOf('Comité') > -1 ? 'El Comité, de composición paritaria entre representantes del empleador y de los trabajadores, ' : 'El Supervisor de SST, elegido por los trabajadores, ') + 'aprueba este reglamento y el programa anual de seguridad y salud; vigila el cumplimiento de la normativa; participa en la investigación de los accidentes; realiza inspecciones periódicas; y se reúne de forma ordinaria cada mes y extraordinaria cuando ocurra un accidente mortal o una circunstancia que lo amerite.') });
  B.push({ k:'p', t:A('De los trabajadores. Todo trabajador está obligado a: cumplir las normas, procedimientos y estándares de este reglamento; usar correctamente los equipos de protección personal y los dispositivos de seguridad; no operar ni manipular equipos para los que no esté autorizado; cooperar en la investigación de los accidentes; someterse a los exámenes médicos ocupacionales; participar en las capacitaciones; reportar de inmediato todo accidente, incidente, peligro o condición subestándar; y no presentarse a trabajar bajo los efectos del alcohol o de drogas. Todo trabajador tiene derecho a interrumpir su tarea ante un peligro grave e inminente, sin represalias.') });
  B.push({ k:'p', t:A('De los contratistas, subcontratistas y proveedores. Las empresas que presten servicios a ' + razon + ' cumplen este reglamento y las normas de seguridad y salud aplicables; acreditan el seguro complementario de trabajo de riesgo cuando corresponda; capacitan a su personal; le proveen su equipo de protección personal; y reportan sus incidentes.') });
  /* IV */
  var ops = RI_OPS.filter(function(o){ return (d.ops || []).indexOf(o[0]) > -1; });
  B.push({ k:'h2', t:'CAPÍTULO IV · ESTÁNDARES DE SEGURIDAD Y SALUD EN LAS OPERACIONES' });
  B.push({ k:'p', t:A('Disposiciones generales. Todo trabajo empieza con la identificación de sus peligros y riesgos (IPERC o ATS) y, en los trabajos de alto riesgo, con su permiso escrito. Es obligatorio el uso del equipo de protección personal básico: casco, lentes de seguridad, calzado de seguridad, chaleco o ropa de alta visibilidad y guantes según la tarea, y el específico que indique cada procedimiento.') });
  ops.forEach(function(o){
    if(nv === 'base') B.push({ k:'p', t:A(o[1] + '. ' + o[2][0]) });
    else { B.push({ k:'p', t:A(o[1] + '.') }); B.push({ k:'lista', bul:1, l:o[2] }); }
  });
  /* V */
  var sv = RI_SERV.filter(function(o){ return (d.serv || []).indexOf(o[0]) > -1; });
  B.push({ k:'h2', t:'CAPÍTULO V · ESTÁNDARES DE SEGURIDAD Y SALUD EN LOS SERVICIOS Y ACTIVIDADES CONEXAS' });
  if(sv.length) sv.forEach(function(o){ B.push({ k:'p', t:A(o[1] + '. ' + o[2]) }); });
  else B.push({ k:'p', t:A('Las actividades de apoyo (oficinas, almacenes, comedor, transporte y mantenimiento) se realizan con los mismos criterios de prevención de este reglamento.') });
  /* VI */
  var em = RI_EMER.filter(function(o){ return (d.emer || []).indexOf(o[0]) > -1; });
  B.push({ k:'h2', t:'CAPÍTULO VI · PREPARACIÓN Y RESPUESTA A EMERGENCIAS' });
  B.push({ k:'p', t:A('Organización. La empresa cuenta con un plan de respuesta ante emergencias, brigadas capacitadas (evacuación, primeros auxilios y lucha contra incendios) y simulacros periódicos. Las rutas de evacuación, las zonas seguras y los equipos de emergencia están señalizados.') });
  em.forEach(function(o){ B.push({ k:'p', t:A(o[1] + '. ' + o[2]) }); });
  if(d.tel) B.push({ k:'p', t:A('Números de emergencia. ' + d.tel) });
  /* disposiciones finales */
  B.push({ k:'h2', t:'DISPOSICIONES FINALES' });
  if(nv !== 'base') B.push({ k:'p', t:A('Sanciones. El incumplimiento de este reglamento se sanciona según su gravedad y conforme al Reglamento Interno de Trabajo y la legislación laboral vigente, con amonestación verbal, amonestación escrita, suspensión o despido.') });
  B.push({ k:'p', t:A('Entrega. Este reglamento se entrega a cada trabajador, por medio físico o digital y bajo cargo, incluidos los trabajadores de intermediación, tercerización y modalidades formativas, y quienes presten servicios de manera esporádica en las instalaciones.') });
  B.push({ k:'p', t:A('Vigencia y revisión. Este reglamento entra en vigencia desde su aprobación por ' + org + ' y se revisa por lo menos una vez al año o cuando cambien las condiciones de trabajo o la normativa.') });
  B.push({ k:'firma', lugar:String(d.lugar || '').trim(), fecha:_polFecha(d.fecha), nom:String(d.firNom || '').trim(), car:String(d.firCar || '').trim() || 'Gerente General' });
  if(nv === 'auditoria'){
    B.push({ k:'salto' });
    B.push({ k:'h2', t:'Trazabilidad de los requisitos' });
    B.push({ k:'tabla', cab:['Requisito', 'Qué pide', 'Dónde está'], filas:[
      ['Ley 29783, art. 34', 'Reglamento interno con 20 o más trabajadores', 'Todo el documento'],
      ['D.S. 005-2012-TR, art. 74 a)', 'Objetivos y alcances', 'Capítulo I'],
      ['D.S. 005-2012-TR, art. 74 b)', 'Liderazgo, compromisos y la política de SST', 'Capítulo II'],
      ['D.S. 005-2012-TR, art. 74 c)', 'Atribuciones y obligaciones del empleador, supervisores, Comité o Supervisor de SST, trabajadores y contratistas', 'Capítulo III'],
      ['D.S. 005-2012-TR, art. 74 d)', 'Estándares de SST en las operaciones', 'Capítulo IV'],
      ['D.S. 005-2012-TR, art. 74 e)', 'Estándares de SST en los servicios y actividades conexas', 'Capítulo V'],
      ['D.S. 005-2012-TR, art. 74 f)', 'Preparación y respuesta a emergencias', 'Capítulo VI'],
      ['D.S. 005-2012-TR, art. 75', 'Entrega a cada trabajador bajo cargo', 'Disposiciones finales']] });
    B.push({ k:'h2', t:'Lo que el auditor suele pedir como evidencia' });
    B.push({ k:'lista', bul:1, l:['El acta del Comité (o del Supervisor de SST) que aprueba este reglamento.', 'El cargo de entrega a cada trabajador (en OBRASST: «Cargo de entrega del RISST»).',
      'La difusión y las capacitaciones sobre su contenido.', 'Las versiones anteriores y el registro de su última revisión.'] });
  }
  return B;
}
function risstRevisar(d){
  return [[!!String(d.razon || '').trim(), 'Lleva el nombre de la empresa'], [(d.ops || []).length > 0, 'Tiene los estándares de sus operaciones (cap. IV)'],
    [(d.emer || []).length > 0, 'Prepara la respuesta a sus emergencias (cap. VI)'], [!!d.fecha, 'Fechado'], [!!String(d.firNom || '').trim(), 'Con quién lo firma'],
    [true, 'Los seis capítulos del art. 74 están en el texto']];
}
function abrirRisst(caja){
  _polCss();
  if(!document.getElementById('rst-css')){ var st = document.createElement('style'); st.id = 'rst-css';
    st.textContent = '#rst-modal *{box-sizing:border-box}#rst-modal .pol-caja{width:100%;height:max(640px,calc(100vh - 230px));box-shadow:0 1px 0 rgba(0,0,0,.04);border:1px solid #DCE3E8}';
    document.head.appendChild(st); }
  RI.caja = caja;
  var g = _riLeer() || {}, o = (typeof YO === 'object' && YO && YO.obra) || {};
  var sec = (typeof sectorObraP === 'function' ? sectorObraP() : 'construccion');
  if(!POL_SECTORES[sec]) sec = 'construccion';
  RI.d = Object.assign({ nivel:'', razon:'', ruc:o.ruc || '', dom:'', act:'', alcance:'', trab:'', sector:sec, ops:null, serv:['oficinas', 'almacen', 'comedor', 'visitas'],
    emer:['incendio', 'sismo', 'auxilios'], tel:'', lugar:'Lima', fecha:_polHoy(), firNom:'', firCar:'Gerente General', audita:false, cod:'SST-RIS-01', ver:'01', logo:null }, g);
  if(!Array.isArray(RI.d.ops)) RI.d.ops = (RI_OPS_SECTOR[RI.d.sector] || RI_OPS_SECTOR.construccion).slice();
  var m = document.getElementById('rst-modal'); if(m) m.remove();
  caja.insertAdjacentHTML('beforeend', '<div id="rst-modal" class="pol-inline"></div>');
  m = document.getElementById('rst-modal'); m.id = 'rst-modal';
  _riPintar();
  if(typeof empleadorP === 'function') empleadorP().then(function(em){
    if(!em) return; var d = RI.d, c = false;
    if(!d.razon && em.razon){ d.razon = em.razon; c = true; } if(!d.act && em.act){ d.act = em.act; c = true; } if(!d.dom && em.dom){ d.dom = em.dom; c = true; }
    if(em.logo){ d.logo = em.logo; c = true; } if(c) _riPintar();
  }, function(){});
}
function _riPintar(){
  var d = RI.d, rec = risstRecomendado(d); if(!d.nivel) d.nivel = rec;
  var m = document.getElementById('rst-modal'); if(!m) return;
  var foco = document.activeElement && document.activeElement.id;
  var inp = function(id, lab, val, ph, tipo){ return '<label for="rst-' + id + '">' + lab + '<input type="' + (tipo || 'text') + '" id="rst-' + id + '" data-k="' + id + '" value="' + _riE(val == null ? '' : val) + '"' + (ph ? ' placeholder="' + _riE(ph) + '"' : '') + '></label>'; };
  var chips = function(lista, sel, grupo){ return '<div class="pol-chips">' + lista.map(function(x){ var on = sel.indexOf(x[0]) > -1;
    return '<label class="' + (on ? 'on' : '') + '"><input type="checkbox" data-g="' + grupo + '" value="' + x[0] + '"' + (on ? ' checked' : '') + '>' + _riE(x[1]) + '</label>'; }).join('') + '</div>'; };
  m.innerHTML = '<div class="pol-caja"><div class="pol-cab"><div><b>📘 Reglamento Interno de Seguridad y Salud en el Trabajo</b><small>Ley N.° 29783, art. 34 · D.S. N.° 005-2012-TR, arts. 74 y 75 · se ve en vivo a la derecha</small></div></div>' +
    '<div class="pol-main"><div class="pol-form">' +
      '<div class="pol-paso"><h3>1 · Tu empresa</h3>' + inp('razon', 'Razón social', d.razon, 'Constructora Ejemplo S.A.C.') +
        '<div class="pol-dos">' + inp('ruc', 'RUC', d.ruc, '20…') + inp('trab', 'N.° de trabajadores', d.trab, 'Ej.: 45', 'number') + '</div>' +
        inp('dom', 'Domicilio', d.dom, 'Av. …, distrito, provincia') + inp('act', 'A qué se dedica', d.act, 'la ejecución de obras de edificación') + inp('alcance', 'Dónde aplica', d.alcance, 'todas sus sedes y obras') +
        '<label for="rst-sector">Sector<select id="rst-sector" data-k="sector">' + Object.keys(POL_SECTORES).map(function(k){ return '<option value="' + k + '"' + (d.sector === k ? ' selected' : '') + '>' + _riE(POL_SECTORES[k].t.charAt(0).toUpperCase() + POL_SECTORES[k].t.slice(1)) + '</option>'; }).join('') + '</select></label>' +
        '<label class="pol-aud"><input type="checkbox" id="rst-audita" data-k="audita"' + (d.audita ? ' checked' : '') + '><span>Me van a auditar (el cliente, SUNAFIL o una certificadora)</span></label>' +
        ((+d.trab > 0 && +d.trab < 20) ? '<p class="pol-info">Con menos de 20 trabajadores la ley no lo exige (Ley 29783, art. 34), pero puedes tenerlo igual: ordena tu gestión y te lo piden muchos clientes.</p>' : '') + '</div>' +
      '<div class="pol-paso"><h3>2 · El modelo</h3><div class="pol-niv">' + RI_NIVELES.map(function(n){
        return '<button type="button" data-niv="' + n.k + '" class="' + (d.nivel === n.k ? 'on' : '') + '" aria-pressed="' + (d.nivel === n.k) + '"><b>' + n.t + '</b>' + (rec === n.k ? '<span class="pol-rec">Recomendado</span>' : '') + '<small>' + n.s + '</small></button>'; }).join('') + '</div></div>' +
      '<div class="pol-paso"><h3>3 · Estándares de tus operaciones (cap. IV)</h3>' + chips(RI_OPS, d.ops, 'ops') + '</div>' +
      '<div class="pol-paso"><h3>4 · Servicios y actividades conexas (cap. V)</h3>' + chips(RI_SERV, d.serv, 'serv') + '</div>' +
      '<div class="pol-paso"><h3>5 · Emergencias (cap. VI)</h3>' + chips(RI_EMER, d.emer, 'emer') + inp('tel', 'Números de emergencia (opcional)', d.tel, 'Bomberos 116 · tu clínica …') + '</div>' +
      '<div class="pol-paso"><h3>6 · Firma y fecha</h3>' + inp('firNom', 'Quién lo firma', d.firNom, 'Nombre y apellidos') +
        '<div class="pol-dos">' + inp('firCar', 'Cargo', d.firCar) + inp('fecha', 'Fecha', d.fecha, '', 'date') + '</div>' +
        '<div class="pol-dos">' + inp('lugar', 'Lugar', d.lugar) + (d.nivel !== 'base' ? inp('cod', 'Código', d.cod) : '') + '</div>' +
        (d.nivel !== 'base' ? '<div class="pol-dos">' + inp('ver', 'Versión', d.ver) + '<span></span></div>' : '') + '</div>' +
      '<div class="pol-paso"><h3>Lo que pide el art. 74</h3><ul class="pol-chk">' + risstRevisar(d).map(function(r){ return '<li class="' + (r[0] ? '' : 'no') + '">' + (r[0] ? '✅ ' : '⚠️ ') + _riE(r[1]) + '</li>'; }).join('') +
        '<li>📣 Después: que lo apruebe el Comité (o el Supervisor de SST) y entrégalo a cada trabajador bajo cargo (art. 75).</li></ul></div>' +
    '</div><div class="pol-ver" id="rst-vista">' + _riHTML(d) + '</div></div>' +
    '<div class="pol-pie"><span class="msg" id="rst-msg"></span><button type="button" class="pol-b" data-ri="word">⬇ Word</button><button type="button" class="pol-b" data-ri="pdf">⬇ PDF</button>' +
      '<button type="button" class="pol-b pri" data-ri="guardar">☁️ Guardar en Documentos → RISST</button></div></div>';
  if(foco){ var f = document.getElementById(foco); if(f){ f.focus(); try{ if(f.type === 'text'){ var v = f.value; f.setSelectionRange(v.length, v.length); } }catch(e){} } }
  _riEventos(m);
}
/* la vista reusa el armado HTML de politica.js con los bloques del RISST */
function _riHTML(d){ var guard = POL.d; POL.d = d; try{ return _polHTML(Object.assign({}, d, { __b:risstArmar(d) })); } finally { POL.d = guard; } }
function _riRefrescar(){ var v = document.getElementById('rst-vista'); if(v) v.innerHTML = _riHTML(RI.d); _riGuardar();
  var ul = document.querySelector('#rst-modal .pol-chk'); if(ul) ul.innerHTML = risstRevisar(RI.d).map(function(r){ return '<li class="' + (r[0] ? '' : 'no') + '">' + (r[0] ? '✅ ' : '⚠️ ') + _riE(r[1]) + '</li>'; }).join('') + '<li>📣 Después: que lo apruebe el Comité (o el Supervisor de SST) y entrégalo a cada trabajador bajo cargo (art. 75).</li>'; }
function _riMsg(t, mal){ var e = document.getElementById('rst-msg'); if(e){ e.textContent = t; e.style.color = mal ? '#B91C1C' : '#15803D'; } }
function _riNombre(){ return 'RISST_' + String(RI.d.razon || 'empresa').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) + '_' + String(RI.d.fecha || '').replace(/-/g, ''); }
function _riEventos(m){
  m.oninput = function(ev){ var k = ev.target.getAttribute('data-k'); if(!k || ev.target.type === 'checkbox') return; RI.d[k] = ev.target.value; if(k === 'trab'){ _riGuardar(); _riPintar(); return; } _riRefrescar(); };
  m.onchange = function(ev){
    var t = ev.target, g = t.getAttribute('data-g'), k = t.getAttribute('data-k');
    if(g){ var L = RI.d[g] = (RI.d[g] || []).filter(function(x){ return x !== t.value; }); if(t.checked) L.push(t.value); t.parentNode.classList.toggle('on', t.checked); _riRefrescar(); return; }
    if(k === 'audita'){ RI.d.audita = t.checked; if(t.checked) RI.d.nivel = 'auditoria'; _riGuardar(); _riPintar(); return; }
    if(k === 'sector'){ RI.d.sector = t.value; RI.d.ops = (RI_OPS_SECTOR[t.value] || []).slice(); _riGuardar(); _riPintar(); }
  };
  m.onclick = function(ev){
    var n = ev.target.closest('[data-niv]'); if(n){ RI.d.nivel = n.getAttribute('data-niv'); _riGuardar(); _riPintar(); return; }
    var b = ev.target.closest('[data-ri]'); if(!b) return; var a = b.getAttribute('data-ri');
    if(a === 'word') return _riConPol(function(){ polWord(); });
    if(a === 'pdf') return _riConPol(function(){ return polPdf(); }).then(function(blob){ _polBajar(blob, _riNombre() + '.pdf'); _riMsg('PDF listo.'); }, function(e){ _riMsg('No se pudo armar el PDF: ' + e, true); });
    if(a === 'guardar') return risstGuardarDocs(b);
  };
}
/* polWord y polPdf leen POL.d y polArmar: mientras arman el RISST, leen el RISST */
function _riConPol(fn){
  var gD = POL.d, gA = window.polArmar, gN = window._polNombre;
  POL.d = Object.assign({}, RI.d, { nivel:RI.d.nivel === 'base' ? 'compleja' : 'experta', __pie:'Reglamento Interno de SST', __tit:'Reglamento Interno de Seguridad y Salud en el Trabajo' });
  window.polArmar = function(){ return risstArmar(RI.d); };
  window._polNombre = _riNombre;
  var fin = function(){ POL.d = gD; window.polArmar = gA; window._polNombre = gN; };
  try{ var r = fn(); if(r && typeof r.then === 'function') return r.then(function(x){ fin(); return x; }, function(e){ fin(); throw e; }); fin(); return Promise.resolve(r); }
  catch(e){ fin(); return Promise.reject(e); }
}
function risstGuardarDocs(b){
  if(typeof YO !== 'object' || !YO || !YO.obra || typeof subirArchivoP !== 'function' || typeof sbPostP !== 'function'){ _riMsg('Entra a tu obra para guardarlo en Documentos. Mientras, descárgalo en PDF.', true); return; }
  if(!String(RI.d.firNom || '').trim()){ _riMsg('Escribe quién lo firma.', true); return; }
  b.disabled = true; _riMsg('Guardando…');
  var nombre = 'RISST' + (RI.d.nivel !== 'base' ? ' ' + (RI.d.cod || '') + ' v' + (RI.d.ver || '01') : '') + ' · ' + _polFecha(RI.d.fecha);
  _riConPol(function(){ return polPdf(); }).then(function(blob){
    return subirArchivoP('docs', new File([blob], _riNombre() + '.pdf', { type:'application/pdf' }));
  }).then(function(url){
    return sbPostP('sst_doc', { empresa:YO.obra.id, hoja:'risst', nombre:nombre, url:url, nota:'Modelo ' + RI.d.nivel + ' · firma: ' + String(RI.d.firNom || '').trim() });
  }).then(function(){ _riMsg('Guardado en Documentos → RISST. Ya aparece en su cartel QR.'); if(typeof cargarDocs === 'function') try{ cargarDocs(); }catch(e){} },
           function(e){ _riMsg('No se pudo guardar (' + e + '). Descárgalo en PDF y súbelo a «RISST».', true); }).then(function(){ b.disabled = false; });
}
window.abrirRisst = abrirRisst;
