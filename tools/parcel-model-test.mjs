import assert from 'node:assert/strict';
import test from 'node:test';
import {Box3,Mesh,MeshStandardMaterial,Raycaster,Scene,Vector3} from 'three';
import {fleetGeometry} from '../src/vehicles/fleet.js';
import {parcelModel} from '../src/city/parcel-model.js';

test('parcel stays on the actual convoy tailgate and transfers without duplicate meshes',()=>{
 const scene=new Scene(),mesh=new Mesh(fleetGeometry('shuttle','near'),new MeshStandardMaterial({vertexColors:true}));
 scene.add(mesh);
 const kit=parcelModel({scene},{mesh});
 kit.hide();
 const from=new Vector3(0,1.426,-5),axis=new Vector3(0,0,1);
 const ray=new Raycaster(from,axis);
 const panel=ray.intersectObject(mesh)[0].point;
 kit.show('truck');
 const bag=mesh.children[0],geo=bag.geometry;
 assert.equal(bag.material,mesh.material);
 const bounds=new Box3().setFromObject(bag);
 assert.ok(Math.abs(bounds.max.z-panel.z)<.01,'clips tailgate or hovers');
 assert.ok(bounds.max.y<1.7&&bounds.min.y>1.15,'keep crew curtain free');
 assert.ok(ray.intersectObject(bag)[0].distance<from.distanceTo(panel));
 const steel=new Raycaster(new Vector3(.269,1.24,-5),axis);
 assert.ok(steel.intersectObject(bag).length,'mounted shelf and strut');
 assert.equal(geo.drawRange.count,geo.index.count);
 assert.ok(geo.index.count/3<800);
 for(const attr of Object.values(geo.attributes))assert.ok(attr.array.every(Number.isFinite));
 for(const a of [0,Math.PI/2,Math.PI,-.58]){
  mesh.position.set(-440,13,72);mesh.rotation.set(.04,a,0);
  const rear=kit.rear();
  assert.ok(rear.distanceTo(bag.getWorldPosition(new Vector3()))<1e-6);
  rear.set(0,0,0);assert.ok(kit.rear().length()>1)
 }
 const pos=new Vector3(7,3,-6);
 kit.show('hand',pos);
 assert.ok(bag.position.equals(pos)&&bag.parent===scene);
 assert.ok(geo.drawRange.count<geo.index.count);
 bag.updateMatrixWorld();
 steel.ray.origin.set(pos.x+.269,pos.y-.186,pos.z-1);
 assert.equal(steel.intersectObject(bag).length,0,'carrier stays off the hand model');
 kit.show('ground',pos);
 kit.show('ground',pos);
 assert.ok(Math.abs(new Box3().setFromObject(bag).min.y-pos.y)<.0001);
 assert.equal(pos.y,3);
 kit.hide();kit.hide();
 assert.equal(scene.children.length,1);
 assert.equal(mesh.children.length,0);
 kit.show('truck');
 assert.equal(mesh.children[0],bag);
 assert.equal(geo.drawRange.count,geo.index.count)
});
