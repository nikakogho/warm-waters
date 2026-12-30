import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {sections} from './people/rifle-ao.mjs';

test('Rifleman contact shading uses the existing color stream and preserves both original LODs',()=>{
 const raw=readFileSync('assets/people/rifleman.bin');
 const {meta,levels}=sections(raw);
 assert.ok(meta.color);
 // The skinning weights, UVs, rest positions, normals and triangle lists
 // come from the same mesh that was checked for pose and weapon placement.
 const original=['42938e9f7ac6e6bf9b60ec5df98b890e612aabcdee40e4cab128878bf0dfc66a',
  'ef2d985ced47b19b1f3220398d60dba9992fc09ad0d6b831e6b4c0a178e89f38'];
 assert.equal(levels.length,original.length);
 assert.ok(raw.length-583056<=60_000);
 levels.forEach(({geometry,index,n,color},i)=>{
  assert.equal(createHash('sha256').update(geometry).update(index).digest('hex'),original[i]);
  assert.equal(color.length,n*4);
  let lit=0,occluded=0;
  for(let j=0;j<n;j++){
   const p=j*4;
   assert.ok(color[p]>=110&&color[p]<=color[p+1]&&color[p+1]<=color[p+2]);
   assert.equal(color[p+3],255);
   lit+=color[p]>230;occluded+=color[p]<175
  }
  assert.ok(lit>.1*n&&occluded>.1*n)
 })
});
