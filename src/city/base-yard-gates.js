import {gateBarrier} from './gate-nav.js';
// The two checkpoints have independent credentials. A service reader
// grants the same clearance as its vehicle-lane counterpart.
import {Batch} from '../world/batch.js';
import {L,SIGN} from '../world/textures.js';
import {sign} from '../world/arch.js';

const steel=0x53584d,iron=0x41433e,amber=0xcaa057;
const part=(t,i)=>'metal#door-base-gate-'+t.id+'-'+i;
function openings(t){
 return [
  [0,54,10,4.6,0,-4.95],[-40,54,2.4,2.6,0,-1],
  [0,27,6,4.05,0,2.85],[-34*t.sign,-6,2.8,2.7,-t.sign*Math.PI/2,1.25*t.sign]
 ]
}
export function prepBaseGates(physics,t){
 for(let i=0;i<4;i++)physics.setPart(part(t,i),false)
}

// Called under the same site transform as the perimeter.
export function baseThresholds(B,C,t){
 openings(t).forEach(([x,z,w,h,a,r],i)=>{
  const p=t.at(x,z,-.1);
  C.box(part(t,i),p.x,p.y,p.z,w,h+.1,.18,t.yaw+a);
  B.at(x,t.y,z,a,()=>B.at(0,0,[.175,0,.044,0][i],0,()=>{
   const side=Math.sign(r);
   if(i===3)B.box(r+side*.13,.98,.205,.29,.49,.126,L.metalWorn,iron);
   B.box(r+side*.13,.91,.328,.445,.7,.144,L.metalWorn,iron,{skip:''});
   B.box(r+side*.13,1.5,.38,.51,.09,.37,L.metalWorn,steel);
   B.box(r+side*.13,1.16,.418,.29,.21,.054,L.paint,amber,{em:.1});
   B.with(1,()=>{
    B.box(r+side*.13,1.26,.451,.2,.037,.026,L.metal,iron);
    for(let j=0;j<=(i>>1);j++)B.box(r+side*.13+(j-(i>>1)*.5)*.084,1.01,.414,.044,.098,.041,L.paint,0xe8dcc2)
   })
  }))
 })
}

function shutter(g,t,[x,z,w,h,a],tier){
 const b=new Batch({chunk:0,name:'base-security-'+t.id});
 b.at(t.x,t.y,t.z,t.yaw,()=>b.at(x,0,z,a,()=>{
  b.box(0,-.055,0,w,h+.055,.18,L.tin,tier?0x435666:steel,{ao:.52});
  for(const k of [-1,1]){
   for(const y of [.12,h*.45,h-.29])b.box(0,y,k*.104,w,.14,.079,L.metalWorn,iron);
   for(const side of [-1,1]){
    const X=(w*.5-.083)*side;
    b.box(X,0,k*.12,.14,h,.09,L.metalWorn,iron);
    b.beam([X,.21,k*.13],[0,h-.21,k*.13],.11,.044,L.metalWorn,iron)
   }
   b.box(0,0,k*.13,.125,h,.069,L.metalWorn,iron);
   const width=Math.min(2.2,w*.54);
   b.box(0,h*.45,k*.164,width+.09,.77,.054,L.metal,iron);
   sign(b,(u,y,d)=>[u*k,y,k*d],0,h*.45+.04,width,.69,tier?SIGN.ruZone:SIGN.ruStop,.198,{board:false})
  }
 }));
 return b.build(g.scene,g.world.materials)[0]
}

function lever(g,t){
 const b=new Batch({chunk:0,name:'base-breaker-'+t.id});
 b.at(t.x,t.y,t.z,t.yaw,()=>{
  b.beam([-13,1.04,45.36],[-13,1.23,45.44],.065,.058,L.metal,iron);
  b.box(-13,1.195,45.44,.265,.068,.094,L.paint,amber,{em:.28,skip:''})
 });
 return b.build(g.scene,g.world.materials,{shadow:false})[0]
}

export function installBaseGates(g,t){
 const leaves=openings(t).map((v,i)=>{
  const [x,z,w,,a]=v,p=t.at(x,z);
  return {v,i,p,barrier:gateBarrier(g,part(t,i),p,t.yaw+a,w),c:Math.cos(t.yaw+a),s:Math.sin(t.yaw+a),half:w/2}
 });
 let handle,off=false;
 t.powerOff=value=>{off=!!value};
 const centre=t.at(-13,45);
 function blocked(q,p,reach,exiting){
  if(!p||Math.abs(p.y-t.y)>5)return false;
  const dx=p.x-q.p.x,dz=p.z-q.p.z,d=dx*q.s+dz*q.c;
  if(Math.abs(dx*q.c-dz*q.s)>q.half+reach)return false;
  // Anyone dropped over the walls can leave, but an outside approach
  // cannot release the bolt. Hold it while a player straddles the sill.
  return exiting&&d<=0&&d>=(g.player.mode==='drive'?-7:-3.4)||!q.closed&&Math.abs(d)<(q.closed===undefined&&exiting ? .43 : reach)
 }
 return (outer,inner)=>{
  const p=g.player.pos,dx=p.x-t.x,dz=p.z-t.z,d2=dx*dx+dz*dz;
  for(const q of leaves){
   let close=!(q.i<2?outer:inner);
   if(close&&d2<95**2&&blocked(q,p,.88,true))close=false;
   if(close&&!q.closed)for(const k of g.vehicles?.cars||[]){
    const b=k.body;if(b&&blocked(q,b.pos,(b.kit?.extents?.[1]??3.6)+.44,false)){close=false;break}
   }
   if(close&&!q.closed&&q.barrier.occupied())close=false;
   if(q.closed!==close){
    q.closed=close;q.barrier.set(close)
   }
   const visible=close&&d2<300**2;
   if(visible&&!q.mesh)q.mesh=shutter(g,t,q.v,q.i>=2);
   if(q.mesh)q.mesh.visible=visible
  }
  const show=!off&&p.distanceToSquared(centre)<60**2;
  if(show&&!handle)handle=lever(g,t);
  if(handle)handle.visible=show
 }
}
