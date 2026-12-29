import * as T from 'three';
import {goodsBatch} from './goods-batch.js';

// Local +Z faces the operator. The feed is below the pavement. Nothing
// here participates in collision or ballistic rays.
export function steamHardware(g,base,vent,yaw=0){
 const iron=0x34403e,edge=0x59625b,brass=0xc28d40,wear=0xe1b867,red=0xc42d1c;
 const tau=Math.PI*2,face=Math.PI/2;
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.32});
 function part(b,name){
  const geo=b.finish();
  geo.deleteAttribute('uv');
  const m=new T.Mesh(geo,mat);
  m.name=name;m.receiveShadow=true;
  return m
 }
 function mount(pos,mesh,distance){
  const lod=new T.LOD();
  lod.position.copy(pos);lod.rotation.y=yaw;
  lod.addLevel(mesh,0);lod.addLevel(new T.Group(),distance,.05);
  g.scene.add(lod)
 }
 const body=goodsBatch(true),wheel=goodsBatch(true),needle=goodsBatch(true),cover=goodsBatch(true);
 const drum=(b,x,y,z,r,h,c,n=12,rx=0)=>b.add(new T.CylinderGeometry(r,r,h,n),x,y,z,c,rx);
 // Cast riser and two bolted flanges, narrow enough to read as pipework.
 body.vessel(0,0,0,[[.157,-.09],[.157,.053],[.14,.067],[.096,.067],
  [.086,.11],[.063,.145],[.063,.76],[.098,.8],[.098,.96],[.05,1.01],[.033,1.01],[.033,1.15]],iron);
 for(const y of [.071,.44,.486]){
  const r=y<.1?.124:.094;
  if(y>.1)drum(body,0,y,0,.116,.034,edge);
  for(let i=0;i<6;i++){
   const t=i*tau/6;
   drum(body,r*Math.cos(t),y+.015,r*Math.sin(t),.014,.028,brass,6)
  }
 }
 drum(body,0,.463,0,.109,.014,iron);
 for(const y of [.74,1.008])drum(body,0,y,0,y<1?.082:.054,.031,brass);
 for(const sign of [-1,1]){
  body.add(new T.CylinderGeometry(.062,.062,.08,10),sign*.125,.89,0,edge,0,0,face);
  body.add(new T.CylinderGeometry(.071,.071,.031,8),sign*.169,.89,0,brass,0,0,face);
  body.add(new T.CylinderGeometry(.042,.042,.022,6),sign*.194,.89,0,wear,0,0,face)
 }
 drum(body,0,.9,.115,.051,.092,brass,10,face);
 // Porcelain face, graduated red/green arcs and dark pointer with brass pivot.
 const gy=1.17;
 drum(body,0,gy,.028,.112,.095,brass,24,face);
 drum(body,0,gy,.079,.102,.012,0xffefc4,24,face);
 body.ring(0,gy,.084,.104,.008,wear,0);
 for(let i=-8;i<=8;i++){
  const t=i*Math.PI/12,major=i%4===0;
  body.box(.081*Math.sin(t),gy+.081*Math.cos(t),.087,.006,major?.023:.012,.003,
   i<-3?red:i>3?0x187359:iron,0,0,-t)
 }
 needle.box(0,.026,0,.01,.094,.004,0x201e19);
 drum(needle,0,0,.004,.014,.011,brass,10,face);
 wheel.ring(0,0,0,.123,.016,red,0);
 for(let i=0;i<5;i++){
  const t=i*tau/5;
  wheel.box(.064*Math.sin(t),.064*Math.cos(t),0,.016,.116,.016,red,0,0,-t)
 }
 drum(wheel,0,0,0,.034,.037,red,10,face);
 drum(wheel,0,0,.025,.019,.016,wear,6,face);
 // Pale paint on the rim makes the handwheel's rotation legible.
 wheel.box(0,.123,.014,.032,.021,.008,0xf2dac0);
 const stem=part(body,'Bath main'),hand=part(wheel,'Bleed wheel'),dial=part(needle,'Pressure');
 hand.position.set(0,.9,.145);dial.position.set(0,gy,.096);
 stem.add(hand,dial);mount(base,stem,36);
 drum(cover,0,.004,0,.214,.028,iron,20);
 drum(cover,0,.019,0,.18,.005,0x171919,20);
 cover.ring(0,.021,0,.19,.011,edge);
 for(let i=-4;i<=4;i++){
  const x=i*.036;
  cover.box(x,.028,0,.017,.016,2*Math.sqrt(.18**2-x*x),edge)
 }
 mount(vent,part(cover,'Steam grate'),24);
 let last;
 function update(pressure){
  const p=T.MathUtils.clamp(pressure,0,1);
  if(last===p)return;
  last=p;dial.rotation.z=(.5-p)*3.7;
  hand.rotation.z=(1-p)*tau*.83;hand.position.z=.145+.01*(1-p)
 }
 update(1);
 return {update}
}

