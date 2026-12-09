
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { groundPixels } from '../src/terrain-texture.js';
function crc32(b){let c,crc=0xffffffff;for(let n=0;n<b.length;n++){c=(crc^b[n])&0xff;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;crc=(crc>>>8)^c;}return (crc^0xffffffff)>>>0;}
function chunk(t,d){const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const body=Buffer.concat([Buffer.from(t,'ascii'),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc32(body));return Buffer.concat([l,body,c]);}
function png(p,rgba,w,h){const raw=Buffer.alloc((w*4+1)*h);for(let y=0;y<h;y++){raw[y*(w*4+1)]=0;Buffer.from(rgba.buffer,rgba.byteOffset+y*w*4,w*4).copy(raw,y*(w*4+1)+1);}const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=6;writeFileSync(p,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));}
const S=256, px=groundPixels(S,S);
// turunkan ke 64x64 (rata-rata kotak 4x4) lalu perbesar 8x -> struktur bercak jelas
const B=64, Z=8, small=new Uint8ClampedArray(B*B*4);
for(let y=0;y<B;y++)for(let x=0;x<B;x++){let r=0,g=0,b=0;
  for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++){const i=(((y*4+dy)*S)+(x*4+dx))*4;r+=px[i];g+=px[i+1];b+=px[i+2];}
  const d=(y*B+x)*4;small[d]=r/16;small[d+1]=g/16;small[d+2]=b/16;small[d+3]=255;}
const W=B*Z, out=new Uint8ClampedArray(W*W*4);
for(let y=0;y<W;y++)for(let x=0;x<W;x++){const s=((Math.floor(y/Z)*B)+Math.floor(x/Z))*4;const d=(y*W+x)*4;out[d]=small[s];out[d+1]=small[s+1];out[d+2]=small[s+2];out[d+3]=255;}
png('/data/data/com.termux/files/home/vtmp/terrain-macro.png',out,W,W);
console.log('ok', W);
