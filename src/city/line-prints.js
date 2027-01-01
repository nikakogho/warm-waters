// Tako's paper rubbing fits above the same direction band as the rail print.
import {CanvasTexture,Mesh,MeshBasicMaterial,PlaneGeometry,SRGBColorSpace} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {paintMosaic} from './line-mosaic-art.js';
const Q=Math.PI/2;
const labels=['↓  LIVE TRACK   /   RELAY 6','←  STREET   ·   FREEDOM SQ','STREET   /   RELAY 6  →','←  STREET   /   RELAY 6','RELAY 6  →'];

// [x,y,z,yaw,width,row]. The low panels sit below existing enamel signs.
export function galleryPrints({x,y,z}){
 return [
  [x+1.976,y+1.18,z+1.43,-Q,2.15,0],
  [x-1.976,y+1.18,z+1.43,Q,2.15,0],
  [-721.04,y-6.9+.79,-498,-Q,1.61,1],
  [-784,11.94,-496.04,Math.PI,2.28,1],
  [-741,14.4,-496.04,Math.PI,1.6,1],
  [-864,12.08,-554.96,0,2.28,2],
  [-787.04,15.08,-553,-Q,2.28,3],
  [-790.96,14.88,-573,Q,1.36,4]
 ]
}

function draw(c,outcome){
 const ink='#183039',paper='#f5e6bf',red='#953e2a',gold='#f1bd5d';
 const rect=(color,...a)=>{c.fillStyle=color;c.fillRect(...a)};
 const text=(v,x,y,n,w,tint)=>{
  c.fillStyle=tint;c.font='bold '+n+'px "Sylfaen",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(v,x,y,w)
 };
 if(outcome)paintMosaic(c,outcome);
 else{
  rect(ink,0,0,1024,512);rect(paper,14,14,996,484);
  for(let i=0;i<3;i++){
   const a=80+i*298;
   rect(red,a,65,270,119);
   for(let j=0;j<4;j++)rect(paper,a+18+j*62,78,46,58);
   for(const d of [36,192])rect(ink,a+d,181,38,22)
  }
  rect(ink,52,203,920,12);
  text('მოქმედი ხაზი',512,309,91,917,ink);
  text('SERVICE GALLERIES',512,425,80,912,red)
 }
 rect(ink,0,512,1024,512);
 labels.forEach((t,i)=>text(t,512,562+i*100,79,958,paper));
 for(const x of [38,986]){
  rect(ink,x-8,29,21,22);rect(gold,x-10,28,18,18)
 }
}

export function galleryArt(scene,poses,outcome){
 const sheet=document.createElement('canvas');
 sheet.width=sheet.height=1024;
 draw(sheet.getContext('2d'),outcome);
 const map=new CanvasTexture(sheet);
 map.colorSpace=SRGBColorSpace;map.anisotropy=4;
 const parts=[];
 for(const [x,y,z,r,w,row] of poses){
  const plane=(height,h,top,bottom)=>{
   const p=new PlaneGeometry(w,height),uv=p.attributes.uv;
   for(let i=0;i<4;i++)uv.setY(i,1-(top+2+(bottom-top-4)*(1-uv.getY(i)))/1024);
   parts.push(p.rotateY(r).translate(x,y+h,z))
  };
  plane(w/2,w/16,0,512);
  plane(w/8,-w/4,512+row*100,612+row*100)
 }
 const mesh=new Mesh(mergeGeometries(parts),new MeshBasicMaterial({map}));
 for(const g of parts)g.dispose();
 mesh.name='Gallery route prints';scene.add(mesh);
 return {outcome,dispose(){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();map.dispose()}}
}
