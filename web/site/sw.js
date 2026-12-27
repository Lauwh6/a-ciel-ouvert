// Tout est gardé sur le téléphone à la première visite. VERSION change à chaque fabrication.
const VERSION="ciel-dbda65adebf5",FICHIERS=["./", "app.js", "astronomy.js", "bonhomme.js", "catalog.js", "fields.js", "fonts/alegreya-400-latin.woff2", "fonts/alegreya-500-latin.woff2", "fonts/alegreya-700-latin.woff2", "fonts/josefin-var-latin.woff2", "icones/icone-180.png", "icones/icone-192.png", "icones/icone-512.png", "icones/icone.svg", "manifest.webmanifest", "moon.js", "noel.js", "nord.js", "notes.js", "paysage.js", "quiz.js", "sons.js", "style.css", "web.css", "web.js"];
self.addEventListener("install",e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FICHIERS.map(f=>new Request(f,{cache:"reload"}))))));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("ciel-")&&x!=VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("message",e=>{if(e.data=="go")self.skipWaiting()});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!="GET"||new URL(r.url).origin!=location.origin)return;
  e.respondWith(caches.open(VERSION).then(async c=>await c.match(r.mode=="navigate"?"./":r,{ignoreSearch:true})||fetch(r)));
});
