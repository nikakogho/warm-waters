// Underground infiltration breach: West Clinic (Vera) -> Vera Military Base (base-vera) under-yard works tunnel.
// Verifies physical geometry, watertight portal collar, zero street sightlines, all 3 parallel lock doors
// (Vera tier-1 pass, explosive blast bulkhead, base-side one-way escape latch), save/reload and replay isolation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Motor} from '../src/player/motor.js';
import {tunnelLocks} from '../src/city/tunnel-locks.js';

globalThis.location={search:'?city=1&survey=1&cityMast=0'};
const {buildSurvey}=await import('../src/city/survey.js');
const B=new Batch(),C=new Colliders(),scene=new Scene(),m=new MeshBasicMaterial(),materials={opaque:m,cutout:m,farWall:m},save=globalThis.fetch;
let u;
try{globalThis.fetch=async url=>new Response(readFileSync(url));u=await buildSurvey({heightAt:()=>8.52},B,C,materials,scene)}finally{globalThis.fetch=save}
const sub=u.subsurface,vb=sub.veraBreach,base=u.bases.find(b=>b.id==='vera'),ph=new Physics();
ph.build(C.build());

function walk(points,height=1.85,speed=4){
 const motor=new Motor(ph),pos=points[0].clone(),v=new Vector3();motor.grounded=true;
 for(const goal of points.slice(1)){
  const dx=goal.x-pos.x,dz=goal.z-pos.z,n=Math.ceil(Math.hypot(dx,dz)/speed*40);
  for(let i=0;i<n;i++){
   v.set(dx/n*40,0,dz/n*40);motor.move(pos,v,height,1/40);
   assert.ok(motor.grounded&&!motor.hitWall&&motor.headroom(pos,height),'blocked at '+pos.toArray().map(q=>+q.toFixed(2)))
  }
  assert.ok(Math.hypot(pos.x-goal.x,pos.z-goal.z)<.35,'missed '+goal.toArray().map(q=>+q.toFixed(2))+' at '+pos.toArray().map(q=>+q.toFixed(2)))
 }
}

test('West Clinic Store connects physically to Vera Military Base under-yard works tunnel through all 3 parallel locks',()=>{
 assert.ok(vb&&vb.gates.length===3,'three parallel vera breach doors built');
 const doors=sub.bind({physics:ph,scene,world:{materials}}).filter(d=>d.id.startsWith('vera-breach-'));
 assert.equal(doors.length,3);

 // With all 3 doors shut, Clinic side (-1713) is blocked from Base side (-1697) on every lane.
 for(const d of doors)d.setOpen(false);
 for(const z of [-1780,-1792,-1804]){
  assert.throws(()=>walk([new Vector3(-1713,25,z),new Vector3(-1697,25,z)]),/blocked/,'lane '+z+' blocked when shut')
 }

 // Open each lane independently and walk Clinic Store -> lock chamber -> gallery -> Vera Base under-yard tunnel!
 const intoBase=base.at(-29,51,-4.4);
 const galleryPts=vb.line.slice(1).map(([x,z,y])=>new Vector3(x,y,z));
 const storeStart=new Vector3(-1697,26,-1748);
 for(const [idx,z] of [[-1780],[-1792],[-1804]].map((a,i)=>[i,a[0]])){
  doors[idx].setOpen(true);
  const route=[
   storeStart,
   new Vector3(-1697,25,-1768),
   new Vector3(-1713,25,-1768),
   new Vector3(-1713,25,z),
   new Vector3(-1697,25,z),
   new Vector3(-1697,25,-1804),
   ...galleryPts,
   intoBase
  ];
  walk(route);
  walk([...route].reverse());
  doors[idx].setOpen(false)
 }

 // Solid ground exists above every leg and street sightlines cannot penetrate the gallery.
 for(const l of sub.legs.filter(q=>q.breach)){
  for(let k=1;k<l.n-1;k+=3){
   const x=l.x+l.dx*k,z=l.z+l.dz*k,y=l.y+(l.end-l.y)*k/l.n,g=u.ground(x,z);
   assert.ok(Number.isFinite(g),'defined ground above '+x.toFixed(1)+','+z.toFixed(1));
   assert.ok(!ph.lineOfSight(new Vector3(x,y+1.5,z),new Vector3(x,g+1.6,z)),'no sky leak at '+x.toFixed(1)+','+z.toFixed(1))
  }
 }
});

test('Vera breach lock rules: Vera pass quiet entry, underground-only explosive breach, base-side one-way latch, save/reload & replay isolation',()=>{
 const events=new Map(),interactables=[];
 const player={pos:new Vector3(-1706.2,25,-1780),alive:true,mode:'walk',carrying:false,
  addInteractable(it){interactables.push(it);return ()=>{const i=interactables.indexOf(it);if(i>=0)interactables.splice(i,1)}}};
 const veraSite={id:'vera',captured:false,state:{captured:false,cards:{1:false}}};
 const g={physics:ph,scene,world:{materials},player,city:{bases:{sites:[veraSite]},requestSave(){}},
  mission:{id:'stairs'},story:{roaming:true},audio:{playAt(){}},ui:{toast(){}},
  bus:{on:(id,fn)=>events.set(id,fn),emit(){}}};
 const doors=sub.bind(g).filter(d=>d.id.startsWith('vera-breach-'));
 const locks=tunnelLocks(g,doors);
 locks.restore();locks.update();

 // 1. Card door requires Vera tier-1 pass.
 const cardIt=interactables.find(i=>i.id==='tunnel-vera-breach-card');
 assert.ok(cardIt&&cardIt.enabled()&&cardIt.deny,'denied without Vera pass');
 veraSite.state.cards[1]=true;
 assert.ok(cardIt.enabled()&&!cardIt.deny,'allowed with Vera pass');
 cardIt.onUse();
 assert.equal(locks.isOpen('vera-breach-card'),true);

 // 2. Blast bulkhead opens only from player's underground explosive, not from street above.
 const boom=events.get('explosion');
 boom({by:'player',pos:new Vector3(-1705,u.ground(-1705,-1792),-1792),radius:10});locks.update();
 assert.equal(locks.isOpen('vera-breach-blast'),false,'street blast cannot breach');
 boom({by:'player',pos:new Vector3(-1706,25.2,-1792),radius:6});locks.update();
 assert.equal(locks.isOpen('vera-breach-blast'),true,'underground blast breaches bulkhead');

 // 3. One-way latch is denied from Clinic side (-1706.2) and opens from Vera Base side (-1703.8).
 player.pos.set(-1706.2,25,-1804);locks.update();
 const latchIt=interactables.find(i=>i.id==='tunnel-vera-breach-oneway');
 assert.ok(latchIt&&latchIt.enabled()&&latchIt.deny,'denied from Clinic side');
 player.pos.set(-1703.8,25,-1804);
 assert.ok(latchIt.enabled()&&!latchIt.deny,'allowed from Vera Base side');
 latchIt.onUse();
 assert.equal(locks.isOpen('vera-breach-oneway'),true);

 // 4. Save/reload persistence + replay isolation.
 const snap=locks.snapshot();
 const locks2=tunnelLocks(g,doors);
 locks2.restore(snap);locks2.update();
 assert.equal(locks2.isOpen('vera-breach-card'),true);
 assert.equal(locks2.isOpen('vera-breach-blast'),true);
 assert.equal(locks2.isOpen('vera-breach-oneway'),true);

 const replay=tunnelLocks({...g,replayId:'baths'},doors);
 replay.restore(snap);replay.update();
 assert.equal(replay.isOpen('vera-breach-card'),false);
});
