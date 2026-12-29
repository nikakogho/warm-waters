import {strict as assert} from 'node:assert';
import test from 'node:test';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {includeMaterialSlot,includeMaterialPath} from '../src/core/runtime-materials.js';
import {loadMatlib} from '../src/core/matlib.js';
import {SLOT} from '../src/world/surface.js';
import {breakables} from '../src/world/breakables.js';
import {bindScans} from '../src/actors/cloth.js';
import * as THREE from 'three';

const channels={
 plaster_rough:['normal'],
 fabric_denim:['albedo','normal','orm'],
 leather:['albedo','normal','orm']
};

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
  for(const [key,path] of Object.entries(images))if(typeof path==='string'&&path.startsWith('materials/'))
   assert.equal(includeMaterialPath(path),includeMaterialSlot(slot)&&(!channels[slot]||channels[slot].includes(key)),path)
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

test('cloth and pottery request only the retained images, including shared chapter textures',async t=>{
 const materials={},maps=['albedo','normal','orm','height'],seen=[];
 for(const slot in channels){
  assert.ok(!Object.values(SLOT).some(([id])=>id===slot),'full world scan requires every image');
  materials[slot]=Object.fromEntries(maps.map(k=>[k,'materials/'+slot+'/'+k+'.jpg']))
 }
 t.mock.method(globalThis,'fetch',async()=>Response.json({materials}));
 const images={get(path){seen.push(path);return {}}};
 const library=await loadMatlib({capabilities:{getMaxAnisotropy:()=>8}},undefined,images);
 const wants=Object.entries(channels).flatMap(([slot,keys])=>keys.map(k=>materials[slot][k]));
 assert.deepEqual(seen.sort(),wants.sort());
 const old=globalThis.document;
 t.after(()=>{if(old===undefined)delete globalThis.document;else globalThis.document=old});
 globalThis.document={createElement:()=>({getContext:()=>({
  drawImage(){},getImageData:()=>({data:new Uint8Array(64).fill(128)}),
  beginPath(){},moveTo(){},lineTo(){},stroke(){},fill(){}
 })})};
 const mats={get(slot){
  if(!library.has(slot))return null;
  return new Proxy(library.get(slot),{get(o,k){
   if(maps.includes(k))assert.ok(o[k],slot+' needs '+k);
   return o[k]
  }})
 }};
 bindScans(mats,4);
 const scene=new THREE.Scene();
 breakables({THREE,scene,mats,bus:{on(){}}},{},{},[]).finish(scene,{});
 const jar=scene.getObjectByName('brk:jar').material;
 assert.equal(jar.normalMap,library.get('plaster_rough').normal);
 assert.equal(jar.map,null)
});
