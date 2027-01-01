import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {BufferGeometry,Float32BufferAttribute,Mesh,MeshBasicMaterial,DoubleSide,Raycaster,Vector3} from 'three';
import {geometry,load} from './vehicles/lib.mjs';

const file='assets/vehicles/crossover.glb';
const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(file);
const nodes=Object.fromEntries(doc.getRoot().listNodes().map(n=>[n.getName(),n]));
const extras=nodes.body.getExtras();
const primitive=id=>nodes[id].getMesh().listPrimitives()[0];
const count=id=>primitive(id).getIndices().getCount();
test('crossover is packed for independent glass, steering, tyre and distant swaps',()=>{
 assert.ok(statSync(file).size<1_000_000);
 assert.equal(extras.style,'crossover');
 for(const k of ['helm','wheel','cabin','glass','body','distant','distantWheel']){
  assert.ok(primitive(k).getAttribute('POSITION').getCount()<65536);
  assert.ok(count(k)>0)
 }
 assert.ok((count('distant')+4*count('distantWheel'))/3<7000);
 assert.equal(extras.panesEnd.length,4);
 let start=0;
 for(const end of extras.panesEnd){assert.ok(end>start&&end%3===0);start=end}
 assert.equal(start,count('glass'))
});
test('quantized driver eye clears the moving rim and slope of the roof',async()=>{
 const {pieces}=await load(file);
 const objects=await Promise.all(['body','cabin','helm','glass','wheel'].map(async name=>{
  const data=await geometry(pieces.filter(p=>p.node===name));
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(data.position,3));g.setIndex(data.index);
  if(name==='wheel'){
   g.computeBoundingBox();
   assert.ok(Math.abs(g.boundingBox.min.y)<.01);
   assert.ok(Math.abs(g.boundingBox.max.y-2*extras.axle[1])<.01)
  }
  const m=new Mesh(g,new MeshBasicMaterial({side:DoubleSide}));m.name=name;return m
 }));
 for(const dx of [-.48,0,.245])for(const dy of [-.149,0,.21]){
  const ray=new Raycaster(new Vector3(...extras.eye),new Vector3(dx,dy,1).normalize());
  assert.equal(ray.intersectObjects(objects)[0]?.object.name,'glass')
 }
});
