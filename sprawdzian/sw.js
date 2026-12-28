/* Praca bez internetu. Własne schowki zaczynają się od „sprawdzian-”, żeby nie ruszać innych aplikacji pod tym adresem. */
const C="sprawdzian-83769ccea5",FILES=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("sprawdzian-")&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(C).then(c=>c.match(e.request.mode==="navigate"?"index.html":e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
