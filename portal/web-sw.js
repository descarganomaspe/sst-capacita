/* OBRASST · la web instalada en la computadora (23/12/2026)
   Marcelo: «para WhatsApp Web, con Edge, me sale la opción de descargarlo como aplicativo… eso quiero para OBRASST
   web, con las mismas funciones que por la web». Este service worker solo hace dos cosas: deja que el navegador
   ofrezca «Instalar OBRASST» y, si al abrir no hay internet, muestra un aviso claro en vez de la página del
   navegador. NO guarda datos ni archivos: todo sigue viniendo de la web, igual que en el navegador. */
self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){ e.waitUntil(self.clients.claim()); });
var SIN_RED = '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OBRASST · sin conexión</title>' +
  '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F4F6F8;color:#0B2A3A;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:24px}' +
  '.c{max-width:420px;text-align:center}h1{font-size:20px}p{color:#475569;line-height:1.5}button{margin-top:12px;background:#F5B700;border:0;border-radius:10px;padding:11px 18px;font-weight:700;font-size:15px;cursor:pointer}</style></head>' +
  '<body><div class="c"><h1>No hay conexión a internet</h1><p>OBRASST en la computadora trabaja con los datos de la web. Revisa tu conexión y vuelve a intentarlo.</p>' +
  '<button onclick="location.reload()">Reintentar</button></div></body></html>';
self.addEventListener('fetch', function(e){
  var r = e.request;
  if(r.mode !== 'navigate' || r.method !== 'GET') return;   /* lo demás va directo a la red, como siempre */
  e.respondWith(fetch(r).catch(function(){ return new Response(SIN_RED, { headers:{ 'Content-Type':'text/html; charset=utf-8' } }); }));
});
