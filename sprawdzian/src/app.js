/* Sprawdzian: testy z własnym kluczem, karta odpowiedzi, sprawdzanie ze zdjęcia, wyniki. Wszystko zostaje w telefonie. */
"use strict";
const $=id=>document.getElementById(id),KEY="sprawdzian1";
let D={tests:{},grades:[40,55,70,85,100],cls:""},cur={s:"home",a:{}},acts=[];
try{const v=localStorage.getItem(KEY);if(v)D={...D,...JSON.parse(v)}}catch(e){setTimeout(()=>say("Nie udało się odczytać zapisanych danych."),0)}
function store(){try{localStorage.setItem(KEY,JSON.stringify(D));return true}catch(e){say("UWAGA: zmiana NIE została zapisana (pamięć przeglądarki pełna lub zablokowana).");return false}}
const act=f=>` data-a="${acts.push(f)-1}"`;
const btn=(t,f,c="",x="")=>`<button type="button" class="btn ${c}"${act(f)} ${x}>${t}</button>`;
const seg=(a,on,f,lab,mark=-1)=>`<div class="seg" role="group" aria-label="${lab}">${a.map((t,i)=>btn(t,()=>f(i),(i===on?"sel":"")+(i===mark?" good":""),`aria-pressed="${i===on}"`)).join("")}</div>`;
const field=(label,value,f,x="")=>`<label class="f"><span>${label}</span><input value="${esc(value)}" data-i="${acts.push(f)-1}" ${x}></label>`;
document.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(b&&!b.disabled)acts[b.dataset.a](e)});
document.addEventListener("input",e=>{const i=e.target.dataset.i;if(i!==undefined)acts[i](e.target.value)});
const bar=(t,back)=>`<div class="bar">${btn("‹ Wróć",back)}<h1>${t}</h1></div>`;
function go(s,a={}){cur={s,a};history.pushState(cur,"");draw();scrollTo(0,0)}
function draw(){const y=scrollY;acts=[];$("app").innerHTML=SC[cur.s](cur.a);scrollTo(0,y)}
addEventListener("popstate",e=>{cur=e.state||{s:"home",a:{}};if(cur.s==="review"&&!scan)cur={s:"home",a:{}};if(cur.a.id&&!D.tests[cur.a.id])cur={s:"home",a:{}};draw()});
function ask(text,yes,f){$("dlgs").innerHTML="";const d=document.createElement("div");d.className="dim";d.innerHTML=`<div class="dlg" role="dialog" aria-modal="true"><h2>${text}</h2><button class="btn p">${yes}</button>${f?'<button class="btn">Anuluj</button>':""}</div>`;$("dlgs").appendChild(d);const[y,n]=d.querySelectorAll("button");y.onclick=()=>{d.remove();if(f)f()};if(n)n.onclick=()=>d.remove()}
const say=t=>ask(t,"Rozumiem");

/* ---- punkty ---- */
const maxOf=T=>T.tasks.reduce((a,q)=>a+q.pts,0);
const gradeOf=p=>1+D.grades.filter(t=>p+1e-9>=t).length;
function score(T,r){const per=T.tasks.map((q,i)=>q.t==="z"?(r.ans[i]>=0&&r.ans[i]===q.key[r.group]?q.pts:0):r.open[i]||0),pts=per.reduce((a,x)=>a+x,0),pct=maxOf(T)?pts/maxOf(T)*100:0;return{per,pts,pct,grade:gradeOf(pct)}}
const sheetOf=(T,group)=>({id:T.id,group,groups:T.groups,tasks:T.tasks});
const title=T=>T.name.trim()||"Test";
const counts=T=>[T.tasks.filter(q=>q.t==="z").length,T.tasks.filter(q=>q.t==="o").length];
/* co w teście nie pozwala jeszcze drukować albo sprawdzać */
function problems(T){
  const[z,o]=counts(T),p=[];
  if(z>MAXZ)p.push(`Za dużo zadań zamkniętych: ${z} (najwięcej ${MAXZ}).`);
  if(o>MAXO)p.push(`Za dużo zadań otwartych: ${o} (najwięcej ${MAXO}).`);
  for(let g=0;g<T.groups;g++){const m=T.tasks.flatMap((q,i)=>q.t==="z"&&q.key[g]<0?[i+1]:[]);if(m.length)p.push(`Zaznacz poprawne odpowiedzi${T.groups>1?` w grupie ${LETTERS[g]}`:""}: zad. ${m.join(", ")}.`)}
  return p;
}
const results=T=>Object.values(T.res||{}).sort((a,b)=>a.cls.localeCompare(b.cls,"pl")||a.no-b.no);

const SC={};
SC.home=()=>{const L=Object.values(D.tests).sort((a,b)=>b.t-a.t);
  return`<div class="bar"><h1>Sprawdzian</h1>${btn("Ustawienia",()=>go("settings"))}</div><div class="bd">
  ${btn("+ Nowy test",()=>go("new",{name:"",n:""}),"p")}
  ${L.length?"<h2>Twoje testy</h2>":"<p>Nie masz jeszcze żadnego testu. Zacznij od „Nowy test”.</p>"}
  ${L.map(T=>btn(`<b>${esc(title(T))}</b><small>${T.tasks.length} zad., ${nf(maxOf(T))} pkt${results(T).length?`, sprawdzone: ${results(T).length}`:""}</small>`,()=>go("test",{id:T.id}),"row")).join("")}</div>`};
SC.new=a=>`${bar("Nowy test",()=>history.back())}<div class="bd">
  ${field("Nazwa testu",a.name,v=>a.name=v,'maxlength="60" placeholder="np. Ułamki, klasa 6"')}
  ${field("Liczba zadań",a.n,v=>a.n=v,`inputmode="numeric" placeholder="od 1 do ${MAXZ+MAXO}"`)}
  <p class="mu">Na jednej karcie mieści się ${MAXZ} zamkniętych i ${MAXO} otwartych.</p>
  ${btn("Dalej",()=>{const n=Number(a.n);if(!a.name.trim())return say("Wpisz nazwę testu.");if(!Number.isInteger(n)||n<1||n>MAXZ+MAXO)return say(`Wpisz liczbę zadań od 1 do ${MAXZ+MAXO}.`);
    let id;do id=1+Math.random()*65535|0;while(D.tests[id]);
    D.tests[id]={id,name:a.name.trim(),t:Date.now(),groups:1,tasks:Array.from({length:n},(_,i)=>i<MAXZ?{t:"z",pts:1,key:[-1,-1]}:{t:"o",pts:2,key:[-1,-1]}),res:{}};store();
    history.replaceState({s:"edit",a:{id,bulk:{from:1,to:n,pts:1}}},"");cur=history.state;draw();scrollTo(0,0)},"p")}</div>`;
SC.edit=a=>{const T=D.tests[a.id],B=a.bulk||(a.bulk={from:1,to:T.tasks.length,pts:1}),save=()=>{store();draw()};
  const step=(v,f,min,max,lab)=>`<div class="stp">${btn("−",()=>f(Math.max(min,v-.5)),"",`aria-label="${lab}: mniej"`)}<b>${nf(v)} pkt</b>${btn("+",()=>f(Math.min(max,v+.5)),"",`aria-label="${lab}: więcej"`)}</div>`;
  return`${bar(esc(title(T)),()=>history.back())}<div class="bd">
  ${field("Nazwa testu",T.name,v=>{T.name=v;store()},'maxlength="60"')}
  <div><b>Grupy (różne klucze)</b>${seg(["Jedna","Dwie: A i B"],T.groups-1,i=>{T.groups=i+1;save()},"Grupy")}</div>
  <details class="box"${a.open?" open":""}><summary${act(()=>a.open=!a.open)}>Ustaw punkty dla kilku zadań naraz</summary>
    <div class="two">${field("Od zadania",B.from,v=>B.from=v,'inputmode="numeric"')}${field("Do zadania",B.to,v=>B.to=v,'inputmode="numeric"')}</div>
    ${step(B.pts,v=>{B.pts=v;a.open=true;draw()},.5,6,"Punkty")}
    ${btn("Ustaw te punkty",()=>{const f=Number(B.from),t=Number(B.to);if(!(f>=1&&t<=T.tasks.length&&f<=t))return say(`Podaj zakres od 1 do ${T.tasks.length}.`);for(let i=f-1;i<t;i++)T.tasks[i].pts=B.pts;a.open=true;save();say(`Zadania ${f}–${t}: po ${nf(B.pts)} pkt.`)},"p")}</details>
  ${T.tasks.map((q,i)=>`<div class="box it"><b>Zadanie ${i+1}</b>
    ${seg(["Zamknięte","Otwarte"],q.t==="z"?0:1,k=>{const t=k?"o":"z";if(t!==q.t){q.t=t;q.pts=k?2:1}save()},`Rodzaj zadania ${i+1}`)}
    ${q.t==="z"?Array.from({length:T.groups},(_,g)=>`<div class="key">${T.groups>1?`<span>Grupa ${LETTERS[g]}</span>`:"<span>Poprawna</span>"}${seg([...LETTERS],q.key[g],k=>{q.key[g]=k;save()},`Poprawna odpowiedź, zadanie ${i+1}, grupa ${LETTERS[g]}`)}</div>`).join(""):"<span>Najwięcej punktów:</span>"}
    ${step(q.pts,v=>{q.pts=v;save()},.5,6,`Punkty za zadanie ${i+1}`)}</div>`).join("")}
  <div class="two">${btn("+ Dodaj zadanie",()=>{if(T.tasks.length>=MAXZ+MAXO)return say("Więcej zadań nie zmieści się na karcie.");T.tasks.push({t:"z",pts:1,key:[-1,-1]});B.to=T.tasks.length;save()})}
  ${btn("Usuń ostatnie",()=>{if(T.tasks.length<2)return;ask(`Usunąć zadanie ${T.tasks.length}?`,"Usuń",()=>{T.tasks.pop();B.to=T.tasks.length;save()})})}</div>
  <div class="stick">${btn(`Gotowe (razem ${nf(maxOf(T))} pkt)`,()=>{const p=problems(T);const done=()=>{if(a.back)return history.back();history.replaceState({s:"test",a:{id:T.id}},"");cur=history.state;draw();scrollTo(0,0)};p.length?ask(p.join(" "),"Dokończę później",done):done()},"p")}</div></div>`};
const changed=T=>results(T).length?"Masz już sprawdzone karty. Po zmianie liczby lub rodzaju zadań trzeba wydrukować karty od nowa.":"";
SC.test=a=>{const T=D.tests[a.id],p=problems(T),[z,o]=counts(T),R=results(T);
  return`${bar(esc(title(T)),()=>go("home"))}<div class="bd">
  <p>${z} zamkniętych, ${o} otwartych, razem <b>${nf(maxOf(T))} pkt</b>${T.groups>1?", grupy A i B":""}.</p>
  ${p.map(x=>`<p class="warn">${x}</p>`).join("")}
  ${btn("Popraw test i klucz",()=>{go("edit",{id:T.id,back:1});if(changed(T))say(changed(T))})}
  ${btn("Karta odpowiedzi do druku",()=>go("card",{id:T.id}),"p",p.length?"disabled":"")}
  ${btn("Sprawdź karty",()=>go("scan",{id:T.id}),"p",p.length?"disabled":"")}
  ${btn(`Wyniki (${R.length})`,()=>go("results",{id:T.id}))}
  ${btn("Usuń test",()=>ask(`Usunąć test „${esc(title(T))}” razem z wynikami (${R.length})?`,"Usuń",()=>{delete D.tests[T.id];store();go("home")}),"del")}</div>`};
const pens=T=>Array.from({length:T.groups},(_,g)=>sheetPenA4(sheetOf(T,g),title(T)));
function download(name,blob){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);say(`Plik „${esc(name)}” zapisany w pobranych.`)}
const fileName=s=>s.replace(/[\\/:*?"<>|]+/g," ").trim()||"test";
SC.card=a=>{const T=D.tests[a.id],P=pens(T);
  return`${bar("Karta odpowiedzi",()=>history.back())}<div class="bd">
  <p>Wydrukuj na zwykłym papierze A4, w skali 100%, i skopiuj dla uczniów. Treść zadań daj na osobnej kartce.</p>
  ${btn("Drukuj",()=>{$("print").innerHTML=P.map(p=>`<div class="page">${toSVG(p)}</div>`).join("");setTimeout(()=>print(),100)},"p")}
  ${btn("Zapisz jako PDF",()=>download(`karta ${fileName(title(T))}.pdf`,toPDF(P,title(T))))}
  ${P.map(p=>`<div class="sheet">${toSVG(p)}</div>`).join("")}</div>`};

/* ---- sprawdzanie ---- */
let scan=null,busy=false,wk=null;
function pick(capture){return new Promise(res=>{const i=$("filein");i.value="";if(capture)i.setAttribute("capture","environment");else i.removeAttribute("capture");i.onchange=()=>res(i.files[0]||null);i.click()})}
function inWorker(d,w,h){return new Promise((res,rej)=>{try{wk=wk||new Worker(URL.createObjectURL(new Blob([$("reader").textContent],{type:"text/javascript"})));wk.onmessage=e=>res(e.data);wk.onerror=()=>{wk=null;rej()};wk.postMessage({buf:d.buffer,w,h},[d.buffer])}catch(e){rej(e)}})}
async function readFile(f){
  const img=await createImageBitmap(f,{imageOrientation:"from-image"});let r={ok:false,why:"corners"};
  for(const m of[2200,1600,3000]){
    const k=Math.min(1,m/Math.max(img.width,img.height)),w=Math.round(img.width*k),h=Math.round(img.height*k),c=document.createElement("canvas");c.width=w;c.height=h;
    const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(img,0,0,w,h);
    let d=x.getImageData(0,0,w,h).data;
    try{r=await inWorker(d,w,h)}catch(e){d=x.getImageData(0,0,w,h).data;r=readSheet(toGray(d,w,h),w,h)}
    if(r.ok||k===1)break;
  }
  img.close();return r;
}
async function shoot(T,capture){
  if(busy)return;const f=await pick(capture);if(!f)return;busy=true;$("busy").hidden=false;
  let r;try{r=await readFile(f)}catch(e){r={ok:false,why:"file"}}busy=false;$("busy").hidden=true;
  if(!r.ok)return say(r.why==="file"?"Nie udało się otworzyć zdjęcia.":r.why==="blur"?"Zdjęcie jest niewyraźne albo to nie jest karta z tej aplikacji. Zrób je jeszcze raz przy lepszym świetle.":"Nie widzę czterech czarnych kwadratów w rogach. Cała kartka musi być na zdjęciu.");
  const U=D.tests[r.id];
  if(!U)return say("Ta karta należy do testu, którego nie ma w tym telefonie.");
  const same=r.tasks.length===U.tasks.length&&r.tasks.every((q,i)=>q.t===U.tasks[i].t&&(q.t==="z"||q.pts===U.tasks[i].pts))&&r.group<U.groups;
  if(!same)return say("Ta karta została wydrukowana przed zmianą testu. Wydrukuj kartę od nowa.");
  if(problems(U).length)return say("Najpierw uzupełnij klucz w tym teście.");
  scan={id:U.id,no:r.number??"",cls:D.cls,group:r.group,ans:r.answers,open:r.open,why:r.why,guess:r.guess,crops:r.crops,numDoubt:r.numberDoubt,sure:{}};
  go("review",{id:U.id});
}
SC.scan=a=>{const T=D.tests[a.id];
  return`${bar("Sprawdź karty",()=>go("test",{id:T.id}))}<div class="bd">
  ${field("Klasa, którą sprawdzasz",D.cls,v=>{D.cls=v;store()},'maxlength="12" placeholder="np. 6b"')}
  <p>Połóż kartę płasko, w dobrym świetle. Na zdjęciu muszą być wszystkie cztery czarne kwadraty.</p>
  ${btn("Zrób zdjęcie karty",()=>shoot(T,true),"p")}
  ${btn("Wybierz zdjęcie z galerii",()=>shoot(T,false))}
  ${btn(`Wyniki (${results(T).length})`,()=>go("results",{id:T.id}))}</div>`};
const pics=new Map();
function picture(c){if(!c)return"";let u=pics.get(c);if(!u){const v=document.createElement("canvas");v.width=c.w;v.height=c.h;const x=v.getContext("2d"),d=x.createImageData(c.w,c.h);for(let i=0;i<c.d.length;i++){d.data.set([c.d[i],c.d[i],c.d[i],255],4*i)}x.putImageData(d,0,0);pics.set(c,u=v.toDataURL())}return`<img class="crop" src="${u}" alt="Wycinek zdjęcia">`}
const DOUBT={multi:"zaznaczone więcej niż jedno",unsure:"niewyraźne albo skreślone",blank:"nic nie zaznaczone",lost:"nie widać tego miejsca"};
SC.review=a=>{const T=D.tests[a.id],S=scan,e=score(T,{group:S.group,ans:S.ans,open:S.open});
  /* do decyzji nauczyciela: każde niepewne pole (także puste) */
  const waits=i=>S.why[i]&&S.why[i]!=="ok"&&!S.sure[i]&&!(T.tasks[i].t==="z"&&S.why[i]==="blank"),todo=T.tasks.map((_,i)=>i).filter(waits),
    empty=T.tasks.flatMap((q,i)=>q.t==="z"&&S.why[i]==="blank"&&!S.sure[i]?[i+1]:[]),needNo=!(Number(S.no)>=1&&Number(S.no)<=49),left=todo.length+(needNo?1:0);
  const row=i=>{const q=T.tasks[i],doubt=S.why[i]&&S.why[i]!=="ok",miss=!!waits(i),set=f=>k=>{f(k);S.sure[i]=1;draw()};
    const ctl=q.t==="z"?seg([...LETTERS,"brak"],miss?-1:S.ans[i]<0?4:S.ans[i],set(k=>S.ans[i]=k===4?-1:k),`Odpowiedź ucznia w zadaniu ${i+1}`,miss&&S.guess[i]>=0?S.guess[i]:-1)
      :`<div class="pts">${Array.from({length:q.pts*2+1},(_,m)=>btn(nf(m/2),()=>set(()=>S.open[i]=m/2)(),(!miss&&S.open[i]===m/2?"sel":"")+(miss&&S.guess[i]===m/2?" good":""))).join("")}</div>`;
    return`<div class="box it ${miss?"miss":""}"><div class="hd"><b>Zadanie ${i+1}</b><span>${miss?"":`${nf(e.per[i])} / ${nf(q.pts)} pkt`}</span></div>
      ${doubt?`<small>Na zdjęciu: ${DOUBT[S.why[i]]}</small>${picture(S.crops[i])}`:""}${q.t==="z"?`<small>Poprawna: ${LETTERS[q.key[S.group]]}</small>`:""}${ctl}</div>`};
  const rest=T.tasks.map((_,i)=>i).filter(i=>!S.why[i]||S.why[i]==="ok");
  const flagged=T.tasks.map((_,i)=>i).filter(i=>S.why[i]&&S.why[i]!=="ok");
  return`${bar("Wynik",()=>ask("Porzucić tę kartę bez zapisywania?","Porzuć",()=>{scan=null;history.back()}))}<div class="bd">
  <div class="sc"><div class="b">${left?"?":nf(e.pts)}/${nf(maxOf(T))}</div><div>${left?`Do wyjaśnienia: ${left}`:`<b>${nf(Math.round(e.pct*10)/10)}%</b> · ocena ${e.grade}`}</div></div>
  <div class="two">${field("Numer ucznia",S.no,v=>{S.no=v;clearTimeout(S.tm);S.tm=setTimeout(()=>{draw()},900)},'inputmode="numeric" maxlength="2"')}${field("Klasa",S.cls,v=>{S.cls=v;D.cls=v},'maxlength="12"')}</div>
  ${S.numDoubt?`<small>Sprawdź numer:</small>${picture(S.crops.num)}`:""}
  ${T.groups>1?`<div><b>Grupa</b>${seg(["A","B"],S.group,k=>{S.group=k;draw()},"Grupa")}</div>`:""}
  ${flagged.length?`<h2>Sprawdź te zadania</h2>${flagged.map(row).join("")}`:""}
  <h2>${flagged.length?"Pozostałe zadania":"Zadania"}</h2>${rest.map(row).join("")||"<p>Brak.</p>"}
  <div class="stick">${btn(left?`Zostało do wyjaśnienia: ${left}`:empty.length?`Zapisz (puste: ${empty.join(", ")})`:"Zapisz wynik",()=>{
    const no=Number(S.no),cls=S.cls.trim(),key=cls.toLowerCase()+"#"+no;
    const put=()=>{if(S.old&&S.old!==key)delete T.res[S.old];T.res[key]={key,no,cls,group:S.group,ans:S.ans,open:S.open,t:Date.now()};D.cls=cls;if(!store())return;scan=null;pics.clear();history.back()};
    if(T.res[key]&&S.old!==key)ask(`Uczeń nr ${no}${cls?`, klasa ${esc(cls)},`:""} ma już wynik. Zastąpić go?`,"Zastąp",put);else put()},"p",left?"disabled":"")}</div></div>`};
function editResult(T,r){scan={id:T.id,old:r.key,no:r.no,cls:r.cls,group:r.group,ans:{...r.ans},open:{...r.open},why:{},guess:{},crops:{},sure:{}};go("review",{id:T.id})}
SC.results=a=>{const T=D.tests[a.id],R=results(T),classes=[...new Set(R.map(r=>r.cls))];
  return`${bar("Wyniki",()=>history.back())}<div class="bd"><h2>${esc(title(T))}</h2>
  ${R.length?"":"<p>Nie ma jeszcze wyników.</p>"}
  ${classes.map(c=>{const L=R.filter(r=>r.cls===c),avg=L.reduce((s,r)=>s+score(T,r).pct,0)/L.length;
    return`<h3>${c?"Klasa "+esc(c):"Bez klasy"}: prace: ${L.length}, średnio ${Math.round(avg)}%</h3><table><thead><tr><th>Nr</th><th>Punkty</th><th>%</th><th>Ocena</th></tr></thead><tbody>${L.map(r=>{const e=score(T,r);return`<tr${act(()=>editResult(T,r))}><td><button class="lk" aria-label="Uczeń nr ${r.no}">${r.no}</button></td><td>${nf(e.pts)}</td><td>${Math.round(e.pct)}%</td><td>${e.grade}</td></tr>`}).join("")}</tbody></table>`}).join("")}
  ${R.length?`<p class="mu">Dotknij wiersza, żeby zobaczyć punkty za zadania albo poprawić.</p>
  ${btn("Zapisz do Excela",()=>download(`wyniki ${fileName(title(T))}.csv`,new Blob(["\ufeff"+csv(T)],{type:"text/csv;charset=utf-8"})),"p")}
  ${btn("Usuń jeden wynik",()=>go("remove",{id:T.id}),"del")}`:""}</div>`};
function csv(T){const q=v=>{let s=String(v);if(/^[=+\-@\t]/.test(s))s="'"+s;return/[;"\r\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s};
  return[["Klasa","Nr",...(T.groups>1?["Grupa"]:[]),...T.tasks.map((_,i)=>"Zad. "+(i+1)),"Suma","Maks.","Procent","Ocena"],
    ...results(T).map(r=>{const e=score(T,r);return[r.cls,r.no,...(T.groups>1?[LETTERS[r.group]]:[]),...e.per.map(nf),nf(e.pts),nf(maxOf(T)),nf(Math.round(e.pct*10)/10),e.grade]})].map(l=>l.map(q).join(";")).join("\r\n")+"\r\n"}
SC.remove=a=>{const T=D.tests[a.id];return`${bar("Usuń wynik",()=>history.back())}<div class="bd">${results(T).map(r=>btn(`Nr ${r.no}${r.cls?", klasa "+esc(r.cls):""} (${nf(score(T,r).pts)} pkt)`,()=>ask(`Usunąć wynik ucznia nr ${r.no}?`,"Usuń",()=>{delete T.res[r.key];store();draw()}),"del")).join("")||"<p>Brak wyników.</p>"}</div>`};
SC.settings=()=>`${bar("Ustawienia",()=>history.back())}<div class="bd"><h2>Progi ocen (w procentach)</h2>
  ${[2,3,4,5,6].map((g,i)=>field(`Ocena ${g} od`,D.grades[i],v=>D.tmp=Object.assign(D.tmp||D.grades.slice(),{[i]:Number(v)}),'inputmode="numeric"')).join("")}
  ${btn("Zapisz progi",()=>{const g=D.tmp||D.grades;if(!g.every((x,i)=>Number.isInteger(x)&&x>0&&x<=100&&(!i||x>g[i-1])))return say("Progi muszą rosnąć i być liczbami od 1 do 100.");D.grades=g.slice();delete D.tmp;store();say("Zapisane.")},"p")}
  <p class="mu">Testy i wyniki są zapisane tylko w tym telefonie. Czyszczenie danych przeglądarki je usunie, więc po klasówce zapisz wyniki do Excela.</p></div>`;
history.replaceState(cur,"");draw();
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("sw.js").catch(()=>{});
