import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Physics} from '../src/core/physics.js';
import {Colliders} from '../src/world/batch.js';
import {Motor} from '../src/player/motor.js';
import {createFlight} from '../src/player/flight.js';
const v=(...a)=>new T.Vector3(...a);
function site({voidAtEdge=false,obstacle=false,low=false}={}){
 const ph=new Physics(),C=new Colliders();
 if(!voidAtEdge)C.box('stone',0,-8.5,0,750,1,220);
 C.box('metal',0,69.6,0,14,.4,14);
 C.box('metal',-7,70,0,.07,1.02,4);
 if(obstacle)C.box('metal',-85,0,0,.25,100,30);
 ph.build(C.build());
 const events=[],m=new Motor(ph),i={jump:false,x:0,y:0},g={
  mission:{id:'mast'},story:{stage:{id:'out'}},state:'playing',
  world:{bounds:new T.Box3(v(voidAtEdge?-96:-365,-80,-84),v(90,100,125))},
  input:{axis:()=>i,pressed:k=>k==='jump'&&i.jump},
  bus:{emit:(k,e)=>{if(k==='player:flight')events.push(e.phase)}}};
 const p={_: {move:{motor:m,setCrouch(){}}},alive:true,handsBusy:false,mode:'walk',grounded:true,
  pos:v(-6.25,low?15:70,.75),vel:v(),height:1.78,makeNoise(){},setHands(){},damage(n){this.damageTaken=n}};
 const f=p.flight=createFlight(g,p);
 function run(when,dt=1/60){
  assert.equal(f.launch(Math.PI/2,{deployY:35}),true);
  let steps=0;
  while(f.active&&steps++<90/dt){
   i.jump=!!when?.(f,p,steps*dt);
   f.update(dt)
  }
  assert.equal(f.active,false,'flight must terminate');
  assert.equal(p.mode,'walk');assert.equal(f.inflation,0);
  return p
 }
 return {run,f,p,g,events,i}
}
test('real deck and west rail clearance, trim glide and canopy landing across frame rates',()=>{
 for(const dt of [1/30,1/60,1/144]){
  const s=site(),p=s.run((f,p,t)=>t>1&&f.hint.includes('OPEN PARACHUTE'),dt);
  console.log(dt,p.pos.toArray(),s.events);
  assert.deepEqual(s.events,['launch','chute','land']);
  assert.equal(p.grounded,true);assert.ok(!p.damageTaken);
  assert.ok(p.pos.x< -158&&p.pos.x> -222)
 }
});
test('no chute and a last-metre pull are both fatal. Hard objects stop the flight',()=>{
 for(const [o,h] of [[{},0],[{},1],[{obstacle:true},0]]){
  const s=site(o);s.run((f,p,t)=>t>1&&f.altitude<h);assert.ok(s.p.damageTaken>=100);assert.equal(s.events.at(-1),'crash')
 }
});
test('a boundary without ground cannot leave the player in perpetual flight',()=>{
 const s=site({voidAtEdge:true});s.run((f,p,t)=>t>1);assert.equal(s.events.at(-1),'crash')
});
test('no ordinary fall, mission skip, in-air relaunch or hands-busy launch',()=>{
 assert.ok(!site({low:true}).f.launch(Math.PI/2));
 const {f,g,p}=site();
 for(const k of ['handsBusy','sliding']){p[k]=true;assert.ok(!f.launch(Math.PI/2));p[k]=false}
 p.grounded=false;assert.ok(!f.launch(Math.PI/2));p.grounded=true;
 g.story.stage.id='radios';assert.ok(!f.launch(Math.PI/2));
 g.story.stage.id='out';assert.ok(f.launch(Math.PI/2));assert.ok(!f.launch(Math.PI/2));
 g.state='paused';const pos=p.pos.clone();f.update(.04);assert.ok(pos.equals(p.pos));
 f.reset();assert.ok(!f.active);assert.equal(p.mode,'walk')
});
test('steering banks with momentum and brake shortens the route',()=>{
 const s=site();s.run((f,p,t)=>{s.i.x=t>.75&&t<1.3?1:0;s.i.y=f.chute?-1:0;return t>1&&f.hint.includes('OPEN PARACHUTE')});
 assert.equal(s.events.at(-1),'land');assert.ok(Math.abs(s.p.pos.z)>20&&s.p.pos.x> -170)
});

test('survey launch is unavailable on street-level falls and gives one release signal at altitude',()=>{
 const {p,g,f}=site();g.mission.id='stairs';g.story.roaming=true;g.world.uptown={survey:true};
 assert.ok(!f.launch(Math.PI/2));g.world.bounds.max.y=380;p.pos.y=334;
 let calls=0;g.audio={play:id=>{if(id==='ui_confirm')calls++}};
 assert.ok(f.launch(Math.PI/2,{deployY:325}));
 for(let i=0;i<120;i++)f.update(1/30);
 assert.equal(calls,1);assert.match(f.hint,/OPEN PARACHUTE/);
 assert.ok(!f.hint.includes('Infinity'))
});
