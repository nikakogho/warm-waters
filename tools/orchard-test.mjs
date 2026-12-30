import test from 'node:test';
import assert from 'node:assert/strict';
import {Batch} from '../src/world/batch.js';
import {L} from '../src/world/textures.js';
import {orchard} from '../src/city/orchard.js';

// One gate, no kerb: isolate the single plane tree planted inside the pillar.
function tree(start){
 const b=new Batch({chunk:0});
 orchard(b,{slim:true,start,gates:[{d:start,w:4.2}],at:()=>({y:0}),kerb:()=>0});
 return b
}

test('orchard crowns stay overhead and taper towards the outer leaves within the original budget',()=>{
 for(const start of [5,17,36]){
  const b=tree(start),foliage=b.b.get('cutout|0|0,0');
  assert.ok(b.tris()<=146);
  assert.ok(foliage.x[1]>3);
  const distance=(i,j)=>Math.hypot(...[0,1,2].map(k=>foliage.p[i*3+k]-foliage.p[j*3+k]));
  let low=0,high=0,area=0;
  for(let i=0;i<foliage.v;i+=4){
   assert.equal(foliage.f[i*4],L.plane);
   assert.ok(distance(i+2,i+3)<distance(i,i+1));
   area+=distance(i,i+3)*(distance(i+2,i+3)+distance(i,i+1))*.5;
   const rise=foliage.p[i*3+10]-foliage.p[i*3+1];
   if(rise<0)low++;
   if(rise>1)high++;
  }
  assert.ok(area<180,'bounded cutout area per tree');
  assert.ok(low>=12&&high>=12)
 }
});
