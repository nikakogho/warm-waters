import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {along} from '../src/city/survey-sites.js';
import {installLife} from '../src/city/life.js';
import {boulevardCircuit} from '../src/city/survey-life.js';

const uptown=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
const world={uptown,groundAt:roadHeight};
function fixture(){
 const cars=[[10,0],[98,8.5]].map(([s,o])=>{
  const [x,z]=along(uptown.roads[0],s,o),[u,v]=along(uptown.roads[0],s+2,o);
  return {body:{pos:new Vector3(x,roadHeight(x,z),z),B:new Vector3(u-x,0,v-z).normalize()}}
 });
 const g={world,scene:new Scene(),bus:new Bus(),state:'playing',vehicles:{cars,raycast:()=>null},
  player:{pos:new Vector3(),mode:'walk',eye:()=>new Vector3()},physics:{lineOfSight:()=>true},weapons:{fx:{},enemyFire(){}}};
 const life=installLife(g,{road:boulevardCircuit(world),walkers:[],crossing:[],crowd(){}});
 return {life,g,a:life.traffic.find(a=>a.id==='compact')}
}
test('Baths compact passes both parking bays and completes both turns on asphalt',()=>{
 const {life,g,a}=fixture(),{pts,step,length}=a.road;
 assert.equal(life.traffic.length,5+uptown.lanes.length);
 assert.ok(a.mesh.position.distanceTo(g.vehicles.cars[0].body.pos)<50);
 for(const [i,p] of pts.entries()){
  const q=pts[(i+1)%pts.length],r=pts[(i+2)%pts.length],d=q.clone().sub(p).normalize();
  assert.ok(step/d.angleTo(r.clone().sub(q))>3.6);
  for(const w of [-1,1])for(const h of [-2.23,2.23]){
   assert.ok(uptown.distance(p.x+w*d.z+h*d.x,p.z-w*d.x+h*d.z)<8)
  }
 }
 let total=0;
 for(let i=0;i<3600&&total<length;i++){
  const prev=a.s;
  life.update(1/30);
  const delta=(length+a.s-prev)%length;
  assert.ok(delta>0&&delta<.32);
  total+=delta
 }
 assert.ok(total>=length)
});
test('Baths driver waits before crossing an oncoming Scout lane',()=>{
 const {life,g,a}=fixture();
 const {entry,dir}=a.road.turns[0];
 for(let i=0;i<1800&&(a.s<300||a.mesh.position.clone().sub(entry).setY(0).length()>8);i++)life.update(1/30);
 const pos=entry.clone().addScaledVector(dir,25);
 pos.y=roadHeight(pos.x,pos.z);
 g.vehicles.mine={body:{pos,vel:dir.clone().multiplyScalar(-9)}};
 for(let j=0;j<30;j++)life.update(1/30);
 assert.equal(a.speed,0);
 g.vehicles.mine=null;
 for(let j=0;j<30;j++)life.update(1/30);
 assert.ok(a.speed>2)
});
test('Legacy compact wreck stays on the boulevard, healthy traffic adopts and saves the Baths route',()=>{
 const {life,a}=fixture(),snap=life.snapshot();
 delete snap.bathsRoute;
 const old=snap.traffic.find(v=>v.id==='compact');
 old.s=850;old.health=0;
 life.restore(snap);
 assert.ok(a.wreck&&!a.road);
 assert.equal(a.s,850);
 const wreck=life.snapshot();
 old.health=130;
 life.restore(snap);
 assert.ok(a.road&&a.s<a.road.length);
 const fresh=life.snapshot();
 const v=fresh.traffic.find(v=>v.id==='compact');
 v.health=70;v.s=230;
 life.restore(wreck);
 assert.ok(a.wreck&&!a.road);
 life.restore(fresh);
 assert.ok(a.road);
 assert.equal(a.s,230);
 assert.equal(a.health,70)
});
