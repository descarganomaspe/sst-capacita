/* portal/mapas.js · EL MAPA DE CADA FUNCIÓN (30/12/2026) · el mismo archivo para la web y la app
   Marcelo: «incorporar un icono flotante dentro de cada función que muestre un diagrama de flujo o mapa mental: cómo funciona, hacia dónde va lo que está creando y en qué sección
   encontrará los archivos. Solo para Supervisor SST y Jefe SST».
   Cada mapa: k, ícono, nombre, secciones de la web, pantallas de la app (expresión), los pasos [quién, qué, detalle] y adónde llega [sección web, pantalla de la app, nombre, qué encuentras, archivos].
   quién: t tú · g tu gente, en su celular · s se hace solo · e la otra empresa. Solo va lo que de verdad pasa: si una función cambia, se corrige aquí. */
var MAPAS = (function(){
  'use strict';
  var INF = function(q){ return ['informe', 'p-informe-mes', 'Informe de SST', q, 'PDF Excel Word']; }, PRG = function(q){ return ['programas', '', 'Programas del año', q, 'PDF Excel']; }, LEG = function(q){ return ['legajo', 'p-trabajadores', 'Legajo SST', q, 'PDF']; },
      AUD = function(q){ return ['aud', '', 'Carpeta de auditoría', q, 'ZIP']; }, QRD = ['qr', 'p-qr-docs', 'Carteles QR', 'Su cartel: quien lo escanea lee la versión vigente', 'PDF'], MTZ = ['docmatriz', '', 'Matriz de documentos', 'Su código, su versión y su fecha', 'Excel'], EST = function(q){ return ['est-sst', 'p-estadistica', 'Estadística de SST', q, 'Excel']; };
  var L = [
  ['cap', '🎓', 'Capacitación', 'prog caphechas cump matriz registro encuestas', '^p-(cap-prog|programa|plan-cap|capacitacion|temas|constancias|encuestas|cap-grupo|eval-ver|mp|mp-ed|quien-falta|actividades|talleres|taller|asignados)$', [
    ['t', 'Pones el tema y el día', 'Desde el programa del año o suelto, con tu presentación y tus preguntas.'], ['g', 'La rinden en su celular', 'Ven las láminas, responden y firman.'], ['s', 'Se califica sola', 'La nota va de 0 a 20; aprueba con 14.'], ['s', 'Queda ejecutada', 'En su mes del programa, sin que la apuntes.']], [
    ['registro', 'p-constancias', 'Matriz de seguimiento', 'Quién la rindió, su nota y quién falta', 'Excel'], ['cump', 'p-constancias', 'Constancias', 'Cada evaluación con su firma', 'PDF'], LEG('En la ficha de cada trabajador'), PRG('Lo ejecutado de cada mes'), INF('Las del mes, con sus aprobados')]],
  ['charla', '📣', 'Charlas y asistencia', 'charlas', '^p-(charlas|charla|asis-nueva|asis|asis-cerrar|asis-hist|asis-firma|lista|listas|firma-lista|difusion|difusiones)$', [
    ['t', 'Armas las charlas del mes', 'Tu gente las ve en su app.'], ['t', 'La dictas en la mañana', 'Con una lista o con un QR.'], ['g', 'Marcan y firman', 'Cada uno en su celular o en el tuyo.'], ['s', 'Suma sus horas', 'Gente por minutos: son horas de capacitación.']], [
    ['hh', 'p-semanal', 'Horas hombre', 'Las horas de capacitación del día', ''], INF('Las charlas y los temas del mes'), AUD('El registro, para el auditor'), EST('Las horas de capacitación por semana y por mes')]],
  ['ind', '🪪', 'Inducción', 'induccion instructivo', '^p-ind(-|$)', [
    ['t', 'Registras al trabajador nuevo', 'O entra él con el código de la obra.'], ['g', 'Lee y firma cada tema', 'En su celular, con el instructivo de su puesto.'], ['t', 'Revisas su avance', 'Ves qué tema le falta a cada uno.']], [
    LEG('Su inducción y lo que firmó'), ['induccion', 'p-ind-avance', 'Inducción', 'El registro de entrega del mes, con las firmas', 'PDF'], AUD('El registro de inducción')]],
  ['insp', '🔎', 'Inspecciones', 'insp', '^p-(inspec|insp-ajustar|insp-propio|inspec-nueva|firma-insp|inspec-hallaz|inspec-levant|inspec-hechas)$', [
    ['t', 'Las programas en el año', 'Qué se inspecciona, cuándo y en qué frente.'], ['t', 'Abres la que toca', 'Con el formato de tu empresa o el de OBRASST; tus equipos ya salen puestos.'], ['t', 'Marcas, tomas foto y firmas', 'Lo que no cumple queda con responsable y plazo.'], ['s', 'Queda ejecutada', 'En su mes del programa, sin que la apuntes.']], [
    ['insp', 'p-inspec', 'Inspecciones', 'Cada una con su formato lleno', 'PDF'], ['antesdespues', 'p-obs-ad', 'Antes y Después', 'Lo que se levantó, con sus dos fotos', 'PDF Excel'], PRG('Lo ejecutado de cada mes'), INF('Las del mes y lo que encontraron'), AUD('El registro, para el auditor')]],
  ['iq', '✅', 'Check list diarios', 'inspeq', '^p-iq(-|$)', [
    ['g', 'Escanean el QR del equipo', 'Antes de usarlo, sin instalar nada.'], ['g', 'Marcan sus puntos', 'Lo que no cumple va con su foto.'], ['t', 'Lo firmas', 'Uno por uno o varios juntos.'], ['s', 'El equipo queda al día', 'Si algo no cumplió, se avisa.']], [
    ['equipos', 'p-equipos', 'Equipos y herramientas', 'Cuál está al día y cuál no', ''], ['insp', 'p-inspec', 'Inspecciones', 'La hoja del mes o de la semana, por tipo de equipo', 'PDF'], ['bloqueos', 'p-equipos', 'Bloqueo y etiquetado', 'El equipo que no se puede usar', '']]],
  ['eq', '🏷️', 'Equipos y herramientas', 'equipos bloqueos', '^p-(equipos|equipo|equipo-nuevo|eq-quien|equipo-etiq|defectuoso)$', [
    ['t', 'Registras el equipo', 'Su código, su tipo y dónde está.'], ['t', 'Imprimes su cartel', 'Con su QR, para pegarlo en el equipo.'], ['g', 'Lo revisan antes de usarlo', 'Escaneando su QR.'], ['t', 'Cada mes, su cinta', 'La inspección del mes, con el color que toca.']], [
    ['inspeq', 'p-iq-lista', 'Check list diarios', 'Lo que marcó cada trabajador', 'PDF'], ['insp', 'p-inspec', 'Inspecciones', 'Entran solos al inspeccionar su tipo', 'PDF'], ['bloqueos', 'p-equipos', 'Bloqueo y etiquetado', 'Quién puso su candado y quién lo quitó', '']]],
  ['ats', '📋', 'ATS, IPERC y permisos', 'ats', '^p-(ats|ats-.*|iperc-.*|petar|petar-nuevo|izaje|izaje-plan)$', [
    ['g', 'La cuadrilla lo arma', 'Los pasos, sus peligros y sus controles.'], ['g', 'Firman todos', 'Antes de empezar.'], ['t', 'Das el V°B°', 'Desde aquí o desde tu celular.'], ['g', 'Cierran al terminar', 'Con su firma de salida y una foto.']], [
    ['ats', 'p-ats', 'ATS e IPERC', 'El documento en el formato que elijas', 'PDF'], LEG('Los ATS que firmó cada uno'), ['parte', 'p-parte', 'Parte del día', 'Los de hoy', 'PDF'], INF('Cuántos se hicieron y cuántos se cerraron')]],
  ['rep', '🚨', 'Actos y condiciones', 'reportes', '^p-(reporte|reporte-.*|registro)$', [
    ['g', 'Cualquiera lo reporta', 'Con su foto y el lugar, desde la app.'], ['t', 'Pones responsable y plazo', 'Quién lo levanta y hasta cuándo.'], ['g', 'Lo levantan con foto', 'La de cómo quedó.'], ['t', 'Lo cierras', 'Con sus dos fotos.']], [
    ['antesdespues', 'p-obs-ad', 'Antes y Después', 'La hoja con sus dos fotos', 'PDF Excel'], INF('Cuántas hubo y cuántas se levantaron'), ['fotoreg', 'p-panel-fotos', 'Panel fotográfico', 'Sus fotos, en la sección que les toca', 'PDF Excel'], EST('Por semana, mes y año')]],
  ['ad', '🖼️', 'Fotos de la obra', 'antesdespues fotoreg', '^p-(obs-ad|panel-fotos|carrete|sello|foto|misfotos)$', [
    ['g', 'Se toman las fotos', 'En los reportes, las inspecciones y el chat.'], ['s', 'Se juntan solas', 'Cada antes con su después.'], ['t', 'Eliges cuáles van', 'Y agregas las que falten.']], [
    ['antesdespues', 'p-obs-ad', 'Antes y Después', 'El registro horizontal', 'PDF Excel'], ['fotoreg', 'p-panel-fotos', 'Panel fotográfico', 'Las del mes, por sección', 'PDF Excel'], INF('Las anexa solo')]],
  ['epp', '🦺', 'EPP', 'epp eppan eppobra pedidos reqs', '^p-(kardex|kardex-.*|epp-an|epp-obra|epp-pedidos|pedir-epp|req|req-.*)$', [
    ['g', 'Lo piden en su app', 'Por cambio, por pérdida o para una tarea.'], ['t', 'Registras la entrega', 'Una por una o a toda la cuadrilla.'], ['g', 'Firman lo que recibieron', 'En el celular.'], ['s', 'Baja el stock', 'Y te dice a quién le toca cambio.']], [
    ['epp', 'p-kardex', 'Entrega de EPP', 'El kardex con las firmas', 'PDF Excel'], ['eppan', 'p-epp-an', 'Análisis de EPP', 'Qué sale más, quién y en qué frente', 'Excel'], ['reqs', 'p-req', 'Requerimientos', 'El pedido, armado con lo que se consumió', 'PDF Excel'], LEG('Lo que recibió cada uno'), INF('Las entregas y el consumo del mes')]],
  ['per', '👷', 'Personal', 'personal personas legajo cred autor', '^p-(trabajadores|trab-.*|credencial|cred-nueva|aut|aut-.*|docs-obra|stickers|estatus|salida-obra.*)$', [
    ['t', 'Sumas a tu gente', 'De tu Excel, a mano o con el código de la obra.'], ['t', 'Confirmas su ficha', 'Su puesto, su empresa y su frente.'], ['s', 'Queda en el padrón', 'Desde ahí sale en el ATS, el EPP, las capacitaciones y el tareo.']], [
    LEG('Todo lo de cada uno, en un solo archivo'), ['cred', 'p-credencial', 'Credenciales', 'Su carné con QR, para imprimir', 'PDF'], ['sctr', 'p-sctr', 'SCTR y Vida Ley', 'Quién está en la obra sin seguro', ''], ['emo', 'p-emo', 'Exámenes médicos', 'A quién le vence', '']]],
  ['tar', '🚪', 'Tareo', 'tareo', '^p-tareo(-puerta)?$', [
    ['g', 'Marcan en la puerta', 'Su entrada y su salida, con su QR.'], ['t', 'Corriges lo que falte', 'El que se fue sin marcar.'], ['s', 'Salen las horas del día', 'De obreros y de staff.']], [
    ['tareo', 'p-tareo', 'Tareo', 'El del mes, trabajador por trabajador', 'Excel'], ['hh', 'p-semanal', 'Horas hombre', 'Las trabajadas de cada día', ''], EST('Los índices del mes salen con estas horas'), LEG('Los últimos 30 días de cada uno')]],
  ['emo', '🩺', 'Exámenes médicos', 'emo inf-salud', '^p-emo(-|$)', [
    ['t', 'Cargas el examen', 'Su fecha, su aptitud y su archivo.'], ['s', 'Te avisa antes de que venza', 'Con los días que faltan.'], ['t', 'Programas el siguiente', 'Y ves quién falta.']], [
    LEG('Solo su aptitud: el diagnóstico no sale'), ['inf-salud', '', 'Informe de salud ocupacional', 'Los del mes, sin diagnósticos', 'PDF Excel'], AUD('El registro de exámenes, sin diagnósticos')]],
  ['sctr', '🛡️', 'SCTR y Vida Ley', 'sctr', '^p-sctr(-|$)', [
    ['t', 'Subes la constancia', 'El PDF o el Excel de la aseguradora.'], ['s', 'Lee la lista de asegurados', 'Y la cruza con tu personal.'], ['s', 'Te dice quién falta', 'El que está en la obra sin seguro.']], [
    ['sctr', 'p-sctr', 'SCTR y Vida Ley', 'Las constancias y su lista de asegurados', 'PDF'], INF('Las vigentes y quién está sin ellas'), LEG('El seguro de cada uno')]],
  ['hh', '⏱️', 'Horas hombre y estadística', 'hh est-sst', '^p-(semanal|semanal-dia|estadistica|mensual|apertura)$', [
    ['s', 'Llega la gente del día', 'Del tareo; si no hay, de la apertura y el cierre de cada frente.'], ['t', 'Corriges si hace falta', 'O lo escribes a mano.'], ['s', 'Salen los índices', 'Frecuencia, severidad y accidentabilidad.']], [
    EST('Tu obra y cada subcontrata, por semana y por mes'), ['acc', 'p-accidentes', 'Accidentabilidad', 'Los índices del año', ''], INF('Las horas del mes y las del año')]],
  ['acc', '🚑', 'Accidentes e incidentes', 'acc', '^p-(accidentes|acc-.*)$', [
    ['t', 'Lo registras', 'Qué pasó, a quién y cuándo.'], ['t', 'Lo investigas', 'Sus causas y sus medidas.'], ['s', 'Entra a los índices', 'Con las horas hombre reales.']], [
    ['acc', 'p-accidentes', 'Accidentabilidad', 'El registro y los índices', 'PDF'], EST('Los tres índices, del mes y del año'), INF('Los índices y la pirámide de Bird'), LEG('En la ficha del trabajador')]],
  ['inf', '📑', 'Informe del mes', 'informe', '^p-(informe-mes|carpeta)$', [
    ['s', 'Junta lo del mes', 'Personal, charlas, inspecciones, observaciones, EPP, programas y más.'], ['t', 'Eliges qué partes van', 'Básico, intermedio o completo.'], ['t', 'Lo revisas y lo bajas', 'Con tus anexos.']], [
    ['informe', 'p-informe-mes', 'Informe de SST', 'El documento, listo para tu cliente', 'PDF Excel Word'], ['fotoreg', 'p-panel-fotos', 'Panel fotográfico', 'Las fotos que lleva', 'PDF Excel'], ['docs', 'p-carpetas-obra', 'Documentos', 'Lo que eliges como anexo sale de aquí', '']]],
  ['parte', '🗒️', 'Parte del día', 'parte', '^p-parte$', [
    ['s', 'Junta lo de hoy', 'Quién trabajó, ATS, charlas, reportes e incidentes.'], ['t', 'Agregas tus notas', 'Lo que tu jefe tiene que saber.'], ['t', 'Lo mandas', 'Por WhatsApp o por correo.']], [
    ['parte', 'p-parte', 'Parte del día', 'La hoja del día', 'PDF']]],
  ['prog', '📅', 'Programas del año', 'programas objetivos', '^p-(cad-prog)$', [
    ['t', 'Subes tu Excel o lo armas', 'Se queda con el formato de tu empresa.'], ['s', 'Cada mes te dice qué toca', 'Por frente y por responsable.'], ['t', 'Lo haces desde su módulo', 'La inspección, la capacitación, el simulacro.'], ['s', 'Se marca ejecutado solo', 'Y suma al avance del mes.']], [
    PRG('Lo programado y lo ejecutado, para firmar'), ['insp', 'p-inspec', 'Inspecciones', 'Las del mes, listas para abrir', ''], ['prog', 'p-cap-prog', 'Programar capacitación', 'Las del mes, listas para dictar', ''], ['objetivos', '', 'Objetivos y metas', 'El avance de cada meta', 'PDF'], MTZ, INF('El avance, con sus gráficos')]],
  ['sim', '🧯', 'Simulacros y campañas', 'simulacros campanas', '^p-(simulacros|sim-.*|campanas|campana)$', [
    ['t', 'Lo programas', 'Con su escenario y su responsable.'], ['t', 'Lo corres', 'Con sus tiempos y cuántos participaron.'], ['t', 'Lo cierras', 'Lo que se encontró y su evidencia.'], ['s', 'Cuenta en el programa', 'En su mes, sin que lo apuntes.']], [
    PRG('Lo ejecutado de cada mes'), AUD('El registro de simulacros'), INF('El avance del programa')]],
  ['com', '🤝', 'Comité de SST', 'comite', '^p-comite(-|$)', [
    ['t', 'Armas el comité', 'Con su elección y su padrón.'], ['t', 'Cada mes, su acta y su inspección', 'Con sus acuerdos y sus responsables.'], ['g', 'Los miembros firman', 'Subes el acta firmada, la de OBRASST o la tuya.']], [
    ['comite', 'p-comite', 'Comité de SST', 'Las actas y los acuerdos pendientes', 'PDF'], INF('El acta y la inspección del mes, en su carpeta'), PRG('Cada reunión cuenta sola'), ['cargos', 'p-cargos', 'Brigada y carteles', 'El cartel con sus fotos', 'PDF'], AUD('Las actas, para el auditor')]],
  ['eme', '🚒', 'Emergencias', 'cargos quien auxilios', '^p-(cargos|brigada|quienes|auxilios|auxilio)$', [
    ['t', 'Nombras a la brigada', 'Y a quién llamar si pasa algo.'], ['t', 'Adaptas los primeros auxilios', 'Con el botiquín y las fotos de tu obra.'], ['g', 'Lo ven en su celular', 'Y con el QR de la estación de emergencia.']], [
    ['cargos', 'p-cargos', 'Brigada y carteles', 'El cartel, para imprimir', 'PDF'], ['quien', 'p-quienes', '¿A quién acudo?', 'Lo que ve tu gente', ''], ['auxilios', 'p-auxilios', 'Primeros auxilios', 'El manual de tu obra', 'PDF']]],
  ['ges', '📚', 'Gestión SIG', 'sig-res sig-doc politica risst iperc-lb pets estandares procedim sig-otros mapas cargar', '^p-(procedimientos|proc|mapas-obra|norma|iperc-lb|procesos|ipets|ipets-.*|eval-docs)$', [
    ['t', 'Subes tu documento o lo armas', 'En Word, Excel o PDF.'], ['s', 'Toma su código y su versión', 'Los que lee en tu documento.'], ['t', 'Lo revisas y lo publicas', 'Recién ahí lo ve tu equipo.'], ['g', 'Tu gente lo lee', 'En la app y en su cartel QR.']], [
    ['docs', 'p-carpetas-obra', 'Documentos', 'El archivo, en su carpeta', 'PDF Word Excel'], MTZ, QRD, AUD('El documento, en el requisito que cumple')]],
  ['doc', '📁', 'Documentos', 'docs fprop docmatriz qr', '^p-(escaneos|escaneo-.*|carpetas-obra|mis-carpetas|qr-docs|qr-doc|scan|scan-pdf)$', [
    ['t', 'Subes o escaneas', 'Desde la computadora o con el celular.'], ['t', 'Eliges de qué es', 'Así llega a su carpeta.'], ['s', 'Queda para todo tu equipo', 'La misma carpeta en la app y en la web.']], [
    ['docs', 'p-carpetas-obra', 'Documentos', 'Cada archivo, en su carpeta', 'PDF Word Excel'], MTZ, QRD, INF('Lo que elijas como anexo'), AUD('Los que pide cada requisito')]],
  ['env', '📤', 'Enviar documentos', 'envios', '', [
    ['t', 'Subes los archivos', 'De tu computadora.'], ['t', 'Pones su correo y los días', 'Sale desde tu propia cuenta.'], ['e', 'Lo abre sin tener cuenta', 'Ve quién se lo manda y lo baja.'], ['s', 'El enlace se anula solo', 'El día que dijiste; los archivos se borran.']], [
    ['envios', '', 'Enviar documentos', 'Quién lo abrió, cuántas veces y cuándo vence', '']]],
  ['fmt', '🧾', 'Formatos y señales', 'formatos senales', '^p-(fmts|senales|senal|senal-.*|formatos)$', [
    ['t', 'Eliges el formato', 'Con tu logo, su código y su versión.'], ['t', 'Lo ves y lo imprimes', 'En blanco, para llenar a mano.'], ['t', 'Escaneas el que llenaste', 'Y queda con los demás.']], [
    ['fprop', '', 'Formatos de la empresa', 'Los tuyos, tal como los subiste', 'PDF Word Excel'], ['docs', 'p-carpetas-obra', 'Documentos', 'El papel lleno, escaneado', 'PDF']]],
  ['qui', '🧪', 'Productos químicos', 'quimicos', '^p-(msds|msds-.*|quimico|quim-.*)$', [
    ['t', 'Cargas el producto', 'Con su hoja MSDS.'], ['s', 'Sale su etiqueta', 'Con sus pictogramas y su rombo.'], ['t', 'Pegas su QR', 'En el envase o en el almacén.'], ['g', 'Lo escanean', 'Sus riesgos, su EPP y qué hacer.']], [
    ['quimicos', 'p-msds', 'Productos químicos', 'La hoja, la etiqueta y la lista del almacén', 'PDF']]],
  ['amb', '🌱', 'Medio ambiente', 'ambiente huella inf-amb', '^p-ambiente', [
    ['t', 'Registras lo del mes', 'Residuos, agua y combustible, con su papel.'], ['s', 'Calcula la huella', 'En toneladas de CO₂, por alcance.'], ['t', 'Bajas el informe', 'Con sus certificados en los anexos.']], [
    ['inf-amb', '', 'Informe de medio ambiente', 'El del mes', 'PDF Excel'], ['huella', '', 'Huella de carbono', 'Mes a mes, con sus factores', 'Excel'], AUD('Los registros de ISO 14001')]],
  ['aud', '🗂️', 'Auditoría', 'aud cert aud-sala aud-sim aud-int aud-acc aud-rev k3', '^p-auditoria$', [
    ['s', 'Junta lo que la obra registra', 'Requisito por requisito.'], ['t', 'Ves qué falta', 'O qué está viejo.'], ['t', 'Cierras tus hallazgos', 'Con su acción, su responsable y su evidencia.'], ['t', 'Bajas la carpeta', 'Ordenada para el auditor.']], [
    AUD('Todo, por requisito'), ['aud-int', '', 'Auditoría interna', 'La lista y su informe', 'PDF'], ['aud-acc', '', 'Hallazgos y acciones', 'Lo que está por cerrar', ''], ['aud-sala', '', 'Sala con tu consultor', 'Lo que compartes con él', '']]],
  ['fre', '📍', 'Frentes y producción', 'frentes prod', '^p-(frentes|frente|prod)$', [
    ['t', 'Creas el frente', 'Con su responsable de Producción y el de SST.'], ['t', 'Producción pone lo que hará', 'La actividad, su fecha y su cuadrilla.'], ['s', 'Te dice qué pide SST antes', 'Para que no empiece sin eso.']], [
    ['prod', 'p-prod', 'Producción', 'El avance y las paradas', ''], ['insp', 'p-inspec', 'Inspecciones', 'Las de cada frente', ''], INF('El corte por frente'), ['mapas', 'p-mapas-obra', 'Mapas de obra', 'El de cada frente', 'PDF']]],
  ['sub', '🏗️', 'Subcontratas', 'cad cad-obs cad-ges cad-inf cad-est cad-insp cum-emp cum-sup cum-fis cum-matriz cum-consol arr-ini hoy-obra cen-tablero cen-obs cen-infsub cen-estsub est-arbol', '^p-(cad|cad-.*|cum-emp|ges|hoysub|isa|isa-.*|sup-ent)$', [
    ['t', 'La invitas con su RUC', 'Su empresa queda registrada al aceptar.'], ['e', 'Sube sus documentos', 'Los que tú le exiges, con su plazo.'], ['t', 'Los apruebas u observas', 'El aprobado es el que vale en la obra.'], ['e', 'Registra su día a día', 'Tú lo ves sin que te lo mande.']], [
    ['cad-ges', 'p-ges', 'Documentos de gestión', 'Los de cada subcontrata, en sus carpetas', 'ZIP'], ['cad-obs', 'p-cad-obs', 'Observaciones', 'Lo que les dejaste y su levantamiento', ''], ['cad-inf', 'p-isa', 'Informes de las contratistas', 'Lo que entregó cada una', 'ZIP'], ['cum-emp', 'p-cad', 'Comparativo de contratistas', 'La nota de cada empresa', ''], EST('Las horas y los índices de cada una')]],
  ['enc', '📌', 'Encargos y pendientes', 'cad-enc avisos', '^p-(enc|pend-area|trabpend)$', [
    ['t', 'Encargas a tu supervisor', 'Punto por punto y con su plazo.'], ['g', 'Lo llena en el celular', 'Con foto o con el escáner.'], ['t', 'Lo revisas', 'Lo apruebas o lo devuelves.']], [
    ['cad-enc', 'p-enc', 'Encargos a mi equipo', 'Lo entregado, en su carpeta', 'PDF'], ['avisos', 'p-pend-area', 'Pendientes por área', 'Lo que falta y desde cuándo', '']]],
  ['cmu', '💬', 'Comunicación', 'chat llamada boletines noticias', '^p-(boletines|bol-vistos|boletin|noticias|mural|chat-obra|canales|avisos-obra)$', [
    ['t', 'Escribes o publicas', 'A toda la obra o a un grupo.'], ['g', 'Les llega a su celular', 'En el boletín, dicen «entendido».'], ['s', 'Ves quién lo vio', 'Y a quién le falta.']], [
    ['boletines', 'p-boletines', 'Boletines', 'Cada uno con su acuse', ''], ['antesdespues', 'p-obs-ad', 'Antes y Después', 'Las observaciones con foto del chat', 'PDF Excel'], ['chat', '', 'Chat de la obra', 'Los pendientes y los acuerdos', '']]],
  ['rec', '🏅', 'Reconocer lo bueno', 'buenas tdm', '^p-(buenas|buena-.*|tdm|tdm-puntos)$', [
    ['g', 'Registran lo que salió bien', 'Con su foto.'], ['t', 'Pones la nota del día', 'A toda la cuadrilla de una vez.'], ['s', 'Sale el ranking del mes', 'Con lo que juntó cada uno.'], ['t', 'Lo reconoces', 'Con su diploma.']], [
    ['tdm', 'p-tdm', 'Trabajador del mes', 'El ranking y el diploma', 'PDF'], ['buenas', 'p-buenas', 'Buenas prácticas', 'Para repetirlas en otro frente', ''], INF('Las buenas prácticas del mes')]],
  ['voz', '🗣️', 'La voz de tu gente', 'denuncias pulso', '^p-(denuncias|pulso-res|buzon-sup)$', [
    ['g', 'Escriben sin su nombre', 'Desde su celular.'], ['t', 'Lo lees y respondes', 'Sin saber quién fue.'], ['s', 'Junta los resultados', 'Solo con 5 respuestas o más.']], [
    ['denuncias', 'p-denuncias', 'Denuncias', 'Cada una con tu respuesta', ''], ['pulso', 'p-pulso-res', 'Pulso de seguridad', 'Los resultados por tema', '']]],
  ['vis', '🎫', 'Visitas', 'visitas', '^p-visitas$', [
    ['g', 'Escanean el QR de la puerta', 'Con su inducción de dos minutos.'], ['s', 'Queda su entrada', 'De dónde viene y a quién visita.'], ['s', 'Ves quién sigue adentro', 'Y a qué hora salió cada uno.']], [
    ['visitas', 'p-visitas', 'Visitas', 'La lista, con su entrada y su salida', '']]],
  ['alt', '⚠️', 'Trabajos de alto riesgo', 'alto caida', '^p-(alto|caida|ventila|arh|andamios)$', [
    ['t', 'Eliges el trabajo', 'Altura, izaje, excavación, caliente, eléctrico o confinado.'], ['s', 'Hace la cuenta', 'El espacio de caída o cuánto ventilar.'], ['t', 'Lo guardas', 'Tu cuadrilla lo ve en su app.'], ['g', 'Sacan su permiso', 'Junto con el ATS.']], [
    ['alto', 'p-alto', 'Trabajos de alto riesgo', 'Lo que guardaste', ''], ['ats', 'p-ats', 'ATS e IPERC', 'El ATS y sus permisos', 'PDF']]],
  ['amo', '📄', 'Amonestaciones', 'amon', '^p-(amonestaciones|amon-.*)$', [
    ['t', 'Registras la falta', 'Qué pasó y qué medida toca.'], ['g', 'Se firma la papeleta', 'Con sus cuatro firmas.'], ['s', 'Queda en su legajo', 'La del trabajador, por mes.']], [
    ['amon', 'p-amonestaciones', 'Amonestaciones', 'La papeleta con sus firmas', 'PDF'], LEG('Sus papeletas')]],
  ['res', '📊', 'Resumen de la obra', 'resumen os', '', [
    ['s', 'Suma lo que registra tu obra', 'Personal, ATS, inspecciones, reportes y documentos.'], ['s', 'Te marca lo que falta', 'Y a quién le toca.'], ['t', 'Decides con eso', 'O se lo muestras a tu gerencia.']], [
    INF('Lo mismo, en un documento'), EST('Los índices y su tendencia'), AUD('Lo que falta para una fiscalización')]],
  ['emp', '🏢', 'Datos de la empresa', 'empresa', '^p-empleador$', [
    ['t', 'Pones la razón social y el logo', 'Una sola vez.'], ['t', 'Y el código de tus formatos', 'Con su versión y su fecha.'], ['s', 'Sale en cada registro', 'En la cabecera, en la app y en la web.']], [
    ['formatos', 'p-fmts', 'Formatos', 'En blanco, con tu logo y tu código', 'PDF'], MTZ, INF('En la portada')]],
  ['rie', '🔮', 'Anticipar riesgos', 'riesgos-obra', '^p-riesgos$', [
    ['s', 'Mira tus registros', 'Reportes, inspecciones, accidentes y personal.'], ['s', 'Te dice qué se está armando', 'Con su porqué y de dónde sale.'], ['t', 'Actúas hoy', 'Antes de que pase.']], [
    ['reportes', 'p-reporte', 'Actos y condiciones', 'De aquí salen las tendencias', ''], ['insp', 'p-inspec', 'Inspecciones', 'Para revisar ese punto', '']]],
  ['erg', '🪑', 'Ergonomía', 'ergo ergo-video', '^p-ergo$', [
    ['t', 'Revisas el puesto', 'Con una lista corta o con un video.'], ['s', 'Te dice qué cambiar', 'La silla, la mesa, la pantalla o la postura.']], [
    ['ergo', 'p-ergo', 'Ergonomía', 'Lo revisado y qué cambiar', '']]],
  ['uti', '🛠️', 'Utilitarios', 'util', '', [
    ['t', 'Eliges tus PDF o tus fotos', 'De tu computadora.'], ['t', 'Los unes, los giras o los firmas', 'También los folias y los sellas.'], ['s', 'Sale el archivo nuevo', 'Se hace en tu computadora: no se sube.']], [
    ['docs', 'p-carpetas-obra', 'Documentos', 'Solo si eliges guardarlo ahí', 'PDF']]],
  ['equ', '➕', 'Sumar gente', 'equipo sec-equipo', '^p-invitar$', [
    ['t', 'Eliges a quién sumas', 'A tu equipo, a los trabajadores o a una subcontrata.'], ['t', 'Le mandas su enlace', 'Por WhatsApp o con un QR.'], ['g', 'Entran directo', 'Cada uno a su área, sin que lo apruebes otra vez.']], [
    ['equipo', 'p-invitar', 'Obras y equipo', 'Tu equipo y quién pide entrar', ''], ['personas', 'p-trabajadores', 'Personal', 'Los trabajadores que entraron', ''], ['cad', 'p-cad', 'Empresas de la obra', 'Las subcontratas unidas', '']]]
  ].map(function(x){ return { k:x[0], ic:x[1], n:x[2], w:x[3].split(' '), a:x[4] ? new RegExp(x[4]) : null, p:x[5], v:x[6] }; });
  function deWeb(id){ return L.filter(function(m){ return m.w.indexOf(id) > -1; })[0] || null; }
  function deApp(p){ return L.filter(function(m){ return m.a && m.a.test(p); })[0] || null; }
  var Q = { t:['🦺', 'Tú'], g:['👷', 'Tu gente'], s:['⚙️', 'Solo'], e:['🏗️', 'La otra empresa'] };
  function css(){
    if(document.getElementById('mpa-css')) return; var s = document.createElement('style'); s.id = 'mpa-css';
    s.textContent = '.mpa{--l:rgba(120,140,152,.5);display:grid;grid-template-columns:minmax(0,1fr);gap:22px}@media(min-width:820px){.mpa.ancho{grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);gap:30px}}.mpa h3{font-size:12.5px;letter-spacing:.05em;text-transform:uppercase;font-weight:700;margin:0 0 12px;opacity:.72}' +
      '.mpa-p{list-style:none;margin:0;padding:0}.mpa-p li{position:relative;display:flex;gap:12px;align-items:flex-start;border:1.5px solid rgba(120,140,152,.34);border-radius:14px;padding:11px 13px;margin:0 0 26px}.mpa-p li:not(:last-child):after{content:"";position:absolute;left:50%;bottom:-23px;width:2px;height:15px;background:var(--l)}.mpa-p li:not(:last-child):before{content:"";position:absolute;left:calc(50% - 4px);bottom:-25px;border:5px solid transparent;border-top:7px solid var(--l);border-bottom:0}.mpa-p li:last-child{margin-bottom:0}.mpa-p li.s{border-style:dashed}' +
      '.mpa-p b{display:block;font-size:15px;line-height:1.3}.mpa-p small{display:block;font-size:13px;line-height:1.4;opacity:.78;margin-top:1px}.mpa-q{flex:0 0 58px;text-align:center;font-size:11px;font-weight:700;line-height:1.2;opacity:.85}.mpa-q i{display:block;font-style:normal;font-size:21px;line-height:1.25}' +
      '.mpa-t{position:relative;padding:0 0 0 24px}.mpa-n{position:relative;display:inline-flex;align-items:center;gap:8px;margin:0 0 14px -24px;padding:9px 15px;border-radius:99px;background:rgba(245,183,0,.2);font-weight:800;font-size:14.5px;line-height:1.25}.mpa-t ul{list-style:none;margin:0;padding:0}.mpa-t ul>li{position:relative;margin:0;padding:0 0 10px}.mpa-t ul>li:before{content:"";position:absolute;left:-12px;top:-14px;bottom:0;width:2px;background:var(--l)}.mpa-t ul>li:last-child:before{bottom:auto;height:42px}.mpa-t ul>li:after{content:"";position:absolute;left:-12px;top:26px;width:12px;height:2px;background:var(--l)}' +
      '.mpa-d{display:flex;gap:10px;align-items:center;width:100%;min-height:54px;text-align:left;font:inherit;color:inherit;background:transparent;border:1.5px solid rgba(120,140,152,.34);border-radius:12px;padding:8px 12px;margin:0;box-shadow:none}button.mpa-d{cursor:pointer}button.mpa-d:hover,button.mpa-d:focus-visible{border-color:#1B5FA8;outline:none;box-shadow:0 0 0 3px rgba(27,95,168,.16)}.mpa-d>span{flex:1;min-width:0}.mpa-d b{display:block;font-size:14.5px;line-height:1.3}.mpa-d small{display:block;font-size:12.5px;line-height:1.35;opacity:.78}.mpa-d em{font-style:normal;font-size:11px;font-weight:700;border-radius:6px;padding:2px 6px;background:rgba(27,95,168,.13);display:inline-block;margin:4px 4px 0 0}.mpa-d>i{font-style:normal;opacity:.6}' +
      '#mpa-bt{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:calc(var(--mpa-b,18px) + env(safe-area-inset-bottom,0px));z-index:24;display:flex;align-items:center;gap:0;height:48px;min-width:48px;width:auto;padding:0 12px;border-radius:99px;border:1px solid rgba(255,255,255,.25);background:#0B2A3A;color:#fff;font:inherit;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 6px 18px rgba(6,24,34,.32);transition:transform .22s ease,opacity .22s ease;margin:0}#mpa-bt svg{display:block}#mpa-bt span{max-width:0;overflow:hidden;white-space:nowrap;transition:max-width .22s ease,margin .22s ease}#mpa-bt:hover span,#mpa-bt:focus-visible span,#mpa-bt.nuevo span{max-width:170px;margin-left:8px}#mpa-bt:focus-visible{outline:3px solid #F5B700;outline-offset:2px}#mpa-bt.baja{transform:translateY(90px);opacity:0;pointer-events:none}@media(prefers-reduced-motion:reduce){#mpa-bt,#mpa-bt span{transition:none}}@media print{#mpa-bt{display:none!important}}';
    document.head.appendChild(s);
  }
  function E(x){ return String(x == null ? '' : x).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  var MIN = { programas:1, objetivos:1, aud:3, 'inf-salud':3, 'inf-amb':3, huella:3, 'aud-sala':3, 'aud-int':4, 'aud-acc':4 };   /* desde qué plan está en la web (INI_VITRINA) */
  /* op: { web:bool, plan:orden del plan (en la app), puede(id) → ¿la sección está en su cuenta?, T(texto) → traducido (ya en HTML) } */
  function html(m, op){
    css(); var T = op.T || E;
    return '<div class="mpa' + (op.ancho ? ' ancho' : '') + '"><section><h3>' + T('Cómo funciona') + '</h3><ol class="mpa-p">' + m.p.map(function(x){ return '<li class="' + x[0] + '"><span class="mpa-q"><i aria-hidden="true">' + Q[x[0]][0] + '</i>' + T(Q[x[0]][1]) + '</span><span><b>' + T(x[1]) + '</b><small>' + T(x[2]) + '</small></span></li>'; }).join('') + '</ol></section>' +
      '<section><h3>' + T('A dónde llega y dónde lo encuentras') + '</h3><div class="mpa-t"><span class="mpa-n"><span aria-hidden="true">' + m.ic + '</span>' + T(m.n) + '</span><ul>' + m.v.filter(function(x){ return op.web ? (!op.puede || op.puede(x[0])) : (x[1] || op.plan == null || op.plan >= (MIN[x[0]] || 0)); }).map(function(x){
        var id = op.web ? x[0] : x[1], ir = !!id, ar = x[4] ? x[4].split(' ') : [];
        var d = '<span><b>' + T(x[2]) + '</b><small>' + T(x[3]) + '</small>' + (ar.length ? ar.map(function(a){ return '<em translate="no" data-sin-trad>' + a + '</em>'; }).join('') : '') + (!op.web && !x[1] ? '<em>' + T('En la web') + '</em>' : '') + '</span>';
        return '<li>' + (ir ? '<button type="button" class="mpa-d" data-ir="' + E(id) + '">' + d + '<i aria-hidden="true">›</i></button>' : '<div class="mpa-d">' + d + '</div>') + '</li>'; }).join('') + '</ul></div></section></div>';
  }
  /* el ícono: se guarda al bajar y vuelve al subir, para no tapar lo que se está llenando */
  var UY = 0;
  function boton(m, abrir, tr, donde){
    var b = document.getElementById('mpa-bt'); if(!m){ if(b) b.remove(); return; } css();
    if(!b){ b = document.createElement('button'); b.type = 'button'; b.id = 'mpa-bt'; (donde || document.body).appendChild(b); if(!boton.on){ boton.on = 1; window.addEventListener('scroll', function(){ var y = window.pageYOffset || 0, x = document.getElementById('mpa-bt'); if(!x || Math.abs(y - UY) < 8) return; x.classList.toggle('baja', y > UY && y > 90); x.classList.remove('nuevo'); UY = y; }, { passive:true }); } }
    var T = tr || function(x){ return x; }, t = T('Cómo funciona'), ya = 0; try{ ya = +localStorage.getItem('sstc_mpa') || 0; if(ya < 3) localStorage.setItem('sstc_mpa', String(ya + 1)); }catch(e){}
    b.className = ya < 3 ? 'nuevo' : ''; UY = window.pageYOffset || 0; b.title = t; b.setAttribute('aria-label', t + ': ' + T(m.n));
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="9" width="6" height="6" rx="1.6"/><rect x="15" y="3" width="6" height="6" rx="1.6"/><rect x="15" y="15" width="6" height="6" rx="1.6"/><path d="M9 12h3M12 6v12M12 6h3M12 18h3"/></svg><span>' + t + '</span>';
    b.onclick = function(){ b.classList.remove('nuevo'); abrir(m); };
  }
  return { L:L, deWeb:deWeb, deApp:deApp, html:html, boton:boton };
})();
