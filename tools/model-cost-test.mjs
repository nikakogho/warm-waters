import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {mipBytes,modelCost} from './model-cost.mjs';

test('full mip chain counts one row and odd dimensions',()=>{
 assert.equal(mipBytes(1,1),4);
 assert.equal(mipBytes(3,5),72);
 assert.equal(mipBytes(2048,2048)*3,67108860)
});
test('parked assets are self contained and report actual embedded images',async()=>{
 for(const file of ['executive','suv']){
  const m=await modelCost(fileURLToPath(new URL('../assets/vehicles/'+file+'.glb',import.meta.url)));
  assert.equal(m.bytes,m.jsonBytes+m.binBytes+28);
  assert.equal(m.mipRGBA8,6990504);
  assert.equal(m.images.length,2);
  assert.equal(m.meshes.length,5);
  assert.ok(m.imageBytes<m.binBytes)
 }
 await assert.rejects(()=>modelCost('incomplete.crdownload'),/finished/)
});
