import {Vector3} from 'three';
import {L} from '../world/textures.js';
import {landing} from './doorsteps.js';
import {along} from './survey-sites.js';

const low=.14,high=3.2,run=5.8,steps=18;
export function cookhouse(B,C,u){
 const f=landing(u,'cups');
 const point=(a,b,h=low)=>{
  const [x,z]=f.at(a,b);return new Vector3(x,h+f.y,z)
 };
 const [sx,sz]=along(u.roads[0],88,-10);
 u.kitchen={
  yaw:f.yaw,at:point,
  inside(x,z){
   const [a,b]=f.local({x,z});
   return a>=-4&&a<=10&&b>=-21&&b<=-1
  },
  door:point(1,-12,high),table:point(4.4,-16.5,4),
  nan:point(2,-16.7,high),stand:point(2,-15,high),
  lower:point(1,-4.2),street:new Vector3(sx,u.ground(sx,sz),sz),
  cellar:[[4,-13.65],[7,-15],[3.4,-18],[.1,-16.3]].map(([a,b])=>point(a,b))
 };
 B.at(f.x,f.y,f.z,f.yaw,()=>{
  const wall=(x,h,z,w,t,d,layer=L.brick,color=0xc89776,surface='plaster')=>{
   B.box(x,h,z,w,t,d,layer,color,{skip:''});
   const [px,pz]=f.at(x,z);C.box(surface,px,f.y+h,pz,w,t,d,f.yaw)
  };
  // Raised stone wine store and upper timber flat. Two street exits
  // make the cellar traversable independently of the gallery stair.
  wall(0,-.36,-3.51,2.08,.4,.7,L.ashlar,0xa79278,'stone');
  wall(3,-1.35,-11.8,12,1.35+low,16.4,L.cobble,0xcfbdb1,'stone');
  wall(3,low,-19.88,12,6.25,.24);
  wall(-2.88,low,-16,.24,6.25,8);
  for(const [x,z,d] of [[8.88,-18.55,2.9],[8.88,-13.45,2.9]])wall(x,low,z,.24,3,d);
  wall(8.88,2.6,-16,.24,3.82,8);
  wall(.4,low,-12,6.8,2.96,.24);
  wall(7.6,low,-12,2.8,2.96,.24);
  wall(5,2.55,-12,2.4,.55,.24);
  wall(3,2.98,-15.25,12,.22,9.5,L.planks,0x9a7355,'wood');
  wall(-1.6,high,-12,2.8,3.24,.24,L.plasterWorn,0xf8c593);
  wall(5.6,high,-12,6.8,3.24,.24,L.plasterWorn,0xf8c593);
  wall(1,5.77,-12,2.4,.67,.24,L.woodTrim,0x8b5940);
  wall(3,6.4,-15.45,12.6,.24,9.8,L.planks,0xb29477,'wood');
  wall(4.4,high,-16.5,1.72,.8,1.08,L.planks,0xab8056,'wood');
  wall(7.98,high,-16,.92,.94,6.3,L.woodTrim,0x447069,'wood');
  wall(-2.57,high,-17,.58,2.33,3,L.planks,0x945c3a,'wood');
  // Smooth collision slope under the visible individual treads.
  const q=(x,z,h)=>point(x,z,h).toArray();
  C.quad('wood',q(-.23,-5,low),q(2.23,-5,low),q(2.23,-10.8,high),q(-.23,-10.8,high));
  for(let j=0;j<steps;j++){
   const z=-5-run*(j+.5)/steps,h=low+(high-low)*(j+1)/steps;
   B.box(1,low,z,2.47,h-low,run/steps,L.planks,0xb28057);
   B.box(1,h-.04,z,2.52,.04,run/steps+.035,L.woodTrim,0xcfab84)
  }
  for(const side of [-1,1]){
   const x=1+side*1.259;
   for(let j=0;j<6;j++){
    const z=-5-run*(j+.5)/6,h=low+(high-low)*(j+1)/6;
    wall(x,low,z,.095,h-low+.74,run/6,L.woodTrim,0x386357,'wood')
   }
  }
  for(const [x,w] of [[-1.62,2.76],[5.62,6.76]])wall(x,high,-10.61,w,1.05,.12,L.woodTrim,0x386357,'wood');
  // An opening to the street at either side of the courtyard.
  wall(-2.9,low,-8,.2,1.6,8);
  wall(8.9,low,-8,.2,1.6,8);
  details(B)
 })
}
function details(B){}
