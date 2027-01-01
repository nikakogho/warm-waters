// Bake Poly Haven glTF positions + normals into the hotel batch. See docs/changes/asset-lounge.md.
import fs from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {MeshoptSimplifier as M} from 'meshoptimizer';
import sharp from 'sharp';
await M.ready;
const dir='shots/asset-trials/lounge/';
let js='// Generated via tools/lobby-seats.mjs from Poly Haven CC0. See docs/changes/asset-lounge.md.\n';
for(const [type,id,counts] of [['chair','mid_century_lounge_chair',[420]],['sofa','sofa_02',[206,76]]]){
 const j=JSON.parse(fs.readFileSync(dir+id+'.gltf'));
 const tex=await sharp(dir+'textures/'+id+'_diff_1k.jpg').resize(256,256).removeAlpha().raw().toBuffer();
 const resources={[id+'.bin']:fs.readFileSync(dir+id+'.bin')};
 const doc=await new NodeIO().readJSON({json:{...j,images:[],textures:[],materials:j.materials.map(()=>({}))},resources});
 const v=[],f=[];
 for(const [i,m] of doc.getRoot().listMeshes().entries()){
  const p=m.listPrimitives()[0],attr=k=>p.getAttribute(k).getArray();
  const P=attr('POSITION'),N=attr('NORMAL'),U=attr('TEXCOORD_0');
  const [I,err]=M.simplify(new Uint32Array(p.getIndices().getArray()),P,3,counts[i]*3,.08,['Permissive']);
  console.log(type,I.length/3,err);
  const map=new Map();
  for(let k=0;k<I.length;k+=3){
   let rgb=[0,0,0];
   for(const n of I.subarray(k,k+3)){
    if(!map.has(n)){
     map.set(n,v.length/6);
     for(let d=0;d<3;d++)v.push(Math.round(1000*P[n*3+d]));
     for(let d=0;d<3;d++)v.push(Math.round(127*N[n*3+d]));
    }
    f.push(map.get(n));
    const a=(Math.floor(256*U[n*2])&255)+256*(Math.floor(256*U[n*2+1])&255);
    for(let d=0;d<3;d++)rgb[d]+=tex[3*a+d]/3;
   }
   f.push(rgb.reduce((a,b)=>a*256+Math.min(255,Math.round(b*1.15)),0));
  }
 }
 js+='export const '+type+'={v:['+v+'],f:['+f+']};\n';
}
fs.writeFileSync('src/city/lobby-seats.js',js);

