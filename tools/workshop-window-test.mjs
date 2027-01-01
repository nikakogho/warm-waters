import test from 'node:test';
import assert from 'node:assert/strict';
import {NodeIO} from '@gltf-transform/core';
import {EXTTextureWebP} from '@gltf-transform/extensions';
import {Scene,Mesh,BoxGeometry,Vector3,Matrix4} from 'three';
import {installWorkshopWindows} from '../src/city/workshop-window.js';

test('single opaque CC0 relief under 27 KB with no external texture requests',async()=>{
 const data=await new NodeIO().registerExtensions([EXTTextureWebP]).read('assets/architecture/workshop-window.glb');
 const root=data.getRoot(),scene=root.listScenes()[0];
 assert.equal(scene.getExtras().license,'CC0-1.0');assert.equal(scene.getExtras().author,'James Ray Cock');
 assert.equal(root.listTextures().length,1);assert.equal(root.listMaterials()[0].getAlphaMode(),'OPAQUE');
 assert.equal(root.listTextures()[0].getImage().length,19724);
 const mesh=root.listMeshes()[0];assert.equal(mesh.listPrimitives().length,1);
 const p=mesh.listPrimitives()[0];assert.equal(p.getIndices().getCount(),192);
 assert.ok(p.getAttribute('POSITION').getArray().every(Number.isFinite));
 assert.equal(root.listTextures()[0].getURI(),'')
});
test('loads once near an annex, culls and reuses one mesh in rotated sites',async()=>{
 const at=(x,z,y)=>new Vector3(z,y,-x);
 const site={at,yaw:Math.PI/2,station:true},scene=new Scene(),pos=new Vector3(0,0,500);
 const g={scene,player:{pos},world:{uptown:{survey:true,bases:[site],prisons:[site]}}};
 let loads=0;
 const w=installWorkshopWindows(g,async()=>{loads++;return new Mesh(new BoxGeometry())});
 w.update(1);assert.equal(loads,0);
 pos.copy(at(-38,-24,1.7));w.update(.3);await Promise.resolve();w.update(.3);
 const m=scene.children[0],matrix=new Matrix4();
 assert.equal(m.count,3);assert.ok(m.visible);
 m.getMatrixAt(0,matrix);
 assert.ok(new Vector3().setFromMatrixPosition(matrix).distanceTo(at(-42.992,-22,1.1))<.001);
 assert.ok(new Vector3(0,0,1).transformDirection(matrix).z<-.99);
 const rev=m.instanceMatrix.version;w.update(.5);assert.equal(m.instanceMatrix.version,rev);
 pos.z=500;w.update(.5);assert.equal(m.visible,false);
 pos.z=42;w.update(.5);assert.equal(m.visible,true);assert.equal(loads,1);assert.equal(scene.children.length,1)
});
