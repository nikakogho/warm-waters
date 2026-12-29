import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {fieldAid} from '../src/ai/field-aid.js';
import {CLIPS,I,N} from '../src/actors/poses.js';

function scene(){
 const bus=new Bus(),events=[],clips=[];
 bus.on('enemy:aid',e=>events.push(e.stage));
 const rifle=(id,x,health)=>({id,type:'rifleman',pos:new Vector3(x,0,0),health,maxHealth:100,alive:true,
  yaw:Math.PI/2,state:'combat',lastSeen:-99,hitT:-99,role:'hold',token:2,burst:2,mag:12,canShoot:true,
  actor:{play:k=>clips.push(k)},goal:new Vector3()});
 const p=rifle('patient',0,30),h=rifle('helper',.9,100);
 const A={ctx:{bus},running:true,level:'combat',enemies:[p,h],squad:{known:true,pos:new Vector3(0,0,25)},
  los:(from,to)=>to.z<10,apart:()=>false,t:12,
  paths:{cancel(){},snap:q=>q.clone(),request:(e,a,b,done)=>done([b.clone()])}};
 const aid=fieldAid(A);
 const tick=(n=1)=>{for(let i=0;i<n;i++){A.t+=.1;aid.update(.1)}};
 return {A,p,h,tick,bus,events,clips}
}

test('the helper has to reach the casualty and spend three seconds treating him without firing',()=>{
 const {h,p,tick,events,clips}=scene();
 h.pos.x=5;tick(6);assert.deepEqual(events,['approach']);assert.ok(h.path);assert.equal(p.health,30);
 h.pos.copy(h.goal);tick(27);
 for(const e of [h,p]){
  assert.ok(e.aid&&e.crouch&&!e.canShoot);
  assert.equal(e.token,0);assert.equal(e.burst,0);assert.equal(e.mag,12)
 }
 assert.ok(clips.includes('dressWound'));assert.equal(p.health,30);
 tick(5);assert.deepEqual(events,['approach','treating','treated']);assert.equal(p.health,46);
 assert.ok(h.canShoot&&p.canShoot&&!h.aid&&!p.aid);assert.equal(h.health,100);
 p.health=15;tick(150);assert.equal(p.health,15);assert.equal(events.length,3)
});

test('no exposed, isolated, scripted, surrendering or incompatible assignments',()=>{
 for(const exclude of [
  f=>f.A.los=()=>true,f=>f.A.los=()=>false,f=>f.A.apart=()=>true,
  f=>f.A.squad.known=false,f=>f.p.health=0,f=>f.p.health=36,f=>f.p.script=true,
  f=>f.p.type='heavy',f=>f.p.yielded=true,f=>f.p.orderedUntil=99,f=>f.p.held=true,
  f=>f.h.health=50,f=>f.h.duty=true,f=>f.h.sees=1,f=>f.h.pos.y=4,f=>f.h.pos.x=13,
  f=>f.h.role='flank',f=>f.h.phase='duck',f=>f.h.coverUntil=99,f=>f.h.state='alarm',
  f=>f.A.ctx.city={fuelDrums:{dangerAt:()=>true}}
 ]){
  const f=scene();exclude(f);f.tick(50);
  assert.deepEqual(f.events,[],String(exclude))
 }
});

test('interruption leaves kills, prisoners, off-roster soldiers and replacement slots alone',()=>{
 for(const interrupt of [
  f=>{f.p.alive=false;f.p.health=0;f.p.state='dead'},
  f=>{f.h.alive=false;f.h.yielded=true;f.h.state='surrender'},
  f=>f.A.enemies.splice(0,1),f=>f.p.giveT=.15,f=>f.h.disarmed=true,
  f=>f.h.held=true,f=>f.h.sees=1,f=>f.A.los=()=>true,
  f=>f.bus.emit('enemy:hit',{enemy:f.h}),f=>f.bus.emit('explosion',{pos:f.p.pos,radius:4}),
  f=>f.bus.emit('impact',{point:f.p.pos.clone().setZ(.9)})
 ]){
  const f=scene();f.tick(23);interrupt(f);
  const before=f.A.enemies.map(e=>[e.id,e.health,e.state,e.alive]);
  f.tick(16);assert.deepEqual(f.events,['approach','treating','interrupted'],String(interrupt));
  assert.deepEqual(f.A.enemies.map(e=>[e.id,e.health,e.state,e.alive]),before);
  assert.ok(!f.h.aid&&!f.p.aid)
 }
});

test('blocked paths time out and reset discards an incomplete attempt',()=>{
 const f=scene();f.h.pos.x=4;f.tick(45);assert.deepEqual(f.events,['approach','interrupted']);
 const b=scene();b.tick(22);b.bus.emit('reset');b.A.enemies=[];b.tick(50);
 assert.equal(b.p.health,30);assert.ok(!b.h.aid&&!b.p.aid)
});

test('a helper stopping short of the nav cell only steps closer over walkable ground',()=>{
 for(const safe of [false,true]){
  const {A,h,p,tick}=scene();
  h.pos.x=4;tick(1);
  h.path=null;h.pos.x=1.14;
  A.paths.ok=()=>safe;
  tick(1);assert.equal(h.aid,safe);
  if(safe){
   h.pos.copy(h.goal);tick(33);assert.equal(p.health,46)
  }else assert.equal(p.health,30)
 }
});

test('the dressing clip releases only the support hand',()=>{
 const pose=new Float32Array(N);pose[I.wr]=pose[I.wl]=1;
 CLIPS.dressWound.fn(pose,1);
 assert.equal(pose[I.wr],1);assert.equal(pose[I.wl],0);
 assert.ok(pose[I.lz]<-.5&&pose.every(Number.isFinite))
});
