import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {B} from '../actors/bones.js';
import {along} from './survey-sites.js';
import {printDesk} from './print-run.js';

// Several copies rolled together. The twine doubles as a short handle.
function edition(){
 const parts=[];
 function add(part,tint){
  const color=new T.Color(tint),rgb=new Float32Array(part.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
  part.setAttribute('color',new T.BufferAttribute(rgb,3));
  parts.push(part)
 }
 const cord=0x966137,ink=0x343e53;
 function roll(r,w,z,tint,closed=false){
  add(new T.CylinderGeometry(r,r,w,12,1,!closed).rotateX(Math.PI/2).translate(0,-.169,z),tint)
 }
 roll(.061,.38,0,0xe5dcbf,true);
 roll(.035,.382,0,0xb2a584,true);
 roll(.016,.384,0,0x695f50,true);
 roll(.062,.032,.143,0x993534);
 for(const z of [-.145,-.133,-.121,.043,.055,.067])roll(.062,.005,z,ink);
 for(const z of [-.095,.095])roll(.064,.009,z,cord);
 const loop=new T.CatmullRomCurve3([[-.095,-.11],[-.06,-.012],[0,0],[.06,-.012],[.095,-.11]].map(([z,y])=>new T.Vector3(0,y,z)));
 add(new T.TubeGeometry(loop,12,.005,5),cord);
 const bundle=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.92}));
 bundle.name='Second edition';bundle.visible=false;
 return bundle
}

export function printerWalk(g){
 const u=g.world?.uptown,line=u?.roads?.[0];
 if(!line?.length||!u.ground||!printDesk(u))return null;
 function kerb(m){
  const [x,z]=along(line,m,-12);
  return new T.Vector3(x,u.ground(x,z),z)
 }
 const start=kerb(1494),goal=kerb(1500),[x,z]=along(line,1494);
 function create(){
  const actor=g.actors.spawn('civilian',{id:'resident-mariam',variant:4});
  actor.root.name='Mariam';
  actor.setWeaponVisible(false);actor.play('idle');
  const bundle=edition();
  actor.root.add(bundle);
  actor.rig.shopping=true;
  actor.afterPose=(a,d)=>{
   bundle.visible=d<39;
   if(!bundle.visible)return;
   const {X,phase,gait}=a.rig,k=B.handL*3;
   bundle.position.set(X[k]-.003,X[k+1]-.071,X[k+2]-.006).multiplyScalar(a.scale);
   bundle.rotation.x=.085*Math.sin(phase*2*Math.PI-.9)*gait
  };
  function move(q,yaw,speed){
   actor.root.position.copy(q);actor.root.rotation.y=yaw;
   actor.setMove(speed)
  }
  move(start,Math.atan2(start.x-x,start.z-z),0);
  function dispose(){
   if(!bundle.parent)return;
   actor.afterPose=null;actor.rig.shopping=false;
   bundle.removeFromParent();bundle.geometry.dispose();bundle.material.dispose();
   actor.dispose()
  }
  return {actor,move,dispose}
 }
 return {start,goal,create}
}
