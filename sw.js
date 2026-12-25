/* Praca bez internetu: wszystko z pamięci podręcznej, nowa wersja włącza się po zgodzie użytkownika */
const C="atlas-8f8c98d91f",FILES=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"}))))));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("atlas-")&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("message",e=>{if(e.data==="update")self.skipWaiting()});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.open(C).then(c=>c.match(e.request.mode==="navigate"?"index.html":e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
