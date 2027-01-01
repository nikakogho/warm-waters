// CPU only. Real survey geometry, kerb traffic, checkpoints and character capsule.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,Matrix4,MeshBasicMaterial,Scene,Vector3} from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Motor} from '../src/player/motor.js';
globalThis.location={search:'?city=1&survey=1&mission=stairs&cityMast=0'};
const {buildSurvey}=await import('../src/city/survey.js');
const {SITE:s}=await import('../src/city/key-site.js');
const C=new Colliders(),ph=new Physics(),m=new MeshBasicMaterial(),original=globalThis.fetch;
let u;
try{
 globalThis.fetch=async url=>new Response(readFileSync(url));
 u=await buildSurvey({heightAt:()=>8.52},new Batch(),C,{opaque:m,farWall:m,cutout:m},new Scene())
}finally{globalThis.fetch=original}
ph.build(C.build());
const point=([x,z],h=.03)=>new Vector3(x,u.ground(x,z)+h,z);
const dist=([x,z],[a,b])=>Math.hypot(x-a,z-b);
const {pts,step,length}=s.road;
const cars=[pts[0],pts.at(-Math.round(7.6/step))];
test('the full officer circuit clears the real kerb, parked cars and checkpoint',()=>{
 assert.ok(length>200&&s.loop[0]===s.stop);
 const hull=new Box3(new Vector3(-1,.25,-2.3),new Vector3(1,1.92,2.3));
 const matrix=new Matrix4();
 for(const [i,p] of pts.entries()){
  const next=pts[(i+1)%pts.length],d=next.clone().sub(p);
  assert.ok(Math.abs(d.length()-step)<.04);
  assert.ok(Math.abs(p.y-u.ground(p.x,p.z))<.05);
  matrix.makeRotationY(Math.atan2(d.x,d.z)).setPosition(p);
  assert.ok(!ph.bvh.intersectsBox(hull,matrix),'hull obstructed at '+i);
  for(const q of u.parked)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>3.3,q.id);
  for(const q of u.army.gates)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>16,q.id)
 }
 for(const p of cars)for(const q of u.army.loops)for(const t of q.pts)assert.ok(p.distanceTo(t)>4.4);
});
test('interaction targets lie on the ground outside the cars without overlapping sentries',()=>{
 const motor=new Motor(ph);
 const controls=[s.desk,s.radio,s.publish,s.contact,s.keys,s.hearing,s.annex,s.challenge];
 for(const a of controls){
  for(const b of controls)if(a!==b)assert.ok(dist(a,b)>3.9);
  for(const p of cars)assert.ok(point(a).distanceTo(p)>5);
 }
 for(const a of [s.keys,s.hearing])assert.ok(dist(a,s.contact)<6);
 for(const a of [...controls,...s.guests]){
  const p=point(a);
  assert.ok(motor.fits(p,1.78)&&motor.support(p,.2,.2).hit,'blocked foot position '+a);
  for(const q of u.army.gates.flatMap(g=>g.guards).concat(u.army.vehicles,u.army.beats))assert.ok(dist(a,[q.x,q.z])>16,q.id)
 }
 assert.ok(ph.lineOfSight(point(s.challenge,1.5),point(s.commander,1.35)));
 assert.ok(ph.lineOfSight(point(s.guests[3],1.5),point(s.guests[0],1.45)))
});
test('the wedding party has a distinct passage from the officer walk, in both directions',()=>{
 const route=s.walk;
 assert.ok(dist(route[0],s.stop)>2.5&&dist(route[0],s.stop)<3.1);
 assert.ok(dist(route.at(-1),s.contact)>1.3&&dist(route.at(-1),s.contact)<1.8);
 const p=point(route[0]),motor=new Motor(ph);
 motor.grounded=true;
 for(const end of [...route.slice(1),...route.slice(0,-1).reverse()]){
  const to=point(end),d=to.clone().sub(p).setY(0),steps=Math.ceil(d.length()/.08);
  d.multiplyScalar(60/steps);
  for(let i=0;i<steps;i++){
   motor.move(p,d.clone(),1.78,1/60);
   for(const pos of [...s.guests,s.desk,s.radio,s.publish,s.contact,s.hearing,s.keys])
    assert.ok(dist([p.x,p.z],pos)>1.2,'too near '+pos);
   for(const car of cars)assert.ok(car.distanceTo(p)>2.6)
  }
  assert.ok(motor.grounded&&p.distanceTo(to)<.28,'blocked '+p.toArray())
 }
});
