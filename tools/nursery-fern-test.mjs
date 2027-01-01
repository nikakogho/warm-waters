import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {Vector3,Scene,Matrix4,BufferGeometry,Float32BufferAttribute,Box3} from 'three';
import {installNurseryFern} from '../src/city/nursery-fern.js';

test('Vera garden accent stays behind the amber landing and streams once',async()=>{
 const binary=readFileSync(new URL('../assets/nature/nursery-fern.glb',import.meta.url));
 assert.ok(binary.length<100000);
 const doc=await new NodeIO().readBinary(binary);
 const parts=doc.getRoot().listMeshes().map(m=>{
  const p=m.listPrimitives()[0],geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(p.getAttribute('POSITION').getArray(),3));
  geometry.setIndex(Array.from(p.getIndices().getArray()));
  return {geometry,material:{map:{}}}
 });
 let loads=0;
 const site={id:'vera',yaw:0,at:(x,z,y=0)=>new Vector3(x,y,z)},pos=site.at(-16,98);
 const scene=new Scene(),g={world:{uptown:{prisons:[site]}},player:{pos},scene,renderer:{capabilities:{getMaxAnisotropy:()=>8}}};
 const api=installNurseryFern(g,async()=>{loads++;return parts});
 api.update(.5);assert.equal(loads,0);
 pos.z=60;api.update(.5);await api.ready;
 for(const [z,tri] of [[34,784],[38,297],[43,94],[54,0],[34,784]]){
  pos.z=z;api.update(.5);
  const {mesh}=api;
  assert.equal(mesh.visible,!!tri);
  if(!tri)continue;
  assert.equal(mesh.geometry.index.count/3,tri);
  for(let i=0;i<mesh.count;i++){
   const matrix=new Matrix4();mesh.getMatrixAt(i,matrix);
   const bounds=new Box3(),a=mesh.geometry.attributes.position;
   for(let k=0;k<a.count;k++)bounds.expandByPoint(new Vector3().fromBufferAttribute(a,k).applyMatrix4(matrix));
   assert.ok(bounds.max.x< -17.05||bounds.min.x> -14.95);
   assert.ok(bounds.max.z<31.2&&bounds.min.z>30.22);
   assert.ok(bounds.max.y<.43&&bounds.min.y<.02)
  }
 }
 assert.equal(loads,1);assert.equal(scene.children.length,1)
});
