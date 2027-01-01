// One Honest Frame. The ordinary army truck is also the cargo carrier.
// It never enters the hijack inventory or the live convoy roster.
import * as T from 'three';
import {CAR} from '../vehicles/tune.js';
import {saveCars,restoreCars} from './garage.js';
import {goodsBatch} from './goods-batch.js';

const id='frame-truck',up=new T.Vector3(0,1,0);
function payload(){
 const rack=goodsBatch(false),bundle=goodsBatch(true);
 const tube=(b,x,y,z,r,l,c,n=12)=>b.add(new T.CylinderGeometry(r,r,l,n),x,y,z,c,Math.PI/2);
 rack.box(0,1.91,3.1,1.86,.075,.72,0x8f633a);
 for(let row=0;row<2;row++)for(let i=0;i<6-row;i++){
  const x=(i-2.5+row*.5)*.285,y=2.09+row*.247;
  tube(rack,x,y,3.09,.139,.66,[0xac3048,0xf1ac42,0x307879,0xfbe3c3][(i+2*row)%4]);
  tube(rack,x,y,3.423,.088,.012,0xffdfac);
  tube(rack,x,y,3.432,.038,.015,0x422713,8)
 }
 // Contrast frame and three unequal vertical inventory strokes.
 rack.box(0,1.56,3.68,1.62,.39,.13,0x163c49);
 rack.box(0,1.56,3.75,1.49,.30,.02,0xffce53);
 for(const k of [-1,0,1])rack.box(.32*k,1.56,3.765,k?.085:.205,.23,.015,0x242b32);
 tube(bundle,0,0,0,.123,.63,0xd72231,18);
 for(const k of [-1,1]){
  tube(bundle,0,0,.215*k,.126,.035,0xffcc6a,18);
  tube(bundle,0,0,.316*k,.077,.012,0xd1a563);
  tube(bundle,0,0,.324*k,.034,.01,0x462a1b)
 }
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.82});
 const load=new T.Mesh(rack.finish(),mat),roll=new T.Mesh(bundle.finish(),mat);
 load.name='Marked cloth tailboard';load.position.y=-CAR.ride;
 roll.name='Salvaged cloth';
 return {load,roll}
}

// Find the nearest clear kerb only on destruction, not every frame.
// A wreck can straddle its own pavement, so also test either side of it.
function recovery(g,pos,fallback){
 const u=g.world.uptown,paths=g.ai?.debug?.paths;
 let best=null,limit=Infinity;
 const snap=new T.Vector3();
 function tryAt(x,z){
  const d=(x-pos.x)**2+(z-pos.z)**2;
  if(d>=limit||d<4.8**2)return;
  const y=g.world.groundAt(x,z);
  if(!Number.isFinite(y))return;
  const p=new T.Vector3(x,y,z);
  if(paths?.snap&&(!paths.snap(p,snap,2)||snap.distanceToSquared(p)>1.2**2))return;
  if(g.vehicles.cars.some(k=>k.body.pos.distanceToSquared(p)<((k.body.kit?.extents?.[1]??2.2)+.55)**2))return;
  best=p;limit=d
 }
 function line(pts,w){
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],dx=pts[i][0]-x,dz=pts[i][1]-z,l=Math.hypot(dx,dz);
   if(!l||Math.hypot(pos.x-x,pos.z-z)>Math.sqrt(limit)+l+w)continue;
   const s=((pos.x-x)*dx+(pos.z-z)*dz)/l;
   for(const side of [w,-w])for(const step of [0,-5,5,-8,8]){
    const t=Math.max(0,Math.min(l,s+step))/l;
    tryAt(x+t*dx-side*dz/l,z+t*dz+side*dx/l)
   }
  }
 }
 for(const pts of u.roads||[])line(pts,10.2);
 for(const lane of u.lanes||[])line(lane.points,5.7);
 return best||fallback.clone()
}
export function frameCars(g,site,s,canShoot=()=>!s.departed){
 const v=g.vehicles,{load,roll}=payload(),tail=new T.Vector3(),outward=new T.Vector3();
 let truck,spill;
 const denied={deny:'Read the clipping across the street first'};
 const warns={text:'Take the truck · Lose the photograph',hold:.9};
 const entry=()=>!s.started?denied:s.carrying?{deny:'Deliver the roll on foot'}:
  !s.negative&&canShoot()&&!s.delivered?warns:null;
 function snapshot(){
  if(!truck)return;
  s.car={garage:saveCars([truck],g.world.uptown?.layoutVersion)[0],spill:spill?.toArray()}
 }
 function update(){
  const b=truck.body;
  outward.set(0,0,1).applyQuaternion(b.q);
  tail.copy(b.pos).addScaledVector(outward,3.78).addScaledVector(up.clone().applyQuaternion(b.q),1.56-CAR.ride);
  load.visible=!truck.wreck&&!s.delivered&&g.player.pos.distanceToSquared(b.pos)<105**2;
  if(!truck.wreck&&spill)spill=null;
  if(truck.wreck&&!s.delivered&&!spill){
   spill=recovery(g,b.pos,site.wreck);snapshot();g.city.requestSave?.()
  }
  roll.visible=!!spill&&!s.delivered;
  if(!roll.visible){roll.removeFromParent();return}
  if(s.carrying){
   if(roll.parent!==g.camera)g.camera.add(roll);
   roll.position.set(.18,-.32,-.59);roll.rotation.set(.08,1.37,.12)
  }else{
   if(roll.parent!==g.scene)g.scene.add(roll);
   roll.rotation.set(0,site.yaw,0);roll.position.copy(spill);roll.position.y+=.126
  }
 }
 function restore(){
  g.city.army?.claimVehicle?.('army-camera-b');
  if(v.mine?.id===id)v.driver?.reset?.();
  truck=v.adopt({id,paint:'shuttle',label:'Cloth truck',pos:site.truck.clone(),yaw:site.yaw,entry,
   noRebuild:true,garageLocked:()=>!s.started});
  truck.view.root.add(load);
  if(s.car?.garage)restoreCars([truck],[s.car.garage],g.world.bounds,g.world.uptown);
  const a=s.car?.spill;
  spill=truck.wreck&&Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)?new T.Vector3().fromArray(a):null;
  if(spill&&g.world.bounds&&!g.world.bounds.containsPoint(spill))spill=null;
  update()
 }
 restore();
 return {update,snapshot,restore,get truck(){return truck},get tail(){return tail},get outward(){return outward},get spill(){return spill}}
}
