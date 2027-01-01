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
const {station:s}=route;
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
const street=at(-909,-824),relay=route.relay.at(-6,0);
test('walk from Rustaveli via the west offices and the second portal to Relay 6 and back',()=>{
 const path=[street,at(-909,-786,16.5),at(-885,-786,16),at(-885,-774,15.8),
  s.at(10,-14),s.at(10,-12),s.at(-5.5,-12),s.at(-5.5,-14.5),s.at(-9,-14.5),s.at(-9,-13),
  s.at(-11.6,-13),s.at(-11.6,3),s.at(-9,3),s.at(-11.6,3),s.at(-11.6,18.8),s.at(-9,18.8),
  s.at(-9,14.5),s.at(-5.5,14.5),s.at(-5.5,12),s.at(10,12),s.at(10,14),at(-885,-746,15.2),at(-885,-735,15),relay];
 walk(path);walk(path.reverse());
 for(const x of [-5.5,0,6,11])walk([s.at(x,-18),s.at(x,18)]);
 walk([s.at(-9,0),s.at(11,0)])
});
test('cover, buried roof and the silent route physically block sight',()=>{
 for(const [x,z,b] of [[-9,3,0],[-11.6,-9,0],[11,6,6],[6,3,0],[11,0,12.95]]){
  const p=s.at(x,z,1.55),q=at(p.x,p.z);
  assert.ok(route.covers(p.x,p.y,p.z)&&!route.covers(q.x,q.y,q.z));
  assert.ok(route.earth(p,q));
  assert.ok(!ph.lineOfSight(p,q));
  assert.ok(!ph.lineOfSight(p,s.at(b,z,1.55)))
 }
 assert.ok(ph.lineOfSight(s.at(-11.6,-17,1.55),s.at(-11.6,17,1.55)))
});
test('guards can reach the office and patrol lanes from both ends without a roof route',async()=>{
 route.prepNav(ph);
 const nav=new Nav(ph);
 await nav.build({min:new Vector3(-930,0,-830),max:new Vector3(-848,100,-720)},{where:u.navWhere,skip:['water','ceiling']});
 for(const goal of [s.at(-9,-13),s.at(-9,3),s.at(-9,18.8),s.at(0,0),s.at(11,6)]){
  for(const from of [street,relay])assert.ok(nav.path(from,goal),goal.toArray())
 }
 const hidden=nav.nodes.filter(n=>s.inside(n.x,n.z)&&n.y>20&&n.y<22);
 assert.equal(hidden.length,0);
 const spur=nav.nodes.filter(n=>n.x>-891&&n.x<-883&&n.z>-776&&n.z<-744&&n.y>17.9&&n.y<21);
 const reachable=new Set([nav.nearest(relay)]);
 for(const node of reachable)for(const [edge] of node.nb)reachable.add(edge);
 assert.ok(!spur.some(n=>reachable.has(n)));
});
