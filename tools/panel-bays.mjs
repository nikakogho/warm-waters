// node tools/panel-bays.mjs path/to/russian_panel_house_asset.glb [--install]
// Extract three variations of a single enclosed double bay from the signed-in
// Sketchfab download. See docs/changes/bonku.md for source, author and licence.
import './lib/manual-only.mjs';
import {load} from './vehicles/lib.mjs';
import sharp from 'sharp';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const path=process.argv[2];
assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),'46b8fc40ce424478aa7aeda80944b2a805df71fcc0b6fae1c0b49ee2c9d4121d');
const {pieces,images}=await load(path);
const bays=[];
for(const id of [24,25,26]){
 const parts=pieces.filter(p=>p.node.startsWith('Plane0'+id+'_'));
 const main=parts.find(p=>p.size[0]>1200);
 const {data,info}=await sharp(images[main.mat].color.data).resize(512,512).removeAlpha().raw().toBuffer({resolveWithObject:true});
 const v=[],index=[];
 for(const part of parts){
  const offset=v.length,colors=part.v.map(()=>[0,0,0,0]);
  for(let i=0;i<part.index.length;i+=3){
   const ids=part.index.slice(i,i+3);
   index.push(...ids.map(k=>k+offset));
   const uv=ids.map(k=>part.v[k].t),avg=uv[0].map((_,j)=>(uv[0][j]+uv[1][j]+uv[2][j])/3);
   for(const k of ids){
    const c=colors[k],t=part.v[k].t;
    // Stay well inside each UV island; the pixels directly on a seam can
    // belong to a completely different piece of siding.
    for(const a of [.14,.5,.78]){
     const [x,y]=t.map((u,j)=>Math.floor((a*u+(1-a)*avg[j])*info.width));
     const at=(y*info.width+x)*3;
     for(let j=0;j<3;j++)c[j]+=Math.pow(data[at+j]/255,2.2);
     c[3]++
    }
   }
  }
  for(const [i,q] of part.v.entries()){
   const [x,y,z]=q.p,c=colors[i];
   const rgb=c.slice(0,3).map(t=>Math.round(Math.min(210,7+250*t/c[3])));
   // Local x/y in thousandths of the module extent, projection in mm.
   v.push([Math.round(1000*(main.mid[2]-z)/main.size[2]),Math.round(1000*(y-main.lo[1])/main.size[1]),Math.round(x-main.lo[0]),...rgb])
  }
 }
 assert.ok(v.flat().every(Number.isFinite));
 console.log(id,v.length,index.length/3);bays.push({v,index})
}
const dir=process.argv.includes('--install')?'src/city/':'shots/asset-trials/panel-bays/';
mkdirSync(dir,{recursive:true});
writeFileSync(dir+'panel-geometry.js','// Russian panel house (asset), Yury Misiyuk, CC BY 4.0. Extracted bays with baked colours. See docs/changes/bonku.md.\nexport const bays=[\n'+bays.map(b=>JSON.stringify(b)).join(',\n')+'\n];\n')
