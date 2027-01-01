// Run from the repository root. No rendering, changes to shipped assets or paid services.
// First fetch the Poly Haven mesh as described in docs/changes/asset-characters.md.
import './lib/manual-only.mjs';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {TextureLoader,Texture} from 'three';
import {Kit,S,M} from '../src/actors/kit.js';
import {B} from '../src/actors/bones.js';
import {resolved} from '../src/actors/types.js';
import {loadPeople,withBody,hasBody} from '../src/actors/people.js';
const dir='shots/asset-trials/characters/';
const raw=await fs.readFile(dir+'fishermans_hat.bin');
if(createHash('sha256').update(raw).digest('hex')!=='793a27019bd1d99302452729a3feb0cd271b3f268f059a8fec60ec0c23a443e1')
 throw Error('Expected pinned Poly Haven Fishermans Hat mesh');
const xyz=new Float32Array(raw.buffer,raw.byteOffset,6696*3);
// Capture asymmetric brim curl on radial slices. Retopologize the crown and
// sewn band in the same draw as the character's scarf. Units in metres.
function brim(n){
 const bins=Array.from({length:n},()=>[]);
 for(let i=0;i<xyz.length;i+=3){
  const [x,y,z]=xyz.subarray(i,i+3),r=Math.hypot(x,z/1.08);
  if(r>.145)bins[(Math.round(Math.atan2(z/1.08,x)*n/(2*Math.PI))+n)%n].push([r,y]);
 }
 return bins.map(bin=>{
  const r=Math.max(...bin.map(v=>v[0])),edge=bin.filter(v=>v[0]>r-.005);
  if(!edge.length)throw Error('Missing brim sample');
  return [r,edge.reduce((a,b)=>a+b[1],0)/edge.length];
 });
}
function sunhat(k){
 const rim=brim([32,18,10][k.lod]),c=0x99805b,band=0x65523b;
 const rows=[],ring=(radius,h,curl,color=c,sharp=false,ao=1)=>{
  const pts=rim.map(([r,y],i)=>{
   const a=i*2*Math.PI/rim.length,d=radius+curl*(r-.16);
   return [d*Math.cos(a),h+curl*y,d*1.09*Math.sin(a)];
  });
  rows.push({pts,c:color,s:S.canvas,sharp,ao,pole:!radius});
 };
 ring(.086,-.005,0,c,false,.53);
 ring(.159,-.004,1,band,true,.76);
 ring(.16,0,1,c,true);
 if(k.lod<2)ring(.128,.001,.32);
 ring(.093,.004,0,band,true,.78);
 ring(.089,.032,0,c,true);
 if(!k.lod)ring(.085,.045,0);
 ring(.079,.076,0,c,false,.96);
 ring(.066,.086,0);
 ring(0,.089,0);
 k.bone(B.head,()=>k.at(M(0,1.721,.012,-.055,0,0,1.07,1,1.14),()=>k.surface(rows)));
}
// Flat woven grab handle and a crossed shock cord on the outer pocket.
// Existing pack, rifleman variants 0 and 3 only.
function lash(k){
 k.mid(()=>k.bone(B.chest,()=>k.at(M(0,1.27,.212),()=>{
  k.tube([[-.054,.13,0,.011],[-.049,.165,0,.011],[-.033,.177,0,.011],[.033,.177,0,.011],[.049,.165,0,.011],[.054,.13,0,.011]],{s:S.nylon,c:0x272823,seg:6,flat:.33,up:[0,0,1]});
  k.fine(()=>k.both(()=>{
   k.tube([[.072,-.007,.092,.003],[.054,-.022,.101,.003],[-.054,-.075,.101,.003],[-.071,-.089,.085,.003]],{s:S.nylon,c:0x878363,seg:5});
  }));
 })));
}
// Only texture I/O is stubbed. Use the production body decoder and skinning layout.
const original=globalThis.fetch,loader=TextureLoader.prototype.loadAsync;
try{
 globalThis.fetch=async p=>new Response(await fs.readFile(p));
 TextureLoader.prototype.loadAsync=async()=>new Texture();
 await loadPeople(['rifleman','man','luka']);
}finally{globalThis.fetch=original;TextureLoader.prototype.loadAsync=loader}
export const kits={};
for(const [type,variant,fn,bone] of [['civilian',3,sunhat,B.head],['rifleman',0,lash,B.chest]]){
 const {spec}=resolved(type,{variant});
 if(!hasBody(spec.body))throw Error('Body missing');
 for(const lod of [0,1,2]){
  const k=new Kit({lod});spec.extras(k);
  const base=k.i.length/3,start=k.p.length/3;
  fn(k);
  if(!lod)kits[type]=Object.fromEntries(['p','n','c','i','si','sw','s','t'].map(key=>[key,k[key]]));
  const extra=k.i.length/3-base,end=k.p.length/3,g=withBody(k.build({ao:false}),spec.body,lod);
  for(let i=start;i<end;i++)if(g.attributes.skinIndex.getX(i)!==bone||g.attributes.skinWeight.getX(i)!==1)throw Error('Attachment');
  for(const a of Object.values(g.attributes))if(!a.array.every(Number.isFinite))throw Error('Attribute');
  if(!g.index.array.every(i=>i<g.attributes.position.count))throw Error('Index');
  console.log(type,lod,'base',g.index.count/3-extra,'extra',extra,'vertices',end-start,'groups',g.groups.length);
  if(!lod)await fs.writeFile(dir+type+'.json',JSON.stringify({p:[...g.attributes.position.array],i:[...g.index.array],c:[...g.attributes.color.array],start,end}));
 }
}
