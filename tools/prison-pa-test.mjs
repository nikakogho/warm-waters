// Read the committed file after quantisation, including each node's decode transform.
import {readFileSync} from 'node:fs';
import {NodeIO,getBounds} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import assert from 'node:assert/strict';
import test from 'node:test';
import {buildPrisonPA} from '../src/city/prison-pa.js';

test('PA horns keep one material and meet the outer lintel at every distance',async()=>{
 const data=readFileSync(new URL('../assets/street/yard_horn.glb',import.meta.url));
 assert.ok(data.byteLength<112000);
 const root=(await new NodeIO().registerExtensions(ALL_EXTENSIONS).readBinary(data)).getRoot();
 assert.match(root.getAsset().copyright,/Ethan Simon-Law.*CC0.*polyhaven.com\/a\/Megaphone_01/);
 assert.equal(root.listMaterials().length,1);
 const nodes=root.listScenes()[0].listChildren();
 assert.deepEqual(nodes.map(n=>n.getName()),['near','mid','far']);
 for(const [i,n] of nodes.entries()){
  const prim=n.getMesh().listPrimitives();
  assert.equal(prim.length,1);
  assert.ok(prim[0].getIndices().getCount()/3<=[1350,540,355][i]);
  const {min,max}=getBounds(n);
  assert.ok(min[2]>-.01&&min[2]<0&&max[2]>.85&&max[2]<.9);
  assert.ok(min[0]<-.21&&max[0]>.21);
  assert.ok(min[1]+4.52>3.9&&max[1]+4.52<5)
 }
 const prisons=[{at:(x,z,y)=>({x,y,z}),yaw:1}],placed=[];
 buildPrisonPA({scan:{put:(...args)=>placed.push(args)}},{prisons});
 assert.deepEqual(placed,[['yard_horn',0,4.52,30.33,1,1,{range:74,shadow:false}]])
});
