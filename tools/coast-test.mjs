import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Body} from '../src/vehicles/body.js';
import {CAR,ENGINE,STEP} from '../src/vehicles/tune.js';
import {variants} from '../src/vehicles/transport.js';
import {fresh,run,ignition,hum} from '../src/vehicles/engine.js';
// an endless plane, falling towards -z (forward) by `grade`
function slope(grade){const n=new THREE.Vector3(0,1,-grade).normalize(),pl=new THREE.Plane(n,0);
 return {surfaces:['stone'],surf:[0],bvh:{raycastFirst(ray,_,near,far){const p=ray.intersectPlane(pl,new THREE.Vector3());if(!p)return null;const distance=p.distanceTo(ray.origin);return distance<=far?{point:p,distance,face:{normal:n.clone()},faceIndex:0}:null},shapecast(){}}}}
function car(grade,kind){const b=new Body(slope(grade),variants[kind]),k={body:b,running:true,engine:1};fresh(k);k.running=true;b.place(new THREE.Vector3(0,CAR.ride+.02,0),0);b.q.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(0,1,-grade).normalize());if(b.kit?.bike)b.ridden=true;
 const go=(t,input={})=>{Object.assign(b.in,{throttle:0,steer:0,hand:false},input);for(let i=0;i<t/STEP;i++){run(k,STEP);b.step()}return b.fwd};go(1);return{k,b,go}}

for(const kind of [undefined,'sedan','truck','bike'])test((kind||'scout')+': off, it rolls down a hill, never pulls, still brakes',()=>{
 const {k,b,go}=car(.09,kind);assert.ok(Math.abs(b.fwd)<.3,'parked on the slope');
 assert.ok(ignition(k,false));assert.equal(k.running,false);go(2);assert.ok(Math.abs(b.fwd)<.3,'the brakes hold it');
 const a=go(3,{throttle:1}),c=go(5);assert.ok(a>1.7,'let go, it starts to roll '+a);assert.ok(c>a+1,'and gathers speed by itself '+c);
 assert.ok(Math.abs(go(4,{throttle:-1}))<.4,'the brakes work');
 const f=car(0,kind);ignition(f.k,false);assert.ok(Math.abs(f.go(4,{throttle:1}))<.2,'on the flat nothing pulls');assert.ok(Math.abs(f.go(3,{throttle:-1}))<.3)
});
test('off it rolls further than with the engine braking, and starts again after the starter',()=>{
 const roll=off=>{const x=car(0,'sedan');x.go(4,{throttle:1});if(off)ignition(x.k,false);return x.go(4)};assert.ok(roll(true)>roll(false)+1);
 const {k,go}=car(0,'sedan');ignition(k,false);assert.equal(ignition(k,false),false);assert.ok(ignition(k,true)&&k.running);
 go(ENGINE.crank*.6,{throttle:1});assert.equal(k.body.power,0);go(2,{throttle:1});assert.equal(k.body.power,1);assert.ok(k.body.fwd>3);
 ignition(k,false);k.engine=0;assert.equal(ignition(k,true),false,'a dead engine stays dead');assert.equal(k.running,false)
});
test('how far it is heard',()=>{
 const at=(running,v,t=0)=>hum({running,body:{speed:v,in:{throttle:t}}});
 assert.equal(at(true,0),10);assert.equal(at(true,30,1),38);assert.equal(at(false,0),0);assert.ok(at(false,8)<6&&at(false,8)>3);assert.equal(at(false,60),9)
});

test('a stall or destroyed motor only leaves tyre noise, wrecks are silent',()=>{
 const k={running:true,body:{speed:5,in:{throttle:1}}};
 assert.equal(hum(k),27);
 k.cut=.5;assert.equal(hum(k),3.75);
 k.cut=0;k.engine=0;assert.equal(hum(k),3.75);
 k.wreck=true;assert.equal(hum(k),0)
});
