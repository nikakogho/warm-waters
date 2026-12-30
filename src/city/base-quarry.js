// Dry slate banks behind the motor yard. Reuse the foreground rock and
// foliage atlas, deriving every column from the actual triangulated DEM.
import {baseGrade} from './base-grade.js';
import {hash,lerp,smooth} from '../world/geo.js';
import {L} from '../world/textures.js';

function surface(s,G,x,z){
 const a=5*Math.floor(x/5),b=5*Math.floor(z/5),i=(x-a)/5,j=(z-b)/5;
 const h=(x,z)=>baseGrade(s,x,z,G.coarse(x,z));
 return (1-Math.max(i,j))*h(a,b)+Math.min(i,j)*h(a+5,b+5)+
  (i>j?(i-j)*h(a+5,b):(j-i)*h(a,b+5));
}
const layers=[
 // level, distance advanced toward the yard, rock tint, foot shade
 [0,11,0x796d5e,.57],[.06,12,0xa28d74,.61],[.13,11,0xa9947f,.75],
 [.16,10,0xb1a689,.91],[.17,5,0x807067,.52],[.25,6,0x998976,.69],
 [.31,5,0xbbab92,.84],[.34,5,0xb6aa8c,.95],[.35,2,0x8e7666,.62],
 [.47,4,0xae9987,.74],[.55,4,0xb8a58d,.91],[.57,1,0x8b806c,.52],
 [.66,4,0xa39980,.71],[.74,3,0xbbaa87,.89],[.75,1,0x98856d,.57],
 [.85,3,0xae9c86,.75],[.93,2,0xb3a28d,.86],[.975,1,0xa6987e,.83],[1,-2,0x847c60,.78]
];
function section(s,G,i){
 // Start at the left lip and follow the three inside faces. At the
 // corners two neighbouring sections fan out instead of opening a gap.
 const u=i/18-1,m=Math.max(-1,Math.min(1,u-2)),n=Math.max(-1,-u,u-4);
 const point=r=>s.at(m*r,n*r);
 const heights=[];
 for(let r=57;r<=98;r++){
  const p=point(r);
  heights.push(surface(s,G,p.x,p.z));
 }
 const reach=smooth(0,7,i)*smooth(108,101,i);
 const top=Math.max(48,...heights);
 let k=0;
 return layers.map(([level,advance],j)=>{
  const w=Math.sin(level*Math.PI),r=hash(i,j,8);
  const y=lerp(s.y-2,top-1,level+w*(.017*Math.sin(i*.31)+.02*Math.sin(i*.111+j*.28)));
  while(k<heights.length-1&&heights[k]<y)k++;
  const distance=57+k;
  const gap=Math.max(.1,distance-56.7);
  const rake=advance*(.9+.18*Math.sin(i*.27)+.12*Math.sin(i*.72))+w*2*(r-.5);
  const d=rake>0?gap*(1-Math.exp(-rake/gap)):rake;
  const p=point(distance+2*(1-reach)-reach*d);
  return [p.x,y,p.z];
 });
}

export function quarryBank(B,G,s){
 const previous=B.kind;
 let a;
 B.kind='opaque';
 for(let i=0;i<=108;i++){
  const b=section(s,G,i);
  if(a)for(let j=0;j<layers.length-1;j++){
   const [, ,tint,shade]=layers[j],light=.85+.22*hash(i,j,22),dark=shade*light;
   const uv=(p,t)=>[t*1.1,p[1]*.26];
   B.quad(a[j],b[j],b[j+1],a[j+1],L.rock,tint,{
    uv:[...uv(a[j],i-1),...uv(b[j],i),...uv(b[j+1],i),...uv(a[j+1],i-1)],
    ao:[dark,dark,light,light]
   });
  }
  // Crevices hold short broom and the occasional tall cypress. Keep
  // foliage entirely behind the fence and out of the existing buildings.
  if(i>4&&i<104){
   B.kind='cutout';
   for(const j of [3,7,10,13,16]){
    if(hash(i,j,72)>.23)continue;
    const [x,y,z]=b[j];
    if(y<49||G.bldAt(x,z)||s.inside(x,z,2.6))continue;
    const tall=hash(i,j,12)>.78,h=tall?5+hash(i,j,19)*4:1.5+hash(i,j,13)*2.8;
    const r=tall?1.1:h*.61;
    for(const rot of [0,1.57]){
     const t=hash(i,j,91)*3+rot,dx=r*Math.cos(t),dz=r*Math.sin(t);
     B.card([x-dx,y-.8,z-dz],[x+dx,y-.8,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz],
      tall?L.cypress:L.leaves,hash(i,j,35)<.6?0xb2b778:0x919964);
    }
   }
   B.kind='opaque';
  }
  a=b;
 }
 B.kind=previous;
}
