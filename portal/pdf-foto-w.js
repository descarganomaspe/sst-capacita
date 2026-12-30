/* ═══════════════════════════════════════════════════════════════════════════
   OBRASST · PORTAL WEB · Hojas escaneadas del editor de PDF: el trabajo con los puntos de la foto (30/12/2026)
   Marcelo: «a veces hay PDF de imagen… hay que analizar la letra de cada imagen y poder editarlo según su estilo, formato y tamaño, sin
   perder la exactitud… y poder mover firmas… y si deja un hueco después de moverlo, ver la posibilidad de arreglarlo».
   Corre aparte (worker) para no trabar la pantalla. Recibe la hoja como imagen y separa: el fondo, las líneas de las tablas, los renglones de
   texto (también los escritos de lado) y las firmas, sellos y dibujos. Después entrega, por cada pedazo, su recorte sin fondo y el parche
   que rellena el hueco que deja. No manda nada a ningún lado: todo queda en el equipo.
   ═══════════════════════════════════════════════════════════════════════════ */
'use strict';
var HJ = {};   /* las hojas que se tienen a la mano: { W, H, px, d, bg, ley, lin… } */

function mediana(a){ if(!a.length) return 0; a = a.slice().sort(function(x, y){ return x - y; }); return a[a.length >> 1]; }

/* ══ 1 · EL FONDO: manchas grandes de un mismo color (el papel, las celdas pintadas). Cada punto sabe qué color tendría sin letras ══ */
function fondo(h){
  var W = h.W, H = h.H, p = h.px, B = 4, bw = Math.ceil(W / B), bh = Math.ceil(H / B), n = bw * bh, r = new Uint8Array(n), g = new Uint8Array(n), b = new Uint8Array(n), ra = new Uint8Array(n), i, x, y, k;
  for(var by = 0; by < bh; by++) for(var bx = 0; bx < bw; bx++){
    var sr = 0, sg = 0, sb = 0, c = 0, mn = 999, mx = -1, y1 = Math.min(H, by * B + B), x1 = Math.min(W, bx * B + B);
    /* de dos en dos puntos: el grano del escáner no cuenta como letra */
    for(y = by * B; y < y1; y += 2) for(x = bx * B; x < x1; x += 2){ var a = 0, e = 0, f = 0, m = 0; for(var dy = 0; dy < 2 && y + dy < H; dy++) for(var dx = 0; dx < 2 && x + dx < W; dx++){ i = ((y + dy) * W + x + dx) * 4; a += p[i]; e += p[i+1]; f += p[i+2]; m++; } sr += a; sg += e; sb += f; c += m; var l = (a * 3 + e * 6 + f) / (10 * m); if(l < mn) mn = l; if(l > mx) mx = l; }
    k = by * bw + bx; r[k] = sr / c; g[k] = sg / c; b[k] = sb / c; ra[k] = Math.min(255, mx - mn);
  }
  /* cuánto grano tiene la hoja */
  var his = new Uint32Array(256), ac = 0, base = 0; for(k = 0; k < n; k++) his[ra[k]]++; for(i = 0; i < 256; i++){ ac += his[i]; if(ac > n * .5){ base = i; break; } } var tol = Math.max(30, Math.min(64, base * 3 + 18));
  /* manchas lisas */
  var lab = new Int32Array(n).fill(-1), q = new Int32Array(n), regs = [], cer = function(u, v, t){ return Math.abs(r[u] - r[v]) <= t && Math.abs(g[u] - g[v]) <= t && Math.abs(b[u] - b[v]) <= t; };
  for(k = 0; k < n; k++){ if(lab[k] >= 0 || ra[k] > tol) continue; var id = regs.length, a0 = 0, z = 0; q[z++] = k; lab[k] = id; while(a0 < z){ var u = q[a0++], ux = u % bw, uy = (u / bw) | 0; if(ux > 0) pr(u - 1); if(ux < bw - 1) pr(u + 1); if(uy > 0) pr(u - bw); if(uy < bh - 1) pr(u + bw); } regs.push(z); }
  function pr(v){ if(lab[v] < 0 && ra[v] <= tol && cer(u, v, 22)){ lab[v] = id; q[z++] = v; } }
  var minA = Math.max(60, 260 * h.u * h.u), ok = new Uint8Array(n), a1 = 0, z1 = 0; for(k = 0; k < n; k++) if(lab[k] >= 0 && regs[lab[k]] >= minA){ ok[k] = 1; }
  if(!ok.some(function(v){ return v; })) for(k = 0; k < n; k++) if(lab[k] >= 0) ok[k] = 1;
  /* un cuadrito pegado a una letra trae algo de su tinta: toma el color de los que están más adentro del papel */
  var lj = new Uint8Array(n), ori = new Int32Array(n).fill(-1), a2 = 0, z2 = 0; for(k = 0; k < n; k++){ if(!ok[k]) continue; var bx2 = k % bw, by2 = (k / bw) | 0; if(bx2 < 1 || by2 < 1 || bx2 > bw - 2 || by2 > bh - 2){ if(bx2 < 1 || by2 < 1) continue; } var todos = true; for(var y3 = -1; y3 < 2 && todos; y3++) for(var x3 = -1; x3 < 2; x3++){ var v3 = k + y3 * bw + x3; if(v3 >= 0 && v3 < n && !ok[v3]){ todos = false; break; } } if(todos){ lj[k] = 1; ori[k] = k; q[z2++] = k; } }
  while(a2 < z2){ var k4 = q[a2++], x4 = k4 % bw; [x4 > 0 ? k4 - 1 : -1, x4 < bw - 1 ? k4 + 1 : -1, k4 - bw, k4 + bw].forEach(function(v){ if(v < 0 || v >= n || ori[v] >= 0 || !ok[v] || lab[v] !== lab[k4]) return; var o = ori[k4]; if(Math.abs(r[v] - r[o]) > 34 || Math.abs(g[v] - g[o]) > 34 || Math.abs(b[v] - b[o]) > 34) return; ori[v] = o; q[z2++] = v; }); }
  var r9 = new Uint8Array(r), g9 = new Uint8Array(g), b9 = new Uint8Array(b); for(k = 0; k < n; k++) if(ori[k] >= 0 && ori[k] !== k){ r[k] = r9[ori[k]]; g[k] = g9[ori[k]]; b[k] = b9[ori[k]]; }
  /* el fondo se extiende punto por punto por lo que tiene su mismo color; lo que queda sin tocar es tinta, línea o borde */
  var N = W * H, bl = new Int32Array(N).fill(-1), cola = new Int32Array(N), t2 = 46;
  for(y = 0; y < H; y++) for(x = 0; x < W; x++){ k = ((y >> 2) * bw) + (x >> 2); if(ok[k]){ i = y * W + x; bl[i] = k; if((x & 3) === 0 || (x & 3) === 3 || (y & 3) === 0 || (y & 3) === 3) cola[z1++] = i; } }
  var pares = function(j, k){ var o = j * 4; return Math.abs(p[o] - r[k]) <= t2 && Math.abs(p[o+1] - g[k]) <= t2 && Math.abs(p[o+2] - b[k]) <= t2; };
  while(a1 < z1){ i = cola[a1++]; k = bl[i]; x = i % W; if(x > 0 && bl[i-1] < 0 && pares(i-1, k)){ bl[i-1] = k; cola[z1++] = i-1; } if(x < W-1 && bl[i+1] < 0 && pares(i+1, k)){ bl[i+1] = k; cola[z1++] = i+1; } if(i >= W && bl[i-W] < 0 && pares(i-W, k)){ bl[i-W] = k; cola[z1++] = i-W; } if(i < N-W && bl[i+W] < 0 && pares(i+W, k)){ bl[i+W] = k; cola[z1++] = i+W; } }
  /* y la tinta toma el color de fondo de su vecino más cercano */
  for(i = 0, a1 = 0, z1 = 0; i < N; i++) if(bl[i] >= 0){ x = i % W; if((x > 0 && bl[i-1] < 0) || (x < W-1 && bl[i+1] < 0) || (i >= W && bl[i-W] < 0) || (i < N-W && bl[i+W] < 0)) cola[z1++] = i; }
  while(a1 < z1){ i = cola[a1++]; k = bl[i]; x = i % W; if(x > 0 && bl[i-1] < 0){ bl[i-1] = k; cola[z1++] = i-1; } if(x < W-1 && bl[i+1] < 0){ bl[i+1] = k; cola[z1++] = i+1; } if(i >= W && bl[i-W] < 0){ bl[i-W] = k; cola[z1++] = i-W; } if(i < N-W && bl[i+W] < 0){ bl[i+W] = k; cola[z1++] = i+W; } }
  /* cuánta tinta hay en cada punto: la distancia a su fondo */
  var d = new Uint8Array(N); for(i = 0; i < N; i++){ k = bl[i]; if(k < 0) continue; var o = i * 4, v1 = Math.abs(p[o] - r[k]), v2 = Math.abs(p[o+1] - g[k]), v3 = Math.abs(p[o+2] - b[k]); d[i] = v1 > v2 ? (v1 > v3 ? v1 : v3) : (v2 > v3 ? v2 : v3); }
  h.d = d; h.bl = bl; h.br = r; h.bg = g; h.bb = b; h.bw = bw; h.grano = base;
}

/* ══ 2 · LA TINTA: negra (impresa) o de color (lapicero, sello). Van en capas distintas para poder separar una firma de las letras que pisa ══ */
function capas(h){
  var W = h.W, H = h.H, N = W * H, p = h.px, d = h.d, bl = h.bl, T = h.T, cap = new Uint8Array(N), i, k, o, x, y, cola = [], T2 = T * .7;
  /* 1 negra · 2 de color · 3 borde suave (se decide por sus vecinos) · 4 apenas de color (lo es si toca un trazo de color) */
  for(i = 0; i < N; i++){
    if(d[i] <= T2) continue; if(d[i] < 58){ cap[i] = 3; continue; } k = bl[i]; o = i * 4; cap[i] = 1;
    if((h.br[k] * 3 + h.bg[k] * 6 + h.bb[k]) < 1700) continue;
    var R = h.br[k] - p[o], G = h.bg[k] - p[o+1], B = h.bb[k] - p[o+2], mx = Math.max(R, G, B), mn = Math.min(R, G, B); if(mx - mn < 18) continue;
    if(mn < mx * .72 && mx - mn > 30) cap[i] = 2; else if(mn < mx * .87) cap[i] = 4;
  }
  /* un punto de color suelto en medio de una letra negra es grano */
  var c2 = new Uint8Array(cap); for(y = 1; y < H - 1; y++) for(x = 1; x < W - 1; x++){ i = y * W + x; if(cap[i] !== 2) continue; var n1 = 0, n2 = 0; for(var dy = -1; dy < 2; dy++) for(var dx = -1; dx < 2; dx++){ var c = cap[i + dy * W + dx]; if(c === 1) n1++; else if(c === 2) n2++; else if(c === 4) n2 += .5; } if(n1 >= n2) c2[i] = 4; } cap = c2;
  for(i = W; i < N - W; i++) if(cap[i] === 2) cola.push(i);
  while(cola.length){ i = cola.pop(); for(k = 0; k < 8; k++){ o = i + VEC(W, k); if(o >= 0 && o < N && cap[o] === 4){ cap[o] = 2; cola.push(o); } } }
  for(var v = 0; v < 2; v++){ c2 = new Uint8Array(cap); for(y = 1; y < H - 1; y++) for(x = 1; x < W - 1; x++){ i = y * W + x; if(cap[i] < 3) continue; n1 = 0; n2 = 0; for(dy = -1; dy < 2; dy++) for(dx = -1; dx < 2; dx++){ c = cap[i + dy * W + dx]; if(c === 1 || c === 4) n1++; else if(c === 2) n2++; } if(n1 || n2) c2[i] = n2 > n1 ? 2 : 1; else if(cap[i] === 4) c2[i] = 1; } cap = c2; }
  for(i = 0; i < N; i++) if(cap[i] > 2) cap[i] = 1;
  h.cap = cap;
}
function VEC(W, k){ return k === 0 ? 1 : k === 1 ? -1 : k === 2 ? W : k === 3 ? -W : k === 4 ? W + 1 : k === 5 ? W - 1 : k === 6 ? 1 - W : -W - 1; }

/* ══ 3 · LAS LÍNEAS DE LAS TABLAS: derechas, largas y parejas. Un renglón de letras o un trazo de lapicero no lo son ══ */
function lineas(h){
  var W = h.W, H = h.H, d = h.d, cap = h.cap, N = W * H, T = h.T, TL = T * .62, u = h.u, L = Math.round(80 * u), gr = Math.max(4, Math.round(17 * u)), lin = new Uint8Array(N), out = [];
  function pasa(hor){
    var A = hor ? H : W, B = hor ? W : H, pa = hor ? 1 : W, pb = hor ? W : 1, runs = [], hm = Math.max(3, Math.round(5 * u));
    for(var a = 0; a < A; a++){ var ini = -1, hu = 0, ult = 0; for(var b = 0; b <= B; b++){ var on = b < B && d[a * pb + b * pa] > TL; if(on){ if(ini < 0) ini = b; ult = b; hu = 0; } else if(ini >= 0 && (++hu > hm || b === B)){ if(ult - ini + 1 >= L) runs.push([a, ini, ult]); ini = -1; hu = 0; } } }
    var act = [], S = []; runs.forEach(function(r){ var m = null; act = act.filter(function(s){ return s.a1 >= r[0] - 2; }); for(var i = 0; i < act.length; i++){ var s = act[i]; if(Math.min(s.u1, r[2]) - Math.max(s.u0, r[1]) > Math.min(s.u1 - s.u0, r[2] - r[1]) * .3){ m = s; break; } } if(!m){ m = { a0: r[0], a1: r[0], u0: r[1], u1: r[2], b0: r[1], b1: r[2] }; act.push(m); S.push(m); } m.a1 = r[0]; m.u0 = r[1]; m.u1 = r[2]; m.b0 = Math.min(m.b0, r[1]); m.b1 = Math.max(m.b1, r[2]); });
    S.forEach(function(s){
      var g = s.a1 - s.a0 + 1, la = s.b1 - s.b0 + 1, a, b; if(g > gr || la < g * 6) return;   /* muy gruesa: es una mancha, no una línea */
      var sale = 0, con = 0, grs = 0, tin = 0, lle = 0, mxs = [], P = [];
      for(b = s.b0; b <= s.b1; b++){ var c0 = -1, c1 = -1, mv = 0; for(a = Math.max(0, s.a0 - 1); a <= Math.min(A - 1, s.a1 + 1); a++){ var dv = d[a * pb + b * pa]; if(dv > TL){ if(c0 < 0) c0 = a; c1 = a; lle++; if(dv > mv) mv = dv; } } if(c0 < 0){ P.push(null); continue; } con++; mxs.push(mv); grs += c1 - c0 + 1; if(cap[((c0 + c1) >> 1) * pb + b * pa] === 2) tin++;
        var up = 0, dn = 0; while(up < 6 && c0 - 1 - up >= 0 && d[(c0 - 1 - up) * pb + b * pa] > T) up++; while(dn < 6 && c1 + 1 + dn < A && d[(c1 + 1 + dn) * pb + b * pa] > T) dn++; if(up > 3 || dn > 3) sale++; P.push([c0, c1, up, dn]); }
      if(!con || con < la * .6 || sale > con * .3) return; grs /= con; var me = mediana(mxs), hon = 0; mxs.forEach(function(v){ if(v < me * .6) hon++; }); hon += la - con; if(la < 420 * u && ((me > 95 && hon > la * .05) || lle < grs * con * .62)) return; var tol = Math.max(2.6, 3 * u) + la * .004; if(g > grs + tol) return; if(tin > con * .5 && (la < 240 * u || g > grs + 2.2)) return;
      s.hor = hor; s.gr = grs; out.push(s);
      P.forEach(function(q, k){ if(!q) return; b = s.b0 + k; var cruza = q[2] >= 4 && q[3] >= 4; for(a = q[0] - Math.min(q[2], 3); a <= q[1] + Math.min(q[3], 3); a++) if(a >= 0 && a < A) lin[a * pb + b * pa] |= cruza ? 2 : 1; });
    });
  }
  pasa(true); pasa(false);
  /* el cabo de una línea que quedó suelto (una línea clara y cortada) también es línea */
  h.lin = lin; h.reglas = out.map(function(s){ return s.hor ? { h: 1, x0: s.b0, x1: s.b1, y0: s.a0, y1: s.a1 } : { h: 0, x0: s.a0, x1: s.a1, y0: s.b0, y1: s.b1 }; });
  for(var i = 0; i < N; i++) if((lin[i] & 1) || d[i] <= T) cap[i] = 0;
}

/* ══ 4 · LOS TROZOS: cada mancha de tinta que se toca ══ */
function trozos(h){
  var W = h.W, H = h.H, cap = h.cap, N = W * H, lab = new Int32Array(N), padre = [0], i, x, y;
  function raiz(a){ while(padre[a] !== a){ padre[a] = padre[padre[a]]; a = padre[a]; } return a; }
  for(y = 0; y < H; y++) for(x = 0, i = y * W; x < W; x++, i++){
    var c = cap[i]; if(!c) continue; var m = 0, v;
    if(x && cap[i-1] === c) m = lab[i-1];
    if(y){ if(cap[i-W] === c){ v = lab[i-W]; m = m ? une(m, v) : v; } else { if(x && cap[i-W-1] === c){ v = lab[i-W-1]; m = m ? une(m, v) : v; } if(x < W-1 && cap[i-W+1] === c){ v = lab[i-W+1]; m = m ? une(m, v) : v; } } }
    if(!m){ m = padre.length; padre.push(m); } lab[i] = m;
  }
  function une(a, b){ if(a === b) return a; a = raiz(a); b = raiz(b); if(a === b) return a; if(a < b){ padre[b] = a; return a; } padre[a] = b; return b; }
  var num = new Int32Array(padre.length), C = [null];
  for(i = 1; i < padre.length; i++){ var r = raiz(i); if(!num[r]){ num[r] = C.length; C.push({ id: C.length, x0: W, y0: H, x1: -1, y1: -1, n: 0, mx: 0, c: 0 }); } num[i] = num[r]; }
  for(y = 0, i = 0; y < H; y++) for(x = 0; x < W; x++, i++){ if(!lab[i]) continue; var k = lab[i] = num[lab[i]], o = C[k]; if(x < o.x0) o.x0 = x; if(x > o.x1) o.x1 = x; if(y < o.y0) o.y0 = y; if(y > o.y1) o.y1 = y; o.n++; if(h.d[i] > o.mx) o.mx = h.d[i]; o.c = cap[i]; }
  C.forEach(function(o){ if(!o) return; o.w = o.x1 - o.x0 + 1; o.h = o.y1 - o.y0 + 1; o.mal = o.mx < Math.max(62, h.T * 1.5) || o.n < Math.max(4, 5 * h.u * h.u); });
  /* lo flaquito que está en la misma recta de una línea de la tabla es la misma línea, cortada */
  var R0 = h.reglas; C.forEach(function(o){ if(!o || o.mal) return; var f = Math.min(o.w, o.h), l = Math.max(o.w, o.h); if(f > 9 * h.u || (l < f * 2.2 && l > 7 * h.u)) return; for(var i = 0; i < R0.length; i++){ var r = R0[i], m = 26 * h.u; if(r.h ? (o.w >= o.h && o.y0 >= r.y0 - 3 && o.y1 <= r.y1 + 3 && o.x1 >= r.x0 - m && o.x0 <= r.x1 + m) : (o.h >= o.w && o.x0 >= r.x0 - 3 && o.x1 <= r.x1 + 3 && o.y1 >= r.y0 - m && o.y0 <= r.y1 + m)){ o.mal = true; o.lin = true; return; } } });
  h.lab = lab; h.C = C;
}

/* ══ 5 · LOS RENGLONES ══ */
function renglones(h){
  var u = h.u, C = h.C.filter(function(o){ return o && !o.mal; }), CE = Math.round(300 * u), G = {}, clave = function(o){ return Math.floor((o.x0 + o.x1) / 2 / CE) + ',' + Math.floor((o.y0 + o.y1) / 2 / CE); };
  var cand = C.filter(function(o){ var m = Math.max(o.w, o.h), n = Math.min(o.w, o.h), den = o.n / (o.w * o.h); if(m > 330 * u || (o.w > 420 * u)) return false; if(m > 60 * u && den < .13) return false; if(o.h > 26 * u && o.w > o.h * 7) return false; if(den > .88 && n > 15 * u) return false; return m >= 3 && n >= 1; });
  /* el alto de letra de cada barrio de la hoja */
  var alt = []; cand.forEach(function(o){ var a = Math.max(o.w, o.h); if(a >= 7 * u && a < 150 * u){ (G[clave(o)] = G[clave(o)] || []).push(a); alt.push(a); } }); var glob = mediana(alt) || 14 * u, med = {}; for(var k in G) if(G[k].length > 5) med[k] = mediana(G[k]);
  cand.forEach(function(o){ o.M = med[clave(o)] || glob; o.chico = Math.max(o.w, o.h) < o.M * .62; });
  cand = cand.filter(function(o){ return !(o.h > o.M * 1.9 && o.w < o.h * .2) && !(o.w > o.M * 2.6 && o.h < o.w * .2); });
  var gran = cand.filter(function(o){ return !o.chico; });
  /* vecinos: una rejilla para no comparar todo con todo */
  var P = Math.max(16, Math.round(48 * u)), RJ = {}; function pon(o){ for(var a = Math.floor(o.x0 / P); a <= Math.floor(o.x1 / P); a++) for(var b = Math.floor(o.y0 / P); b <= Math.floor(o.y1 / P); b++){ var q = a * 100000 + b; (RJ[q] = RJ[q] || []).push(o); } }
  gran.forEach(pon);
  function cerca(x0, y0, x1, y1, fn){ for(var a = Math.floor(x0 / P); a <= Math.floor(x1 / P); a++) for(var b = Math.floor(y0 / P); b <= Math.floor(y1 / P); b++){ var L = RJ[a * 100000 + b]; if(L) for(var i = 0; i < L.length; i++) fn(L[i]); } }
  var VL = h.reglas.filter(function(r){ return !r.h; }), HL = h.reglas.filter(function(r){ return r.h; });
  function corta(L, a0, a1, c, ver){ for(var i = 0; i < L.length; i++){ var r = L[i]; if(ver){ if(r.x0 >= a0 - 1 && r.x1 <= a1 + 1 && r.y0 <= c && r.y1 >= c) return true; } else if(r.y0 >= a0 - 1 && r.y1 <= a1 + 1 && r.x0 <= c && r.x1 >= c) return true; } return false; }
  function sigue(o, ver, fac){   /* el trozo que sigue en el renglón (ver: el renglón está escrito de lado) */
    var mj = null, mg = 1e9, al = ver ? o.w : o.h, a = Math.max(al, o.M * .8) * fac, x0 = ver ? o.x0 : o.x1 - 2, x1 = ver ? o.x1 : o.x1 + a, y0 = ver ? o.y1 - 2 : o.y0, y1 = ver ? o.y1 + a : o.y1;
    cerca(x0, y0, x1, y1, function(p){ if(p === o || p.c !== o.c) return; var g, ov, mh, Mh; if(ver){ g = p.y0 - o.y1; ov = Math.min(o.x1, p.x1) - Math.max(o.x0, p.x0) + 1; mh = Math.min(o.w, p.w); Mh = Math.max(o.w, p.w); if((p.y0 + p.y1) <= (o.y0 + o.y1)) return; } else { g = p.x0 - o.x1; ov = Math.min(o.y1, p.y1) - Math.max(o.y0, p.y0) + 1; mh = Math.min(o.h, p.h); Mh = Math.max(o.h, p.h); if((p.x0 + p.x1) <= (o.x0 + o.x1)) return; }
      if(ov < mh * .5 || Mh > mh * 3 || g > Math.max(Mh, Math.min(o.M, p.M) * .8) * fac || g < -Mh * .6) return; var c = Math.max(0, g) + Math.abs(ver ? (o.x0 + o.x1 - p.x0 - p.x1) : (o.y0 + o.y1 - p.y0 - p.y1)) * .15; if(c < mg){ mg = c; mj = p; } });
    if(mj && (ver ? corta(HL, o.y1, mj.y0, (o.x0 + o.x1) / 2, false) : corta(VL, o.x1, mj.x0, (Math.max(o.y0, mj.y0) + Math.min(o.y1, mj.y1)) / 2, true))) return null;
    return mj;
  }
  function junta(L, ver, fac){ var pa = {}; L.forEach(function(o){ pa[o.id] = o.id; }); function rz(a){ while(pa[a] !== a) a = pa[a] = pa[pa[a]]; return a; } L.forEach(function(o){ var s = sigue(o, ver, fac); if(s && pa[s.id] !== undefined){ var a = rz(o.id), b = rz(s.id); if(a !== b) pa[a] = b; } }); var g = {}; L.forEach(function(o){ var r = rz(o.id); (g[r] = g[r] || []).push(o); }); return Object.keys(g).map(function(k){ return g[k]; }); }
  /* ¿de lado? las letras de una palabra van pegadas: si hacia abajo se pegan más que hacia el costado, el texto está de lado */
  junta(gran, false, .34).forEach(function(g){ g.forEach(function(o){ o.nh = g.length; }); });
  junta(gran, true, .34).forEach(function(g){ var a = Infinity, b = -Infinity, w = 0; g.forEach(function(o){ a = Math.min(a, o.y0); b = Math.max(b, o.y1); w = Math.max(w, o.w); }); g.forEach(function(o){ o.nv = b - a > w * 2 ? g.length : 1; }); });
  gran.forEach(function(o){ o.ver = o.nv >= 3 && o.nv > o.nh * 1.4; });
  /* una letra suelta entre letras de lado también está de lado */
  gran.forEach(function(o){ if(o.ver || o.nh > 2) return; var s = 0, n = 0; cerca(o.x0 - 2, o.y0 - o.M * 1.6, o.x1 + 2, o.y1 + o.M * 1.6, function(p){ if(p === o || p.c !== o.c || Math.min(p.x1, o.x1) - Math.max(p.x0, o.x0) < Math.min(p.w, o.w) * .5) return; n++; if(p.ver) s++; }); if(n && s === n) o.ver2 = true; }); gran.forEach(function(o){ if(o.ver2) o.ver = true; });
  /* y el pedacito echado que cae justo en la columna de un renglón de lado es parte de él */
  for(var vu = 0; vu < 3; vu++){ var cam = 0; junta(gran.filter(function(o){ return !o.ver; }), false, .5).forEach(function(g){ if(g.length > 4) return; var b = [1e9, 1e9, -1, -1], M = 0; g.forEach(function(o){ b[0] = Math.min(b[0], o.x0); b[1] = Math.min(b[1], o.y0); b[2] = Math.max(b[2], o.x1); b[3] = Math.max(b[3], o.y1); M = Math.max(M, o.M); }); var si = false; cerca(b[0], b[1] - M * 1.3, b[2], b[3] + M * 1.3, function(p){ if(!p.ver || p.c !== g[0].c || si) return; var a0 = p.vx0 == null ? p.x0 : p.vx0, a1 = p.vx1 == null ? p.x1 : p.vx1; if(b[0] >= a0 - 4 && b[2] <= a1 + 4) si = true; }); if(si){ cam++; g.forEach(function(o){ o.ver = true; }); } }); if(vu === 0 || cam) junta(gran.filter(function(o){ return o.ver; }), true, 1.15).forEach(function(g){ var a = 1e9, b = -1; g.forEach(function(o){ a = Math.min(a, o.x0); b = Math.max(b, o.x1); }); g.forEach(function(o){ o.vx0 = a; o.vx1 = b; }); }); if(!cam && vu) break; }
  var R = []; [false, true].forEach(function(ver){ junta(gran.filter(function(o){ return !!o.ver === ver; }), ver, 1.15).forEach(function(g){ R.push(hazR(g, ver)); }); });
  function hazR(g, ver){ var r = { ver: ver, c: g[0].c, l: g, x0: 1e9, y0: 1e9, x1: -1, y1: -1 }; g.forEach(function(o){ mete(r, o); }); r.a = mediana(g.map(function(o){ return ver ? o.w : o.h; })); return r; }
  function mete(r, o){ if(o.x0 < r.x0) r.x0 = o.x0; if(o.y0 < r.y0) r.y0 = o.y0; if(o.x1 > r.x1) r.x1 = o.x1; if(o.y1 > r.y1) r.y1 = o.y1; }
  /* puntos, tildes, comas y guiones: van con el renglón que los tiene más cerca */
  var RJ2 = {}; R.forEach(function(r, i){ r.b0 = r.x0; r.b1 = r.x1; r.t0 = r.y0; r.t1 = r.y1; var m = Math.round(r.a * 1.2) + 4; for(var a = Math.floor((r.x0 - m) / P); a <= Math.floor((r.x1 + m) / P); a++) for(var b = Math.floor((r.y0 - m) / P); b <= Math.floor((r.y1 + m) / P); b++){ var q = a * 100000 + b; (RJ2[q] = RJ2[q] || []).push(r); } });
  var sue = []; cand.filter(function(o){ return o.chico; }).forEach(function(o){ var cx = (o.x0 + o.x1) / 2, cy = (o.y0 + o.y1) / 2, L = RJ2[Math.floor(cx / P) * 100000 + Math.floor(cy / P)] || [], mj = null, md = 1e9; L.forEach(function(r){ if(r.c !== o.c) return; var lx = Math.max(0, r.b0 - o.x1, o.x0 - r.b1), ly = Math.max(0, r.t0 - o.y1, o.y0 - r.t1), al = r.a, d = r.ver ? (ly > al * .9 || lx > al * .45 ? 1e9 : lx * 2 + ly) : (lx > al * .9 || ly > al * .45 ? 1e9 : ly * 2 + lx); if(d < md){ md = d; mj = r; } }); if(mj && !(mj.ver ? corta(HL, Math.min(o.y0, mj.t0), Math.max(o.y1, mj.t1), cx, false) && (o.y1 < mj.t0 || o.y0 > mj.t1) : corta(VL, Math.min(o.x0, mj.b0), Math.max(o.x1, mj.b1), cy, true) && (o.x1 < mj.b0 || o.x0 > mj.b1))){ mj.l.push(o); mete(mj, o); } else sue.push(o); });
  /* dos pedazos seguidos del mismo renglón (los separaba un «°» o un espacio ancho) */
  for(var ot = true; ot;){ ot = false; R.sort(function(a, b){ return a.x0 - b.x0; }); for(var i1 = 0; i1 < R.length && !ot; i1++) for(var j1 = 0; j1 < R.length; j1++){ var A = R[i1], Z = R[j1]; if(A === Z || A.ver !== Z.ver || A.c !== Z.c) continue; var mA = Math.max(A.a, Z.a), mi = Math.min(A.a, Z.a); if(mA > mi * (Math.min(A.l.length, Z.l.length) < 4 ? 2.4 : 1.7)) continue; var hu = A.ver ? Z.y0 - A.y1 : Z.x0 - A.x1; if(hu > mA * 1.65 || hu < -mA * .5) continue; var ov = A.ver ? Math.min(A.x1, Z.x1) - Math.max(A.x0, Z.x0) : Math.min(A.y1, Z.y1) - Math.max(A.y0, Z.y0), al = A.ver ? Math.min(A.x1 - A.x0, Z.x1 - Z.x0) : Math.min(A.y1 - A.y0, Z.y1 - Z.y0); if(ov < al * .6) continue; if(A.ver ? Z.y0 < A.y0 : Z.x0 < A.x0) continue; if(A.ver ? corta(HL, A.y1, Z.y0, (A.x0 + A.x1) / 2, false) : corta(VL, A.x1, Z.x0, (Math.max(A.y0, Z.y0) + Math.min(A.y1, Z.y1)) / 2, true)) continue; Z.l.forEach(function(o){ A.l.push(o); mete(A, o); }); A.a = mediana(A.l.filter(function(o){ return !o.chico; }).map(function(o){ return A.ver ? o.w : o.h; })); R.splice(j1, 1); ot = true; break; } }
  /* un guion ancho («012-2026») que quedó como renglón aparte dentro de otro: es de ese otro */
  R = R.filter(function(z){ if(z.l.length > 2) return true; var m = null; R.forEach(function(r){ if(r === z || r.c !== z.c || r.l.length <= z.l.length || r.ya) return; if(z.x0 > r.x0 && z.x1 < r.x1 && z.y0 >= r.y0 - 2 && z.y1 <= r.y1 + 2) m = r; }); if(!m) return true; z.ya = true; z.l.forEach(function(o){ m.l.push(o); mete(m, o); }); return false; });
  sue = sue.filter(function(o){ var cy = (o.y0 + o.y1) / 2, cx = (o.x0 + o.x1) / 2, m = null; R.forEach(function(r){ if(r.c === o.c && (r.ver ? cx > r.x0 && cx < r.x1 && o.y0 > r.y0 && o.y1 < r.y1 : cy > r.y0 && cy < r.y1 && o.x0 > r.x0 && o.x1 < r.x1)) m = r; }); if(m){ m.l.push(o); mete(m, o); } return !m; });
  /* un guion o un punto que está solo en su celda es su propio renglón */
  sue.forEach(function(o){ if(o.w > o.h * 1.4 && o.w > 5 * u && o.w < o.M * 1.2 && o.n > o.w * o.h * .6){ R.push({ ver: false, c: o.c, l: [o], x0: o.x0, y0: o.y0, x1: o.x1, y1: o.y1, a: o.M, guion: true }); o.guion = true; } });
  R.forEach(function(r, i){ r.id = i + 1; r.l.forEach(function(o){ o.r = r.id; }); });
  h.R = R;
}

/* el renglón «derecho» (si está de lado, ya girado), en gris parejo: letra oscura sobre blanco, para que se pueda leer y comparar */
function gris(h, r, esc, giro){
  var W = h.W, lab = h.lab, d = h.d, m = 2, x0 = Math.max(0, r.x0 - m), y0 = Math.max(0, r.y0 - m), x1 = Math.min(W - 1, r.x1 + m), y1 = Math.min(h.H - 1, r.y1 + m), w = x1 - x0 + 1, a = y1 - y0 + 1, g = new Float32Array(w * a), x, y, i, his = new Uint32Array(256), n = 0, mio = {}; r.l.forEach(function(o){ mio[o.id] = 1; });
  for(y = 0; y < a; y++) for(x = 0; x < w; x++){ i = (y + y0) * W + x + x0; if(!d[i]) continue; var ok = mio[lab[i]]; if(!ok && !lab[i] && !(h.lin[i] & 1)){ /* el borde suave de la letra */ ok = mio[lab[i-1]] || mio[lab[i+1]] || mio[lab[i-W]] || mio[lab[i+W]]; } if(!ok) continue; g[y * w + x] = d[i]; if(lab[i]){ his[d[i]]++; n++; } }
  var ac = 0, tope = 255; for(i = 255; i >= 0; i--){ ac += his[i]; if(ac >= n * .12){ tope = Math.max(60, i); break; } }
  var W2 = giro ? a : w, H2 = giro ? w : a, S = new Float32Array(W2 * H2); for(y = 0; y < H2; y++) for(x = 0; x < W2; x++){ var v = giro === 1 ? g[x * w + (w - 1 - y)] : (giro === 2 ? g[(a - 1 - x) * w + y] : g[y * w + x]); S[y * W2 + x] = Math.min(1, v / tope); }
  if(!esc || esc === 1) return { w: W2, h: H2, g: S, x0: x0, y0: y0 };
  var nw = Math.max(1, Math.round(W2 * esc)), nh = Math.max(1, Math.round(H2 * esc)), Q = new Float32Array(nw * nh); for(y = 0; y < nh; y++){ var fy = Math.max(0, Math.min(H2 - 1, (y + .5) / esc - .5)), iy = Math.min(H2 - 1, fy | 0), jy = Math.min(H2 - 1, iy + 1), ty = fy - iy; for(x = 0; x < nw; x++){ var fx = Math.max(0, Math.min(W2 - 1, (x + .5) / esc - .5)), ix = Math.min(W2 - 1, fx | 0), jx = Math.min(W2 - 1, ix + 1), tx = fx - ix; Q[y * nw + x] = (S[iy*W2+ix] * (1-tx) + S[iy*W2+jx] * tx) * (1-ty) + (S[jy*W2+ix] * (1-tx) + S[jy*W2+jx] * tx) * ty; } }
  return { w: nw, h: nh, g: Q, x0: x0, y0: y0 };
}

/* ══ 6 · FIRMAS, SELLOS, LOGOS Y DIBUJOS: la tinta que no es letra ni línea, junta por cercanía ══ */
function dibujos(h, ac){
  var u = h.u, si = {}; ac.forEach(function(i){ si[i] = 1; }); var RA = h.R.filter(function(r){ return si[r.id]; }), L = h.C.filter(function(o){ return o && !o.mal && !(o.r && si[o.r]); }), P = Math.max(20, Math.round(60 * u)), RJ = {}, pa = {}; h.ac = si;
  L.forEach(function(o){ pa[o.id] = o.id; for(var a = Math.floor(o.x0 / P); a <= Math.floor(o.x1 / P); a++) for(var b = Math.floor(o.y0 / P); b <= Math.floor(o.y1 / P); b++){ var q = a * 100000 + b; (RJ[q] = RJ[q] || []).push(o); } });
  function rz(a){ while(pa[a] !== a) a = pa[a] = pa[pa[a]]; return a; }
  L.forEach(function(o){ var m = Math.round((o.c === 2 ? 30 : 13) * u), vis = {}; for(var a = Math.floor((o.x0 - m) / P); a <= Math.floor((o.x1 + m) / P); a++) for(var b = Math.floor((o.y0 - m) / P); b <= Math.floor((o.y1 + m) / P); b++) (RJ[a * 100000 + b] || []).forEach(function(p){ if(p.id === o.id || vis[p.id]) return; vis[p.id] = 1; var k = p.c === o.c ? m : Math.round(6 * u), dx = Math.max(p.x0 - o.x1, o.x0 - p.x1), dy = Math.max(p.y0 - o.y1, o.y0 - p.y1); if(dx <= k && dy <= k){ var x = rz(o.id), y = rz(p.id); if(x !== y) pa[x] = y; } }); });
  var G = {}; L.forEach(function(o){ var r = rz(o.id); (G[r] = G[r] || []).push(o); });
  var D = []; Object.keys(G).forEach(function(k){ var g = { x0: 1e9, y0: 1e9, x1: -1, y1: -1, n: 0, nc: 0, l: [] }; G[k].forEach(function(o){ g.x0 = Math.min(g.x0, o.x0); g.y0 = Math.min(g.y0, o.y0); g.x1 = Math.max(g.x1, o.x1); g.y1 = Math.max(g.y1, o.y1); g.n += o.n; if(o.c === 2) g.nc += o.n; g.l.push(o.id); }); var m = Math.max(g.x1 - g.x0, g.y1 - g.y0); if(m < 16 * u || g.n < 60 * u * u) return; D.push(g); });
  /* las letras de un sello (del mismo color, dentro del sello) son del sello */
  var abs = []; D.forEach(function(g){ if(g.nc < g.n * .5) return; RA.forEach(function(r){ if((r.c !== 2 && r.l.length > 5) || abs.indexOf(r.id) > -1) return; if(r.x0 >= g.x0 - 4 && r.x1 <= g.x1 + 4 && r.y0 >= g.y0 - 4 && r.y1 <= g.y1 + 4){ abs.push(r.id); r.l.forEach(function(o){ g.l.push(o.id); }); } }); });
  abs.forEach(function(i){ delete si[i]; });
  /* un renglón de color que quedó partido o encima de un dibujo grande se queda como está */
  h.D = D.map(function(g, i){ g.id = i + 1; return g; });
  return { d: h.D.map(function(g){ return { id: g.id, x0: g.x0, y0: g.y0, x1: g.x1, y1: g.y1, col: g.nc > g.n * .5, n: g.n, k: g.l.length }; }), abs: abs };
}

/* ══ LETRAS TAPADAS POR UNA FIRMA DEL MISMO COLOR ══ una firma negra encima de un nombre impreso forma una sola mancha con sus letras.
   cruces: qué renglones tienen un trazo grande encima · banda: esa franja tal como se ve · reparte: qué puntos de la mancha son de las letras */
function grande(h, si, k, em){ var o = h.C[k]; return o && !o.mal && !(o.r && si[o.r]) && Math.max(o.w, o.h) > em * 1.7; }
function cruces(h, L, ac){
  var si = {}, W = h.W; ac.forEach(function(i){ si[i] = 1; }); return L.map(function(q){ var a = 1e9, b = -1, x, y, n = 0, V = h.reglas.filter(function(r){ return !r.h && r.y0 < q.y1 && r.y1 > q.y0; }), lim0 = 0, lim1 = W - 1, me = (q.x0 + q.x1) / 2; V.forEach(function(r){ if(r.x1 < me) lim0 = Math.max(lim0, r.x1 + 1); if(r.x0 > me) lim1 = Math.min(lim1, r.x0 - 1); });
    var x0 = Math.max(lim0, Math.round(q.x0 - q.em * 9)), x1 = Math.min(lim1, Math.round(q.x1 + q.em * 9)), col = new Uint8Array(x1 - x0 + 2); for(y = Math.max(0, q.y0); y <= Math.min(h.H - 1, q.y1); y++) for(x = x0; x <= x1; x++){ var k = h.lab[y * W + x]; if(!k) continue; if(si[h.C[k].r] || grande(h, si, k, q.em)) col[x - x0] = grande(h, si, k, q.em) ? 2 : (col[x - x0] || 1); }
    /* desde el renglón hacia los lados, mientras no haya un vacío grande */
    var hu = 0; b = Math.min(x1, Math.round(q.x1)); for(x = b; x <= x1; x++){ if(col[x - x0]){ b = x; hu = 0; if(col[x - x0] === 2) n++; } else if(++hu > q.em * .7) break; } hu = 0; a = Math.max(x0, Math.round(q.x0)); for(x = a; x >= x0; x--){ if(col[x - x0]){ a = x; hu = 0; if(col[x - x0] === 2) n++; } else if(++hu > q.em * .7) break; } for(x = a; x <= b; x++) if(col[x - x0] === 2) n++;
    return n > 2 ? { id: q.id, x0: a, x1: b } : null; }).filter(Boolean);
}
function banda(h, q){ var w = q.x1 - q.x0 + 1, a = q.y1 - q.y0 + 1, g = new Float32Array(w * a), si = {}; q.ids.forEach(function(i){ si[i] = 1; }); for(var y = 0; y < a; y++) for(var x = 0; x < w; x++){ var X = x + q.x0, Y = y + q.y0; if(X < 0 || Y < 0 || X >= h.W || Y >= h.H) continue; var i = Y * h.W + X, k = h.lab[i], o = k && h.C[k]; if(h.lin[i] & 1) continue; if(o && o.r && !si[o.r] && !(o.r && q.libre[o.r])) continue; g[y * w + x] = Math.min(1, h.d[i] / 190); }
  if(q.borra) cruzados(h, q, si).forEach(function(z){ for(var t = 0; t < a; t++){ var f = t / a, l0 = Math.round(z[0][0] + (z[1][0] - z[0][0]) * f) - q.x0 - 1, l1 = Math.round(z[0][1] + (z[1][1] - z[0][1]) * f) - q.x0 + 1; for(var l = Math.max(0, l0); l <= Math.min(w - 1, l1); l++) g[t * w + l] = 0; } });
  return { w: w, h: a, g: g, x0: q.x0, y0: q.y0 }; }
/* los trazos que entran por arriba de la franja y salen por abajo */
function cruzados(h, q, si){
  var W = h.W, em = q.em, on = function(x, y){ var k = y >= 0 && y < h.H && x >= 0 && x < W ? h.lab[y * W + x] : 0; return k && !(h.C[k].r && si[h.C[k].r]) && Math.max(h.C[k].w, h.C[k].h) > em * 1.7; };
  var runs = function(y){ var o = [], i0 = -1; for(var x = q.x0 - Math.round(em * 2); x <= q.x1 + em * 2; x++){ var v = on(x, y); if(v && i0 < 0) i0 = x; if(!v && i0 >= 0){ if(x - i0 < em * 1.2) o.push([i0, x - 1]); i0 = -1; } } return o; };
  var cabos = function(y0, dir){ return runs(y0).map(function(s){ var c = (s[0] + s[1]) / 2, c2 = c, p = s, n = 0; for(var k = 1; k <= em * .5; k++){ var s2 = runs(y0 + dir * k).filter(function(z){ return z[0] <= p[1] + 2 && z[1] >= p[0] - 2; })[0]; if(!s2 || s2[1] - s2[0] > (s[1] - s[0]) * 2 + 4) break; p = s2; c2 = (s2[0] + s2[1]) / 2; n = k; } return { s: s, c: c, m: n ? (c - c2) / n : 0 }; }); };
  var A = cabos(q.y0 - 1, -1), B = cabos(q.y1 + 1, 1), P = [], o = [], gp = q.y1 - q.y0 + 2; A.forEach(function(a){ B.forEach(function(b){ var e = Math.abs(a.c + a.m * gp - b.c) + Math.abs(b.c + b.m * gp - a.c); if(e < em * 1.6) P.push([e, a, b]); }); }); P.sort(function(a, b){ return a[0] - b[0]; }); P.forEach(function(z){ if(z[1].ya || z[2].ya) return; z[1].ya = z[2].ya = true; o.push([z[1].s, z[2].s]); }); return o;
}
/* un punto bien cargado de tinta de esas letras (para tomar su color) */
function tintaDe(h, q){ var mj = 0, mv = -1; for(var y = 0; y < q.h; y++) for(var x = 0; x < q.w; x++){ if(!q.m[y * q.w + x]) continue; var i = (y + q.y0) * h.W + x + q.x0; if(h.cap[i] === 1 && h.d[i] > mv && h.d[i] < 215){ mv = h.d[i]; mj = i; } } return mj; }
function reparte(h, q){
  var W = h.W, viejos = q.ids.map(function(i){ return h.R.filter(function(r){ return r.id === i; })[0]; }), si = {}, nk = h.C.length, no = { id: nk, x0: 1e9, y0: 1e9, x1: -1, y1: -1, n: 0, mx: 0, c: viejos[0].c, mal: false }, toca = {}, x, y, i, k; q.ids.forEach(function(z){ si[z] = 1; });
  for(y = 0; y < q.h; y++) for(x = 0; x < q.w; x++){ if(!q.m[y * q.w + x]) continue; i = (y + q.y0) * W + x + q.x0; k = h.lab[i]; if(!k || si[h.C[k].r]) continue; if(h.C[k].c !== no.c) continue; toca[k] = 1; pasa(i); }
  function pasa(i){ h.lab[i] = nk; var X = i % W, Y = (i / W) | 0; no.n++; no.mx = Math.max(no.mx, h.d[i]); no.x0 = Math.min(no.x0, X); no.x1 = Math.max(no.x1, X); no.y0 = Math.min(no.y0, Y); no.y1 = Math.max(no.y1, Y); }
  h.C.push(no);
  /* lo que quedó de la firma: los pedacitos sueltos dentro de la franja eran de las letras */
  Object.keys(toca).forEach(function(k){ k = +k; var o = h.C[k], vis = {}, pil, gr, X, Y; var nb = { x0: 1e9, y0: 1e9, x1: -1, y1: -1, n: 0 };
    for(Y = o.y0; Y <= o.y1; Y++) for(X = o.x0; X <= o.x1; X++){ var i0 = Y * W + X; if(h.lab[i0] !== k || vis[i0]) continue; pil = [i0]; gr = []; vis[i0] = 1; var den = true; while(pil.length){ var z = pil.pop(); gr.push(z); var zy = (z / W) | 0; if(zy < q.y0 || zy > q.y0 + q.h) den = false; for(var e = 0; e < 8; e++){ var v = z + VEC(W, e); if(h.lab[v] === k && !vis[v]){ vis[v] = 1; pil.push(v); } } } if(den && gr.length < q.em * q.em * .02){ gr.forEach(pasa); continue; } gr.forEach(function(z){ var X2 = z % W, Y2 = (z / W) | 0; nb.x0 = Math.min(nb.x0, X2); nb.x1 = Math.max(nb.x1, X2); nb.y0 = Math.min(nb.y0, Y2); nb.y1 = Math.max(nb.y1, Y2); nb.n++; }); }
    if(!nb.n){ o.mal = true; return; } o.x0 = nb.x0; o.x1 = nb.x1; o.y0 = nb.y0; o.y1 = nb.y1; o.n = nb.n; o.w = o.x1 - o.x0 + 1; o.h = o.y1 - o.y0 + 1; });
  if(!no.n){ no.mal = true; return null; } no.w = no.x1 - no.x0 + 1; no.h = no.y1 - no.y0 + 1;
  var r = { id: h.R.reduce(function(m, z){ return Math.max(m, z.id); }, 0) + 1, ver: false, c: no.c, l: [no], x0: no.x0, y0: no.y0, x1: no.x1, y1: no.y1, a: viejos[0].a }; viejos.forEach(function(v){ v.l.forEach(function(o){ r.l.push(o); r.x0 = Math.min(r.x0, o.x0); r.x1 = Math.max(r.x1, o.x1); r.y0 = Math.min(r.y0, o.y0); r.y1 = Math.max(r.y1, o.y1); }); }); r.l.forEach(function(o){ o.r = r.id; o.completa = true; }); h.R = h.R.filter(function(z){ return !si[z.id]; }); h.R.push(r);
  return { id: r.id, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, a: r.a, c: r.c, ver: false, col: colorDe(h, r) };
}

/* ══ 7 · EL PEDAZO: su recorte sin fondo y el parche que rellena el hueco ══
   que = { r: renglón } · { d: dibujo } · { z: [x0,y0,x1,y1] } toda la tinta de una zona que no sea texto reconocido (todo: también el texto) ── */
function deQuien(h, que){
  var mio = {}, L = [], cj; if(que.r){ var r = h.R[que.r - 1] && h.R[que.r - 1].id === que.r ? h.R[que.r - 1] : h.R.filter(function(x){ return x.id === que.r; })[0]; L = r.l.map(function(o){ return o.id; }); cj = [r.x0, r.y0, r.x1, r.y1]; }
  else if(que.d){ var g = h.D[que.d - 1]; L = g.l; cj = [g.x0, g.y0, g.x1, g.y1]; }
  else { cj = que.z.map(Math.round); h.C.forEach(function(o){ if(!o || o.mal && !o.lin || o.lin || (!que.todo && o.r && h.ac && h.ac[o.r])) return; if(o.x1 < cj[0] || o.x0 > cj[2] || o.y1 < cj[1] || o.y0 > cj[3]) return; L.push(o.id); }); var b = [1e9, 1e9, -1, -1]; L.forEach(function(i){ var o = h.C[i]; b[0] = Math.min(b[0], o.x0); b[1] = Math.min(b[1], o.y0); b[2] = Math.max(b[2], o.x1); b[3] = Math.max(b[3], o.y1); }); cj = [Math.max(cj[0], b[0]), Math.max(cj[1], b[1]), Math.min(cj[2], b[2]), Math.min(cj[3], b[3])]; }
  L.forEach(function(i){ mio[i] = 1; }); return { mio: mio, cj: cj, n: L.length, zona: !!que.z };
}
/* los puntos transparentes llevan el color de su vecino: así, al achicar la hoja en la pantalla, no aparece un borde oscuro */
function sangra(o, w, a){ for(var v = 0; v < 3; v++){ var P = [], x, y, t; for(y = 0; y < a; y++) for(x = 0; x < w; x++){ t = (y * w + x) * 4; if(o[t+3] || o[t] || o[t+1] || o[t+2]) continue; for(var e = 0; e < 4; e++){ var X = x + (e === 0 ? 1 : e === 1 ? -1 : 0), Y = y + (e === 2 ? 1 : e === 3 ? -1 : 0), z = (Y * w + X) * 4; if(X < 0 || Y < 0 || X >= w || Y >= a || !(o[z+3] || o[z] || o[z+1] || o[z+2])) continue; P.push(t, o[z], o[z+1], o[z+2]); break; } } for(t = 0; t < P.length; t += 4){ o[P[t]] = P[t+1]; o[P[t]+1] = P[t+2]; o[P[t]+2] = P[t+3]; } } }
function marco2(h, cj, m){ return [Math.max(0, cj[0] - m), Math.max(0, cj[1] - m), Math.min(h.W - 1, cj[2] + m), Math.min(h.H - 1, cj[3] + m)]; }
function pieza(h, que){
  var q = deQuien(h, que), W = h.W, d = h.d, lab = h.lab, p = h.px, b = marco2(h, q.cj, q.zona ? 0 : 3), w = b[2] - b[0] + 1, a = b[3] - b[1] + 1, o = new Uint8ClampedArray(w * a * 4), x, y, i, j, k; if(!q.n || w < 1 || a < 1) return null;
  var M = new Uint8Array(w * a); for(y = 0; y < a; y++) for(x = 0; x < w; x++) if(q.mio[lab[(y + b[1]) * W + x + b[0]]]) M[y * w + x] = 1;
  /* donde otra tinta (una letra impresa, una línea) pisa el trazo, el trazo se completa */
  var relle = que.r ? null : new Float32Array(w * a * 3), esR = new Uint8Array(w * a), DIR = [], reH = h.reglas.filter(function(r){ return r.x1 >= b[0] && r.x0 <= b[2] && r.y1 >= b[1] && r.y0 <= b[3]; });
  for(k = 0; k < 12; k++) DIR.push([Math.cos(k * Math.PI / 12), Math.sin(k * Math.PI / 12)]);
  function tono(X, Y, D, k0){ var mj = -1, mv = -1; for(var k = k0; k < k0 + 6; k++){ var xx = Math.round(X + D[0] * k), yy = Math.round(Y + D[1] * k); if(xx < 0 || yy < 0 || xx >= w || yy >= a || !M[yy * w + xx]) continue; var o = ((yy + b[1]) * W + xx + b[0]) * 4, v = Math.max(p[o], p[o+1], p[o+2]) - Math.min(p[o], p[o+1], p[o+2]) + d[o >> 2] * .3; if(v > mv){ mv = v; mj = o; } } return mj; }
  if(relle) reH.forEach(function(rg){
    var hz = !!rg.h, u0 = hz ? rg.y0 - b[1] : rg.x0 - b[0], u1 = hz ? rg.y1 - b[1] : rg.x1 - b[0], La = hz ? w : a, An = hz ? a : w, at = function(l, t){ return l < 0 || t < 0 || l >= La || t >= An ? 0 : M[hz ? t * w + l : l * w + t]; };
    var runs = function(t){ var o = [], i0 = -1; for(var l = 0; l <= La; l++){ var on = l < La && at(l, t); if(on && i0 < 0) i0 = l; if(!on && i0 >= 0){ if(l - i0 < 60 * h.u) o.push([i0, l - 1]); i0 = -1; } } return o; };
    /* la fila más cercana a la línea, a cada lado, donde los trazos ya se ven enteros */
    var cabos = function(dir, t0){ var mj = [], mt = t0; for(var k = 1; k <= Math.round(7 * h.u); k++){ var R1 = runs(t0 + dir * k); if(R1.length >= mj.length && R1.length){ mj = R1; mt = t0 + dir * k; if(k > 3) break; } } return mj.map(function(s){ var c = (s[0] + s[1]) / 2, c2 = c, p2 = s, n = 0, an = []; for(var k = 1; k <= Math.round(9 * h.u); k++){ var s2 = runs(mt + dir * k).filter(function(z){ return z[0] <= p2[1] + 2 && z[1] >= p2[0] - 2; })[0]; if(!s2) break; p2 = s2; c2 = (s2[0] + s2[1]) / 2; n = k; if(k > 2) an.push(s2[1] - s2[0]); } var me = an.length ? Math.max(s[1] - s[0], Math.min(mediana(an), (s[1] - s[0]) * 2 + 4)) : s[1] - s[0]; return { s: [c - me / 2, c + me / 2], c: c, t: mt, m: n ? (c - c2) / n : 0 }; }); };
    var A1 = cabos(-1, u0), B1 = cabos(1, u1), PR = []; A1.forEach(function(p1){ B1.forEach(function(q1){ var gp = q1.t - p1.t, e = Math.abs(p1.c + p1.m * gp - q1.c) + Math.abs(q1.c + q1.m * gp - p1.c); if(e < 16 * h.u + gp) PR.push([e, p1, q1]); }); }); PR.sort(function(x1, y1){ return x1[0] - y1[0]; });
    PR.forEach(function(z){ var p1 = z[1], q1 = z[2]; if(p1.ya || q1.ya) return; p1.ya = q1.ya = true; for(var t = p1.t - 2; t <= q1.t + 2; t++){ var f = Math.max(0, Math.min(1, (t - p1.t) / (q1.t - p1.t))), l0 = Math.round(p1.s[0] + (q1.s[0] - p1.s[0]) * f), l1 = Math.round(p1.s[1] + (q1.s[1] - p1.s[1]) * f); for(var l = l0; l <= l1; l++){ var X = hz ? l : t, Y = hz ? t : l; if(X < 0 || Y < 0 || X >= w || Y >= a || M[Y * w + X]) continue; var c1 = hz ? tono(Math.round(p1.c), p1.t, [-p1.m * .7, -1], 0) : tono(p1.t, Math.round(p1.c), [-1, -p1.m * .7], 0), c2 = hz ? tono(Math.round(q1.c), q1.t, [-q1.m * .7, 1], 0) : tono(q1.t, Math.round(q1.c), [1, -q1.m * .7], 0); if(c1 < 0) c1 = c2; if(c2 < 0) c2 = c1; if(c1 < 0) continue; esR[Y * w + X] = 1; for(var v = 0; v < 3; v++) relle[(Y * w + X) * 3 + v] = p[c1 + v] * (1 - f) + p[c2 + v] * f; } } });
  });
  if(relle) for(y = 1; y < a - 1; y++) for(x = 1; x < w - 1; x++){
    j = y * w + x; if(M[j] || esR[j]) continue; i = (y + b[1]) * W + x + b[0]; if(!h.cap[i]) continue;
    var mejor = null; for(var e = 0; e < 12; e++){ var D = DIR[e], u1 = 0, u2 = 0; for(k = 1; k <= 9 * h.u && !(u1 && u2); k++){ var xa = Math.round(x + D[0] * k), ya = Math.round(y + D[1] * k); if(!u1 && xa >= 0 && ya >= 0 && xa < w && ya < a && M[ya * w + xa]) u1 = k; xa = Math.round(x - D[0] * k); ya = Math.round(y - D[1] * k); if(!u2 && xa >= 0 && ya >= 0 && xa < w && ya < a && M[ya * w + xa]) u2 = k; } if(!u1 || !u2 || u1 + u2 > 12 * h.u) continue; if(!mejor || u1 + u2 < mejor[0]) mejor = [u1 + u2, u1, u2, D]; }
    if(!mejor) continue; var i1 = tono(x, y, mejor[3], mejor[1]), i2 = tono(x, y, [-mejor[3][0], -mejor[3][1]], mejor[2]); if(i1 < 0) i1 = i2; if(i2 < 0) i2 = i1; if(i1 < 0) continue; esR[j] = 1; for(k = 0; k < 3; k++) relle[j * 3 + k] = (p[i1 + k] + p[i2 + k]) / 2;
  }
  /* sin huequitos sueltos en lo que se completó */
  if(relle) for(var v2 = 0; v2 < 3; v2++){ var pon2 = []; for(y = 1; y < a - 1; y++) for(x = 1; x < w - 1; x++){ j = y * w + x; if(M[j] || esR[j]) continue; var n8 = 0, c8 = [0, 0, 0], nr = 0; for(var y8 = -1; y8 < 2; y8++) for(var x8 = -1; x8 < 2; x8++){ var j8 = j + y8 * w + x8; if(M[j8]) n8++; if(esR[j8]){ n8++; nr++; c8[0] += relle[j8*3]; c8[1] += relle[j8*3+1]; c8[2] += relle[j8*3+2]; } } if(nr && n8 >= 5) pon2.push(j, c8[0] / nr, c8[1] / nr, c8[2] / nr); } for(k = 0; k < pon2.length; k += 4){ j = pon2[k]; esR[j] = 1; relle[j*3] = pon2[k+1]; relle[j*3+1] = pon2[k+2]; relle[j*3+2] = pon2[k+3]; } }
  for(y = 0; y < a; y++) for(x = 0; x < w; x++){
    j = y * w + x; i = (y + b[1]) * W + x + b[0]; var t = j * 4;
    if(esR[j]){ o[t] = relle[j*3]; o[t+1] = relle[j*3+1]; o[t+2] = relle[j*3+2]; o[t+3] = 255; continue; }
    var mia = M[j]; if(!mia){ if(d[i] < 5 || lab[i] || (h.lin[i] & 1)) continue; /* el borde suave */ for(var dy = -2; dy < 3 && !mia; dy++) for(var dx = -2; dx < 3; dx++){ if(y + dy >= 0 && y + dy < a && x + dx >= 0 && x + dx < w && M[(y + dy) * w + x + dx]){ mia = 1; break; } } if(!mia) continue; }
    /* el color de la tinta: el del punto más cargado de aquí cerca; la transparencia: cuánto hay de esa tinta */
    var mj = -1, md = d[i] - 1; for(dy = -2; dy < 3; dy++) for(dx = -2; dx < 3; dx++){ if(y + dy < 0 || y + dy >= a || x + dx < 0 || x + dx >= w || !M[(y + dy) * w + x + dx]) continue; k = i + dy * W + dx; if(d[k] > md){ md = d[k]; mj = k; } }
    if(mj < 0) mj = i; var bl = h.bl[i], B0 = h.br[bl], B1 = h.bg[bl], B2 = h.bb[bl], c = mj * 4, r1 = p[c] - B0, r2 = p[c+1] - B1, r3 = p[c+2] - B2, s2 = r1*r1 + r2*r2 + r3*r3, z = i * 4, al = s2 ? ((p[z] - B0) * r1 + (p[z+1] - B1) * r2 + (p[z+2] - B2) * r3) / s2 : 0; al = Math.max(0, Math.min(1, al)); if(al < .03) continue; if(al > .93){ o[t] = p[z]; o[t+1] = p[z+1]; o[t+2] = p[z+2]; o[t+3] = 255; } else { o[t] = p[c]; o[t+1] = p[c+1]; o[t+2] = p[c+2]; o[t+3] = al * 255; }
  }
  sangra(o, w, a); return { x0: b[0], y0: b[1], w: w, h: a, px: o };
}
/* tramos: si solo cambian algunas letras, solo se limpia debajo de esas (las otras no se tocan). Van en puntos de la hoja, a lo largo del renglón */
function parche(h, que, tramos){
  var q = deQuien(h, que), W = h.W, H = h.H, d = h.d, lab = h.lab, p = h.px, RD = Math.max(3, Math.round((que.r ? 6 : 8) * h.u)), R1 = que.r ? RD : Math.max(2, Math.round(3 * h.u)), b = marco2(h, q.cj, 18), w = b[2] - b[0] + 1, a = b[3] - b[1] + 1, x, y, i, j, k, ver = false; if(!q.n) return null;
  if(que.r){ var rr = h.R.filter(function(z){ return z.id === que.r; })[0]; ver = rr.ver; }
  var M = new Uint8Array(w * a), dentro = function(X, Y){ if(q.zona && (X < q.cj[0] || X > q.cj[2] || Y < q.cj[1] || Y > q.cj[3])) return false; if(!tramos) return true; var v = ver ? Y : X; for(var t = 0; t < tramos.length; t++) if(v >= tramos[t][0] && v <= tramos[t][1]) return true; return false; };
  for(y = 0; y < a; y++) for(x = 0; x < w; x++){ i = (y + b[1]) * W + x + b[0]; if(q.mio[lab[i]] && dentro(x + b[0], y + b[1])){ for(var dy = -RD; dy <= RD; dy++) for(var dx = -RD; dx <= RD; dx++){ var X = x + dx, Y = y + dy; if(X < 0 || Y < 0 || X >= w || Y >= a || dx*dx + dy*dy > RD*RD + 1) continue; j = Y * w + X; if(M[j]) continue; k = (Y + b[1]) * W + X + b[0]; if(lab[k] && !q.mio[lab[k]] && !h.C[lab[k]].mal) continue; if(que.r && (h.lin[k] & 1) && !q.mio[lab[k]]) continue; if(dx*dx + dy*dy > R1*R1 + 1 && ajena(k)) continue; if(!dentro(X + b[0], Y + b[1])) continue; M[j] = 1; } } }
  /* un margen de fondo limpio alrededor, sin acercarse a otra letra ni a una línea: así no asoma el borde al ver la hoja en chico */
  function ajena(k){ for(var e = 0; e < 12; e++){ var z = k + (e < 4 ? VEC(W, e) : e < 8 ? VEC(W, e - 4) * 2 : VEC(W, e - 4)); if(z < 0 || z >= lab.length) continue; if((lab[z] && !q.mio[lab[z]] && !h.C[lab[z]].mal) || (que.r && (h.lin[z] & 1))) return true; } return false; }
  /* no morder el borde suave de la tinta que se queda */
  for(y = 1; y < a - 1; y++) for(x = 1; x < w - 1; x++){ j = y * w + x; if(!M[j]) continue; i = (y + b[1]) * W + x + b[0]; if(q.mio[lab[i]]) continue; if([i-1, i+1, i-W, i+W].some(function(z){ return lab[z] && !q.mio[lab[z]] && !h.C[lab[z]].mal; })) M[j] = 0; }
  function orilla(x, y){ for(var e = 0; e < 8; e++){ var X = x + (e === 0 ? 3 : e === 1 ? -3 : e < 4 ? 0 : (e & 1 ? 2 : -2)), Y = y + (e < 2 ? 0 : e === 2 ? 3 : e === 3 ? -3 : (e < 6 ? 2 : -2)); if(X >= 0 && Y >= 0 && X < w && Y < a){ var z = (Y + b[1]) * W + X + b[0]; if(d[z] > 60 && !M[Y * w + X]) return true; } } return false; }
  var ME = new Uint8Array(M), ex = Math.round((que.r ? 1 : 3) * h.u); for(k = 0; k < ex; k++){ var m0 = new Uint8Array(ME); for(y = 1; y < a - 1; y++) for(x = 1; x < w - 1; x++){ j = y * w + x; if(!m0[j] && (m0[j-1] || m0[j+1] || m0[j-w] || m0[j+w])) ME[j] = 1; } }
  /* lo que se sabe del fondo: la diferencia de cada punto limpio con el color de su mancha, suavizada hacia adentro del hueco */
  var niv = [], V = new Float32Array(w * a * 3), Q = new Float32Array(w * a), lim = [], TT = Math.max(8, Math.min(20, h.grano * 1.6 + 7));
  for(y = 0; y < a; y++) for(x = 0; x < w; x++){ j = y * w + x; i = (y + b[1]) * W + x + b[0]; if(ME[j] || d[i] > TT || h.lin[i]) continue; if(orilla(x, y)) continue; k = h.bl[i]; Q[j] = 1; V[j*3] = p[i*4] - h.br[k]; V[j*3+1] = p[i*4+1] - h.bg[k]; V[j*3+2] = p[i*4+2] - h.bb[k]; if(x > 0 && y > 0) lim.push(j); }
  niv.push({ w: w, h: a, V: V, Q: Q }); while(niv[niv.length-1].w > 2 || niv[niv.length-1].h > 2){ var N0 = niv[niv.length-1], nw = Math.max(1, (N0.w + 1) >> 1), nh = Math.max(1, (N0.h + 1) >> 1), NV = new Float32Array(nw * nh * 3), NQ = new Float32Array(nw * nh); for(y = 0; y < N0.h; y++) for(x = 0; x < N0.w; x++){ j = y * N0.w + x; if(!N0.Q[j]) continue; k = (y >> 1) * nw + (x >> 1); NQ[k] += N0.Q[j]; for(i = 0; i < 3; i++) NV[k*3+i] += N0.V[j*3+i] * N0.Q[j]; } for(k = 0; k < nw * nh; k++) if(NQ[k]){ for(i = 0; i < 3; i++) NV[k*3+i] /= NQ[k]; NQ[k] = Math.min(1, NQ[k]); } niv.push({ w: nw, h: nh, V: NV, Q: NQ }); }
  for(var n = niv.length - 2; n >= 0; n--){ var A = niv[n], Z = niv[n+1]; for(y = 0; y < A.h; y++) for(x = 0; x < A.w; x++){ j = y * A.w + x; if(A.Q[j] >= 1) continue; var fx = Math.max(0, Math.min(Z.w - 1, x / 2 - .25)), fy = Math.max(0, Math.min(Z.h - 1, y / 2 - .25)), ix = fx | 0, iy = fy | 0, jx = Math.min(Z.w - 1, ix + 1), jy = Math.min(Z.h - 1, iy + 1), tx = fx - ix, ty = fy - iy; for(i = 0; i < 3; i++){ var v = (Z.V[(iy*Z.w+ix)*3+i] * (1-tx) + Z.V[(iy*Z.w+jx)*3+i] * tx) * (1-ty) + (Z.V[(jy*Z.w+ix)*3+i] * (1-tx) + Z.V[(jy*Z.w+jx)*3+i] * tx) * ty; A.V[j*3+i] = A.V[j*3+i] * A.Q[j] + v * (1 - A.Q[j]); } } }
  /* el grano del papel: se copia de un pedacito limpio de al lado */
  var o = new Uint8ClampedArray(w * a * 4), TS = 8, sem = 7 + b[0] * 31 + b[1], azar = function(){ sem = (sem * 1103515245 + 12345) & 0x7fffffff; return sem / 0x7fffffff; }, x0 = w, y0 = a, x1 = -1, y1 = -1;
  for(var ty2 = 0; ty2 < a; ty2 += TS) for(var tx2 = 0; tx2 < w; tx2 += TS){
    var hay = false; for(y = ty2; y < Math.min(a, ty2 + TS) && !hay; y++) for(x = tx2; x < Math.min(w, tx2 + TS); x++) if(M[y * w + x]){ hay = true; break; } if(!hay) continue;
    var sx = -1, sy = 0, bC = h.bl[(Math.min(a - 1, ty2 + 4) + b[1]) * W + Math.min(w - 1, tx2 + 4) + b[0]]; for(n = 0; n < 24 && sx < 0 && lim.length; n++){ j = lim[(azar() * lim.length) | 0]; x = j % w; y = (j / w) | 0; if(x + TS > w || y + TS > a) continue; k = h.bl[(y + b[1]) * W + x + b[0]]; if(Math.abs(h.br[k] - h.br[bC]) + Math.abs(h.bg[k] - h.bg[bC]) + Math.abs(h.bb[k] - h.bb[bC]) > 40) continue; if(Q[j] && Q[j + TS - 1] && Q[j + (TS - 1) * w] && Q[j + (TS - 1) * w + TS - 1] && Q[j + 4 * w + 4]){ sx = x; sy = y; } }
    var tm3 = [0, 0, 0], nt = 0; if(sx >= 0) for(y = 0; y < TS; y++) for(x = 0; x < TS; x++){ j = (sy + y) * w + sx + x; if(Q[j]){ nt++; tm3[0] += V[j*3]; tm3[1] += V[j*3+1]; tm3[2] += V[j*3+2]; } } if(nt) tm3 = tm3.map(function(v){ return v / nt; });
    for(y = ty2; y < Math.min(a, ty2 + TS); y++) for(x = tx2; x < Math.min(w, tx2 + TS); x++){ j = y * w + x; if(!M[j]) continue; i = (y + b[1]) * W + x + b[0]; k = h.bl[i]; var t = j * 4, gr = [0, 0, 0]; if(sx >= 0){ var js = (sy + y - ty2) * w + sx + x - tx2; if(Q[js]) gr = [V[js*3] - tm3[0], V[js*3+1] - tm3[1], V[js*3+2] - tm3[2]]; }
      o[t] = h.br[k] + V[j*3] + gr[0]; o[t+1] = h.bg[k] + V[j*3+1] + gr[1]; o[t+2] = h.bb[k] + V[j*3+2] + gr[2]; o[t+3] = 255; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y; } }
  /* si el pedazo pisaba una línea de la tabla, la línea se completa */
  h.reglas.forEach(function(r){ if(r.x1 < b[0] || r.x0 > b[2] || r.y1 < b[1] || r.y0 > b[3]) return; for(y = Math.max(r.y0, b[1]); y <= Math.min(r.y1, b[3]); y++) for(x = Math.max(r.x0, b[0]); x <= Math.min(r.x1, b[2]); x++){ j = (y - b[1]) * w + x - b[0]; if(!M[j]) continue; var s1 = -1, s2 = -1, d1 = 0, d2 = 0; for(k = 1; k < 160 && (s1 < 0 || s2 < 0); k++){ if(r.h){ if(s1 < 0 && x - k >= r.x0 && x - k >= 0 && libre(x - k, y)){ s1 = y * W + x - k - (x - k > 1 ? 2 : 0); d1 = k; } if(s2 < 0 && x + k <= r.x1 && x + k < W && libre(x + k, y)){ s2 = y * W + x + k; d2 = k; } } else { if(s1 < 0 && y - k >= r.y0 && y - k >= 0 && libre(x, y - k)){ s1 = (y - k) * W + x; d1 = k; } if(s2 < 0 && y + k <= r.y1 && y + k < H && libre(x, y + k)){ s2 = (y + k) * W + x; d2 = k; } } } if(s1 < 0 && s2 < 0) continue; if(s1 < 0) s1 = s2; if(s2 < 0) s2 = s1; t = j * 4; var pe = d1 + d2 ? d2 / (d1 + d2) : .5; for(i = 0; i < 3; i++) o[t+i] = p[s1*4+i] * pe + p[s2*4+i] * (1 - pe); } });
  function libre(X, Y){ if(X >= b[0] && X <= b[2] && Y >= b[1] && Y <= b[3] && M[(Y - b[1]) * w + X - b[0]]) return false; return !q.mio[lab[Y * W + X]] && !(lab[Y * W + X] && !h.C[lab[Y * W + X]].mal); }
  /* y si pisaba una letra impresa, el pedacito tapado de la letra también se completa */
  /* si se sabe qué letra es (molde), se completa con su forma exacta; si no, uniendo lo que se ve a los dos lados */
  function molde(X, Y){ var L = h.moldes || []; for(var z = 0; z < L.length; z++){ var q9 = L[z]; if(X < q9.x0 || Y < q9.y0 || X >= q9.x0 + q9.w || Y >= q9.y0 + q9.h) continue; if(!q9.col) q9.col = tintaDe(h, q9); return [q9.m[(Y - q9.y0) * q9.w + X - q9.x0], q9.col]; } return null; }
  if(!que.r){ var pin = [], ot = function(X, Y){ if(X < 0 || Y < 0 || X >= w || Y >= a) return 0; var k = lab[(Y + b[1]) * W + X + b[0]]; return k && !q.mio[k] && !h.C[k].mal && h.C[k].c === 1 && !h.C[k].completa; }, LT = 12 * h.u;
    for(y = 1; y < a - 1; y++) for(x = 1; x < w - 1; x++){ j = y * w + x; i = (y + b[1]) * W + x + b[0]; if(!M[j] || (h.lin[i] & 1)) continue; var mo = molde(x + b[0], y + b[1]); if(mo){ if(mo[0]) pin.push(j, mo[1] * 4); continue; } var mj = null; for(var e = 0; e < 8; e++){ var cx = Math.cos(e * Math.PI / 8), cy = Math.sin(e * Math.PI / 8), u1 = 0, u2 = 0; for(k = 1; k <= LT && !(u1 && u2); k++){ if(!u1 && ot(Math.round(x + cx * k), Math.round(y + cy * k))) u1 = k; if(!u2 && ot(Math.round(x - cx * k), Math.round(y - cy * k))) u2 = k; } if(u1 && u2 && u1 + u2 <= LT && (!mj || u1 + u2 < mj[0])){ /* los dos lados tienen que ser la misma letra y seguir más allá: así no se rellena lo de adentro de una «o» */ var s1 = ot(Math.round(x + cx * (u1 + 2)), Math.round(y + cy * (u1 + 2))) && ot(Math.round(x + cx * (u1 + 4)), Math.round(y + cy * (u1 + 4))), s2 = ot(Math.round(x - cx * (u2 + 2)), Math.round(y - cy * (u2 + 2))) && ot(Math.round(x - cx * (u2 + 4)), Math.round(y - cy * (u2 + 4))); if(s1 && s2) mj = [u1 + u2, Math.round(x + cx * (u1 + 2)), Math.round(y + cy * (u1 + 2))]; } } if(mj && (q.mio[lab[i]] || d[i] > 60)) pin.push(j, ((mj[2] + b[1]) * W + mj[1] + b[0]) * 4); }
    var PI = {}, on2 = function(z){ return PI[z] || ot(z % w, (z / w) | 0); }, ve = function(z){ var c = 0; [-1, 1, -w, w, -w-1, -w+1, w-1, w+1].forEach(function(e){ if(on2(z + e)) c++; }); return c; };
    for(k = 0; k < pin.length; k += 2) PI[pin[k]] = pin[k+1] + 1; for(e = 0; e < 3; e++){ for(k = 0; k < pin.length; k += 2) if(PI[pin[k]] && ve(pin[k]) < (h.moldes ? 2 : 4)) delete PI[pin[k]]; Object.keys(PI).forEach(function(z){ z = +z; [-1, 1, -w, w].forEach(function(f){ if(M[z + f] && !on2(z + f) && ve(z + f) > 4 && !molde((z + f) % w + b[0], ((z + f) / w | 0) + b[1])) PI[z + f] = PI[z]; }); }); }
    Object.keys(PI).forEach(function(z){ var s = PI[z] - 1, c = Math.min(1, (ve(+z) + 2) / 8); t = z * 4; for(var f = 0; f < 3; f++) o[t+f] = p[s+f] * c + o[t+f] * (1 - c); }); }
  if(x1 < 0) return null; var w2 = x1 - x0 + 1, h2 = y1 - y0 + 1, R = new Uint8ClampedArray(w2 * h2 * 4); for(y = 0; y < h2; y++) for(x = 0; x < w2; x++){ j = ((y + y0) * w + x + x0) * 4; k = (y * w2 + x) * 4; if(o[j+3]){ R[k] = o[j]; R[k+1] = o[j+1]; R[k+2] = o[j+2]; R[k+3] = 255; } else { i = ((y + y0 + b[1]) * W + x + x0 + b[0]) * 4; R[k] = p[i]; R[k+1] = p[i+1]; R[k+2] = p[i+2]; } }
  return { x0: b[0] + x0, y0: b[1] + y0, w: w2, h: h2, px: R };
}

/* cuánto está torcida la hoja (en grados): se prueba cuál giro deja los renglones más parejos */
function torcida(h){
  var W = h.W, H = h.H, p = h.px, s = Math.max(2, Math.round(3 * h.u)), P = [[], []], x, y, i, l, ant;
  for(x = 0; x < W; x += s){ ant = 255; for(y = 0; y < H; y += 2){ i = (y * W + x) * 4; l = (p[i] * 3 + p[i+1] * 6 + p[i+2]) / 10; if(ant - l > 60) P[0].push(x, y); ant = l; } }
  for(y = 0; y < H; y += s){ ant = 255; for(x = 0; x < W; x += 2){ i = (y * W + x) * 4; l = (p[i] * 3 + p[i+1] * 6 + p[i+2]) / 10; if(ant - l > 60) P[1].push(-y, x); ant = l; } }   /* por si el texto está de lado */
  var mejor = [0, 0]; P.forEach(function(Q){
    var n = Q.length / 2; if(n < 300) return; var paso = Math.max(1, Math.floor(n / 50000)), D = Math.max(W, H);
    function vale(g){ var t = Math.tan(g * Math.PI / 180), c = new Float32Array(Math.ceil(D / 2) + 800), s2 = 0; for(var k = 0; k < n; k += paso) c[Math.max(0, Math.min(c.length - 1, ((Q[k*2+1] - Q[k*2] * t) / 2 + 400) | 0))]++; for(k = 0; k < c.length; k++) s2 += c[k] * c[k]; return s2; }
    var mj = 0, mv = vale(0), v0 = mv, g, v; for(g = -4; g <= 4.001; g += .2){ v = vale(g); if(v > mv){ mv = v; mj = g; } } var c0 = mj; for(g = c0 - .2; g <= c0 + .201; g += .04){ v = vale(g); if(v > mv){ mv = v; mj = g; } }
    var nor = mv * D / (n / paso) / (n / paso); if(nor > mejor[0]) mejor = [nor, mv > v0 * 1.12 && Math.abs(mj) > .07 ? mj : 0]; });
  return mejor[1];
}
function colorDe(h, r){ var a = [[], [], []], W = h.W, m = {}, L = []; r.l.forEach(function(o){ m[o.id] = 1; }); for(var y = r.y0; y <= r.y1; y++) for(var x = r.x0; x <= r.x1; x++){ var i = y * W + x; if(m[h.lab[i]]) L.push(i); } L.sort(function(p, q){ return h.d[q] - h.d[p]; }); L.slice(0, Math.max(3, Math.ceil(L.length * .25))).forEach(function(i){ for(var k = 0; k < 3; k++) a[k].push(h.px[i*4+k]); }); return a.map(mediana); }

self.onmessage = function(ev){
  var m = ev.data, h = HJ[m.id], R = null, T = []; try{
    if(m.k === 'hoja'){ h = { W: m.W, H: m.H, px: new Uint8ClampedArray(m.px), u: m.u, T: 42 }; if(m.mide){ var g = torcida(h); if(g){ self.postMessage({ n: m.n, r: { torcida: g } }); return; } } fondo(h); capas(h); lineas(h); trozos(h); renglones(h); HJ[m.id] = h; R = { grano: h.grano, reglas: h.reglas, R: h.R.map(function(r){ return { id: r.id, x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, a: r.a, c: r.c, ver: r.ver, guion: !!r.guion, k: r.l.length, col: colorDe(h, r) }; }) }; }
    else if(!h){ R = { falta: true }; }
    else if(m.k === 'gris'){ R = m.L.map(function(q){ var r = h.R.filter(function(z){ return z.id === q.id; })[0], g = gris(h, r, q.e, q.g || 0); T.push(g.g.buffer); return g; }); }
    else if(m.k === 'dibujos') R = dibujos(h, m.ac);
    else if(m.k === 'cruces') R = cruces(h, m.L, m.ac);
    else if(m.k === 'banda'){ R = banda(h, m.q); T.push(R.g.buffer); }
    else if(m.k === 'reparte') R = reparte(h, m.q);
    else if(m.k === 'molde'){ (h.moldes = h.moldes || []).push(m.q); R = true; }
    else if(m.k === 'pieza'){ R = pieza(h, m.que); if(R) T.push(R.px.buffer); }
    else if(m.k === 'parche'){ R = parche(h, m.que, m.tramos); if(R) T.push(R.px.buffer); }
    else if(m.k === 'zona'){ var q = deQuien(h, { z: m.z, todo: m.todo }); R = q.n ? { cj: q.cj } : null; }
    else if(m.k === 'suelta'){ delete HJ[m.id]; R = true; }
    self.postMessage({ n: m.n, r: R }, T);
  }catch(e){ self.postMessage({ n: m.n, e: String(e && e.message || e) }); }
};
