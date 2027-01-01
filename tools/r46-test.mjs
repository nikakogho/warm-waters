import test from 'node:test';
import assert from 'node:assert/strict';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadR46} from '../src/metro/r46.js';

async function load(){
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
 const doc=await io.read('assets/street/r46.glb'),root=doc.getRoot();
 assert.match(root.getAsset().copyright,/Alex Murias.*CC BY 4.0/);
 assert.equal(root.listTextures().length,1);
 assert.deepEqual(root.listTextures()[0].getSize(),[2048,2048]);
 // Retain production quantized geometry and node transforms, skip browser JPEG decode only.
 for(const texture of root.listTextures())texture.dispose();
 const {scene}=await new GLTFLoader().parseAsync((await io.writeBinary(doc)).buffer,'');
 const map=new T.Texture();
 scene.traverse(o=>{if(o.isMesh)o.material.map=map});
 return scene;
}
for(const sliding of [false,true])test('R46 shell, window openings, moving leaves and resource lifetime, sliding='+sliding,async()=>{
 const kit=await loadR46(sliding,load),parts=Object.values(kit).filter(o=>o.isMesh);
 assert.equal(parts.length,sliding?21:5);
 const tris=parts.reduce((s,o)=>s+o.geometry.index.count/3,0);
 assert.ok(tris>25000&&tris<36000);
 const bounds=kit.body.geometry.boundingBox;
 assert.ok(bounds.min.x< -8.7&&bounds.max.x>8.7&&bounds.min.z>=-1.42&&bounds.max.z<=1.42);
 for(const p of parts){
  assert.ok(p.geometry.attributes.position.array.every(Number.isFinite));
  assert.ok(p.geometry.attributes.normal.array.every(Number.isFinite));
  assert.deepEqual(p.scale.toArray(),[1,1,1]);
 }
 for(let i=0;i<4;i++){
  const x=i*4-6,ray=new T.Raycaster(new T.Vector3(x+.25,1.55,2),new T.Vector3(0,0,-1),0,1);
  assert.ok(ray.intersectObjects(parts).length);
  if(sliding){
   for(const name of ['left','right','glassLeft','glassRight']){
    const leaf=kit[name+i],b=leaf.geometry.boundingBox;
    assert.ok(b.min.x>x-.6&&b.max.x<x+.6&&b.min.z>1.17&&b.max.z<1.32,name+i+JSON.stringify(b));
    leaf.position.x=/left/i.test(name)?-.565:.565;leaf.updateMatrixWorld();
   }
   assert.equal(ray.intersectObjects(parts).length,0);
  }
 }
 let disposed=0;
 for(const item of [kit.body.material.map,...parts.flatMap(p=>[p.material,p.geometry])])item.addEventListener('dispose',()=>disposed++);
 kit.dispose();kit.dispose();assert.equal(disposed,2*parts.length+1);
});


