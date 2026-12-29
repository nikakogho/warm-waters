import {tankSolid} from '../src/city/tank-solid.js';
// Crashes between the player's vehicle and moving traffic: closing speed, who is shoved, what is reported.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {installLife} from '../src/city/life.js';
import {boulevardCircuit} from '../src/city/survey-life.js';
import {strike} from '../src/city/traffic-crash.js';
import {Body} from '../src/vehicles/body.js';
import {variants} from '../src/vehicles/transport.js';
import {crashNoise} from '../src/vehicles/tune.js';
const V=(...a)=>new Vector3(...a),ahead=V(0,0,1);
const body=(kind,v)=>{const b=new Body({},variants[kind]);b.vel.copy(v);return b};
const lane=(speed,i=2)=>({i,speed,dir:ahead.clone()});
// momentum along the lane
const M=[5,3];

test('head-on adds both speeds, in either car',()=>{
 for(const [mine,theirs] of [[10,8],[0,12],[14,0]]){
  const b=body('sedan',V(0,0,-mine)),a=lane(theirs),e=strike(a,b,ahead);
  assert.ok(Math.abs(e.v-(mine+theirs))<1e-9);assert.equal(b.hitV,e.v);assert.ok(b.hitN.dot(ahead)>.999);assert.equal(e.own,mine);
  assert.ok(b.vel.z>=a.speed-1e-9,'still driving through it')
 }
});
test('from behind only the difference counts and the car ahead is pushed on',()=>{
 const b=body('sedan',V(0,0,20)),a=lane(8),e=strike(a,b,V(0,0,-1));
 assert.ok(Math.abs(e.v-12)<1e-9);assert.ok(a.speed>8&&a.speed<=14.001);assert.ok(b.vel.z<20&&b.vel.z<=a.speed+1e-9)
});
test('being run into from behind throws the car forward',()=>{
 const b=body('sedan',V()),a=lane(9),e=strike(a,b,ahead);assert.equal(e.own,0);assert.ok(b.vel.z>3);assert.ok(a.speed<9)
});
test('parting vehicles, and a side passing along, are no accident',()=>{
 assert.equal(strike(lane(5),body('sedan',V(0,0,9)),ahead),null);assert.equal(strike(lane(9),body('sedan',V(0,0,-9)),V(1,0,0)),null)
});
test('weight: a motorcycle bounces off, a carrier hardly slows, a wreck does not budge',()=>{
 const run=(kind,i=2,extra={})=>{const b=body(kind,V(0,0,-12)),a={...lane(8,i),...extra};strike(a,b,ahead);return b.vel.z};
 assert.ok(run('bike')>run('sedan'));assert.ok(run('apc')<run('sedan'));assert.ok(run('sedan',0)>run('sedan',2));
 const a={...lane(0),wreck:true},b=body('sedan',V(0,0,-12));strike(a,b,ahead);assert.equal(a.speed,0);assert.ok(b.vel.z>=0)
});
test('nothing gains energy',()=>{
 for(const kind of ['bike','sedan','shuttle','apc'])for(const i of [0,1,2])for(const mine of [-25,-8,0,18,30])for(const theirs of [0,6,11])for(const n of [ahead,V(0,0,-1),V(1,0,0)]){
  const b=body(kind,V(mine*.4,0,mine)),a=lane(theirs,i),m=M[i]||1,E=()=>b.mk*b.vel.lengthSq()+m*a.speed**2,E0=E();
  if(strike(a,b,n))assert.ok(E()<=E0*1.0001+1e-6,[kind,i,mine,theirs,E0,E()].join(' '))
 }
});

const uptown=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)))),world={uptown,groundAt:roadHeight};
function city(){
 const bus=new Bus(),seen=[];bus.on('city:convoyHit',e=>seen.push(e));bus.on('city:trafficWreck',e=>seen.push({wreck:true,...e}));
 const g={world,scene:new Scene(),bus,state:'playing',vehicles:{cars:[],raycast:()=>null},player:{pos:V(),mode:'drive',eye:()=>V()},physics:{lineOfSight:()=>true},weapons:{fx:{},enemyFire(){}}};
 const life=installLife(g,{road:boulevardCircuit(world),walkers:[],crossing:[],crowd(){}});
 for(let i=0;i<60;i++)life.update(1/30);
 return {g,life,seen,put(a,gap,v){const b=new Body({},variants.sedan);b.place(a.mesh.position.clone().addScaledVector(a.dir,a.half+2.1+gap).setY(a.mesh.position.y+.62),Math.atan2(a.dir.x,a.dir.z));b.vel.copy(a.dir).multiplyScalar(-v);
  const k={body:b,id:'mine'};g.vehicles.cars=[k];g.vehicles.mine=k;g.player.pos.copy(b.pos);return b}}
}
test('ramming a civilian car: it is hurt and stops, nobody is wanted, it never blows up',()=>{
 for(const v of [9,20,45]){
  const w=city(),a=w.life.traffic[2],h=a.health,was=a.speed,b=w.put(a,-.3,v);w.life.update(1/60);
  assert.ok(b.hitV>=v&&b.hitV<=v+was+.01,v+' '+b.hitV);assert.ok(a.health<h);assert.ok(!a.wreck&&a.health>=a.max*.15-1e-6);assert.ok(a.stop>2);
  assert.equal(w.life.alerted??w.life.snapshot().alert>0,false);assert.equal(w.seen.filter(e=>e.by==='player').length,0);
  for(let i=0;i<20;i++){b.vel.copy(a.dir).multiplyScalar(-v);w.life.update(1/60)}assert.ok(!a.wreck)
 }
});
test('ramming the army is an attack; the army running into a standing car is not',()=>{
 let w=city(),a=w.life.traffic[1];w.put(a,-.3,12);w.life.update(1/60);assert.deepEqual(w.seen.map(e=>e.by),['player']);assert.ok(w.life.snapshot().alert>0);
 w=city();a=w.life.traffic[1];a.speed=9;const b=w.put(a,-.05,0);w.life.update(1/60);assert.ok(b.hitV>7,'hit '+b.hitV);assert.deepEqual(w.seen.map(e=>e.by),['accident']);assert.equal(w.life.snapshot().alert,0)
});
test('a carrier shoves a small car back down its lane, which skids to a halt and later drives on',()=>{
 const w=city(),a=w.life.traffic[2];a.speed=5;const b=w.put(a,-.1,12);b.mk=5;w.life.update(1/60);assert.ok(a.speed<-2,'speed '+a.speed);
 const s=a.s;w.g.vehicles.mine=null;w.g.vehicles.cars=[];w.g.player.pos.y+=50;for(let i=0;i<60;i++)w.life.update(1/60);assert.ok(a.s<s&&s-a.s<5,'back '+(s-a.s));for(let i=0;i<420;i++)w.life.update(1/60);assert.ok(a.speed>1&&a.s>s-5)
});
test('a car that drives into the player counts too, once',()=>{
 const w=city(),a=w.life.traffic[2];a.speed=11;a.stop=0;const b=w.put(a,.02,0);let hits=0;
 for(let i=0;i<30;i++){b.hitV=0;w.life.update(1/30);if(b.hitV>5)hits++}assert.equal(hits,1)
});
test('a parked car in the same lane is still waited for, without a scratch',()=>{
 const w=city(),a=w.life.traffic[2],b=w.put(a,14,0);for(let i=0;i<150;i++)w.life.update(1/30);assert.ok(b.hitV<1.5,'hit '+b.hitV);assert.equal(a.health,a.max)
});
test('a knock is heard nearby, a real accident down the street, never further than an explosion',()=>{
 assert.equal(crashNoise(4),26);assert.ok(crashNoise(12)>50);assert.equal(crashNoise(60),75);for(let v=0;v<40;v++)assert.ok(crashNoise(v+1)>=crashNoise(v))
});

test('traffic brakes at a tank even when there is no stopping distance, then clears a removed hull',()=>{
 const {g,life}=city(),car=life.traffic[2],start=car.s;
 const root={position:car.mesh.position.clone().addScaledVector(car.dir,car.half+3.54),
  rotation:{y:Math.atan2(car.dir.x,car.dir.z)},visible:true};
 tankSolid(g,root);
 car.speed=12;car.stop=0;
 life.update(1/30);
 assert.equal(car.speed,0);
 assert.equal(car.s,start);
 root.visible=false;
 for(let i=0;i<30;i++)life.update(1/30);
 assert.ok(car.speed>0&&car.s>start)
});
