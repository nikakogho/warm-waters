// node tools/crossover.mjs path/to/black-crossover-suv.glb [--install]
// Original from https://mint.gg/free-3d-models/download/black-crossover-suv
import './lib/manual-only.mjs';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import fs from 'node:fs';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {load,geometry,save} from './vehicles/lib.mjs';
import {reduce} from './vehicles/build-lada-distant.mjs';
const source=process.argv[2];
assert.equal(createHash('sha256').update(fs.readFileSync(source)).digest('hex'),'0738b8d73252fa7707531322337ddcf054263a43eb402c033fd51b0647f7fa0a');
const {pieces:[model,,tyre],images}=await load(source);
const cc='Black Crossover SUV, Mint, https://mint.gg/free-3d-models/black-crossover-suv CC0 1.0. Adapted scale, materials, wheels, glazing and cabin for Warm Water.';
const axle=[.801,.383,1.375,-1.375],helm=[.37,1.01,.416],eye=[.37,1.318,.016];
const profile={low:.797,high:.62,belt:1.14,rail:1.535,cowl:1.016,top:.20,back:-1.62,tail:-2.12};
const lenses=[[.646,.832,2.1,.137,.028],[.679,1.047,-2.103,.124,.042]];
// Split UVs by face. Two atlas regions reuse the original baked reflections,
// one remapped to a neutral finish and the other unchanged for wheels and trim.
const n=1536,block=n-64,paint=896;
const sourceMap=sharp(images[''].color.data);
const [raw,trim]=await Promise.all([paint,block-paint].map(w=>sourceMap.clone().resize(w,n,{fit:'fill'}).removeAlpha().raw().toBuffer()));
const color=Buffer.alloc(n*n*3),orm=Buffer.alloc(n*n*3);
const palette=[0xffffff,0x17191b,0x313740,0x626772,0x9fa5a9,0x58382b,0x865c43,0xb98559,0xa3191e,0xffbe62,0xf0ece0,0x365d66,0x1a2329,0x31647d,0x843638,0x979782];
const tile=k=>[(block+32)/n,(k+.5)/16];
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

for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 const k=(j*n+i)*3;
 if(i>=block){
  const t=Math.floor(j*16/n),h=palette[t];
  color.set([h>>16,h>>8&255,h&255],k);orm.set([t?0:255,t===4?90:175,t===4?140:15],k);
  continue
 }
 if(i>=paint){
  const off=(j*(block-paint)+i-paint)*3;
  color.set(trim.subarray(off,off+3),k);orm.set([0,145,43],k);continue
 }
 const off=(j*paint+i)*3,r=raw[off],g=raw[off+1],b=raw[off+2];
 const l=Math.min(255,105+Math.sqrt(g)*15);
 const a=clamp((r-g-4)/18);
 color.set([l+(r-l)*a,l+(g-l)*a,l+(b-l)*a],k);
 orm.set([255*(1-a),104,81],k)
}
const pic=async(data,size)=>({mime:'image/jpeg',data:await sharp(data,{raw:{width:n,height:n,channels:3}}).resize(size).jpeg({quality:92,chromaSubsampling:'4:4:4'}).toBuffer()});
let shell=model;
function extract(planes){
 const [rest,cut]=clip(shell,planes);shell=rest;return cut
}
function adapt(node,q,paintable=false){
 return {node,index:q.index,v:q.v.map(({p:[x,y,z],n:normal,t:[u,v]})=>({
  p:[x*2.36,(y+.34)*2.36,(z+.00985)*2.36],n:normal,
  t:[(paintable?u*paint:paint+u*(block-paint))/n,v]
 }))}
}
const both=[-1,1],body=[],wheel=[adapt('tyre',tyre)],cabin=[],rim=[];
const panes=[[extract([(x,y)=>y-.132,(x,y)=>.319-y,(x,y,z)=>z-.239+(y-.132)*1.23,
 (x,y)=>.329-(y-.132)*.53-Math.abs(x)])]];
const windows=side=>[[-.092,.291,0,-1.52],[-.457,-.144,.5,0],[-.625,-.495,1.16,.45]].map(([a,b,s,t])=>
 extract([x=>side*x-.24,x=>.355-side*x,(x,y,z)=>y-.145+.031*z,(x,y,z)=>.302-y+.157*Math.min(0,z+.22),
   (x,y,z)=>z-a-s*(y-.145),(x,y,z)=>b+t*(y-.145)-z]));
panes.push(windows(-1),[extract([(x,y)=>y-.151,(x,y)=>.244-y,(x,y,z)=>-.766-z,(x,y)=>.264-Math.abs(x)])],windows(1));
// Clip at panel boundaries instead of deciding by triangle centre. The
// underlying scan is coarser than the narrow lenses and the wheel arches.
const black=[];
const mask=(...planes)=>black.push(adapt('trim',extract(planes)));
mask((x,y)=>-.191-y);
mask((x,y,z)=>z-.903,(x,y)=>-.088-y,(x,y)=>.218-.7*(y+.088)-Math.abs(x));
mask((x,y,z)=>-.766-z,(x,y)=>y-.061,(x,y)=>.125-y);
for(const side of both){
 mask((x,y,z)=>z-.749,(x,y)=>y-.002,(x,y)=>.041-y,x=>side*x-.14);
 for(const a of [.572,-.592])mask(x=>side*x-.14,...Array.from({length:24},(_,j)=>{
  const t=Math.PI*j/12;
  return (x,y,z)=>.183-(y+.178)*Math.cos(t)-(z-a)*Math.sin(t)
 }))
}
body.push(adapt('body',shell,true),...black.filter(part=>part.index.length));
// Rounded cushions and instrument binnacles. The steering rim has its own pivot.
function add(set,g,k,x,y,z,rx=0,rz=0){
 if(!g.index){g.deleteAttribute('uv');g=mergeVertices(g,1e-5)}
 g.rotateZ(rz).rotateX(rx).translate(x,y,z);
 const {position:p,normal:m}=g.attributes;
 const v=Array.from({length:p.count},(_,i)=>({p:[p.getX(i),p.getY(i),p.getZ(i)],n:[m.getX(i),m.getY(i),m.getZ(i)],t:tile(k)}));
 if(!v.every(a=>a.p.every(Number.isFinite)))throw Error([k,x,y,z,rx,rz]);
 set.push({node:'trim',v,index:g.index?Array.from(g.index.array):v.map((_,i)=>i)})
}
function box(k,x,y,z,w,h,d,r=0,rx=0,rz=0,set=cabin){
 add(set,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),k,x,y,z,rx,rz)
}
const disk=(k,x,y,z,r,h,set=cabin)=>add(set,new T.CylinderGeometry(r,r,h,24),k,x,y,z,Math.PI/2);
box(1,0,.318,-.35,1.42,.055,2.24);
for(const s of both){
 const x=.37*s;
 box(2,.731*s,.818,-.45,.068,.565,2.22,.022);
 for(const z of [-.82,.07]){
  box(5,.692*s,.821,z,.032,.275,.713,.014);
  box(2,.659*s,.79,z,.102,.061,.536,.019);
  box(4,.666*s,.911,z+.135,.038,.028,.176,.01)
 }
 for(const z of [-.872,-.02]){
  box(1,x,.441,z,.48,.139,.414,.032);
  box(5,x,.523,z,.543,.133,.491,.052);
  box(5,x,.819,z-.214,.523,.634,.125,.057,.141);
  box(6,x,.816,z-.161,.403,.502,.048,.018,.141);
  for(let j=0;j<6;j++)box(5,x,.664+j*.057,z-.134+j*.008,.362,.006,.008);
  for(const r of both)box(4,x+r*.09,1.142,z-.268,.015,.12,.018);
  box(5,x,1.219,z-.277,.312,.186,.126,.043)
 }
}
box(1,0,.868,.836,1.415,.377,.433,.045);
box(2,0,.861,.642,1.403,.181,.093,.012);
box(4,0,.945,.59,1.366,.011,.023,.004);
box(5,0,.906,.59,1.371,.057,.016,.005);
box(1,0,.882,.555,.315,.412,.098,.029);
box(12,0,1.024,.52,.341,.154,.045,.014);
box(11,0,1.024,.495,.31,.123,.009);
for(let k=0;k<3;k++)box(3,0,.886+k*.016,.499,.234,.005,.013);
for(const x of [-.091,0,.091]){
 disk(4,x,.825,.502,.032,.03);disk(2,x,.825,.485,.026,.009);
 box(9,x,.838,.478,.004,.014,.004)
}
box(2,0,.541,.106,.171,.208,.869,.023);
box(4,0,.688,.219,.038,.13,.024,.008,-.128);
box(5,0,.751,.213,.066,.067,.078,.029);
box(1,.37,1.04,.635,.386,.176,.16,.035);
disk(2,.37,.983,.532,.045,.149);
add(rim,new T.TorusGeometry(.185,.016,10,48),1,0,0,0);
for(const a of [0,Math.PI/2,Math.PI])box(2,.104*Math.cos(a),-.104*Math.sin(a),0,.157,.041,.029,.012,0,-a,rim);
box(1,0,0,0,.151,.108,.067,.03,0,0,rim);
box(4,0,0,-.034,.05,.016,.005,.002,0,0,rim);
for(const part of rim)for(const v of part.v){
 const tilt=a=>new T.Vector3(...a).applyAxisAngle(new T.Vector3(1,0,0),.4);
 v.p=tilt(v.p).add(new T.Vector3(...helm)).toArray();v.n=tilt(v.n).toArray()
}

const glass={position:[],normal:[],uv:[],index:[]},panesEnd=[];
for(const set of panes){
 const m=await geometry(set.map(q=>adapt('glass',q)));
 assert.ok(m.index.length);
 const start=glass.position.length/3;
 glass.index.push(...m.index.map(i=>i+start));panesEnd.push(glass.index.length);
 for(const k of ['position','normal','uv'])glass[k].push(...m[k])
}
const extras={style:'crossover',profile,lenses,swatch:tile(0),eye,helm,axle,hip:[.37,.62,-.02],floor:.35,dials:[.37,1.07,.542,.83,.83],panesEnd};
const nodes=[{name:'body',mesh:await geometry(body),extras},{name:'glass',mesh:glass},
 {name:'wheel',mesh:await geometry(wheel)},{name:'cabin',mesh:await geometry(cabin)},{name:'helm',mesh:await geometry(rim)},
 {name:'distant',mesh:await reduce([...body,...cabin],4750,.092,true)},{name:'distantWheel',mesh:await reduce(wheel,332,.06,true)}];
for(const {mesh,name} of nodes){
 console.log(name,mesh.position.length/3,mesh.index.length/3);
 assert.ok(mesh.position.length/3<65536&&mesh.position.every(Number.isFinite))
}
// Collision-free forward view at the measured driver eye. The central
// windshield must be intact across both the horizon and the downhill line.
const visible=nodes.filter(o=>['body','helm','cabin','glass'].includes(o.name)).map(({name,mesh})=>{
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(mesh.position,3));g.setIndex(mesh.index);
 const m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));m.name=name;return m
});
for(const dx of [-.48,0,.245])for(const dy of [-.149,0,.21]){
 const ray=new T.Raycaster(new T.Vector3(...eye),new T.Vector3(dx,dy,1).normalize());
 assert.equal(ray.intersectObjects(visible)[0]?.object.name,'glass','blocked view at '+[dx,dy])
}
const path=process.argv.includes('--install')?'assets/vehicles/crossover.glb':'shots/asset-trials/crossover/crossover.glb';
const size=await save(path,nodes,{color:await pic(color,n),orm:await pic(orm,768)},{asset:cc,metalness:1});
assert.ok(size<10000000);console.log(path,size,extras);
