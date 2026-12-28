import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {boulevardCircuit,pavementWalks,installSurveyLife} from '../src/city/survey-life.js';

import {layout} from '../src/city/survey.js';
import {roadTest} from './survey-driver.mjs';
import {WEST_APPROACH} from '../src/world/maps/old-town-road.js';
import {Body} from '../src/vehicles/body.js';

const data=JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const uptown=makeSurvey(data),world={uptown,groundAt:roadHeight};
Object.assign(uptown,layout(uptown.roads));
function fixture(){
 const pos=new Vector3(-405,10,-180),bus=new Bus(),actors=[];
 const g={world,scene:new Scene(),bus,state:'playing',vehicles:{cars:[],raycast:()=>null},
  actors:{spawn(){const a={root:new Group(),setMove(v){this.speed=v}};actors.push(a);return a}},
  player:{pos,mode:'walk',eye:()=>pos.clone().add(new Vector3(0,1.6,0))},physics:{lineOfSight:()=>true},weapons:{fx:{},enemyFire(){}}};
 const life=installSurveyLife(g);
 return {life,g,actors,pos,bus,run:s=>{for(let i=0;i<s*30;i++)life.update(1/30)}}
}
test('Both Rustaveli lanes fit the surveyed asphalt. Pavement walks stay on the paving.',()=>{
 const road=boulevardCircuit(world),walks=pavementWalks(uptown);
 assert.ok(road.length>2100&&walks.length>35);
 for(const p of road.pts){
  assert.ok(uptown.distance(p.x,p.z)<6);
  assert.equal(p.y,roadHeight(p.x,p.z))
 }
 for(const w of walks)for(let d=0;d<w.span;d+=.5){
  const distance=uptown.distance(w.x+w.dx*d,w.z+w.dz*d);
  assert.ok(distance>9.7&&distance<11.5,String(distance))
 }
});
test('Survey APC takes direct hits, brakes, returns its health snapshot and shares dispatch state',()=>{
 const {life,pos,bus,run,g}=fixture();
 const [apc,truck]=life.traffic;
 pos.copy(apc.mesh.position).add(new Vector3(8,0,0));run(.1);
 const dir=new Vector3(-1,0,0),eye=apc.mesh.position.clone().add(new Vector3(8,1.25,0));
 bus.emit('shot',{by:'player',pos:eye,dir,weapon:'ak'});
 const hit=g.vehicles.raycast(eye,dir,12);assert.equal(hit.surface,'metal');
 bus.emit('impact',hit);run(1);
 assert.ok(apc.health<apc.max&&life.alerted);
 assert.equal(apc.speed,0);assert.equal(truck.speed,0);
 assert.equal(life.sent,false);life.markSent();
 const next=fixture().life;next.restore(life.snapshot());
 assert.equal(next.sent,true);
 assert.equal(next.traffic[0].health,apc.health);
 assert.ok(next.traffic[0].mesh.position.distanceTo(apc.mesh.position)<.001)
});
test('Distant pedestrian rigs are reused and passersby react to nearby gunfire',()=>{
 const {actors,pos,run,bus}=fixture();
 pos.set(-118,45,21);run(1);assert.equal(actors.length,0);
 let peak=0;
 for(const [x,z] of uptown.roads.flat()){
  pos.set(x,roadHeight(x,z),z);run(.35);
  peak=Math.max(peak,actors.filter(a=>a.root.visible).length)
 }
 assert.ok(peak>=2&&actors.length<16,'pool '+actors.length);
 const w=pavementWalks(uptown)[0];pos.set(w.x+3,0,w.z+4);run(.7);
 bus.emit('shot',{by:'player',pos,dir:new Vector3(0,0,1)});run(.4);
 assert.ok(actors.some(a=>a.root.visible&&a.speed>3))
});
// Closed-form tyre support removes terrain variation while preserving the
// driver's actual input policy, vehicle footprint and full timed traffic.
for(const delay of [2,17,75])test('Vera return drive avoids moving traffic after a '+delay+' s departure delay',()=>{
 const {life,g,pos,run}=fixture();
 const {parking}=layout(uptown.roads);
 const b=new Body({surfaces:['stone'],surf:[0],bvh:{
  raycastFirst:r=>{const d=-r.origin.y/r.direction.y;return {distance:d,face:{normal:new Vector3(0,1,0)},faceIndex:0,point:r.at(d,new Vector3())}},
  shapecast(){}
 }});
 const car={body:b};
 g.vehicles.cars=[car,...parking.slice(1).map(([id,,x,z,x2,z2])=>({id,body:{
  pos:new Vector3(x,roadHeight(x,z),z),B:new Vector3(x2-x,0,z2-z).normalize()
 }}))];
 run(delay);
 g.player.mode='drive';g.vehicles.mine=car;
 g.vehicles.damage=()=>assert.fail('Ram near '+pos.toArray());
 b.place(new Vector3(-412.55,.62,-186.23),1.09);
 const driver=roadTest(uptown.roads[0],[...WEST_APPROACH].reverse());
 for(let i=0;i<30000;i++){
  const a=driver.action(b);
  if(!a)break;
  b.in.throttle=a.forward-a.back;b.in.steer=a.left-a.right;
  for(let j=0;j<4;j++)b.step();
  const x=b.pos.x,y=b.pos.y,z=b.pos.z;
  b.pos.y+=roadHeight(x,z);
  pos.copy(b.pos);life.update(1/30);
  assert.ok(Math.hypot(x-b.pos.x,z-b.pos.z)<1e-6,'Side swipe at '+pos.toArray());
  b.pos.y=y
 }
 assert.ok(driver.stats().driven>5700);
 assert.ok(life.traffic.every(a=>a.health===a.max))
});
