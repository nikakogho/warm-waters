import test from 'node:test';
import assert from 'node:assert/strict';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {statSync} from 'node:fs';
test('one compact station dressing draw clears rail and boarding lanes',async()=>{
 const file='assets/street/platform-fittings.glb';
 const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(file);
 const root=doc.getRoot(),nodes=root.listNodes();
 assert.match(root.getAsset().copyright,/Alex Murias.*CC BY 4.0/);
 assert.equal(nodes.length,1);
 assert.equal(root.listTextures().length,1);
 assert.deepEqual(root.listTextures()[0].getSize(),[768,512]);
 assert.ok(statSync(file).size<200000);
 const n=nodes[0],p=n.getMesh().listPrimitives()[0],v=p.getAttribute('POSITION');
 assert.ok(p.getIndices().getCount()<=4000*3);
 const groups=new Set();
 for(let i=0;i<v.getCount();i++){
  const [x,y,z]=v.getElement(i,[]).map((q,k)=>q*n.getScale()[k]+n.getTranslation()[k]);
  assert.ok(y>=0&&z>=6.10&&z<9);
  if(z<7){assert.ok(Math.abs(x-3)<.25&&y>1&&y<1.85);groups.add('cabinet')}
  else{
   assert.ok(y<1);
   const center=[-12,0,12,-10.32,13.68].find(k=>Math.abs(x-k)<(k%12?.3:1.21));
   assert.notEqual(center,undefined);groups.add(center);
  }
 }
 assert.equal(groups.size,6);
});

import * as T from 'three';
import {platformFittings} from '../src/metro/platform.js';
test('both halls release once, ignore late loads and acquire fresh fittings',async()=>{
 const queued=[],asset=platformFittings(()=>new Promise(resolve=>queued.push(resolve)));
 for(let i=0;i<2;i++)asset.halls.push(new T.Group().add(new T.Object3D()));
 function supply(){
  const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({map:new T.Texture()}));
  const disposed=[0,0,0];
  [mesh.geometry,mesh.material,mesh.material.map].forEach((obj,i)=>obj.addEventListener('dispose',()=>disposed[i]++));
  queued.shift()(mesh);
  return disposed;
 }
 const first=asset.acquire();
 assert.equal(asset.acquire(),first);
 asset.release();
 const second=asset.acquire(),stale=supply(),active=supply();
 assert.equal(await first,false);
 assert.equal(await second,true);
 assert.deepEqual(stale,[1,1,1]);
 assert.deepEqual(active,[0,0,0]);
 const meshes=asset.halls.map(h=>h.children[1].children[0]);
 assert.equal(meshes[0].geometry,meshes[1].geometry);
 assert.equal(meshes[0].material,meshes[1].material);
 asset.release();asset.release();
 assert.deepEqual(active,[1,1,1]);
 assert.ok(asset.halls.every(h=>h.children.length===1&&h.children[0].visible));
 const next=asset.acquire(),fresh=supply();
 assert.ok(await next);
 assert.notEqual(asset.halls[0].children[1].children[0].geometry,meshes[0].geometry);
 asset.release();
 assert.deepEqual(fresh,[1,1,1]);
});
