// Shared with world/climbs.js. The trolley sits on the visible straight span
// under its roller, including the small deviation from the rider's sine curve.
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const holds=new WeakMap(),barY=-.25,spans=18,sag=.012,sides=['left','right'];
const grip={thumb:[.8,.3,.75,.5],index:[1.1,1.25,.8,0],
 middle:[1.18,1.26,.76,0],ring:[1.14,1.24,.74,0],pinky:[.92,1.19,.72,0]};
function build(T,root){
 const parts=[],steel=0x626c6b,orange=0xcd681e,rubber=0x2e3230;
 function paint(g,color,x,y,z){
  const c=new T.Color(color),rgb=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
  g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g.translate(x,y,z))
 }
 const axle=(x,y,r,len,c,n=16)=>paint(new T.CylinderGeometry(r,r,len,n).rotateZ(Math.PI/2),c,x,y,0);
 const plate=(x,y,w,h,d,c)=>paint(new T.BoxGeometry(w,h,d),c,x,y,0);
 // Flanged sheave, fork plates, axle nuts and a captive crossbar.
 axle(0,.054,.036,.046,steel);
 axle(0,barY,.014,.472,steel);
 for(const s of [-1,1]){
  axle(s*.026,.054,.049,.006,0x424b49);
  plate(s*.035,-.035,.010,.183,.061,orange);
  axle(s*.035,.054,.031,.010,orange);
  axle(s*.044,.054,.015,.012,steel,6);
  axle(s*.051,.054,.008,.005,rubber);
  plate(s*.035,-.183,.011,.145,.044,steel);
  axle(s*.035,barY,.023,.017,orange);
  axle(s*.157,barY,.017,.144,rubber);
  for(let i=0;i<12;i++)axle(s*(.094+i*.011),barY,.0178,.0028,0x474c49,12);
  for(const x of [.083,.23])axle(s*x,barY,.019,.008,orange);
  axle(s*.238,barY,.016,.008,rubber)
 }
 const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.64,metalness:.24}));
 mesh.name='Cable trolley';root.add(mesh);
 return {mesh,turn:new T.Quaternion(),up:new T.Vector3(0,1,0),axis:new T.Vector3(1,0,0),fd:new T.Vector3(),td:new T.Vector3()}
}
export function cableHands(T,root,P,arms,camera){
 let rig=holds.get(root);
 const ride=P.mode==='zip'&&!P.binoculars&&P._.move.activeZip;
 if(!ride){if(rig)rig.mesh.visible=false;return false}
 if(!rig){rig=build(T,root);holds.set(root,rig)}
 const {mesh,turn,up,axis,fd,td}=rig,{i,z,s}=ride;
 const u=Math.min(1,(s+.535)/i.len),j=Math.min(spans-1,Math.floor(spans*u));
 const a=Math.sin(Math.PI*j/spans),b=Math.sin(Math.PI*(j+1)/spans);
 const pitch=Math.atan2(i.dir.y-spans*sag*(b-a),Math.hypot(i.dir.x,i.dir.z));
 mesh.visible=true;
 mesh.position.lerpVectors(z.from,z.to,u);
 mesh.position.y-=sag*i.len*(a+(spans*u-j)*(b-a));
 mesh.position.sub(camera.position).applyQuaternion(mesh.quaternion.copy(camera.quaternion).invert());
 mesh.quaternion.multiply(turn.setFromAxisAngle(up,P.faceYaw)).multiply(turn.setFromAxisAngle(axis,pitch));
 const frame=arms.group;
 frame.position.copy(mesh.position);frame.quaternion.copy(mesh.quaternion);
 for(const side of sides){
  const hand=arms[side],sign=side==='left'?-1:1;
  // Both hands grip the trolley by default; when firing/aiming mid-zip (P.zipGun), right hand drops to hold the sidearm!
  hand.visible=side==='left'||!P.zipGun;
  hand.shoulder.set(sign*.285,-.68,.44);
  hand.pos.set(sign*.156,barY,0);
  hand.radius=.016;
  hand.orient(fd.set(0,.73,-.69),td.set(-sign,0,0));
  hand.fingers(grip)
 }
 return true
}
