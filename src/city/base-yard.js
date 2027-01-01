// The surveyed slab is flat. All local y values here are offsets from it.
// Preserve the two cross lanes at z=40 and -6 and the west service walk.
import {buildAnnex} from './site-architecture.js';
import {buildStation} from './base-infiltration.js';
import {basePassage} from './yard-passages.js';
import {baseCover} from './base-yard-cover.js';
import {dressBase} from './base-yard-details.js';
import {L} from '../world/textures.js';
import {baseThresholds} from './base-yard-gates.js';
import {buildBaseHall} from './base-interior.js';

const iron=0x4a4c49,stone=0xb8b1a3,wood=0x987951;
const styles={
 baths:[0x8b5342,L.brick,0xc48e78],
 stairs:[0x6a6949,L.plasterWorn,0xbab09a],
 liberty:[0x536c77,L.ashlar,0xc3bba7],
 rustaveli:[0x835342,L.plaster,0xd1ab86],
 vera:[0x45645b,L.concrete,0xa4afa0],
 mast:[0x875940,L.metalWorn,0x9a958d]
};

export function buildBaseYards(B,C,u,G){
 for(const t of u.bases)B.at(t.x,0,t.z,t.yaw,()=>{
  baseYard(B,C,t);
  buildBaseHall(B,C,t,G);
  buildAnnex(B,C,t,'base');
  B.with(1,()=>buildStation(B,t))
 })
}

export function baseYard(B,C,t){
 const [accent,shell,paint]=styles[t.district];
 const y=t.y;
 function block(x,z,w,h,d,l=L.concrete,col=stone,lo=-.12,surface='stone'){
  const p=t.at(x,z,lo);
  C.box(surface,p.x,p.y,p.z,w,h-lo,d,t.yaw);
  B.box(x,y+lo,z,w,h-lo,d,l,col,{skip:lo>0?'':'b',ao:.52})
 }
 const metal=(x,z,w,h,d,col=iron,lo=-.12)=>block(x,z,w,h,d,L.metalWorn,col,lo,'metal');
 const cases=(x,z,w,h,d)=>block(x,z,w,h,d,L.planks,wood,-.07,'wood');
 function wall(a,b,z,side=false,inner=false){
  const n=(a+b)/2,l=b-a,h=inner?3.7:4.9,d=inner ? .37 : .56;
  block(side?z:n,side?n:z,side?d:l,h,side?l:d,inner?L.tin:shell,inner?accent:paint,-.1,inner?'metal':'stone');
  B.at(side?z:n,y,side?n:z,side?Math.PI/2:0,()=>{
   B.box(0,h-.06,0,l,.18,d+.16,L.concrete,stone);
   B.with(1,()=>{
    const count=Math.ceil(l/(inner?6:7.5));
    for(let j=0;j<=count;j++){
     const x=(j/count-.5)*(l-.37);
     B.box(x,0,0,.32,h-.025,d+.11,inner?L.metalWorn:L.concrete,inner?iron:stone,{ao:.4})
    }
    B.box(0,-.05,0,l,.64,d+.042,L.rubble,0x857d71);
    B.kind='cutout';
    B.quad([-l/2,h+.1,0],[l/2,h+.1,0],[l/2,h+.62,0],[-l/2,h+.62,0],L.wire,0xb8babb,
     {uv:[0,0,l/1.1,0,l/1.1,1,0,1]});
    B.kind='opaque'
   })
  })
 }
 for(const side of [-1,1])wall(-54,54,side*54,true);
 wall(-53.72,53.72,-54);
 for(const [a,b] of [[-53.72,-41.2],[-38.8,-5],[5,53.72]])wall(a,b,54);
 block(0,54,10,5.78,.72,L.concrete,stone,4.6);
 block(-40,54,2.4,4.9,.56,shell,paint,2.6);
 const back=-53.72,flank=-34*t.sign;
 wall(back,27,-flank,true,true);
 wall(back,-7.4,flank,true,true);
 wall(-4.6,27,flank,true,true);
 metal(flank,-6,.37,3.7,2.8,accent,2.7);
 for(const sign of [-1,1]){
  wall(sign<0?-33.8:3,sign<0?-3:33.8,27,false,true);
  block(5.42*sign,54,.84,5.78,.9);
  block(3.35*sign,27,.7,4.98,.62)
 }
 metal(0,27,6,4.98,.55,iron,4.05);
 baseThresholds(B,C,t);

 // Protected lookouts occupy opposing corners. Solid stairs/core below
 // the deck. The slits leave a clear line of fire along both patrol roads.
 for(const [x,z] of [[47,48],[-48,-46]]){
  block(x,z,4.88,5.64,4.88,shell,paint);
  block(x,z,5.9,6,5.9,L.concrete,stone,5.64);
  metal(x,z,6.33,9.18,6.33,accent,8.91);
  for(const i of [-1,1]){
   metal(x,z+2.74*i,5.65,6.83,.16,accent,6);
   metal(x+2.74*i,z,.16,6.83,5.33,accent,6);
   for(const j of [-1,1])metal(x+i*2.48,z+j*2.48,.19,8.91,.19,iron,6)
  }
 }
 // A logistics bay at the eastern edge faces the north-south road.
 // The other bays differ in both type and location at each installation.
 const layouts={
  baths:[[-14,6,'tank'],[14,9,'shop'],[48,-19,'tank'],[48,12,'tank']],
  stairs:[[-14,11,'store'],[15,4,'canopy'],[48,21,'store'],[48,-9,'shop']],
  liberty:[[-15,4,'shop'],[15,5,'shop'],[48,5,'canopy'],[48,-27,'store']],
  rustaveli:[[-15,5,'canopy'],[14,10,'shop'],[48,23,'shop'],[48,-14,'canopy']],
  vera:[[-14,8,'store'],[15,9,'store'],[48,-22,'canopy'],[48,15,'shop']],
  mast:[[-16,4,'antenna'],[15,10,'canopy'],[48,18,'antenna'],[48,-13,'tank']]
 };
 for(const [x,z,kind] of layouts[t.district]){
  if(kind==='tank'){
   const p=t.at(x,z,-.1);
   C.cyl('metal',p.x,p.y,p.z,4.24,6.3,16);
   B.cyl(x,y-.1,z,4.24,6.3,16,L.metalWorn,0x8a8d83);
   B.cyl(x,y+6.2,z,4.29,.57,16,L.tin,accent,{r1:.84})
  }else if(kind==='shop'){
   block(x,z,9.6,4.18,10,shell,paint);
   metal(x,z,10.06,4.47,10.4,accent,4.18)
  }else if(kind==='canopy'){
   metal(x,z,10.4,4.66,10.6,accent,4.42);
   for(const a of [-4.8,4.8])for(const b of [-4.95,4.95])metal(x+a,z+b,.28,4.42,.28);
   cases(x+2,z+1,3,1.42,2.7)
  }else if(kind==='store'){
   for(const s of [-1,1])metal(x+2.86*s,z,2.6,2.74,9,s===1?accent:0x736853)
  }else{
   block(x,z,5,1.26,5);
   metal(x,z,2.1,10.2,2.1,iron,1.26);
   metal(x,z,4.26,12.6,1.14,stone,10.2)
  }
 }

 // Checkpoint searches and unloading. The fixed MG has a clean diagonal
 // across the strip between its post (-27,33) and the road at (0,48).
 metal(-13,45,.78,1.57,.6,0x697965);
 block(-14.55,46.4,1.03,1.06,2.8);
 cases(-20,48,4.5,1.85,2.1);
 metal(-31,47,2.7,2.7,9.8,accent);
 block(14,46,8,3.26,5.2,shell,paint);
 metal(14,46,8.6,3.57,6,accent,3.26);
 for(const k of [-1,1]){
  block(k*9.4,50,5.2,1.08,.61);
  block(k*9,31,6,1.06,.62);
  block(k*7,-11,5.2,1,.74,L.burlap,0xab997c,-.09,'sand');
  cases(k*31,13,2.4,1.47,2.1);
  cases(k*31,-20,2.48,1.85,2.5)
 }
 // Low gabions on the maintenance verge and separated lane chicanes.
 for(const z of [8,22])block(-48,z,6,1.02,1,L.burlap,0xb0a283,-.07,'sand');
 baseCover(B,C,t);
 basePassage(B,C,t);
 dressBase(B,t,layouts[t.district],accent);
 for(const z of [-35,-13,10,24])block(-36.1,z,2,.98,4.5)
}
