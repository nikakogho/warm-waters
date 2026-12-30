import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Motor} from '../src/player/motor.js';
import {subsurfaceCut} from '../src/city/subsurface.js';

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
const route=u.subsurface;
const ph=new Physics();
ph.build(C.build());
const [south,north]=route.mouths;
const at=(x,z,y)=>new Vector3(x,y??u.ground(x,z),z);
const points=z=>[at(-747,-328),at(-747,z,10),at(-723,z,10),at(-723,-518)];
function walk(points){
 const motor=new Motor(ph),pos=points[0].clone(),v=new Vector3();
 motor.grounded=true;
 for(const goal of points.slice(1)){
  const dx=goal.x-pos.x,dz=goal.z-pos.z,n=Math.ceil(Math.hypot(dx,dz)*10);
  for(let i=0;i<n;i++){
   v.set(dx/n*40,0,dz/n*40);
   motor.move(pos,v,1.85,1/40);
   assert.ok(motor.grounded&&!motor.hitWall&&motor.headroom(pos,1.85),'blocked '+pos.toArray());
  }
  assert.ok(pos.distanceTo(goal)<.14,'reached '+pos.toArray()+' instead of '+goal.toArray())
 }
}
test('each 6m opening replaces one verge tile, leaves street height and provides walkable stairs',()=>{
 assert.equal(route.mouths.length,2);
 for(const [k,d] of [[south,-1],[north,1]]){
  const {x,z,y}=k.pos;
  assert.equal(y,u.ground(x,z));
  assert.ok(subsurfaceCut(x-3,z+Math.min(0,d*6)));
  assert.ok(!subsurfaceCut(x+3,z+Math.min(0,d*6)));
  assert.ok(u.distance(x,z)>10);
  for(const s of [-1,1]){
   const side=x+s*2.12;
   // Side jambs shut off access above the stair. Centre entrance stays clear.
   assert.ok(!ph.lineOfSight(at(side,z-d,y+1.5),at(side,z+d,y+1.5)));
   const lane=x+s*1.45;
   assert.ok(ph.lineOfSight(at(lane,z-d,y+1.9),at(lane,z+d,y+1.9)))
  }
  assert.ok(Math.abs(ph.groundAt(x,z+d*2,y+4).point.y-y-3.12)<.005);
  assert.ok(!ph.lineOfSight(at(x,z-d,y+2.6),at(x,z+d,y+2.6)));
  assert.ok(ph.groundAt(x,z+d*5,y+.4).point.y<y-2.6);
  for(const a of [-1,1]){
   const w=x+a*2.67;
   assert.ok(Math.abs(ph.groundAt(w,z+d*3,y+1).point.y-u.ground(w,z+d*3))<.03)
  }
 }
});
test('open-for-navigation route supports continuous standing traversal in either direction on either branch',()=>{
 route.prepNav(ph);
 for(const z of [-414,-432]){
  const legs=points(z);
  walk(legs);walk(legs.reverse())
 }
});
test('locked gates block sight and feet, independently open the correct path',()=>{
 const doors=route.bind({physics:ph,scene,world:{materials}});
 const see=d=>{
  const mid=d.pos.clone().add(new Vector3(0,1,0));
  return ph.lineOfSight(mid.clone().addScaledVector(d.normal,2),mid.addScaledVector(d.normal,-2))
 };
 assert.ok(doors.every(d=>d.pos.y===10));
 assert.deepEqual(doors.map(d=>d.method),['card','oneway']);
 assert.deepEqual(doors.map(see),[false,false]);
 for(const d of doors){
  const z=d.pos.z;
  assert.throws(()=>walk(points(z)),/blocked/);
  d.setOpen(true);
  assert.equal(see(d),true);
  assert.equal(see(doors.find(other=>other!==d)),false);
  walk(points(z));
  d.setOpen(false)
 }
});

test('old saves inside new masonry recover on pavement, legal roof, stairs and tunnel saves retain height',()=>{
 for(const [m,d] of [[south,-1],[north,1]]){
  const {x,y,z}=m.pos;
  for(const a of [[x+2.1,y,z+d*3],[x,y,z+d*6]]){
   const [u,h,v]=route.resume(a);
   assert.ok(Math.abs(h-ph.groundAt(u,v,h+.5).point.y)<.02);
   assert.ok((v-z)*d<0)
  }
  for(const a of [[x,y+3.12,z+d*2],[x,y-1,z+d*2],[x,y-3.2,z+d*6],[x,y-6.6,z+d*12]]){
   assert.equal(route.resume(a),a)
  }
 }
});
test('gallery seals both walls and blocks overhead sight under the streets',()=>{
 for(const [x,z,y] of [[-747,-390,9],[-723,-451,11],[-747,-399,9.4]]){
  const eye=new Vector3(x,y+1.5,z);
  for(const d of [-1,1])assert.equal(ph.lineOfSight(eye,new Vector3(x+d*3,y+1.5,z)),false);
  assert.equal(ph.lineOfSight(eye,new Vector3(x,u.ground(x,z)+1.5,z)),false)
 }
});
