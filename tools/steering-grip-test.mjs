import {Group,Matrix4,Vector3} from 'three';
import {createArms} from '../src/actors/arms.js';
import {steeringGrip} from '../src/vehicles/steering-grip.js';
import {CAR} from '../src/vehicles/tune.js';
import {variants} from '../src/vehicles/transport.js';
import {vehicleProfile} from '../src/vehicles/profiles.js';
import test from 'node:test';
import assert from 'node:assert/strict';
const A=createArms(),grip=steeringGrip(),V=(...v)=>new Vector3(...v);
const {position,skinIndex,skinWeight}=A.mesh.geometry.attributes;
const skin=i=>A.mesh.applyBoneTransform(i,V().fromBufferAttribute(position,i));
// Mean of a sleeve/palm cross-section after skinning. Ignore duplicated seam vertices.
function ring(b,y,n){
 const ids=[];
 for(let i=0;i<position.count;i++){
  if(skinIndex.getX(i)===b&&skinWeight.getX(i)===1&&Math.abs(position.getY(i)-y)<1e-6)ids.push(i)
 }
 assert(ids.length>=n,b+' '+y+' '+ids.length);
 return ()=>ids.slice(0,n).reduce((sum,i)=>sum.add(skin(i)),V()).multiplyScalar(1/n)
}
const samples=[0,18].map(b=>[ring(b+2,-.006,14),ring(b+2,-.083,14),ring(b+1,.03,26),ring(b+1,.09,18)]);
const fingers=[0,18].map(b=>[6,9,12,15].map(start=>{
 const ids=[];
 for(let i=0;i<position.count;i++){
  const joint=skinIndex.getX(i)-b;
  if(joint>=start&&joint<start+3)ids.push(i)
 }
 return ids
}));
const custom=['executive','suv','coupe','van','goblin','crossover','estate','exotic','offroader'];
const models=Object.fromEntries(custom.map(style=>[style,vehicleProfile('sedan',style)]));
for(const [style,kit] of Object.entries({...variants,classic:CAR,...models})){
 if(kit.bike)continue;
 test(style+' left and right grip through both locks and look-around',()=>{
  const root=new Group(),column=new Group(),rim=new Group(),eye=kit.eye;
  column.position.fromArray(kit.wheelAt);
  column.rotation.x=['coupe','van','goblin','crossover','estate','exotic','offroader'].includes(style)?-.40:-.62;
  root.add(column);column.add(rim);
  const view={root,column,rim,style};
  const initial=[A.right,A.left].map(a=>[a.shoulder.clone(),a.pole.clone()]);
  const prev=[];
  let maxD=0,maxA=0,maxGap=0,deep=0;
  for(let j=-30;j<=30;j++){
   rim.rotation.z=3.4*j*.02;root.updateMatrixWorld();
   const camera=new Group();
   camera.position.fromArray(eye);camera.rotation.set(-.4,1.3*Math.cos(j*.15),.04,'YXZ');camera.updateMatrixWorld();
   const inv=camera.matrixWorld.clone().invert();
   grip(A,view,inv,eye,false);
   const local=column.matrixWorld.clone().invert().multiply(camera.matrixWorld);
   for(const [i,a] of [A.right,A.left].entries()){
    const p=V().setFromMatrixPosition(a.bones[0].matrixWorld).applyMatrix4(camera.matrixWorld);
    const d=p.distanceTo(V(i?-.202:.202,-.215,.055).add(V().fromArray(eye)));
    const [heel,palm,cuff,sleeve]=samples[i].map(f=>f());
    const axis=palm.sub(heel);
    const angle=axis.angleTo(cuff.sub(sleeve))*180/Math.PI;
    maxD=Math.max(d,maxD);maxA=Math.max(angle,maxA);
    assert(a.shoulder.equals(initial[i][0])&&a.pole.equals(initial[i][1]),'steering pose leaked');
    const world=camera.quaternion.clone().multiply(a.quat);
    if(prev[i])assert(world.angleTo(prev[i])<.11,'palm snapped '+world.angleTo(prev[i]));
    prev[i]=world;
    if(j%5===0)for(const ids of fingers[i]){
     let min=Infinity;
     for(const n of ids){
      const v=skin(n).applyMatrix4(local);
      min=Math.min(min,Math.hypot(Math.hypot(v.x,v.y)-.185,v.z))
     }
     maxGap=Math.max(maxGap,min-.0145);deep=Math.max(deep,.0145-min)
    }
   }
  }
  assert(maxD<.08,'shoulder travel '+maxD);
  assert(maxA<11,'wrist bend '+maxA);
  // Reference tube from model.js. The premium scanned rim is approximate.
  assert(deep<.009,'finger penetration '+deep);
  assert(maxGap<.007,'finger gap '+maxGap);
  rim.rotation.z=0;root.updateMatrixWorld();
  grip(A,view,new Matrix4().makeTranslation(...eye.map(n=>-n)),eye,true);
  assert(A.left.visible&&!A.right.visible,'one-handed driving')
 })
}
