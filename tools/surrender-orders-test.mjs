import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {armed,pressure,inBurstGrace,report,surrenderOrders} from '../src/ai/surrender-orders.js';
import {surrender} from '../src/ai/surrender.js';
import {damage} from '../src/ai/targets.js';
import {surrender as pose,I,N} from '../src/actors/poses.js';

const v=(x=0,y=0,z=0)=>new Vector3(x,y,z);
function world(){
 const events=[],pressed=new Set(),A={
  t:10,bodies:[],enemies:[],P:{eye:v(0,1.6),active:true,pos:v()},
  ctx:{player:{mode:'walk',pitch:0,yaw:0},stats:{},ui:{prompt(){}},input:{pressed:a=>pressed.has(a),down:a=>pressed.has(a)},
   bus:{on(){},emit(name,data){events.push([name,data])}},weapons:{current:{mag:8},aiming:true}},
  apart:()=>false,los:()=>true
 };
 A.yields=surrender(A);
 const soldier=(id,x,z)=>({id,type:'rifleman',state:'combat',alive:true,sees:1,eye:v(x,1.6,z),pos:v(x,0,z),yaw:0,health:100,maxHealth:100,nerve:.5});
 return {A,events,pressed,soldier}
}

test('no gunpoint pressure with stowed, hidden, empty or occupied hands',()=>{
 const {A:{ctx}}=world();
 assert.equal(armed(ctx),true);
 for(const [object,key] of [[ctx.player,'binoculars'],[ctx.player,'handsBusy'],[ctx.player,'blocked'],[ctx.player,'carrying'],[ctx.weapons,'hidden'],[ctx.weapons,'holstered'],[ctx.weapons,'throwing'],[ctx.weapons,'reloading']]){
  object[key]=true;assert.equal(armed(ctx),false,key);object[key]=false
 }
 ctx.weapons.current.mag=0;assert.equal(armed(ctx),false)
});

test('leader stiffens resistance and spent magazine makes an order matter',()=>{
 const x={alone:false,hurt:false,robbed:false,aimed:true,ordered:true,spent:false,urged:false,leader:false};
 assert.equal(pressure(x),0);
 x.spent=true;const base=pressure(x);assert.ok(base>0&&base<.5);
 assert.ok(pressure({...x,leader:true})<base);
 assert.ok(pressure({...x,ordered:false})<base);
 assert.equal(pressure({...x,aimed:false}),0)
});

test('a challenge requires sights, a visible engaged opponent and a short range',()=>{
 const {A,events,pressed,soldier}=world(),e=soldier('a',0,-7);
 const orders=surrenderOrders(A,()=>1,()=>{});
 A.enemies.push(e);pressed.add('order');
 const cmd=()=>{A.t+=3;orders.update();return events.filter(([k])=>k==='enemy:ordered').length};
 A.los=()=>false;assert.equal(cmd(),0);
 A.los=()=>true;e.pos.z=-13;assert.equal(cmd(),0);
 e.pos.z=-7;e.state='post';assert.equal(cmd(),0);
 e.state='combat';A.ctx.weapons.aiming=false;assert.equal(cmd(),0);
 A.ctx.weapons.aiming=true;assert.equal(cmd(),1);
 assert.equal(events.find(([k])=>k==='noise')[1].radius,16);
 assert.ok(e.orderedUntil>A.t)
});

test('only the continuous player burst receives grace, never deliberate new fire',()=>{
 const {A,pressed,soldier}=world(),e=soldier('a',0,-5);
 e.yielded=true;e.alive=false;e.graceUntil=A.t+.45;
 const shot={by:'player',weapon:{id:'ak'},amount:80,part:'body'};
 damage(A,e,shot);assert.equal(e.health,100);
 assert.equal(inBurstGrace(A,e,{...shot,by:'enemy'}),false);
 assert.equal(inBurstGrace(A,e,{...shot,weapon:'explosion'}),false);
 pressed.add('fire');assert.equal(inBurstGrace(A,e,shot),false);
 pressed.clear();A.t+=.46;assert.equal(inBurstGrace(A,e,shot),false)
});

test('authority to refuse stays with the harmed man and direct witnesses',()=>{
 const {A,events,soldier}=world(),e=soldier('captive',0,-6);
 e.alive=false;e.yielded=true;
 const front=soldier('front',0,-1),back=soldier('back',0,-8),wall=soldier('wall',1,-1);
 A.los=eye=>eye!==wall.eye;A.enemies.push(e,front,back,wall,soldier('remote',0,41));
 const shot=lethal=>A.yields.shot(e,{by:'player',weapon:'ak',lethal});
 shot(false);shot(false);shot(true);shot(true);
 assert.deepEqual(events.map(([k,q])=>[k,q.escalated,q.witnesses]),[['enemy:prisonerHurt',false,['front']],['enemy:prisonerHurt',true,['front']]]);
 const state=A.yields.snapshot();assert.deepEqual(state.refused,['captive','front']);
 A.yields.reset();assert.equal(A.yields.refuse,false);
 A.yields.restore({...state,men:[]});assert.deepEqual(A.yields.snapshot().refused,state.refused);
 assert.equal(A.ctx.stats.shotSurrendered,true)
});

test('prisoners give approximate local information, without tagging an enemy',()=>{
 const {A,soldier}=world(),e=soldier('a',0,0),q=soldier('b',19,0);
 q.type='sniper';A.enemies.push(q);
 assert.match(report(A,e),/Sniper.*east.*20 m/);
 assert.equal(q.tagged,undefined);
 A.apart=()=>true;assert.match(report(A,e),/Nobody/)
});

test('both hands open and rise gradually after the grip breaks',()=>{
 const at=t=>{const p=new Float32Array(N);pose(p,{t,modeT:t,seed:0});assert.ok(p.every(Number.isFinite));return p};
 const start=at(0),mid=at(.21),end=at(.7);
 for(const id of [I.ry,I.ly])assert.ok(start[id]<mid[id]&&mid[id]<end[id]);
 assert.ok(end[I.rcurl]<start[I.rcurl]&&end[I.lcurl]<start[I.lcurl])
});
