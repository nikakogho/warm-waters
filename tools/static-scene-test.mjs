import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Mesh,Object3D,Vector3,PerspectiveCamera,Matrix4,InstancedMesh} from 'three';
import {StaticMapLayer} from '../src/world/static-scene.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {L} from '../src/world/textures.js';
import {Lod} from '../src/world/lod.js';
import {DetailStream} from '../src/world/detail-stream.js';
import {buildMastSite} from '../src/city/mast-site.js';

test('map transforms are reused only while parent stays put',()=>{
 const scene=new Scene(),layer=new StaticMapLayer(scene),tile=new Mesh();
 let calls=0;
 tile.matrixAutoUpdate=false;
 tile.updateMatrixWorld=function(force){calls++;Object3D.prototype.updateMatrixWorld.call(this,force)};
 layer.add(tile);
 scene.updateMatrixWorld(true);scene.updateMatrixWorld();scene.updateMatrixWorld(true);
 assert.equal(calls,1);
 scene.position.set(1,2,3);scene.updateMatrixWorld();
 assert.equal(calls,2);
 assert.deepEqual(new Vector3().setFromMatrixPosition(tile.matrixWorld).toArray(),[1,2,3]);
 const scan=new InstancedMesh(undefined,undefined,1);
 scan.matrixAutoUpdate=false;
 layer.add(scan);scene.updateMatrixWorld();
 assert.ok(scan.matrixWorld.equals(scene.matrixWorld));
 scan.setMatrixAt(0,new Matrix4().makeTranslation(2,0,1));
 scan.count=1;scan.visible=true;scene.updateMatrixWorld();
 const model=new Matrix4();scan.getMatrixAt(0,model);
 assert.deepEqual(new Vector3().setFromMatrixPosition(model).toArray(),[2,0,1]);
 scene.position.setScalar(0);scene.updateMatrixWorld();
 assert.ok(tile.matrixWorld.equals(new Matrix4()))
});

test('visibility, shadow and eviction still follow the camera on both kinds of batch',()=>{
 const scene=new Scene(),camera=new PerspectiveCamera(75),layer=new StaticMapLayer(scene);
 const B=new Batch(),stream=new DetailStream(scene),mats={setQuality(){},shared:{uGrass:{}}};
 const lod=new Lod({camera,settings:{quality:'high'}},mats);
 const draw=()=>B.box(0,0,0,1,1,1,L.metal);
 B.with(-2,draw);B.with(1,draw);
 const [proxy]=B.build(layer,mats,{stream});lod.add([proxy]);
 const step=x=>{
  camera.position.x=x;camera.updateMatrixWorld();scene.updateMatrixWorld();lod.update();stream.update(camera,'high')
 };
 step(0);const detail=stream.cells[0].mesh;
 assert.ok(detail.visible&&detail.castShadow&&!proxy.visible);
 assert.equal(detail.parent,scene);
 step(400);assert.ok(proxy.visible);
 assert.equal(detail.parent,null);
 step(0);assert.ok(!proxy.visible&&stream.cells[0].mesh.visible)
});

test('live wheel rotation, upright cabins and player camera remain outside the static layer',()=>{
 const scene=new Scene(),camera=new PerspectiveCamera(75),layer=new StaticMapLayer(scene);
 scene.add(camera);layer.add(new Mesh());
 const m=buildMastSite({climbs:[],ziplines:[]},null,new Colliders(),{},scene,{});
 m.finish();scene.updateMatrixWorld();
 const wheel=m.group.children.find(o=>o.isGroup),cabin=wheel.children[0].children[1];
 const before=cabin.matrixWorld.clone();
 camera.position.copy(m.at(3,12));m.spin(.5);scene.updateMatrixWorld();
 assert.ok(!before.equals(cabin.matrixWorld));
 assert.ok(Math.abs(cabin.matrixWorld.elements[5]-1)<1e-6);
 assert.deepEqual(new Vector3().setFromMatrixPosition(camera.matrixWorld),camera.position)
});
