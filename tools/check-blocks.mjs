
import { groundPixels } from '../src/terrain-texture.js';
const px = groundPixels(128,128);
// variasi rendah: rata-rata blok 16x16 lalu lihat sebaran antar blok
const blocks=[];
for(let by=0;by<8;by++)for(let bx=0;bx<8;bx++){
  let s=0,n=0;
  for(let y=by*16;y<by*16+16;y++)for(let x=bx*16;x<bx*16+16;x++){
    const i=(y*128+x)*4; s+=0.299*px[i]+0.587*px[i+1]+0.114*px[i+2]; n++;
  }
  blocks.push(s/n);
}
const m=blocks.reduce((a,b)=>a+b,0)/blocks.length;
const sd=Math.sqrt(blocks.reduce((a,b)=>a+(b-m)**2,0)/blocks.length);
console.log('rata blok:',m.toFixed(1),'sd antar-blok:',sd.toFixed(2),'min',Math.min(...blocks).toFixed(1),'max',Math.max(...blocks).toFixed(1));
