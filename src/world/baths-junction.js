// Ground paint at the Baths. The survey has several overlapping road
// stamps here. Use their centrelines for alignment, never as extra pavement.
import {L} from './textures.js';
import {FX,hash} from './geo.js';

// Cut each decal on terrain.js's metre grid AND its low-low to high-high
// diagonal. Sampling just the corners floats badly on the banked turn.
export {paint as pavement};
function paint(G,B,P,layer,colour,lift=.013,scale=.73){
 const h=(x,z)=>G.H[G.ix(x-FX.x0,z-FX.z0)];
 function vertex([x,z]){
  const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j;
  const y=h(i,j)*(1-Math.max(a,b))+h(i+1,j+1)*Math.min(a,b)
    +(a>b?h(i+1,j):h(i,j+1))*Math.abs(a-b);
  return [x,y+lift,z]
 }
 function cut(p,axis){
  for(;axis<3;axis++){
   const d=p.map(([x,z])=>axis===0?x:axis===1?z:x-z);
   const lo=Math.min(...d),hi=Math.max(...d),s=Math.floor((lo+hi+1)/2);
   if(s<=lo+1e-6||s>=hi-1e-6)continue;
   const a=[],b=[];
   for(let i=0,j=p.length-1;i<p.length;j=i++){
    if((d[i]-s)*(d[j]-s)<0){
     const t=(s-d[j])/(d[i]-d[j]),q=p[j].map((v,k)=>v+t*(p[i][k]-v));
     a.push(q);b.push(q)
    }
    if(d[i]<=s)a.push(p[i]);
    if(d[i]>=s)b.push(p[i])
   }
   cut(a,axis);cut(b,axis);return
  }
  const v=p.map(vertex);
  for(let i=1;i<v.length-1;i+=2){
   const q=[v[0],v[i],v[i+1],v[i+2]||v[i+1]];
   B.quad(...q,layer,colour,{uv:q.flatMap(([x,,z])=>[x*scale,z*scale]),age:.6})
  }
 }
 cut(P,0)
}

export function bathsJunction(G,B){
 const path=G.geo?.roads?.[533],street=G.geo?.roads?.[490];
 if(path?.cls!=='footway'||street?.cls!=='secondary'||
   path.pts?.[0]?.[0]!==13.4||path.pts?.[1]?.[1]!==-93.1||
   street.pts?.[1]?.[0]!==17.8||street.pts?.[2]?.[1]!==-100.8)return;
 const chalk=0xe1ddcf;
 function stripe([x,z],[X,Z],width,colour=chalk,layer=L.concrete,lift){
  const k=width/(2*Math.hypot(X-x,Z-z)),u=(z-Z)*k,v=(X-x)*k;
  paint(G,B,[[x+u,z+v],[X+u,Z+v],[X-u,Z-v],[x-u,z-v]],layer,colour,lift)
 }
 const point=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 function lane(a,b){
  const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/6.3);
  for(let i=0;i<n;i++)stripe(point(a,b,(i+.28)/n),point(a,b,(i+.72)/n),.145)
 }
 // Footway 533 links the Baths promenade with the river stairs.
 const [north,south]=path.pts;
 for(let i=0;i<28;i++){
  // Ease away from the projecting end of the old bridge parapet.
  const t=(i+10.7)/50.4,[u,z]=point(north,south,t),x=u+1.36*i/27;
  const k=1.64-.23*hash(i,3);
  stripe([x-k,z-.18*k],[x+k,z+.18*k],.48,i%5===1?0xc3bcac:chalk)
 }
 // Gorgasali's split carriageways and the Gamsakhurdia merge. Leave
 // space at the crossing, service entries and Abano turn.
 const [,bend,fork]=street.pts;
 lane([-33,-123],[-16,-115]);
 lane([-14,-136.6],[7.1,-129]);
 lane([13.5,-127.3],[38,-123.1]);
 lane([38,-123.1],[82,-118.4]);
 lane([32,-114.4],[81,-115.9]);
 lane([-.7,-122.8],[6,-119.9]);
 lane([12,-117.2],[19.9,-113.7]);
 lane([12,-107.4],bend);lane(bend,fork);
 lane(fork,[76,-97.8]);
 // Striped taper in the wedge between roads 490 and 491.
 const tip=[32,-105.5],a=[13.1,-110.75],b=[13.1,-108.8];
 stripe(a,tip,.16);stripe(b,tip,.16);
 for(let i=0;i<6;i++)stripe(point(a,tip,.04+i*.13),point(b,tip,.13+i*.117),.29);
 // Drain slots at the low kerb, cast covers set into old patchwork.
 for(const [x,z] of [[24,-100.94],[33,-99.65],[49,-96.7]]){
  stripe([x-.5,z-.075],[x+.5,z+.075],.5,0x786e60,L.asphalt);
  stripe([x-.4,z-.06],[x+.4,z+.06],.36,0xb4a591,L.grating,.022)
 }
 for(const [x,z] of [[-8.9,-109.7],[21.7,-103.68],[59,-101.3]]){
  stripe([x-.76,z-.15],[x+.68,z+.11],1.19,0xb7b1ad,L.asphalt);
  const disc=r=>Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),z-r*Math.sin(i*Math.PI/6)]);
  paint(G,B,disc(.38),L.metal,0x544d43,.021);
  paint(G,B,disc(.32),L.metalWorn,0xb7a995,.027)
 }
}
