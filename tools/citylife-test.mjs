import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installLife} from '../src/city/life.js';

function make(){
 const state={clear:true,shots:0,actorCount:0};
 const pos=new Vector3(-300,0,-350);
 const g={scene:new Scene(),state:'playing',bus:new Bus(),player:{pos,mode:'walk',eye:()=>pos.clone().setY(1.6),addInteractable:o=>state.box=o},
  world:{uptown:{},groundAt:()=>0},actors:{spawn(){state.actorCount++;return {root:new Group(),setMove(){}}}},
  physics:{lineOfSight:()=>state.clear},weapons:{fx:{impact(){}},enemyFire(){state.shots++}}};
 g.bus.onError=msg=>{throw Error(msg)};
 const life=installLife(g);
 const run=t=>{for(let i=0;i<t*30;i++)life.update(1/30)};
 g.bus.emit('reset');return {state,g,life,run}
}
test('Rustaveli convoy respects cover, alerts, clock and persisted damage',()=>{
 const {state,g,life,run}=make();
 assert.ok(state.box.enabled());state.box.onUse();assert.equal(state.box.enabled(),false);
 g.bus.emit('city:transmission');state.clear=false;run(5);assert.equal(state.shots,0);
 state.clear=true;run(28);assert.ok(state.shots>1);
 const apc=g.scene.getObjectByName('Boulevard carrier');
 g.bus.emit('explosion',{pos:apc.position,radius:4});
 const saved=life.snapshot();assert.equal(saved.turretOff,true);assert.equal(saved.alert,0);
 const other=make();other.life.restore(saved);assert.deepEqual(other.life.snapshot(),saved);
 g.bus.emit('city:transmission');const count=state.shots;run(12);assert.equal(state.shots,count);
 assert.ok(state.actorCount>0&&state.actorCount<=12);
});
test('Checkpoint distinguishes fast vehicles, pedestrians and a disabled camera',()=>{
 const {g,life,run}=make();run(.2);assert.equal(life.snapshot().alert,0);
 const body={pos:g.player.pos,vel:new Vector3(),speed:7,wake(){}};
 g.vehicles={mine:{body}};run(.1);assert.equal(life.snapshot().alert,0);
 body.speed=12;run(.1);assert.ok(life.snapshot().alert>0);
 life.restore({alert:0,cameraOff:false});
 g.bus.emit('shot',{by:'player',pos:new Vector3(-294,1.15,-349),dir:new Vector3(1,0,0),suppressed:true});
 assert.equal(life.snapshot().cameraOff,true);
 life.restore({alert:0,cameraOff:true});run(.1);assert.equal(life.snapshot().alert,0)
});
