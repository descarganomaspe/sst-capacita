/* ══ 23/12/2026 · EXPEDIENTE K.3 PARA LICITACIONES DE OBRA ═══════════════════════════════════════════════════════════
   Marcelo (foto de un aviso de la competencia): «prosigue con el trabajo de K3». En las bases de obras, el factor
   «Seguridad y salud» trae la práctica K.3 «Uso de tecnología para la seguridad»; cada entidad dice en sus bases cómo se
   acredita (constancia del proveedor, contrato o licencia, capturas, reporte de uso, plan de uso). Aquí se arma el
   expediente con lo que la empresa ya hace en OBRASST:
     1. Constancia de uso: la emite OBRASST como proveedor, con las cifras reales de la cuenta y un QR que la entidad
        verifica en obrasstapp.com/k3.html (sql/2026-12-23g-k3.sql: sst_k3_emitir / sst_k3_verificar).
     2. Ficha técnica de la herramienta.
     3. Reporte de uso por mes.
     4. Plan de uso en la obra que se licita (lo firma el postor).
   No promete puntaje: el puntaje lo dan las bases de cada proceso. Sin nombres de trabajadores: solo cifras. */
var K3 = { lista:null, ult:null };
var K3_MOD = [
  ['ats', 'ATS digitales (análisis de trabajo seguro)'],
  ['asist', 'Capacitaciones y charlas con asistencia digital'],
  ['marca', 'Asistencias registradas con firma o QR'],
  ['induccion', 'Inducciones registradas'],
  ['difusion', 'Difusiones de documentos con firma'],
  ['insp', 'Inspecciones de seguridad'],
  ['equipo', 'Inspecciones de equipos con código QR'],
  ['reporte', 'Reportes de actos y condiciones con foto'],
  ['epp', 'Entregas de EPP con firma'],
  ['petar', 'PETAR (trabajos de alto riesgo)'],
  ['bloqueo', 'Bloqueos y etiquetados registrados'],
  ['tareo', 'Marcas de ingreso y salida con QR'],
  ['apertura', 'Aperturas de labores'],
  ['obs', 'Observaciones entre la principal y sus subcontratas'],
  ['alarma', 'Alarmas y simulacros'],
  ['accidente', 'Incidentes y accidentes registrados'],
  ['doc', 'Documentos del sistema de gestión cargados']
];
var K3_PLAN = { ssoma:'SSOMA', gestion:'Gestión SST', central:'Control de contratistas', corporativo:'Corporativo' };
/* lo que la herramienta hace: solo lo que OBRASST tiene hoy */
var K3_FICHA = [
  ['Plataforma', 'App para celular y sistema web (obrasstapp.com) con la misma cuenta y los mismos datos.'],
  ['Registros en campo', 'ATS, inspecciones, reportes de actos y condiciones, PETAR, bloqueo y etiquetado, entrega de EPP: con foto, fecha, hora y firma en el celular.'],
  ['Capacitación', 'Charlas, capacitaciones, inducciones y difusiones con asistencia por firma o por código QR, y su registro descargable.'],
  ['Equipos', 'Código QR por equipo o herramienta con su checklist de inspección y su historial.'],
  ['Sin señal', 'Lo que se registra sin señal queda guardado en el celular y se envía solo cuando vuelve la conexión.'],
  ['Subcontratas', 'Apertura de labores diaria, observaciones con plazo y levantamiento con foto, staff y chat de coordinación de la obra.'],
  ['Alertas', 'Avisos al celular del equipo: alarmas, simulacros, vencimientos y pendientes asignados a una persona.'],
  ['Documentos', 'Sistema de gestión (políticas, RISST, IPERC, PETS, programas) en carpetas, con matriz de documentos y PDF verificables por su huella.'],
  ['Acceso', 'Cada persona entra con su propia cuenta; el jefe de la empresa decide quién está en el equipo.']
];
var K3_PLANUSO = [
  ['ATS digital', 'Antes de cada tarea, por cuadrilla, en el frente de trabajo', 'Diario'],
  ['Charla de inicio de jornada con asistencia digital', 'Todo el personal de la obra', 'Diario'],
  ['Inspecciones de seguridad', 'Frentes de trabajo, orden y limpieza, protecciones colectivas', 'Semanal'],
  ['Reportes de actos y condiciones', 'Cualquier trabajador o supervisor, con foto y plazo de cierre', 'Permanente'],
  ['Entrega de EPP con firma', 'Cada entrega o reposición, con su registro por trabajador', 'Cada entrega'],
  ['PETAR', 'Trabajos en altura, en caliente, espacios confinados, izaje y excavaciones', 'Cada trabajo'],
  ['Equipos con código QR', 'Inspección de equipos y herramientas antes de su uso', 'Según el equipo'],
  ['Inducción y capacitaciones', 'Personal nuevo y programa de capacitación de la obra', 'Según programa']
];
function _k3E(s){ return (typeof esc === 'function') ? esc(s) : String(s == null ? '' : s); }
function _k3F(d){ var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || '')); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
function _k3Hoy(){ var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
function _k3Menos(dias){ var d = new Date(); d.setDate(d.getDate() - dias); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
function _k3Url(cod){ return 'https://obrasstapp.com/k3.html?c=' + encodeURIComponent(cod); }
var K3_MOTIVO = { sin_plan:'La constancia se emite con SSOMA, Gestión SST, Control de contratistas o Corporativo vigente. Revisa «Mi plan».', periodo:'Revisa las fechas del periodo.',
  periodo_largo:'El periodo puede ser de hasta un año.', muchas:'Ya se emitieron muchas constancias hoy. Vuelve mañana.',
  sin_uso:'En ese periodo no hay registros en OBRASST. Elige un periodo en el que la obra haya usado la app o la web.',
  no_eres_de_la_obra:'Esta cuenta no es del equipo de esta empresa.', sin_sesion:'Vuelve a entrar a tu cuenta.' };


/* ══ 23/12/2026 (2) · Marcelo: «mejóralo mucho más: qué necesita el usuario, cómo lo sube, cuándo, por qué, cuánto…
   tipo mapa de flujo». La vista ahora es una guía paso a paso: el camino completo (de usar OBRASST en la obra a cumplir
   el plan si se gana), lo que hace falta (revisado solo con la cuenta), cómo saldría la constancia antes de emitirla
   (sst_k3_previa), qué piden las bases (decide qué hojas lleva el PDF), cómo se sube y las preguntas de siempre.
   Lo de la Pladicop y la subsanación es lo general de la Ley 32069 y su reglamento: siempre manda lo que digan las bases. */
var K3_PASOS = [
  { n:1, t:'Usa OBRASST en tus obras', c:'Desde ya, todas las semanas', d:'OBRASST', x:'Registra ATS, charlas, inspecciones, EPP y PETAR en la app. La constancia solo muestra lo que ya está registrado.' },
  { n:2, t:'Lee las bases integradas', c:'Al salir la convocatoria y al integrarse las bases', d:'Pladicop', x:'Busca el factor «Seguridad y salud» y la práctica K.3: qué herramientas acepta la entidad, qué documentos pide y cuántos puntos da.' },
  { n:3, t:'Revisa cómo saldría tu constancia', c:'Una o dos semanas antes de presentar', d:'OBRASST', x:'Mira tus cifras del periodo. Si algún registro clave sale bajo, todavía estás a tiempo de ponerte al día en la obra.' },
  { n:4, t:'Emite el expediente', c:'La misma semana en que presentas', d:'OBRASST', x:'Marca lo que piden tus bases y descarga el PDF: constancia con QR, ficha técnica, reporte, muestra de registros, plan de uso y declaración jurada.' },
  { n:5, t:'Firma y arma tu oferta', c:'Antes del cierre de presentación', d:'Tu oficina', x:'El representante legal firma el plan de uso y la declaración. Une el expediente con el resto de la oferta, en el orden de las bases.' },
  { n:6, t:'Presenta la oferta', c:'Dentro del plazo del cronograma', d:'Pladicop', x:'Sube la oferta completa. Lo que no va en la oferta, en general, no se agrega después: la subsanación es para errores de forma.' },
  { n:7, t:'La entidad verifica', c:'En la evaluación de ofertas', d:'obrasstapp.com/k3', x:'El evaluador escanea el QR o escribe el código: ve la empresa, el RUC, el periodo, las cifras y si la constancia está vigente.' },
  { n:8, t:'Si ganas: cumple el plan', c:'Durante toda la ejecución', d:'La obra', x:'Lo ofrecido se cumple en obra. Sigue registrando y emite una constancia nueva cuando la supervisión pida sustento.' }
];
var K3_CLAVE = ['ats', 'asist', 'insp', 'reporte', 'epp', 'petar'];   /* lo que casi toda obra tiene y se ve en una constancia */
var K3_PIDE = [
  ['ficha', 'Ficha técnica de la herramienta', 'Qué hace OBRASST: lo pide la entidad que quiere saber qué «herramienta digital» usas.', true],
  ['reporte', 'Reporte de uso por mes', 'Las cifras mes a mes del periodo: muestra que el uso es constante, no de una semana.', true],
  ['muestra', 'Muestra de registros', 'Hasta 30 registros con su fecha, tipo y referencia: sirve cuando piden «capturas» o «evidencias».', true],
  ['plan', 'Plan de uso en la obra', 'Cómo vas a usar la herramienta en la obra que licitas, con frecuencia y responsable. Lo firma el postor.', true],
  ['dj', 'Declaración jurada del postor', 'Para las bases que piden que el postor declare bajo juramento el uso de la herramienta.', false]
];
var K3_PREG = [
  ['¿Por qué me sirve?', 'Porque en las bases de obras el factor «Seguridad y salud» puede dar puntaje por usar tecnología en la seguridad (práctica K.3), y esos puntos se suman a los de los demás factores. Además, deja ordenado lo que igual tienes que registrar por la Ley 29783.'],
  ['¿Cuántos puntos da?', 'Lo fija cada entidad en sus bases. En el tablero de factores de evaluación para obras, «Seguridad y salud» figura con un tope de hasta 15 puntos, que la entidad reparte entre las prácticas que elige (certificación, propuesta de seguridad, uso de tecnología). El número de tu proceso está en tus bases integradas.'],
  ['¿Emitirla tiene costo aparte?', 'No. El expediente forma parte de SSOMA, Gestión SST, Control de contratistas y Corporativo: emites uno por cada proceso al que te presentas. El plan debe estar vigente el día que lo emites.'],
  ['¿Qué puede comprobar el comité de selección?', 'Que el documento es de tu empresa y que el uso está registrado: la constancia lleva RUC, periodo, cantidad de registros por tipo y un QR que abre esos mismos datos en la página de OBRASST. Si lo acepta y cuántos puntos da lo deciden las bases y el comité.'],
  ['¿Cuánto tiempo de uso necesito?', 'OBRASST no pone un mínimo: muestra lo que hay. Lo recomendable es un periodo de 3 a 6 meses con registros todas las semanas. Si la entidad pide un tiempo mínimo, está en sus bases.'],
  ['¿Cuándo la emito?', 'La misma semana en que presentas la oferta, para que las cifras estén al día. Puedes emitir las que necesites (hasta 20 por día) y anular las que no uses.'],
  ['¿Cómo la sube?', 'Como un PDF más de tu oferta. Firma el plan de uso y la declaración, únelo con el resto en el orden de las bases (Herramientas PDF → Unir, y Foliar si lo piden) y preséntalo en la Pladicop antes del cierre.'],
  ['¿Y si es un consorcio?', 'Cada integrante que use OBRASST emite su propia constancia con su cuenta. Las bases dicen qué integrantes deben acreditar la práctica.'],
  ['¿La entidad ve datos de mis trabajadores?', 'No. La constancia y la página de verificación muestran solo la empresa, el RUC, el plan, el periodo y las cifras. Sin nombres ni documentos de nadie.'],
  ['¿Y si me equivoqué de periodo o de proceso?', 'Anúlala aquí y emite otra. Quien verifique la anulada verá «Anulada».'],
  ['¿Qué pasa si después vence mi plan?', 'La constancia sigue siendo la misma, pero al verificarla se ve también si el plan sigue vigente hoy. Si ganas, necesitarás el plan activo para cumplir el plan de uso en la obra.']
];

function vistaK3(caja){
  cargando(caja);
  K3.desde = K3.desde || _k3Menos(182); K3.hasta = K3.hasta || _k3Hoy();
  K3.pide = K3.pide || { ficha:true, reporte:true, muestra:true, plan:true, dj:false };
  Promise.all([sbRpc('sst_k3_lista', { p_emp:YO.obra.id }), sbRpc('sst_k3_previa', { p_emp:YO.obra.id, p_desde:K3.desde, p_hasta:K3.hasta })]).then(function(r){
    if(!caja.isConnected) return;
    K3.lista = (r[0] && r[0].ok) ? (r[0].lista || []) : [];
    K3.previa = (r[1] && r[1].ok) ? r[1] : null;
    _k3Pintar(caja);
  }, function(){ fallo(caja); });
}
function _k3Css(){
  if($('k3-css')) return;
  var st = document.createElement('style'); st.id = 'k3-css';
  st.textContent = '.k3-mapa{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:22px 14px;counter-reset:k3;margin:6px 0 4px}' +
    '@media(max-width:1000px){.k3-mapa{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.k3-mapa{grid-template-columns:1fr}}' +
    '.k3-p{position:relative;background:#fff;border:1px solid var(--raya,#E3E8EC);border-radius:12px;padding:12px 12px 12px 14px;display:flex;flex-direction:column;gap:6px}' +
    '.k3-p:not(:last-child):after{content:"";position:absolute;right:-12px;top:26px;width:10px;height:10px;border-top:2px solid #9FB3C0;border-right:2px solid #9FB3C0;transform:rotate(45deg)}' +
    '@media(min-width:1001px){.k3-p:nth-child(4n):after{display:none}}@media(max-width:1000px) and (min-width:561px){.k3-p:nth-child(2n):after{display:none}}' +
    '@media(max-width:560px){.k3-p:not(:last-child):after{right:auto;left:22px;top:auto;bottom:-15px;transform:rotate(135deg)}}' +
    '.k3-p .k3-n{width:26px;height:26px;border-radius:50%;background:#0B2A3A;color:#fff;font-weight:700;font-size:13px;display:grid;place-items:center}' +
    '.k3-p.aqui{border-color:#F5B700;box-shadow:0 0 0 2px rgba(245,183,0,.35)}.k3-p.aqui .k3-n{background:#F5B700;color:#0B2A3A}' +
    '.k3-p b{font-size:14px;color:#0B2A3A;line-height:1.25}.k3-p small{font-size:12px;color:#62737F;line-height:1.35}' +
    '.k3-tag{display:inline-flex;gap:5px;flex-wrap:wrap}.k3-tag span{font-size:11px;font-weight:600;padding:2px 7px;border-radius:999px;background:#EEF2F5;color:#22323D}' +
    '.k3-tag span.d{background:#0B2A3A;color:#fff}' +
    '.k3-chk{list-style:none;margin:0;padding:0;display:grid;gap:8px}.k3-chk li{display:grid;grid-template-columns:24px 1fr;gap:10px;align-items:start;font-size:14px}' +
    '.k3-chk i{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:700;font-size:12px;color:#fff;background:#9FB3C0}' +
    '.k3-chk i.ok{background:#1E8E5A}.k3-chk i.mal{background:#C6323A}.k3-chk i.ojo{background:#B7791F}.k3-chk small{display:block;color:#62737F;font-size:12.5px}' +
    '.k3-uso{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}' +
    '.k3-u{border:1px solid var(--raya,#E3E8EC);border-radius:10px;padding:10px 12px;background:#fff;display:flex;justify-content:space-between;gap:10px;align-items:center}' +
    '.k3-u b{font-size:22px;font-variant-numeric:tabular-nums;color:#0B2A3A}.k3-u span{font-size:13px;line-height:1.3}.k3-u.no b{color:#9FB3C0}' +
    '.k3-pide{display:grid;gap:8px}.k3-pide label{display:grid;grid-template-columns:22px 1fr;gap:10px;align-items:start;border:1px solid var(--raya,#E3E8EC);border-radius:10px;padding:10px 12px;background:#fff;cursor:pointer;margin:0}' +
    '.k3-pide label small{display:block;color:#62737F;font-size:12.5px;font-weight:400}.k3-pide input{margin-top:3px}' +
    '.k3-preg details{border-bottom:1px solid var(--raya,#E3E8EC);padding:10px 2px}.k3-preg summary{cursor:pointer;font-weight:600;color:#0B2A3A}.k3-preg p{margin:8px 0 2px;font-size:14px;max-width:80ch}' +
    '.k3-sube{margin:0;padding-left:20px;display:grid;gap:8px;font-size:14px}.k3-res{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 0}';
  document.head.appendChild(st);
}
function _k3Nivel(n, semanas){ if(!n) return 'no'; return (n / Math.max(1, semanas) >= 1) ? 'ok' : 'ojo'; }
function _k3Pintar(caja){
  _k3Css();
  var P = K3.previa || {}, U = P.uso || {}, M = U.modulos || {}, L = K3.lista || [];
  var semanas = Math.max(1, Math.round(((new Date(K3.hasta)) - (new Date(K3.desde))) / (7 * 864e5)));
  var tipos = K3_MOD.filter(function(m){ return M[m[0]] && +M[m[0]].n > 0; }).length, total = +U.total || 0;
  var aqui = !P.vigente ? 1 : (total ? (L.some(function(x){ return !x.anulada; }) ? 5 : 3) : 1);
  var h = '<div class="aviso"><b>Sustenta la práctica K.3 con los registros de tu propia obra.</b> Factor «Seguridad y salud», práctica K.3 «Uso de tecnología para la seguridad»: tus ATS, charlas, inspecciones y PETAR se convierten en un expediente foliable, ' +
    'con periodo, cantidades y un QR que el comité de selección comprueba. La forma de acreditar y el puntaje los fijan las bases integradas de cada proceso.</div>';
  /* 1 · el mapa */
  h += '<div class="tarj" style="margin-top:14px"><div class="tarj-cab"><div><h2>El camino completo</h2><p class="sub">De la obra a la oferta y de vuelta a la obra. El paso resaltado es en el que estás.</p></div></div><div class="tarj-cuerpo"><div class="k3-mapa">' +
    K3_PASOS.map(function(p){ return '<div class="k3-p' + (p.n === aqui ? ' aqui' : '') + '"><div style="display:flex;gap:8px;align-items:center"><span class="k3-n">' + p.n + '</span><b>' + _k3E(p.t) + '</b></div>' +
      '<div class="k3-tag"><span class="d">' + _k3E(p.d) + '</span><span>' + _k3E(p.c) + '</span></div><small>' + _k3E(p.x) + '</small></div>'; }).join('') + '</div></div></div>';
  /* 2 · lo que necesitas */
  var it = function(est, t, s){ return '<li><i class="' + est + '">' + (est === 'ok' ? '✓' : (est === 'mal' ? '✕' : (est === 'neu' ? '•' : '!'))) + '</i><div>' + t + (s ? '<small>' + s + '</small>' : '') + '</div></li>'; };
  h += '<div class="tarj" style="margin-top:16px"><div class="tarj-cab"><div><h2>Lo que necesitas</h2><p class="sub">Lo de tu cuenta se revisa solo; lo demás lo tienes tú.</p></div></div><div class="tarj-cuerpo"><ul class="k3-chk">' +
    it(P.vigente ? 'ok' : 'mal', 'Plan vigente' + (P.vigente ? ': ' + _k3E(K3_PLAN[P.plan] || P.plan) : ' (SSOMA, Gestión SST, Control de contratistas o Corporativo)'), P.vigente ? (P.vence ? 'Hasta el ' + _k3F(P.vence) + '.' : 'Al día.') : 'Sin plan vigente no se emite la constancia. Revísalo en «Mi plan».') +
    it(P.ruc ? 'ok' : 'ojo', 'RUC de la empresa en OBRASST', P.ruc ? 'RUC ' + _k3E(P.ruc) + ': sale en la constancia y al verificarla.' : 'Ponlo en «Mi empresa»: la entidad compara el RUC con el de tu oferta.') +
    it(total ? (tipos >= 3 ? 'ok' : 'ojo') : 'mal', 'Registros en OBRASST en el periodo', total ? total + ' registros en ' + tipos + ' tipos entre el ' + _k3F(K3.desde) + ' y el ' + _k3F(P.hasta || K3.hasta) + '.' : 'No hay registros en ese periodo: sin uso no hay constancia.') +
    it('neu', 'Las bases integradas del proceso', 'Para saber si piden K.3, qué documentos y cuántos puntos da.') +
    it('neu', 'El representante legal para firmar', 'Firma el plan de uso y, si la marcas, la declaración jurada.') +
    it('neu', 'El comprobante de tu plan, si piden contrato o factura del software', 'Algunas bases piden la licencia o el comprobante de compra además de la constancia.') +
    '</ul></div></div>';
  /* 3 · cómo saldría */
  h += '<div class="tarj" style="margin-top:16px"><div class="tarj-cab"><div><h2>Así saldría tu constancia</h2><p class="sub">Elige el periodo: las cifras se actualizan sin emitir nada.</p></div></div><div class="tarj-cuerpo">' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:12px">' +
      '<div class="campo" style="margin:0"><label for="k3-desde">Desde</label><input type="date" id="k3-desde" value="' + _k3E(K3.desde) + '"></div>' +
      '<div class="campo" style="margin:0"><label for="k3-hasta">Hasta</label><input type="date" id="k3-hasta" value="' + _k3E(K3.hasta) + '"></div>' +
      [[91, '3 meses'], [182, '6 meses'], [365, '12 meses']].map(function(x){ return '<button type="button" class="bt sec chico" data-k3="per" data-d="' + x[0] + '">Últimos ' + x[1] + '</button>'; }).join(' ') +
    '</div><div class="k3-uso">' +
    K3_MOD.filter(function(m){ return K3_CLAVE.indexOf(m[0]) > -1 || (M[m[0]] && +M[m[0]].n > 0); }).map(function(m){
      var n = (M[m[0]] && +M[m[0]].n) || 0, nv = _k3Nivel(n, semanas);
      return '<div class="k3-u' + (n ? '' : ' no') + '"><span>' + _k3E(m[1]) + '<br>' + (nv === 'ok' ? '<span class="pill ok">Constante</span>' : nv === 'ojo' ? '<span class="pill ojo">Poco frecuente</span>' : '<span class="pill gris">Sin registros</span>') + '</span><b>' + n + '</b></div>'; }).join('') +
    '</div><p class="tenue" style="margin:10px 0 0">«Constante» es al menos un registro por semana en el periodo (' + semanas + ' semanas). Lo que sale «Sin registros» no aparece en la constancia.' +
    (+U.trabajadores ? ' Trabajadores registrados en la cuenta: ' + U.trabajadores + '.' : '') + '</p></div></div>';
  /* 4 · qué piden tus bases y emitir */
  h += '<div class="tarj" style="margin-top:16px"><div class="tarj-cab"><div><h2>Qué piden tus bases</h2><p class="sub">La constancia con QR va siempre. Marca lo demás según tus bases: eso decide las hojas del PDF.</p></div></div><div class="tarj-cuerpo">' +
    '<div class="k3-pide"><label><input type="checkbox" checked disabled><span><b>Constancia de uso del proveedor, con QR</b><small>La emite OBRASST con tus cifras. Es la hoja principal.</small></span></label>' +
    K3_PIDE.map(function(p){ return '<label><input type="checkbox" data-pide="' + p[0] + '"' + (K3.pide[p[0]] ? ' checked' : '') + '><span><b>' + _k3E(p[1]) + '</b><small>' + _k3E(p[2]) + '</small></span></label>'; }).join('') + '</div>' +
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-top:12px">' +
      '<div class="campo"><label for="k3-proc">Proceso <span class="tenue">(nomenclatura de la Pladicop)</span></label><input id="k3-proc" maxlength="160" placeholder="Ej.: LP-SM-3-2026-MD…"></div>' +
      '<div class="campo"><label for="k3-ent">Entidad</label><input id="k3-ent" maxlength="160" placeholder="Ej.: Municipalidad Distrital de…"></div>' +
      '<div class="campo"><label for="k3-obra">Obra que se licita</label><input id="k3-obra" maxlength="200" placeholder="Como figura en las bases"></div>' +
      '<div class="campo"><label for="k3-resp">Responsable del uso en la obra</label><input id="k3-resp" maxlength="120" placeholder="Ej.: Supervisor de SST"></div>' +
      '<div class="campo"><label for="k3-rep">Representante legal <span class="tenue">(para la firma)</span></label><input id="k3-rep" maxlength="120" placeholder="Nombre completo"></div>' +
    '</div><div class="msg mal" id="k3-msg" role="alert"></div>' +
    '<div class="k3-res"><button type="button" class="bt" id="k3-ok"' + (P.vigente && total ? '' : ' disabled') + '>📄 Emitir la constancia y descargar el expediente</button>' +
    (P.vigente && total ? '' : '<span class="tenue" style="align-self:center">' + (P.vigente ? 'Elige un periodo con registros.' : 'Necesitas un plan vigente.') + '</span>') + '</div></div></div>';
  /* 5 · cómo se sube */
  h += '<div class="tarj" style="margin-top:16px"><div class="tarj-cab"><div><h2>Cómo lo subes</h2><p class="sub">El expediente es un PDF más de tu oferta.</p></div></div><div class="tarj-cuerpo"><ol class="k3-sube">' +
    '<li><b>Revisa el PDF.</b> Que el proceso, la entidad y la obra estén bien escritos; si no, anula la constancia y emite otra.</li>' +
    '<li><b>Firma.</b> El representante legal firma el plan de uso y la declaración jurada (con firma digital o firmada y escaneada, como pidan las bases).</li>' +
    '<li><b>Únelo con tu oferta.</b> En el orden de las bases. Con <a href="#" data-k3="pdf-ventana">Herramientas PDF</a> lo unes y, si piden, lo foliás.</li>' +
    '<li><b>Preséntalo en la Pladicop</b> dentro de tu oferta, antes de la fecha y hora de cierre del cronograma.</li>' +
    '<li><b>Guarda el código K3-….</b> Es lo que la entidad verifica en obrasstapp.com/k3.html. No anules esa constancia mientras dure la evaluación.</li></ol>' +
    '<p class="tenue" style="margin:10px 0 0">En general, lo que no va en la oferta no se puede agregar después: la subsanación corrige errores de forma. Revisa lo que dicen tus bases.</p></div></div>';
  /* 6 · preguntas */
  h += '<div class="tarj" style="margin-top:16px"><div class="tarj-cab"><div><h2>Preguntas frecuentes</h2></div></div><div class="tarj-cuerpo k3-preg">' +
    K3_PREG.map(function(q){ return '<details><summary>' + _k3E(q[0]) + '</summary><p>' + _k3E(q[1]) + '</p></details>'; }).join('') + '</div></div>';
  /* 7 · emitidas */
  h += '<div class="tarj" style="margin-top:16px"><div class="tarj-cab"><div><h2>Constancias emitidas</h2><p class="sub">' + (L.length ? L.length + ' en esta empresa' : 'Todavía ninguna') + '</p></div></div>' +
    (L.length ? '<div class="tabla-caja"><table><thead><tr><th>Código</th><th>Periodo</th><th>Proceso</th><th>Emitida</th><th>Estado</th><th></th></tr></thead><tbody>' +
      L.map(function(x, i){ return '<tr><td class="mono"><b>' + _k3E(x.codigo) + '</b></td><td>' + _k3F(x.desde) + ' al ' + _k3F(x.hasta) + '</td><td>' + _k3E(x.proceso || '—') + '</td><td>' + _k3F(x.creado) + '</td>' +
        '<td>' + (x.anulada ? '<span class="pill mal">Anulada</span>' : '<span class="pill ok">Vigente</span>') + '</td>' +
        '<td style="white-space:nowrap">' + (x.anulada ? '' : '<button type="button" class="bt sec chico" data-k3="pdf" data-i="' + i + '">⬇️ PDF</button> <a class="bt sec chico" href="' + _k3E(_k3Url(x.codigo)) + '" target="_blank" rel="noopener">Verificar</a> <button type="button" class="bt sec chico" data-k3="anular" data-i="' + i + '">Anular</button>') + '</td></tr>'; }).join('') +
      '</tbody></table></div>' : '<div class="tarj-cuerpo"><span class="tenue">Cuando emitas una, aparece aquí para volver a descargarla o anularla.</span></div>') + '</div>';
  var guardado = K3.form || {};
  caja.innerHTML = h;
  ['proc', 'ent', 'obra', 'resp', 'rep'].forEach(function(k){ if(guardado[k] && $('k3-' + k)) $('k3-' + k).value = guardado[k]; });
  var ok = $('k3-ok'); if(ok) ok.onclick = function(){ _k3Emitir(caja); };
  var per = function(){ K3.form = _k3Form(); var d = $('k3-desde').value, ha = $('k3-hasta').value; if(!d || !ha || d > ha) return; K3.desde = d; K3.hasta = ha; vistaK3(caja); };
  $('k3-desde').onchange = per; $('k3-hasta').onchange = per;
  caja.onchange = function(ev){ var p = ev.target.getAttribute && ev.target.getAttribute('data-pide'); if(p) K3.pide[p] = ev.target.checked; };
  caja.onclick = function(ev){
    var b = ev.target.closest('[data-k3]'); if(!b) return;
    var k = b.getAttribute('data-k3');
    if(k === 'per'){ K3.form = _k3Form(); K3.hasta = _k3Hoy(); K3.desde = _k3Menos(+b.getAttribute('data-d')); vistaK3(caja); return; }
    if(k === 'pdf-ventana'){ ev.preventDefault(); if(typeof abrirPdfVentana === 'function') abrirPdfVentana({ tab:'unir' }); else if(typeof abrirEstudioPdf === 'function') abrirEstudioPdf({ tab:'unir' }); return; }
    var x = (K3.lista || [])[+b.getAttribute('data-i')]; if(!x) return;
    if(k === 'pdf') _k3Pdf({ codigo:x.codigo, desde:x.desde, hasta:x.hasta, proceso:x.proceso, entidad:x.entidad, creado:x.creado, datos:x.datos }, _k3Form());
    if(k === 'anular'){
      confirmar('¿Anular la constancia ' + x.codigo + '?', 'Quien la verifique con el QR verá que está anulada. No se puede deshacer.', { si:'Anular', no:'Cancelar' }).then(function(si){
        if(!si) return;
        K3.form = _k3Form();
        sbRpc('sst_k3_anular', { p_id:x.id }).then(function(){ vistaK3(caja); }, function(){ toast('No hubo conexión.'); });
      });
    }
  };
}
function _k3Form(){ var v = function(id){ return String(($(id) || {}).value || '').trim(); };
  return { proc:v('k3-proc'), ent:v('k3-ent'), obra:v('k3-obra'), resp:v('k3-resp'), rep:v('k3-rep'), pide:Object.assign({}, K3.pide) }; }
function _k3Emitir(caja){
  var m = $('k3-msg'), bt = $('k3-ok'); m.textContent = '';
  var f = _k3Form();
  var d = { emp:YO.obra.id, desde:K3.desde, hasta:K3.hasta, proceso:f.proc, entidad:f.ent, n:(YO.nombre || '') };
  bt.disabled = true; bt.textContent = 'Emitiendo…';
  sbRpc('sst_k3_emitir', { p:d }).then(function(r){
    bt.disabled = false; bt.textContent = '📄 Emitir la constancia y descargar el expediente';
    if(!r || !r.ok){ m.textContent = K3_MOTIVO[r && r.motivo] || 'No se pudo emitir. Vuelve a intentarlo.'; return; }
    _k3Pdf({ codigo:r.codigo, desde:r.desde, hasta:r.hasta, proceso:d.proceso, entidad:d.entidad, creado:r.creado, datos:r.datos }, f);
    K3.form = f; vistaK3(caja);
  }, function(){ bt.disabled = false; bt.textContent = '📄 Emitir la constancia y descargar el expediente'; m.textContent = 'No hubo conexión. Vuelve a intentarlo.'; });
}
function _k3QR(txt){
  var q = qrcode(0, 'M'); q.addData(txt); q.make();
  var n = q.getModuleCount(), mg = 3, cel = 8, lado = (n + 2 * mg) * cel, cv = document.createElement('canvas'); cv.width = lado; cv.height = lado;
  var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, lado, lado); g.fillStyle = '#000';
  for(var y = 0; y < n; y++) for(var x = 0; x < n; x++) if(q.isDark(y, x)) g.fillRect((x + mg) * cel, (y + mg) * cel, cel, cel);
  return cv.toDataURL('image/png');
}
function _k3Meses(desde, hasta){
  var out = [], a = String(desde).slice(0, 7), b = String(hasta).slice(0, 7), y = +a.slice(0, 4), mo = +a.slice(5, 7);
  while(out.length < 13){ var k = y + '-' + (mo < 10 ? '0' : '') + mo; out.push(k); if(k >= b) break; mo++; if(mo > 12){ mo = 1; y++; } }
  return out;
}
var K3_MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
function _k3Pdf(c, f){
  f = f || {}; var pide = f.pide || K3.pide || {};
  var pJ = (window.jspdf && window.jspdf.jsPDF) ? Promise.resolve() : (typeof cargarEvPDF === 'function' ? cargarEvPDF() : Promise.reject('sin_lib'));
  Promise.all([pJ, cargarQRLib()]).then(function(){
    var D = c.datos || {}, U = D.uso || {}, M = U.modulos || {};
    var J = window.jspdf.jsPDF, doc = new J({ unit:'mm', format:'a4' }), W = 210, Mg = 16, y = 0, url = _k3Url(c.codigo), qr = _k3QR(url);
    var plan = K3_PLAN[D.plan] || D.plan || '', indice = [];
    var cab = function(t, s){
      doc.setFillColor(11, 42, 58); doc.rect(0, 0, W, 22, 'F'); doc.setFillColor(245, 183, 0); doc.rect(Mg, 9.5, 7, 2.2, 'F');
      doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.text('OBRASST', Mg + 10, 12);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text('Expediente K.3 · ' + c.codigo, W - Mg, 12, { align:'right' });
      doc.setTextColor(11, 42, 58); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); var tl = doc.splitTextToSize(t, W - 2 * Mg); doc.text(tl, Mg, 33);
      var ys = 33 + tl.length * 6.2;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(90); doc.text(doc.splitTextToSize(s, W - 2 * Mg), Mg, ys); doc.setTextColor(25);
      y = ys + doc.splitTextToSize(s, W - 2 * Mg).length * 4.4 + 4;
    };
    var hoja = function(t, s){ doc.addPage(); indice.push([t, doc.getNumberOfPages()]); cab(t, s); };
    var par = function(t, tam, neg){ doc.setFont('helvetica', neg ? 'bold' : 'normal'); doc.setFontSize(tam || 10); var ls = doc.splitTextToSize(t, W - 2 * Mg); if(y + ls.length * 4.8 > 278){ doc.addPage(); y = 20; } doc.text(ls, Mg, y); y += ls.length * ((tam || 10) * 0.47) + 2.5; };
    var tabla = function(cols, filas, anchos){
      var fila = function(cs, neg){
        doc.setFont('helvetica', neg ? 'bold' : 'normal'); doc.setFontSize(8.8);
        var ls = cs.map(function(x, i){ return doc.splitTextToSize(String(x == null ? '' : x), anchos[i] - 2.6); }), h = Math.max.apply(null, ls.map(function(l){ return l.length; })) * 3.9 + 2.8;
        if(y + h > 280){ doc.addPage(); y = 20; if(!neg) fila(cols, true); }
        var x = Mg; cs.forEach(function(_c, i){
          if(neg){ doc.setFillColor(11, 42, 58); doc.setTextColor(255); doc.rect(x, y, anchos[i], h, 'F'); } else { doc.setTextColor(25); doc.setDrawColor(200); doc.rect(x, y, anchos[i], h); }
          doc.text(ls[i], x + 1.3, y + 4); x += anchos[i]; });
        doc.setTextColor(25); y += h;
      };
      fila(cols, true); filas.forEach(function(r){ fila(r, false); }); y += 4;
    };
    var firma = function(){
      y += 16; if(y > 250){ doc.addPage(); y = 40; }
      doc.setDrawColor(90); doc.line(Mg, y, Mg + 80, y); doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
      doc.text('Firma del representante legal del postor', Mg, y + 5);
      doc.text('Nombre: ' + (f.rep || '______________________________________'), Mg, y + 10);
      doc.text('DNI: ____________________', Mg, y + 15);
      doc.text((D.empresa || '') + (D.ruc ? ' · RUC ' + D.ruc : ''), Mg, y + 20);
    };
    var conUso = K3_MOD.filter(function(m){ return M[m[0]] && +M[m[0]].n > 0; });
    var filasUso = conUso.map(function(m){ return [m[1], String(M[m[0]].n)]; });

    /* 0 · carátula e índice (se completa al final) */
    cab('EXPEDIENTE K.3 · USO DE TECNOLOGÍA PARA LA SEGURIDAD', 'Factor de evaluación «Seguridad y salud» · sustento preparado con OBRASST, software de gestión de seguridad y salud en el trabajo.');
    var yDatos = y;

    /* 1 · constancia */
    hoja('CONSTANCIA DE USO DE TECNOLOGÍA EN SEGURIDAD Y SALUD EN EL TRABAJO', 'Emitida por OBRASST, como proveedor del software, a pedido de la empresa usuaria.');
    par('OBRASST deja constancia de que la empresa ' + (D.empresa || '') + (D.ruc ? ', con RUC ' + D.ruc : '') + ', es usuaria de la plataforma OBRASST (app para celular y sistema web)' +
      (D.cliente_desde ? ' desde el ' + _k3F(D.cliente_desde) : '') + ', con el plan ' + plan + (D.vence ? ' vigente hasta el ' + _k3F(D.vence) : '') + ' a la fecha de emisión.');
    par('Entre el ' + _k3F(c.desde) + ' y el ' + _k3F(c.hasta) + ', la empresa registró en OBRASST lo siguiente:');
    tabla(['Registro en OBRASST', 'Cantidad'], filasUso, [140, 38]);
    if(+U.trabajadores > 0) par('Trabajadores registrados en la cuenta al ' + _k3F(c.hasta) + ': ' + U.trabajadores + '.', 9.5);
    if(+U.usuarios > 0) par('Personas del equipo que usaron la plataforma en el periodo: ' + U.usuarios + (+U.dias > 0 ? ', en ' + U.dias + ' días distintos' : '') + '.', 9.5);
    if(c.proceso || c.entidad) par('Se emite para el proceso ' + (c.proceso || '') + (c.entidad ? (c.proceso ? ' de ' : 'de ') + c.entidad : '') + '.', 9.5);
    par('Las cifras salen de los registros guardados en la cuenta de la empresa en OBRASST al momento de emitir esta constancia. No incluye datos personales de los trabajadores.', 9);
    if(y > 222){ doc.addPage(); y = 20; }
    doc.addImage(qr, 'PNG', Mg, y, 34, 34);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(11, 42, 58); doc.text('Verifica esta constancia', Mg + 40, y + 7);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(25);
    doc.text(doc.splitTextToSize('Escanea el código QR o entra a obrasstapp.com/k3.html y escribe el código ' + c.codigo + '. Ahí se ve la empresa, el periodo, las cifras y si la constancia sigue vigente o fue anulada.', W - 2 * Mg - 40), Mg + 40, y + 13);
    doc.setFont('courier', 'bold'); doc.setFontSize(13); doc.text(c.codigo, Mg + 40, y + 31);
    y += 42; doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text('Emitida el ' + _k3F(c.creado) + ' · OBRASST · obrasstapp.com', Mg, y);

    if(pide.ficha){
      hoja('FICHA TÉCNICA DE LA HERRAMIENTA', 'OBRASST · software de gestión de seguridad y salud en el trabajo para obras de construcción.');
      tabla(['Aspecto', 'Lo que hace'], K3_FICHA, [42, 136]);
      par('Módulos usados por ' + (D.empresa || 'la empresa') + ' del ' + _k3F(c.desde) + ' al ' + _k3F(c.hasta) + ':', 10, true);
      filasUso.forEach(function(r){ par('•  ' + r[0], 9.5); });
    }
    if(pide.reporte){
      var todos = _k3Meses(c.desde, c.hasta), meses = todos.slice(-6);
      hoja('REPORTE DE USO POR MES', 'Cantidad de registros por mes en OBRASST' + (meses.length < todos.length ? ' (los últimos seis meses del periodo; el total va en la constancia)' : '') + '.');
      var anM = (178 - 62) / Math.max(1, meses.length);
      tabla(['Registro'].concat(meses.map(function(k){ return K3_MES[+k.slice(5, 7) - 1] + ' ' + k.slice(2, 4); })),
        conUso.map(function(m){ var mm = M[m[0]].meses || {}; return [m[1]].concat(meses.map(function(k){ return String(mm[k] || 0); })); }),
        [62].concat(meses.map(function(){ return anM; })));
    }
    if(pide.muestra){
      var mu = Array.isArray(D.muestra) ? D.muestra : [], nom = {}; K3_MOD.forEach(function(m){ nom[m[0]] = m[1]; });
      hoja('MUESTRA DE REGISTROS', 'Los registros más recientes del periodo (hasta 30), con su fecha, su tipo y su referencia interna en OBRASST.');
      if(mu.length) tabla(['N.°', 'Fecha', 'Tipo de registro', 'Referencia'], mu.map(function(r, i){ return [String(i + 1), _k3F(r.d), nom[r.k] || r.k, r.r]; }), [14, 28, 104, 32]);
      else par('Esta constancia se emitió antes de que OBRASST guardara la muestra de registros. Emite una nueva para incluirla.', 9.5);
      par('Cada registro tiene en OBRASST su detalle completo (según el tipo: foto, firma, ubicación o responsable). La empresa puede mostrarlo a la entidad o a la supervisión desde la app o el sistema web si se lo piden.', 9);
    }
    if(pide.plan){
      hoja('PLAN DE USO DE TECNOLOGÍA EN SEGURIDAD EN LA OBRA', 'Compromiso del postor para la ejecución' + (f.obra ? ' de la obra «' + f.obra + '»' : ' de la obra') + (c.proceso ? ', proceso ' + c.proceso : '') + '.');
      tabla(['Herramienta de OBRASST', 'Uso en la obra', 'Frecuencia', 'Responsable'], K3_PLANUSO.map(function(r){ return [r[0], r[1], r[2], f.resp || 'Supervisor de SST']; }), [44, 74, 26, 34]);
      par('Los registros se harán en la obra con la app de OBRASST y quedarán disponibles para la supervisión y la entidad en el sistema web, en PDF y con su fecha, hora, foto y firma.', 9.5);
      firma();
    }
    if(pide.dj){
      hoja('DECLARACIÓN JURADA DE USO DE TECNOLOGÍA PARA LA SEGURIDAD', (c.entidad ? 'Señores: ' + c.entidad + '. ' : '') + (c.proceso ? 'Proceso: ' + c.proceso + '.' : 'Proceso: ______________________'));
      par('El que suscribe, representante legal de ' + (D.empresa || '______________________') + (D.ruc ? ', con RUC ' + D.ruc : '') + ', declara bajo juramento lo siguiente:');
      par('1. La empresa usa la plataforma OBRASST (app para celular y sistema web) para la gestión de la seguridad y salud en el trabajo, con el plan ' + plan + (D.vence ? ' vigente hasta el ' + _k3F(D.vence) : '') + '.');
      par('2. Los registros que sustentan este expediente fueron hechos por la empresa en sus obras y pueden verificarse con la constancia ' + c.codigo + ' en obrasstapp.com/k3.html.');
      par('3. De obtener la buena pro, la empresa usará OBRASST durante la ejecución' + (f.obra ? ' de la obra «' + f.obra + '»' : ' de la obra') + ' según el plan de uso que forma parte de este expediente.');
      y += 4; par('Lugar y fecha: ________________________________', 10);
      firma();
    }
    /* el índice, en la carátula */
    doc.setPage(1); y = yDatos;
    tabla(['Dato', ''], [['Empresa', (D.empresa || '') + (D.ruc ? ' · RUC ' + D.ruc : '')], ['Proceso', c.proceso || '—'], ['Entidad', c.entidad || '—'], ['Obra', f.obra || '—'],
      ['Periodo del sustento', 'Del ' + _k3F(c.desde) + ' al ' + _k3F(c.hasta)], ['Constancia', c.codigo + ' · emitida el ' + _k3F(c.creado)]], [50, 128]);
    par('CONTENIDO', 11, true);
    tabla(['Documento', 'Página'], indice.map(function(r){ return [r[0].charAt(0) + r[0].slice(1).toLowerCase(), String(r[1])]; }), [150, 28]);
    doc.addImage(qr, 'PNG', Mg, y, 26, 26);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
    doc.text(doc.splitTextToSize('Verificación: obrasstapp.com/k3.html · código ' + c.codigo + '. Las hojas que firma el postor van al final.', W - 2 * Mg - 32), Mg + 32, y + 8);

    var np = doc.getNumberOfPages(); for(var i = 1; i <= np; i++){ doc.setPage(i); doc.setFontSize(8); doc.setTextColor(120); doc.text('Expediente K.3 · ' + c.codigo + ' · Página ' + i + ' de ' + np, W - Mg, 290, { align:'right' }); }
    bajarBlob(doc.output('blob'), 'Expediente_K3_' + String(D.empresa || 'empresa').replace(/[^A-Za-z0-9]+/g, '_').slice(0, 40) + '_' + c.codigo + '.pdf');
    toast('Expediente K.3 descargado: ' + c.codigo + '.');
  }, function(){ toast('No se pudo armar el PDF. Revisa tu conexión y vuelve a intentarlo.'); });
}
window.vistaK3 = vistaK3;
