/* Rysowanie kart i dokumentów: jedna lista figur -> SVG (ekran, druk) albo PDF (wektorowy, z czcionką). */
"use strict";
const FW={};for(const k of["r","b"]){const m=new Map();let i=0;const w=FONTD[k].w;for(const c of FONTD.chars)m.set(c,[FONTD[k].g[i],w[i++]]);FW[k]=m}
const glyph=(c,b)=>FW[b?"b":"r"].get(c)||FW[b?"b":"r"].get("?");
const tw=(s,z,b)=>{let w=0;for(const c of String(s))w+=glyph(c,b)[1];return w*z/1000};
const badChar=s=>{for(const c of String(s))if(!FW.r.has(c))return c;return""};
const GAP="____________";
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
function wrap(s,max,z,b){const o=[""];for(const w of String(s).split(/\s+/)){const l=o[o.length-1],t=l?l+" "+w:w;if(l&&tw(t,z,b)>max)o.push(w);else o[o.length-1]=t}return o}

function Pen(W,H){this.W=W;this.H=H;this.it=[];this.k=1;this.ox=0;this.oy=0}
Pen.prototype={
  at(ox,oy,k){this.ox=ox;this.oy=oy;this.k=k;return this},
  X(x){return this.ox+x*this.k},Y(y){return this.oy+y*this.k},
  rect(x,y,w,h,o={}){this.it.push({t:"r",x:this.X(x),y:this.Y(y),w:w*this.k,h:h*this.k,r:(o.r||0)*this.k,f:o.f===undefined?"#000":o.f,s:o.s,sw:(o.sw||0)*this.k})},
  circ(x,y,r,o={}){this.it.push({t:"c",x:this.X(x),y:this.Y(y),r:r*this.k,f:o.f||"",s:o.s,sw:(o.sw||0)*this.k,n:o.n})},
  line(x1,y1,x2,y2,sw,s="#000",d){this.it.push({t:"l",x:this.X(x1),y:this.Y(y1),x2:this.X(x2),y2:this.Y(y2),sw:sw*this.k,s,d})},
  tri(p,f="#000"){this.it.push({t:"p",p:p.map(([x,y])=>[this.X(x),this.Y(y)]),f})},
  text(x,y,s,z,o={}){s=String(s);const w=tw(s,z,o.b),a=o.a==="e"?w:o.a==="m"?w/2:0;if(s)this.it.push({t:"t",x:this.X(x-a),y:this.Y(y),s,z:z*this.k,b:o.b,f:o.f||"#000"});return w},
  arrow(x,y,l=8){this.line(x,y,x+l-2.6,y,.85);this.tri([[x+l,y],[x+l-3.4,y-1.75],[x+l-3.4,y+1.75]])}
};
const n3=v=>+v.toFixed(3);
function toSVG(pen,attr=""){
  const st=i=>(i.s?` stroke="${i.s}" stroke-width="${n3(i.sw)}"`:"");
  return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${pen.W} ${pen.H}" ${attr} font-family='"KK Sans","Liberation Sans",Arial,sans-serif'><rect width="${pen.W}" height="${pen.H}" fill="#fff"/>`+pen.it.map(i=>{
    if(i.t==="r")return`<rect x="${n3(i.x)}" y="${n3(i.y)}" width="${n3(i.w)}" height="${n3(i.h)}"${i.r?` rx="${n3(i.r)}"`:""} fill="${i.f||"none"}"${st(i)}/>`;
    if(i.t==="c")return`<circle cx="${n3(i.x)}" cy="${n3(i.y)}" r="${n3(i.r)}" fill="${i.f||"none"}"${st(i)}/>`;
    if(i.t==="l")return`<path d="M${n3(i.x)} ${n3(i.y)}L${n3(i.x2)} ${n3(i.y2)}"${st(i)}${i.d?` stroke-dasharray="${i.d}"`:""}/>`;
    if(i.t==="p")return`<path d="M${i.p.map(q=>n3(q[0])+" "+n3(q[1])).join("L")}z" fill="${i.f}"/>`;
    return`<text x="${n3(i.x)}" y="${n3(i.y)}" font-size="${n3(i.z)}"${i.b?' font-weight="bold"':""}${i.f!=="#000"?` fill="${i.f}"`:""} xml:space="preserve">${esc(i.s)}</text>`}).join("")+"</svg>";
}
function b64(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function toPDF(pens,title){
  const enc=new TextEncoder(),parts=[],offs=[];let len=0;
  const put=d=>{if(typeof d==="string")d=enc.encode(d);parts.push(d);len+=d.length};
  const obj=(n,head,stream)=>{offs[n]=len;put(`${n} 0 obj\n${head}\n`);if(stream){put("stream\n");put(stream);put("\nendstream\n")}put("endobj\n")};
  const hex=(n,l=4)=>n.toString(16).toUpperCase().padStart(l,"0"),u16=s=>Array.from({length:s.length},(_,i)=>hex(s.charCodeAt(i))).join("");
  put("%PDF-1.5\n%\u00e2\u00e3\n");
  const P0=20,K=72/25.4;
  obj(1,"<</Type/Catalog/Pages 2 0 R/Lang(pl)>>");
  obj(2,`<</Type/Pages/Count ${pens.length}/Kids[${pens.map((_,i)=>P0+i*2+" 0 R").join(" ")}]>>`);
  obj(3,`<</Title<FEFF${u16(title)}>/Producer(Atlas)>>`);
  ["r","b"].forEach((k,j)=>{
    const n=4+j*6,D=FONTD[k],nm="KKSANS+LiberationSans"+(k==="b"?"-Bold":""),ttf=b64(D.ttf),en=[...FW[k].entries()].filter(e=>e[1][0]).sort((a,b)=>a[1][0]-b[1][0]);
    obj(n,`<</Type/Font/Subtype/Type0/BaseFont/${nm}/Encoding/Identity-H/DescendantFonts[${n+1} 0 R]/ToUnicode ${n+4} 0 R>>`);
    obj(n+1,`<</Type/Font/Subtype/CIDFontType2/BaseFont/${nm}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${n+2} 0 R/CIDToGIDMap/Identity/DW 556/W[${en.map(([,[g,w]])=>`${g}[${w}]`).join(" ")}]>>`);
    obj(n+2,`<</Type/FontDescriptor/FontName/${nm}/Flags 4/FontBBox[-544 -303 1302 980]/ItalicAngle 0/Ascent 905/Descent -212/CapHeight 729/StemV ${k==="b"?140:80}/FontFile2 ${n+3} 0 R>>`);
    obj(n+3,`<</Length ${ttf.length}/Length1 ${ttf.length}>>`,ttf);
    let cm="/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /KK def /CMapType 2 def 1 begincodespacerange <0000><FFFF> endcodespacerange\n";
    for(let i=0;i<en.length;i+=100){const c=en.slice(i,i+100);cm+=`${c.length} beginbfchar\n${c.map(([ch,[g]])=>`<${hex(g)}><${u16(ch)}>`).join("\n")}\nendbfchar\n`}
    cm+="endcmap CMapName currentdict /CMap defineresource pop end end";obj(n+4,`<</Length ${cm.length}>>`,cm);
  });
  const col=(c,op)=>{const v=c.length===4?[...c.slice(1)].map(x=>x+x):c.slice(1).match(/../g);return v.map(x=>n3(parseInt(x,16)/255)).join(" ")+" "+op};
  pens.forEach((pen,i)=>{
    const h=pen.H,Y=y=>n3((h-y)*K),X=x=>n3(x*K),out=[];
    const curve=(x,y,r)=>{const c=r*.5523;return`${X(x+r)} ${Y(y)} m ${X(x+r)} ${Y(y-c)} ${X(x+c)} ${Y(y-r)} ${X(x)} ${Y(y-r)} c ${X(x-c)} ${Y(y-r)} ${X(x-r)} ${Y(y-c)} ${X(x-r)} ${Y(y)} c ${X(x-r)} ${Y(y+c)} ${X(x-c)} ${Y(y+r)} ${X(x)} ${Y(y+r)} c ${X(x+c)} ${Y(y+r)} ${X(x+r)} ${Y(y+c)} ${X(x+r)} ${Y(y)} c h`};
    const rr=(x,y,w,H,r)=>{const c=r*.4477,a=x+w,b=y+H;return`${X(x+r)} ${Y(y)} m ${X(a-r)} ${Y(y)} l ${X(a-c)} ${Y(y)} ${X(a)} ${Y(y+c)} ${X(a)} ${Y(y+r)} c ${X(a)} ${Y(b-r)} l ${X(a)} ${Y(b-c)} ${X(a-c)} ${Y(b)} ${X(a-r)} ${Y(b)} c ${X(x+r)} ${Y(b)} l ${X(x+c)} ${Y(b)} ${X(x)} ${Y(b-c)} ${X(x)} ${Y(b-r)} c ${X(x)} ${Y(y+r)} l ${X(x)} ${Y(y+c)} ${X(x+c)} ${Y(y)} ${X(x+r)} ${Y(y)} c h`};
    for(const t of pen.it){
      if(t.t==="t"){out.push(`BT ${col(t.f,"rg")} /${t.b?"B":"R"} ${n3(t.z*K)} Tf ${X(t.x)} ${Y(t.y)} Td <${[...t.s].map(c=>hex(glyph(c,t.b)[0])).join("")}> Tj ET`);continue}
      if(t.t==="l"){out.push(`${col(t.s,"RG")} ${n3(t.sw*K)} w ${t.d?`[${t.d.split(" ").map(v=>n3(v*K)).join(" ")}] 0 d `:""}${X(t.x)} ${Y(t.y)} m ${X(t.x2)} ${Y(t.y2)} l S${t.d?" [] 0 d":""}`);continue}
      if(t.t==="p"){out.push(`${col(t.f,"rg")} ${t.p.map((q,j)=>`${X(q[0])} ${Y(q[1])} ${j?"l":"m"}`).join(" ")} h f`);continue}
      const p=t.t==="c"?curve(t.x,t.y,t.r):t.r?rr(t.x,t.y,t.w,t.h,t.r):`${X(t.x)} ${Y(t.y+t.h)} ${X(t.w)} ${X(t.h)} re`;
      out.push(`${t.f?col(t.f,"rg")+" ":""}${t.s?col(t.s,"RG")+` ${n3(t.sw*K)} w `:""}${p} ${t.f&&t.s?"B":t.f?"f":"S"}`);
    }
    const s=out.join("\n"),n=P0+i*2;
    obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${n3(pen.W*K)} ${n3(pen.H*K)}]/Resources<</Font<</R 4 0 R/B 10 0 R>>>>/Contents ${n+1} 0 R>>`);
    obj(n+1,`<</Length ${s.length}>>`,s);
  });
  const x=len,N=offs.length;let tab="",free=[];for(let i=0;i<N;i++)tab+=offs[i]?String(offs[i]).padStart(10,"0")+" 00000 n \n":"0000000000 65535 f \n";
  put(`xref\n0 ${N}\n${tab}trailer\n<</Size ${N}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts,{type:"application/pdf"});
}

/* ---- karta ---- */
const MINZ=3.76,AR="@",PTS=["0","0,5","1","1,5","2"];
const HEADC={
  T:{h:"Wybierz właściwy czas",e:"I ___ here since May. @ have lived"},
  C:{h:"Uzupełnij zdanie warunkowe",e:"If it rains, we ___ at home. @ will stay"},
  F:{h:"Wybierz właściwą formę",e:"She wants ___ a doctor. @ to be"},
  W:{h:"Wybierz wyraz, który pasuje do zdania",e:"She is good ___ maths. @ at"},
  O:{h:"Wybierz słowo, które nie pasuje do pozostałych",e:""},
  M:{h:"Dokończ minidialog",e:"– Thank you! – ___ @ You're welcome."},
  P:{h:"Wybierz odpowiedź o tym samym znaczeniu",e:"We'd better go. @ should"},
  N:{h:"Wybierz tłumaczenie fragmentu w nawiasie",e:"I (lubię) ___ tea. @ like"}};
/* nagłówek zadań otwartych, gdy wśród nich są parafrazy i słowotwórstwo */
const HEAD_X={h:"Uzupełnij, używając wyrazu z nawiasu",e:"I'd ___ (RATHER) go. @ rather"};
/* pary i trójki zdań stoją wśród zadań z wyrażeniem w nawiasie, więc nagłówek obejmuje oba rodzaje */
const PAIRS="Jedno słowo do kilku zdań",HEAD_P={h:"Uzupełnij po angielsku (kilka zdań w zadaniu: to samo słowo)",e:"It’s ___. / Switch on the ___. @ light"};
const OTYPES=["polish_phrase","verb_form","translation"];
const HEADO=[
  {h:"Wpisz po angielsku wyrażenie z nawiasu w odpowiedniej formie",e:"She ___ (czytać książkę) now. @ is reading a book"},
  {h:"Wstaw czasownik w odpowiedniej formie",e:"He ___ (GO) home an hour ago. @ went"},
  {h:"Przetłumacz zdanie na angielski",e:"„Mam psa.” @ I have a dog."}];
const ONAME=["Polskie wyrażenie w nawiasie","Czasownik w nawiasie","Tłumaczenie zdania"];
/* mieszczenie tekstu; null = nie zmieści się czytelnie */
/* szerokość treści zadania i jednej odpowiedzi zależy od liczby odpowiedzi k */
const QW=k=>k===4?54:73,OW=k=>k===4?22.3:25.7,LET="ABCD";
function fitQ(t,k){const w=QW(k);for(const z of[4.1,4,3.9,MINZ])if(tw(t,z)<=w)return{z,l:[t]};const l=wrap(t,w,MINZ);return l.length<=2&&l.every(x=>tw(x,MINZ)<=w)?{z:MINZ,l}:null}
function fitO(t,k){const w=OW(k),l=wrap(t,w,MINZ);return l.length<=2&&l.every(x=>tw(x,MINZ)<=w)?l:null}
const gapO=t=>t.replace(/_{2,}/g,GAP);
function fitOpen(t){t=gapO(t);for(const z of[4,3.9,3.8,MINZ])if(tw(t,z)<=173)return{z,l:[t]};
  const l=wrap(t,173,MINZ);if(l.length===2&&tw(l[1],MINZ)<=106)return{z:MINZ,l};return null}
function rich(pen,x,y,s,z,b2,dry){let[a,b]=s.split(AR),w;a=a.trimEnd();w=tw(a,z);if(!dry)pen.text(x,y,a,z);if(b!==undefined){b=b.trim();if(!dry)pen.arrow(x+w+1.6,y-z*.34);w+=11.4;if(!dry)pen.text(x+w,y,b,z,{b:b2});w+=tw(b,z,b2)}return w}
const pln=(n,a,b,c)=>n===1?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c;
const zad=n=>`${n} ${pln(n,"zadanie","zadania","zadań")}`;
/* nazwa kartkówki widoczna dla nauczyciela: data i numer z tego dnia; starsze (bez daty) zostają przy „Test nr”, jak na wydruku.
   Q.num to numer w ramce kartki (dla skanera), nadawany automatycznie. */
const plDate=iso=>iso.split("-").reverse().join(".");
const quizName=Q=>Q.d?`${plDate(Q.d)}, nr ${Q.dn}`:`Test nr ${Q.num}`;
/* dobre odpowiedzi zadania: zwykle jedna, przy wielokrotnym wyborze kilka */
const rights=q=>[q.correct,...(q.also||[])],allOpts=q=>[...rights(q),...q.wrong],rightTxt=q=>rights(q).join(", ");
/* odpowiedź ucznia i klucz: przy jednej dobrej numer kółka, przy wielokrotnym wyborze maska bitowa */
const letters=(x,m)=>x<0?"–":m?[...LET].filter((_,j)=>x>>j&1).join(""):LET[x];
const picked=(x,m,opts)=>m?opts.filter((_,j)=>x>>j&1).join(", "):opts[x];
/* quiz (zamrożony) + wersja -> dane do kodu i rysowania */
function versionView(Q,ver){
  const V=Q.v[ver];
  return{closed:V.c.map(([i,perm])=>{const q=Q.closed[i],all=allOpts(q),nr=rights(q).length;return{q,opts:perm.map(j=>all[j]),good:Q.m?perm.reduce((m,j,at)=>j<nr?m|1<<at:m,0):perm.indexOf(0)}}),open:V.o.map(i=>Q.open[i])};
}
/* k i m tylko na nowych kartkach, żeby dane starych kartkówek się nie zmieniły */
const payloadOf=(Q,ver)=>({num:Q.num,ver,n:Q.closed.length,g:Q.g,o:Q.o,ex:Q.ex,key:versionView(Q,ver).closed.map(c=>c.good),uid:Q.uid,...(Q.k===4&&{k:4}),...(Q.m&&{m:1})});
/* o: liczba zadań otwartych albo ich podział na trzy rodzaje */
const nOpen=o=>Array.isArray(o)?o[0]+o[1]+o[2]:o||0,maxPts=(n,o)=>n+2*nOpen(o);
function drawCard(pen,Q,ver,ox,oy,fill){
  pen.at(ox,oy,.5**.5);const P=payloadOf(Q,ver),L=layoutOf(P),V=versionView(Q,ver),B={b:1};
  const bub=(x,y,on)=>pen.circ(x,y,2.6,{f:on?"#1b2a6b":"",s:"#444",sw:.35,n:1});
  CORNERS.forEach(([x,y])=>pen.rect(x-4.5,y-4.5,9,9));dashes(encode(P)).forEach(d=>pen.rect(...d));
  let z=6;while(tw(Q.title,z,1)>156&&z>3.9)z-=.1;pen.text(14,26,Q.title,z,B);
  pen.text(196,26.5,"AB"[ver],9,{b:1,a:"e"});pen.text(187,26,"wersja",3.8,{a:"e"});
  const gap=Q.d?"  |  ":"   |   ",sub=`${quizName(Q)}${gap}poziom ${Q.level==="mix"?"B1/B2":Q.level}${gap}razem ${maxPts(P.n,P.o)} pkt`;pen.text(14,32.6,sub,Q.d?Math.min(3.9,3.9*85/tw(sub,3.9)):3.9); // obok stoi „Twój numer”
  pen.text(14,40.5,"Klasa: ..............   Data: .......................",4);
  pen.text(14,48.6,P.m?"Zamaluj dwie:":"Zamaluj jedno:",3.6);pen.circ(41.5,47.3,2.4,{f:"#000"});
  pen.text(47,48.6,"Pomyłka?",3.6,B);pen.circ(68,47.3,2.4,{f:"#000"});pen.line(63.8,44.1,72.2,50.5,.8);pen.line(72.2,44.1,63.8,50.5,.8);pen.text(74,48.6,P.m?"i zamaluj inną":"i zamaluj inne",3.6);
  pen.text(102,31.4,"Twój numer z dziennika",3.9,B);
  [[TENS_Y,4,"dziesiątki",0],[UNIT_Y,10,"jedności",1]].forEach(([y,n,name,u])=>{pen.text(102,y+1.2,name,3.8);
    for(let d=0;d<n;d++){bub(digX(d),y,fill&&fill.number>=0&&(u?fill.number%10:fill.number/10|0)===d);pen.text(digX(d),y-3.7,d,3.8,{a:"m"})}});
  const band=(y,a,b)=>{pen.rect(14,y,182,7,{f:"#23303d"});pen.text(16.5,y+4.9,a,4.2,{b:1,f:"#ffffff"});pen.text(193.5,y+4.9,b,3.8,{a:"e",f:"#ffffff"})};
  const head=(H,o)=>{pen.rect(14,o.y,182,o.h,{f:"#e6eaef"});pen.text(16.5,o.y+4.7,H.h,4,B);if(!Q.ex||!H.e)return;const p=tw("Przykład:",MINZ)+2,w=p+rich(pen,0,0,H.e,MINZ,1,1),two=o.h>8,x=two?16.5:193.5-w,y=o.y+(two?9.3:4.7);pen.text(x,y,"Przykład:",MINZ);rich(pen,x+p,y,H.e,MINZ,1)};
  if(P.m)band(L.band1,"Część 1. W każdym zadaniu dwie dobre odpowiedzi",`${zad(P.n)} po 1 pkt za obie dobre`);
  else band(L.band1,"Część 1. Zadania zamknięte",`${zad(P.n)} po 1 pkt`);
  L.heads.forEach((o,i)=>head(P.m?{h:Q.heads[i].h}:Q.heads[i],o)); // przykład z jedną odpowiedzią myliłby przy dwóch
  const lines=(x,c,l,z)=>{const g=Math.min(4.3,L.rh/2-.3),d=l.length>1&&L.rh<8.2?1:1.3;l.forEach((t,i)=>pen.text(x,c+d+(i-(l.length-1)/2)*g,t,z))};
  const K=Q.k||3;L.rows.forEach((r,k)=>{const it=V.closed[k],f=fitQ(it.q.q,K)||{z:MINZ,l:wrap(it.q.q,QW(K),MINZ).slice(0,2)};
    if(!r.first)pen.line(14,r.y,196,r.y,.2,"#cccccc");pen.text(20.5,r.c+1.3,k+1+".",3.9,{b:1,a:"e"});lines(22.5,r.c,f.l,f.z);
    it.opts.forEach((t,j)=>{const x=optX(j,K),a=fill?fill.answers[k]:-1,s=LET[j]+") "+t;bub(x,r.c,Q.m?a>0&&!!(a>>j&1):a===j);lines(x+3.5,r.c,fitO(s,K)||[s],MINZ)})});
  if(P.o){band(L.band2,"Część 2. Zadania otwarte",`${zad(nOpen(P.o))} po 0–2 pkt; pola „Punkty” wypełnia nauczyciel`);
    L.oheads.forEach(o=>head(o.t===0&&Q.oh?HEAD_P:o.t===1&&Q.ox?HEAD_X:HEADO[o.t],o));
    L.orows.forEach((r,i)=>{const q=V.open[i],f=fitOpen(q.q)||{z:MINZ,l:wrap(gapO(q.q),173,MINZ)},b=r.y+L.oh;
      if(!r.first)pen.line(14,r.y,196,r.y,.2,"#cccccc");pen.text(20.5,r.y+5,P.n+i+1+".",3.9,{b:1,a:"e"});f.l.slice(0,2).forEach((t,j)=>pen.text(22.5,r.y+4.8+j*4.2,t,f.z));
      pen.arrow(16,b-3.2,8);pen.line(27,b-1.2,130,b-1.2,.3);pen.rect(134,b-10.45,62,10.2,{r:1.2,f:"#ffffff",s:"#23303d",sw:.4});pen.text(136,r.by,"Punkty:",3.8,B);
      PTS.forEach((p,m)=>{pen.text(ptX(m),r.by-3.6,p,3.8,{a:"m"});bub(ptX(m),r.by,fill&&fill.open&&fill.open[i]===m/2)})})}
  pen.at(0,0,1);
}
function sheetPen(Q,fills){const p=new Pen(297,210);drawCard(p,Q,0,0,0,fills&&fills[0]);drawCard(p,Q,1,148.5,0,fills&&fills[1]);p.line(148.5,0,148.5,210,.25,"#999999","3 2");return p}
function onePen(Q,ver,fill){const p=new Pen(148.5,210);drawCard(p,Q,ver,0,0,fill);return p}
/* arkusz z kluczem: po jednej kolumnie na wersję, w razie potrzeby kolejne strony */
function keyPens(Q){
  const pages=[],need=i=>{while(pages.length<=i){const p=new Pen(297,210);p.text(12,14,`Klucz odpowiedzi: ${Q.title}`,5.6,{b:1});p.text(12,20,`${Q.d?"Kartkówka ":""}${quizName(Q)}, poziom ${Q.level==="mix"?"B1/B2":Q.level}, razem ${maxPts(Q.closed.length,Q.o)} pkt. Tylko dla nauczyciela.`,3.7);p.line(148.5,24,148.5,204,.2,"#999999");pages.push(p)}return pages[i]};
  for(const ver of[0,1]){
    const V=versionView(Q,ver),x=ver?154:12;let pg=0,y=30,p=need(0);p.text(x,y,"Wersja "+"AB"[ver],5.2,{b:1});y+=6.5;
    const nl=(h)=>{if(y+h>203){p=need(++pg);y=30}};
    const qx=Q.m?20:13;
    V.closed.forEach((c,i)=>{const t=c.q.q.replace(/_{2,}/,"___"),l=wrap(t,91-qx,3.3),w=wrap(rightTxt(c.q),36,3.4,1),hh=Math.max(l.length,w.length)*3.9+1.2;nl(hh);p.text(x+6,y,i+1+".",3.5,{b:1,a:"e"});p.text(x+8,y,letters(c.good,Q.m),4,{b:1});l.forEach((s,j)=>p.text(x+qx,y+j*3.9,s,3.3));
      w.forEach((s,j)=>p.text(x+94,y+j*3.9,s,3.4,{b:1}));y+=hh});
    if(V.open.length){y+=2;nl(12);p.text(x,y,"Zadania otwarte: przykładowe poprawne odpowiedzi",3.9,{b:1});y+=5;
      V.open.forEach((q,i)=>{const a=wrap(q.q.replace(/_{2,}/,"___"),118,3.3),b=wrap(q.answers.join("  /  "),110,3.6,1);nl(a.length*3.9+b.length*4.2+2);p.text(x+6,y,V.closed.length+i+1+".",3.5,{b:1,a:"e"});a.forEach(s=>{p.text(x+8,y,s,3.3);y+=3.9});
        p.at(0,0,1);b.forEach((s,j)=>{if(!j)p.arrow(x+8,y-1.1,6);p.text(x+16,y,s,3.6,{b:1});y+=4.2});y+=1.8})}
  }
  return pages;
}
/* prosta tabela A4 pionowo */
function tablePens(title,sub,cols,rows,foot=[]){
  const pages=[];let p,y;const start=()=>{p=new Pen(210,297);pages.push(p);p.text(15,20,title,6.5,{b:1});p.text(15,27,sub,4);y=38;cols.forEach(c=>p.text(c.x,y,c.t,4,{b:1}));p.line(15,y+2,195,y+2,.4);y+=8};
  start();rows.forEach(r=>{if(y>280)start();cols.forEach((c,i)=>p.text(c.x,y,r[i],4.2,{b:c.b}));p.line(15,y+2,195,y+2,.15,"#bbbbbb");y+=7});
  y+=4;foot.forEach(f=>wrap(f,180,4).forEach(l=>{if(y>285)start();p.text(15,y,l,4);y+=5.6}));return pages;
}
