import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Motor} from '../src/player/motor.js';
import {Nav} from '../src/core/nav.js';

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
const {line:s}=route;
const at=(x,z,y)=>new Vector3(x,y??u.ground(x,z),z);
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
const foot=at(-741,-498,13.6),turn=at(-789,-573,14.3);
test('both live track ramps and service approaches are open in both directions',()=>{
 const north=[turn,at(-789,-553,13.6),at(-864,-553,10.6),s.at(-16,-5.8)];
 const south=[s.at(64,5.8),at(-784,-498,10.5),foot];
 for(const x of s.cross){
  const points=[...north,s.at(x,-5.8),s.at(x,0,0),s.at(x,5.8),...south];
  walk(points);walk(points.reverse())
 }
 for(const d of [-1,1])walk([s.at(-70.7,d*5.8),s.at(70.7,d*5.8)]);
 for(const x of s.bays){
  walk([s.at(x+2,-5),s.at(x+2,-9),s.at(x,-9)]);
  assert.ok(!ph.lineOfSight(s.at(x,-9,2.6),s.at(x,0,2.6)))
 }
});
test('no low foundation, missing terrain, or detached wall across the running gauge',()=>{
 for(let x=-71;x<=71;x+=.5)for(let z=-10;z<=26;z+=.5){
  const p=s.at(x,z);
  if(!s.inside(p.x,p.z))continue;
  assert.ok(u.navWhere(p.x,p.z)&&route.covers(p.x,p.y,p.z),p.toArray());
  assert.ok(u.ground(p.x,p.z)>15.8,p.toArray())
 }
 for(const z of [-1.6,0,1.6])for(const y of [.15,1.5,4.65])assert.ok(ph.lineOfSight(s.at(-72,z,y),s.at(72,z,y)));
});
test('station guards have floor paths through all three crossings and both links',async()=>{
 route.prepNav(ph);
 const nav=new Nav(ph);
 await nav.build({min:new Vector3(-931,0,-580),max:new Vector3(-736,100,-490)},{where:u.navWhere,skip:['water','ceiling']});
 for(const x of s.cross){
  const p=s.at(x,-5),q=s.at(x,5);
  assert.ok(nav.path(turn,p)&&nav.path(foot,q)&&nav.path(p,q))
 }
 for(const d of [-1,1])assert.ok(nav.path(foot,s.at(d*70.7,-5)));
});
