import {Motor,STEP} from '../src/player/motor.js';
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

const k=u.kitchen,motor=new Motor(ph);
function check(pos,tolerance=.025){
 const q=ph.raycast(pos.clone().add(new T.Vector3(0,.33,0)),down,.77);
 assert.ok(q&&q.normal.y>.7&&Math.abs(q.point.y-pos.y)<tolerance,'floor '+pos.toArray());
 const feet=pos.clone();feet.y=q.point.y;
 assert.ok(motor.fits(feet,1.85),'blocked '+pos.toArray())
}
test('house anchors stand clear of furniture, gateways and both floor slabs',()=>{
 for(const p of [k.door,k.nan,k.stand,k.lower,k.street,...k.cellar])check(p);
 const hit=ph.raycast(k.table.clone().add(new T.Vector3(0,.2,0)),down,.5);
 assert.ok(Math.abs(hit.point.y-k.table.y)<.01)
});
test('street gate, courtyard, timber stair and gallery reach the top kitchen door',()=>{
 for(let z=-.5;z>-3.1;z-=.1){
  const p=k.at(0,z);p.y=u.ground(p.x,p.z);check(p)
 }
 for(let z=-3.75;z>=-4.45;z-=.1)check(k.at(0,z));
 for(let x=0;x<=1;x+=.1)check(k.at(x,-4.45));
 for(let z=-4.45;z>-15;z-=.1){
  const h=Math.min(3.2,.14+Math.max(0,-z-5)*3.06/5.8);
  check(k.at(1,z,h),.19)
 }
});
test('lower wine store reaches the yard and the side lane separately',()=>{
 for(let z=-16;z<=-4;z+=.1)check(k.at(5,z),STEP);
 for(let x=5;x<=8.99;x+=.1)check(k.at(x,-16),STEP);
 for(let x=9.4;x<=12;x+=.1){
  const p=k.at(x,-16);p.y=u.ground(p.x,p.z);check(p)
 }
});
