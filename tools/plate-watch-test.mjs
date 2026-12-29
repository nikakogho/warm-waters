import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {installSurveyLife} from '../src/city/survey-life.js';
import {surveyPosts} from '../src/city/survey-posts.js';
import {layout} from '../src/city/survey.js';
import {installOccupation} from '../src/city/occupation.js';

const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
Object.assign(u,layout(u.roads));
const posts=surveyPosts(u.roads),q=posts.approaches.find(a=>a.post==='camera');
function fixture(){
 const pos=new Vector3(),body={pos,vel:new Vector3()},car={id:'east-transport',body};
 const events=[],bus=new Bus(),shots=[];
 let time=0,wall=false;
 const [name,x,z]=posts.stations.find(a=>a[0]===q.post);
 const guard={id:'post-'+name,streetPost:true,state:'post',alive:true,pos:new Vector3(x,roadHeight(x,z),z)};
 const g={world:{uptown:u,groundAt:roadHeight},scene:new Scene(),bus,state:'playing',
  mission:{id:'stairs'},story:{roaming:true},vehicles:{mine:car,cars:[car],raycast:()=>null},
  actors:{spawn:()=>({root:new Group(),setMove(){}})},player:{alive:true,pos,mode:'drive',eye:()=>pos.clone().add(new Vector3(0,1,0))},
  physics:{lineOfSight:()=>!wall},weapons:{fx:{},enemyFire:()=>shots.push(time)},
  ai:{enemies:[guard],alert:'calm'},ui:{toast:msg=>events.push({msg,time})}};
 const life=installSurveyLife(g),apc=life.traffic[0];
 g.city={life,posts,territories:{liberated:()=>false,status:()=>({state:'occupied'})},
  resistance:{jammed:()=>false},forts:{offline:()=>false}};
 const desk=g.city.occupation=installOccupation(g);
 for(const key of ['inspection','plateWarning','plateMatched'])bus.on('city:'+key,e=>events.push({key:e.stage||key,time}));
 const count=key=>events.filter(e=>e.key===key).length;
 const step=(s,drive=false)=>{
  for(let i=0;i<Math.round(s*30);i++){
   time+=1/30;
   if(drive)life.update(1/30);
   desk.update(1/30)
  }
 };
 function approach(d,speed,t){
  const x=q.x-q.dx*d,z=q.z-q.dz*d;
  pos.set(x,roadHeight(x,z)+.7,z);
  body.vel.set(q.dx*speed,0,q.dz*speed);body.speed=speed;
  step(t)
 }
 function refuse(){
  approach(25,12,.4);approach(10,12,1.5);approach(-8,12,.5);
  assert.equal(count('refused'),1);
  body.vel.setScalar(0);body.speed=0
 }
 function face(){
  const snap=life.snapshot(),carrier=snap.traffic[0];
  const index=apc.road.pts.findIndex(p=>Math.hypot(p.x-q.x,p.z-q.z)<42);
  Object.assign(carrier,{s:index*apc.road.step,speed:0,stop:15});
  life.restore(snap)
 }
 return {g,desk,apc,car,events,shots,approach,step,refuse,face,count,block:()=>wall=true,open:()=>wall=false}
}

test('a genuine refusal warrants a local warning, then existing APC fire after sustained sight',t=>{
 const f=fixture(),{desk,events,count,shots}=f;
 f.refuse();f.face();
 const heat=desk.heat;
 f.step(1.45,true);
 assert.ok(desk.plateWatch.tracking&&!desk.plateWatch.engaged);
 assert.equal(shots.length,0);
 assert.equal(desk.heat,heat);
 f.step(3,true);
 const warned=events.find(e=>e.msg?.includes('plate')&&e.msg.includes('sight'));
 assert.ok(warned&&shots.length>0&&shots[0]-warned.time>=1.5);
 t.diagnostic('First APC shot '+(shots[0]-warned.time).toFixed(2)+' s after warning');
 assert.equal(count('plateMatched'),1);
 assert.equal(desk.snapshot().plateWatch,undefined);
 f.block();f.step(.5,true);const fired=shots.length;f.open();f.step(3,true);
 assert.equal(shots.length,fired);
 assert.equal(count('plateWarning'),1)
});

test('general tracking, forged bus events, an accepted stop and expired notices never grant fire',()=>{
 const f=fixture(),{g,car,desk}=f;
 desk.restore({tracked:car.id,plateTime:120});
 g.bus.emit('city:inspection',{stage:'refused',post:q.post,car:car.id});
 f.approach(25,10,.5);f.approach(7,0,4);
 assert.equal(f.count('cleared'),1);
 f.face();f.step(3,true);
 assert.equal(f.count('plateWarning'),0);
 const r=fixture();r.refuse();r.step(121);r.face();r.step(3,true);
 assert.equal(r.count('plateWarning'),0)
});

test('a second compliant inspection cancels a pending plate, including after reload',()=>{
 const f=fixture();f.refuse();
 const saved=f.desk.snapshot();
 assert.equal(saved.plateWatch.id,f.car.id);
 const r=fixture();r.desk.restore(saved);
 assert.deepEqual(r.desk.snapshot().plateWatch,saved.plateWatch);
 r.approach(26,10,.5);r.approach(7,0,4);
 assert.equal(r.count('cleared'),1);
 assert.equal(r.desk.snapshot().plateWatch,undefined);
 r.face();r.step(3,true);
 assert.equal(r.count('plateWarning'),0)
});

test('a jammed district, sabotaged uplink, dead gunner or blocked view prevents recognition',()=>{
 for(const disable of [f=>f.g.city.resistance.jammed=id=>id==='rustaveli',
  f=>f.g.city.forts.offline=id=>id==='radio',f=>f.block(),f=>f.apc.gunnerOut=true,
  f=>f.apc.dir.multiplyScalar(-1),f=>f.apc.wreck=true]){
  const f=fixture();
  f.refuse();f.face();disable(f);f.step(3);
  assert.equal(f.count('plateWarning'),0)
 }
});

test('exiting, changing cars or losing sight during the warning cancels this call',()=>{
 for(const cancel of [f=>f.g.vehicles.mine=null,f=>f.g.vehicles.mine={...f.car,id:'taxi'},f=>f.block()]){
  const f=fixture();f.refuse();f.face();f.step(1,true);
  assert.ok(f.desk.plateWatch.tracking);
  cancel(f);
  if(f.g.vehicles.mine!==f.car)assert.equal(f.desk.plateWatch.tracking,false);
  f.step(.25);
  f.g.vehicles.mine=f.car;f.open();f.step(4,true);
  assert.equal(f.shots.length,0);
  assert.equal(f.count('plateMatched'),0)
 }
});

test('a different vehicle, malformed save or jam at the time of refusal cannot revive an old alert',()=>{
 const f=fixture();
 f.g.city.resistance.jammed=()=>true;
 f.refuse();f.g.city.resistance.jammed=()=>false;
 f.face();f.step(2,true);
 assert.equal(f.count('plateWarning'),0);
 const persisted={tracked:f.car.id,plateTime:5,plateWatch:{id:'another',district:'rustaveli',left:120}};
 f.desk.restore(persisted);
 assert.equal(f.desk.snapshot().plateWatch,undefined);
 persisted.plateWatch.id=f.car.id;
 f.desk.restore(persisted);
 assert.equal(f.desk.snapshot().plateWatch.left,5);
 f.g.vehicles.mine={...f.car,id:'square-taxi'};
 f.step(6,true);f.g.vehicles.mine=f.car;f.step(3,true);
 assert.equal(f.count('plateWarning'),0)
});

test('smoke obscures an approaching plate and breaks an existing lock',()=>{
 const f=fixture();f.refuse();f.face();
 let hidden=true;f.g.city.steam={blocks:()=>hidden};
 f.step(1,true);assert.equal(f.count('plateWarning'),0);
 hidden=false;f.step(.8,true);assert.equal(f.count('plateWarning'),1);
 hidden=true;f.step(.4,true);hidden=false;f.step(2,true);
 assert.equal(f.count('plateMatched'),0);assert.equal(f.shots.length,0)
});

test('a slow blackout approach needs both night and the local breaker, before an order',()=>{
 for(const mode of ['slip','fast','still lit','another switch','morning','headlamps','late']){
  const f=fixture();
  f.g.city.weather={daylight:mode==='morning'?1:0};
  f.g.city.grid={outAt:post=>post===q.post&&mode!=='another switch',darkAt:()=>mode!=='still lit'};
  f.car.dark=mode!=='headlamps'&&mode!=='late';
  f.approach(25,mode==='fast'?7:3,.6);
  assert.equal(f.count('ordered'),mode==='slip'?0:1,mode);
  if(mode==='late'){
   f.car.dark=true;f.approach(10,3,1.6);f.approach(-7,3,.5);
   assert.equal(f.count('refused'),1)
  }
 }
});

test('capturing the carrier clears pending challenges, including a stale saved notice',()=>{
 const f=fixture();f.refuse();const saved=f.desk.snapshot();
 assert.ok(saved.plateWatch);
 f.apc.captured=true;
 f.g.bus.emit('vehicle:seized',{from:'boulevard-apc'});
 assert.equal(f.desk.snapshot().plateWatch,undefined);
 f.desk.restore(saved);assert.equal(f.desk.snapshot().plateWatch,undefined);
 f.step(2);assert.equal(f.count('plateWarning'),0)
});
