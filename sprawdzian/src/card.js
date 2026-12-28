/* Karta odpowiedzi: układ, rysunek i odczyt ze zdjęcia. Jednostki to milimetry na A4.
   Bez DOM. Z ../../src/reader.js i draw.js build.py bierze: narożniki, shrink…sampler, Pen, toSVG, toPDF.
   Wydrukowane karty muszą dać się czytać, więc zmiana układu wymaga nowej wartości VER_CODE. */
"use strict";
const MAXZ=40,MAXO=10,LETTERS="ABCD",VER_CODE=1;
const nf=x=>String(Math.round(x*100)/100).replace(".",",");
/* sheet = {id, group, tasks:[{t:"z"}|{t:"o",pts}]} */
const BOX=2.45,RING=2.7;                                  // pół boku kratki, promień kółka
const CN=44,CR=3,CW=3.9,CH=3,CX0=(210-CN*CW)/2,STRIPS=[6.6,269.4];
const boxX=(col,j)=>14+col*46+13.5+j*8.2, TENSY=33, UNITY=43, digitX=d=>126+d*7.3;
function layout(sheet){
  const z=[],o=[];sheet.tasks.forEach((t,i)=>(t.t==="z"?z:o).push({i,no:i+1,max:t.pts}));
  const rows=Math.ceil(z.length/4),rh=8.4;let y=54;
  const L={closed:[],open:[],zband:null,oband:null,heads:[]};
  if(z.length){L.zband=y;y+=11.5;const used=Math.ceil(z.length/rows);for(let c=0;c<used;c++)L.heads.push({col:c,y});
    z.forEach((q,k)=>{const col=k/rows|0,r=k%rows;L.closed.push({...q,col,y:y+5+r*rh,xs:[0,1,2,3].map(j=>boxX(col,j))})});y+=5+rows*rh}
  if(o.length){L.oband=y;y+=8;o.forEach((q,k)=>{const n=Math.round(q.max*2)+1;L.open.push({...q,y:y+6+k*9.8,xs:Array.from({length:n},(_,m)=>44+m*11.6)})})}
  L.tens=Array.from({length:5},(_,d)=>digitX(d));L.units=Array.from({length:10},(_,d)=>digitX(d));
  return L;
}
/* ---- kod karty: trzy rzędy kwadracików na górze i na dole ---- */
function crc16(b){let c=0xFFFF;for(const x of b){const f=(c>>15&1)^x;c=c<<1&0xFFFF;if(f)c^=0x1021}return c}
const bits=(v,w)=>Array.from({length:w},(_,i)=>v>>(w-1-i)&1),int=b=>b.reduce((a,x)=>a*2+x,0);
const MASK=(()=>{let s=12345;return Array.from({length:CN*CR},()=>(s=s*1103515245+12345>>>0)>>>16&1)})();
function codeBits(sheet){
  const t=sheet.tasks,o=t.filter(q=>q.t==="o");
  const d=[...bits(VER_CODE,3),...bits(sheet.id,16),sheet.group,...bits(t.length,6),
    ...Array.from({length:MAXZ+MAXO},(_,i)=>t[i]&&t[i].t==="o"?1:0),
    ...Array.from({length:MAXO},(_,i)=>o[i]?Math.round(o[i].pts*2):0).flatMap(v=>bits(v,4))];
  const full=d.concat(bits(crc16(d),16));while(full.length<CN*CR)full.push(0);
  return full.map((x,i)=>x^MASK[i]);
}
const NDATA=3+16+1+6+MAXZ+MAXO+4*MAXO;
function parseCode(raw){
  const b=raw.map((x,i)=>x^MASK[i]),d=b.slice(0,NDATA);
  if(crc16(d)!==int(b.slice(NDATA,NDATA+16))||int(d.slice(0,3))!==VER_CODE||b.slice(NDATA+16).some(Boolean))return null;
  const id=int(d.slice(3,19)),group=d[19],n=int(d.slice(20,26)),types=d.slice(26,26+MAXZ+MAXO),tasks=[];let k=0;
  if(n<1||n>MAXZ+MAXO)return null;
  for(let i=0;i<n;i++){if(!types[i]){tasks.push({t:"z"});continue}const v=int(d.slice(26+MAXZ+MAXO+4*k,30+MAXZ+MAXO+4*k));k++;if(v<1||v>12)return null;tasks.push({t:"o",pts:v/2})}
  return{id,group,tasks};
}
const cellXY=i=>[CX0+(i%CN+.5)*CW,(i/CN|0)*CH+CH/2];
/* ---- rysunek ---- */
function drawSheet(pen,sheet,title,fill){
  const L=layout(sheet),B={b:1},dark="#23303d";
  CORNERS.forEach(([x,y])=>pen.rect(x-4.5,y-4.5,9,9));
  const code=codeBits(sheet);for(const y0 of STRIPS)code.forEach((v,i)=>{if(v){const[x,y]=cellXY(i);pen.rect(x-1.55,y0+y-1.15,3.1,2.3)}});
  let s=6;while(tw(title,s,1)>150&&s>3.6)s-=.1;pen.text(19,23.5,title,s,B);
  if(sheet.groups!==1)pen.text(194,24,"Grupa "+LETTERS[sheet.group],6,{b:1,a:"e"});
  pen.text(14,33,"KARTA ODPOWIEDZI",4.2,B);
  pen.text(14,42,"Klasa: ........................",4);
  pen.text(14,50,"Data: .........................",4);
  const circle=(x,y,on)=>pen.circ(x,y,RING,{f:on?"#1b2a6b":"",s:"#333",sw:.4});
  pen.text(78,31.5,"Numer ucznia",3.9,B);pen.text(78,35.6,"w dzienniku:",3.9,B);
  [[TENSY,L.tens,"dziesiątki",0],[UNITY,L.units,"jedności",1]].forEach(([y,xs,name,u])=>{pen.text(122,y+1.3,name,3.4,{a:"e"});
    xs.forEach((x,d)=>{pen.text(x,y-3.6,d,3.4,{a:"m"});circle(x,y,fill&&fill.number!=null&&(u?fill.number%10:fill.number/10|0)===d)})});
  const band=(y,a,b)=>{pen.rect(14,y,182,6.6,{f:dark});pen.text(16.5,y+4.7,a,4,{b:1,f:"#ffffff"});pen.text(193.5,y+4.7,b,3.4,{a:"e",f:"#ffffff"})};
  const box=(x,y,on)=>pen.rect(x-BOX,y-BOX,2*BOX,2*BOX,{f:on?"#1b2a6b":"#ffffff",s:"#333",sw:.4});
  if(L.zband!=null){band(L.zband,"Zadania zamknięte","Zamaluj całą kratkę. Pomyłka: otocz ją kółkiem i zamaluj inną.");
    L.heads.forEach(h=>[0,1,2,3].forEach(j=>pen.text(boxX(h.col,j),h.y+0.8,LETTERS[j],3.8,{a:"m",b:1})));
    L.closed.forEach(q=>{pen.text(q.xs[0]-5,q.y+1.4,q.no+".",4,{a:"e",b:1});q.xs.forEach((x,j)=>box(x,q.y,fill&&fill.answers&&fill.answers[q.i]===j))})}
  if(L.oband!=null){band(L.oband,"Wypełnia nauczyciel","punkty za zadania otwarte");
    L.open.forEach(q=>{pen.text(16,q.y+1.4,`Zad. ${q.no}`,4,B);pen.text(30,q.y+1.4,`/ ${nf(q.max)} p.`,3.4);
      q.xs.forEach((x,m)=>{pen.text(x,q.y-3.4,nf(m/2),3,{a:"m"});circle(x,q.y,fill&&fill.open&&fill.open[q.i]===m/2)})})}
}
function sheetPenA4(sheet,title,fill){const p=new Pen(210,297);drawSheet(p,sheet,title,fill);return p}

/* ---- odczyt ze zdjęcia. Zasada: nie zgadywać; wątpliwe miejsca trafiają do nauczyciela ---- */
const OUT_BOX=(()=>{const p=[];for(let k=-3;k<=3;k++){const t=k/3.4;p.push([t,-1],[t,1],[-1,t],[1,t])}return p})();
const OUT_RING=Array.from({length:24},(_,k)=>[Math.cos(k*Math.PI/12),Math.sin(k*Math.PI/12)]);
/* przesunięcie, przy którym wydrukowane obrysy całej grupy pól leżą najciemniej na tle papieru obok (wygięta kartka) */
function align(S,cells,shape,r){
  const pts=shape==="box"?OUT_BOX:OUT_RING,near=shape==="box"?r+.75:r+.75;let best=-1e9,bx=0,by=0;
  const score=(dx,dy)=>{let v=0;for(const[x,y]of cells)for(const[u,w]of pts)v+=S(x+dx+u*near,y+dy+w*near)-S(x+dx+u*r,y+dy+w*r);return v/(cells.length*pts.length)};
  for(let dy=-2.4;dy<=2.41;dy+=.4)for(let dx=-2.4;dx<=2.41;dx+=.4){const v=score(dx,dy)-1.5*Math.hypot(dx,dy);if(v>best){best=v;bx=dx;by=dy}}
  const ax=bx,ay=by;best=-1e9;
  for(let dy=-.3;dy<=.31;dy+=.1)for(let dx=-.3;dx<=.31;dx+=.1){const v=score(ax+dx,ay+dy);if(v>best){best=v;bx=ax+dx;by=ay+dy}}
  return{dx:bx,dy:by,contrast:best};
}
function cell(S,x,y,shape,r,black){
  const ring=[],rr=shape==="box"?r*1.7:r+1.5;
  for(const[u,w]of OUT_RING)ring.push(S(x+u*rr,y+w*rr));ring.sort((a,b)=>a-b);
  const paper=ring[17],span=Math.max(30,paper-black),thr=paper-.36*span;
  const inner=shape==="box"?r-.65:r-.7;let n=0,d=0,m=0;
  for(let j=-inner;j<=inner+.01;j+=.3)for(let i=-inner;i<=inner+.01;i+=.3){if(shape!=="box"&&i*i+j*j>inner*inner)continue;const v=S(x+i,y+j);n++;m+=v;if(v<thr)d++}
  /* tusz poza polem: kółko skreślające, krzyżyk, niedbałe zamalowanie */
  let out=0,N=0;const pts=shape==="box"?OUT_BOX:OUT_RING;
  for(const e of[r+.95,r+1.35]){for(const[u,w]of pts){N++;if(S(x+u*e,y+w*e)<paper-.28*span)out++}}
  return{fill:d/n,m:(paper-m/n)/span,out:out/N};
}
/* stan rzędu: ok (jedno pewne pole), blank, multi, unsure (ślad, skreślenie), lost (nie widać pól) */
function judgeRow(S,xs,y,shape,black){
  const r=shape==="box"?BOX:RING,a=align(S,xs.map(x=>[x,y]),shape,r);
  const c=xs.map(x=>cell(S,x+a.dx,y+a.dy,shape,r,black));
  if(a.contrast<10)return{why:"lost",pick:-1,guess:-1,off:a};
  const full=[],odd=[],ring=[];
  c.forEach((q,i)=>{if(q.fill>=.55)full.push(i);else if(q.fill>.1||q.m>.2)odd.push(i);if(q.out>=(q.fill>=.55?.3:.1))ring.push(i)});
  let why=full.length>1?"multi":odd.length||ring.length?"unsure":full.length?"ok":"blank";
  const clean=full.filter(i=>!ring.includes(i)),guess=why==="ok"||why==="blank"?-1:clean.length===1?clean[0]:-1;
  return{why,pick:why==="ok"?full[0]:-1,guess,off:a};
}
function crop(S,x0,y0,w,h,k,off){const o=new Uint8ClampedArray((w*k|0)*(h*k|0)),W=w*k|0,H=h*k|0;for(let j=0;j<H;j++)for(let i=0;i<W;i++)o[j*W+i]=S(x0+off.dx+i/k,y0+off.dy+j/k);return{w:W,h:H,d:o}}
function readCode(S){
  for(const y0 of STRIPS){
    for(const dy of[0,-.5,.5,-1,1])for(const dx of[0,-.6,.6,-1.2,1.2]){
      const v=Array.from({length:CN*CR},(_,i)=>{const[x,y]=cellXY(i),X=x+dx,Y=y0+y+dy;return(S(X,Y)+S(X-.6,Y)+S(X+.6,Y)+S(X,Y-.4)+S(X,Y+.4))/5});
      const s=v.slice().sort((a,b)=>a-b),lo=s[8],hi=s[s.length-12];if(hi-lo<40)continue;
      const c=parseCode(v.map(x=>x<(lo+hi)/2?1:0));if(c)return c}}
  return null;
}
function readFields(S,sheet){
  const L=layout(sheet),black=(([x,y])=>(S(x,y)+S(x-2,y)+S(x+2,y)+S(x,y-2)+S(x,y+2))/5)(CORNERS[0]);
  const t=judgeRow(S,L.tens,TENSY,"ring",black),u=judgeRow(S,L.units,UNITY,"ring",black);
  const okNum=u.why==="ok"&&(t.why==="ok"||t.why==="blank"),number=okNum?(t.pick>0?t.pick:0)*10+u.pick:null;
  const out={number:number||null,numberDoubt:!number,answers:{},open:{},why:{},guess:{},crops:{}};
  if(out.numberDoubt)out.crops.num=crop(S,74,26,124,22,5,{dx:0,dy:0});
  L.closed.forEach(q=>{const j=judgeRow(S,q.xs,q.y,"box",black);out.answers[q.i]=j.pick;out.why[q.i]=j.why;out.guess[q.i]=j.guess;
    if(j.why!=="ok")out.crops[q.i]=crop(S,q.xs[0]-9,q.y-4.6,38,9.2,8,j.off)});
  L.open.forEach(q=>{const j=judgeRow(S,q.xs,q.y,"ring",black);out.open[q.i]=j.why==="ok"?j.pick/2:null;out.why[q.i]=j.why;out.guess[q.i]=j.guess<0?null:j.guess/2;
    if(j.why!=="ok")out.crops[q.i]=crop(S,40,q.y-6,Math.min(156,q.xs.length*11.6+2),10,6,j.off)});
  return out;
}
function readSheet(g,w,h){
  const k=Math.max(1,Math.round(Math.max(w,h)/1000)),[sg,sw,sh]=shrink(g,w,h,k),bin=binarize(sg,sw,sh);let seen=false;
  const refine=p=>{const cx=(p.x+.5)*k-.5,cy=(p.y+.5)*k-.5,r=Math.ceil(p.s*k*.85);let lo=255,hi=0;const x0=Math.max(0,cx-r|0),x1=Math.min(w-1,cx+r|0),y0=Math.max(0,cy-r|0),y1=Math.min(h-1,cy+r|0);
    for(let y=y0;y<=y1;y+=2)for(let x=x0;x<=x1;x+=2){const v=g[y*w+x];if(v<lo)lo=v;if(v>hi)hi=v}
    const thr=(lo+hi)/2,r2=p.s*k*.72;let n=0,sx=0,sy=0;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(g[y*w+x]<thr&&Math.abs(x-cx)<r2&&Math.abs(y-cy)<r2){n++;sx+=x;sy+=y}
    return n?[sx/n,sy/n]:[cx,cy]};
  for(let pass=0;pass<2;pass++){
    const es=Math.max(3,Math.round(Math.max(sw,sh)*.007)),P=pass?blobs(erode(bin,sw,sh,es),sw,sh,es-1):blobs(bin,sw,sh,0);
    for(const{q,r}of quads(P)){
      let full=null;for(let rot=0;rot<4;rot++){
        if((rot%2?1/r:r)>1.15)continue;
        full=full||q.map(pass?p=>[(p.x+.5)*k-.5,(p.y+.5)*k-.5]:refine);
        const H=homography(CORNERS,[0,1,2,3].map(i=>full[(i+rot)%4]));if(!H)continue;seen=true;
        const S=sampler(g,w,h,H),code=readCode(S);if(!code)continue;
        return{ok:true,...code,...readFields(S,code)};
      }
    }
  }
  return{ok:false,why:seen?"blur":"corners"};
}
function toGray(d,w,h){const g=new Uint8Array(w*h);for(let i=0,j=0;i<g.length;i++,j+=4)g[i]=d[j]*77+d[j+1]*150+d[j+2]*29>>8;return g}
if(typeof document==="undefined"&&typeof self!=="undefined"&&typeof importScripts==="function")
  self.onmessage=e=>{const{buf,w,h}=e.data;let r;try{r=readSheet(toGray(new Uint8ClampedArray(buf),w,h),w,h)}catch(x){r={ok:false,why:String(x)}}self.postMessage(r)};
