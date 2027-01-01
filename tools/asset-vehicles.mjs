import './lib/manual-only.mjs';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {load,geometry,save} from './vehicles/lib.mjs';
import {MeshoptSimplifier as MS} from 'meshoptimizer';
import assert from 'node:assert/strict';

const dir='shots/asset-trials/vehicles/', base='assets/vehicles/lada.glb';
fs.mkdirSync(dir+'textures',{recursive:true});
const cc='Old Car - VAZ 2107 by Arkady Gribachev (prephonat), https://sketchfab.com/3d-models/old-car-vaz-2107-91270dab9d1a47c7ba7ffaaf8c8b0beb, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ game adaptation, further decimated for parked cars';
async function source(name){
 const headers={'User-Agent':'WarmWater/1.0 (personal game asset test)'};
 const {gltf:pack}=(await (await fetch('https://api.polyhaven.com/files/'+name,{headers})).json()).gltf['1k'];
 for(const [key,file] of Object.entries({[name+'.gltf']:pack,...pack.include})){
  assert.match(key,/^(textures\/)?[a-z0-9_]+\.(gltf|bin|jpg)$/);
  assert.equal(new URL(file.url).origin,'https://dl.polyhaven.org');
  const b=fs.existsSync(dir+key)?fs.readFileSync(dir+key):Buffer.from(await (await fetch(file.url,{headers})).arrayBuffer());
  assert.equal(createHash('md5').update(b).digest('hex'),file.md5);
  fs.writeFileSync(dir+key,b);
 }
}
if(process.argv.includes('--fetch'))for(const n of ['covered_car','old_tyre'])await source(n);

async function reduce(parts,target,limit,permissive){
 const g=await geometry(parts),flags=['ErrorAbsolute','Prune'];
 if(permissive)flags.push('Permissive');
 const [indices,error]=MS.simplifyWithAttributes(Uint32Array.from(g.index),Float32Array.from(g.position),3,Float32Array.from(g.uv),2,[.3,.3],null,target*3,limit,flags);
 const out={position:[],normal:[],uv:[],index:[]},ids=new Map();
 for(const i of indices){
  if(!ids.has(i)){
   ids.set(i,ids.size);
   for(const [k,n] of [['position',3],['normal',3],['uv',2]])out[k].push(...g[k].slice(n*i,n*(i+1)));
  }
  out.index.push(ids.get(i));
 }
 console.log(parts[0].node,g.tris,'=>',indices.length/3,'error',error);
 return out;
}
const lada=await load(base),nodes=[];
for(const [part,name,target,limit,perm] of [['body','near',4730,.012,false],['wheel-far','rim',365,.012,true],['far','distant',1750,.04,false]]){
 nodes.push({name,mesh:await reduce(lada.pieces.filter(q=>q.node===part),target,limit,perm)});
}
await save(dir+'parked.glb',nodes,{},{asset:cc});
await save(dir+'distant.glb',[nodes[2]],{},{asset:cc});
for(const name of ['covered_car','old_tyre']){
 const {pieces,images}=await load(dir+name+'.gltf');
 // The original wheel materials and cloth use the same atlas.
 const mesh=await reduce(pieces,name==='covered_car'?3750:550,.03,false);
 const color={mime:'image/jpeg',data:await sharp(Object.values(images)[0].color.data).resize(name==='covered_car'?1024:256).jpeg({quality:86}).toBuffer()};
 await save(dir+name+'.glb',[{name,mesh}],{color},{asset:name+' by MP, https://polyhaven.com/a/'+name+', CC0, simplified with a reduced diffuse atlas',roughness:.92});
}
for(const path of [base,dir+'distant.glb',dir+'parked.glb',dir+'covered_car.glb',dir+'old_tyre.glb']){
 const b=fs.readFileSync(path),json=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
 console.log(path,b.length,json.nodes.map(n=>{
  const p=json.meshes[n.mesh].primitives[0];return [n.name,json.accessors[p.attributes.POSITION].count,json.accessors[p.indices].count/3]
 }),json.images?.map(i=>json.bufferViews[i.bufferView].byteLength));
}
const data=fs.readFileSync(dir+'parked.glb').toString('base64');
// Build isolated geometry with the game's own UV swatches and glass. Do not
// change the driven or moving cars, even during review.
async function trial(parts,original,scans,lada){
 const kit=(far,wheel)=>{
  scans.setScan('lada',{...original,parts:{...original.parts,far,'wheel-far':wheel}});
  try{return lada.ladaStreet()}finally{scans.setScan('lada',original)}
 };
 return {near:kit(parts.near,parts.rim).near,far:kit(parts.distant,original.parts['wheel-far']).far};
}
async function cpu(){
 const scans=await import('../src/vehicles/scans.js'),lada=await import('../src/vehicles/lada.js');
 // Skip image decode on Node. Keep the original buffer offsets and geometry.
 const b=fs.readFileSync(base),end=20+b.readUInt32LE(12),j=JSON.parse(b.subarray(20,end));
 j.materials=[{}];delete j.images;delete j.textures;
 b.write(JSON.stringify(j).padEnd(end-20),20);
 const original=await scans.readScan(Uint8Array.from(b).buffer);
 scans.setScan('lada',original);
 const candidate=await trial((await scans.readScan(Uint8Array.from(Buffer.from(data,'base64')).buffer)).parts,original,scans,lada);
 assert.equal(scans.scan('lada'),original);
 const before=lada.ladaStreet();
 for(const lod of ['near','far']){
  let tris=0;
  for(const [version,kit] of Object.entries({before,candidate})){
   const geo=Object.values(kit[lod]),cost=geo.reduce((n,g)=>n+g.index.count/3,0);
   console.log(lod,version,cost,'tris',geo.reduce((n,g)=>n+g.attributes.position.count,0),'vertices',geo.reduce((n,g)=>n+g.index.array.byteLength+Object.values(g.attributes).reduce((a,v)=>a+v.array.byteLength,0),0),'bytes');
   if(version==='before')tris=cost;else assert(cost<tris);
   geo.forEach(g=>g.computeBoundingBox());
  }
  for(const key of ['paint','trim'])for(const edge of ['min','max']){
   const delta=before[lod][key].boundingBox[edge].distanceTo(candidate[lod][key].boundingBox[edge]);
   console.log(lod,key,edge,delta);assert(delta<.15);
  }
 }
}
await cpu();
if(process.argv.includes('--native')){
 const {open}=await import('./lib/open.mjs');
 const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'vehicle-art',args:['--ww-hidden','--mute-audio']});
 try{
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:230000});
  const {images,...result}=await p.evaluate(async({data,code,farOnly})=>{
   const g=window.__game,scans=await import('/src/vehicles/scans.js'),lada=await import('/src/vehicles/lada.js'),original=scans.scan('lada');
   const {parts}=await scans.readScan(Uint8Array.from(atob(data),x=>x.charCodeAt(0)).buffer);
   const candidate=await (0,eval)('('+code+')')(parts,original,scans,lada);
   const P=g.player,K=g.city.hijack.kerb,V=(...a)=>new g.THREE.Vector3(...a),meshes=[],images={};
   g.scene.traverse(o=>{if(o.name.startsWith('Parked cars '))meshes.push([o,o.geometry])});
   if(meshes.length!==4||scans.scan('lada')!==original)throw Error('Unexpected parked car setup');
   const q=K.row.find(a=>a.z<-380&&a.z>-480),c=Math.cos(q.yaw),s=Math.sin(q.yaw);
   const ray=()=>g.physics.raycast(V(q.x+4*c,q.y+.6,q.z-4*s),V(-c,0,s),6)?.distance;
   const baseline=lada.ladaStreet();
   const swap=on=>{for(const [o,before] of meshes){const [,,lod,key]=o.name.split(' ');o.geometry=on===null?before:farOnly?(on?candidate:baseline).far[key]:on?candidate[lod][key]:before;o.computeBoundingSphere()}};
   const sample=()=>[ray(),P.promptText,K.near(P.pos,4)?.id];
   g.city.weather.advance((13-g.city.weather.hour+24)%24);
   g.step(.3);
   const pairs=[];
   for(const [label,x,z] of (farOnly?[['far-front',-7,5],['far-door',-1.9,0],['far-back',-7,-5],['far-row',-6,60]]:[['street',-4.6,3],['door',-1.9,0]])){
    const X=q.x+x*c+z*s,Z=q.z-x*s+z*c;
    P.teleport(V(X,g.world.groundAt(X,Z)+.05,Z));g.step(.1);
    const d=V(q.x,q.y+.8,q.z).sub(P.eye());
    P.yaw=Math.atan2(-d.x,-d.z);P.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));g.step(.25);
    for(const on of [false,true]){
     swap(on);for(let i=0;i<8;i++)g.render(1/60);
     images[label+(on?'-after':'-before')]=g.renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1];
     pairs.push(sample());
    }
    swap(null);
   }
   return {images,pairs,id:q.id,errors:g.errors.map(String)};
  },{data,code:trial.toString(),farOnly:process.argv.includes('--far')});
  for(const [name,b64] of Object.entries(images))fs.writeFileSync(dir+name+'.jpg',Buffer.from(b64,'base64'));
  console.log(result);
  assert.deepEqual(result.errors,[]);
  const c=result.pairs[2];
  for(let i=0;i<result.pairs.length;i+=2)assert.deepEqual(result.pairs[i],result.pairs[i+1]);
  assert(c[0]<4);assert.equal(c[2],result.id);assert.match(c[1],/steal saloon/i);
 }finally{await close()}
}
