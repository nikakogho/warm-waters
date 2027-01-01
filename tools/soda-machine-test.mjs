import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Group,Vector3} from 'three';
import sharp from 'sharp';
import {addSodaMachine} from '../src/metro/soda-machine.js';

test('metro soda machine is a credited, floor-aligned single primitive with three local maps',async()=>{
 const b=readFileSync(new URL('../assets/street/soda-machine.glb',import.meta.url));
 assert.equal(b.readUInt32LE(8),b.length);
 assert.ok(b.length<262144);
 const n=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(n+28);
 assert.match(g.asset.extras.author,/Milionna/);
 assert.match(g.asset.extras.license,/CC-BY-4.0/);
 assert.match(g.asset.extras.source,/e35773c8665c4675b262fbeb13542297/);
 assert.ok(g.asset.extras.changes);
 assert.equal(g.nodes[0].name,'SodaMachine');
 assert.equal(g.meshes[0].primitives.length,1);
 const prim=g.meshes[0].primitives[0],p=g.accessors[prim.attributes.POSITION];
 assert.equal(g.accessors[prim.indices].count,372*3);
 assert.equal(g.materials[prim.material].alphaMode,'OPAQUE');
 assert.equal(p.min[1],0);
 for(const [i,d] of [.92,1.85,.67].entries())assert.ok(Math.abs(p.max[i]-p.min[i]-d)<.005);
 assert.equal(g.images.length,3);
 for(const [i,img] of g.images.entries()){
  const v=g.bufferViews[img.bufferView];
  const m=await sharp(bin.subarray(v.byteOffset,v.byteOffset+v.byteLength)).metadata();
  assert.equal(m.format,'jpeg');
  assert.equal(m.width,i?256:768);
 }
});

test('station keeps its pivot while the cabinet loads, front looks west',async()=>{
 const parent=new Group(),mesh=new Group();
 const holder=addSodaMachine(parent,12.6,0,0,-Math.PI/2,async()=>mesh);
 assert.equal(holder.parent,parent);
 assert.deepEqual(holder.position.toArray(),[12.6,0,0]);
 assert.equal(holder.children.length,0);
 await Promise.resolve();
 assert.equal(mesh.parent,holder);
 assert.ok(mesh.getWorldDirection(new Vector3()).x<-.999);
});
