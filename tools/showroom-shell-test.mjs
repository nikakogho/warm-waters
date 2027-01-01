import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Nav} from '../src/core/nav.js';
import {Motor} from '../src/player/motor.js';
import {Paths} from '../src/ai/paths.js';
import {Box3} from 'three';
import {showroomShell} from '../src/city/showroom-shell.js';
import {Body} from '../src/vehicles/body.js';
import {driveProfile} from '../src/vehicles/profiles.js';
import {CAR} from '../src/vehicles/tune.js';

test('showroom guard route, gallery stairs, shutters and two real driveways',async()=>{
 globalThis.location={search:'?mission=stairs&city=1&survey=1&cityMast=0'};
 await import('../src/world/index.js');
 const {buildGeo}=await import('../src/world/geo.js');
 const {Batch,Colliders}=await import('../src/world/batch.js');
 const {buildSurvey}=await import('../src/city/survey.js');
 const G=buildGeo(JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url))));
 const B=new Batch(),C=new Colliders(),m=new MeshBasicMaterial(),scene=new Scene();
 const fetch=globalThis.fetch;
 let u;
 try{
  globalThis.fetch=async url=>new Response(readFileSync(url));
  u=await buildSurvey({heightAt:G.heightAt},B,C,{opaque:m,cutout:m,farWall:m},scene)
 }finally{globalThis.fetch=fetch}
 const ph=new Physics();
 ph.build([...u.colliders,...C.build()]);

 const s=u.showroom,at=s.at;
 const {doorPlaces}=await import('../src/city/street-door.js');
 assert.ok(!doorPlaces(u).some(d=>d.id.startsWith('19223-3-')),'raid doorway inside working showroom');
 u.prepShowroom(ph);
 const nav=new Nav(ph);
 if(process.env.WW_DESCENT_NAV==='1'){
  const {surveyGrid}=await import('./lib/survey-grid.mjs');
  const {restoreNav}=await import('../src/core/nav-bake.js');
  const file=name=>new URL('../assets/baked/'+name,import.meta.url);
  surveyGrid(nav,u);
  const key=JSON.parse(readFileSync(file('nav-index.json'))).survey;
  console.log('showroom survey',key);
  restoreNav(nav,readFileSync(file(key+'.bin')).subarray(32));
 }else await nav.build(new Box3(new Vector3(-1435,29,-1555),new Vector3(-1360,55,-1475)),{where:u.navWhere,skip:['water','ceiling']});
 const paths=new Paths(nav);
 for(const pos of [s.watch,at(3,-31),at(-9,-31),s.check]){
  const snap=paths.snap(pos);
  assert.ok(pos.distanceTo(snap)<.7,'lost guard waypoint '+s.local(pos))
 }
 const entry=at(-11,-13),motor=new Motor(ph);motor.grounded=true;
 function walk(to){
  const d=to.clone().sub(entry).setY(0),ticks=Math.ceil(d.length()/.07);
  d.multiplyScalar(60/ticks);
  for(let i=0;i<ticks;i++)motor.move(entry,d.clone(),1.78,1/60);
  assert.ok(entry.distanceTo(to)<.20,'walk '+s.local(entry)+' vs '+s.local(to)+' vertical '+(entry.y-to.y))
 }
 const state={},g={physics:ph,nav,world:{materials:{opaque:m}},scene,player:{pos:s.entry.clone()},vehicles:{cars:[]}};
 const shell=showroomShell(g,s,state);
 const unblocked=(m)=>ph.lineOfSight(at(m,-20,1.1),at(m,-15,1.1));
 assert.equal(unblocked(0),false);assert.equal(unblocked(-6),false);
 assert.ok(ph.lineOfSight(at(-11,-19,1.5),at(-11,-14,1.5)));
 assert.ok(ph.lineOfSight(s.watch.clone().setY(s.y+1.55),at(0,-27,1)));
 for(let o=-27;o<-4;o++)assert.equal(ph.lineOfSight(s.check.clone().setY(s.y+1.55),at(0,o,1)),false,'ticket sight '+o);
 const visit=[s.entry,at(-11,-20),s.watch,at(3,-31),at(-9,-31),s.check];
 for(let i=1;i<visit.length;i++)assert.ok(nav.path(visit[i-1],visit[i]),'walk '+i);
 assert.ok(nav.path(s.entry,at(2,-31,3.15)),'gallery');
 const sequence=[[-11,-19],[-12.15,-19],[-12.15,-26,'red'],[-12.15,-19],[4,-19,'alarm'],
  [6.8,-19],[6.8,-24.9,'blue'],[6.8,-19],[-12.15,-19],[-12.15,-26],[-11.55,-28.15,'quiet'],
  [-12.15,-26],[-12.15,-19],[4,-19],[4,-21,'invoice'],[4,-19],[-11,-19]];
 for(const [m,o,target] of sequence){
  walk(at(m,o));
  if(target){
   assert.ok(s[target].distanceTo(entry)<2.15,target+' interaction radius');
   const eye=entry.clone().setY(entry.y+1.6);
   assert.ok(ph.lineOfSight(eye,s[target].clone().setY(s.y+1.34)),target+' line of sight')
  }
 }
 for(const q of [at(-11,-19),at(9,-19),at(9,-28.65,3.15),at(9,-31,3.15),at(-5,-31,3.15),at(9,-31,3.15),at(9,-19)])walk(q);
 for(const [key,m,o] of [['service',0,-27],['sold',-6,-22]]){
  state[key]=true;shell.update(.35);assert.ok(!unblocked(m));shell.update(.7);assert.ok(unblocked(m));
  const car=new Body(ph,driveProfile('sedan',m?'coupe':'executive'));car.place(at(m,o,CAR.ride),s.yaw+Math.PI);
  for(let i=0;i<1400&&s.local(car.pos)[1]<-5;i++){
   car.in.throttle=car.speed<5?.55:0;car.step();
   assert.ok(car.grounded>=2&&!car.hitV,'impact '+key+' '+s.local(car.pos))
  }
  assert.ok(s.local(car.pos)[1]>=-5,'stopped '+key+' '+s.local(car.pos))
 }
 for(let o=-27;o<=-14;o+=.5){
  const eye=paths.snap(s.check);eye.y+=1.6;
  assert.equal(ph.lineOfSight(eye,at(0,o,1)),false,'ticket sampled sight '+o)
 }
 state.service=state.sold=false;
 g.vehicles.cars.push({body:{pos:at(0,-17,.55)}});shell.restore();
 assert.ok(unblocked(0)&&!unblocked(-6));
 g.vehicles.cars=[];shell.restore();assert.ok(!unblocked(0));
 state.alarm=true;shell.update(1);
 assert.ok(unblocked(0)&&unblocked(-6));
 // Stay in the three metre parking strip, including overhangs.
 const pickup=s.goblin,profile=driveProfile('sedan','goblin');
 const [width,length]=profile.extents;
 for(const i of [-1,1])for(const j of [-1,1]){
  const p=at(6+i*length,-8.8+j*width);
  const d=u.distance(p.x,p.z);
  assert.ok(d>7&&d<10,'delivery outside kerb '+d)
 }
 for(const q of u.parked)assert.ok(Math.hypot(q.x-pickup.x,q.z-pickup.z)>5.4,'overlap '+q.id);
 assert.ok(ph.lineOfSight(at(-11,-17,1.6),at(6,-8.8,.83)),'delivery hidden from entry');
 for(const p of [at(-11,-19),s.entry,at(-11,-12),at(6,-12),at(6,-10.6)])walk(p);
 assert.ok(entry.distanceTo(pickup)<2,'reach kerb door');
 const delivery=new Body(ph,profile);
 delivery.place(pickup.clone().setY(pickup.y+CAR.ride),s.goblinYaw);
 const handle=delivery.world(new Vector3(-.55,-.55,profile.eye[2]),new Vector3());
 assert.ok(handle.distanceTo(entry)<2.5,'reach driver handle '+handle.distanceTo(entry));
 for(let i=0;i<1200&&s.local(delivery.pos)[1]<-5;i++){
  delivery.in.throttle=delivery.speed<5?.55:0;
  delivery.in.steer=s.local(delivery.pos)[0]>2?.49:0;
  delivery.step();
  assert.ok(delivery.grounded>=2&&!delivery.hitV,'delivery impact '+s.local(delivery.pos))
 }
 assert.ok(s.local(delivery.pos)[1]>=-5,'failed to merge '+s.local(delivery.pos));
 shell.dispose();
});
