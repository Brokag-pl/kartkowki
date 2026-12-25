/* Stały proces: stdin = [u32 w][u32 h][u32 jsonLen][json forced|pusty][w*h bajtów szarości] -> stdout: wiersz JSON */
const fs=require("fs"),{readCard,verdict}=require("../src/reader.js");
function rd(n){const b=Buffer.alloc(n);let o=0;while(o<n){let k;try{k=fs.readSync(0,b,o,n-o,null)}catch(e){if(e.code==="EAGAIN")continue;throw e}if(!k)process.exit(0);o+=k}return b}
for(;;){const h=rd(12),W=h.readUInt32LE(0),H=h.readUInt32LE(4),J=h.readUInt32LE(8),f=J?JSON.parse(rd(J)):undefined,g=rd(W*H),t=process.hrtime.bigint();
  const r=readCard(new Uint8Array(g.buffer,g.byteOffset,g.length),W,H,f);r.ms=Number(process.hrtime.bigint()-t)/1e6;delete r.crops;r.verdict=verdict(r);fs.writeSync(1,JSON.stringify(r)+"\n")}
