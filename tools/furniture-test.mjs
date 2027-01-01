import test from 'node:test';
import assert from 'node:assert/strict';
import {Batch} from '../src/world/batch.js';
import {interior} from '../src/world/interior.js';
import {wardrobeModel} from '../src/world/wardrobe-model.js';

test('carved cupboards retain the old solid boundary and share the room draw',()=>{
 const stains=new Set();
 for(let seed=0;seed<4;seed++){
  const B=new Batch({chunk:0});
  B.with(1,()=>wardrobeModel(B,seed));
  assert.equal(B.b.size,1);assert.ok(B.tris()<=1000);
  const g=B.geometry(B.b.get('opaque|1|0,0')),{min,max}=g.boundingBox;
  assert.ok(min.x>=-.55&&max.x<=.55&&min.z>=-.25&&max.z<=.25);
  assert.ok(min.y===0&&Math.abs(max.y-1.9)<.00001);
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
  stains.add(g.attributes.color.array.slice(0,3).join())
 }
 assert.equal(stains.size,4)
});
test('street bedroom emits exactly two original cover boxes without new breakables or links',()=>{
 const G={decks:[],breakables:[],navLinks:[]},boxes=[],B=new Batch({chunk:0});
 const C={box(...a){boxes.push(a)},quad(){},poly(){}};
 interior(G,B,C,[[0,0],[7,0],[7,7],[0,7]],[],{y:5,top:8,col:0xeeeedd,wood:0x896124,
  put(K){K.bed(1,2,-.08);K.cupboard(3,1,.05)}});
 assert.deepEqual(boxes,[['wood',1,5,2,.95,.52,2,-.08],['wood',3,5,1,1.1,1.9,.5,.05]]);
 assert.deepEqual(G.breakables,[]);assert.deepEqual(G.navLinks,[]);
 assert.equal(B.lod,0)
});
