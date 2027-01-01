import {MMC_RED} from '../vehicles/mmc-paint.js';
// Key mission vehicles. Local +Z points down the road. The mission owns
// movement, damage, the officer and any dismount. Only the escort seats a rifleman.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {modernScan,modernPanes,cabinFor,sportTrim} from '../vehicles/modern.js';
import {painted,swatched} from '../vehicles/scans.js';
import {sedan} from '../vehicles/sedan.js';
import {interior} from '../vehicles/occupant.js';
import {fleetGeometry} from '../vehicles/fleet.js';
import {militarySeat} from '../actors/vehicle-seats.js';

function keyCar(g,id,color){
 const escort=id==='key-escort',sport=id==='key-sport',style=escort?'suv':sport&&modernScan('coupe')?'coupe':'executive',s=modernScan(style);
 const sw=g=>swatched(g,s.extras.swatch);
 const body=style==='coupe'
  ?mergeGeometries([painted(s.parts.body,color),painted(s.parts.cabin,0xffffff),painted(s.parts.helm,0xffffff)])
  :s?mergeGeometries([painted(s.parts.body,color),sw(interior(cabinFor(style))),...(sport&&style==='executive'?[sportTrim(s)]:[])])
  :sedan(color,'saloon',{open:true});
 const material=(s?.material||body.userData.material)?.clone()??new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
 const mesh=new T.Mesh(body,material);
 mesh.name=id;mesh.receiveShadow=mesh.castShadow=true;
 const wheels=[];
 let glass=null,wheel=null,driver=null,helm=null,distant=null,distantWheel=null;
 if(s){
  const [x,r,front,rear]=s.extras.axle;
  wheel=painted(s.parts.wheel.clone().translate(-x,-r,-front),0xffffff);
  if(style==='coupe'&&s.parts.distant&&s.parts.distantWheel){
   distant=painted(s.parts.distant,color);
   distantWheel=painted(s.parts.distantWheel.clone().translate(-x,-r,-front),0xffffff)
  }
  for(const side of [-1,1])for(const z of [front,rear]){
   const w=new T.Mesh(wheel,material);
   w.position.set(x*side,r,z);w.scale.x=side;w.receiveShadow=true;
   mesh.add(w);wheels.push(w)
  }
  glass=style==='coupe'
   ?new T.Mesh(s.parts.glass.clone(),new T.MeshStandardMaterial({color:0x779bad,metalness:.18,roughness:.12,opacity:.21,transparent:true,depthWrite:false,side:T.DoubleSide}))
   :new T.Mesh(modernPanes(s),new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));
  if(style==='coupe')glass.material.forceSinglePass=true;
  glass.name='Key car glazing';glass.userData.keyGlass=true;glass.raycast=()=>{};glass.renderOrder=2;mesh.add(glass)
 }
 if(escort){
  helm=fleetGeometry('helm','near');
  if(s)helm=sw(helm);
  driver=militarySeat(g,{id,i:2,mesh},0,'driver',helm,mesh,[.378,.59,-.05]);
  driver.userData.keySeat='driver';
 }
 let damaged=false;
 function sync(dt,distanceSquared,{wreck=false,driverOut=false,speed=0}={}){
  if(distant){
   const far=distanceSquared>48**2&&(g.camera?.fov??75)>=45;
   mesh.geometry=far?distant:body;
   for(const w of wheels)w.geometry=far?distantWheel:wheel
  }
  if(wreck!==damaged){
   damaged=wreck;material.color.setScalar(wreck?.06:1);
   if(glass)glass.visible=!wreck
  }
  if(driver){
   driver.visible=!wreck&&!driverOut;driver.userData.inactive=!driver.visible;
   if(driver.visible)driver.tick(dt,!!g.city?.life?.alerted)
  }
  if(!wreck&&speed&&dt>0&&s)for(const w of wheels)w.rotation.x+=speed*dt/s.extras.axle[1]
 }
 function dispose(){
  mesh.removeFromParent();body.dispose();distant?.dispose();distantWheel?.dispose();material.dispose();wheel?.dispose();helm?.dispose();
  glass?.geometry.dispose();glass?.material.dispose();
  driver?.traverse(o=>o.skeleton?.dispose?.())
 }
 return {mesh,style,sync,dispose}
}
export function keyModels(g){
 return {sport:keyCar(g,'key-sport',MMC_RED),suv:keyCar(g,'key-escort',0x495044)}
}
export function keyStaff(g){return keyCar(g,'key-staff',0x303841)}
