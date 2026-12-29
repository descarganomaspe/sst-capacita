/* portal/chk-semana.js · EL CHECK LIST DE LA SEMANA, EN HORIZONTAL (30/12/2026) · el mismo archivo para la web y la app
   Marcelo: «formatos de checklists: opción semanal en orientación horizontal… para herramientas y equipos, excluyendo vehículos y grúas… aprovechando mejor el espacio».
   Una hoja A4 echada con los siete días (lunes a domingo), de dos maneras:
   · 'uno'    un equipo por hoja: los puntos hacia abajo y los días al costado, con quién revisó y su firma cada día
   · 'varios' varios equipos en una hoja: cada uno en su fila; si algo no cumple, en su día va el número del punto
   En blanco (para llenar a mano) o ya lleno con lo que se registró esa semana en la app o con el QR (CHS.armar, sobre imdArmar: el mismo motor del check list mensual).
   Una hoja: { n, cod, rev, fecha, puntos:[{b,t}], filas:[{ cod, eq, ub, d:[{ v:{i:'C'}, por, o:[{i,o}] }|null ×7] }], sem:{ dias:[7 fechas], n, ini, fin } | null } */
var CHS = (function(){
  'use strict';
  var DN = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
  var L = [{ k:'varios', n:'Varios en una hoja', d:'Cada equipo en su fila. Si algo no cumple, se anota el número del punto' }, { k:'uno', n:'Un equipo por hoja', d:'Todos sus puntos hacia abajo y los siete días al costado' }];
  /* los vehículos y las grúas no van: su revisión es de cada turno, con su operador */
  var NO = /gr[uú]as?\b|cami[oó]n|camioneta|montacarga|maquinaria|veh[ií]culo|equipo pesado|excavadora|cargador|volquete|cisterna|rodillo|motoniveladora|tractor|minibus|\bbus\b|\bauto\b/i;
  function va(n){ return !!n && !NO.test(String(n)); }
  function dma(f){ var p = String(f || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }
  /* la semana (lunes a domingo) de una fecha AAAA-MM-DD */
  function semana(f){
    var d = new Date(String(f).slice(0, 10) + 'T12:00:00Z'), l = (d.getUTCDay() + 6) % 7, D = [], i; d.setUTCDate(d.getUTCDate() - l);
    for(i = 0; i < 7; i++){ D.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); }
    var j = new Date(D[3] + 'T12:00:00Z'), e = new Date(Date.UTC(j.getUTCFullYear(), 0, 4, 12)), n = 1 + Math.round(((j - e) / 864e5 - 3 + ((e.getUTCDay() + 6) % 7)) / 7);
    return { dias:D, n:n, ini:D[0], fin:D[6] };
  }
  function semanas(hoy, k){ var A = [], d = new Date(String(hoy).slice(0, 10) + 'T12:00:00Z'); for(var i = 0; i < k; i++){ A.push(semana(d.toISOString())); d.setUTCDate(d.getUTCDate() - 7); } return A; }
  /* lo registrado en la semana → una hoja por check list. filas y qr: lo mismo que recibe imdArmar */
  function armar(filas, qr, S){
    var H = {}, O = [], N = function(x){ return String(x || '').toLowerCase().replace(/\s+/g, ' ').trim(); };
    S.dias.forEach(function(f, di){
      var es = function(r){ return String((r && r.fecha) || '').slice(0, 10) === f; };
      imdArmar((filas || []).filter(es), (qr || []).filter(es)).forEach(function(h){
        if(!va(h.n)) return;
        var G = H[h.k]; if(!G){ G = H[h.k] = { n:h.n.replace(/ \(con el QR\)$/, ''), qr:h.origen === 'qr', puntos:[], pk:{}, filas:[], fk:{}, sem:S, ins:0 }; O.push(G); } G.ins += h.ins;
        var m = h.puntos.map(function(p){ var k = N(p.b) + '|' + N(p.t); if(G.pk[k] == null){ G.pk[k] = G.puntos.length; G.puntos.push({ b:lim(p.b), t:lim(p.t) }); } return G.pk[k]; });
        h.filas.forEach(function(F){
          var q = G.fk[F.k]; if(!q){ var c = F.n.split(' · '); q = G.fk[F.k] = { cod:c.length > 1 ? c[0] : '', eq:c.length > 1 ? c.slice(1).join(' · ') : F.n, ub:'', d:[null, null, null, null, null, null, null] }; G.filas.push(q); }
          var v = {}; Object.keys(F.v).forEach(function(i){ v[m[i]] = F.v[i]; }); q.d[di] = { v:v, por:Object.keys(F.quien).join(', '), o:F.nc.map(function(x){ return { i:m[x.i], o:x.o }; }) };
        });
      });
    });
    O.forEach(function(G){ delete G.pk; delete G.fk; G.filas.sort(function(a, b){ return (a.cod + a.eq).localeCompare(b.cod + b.eq, 'es', { numeric:true }); }); });
    return O.sort(function(a, b){ return a.n.localeCompare(b.n, 'es'); });
  }
  function blanco(t, filas){ var P = []; (t.b || []).forEach(function(b){ (b[1] || []).forEach(function(x){ P.push({ b:lim(b[0]), t:lim(x) }); }); }); return { n:t.n, puntos:P, filas:filas || [], sem:null }; }
  /* la letra del PDF no trae pulgadas ni ciertos signos */
  function lim(t){ return String(t || '').replace(/[″“”]/g, '"').replace(/[′‘’]/g, "'").replace(/≥/g, 'mayor o igual a ').replace(/≤/g, 'hasta ').replace(/→/g, '-').replace(/…/g, '...'); }
  function malos(d){ return d ? Object.keys(d.v).filter(function(i){ return d.v[i] === 'NC' || d.v[i] === 'M'; }).map(Number).sort(function(a, b){ return a - b; }) : []; }
  /* «Vie · puntos 2 y 6: qué se encontró», un renglón por cada cosa distinta */
  function junta(x, q, P){
    var G = {}, O = []; malos(x).forEach(function(z){ var o = lim(((x.o || []).filter(function(w){ return w.i === z && w.o; })[0] || {}).o || (P ? P[z].t.replace(/\.$/, '') : '')); if(!G[o]){ G[o] = []; O.push(o); } G[o].push(z + 1); });
    return O.map(function(o){ var n = G[o]; return DN[q].charAt(0) + DN[q].slice(1).toLowerCase() + ' · ' + (n.length > 1 ? 'puntos ' + n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : 'punto ' + n[0]) + (o ? ': ' + o : ''); });
  }
  /* ══ EL PDF ══ C: { razon, obra, logo:{du,r}, cod(h)|cod, rev, fecha } */
  function pdf(hojas, modo, C){
    C = C || {}; var J = (typeof jspdf !== 'undefined' && jspdf.jsPDF) || window.jspdf.jsPDF, d = new J({ unit:'mm', format:'a4', orientation:'landscape', compress:true });
    var W = 297, HH = 210, M = 8, AN = W - 2 * M, TI = [11, 42, 58], GR = [98, 112, 122], RA = [150, 160, 168], CL = [238, 242, 245], VE = [18, 122, 71], RO = [183, 47, 43], prim = true, MM = 0.3528;
    var F = function(e, s, c){ d.setFont('helvetica', e); d.setFontSize(s); c = c || TI; d.setTextColor(c[0], c[1], c[2]); }, R = function(c, g){ d.setDrawColor(c[0], c[1], c[2]); d.setLineWidth(g || 0.2); }, cel = function(x, y, w, h, f){ if(f){ d.setFillColor(f[0], f[1], f[2]); d.rect(x, y, w, h, 'FD'); } else d.rect(x, y, w, h); };
    var cabe = function(t, w, s, min, n){ var l; for(;;){ d.setFontSize(s); l = d.splitTextToSize(String(t || ''), w); if(l.length <= (n || 1) || s <= min) break; s -= 0.2; } return { l:l.slice(0, n || 1), s:s }; };
    var pinta = function(t, x, y, w, h, e, s, min, n, c, al){ F(e, s, c); var q = cabe(t, w, s, min, n), lh = q.s * MM * 1.16; q.l.forEach(function(z, i){ d.text(z, al === 'center' ? x + w / 2 : x, y + h / 2 + q.s * MM * 0.36 - (q.l.length - 1) * lh / 2 + i * lh, al === 'center' ? { align:'center' } : undefined); }); };
    var marca = function(e, x, y, w, h){ var a = Math.min(w, h, 5) * 0.32, cx = x + w / 2, cy = y + h / 2; if(e === 'C' || e === 'B'){ if(e === 'B'){ pinta('B', x, y, w, h, 'bold', 7, 6, 1, VE, 'center'); return; } R(VE, 0.5); d.line(cx - a, cy + a * 0.1, cx - a * 0.25, cy + a * 0.85); d.line(cx - a * 0.25, cy + a * 0.85, cx + a * 1.1, cy - a * 0.9); } else if(e === 'NC'){ R(RO, 0.55); d.line(cx - a * 0.8, cy - a * 0.8, cx + a * 0.8, cy + a * 0.8); d.line(cx - a * 0.8, cy + a * 0.8, cx + a * 0.8, cy - a * 0.8); } else pinta(e === 'NA' ? 'NA' : e, x, y, w, h, 'bold', 6.4, 5, 1, e === 'M' ? RO : GR, 'center'); R(RA); };
    function cab(h){
      if(!prim) d.addPage('a4', 'landscape'); prim = false; var hC = 17, wL = 38, wD = 50, xT = M + wL, wT = AN - wL - wD, xD = xT + wT, K = typeof C.de === 'function' ? C.de(h) : C;
      R(TI, 0.35); d.rect(M, M, AN, hC); d.line(xT, M, xT, M + hC); d.line(xD, M, xD, M + hC);
      if(C.logo && C.logo.du){ var a = hC - 4, b = a * (C.logo.r || 2.2); if(b > wL - 5){ b = wL - 5; a = b / (C.logo.r || 2.2); } try{ d.addImage(C.logo.du, M + (wL - b) / 2, M + (hC - a) / 2, b, a, undefined, 'FAST'); }catch(_e){} } else pinta((C.razon || 'TU EMPRESA').toUpperCase(), M + 2, M, wL - 4, hC, 'bold', 7.6, 6, 3, TI, 'center');
      var ti = h.n.replace(/^check\s*list\s*(de\s+)?/i, 'Check list semanal de ').replace(/semanal de general/i, 'semanal general'); if(ti === h.n) ti = h.n + ' · semanal';
      pinta(ti.toUpperCase(), xT + 3, M + 0.5, wT - 6, hC - 6, 'bold', 13, 8.5, 1, TI, 'center'); pinta([C.razon, C.obra].filter(Boolean).join(' · '), xT + 3, M + hC - 6.4, wT - 6, 5, 'normal', 7.4, 6, 1, GR, 'center');
      [['Código', (K && K.cod) || ''], ['Versión', (K && K.cod && K.rev) || ''], ['Fecha de versión', (K && K.cod && K.fecha) || ''], ['Página', '']].forEach(function(f, i){ var y = M + i * hC / 4; if(i){ R(TI, 0.2); d.line(xD, y, xD + wD, y); } F('normal', 6.6, GR); d.text(f[0], xD + 1.6, y + 2.9); F('bold', 6.8); d.text(String(f[1]).slice(0, 26), xD + 22, y + 2.9); });
      return M + hC + 2;
    }
    function datos(y, G){ var h = 8.6; R(RA); G.forEach(function(f){ var tot = f.reduce(function(a, c){ return a + c[1]; }, 0), x = M; f.forEach(function(c){ var w = AN * c[1] / tot; d.rect(x, y, w, h); F('bold', 5.9, GR); d.text(c[0].toUpperCase(), x + 1.5, y + 2.6); if(c[2]) pinta(c[2], x + 1.5, y + 2.7, w - 3, h - 3, 'normal', 8.4, 6, 1, [30, 36, 42]); x += w; }); y += h; }); return y + 2; }
    var semTx = function(h){ return h.sem ? 'Del ' + dma(h.sem.ini) + ' al ' + dma(h.sem.fin) + ' (semana ' + h.sem.n + ')' : 'Del ____ /____ /______  al ____ /____ /______'; };
    var diasCab = function(h, x, y, w, al){ DN.forEach(function(n, i){ R(TI, 0.2); cel(x + i * w, y, w, al, TI); F('bold', 7.4, [255, 255, 255]); d.text(n, x + i * w + w / 2, y + (h.sem ? al / 2 - 0.3 : al / 2 + 1), { align:'center' }); if(h.sem){ F('normal', 6.2, [200, 214, 222]); d.text(h.sem.dias[i].slice(8) + '/' + h.sem.dias[i].slice(5, 7), x + i * w + w / 2, y + al - 1.4, { align:'center' }); } }); };
    var pieDias = function(h, x0, wIzq, x, y, w, por, aQ, aF){ R(RA); [['Quién revisó', aQ], ['Firma', aF]].forEach(function(f, k){ cel(x0, y, wIzq, f[1], CL); pinta(f[0].toUpperCase(), x0 + 2, y, wIzq - 4, f[1], 'bold', 6.8, 6, 1); for(var i = 0; i < 7; i++){ R(RA); d.rect(x + i * w, y, w, f[1]); if(por[i]) pinta(k ? 'Registrado en OBRASST' : por[i], x + i * w + 0.7, y, w - 1.4, f[1], 'normal', k ? 5 : 6, 4.4, 3, k ? GR : TI, 'center'); } y += f[1]; }); return y; };
    var firmaSup = function(x, y, w, h){ R(RA); d.rect(x, y, w, h); F('bold', 5.9, GR); d.text('V°B° DEL SUPERVISOR SST · NOMBRE, FIRMA Y FECHA', x + 1.5, y + 2.6); };
    /* lo que no cumplió (lleno) o los renglones para escribirlo (en blanco) */
    var obs = function(T, y, h, w){ R(RA); d.rect(M, y, w, h); F('bold', 5.9, GR); d.text('OBSERVACIONES Y QUÉ SE HIZO', M + 1.5, y + 2.6); if(T.length){ F('normal', 6.8, [60, 60, 60]); var l = [], s = 7; for(;;){ d.setFontSize(s); l = []; T.forEach(function(t){ l = l.concat(d.splitTextToSize('• ' + t, w - 3)); }); if(l.length * s * MM * 1.18 <= h - 4 || s <= 5.2) break; s -= 0.2; } var cab = Math.floor((h - 4) / (s * MM * 1.18)); if(l.length > cab){ l = l.slice(0, cab - 1); l.push('… el resto está en cada inspección, en OBRASST.'); } l.forEach(function(t, i){ d.text(t, M + 1.5, y + 5.4 + i * s * MM * 1.18); }); } else for(var k = y + 7.4; k < y + h - 1; k += 5) { R([205, 211, 216], 0.15); d.line(M + 2, k, M + w - 2, k); } };
    var clave = function(t){ F('normal', 6.4, GR); d.text(t, M, HH - 4.6); d.text('Generado con OBRASST', W - M, HH - 4.6, { align:'right' }); };
    /* ── un equipo por hoja ── */
    function uno(h, f){
      var P = h.puntos.length ? h.puntos : [{ b:'', t:'' }], wP = 30, wN = 7, wD = 17, wT = AN - wP - wN - 7 * wD, xD = M + wP + wN + wT, aO = 19, aQ = 7, aF = 8.4, i = 0, cont = false, D = (f && f.d) || [];
      while(i < P.length){
        var y = datos(cab(h), cont ? [[['Equipo', 3, f ? [f.cod, f.eq].filter(Boolean).join(' · ') : ''], ['Semana', 2, semTx(h)]]] : [[['Obra o proyecto', 2.2, C.obra || ''], ['Frente o área', 1.6, (f && f.ub) || ''], ['Semana', 1.9, semTx(h)]], [['Código', 1, (f && f.cod) || ''], ['Equipo o herramienta', 1.7, (f && f.eq) || ''], ['Marca, modelo y serie', 1.7, (f && f.ma) || ''], ['Quién lo usa', 1.3, (f && f.us) || ''], ['Color de cinta del mes', 1, (f && f.co) || '']]]), aC = h.sem ? 8.4 : 6.4;
        R(TI, 0.2); [['PARTE', M, wP], ['N.º', M + wP, wN], ['QUÉ SE REVISA', M + wP + wN, wT]].forEach(function(c){ cel(c[1], y, c[2], aC, TI); pinta(c[0], c[1] + 1, y, c[2] - 2, aC, 'bold', 7.4, 6, 1, [255, 255, 255], c[0] === 'QUÉ SE REVISA' ? '' : 'center'); }); diasCab(h, xD, y, wD, aC); y += aC;
        var fin = HH - 9 - aO - 2 - aQ - aF, qd = P.length - i, a = Math.max(3.9, Math.min(6.6, (fin - y) / qd)), cab1 = Math.max(1, Math.min(qd, Math.floor((fin - y + 0.05) / a))), T = P.slice(i, i + cab1), k0 = 0;
        T.forEach(function(p, k){
          var yy = y + k * a; R(RA); d.rect(M + wP, yy, wN, a); pinta(String(i + k + 1), M + wP, yy, wN, a, 'bold', 6.8, 6, 1, GR, 'center'); d.rect(M + wP + wN, yy, wT, a); pinta(p.t, M + wP + wN + 1.4, yy, wT - 2.6, a, 'normal', Math.min(8, a / MM * 0.62), 5.6, a > 5.6 ? 2 : 1, [30, 36, 42]);
          for(var q = 0; q < 7; q++){ var v = D[q] && D[q].v[i + k]; if(v === 'NC' || v === 'M') cel(xD + q * wD, yy, wD, a, [252, 235, 234]); else d.rect(xD + q * wD, yy, wD, a); if(v) marca(v, xD + q * wD, yy, wD, a); }
          if(k === T.length - 1 || T[k + 1].b !== p.b){ var ah = (k - k0 + 1) * a; R(RA); cel(M, y + k0 * a, wP, ah, CL); pinta(p.b, M + 1.4, y + k0 * a, wP - 2.8, ah, 'bold', 7, 5.2, Math.max(1, Math.floor(ah / 2.8))); k0 = k + 1; }
        }); y += T.length * a; i += cab1; cont = true;
        if(i >= P.length){
          y = pieDias(h, M, wP + wN + wT, xD, y, wD, D.map(function(x){ return x ? x.por || '—' : ''; }), aQ, aF) + 2; var aa = Math.min(HH - 9 - y, 40), TX = []; D.forEach(function(x, q){ TX = TX.concat(junta(x, q, P)); }); obs(TX, y, aa, AN - 84); firmaSup(M + AN - 82, y, 82, aa);
        }
        clave(h.sem ? 'Check: cumple   ·   X: no cumple   ·   NA: no aplica   ·   en blanco: ese día no se registró' : 'C: cumple   ·   X: no cumple (se separa y no se usa)   ·   NA: no aplica   ·   raya: ese día no se usó');
      }
    }
    /* ── varios en una hoja: a la izquierda los equipos; a la derecha, qué se mira en cada uno ── */
    function varios(h){
      var P = h.puntos, wR = Math.min(96, P.length > 22 ? 96 : 84), wI = AN - wR - 3, wN = 7, wC = 24, wD = 13.4, wE = (wI - wN - wC - 7 * wD) * 0.62, wU = wI - wN - wC - 7 * wD - wE, xD = M + wI - 7 * wD, aO = 17, aQ = 7, aF = 7.6, Q = h.filas.slice(), n = 0, vac = !Q.length || !h.sem;
      do {
        var y = datos(cab(h), [[['Obra o proyecto', 2.2, C.obra || ''], ['Frente o área', 1.7], ['Semana', 1.9, semTx(h)], ['Color de cinta del mes', 1]]]), y0 = y, aC = h.sem ? 8.4 : 7;
        R(TI, 0.2); [['N.º', M, wN], ['CÓDIGO', M + wN, wC], ['EQUIPO O HERRAMIENTA', M + wN + wC, wE], ['UBICACIÓN', M + wN + wC + wE, wU]].forEach(function(c){ cel(c[1], y, c[2], aC, TI); pinta(c[0], c[1] + 0.8, y, c[2] - 1.6, aC, 'bold', 7, 5.4, 1, [255, 255, 255], 'center'); }); diasCab(h, xD, y, wD, aC); y += aC;
        var fin = HH - 9 - aO - 2 - aQ - aF, a = 7.4, cb = Math.floor((fin - y) / a), T = Q.splice(0, cb), por = ['', '', '', '', '', '', '']; a = (fin - y) / (vac || Q.length ? cb : Math.max(T.length, Math.min(cb, 10))); if(vac) while(T.length < cb) T.push(null);
        T.forEach(function(f){
          n++; R(RA); d.rect(M, y, wN, a); pinta(String(n), M, y, wN, a, 'normal', 6.6, 6, 1, GR, 'center'); d.rect(M + wN, y, wC, a); d.rect(M + wN + wC, y, wE, a); d.rect(M + wN + wC + wE, y, wU, a);
          if(f){ pinta(f.cod, M + wN + 1, y, wC - 2, a, 'bold', 7.4, 5.4, 2); pinta(f.eq, M + wN + wC + 1, y, wE - 2, a, 'normal', 7.2, 5.4, 2, [30, 36, 42]); pinta(f.ub, M + wN + wC + wE + 1, y, wU - 2, a, 'normal', 6.6, 5, 2, GR); }
          for(var q = 0; q < 7; q++){ var x = f && f.d && f.d[q], b = malos(x); R(RA); if(b.length) cel(xD + q * wD, y, wD, a, [252, 235, 234]); else d.rect(xD + q * wD, y, wD, a); if(!x) continue; if(b.length) pinta(b.map(function(z){ return z + 1; }).join(', '), xD + q * wD + 0.6, y, wD - 1.2, a, 'bold', 7.4, 4.8, 2, RO, 'center'); else marca('C', xD + q * wD, y, wD, a); (x.por || '').split(', ').forEach(function(z){ if(z && (', ' + por[q] + ', ').indexOf(', ' + z + ', ') < 0) por[q] += (por[q] ? ', ' : '') + z; }); } y += a; });
        y = pieDias(h, M, wI - 7 * wD, xD, y, wD, por, aQ, aF) + 2; var aa = Math.min(HH - 9 - y, 34), TX = []; T.forEach(function(f){ if(f && f.d) f.d.forEach(function(x, q){ junta(x, q).forEach(function(t){ TX.push((f.cod || f.eq) + ' · ' + t); }); }); }); obs(TX, y, aa, wI - 74); firmaSup(M + wI - 72, y, 72, aa);
        /* qué se mira */
        var xR = M + wI + 3, yR = y0, hR = HH - 9 - y0, s = 7.6, li; R(RA); d.rect(xR, yR, wR, hR); cel(xR, yR, wR, aC, TI); pinta('QUÉ SE MIRA EN CADA UNO', xR + 1, yR, wR - 2, aC, 'bold', 7.4, 6, 1, [255, 255, 255], 'center');
        for(;;){ li = []; var bl = null, alt = 0; P.forEach(function(p, i){ if(p.b && p.b !== bl){ bl = p.b; d.setFont('helvetica', 'bold'); d.setFontSize(s - 0.4); li.push({ h:d.splitTextToSize(p.b, wR - 4) }); alt += li[li.length - 1].h.length * s * MM * 1.16 + s * MM * 0.75; } d.setFont('helvetica', 'normal'); d.setFontSize(s); li.push({ n:i + 1, l:d.splitTextToSize(p.t, wR - 9) }); alt += li[li.length - 1].l.length * s * MM * 1.16 + s * MM * 0.3; }); if(alt <= hR - aC - 3 || s <= 4.6) break; s -= 0.2; }
        var yy = yR + aC + 1.4 + s * MM, aire = Math.min(1.3, Math.max(0, (hR - aC - 4 - alt) / li.length)); li.forEach(function(q){ if(q.h){ yy += s * MM * 0.55; F('bold', s - 0.4); q.h.forEach(function(t){ d.text(t, xR + 2, yy); yy += s * MM * 1.16; }); yy += s * MM * 0.2 + aire; } else { F('bold', s, RO); d.text(String(q.n), xR + 5.4, yy, { align:'right' }); F('normal', s, [30, 36, 42]); q.l.forEach(function(t){ d.text(t, xR + 7, yy); yy += s * MM * 1.16; }); yy += s * MM * 0.3 + aire; } });
        clave(h.sem ? 'Check: cumple todo   ·   número: el punto que no cumplió   ·   en blanco: ese día no se registró' : 'Check: cumple todo   ·   si algo no cumple, escribe el número del punto; se separa y no se usa   ·   raya: ese día no se usó');
      } while(Q.length);
    }
    hojas.forEach(function(h){ if(modo === 'uno') (h.filas.length ? h.filas : [null]).forEach(function(f){ uno(h, f); }); else varios(h); });
    var tot = d.getNumberOfPages(); for(var i = 1; i <= tot; i++){ d.setPage(i); F('bold', 6.8); d.text(i + ' de ' + tot, W - M - 50 + 22, M + 17 * 3 / 4 + 2.9); }
    return d;
  }
  function nombre(h, modo, S){ return ('Check list semanal - ' + (h ? h.n.replace(/^check\s*list\s*(de\s+)?/i, '') : 'equipos') + (S ? ' - ' + S.ini + ' al ' + S.fin : ' - en blanco') + (modo === 'uno' ? '' : ' - varios')).replace(/[\\/:*?"<>|]+/g, '-') + '.pdf'; }
  function mini(k){
    var r = function(x, y, w, h, c){ return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx=".8" fill="' + c + '"/>'; }, p = '#0B2A3A', g = '#C9D4DB', v = '#7CC29A', j = '#E9A7A3', s = r(0, 0, 96, 64, '#fff') + r(4, 4, 88, 7, p), i, q;
    if(k === 'uno') for(i = 0; i < 7; i++){ s += r(4, 15 + i * 6, 40, 3.6, g); for(q = 0; q < 7; q++) s += r(47 + q * 6.5, 15 + i * 6, 5, 3.6, i === 4 && q === 2 ? j : v); }
    else { for(i = 0; i < 7; i++){ s += r(4, 15 + i * 6, 20, 3.6, g); for(q = 0; q < 7; q++) s += r(26 + q * 5.4, 15 + i * 6, 4.2, 3.6, i === 2 && q === 4 ? j : v); } s += r(67, 15, 25, 40, '#EEF2F5'); for(i = 0; i < 7; i++) s += r(69, 18 + i * 5.2, 21, 2, g); }
    return '<svg viewBox="0 0 96 64" width="96" height="64" aria-hidden="true">' + s + '</svg>';
  }
  /* ¿este formato de la biblioteca tiene su semanal? los check list de equipos y las inspecciones de herramientas y equipos */
  function vaIt(it){ return !!it && va(it.n) && (it.k === 'chk-herr-lote' || (!!it.t && Array.isArray(it.t.b) && (it.g === 'eq' || /extintor|escalera|andamio|tablero|herramienta/i.test(it.n)))); }
  function tDe(it, lote){ return it.t || { n:it.n, b:[['', lote || []]] }; }
  /* los equipos del padrón que nombra el formato: salen ya escritos en su fila */
  function delPadron(n, lista){
    var N = function(x){ return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }, t = N(n);
    return (lista || []).filter(function(x){ var q = N(x && x.tipo); return x && x.estado !== 'baja' && q.length > 3 && !/^otr/.test(q) && (' ' + t).indexOf(' ' + q) > -1; }).map(function(x){ return { cod:x.codigo || '', eq:[x.tipo, x.marca].filter(Boolean).join(' · '), ub:x.ubicacion || '' }; }).sort(function(a, b){ return a.cod.localeCompare(b.cod, 'es', { numeric:true }); });
  }
  function tarjetas(caja, pon, tr){
    var T = tr || function(x){ return x; }; if(!document.getElementById('chs-css')){ var st = document.createElement('style'); st.id = 'chs-css'; st.textContent = '.chs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px}.chs button{display:flex;gap:12px;align-items:center;text-align:left;font:inherit;color:inherit;background:transparent;border:1.5px solid rgba(120,140,152,.38);border-radius:14px;padding:10px 12px;cursor:pointer;width:100%;margin:0;min-height:76px}.chs button:hover,.chs button:focus-visible{border-color:#1B5FA8;outline:none;box-shadow:0 0 0 3px rgba(27,95,168,.16)}.chs button[disabled]{opacity:.5;cursor:default}.chs svg{flex:0 0 auto;border:1px solid rgba(120,140,152,.38);border-radius:6px;background:#fff}.chs b{display:block;font-size:15px;line-height:1.25}.chs small{display:block;font-size:12.5px;opacity:.78;line-height:1.35;margin-top:2px}.chs-t{font-size:13px;opacity:.8;margin:0 0 8px}'; document.head.appendChild(st); }
    caja.innerHTML = '<p class="chs-t">' + T('Una hoja A4 horizontal para toda la semana, de lunes a domingo.') + '</p><div class="chs">' + L.map(function(x){ return '<button type="button" data-k="' + x.k + '">' + mini(x.k) + '<span><b>' + T(x.n) + '</b><small>' + T(x.d) + '</small></span></button>'; }).join('') + '</div>';
    Array.prototype.forEach.call(caja.querySelectorAll('.chs button'), function(b){ b.onclick = function(ev){ ev.stopPropagation(); pon(b.getAttribute('data-k'), b); }; });
  }
  return { vaIt:vaIt, tDe:tDe, delPadron:delPadron, tarjetas:tarjetas, L:L, va:va, semana:semana, semanas:semanas, armar:armar, blanco:blanco, pdf:pdf, nombre:nombre, mini:mini, dma:dma, malos:malos };
})();
