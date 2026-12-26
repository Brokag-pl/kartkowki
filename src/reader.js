/* Geometria karty, kod w ramce i czytnik. Bez DOM – ten sam plik działa w stronie i w Web Workerze.
   Jednostki: karta 210x297 (druk A5 = skala 0,7071). Zmiana geometrii wymaga nowego numeru FMT,
   bo wydrukowane karty muszą dać się czytać zawsze. */
"use strict";
const FMT=1,NB=82,CORNERS=[[12,12],[198,12],[198,285],[12,285]];
const DASH={t:.85,s:1.8,l:4.2};           // grubość, krótka, długa
/* k = liczba odpowiedzi w zadaniu zamkniętym; cztery stoją gęściej i zaczynają się bardziej w lewo */
const digX=d=>127+d*7.3,optX=(j,k)=>k===4?80.8+j*29.8:100+j*33.2,ptX=m=>154.5+m*9.2,TENS_Y=39.9,UNIT_Y=49.3;
const BOTTOM=279.2;

/* ---- układ karty ---- */
const CL=[];for(const n of[5,10,20])for(let a=1;a<=n;a++)for(let b=0;b<=n-a;b++){if(!b&&a<n)continue;CL.push([n,[a,b,n-a-b]])}
const OL=[null];for(let p=0;p<=5;p++)for(let v=0;v<=5-p;v++)OL.push([p,v,5-p-v]);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
/* dowolne liczby zadań (5–20 zamkniętych, 0–5 otwartych; otwarte zajmuje miejsce dwóch): układy spoza CL i OL.
   Dostają fmt 2 i 3, a numer układu idzie w polach cl i ol. CL i OL zostają, bo wydrukowane karty muszą się czytać. */
const CX=[];for(let k=0;k<=5;k++)for(const o of k?[].concat(...Array.from({length:k+1},(_,p)=>Array.from({length:k-p+1},(_,v)=>[p,v,k-p-v]))):[null])
  for(let n=5;n<=20-2*k;n++)for(let a=1;a<=n;a++)for(let b=0;b<=n-a;b++){if(!b&&a<n)continue;CX.push([n,[a,b,n-a-b],o])}
const CXI=new Map(CX.map((x,i)=>[JSON.stringify(x),i]));
function layoutOf(c){
  const gs=c.g.filter(Boolean),os=c.o?[0,1,2].filter(t=>c.o[t]):[],hc=6.8,ho=t=>t===0&&c.ex?11:6.8;
  const no=c.o?c.o[0]+c.o[1]+c.o[2]:0;
  let fixed=52.9+7+(gs.length-1)*.8+gs.length*hc;
  if(c.o)fixed+=1.4+7+(os.length-1)*.6+os.reduce((s,t)=>s+ho(t),0);
  let rh=7.7,oh=17.2,sp=BOTTOM-fixed-c.n*rh-no*oh;
  const take=(k,cur,max)=>{const d=Math.max(0,Math.min(max-cur,sp/k));sp-=d*k;return cur+d};
  rh=take(c.n,rh,9);if(no)oh=take(no,oh,21);rh=take(c.n,rh,12);
  let y=52.9;const L={rh,oh,band1:y,heads:[],rows:[],band2:null,oheads:[],orows:[]};y+=7;
  gs.forEach((k,i)=>{if(i)y+=.8;L.heads.push({y,h:hc});y+=hc;for(let j=0;j<k;j++){L.rows.push({y,c:y+rh/2+.1,first:!j});y+=rh}});
  if(c.o){y+=1.4;L.band2=y;y+=7;os.forEach((t,i)=>{if(i)y+=.6;L.oheads.push({y,h:ho(t),t});y+=ho(t);
    for(let j=0;j<c.o[t];j++){L.orows.push({y,by:y+oh-3.4,first:!j});y+=oh}})}
  L.end=y;return L;
}

/* ---- kod w ramce: 82 bity na każdym boku ---- */
function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const PN=[11,23,37,53].map(s=>{const r=rng(s*7919);return Array.from({length:NB},()=>r()<.5?0:1)});
function crc14(b){let c=0x2A5B;for(const x of b){const f=(c>>13&1)^x;c=c<<1&0x3FFF;if(f)c^=0x0805}return c}
const F=[["fmt",2],["num",10],["ver",1],["cl",9],["ol",5],["ex",1],["k1",16],["k2",16],["uid",8]];
/* nowy format (4 odpowiedzi albo wielokrotny wybór): jedno słowo 82 bitów nie mieści klucza, więc są dwa.
   Słowo A jest na górze i dole, słowo B po bokach; fmt=0 odróżnia je od starych kartek. Klucz przy wielokrotnym
   wyborze to maska dobrych odpowiedzi (1 = A, 2 = B, 4 = C, 8 = D). Jeden bit zostaje wolny. */
const NG=[];for(let n=5;n<=20;n++)for(let a=1;a<=n;a++)for(let b=0;b<=n-a;b++){if(!b&&a<n)continue;NG.push([n,[a,b,n-a-b]])}
const OC=[null];for(let s=1;s<=5;s++)for(let p=0;p<=s;p++)for(let v=0;v<=s-p;v++)OC.push([p,v,s-p-v]);
const ext=p=>p.k===4||!!p.m,radix=(k,m)=>BigInt(m?(1<<k)-1:k),HALF=54;
const bin=(v,w)=>{const o=[];for(let i=w-1;i>=0;i--)o.push(Number(BigInt(v)>>BigInt(i)&1n));return o};
const num=b=>b.reduce((a,x)=>a*2+x,0),big=b=>b.reduce((a,x)=>a*2n+BigInt(x),0n),seal=b=>b.concat(bin(crc14(b),14));
function encode2(p){
  const k=p.k||3,m=p.m?1:0,R=radix(k,m),ng=NG.findIndex(c=>c[0]===p.n&&same(c[1],p.g)),o=OC.findIndex(x=>same(x,p.o||null));
  if(ng<0||o<0||p.num<1||p.num>1023||p.key.length!==p.n||p.key.some(x=>!(x>=m&&x<m+Number(R))))throw Error("Nieprawidłowy układ karty");
  let key=0n;for(let i=0;i<20;i++)key=key*R+BigInt(i<p.n?p.key[i]-m:0);
  const body=[...bin(p.uid&255,8),k===4?1:0,m,p.ex?1:0,...bin(ng,11),...bin(o,6),...bin(key,79),0];
  return[0,1].flatMap(h=>seal([0,0,h,...bin(p.num,10),p.ver,...body.slice(h*HALF,h*HALF+HALF)]));
}
/* jedno słowo: {part,num,ver,body,bits} albo null */
function word(b){
  const d=b.slice(0,NB-14);if(d[0]||d[1]||crc14(d)!==num(b.slice(NB-14,NB)))return null;
  return{part:d[2],num:num(d.slice(3,13)),ver:d[13],body:d.slice(14),bits:b};
}
function join(A,B){
  if(!A||!B||A.part!==0||B.part!==1||A.num!==B.num||A.ver!==B.ver||!A.num)return null;
  const d=A.body.concat(B.body),k=d[8]?4:3,m=d[9],R=radix(k,m),ng=NG[num(d.slice(11,22))],o=OC[num(d.slice(22,28))];
  if(!ng||o===undefined||k===3&&!m||d[107])return null;
  let x=big(d.slice(28,107));const key=[];for(let i=0;i<20;i++){key.unshift(Number(x%R));x/=R}
  const[n,g]=ng;if(x||key.slice(n).some(Boolean))return null;
  const p={num:A.num,ver:A.ver,n,g,o,ex:!!d[10],key:key.slice(0,n).map(v=>v+m),uid:num(d.slice(0,8))};
  if(k===4)p.k=4;if(m)p.m=1;return p;
}
/* bity każdego z czterech boków */
const sidesOf=e=>[0,1,2,3].map(s=>e.length>NB?e.slice(s%2*NB,s%2*NB+NB):e);
function encode(p){
  if(ext(p))return encode2(p);
  const k=p.key.concat(Array(20-p.key.length).fill(0)),t=a=>a.reduce((s,x)=>s*3+x,0);
  let fmt=FMT,cl=CL.findIndex(c=>c[0]===p.n&&same(c[1],p.g)),ol=OL.findIndex(o=>same(o,p.o||null));
  if(cl<0||ol<0){const i=CXI.get(JSON.stringify([p.n,p.g,p.o||null]));if(i!==undefined){fmt=2+(i>>14);cl=i>>5&511;ol=i&31}}
  const v={fmt,num:p.num,ver:p.ver,cl,ol,ex:p.ex?1:0,k1:t(k.slice(0,10)),k2:t(k.slice(10)),uid:p.uid&255};
  if(v.cl<0||v.ol<0||p.num<1||p.num>1023)throw Error("Nieprawidłowy układ karty");
  const b=[];for(const[n,w]of F)for(let i=w-1;i>=0;i--)b.push(v[n]>>i&1);
  const c=crc14(b);for(let i=13;i>=0;i--)b.push(c>>i&1);return b;
}
function decode(b){
  if(b.length>NB)return join(word(b.slice(0,NB)),word(b.slice(NB)));
  const d=b.slice(0,NB-14);let c=0;for(let i=NB-14;i<NB;i++)c=c*2+b[i];if(crc14(d)!==c)return null;
  const v={};let i=0;for(const[n,w]of F){v[n]=0;for(let j=0;j<w;j++)v[n]=v[n]*2+d[i++]}
  const x=v.fmt===FMT?CL[v.cl]&&v.ol<OL.length&&[...CL[v.cl],OL[v.ol]]:v.fmt>FMT&&CX[(v.fmt-2)*16384+v.cl*32+v.ol];
  if(!x||!v.num||v.k1>=59049||v.k2>=59049)return null;
  const t=x=>{const a=[];for(let j=0;j<10;j++){a.unshift(x%3);x=Math.floor(x/3)}return a},[n,g,o]=x,k=t(v.k1).concat(t(v.k2));
  if(k.slice(n).some(Boolean))return null;
  return{num:v.num,ver:v.ver,n,g,o,ex:!!v.ex,key:k.slice(0,n),uid:v.uid};
}
/* boki zgodnie z ruchem wskazówek zegara: [x0,y0,dx,dy], oś normalna na zewnątrz */
const M0=20.2,M1=189.8,N0=20.2,N1=276.8,PX=(M1-M0)/(NB-1),PY=(N1-N0)/(NB-1);
const SIDES=[[M0,9.9,PX,0,PX],[200.1,N0,0,PY,PY],[M1,287.1,-PX,0,PX],[9.9,N1,0,-PY,PY]];
function dashes(bits){
  const o=[],sb=sidesOf(bits);SIDES.forEach(([x,y,dx,dy],s)=>{for(let i=0;i<NB;i++){const L=sb[s][i]^PN[s][i]?DASH.l:DASH.s,cx=x+dx*i,cy=y+dy*i;
    o.push(dx?[cx-DASH.t/2,cy-L/2,DASH.t,L]:[cx-L/2,cy-DASH.t/2,L,DASH.t])}});return o;
}

/* ---- szukanie rogów (na pomniejszonym obrazie) ---- */
function shrink(g,w,h,k){
  if(k===1)return[g,w,h];const W=w/k|0,H=h/k|0,o=new Uint8Array(W*H),kk=k*k;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(let j=0;j<k;j++){let p=(y*k+j)*w+x*k;for(let i=0;i<k;i++)s+=g[p++]}o[y*W+x]=s/kk}
  return[o,W,H];
}
let _I=null,_st=null;
function binarize(g,w,h){
  const n=(w+1)*(h+1);if(!_I||_I.length<n)_I=new Int32Array(n);const I=_I,W=w+1;I.fill(0,0,W);
  for(let y=0;y<h;y++){let r=0;I[(y+1)*W]=0;for(let x=0;x<w;x++){r+=g[y*w+x];I[(y+1)*W+x+1]=I[y*W+x+1]+r}}
  const R=Math.round(Math.max(w,h)/16),b=new Uint8Array(w*h);
  for(let y=0;y<h;y++){const y0=Math.max(0,y-R)*W,y1=Math.min(h,y+R+1)*W,hh=(y1-y0)/W;for(let x=0;x<w;x++){const x0=x>R?x-R:0,x1=x+R+1<w?x+R+1:w;
    if(g[y*w+x]*(x1-x0)*hh<(I[y1+x1]-I[y0+x1]-I[y1+x0]+I[y0+x0])*.7)b[y*w+x]=1}}
  return b;
}
function erode(b,w,h,s){
  const W=w+1,I=new Int32Array(W*(h+1)),o=new Uint8Array(w*h),r=s>>1,need=(2*r+1)**2*.96;
  for(let y=0;y<h;y++){let q=0;for(let x=0;x<w;x++){q+=b[y*w+x];I[(y+1)*W+x+1]=I[y*W+x+1]+q}}
  for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++)if(I[(y+r+1)*W+x+r+1]-I[(y-r)*W+x+r+1]-I[(y+r+1)*W+x-r]+I[(y-r)*W+x-r]>=need)o[y*w+x]=1;
  return o;
}
function blobs(bin,w,h,add){
  const out=[],b=bin.slice();if(!_st||_st.length<w*h)_st=new Int32Array(w*h);const st=_st;
  for(let p=0;p<w*h;p++){if(!b[p])continue;
    let n=0,sx=0,sy=0,x0=w,x1=0,y0=h,y1=0,top=0;st[top++]=p;b[p]=0;
    while(top){const q=st[--top],x=q%w,y=(q-x)/w;n++;sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      if(x>0&&b[q-1]){b[q-1]=0;st[top++]=q-1}if(x<w-1&&b[q+1]){b[q+1]=0;st[top++]=q+1}
      if(y>0&&b[q-w]){b[q-w]=0;st[top++]=q-w}if(y<h-1&&b[q+w]){b[q+w]=0;st[top++]=q+w}}
    const bw=x1-x0+1,bh=y1-y0+1;
    if(n>(add?3:20)&&n<w*h*.02&&bw/bh>.5&&bw/bh<2&&n/(bw*bh)>.5)out.push({x:sx/n,y:sy/n,s:Math.sqrt(n)+add});
  }
  /* prawdziwy róg ma dookoła biały papier: takie kandydatury mają pierwszeństwo przed wzorem blatu (kratka, klawiatura) */
  for(const p of out){let c=0;for(let k=0;k<16;k++){const x=Math.round(p.x+.86*p.s*Math.cos(k*Math.PI/8)),y=Math.round(p.y+.86*p.s*Math.sin(k*Math.PI/8));if(x<0||y<0||x>=w||y>=h||!bin[y*w+x])c++}p.c=c>=12}
  out.sort((p,q)=>q.s-p.s);const a=out.filter(p=>p.c).slice(0,22);return a.concat(out.filter(p=>!p.c).slice(0,28-a.length)).sort((p,q)=>q.s-p.s);
}
function quads(P){
  const n=P.length,out=[],d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){if(P[b].s<P[a].s*.45)break;for(let c=b+1;c<n;c++){if(P[c].s<P[a].s*.45)break;for(let e=c+1;e<n;e++){if(P[e].s<P[a].s*.45)break;
    const q=[P[a],P[b],P[c],P[e]],cx=(q[0].x+q[1].x+q[2].x+q[3].x)/4,cy=(q[0].y+q[1].y+q[2].y+q[3].y)/4;
    q.forEach(p=>p.a=Math.atan2(p.y-cy,p.x-cx));q.sort((p,r)=>p.a-r.a);
    const L=[0,1,2,3].map(i=>d(q[i],q[(i+1)%4])),A=(L[0]+L[2])/2,B=(L[1]+L[3])/2,s=(P[a].s+P[b].s+P[c].s+P[e].s)/4,k=Math.sqrt(A*B)/s;
    if(k<14||k>42)continue;                                   // idealnie 25
    if(Math.min(L[0],L[2])<A*.6||Math.min(L[1],L[3])<B*.6)continue;
    const r=A/B;if(r<.33||r>3)continue;
    let ok=true;for(let i=0;i<4;i++){const u=q[i],v=q[(i+1)%4],z=q[(i+2)%4];if((v.x-u.x)*(z.y-v.y)-(v.y-u.y)*(z.x-v.x)<=0)ok=false}
    if(ok){const m=(a,b)=>Math.abs(Math.log(a/b)),w=q.map(p=>p.s);out.push({q:q.slice(),r,bad:Math.min(m(r,.681),m(r,1.468))+.7*m(k,25)+.5*m(L[0],L[2])+.5*m(L[1],L[3])+.4*m(Math.max(...w),Math.min(...w))})}
  }}}
  return out.sort((p,q)=>p.bad-q.bad).slice(0,60);
}
function homography(src,dst){
  const M=[];src.forEach(([x,y],i)=>{const[u,v]=dst[i];M.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])});
  for(let c=0;c<8;c++){let p=c;for(let r=c+1;r<8;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;[M[c],M[p]]=[M[p],M[c]];
    if(Math.abs(M[c][c])<1e-9)return null;
    for(let r=0;r<8;r++)if(r!==c){const f=M[r][c]/M[c][c];for(let k=c;k<9;k++)M[r][k]-=f*M[c][k]}}
  return M.map((r,i)=>r[8]/r[i]);
}
function sampler(g,w,h,H){
  const[a,b,c,d,e,f,p,q]=H;
  return(x,y)=>{const z=p*x+q*y+1,u=(a*x+b*y+c)/z,v=(d*x+e*y+f)/z,i=Math.floor(u),j=Math.floor(v);
    if(i<0||j<0||i>=w-1||j>=h-1)return 255;const s=u-i,t=v-j,k=j*w+i;
    return(g[k]*(1-s)+g[k+1]*s)*(1-t)+(g[k+w]*(1-s)+g[k+w+1]*s)*t};
}
function structure(S){ // czy przy rogach widać rytm kresek (0..1)
  let ok=0,n=0;for(const[x,y,dx,dy]of SIDES)for(const i of[0,1,2,3,NB-5,NB-4,NB-3,NB-2]){n++;
    if(S(x+dx*(i+.5),y+dy*(i+.5))-S(x+dx*i,y+dy*i)>14&&S(x+dx*(i+.5),y+dy*(i+.5))-S(x+dx*(i+1),y+dy*(i+1))>14)ok++}
  return ok/n;
}
/* odczyt boku z lokalnym dopasowaniem (wygięty papier) */
function readSide(S,s){
  const[x0,y0,dx,dy,P]=SIDES[s],tx=dx/P,ty=dy/P,nx=-ty,ny=tx; // styczna i normalna
  const at=(i,a,n)=>S(x0+tx*(i*P+a)+nx*n,y0+ty*(i*P+a)+ny*n);
  const As=[-.9,-.6,-.3,0,.3,.6,.9],Ns=[-1.2,-.8,-.4,0,.4,.8,1.2],m=As.length*Ns.length,sc=new Float32Array(NB*m);
  for(let i=0;i<NB;i++)for(let a=0,k=0;a<As.length;a++)for(let b=0;b<Ns.length;b++,k++)
    sc[i*m+k]=at(i,As[a]+P/2,Ns[b])-(at(i,As[a],Ns[b]-.6)+at(i,As[a],Ns[b]+.6))/2-.6*(Math.abs(As[a])+Math.abs(Ns[b]));
  const bits=new Float32Array(NB),off=[],con=new Float32Array(NB),blk=[];
  for(let i=0;i<NB;i++){
    let best=-1e9,bk=0;for(let k=0;k<m;k++){let v=0;for(let j=Math.max(0,i-5);j<=Math.min(NB-1,i+5);j++)v+=sc[j*m+k];if(v>best){best=v;bk=k}}
    const a=As[bk/Ns.length|0],b=Ns[bk%Ns.length],w1=(at(i,a-P/2,b)+at(i,a-P/2,b-1.6)+at(i,a-P/2,b+1.6))/3,w2=(at(i,a+P/2,b)+at(i,a+P/2,b-1.6)+at(i,a+P/2,b+1.6))/3;
    const W=(w1+w2)/2,B=(at(i,a,b)*2+at(i,a,b-.5)+at(i,a,b+.5))/4,E=(at(i,a,b-1.65)+at(i,a,b+1.65))/2;
    con[i]=Math.min(w1,w2)-B;off.push([a,b,best/11]);blk.push(B);
    bits[i]=W-B>1?Math.max(-1,Math.min(1,2*(W-E)/(W-B)-1)):0;
  }
  const med=Array.from(con).sort((p,q)=>p-q)[NB*.6|0];let good=0;
  for(let i=0;i<NB;i++){if(con[i]<Math.max(12,med*.45))bits[i]=0;else good++;if(PN[s][i])bits[i]=-bits[i]}
  const D=off.map(([a,b])=>[tx*a+nx*b,ty*a+ny*b]);
  return{bits,good:good/NB,med,D,blk:blk.sort((p,q)=>p-q)[NB>>2]};
}
const SUB=[[0,1,2,3],[0],[1],[2],[3],[0,1,2],[0,1,3],[0,2,3],[1,2,3],[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
function decodeFrame(R){return decodeOld(R)||decodeNew(R)}
/* słowo z pary boków (0: góra i dół, 1: lewy i prawy) */
function readWord(R,h){
  const C=new Map(),pair=[R[h],R[h+2]];
  for(const sub of[[h,h+2],[h],[h+2]]){
    const v=new Float32Array(NB);let zero=0;for(const s of sub)for(let i=0;i<NB;i++)v[i]+=R[s].bits[i];
    for(let i=0;i<NB;i++)if(!v[i])zero++;if(zero>3)continue;
    const w=word(Array.from(v,x=>x>0?1:0));if(!w||w.part!==h)continue;const k=w.bits.join("");if(C.has(k)){C.get(k).hits++;continue}
    let ok=0,n=0,sides=0;for(const r of pair){let a=0,m=0;for(let i=0;i<NB;i++)if(Math.abs(r.bits[i])>.5){m++;if(r.bits[i]>0===!!w.bits[i])a++}ok+=a;n+=m;if(m>=NB*.6&&a>=m*.96)sides++}
    if(n<NB*.6||ok/n<=.82)continue;C.set(k,{w,sides,hits:1});
  }
  const c=[...C.values()].sort((a,b)=>b.sides-a.sides||b.hits-a.hits);
  return!c.length||c[1]&&c[1].sides>=c[0].sides||!c[0].sides&&c[0].hits<2?null:c[0].w;
}
function decodeNew(R){return join(readWord(R,0),readWord(R,1))}
function decodeOld(R){
  if(R.filter(r=>r.good>.3).length<1)return null;
  /* Suma kontrolna (14 bitów) przy wielu próbach czasem przepuszcza zły kod. Dlatego sprawdzamy wszystkie zestawy boków: różne wyniki albo sprzeciw pozostałych boków = brak odczytu. */
  const C=new Map();
  for(const sub of SUB){
    const v=new Float32Array(NB);let zero=0;for(const s of sub)for(let i=0;i<NB;i++)v[i]+=R[s].bits[i];
    for(let i=0;i<NB;i++)if(!v[i])zero++;if(zero>3)continue;
    const p=decode(Array.from(v,x=>x>0?1:0));if(!p)continue;const e=encode(p),k=e.join("");if(C.has(k)){C.get(k).hits++;continue}
    let ok=0,n=0,sides=0;for(const r of R){let a=0,m=0;for(let i=0;i<NB;i++)if(Math.abs(r.bits[i])>.5){m++;if(r.bits[i]>0===!!e[i])a++}ok+=a;n+=m;if(m>=NB*.6&&a>=m*.96)sides++}
    if(n<NB*.8||ok/n<=.78)continue;
    let opp=0;for(let i=0;i<NB;i++){let f=0,g=0;for(const r of R)if(Math.abs(r.bits[i])>.5)r.bits[i]>0===!!e[i]?f++:g++;if(g>=2&&g>f)opp++}
    C.set(k,{p,sides,opp,hits:1});
  }
  const c=[...C.values()].sort((a,b)=>b.sides-a.sides||b.hits-a.hits);
  if(!c.length||c[1]&&c[1].sides>=c[0].sides||c[0].opp>(c[0].sides>1?12:3)||c[0].hits<2||(c[0].hits<3&&c[0].opp))return null;
  return c[0].p;
}
/* ---- kółka ---- */
/* przesunięcia kresek służą do korekty położenia kółek tylko tam, gdzie kreski zgadzają się z odczytanym kodem (nie są zabazgrane) */
function trust(R,p){
  const es=sidesOf(encode(p));return R.map((r,s)=>{const e=es[s],D=r.D.map((d,i)=>{let n=0,k=0;for(let j=Math.max(0,i-5);j<=Math.min(NB-1,i+5);j++){k++;if(Math.abs(r.bits[j])>.4&&r.bits[j]>0===!!e[j])n++}return n>=k*.8?d:null});
    let last=null;for(let i=0;i<NB;i++)D[i]?last=D[i]:D[i]=last;last=[0,0];for(let i=NB-1;i>=0;i--)D[i]?last=D[i]:D[i]=last;return{...r,D}});
}
function warpBy(S,R){
  const u=(v,a,b)=>Math.max(0,Math.min(NB-1,Math.round((v-a)/(b-a)*(NB-1))));
  return(x,y)=>{const T=R[0].D[u(x,M0,M1)],B=R[2].D[NB-1-u(x,M0,M1)],r=R[1].D[u(y,N0,N1)],l=R[3].D[NB-1-u(y,N0,N1)],s=(x-9.9)/190.2,t=(y-9.9)/277.2;
    return[x+l[0]*(1-s)+r[0]*s+T[0]*(1-t)+B[0]*t,y+l[1]*(1-s)+r[1]*s+T[1]*(1-t)+B[1]*t]};
}
/* Papier bywa wybrzuszony w środku, czego ramka nie widzi. Dlatego szukamy wszystkich wydrukowanych okręgów (±3,2 jednostki)
   i dopasowujemy do nich gładką poprawkę dla całej kartki. Okręgi zamazane albo pomylone z tekstem odpadają jako odstające. */
function fitRings(S,W,pts){
  const found=[];
  for(const[x,y]of pts){const[cx,cy]=W(x,y);let b=-1e9,bx=0,by=0,raw=0;
    const at=(dx,dy,step)=>{let v=0;for(let k=0;k<20;k+=step)v+=S(cx+dx+3.5*COS[k],cy+dy+3.5*SIN[k])-S(cx+dx+2.6*COS[k],cy+dy+2.6*SIN[k]);v*=step/20;const t=v-2*Math.hypot(dx,dy);if(t>b){b=t;bx=dx;by=dy;raw=v}};
    for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++)at(i*.4,j*.4,2);
    const ax=bx,ay=by;b=-1e9;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)at(ax+i*.15,ay+j*.15,1);
    found.push({x,y,dx:bx,dy:by,v:raw})}
  const med=found.map(f=>f.v).sort((p,q)=>p-q)[found.length>>1],F=found.filter(f=>f.v>Math.max(15,.6*med)&&Math.abs(f.dx)<3.3&&Math.abs(f.dy)<3.3);
  if(F.length<14)return W;
  const basis=(x,y)=>{const u=(x-145)/50,v=(y-160)/120;return[1,u,v,u*u,u*v,v*v,v*v*v,u*v*v]},n=8,ridge=[0,.05,.05,1,.5,.3,.5,1];
  F.forEach(f=>{f.b=basis(f.x,f.y);f.w=1});let cx=null,cy=null;
  for(let it=0;it<6;it++){
    const M=Array.from({length:n},()=>new Array(n+2).fill(0));
    for(const f of F)for(let i=0;i<n;i++){const a=f.w*f.b[i];for(let j=0;j<n;j++)M[i][j]+=a*f.b[j];M[i][n]+=a*f.dx;M[i][n+1]+=a*f.dy}
    for(let i=0;i<n;i++)M[i][i]+=ridge[i]+1e-6;
    for(let c=0;c<n;c++)for(let r=0;r<n;r++)if(r!==c){const q=M[r][c]/M[c][c];for(let k=c;k<n+2;k++)M[r][k]-=q*M[c][k]}
    cx=M.map((r,i)=>r[n]/r[i]);cy=M.map((r,i)=>r[n+1]/r[i]);
    const lim=[3,2,1.4,1,.8,.8][it];for(const f of F){const e=Math.hypot(f.dx-f.b.reduce((a,b,i)=>a+b*cx[i],0),f.dy-f.b.reduce((a,b,i)=>a+b*cy[i],0))/lim;f.w=e<1?(1-e*e)**2:0}
  }
  if(F.filter(f=>f.w>.3).length<Math.max(12,.6*F.length))return W;   // okręgi się nie zgadzają: zostaje sama ramka
  return(x,y)=>{const b=basis(x,y),[a,c]=W(x,y);let dx=0,dy=0;for(let i=0;i<n;i++){dx+=b[i]*cx[i];dy+=b[i]*cy[i]}return[a+dx,c+dy]};
}
/* Zasada: czytnik nigdy nie zgaduje. Rząd dostaje stan:
   ok – dokładnie jedno wyraźnie zamalowane kółko, reszta czysta; blank – wszystkie czyste;
   multi – więcej niż jedno; faint – krzyżyk, blady ślad, wymazane, częściowo zamalowane;
   stray – kreski wychodzą poza kółko (np. przekreślone); lost – nie widać wydrukowanych kółek. */
const LINE=.17,SOFT=.035;
const COS=[],SIN=[];for(let k=0;k<20;k++){COS.push(Math.cos(k*Math.PI/10));SIN.push(Math.sin(k*Math.PI/10))}
/* quest: gdzie szukać kresek wychodzących z kółka; true = wszędzie poza prawą stroną (tam jest tekst), 2 = tylko z boków (nad kółkami są cyfry) */
function bubbles(S,W,y,xs,black,quest){
  const C=xs.map(x=>W(x,y));let bo=[0,0],bs=-1e9;
  // dopasowanie do wydrukowanych okręgów (wygięty papier)
  for(let dy=-1.2;dy<=1.21;dy+=.4)for(let dx=-1.2;dx<=1.21;dx+=.4){let v=0;for(const[cx,cy]of C)for(let k=0;k<20;k+=2)v+=S(cx+dx+3.5*COS[k],cy+dy+3.5*SIN[k])-S(cx+dx+2.6*COS[k],cy+dy+2.6*SIN[k]);
    v=v/C.length/10-1.2*Math.hypot(dx,dy);if(v>bs){bs=v;bo=[dx,dy]}}
  let ringMin=1;
  const f=C.map(([a,b])=>{const cx=a+bo[0],cy=b+bo[1],ring=[];let edge=0;for(let k=0;k<20;k++){ring.push(S(cx+3.6*COS[k],cy+3.6*SIN[k]));edge+=S(cx+2.6*COS[k],cy+2.6*SIN[k])/20}
    const paper=ring.slice().sort((p,q)=>p-q)[14],span=Math.max(20,paper-black),thr=paper-.38*span;let n=0,d=0,m=0,st=0;
    for(let j=-1.8;j<=1.81;j+=.3)for(let i=-1.8;i<=1.81;i+=.3)if(i*i+j*j<=3.3){const v=S(cx+i,cy+j);n++;if(v<thr)d++;m+=v}
    if(quest===true){const w=[];for(let g=54;g<=306;g+=6){const t=g*Math.PI/180;if(S(cx+3.65*Math.cos(t),cy+3.45*Math.sin(t))<paper-.42*span)w.push(g)}if(w.length>1&&w[w.length-1]-w[0]>=70)st+=2} // wychodzi poza kółko z dwóch stron
    let hz=0;if(quest){let ln=0;for(let g=quest===true?48:-47;g<=(quest===true?312:227);g+=3){if(quest===2&&g>47&&g<133)continue;const t=g*Math.PI/180,c=Math.cos(t),q=Math.sin(t);if(paper-Math.max(S(cx+3.45*c,cy+3.45*q),S(cx+3.85*c,cy+3.85*q))>LINE*span)ln++}if(ln>=2)st+=2} // cienka kreska wychodząca z kółka = możliwe przekreślenie
    if(quest===true)for(const g0 of[168,180,192]){let v=0;for(let g=g0-9;g<=g0+9;g+=4.5){const t=g*Math.PI/180,c=Math.cos(t),q=Math.sin(t);v+=(paper-Math.max(S(cx+3.5*c,cy+3.5*q),S(cx+3.9*c,cy+3.9*q)))/span/5}hz=Math.max(hz,v)}
    let cov=0;for(let k=0;k<16;k++){const c=Math.cos(k*Math.PI/8),q=Math.sin(k*Math.PI/8);if([1,1.35,1.7,2].some(rr=>S(cx+rr*c,cy+rr*q)<paper-.24*span))cov++}
    /* duży X = skasowane: ramiona wyraźnie poza kółkiem po obu stronach lewej i co najmniej jedno po prawej (po prawej jest też tekst odpowiedzi) */
    let arms=0,left=0;if(quest===true)for(const g0 of[45,135,225,315]){let hit=false;for(let g=g0-20;g<=g0+20&&!hit;g+=4){const t=g*Math.PI/180,c=Math.cos(t),q=Math.sin(t);hit=[4.1,4.6].every(rr=>paper-(S(cx+rr*c,cy+rr*q)+S(cx+(rr+.2)*c,cy+(rr+.2)*q))/2>.32*span)}if(hit){arms++;if(g0===135||g0===225)left++}}
    /* plama albo brzeg cienia zaciemniają też górę i dół kółka, a krzyżyk zostawia je czyste */
    let gap=0;if(arms>=3)for(const g of[80,90,100,260,270,280]){const t=g*Math.PI/180,c=Math.cos(t),q=Math.sin(t);if([4.1,4.6].every(rr=>paper-S(cx+rr*c,cy+rr*q)>.32*span))gap++}
    /* cokolwiek ciemnego daleko poza kółkiem (skreślenie, krzyżyk) w odróżnieniu od niedbałego zamalowania tuż przy obwodzie */
    let thin=false;if(quest===true&&d/n>=.7)for(const rr of[4.2,4.7,5.3])for(let g=42;g<=318&&!thin;g+=3){const t=g*Math.PI/180;if(paper-S(cx+rr*Math.cos(t),cy+rr*Math.sin(t))>LINE*span)thin=true}
    /* czy coś ciemnego wystaje z kółka w lewo: skreślenie i krzyżyk przechodzą przez lewą stronę, plama po zamalowaniu rzadko */
    let tail=false;if(quest===true&&d/n>=.8)for(const rr of[3.8,4.2,4.6,5,5.6])for(let g=132;g<=228&&!tail;g+=3){const t=g*Math.PI/180;if(paper-S(cx+rr*Math.cos(t),cy+rr*Math.sin(t))>LINE*span)tail=true}
    ringMin=Math.min(ringMin,(paper-edge)/span);return{tail,thin,q:d/n,m:(paper-m/n)/span,st,hz,cov:cov/16,arms,x:left===2&&arms>=3&&!gap}});
  // rozmyte zdjęcie: kreska jest blada, więc porównujemy lewą stronę zamalowanego kółka z pozostałymi w rzędzie
  if(quest===true){const h=f.map(a=>a.hz).sort((p,q)=>p-q)[1];f.forEach(a=>{if(a.q>=.55&&a.hz-h>SOFT)a.st+=2})}
  return{f,ringMin,off:bo};
}
/* Jedyny ślad w rzędzie (reszta kółek zupełnie czysta) może być zamalowany z białym środkiem albo jasno (ołówek),
   jeśli farba jest dookoła środka i nie jest wyraźnie bledsza niż inne zaznaczenia na tej kartce.
   Krzyżyk, ptaszek i pół kółka nie obchodzą środka; wymazany ślad jest dużo bledszy od reszty. */
function loneMark(f){
  let i=0;f.forEach((a,k)=>{if(a.m>f[i].m)i=k});const base=Math.min(...f.map(a=>a.m));
  return f.every((a,k)=>k===i||a.q<.03&&a.m-base<.06&&a.m<.12)?i:-1;
}
/* multi: dobre są dokładnie dwa kółka, więc odpowiedzią jest maska; inna liczba zamalowanych idzie do nauczyciela */
function judge(row,ref,calm,multi){
  const{f,ringMin}=row,base=Math.min(...f.map(a=>a.m)),full=[],part=[],one=loneMark(f);
  const whole=i=>{const a=f[i];return i===one&&a.q>=.45&&a.cov>=.9&&a.m>=Math.max(.3,.4*ref)};
  f.forEach((a,i)=>{const solid=whole(i);if(a.q>=.55||solid)full.push(i);
    if(!solid&&(a.q>=.55?a.q<.74||a.m<.5:a.q>=.06||a.m-base>.09||a.m>.24))part.push(i)});
  const mask=a=>a.reduce((m,i)=>m|1<<i,0);
  /* przy kilku zaznaczeniach skreślonego kółka nie wyda sama liczba zamalowanych, więc każde musi być czyste */
  const why=ringMin<.05?"lost":full.length>1&&!multi?"multi":part.length?"faint":f.some(a=>a.st>=2)||multi&&full.length&&f.some(a=>a.x)?"stray":!full.length?"blank":multi&&full.length!==2?"count":"ok";
  /* jedyne zamalowanie w rzędzie, jasne i niedbałe (nie pełna czarna plama, pod którą mogłaby ginąć kreska): bez kresek daleko i bez lewego „ogona” */
  if(why==="stray"&&calm!==undefined&&one>=0&&full.length===1&&!part.length){const a=f[one];if(a.q>=.74&&a.q<.95&&a.m>=.5&&a.m<.75&&a.cov>=.9&&!a.thin&&!a.x&&a.st===2&&a.hz<SOFT&&!multi)return{pick:one,why:"ok",doubt:false,off:row.off,f}}
  /* jedyne zamalowanie w rzędzie, pełne i czarne, które wystaje poza kółko: liczy się, byle nic nie wychodziło w lewo (tam widać skreślenia i krzyżyki) */
  if(why==="stray"&&calm!==undefined&&one>=0&&full.length===1&&!part.length){const a=f[one];if(a.q>=.8&&a.m>=.85&&a.cov>=.85&&!a.tail&&!a.x&&a.arms<2&&f.every((b,i)=>i===one||!b.arms&&!b.st)&&!multi)return{pick:one,why:"ok",doubt:false,off:row.off,f}}
  /* poprawka ucznia (instrukcja na karcie): skreślone dużym X nie liczy się, liczy się jedno czyste, pełne zamalowanie */
  if(calm&&why!=="ok"&&ringMin>=.05&&f.some(a=>a.x)){
    const rest=f.map((a,i)=>i).filter(i=>!f[i].x),marked=rest.filter(i=>f[i].q>=.06||f[i].m>.24);
    const clean=i=>{const a=f[i];return a.st<2&&(a.q>=.74&&a.m>=.5||a.q>=.55&&a.cov>=.9&&a.m>=Math.max(.32,.55*ref))};
    if(marked.length===(multi?2:1)&&marked.every(clean)&&rest.every(i=>f[i].arms<2))return{pick:multi?mask(marked):marked[0],why:"ok",doubt:false,fixed:true,off:row.off,f};
  }
  /* propozycja dla nauczyciela (nigdy nie zapisuje się sama): kółko z wyraźnie największą ilością farby */
  let guess=-1;if(why!=="ok"&&why!=="blank"&&why!=="lost"){const o=f.map((_,i)=>i).sort((i,j)=>f[j].m-f[i].m);if(multi)guess=full.length?mask(full):-1;else if(f[o[0]].m>=.25&&f[o[0]].m>=1.6*f[o[1]].m)guess=o[0]}
  return{pick:multi?full.length?mask(full):-1:full.length===1?full[0]:-1,why,doubt:why!=="ok"&&why!=="blank",guess,off:row.off,f};
}
function crop(S,W,x0,y0,w,h,k){const o=new Uint8ClampedArray(w*k*h*k);for(let j=0;j<h*k;j++)for(let i=0;i<w*k;i++){const[a,b]=W(x0+i/k,y0+j/k);o[j*w*k+i]=S(a,b)}return{w:w*k,h:h*k,d:o}}
/* ---- druga para oczu: mała sieć (src/model.js) ---- */
let NET=null;
function netLoad(){
  if(NET)return NET;const W=typeof NET_W!=="undefined"?NET_W:require("./model.js"),b=atob(W.d),q=new Int8Array(b.length);for(let i=0;i<b.length;i++)q[i]=b.charCodeAt(i);
  let o=0,k=0;const take=n=>{const a=new Float32Array(n),s=W.s[k++];for(let i=0;i<n;i++)a[i]=q[o++]*s;return a};
  /* [wejścia, wyjścia, bok filtra, krok, czy potem zmniejszyć o połowę] */
  const conv=[[1,8,5,2,0],[8,16,3,1,1],[16,32,3,1,1],[32,32,3,1,0]].map(([ci,co,f,st,pool])=>({ci,co,f,st,pool,w:take(co*ci*f*f),b:take(co)}));
  return NET={conv,d1:take(800*48),b1:take(48),d2:take(48*4),b2:take(4)};
}
/* wynik: prawdopodobieństwa [puste, zamalowane, skreślone, częściowe] dla obrazka 40x40 („ile tuszu”, 0..1) */
function netRun(x){
  const N=netLoad();let n=40;
  for(const{ci,co,f,st,pool,w,b}of N.conv){
    const m=((n+2*(f>>1)-f)/st|0)+1,o=new Float32Array(co*m*m);
    for(let c=0;c<co;c++){const p=c*m*m;o.fill(b[c],p,p+m*m);
      for(let d=0;d<ci;d++)for(let u=0;u<f;u++)for(let v=0;v<f;v++){const g=w[((c*ci+d)*f+u)*f+v],src=d*n*n;
        const s0=v-(f>>1),i0=s0<0?Math.ceil(-s0/st):0,i1=Math.min(m,Math.floor((n-1-s0)/st)+1); // granice poza pętlą: tak jest kilka razy szybciej
        for(let j=0;j<m;j++){const y=j*st+u-(f>>1);if(y<0||y>=n)continue;let z=src+y*n+i0*st+s0,t=p+j*m+i0;for(let i=i0;i<i1;i++,z+=st,t++)o[t]+=g*x[z]}}}
    for(let i=0;i<o.length;i++)if(o[i]<0)o[i]=0;
    if(pool){const h=m>>1,q=new Float32Array(co*h*h);for(let c=0;c<co;c++)for(let j=0;j<h;j++)for(let i=0;i<h;i++){const a=c*m*m+2*j*m+2*i;q[c*h*h+j*h+i]=Math.max(o[a],o[a+1],o[a+m],o[a+m+1])}x=q;n=h}
    else{x=o;n=m}
  }
  const h=new Float32Array(48);for(let j=0;j<48;j++){let v=N.b1[j];for(let i=0;i<800;i++)v+=x[i]*N.d1[i*48+j];h[j]=v>0?v:0}
  const l=[0,1,2,3].map(j=>{let v=N.b2[j];for(let i=0;i<48;i++)v+=h[i]*N.d2[i*4+j];return v}),top=Math.max(...l),e=l.map(v=>Math.exp(v-top)),sum=e.reduce((a,v)=>a+v);return e.map(v=>v/sum);
}
function inkPatch(S,cx,cy){
  const v=new Float32Array(1600);for(let j=0;j<40;j++)for(let i=0;i<40;i++)v[j*40+i]=S(cx+(i-19.5)*.3,cy+(j-19.5)*.3)|0;
  const o=Float32Array.from(v).sort(),paper=o[1279]+(o[1280]-o[1279])*.2,d=Math.max(paper,40);
  for(let i=0;i<1600;i++){const t=(paper-v[i])/d*1.4;v[i]=t<0?0:t>1?1:t}return v;
}
/* Sieć porównuje się z czytnikiem rząd po rzędzie (x – wynik judge, y i xs – gdzie leżą kółka).
   Pewny odczyt czytnika może tylko podważyć. Wątpliwy przyjmuje wyłącznie wtedy, gdy widzi jedno zamalowane, resztę pustą
   i żadnego skreślenia; skreślenia i kropki zawsze zostają nauczycielowi, najwyżej z propozycją. */
function second(S,W,y,xs,x){
  if(x.why==="blank"||x.why==="lost")return x;
  const sure=x.why==="ok",P=x.f.map((a,i)=>{
    if(sure&&a.q<.03&&a.m<.15&&!a.x&&!a.st)return[1,0,0,0]; // wyraźnie puste: nie ma czego podważać, a klatka musi czytać się szybko
    const[cx,cy]=W(xs[i],y);return netRun(inkPatch(S,cx+x.off[0],cy+x.off[1]))});
  const top=P.map(p=>p.indexOf(Math.max(...p))),least=Math.min(...P.map(p=>Math.max(...p))),full=top.flatMap((c,i)=>c===1?[i]:[]),one=full.length===1&&!top.includes(3);
  if(sure){return least>=.5&&String(full)!==String([x.pick])?{...x,why:"check",doubt:true,guess:x.pick,pick:-1}:x}
  if(!one||least<.9)return x;
  return least>=.99&&!top.includes(2)?{...x,why:"ok",doubt:false,guess:-1,pick:full[0]}:{...x,guess:full[0]};
}
function readBubbles(S,R,p,plain){ // plain: bez sieci, gdy dopiero wybieramy, gdzie leży kartka
  R=trust(R,p);
  const K=p.k||3,X=j=>optX(j,K),L=layoutOf(p),black=[...R].sort((a,b)=>b.good-a.good)[0].blk,seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const rings=(y,n,f)=>seq(n,i=>[f(i),y]),W=fitRings(S,warpBy(S,R),[...rings(TENS_Y,4,digX),...rings(UNIT_Y,10,digX),...L.rows.flatMap(r=>rings(r.c,K,X)),...L.orows.flatMap(r=>rings(r.by,5,ptX))]);
  const T=bubbles(S,W,TENS_Y,seq(4,digX),black,2),U=bubbles(S,W,UNIT_Y,seq(10,digX),black,2),A=L.rows.map(r=>bubbles(S,W,r.c,seq(K,X),black,true));
  /* jak ciemno maluje ten uczeń: mediana pojedynczych, pełnych śladów; przy mniej niż czterech ostrożne założenie */
  const dark=[T,U,...A].flatMap(x=>{const i=loneMark(x.f);return i>=0&&x.f[i].q>=.55?[x.f[i].m]:[]}).sort((a,b)=>a-b),ref=dark.length<4?.85:dark[dark.length>>1];
  const t=judge(T,ref),u=judge(U,ref);
  /* na zaszumionym albo ciemnym zdjęciu „ramiona X” pojawiają się też przy pustych kółkach: wtedy o poprawce decyduje nauczyciel */
  const calm=A.flatMap(x=>x.f).filter(a=>a.q<.03&&a.m<.05&&a.x).length===0;
  const sure=t.why==="ok"&&u.why==="ok",number=sure||(t.pick>=0&&u.pick>=0)?t.pick*10+u.pick:t.why==="blank"&&u.pick>0?u.pick:0;
  /* sieć uczyła się na trzech odpowiedziach z jedną poprawną; przy czterech i przy wielokrotnym wyborze decyduje sam czytnik */
  const a=A.map((x,i)=>{const j=judge(x,ref,calm,!!p.m);return !plain&&K===3&&!p.m?second(S,W,L.rows[i].c,seq(K,X),j):j}),o=L.orows.map(r=>{const j=judge(bubbles(S,W,r.by,seq(5,ptX),black,2),ref);return plain?j:second(S,W,r.by,seq(5,ptX),j)}),crops={};
  a.forEach((x,i)=>{if(x.why!=="ok")crops[i]=crop(S,W,X(0)-5,L.rows[i].c-4.6,198-(X(0)-5),9,4)});
  o.forEach((x,i)=>{if(x.why!=="ok")crops["o"+i]=crop(S,W,133,L.orows[i].by-7.5,65,11,4)});
  if(!sure||!number)crops.num=crop(S,W,100,34,98,19,4);
  const all=[t,u,...a,...o],vis=all.filter(x=>x.why!=="lost").length/all.length; // jaka część rzędów kółek jest na swoim miejscu
  return{seen:vis,number,numberDoubt:!sure||!number,answers:a.map(x=>x.pick),why:a.map(x=>x.why),doubt:a.map(x=>x.doubt),guess:a.map(x=>x.guess??-1),open:o.map(x=>x.why==="ok"?x.pick/2:null),owhy:o.map(x=>x.why),crops};
}
/* Jedyna decyzja „czy wolno zapisać bez pytania nauczyciela” – używana przez aplikację i testy.
   review: powody, dla których człowiek musi spojrzeć na kartkę. Pusta lista = pewny odczyt. */
function verdict(r){
  const review=[];if(!r.ok)return{auto:false,review:["unread"]};
  if(r.two)review.push("two");if(r.forced)review.push("forced");if(r.numberDoubt)review.push("number");
  const d=r.why.flatMap((w,i)=>w!=="ok"&&w!=="blank"?[i]:[]),b=r.why.flatMap((w,i)=>w==="blank"?[i]:[]);
  if(d.length)review.push("marks");if(b.length)review.push("blanks");
  if(d.length+b.length>=Math.max(3,r.n*.4))review.push("many");
  if(r.open.some(x=>x===null))review.push("open");
  return{auto:!review.length,review,marks:d,blanks:b};
}
/* forced: układ podany ręcznie, gdy ramka jest zniszczona */
function readCard(g,w,h,forced){
  const k=Math.max(1,Math.round(Math.max(w,h)/820)),[sg,sw,sh]=shrink(g,w,h,k),bin=binarize(sg,sw,sh);let seen=null,bestF=null;
  const refine=p=>{ // środek ciężkości na pełnym obrazie
    const cx=(p.x+.5)*k-.5,cy=(p.y+.5)*k-.5,r=Math.ceil(p.s*k*.85);let lo=255,hi=0;const x0=Math.max(0,cx-r|0),x1=Math.min(w-1,cx+r|0),y0=Math.max(0,cy-r|0),y1=Math.min(h-1,cy+r|0);
    for(let y=y0;y<=y1;y+=2)for(let x=x0;x<=x1;x+=2){const v=g[y*w+x];if(v<lo)lo=v;if(v>hi)hi=v}
    const thr=(lo+hi)/2,r2=p.s*k*.72;let n=0,sx=0,sy=0;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(g[y*w+x]<thr&&Math.abs(x-cx)<r2&&Math.abs(y-cy)<r2){n++;sx+=x;sy+=y}
    return n?[sx/n,sy/n]:[cx,cy]};
  let got=null,gq=null;const inside=(Q,x,y)=>Q.every(([a,b],i)=>{const[c,d]=Q[(i+1)%4];return(c-a)*(y-b)-(d-b)*(x-a)>0});
  for(let pass=0;pass<2;pass++){
    const es=Math.max(3,Math.round(Math.max(sw,sh)*.007)),P=pass?blobs(erode(bin,sw,sh,es),sw,sh,es-1):blobs(bin,sw,sh,0);
    for(const{q,r}of quads(P).slice(0,forced?14:60)){
      if(got&&(q.some(p=>gq.includes(p))||inside(got.corners,(q.reduce((a,p)=>a+p.x,0)/4+.5)*k,(q.reduce((a,p)=>a+p.y,0)/4+.5)*k)))continue; // szukamy już tylko drugiej, osobnej kartki
      let full=null;for(let rot=0;rot<4;rot++){
        const ratio=rot%2?1/r:r;if(ratio>1.15)continue;       // q[0]-q[1] ma być krótszym bokiem
        full=full||q.map(pass?p=>[(p.x+.5)*k-.5,(p.y+.5)*k-.5]:refine);
        const c=[0,1,2,3].map(i=>full[(i+rot)%4]),H=homography(CORNERS,c);if(!H)continue;
        const S=sampler(g,w,h,H);if(!forced&&structure(S)<.3)continue;if(!seen)seen=c;
        const R=[0,1,2,3].map(s=>readSide(S,s));
        const fp=forced?decodeFrame(R):null;if(forced&&!(fp&&cornersOk(R,fp))){const b=readBubbles(S,R,forced,true),v=b.seen*4+agree(R,forced)+R.reduce((a,x)=>a+x.good,0);if(!bestF||v>bestF.v)bestF={v,b,c,S,R};continue}
        const p=fp||decodeFrame(R);if(!p||!cornersOk(R,p))continue;if(got){got.two=true;return got}
        got=Object.assign({ok:true,corners:c,sides:R.map(x=>+x.good.toFixed(2)),pass},p,readBubbles(S,R,p));gq=q;break;
      }
    }
    if(got)return got;if(bestF&&bestF.b.seen>.7)return Object.assign({ok:true,corners:bestF.c,forced:true},forced,readBubbles(bestF.S,bestF.R,forced));
  }
  let m=0,hi=0;for(let i=0;i<sg.length;i++){m+=sg[i]}m/=sg.length;const hist=new Uint32Array(256);for(let i=0;i<sg.length;i++)hist[sg[i]]++;for(let v=255,c=0;v>=0;v--){c+=hist[v];if(c>sg.length*.05){hi=v;break}}
  return{ok:false,corners:seen,why:hi<85?"dark":seen?"blur":"corners",light:hi};
}
/* każdy róg musi potwierdzić przynajmniej jeden z dwóch sąsiednich odcinków ramki; inaczej kółka czytałyby się z przesunięciem */
function cornersOk(R,p){
  const e=sidesOf(encode(p)),K=14,m=(s,a)=>{let n=0;for(let i=a;i<a+K;i++){const b=R[s].bits[i];if(b&&b>0===!!e[s][i])n++}return n>=K*.75};
  for(let c=0;c<4;c++)if(!m(c,0)&&!m((c+3)%4,NB-K))return false;return true;
}
function agree(R,p){const e=sidesOf(encode(p));let ok=0,n=1;R.forEach((r,s)=>{for(let i=0;i<NB;i++)if(Math.abs(r.bits[i])>.4){n++;if(r.bits[i]>0===!!e[s][i])ok++}});return 8*ok/n}
function toGray(d,w,h){const g=new Uint8Array(w*h);for(let i=0,j=0;i<g.length;i++,j+=4)g[i]=d[j]*77+d[j+1]*150+d[j+2]*29>>8;return g}

const PHOTO_SIZES=[1800,2600,1300]; // kolejne próby: dłuższy bok zdjęcia w pikselach
if(typeof module!=="undefined")module.exports={readCard,verdict,toGray,encode,decode,layoutOf,dashes,PHOTO_SIZES,CORNERS,FMT};
/* ---- Web Worker ---- */
if(typeof document==="undefined"&&typeof self!=="undefined"&&typeof importScripts==="function"){
  let cv=null,cx=null;
  self.onmessage=ev=>{const m=ev.data;let r;const t0=performance.now();
    try{let w=m.w,h=m.h,d;
      if(m.bmp){if(!cv||cv.width!==w||cv.height!==h){cv=new OffscreenCanvas(w,h);cx=cv.getContext("2d",{willReadFrequently:true})}cx.drawImage(m.bmp,0,0,w,h);m.bmp.close();d=cx.getImageData(0,0,w,h).data}
      else d=new Uint8ClampedArray(m.buf);
      r=readCard(toGray(d,w,h),w,h,m.forced)}catch(e){r={ok:false,err:String(e)}}
    r.ms=performance.now()-t0;self.postMessage({id:m.id,r})};
}
