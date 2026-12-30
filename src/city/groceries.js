import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {B,LINEN_GRIP} from '../actors/bones.js';

// One combined model per colour. Dimensions in metres relative to the grip.
export function marketBag(fabric,linen=false){
 const parts=[];
 function add(part,color){
  const c=new T.Color(color),n=part.attributes.position.count,buf=new Float32Array(3*n);
  for(let i=0;i<n;i++)c.toArray(buf,3*i);
  part.setAttribute('color',new T.BufferAttribute(buf,3));
  parts.push(part)
 }
 const strap=0xd7be8d;
 const sack=new T.CylinderGeometry(1,.84,.278,16,3,true).scale(.097,1,.165);
 const p=sack.attributes.position;
 for(let i=0;i<p.count;i++){
  p.setX(i,p.getX(i)*(1+.068*Math.sin(44*p.getZ(i)+15*p.getY(i))))
 }
 sack.computeVertexNormals();add(sack.translate(0,-.296,0),fabric);
 for(const [height,r,col] of [[-.165,1,strap],[-.209,1,fabric],[-.385,.92,strap],[-.413,.9,strap]]){
  add(new T.CylinderGeometry(r,r,.011,16).scale(.101,1,.169).translate(0,height,0),col)
 }
 for(const i of [-1,1]){
  const path=new T.CatmullRomCurve3([[-.078*i,-.18,-.099],[-.038*i,-.04,-.06],[0,0,0],[-.038*i,-.04,.06],[-.078*i,-.18,.099]].map(v=>new T.Vector3(...v)));
  add(new T.TubeGeometry(path,14,.008,5),strap);
  for(const side of [-1,1])add(new T.BoxGeometry(.008,.23,.017).translate(i*.074,-.279,side*.098),strap)
 }
 if(linen){
  // Striped cotton rolls jut out above the lip, with a little spiral seam.
  for(const side of [-1,1]){
   const tint=side>0?0xeedec0:0x9ed2c9,z=side*.064;
   const roll=(r,h,y,c)=>add(new T.CylinderGeometry(r,r,h,12).translate(0,y,z),c);
   roll(.059,.18,-.17,tint);
   for(const y of [-.126,-.112])roll(.06,.007,y,0x94402a);
   add(new T.TorusGeometry(.039,.003,4,14).rotateX(Math.PI/2).translate(0,-.08,z),0x70685c)
  }
  return mergeGeometries(parts)
 }
 // Browned loaf, apples and greens protruding above the canvas.
 add(new T.SphereGeometry(1,10,8).scale(.041,.125,.046).rotateX(-.39).translate(.024,-.183,-.078),0xc07b3c);
 for(const side of [-1,1])add(new T.SphereGeometry(.041,9,6).translate(side*.04,-.155,.011),side===1?0xb93d23:0xd5ac49);
 for(let i=0;i<5;i++){
  add(new T.SphereGeometry(1,7,5).scale(.026,.084,.016).rotateZ((i-2)*.32).translate((2-i)*.017,-.114,.09+i*.008),i%2?0x688b2c:0x49682a)
 }
 return mergeGeometries(parts)
}

const palette=[0x45596c,0x955034,0x3c7064];
export function groceries(){
 const rotation=new T.Quaternion(),bags=[],models=[],mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92});
 // Pool follows visible routes. Releasing an actor also clears its grip.
 function fit(actor,seed,linen=false,parcel=null){
  if(!actor.rig)return;
  const color=linen?3:seed%3;
  const geometry=models[color]??=marketBag(palette[color]??0x8c503f,linen);
  const bag=parcel??bags.pop()??new T.Mesh(geometry,mat);
  bag.geometry=geometry;
  bag.name=linen?'Laundry tote':'Market tote';bag.visible=!!parcel;
  if(parcel)actor.root.attach(bag);
  else actor.root.add(bag);
  actor.rig.shopping=true;
  actor.afterPose=(a,d)=>{
   bag.visible=d<39;
   if(!bag.visible)return;
   const {X,phase,gait}=a.rig,k=B.handL*3;
   if(linen&&a.rig.Q){
    rotation.fromArray(a.rig.Q,B.handL*4);
    bag.position.fromArray(LINEN_GRIP).applyQuaternion(rotation);
    bag.position.x+=X[k];bag.position.y+=X[k+1];bag.position.z+=X[k+2]
   }else bag.position.set(X[k]-.003,X[k+1]-.071,X[k+2]-.006);
   bag.position.multiplyScalar(a.scale);
   bag.rotation.x=.085*Math.sin(phase*2*Math.PI-.9)*gait
  };
  actor.putAway=()=>{
   bag.removeFromParent();if(!parcel)bags.push(bag);
   actor.afterPose=null;actor.rig.shopping=false;actor.putAway=null
  }
 }
 fit.laundry=()=>{
  const m=new T.Mesh(models[3]??=marketBag(0x8c503f,true),mat);
  m.name='Laundry tote';return m
 };
 return fit
}
