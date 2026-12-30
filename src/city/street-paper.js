// A single folded copy of "The Voice" circulates outside the tailor.
// Both readers are existing walkers. The paper never outlives their pause.
import * as T from 'three';
import {B} from '../actors/bones.js';
import {clearSight} from './street-sight.js';

function sheet(){
 const geometry=new T.PlaneGeometry(1,1,2,1);
 for(const i of [1,4])geometry.attributes.position.setZ(i,-.08);
 geometry.computeVertexNormals();
 const material=new T.MeshStandardMaterial({color:0xffefc8,roughness:1,side:T.DoubleSide});
 if(typeof document!=='undefined'){
  const c=document.createElement('canvas');c.width=256;c.height=160;
  const a=c.getContext('2d');
  a.fillStyle='#f9f5e7';a.fillRect(0,0,256,160);
  a.fillStyle='#181917';a.font='bold 29px serif';a.fillText('ხმა',12,33);
  a.font='bold 13px serif';a.fillText('თბილისი',153,30);
  a.fillStyle='#952411';a.fillRect(12,39,232,5);
  for(const x of [12,139])for(let i=0;i<20;i++){
   a.fillStyle=i<3?'#131714':'#555145';
   a.fillRect(x,51+i*5,i%6===5?68:103-i%7,2.7)
  }
  a.fillStyle='#443f30';a.fillRect(12,69,49,51);
  a.fillStyle='#ede8dc';a.beginPath();a.arc(37,92,16,Math.PI,0);a.fill();
  a.fillRect(20,96,34,6);a.fillRect(33,73,8,8);
  a.fillStyle='#d4cfbd';a.fillRect(126,0,3,160);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;material.map=tex
 }
 const mesh=new T.Mesh(geometry,material);mesh.name='Tailor · The Voice';
 mesh.rotation.x=-1.28;mesh.visible=false;
 return mesh
}

export function streetPaper(g){
 const left=new T.Vector3(),right=new T.Vector3(),rot=new T.Quaternion();
 const eye=new T.Vector3(),target=new T.Vector3();
 let mesh,reader,check=0,elapsed=0,fold=0;
 function palm({X,Q},bone,at){
  const k=bone*3;
  at.set(bone===B.handR?-.016:.016,-.069,0).applyQuaternion(rot.fromArray(Q,bone*4));
  at.x+=X[k];at.y+=X[k+1];at.z+=X[k+2]
 }
 function place(a,d){
  mesh.visible=d<31&&elapsed>.34&&fold<.41;
  if(!mesh.visible)return;
  palm(a.rig,B.handL,left);palm(a.rig,B.handR,right);
  mesh.position.lerpVectors(left,right,.5).multiplyScalar(a.scale);
  mesh.scale.set(Math.max(.04,right.x-left.x+.018)*a.scale,.223*a.scale,.33*a.scale)
 }
 function clear(){
  if(reader){
   if(reader.afterPose===place)reader.afterPose=null;
   mesh.removeFromParent();mesh.visible=false;reader=null
  }
  check=elapsed=fold=0
 }
 function seen(w){
  // One ray at most every quarter second while the paper is out.
  eye.copy(w.actors[0].root.position);eye.y+=1.54;
  let best=14**2;
  function consider(pos,h){
   const d=eye.distanceToSquared(pos);
   if(d<best&&Math.abs(pos.y+h-eye.y)<3){best=d;target.copy(pos);target.y+=h}
  }
  for(const e of g.ai?.enemies||[])if(e.alive&&!e.yielded&&!e.held&&!e.tied)consider(e.pos,1.45);
  for(const a of g.city.life?.traffic||[])if((a.i<2||a.army)&&!a.away&&!a.wreck&&!a.captured&&!a.driverOut)consider(a.mesh.position,1.62);
  return best<14**2&&clearSight(g,eye,target)
 }
 return {clear,pose(w,pose,dt){
  if(pose!=='first'&&pose!=='second'){clear();return pose}
  const a=w.actors[1];
  if(!a?.rig?.X||!a.rig.Q||a.afterPose&&a.afterPose!==place)return pose;
  if(!reader){
   reader=a;mesh??=sheet();a.root.add(mesh);a.afterPose=place
  }
  elapsed+=dt;
  if(!fold&&(check-=dt)<=0){
   check=.25;
   if(!g.city.territories?.liberated(w.district)&&seen(w))fold=elapsed>.34?dt:1
  }
  if(fold||w.wait<.65){
   fold+=dt;
   if(fold>.5)return pose;
   return 'tuck'
  }
  return 'read'
 }}
}
