/* Praca bez internetu: wszystko z pamięci podręcznej, nowa wersja włącza się po zgodzie użytkownika */
/* czytnik PDF (okładki) jest duży i rzadko się zmienia: ma własny schowek, żeby nie pobierać go przy każdej aktualizacji */
const PDF="pdfjs-4.10.38",PDFF=["pdfjs.min.js","pdfjs.worker.min.js"];
const C="atlas-c397fb69a0",FILES=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>caches.open(PDF)).then(c=>Promise.all(PDFF.map(f=>c.match(f).then(r=>r||c.add(f)))))));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith("atlas-")&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("message",e=>{if(e.data==="update")self.skipWaiting()});
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin||new URL(e.request.url).pathname.includes("/sprawdzian/"))return; // „Sprawdzian” to osobna aplikacja
  e.respondWith(caches.open(C).then(c=>c.match(e.request.mode==="navigate"?"index.html":e.request,{ignoreSearch:true})).then(r=>r||caches.match(e.request)).then(r=>r||fetch(e.request)))});
