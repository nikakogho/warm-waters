// Offline conversion. Run node tools/goblin.mjs <original Sketchfab glTF ZIP>.
// The pinned original is extracted into ignored shots/, never the game package.
// Preserve both attributions below in the credits and asset notes.
import './lib/manual-only.mjs';
import {load,save,bounds,geometry,place} from './vehicles/lib.mjs';
import {reduce} from './vehicles/build-lada-distant.mjs';
import sharp from 'sharp';
import * as T from 'three';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

const dir='shots/asset-trials/exotic/',src=dir+'goblin/';
const input=process.argv[2],donor='assets/vehicles/coupe.glb';
assert.equal(createHash('sha256').update(fs.readFileSync(input)).digest('hex'),'843582b6cf99245f4eb36981c8aaac718a851508a6fd34ef6828c2f5064f3d59');
fs.mkdirSync(src,{recursive:true});
execFileSync('python',['-m','zipfile','-e',input,src]);
const {pieces}=await load(src+'scene.gltf'),donorModel=await load(donor);
const cc='This work is based on "Fictional supercar - V12 Goblin" (https://sketchfab.com/3d-models/fictional-supercar-v12-goblin-0a20e49ad5774d778567cb5c3f345786) by ollitei (https://sketchfab.com/ollitei) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/). Repainted, rescaled and simplified. Cabin adapted from Generic Sport Coupé Car by MMC Works (Márcio Meireles), https://sketchfab.com/3d-models/generic-sport-coupe-car-820a13c4831c41959ce75e6c2014e882 CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ Refit for this game.';
const axle=[.782,.327,1.234,-1.234],swatch=[.140625,.0625];
const extras={style:'goblin',axle,swatch,eye:[.285,.927,-.15],helm:[.285,.674,.235],hip:[.285,.285,-.125],floor:.16,
 profile:{low:.685,high:.486,belt:.712,rail:1.007,cowl:1.056,top:.12,back:-.33,tail:-.78},
 lenses:[[.49,.471,2.017,.20,.076],[.632,.702,-1.873,.42,.072]]};
const S=36.5;
place(pieces,([x,y,z])=>[-x,y,-z],S,[.102093*S,.355162*S,.001584*S]);
const cabin=[],helm=[],wheel=[],body=[],panes=[[],[],[],[]];
const surface=(g,t,node='liner')=>{
 const {position:p,normal:n}=g.attributes;
 return bounds({node,index:[...g.index.array],v:Array.from({length:p.count},(_,i)=>({p:[p.getX(i),p.getY(i),p.getZ(i)],n:[n.getX(i),n.getY(i),n.getZ(i)],t}))})
};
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

const trim=[.171875,.0625];
for(const p of pieces){
 if(['clearcoat','car_shadow'].includes(p.mat))continue;
 if(p.mat==='car_glass'){
  if(p.tris===60)panes[0].push(p);
  else if(p.tris===66)panes[p.mid[0]<0?1:3].push(p);
  continue;
 }
 for(const q of p.v){
  if(p.mat==='car_tire')q.t=[.25+.245*q.t[0],.26+.225*q.t[1]];
  else q.t=[.5+.5*q.t[0],q.t[1]];
 }
 if(p.node.startsWith('car_wheel_')){
  if(!p.node.startsWith('car_wheel_FL_'))continue;
  for(const q of p.v)q.p[0]+=.0325;
  wheel.push(bounds(p));
 }else{
  if(p.tris===936||p.tris===239)continue;
  if(p.tris===4984){
   const [opaque,canopy]=clip(p,[(x,y,z)=>z-.12,(x,y)=>y-.968,(x,y,z)=>.416+.097*z-x,(x,y,z)=>.416+.097*z+x]);
   body.push(bounds({...opaque,node:'canopy-rail'}));
   panes[0].push(bounds({...canopy,node:'canopy'}));
  }else body.push(p);
 }

}
panes[2].push(surface(new T.PlaneGeometry(.85,.225,4,2).rotateY(Math.PI).translate(0,.845,-.41),trim));
for(const p of donorModel.pieces){
 if(!['cabin','helm'].includes(p.node))continue;
 if(p.node==='cabin'&&(p.hi[1]<.12||p.mid[2]<-.595||p.mid[2]>.74))continue;
 for(const q of p.v){
  const [x,y,z]=q.p;q.t[0]*=.5;
  // Shift both seats and wheel inward to clear the tapered A-pillars. Keep door edges anchored.
  const inset=.055*clamp(Math.abs(x)/.14)*clamp((.7-Math.abs(x))/.10);
  q.p=[x*.896-Math.sign(x)*inset,Math.max(.165,y-.042),z+(p.node==='helm'?.20:.175)];
 }
 ({cabin,helm})[p.node].push(bounds(p));
}
function box(set,t,x,y,z,w,h,d,ry=0,rx=0){
 set.push(surface(new T.BoxGeometry(w,h,d).rotateY(ry).rotateX(rx).translate(x,y,z),t));
}
box(cabin,trim,0,.152,-.02,1.24,.02,1.61);
box(cabin,trim,0,.40,-.43,1.30,.66,.055);
box(cabin,trim,0,.43,.852,1.21,.52,.055);
box(cabin,trim,0,.68,.767,1.17,.032,.32,0,.19);
for(const side of [-1,1])box(cabin,trim,.624*side,.453,-.105,.04,.51,1.02);
const nodes=[];
for(const [name,set,target] of [['body',body,40000],['cabin',cabin,12500],['helm',helm,2568],['wheel',wheel,4500],['distant',[...body,...cabin],4500],['distantWheel',wheel,390]]){
 const mesh=await reduce(set,Math.min(target,set.reduce((s,g)=>s+g.index.length/3,0)),.075,true);nodes.push({name,mesh,extras:name==='body'?extras:undefined});
}
const glass=await geometry(panes.flat());let total=0;
nodes.push({name:'glass',mesh:glass,extras:{panesEnd:panes.map(p=>total+=p.reduce((n,m)=>n+m.index.length,0))}});
assert.equal(total,glass.index.length);
for(const {mesh,name} of nodes){
 console.log(name,mesh.index.length/3,mesh.position.length/3);
 assert(mesh.position.length>0&&mesh.position.length<65535*3&&mesh.position.every(Number.isFinite));
}
assert(panes.every(group=>group.length>0));
const sightMaterial=new T.MeshBasicMaterial({side:T.DoubleSide});
const obstacles=nodes.filter(n=>['body','cabin','helm'].includes(n.name)).map(({mesh})=>{
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(mesh.position,3));
 g.setIndex(Array.from(mesh.index));
 return new T.Mesh(g,sightMaterial);
});
for(const x of [-.26,0,.26])for(const y of [-.064,0,.074,.31]){
 const ray=new T.Raycaster(new T.Vector3(...extras.eye),new T.Vector3(x,y,1).normalize());
 assert.equal(ray.intersectObjects(obstacles).length,0,'obstructed sightline '+x+','+y);
}
// Left half contains the donor dashboard and a tyre tile. Right half converts
// source specular/glossiness to the vehicle shader's paint, roughness and metal.
async function atlas(mask){
 const size=mask?512:1024;
 const a=await sharp(donorModel.images.atlas[mask?'orm':'color'].data).resize(size,size,{fit:'fill'}).removeAlpha().raw().toBuffer();
 const read=(name,w,h)=>sharp(src+'textures/car_'+name+'.png').resize(w,h,{fit:'fill'}).ensureAlpha().toColourspace('srgb').raw().toBuffer();
 const spec=await read('body_specularGlossiness',size,size),dif=await read('body_diffuse',size,size),ao=await read('body_occlusion',size,size);
 const rubber=await read('tire_normal',size/2,size/4);
 const b=Buffer.alloc(a.length);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,j=i*4;
  // The driven dash supplies animated gauges. Remove the donor's static
  // needles beneath them, retaining the separate navigation display.
  if(!mask&&x<size/4&&y>=3*size/4)a.set([6,22,34],i*3);
  const paint=spec[j+1]>spec[j]*1.32&&spec[j+1]>spec[j+2]*1.42;
  const metal=spec[j]>160&&spec[j+3]>120;
  const erase=(x/size<.232&&y/size>.132&&y/size<.242)||(x/size>.89&&y/size>.39&&y/size<.52);
  const light=.36+.64*ao[j]/255;
  if(mask)b.set(erase?[0,117,64]:paint?[255,62,101]:[0,metal?85:146,metal?168:27],i*3);
  else for(let c=0;c<3;c++)b[3*i+c]=Math.round(light*(erase?31:paint?249:Math.min(255,dif[j+c]+(metal?145:24))));
  if(x>=size/2&&y>=size/4&&y<size/2){
   const k=((y-size/4)*size/2+x-size/2)*4,v=Math.round(15+rubber[k]*.1+rubber[k+1]*.04);
   a.set(mask?[0,169,6]:[v,v,v+1],i*3);
  }
 }
 const data=Buffer.alloc(size*size*6);
 for(let y=0;y<size;y++)for(const [k,page] of [a,b].entries())page.copy(data,(2*y+k)*size*3,y*size*3,(y+1)*size*3);
 return {mime:'image/png',data:await sharp(data,{raw:{width:size*2,height:size,channels:3}}).png({palette:true,colours:256,dither:0}).toBuffer()};
}
const out=dir+'goblin.glb';
const bytes=await save(out,nodes,{color:await atlas(false),orm:await atlas(true)},{asset:cc,metalness:1});
console.log(out,bytes);assert(bytes<=10000000);
