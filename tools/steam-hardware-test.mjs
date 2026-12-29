import {strict as assert} from 'node:assert';
import test from 'node:test';
import * as T from 'three';
import {steamHardware} from '../src/city/steam-hardware.js';

test('station and grate share one material, both motions retain clearance and cull at distance',()=>{
 const scene=new T.Scene(),base=new T.Vector3(-3.2,0,31),vent=new T.Vector3(-10,0,30);
 const valve=steamHardware({scene},base,vent,Math.PI/2);
 const hand=scene.getObjectByName('Bleed wheel'),dial=scene.getObjectByName('Pressure');
 assert.ok(dial.rotation.z<0);
 const initial=hand.rotation.z,meshes=[];
 scene.traverse(o=>{if(o.isMesh)meshes.push(o)});
 assert.equal(meshes.length,4);
 assert.equal(new Set(meshes.map(m=>m.material)).size,1);
 assert.ok(meshes.reduce((sum,m)=>sum+m.geometry.index.count/3,0)<3200);
 const v=new T.Vector3();
 for(const p of [1,.5,0]){
  valve.update(p);scene.updateMatrixWorld(true);
  assert.ok(hand.getWorldPosition(v).x>base.x+.14);
  for(const mesh of meshes){
   const anchor=mesh.name==='Steam grate'?vent:base,a=mesh.geometry.attributes.position;
   for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).sub(anchor);
    assert.ok(Math.hypot(v.x,v.z)<=.22,mesh.name)
   }
  }
 }
 assert.ok(dial.rotation.z>0);assert.notEqual(hand.rotation.z,initial);
 const camera=new T.PerspectiveCamera();
 camera.position.set(60,5,50);camera.updateMatrixWorld();
 scene.children.forEach(l=>l.update(camera));
 let count=0;
 scene.traverseVisible(o=>{if(o.isMesh)count++});
 assert.equal(count,0)
});
