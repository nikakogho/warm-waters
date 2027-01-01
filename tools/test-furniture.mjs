// One GPU queue turn for the Baths bedrooms, Sololaki and northern homes.
// WW_PACKAGED=1 node tools/gpu.mjs tools/test-furniture.mjs --before
// node tools/gpu.mjs tools/test-furniture.mjs
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='shots/furniture',tag=process.argv.includes('--prints')?'prints':process.argv.includes('--before')?'before':'after';
mkdirSync(dir,{recursive:true});
const {p,close}=await open({page:'?city=1&survey=1&mission=baths&hold=1&auto=1',tag:'furniture',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.exposeFunction('bedShot',(name,url)=>writeFileSync(dir+'/'+name+'-'+tag+'.jpg',Buffer.from(url.split(',').at(-1),'base64')));
 const rows=await p.evaluate(async()=>{
  const g=__game,P=g.player,rows=[];
  if(g.errors.length)throw Error(g.errors.join());
  g.ai.update=()=>{};P.godMode=true;
  g.step(.5);if(!g.weapons.holstered)g.input.tap('holster');g.step(.6);
  for(const [id,x,z,X,Z,H] of [
   ['boarding',-23.55,54.22,-21.6,51.6,.5],
   ['seamstress',-21.35,19.78,-23.15,18.85,.94],
   ['cabinet',11.03,49.82,11.9,47.25,.94],
   ['bed',11.95,49.47,13.65,47.95,.52],
   ['room',10.72,49.87,12.95,47.5,.8]
  ]){
   const y=g.world.geo.decks.find(d=>d.in(x,z))?.y;
   if(!Number.isFinite(y))throw Error('No floor at '+id);
   P.teleport(new g.THREE.Vector3(x,y+.02,z),0);g.step(.6);
   const d=new g.THREE.Vector3(X,y+H,Z).sub(P.eye());
   P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));g.step(.25);
   for(let j=0;j<4;j++)g.render(.016);
   const {calls,triangles}=g.renderer.info.render;
   rows.push({id,position:P.pos.toArray(),calls,triangles,errors:g.errors});
   await window.bedShot(id,g.renderer.domElement.toDataURL('image/jpeg',.94))
  }
  return rows
 });
 console.log(rows);
 for(const row of rows)assert.deepEqual(row.errors,[]);
 const {northBedrooms}=await import('./lib/north-bedrooms.mjs');
 await northBedrooms(p);
 if(tag==='prints')await p.evaluate(async()=>{
  const {PRINTS}=await import('/src/city/room-prints.js');
  const g=__game,P=g.player;
  for(const {id,u,y} of PRINTS){
   const home=g.world.uptown.northHomes.find(h=>h.plan.id===id);
   const V=(a,b,c)=>{const [x,z]=home.at(a,b);return new g.THREE.Vector3(x,home.floor+c,z)};
   // Aim from the free aisle beside each bed. Avoid clipping into the pillow.
   const offset=id===30667?.76:-.85;
   P.teleport(V(u+offset,home.depth-1.95,.03),0);g.step(.6);
   const d=V(u,home.depth-.34,y).sub(P.eye());
   P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));g.step(.25);
   for(let j=0;j<4;j++)g.render(.016);
   await window.bedShot('detail-'+id,g.renderer.domElement.toDataURL('image/jpeg',.95))
  }
  if(g.errors.length)throw Error(g.errors.join())
 })
}finally{await close()}
