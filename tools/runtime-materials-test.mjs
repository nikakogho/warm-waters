import {strict as assert} from 'node:assert';
import test from 'node:test';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {includeMaterialSlot,includeMaterialPath} from '../src/core/runtime-materials.js';

test('packager and renderer keep the same material sets on Windows and POSIX',()=>{
 for(const name of ['metal_painted','plaster_rough','future','wood_planks','burlap','fabric_wool'])assert.ok(includeMaterialSlot(name));
 for(const path of ['materials','materials/metal_painted','materials/brick_wall_two','other/brick_wall','baked/nav-foo.bin'])assert.ok(includeMaterialPath(path));
 assert.equal(includeMaterialPath('materials/brick_wall'),false);
 assert.equal(includeMaterialPath('materials\\brick_wall\\albedo.jpg'),false);
});

const manifest=resolve(import.meta.dirname,'../assets/manifest.json');
test('no retained manifest entry depends on an omitted scan and no game source requests it',{skip:!existsSync(manifest)},()=>{
 const {materials,...rest}=JSON.parse(readFileSync(manifest,'utf8'));
 for(const [slot,images] of Object.entries(materials)){
  for(const path of Object.values(images))if(typeof path==='string'&&path.startsWith('materials/'))
   assert.equal(includeMaterialPath(path),includeMaterialSlot(slot),path)
 }
 const src=resolve(import.meta.dirname,'../src');
 const files=readdirSync(src,{recursive:true}).filter(f=>/\.(?:js|json|mjs|glsl)$/.test(f)&&!f.endsWith('runtime-materials.js'));
 const omitted=Object.keys(materials).filter(k=>!includeMaterialSlot(k));
 for(const file of files){
  const code=readFileSync(resolve(src,file),'utf8');
  for(const name of omitted)assert.ok(!code.includes(name),file+' uses '+name+' so restore it in core/runtime-materials.js')
 }
 for(const name of omitted)assert.ok(!JSON.stringify(rest).includes('materials/'+name+'/'),name)
});
