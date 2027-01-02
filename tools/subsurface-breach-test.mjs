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
const B=new Batch(),C=new Colliders(),scene=new Scene(),m=new MeshBasicMaterial();
const materials={opaque:m,cutout:m,farWall:m};
const save=globalThis.fetch;
let u;
try{
 globalThis.fetch=async url=>new Response(readFileSync(url));
 u=await buildSurvey({heightAt:()=>8.52},B,C,materials,scene)
}finally{globalThis.fetch=save}

const sub=u.subsurface;
const lp=u.prisons.find(p=>p.id==='liberty');
const ph=new Physics();
ph.build(C.build());

function walk(points,height=1.85){
 const motor=new Motor(ph),pos=points[0].clone(),v=new Vector3();
 motor.grounded=true;
 for(const goal of points.slice(1)){
  const dx=goal.x-pos.x,dz=goal.z-pos.z,n=Math.ceil(Math.hypot(dx,dz)*10);
  for(let i=0;i<n;i++){
   v.set(dx/n*40,0,dz/n*40);
   motor.move(pos,v,height,1/40);
   assert.ok(motor.grounded&&!motor.hitWall&&motor.headroom(pos,height),'blocked at '+pos.toArray().map(q=>+q.toFixed(2)));
  }
  assert.ok(pos.distanceTo(goal)<.22,'reached '+pos.toArray().map(q=>+q.toFixed(2))+' instead of '+goal.toArray().map(q=>+q.toFixed(2)))
 }
}

test('Relay spur connects physically to Liberty Prison under-yard works tunnel through all 3 parallel locks',()=>{
 const doors=sub.bind({physics:ph,scene,world:{materials}});
 const breachDoors=doors.filter(d=>d.id.startsWith('breach-'));
 assert.deepEqual(breachDoors.map(d=>[d.id,d.method]),[
  ['breach-card','card'],
  ['breach-blast','blast'],
  ['breach-oneway','oneway']
 ]);

 const spur=new Vector3(-821,15,-710);
 const forkW=new Vector3(-811,15,-710);
 const forkE=new Vector3(-795,15,-710);
 const pre=sub.breach.prePt.clone();
 const portal=lp.at(-20.85,31.9,-4.4);
 const insideFront=lp.at(-20.85,29.0,-4.4);
 const insideElbow=lp.at(-20,25.0,-4.4);

 const routes={
  'breach-card':[spur,forkW,forkE,pre,portal,insideFront,insideElbow],
  'breach-blast':[spur,forkW,new Vector3(-811,15,-698),new Vector3(-795,15,-698),forkE,pre,portal,insideFront,insideElbow],
  'breach-oneway':[spur,forkW,new Vector3(-811,15,-698),new Vector3(-811,15,-686),new Vector3(-795,15,-686),new Vector3(-795,15,-698),forkE,pre,portal,insideFront,insideElbow]
 };

 for(const d of breachDoors){
  const r=routes[d.id];
  // Closed lock blocks passage and line of sight.
  const mid=d.pos.clone().add(new Vector3(0,1.2,0));
  assert.equal(ph.lineOfSight(mid.clone().addScaledVector(d.normal,2),mid.clone().addScaledVector(d.normal,-2)),false);
  assert.throws(()=>walk(r),/blocked/);

  // Opening this lock permits full standing traversal into Liberty Prison's tunnel and back out.
  d.setOpen(true);
  assert.equal(ph.lineOfSight(mid.clone().addScaledVector(d.normal,2),mid.clone().addScaledVector(d.normal,-2)),true);
  walk(r);
  walk([...r].reverse());
  d.setOpen(false)
 }
});

test('breach lock rules: Liberty card quiet entry, underground-only explosive breach, prison-side one-way latch, save/reload and replay isolation',()=>{
 const events=new Map();
 const interactables=[];
 let hasCard=false;
 const player={
  pos:new Vector3(-804,15,-710),alive:true,mode:'walk',carrying:false,
  addInteractable(it){interactables.push(it);return ()=>{const i=interactables.indexOf(it);if(i>=0)interactables.splice(i,1)}}
 };
 const g={
  physics:ph,scene,world:{materials},player,
  city:{bases:{sites:[{id:'liberty',captured:false,state:{get cards(){return {1:hasCard}}}}]}},
  mission:{id:'stairs'},story:{roaming:true},
  bus:{on:(id,fn)=>events.set(id,fn),emit(){}}
 };
 const doors=sub.bind(g);
 const locks=tunnelLocks(g,doors);
 locks.update();

 // 1. Pass lock requires Liberty clearance 1.
 const cardIt=interactables.find(i=>i.id==='tunnel-breach-card');
 assert.ok(cardIt&&cardIt.enabled());
 assert.match(cardIt.deny||'',/clearance 1/i);
 hasCard=true;
 assert.ok(cardIt.enabled()&&!cardIt.deny);
 cardIt.onUse();
 assert.equal(locks.isOpen('breach-card'),true);

 // 2. Blast lock ignores street-level blasts overhead, opens for an underground blast.
 const blast=events.get('explosion');
 blast({by:'player',pos:new Vector3(-804,u.ground(-804,-698),-698),radius:10});
 locks.update();
 assert.equal(locks.isOpen('breach-blast'),false);
 blast({by:'player',pos:new Vector3(-804.2,15.2,-698),radius:6});
 locks.update();
 assert.equal(locks.isOpen('breach-blast'),true);

 // 3. One-way latch is bolted from the East (Prison) side only.
 player.pos.set(-804.2,15,-686); // West (Relay) side
 locks.update();
 const latchIt=interactables.find(i=>i.id==='tunnel-breach-oneway');
 assert.ok(latchIt&&latchIt.enabled());
 assert.match(latchIt.deny||'',/other side/i);
 player.pos.set(-801.8,15,-686); // East (Prison) side
 locks.update();
 assert.ok(latchIt.enabled()&&!latchIt.deny);
 latchIt.onUse();
 assert.equal(locks.isOpen('breach-oneway'),true);

 // 4. Save/reload persistence.
 const snap=locks.snapshot();
 locks.restore({v:1,open:[]});locks.update();
 assert.equal(locks.isOpen('breach-card'),false);
 locks.restore(snap);locks.update();
 assert.equal(locks.isOpen('breach-card'),true);
 assert.equal(locks.isOpen('breach-blast'),true);
 assert.equal(locks.isOpen('breach-oneway'),true);

 // 5. Overhead rock seal check along the climbing gallery.
 for(const p of [new Vector3(-803,16.5,-710),new Vector3(-795,16.5,-710),sub.breach.prePt.clone().add(new Vector3(0,1.5,0))]){
  assert.equal(ph.lineOfSight(p,new Vector3(p.x,u.ground(p.x,p.z)+1.5,p.z)),false,'overhead leak at '+p.toArray());
 }
});
