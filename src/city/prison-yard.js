// Requisitioned works yards. All positions are metres in the local frame of
// the platform. The prisoners and their escorts need the centreline clear.
import {buildAnnex} from './site-architecture.js';
import {buildPrisonPuzzles} from './prison-infiltration.js';
import {yardPartitions} from './yard-passages.js';
import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {yardDetails} from './prison-yard-details.js';
import {buildShutters} from './prison-shutters.js';
import {buildWing} from './prison-hall.js';

const iron=0x494944,cement=0xb7ae9e,oak=0x937454;
const palette={
 baths:[L.brick,0xc89676,0x494742],
 stairs:[L.plasterWorn,0xcfc0a3,0x7f5f48],
 liberty:[L.ashlar,0xc4bca6,0x3e6178],
 rustaveli:[L.plasterWorn,0xd0ad77,0x854535],
 vera:[L.plasterWorn,0xa9b198,0x485c44],
 mast:[L.concrete,0xab9c89,0x8c4939]
};

// Reuse the same two concrete dividers and two gabions. A cross-yard
// divider screens the gate watch, a long one screens the side aisles.
// [centre x, centre z, length, runs along z] for west and east.
const breaks={
 baths:[[-10.5,15,5,false],[11,15,6,true]],
 stairs:[[-7,15,5,true],[8,14,6,false]],
 liberty:[[-8,16,8,false],[9,16,8,false]],
 rustaveli:[[-15,15,6,true],[6,16,5,true]],
 vera:[[-9,13,6,false],[10.5,18,5,false]],
 mast:[[-5,16,6,true],[11,16,6,false]]
};

export function buildPrisonYards(B,C,u,scene,mats){
 for(const t of u.prisons){
  B.at(t.x,0,t.z,t.yaw,()=>{
   yard(B,C,t);
   buildWing(B,C,t);
   buildAnnex(B,C,t,'prison');
   B.with(1,()=>buildPrisonPuzzles(B,t))
  });
  keys(t,scene,mats)
 }
}

export function yard(B,C,t){
 const [wall,tint,paint]=palette[t.district]??palette.stairs;
 const y=t.y;
 function solid(x,z,w,h,d,layer=L.concrete,col=cement,mat='stone',bottom=-.08){
  const p=t.at(x,z,bottom);
  C.box(mat,p.x,p.y,p.z,w,h-bottom,d,t.yaw);
  B.box(x,y+bottom,z,w,h-bottom,d,layer,col,{skip:bottom>0?'':'b',ao:.53})
 }
 const steel=(x,z,w,h,d,c=paint)=>solid(x,z,w,h,d,L.tin,c,'metal');
 // The two approaches share a continuous cap but only the centre gateway
 // admits vehicles. The gap in the far left panel is a staff wicket.
 function fence(a,b,z,side=false){
  const l=b-a,x=(a+b)*.5;
  if(side)solid(z,x,.46,4.35,l,wall,tint);
  else solid(x,z,l,4.35,.46,wall,tint);
  B.at(side?z:x,y,side?x:z,side?Math.PI/2:0,batch=>{
   batch.box(0,4.27,0,l,.21,.62,L.concrete,cement);
   batch.with(1,()=>{
    const left=-l/2,right=l/2;
    batch.kind='cutout';
    const q=[[left,4.46,0],[right,4.46,0],[right,4.93,0],[left,4.93,0]];
    batch.quad(...q,L.wire,0xbab8b3,{uv:[0,0,l/.9,0,l/.9,1,0,1]});
    batch.kind='opaque';
    batch.box(0,-.03,0,l,.72,.51,L.rubble,0x897e6f);
    const n=Math.ceil(l/5.7);
    for(let i=0;i<=n;i++)batch.box((i/n-.5)*(l-.42),0,0,.36,4.29,.56,L.concrete,cement,{ao:.52})
   })
  })
 }
 for(const s of [-1,1])fence(-30,30,s*30,true);
 fence(-29.77,29.77,-30);
 for(const [a,b] of [[-29.77,-24.1],[-21.9,-3],[3,29.77]])fence(a,b,30);
 solid(-23,30,2.2,4.35,.46,wall,tint,'stone',2.45);
 solid(0,30,6,5,.66,L.concrete,cement,'stone',3.9);
 for(const s of [-1,1]){
  solid(s*3.34,30,.68,5,.82);
  // Towers: paired diagonal bracing, knee walls and a covered firing slit.
  const x=s*26,z=s*25;
  solid(x,z,4.8,5,4.8,L.concrete,cement,'stone',4.7);
  solid(x,z,5.35,8.11,5.35,L.corrugated,paint,'metal',7.88);
  for(const i of [-1,1]){
   for(const j of [-1,1])solid(x+2*i,z+2*j,.28,7.88,.28,L.metalWorn,iron,'metal');
   solid(x,z+i*2.22,4.65,5.85,.16,L.corrugated,paint,'metal',5);
   solid(x+i*2.22,z,.16,5.85,4.28,L.corrugated,paint,'metal',5);
   B.beam([x+2*i,y+.3,z-2],[x+2*i,y+4.6,z+2],.14,.16,L.metalWorn,iron)
  }
  // The requisitioned intake and services booths carry the watch decks.
  solid(x,z,3.96,4.7,3.96,L.corrugated,paint,'metal')
 }
 // A low cover line along the road into the yard. Leave a 6 m path down
 // the middle, and cross aisles at n = 6 and -24.
 for(const s of [-1,1]){
  solid(s*6,25,5.2,1.06,.65);
  const [x,z,d,long]=(breaks[t.district]??breaks.stairs)[s<0?0:1];
  solid(x,z,long ? .62:d,1.36,long?d:.62);
  solid(s*6.8,1.5,4.7,.88,.7,L.burlap,0xac9870,'sand')
 }
 // The screened staff route has gaps at both ends. Its box can be used
 // from cover. Ground lanes at x=-22, z=-12 join the service entrance.
 steel(-19,16, .18,2.48,13);
 steel(-19,-2,.18,2.42,11.2);
 yardPartitions(steel,t);
 solid(14,11,2.7,1.21,1.4,L.planks,oak,'wood');
 solid(-12,20,2,1.87,2,L.planks,oak,'wood');
 solid(-9,21,1.76,.94,1.06,L.planks,oak,'wood');
 solid(8,10,.69,1.57,.52,L.metalWorn,0xb5442e,'metal');
 solid(-19,4,.8,1.46,.61,L.metalWorn,0x5f7258,'metal');
 buildShutters(C,t);
 yardDetails(B,t,paint);
}

function keys(t,scene,mats){
 t.showYardKeys=()=>{};
 if(!scene||!mats?.opaque)return;
 const b=new Batch({chunk:0,name:'prison keys'});
 b.at(t.x,t.y,t.z,t.yaw,()=>{
  const color=0xf4bf51;
  b.at(-9,.959,21,-.24,()=>{
   for(let i=0;i<10;i++){
    const p=k=>[.085*Math.cos(k*.2*Math.PI),.01,.085*Math.sin(k*.2*Math.PI)];
    b.beam(p(i),p(i+1),.017,.018,L.metal,color)
   }
   for(const s of [-1,1])b.at(.057,.003,s*.038,s*.25,()=>{
    b.box(.127,0,0,.224,.018,.026,L.metal,color,{em:.24});
    for(const x of [.18,.219])b.box(x,0,.029,.023,.018,.037,L.metal,color,{em:.24})
   })
  })
 });
 const [mesh]=b.build(scene,mats,{shadow:false});
 mesh.visible=false;
 t.showYardKeys=show=>{mesh.visible=show}
}
