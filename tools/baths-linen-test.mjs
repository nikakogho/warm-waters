import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('No. 5 north linen counter stays behind player clearance, with headroom under the awning',async()=>{
 globalThis.location={search:'?mission=baths&city=1&survey=1'};
 const {buildGeo}=await import('../src/world/geo.js');
 const {linenHatch}=await import('../src/world/baths-linen.js');
 const {L}=await import('../src/world/textures.js');
 const {Batch}=await import('../src/world/batch.js');
 const {face}=await import('../src/world/arch.js');
 const geo=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
 const G=buildGeo(geo),B=new Batch(),a=[33.7,-46.4],b=[6.3,-47.5],f=face(a,b);
 const before=G.H.slice(),scans=[];
 G.scan={put:(...args)=>scans.push(args)};
 linenHatch(G,B,a,b);
 assert.deepEqual(G.H,before);
 const [lamp,box,...plants]=scans;
 assert.equal(lamp[0],'industrial_wall_lamp');
 assert.equal(box[0],'planter_box_02');
 const depth=([,x,,z])=>(x-a[0])*f.nx+(z-a[1])*f.nz;
 assert.ok(Math.abs(depth(lamp))<.005&&lamp[4]===f.ry);
 assert.ok(Math.abs(depth(box)-.034)<1e-4&&box[4]===f.ry);
 const [cx,cz]=f.at(f.len*3.5/8,.5);
 assert.ok(Math.abs(box[2]-G.heightAt(cx,cz)-.405)<.001);
 assert.equal(plants.length,3);
 for(const plant of plants)assert.ok(Math.hypot(plant[1]-box[1],plant[3]-box[3])<.4&&plant[2]<box[2]+.4);
 const apron=new Set();
 let tris=0;
 for(const chunk of B.b.values()){
  tris+=chunk.v/2;
  for(let i=0;i<chunk.v*3;i+=3){
   const [x,y,z]=chunk.p.subarray(i,i+3);
   if(chunk.f[i/3*4]===L.pavers){
    assert.ok(Math.abs(y-G.heightAt(x,z)-.009)<1e-5);
    assert.ok(Math.abs(chunk.u[i/3*2]-x/3)<1e-5);
    assert.ok(Math.abs(chunk.u[i/3*2+1]-z/3)<1e-5);
    if(i%12===0)apron.add([x,z].join());
    continue
   }
   const d=(x-a[0])*f.nx+(z-a[1])*f.nz,h=y-G.heightAt(x,z);
   assert.ok(d>-.222&&d<.96);
   if(h<1.93)assert.ok(d<.28,[x,y,z,d,h].join(','));
   assert.ok(Math.hypot(x-19,z+48.5)>1.14||h>1.93)
  }
 }
 assert.ok(apron.has('19,-49')&&apron.has('20,-51')&&apron.has('18,-48'));
 assert.ok(!apron.has('17,-50'));
 assert.ok(tris>0&&tris<=840,tris+' hatch triangles');
 console.log({tris})
});

test('washhouse scans stay seated through all three levels of detail without a glass transmission pass',async()=>{
 const {NodeIO,getBounds}=await import('@gltf-transform/core');
 for(const [id,axis,materials] of [['industrial_wall_lamp',2,2],['planter_box_02',1,1]]){
  const bytes=readFileSync(new URL('../assets/street/'+id+'.glb',import.meta.url));
  assert.ok(bytes.length<360000);
  const root=(await new NodeIO().readBinary(bytes)).getRoot();
  assert.ok(root.getAsset().copyright.includes('CC0 1.0 · https://polyhaven.com/a/'+id));
  assert.equal(root.listMaterials().length,materials);
  assert.ok(root.listMaterials().every(m=>m.getAlphaMode()==='OPAQUE'));
  assert.ok(!root.listExtensionsUsed().length);
  const levels=root.listScenes()[0].listChildren();
  assert.deepEqual(levels.map(n=>n.getName()),['near','mid','far']);
  for(const [i,node] of levels.entries()){
   const primitives=node.getMesh().listPrimitives(),{min,max}=getBounds(node);
   assert.equal(primitives.length,materials);
   assert.ok(primitives.reduce((t,p)=>t+p.getIndices().getCount()/3,0)<=[2600,900,380][i]);
   assert.ok(Math.abs(min[axis])<.001);
   if(axis===1)assert.ok(min[2]*.93+.034>-.206&&max[2]*.93+.034<.269);
  }
 }
});
