/* OBRASST · LOS PDF DEL LEGAJO DE UN SUPERVISOR (30/12/2026) · los usan el portal (legajos.js) y la app
   · supEntPdf: el registro de la entrevista y de la evaluación inicial: sus datos, su asistencia firmada, sus respuestas, la nota y el resultado;
   · supEvalPdf: una evaluación de desempeño, pilar por pilar y pregunta por pregunta.
   Necesita jsPDF cargado. La firma llega como la guarda la app: { h, p:[[x,y,x,y…]] } sobre 1000 de ancho. */
var SUPDF_T = function(t){ return String(t == null ? '' : t).replace(/[–—]/g, '-').replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, '...').replace(/[^\u0000-\u00FF]/g, ''); };
function _supdf(titulo, ctx){
  var doc = new jspdf.jsPDF({ unit:'pt', format:'a4', compress:true }), W = 595, M = 42, an = W - 2 * M, o = { doc:doc, W:W, M:M, an:an, y:46 }, T = SUPDF_T;
  o.salto = function(n){ if(o.y + n > 792){ doc.addPage(); o.y = 46; } };
  doc.setDrawColor(200, 208, 214); doc.setLineWidth(.7); doc.rect(M, o.y, an, 50); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(11, 42, 58); doc.text(T(titulo), M + 12, o.y + 22);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(90, 100, 110); doc.text(doc.splitTextToSize(T(ctx.obra || ''), an - 24)[0] || '', M + 12, o.y + 38); o.y += 50;
  o.fila = function(P){ var w = an / P.length, h = 28; o.salto(h); P.forEach(function(p, i){ doc.setDrawColor(200, 208, 214); doc.rect(M + i * w, o.y, w, h); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(110, 120, 130); doc.text(T(p[0]), M + i * w + 8, o.y + 10); doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(25, 32, 38); doc.text(doc.splitTextToSize(T(p[1] || '-'), w - 16)[0] || '', M + i * w + 8, o.y + 22); }); o.y += h; };
  o.tit = function(t){ o.salto(46); o.y += 22; doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(11, 42, 58); doc.text(T(t), M, o.y); o.y += 5; doc.line(M, o.y, W - M, o.y); o.y += 4; };
  o.tx = function(t, op){ op = op || {}; doc.setFont('helvetica', op.b ? 'bold' : 'normal'); doc.setFontSize(op.z || 9.5); doc.setTextColor.apply(doc, op.c || [35, 42, 48]); var Q = doc.splitTextToSize(T(t), an - (op.x || 0) - 6), l = (op.z || 9.5) * 1.28; o.salto(Q.length * l + 4); o.y += l; doc.text(Q, M + (op.x || 0), o.y); o.y += (Q.length - 1) * l + (op.d || 1); };
  o.firma = function(tr, x, w, n, c){ var h = 54; if(tr && tr.p && tr.p.length){ var k = Math.min((w - 20) / 1000, h / (tr.h || 380)); doc.setDrawColor(16, 24, 32); doc.setLineWidth(1); tr.p.forEach(function(s){ for(var i = 2; i + 1 < s.length; i += 2) doc.line(x + 10 + s[i - 2] * k, o.y + s[i - 1] * k, x + 10 + s[i] * k, o.y + s[i + 1] * k); }); }
    doc.setDrawColor(150, 160, 168); doc.setLineWidth(.6); doc.line(x + 8, o.y + h + 4, x + w - 8, o.y + h + 4); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(25, 32, 38); doc.text(doc.splitTextToSize(T(n), w - 16)[0] || '', x + w / 2, o.y + h + 16, { align:'center' }); doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(110, 120, 130); doc.text(T(c), x + w / 2, o.y + h + 27, { align:'center' }); };
  o.fin = function(t){ var n = doc.internal.getNumberOfPages(); for(var i = 1; i <= n; i++){ doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(130, 138, 146); doc.text(T(t), M, 822); doc.text(i + ' de ' + n, W - M, 822, { align:'right' }); } return doc; };
  return o;
}
function _supF(iso){ var d = iso ? new Date(iso) : null; if(!d || isNaN(d)) return ''; var z = function(n){ return (n < 10 ? '0' : '') + n; }; return z(d.getDate()) + '/' + z(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()); }
function _supD(f){ var p = String(f || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }
/* e: la entrevista completa (sst_ent_ver); s: { empresa, cargo, frente, ingreso } */
function supEntPdf(e, s, ctx){
  var o = _supdf('ENTREVISTA Y EVALUACIÓN INICIAL DEL SUPERVISOR', ctx || {}), doc = o.doc, ok = e.resultado === 'aprobado', Q = e.preguntas || [];
  o.fila([['Nombre y apellido', e.nombre], ['Documento', e.doc]]); o.fila([['Subcontrata', s.empresa], ['Cargo', s.cargo || 'Supervisor SST'], ['Frente', s.frente]]);
  o.fila([['Fecha y hora', _supF(e.enviado)], ['Entrevistó', e.cerrado_n || e.asig_n], ['Ingresa el', _supD(s.ingreso)]]);
  o.salto(52); o.y += 12; doc.setFillColor.apply(doc, ok ? [231, 246, 238] : (e.resultado ? [253, 232, 232] : [240, 243, 245])); doc.rect(o.M, o.y, o.an, 36, 'F'); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor.apply(doc, ok ? [14, 77, 46] : (e.resultado ? [122, 18, 22] : [70, 80, 88]));
  doc.text(SUPDF_T(ok ? 'APROBADO · HABILITADO' : (e.resultado ? 'DESAPROBADO' : 'SIN RESULTADO TODAVÍA')), o.M + 12, o.y + 23); doc.text(e.nota != null ? String(e.nota) + ' / 100' : '-', o.W - o.M - 12, o.y + 23, { align:'right' }); o.y += 36;
  if(e.coment){ o.tit('Comentario de quien entrevistó'); o.tx(e.coment); }
  if((e.temas || []).length){ o.tit('De qué se conversó'); e.temas.forEach(function(t){ o.tx('- ' + t); }); }
  o.tit('Asistencia'); o.salto(100); o.y += 8; o.firma(e.firma, o.M, o.an / 2, e.nombre || '', 'Entrevistado · Doc. ' + (e.doc || '')); o.firma(e.firma_ent, o.M + o.an / 2, o.an / 2, e.cerrado_n || e.asig_n || '', 'Quien entrevistó'); o.y += 90;
  var bien = Q.filter(function(q){ return q.r === q.c; }).length; o.tit('Sus respuestas · ' + bien + ' de ' + Q.length + ' correctas');
  Q.forEach(function(q, i){ o.salto(44); o.y += 3; o.tx((i + 1) + '. ' + q.t, { b:1 }); o.tx((q.r === q.c ? 'Correcta: ' : 'Respondió: ') + ((q.o || [])[q.r] || '-'), { x:12, c:q.r === q.c ? [20, 110, 66] : [170, 38, 38] }); if(q.r !== q.c) o.tx('Lo correcto: ' + ((q.o || [])[q.c] || ''), { x:12, c:[90, 100, 110] }); });
  return o.fin('Documento interno de la principal. La nota no se le mostró al entrevistado.');
}
/* q: una evaluación (sst_cad_sup_ver); G: los pilares [llave, nombre]; V: las respuestas [valor, texto] */
function supEvalPdf(q, x, G, V, ctx){
  var o = _supdf('EVALUACIÓN DE DESEMPEÑO DEL SUPERVISOR', ctx || {}), doc = o.doc, N = {}; V.forEach(function(v){ N[v[0]] = v[1]; });
  o.fila([['Supervisor', x.nombre], ['Subcontrata', x.empresa]]); o.fila([['Fecha', _supD(q.f)], ['Evaluó', q.por], ['Nota', q.nota + ' / 100']]);
  if(q.coment){ o.tit('Comentario'); o.tx(q.coment); }
  o.tit('Pilar por pilar'); G.forEach(function(g){ var v = q.g && q.g[g[0]]; if(v == null) return; o.salto(20); o.y += 15; doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(35, 42, 48); doc.text(SUPDF_T(g[1]), o.M, o.y); doc.setFillColor(228, 233, 236); doc.rect(o.M + 210, o.y - 7, 240, 7, 'F'); doc.setFillColor.apply(doc, v >= 80 ? [47, 158, 111] : (v >= 60 ? [201, 138, 0] : [192, 57, 43])); doc.rect(o.M + 210, o.y - 7, 2.4 * v, 7, 'F'); doc.setFont('helvetica', 'bold'); doc.text(String(Math.round(v)), o.W - o.M, o.y, { align:'right' }); });
  o.tit('Pregunta por pregunta'); (q.resp || []).forEach(function(r){ var Q = doc.splitTextToSize(SUPDF_T(r.t), o.an - 90); o.salto(Q.length * 12 + 6); o.y += 14; doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(35, 42, 48); doc.text(Q, o.M, o.y); doc.setFont('helvetica', 'bold'); doc.setTextColor.apply(doc, r.v === '2' ? [20, 110, 66] : (r.v === '0' ? [170, 38, 38] : [90, 100, 110])); doc.text(SUPDF_T(N[r.v] || '-'), o.W - o.M, o.y, { align:'right' }); o.y += (Q.length - 1) * 12; });
  return o.fin('Documento interno: no se comparte con la subcontrata.');
}
/* la carta de una llamada de atención o una amonestación a una subcontrata por no registrar su semana. m: la medida; f: { nombre, ruc, d0, d1 } */
function semCartaPdf(m, f, ctx){
  var am = m.tipo === 'amonestacion', o = _supdf((am ? 'AMONESTACIÓN ESCRITA' : 'LLAMADA DE ATENCIÓN') + ' N.° ' + (m.n || ''), ctx || {}), D = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  o.fila([['Para', f.nombre], ['RUC', f.ruc]]); o.fila([['Fecha', _supF(m.t)], ['Semana', _supD(f.d0) + ' al ' + _supD(f.d1)], ['Plazo para regularizar', _supD(m.plazo)]]);
  o.tit('Motivo'); o.tx('La empresa no registró su personal en obra ni sus horas hombre en los días que se detallan. Esa información se necesita para la estadística de seguridad de la obra.', { d:4 }); if(m.motivo) o.tx(m.motivo, { d:4 });
  o.tit('Días sin registrar'); (m.dias || []).forEach(function(d){ o.tx('- ' + D[new Date(d + 'T12:00:00').getDay()] + ' ' + _supD(d)); });
  o.tit('Qué corresponde'); o.tx('Completar esos días en OBRASST hasta el ' + _supD(m.plazo) + '. La empresa puede presentar su descargo en la misma aplicación.');
  if(m.descargo){ o.tit('Descargo de la empresa'); o.tx(m.descargo); o.tx((m.descargo_por || '') + ' · ' + _supF(m.descargo_t), { z:8.5, c:[110, 120, 130] }); }
  o.tit('Constancia'); o.tx('Emitida por ' + (m.por || '-') + ' el ' + _supF(m.t) + '.'); o.tx(m.visto ? 'Vista por ' + (m.visto_por || 'la empresa') + ' el ' + _supF(m.visto) + '.' : 'Todavía sin abrir por la empresa.'); if(m.estado === 'cumplida') o.tx('Regularizada el ' + _supF(m.cumplida) + '.'); if(m.estado === 'anulada') o.tx('Sin efecto: ' + (m.nota || ''));
  return o.fin('Emitida desde OBRASST');
}
