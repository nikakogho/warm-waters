// One dashboard travels with the driver. The atlas never changes. Only
// twelve pointer vertices move, and no extra material is used for parked cars.
import * as T from 'three';
import {HULL,CAR} from './tune.js';
import {variants} from './transport.js';
const sweep=v=>-2.32+4.64*Math.min(1,Math.max(0,v));
export function readings(k){
 return [k.body.speed*.036,k.health/HULL.health]
}
function gauges(){
 const c=document.createElement('canvas');c.width=512;c.height=256;
 const a=c.getContext('2d');
 for(let j=0;j<2;j++){
  a.save();a.translate(128+j*256,128);
  function disk(r,color){
   a.beginPath();a.arc(0,0,r,0,Math.PI*2);a.fillStyle=color;a.fill()
  }
  const metal=a.createLinearGradient(0,-125,0,125);
  ['#faf4dc','#79735d','#292622','#b2afa2','#615842'].forEach((v,i)=>metal.addColorStop(i/4,v));
  disk(127,metal);disk(118,'#0e100f');
  const dial=a.createRadialGradient(0,20,30,0,0,117);
  dial.addColorStop(0,'#2e3732');dial.addColorStop(1,'#131917');disk(113,dial);
  for(let i=0;i<=50;i++){
   a.save();a.rotate(sweep(i/50));
   a.fillStyle=(j?i<12:i>=45)?'#ee7745':'#ffe2a3';
   a.fillRect(i%5?-1:-2,-108,i%5?2:4,i%5?8:16);
   a.restore()
  }
  a.textAlign='center';a.textBaseline='middle';
  for(let i=0;i<=5;i++){
   const angle=sweep(i/5);
   a.font='bold 22px Arial';a.fillStyle='#fcebc5';a.fillText(i*20,74*Math.sin(angle),-74*Math.cos(angle))
  }
  a.fillStyle='#e7c78e';a.font='bold 17px Arial';a.fillText(j?'HULL %':'km/h',0,70);
  a.fillRect(-21,86,42,2);
  a.restore()
 }
 a.fillStyle='#ff633e';a.fillRect(0,0,8,8);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.MeshBasicMaterial({map,side:T.DoubleSide})
}
export function dashboard(){
 let attached=null,mesh;
 const pos=[],uv=[];
 for(let j=0;j<2;j++){
  for(let i=0;i<48;i++)for(const t of [-1,i,i+1]){
   const x=t<0?0:Math.sin(t*Math.PI/24),y=t<0?0:Math.cos(t*Math.PI/24);
   pos.push((j-.5)*.16+x*.054,y*.054,0);uv.push((j+.5+x*.5)/2,.5+y*.5)
  }
 }
 const base=pos.length/3;
 for(let i=0;i<12;i++){pos.push(0,0,0);uv.push(4/512,1-4/256)}
 const geom=new T.BufferGeometry(),p=new T.Float32BufferAttribute(pos,3);
 geom.setAttribute('position',p);geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 return car=>{
  const switched=attached!==car;
  if(switched){
   mesh?.removeFromParent();attached=car;mesh?.rotation.set(0,0,0);
   if(!car)return;
   mesh??=new T.Mesh(geom,gauges());mesh.name='Driver instruments';
   const kit=variants[car.m.paint];
   if(kit?.dash){mesh.position.set(...kit.dash);mesh.rotation.x=-.62}
   else if(kit){
    mesh.position.set(-.38,(kit.tall?1.26:.99)+.045-CAR.ride,kit.eye[2]-.575);

   }else{mesh.position.set(-.39,1.07-CAR.ride,-.496)}
   for(let i=0;i<base;i++)p.setX(i,pos[3*i]+(kit&&!kit.dash?(i<base/2?-.038:.038):0));
   p.clearUpdateRanges();p.needsUpdate=true;geom.computeBoundingSphere();
   (car.view.dash||car.view.root).add(mesh)
  }
  if(!car)return;
  const values=readings(car),spacing=variants[car.m.paint]&&!variants[car.m.paint].dash?.236:.16;
  for(let j=0;j<2;j++){
   const a=sweep(values[j]),sn=Math.sin(a),cs=Math.cos(a);
   for(let i=0;i<6;i++){
    const x=(i===0||i===3||i===5?-.0024:.0024);
    const y=i===2||i>=4?.042:-.009;
    p.setXYZ(base+6*j+i,(j-.5)*spacing+cs*x+sn*y,cs*y-sn*x,.002)
   }
  }
  p.clearUpdateRanges();if(!switched)p.addUpdateRange(base*3,36);p.needsUpdate=true
 }
}
