import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createDriver} from '../src/vehicles/driver.js';
import {createHealth} from '../src/player/health.js';
import {createHands} from '../src/player/hands.js';

test('finishing a bandage leaves weapon visibility with the driver until exit',t=>{
 const doc=globalThis.document;
 globalThis.document={body:{append(){}},createElement:()=>({style:{},querySelector:()=>({}),querySelectorAll:()=>[{},{}]})};
 t.after(()=>{if(doc===undefined)delete globalThis.document;else globalThis.document=doc});
 const vec=()=>new THREE.Vector3();
 const P={mode:'walk',pos:vec(),vel:vec(),yaw:0,pitch:0,maxHealth:100,get handsBusy(){return this.healing>0}};
 let key='';
 const W={current:{id:'pistol'},holstered:false,hidden:false,setHidden(b){this.hidden=b}};
 const ctx={THREE,player:P,camera:new THREE.PerspectiveCamera(),time:0,
  input:{pressed:n=>n===key,down:n=>n===key},bus:{emit(){}},weapons:W};
 const health=createHealth(ctx,P,{}),hands=createHands(ctx,P);
 P._={move:{motor:{down:()=>null},teleport:p=>P.pos.copy(p)},hands,interact:{},combat:{},gadgets:{},traps:{}};
 const driver=createDriver(ctx,{cars:[]});
 const car={id:'taxi',body:{U:{y:1},speed:0,fwd:0,steer:0,pos:vec(),R:vec(),B:vec(),vel:vec(),wake(){},in:{},world(){}},
  view:{root:new THREE.Group(),mount:new THREE.Group()}};
 const tick=(n,action='')=>{
  key=action;
  for(let i=0;i<n;i++){P._.move.update(.05);health.update(.05)}
  key=''
 };
 const start=(holstered=false,bandage=true)=>{
  health.reset();hands.reset();P.health=30;W.holstered=holstered;P.setHands();
  if(bandage){key='heal';health.update(.05);key='';assert.ok(P.healing>0)}
  assert.ok(driver.enter(car));assert.ok(W.hidden&&P.handsBusy)
 };
 const exit=()=>{assert.ok(driver.leave({force:true}));assert.equal(P.mode,'walk');P.setHands()};
 for(const holstered of [false,true]){
  for(const bandage of [false,true]){
   start(holstered,bandage);tick(40);
   assert.equal(P.healing,0);
   assert.ok(!driver.gunOut&&P.handsBusy&&W.hidden);
   exit();assert.equal(W.hidden,false);assert.equal(W.holstered,holstered)
  }
 }
 // Deliberate drive-by aim remains available, then relinquishes the right hand.
 start();tick(40,'aim');assert.ok(driver.gunOut&&!W.hidden&&P.oneHand);
 tick(40);assert.ok(!driver.gunOut&&W.hidden);exit();
 // Getting out early should leave the gun down until the bandage finishes.
 start();tick(8);exit();assert.ok(P.healing>0&&W.hidden);
 for(let i=0;i<40;i++)health.update(.05);
 assert.equal(W.hidden,false);
 // Moving from the wheel to a weapon station hides the personal sidearm.
 car.mount={};start();assert.ok(driver.swap(true));tick(40,'aim');
 assert.ok(driver.post&&!driver.gunOut&&W.hidden);
 assert.ok(driver.swap(false));tick(2);assert.ok(W.hidden);exit()
});
