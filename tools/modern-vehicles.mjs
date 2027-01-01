// node tools/modern-vehicles.mjs --fetch --install  (without --install only writes ignored scratch files)
import './lib/manual-only.mjs';
import * as T from 'three';
import fs from 'node:fs';
import sharp from 'sharp';
import {createHash} from 'node:crypto';
import {load,geometry,save} from './vehicles/lib.mjs';
import {reduce} from './vehicles/build-lada-distant.mjs';
import assert from 'node:assert/strict';
const dir='shots/asset-trials/vehicles/modern/';
fs.mkdirSync(dir,{recursive:true});
const models=[
 ['silver-sedan-car','executive','2d8ddf500d0c52fba30eb434afc0cf8d1efec6136ce9acc344c4c94a64041e63'],
 ['black-suv','suv','e24fdf635985fabcd82afd75c2a5e21f001ca081b50ea0276272cdef4865b1dc']
];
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
function windows(suv){
 const [lo,hi]=suv?[.156,.341]:[.131,.262];
 const t=y=>(y-lo)/(hi-lo);
 const end=(a,b)=>y=>mix(a,b,t(y));
 const front=suv?end(.302,.135):end(.356,.135);
 const rear=suv?end(-.707,-.64):end(-.46,-.365);
 const width=suv?end(.309,.266):end(.29,.224);
 const height=[(x,y)=>y-lo,(x,y)=>hi-y];
 return [
  [...height,(x,y,z)=>z-front(y),(x,y)=>width(y)-x,(x,y)=>width(y)+x],
  [(x,y)=>y-(suv?.194:.176),(x,y)=>(suv?.325:.253)-y,(x,y,z)=>(suv?-.75:-.48)-z,(x,y)=>(suv?.254:.213)-x,(x,y)=>(suv?.254:.213)+x],
  ...[-1,1].map(side=>[...height,x=>side*x-.201,(x,y,z)=>front(y)-(suv?.047:.085)-z,(x,y,z)=>z-rear(y),...(suv?[]:[(x,y,z)=>.584-y+z])])
 ];
}
// The original UV islands cross the lamp and grille profiles. Paint the
// simplified shell in four projections, sharing the left and right livery.
const charts=[[0,0,1024,385],[0,390,440,380],[446,390,440,380],[0,775,1024,249],[891,395,130,130]];
function uv(chart,x,y,z){
 const [X,Y,W,H]=charts[chart];
 const u=chart===0||chart===3?.5-z/2:chart===4?.5-z*2.2:x+.5;
 const v=chart===3?.5-x:chart===4?.5-y*2.2:.5-y;
 return [(X+2+clamp(u)*(W-4))/1024,(Y+2+clamp(v)*(H-4))/1024];
}
function mapBody(g,scale,lift){
 const out={position:[],normal:[],index:[],uv:[]},ids=new Map();
 for(let i=0;i<g.index.length;i+=3){
  const tri=g.index.slice(i,i+3),p=tri.map(j=>g.position.slice(3*j,3*j+3).map((x,k)=>x/scale[k]-(k===1?lift:0)));
  const [x,y,z]=p[0].map((_,k)=>(p[0][k]+p[1][k]+p[2][k])/3);
  const a=Math.abs(x),chart=(a>(lift>.4?.262:.226)&&Math.abs(z)<.79||a>.35)?0:z>.785?1:z<-.79?2:
   y>(lift>.4?.152:.103)&&((z>.11&&z<(lift>.4?.445:.428)&&y<(lift>.4?.356:.278))||(z<-.423&&y<(lift>.4?.35:.286)))?(z>0?1:2):3;
  for(const [j,k] of tri.entries()){
   const id=k*4+chart;
   if(!ids.has(id)){
    ids.set(id,ids.size);out.position.push(...g.position.slice(k*3,k*3+3));out.normal.push(...g.normal.slice(k*3,k*3+3));out.uv.push(...uv(chart,...p[j]));
   }
   out.index.push(ids.get(id))
  }
 }
 return out
}
function atlas(raw,suv){
 const data=raw.data,mask=Buffer.alloc(1024*1024*3),hi=suv?.352:.276,lo=suv?.164:.112;
 for(const [chart,[X,Y,W,H]] of charts.entries())for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const u=(i-2)/(W-4),v=(j-2)/(H-4),x=Math.abs(u-.5),z=1-2*u,y=.5-v;
  const k=((Y+j)*1024+X+i)*3;
  const set=(rgb,paint=0,rough=115,metal=110)=>{data.set(rgb,k);mask.set([paint,rough,metal],k)};
  const gray=n=>[n,n,n],steel=[147,157,165],dark=[25,30,34],edge=[67,76,89],white=[226,236,241];
  const a=Math.round(140+90*clamp((y+.2)*3.2));
  set(gray(chart===3?230:a),255,93,96);
  if(chart===4){
   const r=Math.hypot(u-.5,v-.5),ang=Math.atan2(v-.5,u-.5);
   const spoke=Math.abs(Math.sin((suv?6:5)*ang+r*1.9));
   set(r>.32?dark:r>.292?steel:r<.049?edge:r<.075?steel:spoke<.22?white:spoke<.42?steel:[36,40,44]);continue
  }
  if(chart===3)continue;
  const t=clamp((y-lo)/(hi-lo)),sky=[27+34*t,39+36*t,49+39*t].map(Math.round);
  if(chart===0){
   const front=suv?mix(.355,.16,t):mix(.316,.085,t),back=suv?mix(-.707,-.653,t):mix(-.501,-.39,t);
   if(y>=lo-.006&&y<=hi+.005&&z>=back-.008&&z<=front+.008){
    const rim=Math.min(y-lo,hi-y,front-z,z-back);
    set(rim<-.002?steel:rim<.009||Math.abs(z+.076)<.018||suv&&Math.abs(z+.398)<.014?dark:sky,0,66,140);
    continue
   }
   if(suv&&y>.367)continue
   const sill=suv?-.129:-.173;
   if(y<sill){set(y>sill-.012?steel:dark);continue}
   if(y<lo&&y>sill&&Math.min(Math.abs(z-.34),Math.abs(z+.074),Math.abs(z+(suv?.51:.488)))<.0028)set([62,67,76],95);
   const handle=Math.min(Math.abs(z-.019),Math.abs(z+.375)),h=Math.abs(y-(suv?.086:.05));
   if(handle<.048&&h<.014)set(h<.007?steel:dark);
   if(Math.abs(y-lo+.03)<.003)set([172,176,183],200);
   if(z<-.804&&y>(suv?.062:.018)&&y<(suv?.167:.086))set([155,21,14]);
   if(z>.776&&Math.abs(y-(suv?.065:.011))<.024)set([201,135,56]);
   continue
  }
  const back=chart===2,glassBase=back?(suv?.182:.157):lo;
  if(y>glassBase+.002&&y<hi-.006&&x<mix(suv?.324:.296,suv?.261:.229,t)){
   set(y-glassBase<.008||y>hi-.011?dark:sky,0,68,130);continue
  }
  const gy=suv?.029:-.029,gw=suv?.203:.17,gh=suv?.068:.047;
  const grille=Math.max((x+.08*(gy-y))/gw,Math.abs(y-gy)/gh);
  if(!back&&grille<1.04){set(grille>.94?steel:(suv?(y+.12)%.024<.006:x%.014<.004)?[79,86,91]:[17,21,27],0,75,188);continue}
  if(!back&&x>gw&&x<.35&&Math.abs(y-gy-.021-(x-gw)*.108)<.031){
   const dy=y-gy-.021-(x-gw)*.108;
   set(dy>.017?white:dy<-.022?dark:x>.322?[205,134,62]:[119,135,149],0,55,100);continue
  }
  const ry=suv?.112:.055;
  if(back&&x>.194&&x<.352&&Math.abs(y-ry)<.036){set(y>ry+.012?[236,43,25]:[115,15,19],0,70,15);continue}
  if(!back&&Math.abs(y-gy+.123)<.04&&x<.33)set(x<.185||x>.24?dark:edge);
  if(back&&y<(suv?-.133:-.166))set(dark);
  if(back&&Math.abs(y-ry+.041)<.007&&x<.201)set(steel);
  const py=back?(suv?.012:.024):gy-.116;
  if(Math.abs(y-py)<.027&&x<.1)set(x>.095?[41,80,147]:x<.09&&x%.025<.01&&Math.abs(y-py)<.012?[39,45,52]:[215,218,214]);
 }
 return mask;
}
for(const [slug,id,hash] of models){
 const suv=id==='suv',file=dir+slug+'.glb';
 if(!fs.existsSync(file)&&process.argv.includes('--fetch')){
  const r=await fetch('https://mint.gg/free-3d-models/download/'+slug);
  if(!r.ok)throw Error('Mint response '+r.status);
  fs.writeFileSync(file,Buffer.from(await r.arrayBuffer()))
 }
 assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),hash);
 const {pieces}=await load(file);
 const [body,...wheels]=pieces.sort((a,b)=>b.tris-a.tris);
 assert.equal(wheels.length,4);
 const raw={data:Buffer.alloc(1024*1024*3)};
 const mask=atlas(raw,suv);
 const pic=async(data,size)=>({mime:'image/jpeg',data:await sharp(data,{raw:{width:1024,height:1024,channels:3}}).resize(size).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toBuffer()});

 const v=suv?[2.18,2.06,2.21]:[2.38,2.40,2.21],lift=suv?.416:.313;
 const ax=suv?[.745,.377,1.287,-1.18]:[.744,.344,1.332,-1.19];
 // Fit the bonnet to the common driver's eye. Keep the high roof,
 // wheel arches and axle heights while lowering the forward sight line.
 const transform=([x,y,z])=>[x*v[0],(y+lift)*v[1]-(suv?.155*clamp((z-.02)/.24)*clamp((.36-y)/.14)*clamp((y+.025)/.18):0),z*v[2]];
 const adapt=q=>({...q,v:q.v.map(a=>({...a,p:transform(a.p)}))});
 const mesh=async(p,target,error=.04)=>reduce([adapt(p)],target,error,target===1380);
 const sealed=await mesh(body,3400),far=await mesh(body,1380,.1);
 let shell=body;const glass=[];
 for(const planes of windows(suv)){
  const [outside,pane]=clip(shell,planes);
  shell=outside;glass.push(pane);
 }
 const open=await mesh(shell,5600,.018),panes=await geometry(glass.map(adapt));
 // Profile in units of tyre radius. Planar wheel atlas stays sharp as the wheel spins.
 const r=ax[1];
 const contour=[[0,-.29],[.87,-.29],[.993,-.21],[1,.22],[.935,.29],[.7,.30],[.655,.317],[.6,.235],[.3,.279],[.14,.32],[0,.32]];
 const g=new T.LatheGeometry(contour.map(([rad,a])=>new T.Vector2(rad*r,a*r)),28).rotateZ(-Math.PI/2);
 const tyre={position:[],normal:[],uv:[],index:Array.from(g.index.array)};
 for(let i=0;i<g.attributes.position.count;i++){
  const point=new T.Vector3().fromBufferAttribute(g.attributes.position,i);
  tyre.uv.push(...uv(4,0,point.y/(r*4.65),point.z/(r*4.65)));
  tyre.position.push(...point.add(new T.Vector3(...ax.slice(0,3))).toArray());
  tyre.normal.push(...new T.Vector3().fromBufferAttribute(g.attributes.normal,i).toArray());
 }
 // A white paint swatch for the shared cabin, dark matte paint for distant wheels.
 for(let y=541;y<599;y++)for(let x=910;x<970;x++){
  const offset=(y*1024+x)*3;
  raw.data.set([255,255,255],offset);mask.set([255,200,0],offset)
 }
 const extras={axle:ax,style:id,swatch:[940/1024,570/1024]};
 const color=await pic(raw.data,1024),orm=await pic(mask,512);
 const path=(process.argv.includes('--install')?'assets/vehicles/':dir)+id+'.glb';
 const bytes=await save(path,[{name:'body',mesh:mapBody(open,v,lift),extras},{name:'near',mesh:mapBody(sealed,v,lift)},{name:'far',mesh:mapBody(far,v,lift)},{name:'glass',mesh:panes},{name:'wheel',mesh:tyre}],{color,orm},{asset:'Mint '+slug+' https://mint.gg/free-3d-models/'+slug+' CC0 1.0. Modified scale, topology, glass and trim.',metalness:1});
 console.log(id,bytes,'textures',color.data.length,orm.data.length,'panes',panes.tris);
}
