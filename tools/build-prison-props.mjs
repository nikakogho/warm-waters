// node tools/build-prison-props.mjs - optional rebuild of the public-address horn.
// Megaphone 01 by Ethan Simon-Law, https://polyhaven.com/a/Megaphone_01
// Poly Haven CC0 1.0 https://polyhaven.com/license
import {CylinderGeometry} from 'three';
import './lib/manual-only.mjs';
import {createHash} from 'node:crypto';
import {mkdtempSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {load,place,geometry,save} from './vehicles/lib.mjs';

const out=fileURLToPath(new URL('../assets/street/yard_horn.glb',import.meta.url));
const root='https://dl.polyhaven.org/file/ph-assets/Models/';
async function source(path,digest){
 const file=await fetch(root+path,{signal:AbortSignal.timeout(60000)});
 if(!file.ok)throw Error(path+' '+file.status);
 const bytes=Buffer.from(await file.arrayBuffer());
 if(createHash('sha256').update(bytes).digest('hex')!==digest)throw Error('Changed source '+path);
 return bytes
}
const inputs={
 gltf:['gltf/1k/Megaphone_01/Megaphone_01_1k.gltf','f31d84ad6981bea00abc9aa3994b14dfc88322a85abb980848c82a1d1caf0eaf'],
 orm:['jpg/1k/Megaphone_01/Megaphone_01_arm_1k.jpg','470df57e1883315d552ed636fac6ee2b8e065945b73298b062c8fa1b21918d9b'],
 color:['jpg/1k/Megaphone_01/Megaphone_01_diff_1k.jpg','d38069955b665a2281cd0dd7e7384dc5f12768f6289654e8886d65bf19154c6c'],
 bin:['gltf/4k/Megaphone_01/Megaphone_01.bin','439e5dd9bff194a916f5f6c03b39ac5899a5411b914980239b2417b9d5e6a658'],
 normal:['jpg/1k/Megaphone_01/Megaphone_01_nor_gl_1k.jpg','1645f4507eb1409e4d29bb67aae818784c4d683765aef971fe366115f6b8e407'],
};
const gltf=JSON.parse(await source(...inputs.gltf)),buffer=await source(...inputs.bin);
const pics={};
// One material across both tube and bracket. A small steel paint swatch
// in the corner of each map supplies the unwrapped mounting hardware.
for(const [key,background] of Object.entries({color:'#4c5353',normal:'#8080ff',orm:'#ffd07a'})){
 const stamp={create:{width:10,height:10,channels:3,background}};
 const data=await sharp(await source(...inputs[key])).resize(256).composite([{input:stamp,top:0,left:0}])
  .jpeg({quality:87,chromaSubsampling:'4:4:4'}).toBuffer();
 pics[key]={mime:'image/jpeg',data}
}
gltf.buffers[0].uri='data:application/octet-stream;base64,'+buffer.toString('base64');
delete gltf.images;delete gltf.textures;delete gltf.samplers;
gltf.materials=gltf.materials.map(({name})=>({name}));
const dir=mkdtempSync(join(tmpdir(),'ww-hydrant-')),path=join(dir,'source.gltf');
writeFileSync(path,JSON.stringify(gltf));
let model;
try{model=await load(path)}finally{unlinkSync(path);rmdirSync(dir)}
// Retain just the bell and its driver, removing the coiled cord, battery
// handle and switches. The pinned mesh faces -X. Turn it out and down.
const parts=model.pieces.filter(p=>p.tris===2536||p.tris===377);
if(parts.length!==2)throw Error('Missing horn or driver');
const tilt=.22,c=Math.cos(tilt),s=Math.sin(tilt);
place(parts,([x,y,z])=>[z,y*c+x*s,y*s-x*c],2.1,[0,-.05,.36]);
function mount(r,depth,z){
 const g=new CylinderGeometry(r,r,depth,12).rotateX(Math.PI/2).translate(0,0,z);
 const {position,normal}=g.attributes,v=[];
 for(let i=0;i<position.count;i++)v.push({p:Array.from(position.array.subarray(i*3,i*3+3)),
  n:Array.from(normal.array.subarray(i*3,i*3+3)),t:[.016,.016]});
 parts.push({v,index:Array.from(g.index.array)})
}
mount(.151,.052,.021);
mount(.077,.19,.126);
const nodes=[];
for(const [name,target] of [['near',1340],['mid',530],['far',350]]){
 const mesh=await geometry(parts,{target,error:.001});
 if(mesh.tris>target*1.05)throw Error('Over budget '+name);
 console.log(name,mesh.tris);
 nodes.push({name,mesh})
}
const asset='Megaphone 01 by Ethan Simon-Law · CC0 1.0 · https://polyhaven.com/a/Megaphone_01 · converted to fixed PA horn, mount added, resized maps and simplified geometry';
console.log(await save(out,nodes,pics,{asset,metalness:1}),'bytes');
