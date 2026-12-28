import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {trips,tripName} from './trips.js';

import {covered,landing,streetYaw} from './doorsteps.js';
const plates={
 cups:['სოლოლაკი','Kitchen courtyard'],
 vera:['ვერის პარკი','Park service gate'],
 rustaveli:['რუსთაველი','Dispatch office']
};

function housing(){
 const parts=[];
 function add(shape,x,y,z,paint){
  const c=new T.Color(paint),colors=new T.BufferAttribute(new Float32Array(shape.attributes.position.count*3),3);
  for(let i=0;i<colors.count;i++)colors.setXYZ(i,c.r,c.g,c.b);
  parts.push(shape.translate(x,y,z).setAttribute('color',colors))
 }
 const box=(x,y,z,w,h,d,color)=>add(new T.BoxGeometry(w,h,d),x,y,z,color);
 const ink=0x231f1d,green=0x235755,brass=0xd49d55,steel=0x9daba2,amber=0xe9a535;
 box(0,.43,0,.16,1.1,.14,green);
 box(0,.035,0,.36,.18,.25,ink);
 box(0,.105,0,.3,.07,.22,steel);
 box(0,.87,0,.43,.11,.24,ink);
 box(0,1.31,0,.44,.84,.22,green);
 box(0,1.30,.11,.38,.73,.025,steel);
 box(0,1.052,.13,.23,.049,.016,ink);
 box(0,1.45,.13,.24,.16,.017,ink);
 for(let j=-3;j<4;j++)box(0,1.45+j*.018,.14,.195,.007,.009,steel);
 for(let j=0;j<4;j++)for(let i=-1;i<2;i++)box(.062+i*.052,1.32-j*.054,.14,.04,.036,.03,j===3?brass:ink);
 box(-.115,1.235,.177,.05,.24,.051,ink);
 for(const s of [-1,1])box(-.115,1.235+s*.118,.16,.09,.062,.088,ink);
 const cable=new T.CatmullRomCurve3([[-.115,1.1,.18],[-.17,.93,.18],[-.145,.76,.12],[.038,.735,.1],[.091,.845,.08]].map(v=>new T.Vector3(...v)));
 add(new T.TubeGeometry(cable,14,.009,5,false),0,0,0,ink);
 box(0,1.73,.033,.56,.06,.34,amber);
 box(0,1.94,0,.56,.38,.12,green);
 box(0,2.15,0,.59,.05,.16,amber);
 const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.7}));
 mesh.receiveShadow=true;
 return mesh
}

// One shared housing and one two-faced sign. Retain the box on return.
export function callBoxes(g){
 const base=housing(),frame=mergeGeometries([new T.PlaneGeometry(.54,.35).translate(0,0,.061),new T.PlaneGeometry(.54,.35).rotateY(Math.PI).translate(0,0,-.061)]);
 return t=>{
  const pos=new T.Vector3(t.x,g.world.groundAt(t.x,t.z),t.z);
  const u=g.world.uptown,entry=u?.survey&&covered.includes(t.id)?landing(u,t.id):null;
  const root=new T.Group();
  root.name='Departure · '+t.id;
  root.position.copy(pos);
  const c=document.createElement('canvas');c.width=384;c.height=248;
  const a=c.getContext('2d');
  if(entry){
   c.height=120;
   root.position.y=entry.y;
   a.fillStyle=({cups:'#215854',vera:'#31483f',rustaveli:'#6e281e'})[t.id];
   a.fillRect(0,0,384,120);
   a.strokeStyle='#eabb73';a.lineWidth=2;a.strokeRect(7,7,370,106);
   a.fillStyle='#fce8c2';a.textAlign='center';a.font='bold 43px sans-serif';a.fillText(plates[t.id][0],192,56,352);
   a.font='600 28px sans-serif';a.fillText(plates[t.id][1].toUpperCase(),192,96,350)
  }else{
  a.fillStyle='#123333';a.fillRect(0,0,c.width,c.height);
  a.fillStyle='#ffc65c';a.fillRect(0,0,c.width,52);
  a.textAlign='center';a.fillStyle='#173235';
  a.font='bold 29px sans-serif';a.fillText('☎   0'+(3+trips.findIndex(q=>q.id===t.id))+'   /   თბილისი',192,37);
  a.fillStyle='#e1f8e7';a.font='bold 52px sans-serif';a.fillText(t.ka,192,126,355);
  a.fillStyle='#ffce73';a.fillRect(24,151,336,3);
  a.font='bold 38px sans-serif';a.fillText(tripName(t),192,214,355);
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(entry?new T.PlaneGeometry(2.23,.67):frame,new T.MeshBasicMaterial({map:tex}));
  sign.position.y=1.94;
  root.rotation.y=streetYaw(t,u?.survey&&u.roads);
  if(entry)sign.position.set(0,2.855,-.696);
  else root.add(base.clone());
  root.add(sign);root.visible=false;g.scene.add(root);
  const idle=sign.material.clone();idle.color.set(0x9ab5c2);
  return {pos,root,sign,live:sign.material,idle,entry}
 }
}
