// Run tools/extract-platform.py first. See docs/changes/metro-fittings.md.
import './lib/manual-only.mjs';
import fs from 'node:fs';
import sharp from 'sharp';
import {save} from './vehicles/lib.mjs';
const dir='shots/asset-trials/metro/',source=JSON.parse(fs.readFileSync(dir+'r46.json'));
const atlas=[
 ['Banco_baseColor.jpg',0,0,512],['Papelera_baseColor.jpg',512,0,256],
 ['Extintor_baseColor.jpg',512,256,128],['CajaExtintor_baseColor.png',640,256,128]
];
const color={mime:'image/jpeg',data:await sharp({create:{width:768,height:512,channels:3,background:'#463329'}})
 .composite(atlas.map(([name,left,top])=>({input:dir+name,left,top})))
 .jpeg({quality:93,chromaSubsampling:'4:4:4'}).toBuffer()};
const mesh={position:[],normal:[],uv:[],index:[]},ids=new Map();
function prop(parts,x,y,z,scale){
 const verts=parts.flatMap(([,v])=>v);
 const mid=[0,1,2].map(k=>{
  const a=verts.map(q=>q[k]);
  return k===2?Math.min(...a):(Math.max(...a)+Math.min(...a))/2;
 });
 for(const [key,v] of parts){
  const [,tx,ty,size]=atlas[key.startsWith('Banco')?0:key.startsWith('Papelera')?1:key.startsWith('Extintor')?2:3];
  for(const q of v){
   const [a,b,c,i,j,k,u,t]=q;
   const p=[x+scale*(a-mid[0]),y+scale*(c-mid[2]),z-scale*(b-mid[1])];
   const uv=[(tx+1+u*(size-2))/768,(ty+1+t*(size-2))/512];
   const hash=[...p,i,j,k,...uv].join();
   if(!ids.has(hash)){
    ids.set(hash,ids.size);mesh.position.push(...p);mesh.normal.push(i,k,-j);mesh.uv.push(...uv);
   }
   mesh.index.push(ids.get(hash));
  }
 }
}
// Isolate one of each repeated furnishing. The original anti-reflection
// glass would obscure the hose in an opaque batch, so omit that quad.
const sample=prefix=>Object.entries(source).filter(([k])=>k.startsWith(prefix))
 .map(([k,v])=>[k,v.filter(([x,y])=>x>2&&y<0)]);
for(const x of [-12,0,12])prop(sample('Banco'),x,.004,8.42,4.39);
for(const x of [-10.32,13.68])prop(sample('Papelera'),x,.004,8.46,3.53);
const extinguisher=Object.entries(source).filter(([k])=>/^(Caja)?Extintor/.test(k)&&!k.includes('Cristal'));
prop(extinguisher,3,1.03,6.265,3.64);
const asset='FREE // Subway Station & R46 Subway by Alex Murias (Xlay3D), https://sketchfab.com/3d-models/free-subway-station-r46-subway-ae5aadde1c6f48a19b32b309417a669b · CC BY 4.0 https://creativecommons.org/licenses/by/4.0/. Furniture and extinguisher only, rescaled, re-lit and repacked.';
const file=(process.argv.includes('--install')?'assets/street/':dir)+'platform-fittings.glb';
console.log(await save(file,[{name:'fittings',mesh}],{color},{asset}),'bytes',mesh.index.length/3,'tris',mesh.position.length/3,'vertices');
