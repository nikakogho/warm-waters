import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {B,LEN} from '../actors/bones.js';

const up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0);
const across=new T.Vector3(),top=new T.Vector3(),basis=new T.Matrix4();
function orient(m,dir){
 across.crossVectors(up,dir).normalize();
 top.crossVectors(dir,across);
 m.quaternion.setFromRotationMatrix(basis.makeBasis(across,top,dir))
}
// The shared town skin has extended fingers. Keep its actual wrist seam,
// fitting distal hand vertices under the pad only on this private palette.
function fitUnderMitts(rig){
 const out=rig.out;
 for(const wrist of [B.handR,B.handL]){
  for(let bone=wrist;bone<=wrist+3;bone++){
   const off=bone*16;
   for(let i=0;i<12;i++)out[off+i]*=.32;
   for(let i=0;i<3;i++)out[off+12+i]=.32*out[off+12+i]+.68*rig.X[wrist*3+i]
  }
 }
}
const ease=n=>n*n*(3-2*n);
function mitt(side,color){
 const parts=[];
 function add(geometry,x,y,z,shade){
  geometry.translate(x,y,z);
  const count=geometry.attributes.position.count,a=new Float32Array(count*3),c=new T.Color(shade);
  for(let i=0;i<a.length;i+=3)c.toArray(a,i);
  geometry.setAttribute('color',new T.BufferAttribute(a,3));parts.push(geometry)
 }
 const cuff=(z,r,d,c)=>add(new T.CylinderGeometry(r,r*.96,d,24).rotateX(Math.PI/2),0,0,z,c);
 const oval=(x,y,z,w,h,l,c)=>add(new T.SphereGeometry(1,28,18).scale(w,h,l),x,y,z,c);
 const cream=0xf5d795,black=0x251f20;
 cuff(-.031,.068,.14,black);cuff(-.035,.07,.098,color);
 for(const z of [-.076,-.066,.01])cuff(z,.071,.005,cream);
 // The leather runs continuously from the cuff over the knuckles. Pull
 // the finger roll down on the palm side, piping the separate thumb.
 const section=[[.056,-.015],[.067,.008],[.072,.025],[.077,.048],[.085,.076],
  [.089,.103],[.088,.127],[.083,.148],[.074,.164],[.058,.178],[.039,.187],[.019,.192],[0,.194]];
 const shell=new T.LatheGeometry(section.map(v=>new T.Vector2(...v)),32).rotateX(Math.PI/2);
 const p=shell.attributes.position;
 for(let i=0;i<p.count;i++){
  const z=p.getZ(i),x=p.getX(i),y=p.getY(i);
  p.setY(i,y*(1-.1*Math.max(0,z/.19))+.012*Math.sin(16*z));
  p.setZ(i,z-.014*Math.max(0,-y/.08)*Math.max(0,z/.19)+.005*x*side)
 }
 shell.computeVertexNormals();
 add(shell,0,0,0,color);
 oval(.064*side,-.041,.063,.04,.039,.073,color);
 const seam=new T.CatmullRomCurve3([[.062,-.008,.014],[.088,-.013,.047],[.092,-.018,.088],[.077,-.023,.125],[.057,-.047,.138]]
  .map(([x,y,z])=>new T.Vector3(x*side,y,z)));
 add(new T.TubeGeometry(seam,12,.0023,6),0,0,0,black);
 // Padded wrist tape, with a label on the back of each hand.
 cuff(-.017,.071,.009,black);
 const patch=new T.CylinderGeometry(.072,.072,.043,10,1,true,-.48,.96).rotateY(Math.PI).rotateX(Math.PI/2);
 add(patch,0,0,-.043,cream);
 for(const x of [-.013,0,.013])add(new T.BoxGeometry(.005,.004,.026),x,.072,-.043,black);
 const geo=mergeGeometries(parts);
 for(const p of parts)p.dispose();
 return new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.44}))
}

export function fighters(g,scene,camera){
 const boxer=g.actors.spawn('civilian',{variant:3});
 // This is a sparring partner, never a combat target or a city civilian.
 g.actors.list.delete(boxer);scene.add(boxer.root);boxer.root.rotation.y=Math.PI;
 boxer.mesh.geometry=boxer.geo(0);boxer.mesh.castShadow=false;
 const rig=boxer.rig;
 boxer.pose();
 const own=[],other=[],sleeves=[];
 for(const s of [-1,1]){
  const a=mitt(s,0x135166),b=mitt(s,0xa82723);
  const folds=[[.052,-.5],[.054,-.36],[.061,-.35],[.062,-.33],[.056,-.29],[.062,-.24],[.065,-.19],
   [.062,-.13],[.067,-.1],[.069,-.04],[.064,.05],[.072,.08],[.076,.19],[.073,.25],[.079,.37],[.079,.5]];
  const cloth=new T.LatheGeometry(folds.map(v=>new T.Vector2(...v)),22);
  const sleeve=new T.Mesh(cloth,new T.MeshStandardMaterial({color:0x214153,roughness:.9}));
  own.push(a);other.push(b);sleeves.push(sleeve);
  scene.add(a,sleeve);boxer.root.add(b)
 }
 const collar=new T.Mesh(new T.CylinderGeometry(.052,.064,.078,24),new T.MeshStandardMaterial({color:0xa67658,roughness:.88}));
 collar.rotation.x=-.2;boxer.root.add(collar);
 const contact=new T.Mesh(new T.CircleGeometry(1,36),new T.MeshBasicMaterial({color:0x180a08,transparent:true,opacity:.28,depthWrite:false}));
 contact.rotation.x=-Math.PI/2;contact.scale.set(.48,.35,1);contact.position.set(0,.006,-.22);scene.add(contact);
 const prev=new T.Vector3(),dir=new T.Vector3(),q=new T.Quaternion(),goal=new T.Vector3();
 let recoil=0,shake=0;
 function pose(b,t,dt,events){
  if(events.includes('score'))recoil=1;if(events.includes('hit'))shake=1;
  recoil=Math.max(0,recoil-dt*3);shake=Math.max(0,shake-dt*4.5);
  const wind=b.phase==='windup'?ease(b.t):b.phase==='strike'?Math.max(0,1-2*b.t):0;
  const hit=b.phase==='strike'?Math.sin(Math.PI*b.t):0;
  const follow=b.phase==='recover'?1-ease(b.t):0;
  const sd=b.move==='left'?-1:1;
  const sway=.035*Math.sin(4*t),bob=.012*Math.sin(7*t),lean=.27*b.lean;
  boxer.root.position.set(sway+sd*(.055*wind-.08*hit),0,-.08+.09*wind+.38*hit-.1*recoil);
  // Animate the existing skinned body, including the shoulder drive and
  // planted stance. Both mitts follow the solved wrist instead of a target.
  rig.X[1]=.935+bob-.035*wind;
  rig.set(B.spine,-.12-.19*hit+.24*recoil,sd*(.29*hit-.28*wind),.08*sd*wind);
  rig.set(B.chest,-.12+recoil*.18,sd*(.21*hit-.12*wind),-.07*sd*follow);
  rig.set(B.neck,.16,sd*(.28*wind-.31*hit),0);
  rig.set(B.head,.15+.12*shake+recoil*.28,lean*-.7,sd*recoil*.21);
  rig.set(B.lid,0,0,0);rig.set(B.jaw,-.05,0,0);
  collar.position.fromArray(rig.X,B.neck*3);collar.position.y-=.041;collar.position.z+=.033;
  camera.position.set(lean,1.61+bob-.07*Math.abs(b.lean),1.1+.075*shake-.34*b.punch);
  camera.rotation.set(-.145+.08*shake,-.56*lean,-.3*lean+.022*shake,'YXZ');
  for(let i=0;i<2;i++){
   const s=i?1:-1,a=i?B.armR:B.armL,h=a+2,drive=sd===s?hit:0,pull=sd===s?wind:0;
   const thigh=i?B.thighR:B.thighL;
   rig.at(thigh);rig.ik(thigh,thigh+1,LEN.thigh,LEN.shin,s*.17,.09,s*(.165-.16*drive),s*.1,0,-1,1);
   rig.set(thigh+2,-.2,0,0);rig.set(thigh+3,0,0,0);
   rig.set(a-1,0,s*(.18+.38*drive),s*.05);rig.at(a);
   rig.ik(a,a+1,LEN.upper,LEN.fore,s*(.19+.14*pull-.15*drive+.105*follow),1.456+.032*s+.09*drive-.19*follow-.12*recoil+bob,-.255+.13*pull-.47*drive,s*.46,-1,0,-1);
   const glove=other[i];
   glove.position.fromArray(rig.X,h*3);prev.fromArray(rig.X,(a+1)*3);
   dir.subVectors(glove.position,prev).normalize();
   orient(glove,dir);
   q.setFromUnitVectors(down,dir).toArray(rig.Q,h*4);
   rig.set(h+1,0,0,-s*1.3);rig.set(h+2,0,0,-s*1.5);rig.set(h+3,0,0,-s*.4);
   const punch=i?ease(b.punch):0;
   const m=own[i],arm=sleeves[i],guard=b.guard;
   m.position.set(lean+s*(.228-.118*guard-.18*punch),1.327+.14*guard+.19*punch+bob, .68+.085*guard-.42*punch+.04*s);
   goal.set(lean+.31*s,1.05,1.08-.36*punch);
   arm.position.lerpVectors(goal,m.position,.5);
   arm.scale.y=goal.distanceTo(m.position);
   dir.subVectors(m.position,goal).normalize();
   arm.quaternion.setFromUnitVectors(down,dir);orient(m,dir)
  }
  rig.palette();fitUnderMitts(rig);boxer.pal.dirty=true
 }
 return {pose,dispose(){
  boxer.dispose();
  for(const m of [...own,...other,...sleeves,contact,collar]){m.geometry.dispose();m.material.dispose()}
 }}
}
