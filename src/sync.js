/* ================= synchronizacja urządzeń ================= */
/* Kod połączenia (100 bitów losowych) zna tylko użytkownik. Z niego powstają klucz szyfrujący,
   nazwa skrytki i hasło do niej; serwer dostaje wyłącznie zaszyfrowane paczki.
   Każda rzecz (kartkówka, lista wyników, zestaw…) to osobny rekord. Scalanie jest trójstronne:
   pamiętamy skróty tego, co było przy ostatniej synchronizacji, więc wiadomo, kto co zmienił. */
const SY_KEY="atlas-sync",SY_ABC="0123456789ABCDEFGHJKMNPQRSTVWXYZ";
let syS=null,syK=null,syBusy=false,syTimer=0,syMsg="",syLast=0,syErr=false;
const syOn=()=>!!SYNC_URL&&!!(window.crypto&&crypto.subtle)&&typeof CompressionStream!=="undefined";
const syLoad=()=>{try{syS=JSON.parse(localStorage.getItem(SY_KEY))}catch(e){syS=null}};
const sySave=()=>{try{syS?localStorage.setItem(SY_KEY,JSON.stringify(syS)):localStorage.removeItem(SY_KEY);return true}catch(e){return false}};
const syLinked=()=>!!(syS&&syS.code);
const syNewCode=()=>[...crypto.getRandomValues(new Uint8Array(20))].map(x=>SY_ABC[x&31]).join("");
const syShow=c=>c.match(/.{1,4}/g).join("-");
/* wybacza typowe pomyłki przy przepisywaniu: O zamiast 0, I i L zamiast 1 */
const syNorm=t=>{const c=String(t||"").toUpperCase().replace(/O/g,"0").replace(/[IL]/g,"1").replace(/[^0-9A-Z]/g,"");return c.length===20&&[...c].every(x=>SY_ABC.includes(x))?c:""};
const syHex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
async function syKeys(code){
  if(syK&&syK.code===code)return syK;
  const m=await crypto.subtle.importKey("raw",new TextEncoder().encode(code),"HKDF",false,["deriveBits"]);
  const d=async(info,n)=>crypto.subtle.deriveBits({name:"HKDF",hash:"SHA-256",salt:new TextEncoder().encode("kartkowka-sync-1"),info:new TextEncoder().encode(info)},m,n*8);
  return syK={code,enc:await crypto.subtle.importKey("raw",await d("enc",32),"AES-GCM",false,["encrypt","decrypt"]),
    mac:await crypto.subtle.importKey("raw",await d("names",32),{name:"HMAC",hash:"SHA-256"},false,["sign"]),vid:syHex(await d("vault",16)),token:syHex(await d("token",32))};
}
const syName=async(K,rk)=>syHex(await crypto.subtle.sign("HMAC",K.mac,new TextEncoder().encode(rk))).slice(0,32);
const syPipe=(u,s)=>new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer();
const syB64=u=>{let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)};
async function sySeal(K,name,obj){
  const iv=crypto.getRandomValues(new Uint8Array(12)),z=await syPipe(new TextEncoder().encode(JSON.stringify(obj)),new CompressionStream("gzip"));
  const c=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:new TextEncoder().encode(name)},K.enc,z)),u=new Uint8Array(12+c.length);u.set(iv);u.set(c,12);return syB64(u)}
async function syOpen(K,name,d){
  const u=b64(d),z=await crypto.subtle.decrypt({name:"AES-GCM",iv:u.subarray(0,12),additionalData:new TextEncoder().encode(name)},K.enc,u.subarray(12));
  return JSON.parse(new TextDecoder().decode(await syPipe(new Uint8Array(z),new DecompressionStream("gzip"))))}
async function syApi(K,method,path="",body){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);
  try{const r=await fetch(`${SYNC_URL}/v1/${K.vid}${path}`,{method,signal:c.signal,headers:{Authorization:"Bearer "+K.token,...(body?{"Content-Type":"application/json"}:{})},body:body&&JSON.stringify(body)});
    let j={};try{j=await r.json()}catch(e){}if(!r.ok)throw Object.assign(Error(j.error||"http "+r.status),{code:j.error||""});return j}
  finally{clearTimeout(t)}
}

/* ---- rekordy i ich części ---- */
const syStable=v=>v&&typeof v==="object"?Array.isArray(v)?"["+v.map(syStable)+"]":"{"+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+":"+syStable(v[k]))+"}":JSON.stringify(v===undefined?null:v);
function syHash(v){const s=syStable(v);let a=2166136261,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c}return(a>>>0).toString(36)+"."+(b>>>0).toString(36)}
/* lista wyników rozkłada się na części: nazwa, kosz, każdy wynik, klucze z kartek, sprzeczności; reszta to jedna część */
function syParts(kind,v){
  if(v===undefined)return{};if(kind!=="ses")return{v};
  const p={name:v.name,t:v.t,state:{del:v.del,gone:v.gone}};
  for(const n in v.res)p["r"+n]=v.res[n];for(const k in v.keys||{})p["k"+k]=v.keys[k];for(const c in v.clash||{})p["c"+c]=v.clash[c];return p;
}
function syBuild(kind,p){
  if(kind!=="ses")return p.v;
  const s={id:"",name:p.name,t:p.t,res:{},keys:{},...(p.state||{})};
  for(const k in p){if(k[0]==="r")s.res[k.slice(1)]=p[k];else if(k[0]==="k")s.keys[k.slice(1)]=p[k];else if(k[0]==="c")(s.clash=s.clash||{})[k.slice(1)]=p[k]}
  return s;
}
const syHashes=p=>{const h={};for(const k in p)h[k]=syHash(p[k]);return h};
function syLocal(){
  const m=new Map();
  for(const k in D.quiz)m.set("quiz:"+k,D.quiz[k]);
  for(const k in D.ses){const{todo,...s}=D.ses[k];m.set("ses:"+k,s)} // kartki odłożone do sprawdzenia zostają na swoim telefonie
  for(const a of["own","hid","sets","files"])for(const k in D[a])m.set(a+":"+k,D[a][k]);
  for(const k in D.keys||{})m.set("keys:"+k,{t:D.keys[k].t});
  m.set("cfg:grades",D.set.grades);if(D.set.seed||D.set.seeded)m.set("cfg:seed",D.set.seed); // puste też: nauczyciel mógł je wyczyścić
  return m;
}
const syKind=rk=>rk.slice(0,rk.indexOf(":")),syId=rk=>rk.slice(rk.indexOf(":")+1);
const sySame=(a,b)=>!!a&&!!b&&syStable([a.number,a.answers,a.open,a.p&&a.p.key])===syStable([b.number,b.answers,b.open,b.p&&b.p.key]);
/* scala wersję z urządzenia (L) z wersją z serwera (R), znając skróty sprzed zmian (base) */
function syMerge(rk,L,R,base){
  const kind=syKind(rk),l=syParts(kind,L),r=syParts(kind,R),out={},lost=[];
  for(const k of new Set([...Object.keys(l),...Object.keys(r)])){
    const a=l[k],b=r[k],B=base[k]||"",ha=a===undefined?"":syHash(a),hb=b===undefined?"":syHash(b);let v;
    if(ha===hb)v=a;else if(ha===B)v=b;else if(hb===B)v=a;
    else if(a===undefined)v=b;else if(b===undefined)v=a; // skasowane tu, a zmienione tam: zostaje zmienione
    else if(kind==="cfg")v=b; // pierwsze łączenie: obowiązują ustawienia urządzenia, które dało kod
    else if(k==="state")v=(a.gone?2:a.del?1:0)<=(b.gone?2:b.del?1:0)?a:b; // przywrócenie wygrywa z usunięciem
    else{const ta=(a&&a.t)||0,tb=(b&&b.t)||0,mine=ta>tb;v=mine?a:b;const o=mine?b:a;
      if(k[0]==="r"&&!sySame(a,b))lost.push({type:"res",other:o,kept:v});else if(kind==="own"||kind==="sets"||kind==="quiz")lost.push({type:kind,other:o})}
    if(v!==undefined)out[k]=v;
  }
  // lista i kartkówka nigdy nie znikają przez synchronizację (aplikacja sama ich nie kasuje)
  const gone=kind!=="ses"&&!("v" in out);
  return{v:gone?undefined:syBuild(kind,out),lost};
}
function syWrite(rk,v){
  const kind=syKind(rk),id=syId(rk);
  if(kind==="cfg"){if(v===undefined)return true;if(id==="grades"&&Array.isArray(v)&&v.length===5)D.set.grades=v;if(id==="seed"&&typeof v==="string"){D.set.seed=v;if("seeded" in D.set)D.set.seeded=true}return saveSet()}
  if(kind==="ses"){const s=D.ses[id]||(D.ses[id]={}),todo=s.todo;for(const k in s)delete s[k];Object.assign(s,v,{id});if(todo)s.todo=todo;return saveSes(s)}
  if(kind==="quiz"){D.quiz[id]=v;return saveQuiz(v)}
  if(!["own","hid","sets","files","keys"].includes(kind))return true; // nowszy rodzaj danych z innego urządzenia
  if(kind==="keys"){if(!D.keys)return true;if(v===undefined)return true;D.keys[id]={mine:false,...D.keys[id],t:v.t};return put("keys",D.keys)}
  v===undefined?delete D[kind][id]:D[kind][id]=v;QC=null;return put(kind,D[kind]);
}
/* przegrana wersja nie przepada: wynik trafia na listę sprzeczności, reszta zostaje jako kopia */
function syKeepLost(rk,merged,lost){
  for(const x of lost){
    const id=uidS();
    if(x.type==="res"){(merged.clash=merged.clash||{})[id]={n:x.other.number,other:x.other,t:Date.now()}}
    else if(x.type==="own"){const n="wl-"+id;syWrite("own:"+n,{...x.other,id:n,family:n})}
    else if(x.type==="sets")syWrite("sets:"+id,{...x.other,id,name:x.other.name+" (druga wersja)"});
    else if(x.type==="quiz"){const n=syId(rk)+"-"+id;syWrite("quiz:"+n,{...x.other,id:n})}
  }
}

/* ---- wymiana z serwerem ---- */
/* na tych ekranach można podmienić dane; podczas skanowania i edycji tylko wysyłamy */
const sySafe=()=>!dlgDone&&!pend&&["home","results","session","old","base","settings","scan","sync","help"].includes(cur.name);
async function syPull(K){
  let changed=false;
  for(;;){
    if(!sySafe())return changed;
    const j=await syApi(K,"GET","/items?since="+syS.cur);if(!j.items.length)return changed;
    const got=[];for(const x of j.items){const o=x.d===null?null:await syOpen(K,x.k,x.d);got.push({...x,o})}
    if(!sySafe()||!syLinked()||syS.code!==K.code)return changed;
    // od tego miejsca bez czekania, więc nikt nie zmieni danych w trakcie scalania
    const local=syLocal();
    for(const x of got){
      const rk=x.o?x.o.rk:syS.names&&syS.names[x.k];
      if(rk){
        const R=x.o?x.o.v:undefined,L=local.get(rk),known=syS.base[rk]||{p:{}},{v,lost}=syMerge(rk,L,R,known.p);
        if(v!==undefined&&lost.length)syKeepLost(rk,v,lost);
        const k2=syKind(rk);if(syStable(syHashes(syParts(k2,v)))!==syStable(syHashes(syParts(k2,L)))){if(!syWrite(rk,v))throw Error("storage");changed=true}
        syS.base[rk]={s:x.seq,p:syHashes(syParts(syKind(rk),R))};syS.names[x.k]=rk;
      }
      syS.cur=Math.max(syS.cur,x.seq);
    }
    if(!sySave())throw Error("storage");if(!j.more)return changed;
  }
}
async function syPush(K){
  const local=syLocal(),todo=[];
  for(const rk of new Set([...local.keys(),...Object.keys(syS.base)])){
    const v=local.get(rk),kind=syKind(rk),b=syS.base[rk];
    if(v===undefined&&(kind==="ses"||kind==="quiz"||kind==="cfg"||kind==="keys"||!b||!Object.keys(b.p).length))continue;
    const h=syHashes(syParts(kind,v));if(b&&syStable(b.p)===syStable(h))continue;
    todo.push({rk,v,h,base:b?b.s:0});
  }
  let conflict=false,batch=[],size=0;
  const flush=async()=>{if(!batch.length)return;const j=await syApi(K,"PUT","/items",{items:batch.map(({k,base,d})=>({k,base,d}))});
    for(const r of j.ok){const x=batch.find(x=>x.k===r.k);syS.base[x.rk]={s:r.seq,p:x.h};syS.names[x.k]=x.rk}
    if(j.conflict.length)conflict=true;if(!sySave())throw Error("storage");batch=[];size=0};
  for(const x of todo){
    x.k=await syName(K,x.rk);x.d=x.v===undefined?null:await sySeal(K,x.k,{rk:x.rk,v:x.v});
    if(x.d&&x.d.length>1500000){syMsg="Jedna pozycja jest za duża, żeby ją przesłać.";continue}
    if(batch.length>=20||size+(x.d||"").length>2500000)await flush();
    syS.names[x.k]=x.rk;batch.push(x);size+=(x.d||"").length;
  }
  await flush();return conflict;
}
/* sygnał od przeglądarki: nowe dane na tym urządzeniu */
function syPoke(sec=3){if(!syLinked()||!syOn())return;clearTimeout(syTimer);syTimer=setTimeout(syRun,sec*1000)}
async function syRun(){
  if(!syLinked()||!syOn()||syBusy||locked)return false;
  if(navigator.onLine===false){syStatus("Brak internetu. Zmiany wyślę później.",true);return false}
  syBusy=true;syMsg="";let changed=false,again=false;const code=syS.code;
  try{const K=await syKeys(code);
    for(let i=0;i<4;i++){changed=await syPull(K)||changed;if(!syLinked()||syS.code!==code)return false;if(!await syPush(K))break;if(!sySafe()){again=true;break}}
    syLast=Date.now();syStatus(syMsg,!!syMsg);return true}
  catch(e){
    if(e.code==="gone"){syS=null;syK=null;sySave();syStatus("Połączenie zostało odłączone na innym urządzeniu. Dane na tym zostały.",true);info("Urządzenia odłączone","Ktoś wybrał „Odłącz wszystkie urządzenia”. Dane na tym urządzeniu zostały, ale już się nie synchronizują.")}
    else syStatus(e.message==="storage"?"Pamięć przeglądarki jest pełna. Synchronizacja stoi.":e.code==="full"?"Na serwerze skończyło się miejsce.":"Nie udało się połączyć z serwerem. Spróbuję później.",true);
    return false}
  finally{syBusy=false;if(changed&&["home","results","session","old","base","settings","sync"].includes(cur.name)&&!dlgDone)render();if(again)syPoke(10)}
}
function syStatus(m,err){syMsg=m;syErr=err;const e=$("systat");if(e)e.textContent=syLine()}
const syLine=()=>syErr?syMsg:syLast?`Zsynchronizowano o ${clock(syLast)}.`:"Łączę…";
async function syLink(code,create){
  const K=await syKeys(code);
  if(create)await syApi(K,"POST");else await syApi(K,"GET","/items?since=999999999"); // zły kod: „gone”
  syS={code,cur:0,base:{},names:{}};if(!sySave())throw Error("storage");syLast=0;syErr=false;return syRun();
}
function syForget(){syS=null;syK=null;syLast=0;clearTimeout(syTimer);sySave()}
function syStart(){
  if(!syOn())return;syLoad();syHash2Code();
  addEventListener("hashchange",()=>{syHash2Code();syAskLink()});
  addEventListener("online",()=>syPoke(1));document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")syPoke(1);else if(syLinked())syRun()});
  setInterval(()=>{if(document.visibilityState==="visible")syRun()},60000);syPoke(1);
}

/* ---- ekran łączenia ---- */
let syUi={code:"",err:"",busy:false,show:false,typing:false},syFromLink="";
function syQr(text){const q=qrcode(0,"M");q.addData(text);q.make();const n=q.getModuleCount();let d="";
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x+4} ${y+4}h1v1h-1z`;
  return`<svg class="qr" viewBox="0 0 ${n+8} ${n+8}" role="img" aria-label="Kod QR do połączenia telefonu"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`}
const syUrl=c=>(/^https?:$/.test(location.protocol)?location.origin+location.pathname:"https://brokag-pl.github.io/kartkowki/")+"#k="+c;
async function syDo(f){
  syUi.busy=true;syUi.err="";redo();
  try{await f()}catch(e){syUi.err=e.code==="gone"?"Nie ma takiego kodu. Sprawdź, czy przepisany dokładnie, albo wyświetl go jeszcze raz na drugim urządzeniu.":e.code==="full"?"Serwer nie przyjmuje nowych połączeń.":"Nie udało się połączyć. Sprawdź internet i spróbuj jeszcze raz."}
  syUi.busy=false;if(cur.name==="sync")redo();
}
const syJoin=code=>syDo(async()=>{await syLink(code,false);syUi.typing=false;syUi.code="";toast("Urządzenia połączone.")});
function syScreen(){
  const u=syUi,err=u.err?`<div class="warn err" role="alert">${u.err}</div>`:"";
  if(!syLinked())return`${bar("Komputer i telefon")}<div class="bd"><p>Po połączeniu kartkówki, wyniki, własne zadania i progi ocen same pojawią się na obu urządzeniach. Potrzebny jest internet, a bez niego aplikacja działa jak zwykle i dośle zmiany później.</p><p>Kod łączy się <b>raz</b>.</p>
  ${btn("Pokaż kod<small>Tu jest to pierwsze urządzenie</small>","key",()=>syDo(async()=>{await syLink(syNewCode(),true);u.show=true}),"act p",u.busy?"disabled":"")}
  ${u.typing?`<label class="f">Kod z drugiego urządzenia<input type="text" id="sycode" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(u.code)}"${inp(v=>{u.code=v})}><small>20 znaków. Myślniki i wielkość liter są bez znaczenia.</small></label>${btn(u.busy?"Łączę…":"Połącz","ok",()=>{const c=syNorm(u.code);if(!c){u.err="Kod ma 20 liter i cyfr. Sprawdź, czy żadnej nie brakuje.";return redo()}syJoin(c)},"p",u.busy?"disabled":"")}`:btn("Mam już kod<small>Wyświetla go drugie urządzenie</small>","ed",()=>{u.typing=true;redo();$("sycode").focus()},"act")}${err}</div>`;
  return`${bar("Komputer i telefon")}<div class="bd"><div class="box"><div class="okt">To urządzenie jest połączone.</div><div id="systat" role="status">${esc(syLine())}</div></div>
  ${u.show?`<div class="box"><div><b>Na telefonie</b> zeskanuj ten kod zwykłym aparatem i potwierdź.</div>${syQr(syUrl(syS.code))}<div>Albo w aplikacji wybierz „Komputer i telefon”, „Mam już kod” i przepisz:</div><div class="sycode">${syShow(syS.code)}</div><div class="warn">Nie pokazuj go uczniom. Kto ma kod, widzi wszystkie kartkówki i wyniki.</div></div>${btn("Schowaj kod","x",()=>{u.show=false;redo()})}`:btn("Dodaj drugie urządzenie (pokaż kod)","key",()=>{u.show=true;redo()},"p")}
  ${btn("Synchronizuj teraz","undo",async()=>{syErr=false;syLast=0;syStatus("",false);await syRun();if(cur.name==="sync")redo()})}${err}<div class="end"></div>
  ${btn("Odłącz to urządzenie","x",async()=>{if(!await dialog("Odłączyć to urządzenie?","<p>Dane na nim zostaną, ale przestaną się synchronizować.</p>",[["Nie","back",0,"p"],["Tak, odłącz","x",1,"del"]]))return;syForget();u.show=false;redo()})}
  ${btn("Odłącz wszystkie urządzenia","bin",async()=>{if(!await dialog("Odłączyć wszystkie urządzenia?","<p>Użyj tego, gdy ktoś obcy mógł zobaczyć kod albo zginął telefon. Zaszyfrowane dane znikną z serwera, na urządzeniach zostaną. Potem trzeba połączyć je od nowa.</p>",[["Nie","back",0,"p"],["Tak, odłącz wszystkie","bin",1,"del"]]))return;syDo(async()=>{try{await syApi(await syKeys(syS.code),"DELETE")}catch(e){if(e.code!=="gone")throw e}syForget();u.show=false;toast("Wszystkie urządzenia odłączone.")})})}</div>`;
}
const syHomeBtn=()=>syOn()?btn(`Komputer i telefon<small>${syLinked()?syErr?"Czeka na połączenie":"Połączone":"Połącz, aby mieć te same dane"}</small>`,"up",()=>{syUi={code:"",err:"",busy:false,show:false,typing:false};go("sync")}):"";
/* dwa różne wyniki tego samego ucznia z dwóch urządzeń: nauczyciel wybiera */
function syClash(s){
  return Object.entries(s.clash||{}).map(([id,c])=>{const r=s.res[c.n],drop=()=>{delete s.clash[id];if(!Object.keys(s.clash).length)delete s.clash;saveSes(s);redo()},p=x=>`${pl(score(x).pts)}/${score(x).max} pkt`;
    return`<div class="warn"><b>Uczeń nr ${c.n}: dwa urządzenia zapisały różne wyniki.</b> ${r?`W wynikach jest ${p(r)}`:"Teraz nie ma go w wynikach"}, drugi zapis to ${p(c.other)}.</div><div class="two">${btn(r?"Zostaw obecny":"Pomiń","ok",drop)}${btn("Weź drugi","undo",()=>{s.res[c.n]={...c.other,t:Date.now()};drop()})}</div>`}).join("");
}
/* telefon otworzył adres z kodu QR: kod zostaje tylko w pamięci, znika z paska adresu */
function syHash2Code(){
  const m=location.hash.match(/^#k=([^&]+)/);if(!m)return;syFromLink=syNorm(m[1]);
  try{history.replaceState(history.state,"",location.pathname+location.search)}catch(e){}
}
async function syAskLink(){
  if(!syFromLink||locked||!syOn()||dlgDone)return;const c=syFromLink;syFromLink="";
  if(syLinked()&&syS.code===c)return toast("To urządzenie jest już połączone.");
  if(!await dialog("Połączyć to urządzenie?",`<p>Kartkówki i wyniki będą wspólne z urządzeniem, które wyświetliło kod. Potwierdź tylko wtedy, gdy ten kod pochodzi z <b>Twojego</b> komputera.</p>${syLinked()?"<p>Obecne połączenie zostanie zastąpione.</p>":""}`,[["Tak, połącz","ok",1,"p"],["Nie","x",0]]))return;
  syUi={code:"",err:"",busy:false,show:false,typing:false};go("sync");await syJoin(c);if(syUi.err)info("Nie udało się połączyć",syUi.err);
}
