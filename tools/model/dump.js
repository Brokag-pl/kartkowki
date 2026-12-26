/* stdin: jak node_decode; stdout: JSON z wycinkami każdego rzędu kółek (ten sam warp co czytnik) */
const fs=require("fs");
let src=fs.readFileSync(__dirname+"/../../src/reader.js","utf8");
src+=`
let LOG=[];const _b=bubbles,_r=readBubbles;
bubbles=function(S,W,y,xs,black,quest){const r=_b(S,W,y,xs,black,quest);LOG.push({y,xs,off:r.off,S,W});return r};
readBubbles=function(S,R,p){LOG=[];const o=_r(S,R,p,true);
  const pats=LOG.map(l=>l.xs.map(x=>{const[a,b]=l.W(x,l.y),d=Buffer.alloc(1600);for(let j=0;j<40;j++)for(let i=0;i<40;i++)d[j*40+i]=l.S(a+l.off[0]+(i-19.5)*.3,b+l.off[1]+(j-19.5)*.3);return d.toString("base64")}));
  const strips=LOG.map(l=>{const x0=l.xs[0]-7,x1=l.xs[l.xs.length-1]+7,c=crop(l.S,l.W,x0,l.y-6,Math.round(x1-x0),12,6);return{w:c.w,h:c.h,d:Buffer.from(c.d.buffer).toString("base64")}});
  o.dump={pats,strips};return o};
module.exports={readCard,verdict};`;
const m={exports:{}};new Function("module","importScripts","self","document","require",src)(m,undefined,undefined,{},require);
const{readCard,verdict}=m.exports;
function rd(n){const b=Buffer.alloc(n);let o=0;while(o<n){let k;try{k=fs.readSync(0,b,o,n-o,null)}catch(e){if(e.code==="EAGAIN")continue;throw e}if(!k)process.exit(0);o+=k}return b}
for(;;){const h=rd(12),W=h.readUInt32LE(0),H=h.readUInt32LE(4),J=h.readUInt32LE(8),f=J?JSON.parse(rd(J)):undefined,g=rd(W*H);
  const r=readCard(new Uint8Array(g.buffer,g.byteOffset,g.length),W,H,f);delete r.crops;r.verdict=verdict(r);fs.writeSync(1,JSON.stringify(r)+"\n")}
