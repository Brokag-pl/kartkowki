/* ================= Moje pliki: wczytane pliki jako osobne pozycje, z miniaturką ================= */
"use strict";
/* Plik to zadania wczytane razem (q.imp) oraz opis w D.files: nazwa, okładka, ids zadań, które już były w bazie.
   Pliki wczytane przed tą funkcją nie mają opisu i powstają z samych zadań. q.only = tylko w „Moich plikach”. */
const FILE_COL=["#1d5c8f","#8a4b12","#2f6b3a","#6a3d8f","#8f2d4a","#2f5f66"];
function myFiles(){
  const F=new Map(),b=bank(),all=allQ(),ok=id=>all.has(id)&&!isHid(id);
  for(const q of Object.values(D.own)){if(b[q.id]||isHid(q.id))continue;const k=String(q.imp||q.t);let f=F.get(k);
    if(!f)F.set(k,f={id:k,t:+k,name:q.impName||"",marked:!!q.imp,own:[],extra:[]});f.own.push(q.id)}
  for(const[k,m]of Object.entries(D.files)){let f=F.get(k);if(!f)F.set(k,f={id:k,t:+k||m.t,name:"",marked:true,own:[],extra:[]});
    f.meta=m;f.extra=(m.ids||[]).filter(id=>ok(id)&&!f.own.includes(id))}
  return[...F.values()].map(f=>({...f,ids:[...f.own,...f.extra],name:(f.meta&&f.meta.name)||f.name.replace(/\.(xlsx|csv|tsv|txt)$/i,"")||`Dodane ${today(f.t)}`,cover:f.meta&&f.meta.cover||""}))
    .filter(f=>f.ids.length&&(f.marked||f.ids.length>1)).sort((a,b)=>b.t-a.t);
}
const saveFile=(id,m)=>{D.files[id]={...D.files[id],...m,t:Date.now()};return put("files",D.files)};
const thumb=(name,cover)=>{if(cover)return`<img class="cov" src="${esc(cover)}" alt="">`;let h=0;for(const c of name)h=(h*31+c.codePointAt(0))>>>0;
  return`<span class="cov" style="background:${FILE_COL[h%FILE_COL.length]}" aria-hidden="true">${esc(name.slice(0,30))}</span>`};
const fileIds=p=>{const s=new Set();if(p.files&&p.files.length)for(const f of myFiles())if(p.files.includes(f.id))f.ids.forEach(id=>s.add(id));return s};
/* pierwszy zaznaczony plik odznacza działy wybrane z góry; odznaczenie ostatniego je przywraca */
function setFiles(p,ids){
  const had=!!(p.files&&p.files.length);p.files=ids;
  if(!had&&ids.length&&!p.touched){p.saved=p.subs;p.subs=[]}
  else if(had&&!ids.length&&!p.touched&&p.saved)p.subs=p.saved;
}
/* pozycja „Moje pliki” na górze listy działów */
function filesList(p){
  const F=myFiles();if(!F.length)return"";
  const live_=new Set(F.map(f=>f.id));p.files=(p.files||[]).filter(i=>live_.has(i));
  const S=new Set(p.files),op=openT.has("files"),all=new Set(F.flatMap(f=>f.ids));
  const head=`<div class="top">${opt("ck",S.size===F.length?1:S.size?2:0,"📁 Moje pliki",S.size&&S.size<F.length?`wybrano ${S.size} z ${F.length}`:"",String(all.size),()=>{setFiles(p,S.size===F.length?[]:F.map(f=>f.id));redo()})}${btn("",op?"x":"dn",()=>{op?openT.delete("files"):openT.add("files");redo()},"",`aria-expanded="${op}" aria-label="${op?"Zwiń":"Pokaż"}: Moje pliki"`)}</div>`;
  if(!op)return head;
  return head+`<div class="subs">${F.map(f=>{const n=f.ids.filter(id=>suits(allQ().get(id),p)).length;
    return opt("ck",S.has(f.id),`${thumb(f.name,f.cover)}<span>${esc(f.name)}${n<f.ids.length?`<small>do tej kartkówki pasuje ${n} z ${f.ids.length}</small>`:""}</span>`,"",String(n),()=>{S.has(f.id)?S.delete(f.id):S.add(f.id);setFiles(p,[...S]);redo()},`data-file="${esc(f.id)}"`)}).join("")}</div>`;
}

/* ---- okładka ---- */
let pdfLib=null;
async function pdfjs(){
  if(!pdfLib){const l=await import(new URL("pdfjs.min.js",location.href).href);l.GlobalWorkerOptions.workerSrc=new URL("pdfjs.worker.min.js",location.href).href;pdfLib=l}
  return pdfLib;
}
const jpeg=(c,w)=>{const o=document.createElement("canvas");o.width=w;o.height=Math.max(1,Math.min(Math.round(w*1.6),Math.round(w*c.height/c.width)));const x=o.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,o.width,o.height);x.drawImage(c,0,0,w,w*c.height/c.width);return o.toDataURL("image/jpeg",.8)};
/* jak bardzo strona różni się od białej kartki i ile ma koloru */
function pageScore(c){const d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let ink=0,col=0,n=0;
  for(let i=0;i<d.length;i+=16){const r=d[i],g=d[i+1],b=d[i+2];n++;if(r+g+b<690)ink++;if(Math.max(r,g,b)-Math.min(r,g,b)>60)col++}return{ink:ink/n,col:col/n}}
/* pierwsza strona, a gdy jest prawie pusta, to pierwsza kolorowa (albo pierwsza z drukiem) */
const guessCover=S=>{if(!S.length||S[0].ink>.04)return 0;let i=S.findIndex(s=>s.col>.15);if(i<0)i=S.findIndex(s=>s.ink>.04);return i<0?0:i};
/* C = stan okładki: cover, pages (miniatury stron), busy */
async function coverFromPdf(C,redraw){
  const f=await pick("application/pdf,.pdf");if(!f)return;const job=C.job=(C.job||0)+1,before=C.cover;
  Object.assign(C,{busy:"Otwieram PDF…",pages:[],scores:[],auto:true});redraw();let task=null;
  try{
    if(f.size>2e8)throw Error("big");
    const lib=await pdfjs();task=lib.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false});const doc=await task.promise,n=Math.min(9,doc.numPages);
    for(let i=1;i<=n&&C.job===job;i++){
      C.busy=`Czytam strony: ${i} z ${n}…`;
      const pg=await doc.getPage(i),v=pg.getViewport({scale:1}),vp=pg.getViewport({scale:Math.min(300/v.width,480/v.height)}),c=document.createElement("canvas");c.width=Math.ceil(vp.width);c.height=Math.ceil(vp.height);
      await pg.render({canvasContext:c.getContext("2d"),viewport:vp}).promise;if(C.job!==job)break;
      C.pages.push(jpeg(c,150));C.scores.push(pageScore(c));if(C.auto)C.cover=C.pages[guessCover(C.scores)];redraw();
    }
  }catch(e){if(C.job===job){C.cover=before;C.pages=[];info("Nie udało się odczytać PDF","Plik może być uszkodzony, zabezpieczony hasłem albo za duży. Zadania to nie przeszkadza: zostanie kafelek z nazwą albo wybierz zdjęcie okładki.")}}
  finally{if(task)task.destroy();if(C.job===job){C.busy="";redraw()}}
}
async function coverFromImage(C,redraw){
  const f=await pick("image/*");if(!f)return;C.job=(C.job||0)+1;C.busy="";
  try{const b=await createImageBitmap(f,{imageOrientation:"from-image"});C.cover=jpeg(b,150);C.pages=[];b.close()}
  catch(e){info("Nie udało się otworzyć zdjęcia","Wybierz inny obrazek.")}redraw();
}
function coverBox(C,name,redraw){
  return`<div class="box"><div class="covrow">${thumb(name,C.cover)}<span><b>Miniaturka</b><small>${C.cover?"Okładka wybrana":"Kafelek z nazwą"}</small></span></div></div>
  ${btn("Okładka z pliku PDF","doc",()=>coverFromPdf(C,redraw))}${btn("Okładka ze zdjęcia","img",()=>coverFromImage(C,redraw))}
  ${C.busy?`<p role="status"><b>${C.busy}</b></p>`:""}
  ${C.pages&&C.pages.length?`<p>Dotknij strony, która jest okładką.</p><div class="pages">${C.pages.map((u,i)=>`<button type="button" class="pg ${u===C.cover?"sel":""}" aria-pressed="${u===C.cover}" aria-label="Strona ${i+1}"${act(()=>{C.cover=u;C.auto=false;redraw()})}><img src="${u}" alt=""><span>${i+1}</span></button>`).join("")}</div>`:""}
  ${C.cover?btn("Bez okładki","x",()=>{C.job=(C.job||0)+1;C.cover="";C.pages=[];C.busy="";redraw()}):""}`;
}

/* ---- zmiana i usuwanie pliku ---- */
let FE=null;
function fileEdit(a){const f=myFiles().find(x=>x.id===a.id);if(!f){setTimeout(back);return'<div class="bd"></div>'}
  if(!FE||FE.id!==a.id)FE={id:a.id,name:f.name,cover:f.cover,only:f.own.length>0&&f.own.every(id=>D.own[id].only)};
  const e=FE,redraw=()=>{if(cur.name==="fileedit"&&FE===e)redo()};
  return`${bar("Mój plik")}<div class="bd"><label class="f">Nazwa<input type="text" maxlength="60" value="${esc(e.name)}"${inp(v=>e.name=v)}></label>
  ${coverBox(e,e.name,redraw)}
  ${f.own.length?whereBox(e.only,v=>{e.only=v;redo()}):""}
  <div class="stick">${btn("Zapisz","ok",()=>{if(!saveFile(e.id,{name:e.name.trim()||f.name,cover:e.cover}))return;
    let ch=false;for(const id of f.own){const q=D.own[id];if(!!q.only!==e.only){const{only,...r}=q;D.own[id]={...r,...(e.only&&{only:true}),t:Date.now()};ch=true}}if(ch){QC=null;put("own",D.own)}
    e.job=(e.job||0)+1;FE=null;back();toast("Zapisane.")},"p")}</div></div>`}
const whereBox=(only,set)=>`<h3>Gdzie mają być te zadania?</h3>${opt("rd",only,"Tylko w „Moich plikach”","Nie mieszają się z działami","",()=>set(true))}${opt("rd",!only,"Także w działach","Trafiają też do ogólnej puli","",()=>set(false))}`;
/* usuwa zadania pliku z obu miejsc; te, których używa też inny plik, zostają */
async function delFile(f){
  const used=new Set(myFiles().filter(x=>x.id!==f.id).flatMap(x=>x.extra)),ids=f.own.filter(id=>!used.has(id)),meta=D.files[f.id];
  if(!await dialog("Usunąć ten plik?",`<p>„${esc(f.name)}”, ${zad(f.ids.length)}.</p><p>${ids.length?`Z bazy i zestawów znikną zadania dodane z tego pliku: ${ids.length}. Da się je przywrócić: „Pokaż: usunięte”.`:"Zadania były w bazie już wcześniej, więc w niej zostaną."} Zapisane i wydrukowane kartkówki się nie zmienią.</p>`,[["Nie, zostaw","back",0,"p"],["Tak, usuń","bin",1,"del"]]))return;
  if(ids.length)hide(ids,true);if(meta){delete D.files[f.id];put("files",D.files)}redo();
  toast("Plik usunięty.","Cofnij",()=>{if(ids.length)hide(ids,false);if(meta){D.files[f.id]=meta;put("files",D.files)}redo()},6);
}
const filesBox=()=>{const a=myFiles();return a.length?`<h2>Moje pliki</h2>${a.map(f=>`<div class="q"><div class="covrow">${thumb(f.name,f.cover)}<span><b>${esc(f.name)}</b><small>${when(f.t)}, ${zad(f.ids.length)}</small></span></div><div class="row">${btn("Zmień","ed",()=>{FE=null;go("fileedit",{id:f.id})},"",`aria-label="Zmień plik ${esc(f.name)}"`)}${btn("Usuń","bin",()=>delFile(f),"",`aria-label="Usuń plik ${esc(f.name)}"`)}</div></div>`).join("")}<h2>Wszystkie zadania</h2>`:""};
