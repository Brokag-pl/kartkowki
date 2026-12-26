/* Zadania z podręczników nie są częścią aplikacji ani repozytorium. Aplikacja pobiera je raz z osobnego serwera
   (server-books/), trzyma zaszyfrowane na urządzeniu i dalej działa bez internetu. */
"use strict";
let EXTRA=[];
const BK_STORE="atlas-books";
async function loadBooks(){
  try{const s=localStorage.getItem(BK_STORE),k=localStorage.getItem("atlas-key");if(!s||!k)return;
    const d=JSON.parse(await openBox(JSON.parse(s),await crypto.subtle.importKey("raw",b64(k),"AES-GCM",false,["decrypt"])));
    for(const c in d.books){const x=d.books[c];BOOKS[c]={name:x.name,level:x.level,ext:true};UNITS[c]=x.units;UG[c]=x.units.map(()=>[])}
    EXTRA=d.q.map(q=>q.open?q:{...q,wrong:q.wrong.slice(0,2)}); // czwarta odpowiedź czeka na nowy układ kartki
    BK=null;QC=null;
  }catch(e){}
}
async function syncBooks(){
  const k=localStorage.getItem("atlas-key");if(!BOOKS_URL||!k)return;
  try{const h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("books|"+k)),t=[...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,"0")).join("");
    const r=await fetch(BOOKS_URL+"/v1/books",{headers:{Authorization:"Bearer "+t},cache:"no-store"});if(!r.ok)return;
    const s=await r.text();if(s===localStorage.getItem(BK_STORE))return;
    localStorage.setItem(BK_STORE,s);await loadBooks();if(cur.name==="home"||cur.name==="topics")render();
  }catch(e){} // brak internetu: zostaje to, co już jest
}
