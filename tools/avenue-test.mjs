import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installAvenue} from '../src/city/avenue.js';
function setup(){
 const actions=[],notes=[],bus=new Bus(),ends=[];
 const g={bus,scene:new Scene(),world:{uptown:{roads:[[[0,0],[0,-3000]]],ground:()=>0}},
  player:{pos:new Vector3(),grounded:true,mode:'walk',makeNoise(){},addInteractable:o=>actions.push(o)},
  city:{save:()=>true,requestSave(){},life:{},occupation:{}},
  ai:{alert:'calm',enemies:[],placePost(s){const e={...s,alive:true,health:80};this.enemies.push(e);return e}},
  ui:{note:n=>notes.push(n.id),toast(){},subtitle(){}}};
 const a=installAvenue(g,()=>ends.push(true));bus.emit('reset');
 return {a,g,actions,notes,ends}
}
test('Last Dispatch accepts either order, blocks early radio and hot extraction, pays once',()=>{
 const {a,g,actions,notes,ends}=setup();
 assert.equal(a.running,false);a.start();a.update(.5);
 assert.equal(g.ai.enemies.length,9);
 const take=i=>actions[i].onUse();
 take(2);assert.equal(a.snapshot().bits,0);
 take(1);take(1);assert.deepEqual(notes,['dispatch']);
 a.restore(a.snapshot());a.update(.5);assert.equal(a.locations().length,1);
 take(0);take(2);assert.equal(a.snapshot().bits,7);
 g.city.occupation.wanted=true;take(3);assert.deepEqual(ends,[]);
 g.city.occupation.wanted=false;take(3);take(3);
 assert.equal(a.running,false);assert.deepEqual(ends,[true])
});
test('Last Dispatch keeps missing guards missing after save, including surrenders',()=>{
 const {a,g}=setup();a.start();a.update(.5);
 g.ai.enemies[0].alive=false;g.ai.enemies[1].yielded=true;
 const saved=a.snapshot(),b=setup();b.a.restore(saved);b.a.update(.5);
 assert.equal(b.g.ai.enemies.length,7);
 assert.equal(b.a.health('dispatch-0-0'),0);assert.equal(b.a.health('dispatch-0-1'),-1)
});

test('the latch is audible behind a sentry, but only a real witness reports the thief',()=>{
 for(const [yaw,wall,state,expected] of [[0,false,'post',1],[Math.PI,false,'post',0],
  [1.43,false,'post',0],[1.43,false,'search',1],[0,true,'post',0],[0,false,'asleep',0]]){
  const {g,a,actions}=setup(),seen=[],noise=[],challenges=[];
  g.physics={lineOfSight:()=>!wall};
  g.player.eye=()=>g.player.pos.clone().setY(1.65);
  g.player.makeNoise=(...args)=>noise.push(args);
  g.ai.challengePost=id=>challenges.push(id);
  g.bus.on('ai:sighting',e=>seen.push(e.enemyId));
  a.start();const pos=a.sites[1].pos.clone();
  g.player.pos.copy(pos);pos.z+=12;
  const e={id:'dispatch-1-0',streetPost:true,alive:true,state,yaw,asleep:state==='asleep',pos,eye:pos.clone().setY(1.6)};
  g.ai.enemies.push(e);
  actions[1].onUse();actions[1].onUse();
  assert.deepEqual(noise,[[6,'metal']]);
  assert.deepEqual(seen,expected?[e.id]:[]);assert.deepEqual(challenges,seen)
 }
});
test('resume restores visible survivors across the street once, preserving nearby safety and losses',()=>{
 const {a,g}=setup();a.start();a.update(.5);
 const [near,watch,dead]=a.sites[1].guards;
 const saved=a.snapshot();saved.roster[watch.id]=31;saved.roster[dead.id]=0;
 const b=setup(),ai=b.g.ai;
 b.g.player.pos.copy(near.pos).add(new Vector3(0,0,16));
 b.g.player.eye=()=>b.g.player.pos;b.g.physics={lineOfSight:()=>true};
 b.a.restore(saved);b.g.bus.emit('reset');b.a.update(.5);
 assert.equal(ai.enemies.find(e=>e.id===watch.id)?.health,31);
 assert.equal(ai.enemies.some(e=>e.id===near.id||e.id===dead.id),false);
 b.g.player.pos.copy(near.pos).add(new Vector3(0,0,42));b.a.update(.5);
 assert.equal(ai.enemies.some(e=>e.id===near.id||e.id===dead.id),false);
 b.g.physics.lineOfSight=()=>false;b.a.update(.5);
 assert.equal(ai.enemies.some(e=>e.id===near.id),true);
 assert.equal(ai.enemies.some(e=>e.id===dead.id),false)
});
