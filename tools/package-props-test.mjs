import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync,rmdirSync,rmSync,writeFileSync} from 'node:fs';
import {propFilter} from './lib/package-props.mjs';

test('release keeps scan aliases, every used LOD, new assets and unrecognized names',()=>{
 const use=propFilter(join(import.meta.dirname,'../src'));
 for(const file of ['props','props/cement_bag.json','props/cement_bag.lod2.glb','props/unknown.glb','props/shrub_01.lod3.glb','props/shrub_01.extra.json','other/shrub_01.glb','props/sub/shrub_01.glb'])assert.ok(use(file),file)
});
test('a new explicit use brings the full scan back into the next package',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ww-props-test-'));
 try{
  const files=['props/shrub_01.glb','props/shrub_01.lod1.glb','props\\shrub_01.lod2.glb','props/shrub_01.json'];
  const keep=propFilter(dir);
  assert.ok(files.every(n=>!keep(n)));
  assert.ok(!keep('vehicles/btr.glb')&&!keep('nature\\linden.glb'));
  assert.ok(keep('vehicles/lada.glb')&&keep('doors/tbilisi-doors.glb'));
  writeFileSync(join(dir,'plants.js'),"scan.put('shrub_01',1,2,3);load('assets/vehicles/btr.glb')");
  assert.ok(files.every(propFilter(dir)));assert.ok(propFilter(dir)('vehicles/btr.glb'))
 }finally{rmSync(join(dir,'plants.js'),{force:true});rmdirSync(dir)}
});
