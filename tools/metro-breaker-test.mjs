import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,PerspectiveCamera,Vector3,Object3D} from 'three';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {addBreaker} from '../src/metro/breaker.js';
test('station utility box sits inside the wall allowance in rotated space and culls beyond 15 metres',async()=>{
 const scene=new Scene(),cam=new PerspectiveCamera(),model=new Object3D();
 const s={yaw:Math.PI/2,at:(x,z,h)=>new Vector3(z,h,-x)};
 const item=await addBreaker(scene,s,async()=>model);
 assert.equal(item.parent,scene);
 assert.ok(item.position.distanceTo(new Vector3(19.99,1.46,10.4))<.001);
 assert.ok(item.getWorldDirection(new Vector3()).distanceTo(new Vector3(-1,0,0))<.001);
 for(const [d,visible] of [[20,false],[9,true],[20,false]]){
  cam.position.copy(item.position);cam.position.z+=d;
  cam.updateMatrixWorld();item.update(cam);
  assert.equal(model.visible,visible);
 }
});
test('single indexed cabinet stays inside its mounted envelope',async()=>{
 const file=process.env.WW_BREAKER_TEST_FILE||'assets/street/metro-breaker.glb';
 const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(file);
 const root=doc.getRoot(),nodes=root.listNodes();
 assert.equal(nodes.length,1);
 const n=nodes[0],p=n.getMesh().listPrimitives()[0];
 assert.ok(p.getIndices().getCount()<=4000*3);
 assert.deepEqual(root.listTextures()[0].getSize(),[512,512]);
 const v=p.getAttribute('POSITION');
 for(let i=0;i<v.getCount();i++){
  const point=new Vector3().fromArray(v.getElement(i,[])).multiply(new Vector3().fromArray(n.getScale())).add(new Vector3().fromArray(n.getTranslation()));
  assert.ok(Math.abs(point.x)<=.401&&Math.abs(point.y)<.315&&point.z>=-.001&&point.z<.26);
 }
});
