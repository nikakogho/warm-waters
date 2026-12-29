import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {fieldSites} from '../src/city/avenue.js';
import {dispatchCover} from '../src/city/dispatch-cover.js';

function setup(i=1,state='occupied'){
 const sites=fieldSites({roads:[[[0,0],[0,-3000]]],ground:()=>0});
 const {guards,cover}=sites[i],post=i===1?'camera':'parliament',sign=i===1?1:-1;
 const examiner={id:'post-'+post,pos:new Vector3(sign*11.5,0,cover.z+3)};
 const enemies=guards.map(s=>({...s,pos:s.pos.clone(),route:s.patrol,ri:0,goal:new Vector3(),
  alive:true,dispatchGuard:true,streetPost:true,state:'patrol',awareness:0,actor:{}}));
 const [e]=enemies;
 const bus=new Bus(),ai={alert:'calm',enemies:[...enemies,examiner]};
 bus.onError=msg=>assert.fail(msg);
 const city={posts:{approaches:[{post,x:0,dx:0,dz:-1,z:examiner.pos.z}]},territories:{status:()=>({state})}};
 const event={stage:'checking',post,car:'taxi',pos:new Vector3(sign*4,0,examiner.pos.z),observer:examiner.id};
 let active=i;
 const support=dispatchCover({bus,ai,city},sites,j=>j===active);
 const emit=(stage='checking',extra={})=>bus.emit('city:roadInspection',{...event,stage,...extra});
 const A={enemies:ai.enemies,enter(e,state){e.state=state},paths:{request(e,p,to,cb){cb([to.clone()])}}};
 return {A,ai,e,cover,examiner,emit,support,complete(){active=-1}}
}

for(const i of [1,2])test('Dispatch '+i+' commits only the near patrol to a live stop and sends it home on release',()=>{
 const {A,ai,e,cover,emit,support}=setup(i);
 emit('ordered');assert.ok(!e.duty);
 emit();const duty=e.duty;
 assert.ok(duty);assert.equal(ai.enemies.filter(a=>a.duty).length,1);
 emit();emit('cancelled',{car:'saloon'});assert.equal(e.duty,duty);
 duty(A,e,.1);assert.deepEqual(e.goal,cover);assert.ok(e.pos.distanceTo(cover)>10);
 emit('cleared');assert.ok(!e.duty);assert.equal(e.state,'return');
 assert.deepEqual(e.goal,e.route[e.ri]);support.update(.2);assert.ok(!e.duty)
});

test('No credit for a past, distant or opposite-kerb stop',()=>{
 const {e,examiner,emit,support}=setup();
 emit('checking',{pos:new Vector3(-4,0,examiner.pos.z)});assert.ok(!e.duty);
 examiner.pos.x*=-1;emit();assert.ok(!e.duty);examiner.pos.x*=-1;
 e.pos.copy(e.route[1]);emit();assert.ok(!e.duty);
 e.pos.copy(e.route[0]);support.update(.5);assert.ok(!e.duty);
 e.pos.x*=-1;emit();assert.ok(!e.duty);
 const contested=setup(1,'contested');contested.emit();assert.ok(!contested.e.duty);
 contested.e.pos.copy(contested.e.route[0]);contested.emit();assert.ok(contested.e.duty)
});

test('A duty never steals another job or overrides a combat transition',()=>{
 const {A,e,emit,support}=setup();
 for(const [key,value] of Object.entries({duty:()=>{},held:true,yielded:true,chat:true,turnT:1,script:true,
   awareness:.16,asleep:true,disarmed:true,alive:false,state:'investigate'})){
  const old=e[key],before=e.duty;e[key]=value;emit();
  assert.equal(e.duty,key==='duty'?value:before,key);e[key]=old
 }
 emit();e.duty(A,e,.1);e.state='combat';support.update(.1);
 assert.ok(!e.duty);assert.equal(e.state,'combat');
 e.state='patrol';emit();const other=e.duty=()=>{};support.reset();assert.equal(e.duty,other)
});

test('Diversion, collection, reset and alarm each release the assignment immediately',()=>{
 for(const end of [s=>s.emit('cancelled'),s=>s.complete(),s=>s.support.reset(),s=>s.ai.alert='combat']){
  const s=setup();s.emit();assert.ok(s.e.duty);end(s);s.support.update(.1);assert.ok(!s.e.duty)
 }
});
