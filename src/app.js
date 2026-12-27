"use strict";
/* ================= pomocnicze ================= */
const $=id=>document.getElementById(id),pl=x=>String(Math.round(x*100)/100).replace(".",","),uidS=()=>Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);
const today=(t=Date.now())=>new Date(t).toLocaleDateString("pl-PL",{day:"numeric",month:"long",year:"numeric"}),lvl=l=>l==="mix"?"B1/B2":l;
const P={back:'<path d="M15 5l-7 7 7 7"/>',cam:'<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>',bolt:'<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>',ok:'<path d="M4 12.5l5.5 5.5L20 7"/>',set:'<path d="M4 7h8m5 0h3M4 17h3m5 0h8"/><circle cx="14.5" cy="7" r="2.5"/><circle cx="9.5" cy="17" r="2.5"/>',dl:'<path d="M12 4v11m-5-5l5 5 5-5M5 20h14"/>',up:'<path d="M12 16V5m-5 5l5-5 5 5M5 20h14"/>',ed:'<path d="M4 20l1-4L16 5l3 3L8 19z"/>',list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1"/>',doc:'<path d="M6 3h8l4 4v14H6zM9 11h6M9 15h6"/>',pr:'<path d="M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z"/>',undo:'<path d="M9 5L4 10l5 5M4 10h10a5 5 0 010 10h-3"/>',plus:'<path d="M12 5v14M5 12h14"/>',eye:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',bin:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',nx:'<path d="M9 5l7 7-7 7"/>',dn:'<path d="M5 9l7 7 7-7"/>',book:'<path d="M5 4h14v16H7a2 2 0 01-2-2zM5 18a2 2 0 012-2h12"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',key:'<circle cx="8" cy="12" r="4"/><path d="M12 12h9m-3 0v4"/>',img:'<path d="M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5"/><circle cx="16" cy="9" r="1.5"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 113.5 2.3c-.7.4-1 .9-1 1.7M12 17h.1"/>',play:'<path d="M7 4l12 8-12 8z"/>',find:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>'};
const I=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;
let acts=new Map(),dacts=new Map(),an=0,inDlg=false;
const act=f=>{const k=(inDlg?"d":"s")+ ++an;(inDlg?dacts:acts).set(k,f);return` data-a="${k}"`};
const btn=(t,k,f,c="",x="")=>`<button type="button" class="btn ${c}"${act(f)} ${x}>${k?I(k):""}<span>${t}</span></button>`;
const bar=(t,f,b="Wróć")=>`<div class="bar">${btn(b,"back",f||back)}<h1>${t}</h1></div>`;
const opt=(kind,on,name,desc,n,f,x="")=>`<button type="button" class="opt ${on===2?"half":on?"on":""}" role="${kind==="rd"?"radio":"checkbox"}" aria-checked="${on===2?"mixed":!!on}"${act(f)} ${x}><i class="${kind}">${kind==="ck"&&on?on===2?'<svg class="i" viewBox="0 0 24 24"><path d="M5 12h14"/></svg>':I("ok"):""}</i><span class="t"><b>${name}</b>${desc?`<small>${desc}</small>`:""}</span>${n?`<span class="n">${n}</span>`:""}</button>`;
const seg=(a,on,f,c="",lab="",mark=-1)=>`<div class="seg" role="group" aria-label="${lab}">${a.map((t,i)=>`<button type="button" class="btn ${c} ${i===on?"sel":""} ${i===mark?"good":""}" aria-pressed="${i===on}"${act(()=>f(i))}>${t}</button>`).join("")}</div>`;
document.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b||b.disabled)return;const f=acts.get(b.dataset.a)||dacts.get(b.dataset.a);if(f)f(e,b)});
document.addEventListener("input",e=>{const f=e.target.dataset&&e.target.dataset.i&&(acts.get(e.target.dataset.i)||dacts.get(e.target.dataset.i));if(f)f(e.target.value,e.target)});
const inp=f=>act(f).replace("data-a","data-i");

/* okna dialogowe i komunikaty */
let dlgDone=null,dlgFocus=null;
function dialog(title,html,buttons){ // buttons: [tekst, ikona, wartość, klasa]
  if(dlgDone)closeDlg(null);dlgFocus=document.activeElement;
  return new Promise(res=>{dlgDone=res;inDlg=true;dacts=new Map();
    $("dlgs").innerHTML=`<div class="dim"><div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dt" tabindex="-1"><h2 id="dt">${title}</h2>${html?typeof html==="function"?html():html:""}${buttons.map(([t,k,v,c])=>btn(t,k,()=>closeDlg(typeof v==="function"?v():v),c||"")).join("")}</div></div>`;inDlg=false;$("dlgs").querySelector(".dlg").focus()});
}
function closeDlg(v){const f=dlgDone;dlgDone=null;$("dlgs").innerHTML="";if(dlgFocus&&dlgFocus.isConnected)dlgFocus.focus();if(f)f(v)}
const info=(t,h="")=>dialog(t,h?`<p>${h}</p>`:"",[["Rozumiem","ok",1,"p"]]);
document.addEventListener("keydown",e=>{if(!dlgDone)return;if(e.key==="Escape")closeDlg(null);if(e.key==="Tab"){const a=[...$("dlgs").querySelectorAll("button,input,select,textarea")],i=a.indexOf(document.activeElement);if(a.length&&(e.shiftKey?i<=0:i===a.length-1)){e.preventDefault();a[e.shiftKey?a.length-1:0].focus()}}});
let toastT=0;
function toast(t,label,f,sec=2.5){clearTimeout(toastT);$("toast").onclick=hideToast;$("toast").innerHTML=`<div><span>${t}</span>${label?`<button type="button" class="btn">${label}</button>`:""}</div>`;if(label)$("toast").querySelector("button").onclick=()=>{hideToast();f()};toastT=setTimeout(hideToast,sec*1000)}
function hideToast(){clearTimeout(toastT);$("toast").innerHTML=""}
function alarm(t){$("alarm").textContent=t;$("alarm").hidden=!t}
window.addEventListener("error",e=>{if(e.message&&!/ResizeObserver/.test(e.message))alarm("Wystąpił błąd aplikacji: "+e.message+". Zapisane wyniki są bezpieczne. Zamknij i otwórz aplikację ponownie.")});

/* ================= dane na urządzeniu ================= */
const DEF={grades:[40,55,70,85,100],text:0,sound:true,vol:70,tone:"beep",vib:true,vibp:"short",seed:"",seeded:false,prep:{level:"B2",n:10,o:5,k:3,m:false,ex:true,subs:null,title:"Grammar test – kartkówka z gramatyki"},lastSes:""};
const PRE="kk2-",D={set:structuredClone(DEF),own:{},hid:{},sets:{},files:{},quiz:{},ses:{}};
function put(k,v){try{v===undefined?localStorage.removeItem(PRE+k):localStorage.setItem(PRE+k,JSON.stringify(v));syPoke();return true}
  catch(e){alarm("UWAGA: ostatnia zmiana NIE została zapisana, bo pamięć przeglądarki jest pełna albo zablokowana. Otwórz Ustawienia i zapisz kopię zapasową do pliku, zanim zamkniesz aplikację.");return false}}
function loadAll(){
  D.quiz={};D.ses={};
  try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k.startsWith(PRE)||k.startsWith(PRE+"bad"))continue;const raw=localStorage.getItem(k);
    let v;try{v=JSON.parse(raw)}catch(e){try{localStorage.setItem(PRE+"bad-"+k.slice(PRE.length),raw)}catch(_){}alarm("Część zapisanych danych jest uszkodzona. Kopia uszkodzonego fragmentu została zachowana.");continue}
    const[a,b]=k.slice(PRE.length).split(":");if(b){if(D[a])D[a][b]=v}else if(a==="set")D.set={...structuredClone(DEF),...v,prep:{...DEF.prep,...v.prep}};else if(a in D)D[a]=v}}
  catch(e){alarm("Ta przeglądarka blokuje zapisywanie danych (np. tryb prywatny). Wyniki znikną po zamknięciu.")}
}
const saveSet=()=>put("set",D.set),saveSes=s=>put("ses:"+s.id,s),saveQuiz=q=>put("quiz:"+q.id,q);
window.addEventListener("storage",e=>{if(!e.key||e.key.startsWith(PRE)){loadAll();QC=null;if(!["camera","review","qedit","setedit","import","fileedit","prep"].includes(cur.name))render()}});

/* ---- ziarno ---- */
const rnd32=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const KINGS=["Alfred Wielki","Edward Starszy","Athelstan","Edmund I","Edred","Edwy","Edgar","Edward Męczennik","Ethelred II","Edmund II","Kanut Wielki","Harold I","Hardekanut","Edward Wyznawca","Harold II","Wilhelm Zdobywca","Wilhelm II","Henryk I","Stefan","Henryk II","Ryszard Lwie Serce","Jan bez Ziemi","Henryk III","Edward I","Edward II","Edward III","Ryszard II","Henryk IV","Henryk V","Henryk VI","Edward IV","Edward V","Ryszard III","Henryk VII","Henryk VIII","Edward VI","Jakub I","Karol I","Karol II","Jakub II","Wilhelm III","Jerzy I","Jerzy II","Jerzy III","Jerzy IV","Wilhelm IV","Edward VII","Jerzy V","Edward VIII","Jerzy VI","Karol III"];
/* przy pierwszym uruchomieniu ziarno wpisuje się samo; później zostaje takie, jakie ustawi nauczyciel (także puste) */
function autoSeed(){if(D.set.seeded)return;D.set.seeded=true;if(!D.set.seed)D.set.seed=`${KINGS[rnd32()%KINGS.length]} ${10000+rnd32()%90000}`;saveSet()}

/* ================= baza zadań ================= */
const TN={"present and past tenses":"Czasy teraźniejsze i przeszłe","present perfect":"Present Perfect","future forms":"Czasy przyszłe","conditionals":"Tryby warunkowe","passive":"Strona bierna","reported speech":"Mowa zależna","modals + perfect infinitive":"Czasowniki modalne o przeszłości","auxiliaries & questions":"Czasowniki modalne, posiłkowe i pytania","infinitive/gerund":"Bezokolicznik i forma -ing","unreal past & wishes":"I wish / nierealna przeszłość","time clauses":"Zdania czasowe","articles":"Przedimki","prepositions":"Przyimki","phrasal verbs":"Phrasal verbs"};
const SN={"other phrasal verbs":"inne phrasal verbs","after verbs & adjectives":"po czasownikach i przymiotnikach","time":"czas","place, movement & set phrases":"miejsce, ruch i stałe zwroty","question tags":"question tags (…, isn't it?)","so / neither & short answers":"so / neither i krótkie odpowiedzi","question word order":"szyk pytania","zero article":"bez przedimka","one & possessives":"one i zaimki dzierżawcze","special passive constructions":"szczególne konstrukcje bierne","reported commands & requests":"polecenia i prośby","reported statements":"zdania oznajmujące","reported questions":"pytania","reporting verbs":"czasowniki wprowadzające","time conjunctions":"spójniki czasu","-ing after prepositions & expressions":"-ing po przyimkach i zwrotach","shall / will you (offers, requests)":"shall / will you (propozycje, prośby)"};
/* matura: działy „PP01”…„PR14” = unity repetytoriów; gramatyka unitu to istniejące poddziały bazy */
const UNITS={PP:["Człowiek","Dom","Szkoła","Praca","Życie rodzinne i towarzyskie","Żywienie","Zakupy i usługi","Podróżowanie i turystyka","Kultura","Sport","Zdrowie","Nauka i technika","Świat przyrody","Państwo i społeczeństwo"]};UNITS.PR=UNITS.PP;
/* podręczniki do wyboru materiału; kolejny podręcznik to wpis tutaj i w UNITS oraz UG pod tym samym kodem */
const BOOKS={PP:{name:"Oxford matura podstawowa",level:"B1"},PR:{name:"Oxford matura rozszerzona",level:"B2"}};
const unitOf=t=>/^(?:[PS][PR]|GT|SL)\d\d$/.test(t)?{b:t.slice(0,2),u:+t.slice(2)}:null;
const K_PT="present and past tenses|",K_PF="present perfect|",K_FU="future forms|",K_CO="conditionals|",K_PA="passive|",K_RS="reported speech|",K_MP="modals + perfect infinitive|",K_AX="auxiliaries & questions|",K_IG="infinitive/gerund|",K_UW="unreal past & wishes|",K_TC="time clauses|",K_AR="articles|",K_PR="prepositions|",K_PV="phrasal verbs|";
const UG={PP:[
 [K_PT+"Present Simple",K_PT+"Present Continuous",K_AR+"a / an",K_AR+"the",K_AR+"zero article"],
 [K_PF+"Present Perfect",K_PF+"Present Perfect Continuous",K_PF+"for / since",K_AR+"one & possessives"],
 [K_PT+"Past Simple",K_PT+"Past Continuous",K_PT+"Past Perfect",K_IG+"remember / stop / used to"],
 [K_PT+"Present Simple",K_PT+"Present Continuous",K_PT+"Past Simple",K_PF+"Present Perfect",K_AX+"must / have to / needn't"],
 [K_FU+"will",K_FU+"be going to",K_FU+"Present Continuous (future)",K_PR+"time",K_PR+"place, movement & set phrases"],
 [K_IG+"verb + -ing",K_IG+"verb + to-infinitive",K_IG+"bare infinitive",K_IG+"-ing after prepositions & expressions"],
 [K_PA+"Present Simple Passive",K_PA+"Past Simple Passive",K_PA+"Future & Modal Passive",K_AX+"have something done"],
 [K_CO+"zero conditional",K_CO+"first conditional",K_CO+"second conditional"],
 [K_AX+"question word order",K_AX+"can / could / be able to",K_AX+"must / have to / needn't"],
 [K_PR+"after verbs & adjectives",K_PV+"take, run, go & come"],
 [K_RS+"reported statements",K_RS+"reported questions",K_RS+"reported commands & requests"],
 [K_AX+"there is / it is",K_PR+"after verbs & adjectives",K_PV+"turn, call & break"],
 [K_MP+"might / could / would have",K_MP+"must have / can't have",K_AX+"there is / it is"],
 [K_AX+"question tags",K_AX+"so / neither & short answers",K_TC+"time conjunctions"]],
PR:[
 [K_PT+"Past Simple",K_PT+"Past Continuous",K_PT+"Past Perfect",K_PT+"Past Perfect Continuous",K_IG+"remember / stop / used to"],
 [K_PF+"Present Perfect",K_PF+"Present Perfect Continuous",K_PF+"for / since",K_FU+"Future Perfect"],
 [K_UW+"it's time / would rather / as if",K_PR+"after verbs & adjectives"],
 [K_AX+"have something done",K_PA+"special passive constructions"],
 [K_IG+"verb + -ing",K_IG+"verb + to-infinitive",K_IG+"-ing after prepositions & expressions",K_PV+"give, put & make"],
 [K_RS+"reporting verbs",K_RS+"reported statements",K_RS+"reported commands & requests"],
 [K_PR+"after verbs & adjectives",K_PV+"give, put & make"],
 [K_PV+"look, keep & get",K_PV+"take, run, go & come",K_PR+"place, movement & set phrases"],
 [K_FU+"Future Continuous",K_FU+"Future Perfect",K_TC+"time clause + Present Simple"],
 [K_CO+"mixed conditionals",K_CO+"third conditional",K_PV+"turn, call & break"],
 [K_UW+"wish + past (present situation)",K_UW+"wish + past perfect (past regret)",K_UW+"wish + would",K_UW+"it's time / would rather / as if",K_PV+"other phrasal verbs"],
 [K_MP+"must have / can't have",K_MP+"should have",K_MP+"needn't have",K_MP+"might / could / would have"],
 [K_PA+"special passive constructions",K_PA+"Perfect Passive",K_PA+"Continuous Passive",K_PA+"Future & Modal Passive"],
 [K_TC+"time clause + Present Perfect",K_RS+"reporting verbs",K_AR+"the"]]};
const tName=t=>{const m=unitOf(t);return m?(BOOKS[m.b]?.ext?`${BOOKS[m.b].name}: ${UNITS[m.b][m.u-1]}`:`Unit ${m.u} · ${UNITS[m.b]?.[m.u-1]}`):TN[t]||t||"Inne"},sName=s=>SN[s]||s||"Bez poddziału",OT0=OTYPES;
let BK=null,QC=null,RAW=null,locked=false;
/* Baza w wersji internetowej jest zaszyfrowana (gzip + AES-GCM, klucz z hasła przez PBKDF2). Po odblokowaniu klucz zostaje na urządzeniu. */
const BOX=()=>JSON.parse($("bank").textContent);
async function openBox(b,key){const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:b64(b.iv)},key,b64(b.ct));return new Response(new Blob([pt]).stream().pipeThrough(new DecompressionStream("gzip"))).text()}
const normPass=p=>p.toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().split(/[\s,.;_–-]+/).filter(Boolean).join("-");
async function unlock(pass){
  const b=BOX(),m=await crypto.subtle.importKey("raw",new TextEncoder().encode(normPass(pass)),"PBKDF2",false,["deriveKey"]),k=await crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt:b64(b.salt),iterations:b.it},m,{name:"AES-GCM",length:256},true,["decrypt"]);
  let t;try{t=await openBox(b,k)}catch(e){return false}RAW=JSON.parse(t);locked=false;BK=null;
  try{localStorage.setItem("atlas-key",btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey("raw",k)))))}catch(e){}loadBooks().then(syncBooks);return true;
}
async function openBank(){const b=BOX();if(!b.enc){RAW=b;return}
  try{const k=localStorage.getItem("atlas-key");if(k){RAW=JSON.parse(await openBox(b,await crypto.subtle.importKey("raw",b64(k),"AES-GCM",false,["decrypt"])));return}}catch(e){}locked=true}
function bank(){ // dopiero przy pierwszym użyciu – start aplikacji nie czeka na bazę
  if(BK)return BK;const b=RAW;BK={};
  const com=r=>({id:r[0],family:r[1]||r[0],topic:b.t[r[2]],sub:b.s[r[3]],level:r[4]?"B2":"B1",q:r[5],hint:r[6],ref:r[7]?{part:r[7][0],ex:r[7][1],page:r[7][2]}:""});
  for(const r of b.c)BK[r[0]]={...com(r),open:false,correct:r[8],wrong:r.slice(9)};
  for(const r of b.m||[])BK[r[0]]={...com(r),open:false,correct:r[8][0],also:r[8].slice(1),wrong:r[9]};
  for(const r of b.o)BK[r[0]]={...com(r),open:true,type:OT0[r[8]],answers:r[9]};
  for(const q of EXTRA)BK[q.id]=q;
  return BK;
}
const fixTr=q=>q.open&&q.type==="translation"&&!/^[„"]/.test(q.q)?{...q,q:`„${q.q}”`}:q;
function allQ(){if(!QC){QC=new Map();const b=bank();for(const k in b)QC.set(k,fixTr(b[k]));for(const k in D.own)QC.set(k,D.own[k])}return QC}
const isHid=id=>!!(D.hid[id]&&D.hid[id].h),live=()=>[...allQ().values()].filter(q=>!isHid(q.id));
const refT=q=>{const r=q.ref;if(r&&UNITS[r.part])return`Oxford Matura Trainer, poziom ${r.part==="PP"?"podstawowy":"rozszerzony"}, unit ${r.ex} (${UNITS[r.part][r.ex-1]}), od s. ${r.page}; zdanie własne`;return typeof r==="object"&&r?`Thomson–Martinet, Exercises ${r.part}, ćw. ${r.ex}, s. ${r.page} pliku PDF`:r?String(r):"własne zadanie"};
function saveQ(q){D.own[q.id]={...q,t:Date.now()};QC=null;return put("own",D.own)}
function hide(ids,h){ids.forEach(id=>D.hid[id]={h,t:Date.now()});return put("hid",D.hid)}
function topicTree(qs){const m=new Map();for(const q of qs){if(!m.has(q.topic))m.set(q.topic,new Map());const s=m.get(q.topic);s.set(q.sub||"",(s.get(q.sub||"")||0)+1)}
  const o=Object.keys(TN);return[...m].sort((a,b)=>(o.indexOf(a[0])+99)%99-(o.indexOf(b[0])+99)%99)}
function resolveTopic(t,s,def){
  const ft=flat(t),fs=flat(s),qs=[...allQ().values()],T=[...new Set(qs.map(q=>q.topic))];
  let tp=!t?def.topic:T.find(x=>flat(x)===ft||flat(tName(x))===ft),sb=t?"":def.sub||"";
  if(!t&&s){const own=qs.filter(q=>q.sub&&!unitOf(q.topic)&&(flat(q.sub)===fs||flat(sName(q.sub))===fs));if(own.length&&!own.some(q=>q.topic===tp))tp=own[0].topic}
  if(t&&!tp){const h=qs.find(q=>q.sub&&(flat(q.sub)===ft||flat(sName(q.sub))===ft));if(h){tp=h.topic;sb=h.sub}else tp=t}
  if(s){const h=qs.find(q=>q.topic===tp&&q.sub&&(flat(q.sub)===fs||flat(sName(q.sub))===fs));sb=h?h.sub:s}
  return[tp,sb];
}

/* ================= układanie kartkówki ================= */
/* na kartce mieści się 20 zadań zamkniętych; jedno otwarte zajmuje miejsce dwóch */
const NMIN=5,OMAX=5,maxClosed=o=>20-2*o;
const stepper=(name,val,min,max,set)=>`<div class="numr" role="group" aria-label="Zadania ${name}">${btn("−","",()=>set(val-1),"",`aria-label="Mniej zadań: ${name}" ${val<=min?"disabled":""}`)}<div class="cnt"><span>Zadania ${name}</span><b>${val}</b></div>${btn("+","",()=>set(val+1),"",`aria-label="Więcej zadań: ${name}" ${val>=max?"disabled":""}`)}</div>`;
const quizzes=()=>Object.values(D.quiz).sort((a,b)=>b.t-a.t),nextNum=()=>{const n=Object.values(D.quiz).reduce((m,q)=>Math.max(m,q.num),0)+1;return n>1023?1:n};
const z2=n=>String(n).padStart(2,"0"),isoDay=t=>{const d=new Date(t);return`${d.getFullYear()}-${z2(d.getMonth()+1)}-${z2(d.getDate())}`},clock=t=>{const d=new Date(t);return`${z2(d.getHours())}:${z2(d.getMinutes())}`};
const dayNo=d=>Object.values(D.quiz).reduce((m,q)=>q.d===d?Math.max(m,q.dn):m,0)+1;
function usage(){const m=new Map();for(const q of Object.values(D.quiz))for(const x of[...q.closed,...q.open]){m.set(x.id,(m.get(x.id)||0)+1);m.set("f:"+x.family,(m.get("f:"+x.family)||0)+1)}return m}
/* ziarno z ustawień: to samo ziarno daje tę samą kolejność losowania, puste = zwykłe losowanie */
function rng(seed){let h=2166136261;for(const c of seed)h=Math.imul(h^c.codePointAt(0),16777619);
  return()=>{let t=h=h+0x6D2B79F5|0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const shuf=(a,r=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const headKind=q=>unitOf(q.topic)&&q.sub==="Minidialogi"?"M":BOOKS[unitOf(q.topic)?.b]?.ext?(q.sub==="Niepasujące słowo"?"O":q.sub==="Parafrazy zdań"?"P":q.sub==="Tłumaczenie fragmentów"?"N":"W"):["for / since","time conjunctions"].includes(q.sub)?"W":["present and past tenses","present perfect","future forms"].includes(q.topic)?"T":q.topic==="conditionals"?"C":["articles","prepositions","phrasal verbs"].includes(q.topic)||!TN[q.topic]?"W":"F";

/* zadanie zamknięte ułożone na k odpowiedzi: dobre (jedna, przy wielokrotnym wyborze dwie) i tyle błędnych, ile trzeba; null = za mało */
function sized(q,k){
  if(!q.also)return q.wrong.length<k-1?null:{...q,wrong:q.wrong.slice(0,k-1)};
  return q.wrong.length<k-2?null:{...q,wrong:q.wrong.slice(0,k-2)};
}
/* czy zadanie da się wydrukować na kartce z k odpowiedziami */
function fits(q,k=3){if(q.open)return!!fitOpen(q.q);const s=sized(q,k);return!!s&&!!fitQ(q.q,k)&&[...LET.slice(0,k)].every(l=>allOpts(s).every(o=>fitO(l+") "+o,k)))}
/* otwarte pasują zawsze; zamknięte muszą być tego samego rodzaju co kartka (jednokrotny albo wielokrotny wybór) */
const suits=(q,p)=>(q.open||!!q.also===!!p.m)&&fits(q,p.k||3);
/* wybiera n zadań: najpierw nieużywane, po równo z poddziałów, nigdy dwóch z jednej rodziny */
function draw(pool,n,use,fam,avoid,r=Math.random){
  const U=q=>(use.get(q.id)||0)*10+(use.get("f:"+q.family)||0)*3+(avoid.has(q.id)?1:0),out=[],cnt={},tc={},ty={};
  const g=new Map();for(const q of shuf(pool,r)){const k=q.topic+"|"+q.sub;if(!g.has(k))g.set(k,[]);g.get(k).push(q)}
  for(const a of g.values())a.sort((x,y)=>U(x)-U(y));
  while(out.length<n){
    let best=null;for(const[k,a]of g){const q=a.find(q=>!fam.has(q.family)&&(!q.open||(ty[q.type]||0)<=Math.min(...["polish_phrase","verb_form","translation"].map(t=>pool.some(z=>z.type===t&&!fam.has(z.family))?ty[t]||0:99))))||a.find(q=>!fam.has(q.family));if(!q)continue;
      const s=(tc[q.topic]||0)*4+(cnt[k]||0)*6+Math.min(U(q),30)*2+(q.open?(ty[q.type]||0)*3:0)+r();if(!best||s<best.s)best={s,q,k}}
    if(!best)break;const q=best.q;out.push(q);fam.add(q.family);cnt[best.k]=(cnt[best.k]||0)+1;tc[q.topic]=(tc[q.topic]||0)+1;if(q.open)ty[q.type]=(ty[q.type]||0)+1;
  }
  return out;
}
function poolFor(p){
  const k=p.k||3,base=live().filter(q=>suits(q,p));if(p.setId){const ids=new Set((D.sets[p.setId]||{ids:[]}).ids);return base.filter(q=>ids.has(q.id))}
  const s=new Set(p.subs||[]),f=fileIds(p);return base.filter(q=>f.has(q.id)||!q.only&&(p.level==="mix"||q.level===p.level)&&s.has(q.topic+"|"+(q.sub||"")));
}
const famCount=a=>new Set(a.map(q=>q.family)).size;
function compose(p,avoid=new Set()){
  const seed=(D.set.seed||"").trim(),r=seed?rng([seed,p.num,p.roll||0].join("\n")):Math.random;
  const k=p.k||3,m=!!p.m,pool=poolFor(p),use=usage(),fam=new Set(),strip=q=>{const{t,...r}=q.open?q:sized(q,k);return structuredClone(r)};
  let open=p.o?draw(pool.filter(q=>q.open),p.o,use,fam,avoid,r):[],extra=0;
  if(p.o&&open.length<p.o&&p.fill){const more=live().filter(q=>!q.only&&q.open&&fits(q)&&(p.level==="mix"||p.setId||q.level===p.level)),a=draw(more,p.o-open.length,use,fam,avoid,r);extra=a.length;open=open.concat(a)}
  const closed=draw(pool.filter(q=>!q.open),p.n,use,fam,avoid,r);
  if(closed.length<p.n||open.length<p.o)return{err:{c:closed.length,o:open.length}};
  let kinds=closed.map(headKind);const cnt=()=>["T","C","F","P","N","W","O","M"].map(k=>[k,kinds.filter(x=>x===k).length]).filter(x=>x[1]);
  for(const[a,b]of[["C","F"],["T","F"],["F","W"],["N","W"],["P","W"]])if(cnt().length>3)kinds=kinds.map(k=>k===a?b:k);
  const G=cnt(),C=G.flatMap(([k])=>closed.filter((_,i)=>kinds[i]===k)),O=OTYPES.flatMap(t=>open.filter(q=>q.type===t)),g=[0,1,2].map(i=>G[i]?G[i][1]:0),oc=p.o?OTYPES.map(t=>O.filter(q=>q.type===t).length):null;
  const ver=()=>{const c=[],o=[];let b=0;for(const n of g){for(const i of shuf(Array.from({length:n},(_,j)=>b+j),r))c.push([i,shuf([0,1,2,3].slice(0,k),r)]);b+=n}b=0;for(const n of oc||[]){o.push(...shuf(Array.from({length:n},(_,j)=>b+j),r));b+=n}return{c,o}};
  /* które kółka są dobre: maska pozycji; litery mają się rozkładać równo, a wersje A i B różnić kluczem */
  const good=([i,perm])=>perm.reduce((a,j,at)=>j<rights(C[i]).length?a|1<<at:a,0);
  const balance=v=>{const n=Array(k).fill(0);v.c.forEach(x=>{const g=good(x);n.forEach((_,j)=>n[j]+=g>>j&1)});return Math.max(...n)-Math.min(...n)<=Math.max(2,p.n/(m?3:5))};
  const mk=()=>{let v;for(let i=0;i<50;i++){v=ver();if(balance(v))break}return v},v0=mk();let v1=mk();
  for(let i=0;i<50&&v1.c.filter((x,j)=>good(x)===good(v0.c[j])).length>p.n*.45;i++)v1=mk();
  let uid;do uid=Math.floor(Math.random()*256);while(D.quiz[p.num+"-"+uid]);
  const t=Date.now(),d=isoDay(t);
  return{id:p.num+"-"+uid,num:p.num,uid,t,d,dn:dayNo(d),cls:(p.cls||"").trim(),title:p.title.trim()||"Kartkówka",level:p.setId||p.files&&p.files.length?(l=>l.size>1?"mix":[...l][0])(new Set([...C,...O].map(q=>q.level))):p.level,ex:p.ex,g,o:oc,ox:O.some(q=>q.sub==="Transformacje i słowotwórstwo"),...(O.some(q=>q.sub===PAIRS)&&{oh:1}),heads:G.map(([k])=>HEADC[k]),closed:C.map(strip),open:O.map(strip),v:[v0,v1],extra,...(k===4&&{k}),...(m&&{m:1})};
}
function keepQuiz(Q){if(D.quiz[Q.id])return true;Q.t=Date.now();D.quiz[Q.id]=Q;return saveQuiz(Q)} // od druku kartkówka jest zamrożona
const quizOf=p=>Object.values(D.quiz).find(q=>q.num===p.num&&q.uid===p.uid&&same(payloadOf(q,p.ver).key,p.key))||null;
/* to urządzenie może nie znać kartkówki (ułożona gdzie indziej): wtedy zostaje numer z ramki */
const testName=p=>{const Q=quizOf(p);return Q?quizName(Q):`Test nr ${p.num}`},testCell=p=>{const Q=quizOf(p);return Q&&Q.d?quizName(Q):p.num};

/* ================= ocenianie ================= */
const GN=["","niedostateczny","dopuszczający","dostateczny","dobry","bardzo dobry","celujący"],gradeOf=p=>1+D.set.grades.filter(t=>p+1e-9>=t).length;
function score(r){const c=r.p.key.filter((k,i)=>r.answers[i]===k).length,o=(r.open||[]).reduce((a,x)=>a+(x||0),0),max=maxPts(r.p.n,r.p.o),pct=(c+o)/max*100;return{c,o,pts:c+o,max,pct,grade:gradeOf(pct),wrong:r.p.key.map((k,i)=>r.answers[i]===k?0:i+1).filter(Boolean)}}
const recs=s=>Object.values(s.res).sort((a,b)=>a.number-b.number),byDate=()=>Object.values(D.ses).sort((a,b)=>b.t-a.t),sess=()=>byDate().filter(s=>!s.del),openList=id=>D.ses[id]&&!D.ses[id].del?D.ses[id]:null,
/* usunięta lista: del = w koszu od, gone = usunięta też z kosza (zostaje w pamięci i w pliku Excel) */
trashed=()=>byDate().filter(s=>s.del&&!s.gone).sort((a,b)=>b.del-a.del),kart=n=>`${n} ${pln(n,"karta","karty","kart")}`;

/* ================= nawigacja (działa też przycisk Wstecz w telefonie) ================= */
let cur={name:"home",a:{}};const SC={};
function go(name,a={},rep){leave(name);cur={name,a};const d=(history.state&&history.state.d||0)+(rep?0:1);try{history[rep?"replaceState":"pushState"]({name,a,d},"")}catch(e){}render(true)}
function back(){if(history.state&&history.state.d>0)history.back();else go("home",{},true)}
window.addEventListener("popstate",e=>{if(dlgDone)closeDlg(null);const s=e.state||{name:"home",a:{}};leave(s.name);cur={name:SC[s.name]?s.name:"home",a:s.a||{}};render(true)});
function leave(next){if(cur.name==="camera"&&next!=="camera")pauseCam(["review","result"].includes(next));else if(!["camera","review","result"].includes(next))stopCam();
  if(cur.name==="review"&&pend&&!pend.q&&!["review","result","camera"].includes(next)){const p=pend;toast("Ostatnia karta nie została zapisana.","Wróć do niej",()=>{pend=p;go("review")},6)}}
function render(fresh){
  const ae=document.activeElement,ix=!fresh&&ae?[...$("app").querySelectorAll("button,input,select,textarea")].indexOf(ae):-1,y=scrollY;
  const nm=locked&&cur.name!=="help"?"lock":cur.name;acts=new Map();inDlg=false;const h=SC[nm](cur.a);if(h===undefined)return;$("app").className=cur.name==="camera"?"cam":"";$("app").innerHTML=h;
  if(fresh)scrollTo(0,0);else{scrollTo(0,y);if(ix>=0){const e=$("app").querySelectorAll("button,input,select,textarea")[ix];if(e)e.focus({preventScroll:true})}}
  const after=SC[nm].after;if(after)after(cur.a);
}
const redo=()=>render();
function applyText(){document.documentElement.className=["","s1","s2"][D.set.text]}

/* ================= hasło i ekran główny ================= */
let lk={v:"",show:false,msg:"",busy:false};
SC.lock=()=>`<div class="bd"><div class="hd"><img src="${LOGO}" alt=""><h1>Kartkówka 2.0</h1></div><h2 style="margin-top:12px">Wpisz hasło do bazy</h2><p>Hasło wpisuje się tylko raz na tym urządzeniu. Potem aplikacja działa bez hasła i bez internetu.</p>
<label class="f">Hasło<input type="${lk.show?"text":"password"}" id="pw" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(lk.v)}"${inp(v=>{lk.v=v})}></label>
${opt("ck",lk.show,"Pokaż hasło","","",()=>{lk.show=!lk.show;redo()})}${lk.msg?`<div class="warn err" role="alert">${lk.msg}</div>`:""}
${btn(lk.busy?"Sprawdzam…":"Otwórz","ok",tryUnlock,"p",lk.busy?"disabled":"")}<div class="end"></div>${btn("Pomoc – coś nie działa","help",()=>go("help"))}</div>`;
async function tryUnlock(){
  if(!lk.v.trim()){lk.msg="Najpierw wpisz hasło.";return redo()}if(!window.crypto||!crypto.subtle){lk.msg="Ta przeglądarka nie potrafi odszyfrować bazy. Otwórz aplikację w aktualnym Chrome, z adresu zaczynającego się od https.";return redo()}
  lk.busy=true;lk.msg="";redo();await new Promise(r=>setTimeout(r,30));let k=false;try{k=await unlock(lk.v)}catch(e){}lk.busy=false;
  if(k){lk={v:"",show:false,msg:"",busy:false};cur={name:"home",a:{}};render(true);toast("Gotowe. Baza zadań otwarta.");syAskLink();syPoke(1)}else{lk.msg="To hasło nie pasuje. Zaznacz „Pokaż hasło” i sprawdź literówki. Wielkość liter i polskie znaki nie mają znaczenia, a słowa oddziel spacją albo myślnikiem.";redo()}
}
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.id==="pw")tryUnlock()});
SC.home=()=>`<div class="bd"><div class="hd"><img src="${LOGO}" alt=""><h1>Kartkówka 2.0</h1></div>
${btn('Przygotuj kartkówkę<small>Wybierz zadania i wydrukuj</small>',"doc",()=>{PR=null;go("prep")},"act")}${btn('Skanuj<small>Sprawdź kartki aparatem</small>',"cam",()=>go("scan"),"act p")}${btn('Wyniki<small>Listy punktów i ocen</small>',"list",()=>go("results"),"act")}${btn('Wcześniejsze kartkówki<small>Znajdź i wydrukuj jeszcze raz</small>',"undo",()=>{OQ="";ON=30;go("old")},"act")}
<div class="end"></div>${syHomeBtn()}${btn("Baza zadań i import z Excela","book",()=>go("base"))}
<div><p style="margin-bottom:8px"><b>Wielkość liter</b></p>${seg(["A",'<span style="font-size:1.25em">A+</span>','<span style="font-size:1.45em">A++</span>'],D.set.text,i=>{D.set.text=i;saveSet();applyText();redo()},"","Wielkość liter")}</div>${btn("Ustawienia i kopia zapasowa","set",()=>go("settings"))}${btn("Pomoc – coś nie działa","help",()=>go("help"))}</div>`;

/* ================= przygotowanie ================= */
let PR=null;const openT=new Set();let draft=null;
function prep(){if(!PR){const s=D.set.prep;PR={...s,subs:s.subs?s.subs.slice():null,num:nextNum(),setId:"",cls:"",fill:false};if(!PR.subs)PR.subs=[...new Set(live().filter(q=>!q.only&&q.topic==="present and past tenses"||q.topic==="conditionals"||q.topic==="passive").map(q=>q.topic+"|"+q.sub))]}return PR}
/* usunięcie zestawu nie rusza zadań ani zapisanych kartkówek (mają własne kopie zadań) */
async function delSet(id,then){const s=D.sets[id];if(!s||!await dialog("Usunąć zestaw?",`<p>„${esc(s.name)}”</p><p>Zadania zostaną w bazie. Zapisane i wydrukowane kartkówki się nie zmienią.</p>`,[["Nie, zostaw","back",0,"p"],["Tak, usuń","bin",1,"del"]]))return;
  delete D.sets[id];put("sets",D.sets);if(PR&&PR.setId===id)PR.setId="";then();toast("Zestaw usunięty.","Cofnij",()=>{D.sets[id]=s;put("sets",D.sets);redo()},6)}
SC.prep=()=>{const p=prep(),sets=Object.values(D.sets).sort((a,b)=>b.t-a.t);if(p.setId&&!D.sets[p.setId])p.setId="";
  return`${bar("Przygotuj kartkówkę")}<div class="bd"><div><div class="step">Krok 1 z 3</div><h2>Jaka to ma być kartkówka?</h2></div>
  ${opt("rd",!p.setId,"Zadania z działów","Dobrane automatycznie, najpierw nieużywane","",()=>{p.setId="";redo()})}
  ${sets.map(s=>`<div class="setrow">${opt("rd",p.setId===s.id,"Mój zestaw: "+esc(s.name),zad(s.ids.filter(id=>allQ().has(id)&&!isHid(id)).length),"",()=>{p.setId=s.id;redo()})}${btn("Usuń","bin",()=>delSet(s.id,redo),"",`aria-label="Usuń zestaw ${esc(s.name)}"`)}</div>`).join("")}
  <div class="two">${btn("Utwórz własny zestaw","plus",()=>go("setedit",{id:""}))}${p.setId?btn("Zmień ten zestaw","ed",()=>go("setedit",{id:p.setId})):""}</div>
  ${p.setId?"":`<h2 style="margin-top:8px">Poziom</h2>${seg(["B1","B2","Mieszany"],["B1","B2","mix"].indexOf(p.level),i=>{p.level=["B1","B2","mix"][i];redo()},"","Poziom")}`}
  <h2 style="margin-top:8px">Ile zadań na kartce?</h2>
  ${stepper("zamknięte",p.n,NMIN,maxClosed(p.o),v=>{p.n=v;redo()})}
  ${stepper("otwarte",p.o,0,OMAX,v=>{p.o=v;p.n=Math.min(p.n,maxClosed(v));redo()})}
  <p>Razem: <b>${maxPts(p.n,p.o)} pkt</b> (zamknięte po 1, otwarte po 2).<br><small>Zadanie otwarte zajmuje na kartce tyle miejsca co dwa zamknięte.${p.o?` Przy ${p.o} ${p.o===1?"otwartym":"otwartych"} zmieści się do ${maxClosed(p.o)} zamkniętych.`:""}</small></p>
  <h2 style="margin-top:8px">Ile odpowiedzi do wyboru?</h2>${seg(["3 odpowiedzi","4 odpowiedzi"],p.k===4?1:0,i=>{p.k=i?4:3;redo()},"","Liczba odpowiedzi")}
  ${opt("ck",p.m,"Wielokrotny wybór","W każdym zadaniu dwie dobre odpowiedzi, punkt tylko za obie. Bez tego jest jedna dobra.","",()=>{p.m=!p.m;redo()})}
  ${opt("ck",p.ex,"Przykład przy każdym poleceniu","","",()=>{p.ex=!p.ex;redo()})}
  <label class="f">Tytuł na kartce<input type="text" maxlength="70" value="${esc(p.title)}"${inp(v=>p.title=v)}></label>
  <label class="f">Klasa (można pominąć)<input type="text" id="pcls" maxlength="30" value="${esc(p.cls)}" placeholder="np. 2b"${inp(v=>p.cls=v)}><small>Nie drukuje się. Pomaga potem znaleźć kartkówkę.</small></label>
  ${quizzes().length?btn("Wcześniejsze kartkówki","undo",()=>go("old")):""}
  <div class="stick">${btn(p.setId?"Dalej: podgląd":"Dalej: wybór działów","nx",()=>{const b=badChar(p.title);if(b)return info("Zmień tytuł",`Znaku „${esc(b)}” nie da się wydrukować.`);p.setId?tryCompose():go("topics")},"p")}</div></div>`};
/* p.book = wybrany podręcznik ("" to gramatyka), p.pick = właśnie wybierany podręcznik */
const bookSeg=p=>seg(["Gramatyka","Podręczniki"],p.pick||p.book?1:0,i=>{if(i)p.pick=!p.book;else{p.pick=false;if(p.book){p.book="";p.subs=[];p.touched=false;if(p.files&&p.files.length)p.saved=[];openT.clear()}}redo()},"","Skąd zadania");
function bookList(p){return`${bar("Przygotuj kartkówkę")}<div class="bd" style="gap:9px"><div><div class="step">Krok 2 z 3</div><h2>Który podręcznik?</h2></div>${bookSeg(p)}
  ${Object.entries(BOOKS).map(([b,x])=>btn(x.name,"book",()=>{if(b!==p.book){p.book=b;p.subs=[];p.touched=false;if(p.files&&p.files.length)p.saved=[];openT.clear()}p.pick=false;redo()},b===p.book?"sel":"")).join("")}</div>`}
function maturaTopics(p,book){
  p.level=BOOKS[book].level;
  const lv=live().filter(q=>!q.only&&q.level===p.level&&suits(q,p)),cnt=new Map();for(const q of lv){const k=q.topic+"|"+(q.sub||"");cnt.set(k,(cnt.get(k)||0)+1)}
  const S=new Set(p.subs),pool=poolFor(p),c=famCount(pool.filter(q=>!q.open)),o=famCount(pool.filter(q=>q.open)),setS=()=>{p.subs=[...S];p.touched=true;redo()};
  const T=UNITS[book].map((name,i)=>{const t=book+String(i+1).padStart(2,"0"),own=(BOOKS[book].ext?[...new Set(lv.filter(q=>q.topic===t).map(q=>q.sub))]:["Słownictwo","Minidialogi","Tłumaczenie fragmentów","Transformacje i słowotwórstwo"]).map(s=>[t+"|"+s,s]),gr=UG[book][i].map(k=>[k,"Gramatyka: "+sName(k.split("|")[1])]);
    const L=[...own,...gr].filter(x=>cnt.get(x[0])),ks=L.map(x=>x[0]),n=ks.filter(k=>S.has(k)).length,op=openT.has(t),title=BOOKS[book].ext?name:`Unit ${i+1} · ${name}`;
    return`<div class="top">${opt("ck",n===ks.length?1:n?2:0,esc(title),n&&n<ks.length?`wybrano ${n} z ${ks.length}`:"",String(ks.reduce((a,k)=>a+cnt.get(k),0)),()=>{ks.forEach(k=>n===ks.length?S.delete(k):S.add(k));setS()})}${BOOKS[book].ext?"":btn("",op?"x":"dn",()=>{op?openT.delete(t):openT.add(t);redo()},"",`aria-expanded="${op}" aria-label="${op?"Zwiń":"Pokaż szczegóły"}: ${esc(title)}"`)}</div>${op?`<div class="subs">${L.map(([k,label])=>opt("ck",S.has(k),esc(label),"",String(cnt.get(k)),()=>{S.has(k)?S.delete(k):S.add(k);setS()})).join("")}</div>`:""}`}).join("");
  return`${bar("Przygotuj kartkówkę")}<div class="bd" style="gap:9px"><div><div class="step">Krok 2 z 3</div><h2>${BOOKS[book].ext?"Jakie zadania?":"Który unit?"}</h2><small>${BOOKS[book].ext?"Zaznacz rodzaje zadań.":"Zaznacz unit. Strzałka po prawej pozwala wybrać np. tylko słownictwo."}</small></div>${bookSeg(p)}
  <p><b>${BOOKS[book].name}</b></p>${btn("Inny podręcznik","back",()=>{p.pick=true;redo()})}
  ${btn("Odznacz wszystko","x",()=>{p.files=[];S.clear();setS()})}${filesList(p)}${T}
  <div class="stick"><p>Zadań do wyboru: <b>${c}</b> zamkniętych${p.o?` i <b>${o}</b> otwartych`:""}.</p>${btn("Dalej: podgląd","nx",()=>tryCompose(),"p")}</div></div>`;
}
SC.topics=()=>{const p=prep(),book=p.book||"";if(p.pick)return bookList(p);if(book)return maturaTopics(p,book);
  const lv=live().filter(q=>!q.only&&!unitOf(q.topic)&&(p.level==="mix"||q.level===p.level)&&suits(q,p)),tree=topicTree(lv),S=new Set(p.subs),pool=poolFor(p),c=famCount(pool.filter(q=>!q.open)),o=famCount(pool.filter(q=>q.open));
  const setS=()=>{p.subs=[...S];p.touched=true;redo()},T=tree.map(([t,m])=>{const ks=[...m.keys()].map(s=>t+"|"+s),n=ks.filter(k=>S.has(k)).length,op=openT.has(t),sum=[...m.values()].reduce((a,b)=>a+b,0);
    return`<div class="top">${opt("ck",n===ks.length?1:n?2:0,esc(tName(t)),n&&n<ks.length?`wybrano ${n} z ${ks.length}`:"",String(sum),()=>{ks.forEach(k=>n===ks.length?S.delete(k):S.add(k));setS()})}${btn("",op?"x":"dn",()=>{op?openT.delete(t):openT.add(t);redo()},"",`aria-expanded="${op}" aria-label="${op?"Zwiń":"Pokaż szczegóły"}: ${esc(tName(t))}"`)}</div>${op?`<div class="subs">${[...m].sort((a,b)=>sName(a[0]).localeCompare(sName(b[0]))).map(([s,k])=>opt("ck",S.has(t+"|"+s),esc(sName(s)),"",String(k),()=>{const x=t+"|"+s;S.has(x)?S.delete(x):S.add(x);setS()})).join("")}</div>`:""}`}).join("");
  const nt=tree.filter(([t,m])=>[...m.keys()].some(s=>S.has(t+"|"+s))).length;
  return`${bar("Przygotuj kartkówkę")}<div class="bd" style="gap:9px"><div><div class="step">Krok 2 z 3</div><h2>Co ma być na kartkówce?</h2><small>Strzałka po prawej pokazuje poszczególne czasy i zagadnienia.</small></div>${bookSeg(p)}
  <div class="two">${btn("Zaznacz wszystko","ok",()=>{tree.forEach(([t,m])=>m.forEach((_,s)=>S.add(t+"|"+s)));setS()})}${btn("Odznacz wszystko","x",()=>{p.files=[];S.clear();setS()})}</div>${filesList(p)}${T}
  <div class="stick"><p>${p.files&&p.files.length?`Pliki: <b>${p.files.length}</b>. `:""}Działy: <b>${nt}</b>. Zadań do wyboru: <b>${c}</b> zamkniętych${p.o?` i <b>${o}</b> otwartych`:""}.</p>${btn("Dalej: podgląd","nx",()=>tryCompose(),"p")}</div></div>`};
async function tryCompose(avoid,rep){
  const p=prep();p.fill=false;if(Object.values(D.quiz).some(q=>q.num===p.num)){p.num=nextNum();p.roll=0} // po druku kolejna kartkówka dostaje nowy numer w ramce
  let Q=compose(p,avoid);
  if(Q.err){const few=Q.err.c<p.n,h=`<p>${few?`Potrzeba ${p.n} zadań zamkniętych z różnych rodzin, a jest ${Q.err.c}. `:""}${Q.err.o<p.o?`Potrzeba ${p.o} ${p.o===1?"zadania otwartego":"zadań otwartych"}, a jest ${Q.err.o}.`:""}</p>`;
    const pool=poolFor(p),sn=Math.min(p.n,famCount(pool.filter(q=>!q.open))),so=Math.min(p.o,famCount(pool.filter(q=>q.open))),small=p.files&&p.files.length&&sn>=NMIN;
    const r=await dialog("Za mało zadań",h,[...(small?[[`Mniejsza kartkówka: zamknięte ${sn}, otwarte ${so}`,"ok",2,"p"]]:[]),...(few?[]:[["Dobierz otwarte z innych działów","plus",1,small?"":"p"]]),[p.setId?"Wróć i zmień zestaw":"Wróć i wybierz więcej","back",0]]);
    if(!r)return;if(r===2){p.n=sn;p.o=so}else p.fill=true;Q=compose(p,avoid);if(Q.err)return info("Nadal za mało zadań","Wybierz więcej działów albo kartkę bez zadań otwartych.")}
  D.set.prep={book:p.book||"",level:p.level,n:p.n,o:p.o,k:p.k||3,m:!!p.m,ex:p.ex,subs:p.files&&p.files.length&&!p.touched?p.saved:p.subs,title:p.title};saveSet();draft=Q;go("ready",{id:Q.id},rep);
}
const getQ=id=>D.quiz[id]||(draft&&draft.id===id?draft:null),gone=()=>{setTimeout(()=>go("home",{},true));return'<div class="bd"></div>'};
SC.ready=a=>{const Q=getQ(a.id);if(!Q)return gone();const kept=!!D.quiz[Q.id];
  return`${bar("Przygotuj kartkówkę")}<div class="bd"><div><div class="step">${a.old?"Wcześniejsza kartkówka":"Krok 3 z 3"}</div><h2>${a.old?esc(Q.title):"Kartkówka gotowa"}</h2></div>
  <div class="box"><div><b>${quizName(Q)}, poziom ${lvl(Q.level)}</b></div><div>${esc(shortTopics(Q))}</div>${Q.cls?`<div>Klasa: ${esc(Q.cls)}</div>`:""}<div>Wersje A i B, dwie na stronie A4</div><div>${Q.closed.length} zadań zamkniętych: ${Q.closed.length} pkt</div><div>${Q.k||3} odpowiedzi do wyboru${Q.m?`, po 2 dobre (wielokrotny wybór)`:""}</div>${Q.o?`<div>Zadania otwarte: ${Q.open.length}, za ${2*Q.open.length} pkt</div>`:""}<div><b>Razem: ${maxPts(Q.closed.length,Q.o)} pkt</b></div>${kept?`<div class="okt">Zapisana ${today(Q.t)}</div>`:""}</div>
  ${Q.extra?`<p class="warn">Zadania otwarte spoza wybranych działów: ${Q.extra}. Zobacz je w „Pokaż źródła zadań”.</p>`:""}
  ${btn("Obejrzyj kartkę","eye",()=>go("view",{id:Q.id}))}${btn("Pokaż źródła zadań","book",()=>go("src",{id:Q.id}))}
  ${a.old||!PR?"":btn("Wylosuj inne zadania","undo",()=>{const av=new Set([...Q.closed,...Q.open].map(q=>q.id));PR.roll=(PR.roll||0)+1;if(kept){PR.num=nextNum();PR.roll=0}tryCompose(av,true)})}
  ${btn("Zapisz jako mój zestaw","plus",async()=>{const n=await askText("Nazwa zestawu",Q.d?`Kartkówka ${quizName(Q)}`:`Test ${Q.num}`);if(!n)return;const s={id:uidS(),name:n,ids:[...Q.closed,...Q.open].map(q=>q.id),t:Date.now()};D.sets[s.id]=s;if(put("sets",D.sets))toast("Zapisano zestaw „"+esc(n)+"”.")})}
  <div class="stick">${btn("Drukuj lub zapisz PDF","pr",()=>output(Q),"p")}</div></div>`};
async function output(Q){
  const r=await dialog("Drukuj lub zapisz",'<p>Drukuj w skali 100%, na białym papierze. Potem przetnij kartkę A4 na pół.</p>',[["Zapisz kartki (PDF)","dl","pdf","p"],["Drukuj od razu","pr","print"],["Zapisz klucz odpowiedzi (PDF)","key","key"],["Anuluj","x",null]]);
  if(!r)return;if(!keepQuiz(Q))return redo();const nm=fileName(Q);
  if(r==="pdf")await save(`${nm}.pdf`,toPDF([sheetPen(Q)],`${Q.title} – ${quizName(Q)}`));
  if(r==="key")await save(`${nm} klucz.pdf`,toPDF(keyPens(Q),`Klucz – ${quizName(Q)}`));
  if(r==="print"){await font();$("print").innerHTML=toSVG(sheetPen(Q));setTimeout(()=>window.print(),60)}
  redo();
}
window.addEventListener("afterprint",()=>$("print").innerHTML="");
let fontP=null;const font=()=>fontP=fontP||Promise.all([["r","normal"],["b","bold"]].map(([k,w])=>new FontFace("KK Sans",b64(FONTD[k].ttf),{weight:w}).load().then(f=>document.fonts.add(f)))).catch(()=>{});
let zoom=false,vv=0;
SC.view=a=>{const Q=getQ(a.id);if(!Q)return gone();font();return`${bar(quizName(Q))}<div class="bd">${seg(["Wersja A","Wersja B","Klucz"],vv,i=>{vv=i;redo()},"","Widok")}${btn(zoom?"Pomniejsz":"Powiększ","find",()=>{zoom=!zoom;redo()})}
  ${(vv===2?keyPens(Q):[onePen(Q,vv)]).map(p=>`<div class="card ${zoom?"z":""}" tabindex="0" aria-label="Podgląd kartki">${toSVG(p)}</div>`).join("")}</div>`};
SC.src=a=>{const Q=getQ(a.id);if(!Q)return gone();const row=(q,i)=>`<div class="q"><b>${i+1}.</b> ${esc(q.q)}<br>→ <b>${esc(q.open?q.answers.join(" / "):rightTxt(q))}</b><div class="src">${esc(tName(q.topic))}${q.sub?" › "+esc(sName(q.sub)):""}, ${q.level}<br>Źródło: ${esc(refT(q))}</div></div>`;
  return`${bar("Źródła zadań")}<div class="bd"><p>${quizName(Q)}. Na kartkach A i B kolejność jest inna.</p>${Q.closed.concat(Q.open).map(row).join("")}</div>`};
/* ---- wcześniejsze kartkówki: szukanie po tym, co nauczyciel pamięta ---- */
let OQ="",ON=30;
const quizTopics=Q=>[...new Set([...Q.closed,...Q.open].map(q=>tName(q.topic)))];
const shortTopics=Q=>{const t=quizTopics(Q);return t.length>3?`${t.slice(0,3).join(", ")} i ${t.length-3} więcej`:t.join(", ")};
const quizDay=Q=>Q.d?new Date(Q.d+"T12:00").getTime():Q.t,quizWhen=Q=>`${today(quizDay(Q))}, ${clock(Q.t)}`;
/* nazwa pliku: data z przodu, żeby pliki układały się po kolei */
function fileName(Q){const t=quizTopics(Q),n=t.length>2?`${t.length} ${pln(t.length,"dział","działy","działów")}`:t.join(", ");
  return`${Q.d||isoDay(Q.t)} ${clock(Q.t).replace(":","-")} ${Q.d?"nr "+Q.dn:"test "+Q.num} ${n}`.replace(/[\\/:*?"<>|]+/g,"-").slice(0,80).trim()}
function quizHay(Q){const d=plDate(Q.d||isoDay(Q.t)),subs=[...Q.closed,...Q.open].map(q=>sName(q.sub||""));
  return[quizName(Q),today(quizDay(Q)),d,clock(Q.t),...quizTopics(Q),...new Set(subs),Q.cls?"klasa "+Q.cls:"",Q.title,lvl(Q.level)].map(flat).join(" ")}
function oldList(){
  const w=OQ.split(/\s+/).map(flat).filter(Boolean),all=quizzes(),L=all.filter(Q=>{const h=quizHay(Q);return w.every(x=>h.includes(x))});
  if(!all.length)return"<p><b>Nie ma jeszcze żadnej.</b> Kartkówka zapisuje się tutaj, gdy ją wydrukujesz albo zapiszesz jako PDF.</p>";
  if(!L.length)return"<p><b>Nic nie pasuje.</b> Wpisz mniej, na przykład sam dział albo sam miesiąc.</p>";
  return L.slice(0,ON).map(Q=>btn(`${quizWhen(Q)} · ${Q.d?"nr "+Q.dn:"test nr "+Q.num}<small>${esc(shortTopics(Q))}</small><small>${Q.cls?"klasa "+esc(Q.cls)+" · ":""}${lvl(Q.level)} · ${maxPts(Q.closed.length,Q.o)} pkt${Q.title!==DEF.prep.title?" · "+esc(Q.title):""}</small>`,"",()=>go("ready",{id:Q.id,old:1}),"old")).join("")+(L.length>ON?btn("Pokaż więcej","list",()=>{ON+=30;redo()}):"")}
SC.old=()=>`${bar("Wcześniejsze kartkówki")}<div class="bd">${quizzes().length?`<label class="f">Szukaj<input type="search" id="oq" value="${esc(OQ)}" placeholder="np. strona bierna, grudnia, 2b"${inp(v=>{OQ=v;ON=30;$("oldl").innerHTML=oldList()})}><small>Data, godzina, dział albo klasa. Najnowsze są na górze.</small></label>`:""}<div id="oldl" class="it">${oldList()}</div>
  <p class="mu">Po wydrukowaniu jeszcze raz kartki są takie same jak za pierwszym razem. Lista jest zapisana na tym urządzeniu; na inne przeniesiesz ją kopią zapasową (Ustawienia).</p></div>`;
async function askText(title,val="",hint=""){let v=val;const r=await dialog(title,()=>`${hint?`<p>${hint}</p>`:""}<input type="text" maxlength="60" value="${esc(val)}" aria-label="${title}"${inp(x=>v=x)}>`,[["Zapisz","ok",1,"p"],["Anuluj","x",0]]);return r?v.trim()||val:""}

/* zapis pliku */
async function save(name,blob){
  const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
  let sh=false,f;try{f=new File([blob],name,{type:blob.type});sh=!!navigator.canShare&&navigator.canShare({files:[f]})}catch(e){}
  toast(`Plik „${esc(name)}” trafił do pobranych.`,sh?"Wyślij":"",()=>navigator.share({files:[f],title:name}).catch(()=>{}),5);
}
function pick(accept,cap){return new Promise(res=>{const i=document.createElement("input");i.type="file";i.accept=accept;if(cap)i.capture="environment";i.id="filein";i.hidden=true;const o=$("filein");if(o)o.remove();document.body.appendChild(i);i.onchange=()=>{res(i.files[0]||null);i.remove()};i.oncancel=()=>{res(null);i.remove()};i.click()})}

/* ================= baza, edytor, zestawy ================= */
const FL={s:"",t:"",u:"",l:"",k:"",v:"",n:30};
function filt(F,all){const s=flat(F.s);return all.filter(q=>(!F.t||q.topic===F.t)&&(!F.u||q.sub===F.u)&&(!F.l||q.level===F.l)&&(!F.k||(F.k==="o")===q.open)&&(F.v==="h"?isHid(q.id):!isHid(q.id)&&(F.v!=="m"||D.own[q.id]))&&(!s||flat(q.q+(q.correct||"")+(q.also||"")+(q.answers||"")).includes(s)))}
let deb=0;
const sel=(lab,val,opts,f)=>`<label class="f"><span>${lab}</span><select${inp(f)}>${opts.map(([v,t])=>`<option value="${esc(v)}"${v===val?" selected":""}>${esc(t)}</option>`).join("")}</select></label>`;
function filters(F){const all=[...allQ().values()],T=topicTree(all),subs=F.t?[...(T.find(x=>x[0]===F.t)||[0,new Map()])[1].keys()]:[];
  return`<label class="f"><span>Szukaj</span><input type="search" value="${esc(F.s)}" placeholder="słowo z zadania"${inp(v=>{F.s=v;F.n=30;clearTimeout(deb);deb=setTimeout(redo,350)})}></label>
  ${sel("Dział",F.t,[["","wszystkie"],...T.map(([t])=>[t,tName(t)])],v=>{F.t=v;F.u="";F.n=30;redo()})}${F.t?sel("Poddział",F.u,[["","wszystkie"],...subs.map(s=>[s,sName(s)])],v=>{F.u=v;F.n=30;redo()}):""}
  <div class="two"><div style="flex:1 1 8rem">${sel("Poziom",F.l,[["","B1 i B2"],["B1","B1"],["B2","B2"]],v=>{F.l=v;F.n=30;redo()})}</div><div style="flex:1 1 8rem">${sel("Rodzaj",F.k,[["","wszystkie"],["c","zamknięte"],["o","otwarte"]],v=>{F.k=v;F.n=30;redo()})}</div></div>`}
const qBody=q=>`${esc(q.q)}<br>→ <b>${esc(q.open?q.answers.join(" / "):rightTxt(q))}</b>${q.open?"":` <span class="mu">(błędne: ${esc(q.wrong.join(", "))})</span>`}<div class="src">${q.level}, ${esc(tName(q.topic))}${q.sub?" › "+esc(sName(q.sub)):""}<br>Źródło: ${esc(refT(q))}</div>`;
const when=t=>`${today(t)}, ${clock(t)}`;
SC.base=()=>{const L=filt(FL,[...allQ().values()]);return`${bar("Baza zadań")}<div class="bd">${btn("Dodaj zadanie","plus",()=>go("qedit",{id:""}))}${btn("Dodaj wiele z Excela","up",()=>{IM=null;go("import")})}
  ${filesBox()}${filters(FL)}${sel("Pokaż",FL.v,[["","wszystkie aktywne"],["m","moje i zmienione"],["h","usunięte (do przywrócenia)"]],v=>{FL.v=v;FL.n=30;redo()})}
  <p>Znaleziono: <b>${L.length}</b></p>${L.slice(0,FL.n).map(q=>`<div class="q">${qBody(q)}<div class="row">${isHid(q.id)?btn("Przywróć","undo",()=>{hide([q.id],false);redo();toast("Zadanie przywrócone.")}):btn("Zmień","ed",()=>go("qedit",{id:q.id}))+btn("Usuń","bin",()=>{hide([q.id],true);redo();toast("Zadanie usunięte z bazy.","Cofnij",()=>{hide([q.id],false);redo()},6)})}</div></div>`).join("")}
  ${L.length>FL.n?btn("Pokaż więcej","list",()=>{FL.n+=30;redo()}):""}</div>`};
let ED=null;
SC.qedit=a=>{if(!ED||ED.k!==a.id){const q=a.id&&allQ().get(a.id);ED={k:a.id,q:q?structuredClone(q):{id:"",open:false,q:"",correct:"",also:[],wrong:["",""],answers:[],hint:"",ref:"",level:"B1",topic:"present and past tenses",sub:""},ans:q&&q.open?q.answers.join("; "):"",err:[],nt:false,ns:false}}
  const e=ED,q=e.q;if(!q.open){q.also=q.also||[];q.wrong=q.wrong||["",""]}
  const T=topicTree([...allQ().values()]),subs=[...(T.find(x=>x[0]===q.topic)||[0,new Map()])[1].keys()].filter(Boolean),tx=(l,v,f,h="")=>`<label class="f"><span>${l}</span><input type="text" maxlength="200" value="${esc(v)}"${inp(f)}>${h?`<small>${h}</small>`:""}</label>`;
  return`${bar(a.id?"Zmień zadanie":"Nowe zadanie")}<div class="bd">${seg(["Zamknięte","Otwarte"],q.open?1:0,i=>{q.open=!!i;if(!q.wrong)q.wrong=["",""];redo()},"","Rodzaj zadania")}
  ${tx("Pytanie",q.q,v=>q.q=v,q.open?"Luka: ___ (trzy podkreślenia). Zdanie do tłumaczenia wpisz bez luki.":"W miejscu luki wpisz ___ (trzy podkreślenia).")}
  ${q.open?tx("Poprawne odpowiedzi",e.ans,v=>e.ans=v,"Kilka możliwych oddziel średnikiem."):tx("Poprawna odpowiedź",q.correct||"",v=>q.correct=v)+tx("Błędna odpowiedź 1",q.wrong[0]||"",v=>q.wrong[0]=v)+tx("Błędna odpowiedź 2",q.wrong[1]||"",v=>q.wrong[1]=v)+tx("Błędna odpowiedź 3 (można pominąć)",q.wrong[2]||"",v=>q.wrong[2]=v,"Potrzebna, żeby zadanie trafiało na kartki z 4 odpowiedziami.")+tx("Druga poprawna (tylko wielokrotny wybór)",q.also[0]||"",v=>q.also[0]=v,"Z nią zadanie ma dwie dobre odpowiedzi i trafia tylko na kartki z wielokrotnym wyborem.")}
  <h3>Poziom</h3>${seg(["B1","B2"],q.level==="B2"?1:0,i=>{q.level=["B1","B2"][i];redo()},"","Poziom")}
  ${e.nt?tx("Nazwa nowego działu",q.topic,v=>q.topic=v):sel("Dział",q.topic,[...T.map(([t])=>[t,tName(t)]),["+","+ nowy dział"]],v=>{if(v==="+"){e.nt=e.ns=true;q.topic="";q.sub=""}else{q.topic=v;q.sub=""}redo()})}
  ${e.ns?tx("Nazwa poddziału (można pominąć)",q.sub,v=>q.sub=v):sel("Poddział",q.sub||"",[["","bez poddziału"],...subs.map(s=>[s,sName(s)]),["+","+ nowy poddział"]],v=>{if(v==="+"){e.ns=true;q.sub=""}else q.sub=v;redo()})}
  ${tx("Wskazówka po błędzie (można pominąć)",q.hint||"",v=>q.hint=v)}${tx("Źródło (można pominąć)",typeof q.ref==="object"&&q.ref?refT(q):q.ref||"",v=>q.ref=v)}
  ${e.err.length?`<div class="warn err" role="alert">${e.err.map(x=>`<div>${esc(x[0].toUpperCase()+x.slice(1))}.</div>`).join("")}</div>`:""}
  ${a.id&&D.own[a.id]&&bank()[a.id]?btn("Przywróć wersję oryginalną","undo",()=>{const o=D.own[a.id];delete D.own[a.id];put("own",D.own);QC=null;ED=null;back();toast("Przywrócono oryginał.","Cofnij",()=>{saveQ(o);redo()},6)}):""}
  <div class="stick">${btn("Zapisz zadanie","ok",()=>{const n={...q,q:normGap(clean(q.q)),topic:clean(q.topic),sub:clean(q.sub),hint:clean(q.hint),ref:typeof q.ref==="string"?clean(q.ref):q.ref};
    if(n.open){n.answers=e.ans.split(";").map(clean).filter(Boolean);n.type=q.type&&a.id&&!!/___/.test(n.q)===(q.type!=="translation")?q.type:openType(n.q);delete n.correct;delete n.also;delete n.wrong}else{n.correct=clean(q.correct);n.also=(q.also||[]).map(clean).filter(Boolean);if(!n.also.length)delete n.also;n.wrong=[...q.wrong].map(clean).filter(Boolean);delete n.answers;delete n.type}
    e.err=checkQ(n);if(!n.topic)e.err.push("wybierz dział");const k=keyOf(n);if(!e.err.length&&live().some(x=>x.id!==a.id&&keyOf(x)===k))e.err.push("takie zadanie już jest w bazie");
    if(e.err.length)return redo();if(!n.id){n.id="wl-"+uidS();n.family=n.id}if(saveQ(n)){ED=null;back();toast("Zadanie zapisane.")}},"p")}</div></div>`};
let ST=null;
SC.setedit=a=>{if(!ST||ST.k!==a.id){const s=D.sets[a.id];ST={k:a.id,name:s?s.name:"",ids:new Set(s?s.ids:[]),F:{s:"",t:"",u:"",l:"",k:"",v:"",n:30},only:!!s}}
  const S=ST,ch=[...S.ids].map(i=>allQ().get(i)).filter(q=>q&&!isHid(q.id)),L=S.only?ch:filt(S.F,[...allQ().values()]).filter(q=>fits(q)),c=famCount(ch.filter(q=>!q.open)),o=famCount(ch.filter(q=>q.open));
  return`${bar(a.id?"Zmień zestaw":"Własny zestaw")}<div class="bd"><label class="f">Nazwa zestawu<input type="text" maxlength="60" value="${esc(S.name)}" placeholder="np. Przed maturą"${inp(v=>S.name=v)}></label>
  <p class="mu">Na kartkę trafia od 5 do 20 zadań zamkniętych i do 5 otwartych. Możesz wybrać więcej, aplikacja wylosuje z nich kartkówkę.</p>
  ${seg(["Szukaj zadań",`Wybrane (${ch.length})`],S.only?1:0,i=>{S.only=!!i;redo()},"","Widok")}${S.only?"":filters(S.F)+`<p>Znaleziono: <b>${L.length}</b>. Dotknij zadania, żeby je wybrać.</p>`}
  ${L.slice(0,S.only?999:S.F.n).map(q=>opt("ck",S.ids.has(q.id),esc(q.q),`${esc(q.open?"otwarte: "+q.answers[0]:rightTxt(q))}<br>${q.level}, ${esc(sName(q.sub||""))}. ${esc(refT(q))}`,"",()=>{S.ids.has(q.id)?S.ids.delete(q.id):S.ids.add(q.id);redo()})).join("")}
  ${!S.only&&L.length>S.F.n?btn("Pokaż więcej","list",()=>{S.F.n+=30;redo()}):""}
  ${a.id?btn("Usuń ten zestaw","bin",()=>delSet(a.id,()=>{ST=null;back()})):""}
  <div class="stick"><p>Wybrano: <b>${c}</b> zamkniętych, <b>${o}</b> otwartych.</p>${btn("Zapisz zestaw","ok",()=>{if(!S.name.trim())return info("Podaj nazwę zestawu");if(c<5)return info("Za mało zadań",`Wybierz co najmniej 5 zadań zamkniętych. Teraz: ${c}. Bardzo podobne zadania (różniące się np. rzeczownikiem) liczą się jako jedno.`);
    const id=a.id||uidS();D.sets[id]={id,name:S.name.trim(),ids:[...S.ids],t:Date.now()};if(!put("sets",D.sets))return;ST=null;if(PR){PR.setId=id;PR.o=Math.min(PR.o,o);PR.n=Math.min(PR.n,c,maxClosed(PR.o))}back();toast("Zestaw zapisany.")},"p")}</div></div>`};

/* import */
let IM=null;
SC.import=()=>{if(!IM)IM={text:"",topic:"present and past tenses",level:"B1",res:null,rows:null,name:"",title:"",only:true,cover:""};const m=IM,T=topicTree([...allQ().values()]);
  const redraw=()=>{if(cur.name==="import"&&IM===m)redo()};
  const run=rows=>{m.rows=rows;m.res=rowsToQuestions(rows,{topic:m.topic,sub:"",level:m.level},resolveTopic,live().map(keyOf));if(!m.res.length)info("Nie ma tu żadnych zadań",m.name?"W pliku nie ma wpisanych zadań. Wpisz je w arkuszu „Zadania”, zapisz plik i otwórz go jeszcze raz.":"Skopiuj w Excelu wiersze z pytaniami albo całą odpowiedź AI i spróbuj ponownie.");redo();if(m.res.length)requestAnimationFrame(()=>{const e=$("imres");if(e)e.scrollIntoView()})};
  const file=async()=>{const f=await pick(".xlsx,.csv,.txt,.tsv,text/csv");if(!f)return;try{m.name=f.name;m.title=f.name.replace(/\.(xlsx|csv|tsv|txt)$/i,"").slice(0,60);m.cover="";m.pages=[];m.job=(m.job||0)+1;m.busy="";const b=await f.arrayBuffer(),h=new Uint8Array(b.slice(0,2));run(h[0]===0x50&&h[1]===0x4B||/\.xlsx?$/i.test(f.name)?await readXlsx(b):parseSep(await decodeText(b)))}catch(e){info("Nie udało się otworzyć pliku",esc(e.message))}};
  let R="";if(m.res){const ok=m.res.filter(r=>!r.err.length&&!r.dup),dup=m.res.filter(r=>r.dup),bad=m.res.filter(r=>r.err.length);
    /* zadania, które już były w bazie, też należą do pliku; drugi raz ten sam plik nie tworzy nowej pozycji */
    const byKey=new Map(live().map(q=>[keyOf(q),q.id])),old=[...new Set(dup.map(r=>byKey.get(keyOf(r.q))).filter(Boolean))],newDup=old.length>0&&!myFiles().some(f=>old.every(id=>f.ids.includes(id)));
    R=`<div id="imres"><h2>Podgląd${m.name?": "+esc(m.name):""}</h2></div><div class="box"><div class="okt">Gotowe do dodania: ${ok.length}</div><div>Już są w bazie (nie dodam drugi raz): ${dup.length}</div><div class="${bad.length?"err":""}">Z błędami, będą pominięte: ${bad.length}</div></div>
    ${bad.slice(0,100).map(r=>`<div class="q"><b class="err">Wiersz ${r.row}: ${esc(r.err.join("; "))}</b><br>${esc(r.q.q||"(pusto)")}</div>`).join("")}
    ${ok.slice(0,20).map(r=>`<div class="q"><b>Wiersz ${r.row}</b>, ${r.q.open?"otwarte":"zamknięte"}<br>${qBody(r.q)}</div>`).join("")}${ok.length>20?`<p>…i jeszcze ${ok.length-20}.</p>`:""}
    ${dup.slice(0,20).map(r=>`<div class="q mu">Wiersz ${r.row}: powtórzone. ${esc(r.q.q)}</div>`).join("")}
    ${ok.length||newDup?`<h2>3. Nazwa i miniaturka</h2><label class="f">Nazwa w „Moich plikach”<input type="text" id="imname" maxlength="60" value="${esc(m.title)}"${inp(v=>m.title=v)}></label>
    ${ok.length?whereBox(m.only,v=>{m.only=v;redo()}):""}<h3>Miniaturka</h3>${coverBox(m,m.title||"Plik",redraw)}`:old.length?`<p class="warn">Te zadania są już w „Moich plikach”. Nie ma czego dodać.</p>`:""}
    <div class="stick">${btn(ok.length?`Dodaj ${zad(ok.length)}`:"Zapisz w „Moich plikach”","ok",()=>{const t=Date.now(),name=(m.title.trim()||m.name||"Plik").slice(0,60);
      ok.forEach(({q})=>{q.id="wl-"+uidS()+Math.floor(Math.random()*1e4);q.family=q.id;D.own[q.id]={...q,t,imp:t,impName:(m.name||name).slice(0,80),...(m.only&&{only:true})}});QC=null;
      if(ok.length&&!put("own",D.own)){ok.forEach(({q})=>delete D.own[q.id]);return}
      saveFile(String(t),{name,cover:m.cover,ids:old});m.job=(m.job||0)+1;IM=null;back();toast(ok.length?`Dodano ${zad(ok.length)}.`:"Plik zapisany.")},"p",ok.length||newDup?"":"disabled")}</div>`}
  return`${bar("Zadania z Excela")}<div class="bd"><div class="box"><div><b>Nie chcesz wpisywać ręcznie?</b> Darmowe AI może ułożyć pytania z Twoich materiałów.</div></div>${btn("Zrób pytania z pomocą AI","help",()=>go("aiguide"),"p")}<h2>1. Wypełnij plik Excel</h2><p>Pobierz wzór. Ma instrukcję i arkusz „Zadania”, w którym wpisuje się zadania.</p>${btn("Pobierz wzór pliku Excel","dl",()=>save("wzor-pytan.xlsx",makeBook(templateSheets(templateTree()))))}
  <h2>2. Otwórz wypełniony plik</h2>${btn("Otwórz plik .xlsx lub .csv","up",file)}
  <h2 id="impaste">Albo skopiuj i wklej</h2><p>Odpowiedź od AI wklej w całości. W Excelu zaznacz wiersze, skopiuj i wklej tutaj. Kolumny: pytanie, poprawna, błędna 1, błędna 2, dział, poddział, poziom, wskazówka, źródło, błędna 3. Dwie poprawne przy błędnych odpowiedziach (wielokrotny wybór) oddziel średnikiem. Bez błędnych odpowiedzi powstanie zadanie otwarte.</p>
  <textarea aria-label="Miejsce na wklejone komórki" placeholder="Tu wklej komórki z Excela albo odpowiedź AI"${inp(v=>m.text=v)}>${esc(m.text)}</textarea>
  <div class="two"><div style="flex:2 1 12rem">${sel("Dział, gdy kolumna jest pusta",m.topic,T.map(([t])=>[t,tName(t)]),v=>{m.topic=v;if(m.rows)run(m.rows)})}</div><div style="flex:1 1 7rem">${sel("Poziom",m.level,[["B1","B1"],["B2","B2"]],v=>{m.level=v;if(m.rows)run(m.rows)})}</div></div>
  ${btn("Sprawdź wklejone","eye",()=>{m.name="";m.title=`Wklejone ${today()}`;m.cover="";m.pages=[];if(!m.text.trim())return info("Pole jest puste","Najpierw wklej komórki z Excela.");if(m.text.trim().startsWith(AIPROMPT.slice(0,60)))return info("To jest polecenie, nie odpowiedź","Wklej je w programie AI, a tutaj wklej to, co AI odpowie.");run(parseSep(m.text,m.text.includes("\t")?"\t":""))})}${R}</div>`};
/* jak zrobić pytania w dowolnym darmowym AI; format odpowiedzi czyta parsePiped */
const AIPROMPT=`Jesteś nauczycielem języka angielskiego. Z materiałów, które dołączam, ułóż 20 zadań na kartkówkę (poziom B1).

Odpowiedz tylko jednym blokiem kodu, bez wstępu i komentarzy. Pierwszy wiersz to dokładnie:
Pytanie | Poprawna odpowiedź | Błędna 1 | Błędna 2 | Błędna 3 | Poziom | Wskazówka
Każde następne zadanie to jeden wiersz. Kolumny oddzielaj znakiem |. Pustą kolumnę zostaw pustą, ale znak | zostaw.

Zrób trzy rodzaje zadań:
1. Jednokrotny wybór (12 zadań): jedna poprawna odpowiedź i trzy błędne.
2. Wielokrotny wybór (3 zadania): w kolumnie „Poprawna odpowiedź” dokładnie dwie poprawne, oddzielone średnikiem, do tego dwie błędne (kolumna „Błędna 3” pusta).
3. Otwarte (5 zadań): wszystkie trzy kolumny „Błędna” puste. Kilka dopuszczalnych odpowiedzi oddziel średnikiem. Przykłady pytań otwartych: She ___ (czytać książkę) now. / He ___ (GO) home an hour ago. / „Mam psa.” (zdanie do przetłumaczenia, bez luki).

Zasady:
- Pytanie po angielsku, z jedną luką ___ (trzy podkreślenia). Wyjątek: zdania do tłumaczenia.
- Krótko: pytanie do 60 znaków, każda odpowiedź do 20 znaków.
- Każda błędna odpowiedź musi być na pewno błędna w tym zdaniu. Jeśli mogłaby być uznana, zamień ją.
- Zdania układaj własne, na podstawie słownictwa i zagadnień z materiałów.
- Poziom: B1 albo B2.
- Wskazówka: jedno krótkie zdanie po polsku, dlaczego tak.
- Przed wysłaniem sprawdź każde zadanie jeszcze raz.`;
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch(e){}
  const a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity=0;document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand("copy")}catch(e){}a.remove();return ok}
SC.aiguide=()=>`${bar("Pytania z pomocą AI")}<div class="bd"><p>AI to darmowy program do rozmowy, np. ChatGPT, Gemini albo Copilot. Ułoży pytania z Twoich materiałów. Excel nie jest potrzebny.</p>
  <h2>1. Skopiuj polecenie</h2>${btn("Kopiuj polecenie dla AI","doc",async()=>{if(await copyText(AIPROMPT))toast("Skopiowane. Teraz otwórz AI.");else info("Nie udało się skopiować","Dotknij „Pokaż polecenie”, zaznacz cały tekst i skopiuj go.")},"p")}
  <details class="box"><summary>Pokaż polecenie</summary><textarea readonly rows="12" aria-label="Polecenie dla AI">${esc(AIPROMPT)}</textarea></details>
  <h2>2. W programie AI</h2><div class="box"><div>Przytrzymaj palec w polu wiadomości i wybierz „Wklej”.</div><div>Dodaj swoje materiały: zdjęcie strony, plik albo tekst (zwykle przycisk „+” lub spinacz).</div><div>Wyślij.</div></div>
  <h2>3. Skopiuj odpowiedź</h2><div class="box"><div>Nad ramką z pytaniami dotknij „Kopiuj”.</div></div>
  <h2>4. Wklej tutaj</h2>${btn("Dalej: wklej odpowiedź","nx",()=>{back();setTimeout(()=>{const e=$("impaste");if(e)e.scrollIntoView()},150)},"p")}
  <div class="box"><div><b>AI czasem się myli.</b> Przed dodaniem przeczytaj zadania w podglądzie.</div><div>Dodane zadania znajdziesz w „Moich plikach”, na górze listy działów.</div><div>Po dodaniu każde można poprawić w bazie zadań.</div><div>Nie wysyłaj do AI nazwisk ani prac uczniów.</div></div>
  <details class="box"><summary>Coś nie działa</summary><ul><li>Za mało pytań albo urwana odpowiedź: napisz do AI „dalej, w tym samym formacie, z pierwszym wierszem” i wklej drugą część osobno.</li><li>AI dało plik Excel zamiast tekstu: otwórz go przyciskiem „Otwórz plik .xlsx lub .csv”.</li><li>Dużo błędów w podglądzie: napisz do AI, co jest nie tak, i poproś o całość jeszcze raz.</li></ul></details></div>`;
/* działy gramatyczne z bazy (bez unitów maturalnych) do list wyboru we wzorze */
const templateTree=()=>topicTree(live().filter(q=>!q.only&&!unitOf(q.topic))).map(([t,m])=>[tName(t),[...m.keys()].filter(Boolean).map(sName).sort((a,b)=>a.localeCompare(b,"pl"))]);

/* ================= skanowanie ================= */
let sid="",pend=null,lastSig="",saved=null; // saved: ostatnia kartka z aparatu, pokazywana nad podglądem
const sigOf=r=>[r.num,r.uid,r.ver,r.number].join("-");
/* ta sama kartka, czy kartka innego ucznia, który wpisał ten sam numer? Różnica w pewnie odczytanych rzędach = inna kartka */
const differs=(p,r)=>r.answers.some((a,i)=>r.why[i]==="ok"&&(p.why[i]==="ok"&&a!==p.answers[i]||p.why[i]==="blank")||r.why[i]==="blank"&&p.why[i]==="ok");
let lastRead=null;const sameCard=r=>sigOf(r)===lastSig&&!(lastRead&&differs(lastRead,r));
const full=r=>JSON.stringify([r.num,r.uid,r.ver,r.key,r.number,r.answers,r.why,r.open,r.numberDoubt]);
SC.scan=()=>{const L=sess();if(!openList(sid))sid=!cur.a.nowa&&openList(D.set.lastSes)?D.set.lastSes:""; // nowa: wybrano „Nowa lista”, nie wracaj do ostatniej
  const n=cur.a.all?L.length:4;
  return`${bar("Skanowanie")}<div class="bd"><h2>Gdzie zapisać wyniki?</h2>${opt("rd",!sid,"Nowa lista","Podasz nazwę, np. 2 TI, 7 stycznia","",()=>{sid="";cur.a.nowa=1;redo()})}
  ${!sid?`<label class="f">Nazwa nowej listy<input type="text" id="nn" maxlength="60" placeholder="np. 2 TI – czasy"></label>`:""}
  ${L.length?`<p style="margin-top:6px"><b>Albo dodaj do listy, która już jest:</b></p>${L.slice(0,n).map(s=>opt("rd",sid===s.id,esc(s.name),today(s.t),kart(recs(s).length),()=>{sid=s.id;redo()})).join("")}`:""}
  ${L.length>n?btn("Pokaż starsze listy","list",()=>{cur.a.all=1;redo()}):""}
  <div class="stick">${sid?`<p>Wyniki trafią na listę <b>${esc(D.ses[sid].name)}</b>.</p>`:""}${btn("Zacznij skanować","cam",()=>{audio();if(!sid){const n=$("nn").value.trim()||"Lista z "+today(),s={id:uidS(),name:n,t:Date.now(),res:{},keys:{}};D.ses[s.id]=s;if(!saveSes(s)){delete D.ses[s.id];return}sid=s.id}D.set.lastSes=sid;saveSet();lastSig="";saved=null;go("camera")},"p")}</div></div>`};
/* kamera: strumień, ramki, worker */
let stream=null,camOn=false,busy=false,wk=null,wid=0,wres=new Map(),idle=0,sizeI=0,torch=false,seq=0;const STATS={n:0,ms:[],rt:[]};
function worker(){if(wk)return wk;try{wk=new Worker(URL.createObjectURL(new Blob([$("reader").textContent],{type:"text/javascript"})));wk.onmessage=e=>{const f=wres.get(e.data.id);wres.delete(e.data.id);if(f)f(e.data.r)};wk.onerror=()=>{wk=null;noW=true;for(const f of wres.values())f({ok:false});wres.clear()}}catch(e){noW=true}return wk}
let noW=false;
async function decodeSrc(src,w,h,forced){
  const W=noW?null:worker();
  if(W&&typeof OffscreenCanvas!=="undefined"){const bmp=await createImageBitmap(src,{resizeWidth:w,resizeHeight:h,resizeQuality:"medium"});return new Promise(res=>{const id=++wid;wres.set(id,res);W.postMessage({id,bmp,w,h,forced},[bmp])})}
  const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(src,0,0,w,h);const d=x.getImageData(0,0,w,h);
  if(W)return new Promise(res=>{const id=++wid;wres.set(id,res);W.postMessage({id,buf:d.data.buffer,w,h,forced},[d.data.buffer])});
  await new Promise(r=>setTimeout(r));const t=performance.now(),r=readCard(toGray(d.data,w,h),w,h,forced);r.ms=performance.now()-t;return r;
}
SC.camera=a=>{if(!openList(sid))return gone();const s=D.ses[sid],f=a.f;
  return`<div class="bar"><h1>${esc(s.name)}<small>Zapisano: ${kart(recs(s).length)}${waiting(s).length?`, do sprawdzenia: ${waiting(s).length}`:""}</small></h1></div>${savedBar(s)}<div class="view"><video id="vid" playsinline muted autoplay></video><svg class="ov" id="ov" preserveAspectRatio="xMidYMid meet"></svg></div>
  <div class="hint" aria-live="polite"><span id="ht">Pokaż całą kartkę z 4 czarnymi rogami</span><small id="hs">${f?`Tryb ręczny: ${testName(f)}, wersja ${"AB"[f.ver]}`:"Zdjęcie zrobi się samo."}</small></div>
  <div class="ft">${btn("Włącz latarkę","bolt",()=>{const t=stream&&stream.getVideoTracks()[0];if(!t)return;torch=!torch;t.applyConstraints({advanced:[{torch}]}).then(()=>{$("tb").querySelector("span").textContent=torch?"Wyłącz latarkę":"Włącz latarkę"},()=>{torch=false;hint("Latarka nie działa w tym telefonie")})},"",'id="tb" hidden')}${btn("Aparat telefonu","cam",()=>photo(true))}${btn("Z galerii","img",()=>photo())}${btn("Nie czyta?","help",()=>go("help",{scan:1}))}${waiting(s).length?btn(`Zakończ i sprawdź (${waiting(s).length})`,"ok",()=>checkNext(s,true),"p"):btn("Zakończ","ok",()=>go("session",{id:sid},true))}</div>`};
SC.camera.after=()=>startCam();
const WHYS={dark:["Za ciemno","Włącz światło albo latarkę."],blur:["Widzę rogi, ale obraz jest nieostry","Podejdź bliżej, trzymaj telefon spokojnie, unikaj odblasku."],corners:["Pokaż całą kartkę z 4 czarnymi rogami","Zdjęcie zrobi się samo."]};
const hint=(t,s)=>{if(cur.name==="camera"&&$("ht")){if($("ht").textContent!==t)$("ht").textContent=t;if(s!==undefined)$("hs").textContent=s}};
async function startCam(){
  camOn=true;clearTimeout(idle);const my=++seq,v=$("vid");
  if(!stream||!stream.active){
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return hint("Podgląd na żywo jest tu niedostępny","Użyj przycisku „Z galerii”.");
    try{const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080},resizeMode:{ideal:"none"},frameRate:{ideal:30,max:30}}});if(my!==seq||!camOn){s.getTracks().forEach(t=>t.stop());return}stream=s;torch=false;
      try{const t=s.getVideoTracks()[0],c=t.getCapabilities?t.getCapabilities():{};if(c.focusMode&&c.focusMode.includes("continuous"))await t.applyConstraints({advanced:[{focusMode:"continuous"}]})}catch(e){}}
    catch(e){return hint(e.name==="NotAllowedError"?"Brak zgody na aparat":"Nie udało się włączyć aparatu",e.name==="NotAllowedError"?"Zezwól na aparat w ustawieniach strony albo użyj „Z galerii”.":"Zamknij inne aplikacje z aparatem albo użyj „Z galerii”.")}
  }
  if(my!==seq||cur.name!=="camera")return;v.srcObject=stream;v.play().catch(()=>{});
  const t=stream.getVideoTracks()[0],c=t.getCapabilities?t.getCapabilities():{};if(c.torch){$("tb").hidden=false;$("tb").querySelector("span").textContent=torch?"Wyłącz latarkę":"Włącz latarkę"}
  hist=[];gone0=0;loop(my);
}
function pauseCam(keep){camOn=false;seq++;clearTimeout(idle);if(keep)idle=setTimeout(stopCam,45000);else stopCam()} // po 45 s bez skanowania aparat się wyłącza
function stopCam(){camOn=false;seq++;clearTimeout(idle);if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}torch=false;if(wk&&!wres.size){wk.terminate();wk=null}}
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(cur.name==="camera"||stream)stopCam()}else if(cur.name==="camera"&&!picking)startCam()});
let gone0=0,hist=[],failT=0;
/* dwie zgodne klatki = odczyt; gdy klatki się różnią (blady ślad), po czterech różniące się rzędy idą do decyzji nauczyciela */
function settle(r){
  if(hist.length&&(hist[0].num!==r.num||hist[0].uid!==r.uid||hist[0].ver!==r.ver||!same(hist[0].key,r.key)))hist=[];
  const p=hist[hist.length-1];hist.push(r);if(p&&full(p)===full(r))return r;if(hist.length<4)return null;
  const o={...r,answers:r.answers.slice(),why:r.why.slice(),open:r.open.slice(),crops:Object.assign({},...hist.map(h=>h.crops))};
  r.answers.forEach((_,i)=>{if(hist.some(h=>h.answers[i]!==r.answers[i]||h.why[i]!==r.why[i])){if(o.why[i]==="ok"||o.why[i]==="blank")o.why[i]="faint";o.answers[i]=-1;if(o.guess)o.guess=o.guess.map((g,j)=>j===i?-1:g)}});
  r.open.forEach((_,i)=>{if(hist.some(h=>h.open[i]!==r.open[i]))o.open[i]=null});if(hist.some(h=>h.number!==r.number||h.numberDoubt!==r.numberDoubt)){o.number=0;o.numberDoubt=true}return o;
}
/* pełne zdjęcie z matrycy tylko wtedy, gdy podgląd ma cokolwiek do sprawdzenia; czysta kartka zapisuje się od razu */
const doubts=r=>r.why.filter(w=>w!=="ok"&&w!=="blank").length+(r.numberDoubt?1:0)+r.open.filter(x=>x===null).length;
const needPhoto=r=>r.numberDoubt||r.why.some(w=>w!=="ok")||r.open.some((x,i)=>x===null&&!(r.owhy&&r.owhy[i]==="blank"));
const PHOTO_W=4032; // około 12 MP, jak domyślnie w aparacie telefonu; bez podania rozmiaru Chrome sam wybiera i bywa to mało albo 50 MP
/* rozstrzyga zdjęcie, bo jest ostrzejsze; gdy zdjęcie i podgląd pewnie mówią co innego, decyduje nauczyciel */
function merge(v,p){
  const o={...p,answers:p.answers.slice(),why:p.why.slice(),open:p.open.slice(),crops:{...v.crops,...p.crops}},sure=w=>w==="ok"||w==="blank";
  o.why.forEach((w,i)=>{if(w==="lost"&&v.why[i]!=="lost"){o.why[i]=v.why[i];o.answers[i]=v.answers[i];if(v.crops&&v.crops[i])o.crops[i]=v.crops[i]}
    else if(sure(w)&&sure(v.why[i])&&(w!==v.why[i]||p.answers[i]!==v.answers[i])){o.why[i]="faint";o.answers[i]=-1;if(o.guess)o.guess=o.guess.map((g,j)=>j===i?-1:g);if(!o.crops[i]&&v.crops)o.crops[i]=v.crops[i]}});
  o.open.forEach((x,i)=>{if(x!==null&&v.open[i]!==null&&v.open[i]!==x)o.open[i]=null});
  if(!v.numberDoubt&&!p.numberDoubt&&v.number!==p.number){o.number=0;o.numberDoubt=true}
  return o;
}
async function still(z,forced,alive){
  const t=stream&&stream.getVideoTracks()[0];if(!t||typeof ImageCapture==="undefined"||!needPhoto(z))return z;
  hint("Robię ostre zdjęcie…","Trzymaj nieruchomo.");
  let best=null;const t0=performance.now();
  for(let n=0;n<2&&alive()&&!best;n++){ // drugie zdjęcie tylko, gdy z pierwszego nie dało się nic odczytać
    try{await new Promise(q=>setTimeout(q,150));
      const ic=new ImageCapture(t);let po={};try{const c=await ic.getPhotoCapabilities(),W=c.imageWidth,H=c.imageHeight;if(c.fillLightMode&&c.fillLightMode.includes("off"))po.fillLightMode="off"; // flesz robi odblaski
        if(W&&W.max&&H&&H.max){po.imageWidth=Math.min(W.max,PHOTO_W);po.imageHeight=Math.min(H.max,Math.round(po.imageWidth*.75))}}catch(e){}
      const take=o=>Promise.race([ic.takePhoto(o),new Promise((_,no)=>setTimeout(()=>no(new Error("czas")),6000))]);
      let blob;try{blob=await take(po)}catch(e){if(!po.imageWidth||e.message==="czas")throw e;delete po.imageWidth;delete po.imageHeight;blob=await take(po)} // telefon nie przyjął rozmiaru
      const b=await createImageBitmap(blob,{imageOrientation:"from-image"});let r=null;
      for(const m of PHOTO_SIZES){const k=Math.min(1,m/Math.max(b.width,b.height)),x=await decodeSrc(b,Math.round(b.width*k),Math.round(b.height*k),forced);
        if(x.ok&&!x.two&&x.num===z.num&&x.uid===z.uid&&x.ver===z.ver&&same(x.key,z.key)&&(!r||doubts(x)<doubts(r)))r=x;if(k===1||r&&(!doubts(r)||m!==PHOTO_SIZES[0]))break} // trzeci rozmiar tylko, gdy dwa pierwsze nic nie dały
      STATS.photo={w:b.width,h:b.height,ms:performance.now()-t0};b.close();best=r;
    }catch(e){break}
  }
  return best?merge(z,best):z;
}
async function loop(my){
  const v=$("vid"),alive=()=>my===seq&&camOn&&cur.name==="camera";
  while(alive()){
    const t0=performance.now();
    if(!v.videoWidth||dlgDone){await new Promise(r=>setTimeout(r,150));continue}
    const long=[1280,1600,1280,1920][sizeI++%4],k=Math.min(1,long/Math.max(v.videoWidth,v.videoHeight)),w=Math.round(v.videoWidth*k),h=Math.round(v.videoHeight*k);
    let r;try{r=await decodeSrc(v,w,h,cur.a.f)}catch(e){r={ok:false}}
    if(!alive()){if(!stream&&!camOn&&wk&&!wres.size){wk.terminate();wk=null}return} // wyjście w trakcie czytania klatki: worker też się zamyka
    STATS.n++;STATS.ms.push(r.ms||0);STATS.rt.push(performance.now()-t0);if(STATS.ms.length>300){STATS.ms.shift();STATS.rt.shift()}
    overlay(r,w,h);
    if(r.ok){gone0=0;
      if(r.two){hist=[];hint("Widzę dwie kartki","Zostaw w kadrze tylko jedną.")}
      else if(sameCard(r))hint(r.number?`Ta kartka jest już zapisana (uczeń nr ${r.number})`:"Ta kartka jest już zapisana","Połóż następną.");
      else{let z=settle(r);if(z){hist=[];z=await still(z,cur.a.f,alive);if(!alive())return;return found(z)}hint("Widzę kartkę","Przytrzymaj chwilę nieruchomo.")}}
    else{hist=[];if(++gone0>=8)lastSig="";if(gone0>1){const h=WHYS[r.why]||WHYS.corners;hint(h[0],gone0>60?"Nadal nie wychodzi? Dotknij „Nie czyta?”.":h[1])}}
    await new Promise(q=>setTimeout(q,Math.max(20,(r.corners?70:140)-(performance.now()-t0))));
  }
}
function overlay(r,w,h){const o=$("ov");if(!o)return;o.setAttribute("viewBox",`0 0 ${w} ${h}`);const p=r.corners?r.corners.map(c=>c.map(x=>x.toFixed(0)).join(" ")).join("L"):"",s=Math.max(w,h)/150;o.innerHTML=p?`<path d="M${p}z" fill="none" stroke="#0b2e1a" stroke-width="${s*1.8}"/><path d="M${p}z" fill="none" stroke="${r.ok?"#4dff9a":"#ffd23f"}" stroke-width="${s}"/>`:""}
function signal(){if(D.set.sound)playTone(D.set.tone,D.set.vol);if(D.set.vib)buzz(D.set.vibp)}
let picking=false; // po powrocie z aparatu albo galerii podgląd nie może ruszyć w trakcie czytania zdjęcia
async function photo(cam){
  if(cam)stopCam();picking=true;
  const forced=cur.a.f;camOn=false;seq++;const f=await pick("image/*",cam);if(!f){picking=false;if(cur.name==="camera")startCam();return}
  hint("Odczytuję zdjęcie…","");let r=null;
  try{const b=await createImageBitmap(f,{imageOrientation:"from-image"});for(const m of[1800,2600,1300]){const k=Math.min(1,m/Math.max(b.width,b.height));r=await decodeSrc(b,Math.round(b.width*k),Math.round(b.height*k),forced);if(r.ok||k===1)break}b.close()}
  catch(e){picking=false;await info("Nie udało się otworzyć zdjęcia","Spróbuj zdjęcia w formacie JPG.");if(cur.name==="camera")startCam();return}
  picking=false;
  if(cur.name!=="camera")return;if(r&&r.ok&&r.two){await info("Na zdjęciu są dwie kartki","Zrób zdjęcie tylko jednej kartki. Arkusz A4 rozetnij na pół albo zasłoń drugą połowę. Nic nie zostało zapisane.");if(cur.name==="camera")startCam();return}
  if(r&&r.ok)return found(r);
  const why=r&&r.why==="dark"?"Zdjęcie jest za ciemne. Włącz światło albo lampę błyskową i spróbuj jeszcze raz.":r&&r.corners?"Widzę cztery rogi, ale ramka jest nieczytelna. Zrób ostrzejsze zdjęcie z bliska, bez odblasku.":"Na zdjęciu muszą być wszystkie cztery czarne rogi jednej kartki. Zrób je z góry, na innym tle niż białe.";
  const a=await dialog("Nie rozpoznałem kartki",`<p>${why}</p><p>Nic nie zostało zapisane.</p>`,[["Spróbuj jeszcze raz","cam",0,"p"],["Pokaż, co mogę zrobić","help",1]]);if(cur.name!=="camera")return;if(a)go("help",{scan:1});else startCam();
}
const cleanP=r=>({num:r.num,ver:r.ver,n:r.n,g:r.g,o:r.o,ex:r.ex,key:r.key,uid:r.uid,...(r.k===4&&{k:4}),...(r.m&&{m:1})});
function found(r){
  const s=D.ses[sid],p=cleanP(r);s.keys=s.keys||{};const kk=[p.num,p.uid,p.ver].join("-"),qk=D.quiz[p.num+"-"+p.uid],kn=s.keys[kk]||(qk&&payloadOf(qk,p.ver));
  if(kn&&!same(kn.key,p.key)&&!r.forced){info("Kod w ramce nie zgadza się z tym testem",`Kartka podaje inny klucz niż zapisany w tym urządzeniu (${quizName(qk||{num:p.num})}, wersja ${"AB"[p.ver]}). Nic nie zapisano. Zrób drugie zdjęcie albo wybierz test ręcznie: „Nie czyta?”, „Ramka zniszczona”.`).then(()=>{if(cur.name==="camera")startCam()});return}
  signal();if(!s.keys[kk]){s.keys[kk]=p;saveSes(s)}
  const v=verdict(r),c={p,number:r.numberDoubt?0:r.number,answers:r.answers.map((a,i)=>r.why[i]==="ok"?a:r.why[i]==="blank"?-1:r.guess&&r.guess[i]>=0?r.guess[i]:null),guess:r.guess||[],open:p.o?r.open.slice():[],marks:v.marks,blanks:v.blanks,many:v.review.includes("many"),why:r.why,owhy:r.owhy,crops:r.crops||{},nd:r.numberDoubt||!!r.forced,sig:sigOf(r),read:{answers:r.answers,why:r.why}};
  if(r.forced)c.number=r.number;
  const tw=!c.nd&&waiting(s).find(t=>t.number===c.number);
  if(tw){if(tw.sig===c.sig&&!differs(tw.read,r))c.drop=tw.id; // ta sama kartka zeskanowana jeszcze raz
    else{c.nd=true;c.clash=1}}
  pend=c;if(v.auto&&!c.clash)return commit(c);
  if(!c.clash&&canDefer(s,c,r)&&defer(s,c))return go("camera",{},true);
  go("review",{},true);
}
/* ---- odkładanie wątpliwych kartek na koniec ---- */
const waiting=s=>s.todo||[];
/* odłożyć można tylko kartkę, którą da się potem znaleźć (pewny numer) i ocenić bez papieru (punkty za otwarte są zaznaczone) */
function canDefer(s,c,r){const R=recs(s);return!c.hand&&!c.nd&&c.number>=1&&c.number<=39&&!s.res[c.number]&&(!R.length||R.some(x=>x.p.num===c.p.num&&x.p.uid===c.p.uid))&&!(c.p.o&&c.open.some((x,i)=>x==null&&r.owhy&&r.owhy[i]==="blank"))}
function defer(s,c){
  const crops={};for(const k in c.crops){pic(c.crops[k]);crops[k]={u:c.crops[k].u}}
  const old=s.todo,t={...c,crops,id:c.drop||uidS()};delete t.drop;s.todo=[...waiting(s).filter(x=>x.id!==t.id),t];
  if(!saveSes(s)){s.todo=old;return false}
  lastSig=c.sig;lastRead=c.read;pend=null;saved={sid:s.id,n:c.number,wait:t.id};return true;
}
function checkNext(s,rep,id){const t=waiting(s).find(x=>x.id===id)||waiting(s)[0];if(!t)return go("session",{id:s.id},true);sid=s.id;pend={...structuredClone(t),q:t.id};if(cur.name==="review")redo();else go("review",{},rep)}
function savedBar(s){
  if(!saved||saved.sid!==s.id)return"";
  if(saved.wait)return waiting(s).some(t=>t.id===saved.wait)?btn(`Nr ${saved.n}: odłożona do sprawdzenia<small>Skanuj dalej. Dotknij, żeby sprawdzić teraz.</small>`,"eye",()=>checkNext(s,true,saved.wait),"saved wait"):"";
  const r=s.res[saved.n];if(!r)return"";const e=score(r);
  return btn(`Wynik zapisany: nr ${saved.n}, ${pl(e.pts)}/${e.max}, ocena ${e.grade}<small>Skanuj następną. Dotknij, żeby poprawić lub cofnąć.</small>`,"ok",()=>go("result",{sid:s.id,n:saved.n,undo:saved.undo,scan:true}),"saved");
}
/* wspólne kontrolki karty */
const numCtl=(c,f)=>`<div class="numr">${btn("−","",()=>{c.number=Math.max(1,(c.number||1)-1);f()},"",'aria-label="Mniejszy numer"')}<input type="number" inputmode="numeric" min="1" max="39" value="${c.number||""}" aria-label="Numer z dziennika"${inp(v=>{c.number=Math.round(+v)||0;clearTimeout(deb);deb=setTimeout(f,500)})}>${btn("+","",()=>{c.number=Math.min(39,(c.number||0)+1);f()},"",'aria-label="Większy numer"')}</div>`;
const openCtl=(c,f,pc)=>c.p.o?Array.from({length:nOpen(c.p.o)},(_,i)=>i).map(i=>`<div class="it ${c.open[i]==null?"miss":""}"><b>Zadanie ${c.p.n+i+1}</b>${pc&&c.owhy&&!["ok",c.q?"":"blank"].includes(c.owhy[i])?pic(c.crops["o"+i]):""}${seg(PTS,c.open[i]==null?-1:c.open[i]*2,k=>{c.open[i]=k/2;f()},"",`Punkty za zadanie ${c.p.n+i+1}`)}</div>`).join(""):"";
/* przyciski A B C (D) i „brak”; przy wielokrotnym wyborze litery włącza się i wyłącza osobno */
function ansSeg(c,i,f,key){
  const k=c.p.k||3,a=c.answers[i],names=[...LET.slice(0,k),"brak"],lab=`Odpowiedź w zadaniu ${i+1}`;
  if(!c.p.m)return seg(names,a===null?-1:a<0?k:a,j=>{c.answers[i]=j===k?-1:j;f()},"",lab,key);
  return`<div class="seg" role="group" aria-label="${lab}">${names.map((t,j)=>{const on=j===k?a===-1:a>0&&!!(a>>j&1);return`<button type="button" class="btn ${on?"sel":""} ${j<k&&key>>j&1?"good":""}" aria-pressed="${on}"${act(()=>{const v=c.answers[i];c.answers[i]=j===k?-1:((v>0?v:0)^1<<j)||null;f()})}>${t}</button>`}).join("")}</div>`;
}
function ansCtl(c,idx,f){const Q=quizOf(c.p),V=Q&&versionView(Q,c.p.ver);return idx.map(i=>`<div class="it"><b>Zadanie ${i+1}</b>${V?`<span>${esc(V.closed[i].q.q)}</span>`:""}${ansSeg(c,i,f,c.p.key[i])}</div>`).join("")}
const osum=c=>c.open.reduce((a,x)=>a+(x||0),0);
const WT={multi:"Zaznaczono więcej niż jedno kółko.",count:"Zaznaczono inną liczbę kółek niż dwa.",faint:"Krzyżyk, blady albo wymazany ślad.",stray:"Kreska wychodzi poza kółko. Może być przekreślone.",lost:"Nie widać dobrze kółek w tym miejscu.",check:"Nie mam pewności, co tu zaznaczono. Sprawdź na wycinku."};
function pic(c){if(!c)return"";if(!c.u){const v=document.createElement("canvas");v.width=c.w;v.height=c.h;const x=v.getContext("2d"),d=x.createImageData(c.w,c.h);for(let i=0;i<c.d.length;i++){d.data[4*i]=d.data[4*i+1]=d.data[4*i+2]=c.d[i];d.data[4*i+3]=255}x.putImageData(d,0,0);c.u=v.toDataURL("image/png")}return`<img class="cr" src="${c.u}" alt="Wycinek kartki">`}
SC.review=()=>{const c=pend;if(!c)return gone();const n0=c.number>=1&&c.number<=39,left=(n0?0:1)+c.answers.filter(a=>a===null).length+(c.p.o?c.open.filter(x=>x==null).length:0),todo=c.nd||c.marks.length;
  const row=i=>`<div class="it ${c.answers[i]===null?"miss":""}"><b>Zadanie ${i+1}</b><span>${WT[c.why&&c.why[i]]||""}${c.guess&&c.guess[i]>=0?` <b>Propozycja: ${letters(c.guess[i],c.p.m)}.</b>`:""}</span>${pic(c.crops[i])}${ansSeg(c,i,redo)}</div>`;
  const s=D.ses[sid],drop=async()=>{if(c.q){if(!await dialog("Nie zapisywać tej kartki?","<p>Zniknie z kartek do sprawdzenia. Żeby ją ocenić, trzeba będzie zeskanować ją jeszcze raz.</p>",[["Nie, zostaw","back",0,"p"],["Tak, usuń","x",1,"del"]]))return;const old=s.todo;s.todo=waiting(s).filter(t=>t.id!==c.q);if(!saveSes(s)){s.todo=old;return}pend=null;return checkNext(s,true)}pend=null;go("camera",{},true)};
  return`${c.q?`<div class="bar"><h1>Sprawdzanie odłożonych<small>Zostało: ${waiting(s).length}</small></h1></div>`:""}<div class="okb ${todo?"":"flash"}"${todo?' style="background:#7a4d00"':""}>${I(todo?"eye":"ok")}<div>${c.hand?"Wpisz odpowiedzi z kartki":todo?"Karta odczytana, sprawdź wątpliwe miejsca":"Karta odczytana"}<small>${n0?`Uczeń nr ${c.number}`:"Numer ucznia do ustawienia"}, wersja ${"AB"[c.p.ver]}<br>${testName(c.p)}</small></div></div><div class="bd" style="gap:9px">
  ${c.many&&!c.hand?`<p class="warn"><b>Niejasnych albo pustych miejsc: ${c.marks.length+c.blanks.length} z ${c.p.n}.</b> Porównaj ekran z papierową kartką.</p>`:""}
  ${c.clash?`<p class="warn"><b>Z numerem ${c.number} czeka już inna kartka.</b> Sprawdź numer na obu.</p>`:""}
  ${c.nd?`<h2>Numer z dziennika</h2>${c.hand?"":"<small>Nie jest pewny. Wpisz go z kartki.</small>"}${pic(c.crops.num)}${numCtl(c,redo)}`:""}
  ${c.marks.length?`<h2>Sprawdź: ${zad(c.marks.length)}</h2>${c.p.m?"<small>Wielokrotny wybór: dobre są dwie. Zaznacz litery, które zamalował uczeń.</small>":""}<small>Gdzie zaznaczenie jest dość wyraźne, odpowiedź jest już zaproponowana. Popraw ją, jeśli się nie zgadza z wycinkiem.</small>${c.marks.map(row).join("")}`:""}
  ${c.blanks.length?`<h2>Bez odpowiedzi</h2><p>Puste zadania: <b>${c.blanks.map(i=>i+1).join(", ")}</b>. Dostaną 0 punktów. Zgadza się z kartką?</p><details class="box"${c.q||c.blanks.length<4?" open":""}><summary>Pokaż i popraw puste</summary>${c.blanks.map(row).join("")}</details>`:""}
  ${c.p.o?`<div><h2>Punkty za zadania otwarte</h2><small>${c.open.every(x=>x==null)?"Na kartce nie ma pewnie zamalowanych punktów. Ustaw je tutaj.":"Zaznaczone odczytano z kartki. Dotknij innej liczby, żeby poprawić."}</small></div>${openCtl(c,redo,1)}`:""}
  ${c.q?btn("Sprawdzę później","back",()=>{pend=null;go("session",{id:s.id},true)}):""}
  ${btn(c.hand?"Nie zapisuj":"Zła kartka, nie zapisuj","x",drop)}
  <div class="stick">${btn(left?`Zostało do ustawienia: ${left}`:c.p.o?`Zatwierdź: ${pl(osum(c))} z ${2*nOpen(c.p.o)} pkt`:c.blanks.length&&!todo?"Zgadza się, zapisz":"Zatwierdź","ok",()=>commit(c),"p",left?"disabled":"")}</div></div>`};
async function commit(c,from){ // from = {sid,number} przy poprawianiu
  const s=openList(from?from.sid:sid);if(!s)return;
  if(!(c.number>=1&&c.number<=39)){c.nd=true;if(cur.name==="review")redo();return info("Wpisz numer z dziennika","Numer od 1 do 39.")}
  const nr={number:c.number,p:c.p,answers:c.answers.slice(),open:c.p.o?c.open.slice():[],t:Date.now()},old=s.res[c.number],oth=recs(s).find(r=>r.p.num!==c.p.num||r.p.uid!==c.p.uid);
  if(!from&&!Object.keys(s.res).every(k=>k==c.number)&&oth&&!recs(s).some(r=>r.p.num===c.p.num&&r.p.uid===c.p.uid)){
    const a=testName(oth.p),b=testName(c.p);const r=await dialog("To kartka z innego testu",`<p>${a===b?`Na liście jest inna kartkówka o tej samej nazwie (${b}).`:`Lista „${esc(s.name)}” ma wyniki innej kartkówki (${a}), a ta kartka to ${b}.`}</p>`,[["Zapisz mimo to","ok",1],["Nie zapisuj","x",0,"p"]]);if(!r){if(cur.name==="camera"){pend=null;startCam()}return}}
  if(old&&!(from&&from.number===c.number)){const a=score(old),b=score(nr),r=await dialog(`Uczeń nr ${c.number} ma już wynik`,`<p>Zapisany: <b>${pl(a.pts)}/${a.max}</b>, ocena ${a.grade}.<br>Nowy: <b>${pl(b.pts)}/${b.max}</b>, ocena ${b.grade}.</p><p>Jeśli to kartka innego ucznia, wybierz „Zmień numer ucznia” i wpisz właściwy numer.</p>`,[["Zostaw stary wynik","back",0,"p"],["Zmień numer ucznia","ed",2],["Zastąp nowym","ok",1]]);
    if(r===2){if(from)return;c.nd=true;pend=c;return cur.name==="review"?redo():go("review",{},true)}if(!r){if(!from){lastSig=c.sig||"";lastRead=c.read||null;pend=null;if(c.q){const t=s.todo;s.todo=waiting(s).filter(x=>x.id!==c.q);if(!saveSes(s))s.todo=t;return checkNext(s,true)}go("camera",{},true)}return}}
  const snap=structuredClone(s.res),todo=s.todo,id=c.q||c.drop;if(from&&from.number!==c.number)delete s.res[from.number];s.res[c.number]=nr;if(id)s.todo=waiting(s).filter(t=>t.id!==id);
  if(!saveSes(s)){s.res=snap;s.todo=todo;await info("Wynik NIE został zapisany","Pamięć przeglądarki jest pełna albo zablokowana. Odłóż tę kartkę, zapisz kopię zapasową (Ustawienia), zwolnij miejsce w telefonie i zeskanuj kartkę jeszcze raz.");if(cur.name==="camera"){pend=null;startCam()}return}
  if(from)return go("result",{sid:s.id,n:c.number,undo:null,scan:cur.a.scan},true);
  lastSig=c.sig||"";lastRead=c.read||null;pend=null;saved={sid:s.id,n:c.number,undo:{old:old||null}};
  if(c.q)return waiting(s).length?checkNext(s,true):(go("session",{id:s.id},true),toast("Wszystkie kartki sprawdzone."));
  go("camera",{},true); // aparat od razu czeka na następną kartkę
}
SC.result=a=>{const s=openList(a.sid),r=s&&s.res[a.n];if(!r)return gone();const e=score(r),Q=quizOf(r.p),V=Q&&versionView(Q,r.p.ver);
  const det=V&&(e.wrong.length||r.p.o)?`<details class="box"><summary style="min-height:44px;font-weight:700">Szczegóły błędów</summary>${e.wrong.map(i=>{const c=V.closed[i-1],x=r.answers[i-1];return`<div><b>${i}.</b> ${esc(c.q.q)}<br>Uczeń: ${x<0?"brak odpowiedzi":esc(picked(x,r.p.m,c.opts))}. Poprawnie: <b>${esc(rightTxt(c.q))}</b>${c.q.hint?`<br><span class="mu">${esc(c.q.hint)}</span>`:""}</div>`}).join("")}${V.open.map((q,i)=>`<div><b>${r.p.n+i+1}.</b> (${pl(r.open[i]||0)} pkt) ${esc(q.q)}<br>Wzór: <b>${esc(q.answers.join(" / "))}</b></div>`).join("")}</details>`:"";
  return`${a.scan?`<div class="okb">${I("ok")}<div>Wynik zapisany<small>Lista: ${esc(s.name)}</small></div></div>`:bar(`Uczeń nr ${r.number}`)}<div class="bd">${a.scan?`<h2>Uczeń nr ${r.number}</h2>`:""}
  <div class="sc"><small>Punkty</small><div class="b">${pl(e.pts)}/${e.max}</div><div class="pr"><div><b>${pl(Math.round(e.pct*10)/10)}%</b><small>wynik</small></div><div><b>${e.grade}</b><small>ocena: ${GN[e.grade]}</small></div></div></div>
  <p>${testName(r.p)}, wersja ${"AB"[r.p.ver]}<br>Zadania zamknięte: <b>${e.c} z ${r.p.n}</b>${r.p.o?`<br>Zadania otwarte: <b>${pl(e.o)} z ${2*nOpen(r.p.o)}</b>`:""}</p><h2>Co odczytano</h2><div class="gr">${r.p.key.map((k,i)=>{const x=r.answers[i];return`<span class="${x===k?"":"no"}">${i+1}. ${letters(x,r.p.m)}${x===k?" ✓":` → ${letters(k,r.p.m)}`}</span>`}).join("")}</div><small>Zielone: dobrze. Czerwone: źle, po strzałce poprawna. Kreska: brak odpowiedzi.</small>${det}
  ${V?"":'<p class="mu">Ocena pochodzi z klucza w ramce kartki. Treści zadań nie ma na tym urządzeniu.</p>'}
  <div class="end"></div>${btn("Popraw numer, wersję lub punkty","ed",()=>{EC=null;go("edit",{sid:s.id,n:r.number,scan:a.scan})})}
  ${a.undo?btn("Cofnij zapis tego wyniku","undo",()=>{const x=s.res[a.n];if(a.undo.old)s.res[a.n]=a.undo.old;else delete s.res[a.n];saveSes(s);lastSig="";go("camera",{},true);toast("Zapis cofnięty.","Przywróć",()=>{s.res[x.number]=x;saveSes(s);redo()},6)}):a.scan?"":btn("Usuń ten wynik","bin",()=>delRes(s,r))}
  ${a.scan?btn("Zakończ i pokaż listę","list",()=>go("session",{id:s.id},true))+btn("Skanuj następną kartkę","cam",()=>{sid=s.id;go("camera",{},true)},"p"):""}</div>`};
async function delRes(s,r){const e=score(r);if(!await dialog(`Usunąć wynik ucznia nr ${r.number}?`,`<p>${pl(e.pts)}/${e.max} pkt, ocena ${e.grade}. Zniknie z listy „${esc(s.name)}”.</p><p>Po usunięciu przez 6 sekund będzie widoczny przycisk „Cofnij”.</p>`,[["Nie, zostaw wynik","back",0],["Tak, usuń wynik","bin",1,"del"]]))return;
  delete s.res[r.number];saveSes(s);back();toast(`Usunięto wynik ucznia nr ${r.number}.`,"Cofnij",()=>{const t=D.ses[s.id];if(t.res[r.number])return info("Ten numer ma już nowy wynik");t.res[r.number]=r;saveSes(t);redo()},6)}
let EC=null;
SC.edit=a=>{const s=openList(a.sid),r=s&&s.res[a.n];if(!r)return gone();if(!EC)EC={number:r.number,p:r.p,answers:r.answers.slice(),open:(r.open||[]).slice()};const c=EC,Q=quizOf(r.p);
  const setV=v=>{if(v===c.p.ver)return;const p=Q?payloadOf(Q,v):(s.keys||{})[[c.p.num,c.p.uid,v].join("-")]||(r.p.ver===v?r.p:null);if(!p)return info(`Nie znam klucza wersji ${"AB"[v]}`,"Zeskanuj jedną nieuszkodzoną kartkę tej wersji albo przenieś kopię zapasową z komputera.");c.p=p;redo()};
  return`${bar("Popraw wynik")}<div class="bd"><h2>Numer z dziennika</h2>${numCtl(c,redo)}<h2>Wersja</h2><small>${testName(c.p)}</small>${seg(["A","B"],c.p.ver,setV,"","Wersja")}
  ${btn("To inny test","doc",()=>{EM=r;go("manual",{ed:1,sid:s.id,n:r.number})})}
  ${c.p.o?`<h2>Zadania otwarte</h2>${openCtl(c,redo)}`:""}<h2>Zadania zamknięte</h2><small>Granatowe: odpowiedź ucznia. Zielona ramka: poprawna.</small>${ansCtl(c,c.answers.map((_,i)=>i),redo)}
  <div class="stick">${btn(`Zapisz: ${pl(score(c).pts)} z ${score(c).max} pkt`,"ok",()=>commit(c,{sid:s.id,number:r.number}),"p",c.p.o&&c.open.some(x=>x==null)?"disabled":"")}</div></div>`};
/* ręczny wybór testu i wersji, gdy ramka jest zniszczona */
let MN=null,EM=null;
SC.manual=a=>{const s=openList(a.sid||sid);if(!s)return gone();const T=new Map();quizzes().forEach(Q=>T.set(Q.num+"-"+Q.uid,{n:quizName(Q),t:`${quizWhen(Q)}. ${shortTopics(Q)}${Q.cls?", klasa "+Q.cls:""}`,p:[payloadOf(Q,0),payloadOf(Q,1)]}));
  for(const x of Object.values(D.ses))for(const p of Object.values(x.keys||{})){const k=p.num+"-"+p.uid;if(!T.has(k))T.set(k,{n:`Test nr ${p.num}`,t:"poznany z kartki",p:[]});const e=T.get(k);if(!e.p[p.ver])e.p[p.ver]=p}
  if(!MN||!T.has(MN.k)){const f=recs(s).map(r=>r.p.num+"-"+r.p.uid).pop();MN={k:T.has(f)?f:T.size?[...T.keys()][0]:"",ver:0}}const e=T.get(MN.k),p=e&&e.p[MN.ver];
  return`${bar("Wybór ręczny")}<div class="bd"><h2>Który to test?</h2>${T.size?[...T].slice(0,a.all?999:6).map(([k,t])=>opt("rd",MN.k===k,t.n,esc(t.t),"",()=>{MN.k=k;redo()})).join(""):'<p class="warn">To urządzenie nie zna jeszcze żadnego testu. Zeskanuj najpierw jedną nieuszkodzoną kartkę albo przenieś kopię zapasową z komputera (Ustawienia).</p>'}
  ${T.size>6&&!a.all?btn("Pokaż starsze testy","list",()=>{cur.a.all=1;redo()}):""}
  ${T.size?`<h2>Wersja</h2>${seg(["A","B"],MN.ver,i=>{MN.ver=i;redo()},"","Wersja")}${p?"":`<p class="warn">Klucz wersji ${"AB"[MN.ver]} tego testu nie jest znany na tym urządzeniu.</p>`}`:""}
  <div class="stick">${a.ed?btn("Zmień test tego wyniku","ok",()=>{const r=EM;EC={number:r.number,p,answers:Array.from({length:p.n},(_,i)=>r.answers[i]??-1),open:Array.from({length:nOpen(p.o)},(_,i)=>r.open[i]??null)};back()},"p",p?"":"disabled")
    :btn("Wpisz odpowiedzi ręcznie","ed",()=>{pend={p,number:0,answers:Array(p.n).fill(null),open:Array(nOpen(p.o)).fill(null),marks:p.key.map((_,i)=>i),blanks:[],many:false,crops:{},hand:true,nd:true,sig:""};go("review",{},true)},"",p?"":"disabled")+btn("Skanuj ten test i wersję","cam",()=>go("camera",{f:p},true),"p",p?"":"disabled")}</div></div>`};

/* ================= pomoc ================= */
SC.help=a=>{const d=(t,l,x="")=>`<details class="box"${x}><summary>${t}</summary><ul>${l.map(i=>`<li>${i}</li>`).join("")}</ul></details>`,n=sess().reduce((k,s)=>k+recs(s).length,0);
  return`${bar(a.scan?"Kartka się nie czyta":"Pomoc – coś nie działa")}<div class="bd">
  ${a.scan?`<div class="box"><div><b>Najczęściej pomaga:</b></div><div>1. Połóż kartkę płasko, na ciemniejszym blacie.</div><div>2. Włącz światło. Telefon trzymaj prosto nad kartką.</div><div>3. Pokaż całą jedną kartkę, z 4 czarnymi kwadratami.</div></div>${btn("Spróbuj jeszcze raz","cam",()=>back(),"p")}${btn("Ramka zniszczona: wybierz test i wersję","doc",()=>go("manual"))}<p>Zawsze możesz też wpisać odpowiedzi ręcznie: „Ramka zniszczona”, a potem „Wpisz odpowiedzi ręcznie”.</p>`:""}
  ${d("Aparat się nie włącza",["Gdy telefon zapyta o dostęp do aparatu, wybierz „Zezwól”.","Odmówiono wcześniej? W Chrome dotknij ikony obok adresu, potem „Uprawnienia” i włącz „Aparat”. W zainstalowanej aplikacji: przytrzymaj jej ikonę, „Informacje o aplikacji”, „Uprawnienia”.","Zamknij inne aplikacje, które używają aparatu.","Możesz skanować bez podglądu: przycisk „Z galerii”."])}
  ${d("Za ciemno albo obraz jest nieostry",["Zapal światło albo dotknij „Włącz latarkę”.","Odsuń się od lampy, jeśli kartka się błyszczy.","Przetrzyj obiektyw. Trzymaj telefon około 25–30 cm nad kartką.","Podgląd nie łapie ostrości? Dotknij „Aparat telefonu” i zrób zwykłe zdjęcie."])}
  ${d("Aplikacja nie widzi kartki",["Muszą być widoczne wszystkie 4 czarne kwadraty w rogach.","Pokazuj jedną kartkę naraz. Rozetnij arkusz A4 na pół.","Połóż kartkę na gładkim, jednobarwnym blacie. Obrus w kratkę i klawiatura przeszkadzają.","Na białym stole połóż pod spód coś ciemniejszego.","Drukuj w skali 100%, na białym papierze."])}
  ${d("Uczeń zamalował ramkę",["Kod jest powtórzony na czterech bokach. Zwykle wystarczy jeden czytelny bok.","Gdy zamalowane są wszystkie: „Nie czyta?”, potem „Ramka zniszczona” i wybierz test oraz wersję A lub B."])}
  ${d("Krzyżyki, dwa kółka, wymazane odpowiedzi",["Pomyłka na kartce: uczeń stawia duży X przez zamalowane kółko, tak żeby wystawał poza nie, i zamalowuje inne. Wyraźną poprawkę aplikacja przyjmie sama.","Wątpliwe miejsca aplikacja pokaże na wycinku, często z propozycją odpowiedzi. Zapisze dopiero po Twoim „Zatwierdź”.","Czysta kartka zapisuje się sama i można od razu skanować następną. Wątpliwa czeka na koniec: „Zakończ i sprawdź”. Od razu pokaże się tylko wtedy, gdy trzeba zajrzeć do kartki, np. po numer z dziennika.","Puste zadania wymieni i poprosi o potwierdzenie.","Wielokrotny wybór: dobre są dwie odpowiedzi. Gdy uczeń zamaluje jedno albo trzy kółka, aplikacja zapyta, a punkt jest tylko za obie dobre.","Każdą odpowiedź, punkty, numer ucznia i wersję można później zmienić: Wyniki, lista, uczeń, „Popraw”."])}
  ${d("Zły numer ucznia albo pomyłka",["Otwórz Wyniki, listę i ucznia. Wybierz „Popraw numer, wersję lub punkty”.","Po usunięciu przez 6 sekund działa przycisk „Cofnij”."])}
  ${d("Hasło do bazy",["Hasło wpisuje się raz na każdym urządzeniu. Zaznacz „Pokaż hasło”, żeby zobaczyć litery.","Wielkość liter nie ma znaczenia. Słowa oddziel spacją albo myślnikiem.","Aplikacja znów pyta o hasło? Pewnie wyczyszczono dane przeglądarki. Wpisz hasło, potem wczytaj kopię zapasową."])}
  ${d("Moje pliki",["Każdy wczytany plik z zadaniami jest na początku listy działów, pod „Moje pliki”.","Okładkę dodaje się przy imporcie albo później: „Baza zadań”, „Zmień”."])}
  ${d("Usunięta lista, kosz i plik Excel",["„Usuń listę” przenosi ją do kosza. Wyniki, „Kosz”, „Przywróć”.","Wyniki, „Wszystkie listy do Excela” zapisuje jeden plik: spis list, po jednym arkuszu na listę i arkusz „Usunięte listy”.","Lista usunięta także z kosza nie wraca do aplikacji, ale jej wyniki zostają w tym arkuszu."])}
  ${d("Powtórzyć dawną kartkówkę",["Na ekranie głównym dotknij „Wcześniejsze kartkówki”.","Szukaj po tym, co pamiętasz: dział, miesiąc, data albo klasa. Dotknij kartkówki i wydrukuj ją jeszcze raz.","Trafiają tam kartkówki wydrukowane albo zapisane jako PDF na tym urządzeniu. Z innego urządzenia przenosi je kopia zapasowa."])}
  ${d("Kopia zapasowa i drugi telefon lub komputer",["Ustawienia, „Zapisz kopię do pliku”. Wyślij plik do siebie, na przykład mailem.","Na drugim urządzeniu: Ustawienia, „Wczytaj kopię z pliku”. Nic nie zginie, dane się połączą.","Zamiast plików można połączyć urządzenia: ekran główny, „Komputer i telefon”.","Zrób kopię po każdym większym sprawdzaniu. Wyczyszczenie danych Chrome usuwa wyniki."])}
  ${d("Nie słychać dźwięku albo nie ma wibracji",["Sprawdź głośność multimediów w telefonie, nie tylko dzwonka.","W Ustawieniach aplikacji włącz dźwięk i wibrację i dotknij nazwy, żeby wypróbować."])}
  <h2>Stan aplikacji</h2><div class="box"><div>Aparat: <b id="hc">sprawdzam…</b></div><div>Zapisane: <b>${kart(n)}</b>, listy: <b>${sess().length}</b></div><div>Baza zadań: <b>${locked?"zamknięta, trzeba wpisać hasło":"otwarta"}</b></div><div>Bez internetu: <b>${!PWA?"tak, to plik z dysku":navigator.serviceWorker&&navigator.serviceWorker.controller?"tak":"jeszcze nie, odśwież raz z internetem"}</b></div>${STATS.photo?`<div>Ostatnie zdjęcie przy skanowaniu: <b>${STATS.photo.w}×${STATS.photo.h}</b>, ${pl(Math.round(STATS.photo.ms/100)/10)} s</div>`:""}<div>Wersja: ${BUILD}</div></div></div>`};
SC.help.after=async()=>{let t="niedostępny w tej przeglądarce";try{if(navigator.mediaDevices){const p=await navigator.permissions.query({name:"camera"}),v=(await navigator.mediaDevices.enumerateDevices()).some(d=>d.kind==="videoinput");t=!v?"nie znaleziono aparatu":p.state==="granted"?"działa, dostęp włączony":p.state==="denied"?"zablokowany, włącz w uprawnieniach":"telefon zapyta o zgodę przy skanowaniu"}}catch(e){t="nie wiadomo, spróbuj skanować"}if($("hc"))$("hc").textContent=t};

/* ================= wyniki ================= */
SC.results=()=>{const L=sess(),T=trashed();return`${bar("Wyniki")}<div class="bd">${L.length?L.map(s=>btn(`${esc(s.name)}<small>${today(s.t)}, ${kart(recs(s).length)}${waiting(s).length?`, do sprawdzenia: ${waiting(s).length}`:""}</small>`,"list",()=>go("session",{id:s.id}),"",'style="justify-content:flex-start;text-align:left"')).join(""):`<p>${byDate().length?"Nie ma teraz żadnej listy. Nowa powstanie przy skanowaniu.":"Nie ma jeszcze żadnej listy. Powstanie przy pierwszym skanowaniu."}</p>`}
  <div class="end"></div>${byDate().length?btn("Wszystkie listy do Excela","dl",allXlsx):""}${T.length?btn(`Kosz (${T.length})`,"bin",()=>go("trash")):""}<div class="stick">${btn("Skanuj","cam",()=>go("scan"),"p")}</div></div>`};
/* lista nie ginie: „usuń” przenosi ją do kosza, a plik Excel zawsze zawiera wszystkie */
function setState(s,del,gone){const old={del:s.del,gone:s.gone};Object.assign(s,{del,gone});if(saveSes(s))return true;Object.assign(s,old);return false}
SC.trash=()=>{const T=trashed();return`${bar("Kosz")}<div class="bd"><p>Tu trafiają usunięte listy. Możesz je przywrócić w każdej chwili. W pliku Excel nadal są, w arkuszu „Usunięte listy”.</p>${T.map(s=>`<div class="box it"><b>${esc(s.name)}</b><small>${kart(recs(s).length)}, w koszu od ${today(s.del)}</small>
  ${btn("Przywróć","undo",()=>{if(setState(s)){redo();toast("Lista przywrócona.")}},"p",`aria-label="Przywróć listę ${esc(s.name)}"`)}${btn("Usuń z kosza","x",async()=>{if(!await dialog(`Usunąć „${esc(s.name)}” z kosza?`,"<p>Nie będzie można jej przywrócić w aplikacji. Jej wyniki zostaną tylko w pliku Excel, w arkuszu „Usunięte listy”.</p>",[["Nie, zostaw w koszu","back",0,"p"],["Tak, usuń z kosza","x",1,"del"]]))return;if(setState(s,s.del,Date.now()))redo()},"",`aria-label="Usuń z kosza listę ${esc(s.name)}"`)}</div>`).join("")||"<p><b>Kosz jest pusty.</b></p>"}</div>`};
const RH=["Nr","Test","Wersja","Zamknięte","Otwarte","Punkty","Maks.","Procent","Ocena","Błędne odpowiedzi"],RW=[6,18,8,11,9,8,7,9,7,28];
const resRow=([r,e])=>[r.number,testCell(r.p),"AB"[r.p.ver],e.c,e.o,e.pts,e.max,Math.round(e.pct*10)/10,e.grade,e.wrong.join(" ")];
/* nazwa arkusza w Excelu: do 31 znaków, bez []:*?/\, niepowtarzalna */
function sheetName(n,used){const base=n.replace(/[\[\]:*?\/\\\u0000-\u001f]/g," ").trim()||"Lista";
  for(let k=1;;k++){const end=k>1?` (${k})`:"",c=[...base];while(c.join("").length>31-end.length)c.pop();const t=(c.join("").replace(/^'+|'+$/g,"").trim()||"Lista")+end;
    if(!used.has(t.toLowerCase())){used.add(t.toLowerCase());return t}}}
function resultSheets(){
  const all=byDate().reverse(),on=all.filter(s=>!s.del),off=all.filter(s=>s.del),used=new Set(["spis list","usunięte listy","history"]),names=on.map(s=>sheetName(s.name,used)),rows=s=>recs(s).map(r=>resRow([r,score(r)]));
  const index=[["Lista","Utworzona","Prace","Średni wynik %","Średnia ocen","Gdzie są wyniki"],...all.map(s=>{const S=stats(s),n=S.R.length;return[s.name,today(s.t),n,n?Math.round(S.pct*10)/10:"",n?Math.round(S.gr*10)/10:"",s.del?"arkusz „Usunięte listy”":`arkusz „${names[on.indexOf(s)]}”`]})];
  const out=[["Spis list",index,[34,20,8,16,14,40]],...on.map((s,i)=>[names[i],[RH,...rows(s)],RW])];
  if(off.length)out.push(["Usunięte listy",[["Lista","Utworzona","Usunięta",...RH],...off.flatMap(s=>{const h=[s.name,today(s.t),today(s.del)],R=rows(s);return R.length?R.map(r=>[...h,...r]):[h]})],[34,20,20,...RW]]);
  return out;
}
function allXlsx(){const d=new Date(),z=n=>String(n).padStart(2,"0");return save(`wyniki-wszystkie-listy-${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}.xlsx`,makeBook(resultSheets()))}
function stats(s){const R=recs(s).map(r=>[r,score(r)]),n=R.length||1,miss=new Map();R.forEach(([r,e])=>{const Q=quizOf(r.p);if(Q){const V=versionView(Q,r.p.ver);e.wrong.forEach(i=>{const q=V.closed[i-1].q,m=miss.get(q.id)||{q,n:0};m.n++;miss.set(q.id,m)})}});
  return{R,pct:R.reduce((a,x)=>a+x[1].pct,0)/n,gr:R.reduce((a,x)=>a+x[1].grade,0)/n,hard:[...miss.values()].sort((a,b)=>b.n-a.n).slice(0,5)}}
const p1=x=>pl(Math.round(x*10)/10);
SC.session=a=>{const s=openList(a.id);if(!s)return gone();const S=stats(s),fn=s.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l").replace(/Ł/g,"L").replace(/[^\w-]+/g,"-").replace(/^-|-$/g,"")||"lista";
  const del=async()=>{if(!await dialog(`Przenieść listę „${esc(s.name)}” do kosza?`,`<p>${kart(S.R.length)}. Listę przywrócisz z kosza w każdej chwili (ekran „Wyniki”). W pliku Excel nadal będzie.</p>`,[["Nie, zostaw listę","back",0],["Tak, do kosza","bin",1,"del"]])||!setState(s,Date.now()))return;back();toast("Lista jest w koszu.","Cofnij",()=>{setState(s);redo()},6)};
  const csv=()=>save(`wyniki-${fn}.csv`,new Blob(["\ufeff"+[["Nr","Test","Wersja","Zamknięte","Otwarte","Punkty","Maks.","Procent","Ocena","Błędne odpowiedzi"],...S.R.map(([r,e])=>[r.number,testCell(r.p),"AB"[r.p.ver],e.c,pl(e.o),pl(e.pts),e.max,p1(e.pct),e.grade,e.wrong.join(" ")])].map(r=>r.join(";")).join("\r\n")+"\r\n"],{type:"text/csv;charset=utf-8"}));
  const pdf=()=>save(`wyniki-${fn}.pdf`,toPDF(tablePens([...s.name].map(c=>badChar(c)?" ":c).join(""),`${today(s.t)}. Prace: ${S.R.length}. Średni wynik: ${p1(S.pct)}%. Średnia ocen: ${p1(S.gr)}.`,[{t:"Nr",x:16,b:1},{t:"Test",x:38},{t:"Wersja",x:78},{t:"Punkty",x:102},{t:"Procent",x:134},{t:"Ocena",x:165,b:1}],S.R.map(([r,e])=>[r.number,String(testCell(r.p)),"AB"[r.p.ver],`${pl(e.pts)}/${e.max}`,p1(e.pct)+"%",e.grade]),S.hard.length?["Najtrudniejsze zadania (liczba błędów):",...S.hard.map(h=>`${h.n}×  ${h.q.q}  (${h.q.correct})`)]:[]),s.name));
  return`${bar(esc(s.name),null,"Listy")}<div class="bd" style="gap:10px">${syClash(s)}${waiting(s).length?`<p class="warn"><b>Do sprawdzenia: ${waiting(s).length}.</b> Tych kartek nie ma jeszcze w wynikach ani w plikach.</p>${btn("Sprawdź odłożone kartki","eye",()=>checkNext(s),"p")}`:""}${S.R.length?`<p>Prace: <b>${S.R.length}</b>. Średni wynik: <b>${p1(S.pct)}%</b>. Średnia ocen: <b>${p1(S.gr)}</b>.</p><small>Dotknij wiersza, żeby zobaczyć, poprawić albo usunąć wynik.</small>
  <table><thead><tr><th>Nr</th><th>Punkty</th><th>Procent</th><th>Ocena</th></tr></thead><tbody>${S.R.map(([r,e])=>`<tr${act(()=>go("result",{sid:s.id,n:r.number}))}><td><button class="lk" aria-label="Uczeń nr ${r.number}">${r.number}</button></td><td>${pl(e.pts)}/${e.max}</td><td>${p1(e.pct)}%</td><td>${e.grade}</td></tr>`).join("")}</tbody></table>
  ${S.hard.length?`<details class="box"><summary style="min-height:44px;font-weight:700">Najtrudniejsze zadania</summary>${S.hard.map(h=>`<div><b>${h.n}×</b> ${esc(h.q.q)} → <b>${esc(rightTxt(h.q))}</b></div>`).join("")}</details>`:""}`:"<p>Lista jest jeszcze pusta.</p>"}
  <div class="end"></div><div class="two">${S.R.length?btn("Zapisz do Excela (CSV)","dl",csv)+btn("Zapisz PDF","dl",pdf):""}</div><div class="two">${btn("Zmień nazwę","ed",async()=>{const n=await askText("Nazwa listy",s.name);if(n){s.name=n;saveSes(s);redo()}})}${btn("Usuń listę","bin",del)}</div>
  <div class="stick">${btn("Skanuj dalej","cam",()=>{sid=s.id;D.set.lastSes=sid;saveSet();lastSig="";saved=null;audio();go("camera")},"p")}</div></div>`};

/* ================= ustawienia ================= */
SC.settings=()=>{const S=D.set,G=S.grades,ch=(i,d)=>{const lo=i?G[i-1]+1:1,hi=i<4?G[i+1]-1:100;G[i]=Math.max(lo,Math.min(hi,G[i]+d));saveSet();redo()},tg=(k)=>()=>{S[k]=!S[k];saveSet();redo()},tk=Object.keys(TONES),vk=Object.keys(VIBS);
  return`${bar("Ustawienia")}<div class="bd" style="gap:10px"><div><h2>Progi ocen</h2><small>Od ilu procent jest dana ocena. Zmiana działa też na zapisane listy.</small></div><div class="box" style="padding:2px 12px">${[6,5,4,3,2].map(g=>`<div class="g"><div><b>${g}</b><br>${GN[g]}</div>${btn("−","",()=>ch(g-2,-1),"",`aria-label="Obniż próg oceny ${g}"`)}<div class="v">${G[g-2]}%</div>${btn("+","",()=>ch(g-2,1),"",`aria-label="Podnieś próg oceny ${g}"`)}</div>`).join("")}<div class="g" style="border:0;padding:8px 0"><div><b>1</b> niedostateczny: poniżej ${G[0]}%</div></div></div>
  ${btn("Przywróć progi szkolne","undo",()=>{const o=G.slice();S.grades=DEF.grades.slice();saveSet();redo();toast("Przywrócono 40, 55, 70, 85, 100.","Cofnij",()=>{S.grades=o;saveSet();redo()},5)})}
  <h2 style="margin-top:10px">Dźwięk po odczytaniu kartki</h2>${opt("ck",S.sound,S.sound?"Dźwięk włączony":"Dźwięk wyłączony","","",tg("sound"))}
  ${S.sound?`<div class="subs" role="radiogroup" aria-label="Dźwięk" style="margin-left:0">${tk.map(k=>opt("rd",S.tone===k,TONES[k],"",I("play"),()=>{S.tone=k;saveSet();redo();playTone(k,S.vol)})).join("")}</div><small>Dotknij nazwy, żeby posłuchać.</small>
  <label class="f"><span>Głośność: <span id="vt">${S.vol}</span>%</span><input type="range" min="10" max="100" step="10" value="${S.vol}"${inp((v)=>{S.vol=+v;$("vt").textContent=v;saveSet();clearTimeout(deb);deb=setTimeout(()=>playTone(S.tone,S.vol),200)})}></label>`:""}
  <h2 style="margin-top:10px">Wibracja</h2>${opt("ck",S.vib,S.vib?"Wibracja włączona":"Wibracja wyłączona","","",tg("vib"))}
  ${S.vib?vk.map(k=>opt("rd",S.vibp===k,VIBS[k][0],"",I("play"),()=>{S.vibp=k;saveSet();redo();if(!buzz(k))toast("To urządzenie nie obsługuje wibracji.")})).join(""):""}
  <h2 style="margin-top:10px">Losowanie zadań</h2><label class="f">Ziarno losowania<input type="text" id="seed" maxlength="40" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(S.seed)}"${inp(v=>{S.seed=v;saveSet()})}></label><small>Wpisało się samo przy pierwszym uruchomieniu; możesz je zmienić na dowolne słowo lub liczbę. Ziarno ustala, w jakiej kolejności zadania trafiają do kartkówek. Puste pole: za każdym razem losowo. Na drugim urządzeniu to samo ziarno powtórzy kartkówki tylko przy takiej samej ich historii; gotową kartkówkę przenieś kopią zapasową. Wydrukowane kartki i zapisane kartkówki się nie zmieniają.</small>
  <h2 style="margin-top:10px">Kopia zapasowa</h2><p>Jeden plik ze wszystkim: własne zadania, zestawy, kartkówki, wyniki i ustawienia. Służy też do przeniesienia danych między komputerem a telefonem.</p>${btn("Zapisz kopię do pliku","dl",exportAll)}${btn("Wczytaj kopię z pliku","up",importAll)}
  <p class="mu">Wersja aplikacji: ${BUILD}${PWA?navigator.serviceWorker&&navigator.serviceWorker.controller?", działa bez internetu":"":", plik do otwierania z dysku"}</p>
  <div class="stick">${btn("Gotowe","ok",back,"p")}</div></div>`};
function exportAll(){const d=new Date(),z=n=>String(n).padStart(2,"0");return save(`kartkowka2-kopia-${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}.json`,new Blob([JSON.stringify({app:"atlas",v:1,t:Date.now(),data:D},(k,v)=>k==="todo"?undefined:v)],{type:"application/json"}))}
/* scalanie: niczego nie kasuje, przy konflikcie wygrywa nowszy wpis */
const okCover=c=>c===undefined||c===""||typeof c==="string"&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(c);
function validBackup(o){
  const ob=x=>x&&typeof x==="object"&&!Array.isArray(x),d=o&&o.data;if(!o||o.app!=="atlas"||o.v!==1||!ob(d)||!["own","hid","sets","quiz","ses","set"].every(k=>ob(d[k])))return false;
  const str=x=>typeof x==="string",sa=x=>Array.isArray(x)&&x.every(str),q=x=>ob(x)&&str(x.id)&&str(x.q)&&str(x.topic)&&["B1","B2"].includes(x.level)&&(x.open?sa(x.answers)&&OTYPES.includes(x.type):str(x.correct)&&sa(x.wrong)&&(x.also===undefined||sa(x.also)&&x.also.length===1)&&x.wrong.length>=(x.also?1:2)&&x.wrong.length<=3);
  const pay=p=>{try{return same(decode(encode(p)).key,p.key)}catch(e){return false}},rec=r=>ob(r)&&r.number>=1&&r.number<=39&&pay(r.p)&&Array.isArray(r.answers)&&r.answers.length===r.p.n&&r.answers.every(Number.isInteger)&&Array.isArray(r.open)&&r.open.every(x=>x===null||[0,.5,1,1.5,2].includes(x));
  const safe=k=>/^[\w-]{1,60}$/.test(k),each=(m,f)=>Object.entries(m).every(([k,v])=>safe(k)&&f(v,k));
  const head=h=>ob(h)&&str(h.h)&&str(h.e),Q=x=>{try{return ob(x)&&Number.isInteger(x.num)&&str(x.title)&&["B1","B2","mix"].includes(x.level)&&Array.isArray(x.heads)&&x.heads.every(head)&&x.closed.every(q)&&x.open.every(q)&&(x.d===undefined||/^\d{4}-\d\d-\d\d$/.test(x.d)&&Number.isInteger(x.dn))&&(x.cls===undefined||str(x.cls))&&pay(payloadOf(x,0))&&pay(payloadOf(x,1))}catch(e){return false}};
  return each(d.own,(v,k)=>q(v)&&v.id===k)&&each(d.hid,ob)&&each(d.sets,(v,k)=>v.id===k&&str(v.name)&&sa(v.ids))&&each(d.quiz,(v,k)=>Q(v)&&v.id===k)&&each(d.ses,(v,k)=>v.id===k&&str(v.name)&&Number.isFinite(v.t)&&["del","gone"].every(f=>v[f]===undefined||Number.isFinite(v[f]))&&ob(v.res)&&each(v.res,(r,n)=>rec(r)&&r.number===+n)&&(!v.keys||each(v.keys,pay)))&&(d.files===undefined||ob(d.files)&&each(d.files,v=>ob(v)&&str(v.name)&&sa(v.ids||[])&&okCover(v.cover)));
}
async function importAll(){
  const f=await pick(".json,application/json");if(!f)return;let o;try{o=JSON.parse(await f.text())}catch(e){}if(!validBackup(o))return info("To nie jest poprawna kopia zapasowa","Wybierz plik „kartkowka2-kopia-….json” zapisany w tej aplikacji. Niczego nie zmieniono.");
  const d=o.data,n=x=>Object.keys(x).length;let us=false;
  const r=await dialog("Wczytać kopię?",`<p>Kopia z ${today(o.t)}: zadania własne ${n(d.own)}, zestawy ${n(d.sets)}, kartkówki ${n(d.quiz)}, listy wyników ${n(d.ses)}.</p><p>Dane z pliku zostaną dodane do tych na urządzeniu. Nic nie zniknie, a przy tym samym wpisie zostanie nowszy.</p>`,[["Wczytaj","ok",1,"p"],["Wczytaj razem z ustawieniami","set",2],["Anuluj","x",0]]);if(!r)return;us=r===2;
  const newer=(A,B)=>{for(const k in B)if(!A[k]||(B[k].t||0)>(A[k].t||0))A[k]=B[k]};newer(D.own,d.own);newer(D.hid,d.hid);newer(D.sets,d.sets);newer(D.files,d.files||{});let ok=true;
  for(const k in d.quiz){let q=d.quiz[k];if(D.quiz[k]){if(same(D.quiz[k].v,q.v)&&same(D.quiz[k].closed,q.closed))continue;q={...q,id:k+"-"+uidS()}}D.quiz[q.id]=q;ok=saveQuiz(q)&&ok}
  for(const k in d.ses){delete d.ses[k].todo;const a=D.ses[k];if(!a)D.ses[k]=d.ses[k];else{const b=d.ses[k],st=x=>x.gone?2:x.del?1:0;if(st(b)<st(a)){a.del=b.del;a.gone=b.gone} // kopia może listę przywrócić, nigdy nie usuwa
    newer(a.res,b.res);a.keys={...d.ses[k].keys,...a.keys}}ok=saveSes(D.ses[k])&&ok}
  if(us){const s=d.set,g=s.grades;if(Array.isArray(g)&&g.length===5&&g.every((x,i)=>Number.isInteger(x)&&x>0&&x<=100&&(!i||x>g[i-1])))D.set.grades=g;if([0,1,2].includes(s.text))D.set.text=s.text;if(TONES[s.tone])D.set.tone=s.tone;if(VIBS[s.vibp])D.set.vibp=s.vibp;D.set.sound=!!s.sound;if(typeof s.seed==="string")D.set.seed=s.seed.slice(0,40);D.set.vib=!!s.vib;if(s.vol>=10&&s.vol<=100)D.set.vol=+s.vol;applyText()}
  ok=put("own",D.own)&&put("hid",D.hid)&&put("sets",D.sets)&&put("files",D.files)&&saveSet()&&ok;QC=null;redo();if(ok)toast("Kopia wczytana.");
}

/* ================= start ================= */
loadAll();applyText();autoSeed();
try{const s=history.state;if(s&&SC[s.name]&&!["camera","review","edit","qedit","setedit","import","fileedit","manual"].includes(s.name))cur={name:s.name,a:s.a||{}};else history.replaceState({name:"home",a:{},d:0},"")}catch(e){}
SC.sync=syScreen;SC.fileedit=fileEdit;syStart();
openBank().then(loadBooks).then(()=>{syncBooks();render(true);syAskLink();(window.requestIdleCallback||(f=>setTimeout(f,300)))(()=>{if(!locked)allQ()})});
if(navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(p=>{if(!p)navigator.storage.persist()}).catch(()=>{});
if(PWA&&"serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").then(r=>{
  const ask=w=>{if(navigator.serviceWorker.controller)toast("Jest nowa wersja aplikacji.","Włącz",()=>{navigator.serviceWorker.addEventListener("controllerchange",()=>location.reload(),{once:true});w.postMessage("update")},8)};
  if(r.waiting)ask(r.waiting);r.addEventListener("updatefound",()=>{const w=r.installing;w.addEventListener("statechange",()=>{if(w.state==="installed")ask(w)})});
}).catch(()=>{}));
