
import * as M from '../src/terrain-texture.js';
// tiru internal: ukur sebaran nilai fbm mentah pada beberapa skala
function mulberry32(seed){let a=seed>>>0;return()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function makeNoise(seed){const random=mulberry32(seed);const SIZE=128;const g=new Float32Array(SIZE*SIZE);for(let i=0;i<g.length;i++)g[i]=random();const ss=t=>t*t*(3-2*t);return (x,y)=>{const u=(((x%1)+1)%1)*SIZE,v=(((y%1)+1)%1)*SIZE;const u0=Math.floor(u),v0=Math.floor(v),tu=ss(u-u0),tv=ss(v-v0),u1=(u0+1)%SIZE,v1=(v0+1)%SIZE;const top=g[v0*SIZE+u0]+(g[v0*SIZE+u1]-g[v0*SIZE+u0])*tu;const bot=g[v1*SIZE+u0]+(g[v1*SIZE+u1]-g[v1*SIZE+u0])*tu;return top+(bot-top)*tv;};}
function fbm(n,x,y,o){let s=0,a=0.5,f=1,nm=0;for(let i=0;i<o;i++){s+=n(x*f,y*f)*a;nm+=a;a*=0.5;f*=2;}return s/nm;}
const n1=makeNoise(1337);
for(const freq of [1.5,3,6,12]){
  let mn=9,mx=-9,sum=0,c=0;
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const v=fbm(n1,(x/64)*freq,(y/64)*freq,4);mn=Math.min(mn,v);mx=Math.max(mx,v);sum+=v;c++;
  }
  console.log(`freq ${freq}: min ${mn.toFixed(3)} max ${mx.toFixed(3)} rata ${(sum/c).toFixed(3)}`);
}
