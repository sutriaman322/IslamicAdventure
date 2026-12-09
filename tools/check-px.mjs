
import { groundPixels } from '../src/terrain-texture.js';
const px = groundPixels(128,128);
// cetak beberapa piksel: warna dan posisi
const pts=[[0,0],[16,0],[32,0],[48,0],[64,0],[80,0],[96,0],[112,0],
           [0,32],[32,32],[64,32],[96,32],
           [0,64],[32,64],[64,64],[96,64],
           [0,96],[32,96],[64,96],[96,96]];
for(const [x,y] of pts){
  const i=(y*128+x)*4;
  const L=Math.round(0.299*px[i]+0.587*px[i+1]+0.114*px[i+2]);
  console.log(`(${x},${y}) rgb=${px[i]},${px[i+1]},${px[i+2]} L=${L}`);
}
// sebaran per baris: min/max tiap 8 baris
for(let by=0;by<128;by+=8){
  let mn=999,mx=0;
  for(let y=by;y<by+8;y++)for(let x=0;x<128;x++){
    const i=(y*128+x)*4;const L=0.299*px[i]+0.587*px[i+1]+0.114*px[i+2];
    mn=Math.min(mn,L);mx=Math.max(mx,L);
  }
  console.log(`baris ${by}-${by+7}: L ${mn.toFixed(0)}..${mx.toFixed(0)}`);
}
