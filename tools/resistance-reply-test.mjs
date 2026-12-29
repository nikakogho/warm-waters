import test from 'node:test';
import assert from 'node:assert/strict';
import {damage} from '../src/ai/targets.js';
import {Vector3} from 'three';
import {resistanceReply} from '../src/ai/resistance-reply.js';

function setup(){
 const handlers={},events=[];
 const bus={on:(key,f)=>handlers[key]=f,emit(key,msg){events.push(key);handlers[key]?.(msg)}};
 function post(x){
  const calls=[];
  const eye=new Vector3(x,1.6,0);
  return {streetPost:true,state:'post',alive:true,mag:30,eye,pos:new Vector3(x,0,0),
   actor:{aimAt:p=>calls.push(p),play:k=>calls.push(k),muzzle:()=>eye.clone().setY(1.4)},calls,
   yaw:Math.atan2(x,18),postYaw:.4,stagger:0}
 }
 const a=post(0),b=post(4),c=post(-8);
 const A={ctx:{bus,city:{}},t:1,running:true,los:()=>true,apart:()=>false,enemies:[a,b,c]};
 const lane=resistanceReply(A),answers=[];
 const pos=new Vector3(0,4,-18);
 const shot=()=>bus.emit('resistance:shot',{pos,target:new Vector3(0,2.4,1)});
 bus.on('resistance:reply',msg=>{
  answers.push(msg);bus.emit('resistance:withdraw',{pos:msg.target})
 });
 const step=t=>{A.t+=t;if(lane.active)lane.update()};
 return {a,b,c,A,lane,bus,events,answers,pos,shot,step}
}
test('one street pair, one reply at the witnessed muzzle, no player knowledge',()=>{
 const {a,b,c,shot,step,answers,pos,lane,events}=setup();
 const origin=pos.clone();
 shot();step(.5);shot();pos.x=99;step(.5);
 assert.equal(c.calls.length,0);assert.equal(answers.length,0);
 step(.2);
 assert.equal(lane.active,false);
 assert.equal(a.mag,29);assert.equal(b.mag,30);
 assert.deepEqual(answers,[{pos:a.actor.muzzle(),target:origin}]);
 assert.deepEqual(events,['resistance:shot','resistance:shot','resistance:reply','resistance:withdraw']);
 assert.equal(a.state,'post');assert.equal(b.state,'post');assert.equal(a.calls.at(-1),'fire');
 step(1);shot();assert.equal(lane.active,false)
});
test('a soldier on search takes over if the first loses sight',()=>{
 const {a,b,A,shot,step,answers}=setup();
 b.state='search';shot();
 A.los=p=>p!==a.eye;
 step(1.2);assert.equal(answers.length,0);
 step(.5);assert.equal(answers.length,1);assert.equal(b.mag,29);assert.equal(a.mag,30)
});
test('a turret reply, smoke, a friendly crossing or player contact cancels infantry fire',()=>{
 for(const change of [
  ({bus})=>bus.emit('resistance:withdraw',{}),
  ({A})=>A.ctx.city.steam={blocks:()=>true},
  ({A})=>A.los=p=>p.y>1.5,
  ({a,b})=>{a.state='combat';b.sees=1},
  ({a,b})=>{a.stagger=1;b.egress=true},
  ({a,b})=>{a.alive=false;b.mag=0},
  ({A})=>A.enemies.length=0,({lane})=>lane.reset(),
  ({a,b,c})=>{b.state='combat';c.eye.copy(a.eye);c.eye.z=-2.5}
 ]){
  const f=setup();f.shot();change(f);f.step(1.9);f.step(1.1);
  assert.equal(f.answers.length,0,String(change));assert.ok(!f.lane.active)
 }
});
test('no evidence through a wall or across sectors, no turns during a firefight',()=>{
 for(const change of [A=>A.los=()=>false,A=>A.apart=()=>true,
  A=>A.enemies.forEach(e=>e.state='combat'),A=>A.enemies.forEach(e=>e.eye.z=70)]){
  const {A,lane,shot}=setup();change(A);shot();
  assert.ok(!lane.active);assert.ok(A.enemies.every(e=>!e.calls.length))
 }
});

test('the targeted soldier answers a street fighter, the partner widens the angle on connected ground',()=>{
 const {A,a,b,step,pos,bus,answers}=setup();
 Object.assign(a,{type:'rifleman',goal:new Vector3(),id:'helper'});b.id='target';
 A.D={flankers:1};A.paths={snap:v=>v.clone(),cancel(){}};
 A.ctx.nav={walkable:()=>true};
 const fire=()=>bus.emit('resistance:shot',{fighter:'street-rebel',foe:b.id,pos,target:b.eye});
 fire();assert.ok(a.path[0].x<0);
 bus.emit('resistance:withdraw',{pos});
 step(1.2);assert.equal(b.mag,29);assert.equal(answers[0].fighter,'street-rebel');
 step(.35);fire();step(.3);assert.equal(answers.length,1);
 fire();step(1.2);assert.equal(answers.length,2);
});
test('a wall vetoes the second angle, matching withdrawal cancels the lane',()=>{
 const {A,a,b,step,pos,bus,answers}=setup();
 b.type='rifleman';A.D={flankers:1};A.paths={snap:v=>v.clone()};
 A.ctx.nav={walkable:()=>false};
 bus.emit('resistance:shot',{fighter:'street-rebel',pos,target:a.eye});
 assert.ok(!b.path);bus.emit('resistance:withdraw',{fighter:'street-rebel',pos});
 step(2);assert.deepEqual(answers,[])
});

test('three shooters split the pair, each sentry fires once at their own witness',()=>{
 const {a,b,c,step,bus,answers,lane}=setup();
 const lineup=[a,b,c];
 for(const [i,e] of lineup.entries()){
  e.id='sentry'+i;
  const pos=new Vector3(e.pos.x,1.7,-18);
  e.yaw=0;
  bus.emit('resistance:shot',{fighter:'r'+i,foe:e.id,pos,target:e.eye});
 }
 step(1.16);
 assert.deepEqual(answers.map(q=>[q.fighter,q.shooter,q.target.x]),[
  ['r0','sentry0',0],['r1','sentry1',4],['r2','sentry2',-8]]);
 assert.ok(lineup.every(e=>e.mag===29));
 step(.4);assert.ok(!lane.active)
});
test('a second muzzle must be visible to the reserve and only its own withdrawal cancels it',()=>{
 for(const mode of ['blocked','exposed','withdrawn']){
  const {a,b,c,A,pos,bus,step,answers}=setup();
  c.alive=false;
  bus.emit('resistance:shot',{fighter:'first',pos,target:a.eye});
  const second=pos.clone().setX(1);
  if(mode==='blocked')A.los=(from,to)=>to.x!==1;
  bus.emit('resistance:shot',{fighter:'second',pos:second,target:b.eye});
  bus.emit('resistance:withdraw',{fighter:mode==='withdrawn'?'second':'first'});
  step(1.3);
  assert.deepEqual(answers.map(q=>q.fighter),mode==='blocked'?[]:[mode==='withdrawn'?'first':'second']);
  assert.equal(a.mag,mode==='withdrawn'?29:30);
  assert.equal(b.mag,mode==='exposed'?29:30)
 }
});
test('stagger from a rebel volley is bounded and existing stuns survive',()=>{
 const {a,A}=setup();
 Object.assign(a,{health:100,type:'rifleman',ramp:1,charge:1,hitT:-9});
 A.bark=()=>{};
 const hit=()=>damage(A,a,{by:'resistance',amount:15,part:'body'});
 hit();assert.equal(a.stagger,.22);
 a.stagger=0;a.ramp=.7;a.charge=.6;A.t+=.75;hit();
 assert.deepEqual([a.health,a.stagger,a.ramp,a.charge],[70,0,.7,.6]);
 assert.equal(a.calls.filter(k=>k==='hit').length,1);
 A.t+=1;a.stagger=1.1;hit();assert.equal(a.stagger,1.1)
});
