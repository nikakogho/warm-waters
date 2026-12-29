import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// A single draw, built on first acceptance. Keep the hand-off near waist height.
function painted(build){
 const pieces=[];
 function part(g,hex,x,y,z,tilt=0){
  g.rotateZ(tilt);g.translate(x,y,z);
  const c=new T.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);
  for(let j=0;j<n;j++)c.toArray(a,j*3);
  g.setAttribute('color',new T.BufferAttribute(a,3));
  pieces.push(g)
 }
 const box=(x,y,z,w,h,d,col)=>part(new T.BoxGeometry(w,h,d),col,x,y,z);
 build(part,box);
 return new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,roughness:.78}))
}

export function linenBasket(){
 return painted((part,box)=>{
 const ring=(y,r,t,col)=>part(new T.TorusGeometry(r,t,5,24).rotateX(Math.PI/2).scale(1,1,.76),col,0,y,0);
 for(const x of [-.195,.195]){
  for(const z of [-.145,.145])box(x,.22,z,.045,.69,.045,0x573829);
  box(x,.32,0,.035,.055,.32,0x704937)
 }
 box(0,.56,0,.55,.06,.43,0x704937);
 part(new T.CylinderGeometry(.318,.232,.32,24).scale(1,1,.76),0x97532c,0,.75,0);
 for(let i=0;i<10;i++)ring(.612+i*.031,.241+i*.0084,.012,i%3===0?0xb77038:0xcb8c50);
 for(let i=0;i<20;i++){
  const a=i*Math.PI/10;
  part(new T.CylinderGeometry(.011,.009,.32,5).rotateZ(-.26).rotateY(-a),0xe0a565,.278*Math.cos(a),.75,.211*Math.sin(a))
 }
 ring(.913,.32,.023,0xdda466);
 for(const s of [-1,1])part(new T.TorusGeometry(.079,.013,5,12,Math.PI).rotateY(Math.PI/2),0xc48842,s*.313,.91,0);
 // Flattened rolls of linen with a woven selvedge.
 for(const [i,col] of [0xf5eee1,0x47bba8,0xfff5de].entries()){
  const x=(i-1)*.157;
  part(new T.CylinderGeometry(.09,.09,.31,14).rotateX(Math.PI/2),col,x,.955,0);
  for(const z of [-.114,.114])part(new T.CylinderGeometry(.091,.091,.016,14).rotateX(Math.PI/2),i===1?0xfff3cf:0xb34e38,x,.955,z)
 }
 const brass=0xffc251;
 part(new T.TorusGeometry(.032,.007,6,16).rotateX(Math.PI/2),brass,0,1.05,-.074);
 box(0,1.05,.011,.014,.014,.12,brass);
 for(const z of [.05,.071])box(.013,1.05,z,.035,.015,.01,brass);
 })
}

// Double-sided, so both approaches to a street drop have a visible slot.
export function streetDrop(){
 return painted((part,box)=>{
  const trim=0x202d30,blue=0x226a69,brass=0xe1ad5a;
  part(new T.CylinderGeometry(.05,.072,1,12),trim,0,.35,0);
  for(const [r,y] of [[.113,.04],[.087,.1],[.095,.63]])
   part(new T.CylinderGeometry(r,r,.035,12),0x745842,0,y,0);
  box(0,.94,0,.52,.57,.36,blue);
  box(0,.657,0,.55,.043,.39,trim);
  box(0,1.203,0,.56,.064,.39,0x55baa8);
  box(0,1.25,0,.59,.045,.45,trim);
  for(const sign of [-1,1]){
   box(0,1.109,sign*.182,.4,.066,.016,0x111819);
   part(new T.BoxGeometry(.437,.018,.1).rotateX(.26*sign),brass,0,1.152,sign*.218);
   box(0,.861,sign*.183,.43,.307,.012,trim);
   box(0,.861,sign*.193,.414,.29,.014,0x317b77);
   for(const y of [.765,.953])box(-.2*sign,y,sign*.208,.036,.048,.02,brass);
   part(new T.CylinderGeometry(.024,.024,.031,10).rotateX(Math.PI/2),brass,.15*sign,.86,sign*.203);
   box(.15*sign,.858,sign*.22,.008,.023,.005,trim);
   for(const d of [-1,1]){
    part(new T.BoxGeometry(.107,.012,.01),0xf1dfbc,.045*d,.87,sign*.204,.53*d);
    box(.09*d,.85,sign*.204,.012,.1,.01,0xf1dfbc)
   }
   box(0,.8,sign*.204,.19,.012,.01,0xf1dfbc);
   box(0,.90,sign*.204,.19,.012,.01,0xf1dfbc)
  }
 })
}
