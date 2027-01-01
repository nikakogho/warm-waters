import './lib/manual-only.mjs';
import {load,save,bounds,geometry} from './vehicles/lib.mjs';
import {reduce} from './vehicles/build-lada-distant.mjs';
import sharp from 'sharp';
import * as T from 'three';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir='shots/asset-trials/exotic/';
fs.mkdirSync(dir,{recursive:true});
const source=dir+'supercar.glb',donor='assets/vehicles/coupe.glb';
if(!fs.existsSync(source)&&process.argv.includes('--fetch')){
 const r=await fetch('https://mint.gg/free-3d-models/download/supercar.glb');
 if(!r.ok)throw Error('Mint '+r.status);
 fs.writeFileSync(source,Buffer.from(await r.arrayBuffer()));
}
for(const [path,hash] of [[source,'3f5a85c022df852b3f9dcd2943dd51162a5477809de66000b15d2441474fc990'],[donor,'c0d3834e6af2e613ea981cd50834ed05c7dbe16512cf593f8afec5ce3034b1de']])
 assert.equal(createHash('sha256').update(fs.readFileSync(path)).digest('hex'),hash);
const {pieces:[original],images}=await load(source);
const donorModel=await load(donor);
const cc='Supercar by Mint, https://mint.gg/free-3d-models/supercar CC0 1.0. Repainted, opened shell. Cabin and wheel adapted from Generic Sport Coupé Car by MMC Works (Márcio Meireles), https://sketchfab.com/3d-models/generic-sport-coupe-car-820a13c4831c41959ce75e6c2014e882 CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ Simplified, refitted and retextured.';
const S=2.28,axle=[.786,.328,1.205,-1.205],swatch=[.140625,.0625];
const extras={style:'exotic',axle,swatch,eye:[.36,.918,-.178],helm:[.36,.69,.218],hip:[.36,.295,-.135],floor:.17,
 profile:{low:.68,high:.537,belt:.783,rail:1.014,cowl:1.26,top:.12,back:-.61,tail:-1.31},
 lenses:[[.61,.519,1.831,.253,.055],[.524,.694,-1.929,.51,.035]]};
// Sutherland-Hodgman cuts shared with modern-vehicles.mjs.
const mix=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.min(1,Math.max(0,t));
// Cut into the sealed exterior in source coordinates. Each negative half-space
// releases its polygon to the shell. The intersection is saved as glazing.
function clip(model,planes){
 const solid=[],glass=[];
 function cut(poly,k){
  if(poly.length<3)return;
  if(k===planes.length){glass.push(poly);return}
  const f=planes[k],s=poly.map(v=>f(...v.p));
  if(s.every(t=>t<=0)){solid.push(poly);return}
  if(s.every(t=>t>=0)){cut(poly,k+1);return}
  const a=[],b=[];
  for(let i=0;i<poly.length;i++){
   const j=(i+1)%poly.length;
   (s[i]>=0?a:b).push(poly[i]);
   if((s[i]>=0)!==(s[j]>=0)){
    const q={},t=s[i]/(s[i]-s[j]);
    for(const attr of ['p','t','n'])q[attr]=poly[i][attr].map((x,h)=>mix(x,poly[j][attr][h],t));
    a.push(q);b.push(q);
   }
  }
  if(b.length>2)solid.push(b);cut(a,k+1);
 }
 for(let i=0;i<model.index.length;i+=3){
  const poly=model.index.slice(i,i+3).map(k=>model.v[k]);
  if(planes.some(f=>poly.every(v=>f(...v.p)<0)))solid.push(poly);else cut(poly,0);
 }
 return [solid,glass].map(pack);
}
function pack(polys){
 const v=[],index=[],ids=new Map();
 function id(q){
  const key=[...q.p,...q.t,...q.n].map(x=>Math.round(x*1e6)).join();
  if(!ids.has(key)){ids.set(key,v.length);v.push(q)}
  return ids.get(key);
 }
 for(const p of polys)for(let i=1;i<p.length-1;i++){
  const a=[p[0],p[i],p[i+1]].map(id);
  if(new Set(a).size===3)index.push(...a)
 }
 return {v,index};
}
let shell=original;
const cabin=[],helm=[],wheel=[],body=[],panes=[];
const surface=(g,t,node='liner')=>{
 const {position:p,normal:n}=g.attributes;
 return bounds({node,index:[...g.index.array],v:Array.from({length:p.count},(_,i)=>({p:[p.getX(i),p.getY(i),p.getZ(i)],n:[n.getX(i),n.getY(i),n.getZ(i)],t}))})
};
const trim=[.171875,.0625],red=[.140625,.1875];
for(const side of [-1,1])for(const z of [.49,-.567]){
 const planes=[x=>x*side-.258];
 for(let k=0;k<36;k++){
  const a=2*Math.PI*k/36;
  planes.push((x,y,f)=>.158-Math.cos(a)*(y+.09)-Math.sin(a)*(f-z));
 }
 [shell]=clip(shell,planes);
 // Close the wheel wells behind each independent wheel.
 const f=(z+.0385)*S;
 const well=new T.CylinderGeometry(.363,.363,.31,36,1,true).rotateZ(Math.PI/2).translate(.736*side,.329,f);
 const g=surface(well,trim);g.index.reverse();for(const q of g.v)q.n=q.n.map(x=>-x);const liner=surface(new T.CylinderGeometry(.365,.365,.017,36).rotateZ(Math.PI/2).translate(.587*side,.329,f),trim);
 for(const piece of [g,liner]){
  const [,top]=clip(piece,[(x,y)=>y-.114]);
  top.node='wheel-well';body.push(top);
 }
}
// All four panes remain curved sections of the original mesh.
const sideGlass=side=>[x=>x*side-.231,x=>.324-side*x,(x,y,z)=>y-.109+.093*z,(x,y,z)=>.212-y-.33*Math.max(0,z-.105),
 (x,y,z)=>.321-1.86*(y-.08)-z,(x,y,z)=>z+.363+1.55*(y-.14)];
for(const planes of [
 [(x,y,z)=>z-.014,(x,y,z)=>.53-z,(x,y,z)=>y-.083,(x,y,z)=>.232+z*.131-x,(x,y,z)=>.232+z*.131+x,(x,y,z)=>.200+z*.263-x,(x,y,z)=>.200+z*.263+x],
 sideGlass(-1),
 [(x,y,z)=>-z-.357,(x,y,z)=>z+.64,(x,y)=>y-.109,x=>.136-x,x=>.136+x],
 sideGlass(1)
]){
 const [solid,pane]=clip(shell,planes);shell=solid;panes.push(structuredClone(pane));
}
for(const p of [shell,...panes]){
 for(const q of p.v){
  const [x,y,z]=q.p;q.p=[(x+.0015)*S,(y+.235)*S,(z+.0385)*S];
  q.t=[.5+.5*q.t[0],q.t[1]];
 }
 p.node='supercar';bounds(p);
}
body.push(shell);
for(const p of donorModel.pieces){
 if(!['wheel','cabin','helm'].includes(p.node))continue;
 if(p.node==='cabin'&&(p.hi[1]<.12||p.mid[2]<-.595||p.mid[2]>.74))continue;
 for(const q of p.v){
  const [x,y,z]=q.p;
  q.t[0]*=.5;
  if(p.node==='wheel')q.p=[x-.724+axle[0],y,z-1.27+axle[2]];
  else q.p=[x*.946,Math.max(.165,y-.026),z+.183];
 }
 ({cabin,helm,wheel})[p.node].push(bounds(p));
}
function box(set,t,x,y,z,w,h,d,ry=0,rx=0){
 set.push(surface(new T.BoxGeometry(w,h,d).rotateY(ry).rotateX(rx).translate(x,y,z),t));
}
box(cabin,trim,0,.16,-.02,1.31,.02,1.61);
box(cabin,trim,0,.35,-.65,1.26,.47,.055);
box(cabin,trim,0,.43,.866,1.21,.55,.055);
box(cabin,trim,0,.735,.765,1.25,.042,.367,0,.12);
for(const side of [-1,1]){
 // The source mirror backs are painted on both faces. Inset a metallic glass oval.
 for(const [width,height,z,uv] of [[.105,.036,.620,trim],[.098,.031,.617,[.234375,.0625]]]){
  const face=new T.CircleGeometry(1,32).scale(width,height,1).rotateY(Math.PI+side*.341).translate(.895*side,.803,z);
  body.push(surface(face,uv,'mirror'));
 }
 box(cabin,trim,.648*side,.485,-.139,.04,.54,1.24);
 box(body,trim,.505*side,.69,-1.868,.558,.095,.109,-.337*side);
 box(body,red,.524*side,.694,-1.922,.528,.035,.012,-.337*side);

}
const nodes=[];
for(const [name,set,target] of [['body',body,20000],['cabin',cabin,12500],['helm',helm,2568],['wheel',wheel,3300],['distant',[...body,...cabin],4500],['distantWheel',wheel,390]]){
 const mesh=await reduce(set,Math.min(target,set.reduce((s,g)=>s+g.index.length/3,0)),.075,true);nodes.push({name,mesh,extras:name==='body'?extras:undefined});
}
const glass=await geometry(panes);let total=0;
nodes.push({name:'glass',mesh:glass,extras:{panesEnd:panes.map(p=>total+=p.index.length)}});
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
  const paint=clamp((r-blue-34)/57)*clamp((r-g-12)/31);
  if(mask){b[i]=Math.round(255*paint);b[i+1]=Math.round(106-44*paint);b[i+2]=Math.round(54+34*paint)}
  else for(let k=0;k<3;k++)b[i+k]=Math.round(mix(b[i+k],Math.min(255,r*1.07),paint));
 }
 const data=Buffer.alloc(size*size*6);
 for(let y=0;y<size;y++)for(const [k,page] of [a,b].entries())page.copy(data,(2*y+k)*size*3,y*size*3,(y+1)*size*3);
 return {mime:'image/png',data:await sharp(data,{raw:{width:size*2,height:size,channels:3}}).png({palette:true,colours:256,dither:0}).toBuffer()};
}
const out=process.argv.includes('--install')?'assets/vehicles/exotic.glb':dir+'exotic.glb';
const bytes=await save(out,nodes,{color:await atlas(false),orm:await atlas(true)},{asset:cc,metalness:1});
console.log(out,bytes);assert(bytes<=10000000);
