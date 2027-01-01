// Model by Rico Cilliers and Yann Kervran, Poly Haven CC0.
// node tools/metro-breaker.mjs --fetch --install
import './lib/manual-only.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {NodeIO} from '@gltf-transform/core';
import {MeshoptSimplifier as M} from 'meshoptimizer';
import sharp from 'sharp';
import {Vector3,Matrix4} from 'three';
import {save} from './vehicles/lib.mjs';

const dir='shots/asset-trials/metro/',id='power_box_01';
const pins={
 'power_box_01.bin':'B46EFDF668EC2D4E04FF51604B5F1486CAF20DF632F442AAB62601718058DB05',
 'power_box_01.gltf':'EDB54E68FB1229E9F59906459D782C2DDC576F6BD1141CF09AD864F48D7CB93B',
 'textures/power_box_01_diff_1k.jpg':'845C425EBC0DED263A7D49909E2C26710DD6160DA11C0CA44AEBD723F4F6F168'
};
fs.mkdirSync(dir+'textures',{recursive:true});
const request=async url=>{
 const r=await fetch(url,{headers:{'User-Agent':'WarmWater/1.0 (metro props)'}});
 if(!r.ok)throw Error('Unable to fetch Poly Haven file '+r.status);
 return r;
};
let manifest;
for(const [name,hash] of Object.entries(pins)){
 if(!fs.existsSync(dir+name)&&process.argv.includes('--fetch')){
  manifest??=(await (await request('https://api.polyhaven.com/files/'+id)).json()).gltf['1k'].gltf;
  const asset=name.endsWith('.gltf')?manifest:manifest.include[name];
  fs.writeFileSync(dir+name,Buffer.from(await (await request(asset.url)).arrayBuffer()));
 }
 assert.equal(createHash('sha256').update(fs.readFileSync(dir+name)).digest('hex').toUpperCase(),hash);
}
const j=JSON.parse(fs.readFileSync(dir+id+'.gltf'));
const resources={[id+'.bin']:fs.readFileSync(dir+id+'.bin')};
const doc=await new NodeIO().readJSON({json:{...j,images:[],textures:[],materials:j.materials.map(()=>({}))},resources});
await M.ready;
const mesh={position:[],normal:[],uv:[],index:[]};
for(const [i,m] of doc.getRoot().listMeshes().entries()){
 const p=m.listPrimitives()[0],attr=k=>p.getAttribute(k).getArray();
 const P=attr('POSITION'),N=attr('NORMAL'),U=attr('TEXCOORD_0');
 // Open the door flatter against the mounting wall to leave room to pass.
 const t=new Matrix4();if(!i)t.makeRotationY(-2.773).setPosition(...j.nodes[0].translation);
 const [indices]=M.simplifyWithAttributes(Uint32Array.from(p.getIndices().getArray()),P,3,U,2,[.35,.35],null,(i?853:135)*3,.014,['ErrorAbsolute','Prune']);
 const ids=new Map();
 for(const k of indices){
  if(!ids.has(k)){
   ids.set(k,mesh.position.length/3);
   mesh.position.push(...new Vector3().fromArray(P,k*3).applyMatrix4(t).toArray());
   mesh.normal.push(...new Vector3().fromArray(N,k*3).transformDirection(t).toArray());
   mesh.uv.push(U[k*2],U[k*2+1]);
  }
  mesh.index.push(ids.get(k));
 }
}
const coords=[0,1,2].map(k=>mesh.position.filter((_,i)=>i%3===k));
const min=coords.map(q=>Math.min(...q)),max=coords.map(q=>Math.max(...q));
const pivot=min.map((x,k)=>k===2?x:.5*(x+max[k])),scale=.8/(max[0]-min[0]);
mesh.position=mesh.position.map((x,i)=>(x-pivot[i%3])*scale);
console.log('triangles',mesh.index.length/3,'dimensions',min.map((x,i)=>(max[i]-x)*scale));
const color={mime:'image/jpeg',data:await sharp(dir+'textures/'+id+'_diff_1k.jpg').resize(512).jpeg({quality:90,chromaSubsampling:'4:4:4'}).toBuffer()};
const dst=process.argv.includes('--install')?'assets/street/metro-breaker.glb':dir+'breaker.glb';
const asset='Power Box 01 by Rico Cilliers and Yann Kervran (Poly Haven CC0), https://polyhaven.com/a/power_box_01. Adapted door, scale, geometry and materials.';
console.log(dst,await save(dst,[{name:'breaker',mesh}],{color},{asset}));
