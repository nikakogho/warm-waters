import {gateBarrier} from './gate-nav.js';
// Occupation shutters are open for the nav bake and toggle at runtime.
import {Batch} from '../world/batch.js';
import {L,SIGN} from '../world/textures.js';
import {sign} from '../world/arch.js';

const doors=[[0,6,3.9],[-23,2.2,2.45]];
const part=(t,i)=>'metal#door-prison-shut-'+t.id+'-'+i;

export function buildShutters(C,t){
 doors.forEach(([x,w,h],i)=>{
  const p=t.at(x,30,-.08);
  C.box(part(t,i),p.x,p.y,p.z,w,h+.08,.19,t.yaw)
 })
}
export function prepShutters(physics,t){
 doors.forEach((_,i)=>physics.setPart(part(t,i),false))
}

function draw(g,t){
 const b=new Batch({chunk:0,name:'prison-shutters-'+t.id});
 b.at(t.x,t.y,t.z,t.yaw,()=>{
  for(const [x,w,h] of doors){
   b.box(x,-.04,30,w,h+.04,.19,L.corrugated,0x676e65,{ao:.4});
   for(const a of [1,-1]){
    const F=(m,y,d)=>[x+a*m,y,30+a*d];
    for(const y of [.04,h-.21])b.box(x,y,30+a*.116,w,.14,.056,L.metalWorn,0x423d35);
    for(const m of [w/2-.12,-w/2+.12]){
     b.box(x+m,0,30+a*.124,.14,h,.088,L.metalWorn,0x4d4b42);
     b.beam(F(m,.21,.115),F(0,h-.22,.115),.067,.11,L.metalWorn,0x56534d)
    }
    const width=Math.min(1.8,w*.56);
    b.box(x,1.1,30+a*.158,width+.09,.85,.092,L.metal,0x342e24);
    sign(b,F,0,1.14,width,.77,SIGN.ruStop,.209,{board:false})
   }
  }
 });
 return b.build(g.scene,g.world.materials,{shadow:true})[0]
}

export function installShutters(g,t){
 const gates=doors.map(([x,w],i)=>gateBarrier(g,part(t,i),t.at(x,30),t.yaw,w));
 let closed,mesh;
 const c=Math.cos(t.yaw),s=Math.sin(t.yaw);
 function obstruction(p,r,vehicle=false){
  if(!p||Math.abs(p.y-t.y)>6)return false;
  const dx=p.x-t.x,dz=p.z-t.z,x=dx*c-dz*s,z=dx*s+dz*c;
  // A landed or restored player must always be able to leave. The
  // release margin only applies to an already open threshold; walking
  // up from outside does not let the player open an inactive prison.
  if(!vehicle&&Math.abs(x)<29.85&&Math.abs(z)<30)return true;
  if(closed===true)return false;
  if(closed===undefined&&!vehicle)r=.43;
  if(Math.abs(z-30)>r)return false;
  return Math.abs(x)<3+r||Math.abs(x+23)<1.1+r
 }
 return active=>{
  const p=g.player.pos,d2=(p.x-t.x)**2+(p.z-t.z)**2;
  let shut=!active&&!obstruction(p,.85);
  if(shut&&closed!==true){
   for(const k of g.vehicles?.cars||[]){
    const b=k.body;
    if(b&&obstruction(b.pos,(b.kit?.extents?.[1]??3.7)+.55,true)){shut=false;break}
   }
  }
  if(shut&&!closed&&gates.some(b=>b.occupied()))shut=false;
  if(closed!==shut){
   closed=shut;
   for(const b of gates)b.set(closed)
  }
  const visible=closed&&d2<290**2;
  if(visible&&!mesh)mesh=draw(g,t);
  if(mesh)mesh.visible=visible;
  return closed
 }
}
