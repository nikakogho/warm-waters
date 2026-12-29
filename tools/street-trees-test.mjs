import test from 'node:test';
import assert from 'node:assert/strict';
import {Batch} from '../src/world/batch.js';
import {L} from '../src/world/textures.js';
import {planeTree} from '../src/city/street-trees.js';

function grow(X,Z,h,collide=true){
 const B=new Batch({chunk:0}),cyl=[];
 planeTree(B,collide?{cyl:(...a)=>cyl.push(a)}:null,X,21,Z,h,7);
 const groups=[...B.b.entries()].map(([id,b])=>({
  id,positions:Array.from(b.p.subarray(0,b.v*3)),normals:Array.from(b.n.subarray(0,b.v*3)),
  uv:Array.from(b.u.subarray(0,b.v*2)),fx:Array.from(b.f.subarray(0,b.v*4))
 }));
 assert.equal(B.kind,'opaque');
 return {cyl,groups};
}

test('survey trees keep the original trunk cylinder, garden plots remain decorative',()=>{
 for(const h of [7,8.2,11.9,13]){
  const {cyl,groups}=grow(-1914,-2072,h);
  assert.deepEqual(cyl,[['wood',-1914,20.8,-2072,.22,h*.55,6]]);
  assert.deepEqual(grow(-1914,-2072,h,false),{cyl:[],groups});
 }
});
test('deterministic silhouettes, two existing material batches and bounded canopy overdraw',()=>{
 for(let i=0;i<64;i++){
  const x=-1376-i*12,z=-1609-i,h=7+(i%10)*.6;
  const tree=grow(x,z,h);
  assert.deepEqual(grow(x,z,h),tree);
  const [wood,leaves]=tree.groups;
  assert.equal(tree.groups.length,2);
  assert.match(wood.id,/^opaque\|0/);
  assert.match(leaves.id,/^cutout\|0/);
  assert.ok((wood.positions.length+leaves.positions.length)/6<=210);
  for(const b of tree.groups){
   assert.ok(b.positions.every(Number.isFinite)&&b.uv.every(Number.isFinite));
   for(let k=0;k<b.normals.length;k+=3)assert.ok(Math.hypot(...b.normals.slice(k,k+3))>124);
  }
  const p=leaves.positions;
  let area=0;
  for(let k=0;k<p.length;k+=12){
   const len=j=>Math.hypot(p[k]-p[k+j],p[k+1]-p[k+1+j],p[k+2]-p[k+2+j]);
   area+=len(3)*len(9);
   assert.equal(leaves.fx[k/3*4],L.plane);
   for(let j=k;j<k+12;j+=3)assert.ok(p[j+1]>=23.2,'foliage enters street clearance');
  }
  assert.ok(area<2.5*h*h,'leaf cards exceed area budget '+area/h/h);
 }
});
