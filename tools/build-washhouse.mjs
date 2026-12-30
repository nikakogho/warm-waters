// node tools/build-washhouse.mjs [--pilot] • optional reproducible build. Source glTFs stay in memory.
// Industrial Wall Lamp by Kuutti Siitonen https://polyhaven.com/a/industrial_wall_lamp
// Planter Box 02 by James Ray Cock https://polyhaven.com/a/planter_box_02
// CC0 1.0 https://polyhaven.com/license https://creativecommons.org/publicdomain/zero/1.0/
import './lib/manual-only.mjs';
import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {Document,NodeIO,Logger} from '@gltf-transform/core';
import {dedup,weld,simplify,cloneDocument,mergeDocuments,prune,unpartition} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';

const out=new URL(process.argv.includes('--pilot')?'../shots/asset-pilot/street/':'../assets/street/',import.meta.url);
const authors={industrial_wall_lamp:'Kuutti Siitonen',planter_box_02:'James Ray Cock'};
const hashes=
{
 "industrial_wall_lamp": {
  "industrial_wall_lamp_1k.gltf": "5a2c0d8bdb52fe168727f4200818ac0c2adbded32f0b9dc09cfe224249f9e266",
  "textures/industrial_wall_lamp_emissive_1k.jpg": "cf80eeeb6fec87499fb8444f554eae62e471ad79f8906d6fd693d7fde53b012f",
  "textures/industrial_wall_lamp_nor_gl_1k.jpg": "427bafa2f14d9f81a5949507d5d6915bfb4b70a8e5e5076a3a18c7de49b3d78b",
  "textures/industrial_wall_lamp_diff_1k.jpg": "e0f824b7e639fceb7ca5b7b7f67a8168bc53db184b818770126167d16d424b2e",
  "textures/industrial_wall_lamp_arm_1k.jpg": "70adef2921bfcf985f951f9f85fca8dbfb63dc84535613c3872684fea65ab025",
  "textures/industrial_wall_lamp_glass_nor_gl_1k.jpg": "73ce4f34d90aee29db9a5e301934c0642bf89136353d7e400f63db1c2f99f345",
  "textures/industrial_wall_lamp_glass_diff_1k.jpg": "215457a5d41ae5d999e94f4ea0f424ff769940e71e1449ce712f35687e33af67",
  "textures/industrial_wall_lamp_glass_arm_1k.jpg": "a3ba7f76ff395ada04a804b94f4f2f506bc994336189916d2a414173e2360069",
  "industrial_wall_lamp.bin": "d0a6a08b5e2e83ff8d6eb61bb5daa74654b4ff8d9c634348c87f83dbda4837a2"
 },
 "planter_box_02": {
  "planter_box_02_1k.gltf": "9ae29e813136cb056c672edbc5833ff5af2042b3cd15abc652e9d3fc338dca71",
  "textures/planter_box_02_diff_1k.jpg": "0500b512d922e2dc311fb4d1bd23dd982732f1ed2d79264f608487e69ef193c1",
  "textures/planter_box_02_nor_gl_1k.jpg": "c55e6d9db96b71cf4c863735927a80c0a3e4fed1c48229b386e8e1d29af8da58",
  "textures/planter_box_02_arm_1k.jpg": "dcb9a181bd084811fdecb3412b5cb5167d9acedda53eb2eae50455e0b4b63b40",
  "planter_box_02.bin": "eedaf12238996e02f5aa8e44515ec8746cc1bac19cb3480a5914a7b4ea20dcda"
 }
};
async function source(id){
 const resources={};
 let json;
 for(const [file,hash] of Object.entries(hashes[id])){
  const dir=file.endsWith('.bin')?'gltf/'+(id==='industrial_wall_lamp'?'4k':'8k'):file.endsWith('.jpg')?'jpg/1k':'gltf/1k';
  const url='https://dl.polyhaven.org/file/ph-assets/Models/'+dir+'/'+id+'/'+file.split('/').pop();
  const res=await fetch(url,{signal:AbortSignal.timeout(60000),headers:{'User-Agent':'Warm Water model builder'}});
  if(!res.ok)throw Error(url+' '+res.status);
  const data=Buffer.from(await res.arrayBuffer());
  if(createHash('sha256').update(data).digest('hex')!==hash)throw Error('Changed source '+url);
  if(file.endsWith('.gltf'))json=JSON.parse(data);
  else resources[file]=data;
 }
 // Frosted, opaque glass avoids a second scene render for transmission.
 delete json.extensionsUsed;
 for(const m of json.materials){
  delete m.extensions;
  if(m.name.endsWith('_glass')){
   m.alphaMode='OPAQUE';
   m.emissiveFactor=[.3,.21,.11];
  }
 }
 return io.readJSON({json,resources});
}
const io=new NodeIO();
await MeshoptSimplifier.ready;
await mkdir(out,{recursive:true});
for(const [id,author] of Object.entries(authors)){
 const src=await source(id),doc=new Document(),scene=doc.createScene();
 doc.setLogger(new Logger(Logger.Verbosity.ERROR));
 await src.transform(weld());
 for(const tex of src.getRoot().listTextures()){
  const size=/glass|emissive|arm/.test(tex.getURI())?256:512;
  tex.setImage(await sharp(tex.getImage()).resize(size).jpeg({quality:86,chromaSubsampling:'4:4:4'}).toBuffer());
 }
 const count=d=>d.getRoot().listMeshes()[0].listPrimitives().reduce((n,p)=>n+p.getIndices().getCount()/3,0);
 const lods=[];
 for(const [name,target,error] of [['near',2500,.015],['mid',820,.04],['far',220,.12]]){
  const d=cloneDocument(src);
  d.setLogger(new Logger(Logger.Verbosity.ERROR));
  await d.transform(simplify({simplifier:MeshoptSimplifier,ratio:target/count(src),error}),prune());
  const node=d.getRoot().listNodes()[0].setName(name);
  lods.push(count(d));
  scene.addChild(mergeDocuments(doc,d).get(node));
 }
 for(const extra of doc.getRoot().listScenes().slice(1))extra.dispose();
 await doc.transform(dedup(),unpartition());
 doc.getRoot().getAsset().copyright=id+' by '+author+' · CC0 1.0 · https://polyhaven.com/a/'+id+' · simplified, resized textures, adjusted materials';
 const glb=await io.writeBinary(doc);
 if(lods.some(n=>n>=3000)||glb.length>2*1024*1024)throw Error('Over budget '+id);
 await writeFile(new URL(id+'.glb',out),glb);
 console.log(id,lods,glb.length,'bytes');
}
