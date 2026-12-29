import * as T from 'three';
import {B} from '../actors/bones.js';

// Ten gores of alternating canvas, a pale bound edge and a steel shaft.
// Bake into one draw, with no extra shadows or simulated cloth.
function canopy(fabric){
 const xyz=[],rgb=[],c=new T.Color(fabric);
 function tri(a,b,d,tint){
  xyz.push(...a,...b,...d);
  for(let i=0;i<3;i++)rgb.push(tint.r,tint.g,tint.b)
 }
 const dark=c.clone().multiplyScalar(.68),trim=new T.Color(0xe7c78d),steel=new T.Color(0x434653);
 const rings=[[.001,.918],[.19,.897],[.36,.838],[.485,.739],[.547,.64],[.553,.625]];
 for(let i=0;i<30;i++){
  const ring=(j,[r,y])=>{
   const t=j*Math.PI/15;
   return [Math.sin(t)*r,y+(j%3?.032:0)*r,Math.cos(t)*r]
  };
  for(let k=1;k<rings.length;k++){
   const a=ring(i,rings[k-1]),b=ring(i+1,rings[k-1]),d=ring(i,rings[k]),e=ring(i+1,rings[k]);
   const tint=k===5?trim:i%6<3?dark:c;
   tri(a,d,e,tint);tri(a,e,b,tint)
  }
 }
 const rod=new T.CylinderGeometry(.009,.013,1.1,8).translate(0,.42,0).toNonIndexed();
 const buf=rod.attributes.position.array;
 for(let i=0;i<buf.length;i+=9)tri(buf.subarray(i,i+3),buf.subarray(i+3,i+6),buf.subarray(i+6,i+9),steel);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.computeVertexNormals();
 return geo
}

export function umbrellas(){
 const pool=[],models=[],colors=[0xa62d25,0x226761,0xdaa043];
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8});
 return (actor,seed)=>{
  if(!actor.rig)return;
  const shade=seed%colors.length,geo=models[shade]??=canopy(colors[shade]);
  const m=pool.pop()??new T.Mesh(geo,mat);
  m.geometry=geo;m.name='Rain umbrella';m.visible=false;
  actor.root.add(m);
  actor.rig.umbrella=true;
  actor.afterPose=(a,d)=>{
   m.visible=d<55;
   if(!m.visible)return;
   const {X,phase,gait}=a.rig,k=B.handL*3;
   m.position.set(X[k]+.004,X[k+1],X[k+2]-.056).multiplyScalar(a.scale);
   m.rotation.x=.28+.016*Math.sin(phase*2*Math.PI)*gait;
   m.rotation.z=-.16
  };
  actor.putAway=()=>{
   m.removeFromParent();pool.push(m);
   actor.afterPose=null;actor.rig.umbrella=false;actor.putAway=null
  }
 }
}
