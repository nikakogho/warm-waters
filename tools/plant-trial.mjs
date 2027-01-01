// Offline trial output only. From the repo root: node tools/plant-trial.mjs [--fetch].
// Sources and decisions in docs/changes/asset-plants.md. No game reads this folder.
import {Document,NodeIO} from '@gltf-transform/core';
import {MeshoptSimplifier} from 'meshoptimizer';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const base='shots/asset-trials/plants/',io=new NodeIO();
const stages=['near','mid','far'];
async function source(id){
 const path=base+id+'/';
 if(process.argv.includes('--fetch')){
  const get=async url=>{
   const r=await fetch(url,{headers:{'User-Agent':'WarmWater/1.0 (foliage evaluation)'}});
   if(!r.ok)throw Error(r.status+' '+url);
   return Buffer.from(await r.arrayBuffer())
  };
  const meta=JSON.parse(await get('https://api.polyhaven.com/files/'+id));
  const g=meta.gltf['1k'].gltf;
  mkdirSync(path+'textures',{recursive:true});
  for(const [name,f] of [[id+'.gltf',g],['alpha.png',meta.Alpha['1k'].png],...Object.entries(g.include)]){
   if(![id+'.gltf','textures/'+id+'_diff_1k.jpg','alpha.png',...(id==='fern_02'?['fern_02.bin']:[])].includes(name))continue;
   const bytes=await get(f.url);
   assert.equal(createHash('md5').update(bytes).digest('hex'),f.md5);
   writeFileSync(path+name,bytes)
  }
 }
 return {path,alpha:path+'alpha.png',color:readFileSync(path+'textures/'+id+'_diff_1k.jpg')}
}
async function build(id,levels,source,side){
 const d=new Document(),b=d.createBuffer(),scene=d.createScene('Alternatives');
 d.getRoot().setDefaultScene(scene);
 // Fern's 16-bit grayscale mask must be reduced to eight bits before
 // combining with the JPEG, otherwise the RGB channels are read as black.
 const alpha=await sharp(source.alpha).greyscale().raw().toBuffer();
 const {data:rgba,info:raw}=await sharp(source.color).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 assert.equal(alpha.length*4,rgba.length);
 for(let i=0;i<alpha.length;i++)rgba[4*i+3]=alpha[i];
 const png=await sharp(rgba,{raw}).resize(side,side).png({palette:true,colours:256}).toBuffer();
 const pixels=await sharp(png).ensureAlpha().raw().toBuffer();
 assert.ok(pixels.some((v,i)=>i%4===1&&pixels[i+2]>127&&v>45),'empty or black foliage');
 const map=d.createTexture().setImage(png).setMimeType('image/png');
 const wood=d.createMaterial('wood').setBaseColorTexture(map).setMetallicFactor(0);
 const leaves=d.createMaterial('leaves').setBaseColorTexture(map).setAlphaMode('MASK').setAlphaCutoff(.45).setDoubleSided(true).setMetallicFactor(0);
 const counts=[];
 for(const [i,{node,ratio}] of levels.entries()){
  const mesh=d.createMesh(stages[i]);
  scene.addChild(d.createNode(stages[i]).setTranslation(node.getTranslation()).setMesh(mesh));
  const count=[];
  for(const [j,p] of node.getMesh().listPrimitives().entries()){
   const part=d.createPrimitive().setMaterial(j||id==='fern'?leaves:wood);
   const I=p.getIndices().getArray(),P=p.getAttribute('POSITION').getArray();
   const idx=ratio[j]===1?I.slice():MeshoptSimplifier.simplify(I,P,3,3*Math.floor(I.length*ratio[j]/3),.025,['Prune'])[0];
   const [remap,n]=MeshoptSimplifier.compactMesh(idx);
   part.setIndices(d.createAccessor().setType('SCALAR').setBuffer(b).setArray(new Uint16Array(idx)));
   for(const key of p.listSemantics()){
    const a=p.getAttribute(key),w=a.getElementSize(),v=a.getArray(),r=new Float32Array(n*w);
    for(let k=0;k<remap.length;k++)if(remap[k]<n)r.set(v.subarray(k*w,(k+1)*w),remap[k]*w);
    part.setAttribute(key,d.createAccessor().setType(a.getType()).setBuffer(b).setArray(r))
   }
   count.push(idx.length/3);mesh.addPrimitive(part)
  }
  counts.push(count)
 }
 if(id==='fern')wood.dispose();
 const out=await io.writeBinary(d);
 writeFileSync(base+id+'.glb',out);
 console.log({id,counts,side,texture:png.length,bytes:out.length});
}
await MeshoptSimplifier.ready;
const bush=await source('searsia_lucida'),fern=await source('fern_02');
const levels=await Promise.all(['','.lod1','.lod2'].map(async (s,i)=>({
 node:(await io.read('assets/props/searsia_lucida'+s+'.glb')).getRoot().listNodes()[0],
 ratio:[[.25,.8],[.35,.85],[.45,1]][i]
})));
assert.equal(Buffer.compare(levels[0].node.getMesh().listPrimitives()[0].getMaterial().getBaseColorTexture().getImage(),bush.color),0);
await build('searsia',levels,bush,1024);
const j=JSON.parse(readFileSync(fern.path+'fern_02.gltf'));
j.images=j.textures=[];j.materials=[{}];
const doc=await io.readJSON({json:j,resources:{'fern_02.bin':readFileSync(fern.path+'fern_02.bin')}});
const node=doc.getRoot().listNodes().find(q=>q.getName()==='fern_02_a');
node.setTranslation([0,0,0]); // remove the reference sheet spacing
await build('fern',[1,.38,.12].map(v=>({node,ratio:[v]})),fern,512);
