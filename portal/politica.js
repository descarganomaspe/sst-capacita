/* ══ 18/12/2026 · LA POLÍTICA DE SST, ARMADA EN UN PASO ═══════════════════════════════════════════════════════════════
   Marcelo: «colócalo como funciona en creación de política… diferentes modelos: una simple, una intermedia, una
   compleja o una experta para auditoría, dependiendo del área que tiene la empresa. Ordenado, sencillo y práctico».
   Lo que pide la ley (y nada inventado):
   · Ley N.° 29783, art. 23: los cinco principios que la política tiene que tener (a–e).
   · Ley N.° 29783, art. 22: específica para la organización, concisa, fechada, firmada por el empleador o su
     representante de mayor rango, difundida, accesible y revisada periódicamente.
   · Comité de SST con 20 trabajadores o más; con menos, Supervisor de SST (Ley 29783, arts. 29 y 30).
   · Modelo «Experta para auditoría»: suma los compromisos de ISO 45001:2018, cláusula 5.2, y la tabla de trazabilidad.
   · Política Nacional de SST al 2030 (D.S. N.° 018-2021-TR). La R.M. N.° 389-2026-TR (15/12/2026) modificó su contenido
     técnico-operativo —la ficha del servicio SS.05.03.01 y las fichas técnicas de los indicadores—; no cambió los
     objetivos prioritarios ni la política de cada empresa (arts. 22 y 23 de la Ley siguen igual).
   Se arma en la computadora, se ve en vivo, sale en PDF o Word y se guarda en Documentos → «Políticas»
   (la que aparece en el cartel QR y en el periódico mural). */
var POL = { d:null, caja:null };
var POL_LS = 'sstp_politica_';
var POL_NIVELES = [
  { k:'simple', t:'Simple', s:'Una hoja con los cinco principios de la ley, en palabras directas. Para una empresa o una obra chica.' },
  { k:'intermedia', t:'Intermedia', s:'Suma los peligros de tu sector y de tus áreas, los contratistas y la capacitación.' },
  { k:'compleja', t:'Compleja', s:'Suma los objetivos, los recursos, las emergencias y la salud ocupacional. Para empresas medianas o de alto riesgo.' },
  { k:'experta', t:'Experta para auditoría', s:'Suma ISO 45001 (cláusula 5.2), el control del documento y la tabla de trazabilidad que pide el auditor.' }
];
var POL_SECTORES = {
  construccion: { t:'construcción', r:['los trabajos en altura', 'las excavaciones', 'el izaje de cargas', 'la energía eléctrica', 'la maquinaria en obra'], n:'la Norma G.050 y el D.S. N.° 011-2019-TR' },
  mineria: { t:'minería', r:['la caída de rocas', 'los equipos móviles', 'los explosivos', 'los espacios confinados', 'la exposición a polvo y ruido'], n:'el D.S. N.° 024-2016-EM' },
  industria: { t:'industria', r:['las máquinas en movimiento', 'las energías peligrosas', 'los productos químicos', 'el ruido', 'la manipulación de cargas'], n:'' },
  hidrocarburos: { t:'hidrocarburos', r:['las atmósferas inflamables', 'los trabajos en caliente', 'los espacios confinados', 'los fluidos a presión', 'los productos químicos'], n:'el D.S. N.° 043-2007-EM' },
  servicios: { t:'servicios y oficinas', r:['la ergonomía del puesto', 'los desplazamientos', 'los riesgos psicosociales'], n:'' }
};
var POL_AREAS = [
  ['produccion', 'Producción u operaciones', ''],
  ['mantenimiento', 'Mantenimiento', 'el bloqueo de energías peligrosas en mantenimiento'],
  ['almacen', 'Logística y almacén', 'la manipulación de cargas y los montacargas en el almacén'],
  ['transporte', 'Transporte', 'la conducción de vehículos'],
  ['laboratorio', 'Laboratorio', 'los productos químicos del laboratorio'],
  ['oficinas', 'Oficinas y administración', 'la ergonomía en las oficinas']
];
var POL_EXTRAS = [
  ['contratistas', 'Contratistas', 'Exigir a contratistas, subcontratistas y proveedores que trabajan con nosotros el mismo nivel de seguridad que a nuestro personal, y verificarlo.'],
  ['capacitar', 'Capacitación', 'Capacitar a todo el personal en los riesgos de su puesto desde su ingreso, y cada vez que cambien sus tareas.'],
  ['paralizar', 'Peligro inminente', 'Respetar el derecho de todo trabajador a interrumpir su tarea ante un peligro grave e inminente, sin represalias.'],
  ['emergencias', 'Emergencias y El Niño', 'Estar preparados para responder a emergencias —incendios, sismos, lluvias intensas, huaicos e inundaciones, incluidos los efectos del Fenómeno El Niño— con planes, brigadas y simulacros.'],
  ['salud', 'Salud ocupacional', 'Vigilar la salud de los trabajadores con sus exámenes médicos ocupacionales y el control de los agentes físicos, químicos, biológicos y ergonómicos.'],
  ['psico', 'Salud mental', 'Prevenir los riesgos psicosociales, el hostigamiento y la fatiga.'],
  ['alcohol', 'Alcohol y drogas', 'No permitir trabajar bajo los efectos del alcohol o de drogas.'],
  ['ambiente', 'Medio ambiente', 'Prevenir la contaminación y cuidar el medio ambiente en todas nuestras actividades.']
];
var POL_EXTRAS_DEF = { simple:[], intermedia:['contratistas', 'capacitar', 'paralizar'], compleja:['contratistas', 'capacitar', 'paralizar', 'emergencias', 'salud', 'alcohol'],
  experta:['contratistas', 'capacitar', 'paralizar', 'emergencias', 'salud', 'psico', 'alcohol'] };


/* ══ 23/12/2026 · NO SOLO LA DE SST ══════════════════════════════════════════════════════════════════════════════
   Marcelo: «si alguien quiere tener diferentes políticas? como política de alcohol y drogas, política antisoborno,
   política SIG, etc. Dentro de la función Política, tener qué política quieres hacer». Cada una con su base y nada
   inventado:
   · Antisoborno: Ley N.° 30424 (modificada por la Ley N.° 31740) y su reglamento, D.S. N.° 002-2019-JUS (modificado
     por el D.S. N.° 002-2025-JUS): la política que rechaza la comisión de delitos (art. 32) y los elementos mínimos
     del modelo de prevención (art. 33). ISO 37001:2016, cláusula 5.2.
   · SIG: ISO 9001:2015 (5.2), ISO 14001:2015 (5.2), ISO 45001:2018 (5.2) y la Ley N.° 29783, art. 23.
   · Medio ambiente: ISO 14001:2015 (5.2) y la Ley N.° 28611, Ley General del Ambiente. Calidad: ISO 9001:2015 (5.2).
   · Hostigamiento sexual: Ley N.° 27942 y su reglamento, D.S. N.° 014-2019-MIMP.
   · Alcohol y drogas y seguridad vial: compromisos de prevención de la Ley N.° 29783 (sin citar una norma que no
     haya); la vial, con la referencia de ISO 39001:2012. */
var POL_TIPOS = [
  { k:'sst', t:'Seguridad y Salud en el Trabajo', tit:'POLÍTICA DE SEGURIDAD Y SALUD EN EL TRABAJO', base:'Ley N.° 29783, arts. 22 y 23', hoja:'politicas', cod:'SST-POL-01' },
  { k:'sig', t:'Sistema Integrado de Gestión (calidad, ambiente y SST)', tit:'POLÍTICA DEL SISTEMA INTEGRADO DE GESTIÓN', base:'ISO 9001, ISO 14001 e ISO 45001 (cláusula 5.2) · Ley N.° 29783, art. 23', hoja:'politicas', cod:'SIG-POL-01',
    intro:'{R}{A} establece la presente política del Sistema Integrado de Gestión de la Calidad, el Medio Ambiente y la Seguridad y Salud en el Trabajo, y se compromete a:',
    l:['Satisfacer los requisitos de nuestros clientes y entregar servicios y productos de calidad.', 'Proteger el medio ambiente, incluida la prevención de la contaminación, y usar de forma responsable los recursos.',
       'Proteger la seguridad y la salud de todos los miembros de la organización —trabajadores, contratistas y visitantes— previniendo las lesiones, dolencias, enfermedades e incidentes relacionados con el trabajo.',
       'Cumplir los requisitos legales aplicables y los otros requisitos que la organización suscriba.', 'Garantizar la consulta y la participación de los trabajadores y de sus representantes en el sistema de gestión.',
       'Mejorar continuamente el Sistema Integrado de Gestión y su desempeño.'],
    l2:['Eliminar los peligros y reducir los riesgos aplicando la jerarquía de controles.', 'Proporcionar condiciones de trabajo seguras y saludables.', 'Establecer objetivos medibles de calidad, ambiente y SST, que se revisan con esta política.'],
    traz:[['ISO 9001, 5.2.1 a)', 'Apropiada al propósito y contexto de la organización', 'Primer párrafo'], ['ISO 9001, 5.2.1 b)', 'Marco para los objetivos de la calidad', 'Compromiso {Establecer}'],
      ['ISO 9001, 5.2.1 c)', 'Cumplir los requisitos aplicables', 'Compromisos {Satisfacer} y {Cumplir}'], ['ISO 9001, 5.2.1 d)', 'Mejora continua', 'Compromiso {Mejorar}'],
      ['ISO 14001, 5.2 c)', 'Protección del medio ambiente, incluida la prevención de la contaminación', 'Compromiso {Proteger el medio}'], ['ISO 14001, 5.2 d)', 'Cumplir las obligaciones de cumplimiento', 'Compromiso {Cumplir}'],
      ['ISO 45001, 5.2 a)', 'Condiciones de trabajo seguras y saludables', 'Compromiso {Proporcionar}'], ['ISO 45001, 5.2 d)', 'Eliminar peligros y reducir riesgos', 'Compromiso {Eliminar}'],
      ['ISO 45001, 5.2 f)', 'Consulta y participación de los trabajadores', 'Compromiso {Garantizar}'], ['Ley 29783, art. 23', 'Los cinco principios de la política de SST', 'Compromisos {Proteger la seguridad}, {Cumplir}, {Garantizar} y {Mejorar}']] },
  { k:'alcohol', t:'Alcohol y drogas', tit:'POLÍTICA DE ALCOHOL Y DROGAS', base:'Prevención de riesgos (Ley N.° 29783) y el RISST de la empresa', hoja:'politicas', cod:'SST-POL-02',
    intro:'{R}{A} reconoce que el consumo de alcohol y de drogas pone en riesgo la vida y la salud de quien las consume y de quienes trabajan a su lado. Por eso:',
    l:['Prohíbe presentarse a trabajar o permanecer en las instalaciones bajo los efectos del alcohol o de drogas.', 'Prohíbe consumir, portar, distribuir o vender alcohol o drogas en las instalaciones, los vehículos y los frentes de trabajo.',
       'Aplica esta política a todo el personal, a los contratistas, a los proveedores y a los visitantes.', 'Sanciona su incumplimiento conforme al Reglamento Interno de Trabajo y al Reglamento Interno de SST.'],
    l2:['Puede realizar pruebas de alcohol y drogas —al azar, tras un accidente o ante una sospecha razonable—, respetando la dignidad y la confidencialidad de la persona.', 'Pide a quien tome medicamentos que puedan afectar su atención o sus reflejos que lo comunique a su supervisor antes de empezar a trabajar.',
       'Orienta y apoya a quien pida ayuda de forma voluntaria antes de una falta.', 'Difunde esta política en la inducción y en las capacitaciones.'] },
  { k:'antisoborno', t:'Antisoborno y anticorrupción', tit:'POLÍTICA ANTISOBORNO', base:'Ley N.° 30424 y D.S. N.° 002-2019-JUS · ISO 37001, cláusula 5.2', hoja:'politicas', cod:'CMP-POL-01',
    intro:'{R}{A} rechaza la comisión de delitos y, en particular, el soborno en todas sus formas. Por eso se compromete a:',
    l:['Prohibir el soborno: ofrecer, prometer, dar, aceptar o solicitar una ventaja indebida, de cualquier valor, directa o indirectamente, a un funcionario público o a un particular.',
       'Cumplir las leyes antisoborno y anticorrupción aplicables, incluida la Ley N.° 30424 y sus modificatorias.', 'Contar con un encargado de prevención con la autoridad y la independencia necesarias.',
       'Mantener un canal de denuncias para plantear inquietudes de buena fe, de forma confidencial, sin temor a represalias.', 'Aplicar medidas disciplinarias a quien no cumpla esta política.'],
    l2:['Identificar, evaluar y mitigar los riesgos de soborno en nuestras operaciones, con nuestros socios de negocio, proveedores y contratistas.', 'Difundir esta política y capacitar periódicamente al personal.',
       'Establecer objetivos antisoborno y evaluar y monitorear continuamente el modelo de prevención.', 'Mejorar continuamente el sistema de gestión antisoborno.'],
    traz:[['ISO 37001, 5.2 a)', 'Prohíbe el soborno', 'Compromiso {Prohibir}'], ['ISO 37001, 5.2 b)', 'Cumplir las leyes antisoborno', 'Compromiso {Cumplir}'], ['ISO 37001, 5.2 d)', 'Marco para los objetivos antisoborno', 'Compromiso {Establecer}'],
      ['ISO 37001, 5.2 f)', 'Plantear inquietudes de buena fe sin temor a represalias', 'Compromiso {Mantener}'], ['ISO 37001, 5.2 g)', 'Mejora continua', 'Compromiso {Mejorar}'],
      ['ISO 37001, 5.2 h)', 'Autoridad e independencia de la función de cumplimiento', 'Compromiso {Contar}'], ['ISO 37001, 5.2 i)', 'Consecuencias de no cumplir', 'Compromiso {Aplicar}'],
      ['D.S. 002-2019-JUS, art. 32', 'Una política que manifieste el rechazo a la comisión de delitos', 'Primer párrafo'],
      ['D.S. 002-2019-JUS, art. 33', 'Riesgos, encargado de prevención, denuncias, difusión y capacitación, evaluación y monitoreo', 'Compromisos {Identificar}, {Contar}, {Mantener}, {Difundir} y {Establecer}']] },
  { k:'ambiente', t:'Medio ambiente', tit:'POLÍTICA AMBIENTAL', base:'ISO 14001, cláusula 5.2 · Ley N.° 28611', hoja:'politicas', cod:'AMB-POL-01',
    intro:'{R}{A} reconoce los impactos ambientales de sus actividades y se compromete a:',
    l:['Proteger el medio ambiente, incluida la prevención de la contaminación, en todas nuestras actividades.', 'Cumplir la Ley N.° 28611, Ley General del Ambiente, la normativa ambiental aplicable y los otros requisitos que suscribamos.',
       'Mejorar continuamente nuestro desempeño ambiental.'],
    l2:['Gestionar los residuos sólidos: reducir, segregar en la fuente, reutilizar cuando se pueda y disponer con empresas autorizadas.', 'Usar de forma eficiente el agua, la energía y los materiales.', 'Controlar las emisiones de polvo, ruido y gases.', 'Establecer objetivos ambientales medibles, que se revisan con esta política.'],
    traz:[['ISO 14001, 5.2 a)', 'Apropiada a la naturaleza, magnitud e impactos ambientales', 'Primer párrafo'], ['ISO 14001, 5.2 b)', 'Marco para los objetivos ambientales', 'Compromiso {Establecer}'],
      ['ISO 14001, 5.2 c)', 'Protección del medio ambiente, incluida la prevención de la contaminación', 'Compromiso {Proteger}'], ['ISO 14001, 5.2 d)', 'Cumplir las obligaciones de cumplimiento', 'Compromiso {Cumplir}'], ['ISO 14001, 5.2 e)', 'Mejora continua', 'Compromiso {Mejorar}']] },
  { k:'calidad', t:'Calidad', tit:'POLÍTICA DE CALIDAD', base:'ISO 9001, cláusula 5.2', hoja:'politicas', cod:'CAL-POL-01',
    intro:'{R}{A} tiene como propósito entregar servicios y productos que cumplan lo que espera el cliente. Por eso se compromete a:',
    l:['Satisfacer los requisitos de nuestros clientes y los legales y reglamentarios aplicables.', 'Mejorar continuamente el Sistema de Gestión de la Calidad.'],
    l2:['Establecer objetivos de la calidad medibles, que se revisan con esta política.', 'Capacitar a nuestro personal y trabajar con proveedores competentes.', 'Medir la satisfacción del cliente y atender sus reclamos a tiempo.'],
    traz:[['ISO 9001, 5.2.1 a)', 'Apropiada al propósito y contexto de la organización', 'Primer párrafo'], ['ISO 9001, 5.2.1 b)', 'Marco para los objetivos de la calidad', 'Compromiso {Establecer}'],
      ['ISO 9001, 5.2.1 c)', 'Cumplir los requisitos aplicables', 'Compromiso {Satisfacer}'], ['ISO 9001, 5.2.1 d)', 'Mejora continua', 'Compromiso {Mejorar}']] },
  { k:'hostigamiento', t:'Prevención del hostigamiento sexual', tit:'POLÍTICA DE PREVENCIÓN Y SANCIÓN DEL HOSTIGAMIENTO SEXUAL', base:'Ley N.° 27942 y D.S. N.° 014-2019-MIMP', hoja:'pol-hostigamiento', cod:'RH-POL-01',
    intro:'{R}{A} no tolera el hostigamiento sexual en ninguna de sus formas. Por eso se compromete a:',
    l:['Prevenir y sancionar el hostigamiento sexual conforme a la Ley N.° 27942 y su reglamento, el D.S. N.° 014-2019-MIMP.', 'Atender toda queja o denuncia con reserva y confidencialidad, sin revictimizar a quien la presenta y sin represalias.',
       'Dictar medidas de protección para la víctima mientras se investiga.', 'Sancionar a quien hostigue, cualquiera sea su cargo.'],
    l2:['Capacitar al personal en la prevención del hostigamiento sexual desde el inicio de la relación laboral, y cada año al área de Recursos Humanos.', 'Informar al Ministerio de Trabajo y Promoción del Empleo en los plazos que fija la norma.',
       'Difundir el canal de quejas y esta política en lugares visibles.'] },
  { k:'vial', t:'Seguridad vial', tit:'POLÍTICA DE SEGURIDAD VIAL', base:'Prevención de riesgos (Ley N.° 29783) · referencia: ISO 39001', hoja:'politicas', cod:'SST-POL-03',
    intro:'{R}{A} reconoce los riesgos de la conducción y del tránsito en sus operaciones, y se compromete a:',
    l:['Cumplir el Reglamento Nacional de Tránsito y las normas de seguridad vial.', 'Exigir a todo conductor su licencia vigente y la capacitación en manejo defensivo.', 'Respetar los límites de velocidad, usar siempre el cinturón y no usar el celular mientras se conduce.',
       'No conducir bajo los efectos del alcohol, de drogas o con fatiga.'],
    l2:['Mantener los vehículos con su revisión técnica, su seguro y su mantenimiento al día, e inspeccionarlos antes de usarlos.', 'Planificar los viajes con descansos y horarios que eviten la fatiga.', 'Investigar los incidentes de tránsito y aprender de ellos.', 'Mejorar continuamente nuestro desempeño en seguridad vial.'] }
];
function polTipo(k){ for(var i = 0; i < POL_TIPOS.length; i++) if(POL_TIPOS[i].k === k) return POL_TIPOS[i]; return POL_TIPOS[0]; }
/* las que no son la de SST: el mismo armado (simple → lo esencial; desde intermedia → lo demás; experta → control y trazabilidad) */
function polArmarTipo(d){
  var T = polTipo(d.tipo), nv = d.nivel, B = [], razon = String(d.razon || '').trim() || '[Razón social]', act = String(d.act || '').trim();
  if(nv === 'experta') B.push({ k:'control', filas:[['Código', d.cod || T.cod], ['Versión', d.ver || '01'], ['Aprobada', _polFecha(d.fecha)], ['Próxima revisión', _polFecha(_polMasUnAnio(d.fecha))]] });
  B.push({ k:'tit', t:T.tit }); B.push({ k:'emp', t:razon + (d.ruc ? ' · RUC ' + d.ruc : '') });
  B.push({ k:'p', t:T.intro.replace('{R}', razon).replace('{A}', act ? ', empresa dedicada a ' + act + (nv !== 'simple' && d.alcance ? ' en ' + d.alcance : '') + ',' : (nv !== 'simple' && d.alcance ? ', en ' + d.alcance + ',' : '')) });
  var L = T.l.slice(); if(nv !== 'simple') L = L.concat(T.l2 || []);
  B.push({ k:'lista', l:L });
  B.push({ k:'p', t:'Esta política es de cumplimiento obligatorio para todo el personal' + (nv === 'simple' ? '' : ', los contratistas y los visitantes') +
    '. Se difunde a todos los trabajadores, está a disposición de quien la pida y se revisa por lo menos una vez al año' + (nv === 'simple' ? '.' : ' (próxima revisión: ' + _polFecha(_polMasUnAnio(d.fecha)) + ').') });
  B.push({ k:'firma', lugar:String(d.lugar || '').trim(), fecha:_polFecha(d.fecha), nom:String(d.firNom || '').trim(), car:String(d.firCar || '').trim() || 'Gerente General' });
  if(nv === 'experta' && T.traz){
    var n = function(pal){ for(var i = 0; i < L.length; i++) if(L[i].indexOf(pal) === 0) return String(i + 1); return '—'; };
    B.push({ k:'salto' }); B.push({ k:'h2', t:'Trazabilidad de los requisitos' });
    B.push({ k:'tabla', cab:['Requisito', 'Qué pide', 'Dónde está'], filas:T.traz.map(function(r){ return [r[0], r[1], r[2].replace(/\{([^}]+)\}/g, function(_m, p){ return n(p); })]; }) });
  }
  return B;
}
function _polE(s){ return typeof esc === 'function' ? esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
function _polHoy(){ return typeof hoyISO === 'function' ? hoyISO() : new Date().toISOString().slice(0, 10); }
function _polFecha(iso){
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); if(!m) return '';
  var ms = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  return (+m[3]) + ' de ' + ms[+m[2] - 1] + ' de ' + m[1];
}
function _polMasUnAnio(iso){ var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); return m ? (+m[1] + 1) + '-' + m[2] + '-' + m[3] : ''; }
function _polClave(){ return POL_LS + (((typeof YO === 'object' && YO && YO.obra) || {}).id || 'x'); }
function _polLeer(){ try{ return (typeof leer === 'function' ? leer(_polClave(), null) : JSON.parse(localStorage.getItem(_polClave()) || 'null')); }catch(e){ return null; } }
function _polGuardar(){ try{ if(typeof guardar === 'function') guardar(_polClave(), POL.d); else localStorage.setItem(_polClave(), JSON.stringify(POL.d)); }catch(e){} }

/* qué nivel conviene, con lo que la persona contó */
function polRecomendado(d){
  if(d.audita) return 'experta';
  var n = +d.trab || 0, alto = /^(construccion|mineria|hidrocarburos)$/.test(d.sector);
  if(n >= 100 || (alto && n >= 20)) return 'compleja';
  if(n >= 20 || alto) return 'intermedia';
  return 'simple';
}

/* ── el texto: una lista de bloques que leen la vista, el PDF y el Word ── */
function polArmar(d){
  if(d.tipo && d.tipo !== 'sst') return polArmarTipo(d);
  var S = POL_SECTORES[d.sector] || POL_SECTORES.construccion, nv = d.nivel, B = [];
  var razon = String(d.razon || '').trim() || '[Razón social]', act = String(d.act || '').trim();
  var org = !(+d.trab) ? 'del Comité o del Supervisor de Seguridad y Salud en el Trabajo' : (+d.trab >= 20 ? 'del Comité de Seguridad y Salud en el Trabajo' : 'del Supervisor de Seguridad y Salud en el Trabajo');
  var areas = POL_AREAS.filter(function(a){ return (d.areas || []).indexOf(a[0]) > -1; });
  var yLista = function(L){ return L.length < 2 ? (L[0] || '') : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1]; };
  var riesgos = yLista(S.r.concat(areas.filter(function(a){ return a[2]; }).map(function(a){ return a[2]; })).filter(function(x, i, A){ return A.indexOf(x) === i; }));
  var nAreas = areas.map(function(a){ return a[1].toLowerCase(); });
  var normas = 'la Ley N.° 29783, Ley de Seguridad y Salud en el Trabajo, su reglamento (D.S. N.° 005-2012-TR) y sus modificatorias' + (S.n ? ', ' + S.n : '');
  if(nv === 'experta') B.push({ k:'control', filas:[['Código', d.cod || 'SST-POL-01'], ['Versión', d.ver || '01'], ['Aprobada', _polFecha(d.fecha)], ['Próxima revisión', _polFecha(_polMasUnAnio(d.fecha))]] });
  B.push({ k:'tit', t:'POLÍTICA DE SEGURIDAD Y SALUD EN EL TRABAJO' });
  B.push({ k:'emp', t:razon + (d.ruc ? ' · RUC ' + d.ruc : '') });
  if(nv === 'simple'){
    B.push({ k:'p', t:razon + (act ? ', dedicada a ' + act + ',' : '') + ' cuida la seguridad y la salud de todas las personas que trabajan con ella. Por eso se compromete a:' });
  } else {
    B.push({ k:'p', t:razon + (act ? ', empresa dedicada a ' + act : '') + ' en el sector ' + S.t + (d.alcance ? ', en ' + d.alcance : '') +
      ', reconoce que la seguridad y la salud de las personas están por encima de cualquier meta de producción. Sus principales peligros son ' + riesgos +
      (nAreas.length ? ', en sus áreas de ' + yLista(nAreas) : '') + '. Para controlarlos, se compromete a:' });
  }
  var L = [];
  if(nv === 'simple'){
    L.push('Prevenir accidentes, enfermedades e incidentes en el trabajo, para proteger a todos nuestros trabajadores, contratistas y visitantes.');
    L.push('Cumplir las normas de seguridad y salud en el trabajo que nos aplican y los demás compromisos que asumamos.');
    L.push('Escuchar a los trabajadores y hacerlos participar, a través ' + org + '.');
    L.push('Mejorar cada año lo que hacemos en seguridad y salud.');
    L.push('Hacer que la seguridad sea parte de todo lo que hacemos y de nuestros otros sistemas de gestión.');
  } else {
    L.push('Proteger la seguridad y la salud de todos los miembros de la organización —trabajadores, contratistas y visitantes— previniendo las lesiones, dolencias, enfermedades e incidentes relacionados con el trabajo.');
    if(nv === 'experta') L.push('Proporcionar condiciones de trabajo seguras y saludables.');
    L.push('Cumplir ' + normas + ', los programas voluntarios, la negociación colectiva en seguridad y salud en el trabajo y los demás requisitos que suscriba la organización.');
    L.push(nv === 'experta' ? 'Eliminar los peligros y reducir los riesgos aplicando la jerarquía de controles: eliminación, sustitución, controles de ingeniería, controles administrativos y equipos de protección personal.'
      : 'Identificar los peligros, evaluar los riesgos y aplicar los controles antes de empezar cada trabajo.');
    L.push('Garantizar que los trabajadores y sus representantes sean consultados y participen activamente en todos los elementos del Sistema de Gestión de la Seguridad y Salud en el Trabajo, a través ' + org + '.');
    L.push('Mejorar continuamente el desempeño del Sistema de Gestión de la Seguridad y Salud en el Trabajo.');
    if(nv === 'compleja' || nv === 'experta') L.push('Establecer objetivos y metas de seguridad y salud medibles, que se revisan con esta política, y asignar los recursos humanos, técnicos y económicos para cumplirlos.');
    L.push('Integrar el Sistema de Gestión de la Seguridad y Salud en el Trabajo con los demás sistemas de gestión de la organización' + ((d.extras || []).indexOf('ambiente') > -1 ? ', como el de medio ambiente,' : '') + ' o hacerlo compatible con ellos.');
  }
  POL_EXTRAS.forEach(function(x){ if((d.extras || []).indexOf(x[0]) > -1) L.push(x[2]); });
  B.push({ k:'lista', l:L });
  B.push({ k:'p', t:'Esta política es de cumplimiento obligatorio para todo el personal' + (nv === 'simple' ? '' : ', los contratistas y los visitantes') +
    '. Se difunde a todos los trabajadores, está a disposición de quien la pida y se revisa por lo menos una vez al año' +
    (nv === 'simple' ? '.' : ' (próxima revisión: ' + _polFecha(_polMasUnAnio(d.fecha)) + ').') });
  if(nv === 'experta') B.push({ k:'nota', t:'Coherente con la Política Nacional de Seguridad y Salud en el Trabajo al 2030 (D.S. N.° 018-2021-TR).' });
  B.push({ k:'firma', lugar:String(d.lugar || '').trim(), fecha:_polFecha(d.fecha), nom:String(d.firNom || '').trim(), car:String(d.firCar || '').trim() || 'Gerente General' });
  if(nv === 'experta'){
    var n = function(re){ for(var i = 0; i < L.length; i++) if(re.test(L[i])) return String(i + 1); return '—'; };
    B.push({ k:'salto' });
    B.push({ k:'h2', t:'Trazabilidad de los requisitos' });
    B.push({ k:'tabla', cab:['Requisito', 'Qué pide', 'Dónde está'], filas:[
      ['Ley 29783, art. 23 a)', 'Proteger a todos, previniendo lesiones, dolencias, enfermedades e incidentes', 'Compromiso ' + n(/^Proteger/)],
      ['Ley 29783, art. 23 b)', 'Cumplir los requisitos legales, programas voluntarios y negociación colectiva', 'Compromiso ' + n(/^Cumplir/)],
      ['Ley 29783, art. 23 c)', 'Consulta y participación de los trabajadores y sus representantes', 'Compromiso ' + n(/^Garantizar/)],
      ['Ley 29783, art. 23 d)', 'Mejora continua del desempeño', 'Compromiso ' + n(/^Mejorar/)],
      ['Ley 29783, art. 23 e)', 'Integrada con los otros sistemas de gestión o compatible con ellos', 'Compromiso ' + n(/^Integrar/)],
      ['Ley 29783, art. 22', 'Específica para la organización: su naturaleza, su tamaño y sus riesgos', 'Primer párrafo'],
      ['Ley 29783, art. 22', 'Concisa, fechada y firmada por el empleador o su representante de mayor rango', 'Firma y control del documento'],
      ['Ley 29783, art. 22', 'Difundida, accesible y revisada periódicamente', 'Último párrafo'],
      ['ISO 45001, 5.2 a)', 'Condiciones de trabajo seguras y saludables', 'Compromiso ' + n(/^Proporcionar/)],
      ['ISO 45001, 5.2 b)', 'Marco de referencia para los objetivos de SST', 'Compromiso ' + n(/^Establecer objetivos/)],
      ['ISO 45001, 5.2 c)', 'Cumplir los requisitos legales y otros requisitos', 'Compromiso ' + n(/^Cumplir/)],
      ['ISO 45001, 5.2 d)', 'Eliminar peligros y reducir riesgos', 'Compromiso ' + n(/^Eliminar/)],
      ['ISO 45001, 5.2 e)', 'Mejora continua', 'Compromiso ' + n(/^Mejorar/)],
      ['ISO 45001, 5.2 f)', 'Consulta y participación de los trabajadores', 'Compromiso ' + n(/^Garantizar/)]] });
    B.push({ k:'h2', t:'Lo que el auditor suele pedir como evidencia' });
    B.push({ k:'lista', bul:1, l:['El registro de difusión de esta política, con la firma de los trabajadores.', 'Dónde está publicada: el periódico mural, la caseta o su cartel QR.',
      'El acta o el registro de su última revisión, y las versiones anteriores.', 'Los objetivos y metas de SST del año, que salen de esta política.'] });
  }
  return B;
}

/* ── lo que cumple y lo que falta (art. 22) ── */
function polRevisar(d){
  if(d.tipo && d.tipo !== 'sst') return [[!!String(d.razon || '').trim(), 'Lleva el nombre de la empresa'], [!!d.fecha, 'Fechada'], [!!String(d.firNom || '').trim(), 'Firmada por la alta dirección'],
    [true, 'Los compromisos de su base (' + polTipo(d.tipo).base + ') están en el texto']];
  return [
    [!!String(d.razon || '').trim(), 'Específica: lleva el nombre de la empresa'],
    [d.nivel === 'simple' || !!d.sector, 'Adecuada a la naturaleza y los riesgos: sector y áreas'],
    [!!d.fecha, 'Fechada'],
    [!!String(d.firNom || '').trim(), 'Firmada por el empleador o su representante de mayor rango'],
    [true, 'Los cinco principios del art. 23 (a–e) están en el texto']
  ];
}

/* ── la vista ── */
function _polCss(){
  if(document.getElementById('pol-css')) return;
  var st = document.createElement('style'); st.id = 'pol-css';
  st.textContent =
    '#pol-modal{position:fixed;inset:0;z-index:9940;background:rgba(8,34,47,.7);display:flex;align-items:center;justify-content:center;padding:10px}#pol-modal[hidden]{display:none!important}' +
    '#pol-modal.pol-inline{position:static;inset:auto;z-index:auto;background:none;padding:0;display:block}#pol-modal.pol-inline .pol-caja{width:100%;height:max(640px,calc(100vh - 230px));box-shadow:0 1px 0 rgba(0,0,0,.04);border:1px solid #DCE3E8}' +
    '#pol-modal *{box-sizing:border-box}.pol-caja{background:#F4F6F8;color:#0B2A3A;width:min(1300px,99vw);height:min(95vh,980px);border-radius:14px;display:flex;flex-direction:column;overflow:hidden}' +
    '.pol-cab{background:#0B2A3A;color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.pol-cab b{font-size:15px}.pol-cab small{display:block;color:#9FB3C0;font-size:12px}' +
    '.pol-main{flex:1;display:grid;grid-template-columns:minmax(320px,430px) 1fr;overflow:hidden}@media(max-width:860px){.pol-main{grid-template-columns:minmax(0,1fr);overflow:auto}.pol-form,.pol-ver{overflow:visible!important}}' +
    '.pol-form{overflow:auto;padding:14px;border-right:1px solid #DCE3E8;background:#fff;display:flex;flex-direction:column;gap:14px}' +
    '.pol-form h3{margin:0;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#5B6B76}.pol-paso{display:flex;flex-direction:column;gap:8px}' +
    '.pol-form label{font-size:12.5px;color:#334155;display:flex;flex-direction:column;gap:3px}.pol-form input[type=text],.pol-form input[type=number],.pol-form input[type=date],.pol-form select{padding:7px 9px;border:1px solid #C9D3DA;border-radius:8px;font-size:13.5px;color:#0B2A3A;background:#fff;width:100%}' +
    '.pol-dos{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}.pol-form input,.pol-form select,.pol-form textarea{min-width:0;max-width:100%}' +
    '.pol-niv{display:flex;flex-direction:column;gap:6px}.pol-niv button{display:block;text-align:left;border:1.5px solid #DCE3E8;background:#fff;border-radius:10px;padding:8px 10px;cursor:pointer;color:#0B2A3A}' +
    '.pol-niv button.on{border-color:#F5B700;background:#FFF8DD}.pol-niv b{font-size:13.5px}.pol-niv small{display:block;color:#5B6B76;font-size:12px;margin-top:2px}.pol-rec{background:#0B2A3A;color:#fff;font-size:10.5px;padding:1px 7px;border-radius:999px;margin-left:6px;vertical-align:1px}' +
    '.pol-chips{display:flex;flex-wrap:wrap;gap:6px}.pol-chips label{flex-direction:row;align-items:center;gap:6px;border:1px solid #D5DEE4;border-radius:999px;padding:5px 10px;cursor:pointer;font-size:12.5px;background:#fff}' +
    '.pol-chips label.on{background:#0B2A3A;color:#fff;border-color:#0B2A3A}.pol-chips label{position:relative}.pol-chips input{position:absolute;opacity:0;pointer-events:none;width:1px;height:1px}' +
    '.pol-chk{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;font-size:12.5px}.pol-chk li.no{color:#B45309}' +
    '.pol-info{font-size:12px;color:#475569;background:#EEF3F6;border-radius:8px;padding:8px 10px;line-height:1.45}' +
    '.pol-ver{overflow:auto;padding:18px;background:#CBD5E1}.pol-hoja{background:#fff;width:min(794px,100%);margin:0 auto 18px;padding:46px 54px;box-shadow:0 8px 26px rgba(0,0,0,.18);font-family:Georgia,"Times New Roman",serif;color:#111;font-size:14px;line-height:1.55}' +
    '@media(max-width:600px){.pol-hoja{padding:24px 18px;font-size:13px}}' +
    '.pol-hoja h1{font-family:Arial,sans-serif;font-size:18px;text-align:center;margin:6px 0 2px;letter-spacing:.02em}.pol-hoja .emp{text-align:center;font-family:Arial,sans-serif;font-size:13px;color:#333;margin:0 0 18px}' +
    '.pol-hoja h2{font-family:Arial,sans-serif;font-size:14px;margin:18px 0 8px}.pol-hoja ol,.pol-hoja ul{padding-left:22px;margin:8px 0 12px}.pol-hoja li{margin-bottom:5px}' +
    '.pol-hoja table{width:100%;border-collapse:collapse;border:1px solid #999;font-family:Arial,sans-serif;font-size:12px;margin:0 0 14px;background:#fff}.pol-hoja td,.pol-hoja th{border:1px solid #999;padding:4px 6px;text-align:left;vertical-align:top;color:#111;background:#fff}' +
    '.pol-hoja th{background:#eee;text-transform:none;letter-spacing:0;font-weight:700;font-size:12px}' +
    '.pol-form .pol-aud{flex-direction:row;align-items:flex-start;gap:8px;font-size:13px}.pol-form .pol-aud input{width:auto;margin:2px 0 0;flex:0 0 auto}' +
    '.pol-hoja .logo{text-align:center}.pol-hoja .logo img{max-height:56px;max-width:180px}.pol-hoja .nota{font-size:12px;color:#444;font-style:italic}' +
    '.pol-hoja .fir{margin-top:46px;text-align:center;font-family:Arial,sans-serif;font-size:13px}.pol-hoja .fir .ln{width:260px;border-top:1px solid #111;margin:0 auto 4px}.pol-hoja .lug{text-align:right;font-family:Arial,sans-serif;font-size:13px;margin-top:16px}' +
    '.pol-hoja .corte{border-top:1px dashed #94A3B8;margin:28px -54px;position:relative}.pol-hoja .corte span{position:absolute;right:8px;top:-9px;background:#fff;color:#64748B;font-size:11px;font-family:Arial,sans-serif;padding:0 4px}' +
    '.pol-pie{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:flex-end;padding:9px 14px;background:#fff;border-top:1px solid #DCE3E8}.pol-pie .msg{margin-right:auto;font-size:12.5px}' +
    '.pol-b{border:1px solid #C9D3DA;background:#fff;color:#0B2A3A;padding:8px 13px;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer}.pol-b.pri{background:#F5B700;border-color:#E0A800}.pol-b:disabled{opacity:.5;cursor:not-allowed}' +
    '.pol-cab .pol-b{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.25);color:#fff}';
  document.head.appendChild(st);
}

function abrirPolitica(caja){
  _polCss();
  /* 19/12/2026 · también como pestaña de «Gestión SIG» (dentro de la página, no encima) */
  POL.caja = (caja && caja.nodeType === 1) ? caja : null;
  var guardado = _polLeer() || {};
  var o = (typeof YO === 'object' && YO && YO.obra) || {};
  POL.d = Object.assign({ tipo:'sst', nivel:'', razon:'', ruc:o.ruc || '', act:'', alcance:'', lugar:'Lima', fecha:_polHoy(), firNom:'', firCar:'Gerente General',
    trab:'', sector:(typeof sectorObraP === 'function' ? sectorObraP() : 'construccion'), areas:['produccion'], extras:null, audita:false, cod:'SST-POL-01', ver:'01', logo:null }, guardado);
  POL.d.fecha = guardado.fecha || _polHoy();
  var m = document.getElementById('pol-modal');
  if(POL.caja){ if(m && !POL.caja.contains(m)) m.remove(); POL.caja.insertAdjacentHTML('beforeend', '<div id="pol-modal" class="pol-inline"></div>'); m = document.getElementById('pol-modal'); }
  else if(!m || m.classList.contains('pol-inline')){ if(m) m.remove(); m = document.createElement('div'); m.id = 'pol-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Política de SST'); document.body.appendChild(m); }
  m.hidden = false;
  _polPintar();
  /* lo que la obra ya sabe: la razón social, la actividad y el logo del empleador */
  if(typeof empleadorP === 'function') empleadorP().then(function(em){
    if(!em) return; var d = POL.d, cambio = false;
    if(!d.razon && em.razon){ d.razon = em.razon; cambio = true; }
    if(!d.act && em.act){ d.act = em.act; cambio = true; }
    if(em.logo){ d.logo = em.logo; cambio = true; }
    if(cambio){ _polPintar(); }
  }, function(){});
  if(!POL.d.alcance && typeof nombreObraP === 'function'){ var no = nombreObraP(); if(no){ POL.d.alcance = 'todas sus sedes y obras, incluida ' + no; } }
}
function cerrarPolitica(){ var m = document.getElementById('pol-modal'); if(m) m.hidden = true; }

function _polPintar(){
  var d = POL.d, rec = polRecomendado(d), sst = !d.tipo || d.tipo === 'sst';
  if(!d.nivel) d.nivel = rec;
  if(!Array.isArray(d.extras)) d.extras = POL_EXTRAS_DEF[d.nivel].slice();
  var m = document.getElementById('pol-modal'), foco = document.activeElement && document.activeElement.id;
  var inp = function(id, lab, val, ph, tipo){ return '<label for="pol-' + id + '">' + lab + '<input type="' + (tipo || 'text') + '" id="pol-' + id + '" data-k="' + id + '" value="' + _polE(val == null ? '' : val) + '"' + (ph ? ' placeholder="' + _polE(ph) + '"' : '') + '></label>'; };
  var chips = function(lista, sel, grupo){ return '<div class="pol-chips">' + lista.map(function(x){ var on = sel.indexOf(x[0]) > -1;
    return '<label class="' + (on ? 'on' : '') + '"><input type="checkbox" data-g="' + grupo + '" value="' + x[0] + '"' + (on ? ' checked' : '') + '>' + _polE(x[1]) + '</label>'; }).join('') + '</div>'; };
  m.innerHTML = '<div class="pol-caja">' +
    '<div class="pol-cab"><div><b>📜 Política · ' + _polE(polTipo(d.tipo).t) + '</b><small>' + _polE(polTipo(d.tipo).base) + ' · se ve en vivo a la derecha</small></div>' +
      (POL.caja ? '' : '<button type="button" class="pol-b" data-pol="cerrar" aria-label="Cerrar">✕ Cerrar</button>') + '</div>' +
    '<div class="pol-main"><div class="pol-form">' +
      '<div class="pol-paso"><h3>¿Qué política vas a hacer?</h3><label for="pol-tipo">Política<select id="pol-tipo" data-k="tipo">' +
        POL_TIPOS.map(function(t){ return '<option value="' + t.k + '"' + ((d.tipo || 'sst') === t.k ? ' selected' : '') + '>' + _polE(t.t) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="pol-paso"><h3>1 · Tu empresa</h3>' + inp('razon', 'Razón social', d.razon, 'Constructora Ejemplo S.A.C.') +
        '<div class="pol-dos">' + inp('ruc', 'RUC', d.ruc, '20…') + inp('trab', 'N.° de trabajadores', d.trab, 'Ej.: 45', 'number') + '</div>' +
        inp('act', 'A qué se dedica', d.act, 'la ejecución de obras de edificación') +
        (sst ? '<label for="pol-sector">Sector<select id="pol-sector" data-k="sector">' + Object.keys(POL_SECTORES).map(function(k){ return '<option value="' + k + '"' + (d.sector === k ? ' selected' : '') + '>' + _polE(POL_SECTORES[k].t.charAt(0).toUpperCase() + POL_SECTORES[k].t.slice(1)) + '</option>'; }).join('') + '</select></label>' +
        '<div><span style="font-size:12.5px;color:#334155">Sus áreas</span>' + chips(POL_AREAS, d.areas || [], 'areas') + '</div>' : '') +
        '<label class="pol-aud"><input type="checkbox" id="pol-audita" data-k="audita"' + (d.audita ? ' checked' : '') + '><span>Me van a auditar (ISO 45001, el cliente o SUNAFIL)</span></label></div>' +
      '<div class="pol-paso"><h3>2 · El modelo</h3><div class="pol-niv">' + POL_NIVELES.map(function(n){
        return '<button type="button" data-niv="' + n.k + '" class="' + (d.nivel === n.k ? 'on' : '') + '" aria-pressed="' + (d.nivel === n.k) + '"><b>' + n.t + '</b>' + (rec === n.k ? '<span class="pol-rec">Recomendado</span>' : '') + '<small>' + n.s + '</small></button>'; }).join('') + '</div></div>' +
      (sst ? '<div class="pol-paso"><h3>3 · Compromisos que suma</h3>' + chips(POL_EXTRAS, d.extras, 'extras') + '</div>' : '') +
      '<div class="pol-paso"><h3>' + (sst ? '4' : '3') + ' · Firma y fecha</h3>' + inp('firNom', 'Quién firma (el empleador o su representante de mayor rango)', d.firNom, 'Nombre y apellidos') +
        '<div class="pol-dos">' + inp('firCar', 'Cargo', d.firCar) + inp('fecha', 'Fecha', d.fecha, '', 'date') + '</div>' +
        '<div class="pol-dos">' + inp('lugar', 'Lugar', d.lugar) + (d.nivel === 'experta' ? inp('cod', 'Código', d.cod) : '') + '</div>' +
        (d.nivel === 'experta' ? '<div class="pol-dos">' + inp('ver', 'Versión', d.ver) + '<span></span></div>' : '') +
        (d.nivel !== 'simple' ? inp('alcance', 'Dónde aplica', d.alcance, 'todas sus sedes y obras') : '') + '</div>' +
      '<div class="pol-paso"><h3>' + (sst ? 'Lo que pide el art. 22' : 'Lo que debe tener') + '</h3><ul class="pol-chk">' + polRevisar(d).map(function(r){ return '<li class="' + (r[0] ? '' : 'no') + '">' + (r[0] ? '✅ ' : '⚠️ ') + _polE(r[1]) + '</li>'; }).join('') +
        '<li>📣 Después: difúndela (con firma de los trabajadores) y publícala en el periódico mural con QR.</li></ul></div>' +
      '<p class="pol-info">La Política Nacional de SST al 2030 (D.S. N.° 018-2021-TR) se actualizó con la <b>R.M. N.° 389-2026-TR</b> (15/12/2026): cambió la ficha del servicio de difusión y las fichas de sus indicadores. No cambió sus objetivos prioritarios ni lo que debe tener la política de tu empresa (arts. 22 y 23 de la Ley N.° 29783).</p>' +
    '</div><div class="pol-ver" id="pol-vista">' + _polHTML(d) + '</div></div>' +
    '<div class="pol-pie"><span class="msg" id="pol-msg"></span>' +
      '<button type="button" class="pol-b" data-pol="word">⬇ Word</button><button type="button" class="pol-b" data-pol="pdf">⬇ PDF</button>' +
      '<button type="button" class="pol-b pri" data-pol="guardar">☁️ Guardar en Documentos</button></div></div>';
  if(foco){ var f = document.getElementById(foco); if(f){ f.focus(); try{ var v = f.value; if(f.type === 'text'){ f.setSelectionRange(v.length, v.length); } }catch(e){} } }
  _polEventos(m);
}
function _polRefrescar(){ var v = document.getElementById('pol-vista'); if(v) v.innerHTML = _polHTML(POL.d); _polGuardar();
  var ul = document.querySelector('#pol-modal .pol-chk'); if(ul){ ul.innerHTML = polRevisar(POL.d).map(function(r){ return '<li class="' + (r[0] ? '' : 'no') + '">' + (r[0] ? '✅ ' : '⚠️ ') + _polE(r[1]) + '</li>'; }).join('') + '<li>📣 Después: difúndela (con firma de los trabajadores) y publícala en el periódico mural con QR.</li>'; } }
function _polEventos(m){
  m.oninput = function(ev){ var k = ev.target.getAttribute('data-k'); if(!k || ev.target.type === 'checkbox' || k === 'tipo' || k === 'sector') return; POL.d[k] = ev.target.value; if(k === 'trab'){ _polGuardar(); _polPintar(); return; } _polRefrescar(); };
  m.onchange = function(ev){
    var t = ev.target, g = t.getAttribute('data-g'), k = t.getAttribute('data-k');
    if(g){ var L = POL.d[g] = (POL.d[g] || []).filter(function(x){ return x !== t.value; }); if(t.checked) L.push(t.value); t.parentNode.classList.toggle('on', t.checked); _polRefrescar(); return; }
    if(k === 'audita'){ POL.d.audita = t.checked; if(t.checked){ POL.d.nivel = 'experta'; POL.d.extras = POL_EXTRAS_DEF.experta.slice(); } _polGuardar(); _polPintar(); return; }
    if(k === 'sector'){ POL.d.sector = t.value; _polGuardar(); _polPintar(); }
    if(k === 'tipo'){ var viejo = polTipo(POL.d.tipo); POL.d.tipo = t.value; if(!POL.d.cod || POL.d.cod === viejo.cod) POL.d.cod = polTipo(t.value).cod; _polGuardar(); _polPintar(); }
  };
  m.onclick = function(ev){
    var n = ev.target.closest('[data-niv]'); if(n){ POL.d.nivel = n.getAttribute('data-niv'); POL.d.extras = POL_EXTRAS_DEF[POL.d.nivel].slice(); _polGuardar(); _polPintar(); return; }
    var b = ev.target.closest('[data-pol]'); if(!b) return; var a = b.getAttribute('data-pol');
    if(a === 'cerrar') return cerrarPolitica();
    if(a === 'word') return polWord();
    if(a === 'pdf') return polPdf().then(function(blob){ _polBajar(blob, _polNombre() + '.pdf'); _polMsg('PDF listo.'); }, function(e){ _polMsg('No se pudo armar el PDF: ' + e, true); });
    if(a === 'guardar') return polGuardarDocs(b);
  };
}
function _polMsg(t, mal){ var e = document.getElementById('pol-msg'); if(e){ e.textContent = t; e.style.color = mal ? '#B91C1C' : '#15803D'; } }
function _polNombre(){ return 'Politica_' + ({ sst:'SST', sig:'SIG', alcohol:'Alcohol_y_Drogas', antisoborno:'Antisoborno', ambiente:'Ambiental', calidad:'Calidad', hostigamiento:'Hostigamiento_Sexual', vial:'Seguridad_Vial' }[POL.d.tipo || 'sst'] || 'SST') + '_' + String(POL.d.razon || 'empresa').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) + '_' + String(POL.d.fecha || '').replace(/-/g, ''); }
function _polBajar(blob, nombre){ if(typeof bajarBlob === 'function') return bajarBlob(blob, nombre); var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1500); }

/* la hoja, en HTML (la vista y el Word) */
function _polHTML(d){
  var B = d.__b || polArmar(d), h = '<div class="pol-hoja">' + (d.logo ? '<div class="logo"><img src="' + _polE(d.logo) + '" alt="Logo"></div>' : '');
  B.forEach(function(b){
    if(b.k === 'control') h += '<table><tr>' + b.filas.map(function(f){ return '<th>' + _polE(f[0]) + '</th>'; }).join('') + '</tr><tr>' + b.filas.map(function(f){ return '<td>' + _polE(f[1]) + '</td>'; }).join('') + '</tr></table>';
    else if(b.k === 'tit') h += '<h1>' + _polE(b.t) + '</h1>';
    else if(b.k === 'emp') h += '<p class="emp">' + _polE(b.t) + '</p>';
    else if(b.k === 'p') h += '<p>' + _polE(b.t) + '</p>';
    else if(b.k === 'nota') h += '<p class="nota">' + _polE(b.t) + '</p>';
    else if(b.k === 'h2') h += '<h2>' + _polE(b.t) + '</h2>';
    else if(b.k === 'lista') h += (b.bul ? '<ul>' : '<ol>') + b.l.map(function(x){ return '<li>' + _polE(x) + '</li>'; }).join('') + (b.bul ? '</ul>' : '</ol>');
    else if(b.k === 'firma') h += '<p class="lug">' + _polE((b.lugar ? b.lugar + ', ' : '') + b.fecha) + '</p><div class="fir"><div class="ln"></div><b>' + _polE(b.nom || '[Nombre de quien firma]') + '</b><br>' + _polE(b.car) + '<br>' + _polE(String(d.razon || '')) + '</div>';
    else if(b.k === 'salto') h += '<div class="corte"><span>página 2</span></div>';
    else if(b.k === 'tabla') h += '<table><tr>' + b.cab.map(function(c){ return '<th>' + _polE(c) + '</th>'; }).join('') + '</tr>' + b.filas.map(function(f){ return '<tr>' + f.map(function(c){ return '<td>' + _polE(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
  });
  return h + '</div>';
}
function polWord(){
  var html = _polHTML(POL.d).replace('<div class="corte"><span>página 2</span></div>', '<br clear=all style="page-break-before:always">');
  var doc = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>' + _polE(POL.d.__tit || polTipo(POL.d.tipo).tit) + '</title>' +
    '<style>body{font-family:Georgia,serif;font-size:12pt;line-height:1.5}h1{font-family:Arial;font-size:15pt;text-align:center}.emp{text-align:center;font-family:Arial}h2{font-family:Arial;font-size:12pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:3pt 5pt;font-family:Arial;font-size:9.5pt}th{background:#eee}.fir{text-align:center;margin-top:40pt;font-family:Arial}.lug{text-align:right;font-family:Arial}.logo{text-align:center}.nota{font-style:italic;font-size:10pt}.ln{display:none}</style></head><body>' +
    html.replace('<div class="fir">', '<div class="fir"><p>_______________________________</p>') + '</body></html>';
  _polBajar(new Blob(['\ufeff' + doc], { type:'application/msword' }), _polNombre() + '.doc');
  _polMsg('Word listo.');
}
/* el PDF, con jsPDF (viene dentro de evaluaciones-pdf.js, el mismo de la app) */
function _polJsPdf(){
  if(window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
  var p = (typeof cargarEvPDF === 'function') ? cargarEvPDF() : Promise.reject('sin_lib');
  return p.then(function(){ if(window.jspdf && window.jspdf.jsPDF) return window.jspdf.jsPDF; throw 'sin_lib'; });
}
function polPdf(){
  return _polJsPdf().then(function(J){
    var d = POL.d, B = polArmar(d), doc = new J({ unit:'mm', format:'a4' }), W = 210, M = 22, y = 20, an = W - 2 * M;
    var nueva = function(){ doc.addPage(); y = 20; };
    var fs = { simple:11.5, intermedia:11, compleja:10.5 }[d.nivel] || 10, lh = fs * 0.44;   /* concisa: que la política entre en una hoja */
    var cabe = function(h){ if(y + h > 280) nueva(); };
    if(d.logo){ try{ var fmt = /png/i.test(d.logo.slice(0, 30)) ? 'PNG' : 'JPEG', pr = doc.getImageProperties(d.logo), hh = 16, ww = Math.min(60, pr.width * hh / pr.height); doc.addImage(d.logo, fmt, (W - ww) / 2, y, ww, hh); y += hh + 4; }catch(e){} }
    var tabla = function(cab, filas, anchos){
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
      var fila = function(cs, neg){
        var ls = cs.map(function(c, i){ return doc.splitTextToSize(String(c), anchos[i] - 3); }), h = Math.max.apply(null, ls.map(function(l){ return l.length; })) * 3.8 + 2.4;
        cabe(h); var x = M;
        cs.forEach(function(c, i){ if(neg){ doc.setFillColor(235, 235, 235); doc.rect(x, y, anchos[i], h, 'FD'); } else doc.rect(x, y, anchos[i], h);
          doc.setFont('helvetica', neg ? 'bold' : 'normal'); doc.text(ls[i], x + 1.5, y + 3.8); x += anchos[i]; });
        y += h;
      };
      doc.setDrawColor(150); if(cab) fila(cab, true); filas.forEach(function(f){ fila(f, false); }); y += 4;
    };
    B.forEach(function(b){
      if(b.k === 'control'){ var aw = an / b.filas.length, a4 = b.filas.map(function(){ return aw; }); tabla(b.filas.map(function(f){ return f[0]; }), [b.filas.map(function(f){ return f[1]; })], a4); }
      else if(b.k === 'tit'){ doc.setFont('helvetica', 'bold'); doc.setFontSize(14); var lt = doc.splitTextToSize(b.t, an); doc.text(lt, W / 2, y + 4, { align:'center' }); y += lt.length * 6 + 2; }
      else if(b.k === 'emp'){ doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.text(b.t, W / 2, y + 2, { align:'center' }); y += 10; }
      else if(b.k === 'p' || b.k === 'nota'){ doc.setFont('times', b.k === 'nota' ? 'italic' : 'normal'); doc.setFontSize(b.k === 'nota' ? 9.5 : fs); var l = doc.splitTextToSize(b.t, an); cabe(l.length * lh); doc.text(l, M, y + 4); y += l.length * lh + 3; }
      else if(b.k === 'h2'){ cabe(12); doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text(b.t, M, y + 5); y += 9; }
      else if(b.k === 'lista'){ doc.setFont('times', 'normal'); doc.setFontSize(b.bul ? 10.5 : fs);
        b.l.forEach(function(x, i){ var l2 = doc.splitTextToSize(x, an - 8); cabe(l2.length * lh + 1.2); doc.text(b.bul ? '•' : (i + 1) + '.', M + 1, y + 4); doc.text(l2, M + 8, y + 4); y += l2.length * lh + 1.3; }); y += 2; }
      else if(b.k === 'firma'){ cabe(40); doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.text((b.lugar ? b.lugar + ', ' : '') + b.fecha, W - M, y + 6, { align:'right' }); y += 24;
        doc.setDrawColor(20); doc.line(W / 2 - 35, y, W / 2 + 35, y); doc.setFont('helvetica', 'bold'); doc.text(b.nom || '[Nombre de quien firma]', W / 2, y + 5, { align:'center' });
        doc.setFont('helvetica', 'normal'); doc.text(b.car, W / 2, y + 10, { align:'center' }); if(d.razon) doc.text(String(d.razon), W / 2, y + 15, { align:'center' }); y += 20; }
      else if(b.k === 'salto') nueva();
      else if(b.k === 'tabla') tabla(b.cab, b.filas, [40, an - 40 - 38, 38]);
    });
    var np = doc.getNumberOfPages();
    for(var i = 1; i <= np; i++){ doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(120); doc.text((d.__pie || (d.tipo && d.tipo !== 'sst' ? 'Política · ' + polTipo(d.tipo).t : 'Política de SST')) + ' · ' + String(d.razon || '') + (np > 1 ? ' · Página ' + i + ' de ' + np : ''), W / 2, 290, { align:'center' }); doc.setTextColor(0); }
    return doc.output('blob');
  });
}
function polGuardarDocs(b){
  if(typeof YO !== 'object' || !YO || !YO.obra || typeof subirArchivoP !== 'function' || typeof sbPostP !== 'function'){ _polMsg('Entra a tu obra para guardarla en Documentos. Mientras, descárgala en PDF.', true); return; }
  if(!String(POL.d.firNom || '').trim()){ _polMsg('Escribe quién la firma: la ley pide que la firme el empleador o su representante de mayor rango.', true); return; }
  b.disabled = true; _polMsg('Guardando…');
  var T = polTipo(POL.d.tipo);
  var nombre = (T.k === 'sst' ? 'Política de SST' : 'Política · ' + T.t) + (POL.d.nivel === 'experta' ? ' ' + (POL.d.cod || '') + ' v' + (POL.d.ver || '01') : '') + ' · ' + _polFecha(POL.d.fecha);
  polPdf().then(function(blob){
    var f = new File([blob], _polNombre() + '.pdf', { type:'application/pdf' });
    return subirArchivoP('docs', f);
  }).then(function(url){
    return sbPostP('sst_doc', { empresa:YO.obra.id, hoja:T.hoja, nombre:nombre, url:url, nota:'Modelo ' + POL.d.nivel + ' · firma: ' + String(POL.d.firNom || '').trim() });
  }).then(function(){
    _polMsg('Guardada en Documentos → ' + (T.hoja === 'pol-hostigamiento' ? 'Política contra el hostigamiento sexual' : 'Políticas') + '. Ya aparece en su cartel QR.');
    if(typeof cargarDocs === 'function') try{ cargarDocs(); }catch(e){}
  }, function(e){ _polMsg('No se pudo guardar (' + e + '). Descárgala en PDF y súbela a «Políticas».', true); }).then(function(){ b.disabled = false; });
}
window.abrirPolitica = abrirPolitica;
