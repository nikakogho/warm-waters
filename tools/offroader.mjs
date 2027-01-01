// node tools/offroader.mjs path/to/lifted-suv.glb [--install]
// Original from https://mint.gg/free-3d-models/download/lifted-suv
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
assert.equal(createHash('sha256').update(fs.readFileSync(source)).digest('hex'),'09e9be1f25543e549da3a7a6c91b8bd3953a4f4e2ff543b9803d2e254a408977');
const {pieces:[model],images}=await load(source);
const cc='Lifted SUV, Mint, https://mint.gg/free-3d-models/lifted-suv CC0 1.0. Adapted scale, materials, wheels, glazing and cabin for Warm Water.';
const axle=[.755,.457,1.27,-1.27],helm=[.34,1.295,.425],eye=[.34,1.675,.04];
const profile={low:.695,high:.613,belt:1.44,rail:1.863,cowl:.71,top:.411,back:-1.69,tail:-1.91};
const lenses=[[.55,1.119,1.824,.078,.074],[.63,1.25,-2.035,.075,.14]];
// Isolate blue panels in the paint channel, reserving a strip for trim.
const n=1536,block=n-128;
const raw=await sharp(images[''].color.data).resize(block,n,{fit:'fill'}).removeAlpha().raw().toBuffer();
const color=Buffer.alloc(n*n*3),orm=Buffer.alloc(n*n*3);
const palette=[0xffffff,0x17191b,0x313740,0x626772,0x9fa5a9,0x58382b,0x865c43,0xb98559,0xa3191e,0xffbe62,0xf0ece0,0x365d66,0x1a2329,0x31647d,0x843638,0x979782];
const tile=k=>[(block+64)/n,(k+.5)/16];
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
 const off=(j*block+i)*3,r=raw[off],g=raw[off+1],b=raw[off+2];
 const a=clamp((b-r-10)/15)*clamp((g-r-2)/8)*clamp((b-60)/45),l=Math.min(255,b*1.14);
 color.set([r+a*(l-r),g+a*(l-g),b+a*(l-b)],k);
 orm.set([255*a,166-67*a,26+73*a],k)
}
const pic=async(data,size)=>({mime:'image/jpeg',data:await sharp(data,{raw:{width:n,height:n,channels:3}}).resize(size).jpeg({quality:92,chromaSubsampling:'4:4:4'}).toBuffer()});
let shell=model;
function extract(planes){
 const [rest,cut]=clip(shell,planes);shell=rest;return cut
}
function adapt(name,q,transform=([x,y,z])=>[2.08*x,(y+.468)*2.16,(z-.01)*2.19]){
 return {node:name,index:q.index,v:q.v.map(v=>({p:transform(v.p),n:v.n,t:[v.t[0]*block/n,v.t[1]]}))}
}
const both=[-1,1],body=[],wheel=[],cabin=[],rim=[];
for(const side of both)for(const z0 of [.589,-.569]){
 const tyre=extract([x=>side*x-.263,...Array.from({length:20},(_,i)=>{
  const a=i*Math.PI/10;
  return (x,y,z)=>.222-Math.cos(a)*(y+.257)-Math.sin(a)*(z-z0)
 })]);
 if(side>0&&z0>0)wheel.push(adapt('tyre',tyre,([x,y,z])=>[.755+(x-.366)*1.94,.457+(y+.257)*2.163,1.27+(z-z0)*2.16]))
}
const front=(x,y,z)=>z-.327+(y-.209)*.87;
const panes=[[extract([(x,y)=>y-.212,(x,y)=>.378-y,front,(x,y)=>.306-(y-.212)*.145-Math.abs(x)])]];
const windows=side=>[[-.024,.285,0,-.84],[-.384,-.094,.24,0],[-.779,-.487,.30,.25]].map(([a,b,s,t])=>
 extract([x=>side*x-.25,x=>.342-side*x,(x,y)=>y-.204,(x,y)=>.369-y,
   (x,y,z)=>z-a-s*(y-.204),(x,y,z)=>b+t*(y-.204)-z]));
panes.push(windows(-1),[extract([(x,y)=>y-.211,(x,y)=>.368-y,(x,y,z)=>-.793-z,(x,y)=>.27-(y-.211)*.18-Math.abs(x)])],windows(1));
body.push(adapt('body',shell));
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
box(1,0,.675,-.51,1.38,.055,2.62);
box(2,0,1.878,-.64,1.22,.048,1.97,.015);
for(const s of both){
 const x=.34*s;
 box(2,.676*s,1.074,-.45,.064,.70,2.28,.022);
 for(const z of [-.82,.092]){
  box(5,.64*s,1.122,z,.028,.292,.722,.012);
  box(3,.601*s,1.12,z,.09,.071,.516,.024);
  box(4,.615*s,1.245,z+.146,.043,.031,.14,.011)
 }
 for(const z of [-.865,-.02]){
  box(1,x,.816,z,.47,.21,.44,.034);
  box(6,x,.95,z,.538,.118,.54,.052);
  box(5,x,1.231,z-.226,.54,.65,.142,.066,.141);
  box(6,x,1.225,z-.162,.398,.531,.055,.024,.141);
  for(let j=0;j<6;j++)box(5,x,1.087+j*.057,z-.123+j*.008,.344,.009,.009);
  for(const r of both)box(4,x+r*.09,1.573,z-.269,.017,.127,.018);
  box(6,x,1.65,z-.277,.293,.193,.127,.043)
 }
 // Rear lenses on the otherwise unlit tailgate.
 box(1,.63*s,1.246,-1.964,.165,.324,.117,.024,0,0,body);
 box(8,.63*s,1.246,-2.023,.144,.301,.025,.011,0,0,body);
 box(9,.63*s,1.319,-2.039,.144,.043,.011,0,0,0,body)
}
add(wheel,new T.CylinderGeometry(.141,.141,.034,32).rotateZ(Math.PI/2),1,.567,.457,1.27);
box(1,0,1.216,.774,1.32,.375,.396,.048);
box(2,0,1.136,.579,1.308,.225,.064,.019);
box(5,0,1.26,.547,1.277,.063,.022,.009);
box(4,-.326,1.169,.542,.138,.018,.024,.006);
box(1,0,1.096,.512,.285,.456,.092,.03);
box(12,0,1.272,.46,.243,.071,.03,.009);
for(let k=0;k<4;k++)box(3,0,1.247+k*.016,.443,.228,.004,.014);
for(const x of [-.084,0,.084]){
 disk(4,x,1.156,.456,.034,.036);disk(2,x,1.156,.434,.027,.014);
 box(9,x,1.172,.425,.004,.014,.004)
}
box(1,0,.84,.16,.17,.214,.921,.025);
box(4,0,1.047,.265,.018,.24,.023,.004,-.114);
box(6,0,1.15,.251,.064,.07,.064,.029);
// Two deeply set analogue dials, with amber majors and separate needles.
box(1,.34,1.349,.601,.459,.186,.158,.054);
for(const side of both){
 const x=.34+side*.094,y=1.343;
 disk(4,x,y,.521,.088,.03);disk(12,x,y,.503,.081,.016);
 for(let i=0;i<=32;i++){
  const t=-2.35+i*4.7/32;
  box(i%4?10:9,x+.07*Math.sin(t),y+.07*Math.cos(t),.494,.003,.014-(i%4?.007:0),.002,0,0,-t)
 }
 const a=side>0?1.1:-1.7;
 box(9,x+.029*Math.sin(a),y+.029*Math.cos(a),.491,.004,.065,.003,0,0,-a);
 disk(3,x,y,.49,.01,.008)
}
disk(2,.34,1.262,.511,.044,.134);
add(rim,new T.TorusGeometry(.177,.017,10,48),1,0,0,0);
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
const extras={style:'offroader',profile,lenses,swatch:tile(0),eye,helm,axle,hip:[.34,1.055,-.017],floor:.698,panesEnd};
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
for(const dx of [-.55,0,.3])for(const dy of [-.2,0,.25]){
 const ray=new T.Raycaster(new T.Vector3(...eye),new T.Vector3(dx,dy,1).normalize());
 assert.equal(ray.intersectObjects(visible)[0]?.object.name,'glass','blocked view at '+[dx,dy])
}
const path=process.argv.includes('--install')?'assets/vehicles/offroader.glb':'shots/asset-trials/vehicles/offroader/offroader.glb';
const size=await save(path,nodes,{color:await pic(color,n),orm:await pic(orm,768)},{asset:cc,metalness:1});
assert.ok(size<10000000);console.log(path,size,extras);
