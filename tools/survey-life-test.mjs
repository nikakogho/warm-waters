import {streetCrowd} from '../src/city/pedestrians.js';
import {dropArc} from '../src/city/troop-carrier.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {boulevardCircuit,pavementWalks,installSurveyLife} from '../src/city/survey-life.js';

import {supplyRoad,projectDistance} from '../src/city/supply-road.js';
import {surveyPosts} from '../src/city/survey-posts.js';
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
 const ram=()=>assert.ok(b.hitV<6,'Ram near '+pos.toArray()+life.traffic.filter(a=>pos.distanceTo(a.mesh.position)<12).map(a=>[a.id,a.s,a.speed]));
 b.place(new Vector3(-412.55,.62,-186.23),1.09);
 const driver=roadTest(uptown.roads[0],[...WEST_APPROACH].reverse());
 for(let i=0;i<30000;i++){
  const a=driver.action(b);
  if(!a)break;
  b.in.throttle=a.forward-a.back;b.in.steer=a.left-a.right;
  for(let j=0;j<4;j++)b.step();
  const x=b.pos.x,y=b.pos.y,z=b.pos.z;
  b.pos.y+=roadHeight(x,z);
  pos.copy(b.pos);life.update(1/30);ram();
  assert.ok(Math.hypot(x-b.pos.x,z-b.pos.z)<1e-6,'Side swipe at '+pos.toArray());
  b.pos.y=y
 }
 assert.ok(driver.stats().driven>5700);
 assert.ok(life.traffic.every(a=>a.health===a.max))
});

test('motor convoy completes the five-stop relief circuit in live traffic',()=>{
 const {life,g}=fixture(),t=life.transport;
 const road=t.truck.road;
 for(const [i,p] of road.pts.entries()){
  assert.ok(Number.isFinite(p.y)&&uptown.distance(p.x,p.z)<7.6);
  const n=road.pts.length,a=road.pts[(i+1)%n],b=road.pts[(n+i-1)%n];
  assert.ok(a.clone().sub(p).angleTo(p.clone().sub(b))<Math.PI*2/9);
 }
 const {parking}=layout(uptown.roads);
 g.vehicles.cars=parking.map(([id,,x,z,x2,z2])=>({id,body:{
  pos:new Vector3(x,roadHeight(x,z),z),B:new Vector3(x2-x,0,z2-z).normalize()
 }}));
 const {approaches,stations}=surveyPosts(uptown.roads);
 for(const [,x,z] of stations)assert.ok(t.canReach({x,z}));
 const start=t.truck.s;
 let travelled=0;
 const previous=t.truck.mesh.position.clone();
 approaches.sort((a,b)=>dropArc(road,a)-dropArc(road,b));
 for(const {post:name} of [...approaches,approaches[0]]){
  const site=approaches.find(p=>p.post===name),id='post-'+name;
  assert.ok(t.canReach(site)&&t.dispatch(site,[{id,type:'rifleman'}]));
  for(let j=0;j<13000&&!t.arrived;j++){
   life.update(1/30);
   const pos=t.truck.mesh.position,d=pos.distanceTo(previous);
   assert.ok(d<.75);travelled+=d;previous.copy(pos)
  }
  assert.ok(t.arrived,JSON.stringify({name,start,target:t.stop,travelled,traffic:life.traffic.map(a=>[a.id,a.s,a.speed,a.mesh.position.toArray()])}));
  assert.ok(Math.hypot(previous.x-site.x,previous.z-site.z)<16);
  assert.ok(t.release(id));
  const save=life.snapshot();
  life.restore(save);
  assert.ok(t.truck.mesh.position.distanceTo(previous)<.001);
 }
 assert.ok(travelled>6000)
});
test('legacy military saves project onto the correct lane of the new circuit',()=>{
 const old=boulevardCircuit(world),next=supplyRoad(world);
 for(let i=0;i<old.pts.length;i++){
  const p=old.pts[i],s=projectDistance(old,next,i*old.step);
  const q=next.pts[Math.round(s/next.step)%next.pts.length];
  assert.ok(p.distanceTo(q)<7)
 }
});
test('An approaching APC at the survey zebra (seed 1116) prompts a committed walker to clear the lane',()=>{
 const {life,pos,run,g}=fixture(),apc=life.traffic[0],w=life.crossings.find(q=>q.seed===1116);
 g.weapons.holstered=true;
 const snap=life.snapshot(),slot=snap.traffic.find(a=>a.id===apc.id);
 slot.s=331.49;slot.speed=10;life.restore(snap);
 pos.set(w.x+w.dx*10.8+10,0,w.z+w.dz*10.8);pos.y=roadHeight(pos.x,pos.z);
 run(.4);w.phase=13.4;w.wait=0;
 const actor=w.actors[0];assert.ok(actor);
 let min=Infinity;
 for(let i=0;i<110;i++){
  run(.03);
  if(i===1)assert.equal(actor.speed,3.9);
  min=Math.min(min,actor.root.position.distanceTo(apc.mesh.position))
 }
 assert.equal(w.phase,w.span);assert.equal(actor.speed,0);assert.ok(min>4);
 assert.ok(apc.s>355.49)
});
test('A drive elsewhere no longer hurries a crossing. Only a visible closing lane matters.',()=>{
 for(const scenario of ['toward','away','past','wall','steam','bridge','side street','too early','horn','reverse']){
  const pos=new Vector3(0,0,8),bus=new Bus();
  const g={player:{pos,mode:'walk'},world:{groundAt:()=>0},vehicles:{},physics:{lineOfSight:()=>true},bus,
   actors:{spawn:()=>({root:new Group(),setMove(speed){this.speed=speed}})}};
  const w={x:-10.8,z:0,dx:1,dz:0,span:21.6,seed:1116,cross:true,phase:0};
  const run=streetCrowd(g,[w]);
  const incoming=scenario==='reverse'?-1:1;
  const body={pos:new Vector3(5*incoming,0,20),vel:new Vector3(0,0,-10),speed:10};
  const k={body};g.vehicles.mine=k;g.vehicles.cars=[k];
  if(scenario==='away')body.vel.z=10;
  if(scenario==='past')body.pos.z=-4;
  if(scenario==='bridge')body.pos.y=6;
  if(scenario==='side street')body.pos.x=45;
  if(scenario==='too early')body.pos.z=5;
  if(scenario==='wall')g.physics.lineOfSight=()=>false;
  if(scenario==='steam')g.city={steam:{blocks:()=>true}};
  if(scenario==='horn')body.vel.z=0;
  run(1/30);const a=w.actors[0];assert.equal(a.speed,0);
  w.phase=(incoming<0?w.span:0)+13.4;w.wait=0;
  if(scenario==='horn')bus.emit('vehicle:horn',{pos:pos.clone()});
  run(1/30);assert.equal(a.speed,['toward','horn','reverse'].includes(scenario)?3.9:1.9,scenario)
 }
});
