import * as T from 'three';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {buildCordon,gates} from '../src/city/cordon.js';

globalThis.document={createElement(){return {getContext(){return {fillRect(){},fillText(){}}}}}};
const C=new Colliders(),scene=new T.Scene(),physics=new Physics();
buildCordon(new Batch(),C,()=>10,scene);
physics.build(C.build());
test('permit boards face both road approaches and the gates stop a driver across both lanes',()=>{
 assert.equal(scene.children.length,6);
 gates.forEach(({x,z,width,axis},i)=>{
  const direction=axis==='x'?new T.Vector3(1,0,0):new T.Vector3(0,0,-1);
  const normal=scene.children[i].getWorldDirection(new T.Vector3());
  assert.ok(normal.dot(direction)<-.99);
  for(let k=-width/2;k<=width/2;k+=.15){
   const from=new T.Vector3(x,10.6,z).addScaledVector(direction,-9);
   if(axis==='x')from.z+=k;else from.x+=k;
   const hit=physics.raycast(from,direction,10);
   assert.ok(hit&&hit.distance>7&&hit.distance<=9,'Blocked or missing lane at '+from.toArray());
  }
  const through=axis==='x'?new T.Vector3(0,0,1):new T.Vector3(1,0,0);
  const turn=new T.Vector3(x,11,z).addScaledVector(direction,-11).addScaledVector(through,-9);
  assert.equal(physics.raycast(turn,through,18),null)
 })
})
