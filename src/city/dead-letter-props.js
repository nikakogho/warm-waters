import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {along} from './survey-sites.js';

// Both the street desk and the service entrance carry the same red seal.
const teal=0x184747,trim=0x38716a,gold=0xe4b86b,red=0xbb3021,cream=0xffebbc,ink=0x242a29;
function parts(root,material,draw){
 const list=[];
 function add(geo,x,y,z,color){
  const c=new T.Color(color),n=geo.attributes.position.count,data=new Float32Array(n*3);
  for(let i=0;i<n;i++)c.toArray(data,i*3);
  geo.setAttribute('color',new T.BufferAttribute(data,3));
  list.push(geo.translate(x,y,z))
 }
 const box=(x,y,z,w,h,d,color,angle=0)=>add(new T.BoxGeometry(w,h,d).rotateZ(angle),x,y,z,color);
 const seal=(x,y,z,r,color)=>add(new T.CylinderGeometry(r,r,.015,16).rotateX(Math.PI/2),x,y,z,color);
 draw(box,seal);
 const mesh=new T.Mesh(mergeGeometries(list),material);
 for(const geo of list)geo.dispose();
 mesh.receiveShadow=true;root.add(mesh);return mesh
}
export function deadLetterProps(g){
 const floor=([x,z])=>new T.Vector3(x,g.world.groundAt(x,z),z);
 const slip=floor(along(g.world.uptown.roads[0],1083,13.4));
 // Last glazed bay on frontage 28011. Stand a metre outside the wall.
 const wall=floor([-901.28,-776.71]),normal=new T.Vector3(105.6,0,-54.3).normalize();
 const door=floor([wall.x+normal.x,wall.z+normal.z]);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.76});
 function place(pos,nx,nz,name){
  const root=new T.Group();root.name=name;
  root.position.copy(pos);root.rotation.y=Math.atan2(nx,nz);g.scene.add(root);
  return root
 }
 const desk=place(slip,-.88213,.471,'Parliament · letters');
 parts(desk,mat,(b,s)=>{
  b(0,.44,0,.76,1.05,.42,teal);
  for(const x of [-.35,.35])b(x,.51,.22,.045,.94,.04,trim);
  b(0,.08,0,.84,.16,.52,ink);
  b(0,.96,0,.96,.08,.57,0x7e5035);
  b(0,1.33,-.16,.89,.72,.09,teal);
  b(0,1.71,-.14,.99,.07,.26,trim);
  b(0,1.64,-.10,.86,.018,.02,gold);
  b(0,.64,.22,.52,.11,.04,gold);b(0,.64,.245,.46,.06,.015,ink);
  for(const y of [.23,.29,.35])b(0,y,.22,.34,.018,.016,trim);
  b(-.28,1.055,.075,.21,.11,.28,cream);
  s(.29,1.07,.16,.064,red);s(.29,1.075,.18,.043,gold)
 });
 const letter=parts(desk,mat,(b,s)=>{
  b(0,1.35,-.09,.57,.36,.025,cream);
  for(const sign of [-1,1])b(.13*sign,1.435,-.069,.31,.015,.01,0x98633c,.55*sign);
  s(0,1.334,-.05,.075,red);s(0,1.334,-.039,.041,0xd5532d);
  b(.21,1.46,-.061,.076,.091,.014,red)
 });
 const entry=place(wall,normal.x,normal.z,'Dead letter · service door');
 parts(entry,mat,(b,s)=>{
  b(0,1.1,.19,1.59,2.48,.095,ink);
  b(0,1.1,.26,1.32,2.3,.07,teal);
  for(const sign of [-1,1]){
   b(.76*sign,1.13,.26,.14,2.52,.2,trim);
   for(const y of [.5,1.61]){
    b(.31*sign,y,.305,.53,.8,.032,trim);
    b(.31*sign,y,.33,.45,.71,.026,teal)
   }
  }
  b(0,.03,.35,1.72,.12,.54,0x857466);
  b(0,2.34,.32,1.82,.14,.31,trim);
  b(0,2.28,.48,1.7,.018,.016,gold);
  b(-.51,1.04,.345,.105,.32,.07,gold);s(-.51,1.08,.41,.063,gold);
  // Nino's brass locksmith emblem, fixed above the sealed warrant.
  s(-.21,2.12,.37,.098,gold);s(-.21,2.12,.38,.056,teal);
  b(.073,2.12,.37,.4,.045,.021,gold);
  for(const x of [.14,.24])b(x,2.08,.37,.045,.08,.02,gold);
  b(0,1.12,.34,.5,.09,.054,gold);b(0,1.12,.37,.44,.04,.012,ink)
 });
 const mark=parts(entry,mat,(b,s)=>{
  b(0,1.76,.365,.45,.35,.027,cream,-.07);
  s(0,1.74,.395,.11,red);s(0,1.74,.406,.075,gold);s(0,1.74,.417,.06,red)
 });
 function show(phase){
  letter.visible=phase==='open';mark.visible=phase==='carrying'||phase==='late'
 }
 show('open');
 function update(p){
  desk.visible=slip.distanceToSquared(p)<115**2;
  entry.visible=wall.distanceToSquared(p)<115**2
 }
 return {slip,door,show,update}
}
