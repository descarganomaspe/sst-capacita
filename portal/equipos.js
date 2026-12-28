/* OBRASST · lo común de los equipos y herramientas con QR, para el portal.
   Lo arma armar.py desde equipos-base.js e inspeq-base.js (los mismos de la app). No editar. */
/* >>> HOJA-A4-INI (10/11/2026 · lo mismo en la app, en portal/equipos.js y en portal/formatos.js; se copia con herr/copiar-bloque.py) <<< */
/* ══════════════════════════════════════════════════════════════════
   UNA HOJA, O DOS LLENAS (10/11/2026)
   Marcelo: «Los formatos de inspección tiene que ser una hoja A4 (1
   cara), si es que pasa más, que ocupen el total de las dos caras sí
   o sí, y no que vaya solamente la firma en la siguiente cara».
   Quien arma el PDF describe lo que va como una lista de bloques (una
   fila, un título, la tabla de firmas…) a una escala s, y aquí se
   decide cómo sale:
     1. Si entra en UNA hoja (con la letra hasta un 18 % más chica),
        sale en una.
     2. Si no, en DOS: con la letra más grande que entre en dos, las
        tablas en blanco suman filas hasta llenar la segunda y lo que
        sobra en cada hoja se reparte entre las filas. Nunca queda la
        firma sola: va con las últimas filas de lo de arriba.
     3. Solo si ni con la letra mínima entra en dos, salen las que
        hagan falta, cada una llena.
   Un bloque: { h: alto, est: cuánto puede crecer, sig: va pegado al
   que sigue, ant: n (se lleva los n de antes si cae primero en una
   hoja), salto: empieza hoja nueva, cab: la cabecera de su tabla (se
   repite si la tabla sigue en otra hoja), crece: la tabla en blanco a
   la que pertenece (se le pueden sumar filas), fila: el alto de una
   fila de esa tabla }. El alto útil de cada hoja lo da U(i, s).
   Sin DOM y sin jsPDF: solo cuentas.
   ══════════════════════════════════════════════════════════════════ */
var HojaA4 = (function(){
  'use strict';
  function _hjSuma(L){ var t = 0; L.forEach(function(b){ t += b.h; }); return t; }
  /* reparte los bloques en hojas: pegados, cabeceras repetidas y la firma acompañada */
  function _hjPaginar(B, U, s){
    var pags = [], act = [], usado = 0, pi = 0;
    function cerrar(){ pags.push(act); act = []; usado = 0; pi++; }
    for(var i = 0; i < B.length; i++){
      var b = B[i];
      if(b.salto && act.length){ cerrar(); }
      /* lo que va pegado al que sigue: entra junto o se va junto */
      var grupo = [b], j = i;
      while(B[j] && B[j].sig && B[j + 1] && !B[j + 1].salto){ j++; grupo.push(B[j]); }
      var hg = _hjSuma(grupo);
      if(act.length && usado + hg > U(pi, s)){
        /* la firma (o lo que pide compañía) no empieza sola una hoja: se lleva los de antes */
        var lleva = [], ant = b.ant || 0;
        if(ant){
          var k = act.length;
          var cuenta = 0;
          while(k > 0 && cuenta < ant && !act[k - 1].cabRep && !act[k - 1].noMover){ k--; lleva.unshift(act[k]); if(!act[k].esp) cuenta++; }
          act = act.slice(0, k);
        }
        cerrar();
        /* la tabla sigue: su cabecera otra vez arriba */
        var primero = lleva[0] || grupo[0];
        if(primero && primero.cab && !(lleva[0] && lleva[0].cabRep)){ var c = {}; for(var x in primero.cab) c[x] = primero.cab[x]; c.cabRep = true; act.push(c); usado += c.h; }
        lleva.forEach(function(z){ act.push(z); usado += z.h; });
      }
      grupo.forEach(function(z){ act.push(z); usado += z.h; });
      i = j;
    }
    if(act.length || !pags.length) pags.push(act);
    return pags;
  }
  /* lo que sobra en cada hoja: a las filas que pueden crecer, en proporción */
  function _hjEstirar(pags, U, s){
    pags.forEach(function(P, pi){
      var gap = U(pi, s) - _hjSuma(P);
      P.forEach(function(b){ b.hf = b.h; });
      if(gap <= 0.01) return;
      var est = 0; P.forEach(function(b){ est += (b.est || 0); });
      if(est <= 0) return;
      /* hasta lo que cada uno puede crecer; si igual sobra (la última hoja de dos), un poco más: nunca media hoja en blanco */
      var k = Math.min(3, gap / est);
      P.forEach(function(b){ if(b.est) b.hf = b.h + b.est * k; });
    });
    return pags;
  }
  /* cuántas filas en blanco le caben a cada tabla que crece, en la hoja donde termina */
  function _hjSumarFilas(pags, U, s, extra, tope){
    var cambio = false;
    pags.forEach(function(P, pi){
      var gap = U(pi, s) - _hjSuma(P);
      if(gap <= 0) return;
      /* la última tabla que crece en esta hoja */
      var t = null;
      for(var q = P.length - 1; q >= 0; q--) if(P[q].crece && !P[q].cabRep){ t = P[q]; break; }
      if(!t || !t.fila) return;
      var n = Math.floor((gap + 0.001) / t.fila);
      if(tope && tope[t.crece] !== undefined) n = Math.min(n, Math.max(0, tope[t.crece] - (extra[t.crece] || 0)));
      if(n > 0){ extra[t.crece] = (extra[t.crece] || 0) + n; cambio = true; }
    });
    return cambio;
  }
  /* armar(s, extra) → bloques; U(i, s) → alto útil de la hoja i; op: { s1:[máx, mín] para una hoja, s2:[máx, mín] para dos, sMin, tope:{tabla: filas extra máximas}, hojas: 2 si va siempre en dos (anverso y reverso) } */
  function ajustar(armar, U, op){
    op = op || {};
    var s1 = op.s1 || [1.08, 0.82], s2 = op.s2 || [1.25, 0.72], paso = 0.02, m = null, s, B, P;
    if(op.hojas !== 2){
      for(s = s1[0]; s >= s1[1] - 1e-9; s -= paso){
        B = armar(s, {}); P = _hjPaginar(B, U, s);
        if(P.length === 1){ m = { s:s, extra:{} }; break; }
      }
    }
    if(!m){
      for(s = s2[0]; s >= s2[1] - 1e-9; s -= paso){
        B = armar(s, {}); P = _hjPaginar(B, U, s);
        if(P.length <= 2){ m = { s:s, extra:{} }; break; }
      }
    }
    if(!m) m = { s:op.sMin || s2[1], extra:{} };
    m.s = Math.round(m.s * 100) / 100;
    /* las tablas en blanco crecen hasta llenar (sin pasar de las hojas que ya salieron) */
    B = armar(m.s, m.extra); P = _hjPaginar(B, U, m.s);
    var n0 = P.length;
    for(var it = 0; it < 4; it++){
      var ex = {}; for(var x in m.extra) ex[x] = m.extra[x];
      if(!_hjSumarFilas(P, U, m.s, ex, op.tope)) break;
      var B2 = armar(m.s, ex), P2 = _hjPaginar(B2, U, m.s);
      if(P2.length > n0){ break; }
      m.extra = ex; B = B2; P = P2;
    }
    m.pags = _hjEstirar(P, U, m.s);
    return m;
  }
  /* para los PDF que se dibujan de arriba abajo con su propio salto (la inspección hecha, con sus fotos): prueba(k, e)
     dibuja de prueba con la letra k y el aire e (sin fotos) y dice { hojas, firmaSola }; aquí se elige: una hoja si entra
     con k ≥ 0.82 (y el aire que la llene); si no, dos hojas con la firma acompañada y el aire que llene la segunda */
  function _hjElegir(prueba, op){
    op = op || {};
    var eMax = op.eMax || 14, k, r;
    function masAire(k, ok){
      var lo = 0, hi = eMax, mejor = 0;
      for(var i = 0; i < 6; i++){ var m = (lo + hi) / 2; if(ok(prueba(k, m))){ mejor = m; lo = m; } else hi = m; }
      /* 10/11/2026 · hacia abajo: redondear para arriba daba un aire que no se probó, y la firma se iba sola a la hoja siguiente */
      return Math.floor(mejor * 10) / 10;
    }
    for(k = op.k1 || 1.0; k >= 0.82 - 1e-9; k -= 0.04){
      r = prueba(k, 0);
      if(r.hojas === 1) return { k:k, e:masAire(k, function(x){ return x.hojas === 1; }), hojas:1 };
    }
    for(k = op.k2 || 1.15; k >= 0.72 - 1e-9; k -= 0.04){
      r = prueba(k, 0);
      if(r.hojas <= 2 && !r.firmaSola) return { k:k, e:masAire(k, function(x){ return x.hojas <= 2 && !x.firmaSola; }), hojas:r.hojas };
    }
    /* no entra en dos: la letra mínima y la firma, igual, acompañada si se puede */
    for(var e2 = 0; e2 <= eMax; e2 += 2){ r = prueba(0.72, e2); if(!r.firmaSola) return { k:0.72, e:e2, hojas:r.hojas }; }
    return { k:0.72, e:0, hojas:r ? r.hojas : 0 };
  }
  return { ajustar:ajustar, paginar:_hjPaginar, estirar:_hjEstirar, elegir:_hjElegir };
})();
/* <<< HOJA-A4-FIN >>> */
/* ══════════════════════════════════════════════════════════════════
   EQUIPOS Y HERRAMIENTAS CON QR · LO COMÚN (01/10/2026)
   Lo mismo en la app y en el portal (armar.py lo pone en la app y arma
   portal/equipos.js con esto): los tipos con su prefijo, su formato de
   inspección y su etiqueta; las cuatro etiquetas a tamaño real (con sus
   tres diseños y sus dos tamaños, y la vista previa de la hoja A4); los
   colores de la cinta; el enlace del QR (/h/?t=<ficha>, nunca el código
   de la obra) y el PDF de las etiquetas en hoja A4. Sin nada de la
   pantalla: el PDF necesita jsPDF y qrcode() solo al armarse.
   ══════════════════════════════════════════════════════════════════ */
var BASE_EQ = 'https://descarganomaspe.github.io/sst-capacita/h/';
/* n: el color; c: «la cinta roja» (cinta es femenino: roja, amarilla, blanca…) */
var EQ_COLORES = [
  {k:'rojo', n:'Rojo', c:'cinta roja', h:'#D32F2F'}, {k:'azul', n:'Azul', c:'cinta azul', h:'#1E5BD8'}, {k:'amarillo', n:'Amarillo', c:'cinta amarilla', h:'#F5C400'},
  {k:'verde', n:'Verde', c:'cinta verde', h:'#2E9E48'}, {k:'blanco', n:'Blanco', c:'cinta blanca', h:'#FFFFFF'}, {k:'naranja', n:'Naranja', c:'cinta naranja', h:'#F57C00'},
  {k:'negro', n:'Negro', c:'cinta negra', h:'#222222'}, {k:'morado', n:'Morado', c:'cinta morada', h:'#7B3FB5'}
];
/* cada tipo: [nombre, prefijo del código, formato de inspección (si no, el del grupo), etiqueta (si no, la del grupo)] */
var EQ_TIPOS = [
  {g:'Herramientas eléctricas', e:'bandera', f:'herramientas-manuales', l:[
    ['Amoladora','AMO'],['Tronzadora','TRO'],['Taladro','TAL'],['Rotomartillo','ROT'],['Martillo demoledor','DEM'],['Atornillador','ATO'],
    ['Sierra circular','SIE'],['Cortadora de mesa','CME'],['Sierra caladora','CLD'],['Esmeril','ESM'],['Pulidora','PUL'],['Lijadora','LIJ'],['Soldadora','SOL'],
    ['Extensión eléctrica','EXE'],['Otra herramienta eléctrica','HEL']]},
  {g:'Herramientas manuales', e:'placa', f:'herramientas-manuales', l:[
    ['Lote de herramientas manuales','LOT'],    ['Martillo','MAR'],['Comba','COM'],['Llave','LLA'],['Alicate','ALI'],['Destornillador','DES'],['Cincel','CIN'],['Serrucho','SER'],
    ['Arco de sierra','ARC'],['Cizalla','CIZ'],['Barreta','BAR'],['Pico','PIC'],['Pala','PAL'],['Nivel','NIV'],['Carretilla','CRR'],
    ['Otra herramienta manual','HMA']]},
  {g:'Cajas y maletines', e:'caja', f:'herramientas-manuales', l:[
    ['Caja de herramientas','CAJ'],['Maletín de herramientas','MAL'],['Tablero de herramientas','TAB'],['Baúl de herramientas','BAU']]},
  {g:'Izaje', e:'placa', f:'herramientas-y-accesorios-de-izaje', l:[
    ['Eslinga','ESL'],['Estrobo','ETR'],['Grillete','GRI'],['Tecle','TEC'],['Winche','WIN','herramientas-y-accesorios-de-izaje','sticker'],
    ['Canastilla de izaje','CNT','herramientas-y-accesorios-de-izaje','sticker']]},
  {g:'Grúas', e:'sticker', f:'gruas', l:[
    ['Grúa torre','GRT'],['Grúa móvil','GRM'],['Grúa sobre orugas','GRO'],['Camión grúa','CGR'],['Puente grúa','PGR'],['Otra grúa','GRU']]},
  {g:'Trabajo en altura', e:'placa', f:null, l:[
    ['Arnés','ARN'],['Línea de vida','LDV'],['Tambor retráctil','RET'],['Trípode de rescate','TRI'],
    ['Escalera','ESC','escaleras-portatiles','sticker'],['Andamio','AND','andamios','sticker'],['Plataforma elevadora','PLE',null,'sticker']]},
  {g:'Emergencia', e:'sticker', f:null, l:[
    ['Extintor','EXT','extintores'],['Estación de emergencia','EST','estacion-de-emergencia'],['Botiquín','BOT'],['Camilla','CAM'],
    ['Lavaojos','LAV'],['Ducha de emergencia','DUC'],['Gabinete contra incendio','GAB'],['Kit antiderrame','KIT'],
    ['Desfibrilador (DEA)','DEA'],['Detector de humo','DHU'],['Luz de emergencia','LUZ'],['Alarma de emergencia','ALA']]},
  {g:'Equipos', e:'sticker', f:null, l:[
    ['Tablero eléctrico','TEL','tableros-electricos'],['Transformador','TRF'],['Grupo electrógeno','GEN'],['Compresora','CMP'],['Mezcladora','MEZ'],
    ['Vibradora','VIB'],['Plancha compactadora','PLA'],['Apisonador','API'],['Cortadora de concreto','CCO'],['Motobomba','BOM'],
    ['Hidrolavadora','HID'],['Torre de iluminación','TIL'],['Equipo de oxicorte','OXI'],['Carrito de cilindros','CCI'],['Detector de gases','DGA'],['Otro equipo','EQU']]},
  {g:'Puntos de la obra', e:'sticker', f:null, l:[
    ['Almacén de químicos','ALQ'],['Punto de agua','AGU']]},
  {g:'Maquinaria y vehículos', e:'sticker', f:null, l:[
    ['Montacargas','MON','montacargas'],['Excavadora','EXC'],['Retroexcavadora','REX'],['Cargador frontal','CAR'],['Minicargador','MCA'],
    ['Rodillo compactador','ROD'],['Motoniveladora','MNI'],['Volquete','VOL'],['Cisterna de agua','CIS'],['Camión mezclador','MIX'],
    ['Camioneta','CTA'],['Otra máquina o vehículo','MAQ']]}
];
/* >>> EQ-FOTOS-INI (28/12/2026; el mismo bloque en la app y en portal/equipos.js) <<<
   Marcelo: «en el padrón, más herramientas, más equipos, más equipos de emergencia… y tener la imagen al costado de las opciones, para saber a cuál se
   refieren… ordenado, entendible, fácil de usar». Las fotos chicas salen de los dibujos de los check list (figuras.js); los que no tienen,
   con un dibujo propio y sencillo. eqFoto(tipo) da la imagen; eqPicker(caja, op), la lista con buscador, por grupos. */
var EQ_MINI = {
"alarma":"UklGRqAFAABXRUJQVlA4IJQFAADwGwCdASqWAHAAPrFWo00nJKMiJngJuOAWCWMA1WlA5FY1O3O8x+5/9SrvGU++26JQxw+zBtVlofX3WoDJ2eZ6u4IBInsVu48DifYU5pqk0m7s4OjZut6FDxWp6mFy93/hhNBYC4LJw9x9BGSpgRehOF49495KCmkIOULxzizYjiWzUCtLHihaNIaMiEidPjBXmJ1AWxbTz/5mfFxmG1vLwuuqqpD9RuoLBpgQchZzTrFJyov2pbOQodAyVxaW0DKR7xeyRJ/OnzIYOqkWu9Bgu3BqfU9AxjuhhPmDbldKs7c+RWeLxMVAAP74pAQmZvDO/V+W5Dv0y5qlnR84SI/wFFWd13+3CraE982K0zy9krbbq/iuQ2/y+FikI2DqNOy+/+yln+cB935aRdCAhOjxSkZqoiwAc4XL9NaSQ77mlkyr5ds+YDnRINqWA7fBcNEyDwl41KrcrRat2Fg3oCXea+iwrAkOJAiMnfsYWBobhj2trSm0+2qBpEA/909GY1y1jKKFztpAjOTxqoiz9DjarAipH25AIqE5kcLUUmqlMNxhsebTKKuXWsgk1fV8L3Nw6V2bFFimKg8dMr2QLZCLXHsiY745m8e9vL9D30P8gE8Hp7RidXTgtXvnK1OovZm7hJRxRdP+KNlGVxYPsxNH66YgL8qx4kgXDiei/PRYNl9Xf8AOnll2BM6N3Y1lzlAHn6Y2Ui0t+BoPyhNdTeFSRxt6/g5SmhZDz+o2hlvgxpcTT/q+U/Q6EX39tJK/FKFpgDQ8fTsLSvtI6YMVrgW2uvznDr02l+DJz9mhzolRLkmp+25BHku1wBaW33kEPax+SBf1E4QPb7XRe9UpPyYAqw+c52Pe8XTpidozdkXhuaPh/sqhDOErTU+inHitzSh/ofwW4HnwicyZJHxF2vXJHPeYkpYjIi1dFxIn8eDi1oeSYURNmquzO38wP7S6EABb7VxFnB43zORdyrvz7G5zQd1IzXoM5GpSv1ByGWewgk5e04tSX9zwUXZWz3V668AnNmEkaWxFd/HZ0YNbQBde0bMG9cjImoOPSeRhkfWR47gVNtmErF6ke7o0e3531lH4r7V9G9T9hZSkCno01Dr2GBETRZs6EyNZxLIA4rNCewyatzztc4PIvjwy0d9vOoRgYlZJqYOc2cxLGgvZ60RUwzBCP6Y6NB0iosvM8K8sUpzr+UorELb02Xr0HjBprpsZPK0NCb5947DwXz+1xtd7J2ZpDwJJ7cx0potEqyEk1YfGgyUd/rYVDXfmA8yCh149TqwHd6LYmT/kj2dt7aWCzmE4PjFPqdvhIeFqlFvmm7L3Wp9/qkAOKI/1mPRIcDTazGC1eH6YXWi3F2NLr1PIAaGurAX5w6Ul9BqqVqrPsaVxnV/VGjJh4enB9L3AMjEJSKz43RlL7MH7iUHPcJjwFCXYZYCxUozdcXIzT7w1I+LOZSjjiTJ8B47EXmauayuEVPC2zU/GRqKVURCqtZ49OYv7NwMoY3ue4GPmzyC6LHDvUoXG4klNnUmAK8x5HALoQtjH6h2GAF96WC2K+0f6wmRUXpfpK+CcdbxvzFol7XWC6FC5wfyGerD3qhsNlcn8RhrATRVKaZEjDywbimHGnUKYxHcrRClQn/7j0PXAHyGX64GBikBH8eMFrULjY0TACrS/sGuYKT+4Cklj42cBvp5/NtNsm2/3aTHjm5cOgdgQk/U1utZhrvEWuYGBWC7LoQRwdX4OCCJE1WMFDt8khyZI5wO2dicjbgd3mjdAnBUs9Sj0VrwmrEEX/pZdL4zCfpT54xG/WnfKuu2AuvIolWLXxL6q5d+ZwsSI4CSf7h51JoYpgoF3BACNGFQP/wRe3UeYMP5YhzavFIYfZRbgWFp44bzcFZtMvxQYOzRbBMREAAA=",
"amoladora":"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",
"andamio":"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",
"arnes":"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",
"botiquin":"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",
"caja-herramientas":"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",
"caladora":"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",
"camilla":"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",
"camion-grua":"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",
"canastilla":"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",
"carretilla":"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",
"compresora":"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",
"escalera":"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",
"eslinga":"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",
"esmeril":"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",
"estrobo":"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",
"excavadora":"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",
"extension":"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",
"extintor":"UklGRigEAABXRUJQVlA4IBwEAABQFgCdASqWAHAAPrFSo04nJCMiJfO5IOAWCWNu3V9TxP1Xkii0diwSXzAfsl6tnoa3m7eRa8G8XgyGzDMUWUzSfIUkGceMpBYrXM6/dp6NSA7GBPaDLV3OCLiHCUFAAJK5OG9xGZ1gwdK4nq6ocTa7r22sxIEJ4Io7h2UrGygsJU2i5fmYghAw8cH4NpdYA34HFrmJqRaHeQp/kgQX5PeltU1tYuc8i8tgmuCSxAAu9f2tE1XHbU+w45eQAP74pAbauLZ+VCm7c4G9xTjIo1+iPaFuos2tZvGsnVP4ANK4JGismF9VY0oy/94iX2p2UGY0JGh62xUDTqe3lpPghKae9rV2AZig4VmsqExTVuVmmdihLnZP9tOipLs0hMKWd/WS0iFuN8WF87xshmmioTrejaVEkOfo3imRIP9IO6v3ayg1UL73+cKlb5JEv33iBWWhDF4ENw1hyhuXhXlCYO2EmADz6FJH736Zui9mEtI0SggFU4+Pei7MgmrYZtSmHg1oDDypHEWqB0ERRaEzBJdfKqw0mb2Y4HpVShEhvN9FG4S4mJUr655mqFc05/jwtA3yicKpq01WzbVu/AUURQ8M4u48KnDOO6i2yIcK/3oCfLBmUlC9eDDU3cGKGr401uE1OJf1Yrc0ZkXy+EFexBKJHTC6r8bC4EnrbJvLfQlyHgt7InPQkLriWTdoOzyBD+JPmqMhj1g063+dmGDuRkJ85k3Qj5tLL4O0Ep3ZrU3Msgy06Iqu+Z+Pn80UtAnu6jweneF+3tfnShO8BqEB91bPT2wVw2YFp/v2LwryrdOyubO+3SD6SbZfJOdRtmNPShLVCssWKEkgnGppxquCSOmIuaFdL+BfJoMbt09R6snqcoCIhgiq4EwI643P4uZltmCLKzucLaCUsZ++vstD2UCqtaa6tuGK4tvDeQj3z7MV4NRXZBySmTaTntZFv4XE5BloZVq0LOn4YVJys543xXaj3bWcwVbHd9m8o9RJxlJorC4ecTIDXL8VDsYtldgeGwuDfh0O14fj6yZF7G+eF0MPoZ+itYVX3J7C6fYWDgaR7eNR4gywn9qxEV8yR1j3xmBuLqbf25guwt6UL8oUHWr5Zyq8JuegS1dRXdbDFo7/O8+DD9aTeeuRL5vQUjvGkWRiTtzhX+uqLi2Z6DLJU6dVqrZnvvxgtqizNUatDdEGXipl8W4AeeKGsxykDA0ZjMgsPFknp3yZ9HLu9yEK1o4ymOUq39JcniCPN6PSODVuf5P3ilYeedjhGjMTW1i43ETkudMHk0jIloTdkH6tCFjPmEwYG1/o7AFjBULnARnXyTdRRa9AGHtSvEY9xZsQHafku9pX5VO2BYW+1py1fWgzn/lMrDUJsKmywWOVjqNF7x4/IgqeaVoub8AAAA==",
"generador":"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",
"grillete":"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",
"grua-oruga":"UklGRpwFAABXRUJQVlA4IJAFAAAQGwCdASqWAHAAPrFUok0nJKMiJnW6IOAWCWMA1ERByOhwoY22Z53T0V7xlvMv+RoK3NeHGShvvyn/xfmdwTnhXGh8+D1x7BZHzohHW8k899SoJaU/PsWos26h4eDM487+mr53C6KHy2ECJdBSkd5Y5qcO7OtSY4xDmspRL8e+3KIi3ikuJPF0QA6U3YEVWv866SX4E+XhnywjnEtKBrzD+OUp6MqALAZrfRJEXsHiWHLj/CwXwee//Ui6CJpMgbz/sszNMupmWAvRX78TAWsn4kcGyLTewCi7P/XNaMS2K4AA/vj0QCsEXdYrGC+PV6B1FdOTYa3urbR2SKaCyl/sJ7yqwaUWV6F1vev+ZOVEHDTvi4jLjm2icnusbDb94x4tKBKYIwdOB7nxty5Ou/sCOnAdE1WDSwCtFd/FTenUN+r8MZod/GjlrDcyutjOk6Vq1/ibf1eePbd7X1OmPbjURM52iS1tCu+Z/RMt9cZ37gUhtGIdhLOi4Gp265sMEykURESgvJC7B71/VdjOZUgw1fEvgyernXFbZW8UhURWwDvOw1U8fUTyHFKEnX8cAVTtkE6nY75+VbKXPWO8WHfJiXBj4eMzrI9GACCXkgm7t3gMOU83+edOzjLNarfUBOno+s59IjpJwPytPrvWcLIqrU5r8fsiGZreksXxSm32ZUu3zg0+bJOKKzMAokcXhou64qgo0F3fCQyLYhF5OMd2W2NekD0qN/PnoBxXOQPFiagQ0Fp8+aqRYK21jjcn4rl/aJzAMR55soguN9xsddpu9XVgvrUs+VgBU5htOy/VNrR+NWqGLilAWBXsrL2HDlsRS/Hh8HYyLoBOAUvbd74w3t5yhr8oP5N64jJTkBM5REWD9f6hayvfI6veweXbLkQ3kiEuZpxyu7h9MsgZHDJd2eyb2wi4yMYx/KqbiMuso5x3XxaTEjFnZ6xJq/gAYqTYgjydmbuicAvlvEHZh4WSPrE2w7ZQhO1sLhTkHEfNsAcgl5hsq8ACzwMQVj8oHpvfJOIDI50/mUwiQwU+JD7Z7FENzTlOkCfUHWs8ub9dAJy5CEvnrBzvNEzaL30s2sul6/A0R928A7mYMdO+ZJRbfE+YDs457N9uPxQ3lRxZ0uABSF60fPBIRt5xJzGiQyLdh0boWgtRXUqGiSVDHAMWDsRNwloUwIBG6Xtup2v7iq6WUJXZHnApjpuXOOSMjVjZk1pvjjqwQBfmvRNvk1UmT8BlODtirZu66NgZXCN+jpsxvMPDCyXj82WHy8bETOxEIBtLVYrWnWFoQSDcrfYa3Mn7M4frdP+t9FgOX6Katlmz6pLzTL+9EzFh/JZd8EKFMYNvlv4WZ0AEMabMHJ1ghnJdJL0bScDw6OC3FqKTGyNvYSboAQbYaAdEsveobpTRLeH1m53qP8rsHDVE8fP3pPVUXdjov/N/528lkgQzG2cLe2CT4lUbf1INtsEORy++/v9jJAH463PFgASa8X0DjfsF5HaVK1/g6qi9SqUJgK3nR/Mo/se49w2uT2pudDqIs7LkL2TscAqZtvxXJ8hIZKpajYq3CX01R73qV8EKEfPB6ix4+uebReUyGw7ToGVFNRt35PJiRD7cFE1y54Wm+CbjRJ2db0ty1Cs2LL89jhs5lfeTECiUh/6VIXNRO9mwcEQ7W67ZRSvfRnnHnUb+eXDwnNUdsWx7CvBkuyP5lOyvoc0wRzng88L8c41s8ODJbe0f/kHQvDp/DCXQDhxs4szqjCb8dFxQ25RfwbJmqrEJKx0zy4HCIuxdswP6Tdq2HHOzHrzG0Qmfc51aIo6pWTL3H9+iuwZiuUo+xle6BLYJKAxwZJHDJTZc6uwY7huQqVj5WQ6uj2tmYfqyu9k2pVVRqluFT8I8SVzEgAAAAA==",
"grua-torre":"UklGRrQDAABXRUJQVlA4IKgDAABwFACdASqWAHAAPrFWpE6nJKMiI1SZyOAWCWdu56ATqIU3KDF6nbYc7Npr28s5FVt8tbGZ2gy0tIizULmUjGcFmkCy6uDZrFqJOQgMq1KrKzTwjuEwS1arfXMIjY6oiQ5KSzHVFJ88GaVarWSRHkVLrlpcK2syUL5JOEGkYln8pA2gsPms3+A8wnKfF981qmHE7JMFsgzRPg4fgvuLB1jYx3Hog2NVKXDD6cFAAP74TeHO+IBefpgAP7bsLEVkx8N9laBNP0R0AjsCLuVIXfLbv+OElVIkjdqTU1Pmk0ev6Wc84vpYrNbu/z08hRX0phdTP9o+sZn0gOKIXx2Hg9KqLZRtJ1i0E01Qtju5COELgfyrM3e70S5t2rq34FjLHhRBJR/yQRhp+7x0voivVK+atNszQxWCmhgK2caCz45tCdkYkrA229inYqipqa6NVeFgZyaEZ49f/RG+3OyVUzuJMbpA665ggIcXGG/RjVmVTqKHh07aL4ztGjJqGbUulKLwVkYiNEOmWay0vINl1wsceVuCK/P88P8qnDi+z59fH1Hbq3r1SyqiXKAEQOY5+3rkIZV2aLlxD2Ul11xcLKmoi0MsAMthe/97m4/nv5EEGxJJG+fG/la2ULb0Pfka0ZoJ2/Gy//kPOgy+Kf9q5ov6iMMKf6OELzfgaHLsnevGKKY6KELge66J5n1rMwJt6eSx1TL1BSdBDbQOMZvjoTLUtHgWkR/5I+YYk+MlHYF0MnrpVnXj6JFfN6HSQzt7o0STiJsnCS44grYb718TrhM1mN+CMYlV6G4c5L0GMDjBxs6J7C2Cp4+IMHHNzCBKzYaJjdy8wBDSQ5dZ2E0Du7LgRkoH7goqTSXTsUdKXbc3+eotGH7afu9mHILCFBJZzaW/Iyqf/VGVQ8vuaWgVB8iMcINa20TnJefe64egfQwDtieCvJ3FQ7ZOwwZk6JGp3bdFdaY0H8dC5Twcwxi85gNvYWjopHHJrIjFupFei9WIH2B6fhg0JAT7/ctvzSWyaS1b6lQX/mPnURZXO/850yJfxv1sKPsZbR33+NIJBI+AAWcAb2qH90O6KNadpsZQ0IgBB7WglPekYGy2Cvaic6c5dMD2WDM0p/fP1QCfnvWYB+QkvI6Eb+ARYPzw3f8EHUW0isCp9jaiFpvVAUZ/oumlcsToRCFcCj0eizrfpEcU21G00LXaFWHwlCElBC+4Gv2xCy2myNRTAgK+hQtxviinssIUGegAAAA=",
"herramientas-manuales":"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",
"lavaojos":"UklGRuAEAABXRUJQVlA4INQEAACQGACdASqWAHAAPrFQok2nJCMiJngJkOAWCWMA1iK6YG5z7bW+YDoZ7wh6FfSm5FHuYvrntxsVmcYcqvGl+PrUFIA0JKkx5Ai0kO3teuL8qQh07xcIr0p438HqUUPSWPJgJA6usvgHRG9VKGnz2XLWghYXLoJlACQm8iG/RBdhBrbafTQyf42lx/wOwsDDaJzf2CfObVemccwe3tECAAZMK0JR6hlJ2kSL9UU6o7ELodXaQaVXbGlc61hfvAhm1eCh4udm9Pvywj8PtUwAAP749E6wA3tGdwnEM5+EjHUT/97L7ZZqcykFNdU3ru4DYwknF/i0RZh88sFy7oWqyHq5bxvjhGR2qkFm8/mXoB9v+zB+ckYuPQQ2h05ZCGxQsYhgi9rb6Z6dGu4+q+lRJbtKGFhmXztPzQ4LhYzIYdCUeFyThSe3cWU27kWNa9BR+SK4sTjhl7JqpU2W67oPFsq+8tn3ANMUZall8/cQomvXbaLB7Qkw/br0XVfSKnAU5TgflifzoRW1fJc04IEl+7lw+U07LKeck1MZn9OgV8b7+t+CajdPzsgYwrPibQ5ejLa2d6BzVAN5/2sgq2NLBE4ct6ue+0fIPPKiULEDyW4Xcl/V4SnyZDAZ8NXDsu33wAoDzOdQmzhkGCqlXEGPU86oRwbxKQl2crvG/5NXp/nsMrSCYpCin3zi/+EBAEeHG+vzo2kPtOgZNuRhSGU2oQ3skTHgigOJlESfgjWh9ZFZHXftKtW36aShvp7NUB1R12wnozI/6AdDeOiKNp+GwL7H1jUWsVBx9D2eDqCh2pzC+pz5NoMV5wlvmpoFuRdcICdsNT5fsSTuzVh4PBQAIWm2GmRRJUW2qBBkeO+G09vrJJJHqusTIYoPAnnAoQ/8W5FHSikZOvlDBCrbDR1DZIxsaOy4700V84GnurVG3KleMj/E5Q+t9p6K78xHFx0DcrCB+BLvXCi3xyWHhv2xY27r1bB2Bq6G97yaR9OogXTF6ZTfZF/t9n6F4ulfMWsbUiYKIcvQLQWhrScSvQAVsJuBF8iFJRrX/uDLwHyGAvyMR522W3A+tSdLGCGgkgUgBAVwpjYvz8lt2NT5zhS9Iai2zyR81WPxbDV2i+xrW/c5S6qtyHBC7D1+BOClU++sZ7MB3KR8kk5FNND/EO+ZpUyU2a6AEJ0Xt6dKTztHD48BefvyK66AsAzpPx+ewWJgxtEzju7ZEj5FOrz3GjbcAd47Gcg16rMT/z/j+IJW7h5EH/k0dmaunCbsO5oPq4siPQNFtO6j4MtKCwrZAtAnGfhyeQpoos5rspR5Pwl20mwoPlAlMtd7qQDQX7vl+6gf/Wdi/z0ugZsMDGU7mxmfclouA+P3Oh3C/gdzU6j6bM+igiyxp2qb4r7/uuogYdBrJ2d2GpWUlle/YMfIx5Ou0t2KpH272XXWU2UnpGjazpxMWJ+x+8ibL8W1Jv8E/X9fMJZpfC7NUc9EDjw1TK4yk/1A+/zpt77EdBcWoRb02AxAW/wG+/8JP50TdDWXLZ/DNiAHQxf8e/AT80mbnlblyFzLiONc+QXjrlU6oQL85PnpyU+QHgpoUjyVzr5QhcUolH5VvIeu+uwMQ3EsrdDGayLtOEh4s0t1/aKFAePzBLiEddDBAAA=",
"linea-vida":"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",
"luz-emergencia":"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",
"mezcladora":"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",
"montacargas":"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",
"oxicorte":"UklGRngFAABXRUJQVlA4IGwFAADQGgCdASqWAHAAPrFWok0nJKMiJnN6SOAWCWMA1lHB/17TefQu4bed8iPYr34+P4KeejHC2nhnauYZ95DPq/2CiTVqiG91ntYwZf9tM6txwUgiIwyY1nvtkaKt2Mlj4joDmezWjCt2XfRS9frkJA3hRMsip/72XnHzn4CIJv6+QYUT4YCBcUNCT7vkZ5ZNpaZ90WVjhAV6RmGwrTXKZK/ZL11N6G18vHReCN3CUmgA+hi5jE6DNTII5pv52Uy9IZYTgA8etfTIbjItHFZu7/23tYvaze0OXsAT/1O2AVAAAP749HS6PqsNU1fCTZOVd9DLftdEk8L03F3NzEDfv+f9gUg0oN43M9l1sSzIMYZu14QVbxBuY3RHP5U9ui+oBbOtVj55QkfHWSUv0rVjP2xttGwfnOjqhjyr1k3ius6TYbA4UoDvNous1Ohf3/WfTLocbCtzRrFNXt2PnJObGdCDj+mnsStkLhFA7zdOQTZA+UJoeEbXLyoBMbV1WjGx+aB1D3xkkNzbo8oUjm7Kp8zbq0d52/7sMGBdXPdQ7lG05sZS7SwUQuPOym6OIVHs3ZBXGZ9xQBgjHRXKha9J6u1QH35NzRXoIw8NtL5gdUvvXtldP5l/b2ftv6cz9PnFkkMWml5yySuuEw+Fyi7bsXzUWWpiALowyHak9eThNrSyaz1sLvAccd3xf4/vmZguGEV8lpyW/7CXLRqtB/8sB015ejPxefWuiv7aycUykFmya1NF343Ut9ir0gQQpdtO2maNZMM0ObeY62uIOtJrH1NPAGlu4YFKkiDjg/1x9V4nTtm1dhfsyF8cSsasv5V0u9lsHo9DPuMmQ6ify8zOJlW9r44WsTfLeEy0mIb3ZgLoQTsYN+cx+rQ/NZOYxYAgbMIzSXv1ABADQnlg3wxQFh9trDLrLoTnT8n5/4frAeR/Sv+Y49x1ghzPvhW2qVJ6LjfUKjHMqIaJYgJ6mnz7K3UuqTx36JADwZupeYYrzgIOBZoQv8InPMYUWkpeLdoShBXfFJubJFbJKJZQy7MrTCgYg2hGPApwaho5rh8Fl6+VhxTpsjiWHoWWNH+1hWX6Am++yhwd8QwYS8rxqqm0k3V+JYh/B9006C+wbEIkXk+1cbVMiH8QDpfKb6+Rv2Jyit6E9ILoaYf+JcGvADq3YikSZBwFN0Lgrl29I071++yVrhVTQGnhMEI1y46NsdTCkMPYD3Elo9HN7IXgYDBJToR+IIKOWxkDpfIbWfBeke67Tyswaynq3Lb/6X1JKW9LCNINcAs8TcMameEP9iYVdyxZJbLN06SvDaq+QbcCaKP9F3jaT4dyFRzXb5/OeunpuezUoTyJCWQg5v0YztTzT7pYBZjCmKj7M5Fc+gDh66CF3q/jDOpB9XQXpNSw/TL2MuXvbVFPWbGrdLVcmy0Otg9pzzFb7Ttysjka7z/NffRuPtav71JoukfsGxFDeEZLa5k2LIONuxjJzMIrkPXjvYwZYCJqmw+Nj+YtkWrxwebMStKyr/Li//dn8E8s7R88PElOEmeCYkycKLYv896im2SaRx1edPLkEPt505Fy2bzbQ1JuxUGIuQnqmmzZCZ57yimDNhu4pAUEZOEcecRsb1JheWOdDtCRJH5+FpDlv8jMS0TQsk6SUCzmmjcwc+6yJX/i9eCLof5oZAAqRg2/BxJ4mXwkW2s5VfINHcRjW49WyMIo8Xmsu50ZWJk72n5gxKQA5gRYMNLiqHFszpmAtDOcoadZQtIWKcH8wc+VJucG1VzsM1Nt6EyuMEJEGwlBQJpFEu+NSOHT2DPTxexgZU31gR0DUFaW7EH+57eI8xyR7y9kBFG0FSGOVNAAAA==",
"plataforma-tijera":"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",
"puente-grua":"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",
"pulidora":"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",
"retractil":"UklGRqYEAABXRUJQVlA4IJoEAACwFwCdASqWAHAAPrFSpE2nJKOiJfnY+OAWCU3bq905W9MHFhlbYnzAfsz6w/oq/yvozdQZ6AHSqz8RsSU4OKHEaraar5GNQkaKFd+rk5ijVEtmIQ1QTG+ZEUF0XVv3Mr4jMPPBj5IwPptgC7fb2C3CoGKN5OB3BY5te1bt6wt3l0Skf9cZYsZJSk8Zf9TYRJ7Hnjh2s9Kt7dfVpX/pOaVchRunnHBeqVRYE7G2B8Ki6Gm+okakjbSs3odmQ0o9H1RNjby6FMAA/vhNBwZNpIzSoVLKNk4pb+lfZTrN0yRk8B1Oz59ZVcBewnJU3Um5LMpYX212Gq+TF7BNSz1+7zFudCTv7lyJbpW5FyrZcHbgv06t2ZHKRFEryR1Kzxtv4qvONunt2N+0AxeOY/hQ7wQ7FmvkwQb/yk5SpyRN6Qb7x8+2+WXh2rUdbt8O6Hbkkh1Z+1vabYGZcmN0hLPdOgJnjJ227ljKqvFsywwVMtxDV/lIBZhNMQB5nMRyVMzs+ij4Xu2/Jj4aq0QJhgbUJZMfifY8q24xI9QrUa9pQmCQdmSAX2AZX//6jZ+x9meXV27Dr0npTfh7d4QCYAYjfifF53j+ys/Oldy+/9NK8o4eP1CqWBDVgmnOk9pLZlm1lKXYYNk8LvJM+ymGRyKELLSQfk0NPH/14plKZkE+T3py8HgD86Tt5xsaATbcpMfqMxFz8LcOJxgdcbKRlYPV2erqPwKQoUgWptvl4ker1+WK+X6zseI0ggnXlVCVGJSInMc/H3yH1KcVdAipW5hvd6J6FI9xGNO6qyEgfwJpGu1K45PrgP0rHtV/jsSPaEgKVxmX4nYl2b9T1f9JQ9HJhYLiAb720K2QG+NT7sSySYEgskhLzd+1F3j4yps/kabCIoUVQFQBmac4D47Y/YrTSRLSrPtWxQjAsEzv3MvNN00T3eYi2fAsYvPBu8VVctHnGRt0eC7Da1Zk+PSuByirrEXjFT1NFJBitEt2FEQNCOGi/fa2JRLYKTPi/tKV+9IKoxDFXN4F6cnpeo3RgVVmKv/YBOkWt5Ekrg0hr/Pm9rpXGBmu1J1tl4P3M5Csrepbs2CA7nGvaS8Lv01oFai647rlCGRMwai2iWRPPlhow2vrc/YWBBjbgRlpyWfx/yZ14Ieu7XA1RnftjnZPWhWTXzZux35PA1NcYXJbjIA+jHT8nfifRi/3PNKWywaAdunpobdgUXh7amgzuOiuHXUiNznliMGxZPq5OgnFK85THRRddp/wiC1AKpZakxERWaJNvy7ylv074wcEPobvBx1fM+JQLI/qdVfUuO9thX0H3kuLwa3z7IVkzWm13B6NUvIia0tSuAKrdSxcdvfkvSq2gA05sF0YXW5tkHcUJyUUMdCBLuJgCfWC0b7hAsEzKcTdtY6sGUaCWcAAUjrayRLZB6QssdVzT8vY0fQ2IM+KuaB4GjNG/vO2Sz6SGPYKjrUYEPF3YtvO/TT0MVTQZGKPBi3SihDMSECTPoUa0oIMOGhwFHvLr4thzBrAQ6UkdsfbdiTbfQyeJt2PnUgosgz1o4z9xW0Mn5VTgAAAAA==",
"sierra-circular":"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",
"soldadora":"UklGRuQJAABXRUJQVlA4INgJAABQKQCdASqWAHAAPrFOoEunJCMhqhl6qOAWCWIA0eVevF8cmea3d6L/Eg6avmA/ZX1gPRv/p/UA/0XUfegB0n/ktZqH2E/6Lw98sHsfOCyL1pvvxEX8lNQL1b/nt69tB+qvsBe231Dih8QDgWjGedT6q9gf9dt+wZudcOAgHeNjDS/3Jtm440FHuQO9z/kBKiadtOcRYkh42mL1JuPhgR0I5JRg1Y8bVY7+soH8w6GF2up5dQKSTyajCANrcwSz1+3BQTGy58XHO+A7MWFQ0Yj6QOeLZbF1pwmAgpAuj+qdyjXuMs668y6WVQGfe96NLg05HPfHY7E3zH+7CG4PYstZYeuuUTlbO/uE4/laWYpMzUp+AYfpFhGGmW8TDFi+zuIPPauX7QKpoYgpxt0E0gHP/lfTHfj0V+CeP/vqzervGqt0qt8CFGfot+IOUx422l31wAAA/vxKAAWL5OgWrWnC/omEwbQHkW2bK6MypOiCL9qLrt/FvFuiDtiD22XFMRaJmsO0oj+OveMwqM6+kHsJK8mX5WxrjGTOngQ/BwxpKNf5CdAx/xdvCP/EBTUgcZb0tFhADGZtCDnN/Y/rh/zwZNfhW2I4n/MawKDmQInCBI+WHT1wdrzscVBN5G0pFLN18ijic3FSSv4K+XLexqIZYXszEN7uMBYCA1VvkHUcrzFjBACh/7T5nWO3EBpwINS/5AXcq6LwYUfdydkPPHglIOZ+3GWp6XdplKMsTT2lkmVHClYx41ZRKa3MvMqTeOVudtmSR7MTd3JjxskM9IsuIV/jZLilwvoZayOFMVN+IBrp1AoHHA7IMwEgZkYlUqbL5yyLAv1uLUzumI6hGfRgtXfov/wLveHsVOqQQ8Ie7z8N4KKE5uJze51puKqtDsTWiYmwo8fIGTThMVP8ZSPZHTuj/6/LlJUvpBetJdO9gi/ie+1C/tzCYax581ezG/5aKnBFxSjUg6DsglGe5Mn4qExqD43OtiaVPLFDXoRYLE9AhEiF6f5LDY9/baeq7vrwyjBL49ac3q1G+I3JLS8ENB7IFZzuds6QXYwuRsC4+7BFJ/9VeEsQzpFyXB97jO7cJ4ShXthyEwu+hESxjjb6jFW/nASdHSCcL0RNsp1B94as7qiKGBV4ZD/WBb6u1+0sq7hQPOYvyjxRsSGhEPmZ2rOrFRocV3Aqh9ngj8byDdQeSqvkZcath3K+x2KFacTX5+r6GNnR3WuS6OLrAHxklPeUYCcAYVFwHL2VmzSYBSMIMQk2nAp6d6JOlMCFULGEHaHMcG41ONf+Ii9lm/G7rTrmIXDCe2klg6/weijeak6W2TmAMUnnOwwZCNT5/wBVcmwAVznOrzmt/R2IszDlemu7JuvrJgDCIi975iILqfv5A6cJMPV2lWs6HqimKF4d2VRpGoECIV2wdlEhm/5mBxh3xeDEwKHDyW8f1YQZOFkgWnqOeyS69HiP4AHA/ujJGqkT+GlGl3ele+hEqn16NR30yxBk2VQucOLUXozR8rvezH5nUWyDUNszpVwEML8dG55AlS7IAmJaXjZpjKDHPSBTJEsnaR3OogDeWpfdTlvOvNS/neLexLEFo1z0sEhO4OOUldJGGvSIBuwpC47J/PMW34NUsH2dVX084seBdsmjBKygfNGPOgHx4Al6N26SNlTk0H66iR7TC2PrY4+vXH5kI5tLG5ibjAMnPuPJAj+FGK7wT4xJSvkRbsdrua5sWvHgbgMlBgtvI30VCdctUPzbgmW2Zuv1FqaC0xm4HgVYzHTEnHrvcRuVOPRUkQaNUfpm6+CFFexYJPthf/yI+BkcJ+cdmtrrH9gEqsOFfcxJpZ93Qz6mCmvslQJQsFsj3lMcYlw1Ts4h2ubIEZTSIsma9SulFL4NxSLOGGAas8WdfTi0JmsdF8rJVkV/QonF/j4n+5RW/XP510IFUiCK3WnvWrLE31lH6pwCZFZagncLsDy0uIzrV/zVdualS2J8RY3uLMQmWk/lOzG4cvQzltisumqDX6HP3Ipo8lCutZuKfhxeZo/4V29ee9K+/LZIc3Sqlwkgq/MDq28Opaxff7FznOHhFp6fp7334GOLtmDTVSq5n1Z3rqRcDQuqx/OmJQCtuNC8ZVRmsUKdrbvcOjG3s18U3fq4DW8UXX/W5p1S4XeGYyu0EijkZcu59n1FcBDwa52b+rzNo2qCyygznGH/0xM+5oMT4PArqsg0hk5JWoVnxt8ihAnPbWrOLnYcbS0+zJ/dog/GvTUxU9ym7ehJNjdWmvdrfpo7aYzX/Wv34/17dZs7FLl2S8OuRbIccBUDq5AzHEE27K6L1eHyhdTnrvowJVeLfRLkArf3xWxKcUX5Jl3ePMrF5TVhRN4G/QhV1qgPlSRtAnPs17JAWBTgxVlNQCT/OlFBto3Mbo/Eeh7odLRFICRBgKocwdj0sUqDr9rKR/Axa/tWRiZG1ynj+BlF4Mh1Tga1TmuuOWHsQk1SsHOUYW9TLb7mtUrtEL5DWnhzS0iPlHgGuHtp7Yghb05i98fwCWk53OSt1QLtkjRbXQuAExRcfrKWcl/uXFauKL6gVTY+fXoeq+ls2O52C/pfOKNJEBiVvCmxLaPKFbFyKq1hWChyP+cBWt2mAQ1au0Nk1bE8+Z2sjNngvaYGz6HuJn8qS42DoXQDq5mB5oSL5bSHc8KDehnTGyf6PI2mDFwquF1hm97bsRm75GZ9lpZOKT39cM+g0D91QJRWzBZAuP0l2Rx0gWX5Gb/f/G8LL9rVsxc6kQcmMmn+yEgBy3tUVHXH7k+HIppGCGNKyETZX0N9yFClEByyE/eSMQO2ueWGdMFUNTs8Ji2w+esUurdaB406QH/IRG2y3q7Nu8bLKIWM8ucxRtBXPtVUfgRZAeOh/M21oRtpI0kfGhxi6Wh7vWhAFJckwrqAeXGRYZoJAvInBvaiGtgTvNHFKAzApkOrWa/3H6l8r5C3Z8D9N6AxJ+tYCSfEidYcVMZOmWiDwpEOJztDhhC/hNr52RHdyuNRsfkbXR+YmfKHGYNWh+bechh8W0DM29tGXjOuCq35UgjgBCn3qDpv1c7fsVYuWf368yNDdXq3lc/ba1lJWNdvEB6WGVaNpIiDGPpCWrmf4liFp3fTZ3HXNCSZYtxBZEYOTUP8BzG/KwlmQFiFrIJAeOnkRPH3p7Q3PcQizk5G9kp+AXsfVmwVfM6JhQ5rRU/zE9iAueF+gLhXHMW6Zqexs6Zl8JSvuZqEZjNljp89FVYg+iL+ldGIK6FMAQBjWpp6xGMbOyiRz4UM/LULSf/Cf0PBo8pg2Xd274P6GOKUWKkZ9YkOngHPrxdxPSZcnHYsMm5C6CloDUPrxiL36IAAAAA=",
"tablero":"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",
"taladro":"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",
"tecle":"UklGRnoDAABXRUJQVlA4IG4DAACQFACdASqWAHAAPrFUpE4nJKMiJDjpMOAWCWNu3V+6zyMfcZ9H22T3F/nAdSf6AHSdeTdWKWjJUE5LcKLExp3kQOrdWbC5aTxpj7md7+evXAbwIgkYXr/2+LFs+TgXJB7d8ZLP3SwqZxF2KOu4lR0PNSaLvb+W3fJdqdtuaiFBhC8FUJ20N3yakoXj6axKFS1vnjyq1npJc8JRoxzylmKkHNZMYUY9qHrfWsoCAAD++E0acyb213WMAyTIRLVttxT8nPiA85LPFTuCFXVmrnSpJUfrZ2aBbV8mjQPn70uTX6iSGb9IvvHyqDoybzXYHivQconvrRteTxaYdW450R7bMcb4H01DpeSMqR9/YMkgDw6Q+t3lvxha7t3Nft9Ulsqt97qLpHNCviioMJvbO0y0zSvRjeNOy2i9S8E5TkjD8bHNJvOWHjYJfRfyGe9wOEwLTazrO1+OmBzSbCOYwh4PMlncDaYw4StXlZ4nkBkiMSpqpJTnRL2o7+HFEMrcbk3ZPbmDLj1NAuXzZ/hYerBA0xtVHPO26Gz0IByQ9g9ZWRw69LSO/LEb27VzNr2dEAOIR44tV3xx3atRZ7ozUnBp88tRvT5inqa7mxSaLMSoqlF4ugmxe7t+MYHPQmX/Rij1hBlZGMxyAEgeu/Wea7zrxe5WxX9BqHxbBSP7N+L2jelya3X7RHROeD32IBcC5Ib1TxVm+y/Nrt9m3aVbJhe4bJ1QbQ3xec0UlBViH0TD4bBFcFNfX8xLymxgn4PCHEHrZVJUQZPy4NQ1LAwTK+fLCAJi4RAs0g8kP06SVnsn0BGJhBohcGNwK2B5jpXcz2KS+8kGAvR8uarhcOF6idAuU+3hqw8V/eH7wOv38w/Iudm4JXqvQIVKMtZtAT+ZDgnRpUStZphcQskbscd4ywJRrBh8YvvdG8GS6VSgXnT2JAA/bZm3dIH7bn5EXoxDp1psL1fKfXTOwQGSMUkt5nVgDEBKj8/o4d+txTADgVHsBEY0Tl+DrQFHDD7l1j9VHzevR6msG7CkuxuVCcG8M/Rq7i8+Ml7G6JApWOkw/gtcNlmzcHLH7F2+hF/lXTUCBPy1D1r9X9uAkzrYbqJMczTD2y9E2TKkmOjaUCRLNSMg8FBWs32TYJQEHd+QmoGraOgGDqGVEymSO6sABPQAAA==",
"tripode":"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",
"vibradora":"UklGRmAJAABXRUJQVlA4IFQJAADQJwCdASqWAHAAPrFInkunI6Khqphb6OAWCWQA0Pfc8WkonxwYDbY+YD9ivWk9FH+89QD/AdRx6AHSgf3L/sftj7WOqk+SOyj/N+Hfmm+ASVSYfGTvP+JmoF6x/0m98gA+rHn0TMlUAzPx3fTvsF/r91rPSeQsw9OX+1ISUfF4R2+EIZJGy9mW8xa+24A/7ogKc19Iv/l+oMRB6Ws1TbvVa/GNvoMWoF5hr2HjITMKrBhbpQynl/85OWRCmUjvRXywZ2FupjJi539rc3cGypuDPjd3Zgy5U3qSB0k64glh1ZRtUD1387TJgoaVJqpvs1afEcQ1V8LZfLwlgzjrPRdn+J6YWM1cvLf/zDUZ3gbM//26nSd8qKoA7DlKWPD8b8bGPpQct1Zw4P/Jly9//XfhMtJ87sh/kwuZJnOoFp+aFd0+mFLmabAA/vpM5iE7jvK/acEszjSK8MVboiUk1P/WmTMGlFGD/QNB8nEZ0Tn/Oi11kyyDJoKf5NwGRWoWjhV2yPjF8DL1w5LxNtX8c7i6qGje/6a/KuNArijrQk9OvsT6pUfWdsSyYWf76zw5EH8AFxDzjoR/hccJxQEeUlOD+zbuqAMQ2oHQ7EnyOuxJo3YmbkvGZu4oyf/MSXGQc37neimZ7B0nK9dNkEDEW/YlCKsVgqZt3aO9SfLDsVQq5M9vQ+Kv90sAJYuLtsdXPtvWYdhIbZXPHGvxm4ecFsNnGwoVRB8fVtDr2zBds2JicBvGSbBUlkZORa4yQK4L5ZfwVL/1QYXkdU/T0CLMuhipF2wz+cz5Q+SD/DnNIRdO2YmF5PYmHYqsfzF5wn262xbMf8wIrtmFQ0w31uJYrKK3KWWSgZTSWfK5ewO1ncDl6kc8tildr6VaQllTVAVviJ+HlxuQt3CHgdPsozg3J+KcJfzJ8bIcznP9OFYOOQCfjqRzU96oIyV1I+1yuFKUpS0Zzj8eW5G3IVeV0e8H+6K7jQnRe/7D1pmXX49u3uThlH0BabaHvFLNvXp2JQS5FC61KteuaxBxBMtDMJFGg82LKpw1CAGScTHgrl64OxXKD5NHAS49+Vcz9odoR3G9xvR9vu+F87OooFnLt0RJ8rX8J+8eD7o06i/fXs74/54QGOwOz2JuUiQ9QAR62JQMvmWJpNWeK1u/VgWijkr35BI4oCI6DPylIL+OgoyCdWEhp0oHtirbyDJCjMFQw7tl8D+JpArTH1UgeAa6CBL0uzPeHmjsB+jtuuP539HKmaI7ZctQPDKDOMrToIMPtcZw5Gf2SXmBJTGrk6gsanfqH84VtNrxvfVbfLY8cehaZA59b+nsathwhwaItvPRJQgP2hH7fiO0Skj41981v01AG1f1knpBK+Dn9KoMsk1VYZg1fdXWY73D8Olt3wL5RHSe58ftknrUK1YW0wUhvk5d6m5grpH7Em7Ky5ooX05+NUUJ+Uf7/qcfPdEqIcrCyimDzTwWEOPwW5j3spMpavT84uy8Eed39ZNrdvKvX9iOChD9bjRNJrb4oLo+s3pzK8UczGrtUxHVgbP90OIhS4lszZZElmfvBqgpZaPdzGkS58SUkmE7oefYevg2IZMNF1xzK5zJo9k4oZwbTEu+3Ckj5VBM/1LZPYJnPisOpFrbpRFWcxYyrUCce67C8CnnFQhFaOBcFhsddw6yQA8OhAtmlyD6d8wrMzfR171q1Kg3a2/iyIIExjtWRnzqwfvzWe6GKeFDT9fUUjUt1TW2/4wn1C1QN4jTbkQFWyNx8nFKP7AyEkOrIHS6JEa/zB23i0vOVRdVlgwKDJ9nl25KMvgwqQTD2PF4Dly/3Xdyp9v0gK2gdE9Q1f+77jkbg5uKlGPH6FtzAmn+TJUVIcpzrHs5HysQH5QWm7WXC3Jt3xoB3LDzhh+dRJOYEaFcfcYDzF8omqn2cXCf7v1oaiz9pxJbNYPylhOCmpUGwttdP1KhH+x4jp3ilxcbE31rmfsakOpOMQ4XiX2bYAdYZK+Rv2m6LhIp7GDzUmsakgDPJWNESwKhPt8PchvjbF7wlFL95t75ARDj3VcsUhPGUx1j2Kl5sOtRVgnxXHvf9JXKgIzA61llK57W/3cAPFZHG1eaL0cOvm14eZ+yCK5Pjj74w8TjyxTGsG2d90fTSydT4eyl5G6J6ZZHmVuL5kUt5wWRVk51ksyYFjcOXUwWaAk0uetiINU6s0qT9ivq4Ni36SJMDl9HTRkkZyh4LlFYOkNSsNSryFMZkmSnGDu6H2+Uqs98ybPLggCHwzVIbWN9FT9TRtPmJsuEiEvvkIC3N3ZSh95XX+hUK0c0tgDCvFrqoYr4y34yzSm5gMevaElrHADAOr+wDUtyetXV5e/fWkShz8zmakmRlkmM7LVZEY/9dfsl1Ld6Dow4RZa6be1muXocCA5TV/SduCwHtxoGgU586ssNJxFwzxB3STM4/exJKyx9KX7+jcE6NOoHrT6C0cvbx2S3bqp7zw43eJMZMYcq16FSII+d1FL7jarEh4y2FEEnECzNkUjuEP/zQK7Oz3hs2IqqBKXwuymBzM+OAoss9OyjLsoU6RFzo8vNXEYq4Ra7nhpKhLzU+P2pH41Tq0dadhT5NaQoOcW6tY5vxtwqx104bC76ioEGTcNHLddTC+GRFkMJn7jdur5y7Nx98CKPEJzxSokTM75Rtaa9xqEXLb4+Uvj7jHozGAxdIplsg7j4Zt0JpUZPHYVjH0KivTftk1VX+qTGuFlHdDLwFXrqWewrod1zPWxU6Jda4M9rBg9vmPQhneT7tWGiTlpJzCi7/Oa8p2ulVRwsUdm1R2ioNoFYxVda9q7bWE1deYOUSkWsdvn0v/+IUZwrw8MaubQCzseKnwS5oKdo7MXEVDq8YUG5mMyRo8OTwMrhbWcpJm7RNAixmfFkMS/qHHKJxaToNUlJgY4Xg6G/nxP5z696oIQErtJf5s9DGyI7oa6eCtztUJjV+OzOH5JchF3k3AtPkNm3S8BzTfmnMgdpb/c66TOyalMNsc5zJ6qE1zZ9Qn1iQ9s0HD5Y0kj/D9zeuWEpXKGrdqWwx/8r0y7JQDnwVUR7yulFmdv6WFAELye/yWJFNXdrnXVYB6DMTbag/+EjQef75Z9CWma1BgwuA8ncuXsnQZAoZEbDwLW/Htv9CxSJ3v0/VJiz0WEXU1w5OhgUwmVHyAIAAAA="};
var EQ_MINI_DE = {'Amoladora':'amoladora', 'Rotomartillo':'taladro', 'Sierra circular':'sierra-circular', 'Sierra caladora':'caladora', 'Esmeril':'esmeril', 'Pulidora':'pulidora', 'Soldadora':'soldadora', 'Extensión eléctrica':'extension', 'Carretilla':'carretilla', 'Otra herramienta manual':'herramientas-manuales', 'Lote de herramientas manuales':'herramientas-manuales', 'Caja de herramientas':'caja-herramientas', 'Eslinga':'eslinga', 'Estrobo':'estrobo', 'Grillete':'grillete', 'Tecle':'tecle', 'Canastilla de izaje':'canastilla', 'Grúa torre':'grua-torre', 'Grúa sobre orugas':'grua-oruga', 'Camión grúa':'camion-grua', 'Puente grúa':'puente-grua', 'Arnés':'arnes', 'Línea de vida':'linea-vida', 'Tambor retráctil':'retractil', 'Trípode de rescate':'tripode', 'Escalera':'escalera', 'Andamio':'andamio', 'Plataforma elevadora':'plataforma-tijera', 'Extintor':'extintor', 'Botiquín':'botiquin', 'Camilla':'camilla', 'Lavaojos':'lavaojos', 'Luz de emergencia':'luz-emergencia', 'Alarma de emergencia':'alarma', 'Tablero eléctrico':'tablero', 'Grupo electrógeno':'generador', 'Compresora':'compresora', 'Mezcladora':'mezcladora', 'Vibradora':'vibradora', 'Equipo de oxicorte':'oxicorte', 'Montacargas':'montacargas', 'Excavadora':'excavadora'};
var EQ_DIB = {
'Tronzadora':'<rect x="18" y="72" width="78" height="8" rx="2" fill="#AEB9C2"/><path d="M40 72V58h34v14" fill="#E3E9EE"/><circle cx="48" cy="46" r="22" fill="#E3E9EE"/><circle cx="48" cy="46" r="6.16" fill="#AEB9C2"/><path d="M26 46a22 22 0 0 1 40-13l-18 13z" fill="#F5B011"/><path d="M56 40l34-24 8 8-32 26z" fill="#F5B011"/><rect x="90" y="8" width="18" height="10" rx="4" fill="#2B2F33"/><path d="M98 24q14 6 12 26" fill="none" style="stroke-width:3;stroke:#2B2F33"/>',
'Taladro':'<path d="M30 24h52q8 0 8 9t-8 9H30z" fill="#F5B011"/><path d="M62 42h20l6 34H64z" fill="#F5B011"/><rect x="18" y="27" width="12" height="12" rx="2" fill="#AEB9C2"/><path d="M2 33h16" fill="#FFFFFF" style="stroke-width:4;stroke:#AEB9C2"/><rect x="58" y="46" width="6" height="9" rx="2" fill="#D9342B"/><rect x="60" y="74" width="30" height="8" rx="2" fill="#1F3B57"/><path d="M80 82q4 6 24 4" fill="none" style="stroke-width:3;stroke:#2B2F33"/>',
'Martillo demoledor':'<g transform="rotate(18 60 45)"><rect x="46" y="6" width="28" height="46" rx="5" fill="#F5B011"/><rect x="30" y="10" width="60" height="7" rx="3" fill="#2B2F33"/><path d="M52 52h16v10H52z" fill="#AEB9C2"/><path d="M57 62h6v20l-3 6-3-6z" fill="#E3E9EE"/><rect x="50" y="24" width="20" height="3" rx="1" fill="#1F3B57"/><rect x="50" y="31" width="20" height="3" rx="1" fill="#1F3B57"/></g><path d="M44 14q-26 2-30 26" fill="none" style="stroke-width:3;stroke:#2B2F33"/>',
'Atornillador':'<path d="M34 24h46q8 0 8 8t-8 8H34z" fill="#F5B011"/><path d="M60 40h18l4 24H62z" fill="#F5B011"/><rect x="54" y="62" width="36" height="16" rx="3" fill="#1F3B57"/><path d="M34 26l-12 3v6l12 3z" fill="#AEB9C2"/><path d="M4 32h18" fill="#FFFFFF" style="stroke-width:3;stroke:#AEB9C2"/><rect x="56" y="43" width="5" height="8" rx="2" fill="#D9342B"/>',
'Lijadora':'<path d="M30 42q0-20 24-20h18q20 0 20 20v8H30z" fill="#F5B011"/><rect x="24" y="50" width="74" height="10" rx="2" fill="#AEB9C2"/><rect x="22" y="60" width="78" height="8" rx="2" fill="#B0713A"/><rect x="54" y="16" width="24" height="8" rx="4" fill="#2B2F33"/><path d="M92 36q18 0 20 16" fill="none" style="stroke-width:3;stroke:#2B2F33"/>',
'Otra herramienta eléctrica':'<path d="M24 30h50q10 0 10 10v6H24z" fill="#F5B011"/><path d="M58 46h22v26H58z" fill="#F5B011"/><rect x="12" y="33" width="12" height="11" rx="2" fill="#AEB9C2"/><path d="M36 58l-10 14h9l-4 12 15-17h-9l6-9z" fill="#D9342B"/><path d="M70 72q4 14 34 10" fill="none" style="stroke-width:3;stroke:#2B2F33"/>',
'Martillo':'<g transform="rotate(-35 60 45)"><rect x="55" y="22" width="9" height="60" rx="4" fill="#C98B4B"/><path d="M42 10h30q14 2 18 14-10-4-18-2H42z" fill="#AEB9C2"/><rect x="38" y="8" width="10" height="16" rx="2" fill="#AEB9C2"/></g>',
'Comba':'<g transform="rotate(-35 60 45)"><rect x="55" y="26" width="9" height="58" rx="4" fill="#C98B4B"/><rect x="38" y="6" width="44" height="22" rx="4" fill="#AEB9C2"/></g>',
'Llave':'<g transform="rotate(-40 60 45)"><path d="M50 14l3 13h14l3-13q12 6 10 20-2 8-12 12v26q12 5 12 14h-40q0-9 10-14V46q-10-4-12-12-2-14 12-20z" fill="#AEB9C2"/></g>',
'Alicate':'<path d="M56 40L44 14q10-10 14 0l2 14 2-14q4-10 14 0L64 40z" fill="#AEB9C2"/><circle cx="60" cy="40" r="6" fill="#E3E9EE"/><path d="M55 44Q38 58 36 84h9q3-20 17-34z" fill="#F5B011"/><path d="M65 44Q82 58 84 84h-9q-3-20-17-34z" fill="#F5B011"/>',
'Destornillador':'<g transform="rotate(45 60 45)"><path d="M48 4h24v36l-6 6H54l-6-6z" fill="#F5B011"/><path d="M55 6v36M65 6v36" fill="none" style="stroke-width:2"/><rect x="57" y="46" width="6" height="30" rx="1" fill="#AEB9C2"/><path d="M56 76h8l-2 9h-4z" fill="#AEB9C2"/></g>',
'Cincel':'<g transform="rotate(38 60 45)"><rect x="50" y="2" width="20" height="10" rx="3" fill="#AEB9C2"/><path d="M52 12h16v44l4 26H48l4-26z" fill="#E3E9EE"/><rect x="50" y="22" width="20" height="24" rx="3" fill="#F5B011"/></g>',
'Serrucho':'<path d="M8 56l74-30v24L16 66z" fill="#E3E9EE"/><path d="M16 66l5-6 5 4 5-6 5 4 5-6 5 4 5-6 5 4 5-6 5 4 5-6 5 4 6-8" fill="none" style="stroke-width:2"/><path d="M80 24h20q14 2 12 20-2 14-18 14H80zM90 34v14h6q6-1 6-8t-5-6z" fill="#C98B4B"/>',
'Arco de sierra':'<path d="M16 60V26q0-8 8-8h62v14" fill="none" style="stroke-width:5;stroke:#AEB9C2"/><path d="M16 62h70" fill="#FFFFFF" style="stroke-width:4;stroke:#1F3B57"/><path d="M20 66l4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3" fill="none" style="stroke-width:1.5"/><path d="M84 28h16q12 2 10 20t-16 22H84z" fill="#F5B011"/><path d="M92 40h8v16h-8z" fill="#FFFFFF"/>',
'Cizalla':'<path d="M52 32L44 8q12-4 16 10 4-14 16-10L68 32l-8 8z" fill="#AEB9C2"/><circle cx="60" cy="36" r="6" fill="#E3E9EE"/><path d="M55 40L34 84h9l20-40z" fill="#D9342B"/><path d="M65 40l21 44h-9L57 44z" fill="#D9342B"/>',
'Barreta':'<path d="M20 76L82 20q10-10 20-4-2 8-12 10L26 82z" fill="#AEB9C2"/><path d="M20 76l-6 10 12-4z" fill="#1F3B57"/>',
'Pico':'<rect x="56" y="20" width="8" height="66" rx="4" fill="#C98B4B"/><path d="M10 34Q34 8 60 12q26-4 50 22-26-14-42-12v8H52v-8q-16-2-42 12z" fill="#AEB9C2"/>',
'Pala':'<g transform="rotate(25 60 45)"><rect x="57" y="12" width="6" height="42" rx="2" fill="#C98B4B"/><path d="M48 4h24v10H48zM54 8h12" fill="#F5B011"/><path d="M42 52h36v18q-6 16-18 20-12-4-18-20z" fill="#AEB9C2"/><path d="M60 56v24" fill="none" style="stroke-width:2"/></g>',
'Nivel':'<g transform="rotate(-14 60 45)"><rect x="6" y="34" width="108" height="24" rx="3" fill="#F5B011"/><rect x="46" y="38" width="28" height="14" rx="5" fill="#BFE36A"/><path d="M55 38v14M65 38v14" fill="none" style="stroke-width:1.5"/><ellipse cx="60" cy="43" rx="4" ry="3" fill="#fff"/><circle cx="20" cy="46" r="7" fill="#FFFFFF"/><circle cx="100" cy="46" r="7" fill="#FFFFFF"/><path d="M20 41v10M95 46h10" fill="none" style="stroke-width:2"/></g>',
'Maletín de herramientas':'<rect x="16" y="30" width="88" height="46" rx="6" fill="#1F3B57"/><path d="M46 30v-8h28v8" fill="none" style="stroke-width:5;stroke:#2B2F33"/><rect x="16" y="48" width="88" height="6" rx="0" fill="#F5B011"/><rect x="34" y="44" width="10" height="12" rx="2" fill="#AEB9C2"/><rect x="76" y="44" width="10" height="12" rx="2" fill="#AEB9C2"/>',
'Tablero de herramientas':'<rect x="10" y="8" width="100" height="74" rx="3" fill="#E3E9EE"/><rect x="20" y="16" width="4" height="30" rx="1" fill="#C98B4B"/><rect x="14" y="14" width="16" height="8" rx="2" fill="#AEB9C2"/><path d="M44 16v30M40 16h8" fill="#FFFFFF" style="stroke-width:4;stroke:#AEB9C2"/><path d="M62 16l8 14 8-14M66 34v14M74 34v14" fill="none" style="stroke-width:4;stroke:#F5B011"/><path d="M88 18h12v12H88zM94 30v18" fill="none" style="stroke-width:3;stroke:#D9342B"/><path d="M20 58h36M20 58l0 8 36-4" fill="#E3E9EE"/><path d="M70 58l24 12M70 70l24-12" fill="none" style="stroke-width:4;stroke:#AEB9C2"/><rect x="14" y="76" width="92" height="4" rx="0" fill="#F5B011"/>',
'Winche':'<path d="M22 84V12M22 14h64M22 40l24-26M10 84h30" fill="#FFFFFF" style="stroke-width:6;stroke:#F5B011"/><circle cx="84" cy="18" r="7" fill="#AEB9C2"/><path d="M84 25v34M77 18L34 60" fill="none" style="stroke-width:2"/><path d="M84 59q8 4 2 10-8 2-8-6" fill="#FFFFFF" style="stroke-width:4;stroke:#AEB9C2"/><rect x="24" y="54" width="28" height="20" rx="3" fill="#1F3B57"/><circle cx="36" cy="64" r="8" fill="#AEB9C2"/><rect x="72" y="70" width="26" height="14" rx="1" fill="#C98B4B"/>',
'Grúa móvil':'<rect x="14" y="54" width="86" height="14" rx="3" fill="#F5B011"/><path d="M78 38h18l8 16H78z" fill="#F5B011"/><path d="M84 42h10l5 10H84z" fill="#E3E9EE"/><rect x="38" y="40" width="26" height="14" rx="3" fill="#1F3B57"/><path d="M44 44L98 6l5 6-52 38z" fill="#F5B011"/><path d="M100 10v20" fill="#FFFFFF" style="stroke-width:2"/><path d="M100 30q6 3 1 7" fill="none" style="stroke-width:3;stroke:#AEB9C2"/><circle cx="28" cy="72" r="9" fill="#2B2F33"/><circle cx="28" cy="72" r="3.78" fill="#AEB9C2"/><circle cx="50" cy="72" r="9" fill="#2B2F33"/><circle cx="50" cy="72" r="3.78" fill="#AEB9C2"/><circle cx="88" cy="72" r="9" fill="#2B2F33"/><circle cx="88" cy="72" r="3.78" fill="#AEB9C2"/><path d="M8 80h12M12 68v12" fill="none" style="stroke-width:3"/>',
'Otra grúa':'<path d="M30 84V14h70M30 30l20-16M22 84h16" fill="#FFFFFF" style="stroke-width:6;stroke:#F5B011"/><path d="M88 14v28" fill="#FFFFFF" style="stroke-width:2"/><path d="M88 42q9 4 2 11-9 2-8-6" fill="none" style="stroke-width:4;stroke:#AEB9C2"/><rect x="72" y="58" width="32" height="22" rx="1" fill="#C98B4B"/><path d="M88 52l-14 6M88 52l14 6" fill="none" style="stroke-width:2"/>',
'Estación de emergencia':'<rect x="8" y="6" width="104" height="78" rx="4" fill="#2E9E48"/><rect x="14" y="12" width="92" height="10" rx="1" fill="#FFFFFF"/><path d="M20 17h80" fill="none" style="stroke-width:4;stroke:#2E9E48"/><rect x="18" y="28" width="30" height="24" rx="3" fill="#FFFFFF"/><path d="M33 33v14M26 40h14" fill="none" style="stroke:#D9342B;stroke-width:5.6000000000000005"/><path d="M66 34h12v36H66z" fill="#D9342B"/><path d="M69 34v-5h6v5M75 29h7" fill="#2B2F33"/><g transform="translate(2 0)"><rect x="86" y="28" width="16" height="50" rx="7" fill="#F08A24"/><path d="M90 38h8M90 50h8M90 62h8" fill="none" style="stroke-width:2;stroke:#FFFFFF"/></g><rect x="18" y="58" width="40" height="20" rx="3" fill="#E3E9EE"/><path d="M24 64h28M24 70h20" fill="none" style="stroke-width:2"/>',
'Ducha de emergencia':'<path d="M60 86V10h26" fill="#FFFFFF" style="stroke-width:6;stroke:#2E9E48"/><path d="M74 12h26l-4 9H78z" fill="#2E9E48"/><path d="M80 26v8M87 26v12M94 26v8M83 40v7M91 42v7" fill="none" style="stroke-width:2.5;stroke:#3BA3DD"/><path d="M66 14v22M60 36l6-2 6 2-6 10z" fill="#F5B011"/><path d="M40 52h22M38 50h16l-3 9H41z" fill="#2E9E48"/><rect x="46" y="82" width="28" height="5" rx="2" fill="#AEB9C2"/><rect x="20" y="10" width="24" height="24" rx="2" fill="#2E9E48"/><path d="M32 15v14M25 22h14" fill="none" style="stroke:#FFFFFF;stroke-width:5.6000000000000005"/>',
'Gabinete contra incendio':'<rect x="20" y="6" width="80" height="78" rx="3" fill="#D9342B"/><rect x="28" y="14" width="64" height="62" rx="2" fill="#FFFFFF"/><circle cx="52" cy="46" r="21" fill="#D9342B"/><circle cx="52" cy="46" r="15" fill="#FFFFFF"/><circle cx="52" cy="46" r="10" fill="#D9342B"/><circle cx="52" cy="46" r="4" fill="#AEB9C2"/><path d="M72 40h10l4-10" fill="#FFFFFF" style="stroke-width:5;stroke:#F5B011"/><circle cx="82" cy="64" r="6" fill="#AEB9C2"/><path d="M96 38v14" fill="none" style="stroke-width:4;stroke:#2B2F33"/>',
'Kit antiderrame':'<path d="M20 28h80l-6 54H26z" fill="#F5B011"/><rect x="14" y="18" width="92" height="12" rx="3" fill="#1F3B57"/><path d="M60 40q14 16 0 26-14-10 0-26z" fill="#1F3B57"/><rect x="38" y="72" width="44" height="4" rx="1" fill="#1F3B57"/><path d="M98 60l12 14 4-6-10-14z" fill="#AEB9C2"/>',
'Desfibrilador (DEA)':'<rect x="18" y="20" width="84" height="60" rx="8" fill="#2E9E48"/><path d="M42 20v-8h36v8" fill="none" style="stroke-width:5;stroke:#2B2F33"/><path d="M60 72Q30 52 34 40q6-14 26 0 20-14 26 0 4 12-26 32z" fill="#FFFFFF"/><path d="M64 36l-12 16h9l-4 12 14-17h-9l4-11z" fill="#D9342B"/>',
'Detector de humo':'<path d="M14 24h92v8H14z" fill="#E3E9EE"/><path d="M22 32h76q-4 26-22 28H44Q26 58 22 32z" fill="#FFFFFF"/><path d="M34 42h52M38 50h44" fill="none" style="stroke-width:2.5;stroke:#AEB9C2"/><circle cx="60" cy="56" r="3" fill="#D9342B"/><path d="M36 86q-8-8 0-14M60 88q-8-8 0-14M84 86q-8-8 0-14" fill="none" style="stroke-width:3;stroke:#AEB9C2"/>',
'Plancha compactadora':'<path d="M14 70h80l8 6-6 8H18l-10-8z" fill="#AEB9C2"/><rect x="34" y="40" width="42" height="28" rx="3" fill="#F5B011"/><rect x="42" y="28" width="26" height="14" rx="3" fill="#1F3B57"/><path d="M34 60L8 22h16" fill="none" style="stroke-width:5;stroke:#2B2F33"/><circle cx="66" cy="54" r="8" fill="#1F3B57"/><path d="M22 88h8M52 88h8M80 88h8" fill="none" style="stroke-width:2"/>',
'Apisonador':'<rect x="48" y="18" width="34" height="26" rx="4" fill="#F5B011"/><rect x="54" y="8" width="18" height="10" rx="2" fill="#1F3B57"/><path d="M50 24H22v14h26" fill="none" style="stroke-width:5;stroke:#2B2F33"/><path d="M54 44h22l-2 6 2 5-2 5 2 6H54l2-6-2-5 2-5z" fill="#2B2F33"/><path d="M46 66h38l6 14H44z" fill="#AEB9C2"/><path d="M38 88h50" fill="none" style="stroke-width:2"/>',
'Cortadora de concreto':'<rect x="26" y="34" width="54" height="24" rx="4" fill="#F5B011"/><rect x="34" y="18" width="26" height="16" rx="3" fill="#1F3B57"/><circle cx="92" cy="58" r="20" fill="#E3E9EE"/><circle cx="92" cy="58" r="5.6000000000000005" fill="#AEB9C2"/><path d="M72 58a20 20 0 0 1 40 0z" fill="#F5B011"/><circle cx="40" cy="68" r="9" fill="#2B2F33"/><circle cx="40" cy="68" r="3.78" fill="#AEB9C2"/><path d="M28 40L8 16h10" fill="none" style="stroke-width:5;stroke:#2B2F33"/><path d="M4 80h112" fill="#FFFFFF" style="stroke-width:4;stroke:#AEB9C2"/>',
'Motobomba':'<rect x="16" y="30" width="44" height="30" rx="4" fill="#F5B011"/><rect x="24" y="16" width="26" height="14" rx="3" fill="#1F3B57"/><circle cx="76" cy="46" r="17" fill="#AEB9C2"/><circle cx="76" cy="46" r="7" fill="#1F3B57"/><path d="M76 29V12h26" fill="#FFFFFF" style="stroke-width:8;stroke:#1F3B57"/><path d="M93 48h22" fill="#FFFFFF" style="stroke-width:8;stroke:#1F3B57"/><rect x="10" y="62" width="88" height="6" rx="2" fill="#2B2F33"/><path d="M16 68v12M90 68v12M10 80h16M84 80h12" fill="none" style="stroke-width:4"/>',
'Hidrolavadora':'<rect x="20" y="26" width="46" height="46" rx="6" fill="#F5B011"/><rect x="28" y="34" width="30" height="14" rx="3" fill="#1F3B57"/><path d="M28 26V10h30v16" fill="none" style="stroke-width:5;stroke:#2B2F33"/><circle cx="30" cy="76" r="8" fill="#2B2F33"/><circle cx="30" cy="76" r="3.36" fill="#AEB9C2"/><circle cx="58" cy="76" r="8" fill="#2B2F33"/><circle cx="58" cy="76" r="3.36" fill="#AEB9C2"/><path d="M66 56q18 14 20-8t8-22" fill="none" style="stroke-width:4;stroke:#2B2F33"/><path d="M84 34l22-22" fill="none" style="stroke-width:5;stroke:#1F3B57"/><path d="M108 10l8-6M110 14h8M106 8V1" fill="none" style="stroke-width:2;stroke:#3BA3DD"/>',
'Torre de iluminación':'<rect x="20" y="56" width="70" height="20" rx="3" fill="#F5B011"/><rect x="28" y="60" width="20" height="12" rx="2" fill="#1F3B57"/><path d="M62 56V14" fill="#FFFFFF" style="stroke-width:6;stroke:#AEB9C2"/><path d="M40 12h44" fill="none" style="stroke-width:4"/><rect x="34" y="4" width="14" height="13" rx="2" fill="#E3E9EE"/><rect x="52" y="4" width="14" height="13" rx="2" fill="#E3E9EE"/><rect x="72" y="4" width="14" height="13" rx="2" fill="#E3E9EE"/><circle cx="38" cy="78" r="8" fill="#2B2F33"/><circle cx="38" cy="78" r="3.36" fill="#AEB9C2"/><circle cx="74" cy="78" r="8" fill="#2B2F33"/><circle cx="74" cy="78" r="3.36" fill="#AEB9C2"/><path d="M90 70h20M20 84H6V72" fill="none" style="stroke-width:3"/><path d="M34 24l-8 10M86 24l8 10M60 24v6" fill="none" style="stroke-width:2.5;stroke:#F5B011"/>',
'Detector de gases':'<rect x="36" y="8" width="48" height="76" rx="8" fill="#F5B011"/><rect x="44" y="18" width="32" height="24" rx="3" fill="#1F3B57"/><path d="M49 26h9M49 33h20" fill="none" style="stroke:#BFE36A;stroke-width:3"/><circle cx="50" cy="54" r="5" fill="#2B2F33"/><circle cx="70" cy="54" r="5" fill="#2B2F33"/><circle cx="50" cy="68" r="4" fill="#AEB9C2"/><circle cx="60" cy="68" r="4" fill="#AEB9C2"/><circle cx="70" cy="68" r="4" fill="#AEB9C2"/><rect x="52" y="3" width="16" height="6" rx="2" fill="#D9342B"/><path d="M22 26q-8 18 0 36M98 26q8 18 0 36" fill="none" style="stroke-width:3;stroke:#D9342B"/>',
'Cortadora de mesa':'<path d="M22 56h76v7H22z" fill="#AEB9C2"/><path d="M30 63l-6 22M90 63l6 22M34 76h52" fill="none" style="stroke-width:4;stroke:#1F3B57"/><circle cx="60" cy="50" r="20" fill="#E3E9EE"/><circle cx="60" cy="50" r="5" fill="#AEB9C2"/><path d="M36 50a24 24 0 0 1 48 0z" fill="#F5B011"/><rect x="74" y="16" width="30" height="16" rx="3" fill="#1F3B57"/><path d="M74 26L62 32" fill="none" style="stroke-width:5;stroke:#2B2F33"/><path d="M22 56h76v7H22z" fill="#AEB9C2"/>',
'Transformador':'<rect x="24" y="22" width="72" height="50" rx="4" fill="#F5B011"/><path d="M40 22v-9h40v9" fill="none" style="stroke-width:5;stroke:#2B2F33"/><path d="M34 32v30M41 32v30M48 32v30" fill="none" style="stroke-width:3;stroke:#1F3B57"/><path d="M76 30L64 48h9l-4 14 14-19h-9l5-13z" fill="#FFFFFF"/><path d="M24 62H6v18" fill="none" style="stroke-width:3;stroke:#2B2F33"/><rect x="30" y="72" width="12" height="6" fill="#1F3B57"/><rect x="78" y="72" width="12" height="6" fill="#1F3B57"/>',
'Carrito de cilindros':'<path d="M42 28q0-8 8-8t8 8v46H42z" fill="#3BA3DD"/><path d="M62 28q0-8 8-8t8 8v46H62z" fill="#D9342B"/><rect x="46" y="11" width="8" height="9" rx="1" fill="#AEB9C2"/><rect x="66" y="11" width="8" height="9" rx="1" fill="#AEB9C2"/><path d="M36 8v68h52" fill="none" style="stroke-width:5;stroke:#1F3B57"/><path d="M36 8H24" fill="none" style="stroke-width:5;stroke:#2B2F33"/><path d="M36 44h44" fill="none" style="stroke-width:3;stroke:#2B2F33;stroke-dasharray:3 4"/><circle cx="38" cy="78" r="9" fill="#2B2F33"/><circle cx="38" cy="78" r="3.5" fill="#AEB9C2"/>',
'Baúl de herramientas':'<path d="M16 36L24 10h72l8 26z" fill="#E3E9EE"/><rect x="16" y="36" width="88" height="42" rx="3" fill="#F5B011"/><path d="M16 50h88" fill="none"/><rect x="52" y="44" width="16" height="14" rx="2" fill="#1F3B57"/><circle cx="60" cy="51" r="2.5" fill="#FFFFFF"/><path d="M8 56h8M104 56h8" fill="none" style="stroke-width:5;stroke:#2B2F33"/>',
'Almacén de químicos':'<path d="M10 30L60 8l50 22z" fill="#1F3B57"/><path d="M16 30h88v52H16z" fill="#E3E9EE"/><rect x="24" y="52" width="18" height="24" rx="3" fill="#3BA3DD"/><path d="M24 60h18M24 68h18" fill="none"/><rect x="46" y="52" width="18" height="24" rx="3" fill="#D9342B"/><path d="M46 60h18M46 68h18" fill="none"/><path d="M20 76h50v5H20z" fill="#F5B011"/><path d="M86 38l13 13-13 13-13-13z" fill="#FFFFFF"/><path d="M86 38l6.5 6.5h-13z" fill="#D9342B"/><path d="M73 51l6.5-6.5L86 51l-6.5 6.5z" fill="#3BA3DD"/><path d="M99 51l-6.5-6.5L86 51l6.5 6.5z" fill="#F5B011"/>',
'Punto de agua':'<path d="M44 10h26v6l5 8v16H39V24l5-8z" fill="#BFE0F2"/><path d="M39 32h36v8H39z" fill="#3BA3DD"/><rect x="34" y="40" width="46" height="42" rx="4" fill="#FFFFFF"/><path d="M46 50h8v5h-8zM60 50h8v5h-8z" fill="#1F3B57"/><path d="M44 64h26v6H44z" fill="#AEB9C2"/><path d="M96 48q8 11 8 16a8 8 0 0 1-16 0q0-5 8-16z" fill="#3BA3DD"/>',
'Otro equipo':'<circle cx="46" cy="44" r="20" fill="#AEB9C2"/><circle cx="46" cy="44" r="8" fill="#FFFFFF"/><g transform="rotate(0 46 44)"><rect x="42" y="18" width="8" height="9" rx="1" fill="#AEB9C2"/></g><g transform="rotate(45 46 44)"><rect x="42" y="18" width="8" height="9" rx="1" fill="#AEB9C2"/></g><g transform="rotate(90 46 44)"><rect x="42" y="18" width="8" height="9" rx="1" fill="#AEB9C2"/></g><g transform="rotate(135 46 44)"><rect x="42" y="18" width="8" height="9" rx="1" fill="#AEB9C2"/></g><g transform="rotate(180 46 44)"><rect x="42" y="18" width="8" height="9" rx="1" fill="#AEB9C2"/></g><g transform="rotate(225 46 44)"><rect x="42" y="18" width="8" height="9" rx="1" fill="#AEB9C2"/></g><g transform="rotate(270 46 44)"><rect x="42" y="18" width="8" height="9" rx="1" fill="#AEB9C2"/></g><g transform="rotate(315 46 44)"><rect x="42" y="18" width="8" height="9" rx="1" fill="#AEB9C2"/></g><circle cx="86" cy="62" r="14" fill="#F5B011"/><circle cx="86" cy="62" r="5" fill="#FFFFFF"/><g transform="rotate(0 86 62)"><rect x="83" y="44" width="6" height="7" rx="1" fill="#F5B011"/></g><g transform="rotate(45 86 62)"><rect x="83" y="44" width="6" height="7" rx="1" fill="#F5B011"/></g><g transform="rotate(90 86 62)"><rect x="83" y="44" width="6" height="7" rx="1" fill="#F5B011"/></g><g transform="rotate(135 86 62)"><rect x="83" y="44" width="6" height="7" rx="1" fill="#F5B011"/></g><g transform="rotate(180 86 62)"><rect x="83" y="44" width="6" height="7" rx="1" fill="#F5B011"/></g><g transform="rotate(225 86 62)"><rect x="83" y="44" width="6" height="7" rx="1" fill="#F5B011"/></g><g transform="rotate(270 86 62)"><rect x="83" y="44" width="6" height="7" rx="1" fill="#F5B011"/></g><g transform="rotate(315 86 62)"><rect x="83" y="44" width="6" height="7" rx="1" fill="#F5B011"/></g>',
'Retroexcavadora':'<path d="M36 30h26v26H36z" fill="#F5B011"/><path d="M41 34h16v12H41z" fill="#E3E9EE"/><rect x="28" y="46" width="54" height="16" rx="3" fill="#F5B011"/><circle cx="38" cy="70" r="13" fill="#2B2F33"/><circle cx="38" cy="70" r="5.46" fill="#AEB9C2"/><circle cx="78" cy="74" r="9" fill="#2B2F33"/><circle cx="78" cy="74" r="3.78" fill="#AEB9C2"/><path d="M82 52l18 8" fill="#FFFFFF" style="stroke-width:5;stroke:#F5B011"/><path d="M98 52v18h16z" fill="#AEB9C2"/><path d="M34 44L18 14 6 40" fill="#FFFFFF" style="stroke-width:6;stroke:#F5B011"/><path d="M2 40h12l2 10-10 6z" fill="#AEB9C2"/>',
'Cargador frontal':'<path d="M30 26h28v26H30z" fill="#F5B011"/><path d="M35 31h18v12H35z" fill="#E3E9EE"/><rect x="14" y="48" width="64" height="16" rx="3" fill="#F5B011"/><circle cx="28" cy="68" r="13" fill="#2B2F33"/><circle cx="28" cy="68" r="5.46" fill="#AEB9C2"/><circle cx="70" cy="68" r="13" fill="#2B2F33"/><circle cx="70" cy="68" r="5.46" fill="#AEB9C2"/><path d="M66 50l26 4" fill="#FFFFFF" style="stroke-width:6;stroke:#F5B011"/><path d="M90 38v26h24l-6-8z" fill="#AEB9C2"/>',
'Minicargador':'<rect x="28" y="34" width="46" height="28" rx="4" fill="#F5B011"/><path d="M42 14h28v24H42z" fill="#E3E9EE"/><path d="M28 30l50-6 14 36" fill="none" style="stroke-width:6;stroke:#F5B011"/><circle cx="40" cy="68" r="10" fill="#2B2F33"/><circle cx="40" cy="68" r="4.2" fill="#AEB9C2"/><circle cx="66" cy="68" r="10" fill="#2B2F33"/><circle cx="66" cy="68" r="4.2" fill="#AEB9C2"/><path d="M88 54v20h24z" fill="#AEB9C2"/>',
'Rodillo compactador':'<circle cx="88" cy="58" r="22" fill="#AEB9C2"/><circle cx="88" cy="58" r="6" fill="#1F3B57"/><circle cx="28" cy="62" r="16" fill="#2B2F33"/><circle cx="28" cy="62" r="6.72" fill="#AEB9C2"/><rect x="18" y="38" width="48" height="16" rx="3" fill="#F5B011"/><path d="M34 12h26v26H34z" fill="#E3E9EE"/><path d="M30 12h34" fill="none" style="stroke-width:5;stroke:#F5B011"/><path d="M60 48l28 10" fill="none" style="stroke-width:6;stroke:#F5B011"/>',
'Motoniveladora':'<path d="M22 40h26V20H30l-8 20z" fill="#F5B011"/><path d="M30 24h14v12H27z" fill="#E3E9EE"/><rect x="8" y="40" width="42" height="18" rx="3" fill="#F5B011"/><path d="M50 46l50-8v14" fill="#FFFFFF" style="stroke-width:7;stroke:#F5B011"/><circle cx="18" cy="66" r="11" fill="#2B2F33"/><circle cx="18" cy="66" r="4.62" fill="#AEB9C2"/><circle cx="42" cy="66" r="11" fill="#2B2F33"/><circle cx="42" cy="66" r="4.62" fill="#AEB9C2"/><circle cx="102" cy="66" r="10" fill="#2B2F33"/><circle cx="102" cy="66" r="4.2" fill="#AEB9C2"/><path d="M58 58h30l6 14H64z" fill="#AEB9C2"/><path d="M74 46v12" fill="none" style="stroke-width:4"/>',
'Volquete':'<path d="M44 24h70l-8 30H44z" fill="#F5B011"/><path d="M56 26v26M72 26v26M88 26v26" fill="none" style="stroke-width:2"/><path d="M8 60V40l10-12h22v32z" fill="#F5B011"/><path d="M14 42l7-9h12v11H14z" fill="#E3E9EE"/><rect x="8" y="58" width="102" height="6" rx="1" fill="#1F3B57"/><circle cx="26" cy="70" r="10" fill="#2B2F33"/><circle cx="26" cy="70" r="4.2" fill="#AEB9C2"/><circle cx="72" cy="70" r="10" fill="#2B2F33"/><circle cx="72" cy="70" r="4.2" fill="#AEB9C2"/><circle cx="94" cy="70" r="10" fill="#2B2F33"/><circle cx="94" cy="70" r="4.2" fill="#AEB9C2"/>',
'Cisterna de agua':'<rect x="42" y="20" width="72" height="36" rx="16" fill="#3BA3DD"/><path d="M66 20v36M90 20v36" fill="none" style="stroke-width:2"/><path d="M8 60V40l10-12h20v32z" fill="#F5B011"/><path d="M14 42l7-9h10v11H14z" fill="#E3E9EE"/><rect x="8" y="56" width="104" height="6" rx="1" fill="#1F3B57"/><circle cx="26" cy="68" r="10" fill="#2B2F33"/><circle cx="26" cy="68" r="4.2" fill="#AEB9C2"/><circle cx="74" cy="68" r="10" fill="#2B2F33"/><circle cx="74" cy="68" r="4.2" fill="#AEB9C2"/><circle cx="96" cy="68" r="10" fill="#2B2F33"/><circle cx="96" cy="68" r="4.2" fill="#AEB9C2"/><path d="M108 60q6 8 2 18M112 60q8 8 6 18" fill="none" style="stroke-width:2;stroke:#3BA3DD"/>',
'Camión mezclador':'<path d="M46 48L54 18q26-14 46 2l10 20-14 14z" fill="#F5B011"/><path d="M66 13l8 40M88 14l8 36" fill="none" style="stroke-width:2.5"/><path d="M8 60V38l10-12h20v34z" fill="#F5B011"/><path d="M14 40l7-9h10v11H14z" fill="#E3E9EE"/><rect x="8" y="56" width="100" height="6" rx="1" fill="#1F3B57"/><circle cx="26" cy="68" r="10" fill="#2B2F33"/><circle cx="26" cy="68" r="4.2" fill="#AEB9C2"/><circle cx="72" cy="68" r="10" fill="#2B2F33"/><circle cx="72" cy="68" r="4.2" fill="#AEB9C2"/><circle cx="94" cy="68" r="10" fill="#2B2F33"/><circle cx="94" cy="68" r="4.2" fill="#AEB9C2"/>',
'Camioneta':'<path d="M6 60V44l18-6 14-18h30l4 20h42v20z" fill="#F5B011"/><path d="M30 38l11-14h9v14zM54 24h10l3 14H54z" fill="#E3E9EE"/><path d="M74 40h38" fill="none" style="stroke-width:3"/><rect x="4" y="56" width="112" height="6" rx="1" fill="#1F3B57"/><circle cx="30" cy="64" r="11" fill="#2B2F33"/><circle cx="30" cy="64" r="4.62" fill="#AEB9C2"/><circle cx="90" cy="64" r="11" fill="#2B2F33"/><circle cx="90" cy="64" r="4.62" fill="#AEB9C2"/>',
'Otra máquina o vehículo':'<path d="M30 28h30v24H30z" fill="#F5B011"/><path d="M35 33h20v12H35z" fill="#E3E9EE"/><rect x="18" y="48" width="80" height="16" rx="3" fill="#F5B011"/><circle cx="34" cy="68" r="12" fill="#2B2F33"/><circle cx="34" cy="68" r="5.04" fill="#AEB9C2"/><circle cx="80" cy="68" r="12" fill="#2B2F33"/><circle cx="80" cy="68" r="5.04" fill="#AEB9C2"/><text x="84" y="40" font-family="Arial" font-weight="700" font-size="30" text-anchor="middle" fill="#1F3B57" stroke="none">?</text>'};
/* cómo más se les dice en obra, para encontrarlos al buscar */
var EQ_ALIAS = {'Lote de herramientas manuales':'varias juego kit martillo comba llaves pala pico cincel por lote', 'Amoladora':'esmeriladora galletera moladora disco', 'Tronzadora':'cortadora de fierro sierra de disco metal', 'Rotomartillo':'taladro percutor perforadora', 'Martillo demoledor':'rompepavimento rotomartillo grande picapica', 'Atornillador':'destornillador electrico pistola',
  'Sierra circular':'cierra madera', 'Comba':'combo mazo martillo grande', 'Llave':'francesa mixta stilson corona', 'Barreta':'pata de cabra barra', 'Pala':'lampa cuchara', 'Pico':'zapapico', 'Cizalla':'cortapernos cortacandado tijera', 'Carretilla':'buggy boogie', 'Eslinga':'faja sintetica', 'Estrobo':'cable de acero',
  'Tecle':'polipasto teclé de cadena', 'Winche':'huinche elevador', 'Canastilla de izaje':'man lift jaula', 'Arnés':'harnes cuerpo entero', 'Línea de vida':'eslinga con amortiguador', 'Tambor retráctil':'bloque retractil', 'Plataforma elevadora':'manlift tijera alza hombre elevador', 'Extintor':'extinguidor pqs co2',
  'Estación de emergencia':'panel de emergencia tablero de emergencia punto', 'Gabinete contra incendio':'manguera contra incendio gci', 'Kit antiderrame':'derrame absorbente', 'Desfibrilador (DEA)':'dea aed corazon', 'Lavaojos':'ducha de ojos', 'Grupo electrógeno':'generador', 'Mezcladora':'trompo concretera', 'Vibradora':'vibrador de concreto',
  'Plancha compactadora':'vibroplancha', 'Apisonador':'canguro saltarin vibroapisonador', 'Cortadora de concreto':'cortadora de piso', 'Equipo de oxicorte':'oxiacetileno soplete botellas', 'Motobomba':'bomba de agua', 'Torre de iluminación':'luminaria faro', 'Montacargas':'elevador pato', 'Minicargador':'bobcat', 'Camión mezclador':'mixer',
  'Rodillo compactador':'aplanadora', 'Volquete':'camion tolva', 'Camioneta':'pick up auto', 'Escalera':'tijera telescopica', 'Andamio':'acrow layher', 'Tablero eléctrico':'gabinete electrico', 'Cortadora de mesa':'cortadora de ladrillo ceramico porcelanato sierra de banco de mesa', 'Transformador':'trafo elevador reductor de voltaje', 'Carrito de cilindros':'carro botellas balones oxigeno acetileno gas', 'Baúl de herramientas':'cajon arcon contenedor', 'Almacén de químicos':'matpel materiales peligrosos sustancias quimicas deposito', 'Punto de agua':'bebedero bidon dispensador hidratacion'};
function _eqTr(z){ try{ return (typeof trad === 'function') ? trad(z) : z; }catch(_e){ return z; } }
function _eqN(z){ return String(z || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
function eqFoto(tipo, cl){
  var T = eqTipoDe(tipo), n = T ? T.n : 'Otro equipo', k = EQ_MINI_DE[n], c = 'eq-min' + (cl ? ' ' + cl : '');
  if(k && EQ_MINI[k]) return '<span class="' + c + '" aria-hidden="true"><img alt="" loading="lazy" src="data:image/webp;base64,' + EQ_MINI[k] + '"></span>';
  return '<span class="' + c + '" aria-hidden="true"><svg viewBox="0 0 120 90"><g stroke="#1F3B57" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' + (EQ_DIB[n] || EQ_DIB['Otro equipo']) + '</g></svg></span>';
}
function eqPickCss(){
  if(document.getElementById('eq-pick-css')) return; var s = document.createElement('style'); s.id = 'eq-pick-css';
  s.textContent = '.eq-min{display:inline-grid;place-items:center;width:52px;height:40px;flex:none;background:#fff;border-radius:8px;border:1px solid rgba(23,52,77,.14);overflow:hidden}.eq-min img,.eq-min svg{width:92%;height:92%;object-fit:contain;display:block}' +
    '.eqp-ya{display:flex;gap:12px;align-items:center;width:100%;box-sizing:border-box;border:1px solid rgba(120,140,155,.45);border-radius:12px;padding:8px 12px;text-align:left;background:transparent;color:inherit;font:inherit;cursor:pointer}.eqp-ya b{display:block;font-size:16px}.eqp-ya small{opacity:.75}.eqp-ya>span:nth-child(2){flex:1}.eqp-ya em{font-style:normal;font-weight:600;font-size:13px;text-decoration:underline;text-underline-offset:3px}' +
    '.eqp,.eqp-ya{margin-bottom:14px}.eqp{border:1px solid rgba(120,140,155,.45);border-radius:14px;padding:12px}.eqp input[type=search]{width:100%;box-sizing:border-box;margin:0}.eqp-g{display:flex;gap:6px;overflow-x:auto;padding:10px 0 8px;margin:0;scrollbar-width:thin}.eqp-g button{flex:none;font:inherit;font-size:13px;border:1px solid rgba(120,140,155,.45);background:transparent;color:inherit;border-radius:99px;padding:7px 12px;cursor:pointer;min-height:0;width:auto;margin:0}.eqp-g button[aria-pressed="true"]{background:#0B2A3A;border-color:#0B2A3A;color:#fff}' +
    '.eqp-l{max-height:min(58vh,520px);overflow:auto;padding:0 2px 2px}.eqp-l h4{margin:12px 0 6px;font-size:12.5px;letter-spacing:.03em;opacity:.8}.eqp-l>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}.eqp-t{display:grid;gap:5px;justify-items:center;align-content:start;border:1px solid rgba(120,140,155,.35);background:#fff;color:#17344D;border-radius:12px;padding:8px 6px;font:inherit;font-size:12.5px;line-height:1.25;text-align:center;cursor:pointer;min-height:0;width:auto;margin:0}.eqp-t .eq-min{width:84px;height:62px;border:0}.eqp-t:hover,.eqp-t:focus-visible{border-color:#17344D;outline:2px solid #F5B011;outline-offset:1px}.eqp-t.on{border-color:#17344D;box-shadow:inset 0 0 0 2px #17344D}.eqp-no{margin:14px 4px;font-size:14px}@media(min-width:700px){.eqp-g{flex-wrap:wrap}}';
  document.head.appendChild(s);
}
/* op: { sel, otro (deja «Otro, lo escribo»), abierto, frec:[tipos ya usados en la obra], al(tipo | '__otro') } */
function eqPicker(caja, op){
  if(!caja) return; eqPickCss(); var st = { q:'', g:'', ab:op.abierto || !op.sel };
  var pinta = function(foco){
    if(!st.ab){
      var T = eqTipoDe(op.sel);
      caja.innerHTML = '<button type="button" class="eqp-ya" data-eqcam>' + eqFoto(op.sel) + '<span><b>' + esc(op.sel) + '</b><small>' + esc(T ? _eqTr(T.g) : _eqTr('Otro')) + '</small></span><em>' + esc(_eqTr('Cambiar')) + '</em></button>';
      caja.querySelector('[data-eqcam]').onclick = function(){ st.ab = true; pinta(true); }; return;
    }
    var q = _eqN(st.q), n = 0, uso = (op.frec || []).map(function(t){ return (eqTipoDe(t) || {}).n; }).filter(function(t, i, l){ return t && l.indexOf(t) === i; }).slice(0, 8);
    var mosaico = function(t){ n++; return '<button type="button" class="eqp-t' + (op.sel === t ? ' on' : '') + '" data-eqt="' + esc(t) + '">' + eqFoto(t) + '<span>' + esc(t) + '</span></button>'; };
    var va = function(t, g){ return !q || q.split(' ').every(function(w){ return (' ' + _eqN(t + ' ' + _eqTr(t) + ' ' + (EQ_ALIAS[t] || '') + ' ' + g)).indexOf(' ' + w) > -1; }); };
    var L = EQ_TIPOS.filter(function(g){ return q || !st.g || g.g === st.g; }).map(function(g){ var l = g.l.filter(function(t){ return va(t[0], g.g); }); return l.length ? '<h4>' + esc(g.g) + '</h4><div>' + l.map(function(t){ return mosaico(t[0]); }).join('') + '</div>' : ''; }).join('');
    if(!q && !st.g && uso.length) L = '<h4>' + esc(_eqTr('Los que ya usa tu obra')) + '</h4><div>' + uso.map(mosaico).join('') + '</div>' + L;
    if(!n) L = '<p class="eqp-no">' + esc(_eqTr('No está con ese nombre.')) + (op.otro ? ' ' + esc(_eqTr('Escríbelo tú en «Otro».')) : '') + '</p>';
    if(op.otro) L += '<h4>' + esc(_eqTr('¿No está?')) + '</h4><div><button type="button" class="eqp-t" data-eqt="__otro">' + eqFoto('') + '<span>' + esc(_eqTr('Otro (lo escribo)')) + '</span></button></div>';
    var y = caja.querySelector('.eqp-l'), top = y ? y.scrollTop : 0;
    if(!caja.querySelector('.eqp')){
      caja.innerHTML = '<div class="eqp"><input type="search" placeholder="' + esc(_eqTr('Busca: amoladora, extintor, volquete…')) + '" aria-label="' + esc(_eqTr('Buscar equipo')) + '"><div class="eqp-g" role="group" aria-label="' + esc(_eqTr('Grupos')) + '"></div><div class="eqp-l"></div></div>';
      var i = caja.querySelector('input'); i.oninput = function(){ st.q = i.value; pinta(); };
      caja.onclick = function(ev){ var t = ev.target.closest('[data-eqt]'), g = ev.target.closest('[data-eqg]'); if(g){ st.g = g.getAttribute('data-eqg'); st.q = ''; i.value = ''; pinta(); var z = caja.querySelector('.eqp-l'); if(z) z.scrollTop = 0; return; } if(t){ var v = t.getAttribute('data-eqt'); op.sel = v === '__otro' ? '' : v; if(v !== '__otro'){ st.ab = false; caja.onclick = null; pinta(); } op.al(v); } };
      top = 0;
    }
    caja.querySelector('.eqp-g').innerHTML = [['', 'Ver todos']].concat(EQ_TIPOS.map(function(g){ return [g.g, g.g]; })).map(function(g){ return '<button type="button" data-eqg="' + esc(g[0]) + '" aria-pressed="' + (!q && st.g === g[0]) + '">' + esc(_eqTr(g[1])) + '</button>'; }).join('');
    y = caja.querySelector('.eqp-l'); y.innerHTML = L; y.scrollTop = q ? 0 : top; if(foco) try{ caja.querySelector('input').focus(); }catch(_f){}
  };
  pinta();
}
/* >>> EQ-FOTOS-FIN <<< */
var EQ_ETIQ = {
  bandera:{n:'Bandera en el cable', ic:'🔌', d:'Envuelve el cable a un palmo del enchufe y se pega sobre sí misma. Queda plana, con el QR a los dos lados.',
           imp:'Bandera para el cable: envuélvela a un palmo del enchufe y pega una mitad sobre la otra.', w:92, h:26, cols:2, filas:9},
  placa:  {n:'Placa con cintillo', ic:'🏷️', d:'Una tarjeta chica con el círculo para el cintillo o la argolla. En el arnés, nunca en las argollas de conexión.',
           imp:'Placa: pégala sobre una tarjeta de PVC o fórrala, perfora el círculo y sujétala con un cintillo.', w:30, h:52, cols:6, filas:5},
  caja:   {n:'QR en la caja o maletín', ic:'🧰', d:'Un solo QR para la caja, con la lista de lo que tiene. Cada herramienta lleva su código escrito y la cinta del mes.',
           imp:'Caja o maletín: pégala en la tapa, por fuera.', w:60, h:40, cols:3, filas:6},
  sticker:{n:'Sticker directo', ic:'🟨', d:'Solo en una cara plana y grande: extintor, escalera, equipos.',
           imp:'Sticker: en una cara plana y limpia (extintor, escalera, equipo).', w:45, h:52, cols:4, filas:5},
  /* 4/11/2026 · V7.8g · la tarjeta doble cara (revisión de Gemini): el QR de un lado y la revisión antes de usar del otro,
     con los doce meses; se dobla por el medio y se enmica. Se elige «para esta impresión» (op.forma) y, desde V7.9 (con
     su SQL: la regla sst_equipo_qr_etiqueta_check la acepta), también se guarda en el equipo. Tiene un solo tamaño. */
  tarjeta:{n:'Tarjeta doble cara', ic:'🪪', d:'El QR de un lado y la revisión antes de usar del otro, con los doce meses. Se dobla por el medio y se enmica: para el arnés, la línea de vida o la eslinga.',
           imp:'Tarjeta doble cara: córtala, dóblala por la línea del medio (la de las marcas), enmícala, perfora los dos círculos juntos y sujétala con un cintillo. En el arnés, nunca en las argollas de conexión.', w:92, h:64, cols:2, filas:4}
};
/* la forma con que sale: la de «esta impresión» (op.forma) o la guardada en el equipo */
function _eqEt(x, op){ return (op && op.forma && EQ_ETIQ[op.forma]) ? op.forma : ((x && EQ_ETIQ[x.etiqueta]) ? x.etiqueta : 'placa'); }
/* lo que se revisa antes de usarlo, en el reverso de la tarjeta: cuatro cosas que se ven a simple vista.
   4/11/2026 · V7.9a · las de cada familia, de la respuesta de Gemini (arnés y línea de vida, tambor retráctil, eslinga y
   estrobo, escalera, herramientas eléctricas); el grillete y el tecle, y la extensión y la soldadora, con las suyas */
var EQ_TARJ_REVISA = {
  altura:['Cintas y costuras sin cortes, hebras rotas ni quemaduras', 'Argollas y hebillas sin deformación, fisuras ni corrosión',
          'Ganchos con doble seguro que cierra y traba solo', 'Absorbedor cerrado (sin desplegar) y etiqueta legible'],
  retractil:['Carcasa y argolla de arriba sin golpes ni rajaduras', 'Cable o cinta sin hilos rotos, dobleces ni deshilachado',
             'Gancho con su seguro e indicador de caída sin marca roja', 'Al jalarlo fuerte frena en seco y se recoge solo'],
  eslinga:['Etiqueta de capacidad (WLL) presente y legible', 'Sin cortes ni hilo testigo a la vista (ni alambres rotos)',
           'Sin nudos, quemaduras, chispas de soldadura ni químicos', 'Ojales, guardacabos y accesorios sin aplastar ni deformar'],
  izaje:['Carga máxima (WLL) marcada y legible', 'Sin deformaciones, fisuras ni desgaste', 'Pasador o gancho con su seguro', 'Sin óxido ni soldaduras hechizas'],
  escalera:['Largueros y peldaños sin rajaduras, golpes ni amarres hechizos', 'Zapatas antideslizantes completas y firmes',
            'Tijeras o trabas y cuerda (si es extensible) que funcionan', 'Peldaños limpios: sin grasa, aceite, barro ni pintura'],
  electrica:['Cable y enchufe sin cortes, empalmes ni cinta aislante', 'Guarda original puesta y completa (si la trae)',
             'Gatillo que corta al soltarlo, sin trabas', 'Carcasa sana; disco o broca sin fisuras y apto para sus RPM'],
  otro:['Sin golpes ni piezas sueltas', 'Protecciones completas', 'Limpio y en buen estado', 'Escanea: su última revisión']
};
function eqTarjRevisa(x){
  var T=eqTipoDe(x && x.tipo), n=T ? T.n : '', g=T ? T.g : '';
  if(n==='Arnés' || n==='Línea de vida') return EQ_TARJ_REVISA.altura;
  if(n==='Tambor retráctil') return EQ_TARJ_REVISA.retractil;
  if(n==='Escalera') return EQ_TARJ_REVISA.escalera;
  if(n==='Eslinga' || n==='Estrobo') return EQ_TARJ_REVISA.eslinga;
  if(g==='Izaje') return EQ_TARJ_REVISA.izaje;
  if(g==='Herramientas eléctricas' && n!=='Extensión eléctrica' && n!=='Soldadora') return EQ_TARJ_REVISA.electrica;
  return EQ_TARJ_REVISA.otro;
}
var EQ_ORDEN_ETIQ = ['bandera', 'placa', 'caja', 'sticker', 'tarjeta'];   /* 4/11/2026 · V7.9 · con «tarjeta» (su SQL ya corrió) */

/* ══ CÓMO SE USA CADA EQUIPO (14/10/2026, lote 11) ═══════════════════
   Marcelo, con la foto del porta extintor: «se puede colocar tipo un QR y que se escanee para hacerle
   inspección al extintor y también, quizás, saber cómo se usa… replicar para las demás».
   sst_equipo_qr.uso (sql/2026-11-16-equipo-uso.sql): {p:[los pasos de la obra], a:el agente del extintor,
   kg:su capacidad, r:'AAAA-MM' el mes en que vence su recarga}. Sin pasos propios, el extintor y el lavaojos
   traen los de siempre. Lo mismo dice la página del QR (/h/), que lo ve cualquiera, y el cartel del equipo
   (cartelEquipo, en carteles-qr.js). Sin citar normas: cómo se usa y para qué fuegos sirve. */
var EQ_PASOS = {
  'Extintor':[['Hala el seguro', 'Rompe el precinto y saca el pasador.'], ['Apunta a la base del fuego', 'La boquilla, a la base de las llamas, no a las llamas.'],
              ['Aprieta la manija', 'Con firmeza y de forma pareja.'], ['Barre de lado a lado', 'Hasta que se apague.']],
  'Lavaojos':[['Lleva a la persona al lavaojos', 'Sin frotarle los ojos.'], ['Abre el agua', 'Empuja la paleta o la palanca.'],
              ['Ojos abiertos bajo el agua', 'Sostén los párpados abiertos y enjuaga por lo menos 15 minutos.'], ['Busca atención médica', 'Avisa a tu supervisor y lleva la hoja MSDS del producto.']],
  /* 3/11/2026 · V7.3 · Gemini y Copilot: los de siempre de más equipos (cuatro pasos cada uno, sin citar normas). La
     camilla, solo con la brigada; el andamio, con la tarjeta como lo dice el curso de andamios de la app */
  'Botiquín':[['Ponte guantes', 'Antes de tocar una herida o la sangre de otra persona.'], ['Limpia y cubre', 'Lava la herida con agua limpia y tápala con una gasa.'],
              ['Avisa lo que usaste', 'Para que lo repongan: el botiquín siempre completo.'], ['Déjalo en su sitio', 'Cerrado, a la vista y sin nada que lo tape.']],
  'Camilla':[['La usa la brigada', 'O quien está capacitado, y nunca una persona sola.'], ['Cabeza y cuello alineados', 'Uno sostiene la cabeza; los demás mueven al herido en bloque, sin doblarlo.'],
             ['Ajusta las correas', 'Todas, antes de levantarla.'], ['Levanten a la vez', 'A la voz de uno, con las piernas y la espalda recta; caminen despacio.']],
  'Arnés':[['Revísalo antes de ponértelo', 'Sin cortes, quemaduras, costuras rotas ni hebillas dañadas.'], ['Ajústalo bien', 'Piernas, pecho y hombros: que entre la mano plana, no el puño.'],
           ['Engánchate de la argolla de la espalda', 'A un punto de anclaje firme o a la línea de vida, de preferencia por encima de tu cabeza.'],
           ['Si detuvo una caída, no se usa más', 'Sepáralo y avísale a tu supervisor.']],
  'Línea de vida':[['Revísala antes de engancharte', 'El cable o la cuerda sin cortes ni hilos rotos, y sus anclajes firmes.'], ['Engánchate bien', 'Con la línea de anclaje de tu arnés y el mosquetón cerrado, con su seguro.'],
                   ['Solo para personas', 'No cuelgues cargas ni herramientas de ella.'], ['Si detuvo una caída, no se usa más', 'Avísale a tu supervisor para que la revisen.']],
  'Escalera':[['Revísala antes de subir', 'Peldaños completos y firmes, sin rajaduras, barro ni grasa.'], ['Apóyala bien', 'En piso firme; por cada 4 m de alto, la base a 1 m de la pared. Si es de tijera, ábrela del todo.'],
              ['Que pase 1 m arriba', 'Si subes a otro nivel, y amárrala arriba.'], ['Tres puntos de apoyo', 'Sube de frente: dos manos y un pie, o dos pies y una mano. Las herramientas, en un portaherramientas.']],
  'Andamio':[['Mira su base', 'Sobre piso firme y nivelado; si tiene ruedas, trabadas.'], ['Plataforma y barandas completas', 'Sin tablones sueltos ni huecos, con baranda y rodapié.'],
             ['Sube por dentro, por su escalera', 'Nunca trepando por los travesaños ni por fuera.'], ['No le quites nada', 'Ni barandas ni tablones: si algo falta o se movió, baja y avisa.']],
  'Tablero eléctrico':[['Tapa cerrada', 'Y el tablero seco, señalizado y sin cosas encima ni delante.'], ['Enchufa con el equipo apagado', 'Con las manos secas, en un tomacorriente en buen estado.'],
                       ['Si salta un interruptor, avisa', 'No lo subas a la fuerza ni lo puentees: puede haber una falla.'], ['Si huele a quemado o ves chispas, aléjate', 'Y avisa al electricista para que corte la energía.']],
  'Luz de emergencia':[['Siempre enchufada', 'Así su batería está cargada para cuando se corte la luz.'], ['Pruébala con su botón', 'Si tiene botón de prueba, al apretarlo debe encender. Si no prende, avisa.'],
                       ['Que nada la tape', 'Tiene que alumbrar la salida y el camino de evacuación.'], ['Si se corta la luz, sal con calma', 'Por el camino que alumbra, hasta la salida y el punto de reunión.']],
  'Alarma de emergencia':[['Da la alarma', 'Acciona el pulsador o la sirena y avisa en voz alta qué pasa.'], ['Avisa a la brigada', 'Di qué pasó y dónde.'],
                          ['Ve al punto de reunión', 'Por la ruta señalizada, sin correr y sin volver por tus cosas.'], ['Espera ahí', 'Hasta que la brigada diga que se puede volver.']]
};
var EQ_USO_ANTES = { 'Extintor':'Úsalo solo si el fuego es pequeño y tienes la salida a tu espalda. Primero da la alarma y avisa a tu supervisor.',
  'Botiquín':'Si es grave (mucha sangre, un golpe en la cabeza o alguien que no responde), primero llama a la brigada.',
  'Camilla':'Si se cayó de altura o se golpeó la espalda, el cuello o la cabeza, no lo muevas, salvo que corra peligro: llama a la brigada.',
  'Escalera':'Una persona a la vez. Si es de metal, no la uses cerca de cables con corriente.',
  'Andamio':'Sube solo con su tarjeta verde vigente, firmada y con fecha. Con tarjeta roja o sin tarjeta, no subas; con la amarilla, solo como dice la tarjeta.',
  'Tablero eléctrico':'Solo lo abre o lo arregla un electricista autorizado.',
  'Alarma de emergencia':'Actívala solo en una emergencia de verdad o en un simulacro avisado.' };
var EQ_USO_LUEGO = { 'Extintor':'Si el fuego no se apaga en unos segundos o crece, aléjate y llama a los bomberos. Si lo usaste, aunque sea un poco, avisa: hay que recargarlo.',
  'Camilla':'Después, límpiala y déjala en su lugar con todas sus correas.',
  'Arnés':'Guárdalo colgado, limpio y seco, lejos del sol y de los químicos.' };
var EQ_AGENTES = [
  {k:'pqs-abc', n:'Polvo químico seco ABC', c:'ABC'}, {k:'pqs-bc', n:'Polvo químico seco BC', c:'BC'},
  {k:'co2', n:'Dióxido de carbono (CO₂)', c:'BC', no:'En un lugar cerrado y chico, sal apenas lo uses: desplaza el aire.'},
  {k:'agua', n:'Agua a presión', c:'A', no:'No lo uses en equipos eléctricos con corriente ni en gasolina, aceite o thinner.'},
  {k:'espuma', n:'Espuma (AFFF)', c:'AB', no:'No lo uses en equipos eléctricos con corriente.'},
  {k:'k', n:'Acetato de potasio', c:'K'}, {k:'d', n:'Polvo para metales', c:'D'}
];
var EQ_CLASES_FUEGO = { A:'Sólidos: madera, papel, tela, plástico', B:'Líquidos y gases inflamables: gasolina, petróleo, pintura, thinner, gas',
                        C:'Equipos eléctricos con corriente', D:'Metales que arden', K:'Aceites y grasas de cocina' };
/* la señal de la NTP que lleva su cartel (los de emergencia) y el color de su franja */
var EQ_SENAL = { 'Extintor':['extintor', '#C8102E'], 'Lavaojos':['lavaojos-de-emergencia', '#1B7F3B'], 'Camilla':['camilla', '#1B7F3B'], 'Botiquín':['primeros-auxilios', '#1B7F3B'] };
function eqAgente(k){ for(var i=0;i<EQ_AGENTES.length;i++) if(EQ_AGENTES[i].k===k) return EQ_AGENTES[i]; return null; }
/* cómo se usa un equipo: sus pasos ([título, detalle]: los de la obra o los de siempre) y, del extintor, de qué es y su recarga */
function eqUsoDe(x){
  var U=(x && x.uso && typeof x.uso==='object' && !Array.isArray(x.uso)) ? x.uso : {}, tp=String((x && x.tipo) || '');
  var propios=Array.isArray(U.p) ? U.p.map(function(s){ return String(s||'').replace(/\s+/g, ' ').trim(); }).filter(function(s){ return s.length>=2; }).slice(0, 10) : [];
  var base=EQ_PASOS[tp] || null;
  return { propios:propios.length>0, pasos:propios.length ? propios.map(function(s){ return [s, '']; }) : (base ? base.map(function(p){ return p.slice(); }) : []),
           antes:EQ_USO_ANTES[tp] || '', luego:EQ_USO_LUEGO[tp] || '', ext:(tp==='Extintor'), agente:eqAgente(U.a),
           kg:/^[0-9]{1,3}([.,][0-9]{1,2})?$/.test(String(U.kg||'')) ? String(U.kg).replace('.', ',') : '', r:/^20\d{2}-(0[1-9]|1[0-2])$/.test(String(U.r||'')) ? String(U.r) : '',
           /* 5/11/2026 · V7.10 · del extintor: m, el mes de su último mantenimiento anual; h, el de su próxima prueba hidrostática */
           m:/^20\d{2}-(0[1-9]|1[0-2])$/.test(String(U.m||'')) ? String(U.m) : '', h:/^20\d{2}-(0[1-9]|1[0-2])$/.test(String(U.h||'')) ? String(U.h) : '' };
}
/* el dibujo de su señal (el cuerpo SVG, en su caja de 0 a 100): en la app, del catálogo de la NTP (NTP_SENALES);
   en el portal, EQ_SENAL_SVG, que armar.py pone en portal/equipos.js con solo estas cuatro */
function eqSenalSvg(tipo){
  var S=EQ_SENAL[tipo]; if(!S) return '';
  try{ if(typeof EQ_SENAL_SVG==='object' && EQ_SENAL_SVG && EQ_SENAL_SVG[S[0]]) return EQ_SENAL_SVG[S[0]]; }catch(_a){}
  try{ if(typeof NTP_SENALES!=='undefined') for(var i=0;i<NTP_SENALES.length;i++) if(NTP_SENALES[i].k===S[0]) return NTP_SENALES[i].s; }catch(_b){}
  return '';
}
/* lo que lleva el cartel de un equipo (cartelEquipo, carteles-qr.js), igual en la app y en el portal.
   op: { tx (traducir), obra, empresa, logo, mes ('AAAA-MM', el de hoy) } */
function eqCartelDatosDe(x, op){
  op=op||{};
  var tr=op.tx || function(z){ return z; }, u=eqUsoDe(x), S=EQ_SENAL[x.tipo] || null, A=u.agente;
  var det=u.ext ? [A ? tr(A.n) : '', u.kg ? u.kg+' kg' : ''].filter(Boolean).join(' · ') : String(x.detalle || '');
  /* 25/11/2026 · sin pasos de uso, el cartel no queda vacío: sus peligros, su EPP (señales de la NTP) y cuatro reglas (ceqSenCartel, de las cartillas) */
  var SN=(!u.pasos.length && !u.ext && typeof ceqSenCartel==='function') ? ceqSenCartel(x) : null;
  var sen=SN ? { peligros:SN.peligros.map(function(p){ return [p[0], tr(p[1])]; }), epp:SN.epp.map(function(p){ return [p[0], tr(p[1])]; }),
                 reglas:SN.reglas.map(function(p){ return [tr(p[0]), tr(p[1])]; }), svg:SN.svg } : null;
  return { codigo:x.codigo, tipo:tr(x.tipo), detalle:det, enlace:eqEnlace(x), color:S ? S[1] : '#0B2A3A', picto:eqSenalSvg(x.tipo) || (SN && SN.svg[SN.ic]) || '', sen:sen,
           pasos:u.pasos.map(function(p){ return u.propios ? p : [tr(p[0]), tr(p[1])]; }), propios:u.propios,
           antes:u.antes ? tr(u.antes) : '', luego:u.luego ? tr(u.luego) : '',
           clases:A ? A.c.split('').map(function(c){ return [c, tr(EQ_CLASES_FUEGO[c])]; }) : [], nousar:(A && A.no) ? tr(A.no) : '',
           recarga:eqRecargaTxt(u.r), vencida:eqRecargaVencida(u.r, op.mes || ''), obra:op.obra || '', empresa:op.empresa || '', logo:op.logo || null, tx:tr,
           fechas:u.ext ? eqFechasExt(u, op.mes || '', tr) : [] };
}
/* «03/2027», y si ya venció (contra el mes de hoy, «2027-04») */
function eqRecargaTxt(r){ return r ? r.slice(5, 7)+'/'+r.slice(0, 4) : ''; }
function eqRecargaVencida(r, mes){ return !!(r && mes && r < mes); }
/* 5/11/2026 · V7.10 · Marcelo: «en la cartilla A4 del Extintor, muestra claramente las 3 fechas clave». [qué, «MM/AAAA»,
   ¿vencida?] de su mantenimiento anual (vale 12 meses desde el mes en que se hizo), su recarga y su próxima prueba
   hidrostática. Sin ninguna anotada, nada: el cartel queda como antes. */
function eqFechasExt(u, mes, tr){
  tr=tr || function(z){ return z; };
  if(!u || !(u.m || u.r || u.h)) return [];
  var mv=u.m ? (+u.m.slice(0, 4)+1)+'-'+u.m.slice(5, 7) : '';
  return [[tr('Mantenimiento anual'), eqRecargaTxt(u.m) || '—', eqRecargaVencida(mv, mes)],
          [tr('Vence su recarga'), eqRecargaTxt(u.r) || '—', eqRecargaVencida(u.r, mes)],
          [tr('Prueba hidrostática'), eqRecargaTxt(u.h) || '—', eqRecargaVencida(u.h, mes)]];
}
/* 3/11/2026 · V7.3 · Gemini y Copilot: «⚠️ Recarga vencida» o «⚠️ Próxima a vencer» (15 días). r ('AAAA-MM') vale hasta el
   último día de ese mes (como eqRecargaVencida). Devuelve null (sin anotar) o {k:'vencida'|'pronto'|'ok', hasta:'AAAA-MM-DD', dias} */
function eqRecargaEstado(r, hoy){
  r=String(r||''); var H=_eqFd(hoy);
  if(!/^20\d{2}-(0[1-9]|1[0-2])$/.test(r) || !H) return null;
  var fin=new Date(+r.slice(0, 4), +r.slice(5, 7), 0), dias=Math.round((fin-H)/864e5);
  return { k:dias<0 ? 'vencida' : (dias<=15 ? 'pronto' : 'ok'), hasta:_eqFiso(fin), dias:dias };
}
/* lo que se guarda: null si no hay nada; si no, solo lo que tiene. Devuelve {uso} o {error} */
function eqUsoLimpio(f){
  f=f||{};
  var lineas=String(f.p||'').split(/\n/).map(function(s){ return s.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  if(lineas.length>10) return {error:'Hasta 10 pasos: junta o quita alguno.'};
  if(lineas.some(function(s){ return s.length>200; })) return {error:'Cada paso, de hasta 200 letras.'};
  if(lineas.some(function(s){ return s.length<2; })) return {error:'Cada paso, de al menos dos letras.'};
  var kg=String(f.kg||'').trim().replace(/\s*kg$/i, ''), r=String(f.r||'').trim(), a=String(f.a||'').trim(), u={};
  if(kg && !/^[0-9]{1,3}([.,][0-9]{1,2})?$/.test(kg)) return {error:'La capacidad, en kilos: 6, 4,5…'};
  if(r && !/^20\d{2}-(0[1-9]|1[0-2])$/.test(r)) return {error:'El mes de la recarga no se ve bien: por ejemplo, 2027-03.'};
  /* 5/11/2026 · V7.10 · el extintor: el mes de su último mantenimiento anual y el de su próxima prueba hidrostática */
  var mt=String(f.m||'').trim(), ph=String(f.h||'').trim();
  if(mt && !/^20\d{2}-(0[1-9]|1[0-2])$/.test(mt)) return {error:'El mes del mantenimiento no se ve bien: por ejemplo, 2026-11.'};
  if(ph && !/^20\d{2}-(0[1-9]|1[0-2])$/.test(ph)) return {error:'El mes de la prueba hidrostática no se ve bien: por ejemplo, 2029-05.'};
  if(a && !eqAgente(a)) a='';
  if(lineas.length) u.p=lineas;
  if(a) u.a=a;
  if(kg) u.kg=kg;
  if(r) u.r=r;
  if(mt) u.m=mt;
  if(ph) u.h=ph;
  return {uso:Object.keys(u).length ? u : null};
}
/* 7/11/2026 · Marcelo: «coloco el último mantenimiento anual y la próxima prueba hidrostática, guardo, pero no se guarda».
   La regla del servidor del 14/10 (sst_equipo_qr_uso_ok) no aceptaba m ni h: sql/2026-11-07-uso-fechas.sql las acepta.
   Mientras no esté, el equipo se guarda con todo lo demás de «Cómo se usa» (pasos, agente, kilos, recarga), sin las dos
   fechas. Devuelve el mismo «uso» sin m ni h (null si no queda nada). */
function eqUsoSinFechas(u){
  if(!u || typeof u!=='object' || Array.isArray(u)) return null;
  var c={}; Object.keys(u).forEach(function(k){ if(k!=='m' && k!=='h') c[k]=u[k]; });
  return Object.keys(c).length ? c : null;
}
/* ¿qué tuvo la culpa de un 400 al guardar un equipo? Según lo que contesta el servidor: 'uso' (su regla o su columna),
   'frecuencias', 'ubicacion', 'checklist', 'extra' (marca, modelo, serie o diseño)… o '' si no se sabe. Antes se iba
   quitando de lo más nuevo a lo más viejo, aunque la culpa no fuera de eso (y se perdían la ubicación y las inspecciones
   que le tocan por culpa de «uso»). Con '' se sigue haciendo así. */
function eqCulpa400(t){
  t=String(t||'');
  if(/sst_equipo_qr_uso_ok|'uso' column/.test(t)) return 'uso';
  if(/sst_equipo_qr_frec_ok|'frecuencias' column/.test(t)) return 'frecuencias';
  var m=/'([a-z_]+)' column/.exec(t);
  if(m) return (m[1]==='marca' || m[1]==='modelo' || m[1]==='serie' || m[1]==='diseno') ? 'extra' : m[1];
  return '';
}
/* ¿se quita «k» por este 400? Sí si la culpa es suya o si no se sabe de quién es (como antes) */
function eqCulpaEs(t, k){ var c=eqCulpa400(t); return !c || c===k; }

function eqMesNombre(iso){ var M=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','setiembre','octubre','noviembre','diciembre'];
  var p=String(iso||'').split('-'); return M[(parseInt(p[1],10)||1)-1]||''; }
/* «cinta roja» para un color guardado (o «cinta <lo que sea>» si es otro) */
function eqCinta(k){ var c=eqColor(k); return c ? c.c : (k ? 'cinta '+String(k).toLowerCase() : ''); }
function eqColor(k){ for(var i=0;i<EQ_COLORES.length;i++) if(EQ_COLORES[i].k===String(k||'').toLowerCase()) return EQ_COLORES[i]; return null; }
function eqFecha(f){ var p=String(f||'').split('-'); return p.length===3 ? p[2]+'/'+p[1]+'/'+p[0] : ''; }
function eqEnlace(x){ return BASE_EQ + '?t=' + encodeURIComponent(x.token); }
function eqTipoDe(nombre){
  var n=_eqN(nombre); if(!n) return null;
  for(var g=0; g<EQ_TIPOS.length; g++) for(var i=0; i<EQ_TIPOS[g].l.length; i++){
    var t=EQ_TIPOS[g].l[i];
    if(_eqN(t[0])===n) return {n:t[0], p:t[1], f:(t[2]!==undefined ? t[2] : EQ_TIPOS[g].f), e:(t[3] || EQ_TIPOS[g].e), g:EQ_TIPOS[g].g};
  }
  return null;
}
function eqQR(x){ var qr=qrcode(0,'M'); qr.addData(eqEnlace(x)); qr.make(); return qr; }

/* ══════════════════════════════════════════════════════════════════
   LAS ETIQUETAS: UN SOLO DIBUJO PARA LA PANTALLA Y PARA EL PAPEL (05/10/2026)
   Marcelo: «que sus etiquetas que elija salgan como previsualizadas, cantidad
   en una hoja A4, sus diferentes diseños de cada etiqueta, su previsualización».
   Antes la etiqueta se dibujaba dos veces —una con jsPDF para imprimir y otra
   con cajitas de la pantalla para «verla»— y la vista previa era un parecido.
   Ahora cada etiqueta se describe UNA vez, en milímetros (eqDibujo: rectángulos,
   textos, el QR), y de ahí salen las dos cosas: el SVG que se ve (eqSVG, y la
   hoja A4 entera con eqHojasSVG) y el PDF que se imprime (eqArmarPDF). Lo que
   se ve es lo que sale.
   · Cuatro FORMAS (EQ_ETIQ), las de siempre: bandera, placa, caja y sticker.
   · Tres DISEÑOS de cada una (EQ_DISENOS): clásica; con datos (marca, modelo y
     N.° de serie); con franja («ESCANÉAME ANTES DE USAR»).
   · Dos TAMAÑOS: normal y grande (el grande, para lo que se mira de lejos: una
     grúa, un tablero, un andamio). Con el tamaño cambia cuántas entran en la A4.
   Se guarda en el equipo como texto: «», «datos», «franja», y «:g» si es grande.
   ══════════════════════════════════════════════════════════════════ */
var EQ_DISENOS = [
  {k:'',       n:'Clásica',    d:'El QR, el código y qué es.'},
  {k:'datos',  n:'Con datos',  d:'Además, su marca, su modelo y su N.° de serie.'},
  {k:'franja', n:'Con franja', d:'Con una franja que dice «Escanéame antes de usar».'}
];
/* cuánto crece cada forma en «grande» */
var EQ_GRANDE = { bandera:1.25, placa:1.4, caja:1.5, sticker:2 };
function eqDisenoDe(k){ for(var i=0;i<EQ_DISENOS.length;i++) if(EQ_DISENOS[i].k===String(k||'')) return EQ_DISENOS[i]; return EQ_DISENOS[0]; }
/* el diseño y el tamaño de un equipo; op.dis / op.tam mandan si vienen («para esta impresión») */
function eqDis(x, op){
  var p=String((x && x.diseno) || '').split(':'), d=p[0] || '', g=(p[1]==='g');
  if(op && typeof op.dis==='string' && op.dis!=='*') d=op.dis;
  if(op && (op.tam==='n' || op.tam==='g')) g=(op.tam==='g');
  return { d:eqDisenoDe(d).k, g:g };
}
function eqDisTxt(d, g){ var t=eqDisenoDe(d).k + (g ? ':g' : ''); return t || null; }
/* marca + modelo + serie, en una frase (es lo que siempre se llamó «detalle») */
function eqDetalleDe(marca, modelo, serie){
  var a=[String(marca||'').trim(), String(modelo||'').trim()].filter(Boolean).join(' '), s=String(serie||'').trim();
  return [a, s ? 'Serie '+s : ''].filter(Boolean).join(' · ').slice(0, 200);
}
/* lo que mide una etiqueta y cómo se reparte en la hoja A4 (área útil 190 × 277 mm) */
function eqMedida(et, grande){
  var X=EQ_ETIQ[et] || EQ_ETIQ.placa, s=grande ? (EQ_GRANDE[et] || 1) : 1, w=X.w*s, h=X.h*s;
  var cols=Math.max(1, Math.floor(192/(w+2))), filas=Math.max(1, Math.floor(279/(h+2)));
  var gx=cols>1 ? Math.min(10, (190-cols*w)/(cols-1)) : 0, gy=filas>1 ? Math.min(4, (277-filas*h)/(filas-1)) : 0;
  return { w:w, h:h, s:s, cols:cols, filas:filas, porHoja:cols*filas, gx:gx, gy:gy, x0:(210-(cols*w+(cols-1)*gx))/2, y0:10 };
}
/* el ancho de un texto en mm, con la letra del PDF (helvetica): con jsPDF si ya está, o con el lienzo */
var _EQ_MED=null;
function eqAncho(t, tam, negrita){
  t=String(t||''); if(!t) return 0;
  try{
    if(typeof jspdf!=='undefined' && jspdf.jsPDF){
      if(!_EQ_MED || !_EQ_MED.doc) _EQ_MED={ doc:new jspdf.jsPDF({unit:'mm', format:'a4'}) };
      _EQ_MED.doc.setFont('helvetica', negrita ? 'bold' : 'normal'); _EQ_MED.doc.setFontSize(tam);
      return _EQ_MED.doc.getTextWidth(t);
    }
  }catch(_j){}
  try{
    if(!_EQ_MED || !_EQ_MED.cx) _EQ_MED={ cx:document.createElement('canvas').getContext('2d') };
    _EQ_MED.cx.font=(negrita ? 'bold ' : '')+'100px Helvetica, Arial, sans-serif';
    return _EQ_MED.cx.measureText(t).width/100*tam*0.352778;
  }catch(_c){}
  return t.length*tam*0.352778*(negrita ? 0.58 : 0.52);
}
function _eqCorta(t, tam, negrita, max){
  t=String(t||'');
  if(!max || eqAncho(t, tam, negrita)<=max) return t;
  while(t.length>1 && eqAncho(t+'…', tam, negrita)>max) t=t.slice(0, -1);
  return t.replace(/\s+$/, '')+'…';
}
function _eqParte(t, tam, negrita, max, lineas){
  var pal=String(t||'').split(/\s+/).filter(Boolean), out=[], cur='';
  pal.forEach(function(w){
    var p=cur ? cur+' '+w : w;
    if(cur && eqAncho(p, tam, negrita)>max){ out.push(cur); cur=w; } else cur=p;
  });
  if(cur) out.push(cur);
  if(out.length>lineas){ out=out.slice(0, lineas); out[lineas-1]=_eqCorta(out[lineas-1]+' …', tam, negrita, max); }
  return out.map(function(l){ return _eqCorta(l, tam, negrita, max); });
}
/* LA ETIQUETA, DESCRITA: { et, w, h (mm), ops:[…] }
   op: r rectángulo {x,y,w,h, f relleno, s trazo, sw, raya:[a,b], rr radio} · c círculo {x,y,r, s, sw} ·
       l línea {x,y,x2,y2, s, sw, raya} · t texto {x,y, tx, tam (pt), b, c color, al l|c} · q el QR {x,y,w} */
function eqDibujo(x, op){
  op=op||{};
  var tx=op.tx || function(z){ return z; };
  var D=eqDis(x, op), et=_eqEt(x, op), M=eqMedida(et, D.g), s=M.s, o=[];
  var AZ='#0B2A3A', GR='#6B7C88', CL='#8FA9B8', AM='#F5B700';
  function R(x0, y0, w, h, p){ p=p||{}; o.push({t:'r', x:x0*s, y:y0*s, w:w*s, h:h*s, f:p.f||null, s:p.s||null, sw:(p.sw||0)*Math.sqrt(s), raya:p.raya||null}); }
  function C(x0, y0, r){ o.push({t:'c', x:x0*s, y:y0*s, r:r*s, s:'#5A646A', sw:0.25*Math.sqrt(s)}); }
  function L(x1, y1, x2, y2){ o.push({t:'l', x:x1*s, y:y1*s, x2:x2*s, y2:y2*s, s:'#96A0A6', sw:0.2, raya:[0.8, 0.8]}); }
  function Q(x0, y0, w){ o.push({t:'q', x:x0*s, y:y0*s, w:w*s}); }
  /* p: {b negrita, c color, al l|c, max ancho en mm (sin escalar)} */
  function T(str, x0, y0, tam, p){
    p=p||{}; str=String(str||''); if(!str) return;
    var ta=tam*s, t2=_eqCorta(str, ta, !!p.b, p.max ? p.max*s : 0);
    o.push({t:'t', x:x0*s, y:y0*s, tx:t2, tam:ta, b:!!p.b, c:p.c||AZ, al:p.al||'c'});
  }
  function TT(str, x0, y0, tam, p, lineas, salto){
    p=p||{};
    _eqParte(str, tam*s, !!p.b, (p.max||20)*s, lineas).forEach(function(l, i){ T(l, x0, y0+i*salto, tam, {b:p.b, c:p.c, al:p.al}); });
  }
  var cod=String(x.codigo||''), tipo=String(tx(x.tipo||'')||''), obrasst='OBRASST';
  var mm=[String(x.marca||'').trim(), String(x.modelo||'').trim()].filter(Boolean).join(' '), ser=String(x.serie||'').trim() ? tx('Serie')+' '+String(x.serie).trim() : '';
  /* el equipo de antes, que solo tiene «detalle»: va entero donde iría la marca */
  if(!mm && !ser && x.detalle) mm=String(x.detalle).trim();
  var datos=[mm, ser].filter(Boolean);
  var W0=EQ_ETIQ[et].w, H0=EQ_ETIQ[et].h;
  if(et==='bandera'){
    [0, 64].forEach(function(dx){
      if(D.d==='franja'){
        R(dx, 0, 28, 4.6, {f:AZ}); T(tx('ESCANÉAME'), dx+14, 3.3, 5.2, {b:1, c:AM, max:25});
        Q(dx+5.6, 5.5, 16.8); T(cod, dx+14, 24.9, 6.8, {b:1, max:26});
      } else if(D.d==='datos'){
        Q(dx+5.5, 1.6, 17); T(cod, dx+14, 21.5, 7.2, {b:1, max:26}); T(mm || tipo, dx+14, 24.6, 4.8, {c:GR, max:26});
      } else {
        Q(dx+4.5, 2.2, 19); T(cod, dx+14, 24.4, 7.5, {b:1, max:26});
      }
    });
    L(28, 0, 28, H0); L(64, 0, 64, H0);
    if(D.d==='datos' && datos.length){
      T(tx('envuelve el cable aquí'), 46, 8.2, 6.2, {c:GR, max:34}); T(cod+' · '+tipo, 46, 12.4, 6, {b:1, c:GR, max:34});
      datos.forEach(function(l, i){ T(l, 46, 16.6+i*3.4, 5.2, {c:GR, max:34}); });
    } else {
      T(tx('envuelve el cable aquí'), 46, 11.5, 6.5, {c:GR, max:34}); T(cod+' · '+tipo, 46, 16, 6, {b:1, c:GR, max:34});
    }
  } else if(et==='placa'){
    C(15, 5, 2.2);
    if(D.d==='franja'){
      Q(4, 9.4, 22); T(cod, 15, 36.6, 9, {b:1, max:27}); T(tipo, 15, 40.9, 6.2, {max:27});
      R(0, 44.4, 30, 7.6, {f:AZ}); T(tx('ESCANÉAME'), 15, 47.7, 5.2, {b:1, c:AM, max:27}); T(tx('ANTES DE USAR'), 15, 50.4, 4.4, {b:1, c:AM, max:27});
    } else if(D.d==='datos'){
      Q(5, 9.2, 20); T(cod, 15, 33.7, 8.6, {b:1, max:27}); T(tipo, 15, 37.5, 6, {max:27});
      datos.forEach(function(l, i){ T(l, 15, 41.5+i*3, 5.2, {c:GR, max:27}); });
      T(obrasst, 15, 49.7, 4.6, {b:1, c:CL});
    } else {
      Q(4, 10, 22); T(cod, 15, 38, 9, {b:1, max:27}); T(tipo, 15, 43, 6.5, {max:27}); T(obrasst, 15, 49, 5, {b:1, c:CL});
    }
  } else if(et==='tarjeta'){
    /* 4/11/2026 · V7.8g · dos caras de 46 × 64 lado a lado: se dobla por x = 46 y el círculo de las dos (arriba, al centro
       de cada cara) queda en el mismo sitio; el reverso queda derecho al voltearla */
    C(23, 5, 2.2); C(69, 5, 2.2);
    if(D.d==='franja'){
      R(0, 9, 46, 6.2, {f:AZ}); T(tx('ESCANÉAME ANTES DE USAR'), 23, 13.2, 5.2, {b:1, c:AM, max:43});
      Q(9, 17, 28); T(cod, 23, 50.6, 10, {b:1, max:42}); T(tipo, 23, 55.2, 7, {max:42});
    } else if(D.d==='datos'){
      Q(9.5, 9.5, 27); T(cod, 23, 41.8, 9.5, {b:1, max:42}); T(tipo, 23, 46.2, 6.5, {max:42});
      datos.forEach(function(l, i){ T(l, 23, 50.4+i*3.2, 5.4, {c:GR, max:42}); });
    } else {
      Q(8, 9.5, 30); T(cod, 23, 45.6, 10, {b:1, max:42}); T(tipo, 23, 50.3, 7, {max:42}); T(tx('ESCANÉAME ANTES DE USAR'), 23, 55, 5.2, {b:1, c:GR, max:42});
    }
    T(obrasst, 23, 61.4, 4.6, {b:1, c:CL});
    T(tx('REVÍSALO ANTES DE USARLO'), 69, 11.8, 6.2, {b:1, max:42});
    /* V7.9a · cada punto en hasta dos renglones */
    eqTarjRevisa(x).forEach(function(l, i){ var y=15.6+i*5.2; R(49.4, y-1.95, 2.3, 2.3, {s:AZ, sw:0.25}); TT(tx(l), 52.6, y, 5, {al:'l', max:37}, 2, 2.15); });
    T(tx('SI ALGO FALLA, NO LO USES'), 69, 37, 5.6, {b:1, c:'#C6323A', max:42}); T(tx('Sepáralo y avisa a tu supervisor'), 69, 39.9, 4.8, {c:GR, max:42});
    T(tx('Revisión del mes: márcala o pon la cinta'), 69, 43.6, 4.4, {c:GR, max:42});
    var meses=String(tx('EFMAMJJASOND')||'EFMAMJJASOND');
    for(var k=0;k<12;k++){ var bx=50.4+(k%6)*6.2, by=45+Math.floor(k/6)*6.4; R(bx, by, 6.2, 6.4, {s:GR, sw:0.2}); T(meses.charAt(k), bx+1.1, by+2.1, 4.2, {al:'l', c:GR}); }
    T(cod, 69, 61.6, 5.2, {b:1, max:42});
    L(46, 0, 46, H0); R(45.8, 0, 0.4, 2.8, {f:'#5A646A'}); R(45.8, H0-2.8, 0.4, 2.8, {f:'#5A646A'});
  } else if(et==='caja'){
    if(D.d==='franja'){
      R(0, 0, 60, 6.6, {f:AZ}); T(tx('ESCANÉAME: AQUÍ ESTÁ LO QUE TIENE'), 30, 4.3, 5.2, {b:1, c:AM, max:56});
      Q(3, 9, 28); T(cod, 34.5, 16.5, 10, {b:1, al:'l', max:23.5}); TT(tipo, 34.5, 21.5, 7, {al:'l', max:23.5}, 3, 2.84);
      T(obrasst, 34.5, 37, 5, {b:1, c:CL, al:'l'});
    } else if(D.d==='datos'){
      Q(3, 5, 30); T(cod, 36, 10.5, 10, {b:1, al:'l', max:22}); TT(tipo, 36, 15, 7, {al:'l', max:22}, 2, 2.84);
      datos.forEach(function(l, i){ T(l, 36, 22.8+i*3, 5.4, {c:GR, al:'l', max:22}); });
      TT(tx('Escanea para ver lo que tiene'), 36, 31, 5.5, {c:GR, al:'l', max:22}, 2, 2.23);
      T(obrasst, 36, 37.4, 5, {b:1, c:CL, al:'l'});
    } else {
      Q(3, 5, 30); T(cod, 36, 12, 10, {b:1, al:'l', max:22}); TT(tipo, 36, 17, 7, {al:'l', max:22}, 3, 2.84);
      TT(tx('Escanea para ver lo que tiene'), 36, 30, 5.5, {c:GR, al:'l', max:22}, 2, 2.23);
      T(obrasst, 36, 37, 5, {b:1, c:CL, al:'l'});
    }
  } else {
    if(D.d==='franja'){
      R(0, 0, 45, 7.2, {f:AZ}); T(tx('ESCANÉAME ANTES DE USAR'), 22.5, 4.7, 5.4, {b:1, c:AM, max:41});
      Q(7.5, 9.2, 30); T(cod, 22.5, 44.4, 10, {b:1, max:41}); T(tipo, 22.5, 48.6, 6.6, {max:41});
    } else if(D.d==='datos'){
      Q(9.5, 3, 26); T(cod, 22.5, 34.6, 10, {b:1, max:41}); T(tipo, 22.5, 38.8, 6.5, {max:41});
      datos.forEach(function(l, i){ T(l, 22.5, (datos.length===1 ? 43.6 : 42.6)+i*3.2, 5.8, {c:GR, max:41}); });
      T(obrasst, 22.5, 50.6, 4.8, {b:1, c:CL});
    } else {
      Q(6.5, 4, 32); T(cod, 22.5, 42, 10, {b:1, max:41}); T(tipo, 22.5, 47, 7, {max:41}); T(obrasst, 22.5, 50.6, 4.8, {b:1, c:CL});
    }
  }
  /* la línea de corte va al final, encima de la franja */
  o.push({t:'r', x:0, y:0, w:M.w, h:M.h, f:null, s:'#AAB4BA', sw:0.15, raya:[1.2, 1.2]});
  return { et:et, dis:D.d, g:D.g, w:M.w, h:M.h, ops:o };
}

/* ── en la pantalla: el SVG (1 mm = 10 unidades, para que la letra chica no se deforme) ── */
function _eqEsc(t){ return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function _eqQRdato(x, celda){ try{ return eqQR(x).createDataURL(celda||2, 0); }catch(_q){ return ''; } }
function _eqSVGops(D, x, ox, oy){
  var K=10, h='', img=null;
  D.ops.forEach(function(p){
    if(p.t==='r') h+='<rect x="'+((ox+p.x)*K).toFixed(1)+'" y="'+((oy+p.y)*K).toFixed(1)+'" width="'+(p.w*K).toFixed(1)+'" height="'+(p.h*K).toFixed(1)+'" fill="'+(p.f||'none')+'"'+
      (p.s ? ' stroke="'+p.s+'" stroke-width="'+(p.sw*K).toFixed(1)+'"'+(p.raya ? ' stroke-dasharray="'+p.raya[0]*K+' '+p.raya[1]*K+'"' : '') : '')+'/>';
    else if(p.t==='c') h+='<circle cx="'+((ox+p.x)*K).toFixed(1)+'" cy="'+((oy+p.y)*K).toFixed(1)+'" r="'+(p.r*K).toFixed(1)+'" fill="none" stroke="'+p.s+'" stroke-width="'+(p.sw*K).toFixed(1)+'"/>';
    else if(p.t==='l') h+='<line x1="'+((ox+p.x)*K).toFixed(1)+'" y1="'+((oy+p.y)*K).toFixed(1)+'" x2="'+((ox+p.x2)*K).toFixed(1)+'" y2="'+((oy+p.y2)*K).toFixed(1)+'" stroke="'+p.s+'" stroke-width="'+(p.sw*K).toFixed(1)+'" stroke-dasharray="'+p.raya[0]*K+' '+p.raya[1]*K+'"/>';
    else if(p.t==='q'){ if(img===null) img=_eqQRdato(x, 2); if(img) h+='<image href="'+img+'" x="'+((ox+p.x)*K).toFixed(1)+'" y="'+((oy+p.y)*K).toFixed(1)+'" width="'+(p.w*K).toFixed(1)+'" height="'+(p.w*K).toFixed(1)+'" preserveAspectRatio="none" style="image-rendering:pixelated"/>'; }
    else if(p.t==='t'){
      var an=eqAncho(p.tx, p.tam, p.b);
      h+='<text x="'+((ox+p.x)*K).toFixed(1)+'" y="'+((oy+p.y)*K).toFixed(1)+'" font-size="'+(p.tam*0.352778*K).toFixed(2)+'"'+(p.b ? ' font-weight="700"' : '')+' fill="'+p.c+'"'+
         (p.al==='l' ? '' : ' text-anchor="middle"')+(an>0 ? ' textLength="'+(an*K).toFixed(1)+'" lengthAdjust="spacingAndGlyphs"' : '')+'>'+_eqEsc(p.tx)+'</text>';
    }
  });
  return h;
}
/* una etiqueta sola, sobre blanco (op: {tx, dis, tam}) */
function eqSVG(x, op){
  var D=eqDibujo(x, op);
  return '<svg xmlns="http://www.w3.org/2000/svg" class="eq-svg" viewBox="-5 -5 '+(D.w*10+10)+' '+(D.h*10+10)+'" role="img" aria-label="'+_eqEsc((EQ_ETIQ[D.et]||{}).n||'')+'" '+
         ((op && op.px) ? 'width="'+Math.round((D.w+1)*op.px)+'" height="'+Math.round((D.h+1)*op.px)+'" ' : '')+
         'style="font-family:Helvetica,Arial,sans-serif'+((op && op.px) ? ';max-width:100%;height:auto' : '')+'" data-et="'+D.et+'" data-dis="'+D.dis+'" data-g="'+(D.g?1:0)+'" data-w="'+D.w+'" data-h="'+D.h+'">'+
         '<rect x="0" y="0" width="'+D.w*10+'" height="'+D.h*10+'" fill="#fff"/>'+_eqSVGops(D, x, 0, 0)+'</svg>';
}
/* cómo se reparten en hojas: una tanda por forma y tamaño (los diseños de una misma medida comparten hoja).
   Devuelve [{et, g, M, titulo, pie, items:[…]}], una por HOJA. */
function eqHojas(sel, obra, op){
  op=op||{};
  var tx=op.tx || function(z){ return z; }, hojas=[];
  /* 4/11/2026 · V7.8g · con una forma «para esta impresión» (la tarjeta doble cara), todas en esa; la tarjeta no tiene grande */
  ((op.forma && EQ_ETIQ[op.forma]) ? [op.forma] : EQ_ORDEN_ETIQ).forEach(function(k){
    [false, true].forEach(function(g){
      if(k==='tarjeta' && g) return;
      var l=(sel||[]).filter(function(x){ return _eqEt(x, op)===k && (k==='tarjeta' || eqDis(x, op).g===g); }); if(!l.length) return;
      var X=EQ_ETIQ[k], M=eqMedida(k, g);
      for(var i=0;i<l.length;i+=M.porHoja){
        hojas.push({ et:k, g:g, M:M, titulo:tx(X.n)+(g ? ' · '+tx('grande') : '')+(obra ? ' · '+obra : ''),
                     pie:tx(X.imp)+' '+tx(k==='tarjeta' ? 'Imprime al 100 % (tamaño real), en cartulina o en papel grueso.' : 'Imprime al 100 % (tamaño real), en papel adhesivo vinil, y fórrala con cinta transparente.'), items:l.slice(i, i+M.porHoja) });
      }
    });
  });
  return hojas;
}
function _eqSitio(M, j){ var col=j%M.cols, fil=Math.floor(j/M.cols); return { x:M.x0+col*(M.w+M.gx), y:M.y0+fil*(M.h+M.gy) }; }
/* las hojas A4, para verlas antes de imprimir: un SVG por hoja (hasta «max», a partir de la hoja «desde») */
function eqHojasSVG(sel, obra, op){
  op=op||{};
  var H=eqHojas(sel, obra, op), max=op.max || 3, d=Math.max(0, Math.min(parseInt(op.desde, 10) || 0, Math.max(0, H.length-1)));
  return { total:H.length, hojas:H, desde:d, svg:H.slice(d, d+max).map(function(hj){
    var h='<svg xmlns="http://www.w3.org/2000/svg" class="eq-hoja" viewBox="0 0 2100 2970" role="img" aria-label="'+_eqEsc(hj.titulo)+'" style="font-family:Helvetica,Arial,sans-serif" '+
          'data-et="'+hj.et+'" data-g="'+(hj.g?1:0)+'" data-n="'+hj.items.length+'" data-por="'+hj.M.porHoja+'">'+
          '<rect x="0" y="0" width="2100" height="2970" fill="#fff"/>'+
          '<text x="100" y="65" font-size="26.5" font-weight="700" fill="#0B2A3A">'+_eqEsc(_eqCorta(hj.titulo, 7.5, true, 190))+'</text>';
    hj.items.forEach(function(x, j){ var p=_eqSitio(hj.M, j); h+=_eqSVGops(eqDibujo(x, op), x, p.x, p.y); });
    _eqParte(hj.pie, 6.5, false, 190, 2).forEach(function(l, i){ h+='<text x="100" y="'+(2915+i*26)+'" font-size="22.9" fill="#6B7C88">'+_eqEsc(l)+'</text>'; });
    return h+'</svg>';
  }) };
}

/* ── en el papel: el PDF, con el MISMO dibujo ── */
function _eqRGB(h){ h=String(h||'#0B2A3A').replace('#',''); return [parseInt(h.slice(0,2),16)||0, parseInt(h.slice(2,4),16)||0, parseInt(h.slice(4,6),16)||0]; }
function _eqColorTx(doc, h){ var c=_eqRGB(h); doc.setTextColor(c[0], c[1], c[2]); }
function _eqPDFops(doc, D, x, ox, oy){
  var img=null;
  D.ops.forEach(function(p){
    var c;
    if(p.t==='r'){
      if(p.f){ c=_eqRGB(p.f); doc.setFillColor(c[0], c[1], c[2]); doc.rect(ox+p.x, oy+p.y, p.w, p.h, 'F'); }
      if(p.s){
        c=_eqRGB(p.s); doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(p.sw);
        if(p.raya && doc.setLineDashPattern) doc.setLineDashPattern(p.raya, 0);
        doc.rect(ox+p.x, oy+p.y, p.w, p.h);
        if(p.raya && doc.setLineDashPattern) doc.setLineDashPattern([], 0);
      }
    } else if(p.t==='c'){
      c=_eqRGB(p.s); doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(p.sw); doc.circle(ox+p.x, oy+p.y, p.r);
    } else if(p.t==='l'){
      c=_eqRGB(p.s); doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(p.sw);
      if(doc.setLineDashPattern) doc.setLineDashPattern(p.raya, 0);
      doc.line(ox+p.x, oy+p.y, ox+p.x2, oy+p.y2);
      if(doc.setLineDashPattern) doc.setLineDashPattern([], 0);
    } else if(p.t==='q'){
      if(img===null) img=_eqQRdato(x, 8);
      if(img) doc.addImage(img, 'PNG', ox+p.x, oy+p.y, p.w, p.w);
    } else if(p.t==='t'){
      doc.setFont('helvetica', p.b ? 'bold' : 'normal'); doc.setFontSize(p.tam); _eqColorTx(doc, p.c);
      doc.text(p.tx, ox+p.x, oy+p.y, p.al==='l' ? undefined : {align:'center'});
    }
  });
}
/* el PDF: una hoja (o más) por forma y tamaño, a tamaño real, con la línea de corte, el nombre de la
   obra arriba y cómo pegarla abajo. op: {dis, tam} = «para esta impresión» (si no, lo de cada equipo) */
function eqArmarPDF(sel, obra, tx, op){
  op=Object.assign({}, op||{}); if(tx) op.tx=tx;
  var doc=new jspdf.jsPDF({unit:'mm', format:'a4'});
  eqHojas(sel, obra, op).forEach(function(hj, n){
    if(n) doc.addPage();
    doc.setFont('helvetica','bold'); doc.setFontSize(7.5); _eqColorTx(doc, '#0B2A3A');
    doc.text(_eqCorta(hj.titulo, 7.5, true, 190), 10, 6.5);
    doc.setFont('helvetica','normal'); doc.setFontSize(6.5); _eqColorTx(doc, '#6B7C88');
    doc.text(_eqParte(hj.pie, 6.5, false, 190, 2), 10, 291.5);
    hj.items.forEach(function(x, j){ var p=_eqSitio(hj.M, j); _eqPDFops(doc, eqDibujo(x, op), x, p.x, p.y); });
  });
  return doc;
}
function eqNombrePDF(obra){
  var o=String(obra||'obra'); try{ o=o.normalize('NFD').replace(/[\u0300-\u036f]/g,''); }catch(_n){}
  return 'etiquetas-qr-'+(o.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'obra')+'.pdf';
}
/* el siguiente código libre de un tipo: AMO-001, AMO-002… */
function eqSiguienteCodigoDe(lista, prefijo){
  var max=0, re=new RegExp('^'+prefijo+'-(\\d+)$','i');
  (lista||[]).forEach(function(x){ var m=String(x.codigo||'').match(re); if(m) max=Math.max(max, parseInt(m[1],10)||0); });
  return prefijo+'-'+('00'+(max+1)).slice(-3);
}
/* la ficha del QR (10 caracteres al azar) y el id de la fila */
function eqNuevaFicha(){
  var tk=''; for(var i=0;i<10;i++) tk+=(Math.random()*16|0).toString(16);
  try{ if(window.crypto && crypto.getRandomValues){ var a=new Uint8Array(5); crypto.getRandomValues(a); tk=Array.prototype.map.call(a, function(b){ return ('0'+b.toString(16)).slice(-2); }).join(''); } }catch(_r){}
  return tk;
}
function eqNuevoId(){
  var id=''; try{ id=(window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ''; }catch(_c){}
  return id || 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function(){ return (Math.random()*16|0).toString(16); });
}

/* >>> EQ-REG-INI (30/12/2026; el mismo bloque en la app y en portal/equipos.js) <<<
   Marcelo: «cuando registro andamio, tendría que agregar su código de modulación, pero a veces tendré dos andamios con el mismo código… En cambio,
   martillo #1 será martillo #1 para siempre». El CÓDIGO es de cada uno y no se repite; la MODULACIÓN es de cómo se arma y sí se repite.
   Y «en la estación de emergencia me colocas marca y modelo… no compete»: cada tipo pide solo lo suyo.
   mod: el dato que se repite · arma: se arma y se desarma (puede quedar «Desarmado») · datos: 'si' marca, modelo y serie a la vista,
   'mas' guardados en «Más datos», '' no los pide · tiene: lo que lleva adentro */
var EQ_REG = {
  'Andamio':{ mod:'Código de modulación', corto:'Modulación', ph:'M-12, o el que sale en su plano', arma:1,
    ay:'Se puede repetir: si armas cinco iguales, los cinco llevan la misma modulación. Lo que no se repite es su código, el de arriba.' },
  'Línea de vida':{ mod:'Sistema o modelo', corto:'Sistema', ph:'Horizontal de 12 m, vertical con freno…', arma:1,
    ay:'Se puede repetir: varias líneas pueden ser del mismo sistema. Lo que no se repite es su código, el de arriba.' },
  'Estación de emergencia':{ datos:'', tiene:['Botiquín', 'Camilla rígida', 'Camilla canastilla', 'Collarín cervical', 'Férulas', 'Lavaojos portátil', 'Frazada', 'Manual de primeros auxilios', 'Registro de insumos', 'Extintor', 'Inmovilizador de cabeza', 'Linterna', 'Megáfono', 'Silbato'] },
  'Botiquín':{ datos:'' }, 'Camilla':{ datos:'' }, 'Lavaojos':{ datos:'' }, 'Ducha de emergencia':{ datos:'' }, 'Gabinete contra incendio':{ datos:'' },
  'Kit antiderrame':{ datos:'', tiene:['Paños absorbentes', 'Salchichas absorbentes', 'Guantes', 'Lentes', 'Bolsas para residuos', 'Pala', 'Recogedor', 'Cinta de seguridad'] },
  'Caja de herramientas':{ datos:'' }, 'Maletín de herramientas':{ datos:'' }, 'Tablero de herramientas':{ datos:'' }
};
function eqRegDe(tipo){
  var T = eqTipoDe(tipo), R = EQ_REG[T ? T.n : String(tipo || '')] || {};
  return { mod:R.mod || '', corto:R.corto || 'Modelo', ph:R.ph || '', ay:R.ay || '', arma:!!R.arma, tiene:R.tiene || null,
           datos:R.datos != null ? R.datos : (R.mod ? 'marca' : (T && T.g === 'Herramientas manuales' ? 'mas' : 'si')) };
}
/* «hoy no se usa» vale solo ese día; guardado y desarmado, hasta que se vuelva a usar */
var EQ_PARADA = { hoy:{ ic:'💤', n:'Hoy no se usa', d:'Solo por hoy: mañana vuelve a la lista.' },
  guardado:{ ic:'📦', n:'Guardado', d:'En almacén, hasta que se vuelva a necesitar.' }, desarmado:{ ic:'🧩', n:'Desarmado', d:'Ya no está armado. Al volver a armarlo, se inspecciona antes de usarlo.' } };
function eqParada(x, hoy){
  var p = x && x.parada; if(!p || typeof p !== 'object' || !EQ_PARADA[p.e] || !p.f) return null;
  return (p.e !== 'hoy' || String(p.f) === String(hoy)) ? p : null;
}
/* los códigos de varios iguales: del que se escribió, en adelante, sin pisar los que ya hay */
function eqVariosCodigos(cod, n, usados){
  var m = String(cod || '').match(/^(.*?)(\d+)$/), pre = m ? m[1] : cod + '-', i = m ? parseInt(m[2], 10) : 1, z = m ? m[2].length : 3, L = [], ya = {};
  (usados || []).forEach(function(c){ ya[String(c).toLowerCase()] = 1; });
  for(var v = 0; L.length < n && v < 2000; v++, i++){ var c = pre + ('000000' + i).slice(-Math.max(z, String(i).length)); if(!ya[c.toLowerCase()]) L.push(c); }
  return L;
}
/* <<< EQ-REG-FIN >>> */
/* ══ 15/10/2026 · lote 12 · LAS INSPECCIONES QUE LE TOCAN A CADA EQUIPO, Y «LA HICE EN PAPEL» ══════════
   Marcelo: «ese QR que estará en los extintores u otras herramientas o equipos, que se haga inspección diaria,
   mensual o anual, que el supervisor elija cuál aplica para cada una. Y darle la opción, si es que aún hacen sus
   inspecciones en papel, de colocar "ya hice mi inspección en papel", y subir el PDF o archivo para que aparezca en
   el QR… mejórala» (app y web; sql/2026-11-18-equipo-frecuencias.sql).
   Sin elegir (null), como siempre: la diaria antes de usarlo (si su tipo la tiene) y la revisión del mes con la
   cinta. Lo de aquí es lo común de la app y de la web: las seis, hasta cuándo vale cada una y si está al día, con
   las mismas cuentas del servidor (_sst_equipo_frec_estado). */
var EQ_FRECS = [
  {k:'diaria', n:'Diaria', d:'Antes de usarlo, con su QR'},
  {k:'semanal', n:'Semanal', d:'Una vez por semana'},
  {k:'mensual', n:'Mensual', d:'Una vez al mes: con su QR o con la cinta del color'},
  {k:'trimestral', n:'Trimestral', d:'Cada tres meses'},
  {k:'semestral', n:'Semestral', d:'Cada seis meses'},
  {k:'anual', n:'Anual', d:'Una vez al año: la certificación o el mantenimiento'}
];
/* cómo se nombra en una frase: «la anual», «la del mes» */
var EQ_FREC_LA = { diaria:'la diaria', semanal:'la semanal', mensual:'la del mes', trimestral:'la trimestral', semestral:'la semestral', anual:'la anual' };
function eqFrecDe(k){ for(var i=0;i<EQ_FRECS.length;i++) if(EQ_FRECS[i].k===k) return EQ_FRECS[i]; return null; }
/* las que eligió la obra para este equipo, en su orden; null = sin elegir (las de siempre) */
function eqFrecsDe(x){
  var f=x && x.frecuencias;
  if(!Array.isArray(f) || !f.length) return null;
  var l=EQ_FRECS.map(function(F){ return F.k; }).filter(function(k){ return f.indexOf(k)>-1; });
  return l.length ? l : null;
}
/* ¿le toca la del mes? (sin elegir, sí: como siempre) */
function eqTieneMensual(x){ var F=eqFrecsDe(x); return !F || F.indexOf('mensual')>-1; }
/* las fechas, como las cuenta el servidor (Postgres suma meses sin pasarse del último día del mes) */
function _eqFd(iso){ var p=String(iso||'').slice(0, 10).split('-'); return p.length===3 ? new Date(+p[0], +p[1]-1, +p[2]) : null; }
function _eqFiso(d){ return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function _eqMasMeses(d, n){ var y=d.getFullYear(), m=d.getMonth()+n, ult=new Date(y, m+1, 0).getDate(); return new Date(y, m, Math.min(d.getDate(), ult)); }
function _eqMasDias(d, n){ return new Date(d.getFullYear(), d.getMonth(), d.getDate()+n); }
var _EQ_FREC_MESES = { trimestral:3, semestral:6, anual:12 };
/* hasta cuándo vale la que se hizo el día f */
function eqFrecHasta(q, f){
  var d=_eqFd(f); if(!d) return '';
  if(q==='diaria') return _eqFiso(d);
  if(q==='semanal') return _eqFiso(_eqMasDias(d, 6));
  if(q==='mensual') return _eqFiso(new Date(d.getFullYear(), d.getMonth()+1, 0));
  return _eqFiso(_eqMasDias(_eqMasMeses(d, _EQ_FREC_MESES[q] || 12), -1));
}
/* ¿la que se hizo el día f sigue valiendo hoy? */
function eqFrecAlDia(q, f, hoy){
  f=String(f||'').slice(0, 10); hoy=String(hoy||'').slice(0, 10);
  var H=_eqFd(hoy); if(!f || !H) return false;
  if(q==='diaria') return f===hoy;
  if(q==='semanal') return f>=_eqFiso(_eqMasDias(H, -6));
  if(q==='mensual') return f.slice(0, 7)===hoy.slice(0, 7);
  return f>_eqFiso(_eqMasMeses(H, -(_EQ_FREC_MESES[q] || 12)));
}
/* cómo va cada una, como lo dice el servidor ({q, f, r, papel, u, a, hasta, al_dia}): la última de las anotadas
   (sst_equipo_revs: {frec, fecha, resultado, papel, url, archivo, creado}) o, la diaria y la del mes, la de su
   camino de siempre (ultDia: la última inspección diaria de la app; ultMes: la revisión del mes del equipo) */
function eqFrecEstado(frecs, revs, ultMes, ultDia, hoy){
  return (frecs||[]).map(function(q){
    var c=(revs||[]).filter(function(r){ return r && r.frec===q && r.fecha; }).map(function(r){
      return {f:String(r.fecha).slice(0, 10), r:r.resultado||null, papel:!!r.papel, u:r.url||null, a:r.archivo||null, cr:String(r.creado||'')}; });
    if(q==='diaria' && ultDia) c.push({f:String(ultDia).slice(0, 10), r:null, papel:false, cr:''});
    if(q==='mensual' && ultMes) c.push({f:String(ultMes).slice(0, 10), r:null, papel:false, cr:''});
    /* 2/11/2026 · sin la diaria, la inspección con su QR vale para la semanal y la del mes (como el servidor y la app) */
    if((q==='semanal' || q==='mensual') && ultDia && (frecs||[]).indexOf('diaria')<0) c.push({f:String(ultDia).slice(0, 10), r:null, papel:false, cr:''});
    c.sort(function(a, b){
      if(a.f!==b.f) return a.f<b.f ? 1 : -1;
      if(a.papel!==b.papel) return a.papel ? -1 : 1;
      return b.cr.localeCompare(a.cr);
    });
    var u=c[0], o={q:q, al_dia:false};
    if(u){ o.f=u.f; if(u.r) o.r=u.r; o.papel=u.papel; if(u.u) o.u=u.u; if(u.a) o.a=u.a; o.hasta=eqFrecHasta(q, u.f); o.al_dia=eqFrecAlDia(q, u.f, hoy); }
    return o;
  });
}
/* para la lista: 'ok' (todas al día), 'obs' (la última de alguna, con observación) o 'toca' (alguna sin hacer o
   vencida). La diaria no cuenta si tiene otras: esa la dice su QR antes de usarlo. */
function eqFrecClase(est){
  var l=(est||[]).filter(function(e){ return e.q!=='diaria'; });
  if(!l.length) l=est||[];
  if(!l.length) return null;
  if(l.some(function(e){ return e.r==='observado'; })) return 'obs';
  return l.every(function(e){ return e.al_dia; }) ? 'ok' : 'toca';
}
/* las que no están al día (sin la diaria, si tiene otras), para decir «Le toca: la anual y la trimestral» */
function eqFrecFaltan(est){
  var l=(est||[]).filter(function(e){ return e.q!=='diaria'; });
  if(!l.length) l=est||[];
  return l.filter(function(e){ return !e.al_dia; }).map(function(e){ return e.q; });
}
/* el archivo de papel que se sube: PDF o foto, del tamaño que acepta el almacén */
var EQ_PAPEL_TIPOS = 'application/pdf,image/jpeg,image/png,image/webp,image/heic,image/heif';
function eqPapelNoVa(f){
  if(!f) return 'Elige el archivo: el PDF o la foto de la hoja.';
  var t=String(f.type||'').toLowerCase(), n=String(f.name||'').toLowerCase();
  if(!(t==='application/pdf' || /^image\//.test(t) || /\.(pdf|jpe?g|png|webp|heic|heif)$/.test(n))) return 'Ese archivo no va: sube el PDF o una foto de la hoja.';
  if((f.size||0) > 25*1024*1024) return 'Ese archivo pesa más de 25 MB: sácale una foto a la hoja, o pásalo a un PDF más liviano.';
  return '';
}
/* el nombre con que se guarda en el almacén (sin espacios ni tildes), y la ficha para que no se anote dos veces */
function eqPapelNombre(n){
  var s=String(n||'inspeccion').normalize ? String(n||'inspeccion').normalize('NFD').replace(/[̀-ͯ]/g, '') : String(n||'inspeccion');
  s=s.replace(/[^A-Za-z0-9.\-_]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
  return (s || 'inspeccion').slice(-80);
}
function eqPapelExt(){ var t=''; for(var i=0;i<16;i++) t+='abcdefghijklmnopqrstuvwxyz0123456789'.charAt(Math.random()*36|0); return 'p'+t; }
/* la foto de la hoja, más liviana (2200 px se leen bien y pesan menos de 1 MB); el PDF, tal cual. Si el navegador no
   la puede abrir (HEIC en la computadora), va como vino. */
function eqPapelAchicar(f){
  return new Promise(function(ok){
    var t=String((f && f.type) || '').toLowerCase();
    if(!f || !/^image\/(jpeg|png|webp)$/.test(t) || (f.size||0) <= 1200*1024 || typeof document==='undefined'){ ok(f); return; }
    var url=null, img=new Image();
    try{ url=URL.createObjectURL(f); }catch(_u){ ok(f); return; }
    img.onload=function(){
      try{
        var w=img.naturalWidth, h=img.naturalHeight, k=Math.min(1, 2200/Math.max(w, h, 1));
        var cv=document.createElement('canvas'); cv.width=Math.max(1, Math.round(w*k)); cv.height=Math.max(1, Math.round(h*k));
        var g=cv.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        cv.toBlob(function(b){ ok((b && b.size < (f.size||0)) ? b : f); }, 'image/jpeg', 0.85);
      }catch(_c){ ok(f); }
    };
    img.onerror=function(){ try{ URL.revokeObjectURL(url); }catch(_r){} ok(f); };
    img.src=url;
  });
}
;
/* ══════════════════════════════════════════════════════════════════
   LA INSPECCIÓN DIARIA DE CADA EQUIPO · LO COMÚN (03/10/2026)
   Lo mismo en la app y en el portal (armar.py lo pone en la app y lo
   suma a portal/equipos.js): cómo se llama cada resultado, qué firmas
   faltan, el PDF de una inspección (con sus fotos y sus tres firmas) y
   el Excel del mes (qué equipo se inspeccionó cada día).
   Sin nada de la pantalla: el PDF necesita jsPDF y el Excel RCAP.xlsx,
   y los dos se piden recién al armarse. Las firmas van al PDF como
   trazo (líneas), no como imagen.
   ══════════════════════════════════════════════════════════════════ */
var IQB = (function(){
  'use strict';
  var RES = {
    conforme:  { n:'Conforme', c:'ok',  ic:'✅', rgb:[18,122,71] },
    observado: { n:'Con observación', c:'med', ic:'⚠️', rgb:[178,116,10] },
    no_apto:   { n:'No apto', c:'mal', ic:'⛔', rgb:[183,47,43] }
  };
  var ROL = { op:'Inspeccionó', prod:'Producción', sst:'SST' };
  function res(r){ return RES[(r && r.resultado) || r] || RES.conforme; }
  /* las firmas que faltan: ['prod', 'sst'] */
  function faltan(r){
    var f = [];
    if(!r) return f;
    if(!(r.prod || r.pn)) f.push('prod');
    if(!(r.sst || r.sn)) f.push('sst');
    return f;
  }
  function completa(r){ return !faltan(r).length; }
  function faltanTxt(r){
    var f = faltan(r);
    if(!f.length) return 'Con sus tres firmas';
    return f.length === 2 ? 'Faltan las firmas de Producción y de SST' : 'Falta la firma de ' + (f[0] === 'prod' ? 'Producción' : 'SST');
  }
  function dma(iso){ var p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }
  function horaDe(iso){
    try{ var d = new Date(iso); if(isNaN(d)) return ''; return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }catch(_e){ return ''; }
  }
  /* 11/11/2026 · la fecha de una firma, en la hora de aquí: la del servidor viene en UTC (de 7 p. m. a medianoche de Lima ya
     era «mañana»). La de la inspección (aaaa-mm-dd, sin hora) sigue tal cual. */
  function fechaFirma(iso){
    var s = String(iso || '');
    if(s.length <= 10) return dma(s);
    try{ var d = new Date(s); if(isNaN(d)) return dma(s); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }catch(_e){ return dma(s); }
  }
  /* cuándo quedó liberada: la última de las firmas de Producción y de SST (Marcelo: «la firma de la liberación tendrá hora y fecha») */
  function libT(r){
    if(!r || !completa(r)) return '';
    var a = String((r.prod || {}).t || ''), b = String((r.sst || {}).t || ''), ta = Date.parse(a) || 0, tb = Date.parse(b) || 0;
    return (ta || tb) ? (ta >= tb ? a : b) : '';
  }
  /* cuántos C, NC y NA */
  function cuenta(r){
    var o = { C:0, NC:0, NA:0, n:0 };
    ((r && r.puntos) || []).forEach(function(p){ if(o[p.e] !== undefined) o[p.e]++; o.n++; });
    return o;
  }
  /* ¿se inspecciona todos los días? Los de formato diario (grúas, escaleras, andamios, montacargas)
     y los que tienen checklist propio. Los demás siguen con su revisión del mes. */
  var DIARIOS = { gruas:1, 'escaleras-portatiles':1, andamios:1, montacargas:1 };
  function esDiario(x){
    if(!x) return false;
    if(Array.isArray(x.checklist) && x.checklist.length) return true;
    var T = null; try{ T = (typeof eqTipoDe === 'function') ? eqTipoDe(x.tipo) : null; }catch(_t){ T = null; }
    return !!(T && T.f && DIARIOS[T.f]);
  }
  /* el checklist propio de un equipo, como se guarda: null (usa el de su tipo) o de 1 a 80 puntos limpios */
  function limpiarChecklist(l){
    var o = (Array.isArray(l) ? l : String(l || '').split(/\n/)).map(function(s){ return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 300); })
              .filter(function(s){ return s.length >= 2; }).slice(0, 80);
    return o.length ? o : null;
  }
  /* todas las fotos de una inspección: las del que inspeccionó y las de SST */
  function fotosDe(r){
    var l = [];
    ((r && r.fotos) || []).forEach(function(u){ if(u) l.push({ u:u, de:'op' }); });
    (((r && r.sst) || {}).fotos || []).forEach(function(u){ if(u) l.push({ u:u, de:'sst' }); });
    /* 30/12/2026 · las de una observación y las de su corrección */
    ((r && r.obs) || []).forEach(function(o){ (o.fotos || []).forEach(function(u){ if(u) l.push({ u:u, de:'obs' }); }); ((o.res || {}).fotos || []).forEach(function(u){ if(u) l.push({ u:u, de:'cor' }); }); });
    return l;
  }
  /* ── 30/12/2026 · OBSERVAR EL CHECK LIST ── Marcelo: «que el ingeniero, el maestro y el supervisor de SST puedan observarlo porque falte foto,
     porque el trabajador marcó mal, o porque de verdad hay una observación con el equipo». Observado → lo corrige quien lo hizo → se firma. */
  var OBS = { foto:{ ic:'📷', n:'Falta foto o no se ve bien', d:'Pide otra foto. No cambia lo marcado.', c:'Falta foto' },
              marca:{ ic:'✏️', n:'Marcó mal un punto', d:'Eliges cuál: lo vuelve a marcar.', c:'Un punto mal marcado' },
              equipo:{ ic:'🛠️', n:'El equipo tiene una falla', d:'Le llega como pendiente al área que lo repara.', c:'Falla del equipo' } };
  var DE = { op:'de quien inspeccionó', sst:'de SST', obs:'de la observación', cor:'de la corrección' };
  function obsAb(r){ var L = (r && Array.isArray(r.obs)) ? r.obs : [], o = L[L.length - 1]; return o && !o.res && !o.des ? o : null; }
  function obsUlt(r){ var L = (r && Array.isArray(r.obs)) ? r.obs : []; return L[L.length - 1] || null; }
  /* las fotos que pide el check list de cada día */
  var MIN_FOTOS = 2;
  function faltaFoto(r){ return fotosDe(r).filter(function(f){ return f.de === 'op' || f.de === 'cor'; }).length < MIN_FOTOS; }

  /* ── las fotos, a datos (para el PDF): { url: {du, w, h} } ───────── */
  function cargarFotos(urls, lado){
    lado = lado || 1000;
    var out = {};
    return Promise.all((urls || []).map(function(u){
      if(!u || out[u]) return null;
      return new Promise(function(ok){
        var hecho = false, fin = function(v){ if(hecho) return; hecho = true; if(v) out[u] = v; ok(); };
        setTimeout(function(){ fin(null); }, 15000);
        var pinta = function(src, libre){
          var im = new Image();
          if(!/^data:/.test(src) && !/^blob:/.test(src)) im.crossOrigin = 'anonymous';
          im.onload = function(){
            try{
              var k = Math.min(1, lado / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
              var w = Math.max(1, Math.round((im.naturalWidth || 1) * k)), h = Math.max(1, Math.round((im.naturalHeight || 1) * k));
              var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
              var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
              fin({ du:cv.toDataURL('image/jpeg', 0.8), w:w, h:h });
            }catch(_e){ fin(null); }
            if(libre){ try{ URL.revokeObjectURL(src); }catch(_r){} }
          };
          im.onerror = function(){ fin(null); };
          im.src = src;
        };
        if(/^data:/.test(u)){ pinta(u, false); return; }
        fetch(u).then(function(r){ return r.ok ? r.blob() : Promise.reject(r.status); })
          .then(function(b){ pinta(URL.createObjectURL(b), true); }, function(){ pinta(u, false); });
      });
    })).then(function(){ return out; });
  }

  /* una firma en el PDF: el trazo como línea de verdad (nítida al imprimir, y no pesa como una foto) */
  function firmaPDF(doc, tr, x, y, w, h){
    if(!tr || !tr.p || !tr.p.length) return;
    var th = tr.h || 380, k = Math.min(w / 1000, h / th), ox = x + (w - 1000 * k) / 2, oy = y + (h - th * k) / 2;
    doc.setDrawColor(16, 24, 32); doc.setLineWidth(0.9);
    try{ doc.setLineCap('round'); doc.setLineJoin('round'); }catch(_c){}
    tr.p.forEach(function(s){
      for(var i = 2; i + 1 < s.length; i += 2) doc.line(ox + s[i - 2] * k, oy + s[i - 1] * k, ox + s[i] * k, oy + s[i + 1] * k);
    });
    try{ doc.setLineCap('butt'); doc.setLineJoin('miter'); }catch(_d){}
  }

  /* ── el PDF de una inspección ───────────────────────────────────────
     r: la fila entera · C: {obra, eq:{codigo,tipo,detalle}, fotos:{url:{du,w,h}}, sello:[…], tx(texto), base} */
  function pdf(r, C){
    C = C || {};
    var tx = C.tx || function(z){ return z; };
    var eq = C.eq || {};
    var R = res(r), cu = cuenta(r);
    /* 10/11/2026 · Marcelo: «una hoja A4 (1 cara); si pasa, que ocupen el total de las dos caras sí o sí, y no que vaya
       solamente la firma en la siguiente cara». Se dibuja de prueba (sin fotos) con la letra k y el aire e, y HojaA4.elegir
       decide: una hoja si entra; si no, dos llenas, con la firma acompañada. */
    /* 30/12/2026 · Marcelo: «las fotos, recuerda, en una segunda hoja»: el formato con sus firmas adelante y el panel fotográfico aparte */
    function hojaFotos(doc){
      var todas = fotosDe(r), F = todas.filter(function(f){ return C.fotos && C.fotos[f.u]; }); if(!todas.length) return;
      var W = 595.28, H = 841.89, M = 38, cw = (W - 2 * M - 14) / 2, n = F.length, filas = n <= 2 ? 1 : (n <= 4 ? 2 : 3), ch = n <= 2 ? cw * 1.2 : (n <= 4 ? cw * 1.1 : 200), y = 0;
      function cab(){
        doc.addPage(); doc.setFillColor(11, 42, 58); doc.rect(0, 0, W, 58, 'F'); doc.setTextColor(245, 183, 0); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.text('OBRASST · ' + tx('REGISTRO FOTOGRÁFICO'), M, 24);
        doc.setTextColor(255, 255, 255); doc.setFontSize(13); doc.text(doc.splitTextToSize([eq.codigo, tx(eq.tipo || ''), dma(r.fecha) + (r.hora ? ' ' + r.hora : '')].filter(Boolean).join('   ·   '), W - 2 * M)[0], M, 44);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(140, 146, 152); doc.text([C.obra || '', tx(r.formato_n || '')].filter(Boolean).join('   ·   ').slice(0, 140), M, H - 22); y = 82;
      }
      cab();
      if(n < todas.length){ doc.setFontSize(8); doc.setTextColor(140, 146, 152); doc.text(String(tx('Algunas fotos no se pudieron traer al armar este PDF: están en la app.')), M, y); y += 14; }
      F.forEach(function(f, i){
        var col = i % 2; if(i && i % (2 * filas) === 0) cab();
        var x = M + col * (cw + 14), im = C.fotos[f.u], kk = Math.min(cw / im.w, ch / im.h), w = im.w * kk, h = im.h * kk;
        doc.setFillColor(244, 246, 248); doc.rect(x, y, cw, ch, 'F'); try{ doc.addImage(im.du, 'JPEG', x + (cw - w) / 2, y + (ch - h) / 2, w, h); }catch(_e){}
        doc.setDrawColor(205, 213, 219); doc.setLineWidth(0.6); doc.rect(x, y, cw, ch, 'S');
        doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(60, 70, 78); doc.text(String(tx('Foto') + ' ' + (i + 1) + ' · ' + tx(DE[f.de] || DE.op)), x, y + ch + 13);
        if(col === 1 || i === n - 1) y += ch + 28;
      });
    }
    function dibujar(doc, K, E, conFotos){
      var W = 595.28, H = 841.89, M = 38, y = 0, saltos = 0;
      function pie(){
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(140, 146, 152);
        /* la fecha de la obra, no la de Greenwich: de 7 pm a medianoche (hora de Lima) toISOString ya dice «mañana» */
        var hoyD = new Date(), hoyL = hoyD.getFullYear() + '-' + ('0' + (hoyD.getMonth() + 1)).slice(-2) + '-' + ('0' + hoyD.getDate()).slice(-2);
        doc.text(tx('Generado con OBRASST el') + ' ' + dma(hoyL) + ' · ' +
                 tx('La app deja constancia de quién dijo ser, a qué hora firmó y desde dónde.'), M, H - 22);
      }
      function salto(alto){ if(y + alto > H - 50){ pie(); doc.addPage(); y = 50; saltos++; return true; } return false; }
      /* cabecera */
      doc.setFillColor(11, 42, 58); doc.rect(0, 0, W, 92 * K, 'F');
      doc.setTextColor(245, 183, 0); doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
      doc.text('OBRASST · ' + tx('INSPECCIÓN DIARIA DE EQUIPO'), M, 30 * K);
      if(C.sello && C.sello.length){
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(190, 205, 215);
        doc.text(C.sello.join('   ·   '), W - M, 30 * K, { align:'right' });
      }
      doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(16 * Math.min(1, K));
      doc.text(doc.splitTextToSize(String(tx(r.formato_n || 'Inspección del equipo')), W - 2 * M)[0], M, 57 * K);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(200, 215, 225);
      doc.text([C.obra || '', dma(r.fecha) + (r.hora ? ' ' + r.hora : ''), C.base || ''].filter(Boolean).join('   ·   ').slice(0, 130), M, 75 * K);
      y = 116 * K;
      /* el equipo y el resultado */
      var hE = 62 * K;
      doc.setDrawColor(215, 222, 228); doc.setLineWidth(0.8); doc.roundedRect(M, y - 14 * K, W - 2 * M, hE, 6, 6, 'S');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(17 * K); doc.setTextColor(11, 42, 58);
      doc.text(String(eq.codigo || ''), M + 12, y + 8 * K);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5 * K); doc.setTextColor(50, 60, 68);
      doc.text(doc.splitTextToSize([tx(eq.tipo || ''), eq.detalle || ''].filter(Boolean).join(' · '), W - 2 * M - 190)[0] || '', M + 12, y + 25 * K);
      doc.setFontSize(8.5 * K); doc.setTextColor(110, 120, 128);
      doc.text(cu.C + ' C   ·   ' + cu.NC + ' NC   ·   ' + cu.NA + ' NA', M + 12, y + 39 * K);
      var Rc = obsAb(r) && r.resultado !== 'no_apto' ? RES.observado.rgb : R.rgb; doc.setFillColor(Rc[0], Rc[1], Rc[2]); doc.roundedRect(W - M - 168, y - 4 * K, 156, 26 * K, 5, 5, 'F');
      doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5 * K);
      doc.text(String(tx(obsAb(r) && r.resultado !== 'no_apto' ? 'OBSERVADO · FALTA CORREGIR' : r.resultado === 'no_apto' ? 'NO APTO · FUERA DE SERVICIO' : (r.resultado === 'observado' ? 'CON OBSERVACIÓN' : 'CONFORME'))), W - M - 90, y + 13 * K, { align:'center' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8 * K); doc.setTextColor(110, 120, 128);
      doc.text(String(libT(r) ? tx('Liberada el') + ' ' + fechaFirma(libT(r)) + ' ' + tx('a las') + ' ' + horaDe(libT(r)) : tx(completa(r) ? 'Con sus tres firmas' : faltanTxt(r))), W - M - 90, y + 36 * K, { align:'center' });
      y += 70 * K;
      /* el checklist */
      var bloque = null, n = 0, lh = 11 * K;
      (r.puntos || []).forEach(function(p){
        if((p.b || '') !== bloque){
          bloque = p.b || '';
          if(bloque){
            salto(30 * K + E); y += 8 * K;
            doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5 * K); doc.setTextColor(11, 42, 58);
            doc.text(String(tx(bloque)).toUpperCase(), M, y); y += 12 * K;
          }
        }
        n++;
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9 * K);
        var t = doc.splitTextToSize(n + '. ' + tx(p.t), W - 2 * M - 46);
        var ob = p.o ? doc.splitTextToSize(String(p.o), W - 2 * M - 60) : [];
        salto(t.length * lh + ob.length * 10 * K + 9 * K + E);
        doc.setTextColor(40, 46, 52); doc.text(t, M, y + 8 * K + E / 2);
        if(p.e === 'C') doc.setTextColor(18, 122, 71); else if(p.e === 'NC') doc.setTextColor(183, 47, 43); else doc.setTextColor(140, 146, 152);
        doc.setFont('helvetica', 'bold'); doc.text(String(p.e || ''), W - M, y + 8 * K + E / 2, { align:'right' });
        y += t.length * lh + E / 2;
        if(ob.length){
          doc.setFont('helvetica', 'italic'); doc.setFontSize(8.5 * K); doc.setTextColor(183, 47, 43);
          doc.text(ob, M + 12, y + 8 * K); y += ob.length * 10 * K;
        }
        y += 5 * K + E / 2; doc.setDrawColor(232, 236, 240); doc.setLineWidth(0.5); doc.line(M, y, W - M, y); y += 3 * K;
      });
      if(r.nota){
        doc.setFontSize(9 * K);
        var nt = doc.splitTextToSize(String(r.nota), W - 2 * M);
        salto(nt.length * lh + 26 * K); y += 10 * K;
        doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5 * K); doc.setTextColor(11, 42, 58); doc.text(String(tx('NOTA')), M, y); y += 12 * K;
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9 * K); doc.setTextColor(40, 46, 52); doc.text(nt, M, y); y += nt.length * lh;
      }
      /* 30/12/2026 · lo observado por Producción o SST y cómo se corrigió */
      (Array.isArray(r.obs) ? r.obs : []).forEach(function(o){
        var re = o.res, M1 = OBS[o.m] || { c:'' }, T = [tx('Observó') + ' ' + tx(o.rol === 'sst' ? 'SST' : 'Producción') + (o.n ? ' · ' + o.n : '') + (o.q ? ' · ' + fechaFirma(o.q) + ' ' + horaDe(o.q) : '') + ' — ' + tx(M1.c) + ': ' + (o.t || '')];
        if(re && re.ret) T.push(tx('La retiró quien la puso') + (re.q ? ' · ' + fechaFirma(re.q) + ' ' + horaDe(re.q) : '') + '.');
        else if(re) T.push(tx('Corrigió') + (re.n ? ' ' + re.n : '') + (re.q ? ' · ' + fechaFirma(re.q) + ' ' + horaDe(re.q) : '') + (re.ch ? ' — ' + re.ch.map(function(c){ return tx('punto') + ' ' + (c.i + 1) + ': ' + c.de + ' > ' + c.a; }).join(', ') : '') + (re.t ? ' — ' + re.t : ''));
        else if(o.des) T[0] = tx('Falla reportada después del check list') + (o.n ? ' · ' + o.n : '') + (o.q ? ' · ' + fechaFirma(o.q) + ' ' + horaDe(o.q) : '') + ': ' + (o.t || '') + (o.no ? ' — ' + tx('Quedó fuera de servicio.') : '');
        else T.push(tx('Falta corregir.'));
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9 * K);
        var L1 = []; T.forEach(function(z){ L1 = L1.concat(doc.splitTextToSize(z, W - 2 * M)); });
        salto(L1.length * lh + 26 * K); y += 10 * K;
        doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5 * K); doc.setTextColor(178, 116, 10); doc.text(String(tx('OBSERVACIÓN AL CHECK LIST')), M, y); y += 12 * K;
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9 * K); doc.setTextColor(40, 46, 52); doc.text(L1, M, y); y += L1.length * lh;
      });
      /* las tres firmas: nunca solas en la hoja siguiente (lo vigila HojaA4.elegir) */
      var fh = 116 * K, antes = saltos;
      salto(fh + 42 * K); var firmaSola = saltos > antes;
      y += 16 * K;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5 * K); doc.setTextColor(11, 42, 58); doc.text(String(tx('FIRMAS')), M, y); y += 8 * K;
      var fw = (W - 2 * M - 20) / 3;
      var cajas = [
        { t:'Inspeccionó', n:r.op_nombre, c:r.op_cargo, f:r.op_firma, cuando:(dma(r.fecha) + (r.hora ? ' ' + r.hora : '')), como:(r.origen === 'gestor' ? 'cuenta' : 'trab') },
        { t:'Producción', n:(r.prod || {}).n, c:(r.prod || {}).c, f:(r.prod || {}).f, cuando:(r.prod && r.prod.t ? fechaFirma(r.prod.t) + ' ' + horaDe(r.prod.t) : ''), como:(r.prod || {}).como },
        { t:'Seguridad (SST)', n:(r.sst || {}).n, c:(r.sst || {}).c, f:(r.sst || {}).f, cuando:(r.sst && r.sst.t ? fechaFirma(r.sst.t) + ' ' + horaDe(r.sst.t) : ''), como:(r.sst || {}).como }
      ];
      cajas.forEach(function(k, i){
        var x = M + i * (fw + 10);
        doc.setDrawColor(200, 208, 214); doc.setLineWidth(0.7); doc.roundedRect(x, y, fw, fh, 5, 5, 'S');
        doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5 * K); doc.setTextColor(110, 120, 128);
        doc.text(String(tx(k.t)).toUpperCase(), x + 8, y + 13 * K);
        if(k.f && k.f.p){
          if(conFotos) try{ firmaPDF(doc, k.f, x + 14, y + 19 * K, fw - 28, 45 * K); }catch(_f){}
          doc.setDrawColor(170, 178, 184); doc.setLineWidth(0.5); doc.line(x + 10, y + 68 * K, x + fw - 10, y + 68 * K);
          doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5 * K); doc.setTextColor(30, 36, 42);
          doc.text(doc.splitTextToSize(String(k.n || ''), fw - 16)[0] || '', x + fw / 2, y + 79 * K, { align:'center' });
          doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5 * K); doc.setTextColor(90, 100, 108);
          doc.text(doc.splitTextToSize(String(k.c || ''), fw - 16)[0] || '', x + fw / 2, y + 89 * K, { align:'center' });
          doc.setFontSize(6.8 * K); doc.setTextColor(140, 146, 152);
          doc.text(String(k.cuando || ''), x + fw / 2, y + 99 * K, { align:'center' });
          var como = k.como === 'cuenta' ? 'con su cuenta' : (k.como === 'aqui' ? 'en el celular de quien inspeccionó' : '');
          if(como) doc.text(String(tx(como)), x + fw / 2, y + 108 * K, { align:'center' });
        } else {
          doc.setFont('helvetica', 'bold'); doc.setFontSize(10 * K); doc.setTextColor(183, 47, 43);
          doc.text(String(tx('FALTA FIRMAR')), x + fw / 2, y + 64 * K, { align:'center' });
        }
      });
      y += fh + 10 * K;
      pie();
      var hojas = doc.getNumberOfPages();
      if(conFotos) hojaFotos(doc);
      return { hojas:hojas, firmaSola:firmaSola };
    }
    var nuevo = function(){ return new jspdf.jsPDF({ unit:'pt', format:'a4' }); };
    var A = (typeof HojaA4 === 'object' && HojaA4.elegir) ? HojaA4.elegir(function(k, e){ return dibujar(nuevo(), k, e, false); }) : { k:1, e:0 };
    var doc = nuevo(), R = dibujar(doc, A.k, A.e, true);
    /* por si con el aire elegido no sale como se probó (una foto que no llegó, un redondeo): otra vez, sin aire */
    if(A.e && A.hojas && (R.hojas > A.hojas || R.firmaSola)){ doc = nuevo(); dibujar(doc, A.k, 0, true); }
    return doc;
  }
  function nombrePDF(r, eq){
    var t = 'Inspeccion ' + ((eq && eq.codigo) || 'equipo') + ' ' + String((r && r.fecha) || '').slice(0, 10);
    try{ t = t.normalize('NFD').replace(/[̀-ͯ]/g, ''); }catch(_n){}
    return t.replace(/[^A-Za-z0-9 ._-]+/g, '-').replace(/\s+/g, ' ').trim() + '.pdf';
  }

  /* ── el Excel del mes: cada equipo en una fila, cada día en una columna ──
     D: {obra, mes:'2026-10', equipos:[{id, codigo, tipo, detalle, diaria}], insp:[{equipo, fecha, resultado, prod|pn, sst|sn, op_nombre, hora}], hoy} */
  function xlsxMes(D){
    var X = RCAP.xlsx, Cc = X.C, E = new X.Estilos(), Hoja = X.Hoja;
    var mes = String(D.mes || '').slice(0, 7), an = parseInt(mes.slice(0, 4), 10), mm = parseInt(mes.slice(5, 7), 10);
    var dias = new Date(an, mm, 0).getDate();
    var MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'][mm - 1] || '';
    var sTit = E.xf({ b:true, sz:14, c:Cc.petroleo }), sSub = E.xf({ sz:10, c:Cc.gris });
    var sCab = E.xf({ b:true, sz:9, c:Cc.blanco, f:Cc.petroleo, h:'center', borde:true, wrap:true });
    var sCabI = E.xf({ b:true, sz:9, c:Cc.blanco, f:Cc.petroleo, h:'left', borde:true });
    var sTx = E.xf({ sz:9, c:Cc.tinta, borde:true }), sNum = E.xf({ sz:9, c:Cc.tinta, h:'center', borde:true });
    var sOk = E.xf({ b:true, sz:9, c:Cc.okT, f:Cc.okF, h:'center', borde:true });
    var sOjo = E.xf({ b:true, sz:9, c:Cc.ojoT, f:Cc.ojoF, h:'center', borde:true });
    var sMal = E.xf({ b:true, sz:9, c:Cc.malT, f:Cc.malF, h:'center', borde:true });
    var sVac = E.xf({ sz:9, c:Cc.grisc, h:'center', borde:true }), sFin = E.xf({ sz:9, c:Cc.grisc, f:Cc.fondo, h:'center', borde:true });
    var sPct = E.xf({ b:true, sz:9, c:Cc.tinta, h:'center', borde:true, fmt:'0%' });
    var h = new Hoja('Inspección diaria'); h.activa = true; h.pie = 'Inspección diaria de equipos';
    h.unir(0, 1, 8, 1, 'Inspección diaria de equipos · ' + MES + ' de ' + an, sTit); h.altos[1] = 22;
    h.unir(0, 2, 3 + dias, 2, String(D.obra || '') + ' · C: conforme · O: con observación · X: no apto (fuera de servicio) · un punto al lado: le falta una firma · NU: no se usó · G: guardado · D: desarmado', sSub);
    var f0 = 4;
    h.celda(0, f0, 'Código', sCabI); h.celda(1, f0, 'Equipo', sCabI);
    for(var d = 1; d <= dias; d++){
      var dow = new Date(an, mm - 1, d).getDay();
      h.celda(1 + d, f0, d + '\n' + 'DLMMJVS'.charAt(dow), sCab); h.anchos[1 + d] = 4.2;
    }
    h.celda(2 + dias, f0, 'Días con inspección', sCab); h.celda(3 + dias, f0, 'Completas (3 firmas)', sCab);
    h.anchos[0] = 12; h.anchos[1] = 30; h.anchos[2 + dias] = 12; h.anchos[3 + dias] = 12; h.altos[f0] = 30;
    var por = {};
    (D.insp || []).forEach(function(i){
      if(String(i.fecha || '').slice(0, 7) !== mes) return;
      var k = i.equipo + '|' + parseInt(String(i.fecha).slice(8, 10), 10);
      /* si hubo varias ese día, manda la peor; y «completa» si alguna lo está */
      var peso = { conforme:1, observado:2, no_apto:3 }, a = por[k];
      if(!a) por[k] = { r:i.resultado, ok:completa(i) };
      else { if((peso[i.resultado] || 0) > (peso[a.r] || 0)) a.r = i.resultado; if(completa(i)) a.ok = true; }
    });
    var fila = f0 + 1;
    (D.equipos || []).forEach(function(e){
      var n = 0, comp = 0;
      h.celda(0, fila, e.codigo || '', sTx); h.celda(1, fila, [e.tipo, e.detalle].filter(Boolean).join(' · '), sTx);
      for(var d2 = 1; d2 <= dias; d2++){
        var x = por[e.id + '|' + d2], dow2 = new Date(an, mm - 1, d2).getDay();
        if(x){
          n++; if(x.ok) comp++;
          h.celda(1 + d2, fila, (x.r === 'conforme' ? 'C' : (x.r === 'observado' ? 'O' : 'X')) + (x.ok ? '' : '·'),
                  x.r === 'conforme' ? sOk : (x.r === 'observado' ? sOjo : sMal));
        } else {
          /* 30/12/2026 · el día sin check list, con su porqué */
          var fd = mes + '-' + ('0' + d2).slice(-2), pa = String(D.hoy || '9999').slice(0, 10) < fd ? null : (D.paradas || []).filter(function(z){ return z.equipo === e.id && String(z.desde) <= fd && (!z.hasta || String(z.hasta) >= fd); })[0];
          h.celda(1 + d2, fila, pa ? { hoy:'NU', guardado:'G', desarmado:'D' }[pa.e] || '' : '', pa || dow2 === 0 ? sFin : sVac);
        }
      }
      h.celda(2 + dias, fila, n, sNum); h.celda(3 + dias, fila, n ? comp / n : '', n ? sPct : sNum);
      fila++;
    });
    if(!(D.equipos || []).length) h.unir(0, fila, 8, fila, 'Sin equipos registrados.', sSub);
    h.congelar = { c:2, r:f0 };
    /* la segunda hoja: una fila por inspección */
    var g = new Hoja('Detalle'); g.pie = 'Inspección diaria de equipos';
    var cols = ['Fecha', 'Hora', 'Código', 'Equipo', 'Resultado', 'Inspeccionó', 'Cargo', 'Fotos', 'Producción', 'SST'];
    cols.forEach(function(c, i){ g.celda(i, 1, c, sCabI); });
    [11, 7, 12, 28, 18, 28, 20, 7, 26, 26].forEach(function(w, i){ g.anchos[i] = w; });
    var codDe = {}; (D.equipos || []).forEach(function(e){ codDe[e.id] = e; });
    var fr = 2;
    (D.insp || []).filter(function(i){ return String(i.fecha || '').slice(0, 7) === mes; })
      .sort(function(a, b){ return String(a.fecha + (a.hora || '')).localeCompare(String(b.fecha + (b.hora || ''))); })
      .forEach(function(i){
        var e = codDe[i.equipo] || {};
        [dma(i.fecha), i.hora || '', e.codigo || '', [e.tipo, e.detalle].filter(Boolean).join(' · '), res(i).n, i.op_nombre || '', i.op_cargo || '',
         (i.fotos || []).length, (i.prod || {}).n || i.pn || 'Falta', (i.sst || {}).n || i.sn || 'Falta']
          .forEach(function(v, k){ g.celda(k, fr, v, k === 7 ? sNum : (k === 4 ? (i.resultado === 'conforme' ? sOk : (i.resultado === 'observado' ? sOjo : sMal)) : sTx)); });
        fr++;
      });
    g.congelar = { c:0, r:1 }; if(fr > 2) g.filtro = 'A1:J' + (fr - 1);
    return X.libro([h, g], E, 'Inspección diaria de equipos');
  }
  function nombreXlsx(obra, mes){
    var t = 'Inspeccion diaria de equipos - ' + String(obra || 'obra') + ' - ' + String(mes || '');
    try{ t = t.normalize('NFD').replace(/[̀-ͯ]/g, ''); }catch(_n){}
    return t.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 120) + '.xlsx';
  }

  return { RES:RES, ROL:ROL, DIARIOS:DIARIOS, esDiario:esDiario, limpiarChecklist:limpiarChecklist,
           res:res, faltan:faltan, completa:completa, faltanTxt:faltanTxt, cuenta:cuenta, fotosDe:fotosDe, OBS:OBS, obsAb:obsAb, obsUlt:obsUlt, MIN_FOTOS:MIN_FOTOS, faltaFoto:faltaFoto,
           cargarFotos:cargarFotos, pdf:pdf, nombrePDF:nombrePDF, xlsxMes:xlsxMes, nombreXlsx:nombreXlsx, dma:dma, horaDe:horaDe, fechaFirma:fechaFirma, libT:libT };
})();
/* las cuatro señales de la NTP de los carteles de equipos (de senales-ntp.js, tal cual) */
var EQ_SENAL_SVG = {"extintor": "<g transform=\"scale(1.04)\"><path fill=\"#D9261C\" fill-rule=\"evenodd\" d=\"M5.6 5.6L90.6 5.6L90.6 90.6L5.6 90.6\"/><path fill=\"#FFFFFF\" fill-rule=\"evenodd\" d=\"M65.8 9C62.5 9.5 59.1 10.4 55.7 11.5L49.7 14.6C48.8 15.1 48.4 15.7 48.2 16.4L46.2 16.4L46.2 14.9L42.7 14.9L42.7 16.1C22.5 19.6 17.8 29.5 23.3 43.6C27.3 53 30.6 61.8 32.6 69.7L31.5 69.7L31.5 73.2L32.4 73.2L32.4 74.9L31.2 74.9L31.2 78.9L36.7 78.9L36.7 83.6C36.7 85.6 38.5 87.2 40.8 87.2L51 87.2L61.1 87.2C63.4 87.2 65.3 85.6 65.3 83.6L65.3 29.1C65.3 26.2 59.1 24.1 56.5 23.2C54.9 22.6 54.5 20.8 54.5 18.5L53.5 18.5C53.5 18.1 53.6 17.7 53.8 17.3C54.8 17.2 55.2 17.2 56.2 17.5C56.4 17.8 56.8 17.9 57.2 18C58.1 18.1 58.7 17.8 59.5 17.7C60.7 17.6 60.9 18.1 61.9 18.2C63 18.3 63.5 17.8 64.5 17.9C65.5 18 66 18.7 66.8 18.8C67.7 18.9 68 18.3 68.9 18.5C69.5 18.7 70 19 70.7 18.6C67.6 16.3 61.9 15.5 55.1 15.2C55.3 14.4 56 13.6 56.8 13.1C59.3 11.9 62 10.9 65.4 9.9C67.1 10 67.2 9 65.8 9M42.7 18.1L42.7 19.1L46.2 19.1L46.2 17.7L48.3 17.7C48.3 17.9 48.4 18.2 48.5 18.5L47.5 18.5C47.5 20.8 47.1 22.6 45.5 23.2C42.9 24.1 36.7 26.2 36.7 29.1L36.7 74.9L34.7 74.9L34.7 73.2L35.6 73.2L35.6 69.7L34.4 69.7C34.4 62 29.8 54.6 25.7 42.8C20.9 31 24.4 21.9 42.7 18.1\"/><path fill=\"#D9261C\" d=\"M51.1 13.9H51.1V14.8H51.1ZM51.1 13.9C52 13.9 53 14.3 53.6 15L53 15.6C52.5 15.1 51.8 14.8 51.1 14.8L51.1 13.9M53.6 15C54.3 15.7 54.7 16.6 54.7 17.6L53.8 17.6C53.8 16.8 53.5 16.1 53 15.6L53.6 15M54.7 17.6L54.7 17.6L53.8 17.6L53.8 17.6L54.7 17.6L54.7 17.6L53.8 17.6L53.8 17.6L54.7 17.6C54.7 18.6 54.3 19.4 53.6 20.1L53 19.5C53.5 19 53.8 18.3 53.8 17.6L54.7 17.6M53.6 20.1C53 20.8 52 21.2 51.1 21.2L51.1 20.3C51.8 20.3 52.5 20 53 19.5L53.6 20.1M51.1 20.3H51.1V21.2H51.1ZM51.1 20.3H51.1V21.2H51.1ZM51.1 21.2C50.1 21.2 49.2 20.8 48.5 20.1L49.1 19.5C49.6 20 50.3 20.3 51.1 20.3L51.1 21.2M48.5 20.1C47.9 19.4 47.5 18.6 47.5 17.6L48.3 17.6C48.3 18.3 48.6 19 49.1 19.5L48.5 20.1M47.5 17.6L47.5 17.6L48.3 17.6L48.3 17.6L47.5 17.6L47.5 17.6L48.3 17.6L48.3 17.6L47.5 17.6C47.5 16.6 47.9 15.7 48.5 15L49.1 15.6C48.6 16.1 48.3 16.8 48.3 17.6L47.5 17.6M48.5 15C49.2 14.3 50.1 13.9 51.1 13.9L51.1 14.8C50.3 14.8 49.6 15.1 49.1 15.6L48.5 15M51.1 13.9L51.1 13.9L51.1 14.8L51.1 14.8\"/><path fill=\"#FFFFFF\" fill-rule=\"evenodd\" d=\"M51.1 14.4C52.8 14.4 54.2 15.8 54.2 17.6C54.2 19.3 52.8 20.7 51.1 20.7C49.3 20.7 47.9 19.3 47.9 17.6C47.9 15.8 49.3 14.4 51.1 14.4\"/><path fill=\"#D9261C\" fill-rule=\"evenodd\" d=\"M51.1 15C52.5 15 53.6 16.1 53.6 17.6C53.6 18.8 52.8 19.8 51.7 20L51.1 15.8L50.5 20C49.4 19.8 48.5 18.8 48.5 17.6C48.5 16.1 49.7 15 51.1 15\"/><path fill=\"none\" stroke=\"#1F1A17\" stroke-width=\"1\" stroke-linejoin=\"round\" d=\"M2.7 2.7H93.4V93.4H2.7Z\"/></g>", "lavaojos-de-emergencia": "<g transform=\"scale(1.04)\"><path fill=\"#009645\" fill-rule=\"evenodd\" d=\"M5.6 5.6L90.6 5.6L90.6 90.6L5.6 90.6\"/><path fill=\"#FFFFFF\" fill-rule=\"evenodd\" d=\"M28.8 74.8L38.1 74.8L42.3 74.8L51.6 74.8C52.6 74.8 52.8 75.4 52.5 76.9C51.8 79.9 48.6 81.8 45.4 81.8L43.5 81.8L43.5 88.7L36.9 88.7L36.9 81.8L35.1 81.8C31.8 81.8 28.6 79.9 28 76.9C27.7 75.4 27.8 74.8 28.8 74.8\"/><path fill=\"#FFFFFF\" fill-rule=\"evenodd\" d=\"M28.7 70.2C29.2 70.2 29.7 70.7 29.7 71.2C29.7 71.8 29.2 72.2 28.7 72.2C28.1 72.2 27.7 71.8 27.7 71.2C27.7 70.7 28.1 70.2 28.7 70.2M32.5 70.2C33.1 70.2 33.5 70.7 33.5 71.2C33.5 71.8 33.1 72.2 32.5 72.2C32 72.2 31.6 71.8 31.6 71.2C31.6 70.7 32 70.2 32.5 70.2M36.4 70.2C37 70.2 37.4 70.7 37.4 71.2C37.4 71.8 37 72.2 36.4 72.2C35.9 72.2 35.4 71.8 35.4 71.2C35.4 70.7 35.9 70.2 36.4 70.2M40.3 70.2C40.8 70.2 41.3 70.7 41.3 71.2C41.3 71.8 40.8 72.2 40.3 72.2C39.8 72.2 39.3 71.8 39.3 71.2C39.3 70.7 39.8 70.2 40.3 70.2M44.2 70.2C44.7 70.2 45.2 70.7 45.2 71.2C45.2 71.8 44.7 72.2 44.2 72.2C43.6 72.2 43.2 71.8 43.2 71.2C43.2 70.7 43.6 70.2 44.2 70.2M48 70.2C48.6 70.2 49 70.7 49 71.2C49 71.8 48.6 72.2 48 72.2C47.5 72.2 47 71.8 47 71.2C47 70.7 47.5 70.2 48 70.2M51.9 70.2C52.5 70.2 52.9 70.7 52.9 71.2C52.9 71.8 52.5 72.2 51.9 72.2C51.4 72.2 50.9 71.8 50.9 71.2C50.9 70.7 51.4 70.2 51.9 70.2M28.4 66.7C29 66.7 29.4 67.1 29.4 67.7C29.4 68.2 29 68.6 28.4 68.6C27.9 68.6 27.4 68.2 27.4 67.7C27.4 67.1 27.9 66.7 28.4 66.7M32.5 66.7C33.1 66.7 33.5 67.1 33.5 67.7C33.5 68.2 33.1 68.6 32.5 68.6C32 68.6 31.6 68.2 31.6 67.7C31.6 67.1 32 66.7 32.5 66.7M36.4 66.7C37 66.7 37.4 67.1 37.4 67.7C37.4 68.2 37 68.6 36.4 68.6C35.9 68.6 35.4 68.2 35.4 67.7C35.4 67.1 35.9 66.7 36.4 66.7M40.3 66.7C40.8 66.7 41.3 67.1 41.3 67.7C41.3 68.2 40.8 68.6 40.3 68.6C39.8 68.6 39.3 68.2 39.3 67.7C39.3 67.1 39.8 66.7 40.3 66.7M44.2 66.7C44.7 66.7 45.2 67.1 45.2 67.7C45.2 68.2 44.7 68.6 44.2 68.6C43.6 68.6 43.2 68.2 43.2 67.7C43.2 67.1 43.6 66.7 44.2 66.7M48 66.7C48.6 66.7 49 67.1 49 67.7C49 68.2 48.6 68.6 48 68.6C47.5 68.6 47 68.2 47 67.7C47 67.1 47.5 66.7 48 66.7M52.1 66.7C52.6 66.7 53.1 67.1 53.1 67.7C53.1 68.2 52.6 68.6 52.1 68.6C51.5 68.6 51.1 68.2 51.1 67.7C51.1 67.1 51.5 66.7 52.1 66.7M27.9 63.1C28.5 63.1 28.9 63.5 28.9 64C28.9 64.6 28.5 65 27.9 65C27.4 65 26.9 64.6 26.9 64C26.9 63.5 27.4 63.1 27.9 63.1M32.3 63.1C32.8 63.1 33.3 63.5 33.3 64C33.3 64.6 32.8 65 32.3 65C31.7 65 31.3 64.6 31.3 64C31.3 63.5 31.7 63.1 32.3 63.1M36.4 63.1C37 63.1 37.4 63.5 37.4 64C37.4 64.6 37 65 36.4 65C35.9 65 35.4 64.6 35.4 64C35.4 63.5 35.9 63.1 36.4 63.1M40.3 63.1C40.8 63.1 41.3 63.5 41.3 64C41.3 64.6 40.8 65 40.3 65C39.8 65 39.3 64.6 39.3 64C39.3 63.5 39.8 63.1 40.3 63.1M44.2 63.1C44.7 63.1 45.2 63.5 45.2 64C45.2 64.6 44.7 65 44.2 65C43.6 65 43.2 64.6 43.2 64C43.2 63.5 43.6 63.1 44.2 63.1M48.3 63.1C48.9 63.1 49.3 63.5 49.3 64C49.3 64.6 48.9 65 48.3 65C47.8 65 47.3 64.6 47.3 64C47.3 63.5 47.8 63.1 48.3 63.1M52.5 63.1C53.1 63.1 53.5 63.5 53.5 64C53.5 64.6 53.1 65 52.5 65C52 65 51.5 64.6 51.5 64C51.5 63.5 52 63.1 52.5 63.1M27.3 59.5C27.9 59.5 28.3 59.9 28.3 60.5C28.3 61 27.9 61.5 27.3 61.5C26.8 61.5 26.3 61 26.3 60.5C26.3 59.9 26.8 59.5 27.3 59.5M31.8 59.5C32.4 59.5 32.8 59.9 32.8 60.5C32.8 61 32.4 61.5 31.8 61.5C31.3 61.5 30.8 61 30.8 60.5C30.8 59.9 31.3 59.5 31.8 59.5M36.4 59.5C37 59.5 37.4 59.9 37.4 60.5C37.4 61 37 61.5 36.4 61.5C35.9 61.5 35.4 61 35.4 60.5C35.4 59.9 35.9 59.5 36.4 59.5M40.3 59.5C40.8 59.5 41.3 59.9 41.3 60.5C41.3 61 40.8 61.5 40.3 61.5C39.8 61.5 39.3 61 39.3 60.5C39.3 59.9 39.8 59.5 40.3 59.5M44.2 59.5C44.7 59.5 45.2 59.9 45.2 60.5C45.2 61 44.7 61.5 44.2 61.5C43.6 61.5 43.2 61 43.2 60.5C43.2 59.9 43.6 59.5 44.2 59.5M48.6 59.5C49.1 59.5 49.6 59.9 49.6 60.5C49.6 61 49.1 61.5 48.6 61.5C48 61.5 47.6 61 47.6 60.5C47.6 59.9 48 59.5 48.6 59.5M53.2 59.5C53.8 59.5 54.2 59.9 54.2 60.5C54.2 61 53.8 61.5 53.2 61.5C52.7 61.5 52.2 61 52.2 60.5C52.2 59.9 52.7 59.5 53.2 59.5M26.4 55.9C27 55.9 27.4 56.3 27.4 56.9C27.4 57.4 27 57.9 26.4 57.9C25.9 57.9 25.4 57.4 25.4 56.9C25.4 56.3 25.9 55.9 26.4 55.9M31.4 55.9C32 55.9 32.4 56.3 32.4 56.9C32.4 57.4 32 57.9 31.4 57.9C30.9 57.9 30.4 57.4 30.4 56.9C30.4 56.3 30.9 55.9 31.4 55.9M36.4 55.9C37 55.9 37.4 56.3 37.4 56.9C37.4 57.4 37 57.9 36.4 57.9C35.9 57.9 35.4 57.4 35.4 56.9C35.4 56.3 35.9 55.9 36.4 55.9M40.3 55.9C40.8 55.9 41.3 56.3 41.3 56.9C41.3 57.4 40.8 57.9 40.3 57.9C39.8 57.9 39.3 57.4 39.3 56.9C39.3 56.3 39.8 55.9 40.3 55.9M44.2 55.9C44.7 55.9 45.2 56.3 45.2 56.9C45.2 57.4 44.7 57.9 44.2 57.9C43.6 57.9 43.2 57.4 43.2 56.9C43.2 56.3 43.6 55.9 44.2 55.9M49 55.9C49.5 55.9 50 56.3 50 56.9C50 57.4 49.5 57.9 49 57.9C48.4 57.9 48 57.4 48 56.9C48 56.3 48.4 55.9 49 55.9M54 55.9C54.5 55.9 55 56.3 55 56.9C55 57.4 54.5 57.9 54 57.9C53.5 57.9 53 57.4 53 56.9C53 56.3 53.5 55.9 54 55.9M25.4 52.3C25.9 52.3 26.4 52.7 26.4 53.3C26.4 53.8 25.9 54.3 25.4 54.3C24.9 54.3 24.4 53.8 24.4 53.3C24.4 52.7 24.9 52.3 25.4 52.3M30.9 52.3C31.4 52.3 31.9 52.7 31.9 53.3C31.9 53.8 31.4 54.3 30.9 54.3C30.4 54.3 29.9 53.8 29.9 53.3C29.9 52.7 30.4 52.3 30.9 52.3M36.4 52.3C37 52.3 37.4 52.7 37.4 53.3C37.4 53.8 37 54.3 36.4 54.3C35.9 54.3 35.4 53.8 35.4 53.3C35.4 52.7 35.9 52.3 36.4 52.3M40.3 52.3C40.8 52.3 41.3 52.7 41.3 53.3C41.3 53.8 40.8 54.3 40.3 54.3C39.8 54.3 39.3 53.8 39.3 53.3C39.3 52.7 39.8 52.3 40.3 52.3M44.2 52.3C44.7 52.3 45.2 52.7 45.2 53.3C45.2 53.8 44.7 54.3 44.2 54.3C43.6 54.3 43.2 53.8 43.2 53.3C43.2 52.7 43.6 52.3 44.2 52.3M49.6 52.3C50.1 52.3 50.6 52.7 50.6 53.3C50.6 53.8 50.1 54.3 49.6 54.3C49 54.3 48.6 53.8 48.6 53.3C48.6 52.7 49 52.3 49.6 52.3M55.1 52.3C55.6 52.3 56.1 52.7 56.1 53.3C56.1 53.8 55.6 54.3 55.1 54.3C54.5 54.3 54.1 53.8 54.1 53.3C54.1 52.7 54.5 52.3 55.1 52.3M24.2 48.7C24.7 48.7 25.2 49.1 25.2 49.7C25.2 50.2 24.7 50.7 24.2 50.7C23.6 50.7 23.2 50.2 23.2 49.7C23.2 49.1 23.6 48.7 24.2 48.7M30.4 48.7C30.9 48.7 31.3 49.1 31.3 49.7C31.3 50.2 30.9 50.7 30.4 50.7C29.8 50.7 29.4 50.2 29.4 49.7C29.4 49.1 29.8 48.7 30.4 48.7M36.4 48.7C37 48.7 37.4 49.1 37.4 49.7C37.4 50.2 37 50.7 36.4 50.7C35.9 50.7 35.4 50.2 35.4 49.7C35.4 49.1 35.9 48.7 36.4 48.7M40.3 48.7C40.8 48.7 41.3 49.1 41.3 49.7C41.3 50.2 40.8 50.7 40.3 50.7C39.8 50.7 39.3 50.2 39.3 49.7C39.3 49.1 39.8 48.7 40.3 48.7M44.2 48.7C44.7 48.7 45.2 49.1 45.2 49.7C45.2 50.2 44.7 50.7 44.2 50.7C43.6 50.7 43.2 50.2 43.2 49.7C43.2 49.1 43.6 48.7 44.2 48.7M50.2 48.7C50.8 48.7 51.2 49.1 51.2 49.7C51.2 50.2 50.8 50.7 50.2 50.7C49.6 50.7 49.2 50.2 49.2 49.7C49.2 49.1 49.6 48.7 50.2 48.7M56.4 48.7C56.9 48.7 57.4 49.1 57.4 49.7C57.4 50.2 56.9 50.7 56.4 50.7C55.8 50.7 55.4 50.2 55.4 49.7C55.4 49.1 55.8 48.7 56.4 48.7M22.7 45.1C23.2 45.1 23.7 45.5 23.7 46.1C23.7 46.6 23.2 47.1 22.7 47.1C22.1 47.1 21.7 46.6 21.7 46.1C21.7 45.5 22.1 45.1 22.7 45.1M29.5 45.1C30.1 45.1 30.5 45.5 30.5 46.1C30.5 46.6 30.1 47.1 29.5 47.1C29 47.1 28.5 46.6 28.5 46.1C28.5 45.5 29 45.1 29.5 45.1M36.4 45.1C37 45.1 37.4 45.5 37.4 46.1C37.4 46.6 37 47.1 36.4 47.1C35.9 47.1 35.4 46.6 35.4 46.1C35.4 45.5 35.9 45.1 36.4 45.1M40.3 45.1C40.8 45.1 41.3 45.5 41.3 46.1C41.3 46.6 40.8 47.1 40.3 47.1C39.8 47.1 39.3 46.6 39.3 46.1C39.3 45.5 39.8 45.1 40.3 45.1M44.2 45.1C44.7 45.1 45.2 45.5 45.2 46.1C45.2 46.6 44.7 47.1 44.2 47.1C43.6 47.1 43.2 46.6 43.2 46.1C43.2 45.5 43.6 45.1 44.2 45.1M51 45.1C51.5 45.1 51.9 45.5 51.9 46.1C51.9 46.6 51.5 47.1 51 47.1C50.4 47.1 50 46.6 50 46.1C50 45.5 50.4 45.1 51 45.1M57.8 45.1C58.4 45.1 58.8 45.5 58.8 46.1C58.8 46.6 58.4 47.1 57.8 47.1C57.3 47.1 56.8 46.6 56.8 46.1C56.8 45.5 57.3 45.1 57.8 45.1M28.7 41.5C29.2 41.5 29.7 41.9 29.7 42.5C29.7 43 29.2 43.5 28.7 43.5C28.1 43.5 27.7 43 27.7 42.5C27.7 41.9 28.1 41.5 28.7 41.5M21 41.5C21.5 41.5 22 41.9 22 42.5C22 43 21.5 43.5 21 43.5C20.4 43.5 20 43 20 42.5C20 41.9 20.4 41.5 21 41.5M36.4 41.5C37 41.5 37.4 41.9 37.4 42.5C37.4 43 37 43.5 36.4 43.5C35.9 43.5 35.4 43 35.4 42.5C35.4 41.9 35.9 41.5 36.4 41.5M40.3 41.5C40.8 41.5 41.3 41.9 41.3 42.5C41.3 43 40.8 43.5 40.3 43.5C39.8 43.5 39.3 43 39.3 42.5C39.3 41.9 39.8 41.5 40.3 41.5M44.2 41.5C44.7 41.5 45.2 41.9 45.2 42.5C45.2 43 44.7 43.5 44.2 43.5C43.6 43.5 43.2 43 43.2 42.5C43.2 41.9 43.6 41.5 44.2 41.5M59.5 41.5C60.1 41.5 60.5 41.9 60.5 42.5C60.5 43 60.1 43.5 59.5 43.5C59 43.5 58.6 43 58.6 42.5C58.6 41.9 59 41.5 59.5 41.5M51.7 41.5C52.3 41.5 52.7 41.9 52.7 42.5C52.7 43 52.3 43.5 51.7 43.5C51.2 43.5 50.7 43 50.7 42.5C50.7 41.9 51.2 41.5 51.7 41.5M27.7 37.9C28.2 37.9 28.7 38.3 28.7 38.9C28.7 39.4 28.2 39.9 27.7 39.9C27.1 39.9 26.7 39.4 26.7 38.9C26.7 38.3 27.1 37.9 27.7 37.9M19 37.9C19.5 37.9 20 38.3 20 38.9C20 39.4 19.5 39.9 19 39.9C18.4 39.9 18 39.4 18 38.9C18 38.3 18.4 37.9 19 37.9M61.5 37.9C62 37.9 62.5 38.3 62.5 38.9C62.5 39.4 62 39.9 61.5 39.9C61 39.9 60.5 39.4 60.5 38.9C60.5 38.3 61 37.9 61.5 37.9M52.8 37.9C53.4 37.9 53.8 38.3 53.8 38.9C53.8 39.4 53.4 39.9 52.8 39.9C52.3 39.9 51.8 39.4 51.8 38.9C51.8 38.3 52.3 37.9 52.8 37.9M16.8 34.3C17.3 34.3 17.8 34.7 17.8 35.3C17.8 35.8 17.3 36.3 16.8 36.3C16.2 36.3 15.8 35.8 15.8 35.3C15.8 34.7 16.2 34.3 16.8 34.3M63.7 34.3C64.3 34.3 64.7 34.7 64.7 35.3C64.7 35.8 64.3 36.3 63.7 36.3C63.2 36.3 62.8 35.8 62.8 35.3C62.8 34.7 63.2 34.3 63.7 34.3M14.2 30.7C14.7 30.7 15.2 31.1 15.2 31.7C15.2 32.2 14.7 32.7 14.2 32.7C13.6 32.7 13.2 32.2 13.2 31.7C13.2 31.1 13.6 30.7 14.2 30.7M66.3 30.7C66.8 30.7 67.3 31.1 67.3 31.7C67.3 32.2 66.8 32.7 66.3 32.7C65.7 32.7 65.3 32.2 65.3 31.7C65.3 31.1 65.7 30.7 66.3 30.7\"/><path fill=\"#FFFFFF\" fill-rule=\"evenodd\" d=\"M69.3 15.8L74.9 15.8L74.9 10L80.5 10L80.5 15.8L86.2 15.8L86.2 21.6L80.5 21.6L80.5 27.3L74.9 27.3L74.9 21.6L69.3 21.6\"/><path fill=\"#FFFFFF\" d=\"M40.2 19.9H40.2V22.7H40.2ZM40.2 19.9C46.4 19.9 52.1 21.1 56.2 22.7L55.1 25.4C51.3 23.9 46 22.7 40.2 22.7L40.2 19.9M56.2 22.7C60.7 24.5 63.5 26.9 63.5 28.8L60.6 28.8C60.6 28.1 58.5 26.7 55.1 25.4L56.2 22.7M63.5 28.8L63.5 28.8L60.6 28.8L60.6 28.8L63.5 28.8L63.5 28.9L60.6 28.9L60.6 28.8L63.5 28.8M63.5 28.9L63.5 28.9L60.6 28.9L60.6 28.9L63.5 28.9C63.5 30.8 60.7 33.4 56.2 35.2L55.1 32.6C58.5 31.1 60.6 29.7 60.6 28.9L63.5 28.9M56.2 35.2C52.1 36.9 46.4 38.3 40.2 38.3L40.2 35.4C46 35.4 51.3 34.2 55.1 32.6L56.2 35.2M40.2 35.4H40.2V38.3H40.2ZM40.2 35.4H40.2V38.3H40.2ZM40.2 38.3C34 38.3 28.4 36.9 24.2 35.2L25.4 32.6C29.2 34.2 34.4 35.4 40.2 35.4L40.2 38.3M24.2 35.2C19.7 33.4 16.9 30.8 16.9 28.9L19.8 28.9C19.8 29.7 21.9 31.1 25.4 32.6L24.2 35.2M16.9 28.9L16.9 28.9L19.8 28.9L19.8 28.9L16.9 28.9L16.9 28.8L19.8 28.8L19.8 28.9L16.9 28.9M16.9 28.8L16.9 28.8L19.8 28.8L19.8 28.8L16.9 28.8C16.9 26.9 19.8 24.5 24.3 22.7L25.3 25.4C21.9 26.7 19.8 28.1 19.8 28.8L16.9 28.8M24.3 22.7C28.4 21.1 34 19.9 40.2 19.9L40.2 22.7C34.4 22.7 29.1 23.9 25.3 25.4L24.3 22.7M40.2 19.9L40.2 19.9L40.2 22.7L40.2 22.7\"/><path fill=\"#FFFFFF\" d=\"M40.2 20H40.2V22.9H40.2ZM40.2 20C42.3 20 44.1 20.8 45.5 22.2L43.5 24.2C42.6 23.4 41.5 22.9 40.2 22.9L40.2 20M45.5 22.2C46.8 23.5 47.7 25.4 47.7 27.4L44.8 27.4C44.8 26.2 44.3 25 43.5 24.2L45.5 22.2M47.7 27.4L47.7 27.4L44.8 27.4L44.8 27.4L47.7 27.4L47.7 27.4L44.8 27.4L44.8 27.4L47.7 27.4C47.7 29.5 46.8 31.4 45.5 32.7L43.5 30.7C44.3 29.8 44.8 28.7 44.8 27.4L47.7 27.4M45.5 32.7C44.1 34 42.3 34.9 40.2 34.9L40.2 32C41.5 32 42.6 31.5 43.5 30.7L45.5 32.7M40.2 32H40.2V34.9H40.2ZM40.2 32H40.2V34.9H40.2ZM40.2 34.9C38.2 34.9 36.3 34 35 32.7L37 30.7C37.8 31.5 39 32 40.2 32L40.2 34.9M35 32.7C33.6 31.4 32.8 29.5 32.8 27.4L35.6 27.4C35.6 28.7 36.2 29.8 37 30.7L35 32.7M32.8 27.4L32.8 27.4L35.6 27.4L35.6 27.4L32.8 27.4L32.8 27.4L35.6 27.4L35.6 27.4L32.8 27.4C32.8 25.4 33.6 23.5 35 22.2L37 24.2C36.2 25 35.6 26.2 35.6 27.4L32.8 27.4M35 22.2C36.3 20.8 38.2 20 40.2 20L40.2 22.9C39 22.9 37.8 23.4 37 24.2L35 22.2M40.2 20L40.2 20L40.2 22.9L40.2 22.9\"/><path fill=\"none\" stroke=\"#1F1A17\" stroke-width=\"1\" stroke-linejoin=\"round\" d=\"M2.7 2.7H93.4V93.4H2.7Z\"/></g>", "camilla": "<g transform=\"scale(1.04)\"><path fill=\"#009645\" fill-rule=\"evenodd\" d=\"M5.6 5.6L90.6 5.6L90.6 90.6L5.6 90.6\"/><path fill=\"#FFFFFF\" fill-rule=\"evenodd\" d=\"M57 24.3L66.4 24.3L66.4 14.6L75.9 14.6L75.9 24.3L85.3 24.3L85.3 34L75.9 34L75.9 43.6L66.4 43.6L66.4 34L57 34\"/><path fill=\"#FFFFFF\" fill-rule=\"evenodd\" d=\"M80.9 54.9L80.9 77.5L85.3 77.5L85.3 79.3L10.8 79.3L10.8 77.5L15.2 77.5L15.2 54.9L10.8 54.9L10.8 53.1L85.3 53.1L85.3 54.9\"/><path fill=\"#009645\" fill-rule=\"evenodd\" d=\"M51.4 56.1C52.9 56.1 53.6 56.8 53.6 58C53.6 59.3 52.9 60 51.4 60L36.1 60L36.1 60.9L72.9 60.9C74.5 60.9 75.2 61.7 75.2 63.2C75.2 64.8 74.5 65.6 72.9 65.6L51.1 65.6L51.1 66.8L72.9 66.8C74.5 66.8 75.2 67.6 75.2 69.2C75.2 70.7 74.5 71.5 72.9 71.5L36.1 71.5L36.1 72.4L51.4 72.4C52.9 72.4 53.6 73.1 53.6 74.3C53.6 75.6 52.9 76.3 51.4 76.3L33.8 76.3C31 76.3 29.6 74.5 29.6 71L29.6 61.3C29.6 57.9 31 56.1 33.8 56.1L51.4 56.1M20 66.2C20 63.7 22 61.7 24.5 61.7C26.9 61.7 29 63.7 29 66.2C29 68.7 26.9 70.7 24.5 70.7C22 70.7 20 68.7 20 66.2\"/><path fill=\"none\" stroke=\"#1F1A17\" stroke-width=\"1\" stroke-linejoin=\"round\" d=\"M2.7 2.7H93.4V93.4H2.7Z\"/></g>", "primeros-auxilios": "<g transform=\"scale(1.04)\"><path fill=\"#009645\" fill-rule=\"evenodd\" d=\"M5.6 5.6L90.6 5.6L90.6 90.6L5.6 90.6\"/><path fill=\"#FFFFFF\" fill-rule=\"evenodd\" d=\"M37.4 37.4L16 37.4L16 58.8L37.4 58.8L37.4 80.2L58.8 80.2L58.8 58.8L80.2 58.8L80.2 37.4L58.8 37.4L58.8 16L37.4 16\"/><path fill=\"none\" stroke=\"#1F1A17\" stroke-width=\"1\" stroke-linejoin=\"round\" d=\"M2.7 2.7H93.4V93.4H2.7Z\"/></g>"};
