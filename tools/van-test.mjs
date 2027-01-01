import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import * as T from 'three';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {statSync} from 'node:fs';

const file=process.env.WW_VAN_TEST_FILE||'assets/vehicles/van.glb';
const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(file);
const parts={},info={},mat=new T.MeshBasicMaterial({side:T.DoubleSide});
for(const n of doc.getRoot().listNodes()){
 const p=n.getMesh()?.listPrimitives()[0];if(!p)continue;
 Object.assign(info,n.getExtras());
 const pos=p.getAttribute('POSITION'),a=Array.from({length:pos.getCount()},(_,i)=>pos.getElement(i,[])).flat();
 const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(a,3));
 g.setIndex(Array.from(p.getIndices().getArray()));g.applyMatrix4(new T.Matrix4().fromArray(n.getWorldMatrix()));
 parts[n.getName()]=new T.Mesh(g,mat);
}
test('van cost, geometry and wheel hub',()=>{
 assert.ok(statSync(file).size<=10000000);
 assert.equal(info.style,'van');
 for(const k of ['body','wheel','distant','distantWheel','glass','cabin','helm']){
  const g=parts[k].geometry;
  assert.ok(g.attributes.position.count<65536);
  assert.ok(g.attributes.position.array.every(Number.isFinite));
 }
 assert.ok(parts.distant.geometry.index.count/3<=5300);
 assert.ok(parts.distantWheel.geometry.index.count/3<=300);
 const [x,r,z]=info.axle;
 const bounds=new T.Box3().setFromObject(parts.wheel);
 assert.ok(bounds.getCenter(new T.Vector3()).distanceTo(new T.Vector3(x,r,z))<.018);
 assert.ok(Math.abs(bounds.min.y)<.01);
 assert.ok(new T.Box3().setFromObject(parts.helm).getCenter(new T.Vector3()).distanceTo(new T.Vector3(...info.helm))<.01);
});
test('real driver looks through windshield, all detachable glazing lies across open portals',()=>{
 const solid=[parts.body,parts.cabin,parts.helm],eye=new T.Vector3(...info.eye);
 for(const [pane,origin,vector] of [
  [0,eye,[0,0,1]],[0,eye,[.31,0,1]],[0,eye,[-.55,.08,1]],[0,eye,[0,-.15,1]],
  [1,eye,[-1,0,.09]],[2,new T.Vector3(0,1.55,0),[0,0,-1]],[3,eye,[1,0,0]]
 ]){
  const r=new T.Raycaster(origin,new T.Vector3(...vector).normalize());
  const hits=r.intersectObjects(solid);
  assert.equal(hits.length,0,'solid obstructs '+vector+' at '+hits[0]?.point.toArray());
  const hit=r.intersectObject(parts.glass)[0];
  assert.ok(hit,'missing pane '+vector);
  assert.equal(info.panesEnd.findIndex(j=>j>hit.faceIndex*3),pane);
 }
});
test('both live gauges have a dashboard backing below the windscreen',()=>{
 for(const x of [.333,.523]){
  const ray=new T.Raycaster(new T.Vector3(x,1.294,1.408),new T.Vector3(0,0,1));
  const hit=ray.intersectObject(parts.cabin)[0];
  assert.ok(hit&&Math.abs(hit.distance-.013)<.002);
  assert.ok(ray.intersectObject(parts.glass)[0].distance>hit.distance+.025);
 }
});
