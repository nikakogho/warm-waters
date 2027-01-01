// Blender 5.2 extraction first: see docs/changes/metro-fittings.md
import './lib/manual-only.mjs';
import fs from 'node:fs';
import sharp from 'sharp';
import {save} from './vehicles/lib.mjs';
import {reduce} from './vehicles/build-lada-distant.mjs';

const d='shots/asset-trials/metro/',source=JSON.parse(fs.readFileSync(d+'coach.json'));
const tiles=['CabezaTren','LateralTren','PuertasLaterales','PuertaDelantera','DriverCabin','TechoTren','AsientosInteriores','LateralesInteriores','TechoInterior','SueloInterior','BajosExterioresTren','LateralTren','CabezaTren'];
// Replace original numbers and door instructions in their own UV islands.
const layers=await Promise.all(tiles.map(async (s,i)=>{
 const name=fs.readdirSync(d).find(n=>n.startsWith(s+'_baseColor.'));
 const rgb=await sharp(d+name).resize(512,512).removeAlpha().raw().toBuffer();
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const k=3*(512*y+x);
  if((s==='LateralTren'&&x>54&&x<135&&y>23&&y<59)||(s==='PuertasLaterales'&&x>139&&x<271&&((y>24&&y<75)||(y>124&&y<179))))rgb.fill(38,k,k+3);
  if(i>=11){rgb[k]*=.285;rgb[k+1]*=.60;rgb[k+2]*=.68;}
 }
 return {input:rgb,raw:{width:512,height:512,channels:3},left:i%4*512,top:(i>>2)*512};
}));
const color={mime:'image/jpeg',data:await sharp({create:{width:2048,height:2048,channels:3,background:'#464750'}}).composite(layers).jpeg({quality:93,chromaSubsampling:'4:4:4'}).toBuffer()};
const groups={};
for(const [label,mat,rows] of Object.values(source)){
 if(mat==='BajosExterioresTren'&&!/^(BaseCentral|Cajas|Cilindros|Escalera|Tubos)/.test(label))continue;
 if(/^(Sujetador|CabezaTrenBajos|MarcoNegroNumero|BarrasMetalAsientos|JuntaAgarra|Tornillos|ApoyamanosPared)/.test(label))continue;
 if(mat==='DriverCabin'&&rows.length>1200)continue;
 const tile=label.startsWith('PlanchasLaterales')?11:label.startsWith('PlanchasMetalCabeza')?12:tiles.indexOf(mat);
 const pane=/^(Cristal|VentanaLateral)/.test(label);
 const door=mat==='PuertasLaterales';
 const part=pane?'glass':mat==='TechoTren'?'roof':door?'doors':['AsientosInteriores','TechoInterior','SueloInterior','LateralesInteriores','DriverCabin'].includes(mat)?'interior':'body';
 for(let i=0;i<rows.length;i+=3){
  const [x,y]=rows[i];let key=part;
  if(door&&y<0){
   const id=Math.max(0,Math.min(3,Math.round((3.2*x+6)/4)));
   const mid=(rows[i][0]+rows[i+1][0]+rows[i+2][0])*3.2/3;
   const left=label.startsWith('Gomas')?mid<4*id-6.00096:mid<4*id-6;
   key=(pane?(left?'glassLeft':'glassRight'):(left?'left':'right'))+id;
  }
  const p=groups[key]??={node:key,v:[],index:[],ids:new Map()};
  for(const row of rows.slice(i,i+3)){
   const code=tile+' '+row.join();
   if(!p.ids.has(code)){
    const [a,b,c,h,j,k,u,t]=row;
    p.ids.set(code,p.v.length);
    const n=[h/3.2,k/3.66,-j/3],len=Math.hypot(...n)||1;
    p.v.push({p:[3.2*a,1+(c-.0305)*3.66,-3*b],n:n.map(q=>q/len),t:[(tile%4+u)/4,((tile>>2)+t)/4]});
   }
   p.index.push(p.ids.get(code));
  }
 }
}
const nodes=[];
for(const [name,p] of Object.entries(groups)){
 const mesh=await reduce([p],Math.min(p.index.length/3,({body:13000,interior:12500,roof:2400,doors:1800,glass:950})[name]??260),.017,true);
 nodes.push({name,mesh});
}
const asset='FREE // Subway Station & R46 Subway by Alex Murias (Xlay3D), https://sketchfab.com/3d-models/free-subway-station-r46-subway-ae5aadde1c6f48a19b32b309417a669b CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ Reconfigured, simplified, retextured and recolored';
console.log('triangles',nodes.reduce((s,n)=>s+n.mesh.index.length/3,0),'JPEG',color.data.length,'bytes',await save('assets/street/r46.glb',nodes,{color},{asset}));


