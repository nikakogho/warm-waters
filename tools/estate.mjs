import './lib/manual-only.mjs';
import {load,save,bounds,geometry} from './vehicles/lib.mjs';
import {reduce} from './vehicles/build-lada-distant.mjs';
import {clip} from './vehicles/cut-glazing.mjs';
import {MeshoptSimplifier as MS} from 'meshoptimizer';
import sharp from 'sharp';
import * as T from 'three';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const dir='shots/asset-trials/estate/';
fs.mkdirSync(dir,{recursive:true});
const source=dir+'1990s-compact-hatchback.glb',donor='assets/vehicles/coupe.glb';
if(!fs.existsSync(source)&&process.argv.includes('--fetch')){
 const r=await fetch('https://mint.gg/free-3d-models/download/1990s-compact-hatchback.glb');
 if(!r.ok)throw Error('Mint '+r.status);
 fs.writeFileSync(source,Buffer.from(await r.arrayBuffer()));
}
for(const [path,hash] of [[source,'8b51aa67ae736701d294b80e26d67037588bbfdab22f2045f22e1843c445b731'],[donor,'c0d3834e6af2e613ea981cd50834ed05c7dbe16512cf593f8afec5ce3034b1de']])
 assert.equal(createHash('sha256').update(fs.readFileSync(path)).digest('hex'),hash);
const {pieces,images}=await load(source);
const donorModel=await load(donor);
const cc='1990s Compact Hatchback by Mint https://mint.gg/free-3d-models/1990s-compact-hatchback CC0 1.0. Repainted, opened glazing and separated wheels. Cabin adapted from Generic Sport Coupé Car by MMC Works (Márcio Meireles), https://sketchfab.com/3d-models/generic-sport-coupe-car-820a13c4831c41959ce75e6c2014e882 CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ Simplified, refitted and retextured.';
const S=2.02,axle=[.741,.312,1.22,-1.22],swatch=[.140625,.0625];
const extras={style:'estate',axle,swatch,eye:[.37,1.34,.07],helm:[.37,1.035,.47],hip:[.37,.62,.19],floor:.38,
 profile:{low:.743,high:.593,belt:1.056,rail:1.509,cowl:1.015,top:.36,back:-1.322,tail:-1.648},
 dials:[.37,1.078,.638,.55,.64],
 lenses:[[.524,.761,1.886,.31,.125],[.681,.85,-1.714,.119,.21]]};
const cabin=[],helm=[],wheel=[],body=[],panes=[];
for(const p of pieces){
 for(const q of p.v){
  const [x,y,z]=q.p;
  q.p=[(x+.0005)*S,(y+.4636)*S,(z+.0389)*S];
  q.t=[.5+.5*q.t[0],q.t[1]];
 }
 bounds(p);
}
let shell=pieces.find(p=>p.tris===15142);
wheel.push(pieces.find(p=>p.mid[0]>0&&p.mid[2]>0&&p.tris===1124));
// The side glass is split around each original B-pillar. Each window and
// its quarter light break together, keeping the four gameplay pane groups.
const sideGlass=(side,rear)=>[x=>side*x-.51,x=>.803-side*x,(x,y,z)=>y-1.037+.042*z,
 (x,y,z)=>1.51-y-.28*Math.max(0,z-.11), (x,y,z)=>.70-z-1.32*(y-1.055),
 (x,y,z)=>z+1.255-.42*(y-1.17),...(rear?[(x,y,z)=>-.46-z]:[(x,y,z)=>z+.316])];
for(const cuts of [
 [[(x,y,z)=>z-.353,(x,y,z)=>1.16-z,(x,y)=>y-1.077,(x,y)=>.717-.394*(y-1.08)-x,(x,y)=>.717-.394*(y-1.08)+x]],
 [sideGlass(-1,false),sideGlass(-1,true)],
 [[(x,y,z)=>-z-1.335,(x,y)=>y-1.094,(x,y)=>.639-.28*(y-1.08)-x,(x,y)=>.639-.28*(y-1.08)+x]],
 [sideGlass(1,false),sideGlass(1,true)]
]){
 const group=[];
 for(const planes of cuts){
  const [solid,pane]=clip(shell,planes);shell=solid;group.push(pane);
  assert(pane.index.length>0);
  // Glass has uniform tint. Preserve the curved perimeter but skip excess
  // samples in the middle, including for the parked car at a distance.
  await MS.ready;
  const [index]=MS.simplify(Uint32Array.from(pane.index),Float32Array.from(pane.v.flatMap(q=>q.p)),3,150,.002,['LockBorder','ErrorAbsolute']);
  pane.index=[...index];
 }
 panes.push(group);
}
const trim=[.171875,.0625],red=[.140625,.1875];
// Replace the faint grille mark with matching paint and keep the tail
// lamps red on all paint variants, following the original body curvature.
for(const side of [-1,1]){
 const contour=(x,y)=>x*side-.632-.055*(y-.82);
 const [solid,lens]=clip(shell,[(x,y,z)=>-z-1.53,(x,y)=>y-.708,(x,y)=>.99-y,contour]);
 shell=solid;
 const [frame,redLens]=clip(lens,[(x,y,z)=>-z-1.59,(x,y)=>y-.727,(x,y)=>.971-y,(x,y)=>contour(x,y)-.013]);
 for(const [p,t] of [[frame,trim],[redLens,red]]){
  p.v=p.v.map(q=>({...q,t}));
  p.node='rear-lamp';body.push(bounds(p));
 }
}
{
 const [solid,insert]=clip(shell,[(x,y,z)=>z-1.81,x=>.06-x,x=>.06+x,(x,y)=>y-.788,(x,y)=>.86-y]);
 shell=solid;
 insert.v=insert.v.map(q=>({...q,t:swatch}));
 insert.node='grille';body.push(bounds(insert));
}
shell.node='hatch';body.push(bounds(shell));
for(const p of donorModel.pieces){
 if(!['cabin','helm'].includes(p.node))continue;
 const door=Math.abs(p.mid[0])>.62,seat=p.mid[2]<-.06&&Math.abs(p.mid[0])>.19;
 for(const q of p.v){
  const [x,y,z]=q.p;
  q.t[0]*=.5;
  q.p=door?[x*.947,y+.189,z*1.28+.123]:[x*.974,y+.319,z+(seat?(p.mid[2]<-.6?.006:.275):.435)];
 }
 ({cabin,helm})[p.node].push(bounds(p));
}
function box(set,t,x,y,z,w,h,d,ry=0,rx=0){
 const g=new T.BoxGeometry(w,h,d).rotateY(ry).rotateX(rx).translate(x,y,z);
 const {position:p,normal:n}=g.attributes;
 set.push(bounds({node:'liner',index:[...g.index.array],v:Array.from({length:p.count},(_,i)=>({p:[p.getX(i),p.getY(i),p.getZ(i)],n:[n.getX(i),n.getY(i),n.getZ(i)],t}))}));
}
box(cabin,trim,0,.364,-.19,1.42,.032,2.27);
box(cabin,trim,0,.789,-1.24,1.32,.398,.065);
box(cabin,trim,0,1.002,-1.345,1.34,.038,.458);
box(cabin,trim,0,.717,.974,1.434,.674,.06);
for(const side of [-1,1]){
 box(cabin,trim,.701*side,.69,-.41,.04,.607,1.92);
}
const nodes=[];
for(const [name,set,target] of [['body',body,20500],['cabin',cabin,13500],['helm',helm,2568],['wheel',wheel,1124],['distant',[...body,...cabin],3550],['distantWheel',wheel,298]]){
 const mesh=await reduce(set,Math.min(target,set.reduce((s,g)=>s+g.index.length/3,0)),.075,true);
 nodes.push({name,mesh,extras:name==='body'?extras:undefined});
}
const glass=await geometry(panes.flat());let total=0;
nodes.push({name:'glass',mesh:glass,extras:{panesEnd:panes.map(group=>total+=group.reduce((n,p)=>n+p.index.length,0))}});
assert.equal(total,glass.index.length);
for(const {mesh,name} of nodes){
 console.log(name,mesh.index.length/3,mesh.position.length/3);
 assert(mesh.position.length>0&&mesh.position.length<65535*3&&mesh.position.every(Number.isFinite));
}
async function atlas(mask){
 const size=mask?512:1024;
 const a=await sharp(donorModel.images.atlas[mask?'orm':'color'].data).resize(size,size,{fit:'fill'}).removeAlpha().raw().toBuffer();
 const b=await sharp(images[''].color.data).resize(size,size).removeAlpha().raw().toBuffer();
 for(let i=0;i<b.length;i+=3){
  const r=b[i],g=b[i+1],blue=b[i+2];
  const paint=Math.max(0,Math.min(1,(r-Math.max(g,blue)-11)/34));
  if(mask)b.set([Math.round(255*paint),Math.round(132-49*paint),Math.round(34+46*paint)],i);
  else{
   for(let k=0;k<3;k++)b[i+k]=Math.round(b[i+k]*(1-paint)+Math.min(255,r*1.15)*paint);
   if(i%(size*3)<size*.75&&i>=size*size*2.25)a.set([6,22,34],i);
  }
 }
 const data=Buffer.alloc(size*size*6);
 for(let y=0;y<size;y++)for(const [k,page] of [a,b].entries())page.copy(data,(2*y+k)*size*3,y*size*3,(y+1)*size*3);
 return {mime:'image/png',data:await sharp(data,{raw:{width:size*2,height:size,channels:3}}).png({palette:true,colours:256,dither:0}).toBuffer()};
}
const out=process.argv.includes('--install')?'assets/vehicles/estate.glb':dir+'estate.glb';
const bytes=await save(out,nodes,{color:await atlas(false),orm:await atlas(true)},{asset:cc,metalness:1});
console.log(out,bytes);assert(bytes<=10000000);
