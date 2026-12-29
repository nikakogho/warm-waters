import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// A portable two-faced board, kept out of the walking guard's beat.
// Faces and painted steel use the same small texture and one draw call.
export function checkpointBoard(g,q){
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=256;
 const pen=canvas.getContext('2d');
 const dark='#36362f',ivory='#f3e6c3',red='#a52c20';
 pen.fillStyle=ivory;pen.fillRect(0,0,384,256);
 pen.fillStyle=red;pen.fillRect(7,7,370,155);
 pen.textAlign='center';pen.fillStyle=ivory;pen.font='bold 65px sans-serif';
 pen.fillText('საბუთები',192,72,350);
 pen.font='bold 59px sans-serif';pen.fillText('ДОКУМЕНТЫ',192,141,348);
 pen.fillStyle=dark;pen.font='bold 56px sans-serif';pen.fillText('PAPERS',192,219);
 for(let i=0;i<2;i++){
  pen.fillStyle=red;pen.fillRect(i?309:8,171,66,57);
  pen.fillStyle=ivory;pen.beginPath();pen.moveTo(i?348:47,171);pen.lineTo(i?374:73,171);
  pen.lineTo(i?336:35,228);pen.lineTo(i?310:9,228);pen.fill()
 }
 for(const [i,col] of [dark,ivory,red].entries()){
  pen.fillStyle=col;pen.fillRect(i*128,236,128,20)
 }
 const parts=[];
 function box(x,y,z,w,h,d,paint=0){
  const geo=new T.BoxGeometry(w,h,d),uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,(paint+.5)/3,.04);
  parts.push(geo.translate(x,y,z))
 }
 box(0,1.27,0,1.53,.97,.095);
 for(const side of [-1,1]){
  box(.5*side,.055,0,.23,.14,.7);
  box(.5*side,.48,0,.074,.78,.072,1);
  for(let j=0;j<2;j++)box(.5*side,.24+j*.32,0,.076,.16,.074,2);
  const panel=new T.PlaneGeometry(1.48,.92),uv=panel.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setY(i,.09+.91*uv.getY(i));
  parts.push(panel.rotateY(side<0?Math.PI:0).translate(0,1.27,side*.05))
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({map,roughness:.84}));
 const x=q.x-q.dz*10.05-q.dx*2.6,z=q.z+q.dx*10.05-q.dz*2.6;
 mesh.position.set(x,g.world.groundAt(x,z),z);mesh.rotation.y=Math.atan2(q.dx,q.dz);
 mesh.name='Rustaveli · papers';mesh.receiveShadow=true;g.scene.add(mesh);
 return mesh
}
