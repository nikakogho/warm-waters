import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {thinkCalm} from '../src/ai/calm.js';
import {move} from '../src/ai/move.js';
import {beginMuster} from '../src/city/muster.js';

const at=(x,z)=>new Vector3(x,0,z);
const h={at,yaw:0,alarm:at(-12,.77)};
function trial(){
 const g={bus:new Bus(),difficulty:{enemyHealth:1},world:{MAP:{city:true}},
  physics:{lineOfSight:()=>false,raycast(){},depenetrate(){}},
  actors:{spawn:()=>({root:{position:at(0,0),rotation:{}}})}};
 const ai=g.ai=create(g),A=ai.debug;
 // A flat path isolates sequencing. The survey probe checks actual slopes.
 A.running=true;A.paths={snap:p=>p.clone(),cancel(){},ok:()=>true,
  request:(e,from,to,send)=>send([to.clone()])};
 function add(id,type,x,z,patrol=[]){
  const spec={id,type,pos:at(x,z),patrol};
  return {spec,e:ai.placePost(spec)}
 }
 const sentry=add('sentry','heavy',1,3),scout=add('scout','rifleman',-15,1,[at(-14,4),at(-4,4)]),
  officer=add('officer','officer',14,4),sniper=add('sniper','sniper',16,-4.7);
 const all=[sentry,scout,officer,sniper];
 return {g,A,all,scout:scout.e,officer:officer.e,sentry:sentry.e,sniper:sniper.e}
}

test('two sentries walk to different points, scan the street, then resume their own routes',()=>{
 const {g,A,all,scout,officer,sentry,sniper}=trial();
 const job=beginMuster(g,h,all);assert.equal(job.count,2);
 assert.ok(!sentry.duty&&!sniper.duty);
 const dt=.05;
 for(const [e,x] of [[officer,15],[scout,11]]){
  const route=e.route,home=e.home.clone(),start=e.pos.clone(),goal=at(x,10);
  let arrived=0,dispatched=0,back=false;
  for(let i=1;i<=1400;i++){
   const before=e.pos.clone();A.frame++;
   thinkCalm(A,e,dt);move(A,e,dt);
   assert.ok(before.distanceTo(e.pos)<.12);
   if(i===1){assert.ok(start.distanceTo(e.pos)<.02);assert.ok(e.goal.equals(goal))}
   if(e.arrived&&e.duty&&!arrived)arrived=i;
   if(!e.duty&&!dispatched)dispatched=i;
   if(dispatched&&e.state!=='return'){
    assert.ok(e.pos.distanceTo(route[0]||home)<.3);back=true;break
   }
  }
  assert.ok(arrived&&back);
  assert.ok(Math.abs((dispatched-arrived)*dt-20)<.2);
  assert.equal(e.route,route);assert.ok(e.home.equals(home))
 }
 assert.equal(job.update(dt),false)
});

test('combat keeps the fighter engaged and releases the other guard without moving either',()=>{
 const {g,A,all,scout,officer}=trial();
 const job=beginMuster(g,h,all);
 for(const e of [scout,officer])thinkCalm(A,e,.1);
 const last=officer.pos.clone();
 g.ai.alert='combat';officer.state='combat';officer.awareness=1;
 assert.equal(job.update(.1),false);
 assert.ok(!scout.duty&&!officer.duty);assert.equal(scout.state,'return');
 assert.ok(last.equals(officer.pos));assert.equal(officer.state,'combat');assert.equal(officer.awareness,1);
 job.cancel()
});

test('no diversion for dead, occupied, alert, or long-range sentries',()=>{
 const {g,all,scout,officer,sentry}=trial();
 scout.chat=sentry;sentry.held=true;officer.awareness=.16;
 assert.equal(beginMuster(g,h,all),null);
 officer.awareness=0;officer.tagged=true;
 g.ai.alert='suspicious';assert.equal(beginMuster(g,h,all),null);
 g.ai.alert='calm';const job=beginMuster(g,h,all);assert.equal(job.count,1);
 officer.alive=false;assert.equal(job.update(.3),false);
 assert.ok(officer.tagged&&!officer.duty)
});

test('failed paths, stalled duties and reset release only the assigned duty',()=>{
 const {g,all,A,officer,scout}=trial();
 const job=beginMuster(g,h,all);
 A.paths.request=(e,a,b,cb)=>cb(null);
 thinkCalm(A,officer,.1);
 assert.ok(!officer.duty);assert.equal(officer.state,'return');
 assert.equal(job.update(46),false);assert.ok(!scout.duty);
 const next=beginMuster(g,h,[all[1]]);
 const other=scout.duty=()=>{};
 next.cancel();assert.equal(scout.duty,other)
});

test('a local investigation interrupts the observer alone, without cancelling their search',()=>{
 const {g,A,all,scout,officer}=trial();
 const job=beginMuster(g,h,all);
 for(const e of [scout,officer])thinkCalm(A,e,.1);
 officer.state='investigate';officer.awareness=.62;g.ai.alert='suspicious';
 assert.ok(job.update(.1));
 assert.ok(!officer.duty&&scout.duty);
 assert.equal(officer.state,'investigate');assert.equal(officer.awareness,.62);
 job.cancel();assert.equal(scout.state,'return');assert.ok(!job.update(.1))
});
