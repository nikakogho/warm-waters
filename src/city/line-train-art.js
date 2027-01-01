// Under the Line. Local x follows the rails, y=0 at the rail heads.
import * as T from 'three';
import {goodsBatch} from './goods-batch.js';
import {mountR46} from './line-r46.js';

export const TRAIN=Object.freeze({length:54,width:2.8,height:3.65});
const half=Math.PI/2,ink=0x101921,black=0x090e14,steel=0x65757b,blue=0x135065;
const cream=0xb1ac94,gold=0xe1a745,lit=0xfff1b3;

// A moving hazard must remain visible on a failed or late asset read.
// Only build this proxy on demand after the five-second warning.
function emergencyShell(){
 const b=goodsBatch(false),{box}=b;
 box(0,1.41,0,17.67,.94,2.69,blue);
 box(0,2.39,0,17.64,1.09,2.568,ink);
 box(0,3.125,0,17.67,.399,2.695,cream);
 box(0,3.389,0,17.65,.136,2.442,steel);
 box(0,3.54,0,17.59,.179,1.99,0x414c51);
 box(0,.86,0,17.62,.202,2.62,ink);
 box(0,.57,0,8.2,.496,1.91,black);
 for(const k of [-1,1]){
  box(k*5.97,.592,0,3.45,.284,1.64,0x252f33);
  box(k*5.97,.699,0,2.51,.17,1.91,steel);
  box(k*8.84,2.355,0,.052,1.26,2.59,ink);
  for(const j of [-1,1]){
   box(k*8.876,2.476,j*.638,.042,.895,1.17,0x334551);
   box(k*8.901,2.762,j*.638,.017,.039,1.17,steel);
   box(k*8.92,2.24,j*.637,.025,.031,.95,black);
   box(k*8.836,1.71,j*.656,.068,.113,1.311,gold);
   box(k*8.836,1.322,j*.918,.097,.32,.598,ink);
   box(k*8.833,2.192,j*1.288,.092,2.474,.111,0x345565)
  }
  box(k*8.848,3.113,0,.046,.258,1.56,black);
  for(let i=-6;i<=6;i++)box(k*8.881,3.111,.097*i,.026,.099,.063,gold);
  box(0,1.75,k*1.355,17.62,.103,.027,gold);
  box(0,2.978,k*1.359,17.62,.085,.029,blue);
  box(0,3.383,k*1.239,17.609,.271,.178,steel,-k*.63);
  for(let n=0;n<4;n++)box(0,1.04+n*.143,k*1.36,17.62,.029,.033,0x0c3543);
  for(const x of [-7.724,-4.054,-1.963,1.963,4.054,7.724]){
   const w=Math.abs(x)>7?1.83:1.929;
   box(x,2.398,k*1.294,w,1.064,.047,black);
   box(x,2.416,k*1.326,w-.121,.861,.022,0xb8bea3);
   box(x,2.444,k*1.34,w-.126,.719,.01,0x617e80);
   box(x,2.784,k*1.347,w-.138,.048,.015,lit);
   box(x,2.622,k*1.348,w-.118,.035,.021,ink);
   box(x+.256,2.413,k*1.354,.032,.857,.022,steel);
   box(x-w*.5,2.407,k*1.325,.123,1.076,.089,cream);
   if(x*k>0||Math.abs(x)>6){
    const px=x-.27*k;
    box(px,2.163,k*1.351,.398,.231,.018,0x2f454c);
    b.add(new T.SphereGeometry(.118,6,4).scale(1,1,.14),px,2.349,k*1.354,0x31464c)
   }
  }
  for(const x of [-5.98,0,5.98]){
   box(x,2.014,k*1.344,1.65,2.029,.057,ink);
   for(const j of [-1,1]){
    const a=x+.397*j;
    box(a,2.003,k*1.379,.756,1.954,.025,0x186478);
    box(a,2.397,k*1.395,.64,.98,.009,ink);
    box(a,2.395,k*1.399,.531,.823,.001,0x819b91);
    box(a,1.75,k*1.396,.734,.1,.006,gold);
    box(a,1.352,k*1.396,.564,.43,.006,0x16485b)
   }
  }
 }
 return b.finish()
}
function plates(){
 const b=goodsBatch(false);
 for(const x of [-18,0,18])for(const k of [-1,1]){
  b.box(x+k*8.666,.641,0,.476,.173,.212,0x302925);
  b.box(x+k*8.912,.641,0,.171,.242,.416,0x443832);
  for(const j of [-1,1])b.box(x+k*8.931,.641,j*.104,.119,.269,.064,steel)
 }
 for(const j of [-1,1])for(let i=0;i<3;i++)for(const u of [-1,1]){
  const x=(i-1)*18+u*4;
  b.box(x,1.398,j*1.353,1.01,.765,.086,ink);
  for(const k of [-1,1]){
   b.box(x,1.398+k*.36,j*1.397,.959,.014,.003,steel);
   b.box(x+k*.477,1.398,j*1.397,.013,.728,.003,steel)
  }
  const shape=i===0?new T.CircleGeometry(.3,24):i===1?new T.CircleGeometry(.362,3,half):new T.PlaneGeometry(.536,.536);
  b.add(shape,x,i===1?1.333:1.398,j*1.399,[0xffcc49,0xff682d,0x72d5ff][i],0,j<0?Math.PI:0)
 }
 return b.finish()
}
export function wheel(){
 const b=goodsBatch(false);
 for(const [r,w,c] of [[.376,.128,steel],[.33,.143,black],[.145,.159,0x68614e]]){
  b.add(new T.CylinderGeometry(r,r,w,12),0,0,0,c,half)
 }
 for(const j of [-1,1])b.box(.204,0,j*.074,.192,.047,.009,0xc2ad78);
 return b.finish()
}
export function lamps(){
 const b=goodsBatch(false);
 for(const j of [-1,1])for(const y of [1.395,1.675]){
  b.add(new T.SphereGeometry(.063,12,7).scale(.38,1,1),8.699,y,j*.609,0xffffff)
 }
 return b.finish()
}
function glow(){
 const b=goodsBatch(false);
 for(const j of [-1,1])for(const y of [1.395,1.675]){
  const geo=new T.PlaneGeometry(.46,.46,8,8),p=geo.attributes.position,c=[];
  for(let i=0;i<p.count;i++){
   const d=Math.hypot(p.getX(i),p.getY(i))/.23,v=.46*Math.max(0,1-d)**3;
   c.push(v,v,v)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
  b.add(geo,8.728,y,j*.609,0xffffff,0,half)
 }
 return b.finish()
}
function shaded(geo){
 const {normal:n,color:c}=geo.attributes;
 for(let i=0;i<c.count;i++){
  const f=.84+n.getY(i)*.16-Math.abs(n.getX(i))*.12;
  c.setXYZ(i,c.getX(i)*f,c.getY(i)*f,c.getZ(i)*f)
 }
 return geo
}

async function readCoach(){
 const {loadR46}=await import('../metro/r46.js');
 return loadR46()
}

export function buildLineTrain(g,load=readCoach){
 const root=new T.Group(),paint=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 root.name='Under the Line • three-car work train';
 function many(geo,count,name){
  const m=new T.InstancedMesh(geo,paint,count);m.name=name;root.add(m);return m
 }
 let model,shells;
 const markers=new T.Mesh(plates(),paint);markers.name='Weigh office identifiers';root.add(markers);
 const wheels=many(wheel(),24,'Rolling axles'),lights=many(lamps(),2,'Reversing head and stop lamps');
 const halos=many(glow(),2,'Cab lens glow');
 halos.material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const mx=new T.Matrix4(),color=new T.Color(),axles=[],trucks=[];
 for(let i=0;i<3;i++){
  const center=(i-1)*18;
  for(const j of [-1,1]){
   const pivot=center+j*5.97;trucks.push(pivot);
   for(const k of [-1,1])for(const side of [-1,1])axles.push([pivot+k*1.11,.376,side*.76])
  }
 }
 function aimLamps(offset){
  for(const m of [lights,halos]){
   m.setMatrixAt(0,mx.makeRotationY(Math.PI).setPosition(-18-offset,0,0));
   m.setMatrixAt(1,mx.makeTranslation(18+offset,0,0));
   m.instanceMatrix.needsUpdate=true;m.boundingSphere=null
  }
 }
 aimLamps(.222);
 let spin=0,last=0,disposed=false;
 function update(dt,sign=1,braking=false,speed=0){
  if(model)model.update(g.player?.pos,sign);
  else if(!shells&&dt>0){
   shells=many(shaded(emergencyShell()),3,'Emergency work train silhouette');
   for(let i=0;i<3;i++)shells.setMatrixAt(i,mx.makeTranslation((i-1)*18,0,0))
  }
  const direction=sign<0?-1:1,state=direction*(braking?2:1);
  if(last!==state){
   for(const m of [lights,halos]){
    m.setColorAt(direction>0?1:0,color.set(0xfff5c2).multiplyScalar(1.45));
    m.setColorAt(direction>0?0:1,color.set(braking?0xff3021:0xbc180e));
    m.instanceColor.needsUpdate=true
   }
  }
  if(!last||speed>0){
   spin=(spin-direction*dt*speed/.376)%(2*Math.PI);
   mx.makeRotationZ(spin);
   for(let i=0;i<axles.length;i++)wheels.setMatrixAt(i,mx.setPosition(...axles[i]));
   wheels.instanceMatrix.needsUpdate=true
  }
  last=state
 }
 update(0);
 async function attach(){
  if(g.simOnly||load===readCoach&&!globalThis.document)return;
  const kit=await load();
  if(disposed){kit.dispose();return}
  try{model=mountR46(root,kit)}catch(err){kit.dispose();throw err}
  aimLamps(0);
  if(shells){
   shells.removeFromParent();shells.geometry.dispose();shells.dispose();shells=null
  }
  model.update(g.player?.pos,last)
 }
 const ready=attach().catch(err=>console.warn('Work train coach unavailable',err));
 import('./line-bogie.js').then(({lineBogie})=>{
  if(disposed)return;
  const m=many(shaded(lineBogie()),6,'Suspension');
  trucks.forEach((x,i)=>m.setMatrixAt(i,mx.makeTranslation(x,0,0)))
 }).catch(err=>console.warn('Work train suspension detail unavailable',err));
 function dispose(){
  if(disposed)return;
  disposed=true;root.removeFromParent();model?.dispose();
  for(const m of root.children){m.geometry.dispose();m.dispose?.()}
  halos.material.dispose();paint.dispose()
 }
 return {root,...TRAIN,ready,update,dispose}
}
