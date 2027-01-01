// R46 industrial fittings only. See docs/changes/metro-fittings.md.
import './lib/manual-only.mjs';
import fs from 'node:fs';
import sharp from 'sharp';
import {save} from './vehicles/lib.mjs';

const dir='shots/asset-trials/metro/',source=JSON.parse(fs.readFileSync(dir+'r46-line.json'));
const atlas=['Megafono','CajaMetalica','CableTexturePack','Semaforo'];
const color={mime:'image/jpeg',data:await sharp({create:{width:512,height:512,channels:3,background:'#322f2a'}})
 .composite(atlas.map((s,i)=>({input:dir+s+'_baseColor.jpg',left:(i%2)*256,top:Math.floor(i/2)*256})))
 .jpeg({quality:94,chromaSubsampling:'4:4:4'}).toBuffer()};
function pack(signal){
 const mesh={position:[],normal:[],uv:[],index:[]},ids=new Map();
 for(const [name,rows] of Object.entries(source)){
  const a=atlas.findIndex(k=>name.endsWith('_'+k+'_0'));
  if(a<0||(a===3)!==signal)continue;
  const x0=name.includes('Metalica')?2.085:1.173;
  for(let n=0;n<rows.length;n+=3){
   const face=rows.slice(n,n+3);
   if(!signal&&face.some(v=>v[1]>0))continue;
   for(const [x,y,z,nx,ny,nz,u,v] of face){
    const size=a===2?64:256;
    // Join the conduit returns to the existing first horizontal carrier.
    const cableDepth=.007+(y+1.414)*.242;
    const d=a===2?cableDepth:.002+(y+1.414)*3.9;
    const point=signal?[(x-4.462)*3.55,(z-.0304)*3.55,-(y-.886)*3.55]:
     [(x-x0)*3.9+(x0>2?-.85:0),(z-.707)*3.9,-d];
    const uv=a===2?[.033,.61]:[((a%2)*256+1+u*(size-2))/512,(Math.floor(a/2)*256+1+v*(size-2))/512];
    const hash=[...point,nx,ny,nz,...uv].join();
    if(!ids.has(hash)){
     ids.set(hash,ids.size);mesh.position.push(...point);mesh.normal.push(nx,nz,-ny);mesh.uv.push(...uv);
    }
    mesh.index.push(ids.get(hash));
   }
  }
 }
 console.log(signal?'signal':'wall',mesh.position.length/3,mesh.index.length/3);
 return mesh;
}
const asset='FREE // Subway Station & R46 Subway by Alex Murias (Xlay3D), https://sketchfab.com/3d-models/free-subway-station-r46-subway-ae5aadde1c6f48a19b32b309417a669b · CC BY 4.0 https://creativecommons.org/licenses/by/4.0/. Speakers, cable runs, cabinet and signal only, rescaled and repacked.';
const file=(process.argv.includes('--install')?'assets/street/':dir)+'line-fittings.glb';
console.log(file,await save(file,[{name:'wall',mesh:pack(false)},{name:'signal',mesh:pack(true)}],{color},{asset}));
