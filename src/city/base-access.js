import {L} from '../world/textures.js';
import {compoundAccess} from './prison-access.js';

// One open 7 m lane and two 2.5 m walks. Keep the same walkable plane at
// the kerbs so a vehicle can turn in across the full width of the ramp.
// The old southern alignment passes between two surviving houses at the
// former city wall. Leave the historical lane narrow until it clears them.
function south(s,z){
 const c=Math.cos(s.yaw),n=(z-s.z)/c;
 return {n,x:s.x+n*Math.sin(s.yaw),w:2.5/Math.abs(c)}
}
function width(s,n){
 return s.z<164?6:Math.min(6,2.5+.19*Math.max(0,south(s,165).n-2-n))
}
function grade(s,ground,m,n,end){
 const level=(x,t)=>{const p=s.at(x,t);return ground(p.x,p.z)??s.y};
 if(s.z>164){
  const cross=south(s,165).n;
  if(n<cross){
   const y=level(Math.sign(m)*2.5,cross)+.26;
   return s.y+(y-s.y)*(n-66)/(cross-66)
  }
  return level(m,n)+.055+.205*Math.max(0,1-(n-cross)/5)
 }
 const y=level(m,n)+.055;
 return Math.max(y,s.y+(y-s.y)*(n-66)/(end-66))
}
const dimensions={HALF:56,WIDTH:6,LEFT:-42,RIGHT:10,FRONT:66,south,width,grade};
const styles={
 baths:[L.cobble,0xd2b397,L.ashlar],stairs:[L.pavers,0x998d83,L.ashlar],
 liberty:[L.asphalt,0xbdb1a7,L.pavers],rustaveli:[L.asphalt,0xb3a9a1,L.concrete],
 vera:[L.concrete,0x938f83,L.pavers],mast:[L.asphalt,0xafa7a3,L.ashlar]
};

// Cut the three surface strips on the very same diagonal as the broad
// collision triangle. Crossing a slope will never expose the buried verge
// or float the soldier's feet above one of the outside pavements.
function road(B,s,point,p,q){
 const [paving,tint,walk]=styles[s.district]||styles.rustaveli;
 const at=(x,k)=>{
  const cut=w=>Math.sign(x)*(Math.abs(x)===6?w:(w-2.5)*.52+1.68+Math.abs(x)-3.5);
  const a=cut(q.w),b=cut(p.w);
  if(k===0)return [a,q.n,q.l+(a+q.w)/(2*q.w)*(q.r-q.l)];
  if(k===2)return [b,p.n,p.l+(b+p.w)/(2*p.w)*(p.r-p.l)];
  const v=(a+q.w)/(a+q.w+p.w-b);
  return [a+v*(b-a),q.n+v*(p.n-q.n),q.l+v*(p.r-q.l)]
 };
 function strip(left,right,layer,color){
  const face=(a,b,c,d)=>{
   const pts=[a,b,c,d],m=layer===L.asphalt?6:3;
   B.quad(...pts.map(([x,n,y])=>point(x,n,y)),layer,color,{uv:pts.flatMap(([x,n])=>[x/m,-n/m])})
  };
  const a=at(left,1),b=at(right,1);
  face(at(left,0),at(right,0),b,a);
  face(a,b,at(right,2),at(left,2))
 }
 strip(-6,-3.65,walk,0xc8bfad);
 strip(-3.65,-3.5,L.concrete,0xdda756);
 strip(-3.5,3.5,paving,tint);
 strip(3.5,3.65,L.concrete,0xdda756);
 strip(3.65,6,walk,0xc8bfad)
}

export function baseAccess(sites,ground){
 const access=compoundAccess(sites,{...dimensions,pave:road});
 return {...access,build:(B,C)=>access.build(B,C,ground)}
}
