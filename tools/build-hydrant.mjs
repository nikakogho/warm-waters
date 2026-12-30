// node tools/build-hydrant.mjs — optional rebuild of the tracked, packed prop.
// Gonçalo Felício, Fire Hydrant, https://polyhaven.com/a/fire_hydrant
// Poly Haven CC0 https://polyhaven.com/license. Keep the aged example only.
import './lib/manual-only.mjs';
import {createHash} from 'node:crypto';
import {mkdtempSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {load,place,geometry,save} from './vehicles/lib.mjs';

const out=fileURLToPath(new URL('../assets/street/hydrant.glb',import.meta.url));
const root='https://dl.polyhaven.org/file/ph-assets/Models/';
async function source(path,digest){
 const file=await fetch(root+path,{signal:AbortSignal.timeout(60000)});
 if(!file.ok)throw Error(path+' '+file.status);
 const bytes=Buffer.from(await file.arrayBuffer());
 if(createHash('sha256').update(bytes).digest('hex')!==digest)throw Error('Changed source '+path);
 return bytes
}
async function photo(map,size,digest){
 const src=await source('jpg/1k/fire_hydrant/fire_hydrant_aged_'+map+'_1k.jpg',digest);
 return {mime:'image/jpeg',data:await sharp(src).resize(size,size).jpeg({quality:88,chromaSubsampling:'4:4:4'}).toBuffer()}
}
const gltf=JSON.parse(await source('gltf/1k/fire_hydrant/fire_hydrant_1k.gltf','aaca81b2904e6e5f1fb10a854c7b9a921232624387d1f8757b5c6bdaedcd9eb0'));
const buffer=await source('gltf/8k/fire_hydrant/fire_hydrant.bin','a3c7ed023bc4aff190902764326e7f83ae1a108f6bac2a1b637c38a8e03eb516');
const pics={
 color:await photo('diff',512,'3198cabcaf5107e59109bd07dfe8e4c87b3f0533173d10fafdaf86f8024a291e'),
 normal:await photo('nor_gl',256,'6fadc78fd5d696bf594ff021aaf93a0c6aced761830f9aa6971c51b17c869c35'),
 orm:await photo('arm',256,'9c46b014735a4e8df5a80e4c030ddb321c9aeaa715ad4ea3eb60e6f0909c9d0a')
};
// Read geometry through the same path as the Linden tree. The three
// compressed maps are attached once below, shared across every LOD.
gltf.buffers[0].uri='data:application/octet-stream;base64,'+buffer.toString('base64');
delete gltf.images;delete gltf.textures;delete gltf.samplers;
gltf.materials=gltf.materials.map(({name})=>({name}));
const dir=mkdtempSync(join(tmpdir(),'ww-hydrant-')),path=join(dir,'source.gltf');
writeFileSync(path,JSON.stringify(gltf));
let model;
try{model=await load(path)}finally{unlinkSync(path);rmdirSync(dir)}
const parts=model.pieces.filter(p=>p.mat==='fire_hydrant_aged');
place(parts,v=>v,1,[-.3,0,0]);
const nodes=[];
for(const [name,target] of [['near',2500],['mid',1450],['far',880]]){
 const pieces=name==='near'?parts:parts.filter(p=>!p.node.includes('chain'));
 const mesh=await geometry(pieces,{target,error:.002});
 console.log(name,mesh.tris,'triangles');
 nodes.push({name,mesh})
}
const asset='Fire Hydrant by Gonçalo Felício · CC0 · https://polyhaven.com/a/fire_hydrant · aged model simplified and repacked';
console.log(await save(out,nodes,pics,{asset,metalness:1}),'bytes');
