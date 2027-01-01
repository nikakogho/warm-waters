import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createInteract} from '../src/player/interact.js';
import {installClinic} from '../src/city/clinic.js';
import {hear} from '../src/ai/perception.js';
import {installNightBell} from '../src/city/night-bell.js';

function visit(fault=0){
 const at=(x,z,y=0)=>new THREE.Vector3(x,y,z);
 const clinic={at,y:0,z:0,inside:(x,z)=>Math.abs(z)<=13&&Math.abs(x)<=18,sealed:(x,z)=>x>=0&&z< -4};
 const world={markers:{},uptown:{survey:true,subsurface:{clinic,mouths:[{id:'clinic-vera',pos:at(-6,-35,12)}]}}};
 const awards=[],noise=[],events={};
 const bus={on(k,fn){events[k]=fn},emit(){}};
 let down=false,press=false;
 const player={pos:at(0,0),grounded:true,alive:true,mode:'walk',pitch:0,yaw:Math.PI,crouched:true};
 const city={progression:{claimed:k=>awards.includes(k),award:k=>awards.push(k)},clinic:{sentinel:true}};
 const g={THREE,bus,player,world,city,mission:{id:'stairs'},story:{roaming:true},simOnly:true,
  input:{down:k=>down&&k==='interact',pressed:k=>press&&k==='interact'},
  physics:{lineOfSight:()=>true},ai:{noise:(...a)=>noise.push(a)}};
 const interact=createInteract(g,player,{},{});
 const job=installNightBell(g);
 job.restore({fault});interact.reset();events.reset();
 function tick(key=false,n=1){
  for(let i=0;i<n;i++){
   press=key&&!down;down=key;interact.update(1/60);job.update(1/60)
  }
 }
 function use(point,name,frames=1){
  player.pos.copy(point);player.pos.z-=.72;
  tick(false,6);
  assert.equal(interact.current?.id,'night-bell-'+name);
  tick(true,frames)
 }
 function release(d){
  player.pos.z-=d;tick(true);tick(false)
 }
 return {job,g,tick,use,release,awards,noise,p:job.points,s:job.state,player,interact,events}
}
for(let i=0;i<3;i++){
 test('Ward '+i+' · reverse approach, retraction, broken hold and reusable line',()=>{
  const {job,g,tick,use,release,awards,noise,p,s,player,events,interact}=visit(i);
  const j=(i+1)%3;
  assert.equal(job.target(),null);
  use(p.cups[1],'cups');assert.ok(job.target());
  use(p.pulls[j],'pull-'+j);assert.equal(s.flags[j],true);
  const saved=job.snapshot();
  const grip=()=>use(p.pulls[i],'pull-'+i);
  grip();tick(true,90);assert.equal(s.travel,0);release(.1);
  grip();release(.79);assert.equal(s.outcome,'');
  grip();player.grounded=false;release(.52);player.grounded=true;
  assert.equal(s.outcome,'');
  grip();job.restore(saved);assert.equal(s.pulling,false);assert.equal(s.flags[j],true);
  grip();release(.51);
  assert.equal(s.outcome,'fixed');assert.equal(job.target(),null);
  assert.deepEqual(noise,[]);assert.equal(s.flags[i],true);
  const fixed=job.snapshot();
  player.pos.copy(p.board);player.pos.x+=1;player.yaw=Math.PI/2;
  tick(false,8);tick(true,25);assert.ok(s.flags.every(f=>!f));
  assert.equal(fixed.flags[i],true);
  player.yaw=Math.PI;
  grip();assert.equal(s.flags[i],true);
  assert.deepEqual(awards,['clinic:nightBell']);
  assert.deepEqual(g.city.clinic,{sentinel:true});
  events.reset();assert.equal(interact.extra.length,8);
  job.restore(fixed);assert.deepEqual(job.snapshot(),fixed)
 });
 test('Ward '+i+' · interrupted and completed loud choice',()=>{
  const {job,g,tick,use,awards,noise,p,s,interact}=visit(i);
  use(p.cups[1],'cups');
  use(p.cut[i],'cut-'+i,25);tick(false,14);
  assert.equal(noise.length,0);
  use(p.cut[i],'cut-'+i,84);
  assert.equal(s.outcome,'cut');assert.deepEqual(noise,[[p.cut[i],21,'metal']]);
  assert.deepEqual(awards,['clinic:nightBell']);
  const copy=visit();copy.job.restore(job.snapshot());assert.equal(copy.s.outcome,'cut');
  g.player.pos.copy(p.pulls[i]);g.player.pos.z-=.72;tick(false,10);
  assert.equal(interact.current,null)
 })
}
test('Bell objective leaves sealed rooms, surface, chapter runs and urgent trips alone',()=>{
 const {job,g,p,use,player}=visit();
 use(p.cups[1],'cups');
 assert.ok(job.target());
 g.city.secondKey={active:true};assert.equal(job.target(),null);
 g.city.secondKey.active=false;player.pos.set(3,0,-9);assert.equal(job.target(),null);
 player.pos.copy(p.board);assert.equal(job.target(),null);
 g.city.chapters={running:true};assert.deepEqual(job.locations,[]);
 g.world.uptown.survey=false;
 const compact=installNightBell(g);compact.restore(job.snapshot());
 assert.deepEqual(compact.snapshot(),job.snapshot());assert.deepEqual(compact.locations,[]);
 g.replayId='stairs';g.world.uptown.survey=true;
 const replay=installNightBell(g);replay.restore(job.snapshot());assert.equal(replay.snapshot(),undefined)
});
test('An active request yields to the real ledger objective inside records and operating',()=>{
 const {job,g,p,use,player}=visit();
 const site=g.world.uptown.subsurface.clinic;
 site.ledger=site.at(4.5,-11.95,1.06);
 const clinic=installClinic(g);
 const combined=()=>job.target()||clinic.target();
 use(p.cups[1],'cups');
 assert.match(combined().label,/Night Bell/);
 for(const x of [4.5,13.5]){
  player.pos.set(x,0,-8);
  assert.match(combined().label,/Photograph the delivery ledger/);
  assert.equal(combined().x,site.ledger.x)
 }
 player.pos.set(-6,0,-8);assert.match(combined().label,/Night Bell/);
 clinic.restore({copied:true});
 assert.match(combined().label,/Night Bell/);
 player.pos.set(4.5,0,-8);assert.equal(combined(),null)
});
test('A cut draws the nearest listener through normal hearing, leaving a distant guard alone',()=>{
 const {use,g,p}=visit();
 const make=x=>({alive:true,pos:new THREE.Vector3(x,0,8.5),eye:new THREE.Vector3(x,1.6,8.5),
  stim:new THREE.Vector3(),state:'patrol',awareness:0});
 const near=make(-10),far=make(15);
 const ai={ctx:g,running:true,t:15,enemies:[near,far],apart:()=>false,los:()=>true};
 g.ai.noise=(...args)=>hear(ai,...args);
 use(p.cups[1],'cups');use(p.cut[0],'cut-0',86);
 assert.equal(near.heard,'metal');assert.equal(near.curious,true);
 assert.equal(far.awareness,0);assert.equal(near.state,'patrol')
});
