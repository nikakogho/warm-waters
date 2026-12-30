import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Group} from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {look} from '../src/ai/perception.js';
import {prisonGuards} from '../src/city/prison-guards.js';

function setup(saved,presence=1){
 const site=(id,x)=>({id,x,y:45,z:0,at:(a,b,y=0)=>new Vector3(x+a,45+y,b),
  inside:(u,v)=>Math.abs(u-x)<30&&Math.abs(v)<30});
 const s=site('vera',0),far=site('mast',610),calls=[];
 const g={bus:new Bus(),stats:{},world:{MAP:{city:true},uptown:{survey:true}},city:{armyDay:{unseen:()=>true}},
  actors:{spawn:()=>({root:new Group(),play(){},dispose(){}})},difficulty:{presence,enemyHealth:1,detection:1},
  player:{pos:s.at(-12,22)},physics:{lineOfSight:()=>true}};
 const ai=g.ai=create(g),A=ai.debug;
 A.running=true;A.paths={snap:v=>v.clone(),cancel(){}};A.los=()=>true;A.t=12;
 const guards=prisonGuards(g,[s,far],q=>q.free,q=>calls.push(q.id),q=>q.muted);
 g.city.prisons=guards;guards.restore(saved);guards.update(0,false);assert.equal(ai.enemies.length,0);
 guards.update(0,true);
 const at=name=>guards.man('prison-vera-'+name).enemy;
 return {s,g,ai,A,guards,at,calls,far}
}
test('two elevated snipers and four routes per nearby site, no preloaded distant guards',()=>{
 const {s,g,ai,guards,at}=setup();
 assert.equal(ai.enemies.length,7);assert.equal(ai.enemies.filter(e=>e.type==='sniper').length,2);
 assert.ok(ai.enemies.every(e=>e.streetPost&&e.prisonGuard===s.id));
 assert.equal(ai.enemies.filter(e=>e.route.length===2).length,4);
 const e=at('front');assert.deepEqual(e.pos,s.at(26,25,5));assert.equal(e.eye.y,51.64);
 e.path=[s.at(0,4)];e.pos.x-=.2;guards.update(.1);assert.equal(e.path,null);assert.deepEqual(e.pos,e.home);
 g.player.pos.x=530;guards.update(1);
 assert.equal(ai.enemies.length,7);assert.ok(ai.enemies.every(e=>e.prisonGuard==='mast'));
 assert.equal(guards.cleared(s),false)
});
test('a calm guard ignores a pedestrian outside, sees the same pedestrian trespass and needs line of sight',()=>{
 const {A,s,at}=setup(),e=at('gate');

 Object.assign(A.P,{active:true,lit:-1,vis:1,hidden:false,carry:false,noise:0});
 function see(z){
  A.P.pos.copy(s.at(3,z));A.P.eye.copy(s.at(3,z,1.6));A.P.chest.copy(s.at(3,z,1.1));
  look(A,e,.1);return e.rate>0
 }
 assert.equal(see(31),false);assert.equal(see(29),true);
 A.los=()=>false;assert.equal(see(29),false);
 A.los=()=>true;s.free=true;assert.equal(see(29),false)
});
test('an interrupted call needs a living witness and fresh time, a cut wire stops the report',()=>{
 for(const mute of [true,false]){
  const {s,g,guards,at,calls}=setup();
  const a=at('front'),b=at('gate');
  g.bus.emit('ai:sighting',{enemyId:a.id});guards.update(3);
  assert.ok(guards.alerted(s));a.held=true;b.sees=1;guards.update(.1);guards.update(1);
  assert.deepEqual(calls,[]);s.muted=mute;guards.update(3);
  g.bus.emit('ai:sighting',{enemyId:b.id});guards.update(4);
  assert.deepEqual(calls,mute?[]:['vera'])
 }
});
test('a riot redirects guards to the bell without marking the player seen',()=>{
 const {s,ai,guards,calls}=setup(),bell=s.at(8,10);
 guards.challenge(s,bell,3);guards.update(4);
 const responders=ai.enemies.filter(e=>e.state==='search');
 assert.equal(responders.length,3);
 assert.ok(responders.every(e=>e.type!=='sniper'));
 assert.ok(responders.some(e=>e.curious&&e.stim.equals(bell)));
 assert.ok(ai.enemies.every(e=>e.lastSeen<0&&!e.sees));assert.deepEqual(calls,[]);
 assert.equal(guards.alerted(s),false)
});
test('injuries, armor, kills and nonlethal outcomes persist separately, freed guards return',()=>{
 const {s,guards,g,at}=setup(null,1.6),e=at('heavy'),q=at('hall');
 e.health=122;e.armor=0;q.alive=false;q.yielded=true;
 g.bus.emit('enemy:surrender',{enemy:q});assert.ok(!guards.fatal(s));
 const old=setup(guards.snapshot(),1.6);
 assert.equal(old.at('heavy').health,122);assert.equal(old.at('heavy').armor,0);
 assert.ok(!old.at('hall'));assert.ok(!old.guards.fatal(old.s));
 q.alive=true;q.yielded=false;g.bus.emit('enemy:freed',{enemy:q});
 assert.ok(setup(guards.snapshot(),1.6).at('hall'));
 for(const enemy of guards.placed.values()){
  enemy.alive=false;enemy.state='dead';g.bus.emit('enemy:killed',{enemy})
 }
 const back=setup(JSON.parse(JSON.stringify(guards.snapshot())),1.6);
 assert.ok(back.guards.fatal(back.s));assert.ok(back.guards.cleared(back.s));
 assert.equal(back.ai.enemies.length,0)
});
