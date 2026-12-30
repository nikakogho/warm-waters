// The visible surface is the hit surface. No cab AI, second collision shell,
// ground probes or independent world-space actor updates.
import {Mesh,Group,Box3,Vector3} from 'three';

const origin={position:{x:0,y:0,z:0},rotation:{y:0}};
const flat=()=>0;

// One scratch buffer for all cabs. An indexed mesh references each vertex
// several times. Deform it only once per pose when an actual shot arrives.
let revision=0,stamp=new Uint32Array(0),vertices=new Float32Array(0);

// The infantry palette stores final bind-to-pose matrices rather than Three
// Bone nodes. Use those same weights for close shots through a window.
function posedVertex(i,out){
 const {position:p,skinIndex:j,skinWeight:w}=this.geometry.attributes;
 if(stamp.length<p.count){
  stamp=new Uint32Array(p.count);vertices=new Float32Array(3*p.count)
 }
 if(stamp[i]===this.seatPose)return out.fromArray(vertices,i*3);
 const x=p.getX(i),y=p.getY(i),z=p.getZ(i),bones=this.skeleton.boneMatrices;
 let X=0,Y=0,Z=0;
 for(let n=0;n<4;n++){
  const weight=w.getComponent(i,n);
  if(!weight)continue;
  const b=j.getComponent(i,n)*16;
  X+=weight*(x*bones[b]+y*bones[b+4]+z*bones[b+8]+bones[b+12]);
  Y+=weight*(x*bones[b+1]+y*bones[b+5]+z*bones[b+9]+bones[b+13]);
  Z+=weight*(x*bones[b+2]+y*bones[b+6]+z*bones[b+10]+bones[b+14])
 }
 stamp[i]=this.seatPose;
 vertices[i*3]=X;vertices[i*3+1]=Y;vertices[i*3+2]=Z;
 return out.fromArray(vertices,i*3)
}

function chair(g,a,i,role,geo){
 const far=new Mesh(geo,a.mesh.material),back=role==='bench';
 const carrier=a.i===0||a.army==='apc';
 if(!back)far.userData.seat=i;
 if(!g.actors?.seatedBody){
  far.tick=()=>{};far.load=(_,geometry)=>{far.geometry=geometry};
  return far
 }
 const m=new Group();
 m.add(far);
 // Group visibility alone does not suppress recursive Three raycasts.
 m.userData=far.userData;
 m.raycast=()=>m.visible&&!m.userData.inactive;
 let body=null,near=false,type='rifleman',elapsed=0;
 const state={role,hatch:carrier,cover:0,entry:0};
 function show(active){
  if(active===near)return;
  m.remove(near?body.mesh:far);near=active;m.add(near?body.mesh:far)
 }
 m.tick=(dt,hot=false)=>{
  if(!m.visible||!a.mesh.visible)return;
  const distance=a.mesh.position.distanceTo(g.camera.position);
  const d=distance*Math.max(.45,Math.tan(g.camera.fov*Math.PI/360)/.767/(g.camera.zoom||1));
  if(d>(near?36:32)){show(false);state.entry=0;return}
  elapsed+=dt;
  if(near&&elapsed<(d<12?1/24:1/12))return;
  if(!body){
   // Use the unencumbered rifleman inside narrow hatches. His field
   // pack would cut through the rim and the back of the truck seat.
   body=g.actors.seatedBody(type,back?i:2);
   const {mesh,rig}=body;
   mesh.getVertexPosition=posedVertex;mesh.userData=m.userData;
   // The ordinary actor bounds include outstretched arms. Reject adjacent
   // window and hull shots before visiting any seated triangles.
   if(!back)mesh.boundingBox=new Box3(new Vector3(-.41,-.04,-.72),new Vector3(.41,1.46,.39));
   mesh.rotation.y=back?0:Math.PI;
   mesh.position.y=back?1.27:-.515;
   rig.seat=back?.44:.375;
   rig.armed=rig.weaponVis=back;rig.vehicleSeat=state;rig.play('sit')
  }
  const {rig,mesh,geo}=body;
  rig.dt=Math.min(.12,elapsed);elapsed=0;
  state.cover+=((hot?1:0)-state.cover)*(1-Math.exp(-rig.dt*5));
  rig.update(rig.dt,origin,flat,true);
  mesh.skeleton.dirty=true;mesh.seatPose=++revision;
  mesh.geometry=geo(d<7?0:d<14?1:2);show(true);
  state.entry=Math.max(0,state.entry-rig.dt/.52)
 };
 m.board=()=>{state.entry=1;elapsed=.1;if(body)body.rig.snap=true};
 m.exit=actor=>{if(actor?.rig)actor.rig.dismount=.38};
 m.reset=()=>{state.entry=state.cover=0;elapsed=.1;if(body)body.rig.snap=true};
 m.load=(kind,geometry)=>{
  const next=kind==='bench-heavy'?'heavy':'rifleman';
  if(next!==type&&body){show(false);body.mesh.skeleton.dispose();body=null}
  type=next;far.geometry=geometry;m.reset()
 };
 return m
}

export function militarySeat(g,a,i,role,geo,parent,p){
 const m=chair(g,a,i,role,geo);
 m.name=({gunner:'Gunner',driver:'Driver',passenger:'Co-driver'}[role]||role)+' · '+a.id;
 m.position.set(...p);
 parent.add(m);
 return m
}

export function militaryBench(g,a,i){return chair(g,a,i,'bench',undefined)}
