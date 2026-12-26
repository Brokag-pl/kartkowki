/* Test samego kodu w ramce: losowe zniszczenia 1–4 boków (zera, przypadkowe bity). Czy zły klucz może przejść jako poprawny? node test_code.js [N] [plik reader.js] */
const vm=require("vm"),fs=require("fs"),path=require("path");const src=fs.readFileSync(process.argv[3]||path.join(__dirname,"../src/reader.js"),"utf8");
const C={module:{exports:{}},Math,console};vm.runInNewContext(src+"\n;module.exports={decodeFrame,encode,sidesOf,NG,OC,CL,OL,CX,NB,same}",C);const{decodeFrame,encode,sidesOf,NG,OC,CL,OL,CX,NB,same}=C.module.exports;
let s=12345;const rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},ri=n=>Math.floor(rnd()*n);
const N=+process.argv[2]||200000,NEW=process.argv[4]==="new",c={ok:0,none:0,WRONG:0};
/* nowy format: 4 odpowiedzi i/albo wielokrotny wybór (dwa słowa, każde na dwóch bokach) */
const card=()=>{if(!NEW){const x=rnd()<.5?CX[ri(CX.length)]:[...CL[ri(CL.length)],OL[ri(OL.length)]],[n,g,o]=x;return{num:1+ri(1023),ver:ri(2),n,g,o,ex:!!ri(2),key:Array.from({length:n},()=>ri(3)),uid:ri(256)}}
  const[n,g]=NG[ri(NG.length)],o=OC[ri(OC.length)],m=ri(2),k=m?3+ri(2):4,two=()=>{const a=ri(k),b=(a+1+ri(k-1))%k;return 1<<a|1<<b};
  return{num:1+ri(1023),ver:ri(2),n,g,o,ex:!!ri(2),key:Array.from({length:n},()=>m?two():ri(k)),uid:ri(256),...(k===4&&{k}),...(m&&{m})}};
for(let i=0;i<N;i++){const p=card(),e=encode(p),es=sidesOf(e),dmg=ri(4)+1,hit=new Set([0,1,2,3].sort(()=>rnd()-.5).slice(0,dmg));
  const R=[0,1,2,3].map(k=>{const b=Float32Array.from(es[k],x=>(x?1:-1)*(.4+.6*rnd()));let good=NB;
    if(hit.has(k))for(let q=1+ri(3);q--;){const a=ri(NB),L=1+ri(rnd()<.5?12:70),m=ri(3);for(let j=a;j<Math.min(NB,a+L);j++){if(m===0){b[j]=0;good--}else if(m===1)b[j]=(rnd()<.5?1:-1)*rnd();else b[j]=-b[j]*(rnd()<.35?1:-1)}}
    return{bits:b,good:good/NB}});
  const r=decodeFrame(NEW?R:R.sort(()=>rnd()-.5)),o=!r?"none":same(encode(r),e)?"ok":"WRONG";c[o]++;(c.by=c.by||{})[dmg+o]=(c.by[dmg+o]||0)+1}
console.log(JSON.stringify({N,...c}));/* 14-bitowa suma czasem przepuszcza zły kod: na 2,8 mln zniszczonych ramek było ich 7 ze starymi układami i 3 po dodaniu nowych, więc tu dopuszczamy 2 */
process.exit(c.WRONG>2?1:0);
