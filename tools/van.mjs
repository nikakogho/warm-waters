// White Delivery Van, Mint CC0. node tools/van.mjs --fetch [--install]
import './lib/manual-only.mjs';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {load,save} from './vehicles/lib.mjs';
import {reduce} from './vehicles/build-lada-distant.mjs';
const dir='shots/asset-trials/van/',file=dir+'van.glb';
fs.mkdirSync(dir,{recursive:true});
if(!fs.existsSync(file)&&process.argv.includes('--fetch')){
 const response=await fetch('https://mint.gg/free-3d-models/download/white-delivery-van');
 assert.ok(response.ok);fs.writeFileSync(file,Buffer.from(await response.arrayBuffer()));
}
assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),'c3ee05226957ba82ae948b67933f40a586e00145b873397116b0ccf344b3828e');
const {pieces,images}=await load(file);
const mix=(a,b,t)=>a+(b-a)*t;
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
const axle=[.736,.325,1.56,-1.56],eye=[.428,1.57,.924],helm=[.428,1.26,1.362],hip=[.428,.86,.924];
const fit=([x,y,z])=>[2.56*x,2.56*(y+.452),(z-.027)*3.12/1.232];
// The source is a single solid shell, one rear wheel welded on, three free.
let [shell]=pieces;
const tread=Array.from({length:20},(_,i)=>{
 const a=i*Math.PI/10;
 return (x,y,z)=>.133-(y+.326)*Math.cos(a)-(z+.589)*Math.sin(a);
});
[shell]=clip(shell,[x=>x-.216,...tread]);
const front=[(x,y)=>y-.028,(x,y)=>.244-y,(x,y,z)=>z-.581+y,
 (x,y)=>.3-.116*y-x,(x,y)=>.3-.116*y+x];
const side=k=>[x=>k*x-.195,x=>.333-k*x,(x,y,z)=>y-.086+.176*z,
 (x,y,z)=>.269-y-.067*z,(x,y,z)=>.637-y-z,(x,y,z)=>z-.296+.154*y];
const rear=[(x,y)=>y-.064,(x,y)=>.222-y,(x,y,z)=>-.82-z,x=>x+.27,x=>.27-x];
const panes={position:[],normal:[],uv:[],index:[]},panesEnd=[];
const adapt=q=>({...q,v:q.v.map(a=>({...a,p:fit(a.p),t:[a.t[0],a.t[1]*.9375]}))});
for(const planes of [front,side(-1),rear,side(1)]){
 const [solid,glass]=clip(shell,planes);shell=solid;
 const piece=await reduce([adapt(glass)],Math.min(460,glass.index.length/3),.02,true),start=panes.position.length/3;
 panes.index.push(...piece.index.map(k=>k+start));panesEnd.push(panes.index.length);
 for(const key of ['position','normal','uv'])panes[key].push(...piece[key]);
}
// The fourth, welded wheel is replaced by a copy of the independent front wheel.
const wheel=adapt(pieces.find(p=>p.mid[0]>0&&p.mid[2]>0));
const body=[adapt(shell)],cabin=[],rim=[];
const palette=[0xffffff,0x25252b,0x4b4950,0x17191b,0x8e969e,0x594743,0xdee4d6,0x273440,0xc9482d,0xebae63,0x3187b9,0x433b36,0xb7ab97,0x586372,0x1d3947,0x876147];
const tint=k=>[(k+.5)/16,.96875];
function add(g,k,to=cabin){
 const {position:p,normal:n}=g.attributes;
 const v=Array.from({length:p.count},(_,i)=>({p:[p.getX(i),p.getY(i),p.getZ(i)],n:[n.getX(i),n.getY(i),n.getZ(i)],t:tint(k)}));
 to.push({v,index:g.index?[...g.index.array]:v.map((_,i)=>i)});
}
const box=(x,y,z,w,h,d,k,r=0,tilt=0,to)=>add((r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)).rotateX(tilt).translate(x,y,z),k,to);
const rod=(x,y,z,r,h,k)=>add(new T.CylinderGeometry(r,r,h,14).rotateX(Math.PI/2).translate(x,y,z),k);
// Load bay, ridged metal side lining and plywood bed.
box(0,.47,0,1.072,.06,4.1,1);
box(0,.47,.33,1.523,.06,1.86,1);
box(0,.572,-.97,1.12,.09,2.73,11);
box(0,2.074,-.82,1.30,.039,2.72,12);
for(const k of [-1,1]){
 box(k*.702,1.301,-.916,.044,1.237,2.751,2);
 for(const z of [-1.95,-1.38,-.81,-.24,.33])box(k*.673,1.316,z,.06,1.294,.09,1);
 for(const y of [.83,1.43])box(k*.636,y,-.94,.03,.062,2.75,4);
 box(k*.65,.745,-1.56,.22,.17,.89,1,.065);
 for(let i=0;i<6;i++)box(k*(.04+i*.092),.618,-.97,.011,.006,2.705,5);
 // Door cards, grab handles, seats, bolsters and stitched headrests.
 box(k*.748,.806,1.093,.041,.596,.916,1);
 box(k*.688,.961,1.05,.113,.074,.343,2,.026);
 box(k*.686,1.062,1.104,.065,.042,.121,4);
 const x=k*.428;
 box(x,.612,.942,.391,.246,.412,3);
 box(x,.769,1.045,.555,.158,.512,2,.063);
 box(x,1.113,.736,.506,.689,.161,2,.07,-.104);
 box(x,1.105,.817,.346,.508,.049,13,.023,-.104);
 for(const sign of [-1,1]){
  box(x+sign*.208,1.115,.802,.104,.59,.132,1,.045,-.104);
  box(x+sign*.091,1.473,.691,.024,.135,.024,4);
 }
 box(x,1.542,.692,.329,.183,.138,2,.052);
 box(x-k*.302,.853,.853,.05,.099,.075,3);
 box(x-k*.302,.906,.853,.045,.013,.066,8);
}
// Cowl, instrument binnacle, glove box, heater controls and narrow vents.
box(0,1.023,1.543,1.46,.351,.34,2,.059);
box(0,1.177,1.548,1.455,.079,.34,1,.036);
box(.428,1.207,1.487,.468,.156,.187,1,.046);
for(const x of [.331,.512]){
 rod(x,1.21,1.386,.076,.018,4);
 rod(x,1.21,1.376,.066,.008,3);
 for(let i=0;i<12;i++){
  const a=2.4-i*.44;
  box(x+.053*Math.sin(a),1.21+.053*Math.cos(a),1.371,.005,.006,.003,6);
 }
 box(x-.017,1.225,1.368,.039,.005,.004,8);
}
for(const x of [-.607,-.067,.075,.653]){
 box(x,1.099,1.365,.114,.068,.022,3);
 for(let i=-1;i<=1;i++)box(x,1.099+.015*i,1.351,.102,.004,.008,4);
}
box(-.349,1.025,1.37,.405,.197,.018,1);
box(-.349,1.069,1.358,.108,.021,.021,4);
box(0,.951,1.346,.26,.183,.091,3);
box(0,1,1.298,.223,.052,.016,14);
box(.047,1,1.287,.064,.017,.011,9);
for(const x of [-.081,0,.081])rod(x,.915,1.291,.027,.048,4);
box(0,.846,1.249,.117,.074,.238,2,.021);
box(0,.887,1.16,.063,.083,.064,3,.027);
// Wheel is a separate node and shares the game's steering axis.
rod(.428,1.232,1.4,.046,.115,1);
const steering=(g,k)=>add(g.rotateX(.39).translate(...helm),k,rim);
steering(new T.TorusGeometry(.178,.019,10,40),1);
for(const a of [-.164,Math.PI+.164,-Math.PI/2]){
 steering(new T.BoxGeometry(.147,.031,.022).translate(.096,0,0).rotateZ(a),2);
 steering(new T.BoxGeometry(.105,.008,.004).translate(.099,0,-.014).rotateZ(a),4);
}
steering(new RoundedBoxGeometry(.157,.116,.074,1,.03),1);
steering(new T.BoxGeometry(.036,.009,.007).translate(0,.014,-.038),4);
// Cargo doors. Single rear sight port above the split, latch on the right.
box(0,.889,-2.378,1.416,.768,.041,2);
box(0,1.898,-2.232,.031,.309,.024,1);
box(0,.926,-2.421,.012,.754,.037,1,0,0,body);
box(0,1.897,-2.372,.012,.306,.035,1,.003,.106,body);
for(const k of [-1,1]){
 box(k*.768,.942,-2.445,.089,.284,.024,8,.011,0,body);
 box(k*.768,.91,-2.461,.079,.052,.015,6,.006,0,body);
}
box(0,.618,-2.462,.526,.131,.018,6,0,0,body);
box(.239,.618,-2.475,.039,.118,.011,10,0,0,body);
for(let j=-4;j<=4;j++){
 if(Math.abs(j)===2)continue;
 box(j*.045,.618,-2.474,.022,.054,.008,1,0,0,body);
}
// White body paint mask plus an atlas foot with matte cabin finishes.
const img=await sharp(images[''].color.data).resize(2048,1920,{fit:'fill'}).removeAlpha().raw().toBuffer();
const color=Buffer.alloc(2048*2048*3),orm=Buffer.alloc(color.length);
img.copy(color);
for(let i=0;i<img.length;i+=3){
 const a=Math.min(img[i],img[i+1],img[i+2]);
 orm[i]=Math.max(0,Math.min(255,(a-132)*4));orm[i+1]=a>145?97:185;orm[i+2]=a>145?64:25;
}
for(let i=img.length;i<color.length;i+=3){
 const k=((i/3)%2048)>>7,v=palette[k];
 color[i]=v>>16;color[i+1]=v>>8;color[i+2]=v;
 orm[i]=k===0?255:0;orm[i+1]=k===4?78:185;orm[i+2]=k===4?168:9;
}
const pic=async(data,size)=>({mime:'image/jpeg',data:await sharp(data,{raw:{width:2048,height:2048,channels:3}}).resize(size).jpeg({quality:92,chromaSubsampling:'4:4:4'}).toBuffer()});
const profile={low:.756,high:.696,belt:1.224,rail:1.778,cowl:1.65,top:1.107,back:-2.395,tail:-2.41};
const lenses=[[.616,.848,2.24,.17,.12],[.753,.947,-2.45,.11,.16]];
const extras={style:'van',axle,swatch:tint(0),eye,helm,hip,floor:.5,profile,lenses};
const nodes=[{name:'glass',mesh:panes,extras:{panesEnd}}];
for(const [name,set,target] of [['body',body,17800],['wheel',[wheel],1050],['cabin',cabin,9200],['helm',rim,1150],['distant',[...body,...cabin],4800],['distantWheel',[wheel],260]]){
 const mesh=await reduce(set,Math.min(target,set.reduce((n,p)=>n+p.index.length/3,0)),.065,true);
 assert.ok(mesh.position.length/3<65536);
 nodes.push({name,mesh,extras:name==='body'?extras:undefined});
}
const out=process.argv.includes('--install')?'assets/vehicles/van.glb':dir+'delivery.glb';
const source='Mint, White Delivery Van https://mint.gg/free-3d-models/white-delivery-van CC0 1.0. Adapted for game, new glass, cabin, steering, LOD and paint.';
console.log(out,await save(out,nodes,{color:await pic(color,1024),orm:await pic(orm,512)},{asset:source,metalness:1}));





