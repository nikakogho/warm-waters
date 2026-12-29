import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Scene,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installLife} from '../src/city/life.js';

function setup(){
 const bus=new Bus(),pos=new Vector3(-302,0,-390),owned=new Map();
 const g={scene:new Scene(),bus,state:'playing',story:{roaming:true},world:{uptown:{survey:true},groundAt:()=>0},
  vehicles:{cars:[],raycast:()=>null},actors:{spawn:()=>({root:new Group(),setMove(){}})},
  player:{pos,mode:'walk',eye:()=>pos.clone().setY(1.6)},physics:{lineOfSight:()=>true},weapons:{fx:{},enemyFire(){}}};
 const life=installLife(g);
 const hijack={seizable:a=>a.speed<.2&&a.health>=a.max*.3&&!owned.has(a.id),seized:id=>owned.get(id)};
 g.city={life,hijack,seizures:{}};
 bus.emit('reset',{});
 function take(a){
  const car={id:'seized-'+a.id};
  owned.set(a.id,car);
  bus.emit('vehicle:seized',{id:car.id,from:a.id,pos:a.mesh.position.clone(),car})
 }
 return {g,life,take}
}
for(const i of [0,1])test('capture retires only the selected hull, including after load '+i,()=>{
 const {g,life,take}=setup(),a=life.traffic[i],other=life.traffic[1-i],initial=life.snapshot();
 const can=()=>life.capture.canTake(a);
 a.speed=0;
 assert.equal(can(),false);
 a.crew.hit(0,50,'test');assert.equal(can(),false);
 a.crew.hit(1,50,'test');assert.ok(can());
 g.city.chapters={running:true};assert.equal(can(),false);g.city.chapters=null;
 g.city.seizures.truckBusy=true;assert.equal(can(),i===0);g.city.seizures.truckBusy=false;
 if(i===1){
  life.transport.manifest.push({id:'guard'});assert.equal(can(),false);
  life.transport.cancel()
 }
 g.bus.emit('vehicle:seized',{from:a.id,car:{}});assert.ok(!a.captured);
 const at=a.mesh.position.clone();take(a);
 assert.equal(can(),false);assert.ok(a.captured&&!a.mesh.visible&&!a.wreck);
 assert.ok(!other.captured&&at.distanceTo(a.mesh.position)>500);
 const saved=JSON.parse(JSON.stringify(life.snapshot()));
 life.restore(initial);assert.ok(!a.captured&&!a.crew.empty);
 life.restore(saved);life.update(.01);
 assert.ok(a.captured&&a.driverOut&&!a.mesh.visible&&!a.wreck);
 assert.ok(!other.captured&&at.distanceTo(a.mesh.position)>500);
 if(i===0)assert.ok(!life.turretReady);
 else assert.ok(life.sent&&!life.transport.canReach(at));
 life.damageTraffic(a,999,'player');assert.equal(a.health,a.max);
});
