import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Mesh,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installSeizures} from '../src/city/seizures.js';

// The timed, moving truck and patrol are covered by parcel-sweep.mjs.
// Keep storage, player interactions and economic outcomes isolated here.
function fixture(){
 const pts=Array.from({length:120},(_,z)=>Object.assign(new Vector3(0,0,z),{v:10}));
 const truck={road:{step:1,pts,length:120},speed:10,s:0,mesh:new Mesh(),stop:0};
 const transport={truck,manifest:[]},posts={approaches:[{post:'parliament',x:-11,z:48,dx:0,dz:1}]};
 const city={life:{transport},posts},bus=new Bus(),scene=new Scene(),awards=[];
 const player={pos:new Vector3(),mode:'walk',grounded:true,addInteractable:o=>player.action=o};
 const g={bus,city,scene,world:{uptown:{survey:true},groundAt:()=>0},player,state:'playing',ai:{enemies:[]},ui:{toast(){}}};
 const system=installSeizures(g);
 bus.onError=e=>{throw e};
 bus.on('city:parcelRescued',e=>awards.push(e));
 bus.emit('reset');
 const seize=(witnessed=true)=>bus.emit('city:parcelSeized',{post:'parliament',district:'rustaveli',witnessed});
 const save=()=>JSON.parse(JSON.stringify(system.snapshot()));
 const load=(phase,site=null)=>system.restore({serial:1,item:{id:1,known:true,phase,district:'rustaveli',post:'parliament',site}});
 return {system,player,city,truck,scene,awards,seize,save,load}
}
test('distant seizures do not leak, one witnessed kit can be recovered only once',()=>{
 const {system,player,awards,city,scene,seize,save}=fixture();
 seize(false);assert.equal(system.marker,null);
 seize();seize();assert.equal(save().serial,1);assert.equal(scene.children.length,1);
 const original=save();system.restore(original);assert.deepEqual(save(),original);
 city.pin={...system.marker};assert.equal(player.action.hold,1.25);
 player.mode='drive';player.action.onUse();assert.equal(awards.length,0);
 player.mode='walk';player.action.onUse();player.action.onUse();
 assert.equal(awards.length,1);assert.equal(awards[0].district,'rustaveli');
 assert.equal(city.pin,null);assert.equal(scene.children.length,0);
 system.restore(save());assert.equal(system.marker,null);
 seize();assert.equal(system.marker.parcel,2)
});
test('moving kit follows tailgate, respects occupied troop seats and cannot be taken at speed',()=>{
 const {system,city,truck,player,awards,save,load}=fixture();
 load('truck');city.pin={...system.marker};const z=city.pin.z;
 const seats=city.life.transport.manifest=[{id:'fort-fuel-1'}];
 truck.mesh.position.z+=6;system.update(.1);assert.equal(city.pin.z,z+6);
 player.action.onUse();assert.equal(awards.length,0);
 system.restore(save());assert.equal(truck.mesh.children.length,1);
 truck.speed=0;city.pin={transport:11};player.action.onUse();
 assert.equal(awards.length,1);assert.equal(truck.mesh.children.length,0);
 assert.equal(city.pin.transport,11);assert.equal(city.life.transport.manifest,seats)
});
test('destroyed truck loses attached kit permanently, never the case left on the ground',()=>{
 const {system,truck,save,load,awards,player}=fixture();
 load('truck');truck.wreck=true;system.update(.1);
 assert.equal(save().item,null);assert.equal(system.marker,null);
 load('truck');assert.equal(save().item,null);assert.equal(awards.length,0);
 for(const phase of ['post','loose','yard']){
  load(phase,{x:1,y:2,z:3});const before=save();
  system.restore(before);system.update(.1);assert.deepEqual(save(),before);
  assert.deepEqual(player.action.pos.toArray(),[1,2,3]);
  player.action.onUse();assert.equal(save().item,null)
 }
 assert.equal(awards.length,3)
});
test('a compact visit archives the full-scale case without spawning a second one',()=>{
 const {seize,save,system}=fixture();seize();const before=save();
 const compact=installSeizures({world:{uptown:{survey:false}}});
 compact.restore(before);assert.equal(compact.marker,undefined);
 system.restore(compact.snapshot());assert.deepEqual(save(),before)
});

test('truck takeover waits for carried batteries but the guard post remains recoverable',()=>{
 const {system,truck,player,load,save,awards}=fixture();
 const compact=installSeizures({world:{uptown:{survey:false}}});
 load('truck');assert.equal(system.truckBusy,true);
 compact.restore(save());assert.equal(compact.truckBusy,true);
 truck.speed=0;player.action.onUse();assert.equal(system.truckBusy,false);
 truck.captured=true;load('truck');assert.equal(system.marker,null);
 load('post',{x:1,y:2,z:3});system.update(.2);
 assert.equal(system.truckBusy,false);player.action.onUse();assert.equal(awards.length,2)
});
