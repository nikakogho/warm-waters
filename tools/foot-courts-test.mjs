import {Motor} from '../src/player/motor.js';
import test from 'node:test';
// Node-only static survey integration audit. Dynamic vehicles and mission NPCs
// are separate tests. This builds the actual collider BVH with a flat seam.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';

globalThis.location={search:'?city=1&survey=1'};
const {buildSurvey}=await import('../src/city/survey.js');
async function localSurvey(){
 const material=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics(),scene=new T.Scene();
 const mats={opaque:material,cutout:material,farWall:material};
 const fetch=globalThis.fetch;
 let u;
 try{
  globalThis.fetch=async url=>{
   assert.equal(url.protocol,'file:');
   return new Response(await fs.readFile(url))
  };
  u=await buildSurvey({heightAt:()=>8.52},new Batch(),C,mats,scene);
 }finally{globalThis.fetch=fetch}
 ph.build(C.build());
 return {u,ph}
}
const {u,ph}=await localSurvey(),down=new T.Vector3(0,-1,0);

const motor=new Motor(ph);
function check(pos,tolerance=.025){
 const q=ph.raycast(pos.clone().add(new T.Vector3(0,.33,0)),down,.77);
 assert.ok(q&&q.normal.y>.7&&Math.abs(q.point.y-pos.y)<tolerance,'floor '+pos.toArray());
 const feet=pos.clone();feet.y=q.point.y;
 assert.ok(motor.fits(feet,1.85),'blocked '+pos.toArray())
}

for(const t of u.courtyards)test(t.id+' has two walkable mouths and a clear pedestrian route',()=>{
 const {at,points}=t;
 const distance=p=>Math.hypot(p.x-at(0).x,p.z-at(0).z);
 for(const path of [points,points.slice().reverse()]){
  const start=path[0].clone(),end=path.at(-1),v=end.clone().sub(start);
  v.y=0;
  const steps=Math.ceil(v.length()/.12);
  v.multiplyScalar(30/steps);
  motor.grounded=true;
  for(let i=0;i<steps;i++){
   motor.move(start,v,1.85,1/30);
   assert.ok(motor.grounded&&!motor.hitWall)
  }
  assert.ok(start.distanceTo(end)<.1)
 }
 for(const p of [points[0],points.at(-1)])assert.ok(Math.abs(u.distance(p.x,p.z)-11)<.15);
 for(let d=distance(points[0]);d<=distance(points.at(-1));d+=.15){
  for(const a of (t.id==='funicular'?[-.38,0,.38]:[-1.1,0,1.1])){
   const q=at(d,a);check(q);
   assert.ok(u.navWhere(q.x,q.z));
   assert.equal(u.courtResume(q.x,q.z),null)
  }
 }
 for(const {d} of t.gates){
  const q=at(d,3),[x,z]=t.id==='funicular'?u.serviceResume(q.x,q.y,q.z,.32,1.8):u.courtResume(q.x,q.z);
  check(new T.Vector3(x,u.ground(x,z),z))
 }
});

test('the lower funicular switchback has two sheltered returns and an exposed centre',()=>{
 const {at,points,start,end}=u.courtyards.find(t=>t.id==='funicular');
 // A former dead zone for the navigation mesh, still inside the ribbon barriers.
 const mid=at((start+end)/2);
 assert.ok(u.distance(mid.x,mid.z)>23&&u.navWhere(mid.x,mid.z));
 assert.ok(points[0].distanceTo(points.at(-1))<40);
 for(const side of [-1,1]){
  const d=side<0?start+7:end-7;
  const from=at(d+side*3,side*1.53,1.6),behind=at(d-side*2,side*1.53,1.6);
  check(at(d-side*2,side*1.53));
  assert.equal(ph.lineOfSight(from,behind),false);
  assert.equal(ph.lineOfSight(at(d+side*3,0,1.6),at(d-side*2,0,1.6)),true);
  const blocked=at(d,side*1.53);
  const [x,z]=u.serviceResume(...blocked.toArray(),.32,1.8);
  const old=blocked.toArray(),safe=at(d).toArray();
  assert.deepEqual(u.resumePosition(old,9),[x,u.ground(x,z)+.04,z]);
  assert.equal(u.resumePosition(safe,9),safe);
  assert.equal(u.resumePosition(old,10),old);
  check(new T.Vector3(x,u.ground(x,z),z))
 }
 for(const d of [start,end]){
  // A pedestrian fits the throat. Neither wheel track of a centred car does.
  for(const x of [-.91,.91])assert.equal(ph.lineOfSight(at(d-2,x,.5),at(d+2,x,.5)),false)
 }
});

import {footCourts} from '../src/city/foot-courts.js';
test('courtyards reuse the street atlas and bounded geometry',()=>{
 const b=new Batch();
 footCourts(b,new Colliders(),{lines:u.lines,ground:u.ground,distance:u.distance});
 let total=0,detail=0,bytes=0;
 for(const [key,v] of b.b){
  const mesh=b.geometry(v),n=mesh.index.count/3;
  assert.ok(mesh.attributes.position.array.every(Number.isFinite),'courtyard detail left the sampled ground');
  total+=n;
  if(+key.split('|')[1]>0)detail+=n;
  bytes+=mesh.index.array.byteLength+Object.values(mesh.attributes).reduce((n,a)=>n+a.array.byteLength,0)
 }
 console.log({total,detail,bytes});
 assert.ok(total<24000&&bytes<1800000)
});
