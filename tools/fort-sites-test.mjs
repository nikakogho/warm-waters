// Node-only static survey integration audit. Dynamic vehicles and mission NPCs
// are separate tests. This builds the actual collider BVH with a flat seam.
import {buildForts} from '../src/city/fort-geometry.js';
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
const {u,ph}=await localSurvey();
import {districtAt} from '../src/city/occupation.js';
function clear(p){
 const s=ph.depenetrate(p.clone().setY(p.y+.02),.36,1.85);
 assert.ok(!s.wall&&!s.ceil,JSON.stringify(p))
}
assert.equal(u.forts.length,5);
for(const t of u.forts){
 assert.equal(t.district,districtAt(t,true));
 for(const p of [...t.guards,...t.patrol,t.at(0,11)]){
  clear(p);
  assert.ok(u.inFort(p.x,p.z));
 }
 for(const [point,x,z] of [[t.flag,0,-.4],[t.console,11,-1.4],[t.alarm,-12,2]]){
  clear(t.at(x,z));
  assert.ok(ph.lineOfSight(t.at(x,z,1.58),point),t.id+' '+[x,z])
 }
 for(let z=-.5;z<15;z+=.25)clear(t.at(0,z));
 for(let x=-17;x<=17;x+=.25)clear(t.at(x,4));
 for(let x=15;x<=20;x+=.25)for(const side of [-1,1])clear(t.at(side*x,1.6));
 for(let z=-9;z<=4;z+=.25)clear(t.at(-10.5,z));
 for(let x=-18;x<=18;x+=.25)clear(t.at(x,-5.35));
 for(const k of ['liberate','sabotage','mute']){
  t[k](true);t[k](false)
 }
}

// Measure only the additional atlas geometry. Indicators and waving flags
// have one mesh each per outpost, independent of the number of static props.
const batch=new Batch();
buildForts(batch,new Colliders(),{ground:u.ground,lines:u.lines},new T.Scene());
let near=0,total=0,bytes=0;
for(const [key,b] of batch.b){
 const g=batch.geometry(b);
 total+=g.index.count/3;
 if(+key.split('|')[1]>0)near+=g.index.count/3;
 bytes+=g.index.array.byteLength+Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)
}
console.log({total,near,bytes});
assert.ok(total<20000&&bytes<1440000);

// The forward wall still protects the motor pool while the gap and
// crouch-height blast screens give the document run a physical route.
const garrison=u.forts.find(t=>t.id==='barracks');
assert.equal(garrison.guards.length,8);
for(let x=-10.5;x<=-7;x+=.125)clear(garrison.at(x,-4.45));
for(let x=-22;x<=-10.5;x+=.25)clear(garrison.at(x,-8.5));
for(let z=-5;z<=-4.45;z+=.125)clear(garrison.at(-7,z));
assert.ok(ph.lineOfSight(garrison.at(-7,-4.45,.95),garrison.safe));
for(const x of [-16.3,-4]){
 const eye=garrison.at(x,x===-4?-4.8:-4.2,1.64);
 assert.equal(ph.lineOfSight(eye,garrison.at(-7,-4.45,.97)),false)
}
for(let x=1.2;x<16.8;x+=.4)for(let z=8.55;z<12.35;z+=.4)clear(garrison.at(x,z));
