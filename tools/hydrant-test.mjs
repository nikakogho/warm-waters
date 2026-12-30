import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {propFilter} from './lib/package-props.mjs';
const root=new URL('../',import.meta.url);
const asset='street/hydrant.glb';

test('the packaged hydrant shares one material and keeps its height on every level',async()=>{
 const file=new URL('assets/'+asset,root);
 assert.ok(propFilter(fileURLToPath(new URL('src',root)))(asset));
 assert.ok(statSync(file).size<250000);
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
 const scene=(await io.readBinary(readFileSync(file))).getRoot();
 assert.match(scene.getAsset().copyright,/Felício.*CC0.*polyhaven.com\/a\/fire_hydrant/);
 assert.equal(scene.listMaterials().length,1);
 const mat=scene.listMaterials()[0];
 assert.deepEqual(mat.getBaseColorTexture().getSize(),[512,512]);
 for(const tex of [mat.getNormalTexture(),mat.getMetallicRoughnessTexture()])assert.deepEqual(tex.getSize(),[256,256]);
 const levels=Object.fromEntries(scene.listNodes().map(n=>[n.getName(),n]));
 for(const [name,budget] of Object.entries({near:2600,mid:1500,far:900})){
  const node=levels[name],matrix=node.getWorldMatrix(),prims=node.getMesh().listPrimitives();
  assert.equal(prims.length,1);
  const p=prims[0],pos=p.getAttribute('POSITION');
  assert.equal(p.getMaterial(),mat);
  assert.ok(p.getIndices().getCount()/3<=budget);
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<pos.getCount();i++){
   const [x,y,z]=pos.getElement(i,[]);
   const h=x*matrix[1]+y*matrix[5]+z*matrix[9]+matrix[13];
   lo=Math.min(lo,h);hi=Math.max(hi,h)
  }
  assert.ok(Math.abs(lo)<.002&&Math.abs(hi-.8)<.003,name+' hydrant height')
 }
});

test('outlets stay on open verges clear of trees, kiosks, hedges and foot traffic',async()=>{
 globalThis.location={search:'?city=1'};
 const {layout}=await import('../src/city/survey.js');
 const {makeSurvey,roadHeight}=await import('../src/city/ribbon.js');
 const {dressStreet,openGround}=await import('../src/city/street-dressing.js');
 const {Batch,Colliders}=await import('../src/world/batch.js');
 const geo=makeSurvey(JSON.parse(readFileSync(new URL('src/world/tbilisi-route.json',root))));
 const u={...geo,...layout(geo.roads),ground:roadHeight},put=[];
 dressStreet({scan:{put:(...args)=>put.push(args)}},new Batch(),new Colliders(),u);
 const hydrants=put.filter(a=>a[0]==='hydrant'),clear=openGround(u);
 assert.equal(hydrants.length,4);
 const {trees,hedges,kiosks,benches}=u.gardens;
 for(const [,x,y,z,yaw,scale,options] of hydrants){
  assert.ok(clear(x,z,.6)&&u.local(x,z)>15);
  assert.ok(u.distance(x+3*Math.sin(yaw),z+3*Math.cos(yaw))<u.distance(x,z)-2);
  assert.ok(Math.abs(y-roadHeight(x,z))<.03);
  assert.equal(scale,1);assert.equal(options.range,48);
  assert.ok([...trees,...hedges,...kiosks,...benches].every(q=>Math.hypot(q.x-x,q.z-z)>2.4))
 }
});
