/* Import pytań: wklejanie z Excela, CSV i XLSX (bez bibliotek), szablon XLSX */
"use strict";
function parseSep(t,sep){
  t=t.replace(/^\ufeff/,"").replace(/\r\n?/g,"\n");
  if(PIPED.test(t))return parsePiped(t);
  if(!sep){const l=t.split("\n",1)[0],c=s=>l.split(s).length;sep=l.includes("\t")?"\t":c(";")>=c(",")?";":","}
  const rows=[];let r=[],c="",q=false,st=true;
  for(let i=0;i<t.length;i++){const ch=t[i];
    if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}
    else if(ch==='"'&&st&&(sep!=="\t"||closes(t,i,sep))){q=true;st=false}
    else if(ch===sep){r.push(c);c="";st=true}else if(ch==="\n"){r.push(c);rows.push(r);r=[];c="";st=true}else{c+=ch;st=false}}
  if(c||r.length){r.push(c);rows.push(r)}
  return rows;
}
/* odpowiedź AI: wiersze „a | b | c” albo tabelka; zdania przed i po oraz znaczniki ``` odpadają */
const PIPED=/^[ \t]*\|?[ \t*]*Pytanie[ \t*]*\|[ \t*]*Poprawna/im;
const parsePiped=t=>t.split("\n").filter(l=>l.includes("|")&&!/^[\s|:+-]+$/.test(l)).map(l=>l.trim().replace(/^\||\|$/g,"").split("|").map(c=>c.replace(/\*\*/g,"").replace(/\\([_*|.()-])/g,"$1").trim()));
// w tekście z tabulatorami cudzysłów bywa zwykłym znakiem: cytat uznajemy tylko, gdy kończy komórkę
function closes(t,i,sep){for(let j=i+1;j<t.length;j++)if(t[j]==='"'){if(t[j+1]==='"'){j++;continue}return j+1>=t.length||t[j+1]===sep||t[j+1]==="\n"}return false}
async function unzip(buf){
  const d=new DataView(buf),u=new Uint8Array(buf);let e=u.length-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error("To nie jest plik .xlsx");
  let p=d.getUint32(e+16,true);const n=d.getUint16(e+10,true),F={},dec=new TextDecoder();
  for(let i=0;i<n;i++){if(d.getUint32(p,true)!==0x02014b50)throw Error("Uszkodzony plik .xlsx");const m=d.getUint16(p+10,true),cs=d.getUint32(p+20,true),nl=d.getUint16(p+28,true),xl=d.getUint16(p+30,true),cl=d.getUint16(p+32,true),lo=d.getUint32(p+42,true),name=dec.decode(u.subarray(p+46,p+46+nl));
    F[name.replace(/^\//,"")]={m,cs,lo};p+=46+nl+xl+cl}
  return{names:Object.keys(F),async text(name){const f=F[name];if(!f)return null;const s=f.lo+30+d.getUint16(f.lo+26,true)+d.getUint16(f.lo+28,true),raw=u.subarray(s,s+f.cs);
    if(f.m===0)return dec.decode(raw);if(f.m!==8)throw Error("Nieobsługiwana kompresja pliku");
    if(typeof DecompressionStream==="undefined")throw Error("Ta przeglądarka nie otwiera plików .xlsx. Skopiuj komórki w Excelu i wklej je w pole.");
    return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text()}};
}
async function readXlsx(buf){
  const h=new Uint8Array(buf.slice(0,4));if(h[0]===0xD0&&h[1]===0xCF)throw Error("To jest stary format .xls albo plik z hasłem. W Excelu wybierz „Zapisz jako” i format .xlsx.");
  const z=await unzip(buf),X=s=>new DOMParser().parseFromString(s,"application/xml"),els=(n,t)=>[...n.getElementsByTagNameNS("*",t)];
  const ss=await z.text("xl/sharedStrings.xml"),txt=n=>els(n,"t").filter(t=>!t.closest||!t.parentNode||t.parentNode.localName!=="rPh").map(t=>t.textContent).join(""),S=ss?els(X(ss),"si").map(txt):[];
  let path="xl/worksheets/sheet1.xml";
  try{const wb=X(await z.text("xl/workbook.xml")),all=els(wb,"sheet"),id=[...(all.find(x=>flat(x.getAttribute("name"))==="zadania")||all[0]).attributes].find(a=>a.localName==="id"&&a.name!=="sheetId").value,rel=els(X(await z.text("xl/_rels/workbook.xml.rels")),"Relationship").find(r=>r.getAttribute("Id")===id).getAttribute("Target");path=rel[0]==="/"?rel.slice(1):"xl/"+rel}catch(e){}
  const sh=await z.text(path)||await z.text(z.names.find(n=>/worksheets\/.*\.xml$/.test(n))||"");if(!sh)throw Error("W pliku nie ma arkusza");
  const rows=[];els(X(sh),"row").forEach((r,ri)=>{const o=[],n=+r.getAttribute("r")||ri+1;els(r,"c").forEach((c,ci)=>{const ref=(c.getAttribute("r")||"").replace(/\d/g,"");let k=ci;if(ref){k=0;for(const ch of ref)k=k*26+ch.charCodeAt(0)-64;k--}
    const t=c.getAttribute("t"),v=els(c,"v")[0];o[k]=t==="s"?S[+v?.textContent]||"":t==="inlineStr"?txt(c):t==="e"?"":v?v.textContent:""});
    while(rows.length<n-1)rows.push([]);rows.push(Array.from(o,x=>x??""))});
  return rows;
}
const CRCT=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?c>>>1^0xEDB88320:c>>>1;t[i]=c>>>0}return t})();
function crc32(u){let c=~0;for(const b of u)c=c>>>8^CRCT[(c^b)&255];return~c>>>0}
function zipStore(files){
  const enc=new TextEncoder(),out=[],cd=[];let off=0;
  for(const[n,t]of files){const nb=enc.encode(n),b=enc.encode(t),c=crc32(b),h=new DataView(new ArrayBuffer(30)),e=new DataView(new ArrayBuffer(46));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(12,0x21,true);h.setUint32(14,c,true);h.setUint32(18,b.length,true);h.setUint32(22,b.length,true);h.setUint16(26,nb.length,true);
    e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);e.setUint16(6,20,true);e.setUint16(8,0x800,true);e.setUint16(14,0x21,true);e.setUint32(16,c,true);e.setUint32(20,b.length,true);e.setUint32(24,b.length,true);e.setUint16(28,nb.length,true);e.setUint32(42,off,true);
    out.push(new Uint8Array(h.buffer),nb,b);cd.push(new Uint8Array(e.buffer),nb);off+=30+nb.length+b.length}
  const cl=cd.reduce((a,x)=>a+x.length,0),z=new DataView(new ArrayBuffer(22));z.setUint32(0,0x06054b50,true);z.setUint16(8,files.length,true);z.setUint16(10,files.length,true);z.setUint32(12,cl,true);z.setUint32(16,off,true);
  return new Blob([...out,...cd,new Uint8Array(z.buffer)],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
const makeXlsx=(rows,widths,name="Pytania")=>makeBook([[name,rows,widths]]);
/* style komórek: 0 zwykła, 1 nagłówek, 2 tekst (Excel nie zamienia na datę ani liczbę), 3 zawijana, 4 tytuł, 5 nagłówek kolumny wymaganej, 6 śródtytuł */
const XF=(num,font,fill,wrap)=>`<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0"${num?' applyNumberFormat="1"':""}${font?' applyFont="1"':""}${fill?' applyFill="1"':""}${wrap?' applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>':"/>"}`;
/* sheets: [nazwa, wiersze, szerokości kolumn, opcje]; liczby zostają liczbami.
   opcje: style(wiersz,kolumna) od 1 i 0, text: cała kolumna tekstowa, free: bez zamrożonego nagłówka, lists: [[zakres, formuła]] – listy wyboru, można wpisać też coś spoza */
function makeBook(sheets){
  const N="http://schemas.openxmlformats.org/",H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',col=i=>String.fromCharCode(65+i);
  const cell=(v,i,r,o)=>{const k=o.style?o.style(r,i):r===1?1:o.text?2:0,st=k?` s="${k}"`:"";return typeof v==="number"?`<c r="${col(i)}${r}"${st}><v>${v}</v></c>`:`<c r="${col(i)}${r}" t="inlineStr"${st}><is><t xml:space="preserve">${esc(v)}</t></is></c>`};
  return zipStore([
    ["[Content_Types].xml",H+`<Types xmlns="${N}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((s,k)=>`<Override PartName="/xl/worksheets/sheet${k+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ["_rels/.rels",H+`<Relationships xmlns="${N}package/2006/relationships"><Relationship Id="rId1" Type="${N}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml",H+`<workbook xmlns="${N}spreadsheetml/2006/main" xmlns:r="${N}officeDocument/2006/relationships"><sheets>${sheets.map(([n],k)=>`<sheet name="${esc(n)}" sheetId="${k+1}" r:id="rId${k+1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels",H+`<Relationships xmlns="${N}package/2006/relationships">${sheets.map((s,k)=>`<Relationship Id="rId${k+1}" Type="${N}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${k+1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length+1}" Type="${N}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml",H+`<styleSheet xmlns="${N}spreadsheetml/2006/main"><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Calibri"/></font><font><b/><sz val="12"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE6F7"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFD58A"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7">${XF(0,0,0)+XF(0,1,2)+XF(49,0,0)+XF(0,0,0,1)+XF(0,2,0)+XF(0,1,3)+XF(0,3,0)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...sheets.map(([,rows,widths,o={}],k)=>[`xl/worksheets/sheet${k+1}.xml`,H+`<worksheet xmlns="${N}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0">${o.free?"":'<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>'}</sheetView></sheetViews><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"${o.text?' style="2"':""}/>`).join("")}</cols><sheetData>${rows.map((r,i)=>`<row r="${i+1}">${r.map((v,j)=>v===""?"":cell(v,j,i+1,o)).join("")}</row>`).join("")}</sheetData>${o.lists?`<dataValidations count="${o.lists.length}">${o.lists.map(([ref,f])=>`<dataValidation type="list" allowBlank="1" showErrorMessage="0" sqref="${ref}"><formula1>${esc(f)}</formula1></dataValidation>`).join("")}</dataValidations>`:""}</worksheet>`])]);
}
const COLS=["Pytanie","Poprawna odpowiedź","Błędna 1","Błędna 2","Dział","Poddział","Poziom","Wskazówka","Źródło","Błędna 3"],CW=[52,34,18,18,34,34,9,34,24,18];
const EXAMPLES=[
  ["She ___ to school every day.","goes","go","going","Czasy teraźniejsze i przeszłe","Present Simple","B1","He/she/it: końcówka -s","Własne"],
  ["I have lived here ___ 2015.","since","for","from","Przyimki","czas","B1","","Podręcznik, s. 12"],
  ["When I was a child, I ___ (grać w szachy) every Sunday.","used to play chess; would play chess; played chess","","","Czasy teraźniejsze i przeszłe","","B2","Zadanie otwarte: bez błędnych odpowiedzi",""],
  ["By the time we arrived, the film ___ (START).","had started","","","Czasy teraźniejsze i przeszłe","Past Perfect","B2","",""],
  ["Which words can complete: I ___ swim when I was five?","could; was able to","can","must","Czasowniki modalne, posiłkowe i pytania","","B1","Dwie dobre odpowiedzi: zadanie wielokrotnego wyboru",""],
  ["He ___ football on Sundays.","plays","play","playing","Czasy teraźniejsze i przeszłe","Present Simple","B1","","","is play"],
  ["„Żałuję, że nie mieszkam bliżej szkoły.”","I wish I lived closer to school.; I wish I lived nearer to school.","","","I wish / nierealna przeszłość","","B2","",""]];
/* [rodzaj wiersza, lewa kolumna, prawa]: t tytuł, h śródtytuł, p zwykły */
const HELP=[["t","Jak dodać własne zadania"],
  ["h","Trzy kroki"],
  ["p","1.","Otwórz na dole arkusz „Zadania”. Wpisuj jedno zadanie w jednym wierszu, od wiersza 2. Nie zmieniaj pierwszego wiersza."],
  ["p","2.","Zapisz plik jako .xlsx (zwykły zapis w Excelu)."],
  ["p","3.","W aplikacji: „Baza zadań i import z Excela”, „Dodaj wiele z Excela”, „Otwórz plik .xlsx lub .csv”. Sprawdź podgląd i dotknij „Dodaj”."],
  ["h","Pytania z pomocą AI"],
  ["p","W aplikacji","Na ekranie „Zadania z Excela” dotknij „Zrób pytania z pomocą AI”. Dostaniesz gotowe polecenie dla darmowego programu AI. Excel nie jest wtedy potrzebny."],
  ["h","Kolumny (pomarańczowe trzeba wypełnić zawsze)"],
  ["p","Pytanie","Zdanie po angielsku z luką ___ (trzy podkreślenia). Tylko jedna luka. Zdanie do przetłumaczenia na angielski wpisz bez luki."],
  ["p","Poprawna odpowiedź","W zadaniu otwartym można podać kilka poprawnych odpowiedzi, oddzielonych średnikiem."],
  ["p","Błędna 1, Błędna 2","Zadanie zamknięte: wpisz obie. Zadanie otwarte: zostaw wszystkie błędne puste."],
  ["p","Błędna 3","Ostatnia kolumna. Wpisz, żeby zadanie mogło trafić na kartkę z 4 odpowiedziami."],
  ["p","Wielokrotny wybór","W kolumnie „Poprawna odpowiedź” wpisz dwie odpowiedzi oddzielone średnikiem, do tego jedną albo dwie błędne (razem 3 albo 4)."],
  ["p","Dział","Wybierz z listy (strzałka przy komórce) albo wpisz własny. Pusty: aplikacja użyje działu wybranego na ekranie importu."],
  ["p","Poddział","Stoi obok działu. Lista pokazuje poddziały działu wybranego w tym wierszu. Można wpisać własny albo zostawić pusty."],
  ["p","Poziom","B1 albo B2. Pusty: poziom wybrany na ekranie importu."],
  ["p","Wskazówka","Krótkie wyjaśnienie do błędnej odpowiedzi. Można pominąć."],
  ["p","Źródło","Skąd jest zadanie, np. „Podręcznik, s. 12”. Można pominąć."],
  ["h","Dobrze wiedzieć"],
  ["p","Przykłady","Gotowe wiersze są w arkuszu „Przykłady”. Aplikacja ich nie wczytuje."],
  ["p","Długość","Zadanie musi się zmieścić na kartce. Zbyt długie aplikacja wskaże w podglądzie i pominie."],
  ["p","Powtórki","Zadanie, które już jest w bazie, zostanie pominięte."],
  ["p","Błędy","Podgląd podaje numer wiersza i powód. Popraw plik i otwórz go jeszcze raz."]];
/* tree: [[nazwa działu, [nazwy poddziałów]]] z bazy w aplikacji */
function templateSheets(tree){
  const pairs=tree.flatMap(([t,s])=>(s.length?s:[""]).map(x=>[t,x])),n=Math.max(tree.length,pairs.length);
  const lists=[["Dział","Poddział","","Lista działów"],...Array.from({length:n},(_,i)=>[...(pairs[i]||["",""]),"",tree[i]?tree[i][0]:""])];
  const head=(r,c)=>r===1?(c<2?5:1):2;
  return[["Instrukcja",HELP.map(([k,a,b=""])=>[a,b]),[24,96],{free:true,style:(r,c)=>({t:4,h:6,p:3})[HELP[r-1][0]]}],
    ["Zadania",[COLS],CW,{text:true,style:head,lists:[["E2:E2000",`'Działy'!$D$2:$D$${tree.length+1}`],["F2:F2000",`OFFSET('Działy'!$B$1,MATCH($E2,'Działy'!$A:$A,0)-1,0,COUNTIF('Działy'!$A:$A,$E2),1)`],["G2:G2000",'"B1,B2"']]}],
    ["Przykłady",[COLS,...EXAMPLES],CW,{style:head}],
    ["Działy",lists,[34,44,4,34]]];
}
const HMAP={q:["pytanie","tresc","question","q","zdanie"],c:["poprawnaodpowiedz","poprawna","poprawne","odpowiedz","odpowiedzi","correct","answers"],w1:["bledna1","blednaodpowiedz1","bledna","wrong1"],w2:["bledna2","blednaodpowiedz2","wrong2"],w3:["bledna3","blednaodpowiedz3","wrong3"],topic:["dzial","temat","kategoria","topic"],level:["poziom","level"],hint:["wskazowka","podpowiedz","hint"],src:["zrodlo","zrodlothomsonmartinet","source","ref"],sub:["poddzial","podkategoria","sub"]};
const flat=s=>String(s||"").toLowerCase().replace(/ł/g,"l").normalize("NFD").replace(/[^a-z0-9]/g,"");
const clean=s=>String(s??"").replace(/[\s\u00a0]+/g," ").trim();
const keyOf=q=>clean(q.q).toLowerCase().replace(/_{2,}/g,"_").replace(/[’‘]/g,"'").replace(/[^\p{L}\p{N}_' ]/gu,"").replace(/ +/g," ").trim()+"|"+(q.open?"o":clean(q.correct).toLowerCase());
const normGap=s=>s.replace(/_{2,}|\.{4,}|…{2,}/g,"___").replace(/(^|\s)_(?=\s|$|[.,?!])/g,"$1___").replace(/(^|\s)(\.{3}|…)(?=\s)/g,(m,a)=>a+"___");
function openType(q){if(!/___/.test(q))return"translation";const m=q.match(/\(([^)]*)\)/);return m&&m[1]===m[1].toUpperCase()&&/^[\x20-\x7e]+$/.test(m[1])?"verb_form":m?"polish_phrase":"verb_form"}
/* sprawdza jedno pytanie; zwraca listę błędów po polsku */
function checkQ(q){
  const e=[];if(!q.q)e.push("brak treści pytania");
  const all=[q.q,...(q.open?q.answers:[q.correct,...(q.also||[]),...q.wrong]),q.hint||"",typeof q.ref==="string"?q.ref:""];
  if((q.q.match(/_{2,}/g)||[]).length>1)e.push("w pytaniu ma być tylko jedna luka ___");
  if(q.open){if(!q.answers.length)e.push("brak wzorcowej odpowiedzi");if(q.q&&!fitOpen(q.q))e.push("pytanie jest za długie, żeby zmieścić się na karcie")}
  else{const also=q.also||[],n=1+also.length+q.wrong.length;if(!q.correct)e.push("brak poprawnej odpowiedzi");
    if(!also.length){if(q.wrong.length<2||q.wrong.some(x=>!x))e.push("potrzebne są dwie błędne odpowiedzi (albo żadna, jeśli to zadanie otwarte)")}
    else if(also.length!==1||n<3||n>4)e.push("wielokrotny wybór: dwie poprawne i jedna albo dwie błędne");
    if(q.wrong.length>3)e.push("najwyżej trzy błędne odpowiedzi");
    const o=[q.correct,...also,...q.wrong].filter(Boolean).map(x=>x.toLowerCase());if(new Set(o).size<o.length)e.push("odpowiedzi się powtarzają");
    if(q.q&&!fitQ(q.q))e.push("pytanie jest za długie, żeby zmieścić się na karcie");[q.correct,...also,...q.wrong].forEach(x=>{if(x&&!fitO("B) "+x))e.push(`odpowiedź „${x}” jest za długa`)})}
  const b=all.map(badChar).find(Boolean);if(b)e.push(`znaku „${b}” nie da się wydrukować`);
  return e;
}
/* rows -> [{row,q,err[],dup}] ; def={topic,sub,level}, resolve(dział,poddział,def)->[dział,poddział] */
function rowsToQuestions(rows,def,resolve,known){
  const out=[];let map=null,seen=new Set(known);
  const old=rows.some(r=>/^\s*b[12]\s*$/i.test(r[5]||"")); // wklejone bez nagłówka ze starego wzoru: dział, poziom, …, poddział
  const header=r=>{const h=r.map(flat),m={};for(const k in HMAP){const j=h.findIndex(x=>x&&HMAP[k].includes(x));if(j>=0)m[k]=j}return m.q!==undefined&&m.c!==undefined?m:null};
  const first=rows.findIndex((r,i)=>i<10&&header(r)); // wklejona odpowiedź AI może mieć zdanie wstępu przed nagłówkiem
  rows.forEach((r,i)=>{if(i<first)return;r=r.map(clean);if(!r.some(Boolean))return;
    const m=header(r);if(m){map=m;return}
    if(!map){
      map=old?{q:0,c:1,w1:2,w2:3,topic:4,level:5,hint:6,src:7,sub:8}:{q:0,c:1,w1:2,w2:3,topic:4,sub:5,level:6,hint:7,src:8,w3:9}}
    const v=k=>map[k]===undefined?"":r[map[k]]||"",w=[v("w1"),v("w2"),v("w3")].filter(Boolean),open=!w.length,lv=v("level").toUpperCase().replace(/\s/g,"");
    const[tp,sb]=resolve(v("topic"),v("sub"),def),q={open,level:lv||def.level,topic:tp,sub:sb,q:normGap(v("q")),hint:v("hint"),ref:v("src")};
    if(open){q.type=openType(q.q);q.answers=v("c").split(";").map(clean).filter(Boolean)}else{const[c="",...also]=v("c").split(";").map(clean).filter(Boolean);q.correct=c;if(also.length)q.also=also;q.wrong=w}
    const err=checkQ(q);if(!["B1","B2"].includes(q.level))err.push(`poziom „${v("level")}”: wpisz B1 albo B2`);
    const k=keyOf(q),dup=!err.length&&seen.has(k);if(!err.length)seen.add(k);out.push({row:i+1,q,err,dup})});
  return out;
}
async function decodeText(buf){try{return new TextDecoder("utf-8",{fatal:true}).decode(buf)}catch(e){return new TextDecoder("windows-1250").decode(buf)}}
