/* ═══════════════════════════════════════════════════════════════════════════
   OBRASST · PORTAL WEB · El motor del editor de PDF (30/12/2026)
   Marcelo: «cuando tú abres un archivo con Nitro puedes colocar editar y, como es un PDF, literal puedes agarrar un texto y editarlo,
   borrarlo, moverlo, cambiarlo, cambiar de color, resaltarlo… igual que Nitro».
   Aquí NO se tapa ni se escribe encima: se lee el contenido de la hoja (el «content stream»), se reconoce cada texto, imagen, línea y
   recuadro que el PDF ya trae, y al cambiar algo ese pedazo se quita de verdad y se vuelve a escribir con su nueva forma, usando la misma
   letra del documento cuando tiene los caracteres que hacen falta. El PDF sigue siendo un PDF (texto que se busca y se copia).
   No toca la pantalla: la pantalla es pdf-editor.js. Usa pdf-lib (portal/pdflib).
   ═══════════════════════════════════════════════════════════════════════════ */
(function(G){
  'use strict';
  function L(){ return G.PDFLib; }

  /* ── matrices [a b c d e f], punto en fila: primero m, después n ── */
  function mul(m, n){ return [m[0]*n[0]+m[1]*n[2], m[0]*n[1]+m[1]*n[3], m[2]*n[0]+m[3]*n[2], m[2]*n[1]+m[3]*n[3], m[4]*n[0]+m[5]*n[2]+n[4], m[4]*n[1]+m[5]*n[3]+n[5]]; }
  function inv(m){ var d = m[0]*m[3] - m[1]*m[2]; if(!d || !isFinite(d)) return null; return [m[3]/d, -m[1]/d, -m[2]/d, m[0]/d, (m[2]*m[5]-m[3]*m[4])/d, (m[1]*m[4]-m[0]*m[5])/d]; }
  function pto(m, x, y){ return [x*m[0]+y*m[2]+m[4], x*m[1]+y*m[3]+m[5]]; }
  var ID = [1, 0, 0, 1, 0, 0];
  function esId(m){ return !m || (Math.abs(m[0]-1) < 1e-7 && Math.abs(m[1]) < 1e-7 && Math.abs(m[2]) < 1e-7 && Math.abs(m[3]-1) < 1e-7 && Math.abs(m[4]) < 1e-6 && Math.abs(m[5]) < 1e-6); }
  function num(x){ if(!isFinite(x)) return '0'; var s = x.toFixed(5); if(s.indexOf('.') > -1) s = s.replace(/0+$/, '').replace(/\.$/, ''); return s === '-0' || s === '' ? '0' : s; }
  function mtx(m){ return m.map(num).join(' '); }
  function caja(q){ var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; q.forEach(function(p){ if(p[0] < x0) x0 = p[0]; if(p[0] > x1) x1 = p[0]; if(p[1] < y0) y0 = p[1]; if(p[1] > y1) y1 = p[1]; }); return [x0, y0, x1, y1]; }
  function cruza(a, b){ return [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])]; }
  function rgbDe(hex){ var h = String(hex || '#000000').replace('#', ''); if(h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2]; var n = parseInt(h, 16) || 0; return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
  function hexDe(c){ return '#' + c.map(function(v){ var s = Math.max(0, Math.min(255, Math.round(v * 255))).toString(16); return s.length < 2 ? '0' + s : s; }).join(''); }
  function b2s(u8){ var out = [], i, P = 8192; for(i = 0; i < u8.length; i += P) out.push(String.fromCharCode.apply(null, u8.subarray(i, i + P))); return out.join(''); }
  function s2b(s){ var n = s.length, u = new Uint8Array(n); for(var i = 0; i < n; i++) u[i] = s.charCodeAt(i) & 255; return u; }
  function aHex(s){ var h = '', i, c; for(i = 0; i < s.length; i++){ c = s.charCodeAt(i).toString(16); h += c.length < 2 ? '0' + c : c; } return h; }

  /* ══ LEER EL CONTENIDO · cada operador con sus datos y el lugar exacto donde está escrito ══ */
  var ESP = {}, DEL = {};
  '\x00\t\n\f\r '.split('').forEach(function(c){ ESP[c] = 1; DEL[c] = 1; });
  '()<>[]{}/%'.split('').forEach(function(c){ DEL[c] = 1; });
  function recorre(s, fn){
    var i = 0, N = s.length, args = [], pos = [], ini0 = -1;
    function salta(){ while(i < N){ var c = s[i]; if(ESP[c]) i++; else if(c === '%'){ while(i < N && s[i] !== '\n' && s[i] !== '\r') i++; } else break; } }
    function cadena(){
      var out = [], prof = 1; i++;
      while(i < N){
        var c = s[i++];
        if(c === '\\'){ var d = s[i++];
          if(d === 'n') out.push('\n'); else if(d === 'r') out.push('\r'); else if(d === 't') out.push('\t'); else if(d === 'b') out.push('\b'); else if(d === 'f') out.push('\f');
          else if(d >= '0' && d <= '7'){ var o = d; while(o.length < 3 && s[i] >= '0' && s[i] <= '7') o += s[i++]; out.push(String.fromCharCode(parseInt(o, 8) & 255)); }
          else if(d === '\r'){ if(s[i] === '\n') i++; } else if(d === '\n'){ } else if(d !== undefined) out.push(d);
        } else if(c === '('){ prof++; out.push(c); }
        else if(c === ')'){ if(--prof === 0) break; out.push(c); }
        else out.push(c);
      }
      return out.join('');
    }
    function valor(){
      salta(); if(i >= N) return undefined;
      var c = s[i], a;
      if(c === '('){ return { s: cadena() }; }
      if(c === '/'){ a = ++i; while(i < N && !DEL[s[i]]) i++; return { n: s.slice(a, i) }; }
      if(c === '<'){
        if(s[i + 1] === '<'){ i += 2; var D = {}, k; for(;;){ salta(); if(i >= N) break; if(s[i] === '>'){ i += 2; break; } k = valor(); if(k === undefined) break; var v = valor(); if(k && k.n) D[k.n] = v; } return { d: D }; }
        a = i + 1; while(i < N && s[i] !== '>') i++; var hx = s.slice(a, i++).replace(/[^0-9a-fA-F]/g, ''); if(hx.length & 1) hx += '0'; var o2 = []; for(var h = 0; h < hx.length; h += 2) o2.push(String.fromCharCode(parseInt(hx.substr(h, 2), 16))); return { s: o2.join('') };
      }
      if(c === '['){ i++; var A = []; for(;;){ salta(); if(i >= N) break; if(s[i] === ']'){ i++; break; } var e = valor(); if(e === undefined) break; A.push(e); } return { a: A }; }
      if(c === ']' || c === '>' || c === ')' || c === '{' || c === '}'){ i++; return { raro: c }; }
      a = i; while(i < N && !DEL[s[i]]) i++;
      var t = s.slice(a, i);
      if(/^[+-]*[0-9.]/.test(t)){ var x = parseFloat(t.replace(/^[+-]*-/, '-').replace(/^\++/, '')); return isNaN(x) ? 0 : x; }
      if(t === 'true' || t === 'false' || t === 'null') return { p: t };
      return { op: t };
    }
    while(i < N){
      salta(); if(i >= N) break;
      var a0 = i, v = valor();
      if(v === undefined) break;
      if(v && v.op !== undefined){
        if(ini0 < 0) ini0 = a0;
        if(v.op === 'BI'){
          var D = {}; for(;;){ salta(); if(i >= N) break; var k = valor(); if(k && k.op === 'ID') break; if(k === undefined) break; var w = valor(); if(k && k.n) D[k.n] = w; }
          i++;   /* el blanco después de ID */
          var fin = -1, j = i;
          for(;;){ j = s.indexOf('EI', j); if(j < 0) break; if(ESP[s[j - 1]] && (j + 2 >= N || ESP[s[j + 2]])){ var cola = s.substr(j + 2, 24); if(/^[\x00\t\n\f\r -~]*$/.test(cola)){ fin = j + 2; break; } } j += 2; }
          i = fin < 0 ? N : fin;
          if(fn('BI', [{ d: D }], ini0, i, pos) === false) return;
        } else if(fn(v.op, args, ini0, i, pos) === false) return;
        args = []; pos = []; ini0 = -1;
      } else { if(ini0 < 0) ini0 = a0; args.push(v); pos.push([a0, i]); if(args.length > 60){ args.shift(); pos.shift(); } }
    }
  }

  /* ══ LAS LETRAS · qué carácter es cada código y cuánto mide ══ */
  var NOMG = null;
  function nomG(n){
    if(!NOMG){
      NOMG = {};
      'space exclam quotedbl numbersign dollar percent ampersand quotesingle parenleft parenright asterisk plus comma hyphen period slash zero one two three four five six seven eight nine colon semicolon less equal greater question at'.split(' ').forEach(function(x, i){ NOMG[x] = 32 + i; });
      'bracketleft backslash bracketright asciicircum underscore grave'.split(' ').forEach(function(x, i){ NOMG[x] = 91 + i; });
      'braceleft bar braceright asciitilde'.split(' ').forEach(function(x, i){ NOMG[x] = 123 + i; });
      ('exclamdown cent sterling currency yen brokenbar section dieresis copyright ordfeminine guillemotleft logicalnot softhyphen registered macron degree plusminus twosuperior threesuperior acute mu paragraph periodcentered cedilla onesuperior ordmasculine guillemotright onequarter onehalf threequarters questiondown ' +
       'Agrave Aacute Acircumflex Atilde Adieresis Aring AE Ccedilla Egrave Eacute Ecircumflex Edieresis Igrave Iacute Icircumflex Idieresis Eth Ntilde Ograve Oacute Ocircumflex Otilde Odieresis multiply Oslash Ugrave Uacute Ucircumflex Udieresis Yacute Thorn germandbls ' +
       'agrave aacute acircumflex atilde adieresis aring ae ccedilla egrave eacute ecircumflex edieresis igrave iacute icircumflex idieresis eth ntilde ograve oacute ocircumflex otilde odieresis divide oslash ugrave uacute ucircumflex udieresis yacute thorn ydieresis').split(' ').forEach(function(x, i){ NOMG[x] = 161 + i; });
      var ex = { bullet: 0x2022, endash: 0x2013, emdash: 0x2014, quoteleft: 0x2018, quoteright: 0x2019, quotedblleft: 0x201C, quotedblright: 0x201D, quotesinglbase: 0x201A, quotedblbase: 0x201E, ellipsis: 0x2026, Euro: 0x20AC, dotlessi: 0x131, OE: 0x152, oe: 0x153, Scaron: 0x160, scaron: 0x161, Zcaron: 0x17D, zcaron: 0x17E, Ydieresis: 0x178, florin: 0x192, perthousand: 0x2030, dagger: 0x2020, daggerdbl: 0x2021, trademark: 0x2122, minus: 0x2212, fraction: 0x2044, lessequal: 0x2264, greaterequal: 0x2265, notequal: 0x2260, infinity: 0x221E, summation: 0x2211, radical: 0x221A, approxequal: 0x2248, partialdiff: 0x2202, product: 0x220F, pi: 0x3C0, integral: 0x222B, Omega: 0x3A9, Delta: 0x394, lozenge: 0x25CA, guilsinglleft: 0x2039, guilsinglright: 0x203A, circumflex: 0x2C6, tilde: 0x2DC, breve: 0x2D8, dotaccent: 0x2D9, ring: 0x2DA, ogonek: 0x2DB, caron: 0x2C7, hungarumlaut: 0x2DD, Lslash: 0x141, lslash: 0x142, nbspace: 32, nonbreakingspace: 32, sfthyphen: 45, middot: 0xB7, checkmark: 0x2713, arrowright: 0x2192, arrowleft: 0x2190, arrowup: 0x2191, arrowdown: 0x2193, H18533: 0x25A0, filledbox: 0x25A0, square: 0x25A1, circle: 0x25CB };
      for(var k in ex) NOMG[k] = ex[k];
    }
    if(!n) return '';
    if(n === 'fi' || n === 'fl' || n === 'ff' || n === 'ffi' || n === 'ffl') return n;
    if(/^[A-Za-z]$/.test(n)) return n;
    if(NOMG[n]) return String.fromCharCode(NOMG[n]);
    var m = /^uni([0-9A-Fa-f]{4})/.exec(n) || /^u([0-9A-Fa-f]{4,6})$/.exec(n);
    if(m) return String.fromCodePoint(parseInt(m[1], 16));
    m = /^([A-Za-z]+)[._]/.exec(n); if(m && m[1] !== n) return nomG(m[1]);
    return '';
  }
  var TABS = {};
  function tabla(nom){
    if(TABS[nom]) return TABS[nom];
    var u = new Uint8Array(256), i, t = []; for(i = 0; i < 256; i++) u[i] = i;
    try{ var s = new TextDecoder(nom === 'mac' ? 'macintosh' : 'windows-1252').decode(u); for(i = 0; i < 256; i++) t.push(i < 32 ? '' : s[i]); }catch(_e){ for(i = 0; i < 256; i++) t.push(i < 32 ? '' : String.fromCharCode(i)); }
    if(nom === 'std'){ for(i = 127; i < 256; i++) t[i] = ''; t[39] = '’'; t[96] = '‘'; var x = { 161:'¡', 162:'¢', 163:'£', 164:'⁄', 165:'¥', 166:'ƒ', 167:'§', 168:'¤', 169:"'", 170:'“', 171:'«', 172:'‹', 173:'›', 174:'fi', 175:'fl', 177:'–', 178:'†', 179:'‡', 180:'·', 182:'¶', 183:'•', 184:'‚', 185:'„', 186:'”', 187:'»', 188:'…', 189:'‰', 191:'¿', 208:'—', 225:'Æ', 227:'ª', 232:'Ł', 233:'Ø', 234:'Œ', 235:'º', 241:'æ', 245:'ı', 248:'ł', 249:'ø', 250:'œ', 251:'ß' }; for(var k in x) t[k] = x[k]; }
    return TABS[nom] = t;
  }
  function limpiaU(u){ if(!u) return ''; return u.replace(/[\u00a0\u2000-\u200a\u202f]/g, ' ').replace(/\u00ad/g, '-').replace(/[\ufb00-\ufb04]/g, function(c){ return ['ff', 'fi', 'fl', 'ffi', 'ffl'][c.charCodeAt(0) - 0xfb00]; }).replace(/[\u0000-\u001f\u200b-\u200f\ufeff\ufffd]/g, ''); }
  function hexU(h){ var s = '', i; for(i = 0; i + 3 < h.length; i += 4) s += String.fromCharCode(parseInt(h.substr(i, 4), 16)); if(h.length === 2) s = String.fromCharCode(parseInt(h, 16)); return s; }
  function leeCMap(t){
    var M = {}, n = 0, m, r;
    var re = /beginbfchar([\s\S]*?)endbfchar/g;
    while((m = re.exec(t))){ var p = /<([0-9A-Fa-f\s]*)>\s*<([0-9A-Fa-f\s]*)>/g; while((r = p.exec(m[1]))){ M[parseInt(r[1], 16)] = hexU(r[2].replace(/\s/g, '')); n++; } }
    re = /beginbfrange([\s\S]*?)endbfrange/g;
    while((m = re.exec(t))){
      var q = /<([0-9A-Fa-f\s]+)>\s*<([0-9A-Fa-f\s]+)>\s*(?:<([0-9A-Fa-f\s]*)>|\[([^\]]*)\])/g;
      while((r = q.exec(m[1]))){
        var a = parseInt(r[1], 16), b = parseInt(r[2], 16), c; if(b - a > 65535) b = a + 65535;
        if(r[4] !== undefined){ var L4 = r[4].match(/<[^>]*>/g) || []; for(c = a; c <= b && c - a < L4.length; c++){ M[c] = hexU(L4[c - a].replace(/[<>\s]/g, '')); n++; } }
        else { var base = hexU(r[3].replace(/\s/g, '')), pre = base.slice(0, -1), ult = base.charCodeAt(base.length - 1); for(c = a; c <= b; c++){ M[c] = pre + String.fromCharCode(ult + c - a); n++; } }
      }
    }
    return { m: M, n: n };
  }
  var OBR = { K: 'Calibri', M: 'Cambria', A: 'Arial', T: 'Times New Roman', C: 'Courier New', N: 'Arial Narrow', V: 'Verdana' };
  function familiaDe(nom){
    var n = String(nom || '').replace(/^[A-Z]{6}\+/, '').replace(/^Obrasst([KMATCNV])(?=-|$)/, function(_, k){ return OBR[k]; }), l = n.toLowerCase();
    var b = /bold|black|heavy|semibold|demi|negr|[-,_ ]bd\b|bt-bold/.test(l), i = /ital|obliq|curs|[-,_ ]it\b/.test(l);
    var f = n.replace(/[-,_ ]?(PS)?MT\b/g, '').replace(/[-,_ ]*(Bold|Black|Heavy|SemiBold|Semibold|DemiBold|Demi|Italic|Oblique|Regular|Roman|Normal|Medium|Light(?=$|[-,]))+/gi, '').replace(/PS$/, '').replace(/[-,_ ]+$/, '');
    var g = /times|serif(?!.*sans)|georgia|garamond|cambria|roman|book antiqua|palatino|century|liberationserif|dejavuserif|minion/.test(l) && !/sans/.test(l) ? 'T' : (/cour|mono|consol|typewriter|cmtt/.test(l) ? 'C' : 'H');
    return { nom: n, fam: f || n || 'Letra', b: b, i: i, gen: g };
  }

  /* ══ LA HOJA ══ */
  function Hoja(doc, page){
    var P = L(); this.doc = doc; this.page = page; this.ctx = doc.context; this.cf = {}; this.nf = 0; this.cx = 0;
    var N = P.PDFName, nd = page.node, self = this;
    this.cajas = {}; ['MediaBox', 'CropBox', 'TrimBox', 'BleedBox', 'ArtBox'].forEach(function(k){ self.cajas[k] = nd.get(N.of(k)); });
    this.contentsO = nd.get(N.of('Contents')); this.annots0 = nd.lookup(N.of('Annots'));
    /* los recursos, en una copia propia (otra hoja puede estar usando los mismos) */
    var r0 = nd.lookup(N.of('Resources')), res = (r0 instanceof P.PDFDict) ? r0.clone(this.ctx) : this.ctx.obj({});
    ['Font', 'XObject', 'ExtGState', 'ColorSpace', 'Pattern', 'Shading', 'Properties'].forEach(function(k){ var d = res.lookup(N.of(k)); res.set(N.of(k), d instanceof P.PDFDict ? d.clone(self.ctx) : self.ctx.obj({})); });
    this.res = res; nd.set(N.of('Resources'), res);
    var c = nd.lookup(N.of('Contents')), partes = [];
    var lee = function(x){ if(!x) return; partes.push(b2s(self.bytesDe(x))); };
    if(c instanceof P.PDFArray){ for(var i = 0; i < c.size(); i++) lee(c.lookup(i)); } else lee(c);
    this.base = this.expande(partes.join('\n'), res, 0);
    this.lee();
  }
  Hoja.prototype.bytesDe = function(st){
    var P = L();
    if(st instanceof P.PDFRawStream){ return P.decodePDFRawStream(st).decode(); }
    if(st && typeof st.getUnencodedContents === 'function') return st.getUnencodedContents();
    if(st && typeof st.getContents === 'function') return st.getContents();
    return new Uint8Array(0);
  };
  Hoja.prototype.sub = function(k){ return this.res.lookup(L().PDFName.of(k)); };
  function dic(d, k){ return d && d.lookup ? d.lookup(L().PDFName.of(k)) : undefined; }
  function numero(x, def){ return x && typeof x.asNumber === 'function' ? x.asNumber() : (def === undefined ? 0 : def); }
  function nombre(x){ return x && typeof x.decodeText === 'function' && x instanceof L().PDFName ? x.decodeText() : ''; }
  function lista(x){ var o = []; if(x instanceof L().PDFArray) for(var i = 0; i < x.size(); i++) o.push(x.lookup(i)); return o; }

  /* un PDF puede traer la hoja entera metida dentro de un «formulario»: se abre para poder tocar lo de adentro (sin cambiar cómo se ve) */
  var CATOP = { Tf: 'Font', Do: 'XObject', gs: 'ExtGState', cs: 'ColorSpace', CS: 'ColorSpace', scn: 'Pattern', SCN: 'Pattern', sh: 'Shading', BDC: 'Properties', DP: 'Properties' };
  Hoja.prototype.expande = function(s, res, prof){
    var P = L(), N = P.PDFName, self = this, cam = [], pila = [], st = { sim: true }, total = 0;
    if(s.indexOf(' Do') < 0 && s.indexOf('\nDo') < 0 || prof > 5) return s;
    var xo = dic(res, 'XObject'), eg = dic(res, 'ExtGState');
    recorre(s, function(op, a, ini, fin){
      if(op === 'q') pila.push({ sim: st.sim }); else if(op === 'Q'){ if(pila.length) st = pila.pop(); }
      else if(op === 'gs' && a[0] && a[0].n){ var g = dic(eg, a[0].n); if(g){ var ca = dic(g, 'ca'), CA = dic(g, 'CA'), bm = dic(g, 'BM'), sm = dic(g, 'SMask'); if((ca && numero(ca, 1) !== 1) || (CA && numero(CA, 1) !== 1) || (bm && nombre(bm) !== 'Normal' && nombre(bm) !== 'Compatible') || (sm && nombre(sm) !== 'None')) st.sim = false; else if(ca && bm !== undefined) st.sim = true; } }
      else if(op === 'Do' && a[0] && a[0].n && xo){
        var f = dic(xo, a[0].n); if(!f || !f.dict || nombre(f.dict.lookup(N.of('Subtype'))) !== 'Form') return;
        if(f.dict.get(N.of('OC'))) return; if(f.dict.get(N.of('Group')) && !st.sim) return;
        var t; try{ t = b2s(self.bytesDe(f)); }catch(_e){ return; }
        total += t.length; if(total > 6e6) return;
        var fr = f.dict.lookup(N.of('Resources'));
        if(fr instanceof P.PDFDict){ t = self.expande(t, fr, prof + 1); t = self.renombra(t, fr, res); }
        var m = lista(f.dict.lookup(N.of('Matrix'))).map(function(x){ return numero(x); }), bb = lista(f.dict.lookup(N.of('BBox'))).map(function(x){ return numero(x); });
        var ex = 0; recorre(t, function(o2){ if(o2 === 'q') ex++; else if(o2 === 'Q'){ if(ex > 0) ex--; else { ex = -1; return false; } } }); if(ex < 0) return;
        var h = ' q '; if(m.length === 6) h += mtx(m) + ' cm '; if(bb.length === 4) h += num(bb[0]) + ' ' + num(bb[1]) + ' ' + num(bb[2] - bb[0]) + ' ' + num(bb[3] - bb[1]) + ' re W n ';
        /* el formulario empieza con el estado de texto de quien lo llama: se deja igual */
        cam.push([ini, fin, h + '\n' + t + '\n' + new Array(ex + 1).join('Q ') + 'Q ']);
      }
    });
    return aplicaCambios(s, cam);
  };
  function aplicaCambios(s, cam){ if(!cam.length) return s; cam.sort(function(a, b){ return a[0] - b[0]; }); var o = [], p = 0; cam.forEach(function(c){ if(c[0] < p) return; o.push(s.slice(p, c[0]), c[2]); p = c[1]; }); o.push(s.slice(p)); return o.join(''); }
  Hoja.prototype.renombra = function(t, fr, res){
    var P = L(), N = P.PDFName, mapa = {}, cam = [], pref = 'Oz' + (++this.nf) + '_';
    var pasa = function(cat, n){
      var k = cat + '/' + n; if(mapa[k]) return mapa[k]; var d = dic(fr, cat); if(!(d instanceof P.PDFDict) || d.get(N.of(n)) === undefined) return '';
      var nn = pref + n.replace(/[^A-Za-z0-9_.-]/g, '_'); dic(res, cat) || res.set(N.of(cat), fr.context.obj({})); dic(res, cat).set(N.of(nn), d.get(N.of(n))); return mapa[k] = nn;
    };
    recorre(t, function(op, a, ini, fin, pos){
      var cat = CATOP[op]; if(!cat) return; var i = op === 'Tf' ? 0 : a.length - 1; if(!a[i] || a[i].n === undefined) return;
      var nn = pasa(cat, desNom(a[i].n)); if(nn) cam.push([pos[i][0], pos[i][1], '/' + nn]);
    });
    return aplicaCambios(t, cam);
  };
  function desNom(n){ return n.replace(/#([0-9A-Fa-f]{2})/g, function(_, h){ return String.fromCharCode(parseInt(h, 16)); }); }

  /* una letra del documento */
  Hoja.prototype.letra = function(nm){
    if(this.cf[nm] !== undefined) return this.cf[nm];
    var P = L(), N = P.PDFName, d = dic(this.sub('Font'), desNom(nm)); if(!(d instanceof P.PDFDict)) return this.cf[nm] = null;
    var k, self = this; for(k in this.cf) if(this.cf[k] && this.cf[k].dic === d) return this.cf[nm] = this.cf[k];
    var st = nombre(d.lookup(N.of('Subtype'))), bf = nombre(d.lookup(N.of('BaseFont'))), F = familiaDe(bf), f = { nm: nm, dic: d, base: bf, nom: F.nom, fam: F.fam, b: F.b, i: F.i, gen: F.gen, t0: st === 'Type0', t3: st === 'Type3', u: {}, w: {}, dw: 0, rev: {}, visto: {}, asc: .8, des: -.21, n1: st !== 'Type0' };
    var tu = d.lookup(N.of('ToUnicode')), cm = null; if(tu && tu.dict){ try{ cm = leeCMap(b2s(this.bytesDe(tu))); }catch(_c){} }
    var enc = d.lookup(N.of('Encoding')), fd, i, c;
    if(f.t0){
      var df = lista(d.lookup(N.of('DescendantFonts')))[0]; fd = dic(df, 'FontDescriptor');
      f.dw = numero(dic(df, 'DW'), 1000);
      var W = lista(dic(df, 'W')); for(i = 0; i < W.length;){ var a = numero(W[i]), x = W[i + 1]; if(x instanceof P.PDFArray){ lista(x).forEach(function(v, j){ f.w[a + j] = numero(v); }); i += 2; } else { var b = numero(x), w = numero(W[i + 2]); for(c = a; c <= b && c - a < 70000; c++) f.w[c] = w; i += 3; } }
      f.vert = /V$/.test(nombre(enc)); f.cid = null;
      if(enc && enc.dict){ try{ var t = b2s(this.bytesDe(enc)); f.cs = []; t.replace(/begincodespacerange([\s\S]*?)endcodespacerange/g, function(_, q){ q.replace(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g, function(_2, lo, hi){ f.cs.push([lo.length / 2, parseInt(lo, 16), parseInt(hi, 16)]); }); });
        f.cid = {}; t.replace(/begincidrange([\s\S]*?)endcidrange/g, function(_, q){ q.replace(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(\d+)/g, function(_2, lo, hi, n){ var A = parseInt(lo, 16), B = Math.min(parseInt(hi, 16), A + 65535); for(var z = A; z <= B; z++) f.cid[z] = +n + z - A; }); }); t.replace(/begincidchar([\s\S]*?)endcidchar/g, function(_, q){ q.replace(/<([0-9A-Fa-f]+)>\s*(\d+)/g, function(_2, lo, n){ f.cid[parseInt(lo, 16)] = +n; }); }); }catch(_t){ f.cid = null; } }
      if(cm) for(k in cm.m) f.u[k] = limpiaU(cm.m[k]);
    } else {
      fd = d.lookup(N.of('FontDescriptor'));
      var fl = numero(dic(fd, 'Flags')), emb = fd && (dic(fd, 'FontFile') || dic(fd, 'FontFile2') || dic(fd, 'FontFile3')), simb = /symbol|dingbat|wingding|webding/i.test(bf);
      var be = nombre(enc) || nombre(dic(enc, 'BaseEncoding')), T = be === 'MacRomanEncoding' ? tabla('mac') : (be === 'WinAnsiEncoding' ? tabla('win') : (emb && st !== 'TrueType' ? tabla('std') : tabla('win')));
      for(c = 0; c < 256; c++) f.u[c] = simb && !cm ? '' : limpiaU(T[c]);
      if(enc && !nombre(enc)){ var cd = 0; lista(dic(enc, 'Differences')).forEach(function(v){ if(typeof v.asNumber === 'function') cd = v.asNumber(); else { var g = nomG(nombre(v)); f.u[cd] = g || (f.t3 ? '' : f.u[cd] && !nombre(v) ? f.u[cd] : g); cd++; } }); }
      if(cm) for(k in cm.m){ var uu = limpiaU(cm.m[k]); if(uu) f.u[k] = uu; }
      var fc = numero(d.lookup(N.of('FirstChar'))), ws = lista(d.lookup(N.of('Widths'))), k3 = 1;
      if(f.t3){ var fm = lista(d.lookup(N.of('FontMatrix'))).map(function(v){ return numero(v); }); if(fm.length === 6) k3 = fm[0] * 1000; }
      ws.forEach(function(v, j){ f.w[fc + j] = numero(v) * k3; }); f.dw = numero(dic(fd, 'MissingWidth')) * k3;
      if(!ws.length){ var sf = regla(F.gen, F.b, F.i); for(c = 32; c < 256; c++) if(f.u[c]) f.w[c] = sf.ancho(f.u[c]) * 1000; }
      f.emb = !!emb;
    }
    if(fd){ var as = numero(dic(fd, 'Ascent')) / 1000, de = numero(dic(fd, 'Descent')) / 1000; if(as > .5 && as < 1.2) f.asc = Math.min(as, .95); if(de < -.05 && de > -.6) f.des = Math.max(de, -.28); if(numero(dic(fd, 'ItalicAngle')) !== 0) f.i = true; if(numero(dic(fd, 'Flags')) & 262144) f.b = true; if(numero(dic(fd, 'StemV')) >= 130 && /bold/i.test(bf)) f.b = true; }
    /* qué caracteres se pueden ESCRIBIR con esta letra: solo los que de verdad trae */
    var parte = /^[A-Z]{6}\+/.test(bf), n = 0;
    for(k in f.u) if(f.u[k]) n++;
    if(!(parte && n > 1500)) for(k in f.u){ var ch = f.u[k]; if(!ch || (f.n1 && !(f.w[k] > 0) && (parte || f.emb)) || (!f.t0 && f.emb && parte && !cm && !(f.w[k] > 0))) continue; if(f.rev[ch] === undefined) f.rev[ch] = +k; }
    return this.cf[nm] = f;
  };
  function anchoG(f, c){ if(f.cid && f.cid[c] !== undefined) c = f.cid[c]; var w = f.w[c]; return w === undefined ? f.dw : w; }
  function codigos(f, s){
    var o = [], i = 0, n = s.length, c;
    if(f.n1){ for(; i < n; i++){ c = s.charCodeAt(i); o.push([c, s[i]]); } return o; }
    while(i < n){
      var l = 2; if(f.cs && f.cs.length){ l = 0; for(var k = 1; k <= 4 && !l; k++){ var v = 0; for(var j = 0; j < k; j++) v = v * 256 + (s.charCodeAt(i + j) || 0); for(var z = 0; z < f.cs.length; z++) if(f.cs[z][0] === k && v >= f.cs[z][1] && v <= f.cs[z][2]){ l = k; break; } } l = l || f.cs[0][0]; }
      c = 0; for(var q = 0; q < l; q++) c = c * 256 + (s.charCodeAt(i + q) || 0); o.push([c, s.substr(i, l)]); i += l;
    }
    return o;
  }
  function bytesCod(f, c){ if(f.n1) return String.fromCharCode(c); var l = f.cs && f.cs.length ? f.cs[0][0] : 2, s = ''; for(var i = l - 1; i >= 0; i--) s += String.fromCharCode((c >> (8 * i)) & 255); return s; }

  /* ══ LAS LETRAS DE SIEMPRE (Arial, Times, Courier): vienen con todo lector de PDF, no pesan ══ */
  var STD = { H: ['Helvetica', 'HelveticaBold', 'HelveticaOblique', 'HelveticaBoldOblique'], T: ['TimesRoman', 'TimesRomanBold', 'TimesRomanItalic', 'TimesRomanBoldItalic'], C: ['Courier', 'CourierBold', 'CourierOblique', 'CourierBoldOblique'], S: ['Symbol', 'Symbol', 'Symbol', 'Symbol'], Z: ['ZapfDingbats', 'ZapfDingbats', 'ZapfDingbats', 'ZapfDingbats'] };
  var RG = { doc: null, f: {} };
  function preparar(){ if(RG.doc) return Promise.resolve(); return L().PDFDocument.create().then(function(d){ RG.doc = d; }); }
  function stdNom(g, b, i){ return STD[g][(b ? 1 : 0) + (i ? 2 : 0)]; }
  function regla(g, b, i){
    var k = stdNom(g, b, i); if(RG.f[k]) return RG.f[k];
    var F = RG.doc.embedStandardFont(L().StandardFonts[k]), set = {}; F.getCharacterSet().forEach(function(c){ set[String.fromCodePoint(c)] = 1; });
    return RG.f[k] = { k: k, F: F, tiene: function(c){ return !!set[c]; }, ancho: function(c){ return set[c] ? F.widthOfTextAtSize(c, 1) : 0; }, cod: function(c){ var h = F.encodeText(c).toString().replace(/[<>]/g, ''), s = ''; for(var z = 0; z < h.length; z += 2) s += String.fromCharCode(parseInt(h.substr(z, 2), 16)); return s; } };
  }
  /* un carácter en una letra de siempre; ≤ ≥ → van en la de símbolos y ✓ ✗ en la de marcas */
  function enGen(ch, g, b, i){ var F = G.PDF_FOTO, k = F && (STD[g] ? null : g + F.estilo(b, i)), r = k && F.glifo(k, ch); return r || enStd(ch, STD[g] ? g : ({ m: 'T', t: 'T', c: 'C' }[g] || 'H'), b, i); }
  function enStd(ch, g, b, i){ var gs = [g, 'S', 'Z'], n; if(ch === '\t') ch = ' '; if(ch === '✔') ch = '✓'; if(ch === '✘') ch = '✗'; for(n = 0; n < 3; n++){ var r = regla(gs[n], b, i); if(r.tiene(ch)) return { f: 'std:' + r.k, c: r.cod(ch), w: r.ancho(ch) }; } var q = ch.normalize ? ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : ch; r = regla(g, b, i); if(q !== ch && q && r.tiene(q)) return { f: 'std:' + r.k, c: r.cod(q), w: r.ancho(q) }; return { f: 'std:' + r.k, c: r.cod('?'), w: r.ancho('?'), falta: ch }; }

  /* ══ RECONOCER QUÉ HAY EN LA HOJA ══ */
  function copia(o){ var n = {}; for(var k in o) n[k] = o[k]; return n; }
  function aRGB(a){ if(a.length === 1) return [a[0], a[0], a[0]]; if(a.length === 3) return a.slice(); if(a.length === 4) return [(1-a[0])*(1-a[3]), (1-a[1])*(1-a[3]), (1-a[2])*(1-a[3])]; return null; }
  Hoja.prototype.lee = function(){
    var s = this.base, self = this, objs = [], cortes = [], pila = [], P = L(), N = P.PDFName, mb = this.marco(), ult = null, nPath = 0, id = 0;
    var st = { ctm: ID, fc: '0 g', fcs: '', frgb: [0, 0, 0], sc: '0 G', scs: '', srgb: [0, 0, 0], lw: 1, J: 0, j: 0, M: 10, d: '[] 0', gsn: [], Tc: 0, Tw: 0, Tz: 100, TL: 0, f: null, Tfs: 1, Tr: 0, Ts: 0, clip: mb.slice(), clipR: true };
    var Tm = ID, Tlm = ID, pa = null, pend = null, xo = this.sub('XObject');
    var n = function(a, i){ return typeof a[i] === 'number' ? a[i] : 0; };
    function punto(x, y){ var p = pto(st.ctm, x, y); pa.pts.push(p); }
    function ruta(ini){ if(!pa) pa = { ini: ini, pts: [], segs: 0, rect: true, cur: [0, 0] }; }
    function agregaTxt(ini, fin, op, arr, pre){
      var f = st.f; if(!f || !st.Tfs){ return; }
      var Th = st.Tz / 100 || 1, R = mul([st.Tfs * Th, 0, 0, st.Tfs, 0, st.Ts], mul(Tm, st.ctm)), x = 0, gl = [], tx = '';
      arr.forEach(function(e){
        if(typeof e === 'number'){ x -= e / 1000; return; }
        if(!e || e.s === undefined) return;
        codigos(f, e.s).forEach(function(g){ var w = anchoG(f, g[0]) / 1000, adv = w + (st.Tc + (g[1] === ' ' && f.n1 ? st.Tw : 0)) / st.Tfs, u = f.u[g[0]]; f.visto[g[0]] = 1; if(u && f.rev[u] === undefined) f.rev[u] = g[0]; gl.push({ c: g[1], u: u === undefined || u === '' ? (w > 0 ? '\u25a1' : '') : u, s: x, w: adv }); tx += u || ''; x += adv; });
      });
      Tm = mul([1, 0, 0, 1, x * st.Tfs * Th, 0], Tm);
      var o = { ini: ini, fin: fin, rep: (pre || '') + (x ? '[' + num(-x * 1000) + '] TJ' : '') }, tam = Math.hypot(R[2], R[3]);
      if(!gl.length || !(tam > .01) || Math.hypot(R[0], R[1]) < .01) return;
      /* ¿sigue la misma línea? (misma letra, mismo color y pegado a lo anterior) */
      if(ult && ult.f === f && ult.st.fc === st.fc && ult.st.fcs === st.fcs && ult.st.Tr === st.Tr && Math.abs(ult.R[0]-R[0]) + Math.abs(ult.R[1]-R[1]) + Math.abs(ult.R[2]-R[2]) + Math.abs(ult.R[3]-R[3]) < tam * .02){
        var iR = inv(ult.R), d = pto(iR, R[4], R[5]), gap = d[0] - ult.largo;
        if(Math.abs(d[1]) < .04){
          var tail = ult.gl.filter(function(g){ return g.s >= d[0] - .12; });
          if(gap < -.12 && tail.length && Math.abs(tail[0].s - d[0]) < .12 && tail.map(function(g){ return g.u; }).join('').trim() === gl.map(function(g){ return g.u; }).join('').trim()){ ult.ops.push(o); return; }   /* la misma palabra dibujada dos veces (falsa negrita) */
          if(gap > -.3 && gap < 1.1){
            var fin1 = ult.gl.length ? ult.gl[ult.gl.length - 1].u : '';
            if(gap > .16 && !/ $/.test(fin1) && !/^ /.test(gl[0].u)) ult.gl.push({ c: null, u: ' ', s: ult.largo, w: gap });
            gl.forEach(function(g){ g.s += d[0]; ult.gl.push(g); }); ult.largo = Math.max(ult.largo, d[0] + x); ult.ops.push(o); return;
          }
        }
      }
      ult = { t: 'txt', f: f, R: R, gl: gl, largo: x, ops: [o], st: copia(st), tam: tam };
      objs.push(ult);
    }
    recorre(s, function(op, a, ini, fin){
      var k, m, p;
      switch(op){
        case 'q': pila.push(st); st = copia(st); st.gsn = st.gsn.slice(); break;
        case 'Q': if(pila.length) st = pila.pop(); else cortes.push([ini, fin, ' ']); break;
        case 'cm': m = [n(a,0), n(a,1), n(a,2), n(a,3), n(a,4), n(a,5)]; st.ctm = mul(m, st.ctm); break;
        case 'w': st.lw = n(a,0); break; case 'J': st.J = n(a,0); break; case 'j': st.j = n(a,0); break; case 'M': st.M = n(a,0); break;
        case 'd': st.d = '[' + ((a[0] && a[0].a) || []).filter(function(v){ return typeof v === 'number'; }).map(num).join(' ') + '] ' + num(n(a,1)); break;
        case 'gs': if(a[0] && a[0].n){ k = a[0].n; st.gsn = st.gsn.filter(function(x){ return x !== k; }); st.gsn.push(k); var g = dic(self.sub('ExtGState'), desNom(k)); if(g && dic(g, 'LW')) st.lw = numero(dic(g, 'LW'), 1); } break;
        case 'g': case 'rg': case 'k': st.fcs = ''; st.fc = a.map(num).join(' ') + ' ' + op; st.frgb = aRGB(a) || [0, 0, 0]; break;
        case 'G': case 'RG': case 'K': st.scs = ''; st.sc = a.map(num).join(' ') + ' ' + op; st.srgb = aRGB(a) || [0, 0, 0]; break;
        case 'cs': st.fcs = '/' + ((a[0] || {}).n || 'DeviceGray') + ' cs'; st.fc = ''; st.frgb = [0, 0, 0]; break;
        case 'CS': st.scs = '/' + ((a[0] || {}).n || 'DeviceGray') + ' CS'; st.sc = ''; st.srgb = [0, 0, 0]; break;
        case 'sc': case 'scn': case 'SC': case 'SCN': var nums = a.filter(function(v){ return typeof v === 'number'; }), raw = a.map(function(v){ return typeof v === 'number' ? num(v) : (v && v.n ? '/' + v.n : ''); }).join(' ') + ' ' + op, rgb = a.length === nums.length ? aRGB(nums) : null; if(op[0] === 's'){ st.fc = raw; st.frgb = rgb; } else { st.sc = raw; st.srgb = rgb; } break;
        case 'BT': Tm = Tlm = ID; break; case 'ET': break;
        case 'Tc': st.Tc = n(a,0); break; case 'Tw': st.Tw = n(a,0); break; case 'Tz': st.Tz = n(a,0); break; case 'TL': st.TL = n(a,0); break; case 'Tr': st.Tr = n(a,0); break; case 'Ts': st.Ts = n(a,0); break;
        case 'Tf': st.f = a[0] && a[0].n ? self.letra(a[0].n) : null; st.fn = a[0] && a[0].n; st.Tfs = n(a,1); break;
        case 'Td': Tlm = Tm = mul([1, 0, 0, 1, n(a,0), n(a,1)], Tlm); break;
        case 'TD': st.TL = -n(a,1); Tlm = Tm = mul([1, 0, 0, 1, n(a,0), n(a,1)], Tlm); break;
        case 'Tm': Tlm = Tm = [n(a,0), n(a,1), n(a,2), n(a,3), n(a,4), n(a,5)]; break;
        case 'T*': Tlm = Tm = mul([1, 0, 0, 1, 0, -st.TL], Tlm); break;
        case 'Tj': agregaTxt(ini, fin, op, [a[a.length - 1]]); break;
        case 'TJ': agregaTxt(ini, fin, op, (a[a.length - 1] || {}).a || []); break;
        case "'": Tlm = Tm = mul([1, 0, 0, 1, 0, -st.TL], Tlm); agregaTxt(ini, fin, op, [a[a.length - 1]], 'T* '); break;
        case '"': st.Tw = n(a,0); st.Tc = n(a,1); Tlm = Tm = mul([1, 0, 0, 1, 0, -st.TL], Tlm); agregaTxt(ini, fin, op, [a[2]], num(st.Tw) + ' Tw ' + num(st.Tc) + ' Tc T* '); break;
        case 'm': ruta(ini); punto(n(a,0), n(a,1)); pa.rect = false; break;
        case 'l': ruta(ini); punto(n(a,0), n(a,1)); pa.segs++; pa.rect = false; break;
        case 'c': ruta(ini); punto(n(a,0), n(a,1)); punto(n(a,2), n(a,3)); punto(n(a,4), n(a,5)); pa.segs++; pa.rect = false; break;
        case 'v': case 'y': ruta(ini); punto(n(a,0), n(a,1)); punto(n(a,2), n(a,3)); pa.segs++; pa.rect = false; break;
        case 'h': if(pa) pa.segs++; break;
        case 're': ruta(ini); var X = n(a,0), Y = n(a,1), W = n(a,2), H = n(a,3); punto(X, Y); punto(X + W, Y); punto(X + W, Y + H); punto(X, Y + H); pa.segs += 4; pa.nre = (pa.nre || 0) + 1; break;
        case 'W': case 'W*': pend = true; break;
        case 'n': case 'f': case 'F': case 'f*': case 'S': case 's': case 'B': case 'B*': case 'b': case 'b*':
          if(pa && pa.pts.length){
            var cj = caja(pa.pts);
            if(op !== 'n' && !pend){
              var lw = /[SsBb]/.test(op) ? Math.max(.1, st.lw * Math.sqrt(Math.abs(st.ctm[0]*st.ctm[3] - st.ctm[1]*st.ctm[2]))) / 2 : 0, c2 = cruza([cj[0]-lw, cj[1]-lw, cj[2]+lw, cj[3]+lw], st.clip);
              if(c2[2] > c2[0] - .01 && c2[3] > c2[1] - .01){ nPath++; objs.push({ t: 'fig', ini: pa.ini, fin: fin, st: copia(st), cj: c2, rel: /[fFBb]/.test(op), bor: /[SsBb]/.test(op) }); }
            }
            if(pend){ st.clip = cruza(st.clip, cj); if(!(pa.rect && pa.nre === 1)) st.clipR = false; }
          }
          pa = null; pend = null; break;
        case 'BI': objs.push({ t: 'img', ini: ini, fin: fin, st: copia(st), cj: cruza(caja([pto(st.ctm,0,0), pto(st.ctm,1,0), pto(st.ctm,1,1), pto(st.ctm,0,1)]), st.clip), sub: 'BI', pw: numero2(a[0].d.W || a[0].d.Width), ph: numero2(a[0].d.H || a[0].d.Height) }); break;
        case 'Do':
          var x = a[0] && a[0].n && dic(xo, desNom(a[0].n)); if(!x || !x.dict) break;
          var sb = nombre(x.dict.lookup(N.of('Subtype')));
          if(sb === 'Image') objs.push({ t: 'img', mio: /^Ob[RP]/.test(a[0].n), ini: ini, fin: fin, st: copia(st), cj: cruza(caja([pto(st.ctm,0,0), pto(st.ctm,1,0), pto(st.ctm,1,1), pto(st.ctm,0,1)]), st.clip), pw: numero(x.dict.lookup(N.of('Width'))), ph: numero(x.dict.lookup(N.of('Height'))) });
          else if(sb === 'Form'){ var mt = lista(x.dict.lookup(N.of('Matrix'))).map(function(v){ return numero(v); }), bb = lista(x.dict.lookup(N.of('BBox'))).map(function(v){ return numero(v); }), mm = mul(mt.length === 6 ? mt : ID, st.ctm);
            if(bb.length === 4) objs.push({ t: 'form', ini: ini, fin: fin, st: copia(st), cj: cruza(caja([pto(mm,bb[0],bb[1]), pto(mm,bb[2],bb[1]), pto(mm,bb[2],bb[3]), pto(mm,bb[0],bb[3])]), st.clip) }); }
          break;
      }
    });
    this.cortes = cortes; this.abiertos = pila.length; this.muchos = nPath > 2500;
    var out = [], area = (mb[2]-mb[0]) * (mb[3]-mb[1]) || 1, ocr = 0;
    objs.forEach(function(o, i){
      o.id = i;
      if(o.t === 'txt'){
        o.tx = o.gl.map(function(g){ return g.u; }).join('');
        if(!o.tx.trim()) return;
        var ini = 0, fin = o.gl.length; while(ini < fin && !o.gl[ini].u.trim()) ini++; while(fin > ini && !o.gl[fin - 1].u.trim()) fin--;
        o.s0 = o.gl[ini].s; o.s1 = o.gl[fin - 1].s + Math.min(o.gl[fin - 1].w, 1.2);
        if(o.st.Tr === 3 || o.st.Tr === 7){ o.t = 'ocr'; ocr++; }
        o.q = [pto(o.R, o.s0, o.f.des), pto(o.R, o.s1, o.f.des), pto(o.R, o.s1, o.f.asc), pto(o.R, o.s0, o.f.asc)]; o.cj = caja(o.q);
        var cx = cruza(o.cj, o.st.clip); if(cx[2] - cx[0] < .5 || cx[3] - cx[1] < .5) return;   /* está, pero no se ve */
        o.b = o.f.b || (o.st.Tr === 2 && o.st.lw > 0); o.i = o.f.i || Math.abs(o.R[0]*o.R[2] + o.R[1]*o.R[3]) > .1 * o.tam * Math.hypot(o.R[0], o.R[1]);
        o.col = o.st.frgb ? hexDe(o.st.frgb) : null;
      } else {
        if(o.cj[2] < o.cj[0] || o.cj[3] < o.cj[1]) return;
        if(o.t === 'fig' && self.muchos) return;
        var c = o.cj; o.q = [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]];
        if(o.mio || (c[2]-c[0]) * (c[3]-c[1]) > area * .82) o.fondo = true;
        if(o.t === 'fig'){ o.colR = o.rel && o.st.frgb ? hexDe(o.st.frgb) : null; o.colB = o.bor && o.st.srgb ? hexDe(o.st.srgb) : null; }
      }
      out.push(o);
    });
    this.todos = objs; this.objs = out; this.porId = {}; out.forEach(function(o){ self.porId[o.id] = o; });
    /* escaneada: la hoja es una foto grande y casi no trae letras de verdad (a lo más, las que se le cambiaron aquí) */
    var letras = 0; out.forEach(function(o){ if(o.t === 'txt' && !nuestra(o)) letras += o.tx.trim().length; });
    this.escaneada = letras < 160 && out.some(function(o){ return o.t === 'img' && !o.mio && (o.cj[2]-o.cj[0]) * (o.cj[3]-o.cj[1]) > area * .5; });
    this.ocr = ocr;
  };
  /* un texto que se escribió aquí sobre una hoja escaneada: al abrirla otra vez se lee junto con la foto */
  function nuestra(o){ return !!(o.f && /\+Obrasst[KMATCNV]/.test(o.f.base || '')); }
  function numero2(v){ return typeof v === 'number' ? v : 0; }
  Hoja.prototype.marco = function(){ var self = this, g = function(k){ var a = lista(self.page.node.lookup(L().PDFName.of(k))).map(function(v){ return numero(v); }); return a.length === 4 ? [Math.min(a[0],a[2]), Math.min(a[1],a[3]), Math.max(a[0],a[2]), Math.max(a[1],a[3])] : null; }; var m = g('MediaBox') || [0, 0, 595, 842], c = g('CropBox'); return c ? cruza(m, c) : m; };

  /* las notas, sellos y casillas que otro programa puso encima (anotaciones) */
  Hoja.prototype.anots = function(){
    var P = L(), N = P.PDFName, o = [], A = this.annots0; if(!(A instanceof P.PDFArray)) return o;
    for(var i = 0; i < A.size(); i++){ var d; try{ d = A.lookup(i); }catch(_e){ continue; } if(!(d instanceof P.PDFDict)) continue; var st = nombre(d.lookup(N.of('Subtype'))), r = lista(d.lookup(N.of('Rect'))).map(function(v){ return numero(v); }); if(st === 'Link' || st === 'Popup' || r.length !== 4) continue; var F = numero(d.lookup(N.of('F'))); if(F & 2) continue; var c = [Math.min(r[0],r[2]), Math.min(r[1],r[3]), Math.max(r[0],r[2]), Math.max(r[1],r[3])]; if(c[2] - c[0] < 1 || c[3] - c[1] < 1) continue; o.push({ t: 'anot', i: i, k: st, cj: c, q: [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]] }); }
    return o;
  };

  /* ══ ESCRIBIR ══ */
  function trazo(raw){ return String(raw || '').replace(/ (g|rg|k|cs|sc|scn)$/, function(_, o){ return ' ' + o.toUpperCase(); }); }
  function estado(st, sinColor){ return st.gsn.map(function(x){ return '/' + x + ' gs '; }).join('') + (sinColor ? '' : (st.fcs ? st.fcs + ' ' : '') + st.fc + ' ' + (st.scs ? st.scs + ' ' : '') + st.sc + ' ') + num(st.lw) + ' w ' + st.J + ' J ' + st.j + ' j ' + num(st.M) + ' M ' + st.d + ' d '; }
  function colorOp(h){ var c = rgbDe(h).map(num).join(' '); return c + ' rg ' + c + ' RG '; }

  /* otra letra del mismo documento, de la misma familia, en negrita o cursiva y con todos los caracteres */
  Hoja.prototype.hermana = function(f, b, i, chars){
    if(!this.todas){ this.todas = true; var P = L(), d = this.sub('Font'), self = this; d.keys().forEach(function(k){ try{ self.letra(k.decodeText()); }catch(_e){} }); }
    for(var k in this.cf){ var g = this.cf[k]; if(!g || g === f || g.b !== b || g.i !== i || g.fam.toLowerCase() !== f.fam.toLowerCase()) continue; if(chars.every(function(c){ return c === ' ' || g.rev[c] !== undefined; })) return g; }
    return null;
  };
  function enLetra(f, ch){ var c = f.rev[ch]; if(c === undefined && ch === ' ') return { f: f, c: null, w: .25 }; if(c === undefined) return null; return { f: f, c: bytesCod(f, c), w: anchoG(f, c) / 1000 }; }

  /* cómo va cada carácter: lo del texto entero y, encima, lo que se cambió solo en un pedazo (it.tr = [{ a, z, col, b, i, u, ta }]) */
  function comoVa(it, k, b, i){ var e = { col: it.col || '', b: it.b == null ? b : it.b, i: it.i == null ? i : it.i, u: !!it.u, ta: !!it.ta }; (it.tr || []).forEach(function(r){ if(k < r.a || k >= r.z) return; ['col', 'b', 'i', 'u', 'ta'].forEach(function(x){ if(r[x] != null) e[x] = r[x]; }); }); return e; }
  function clave(e){ return e.col + '|' + (e.fb || 0) + '|' + (e.fi ? 1 : 0) + '|' + (e.u ? 1 : 0) + '|' + (e.ta ? 1 : 0); }
  /* un carácter con la letra del documento (o su hermana en negrita/cursiva, o engrosada/inclinada) y, si no lo trae, con una de siempre */
  Hoja.prototype.unaLetra = function(ch, f, fb, fi, e, memo){
    var k = (e.b ? 1 : 0) + (e.i ? 2 : 0), F = f, falsa = {}, g;
    if(!f){ g = enGen(ch, memo.gen, e.b, e.i); return g; }
    if(f.es) return (memo.banco && ch !== ' ' && G.PDF_FOTO.delBanco(f, ch, e.b, e.i)) || enGen(ch, f.gen, e.b, e.i);
    if(e.b !== fb || e.i !== fi){
      if(memo[k] === undefined){ var h = this.hermana(f, e.b, e.i, Array.from(memo.tx).filter(function(c){ return c !== '\n'; })); memo[k] = h || ((fb && !e.b) || (fi && !e.i) ? null : f); }
      F = memo[k]; if(F === f){ if(e.b && !fb) falsa.b = 1; if(e.i && !fi) falsa.i = 1; }
    }
    g = F && enLetra(F, ch); if(!g) return enGen(ch, memo.gen, e.b, e.i);
    g.fb = falsa.b; g.fi = falsa.i; return g;
  };
  /* los caracteres de un texto del documento, ya puestos en su sitio, en «emes». Lo que no cambió conserva sus letras y sus espacios */
  Hoja.prototype.coloca = function(it){
    var o = this.porId[it.o], f = o.f, gl = o.gl, t0 = o.tx, tx = it.tx == null ? t0 : it.tx, r = [], falta = '', self = this, pre = 0, suf = 0, i, x, n0 = t0.length, n1 = tx.length;
    if(it.tx != null){ while(pre < n0 && pre < n1 && t0[pre] === tx[pre]) pre++; while(suf < n0 - pre && suf < n1 - pre && t0[n0-1-suf] === tx[n1-1-suf]) suf++; } else pre = n0;
    var de = [], ac = 0; for(i = 0; i < gl.length; i++){ de.push(ac); ac += gl[i].u.length; }   /* en qué carácter empieza cada letra */
    var esp = [], tc = o.st.Tc / (o.st.Tfs || 1); gl.forEach(function(g, k){ if(g.u === ' ' && k + 1 < gl.length) esp.push(gl[k+1].s - g.s); }); var pe = esp.length ? Math.max(.15, esp.reduce(function(s, v){ return s + v; }, 0) / esp.length) : 0;
    if(f.es){ var ge = enGen(' ', f.gen, o.b, o.i); pe = ge.w; }
    var memo = { gen: f.gen, tx: tx, banco: !!f.es }, falsoN = o.st.Tr === 2 && !f.b, dentro = {}, k, ya = false; for(i = 0; i < gl.length; i++) if(gl[i].u.length) dentro[de[i]] = i;
    x = gl.length ? gl[0].s : 0; var x0 = x;
    for(k = 0; k < n1;){
      var e = comoVa(it, k, o.b, o.i), viejo = -1;
      if(k < pre){ if(dentro[k] !== undefined && k + gl[dentro[k]].u.length <= pre) viejo = dentro[k]; } else if(k >= n1 - suf){ var kk = k - n1 + n0; if(dentro[kk] !== undefined) viejo = dentro[kk]; }
      var g, ch, sig, natural = e.b === o.b && e.i === o.i;
      if(viejo >= 0){
        g = gl[viejo]; if(f.es && k >= n1 - suf && !ya){ ya = true; if(Math.abs(x - g.s) < (n0 === n1 ? .3 : .1)) x = g.s; }   /* en una foto: si lo nuevo ocupa lo mismo, lo demás no se mueve ni un punto */
        var hasta = viejo + 1; while(hasta < gl.length && !gl[hasta].u.length) hasta++;
        sig = hasta < gl.length ? gl[hasta].s - g.s : g.w; ch = g.u;
        if(natural){ if(g.c != null) r.push({ f: f, c: g.c, s: x, w: g.w, k: k, e: e }); for(i = viejo + 1; i < hasta; i++) if(gl[i].c != null) r.push({ f: f, c: gl[i].c, s: x + gl[i].s - g.s, w: gl[i].w, k: k, e: e }); x += sig; k += ch.length; continue; }
      } else { ch = String.fromCodePoint(tx.codePointAt(k)); sig = null; }
      var L2 = ch.length > 2 || (ch.length === 2 && ch.codePointAt(0) < 65536) ? Array.from(ch) : [ch];
      L2.forEach(function(c1){
        g = self.unaLetra(c1, falsoN && !e.b ? f : f, falsoN ? false : o.b, o.i, e, memo); if(g.falta) falta += g.falta;
        e = copia(e); if(g.fb) e.fb = 1; if(falsoN) e.fb = e.b ? 1 : -1; if(g.fi) e.fi = 1;
        if(g.c != null) r.push({ f: g.f, c: g.c, s: x, w: g.w, k: k, e: e });
        x += c1 === ' ' && pe ? pe : (g.f === f && sig != null && L2.length === 1 ? sig : g.w + (natural ? tc : 0));
      });
      k += ch.length;
    }
    return { r: r, x0: x0, x1: x, falta: falta };
  };
  /* texto nuevo: en su caja, con saltos de línea y alineación. Origen arriba a la izquierda, en puntos */
  Hoja.prototype.arma = function(it){
    var self = this, o = /^o:/.test(it.fam || '') ? this.porId[+it.fam.slice(2)] : null, f = (o && o.f) || null, tam = it.tam || 12, an = it.an ? it.an / tam : 0, falta = '', memo = { gen: f ? f.gen : (STD[it.fam] || /^[kmatcnv]$/.test(it.fam || '') ? it.fam : 'H'), tx: it.tx || '' }, L1 = [], k = 0;
    memo.tx.split('\n').forEach(function(p){
      var act = [], w = 0, pal = [], pw = 0, k0 = k;
      var cierra = function(ult){ L1.push({ g: act, w: w, fin: ult, k: k0 }); act = []; w = 0; };
      var suelta = function(){ if(!pal.length) return; if(an && act.length && w + pw > an + .001){ while(act.length && act[act.length-1].u === ' ') w -= act.pop().w; cierra(false); } pal.forEach(function(g){ if(an && w + g.w > an + .001 && act.length) cierra(false); g.s = w; act.push(g); w += g.w; }); pal = []; pw = 0; };
      Array.from(p).forEach(function(ch){ var e = comoVa(it, k, false, false), g = self.unaLetra(ch, f, f && f.b, f && f.i, e, memo); if(g.falta) falta += g.falta; if(g.fb) e.fb = 1; if(g.fi) e.fi = 1; g = { f: g.f, c: g.c, w: g.w, u: ch, k: k, e: e }; k += ch.length; if(ch === ' '){ suelta(); if(!(an && !act.length && L1.length && !L1[L1.length-1].fin)){ g.s = w; act.push(g); w += g.w; } } else { pal.push(g); pw += g.w; } });
      suelta(); cierra(true); k++;
    });
    var lh = it.lh || 1.2, W = an || L1.reduce(function(m, l){ return Math.max(m, l.w); }, 0), out = [], asc = f ? Math.max(.72, f.asc) : .8, des = f ? f.des : -.21;
    L1.forEach(function(l, n){ var w = l.w; while(l.g.length && l.g[l.g.length-1].u === ' ' && !l.fin) w -= l.g.pop().w; var dx = it.al === 'c' ? (W - w) / 2 : (it.al === 'd' ? W - w : 0), extra = 0, ne = 0; if(it.al === 'j' && !l.fin){ ne = l.g.filter(function(g){ return g.u === ' '; }).length; extra = ne ? (W - w) / ne : 0; } var ac = 0; out.push({ y: -(asc + n * lh), x: dx, w: extra ? W : w, g: l.g.map(function(g){ var m = { f: g.f, c: g.c, s: dx + g.s + ac, w: g.w + (g.u === ' ' ? extra : 0), u: g.u, k: g.k, e: g.e }; if(g.u === ' ') ac += extra; return m; }) }); });
    return { l: out, W: W * tam, H: (asc - des + (L1.length - 1) * lh) * tam, tam: tam, falta: falta, asc: asc, des: des, lh: lh };
  };
  /* dónde está cada carácter (para resaltar un pedazo) */
  Hoja.prototype.letras = function(it){
    var m = it.m || ID, o, out = [], M;
    if(it.t === 'org' || it.t === 'ocr'){ o = this.porId[it.o]; if(!o || !o.gl) return out; M = mul(o.R, m); var L0 = it.tx == null && !it.tr ? o.gl : this.coloca(it).r; L0.forEach(function(g){ if(g.u !== undefined && !g.u.trim()) return; out.push({ s: g.s, w: g.w, q: [pto(M, g.s, o.f.des), pto(M, g.s + g.w, o.f.des), pto(M, g.s + g.w, o.f.asc), pto(M, g.s, o.f.asc)], l: 0 }); }); return out; }
    if(it.t === 'txt'){ var a = this.arma(it); M = mul([a.tam, 0, 0, a.tam, 0, 0], m); a.l.forEach(function(l, n){ l.g.forEach(function(g){ if(!g.u.trim()) return; out.push({ s: g.s, w: g.w, l: n, q: [pto(M, g.s, l.y + a.des), pto(M, g.s + g.w, l.y + a.des), pto(M, g.s + g.w, l.y + a.asc), pto(M, g.s, l.y + a.asc)] }); }); }); }
    return out;
  };
  Hoja.prototype.nomLetra = function(f){
    var P = L(), N = P.PDFName, d = this.sub('Font');
    if(typeof f !== 'string') return f.nm;
    var k = f.slice(4), nm = 'Ob' + k; if(!d.get(N.of(nm))) d.set(N.of(nm), (f[0] === 't' ? ttfEn : stdEn)(this.doc, k).ref); return nm;
  };
  var CD = typeof WeakMap === 'function' ? new WeakMap() : null;
  function delDoc(doc){ var c = CD.get(doc); if(!c){ c = { f: {}, i: {}, e: {} }; CD.set(doc, c); } return c; }
  function ttfEn(doc, k){ var c = delDoc(doc); return c.f['ttf' + k] || (c.f['ttf' + k] = G.PDF_FOTO.enDoc(doc, k)); }
  function stdEn(doc, k){ var c = delDoc(doc); return c.f[k] || (c.f[k] = doc.embedStandardFont(L().StandardFonts[k])); }
  Hoja.prototype.eg = function(o){ var P = L(), N = P.PDFName, k = 'Ob' + (o.op == null ? '' : 'a' + Math.round(o.op * 100)) + (o.mul ? 'm' : ''), d = this.sub('ExtGState'); if(!d.get(N.of(k))){ var x = { Type: 'ExtGState' }; if(o.op != null){ x.ca = o.op; x.CA = o.op; } if(o.mul) x.BM = 'Multiply'; d.set(N.of(k), this.ctx.obj(x)); } return '/' + k + ' gs '; };
  /* un renglón de caracteres: cada pedazo con su letra, su color, su negrita y su subrayado */
  Hoja.prototype.renglon = function(gs, M, y, base, trz){
    var o = '', i = 0, self = this, bar = '', tm = Math.hypot(M[2], M[3]);
    while(i < gs.length){
      var j0 = i, fx0, g0 = gs[i], f = g0.f, kl = clave(g0.e), s0 = g0.s, x = s0, arr = '', hx = '', e = g0.e, uk, R = e.fi ? mul([1, 0, .213, 1, 0, 0], [M[0], M[1], M[2], M[3], pto(M, s0, y || 0)[0], pto(M, s0, y || 0)[1]]) : mul([1, 0, 0, 1, s0, y || 0], M);
      while(i < gs.length && gs[i].f === f && clave(gs[i].e) === kl){ var g = gs[i], d = g.s - x; if(Math.abs(d) > .0004){ if(hx) arr += '<' + hx + '>'; hx = ''; arr += num(-d * 1000); x = g.s; } if(!f.es) hx += aHex(g.c); x += this.anchoNat(g); uk = g; i++; }
      if(f.es){ o += this.recortes(gs.slice(j0, i), M, y || 0, e, base) + 'q ' + (e.col || base.col ? colorOp(e.col || f.es.col) : base.nat || ''); fx0 = uk.s + uk.w; if(i < gs.length && clave(gs[i].e) === kl) fx0 = gs[i].s; if(e.u) o += barra(M, s0, fx0, (y || 0) - .13, .055); if(e.ta) o += barra(M, s0, fx0, (y || 0) + .24, .055); o += 'Q '; continue; }
      if(hx) arr += '<' + hx + '>';
      var tr = e.fb === 1 ? 2 : (e.fb === -1 ? 0 : base.tr), col = e.col ? colorOp(e.col) : base.col;
      if(!col && e.fb === 1) col = base.gordo || '';
      o += 'q ' + col + (e.fb === 1 ? num(tm * .032) + ' w ' : (tr ? base.w : '')) + 'BT ' + (tr ? tr + ' Tr ' : '') + '/' + this.nomLetra(f) + ' 1 Tf ' + mtx(R) + ' Tm [' + arr + '] TJ ET ';
      var fx = uk.s + uk.w; if(i < gs.length && clave(gs[i].e) === kl) fx = gs[i].s;
      if(e.u) o += barra(M, s0, fx, (y || 0) - .13, .055); if(e.ta) o += barra(M, s0, fx, (y || 0) + .24, .055);
      o += 'Q ';
    }
    return o;
  };
  /* las letras de una hoja escaneada no se vuelven a dibujar: se ponen los mismos puntos de la foto, recortados y sin su fondo. Debajo va el texto
     invisible, para que se pueda buscar y copiar */
  Hoja.prototype.recortes = function(gs, M, y, e, base){
    var o = '', i = 0, F = G.PDF_FOTO, self = this;
    while(i < gs.length){
      var g = gs[i], ob = g.f.es, C = g.f.C, h = ob.pg[g.c], ds = g.s - h.s, a = h.a, z = h.z, j = i + 1; while(j < gs.length && gs[j].c === gs[j-1].c + 1 && gs[j].f === g.f && Math.abs(gs[j].s - ob.pg[gs[j].c].s - ds) < 1e-4){ z = ob.pg[gs[j].c].z; j++; }
      var p = C.pz['r' + ob.es.r], quieta = base.quieta && Math.abs(ds) < 1e-6; if(j - i > 1 || quieta){ z = ob.pg[gs[j-1].c].z; }
      if(p && !quieta){ var hex = e.col && e.col.toLowerCase() !== ob.col.toLowerCase() ? e.col : '', T = mul(mul([p.w, 0, 0, -p.h, p.x0, p.y0 + p.h], C.P), mul(mul(inv(ob.R), [1, 0, 0, 1, ds, y]), M)); o += 'q ' + poli([pto(M, a + ds, y - 1.2), pto(M, z + ds, y - 1.2), pto(M, z + ds, y + 1.8), pto(M, a + ds, y + 1.8)]) + 'W n ' + mtx(T) + ' cm /' + self.nomFoto(C, p, hex) + ' Do Q '; }
      i = j;
    }
    return o + this.oculto(gs.map(function(g){ return { s: g.s, u: g.f.es.pg[g.c].u, w: g.w }; }), gs[0].f.gen + '0', M, y);
  };
  /* texto que no se ve, encima de la foto */
  Hoja.prototype.oculto = function(L, k, M, y){ var F = G.PDF_FOTO, o = '', act = null, ant = null; L.forEach(function(g){ var c = F.glifo(k, g.u); if(!c) return; if(ant && g.s - ant.s - ant.w > .1){ act.h += '20'; o += cierra(); act = null; } if(!act) act = { s: g.s, h: '' }; act.h += aHex(c.c); ant = g; }); if(act) o += cierra(); return o ? 'q BT 3 Tr /' + this.nomLetra('ttf:' + k) + ' 1 Tf ' + o + 'ET Q ' : ''; function cierra(){ return mtx(mul([1, 0, 0, 1, act.s, y || 0], M)) + ' Tm <' + act.h + '> Tj '; } };
  Hoja.prototype.nomFoto = function(C, p, hex, pre){ var N = L().PDFName, nm = 'Ob' + (pre || 'R') + C.id + p.k + (hex || '').replace('#', ''), X = this.sub('XObject'), c = delDoc(this.doc).i; nm = nm.replace(/[^A-Za-z0-9]/g, '_'); if(!c[nm]) c[nm] = { ref: G.PDF_FOTO.enPdf(this.ctx, p, hex, this.rapido) }; if(!X.get(N.of(nm))) X.set(N.of(nm), c[nm].ref); return nm; };
  /* lo que se reconoció en la foto pasa a ser parte de la hoja: textos y firmas como cualquier otro objeto */
  Hoja.prototype.ponFoto = function(C){
    if(!C) return this; var self = this; if(!this.foto) this.objs.forEach(function(o){ if(o.t === 'txt' && !o.es && nuestra(o)) o.suelto = true; }); this.foto = C; C.objs.forEach(function(o){ if(self.porId[o.id] === o) return; self.porId[o.id] = o; self.objs.push(o); }); 
    if(!this.conReglas && C.reglas){ this.conReglas = true; C.reglas.forEach(function(c){ self.todos.push({ t: 'fig', cj: c, id: -1 }); }); }
    return this;
  };
  /* antes de escribir: los recortes y los parches que hacen falta */
  Hoja.prototype.preparaFoto = function(ed){
    var C = this.foto, F = G.PDF_FOTO, self = this, q = ed.q || {}, it = ed.it || [], T = {}, par = [], tex = false, S = []; if(it.some(function(x){ return x.t === 'txt' && /^[kmatcnv]$/.test(x.fam || ''); })) S.push(F.letras()); if(!C) return Promise.all(S).then(function(){ return { q: {} }; });
    var veces = {}, quieta = {}; it.forEach(function(x){ if(x.t === 'org') veces[x.o] = (veces[x.o] || 0) + 1; });
    it.forEach(function(x){ if(x.t !== 'org') return; var o = self.porId[x.o]; if(!o || !o.es) return; if(o.t === 'img'){ T['i' + o.id] = o.es; return; }
      var c = self.coloca(x), fijas = {}, n = 0, suyo = veces[x.o] === 1 && q[x.o] && esId(x.m) && !x.col && !x.tr && (x.op == null || x.op >= 1); c.r.forEach(function(g){ if(!g.f.es) return; if(suyo && g.f === o.f && Math.abs(g.s - o.pg[g.c].s) < 1e-6){ fijas[g.c] = 1; n++; } else T['r' + g.f.es.es.r] = g.f.es.es; }); if(n) quieta[x.o] = fijas; });
    Object.keys(T).forEach(function(k){ S.push(F.trozo(C, T[k])); });
    Object.keys(q).forEach(function(id){ var o = self.porId[id]; if(!o || !o.es) return; var tr = null; if(o.t === 'txt' && (quieta[id] || o.parte)){ /* solo se limpia debajo de las letras que cambian */ quieta[id] = quieta[id] || {}; tr = []; var ult = null; o.gl.forEach(function(g){ if(g.c == null) return; if(quieta[id][g.c]){ ult = null; return; } if(ult) ult[1] = g.z; else tr.push(ult = [g.a, g.z]); }); if(!tr.length) return; var U = o.U, s = o.x.f.sx; tr = tr.map(function(t){ var a = pto(U, t[0] * s, 0), b = pto(U, t[1] * s, 0); return o.x.ver ? [Math.min(a[1], b[1]), Math.max(a[1], b[1])] : [a[0], b[0]]; }); } S.push(F.tapa(C, o.es, tr).then(function(p){ if(p) par.push([+id, p]); })); });
    return Promise.all(S).then(function(){ par.sort(function(a, b){ return a[0] - b[0]; }); return { q: quieta, par: par }; });
  };
  Hoja.prototype.anchoNat = function(g){ if(typeof g.f === 'string' || g.f.es) return g.w; return codigos(g.f, g.c).reduce(function(s, c){ return s + anchoG(g.f, c[0]) / 1000; }, 0); };
  function poli(q){ return q.map(function(p, i){ return num(p[0]) + ' ' + num(p[1]) + (i ? ' l ' : ' m '); }).join('') + 'h '; }
  function barra(M, x0, x1, y, g){ return poli([pto(M, x0, y), pto(M, x1, y), pto(M, x1, y + g), pto(M, x0, y + g)]) + 'f '; }

  Hoja.prototype.pinta = function(it){
    var m = it.m || ID, o, s = 'q ', self = this;
    if(it.op != null && it.op < 1) s += this.eg({ op: it.op });
    if(it.t === 'org'){
      o = this.porId[it.o]; if(!o) return '';
      if(o.t === 'txt'){
        var c = this.coloca(it), R = mul(o.R, m), ek = Math.sqrt(Math.abs(o.st.ctm[0]*o.st.ctm[3] - o.st.ctm[1]*o.st.ctm[2])) * Math.sqrt(Math.abs(m[0]*m[3] - m[1]*m[2]));
        var qt = o.es && this.quietas && this.quietas[o.id], rr = qt ? c.r.filter(function(g){ return !(g.f === o.f && qt[g.c]); }) : c.r;
        return 'q ' + estado(o.st) + (it.op != null && it.op < 1 ? this.eg({ op: it.op }) : '') + (qt ? this.oculto(c.r.filter(function(g){ return g.f === o.f && qt[g.c]; }).map(function(g){ return { s: g.s, u: o.pg[g.c].u, w: g.w }; }), o.f.gen + '0', R, 0) : '') + this.renglon(rr, R, 0, { tr: o.st.Tr, col: '', w: num(o.st.lw * ek) + ' w ', gordo: trazo(o.st.fcs) + ' ' + trazo(o.st.fc) + ' ' }) + 'Q\n';
      }
      s = 'q ' + mtx(m) + ' cm ' + estado(o.st) + (it.op != null && it.op < 1 ? this.eg({ op: it.op }) : '') + this.coloresFig(it) + mtx(o.st.ctm) + ' cm ' + this.recorte(it) + (o.es ? this.figFoto(o) : this.base.slice(o.ini, o.fin)) + ' Q\n';
      return s;
    }
    if(it.t === 'txt'){
      var a = this.arma(it), M = mul([a.tam, 0, 0, a.tam, 0, 0], m);
      if(it.fon) s += 'q ' + colorOp(it.fon) + poli([pto(m, -2, 2), pto(m, a.W + 2, 2), pto(m, a.W + 2, -a.H - 2), pto(m, -2, -a.H - 2)]) + 'f Q ';
      s += colorOp('#000000');
      a.l.forEach(function(l){ var gs = l.g.filter(function(g){ return g.c != null; }); if(gs.length) s += self.renglon(gs, M, l.y, { tr: 0, col: '', w: '' }); });
      return s + 'Q\n';
    }
    if(it.t === 'img'){
      var nm = 'Ob' + it.img, X = this.sub('XObject'), N = L().PDFName, e = delDoc(this.doc).i[it.img]; if(!e) return ''; if(!X.get(N.of(nm))) X.set(N.of(nm), e.ref);
      return s + mtx(m) + ' cm ' + this.recorte(it) + '/' + nm + ' Do Q\n';
    }
    if(it.t === 'marca'){
      if(it.k === 'res') s += this.eg({ op: it.op == null ? 1 : it.op, mul: true }) + colorOp(it.col || '#FFE34D'); else s += colorOp(it.col || '#D11A1A');
      it.qs.forEach(function(q){ var p = q.map(function(v){ return pto(m, v[0], v[1]); }); if(it.k === 'res'){ s += poli(p) + 'f '; return; } var h = Math.hypot(p[3][0]-p[0][0], p[3][1]-p[0][1]), M2 = [p[1][0]-p[0][0], p[1][1]-p[0][1], p[3][0]-p[0][0], p[3][1]-p[0][1], p[0][0], p[0][1]], g = Math.max(.055, .6 / (h || 1)); s += barra(M2, 0, 1, it.k === 'sub' ? .06 : .42, g); });
      return s + 'Q\n';
    }
    if(it.t === 'forma'){
      var p = it.p.map(function(v){ return pto(m, v[0], v[1]); }), rel = it.rel && it.k !== 'linea' && it.k !== 'flecha' && it.k !== 'lapiz', bor = it.bor && it.gr !== 0, fin = rel && bor ? 'B ' : (rel ? 'f ' : (bor ? 'S ' : 'n '));
      if(rel) s += rgbDe(it.rel).map(num).join(' ') + ' rg '; if(bor) s += rgbDe(it.bor).map(num).join(' ') + ' RG ' + num(it.gr || 1) + ' w 1 J 1 j ';
      if(it.k === 'rect') s += '0 j ' + poli(p) + fin;
      else if(it.k === 'elipse'){ var K = .5523, ce = [(p[0][0]+p[2][0])/2, (p[0][1]+p[2][1])/2], ux = [(p[1][0]-p[0][0])/2, (p[1][1]-p[0][1])/2], uy = [(p[3][0]-p[0][0])/2, (p[3][1]-p[0][1])/2], q = function(a1, b1){ return num(ce[0]+ux[0]*a1+uy[0]*b1) + ' ' + num(ce[1]+ux[1]*a1+uy[1]*b1) + ' '; }; s += q(1,0) + 'm ' + q(1,K) + q(K,1) + q(0,1) + 'c ' + q(-K,1) + q(-1,K) + q(-1,0) + 'c ' + q(-1,-K) + q(-K,-1) + q(0,-1) + 'c ' + q(K,-1) + q(1,-K) + q(1,0) + 'c h ' + fin; }
      else if(it.k === 'lapiz'){ s += p.map(function(v, i){ return num(v[0]) + ' ' + num(v[1]) + (i ? ' l ' : ' m '); }).join('') + 'S '; }
      else { var A = p[0], B = p[1], g2 = it.gr || 1, d = Math.hypot(B[0]-A[0], B[1]-A[1]) || 1, ux2 = [(B[0]-A[0])/d, (B[1]-A[1])/d];
        if(it.k === 'flecha'){ var h2 = Math.min(d, 6 + g2 * 3.2), w2 = h2 * .42, C = [B[0]-ux2[0]*h2, B[1]-ux2[1]*h2]; s += num(A[0]) + ' ' + num(A[1]) + ' m ' + num(C[0]) + ' ' + num(C[1]) + ' l S ' + rgbDe(it.bor).map(num).join(' ') + ' rg ' + poli([B, [C[0]-ux2[1]*w2, C[1]+ux2[0]*w2], [C[0]+ux2[1]*w2, C[1]-ux2[0]*w2]]) + 'f '; }
        else s += num(A[0]) + ' ' + num(A[1]) + ' m ' + num(B[0]) + ' ' + num(B[1]) + ' l S '; }
      return s + 'Q\n';
    }
    return '';
  };
  Hoja.prototype.figFoto = function(o){ var C = this.foto, p = C && C.pz[clavF(o.es)]; if(!p) return ''; /* el recorte trae un borde: se acomoda a su sitio */ return mtx(mul(mul([p.w, 0, 0, -p.h, p.x0, p.y0 + p.h], C.P), inv(o.st.ctm))) + ' cm /' + this.nomFoto(C, p) + ' Do'; };
  function clavF(q){ return q.r ? 'r' + q.r : (q.d ? 'd' + q.d : 'z' + q.z.join('_') + (q.todo ? 't' : '')); }
  Hoja.prototype.recorte = function(it){ var r = it.rec; return r ? num(r[0]) + ' ' + num(r[1]) + ' ' + num(r[2]-r[0]) + ' ' + num(r[3]-r[1]) + ' re W n ' : ''; };
  Hoja.prototype.coloresFig = function(it){ return (it.colR ? rgbDe(it.colR).map(num).join(' ') + ' rg ' : '') + (it.colB ? rgbDe(it.colB).map(num).join(' ') + ' RG ' : ''); };

  /* las cuatro esquinas de algo, ya con sus cambios */
  Hoja.prototype.cuadro = function(it){
    var m = it.m || ID, o, tr = function(q){ return q.map(function(p){ return pto(m, p[0], p[1]); }); };
    if(it.t === 'org'){
      o = this.porId[it.o]; if(!o) return null;
      if(o.t === 'txt'){ var c = this.coloca(it), x0 = c.x0, x1 = Math.max(c.x1, x0 + .2); if(it.tx == null && it.b == null && it.i == null && !it.tr){ x0 = o.s0; x1 = o.s1; } return tr([pto(o.R, x0, o.f.des), pto(o.R, x1, o.f.des), pto(o.R, x1, o.f.asc), pto(o.R, x0, o.f.asc)]); }
      if(it.rec || (o.t === 'img' && !o.st.clipR)){ var r = it.rec || [0, 0, 1, 1], k = o.st.ctm; return tr([pto(k, r[0], r[1]), pto(k, r[2], r[1]), pto(k, r[2], r[3]), pto(k, r[0], r[3])]); }
      return tr(o.q);
    }
    if(it.t === 'txt'){ var a = this.arma(it), w = Math.max(a.W, a.tam * .3); return tr([[0, -a.H], [w, -a.H], [w, 0], [0, 0]]); }
    if(it.t === 'img'){ var e = it.rec || [0, 0, 1, 1]; return tr([[e[0], e[1]], [e[2], e[1]], [e[2], e[3]], [e[0], e[3]]]); }
    var pts = it.t === 'marca' ? [].concat.apply([], it.qs) : it.p, b = caja(pts.map(function(p){ return pto(m, p[0], p[1]); })), g = it.t === 'forma' ? (it.gr || 0) / 2 + (it.k === 'flecha' ? 2 : 0) : 0;
    return [[b[0]-g, b[1]-g], [b[2]+g, b[1]-g], [b[2]+g, b[3]+g], [b[0]-g, b[3]+g]];
  };

  /* pone los cambios en la hoja. ed = { q:{id:1} lo que sale de su sitio, it:[…] lo que se escribe, an:{…} anotaciones, corte:[x0,y0,x1,y1] } */
  Hoja.prototype.aplica = function(ed, imgs){
    var P = L(), N = P.PDFName, self = this, nd = this.page.node, c = delDoc(this.doc), seq = Promise.resolve();
    ed = ed || {}; var it = ed.it || [];
    it.forEach(function(x){ if(x.t === 'img' && !c.i[x.img]) seq = seq.then(function(){ var b = imgs && imgs[x.img]; if(!b || c.i[x.img]) return; return (b.mime === 'image/png' ? self.doc.embedPng(b.bytes) : self.doc.embedJpg(b.bytes)).then(function(e){ c.i[x.img] = e; }); }); });
    return seq.then(function(){ return self.foto || it.some(function(x){ return x.t === 'txt' && /^[kmatcnv]$/.test(x.fam || ''); }) ? self.preparaFoto(ed) : null; }).then(function(pf){
      self.quietas = pf ? pf.q : null; var q = ed.q || {}, cam = self.cortes.slice(), enSitio = {}, veces = {}, hay = it.length > 0;
      it.forEach(function(x){ if(x.t === 'org') veces[x.o] = (veces[x.o] || 0) + 1; });
      it.forEach(function(x){ var o = x.t === 'org' && self.porId[x.o]; if(!o || o.es || o.t === 'txt' || x.z || veces[x.o] > 1 || !q[x.o]) return; var b = caja(self.cuadro(x)), k = o.st.clip; if(o.st.clipR && b[0] >= k[0] - .6 && b[1] >= k[1] - .6 && b[2] <= k[2] + .6 && b[3] <= k[3] + .6) enSitio[x.o] = x; });
      Object.keys(q).forEach(function(id){
        hay = true; var o = self.porId[id]; if(!o || o.es) return;
        if(o.ops){ o.ops.forEach(function(p){ cam.push([p.ini, p.fin, ' ' + p.rep + ' ']); }); return; }
        var x = enSitio[id], r = ' ';
        if(x){ var k = o.st.ctm, ik = inv(k), dm = ik ? mul(mul(k, x.m || ID), ik) : ID; r = ' q ' + (x.op != null && x.op < 1 ? self.eg({ op: x.op }) : '') + mtx(dm) + ' cm ' + self.coloresFig(x) + self.recorte(x) + self.base.slice(o.ini, o.fin) + ' Q '; }
        cam.push([o.ini, o.fin, r]);
      });
      if(hay){
        var fondo = '', frente = ''; it.forEach(function(x){ if(x.t === 'org' && enSitio[x.o] === x) return; var s = self.pinta(x); if(x.z === 'fondo') fondo = fondo + s; else frente += s; });
        var par = '', C = self.foto;
        if(C && pf){ (pf.par || []).forEach(function(z){ var p = z[1]; par += 'q ' + mtx(mul([p.w, 0, 0, -p.h, p.x0, p.y0 + p.h], C.P)) + ' cm /' + self.nomFoto(C, p, '', 'P') + ' Do Q\n'; }); /* el resto de la hoja también queda con su texto, para buscarlo */ C.objs.forEach(function(o){ if(o.t === 'txt' && !q[o.id]) par += 'q ' + self.oculto(o.gl.filter(function(g){ return g.c != null; }), o.f.gen + '0', o.R, 0) + 'Q\n'; }); }
        var t = 'q\n' + (C ? '' : fondo) + aplicaCambios(self.base, cam) + '\n' + new Array(self.abiertos + 1).join('Q ') + 'Q\n' + (C ? par + fondo : '') + frente;
        if(self.refC) self.ctx.delete(self.refC);
        self.refC = self.ctx.register(self.rapido ? self.ctx.stream(s2b(t)) : self.ctx.flateStream(s2b(t))); nd.set(N.of('Contents'), self.refC);
      } else if(self.contentsO){ if(self.nf || self.cortes.length){ self.refC = self.refC || self.ctx.register(self.ctx.flateStream(s2b('q\n' + aplicaCambios(self.base, self.cortes.slice()) + '\n' + new Array(self.abiertos + 1).join('Q ') + 'Q\n'))); nd.set(N.of('Contents'), self.refC); } else { if(self.refC){ self.ctx.delete(self.refC); self.refC = null; } nd.set(N.of('Contents'), self.contentsO); } }
      /* anotaciones */
      if(self.annots0 instanceof P.PDFArray){ var an = ed.an || {}, A = self.ctx.obj([]); for(var i = 0; i < self.annots0.size(); i++){ var v = an[i]; if(v === 'x') continue; var ref = self.annots0.get(i); if(v){ var d = self.annots0.lookup(i).clone(self.ctx), r = lista(d.lookup(N.of('Rect'))).map(function(z){ return numero(z); }), a0 = pto(v, r[0], r[1]), a1 = pto(v, r[2], r[3]); d.set(N.of('Rect'), self.ctx.obj([a0[0], a0[1], a1[0], a1[1]])); ref = self.ctx.register(d); } A.push(ref); } nd.set(N.of('Annots'), A); }
      /* recortar la hoja */
      for(var kk in self.cajas){ if(self.cajas[kk]) nd.set(N.of(kk), self.cajas[kk]); else nd.delete(N.of(kk)); }
      if(ed.corte){ ['TrimBox', 'BleedBox', 'ArtBox'].forEach(function(z){ nd.delete(N.of(z)); }); nd.set(N.of('MediaBox'), self.ctx.obj(ed.corte.map(function(z){ return +z.toFixed(3); }))); nd.set(N.of('CropBox'), self.ctx.obj(ed.corte.map(function(z){ return +z.toFixed(3); }))); }
    });
  };

  /* el párrafo al que pertenece un renglón: los de arriba y abajo con la misma letra, el mismo tamaño y la misma separación */
  Hoja.prototype.parrafo = function(id, q){
    var o = this.porId[id], self = this; if(!o || o.t !== 'txt') return null; q = q || {};
    var iR = inv(o.R), C = []; this.objs.forEach(function(p){ if(p.t !== 'txt' || (q[p.id] && p !== o) || Math.abs(p.tam - o.tam) > o.tam * .03 || p.f.fam !== o.f.fam || p.col !== o.col) return; if(Math.abs(p.R[0]-o.R[0]) + Math.abs(p.R[1]-o.R[1]) > o.tam * .05) return; var a = pto(iR, pto(p.R, p.s0, 0)[0], pto(p.R, p.s0, 0)[1]), b = pto(iR, pto(p.R, p.s1, 0)[0], pto(p.R, p.s1, 0)[1]); C.push({ o: p, y: a[1], a: a[0], b: b[0] }); });
    /* los pedazos de un mismo renglón (por ejemplo, una palabra en negrita) van juntos */
    var R = []; C.sort(function(x, y){ return y.y - x.y || x.a - y.a; }).forEach(function(c){ var u = R[R.length - 1]; if(u && Math.abs(u.y - c.y) < .12 && c.a - u.b < 1.2 && c.a - u.b > -.5){ u.l.push(c); u.b = Math.max(u.b, c.b); } else R.push({ y: c.y, a: c.a, b: c.b, l: [c] }); });
    var k = -1; R.forEach(function(r, i){ if(r.l.some(function(c){ return c.o === o; })) k = i; }); if(k < 0) return null;
    var sel = [R[k]], paso = 0, bordes = [];   /* las líneas de una tabla separan los renglones: cada celda es aparte */
    this.todos.forEach(function(p){ if(p.t !== 'fig' || !p.cj) return; [p.cj[1], p.cj[3]].forEach(function(y, z){ var u = pto(iR, p.cj[0], y), v = pto(iR, p.cj[2], y); if(Math.abs(u[1] - v[1]) < .1 && Math.abs(v[0] - u[0]) > 1) bordes.push([u[1], Math.min(u[0], v[0]), Math.max(u[0], v[0])]); }); });
    var hayLinea = function(arr, aba){ var a = Math.max(arr.a, aba.a), b = Math.min(arr.b, aba.b); return bordes.some(function(l){ return l[0] < arr.y - .05 && l[0] > aba.y + .45 && Math.min(l[2], b) - Math.max(l[1], a) > (b - a) * .6; }); };
    var une = function(dir){ var act = R[k], i = k + dir; while(i >= 0 && i < R.length){ var r = R[i], d = Math.abs(act.y - r.y); if(d < .3){ i += dir; continue; } if(d > 1.75 || (paso && Math.abs(d - paso) > .12)) break; var sol = Math.min(act.b, r.b) - Math.max(act.a, r.a); if(sol < Math.min(act.b - act.a, r.b - r.a) * .4){ i += dir; continue; } var arr = dir < 0 ? r : act, aba = dir < 0 ? act : r; if(hayLinea(arr, aba)) break;
        var ancho = Math.max(arr.b, aba.b) - Math.min(arr.a, aba.a); if(arr.b < Math.max(aba.b, sel.reduce(function(m, z){ return Math.max(m, z.b); }, 0)) - Math.max(6, ancho * .22) && Math.abs(arr.a - aba.a) < .6) break;   /* el de arriba quedó corto: ahí terminó el párrafo */
        if(aba.a - arr.a > 1.2 && Math.abs((aba.a + aba.b) - (arr.a + arr.b)) > 1.5 && /^[\s]*([-•·▪]|\d+[.)]|[a-z][.)])/.test(aba.l[0].o.tx)) break;
        if(/^\s*([•·▪\u25a1]|\d+[.)]|[a-zA-Z][.)])\s/.test(aba.l[0].o.tx)) { break; }
        paso = paso || d; if(dir < 0) sel.unshift(r); else sel.push(r); act = r; i += dir; } };
    une(-1); une(1); if(sel.length < 2) return null;
    var a0 = Math.min.apply(null, sel.map(function(r){ return r.a; })), b0 = Math.max.apply(null, sel.map(function(r){ return r.b; })), izq = sel.slice(1).every(function(r){ return Math.abs(r.a - a0) < .5; }), der = sel.slice(0, -1).every(function(r){ return Math.abs(r.b - b0) < .5; }), cen = !izq && sel.every(function(r){ return Math.abs((r.a + r.b) - (a0 + b0)) < 1.2; });
    var tx = sel.map(function(r){ return r.l.map(function(c, i){ return (i && !/ $/.test(r.l[i-1].o.tx) && c.a - r.l[i-1].b > .12 ? ' ' : '') + c.o.tx; }).join('').trim(); }).reduce(function(s, t){ return !s ? t : (/[a-záéíóúñ]-$/.test(s) && /^[a-záéíóúñ]/.test(t) ? s.slice(0, -1) + t : s + ' ' + t); }, '');
    var y0 = sel[0].y, prin = sel[0].l[0].o, asc = Math.max(.72, prin.f.asc), org = pto(o.R, a0, y0 + asc), tam = o.tam, hx = Math.hypot(o.R[0], o.R[1]);
    return { ids: [].concat.apply([], sel.map(function(r){ return r.l.map(function(c){ return c.o.id; }); })), n: sel.length, it: { t: 'txt', tx: tx, fam: 'o:' + prin.id, b: prin.b, i: prin.i, tam: tam, col: prin.col || '#000000', al: cen ? 'c' : (izq && der ? 'j' : (!izq && der ? 'd' : 'i')), an: (b0 - a0) * hx + tam * .06, lh: paso || 1.2, m: [o.R[0]/hx, o.R[1]/hx, o.R[2]/tam, o.R[3]/tam, org[0], org[1]] } };
  };

  G.PDF_MOTOR = { Hoja: Hoja, nuestra: nuestra, preparar: preparar, mul: mul, inv: inv, pto: pto, caja: caja, cruza: cruza, ID: ID, esId: esId, hexDe: hexDe, rgbDe: rgbDe, recorre: recorre };
})(typeof window !== 'undefined' ? window : globalThis);
