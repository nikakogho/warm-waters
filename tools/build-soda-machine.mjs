// Rebuild with the official Sketchfab GLB (1k textures). See docs/changes/gutemnasc.md.
import './lib/manual-only.mjs';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import sharp from 'sharp';

const src=readFileSync(process.argv[2]);
if(createHash('sha256').update(src).digest('hex')!=='617a33c3026b6aff8d6d6d1877ce007094d73432bf33bf102a84ed5862a879e9')
 throw Error('Expected original Milionna 1k GLB');
const n=src.readUInt32LE(12),g=JSON.parse(src.subarray(20,20+n)),bin=src.subarray(n+28);
// The source root's two X rotations cancel. Set a floor pivot and metres.
g.nodes=[{mesh:0,name:'SodaMachine'}];
g.asset.extras.changes='Warm Waters: floor pivot, metres, flattened nodes, compressed maps, opaque finish and slight in-game emissive lift.';
const pos=g.accessors[0],v=g.bufferViews[pos.bufferView];
const p=new Float32Array(bin.buffer,bin.byteOffset+v.byteOffset,pos.count*3);
const scale=1.85/(pos.max[1]-pos.min[1]);
for(let j=0;j<3;j++){
 const origin=j===1?pos.min[j]:(pos.min[j]+pos.max[j])/2;
 pos.min[j]=Infinity;
 pos.max[j]=-Infinity;
 for(let i=j;i<p.length;i+=3){
  p[i]=(p[i]-origin)*scale;
  pos.min[j]=Math.min(pos.min[j],p[i]);
  pos.max[j]=Math.max(pos.max[j],p[i]);
 }
}
// The paint is effectively opaque. Avoid sorting and double-pass transparency.
g.materials[0].alphaMode='OPAQUE';
const chunks=[bin.subarray(0,g.bufferViews[4].byteOffset)];
let size=chunks[0].length;
for(const [i,image] of g.images.entries()){
 const view=g.bufferViews[image.bufferView];
 const jpg=await sharp(bin.subarray(view.byteOffset,view.byteOffset+view.byteLength))
  .resize(i===0?768:256).removeAlpha().jpeg({quality:88,chromaSubsampling:'4:4:4'}).toBuffer();
 image.mimeType='image/jpeg';
 view.name=view.name.replace('.png','.jpg');
 view.byteOffset=size;
 view.byteLength=jpg.length;
 const pad=Buffer.alloc((-jpg.length)&3);
 chunks.push(jpg,pad);
 size+=jpg.length+pad.length;
}
g.buffers[0].byteLength=size;
const json=Buffer.from(JSON.stringify(g)),pad=Buffer.alloc((-json.length)&3,32);
const len=json.length+pad.length;
const words=(...a)=>Buffer.from(new Uint32Array(a).buffer);
const out=Buffer.concat([words(0x46546c67,2,28+len+size,len,0x4e4f534a),json,pad,words(size,0x004e4942),...chunks]);
writeFileSync(new URL('../assets/street/soda-machine.glb',import.meta.url),out);
console.log('Packed soda machine bytes',out.length);
