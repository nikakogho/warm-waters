import {truckCheck} from './truck-check.js';
import {installCapture,retire} from './capture.js';
import {roadObstacle} from './roadblock-geometry.js';
import {cabGlass} from '../vehicles/cab.js';
// The boulevard has its own traffic circuit and radio net. These are deliberately
// separate from the current mission's garrison, alarm tally and clear condition.
import {appendSidecars,bathsCircuit} from './sidecars.js';
import {supplyRoad,projectDistance} from './supply-road.js';
import {appendGroups,berth,groupTraffic,bypass,sightOf} from './army-traffic.js';
import {militaryBench} from '../actors/vehicle-seats.js';
import {troopCarrier} from './troop-carrier.js';
import {installConvoy} from './convoy.js';
import * as T from 'three';
import {sedan} from '../vehicles/sedan.js';
import {streetStyle} from '../vehicles/modern.js';
import {trafficLamps} from '../vehicles/traffic-lamps.js';
import {trafficScare} from './traffic-scare.js';
import {occupant} from '../vehicles/occupant.js';
import {fleetGeometry} from '../vehicles/fleet.js';
import {armyMaterial,bare,cabPanes,carrier,curtain as canvasCurtain,CURTAIN,detail,size,truck as armyTruck} from '../vehicles/army.js';
import {strike,HARD,FAULT} from './traffic-crash.js';
import {patrolRoad} from '../vehicles/patrol.js';

// Only a clear optic can refresh the turret bearing. A short memory lets
// the gun watch a corner without following someone through the building.
export function turretSight(){
 const origin=new T.Vector3(),last=new T.Vector3();
 let age=Infinity,scan=0,clear=false;
 function reset(){age=Infinity;scan=0;clear=false}
 return {reset,get visible(){return clear},update(dt,active,car,player,physics,screen){
  if(!active){reset();return null}
  age+=dt;
  if((scan-=dt)<=0){
   scan=.1;origin.copy(car);origin.y+=2.52;
   clear=false;
   if(!player.hidden&&origin.distanceToSquared(player.pos)<85**2){
    const eye=player.eye();
    clear=!screen?.blocks?.(origin,eye)&&physics.lineOfSight(origin,eye)
   }
   if(clear){last.copy(player.pos);age=0}
  }
  return age<1.8?last:null
 }}
}

const V=(...args)=>new T.Vector3(...args),clamp=T.MathUtils.clamp;
// Extract the rotating cupola above the hull, preserving the hull aerial.
// Both parts reuse the fleet artist's vertex colours and the same origin.
function turretOf(apc){
 const geo=apc.geometry,indices=geo.index.array,p=geo.attributes.position;
 const hull=[],head=[];
 for(let i=0;i<indices.length;i+=3){
  const tri=[indices[i],indices[i+1],indices[i+2]];
  const center=tri.every(k=>Math.abs(p.getX(k))<.89&&p.getY(k)>2.014&&p.getZ(k)>-1.19);
  (center?head:hull).push(...tri)
 }
 const gun=geo.clone();gun.setIndex(head);gun.translate(0,0,.3);geo.setIndex(hull);
 const turret=new T.Mesh(gun,apc.material);turret.position.z=-.3;
 turret.name='Boulevard turret';apc.add(turret);return turret
}
function turretOn(apc,{near,pivot}){
 const turret=new T.Mesh(near.turret,apc.material);turret.position.z=pivot;
 turret.name='Boulevard turret';apc.add(turret);return turret
}
function cameraPost(g,base){
 const group=new T.Group();g.scene.add(group);group.position.copy(base);
 function box(x,y,z,w,h,d,c){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c}));
  o.position.set(x,y,z);group.add(o);return o
 }
 box(0,2,0,.175,4,.175,0x535a54);box(-.18,1.15,0,.5,.91,.74,0xb39c45);
 const lamp=box(-.44,1.39,0,.036,.085,.37,0xff340e);
 box(-.66,3.95,0,1.56,.142,.15,0x747670);
 box(-1.22,3.69,0,.46,.42,.82,0xede3c5);box(-1.22,3.65,.443,.38,.32,.08,0x242424);
 for(const s of [-1,1])box(0,.18,s*.95,.62,.36,2.1,0x8c8879);
 for(let i=0;i<7;i++)box(0,.47,-1.68+i*.56,.56,.225,.55,i%2?0xe6e3d6:0xa12f1b);
 return lamp
}
// One honk can distract a sentry and warn approaching civilian drivers.
// Repeating it can't keep the whole street pinned indefinitely.
export function streetHorn(g,traffic){
 let ready=0;
 g.bus.on('reset',()=>{ready=0});
 g.bus.on('vehicle:horn',({pos})=>{
  const body=g.vehicles?.mine?.body;
  if(!pos||!body||ready>0)return;
  ready=6;
  g.bus.emit('noise',{pos,radius:31,kind:'horn'});
  for(const a of traffic){
   if(a.i<2||a.army||a.away||a.wreck||a.driverOut)continue;
   const q=a.mesh.position,x=pos.x-q.x,z=pos.z-q.z;
   const ahead=x*a.dir.x+z*a.dir.z;
   if(Math.abs(q.y-pos.y)>3||ahead<=0||ahead>28)continue;
   // Only yield if our current paths would meet within two seconds.
   const vx=body.vel.x-a.speed*a.dir.x,vz=body.vel.z-a.speed*a.dir.z;
   const t=-(x*vx+z*vz)/(vx*vx+vz*vz||1);
   if(t>0&&t<2&&(x+t*vx)**2+(z+t*vz)**2<3.5**2)a.stop=Math.max(a.stop||0,1.25)
  }
 });
 return dt=>{if(ready>0)ready-=dt}
}
export function installLife(g,survey=null){
 const {player:P,world:W,bus}=g;
 if(!W.uptown)return {update(){},snapshot:()=>({}),restore(){}};
 const at=(x,z)=>V(x,W.groundAt(x,z),z);
 const road=survey?.road??patrolRoad([[-300,-325],[-300,-526]],W.groundAt);
 const base=survey?null:at(-292,-349),post=base&&cameraPost(g,base),panel=base&&base.clone().add(V(-.18,1.15,0));
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.74});
 const btr=carrier(),ural=armyTruck();
 const traffic=[btr?.near.hull??fleetGeometry('apc','near'),ural?.near??fleetGeometry('shuttle','near'),sedan(0x596c75,survey&&streetStyle('street-saloon')||'saloon'),sedan(0xded7bc,'taxi'),sedan(0x8b4341,'compact')].map((geo,i)=>{
  const mesh=new T.Mesh(geo,geo.userData.material||i<2&&armyMaterial(i?'shuttle':'apc')||mat),box=i<2&&size(i?'shuttle':'apc');mesh.name='Boulevard '+['carrier','truck','saloon','taxi','compact'][i];
  mesh.receiveShadow=true;g.scene.add(mesh);
  return {mesh,offset:(survey?.offsets??[0,-18,-97,-224,-323])[i],half:box?box[1]:i<2?3.5:2.2,width:box?box[0]:i<2?1.45:.92,dir:V(),i}
 });
 const supply=survey&&W.uptown.roads?.length>=2?supplyRoad(W):null;
 if(supply)for(const a of traffic.slice(0,2)){
  a.road=supply;
  a.offset=projectDistance(road,supply,58+a.offset)-58
 }
 // Give the taxi a cross-town fare. The existing supply route reaches
 // Vera, whereas the boulevard loop turns back before Rustaveli Metro.
 const taxi=traffic[3];
 if(supply){
  traffic[2].offset=-road.length*.18;
  taxi.road=supply;taxi.offset=775-58
 }
 // Move one existing driver from the boulevard to the Baths approach.
 // 58 is the convoy phase on a new game. Start 24 m into the outbound leg.
 const baths=survey&&bathsCircuit(W.uptown,W.groundAt),compact=traffic[4];
 if(baths){compact.road=baths;compact.offset=24-58}
 if(survey)appendSidecars(g,traffic);
 const apc=traffic[0].mesh,turret=btr?turretOn(apc,btr):turretOf(apc);
 const mouth=btr?.muzzle??V(0,2.52,2.86);
 if(btr){const a=detail(apc,btr.near.hull,btr.far.hull),b=detail(turret,btr.near.turret,btr.far.turret);traffic[0].lod=d2=>{a(d2);b(d2)}}
 if(ural)traffic[1].lod=detail(traffic[1].mesh,ural.near,ural.far);
 const groups=survey?appendGroups(g,traffic,{carrier:btr,truck:ural}):[];
 for(const a of traffic)if(a.army&&a.models){
  if(a.army==='truck')a.lod=detail(a.mesh,ural.near,ural.far);
  else{const x=detail(a.mesh,btr.near.hull,btr.far.hull),y=detail(a.head,btr.near.turret,btr.far.turret);a.lod=d2=>{x(d2);y(d2)}}
 }
 const walkers=survey?.walkers??Array.from({length:12},(_,i)=>({x:-300+(i%2?9.33:-9.33),phase:(i*31)%380,actor:null}));
 let sent=false;
 const convoy=installConvoy(g,traffic,react);
 // Prepare shared shells once, after convoy assigns individual damage paint.
 // No geometry creation when the first car comes into view.
 for(const a of traffic){
  if(a.i>1&&!a.army)a.cabin=occupant(a.mesh,{seed:a.i});
  const kind=a.i===0?'apc':a.i===1?'shuttle':a.army;
  a.lamps=trafficLamps(a.mesh,kind==='truck'?'shuttle':kind)
 }
 bus.on('city:parcelRescued',({car,reason})=>{
  if(!car||reason==='recovered')return;
  const a=traffic.find(v=>v.id===car);
  if(a&&!a.wreck&&!a.driverOut)a.lamps?.thanks()
 });
 convoy.restore(null,road.length,58);
 const patrols=groups.length?groupTraffic(g,traffic,groups,turretSight(),mouth):null;patrols?.reset();
 // Campaign restore precedes startMission's reset. Preserve this one restored
 // cooldown without carrying a previous session's schedule into a fresh game.
 let restoredSchedule;
 if(patrols)bus.on('reset',()=>{
  for(const a of traffic.slice(0,2))a.away=false;
  patrols.reset(restoredSchedule);restoredSchedule=undefined
 });
 const seats=[],kits=new Map(),truck=traffic[1];
 truck.glass=cabGlass(truck.mesh,cabPanes()??undefined);
 const flap=new T.Mesh(canvasCurtain()??fleetGeometry('cargo-flap','near'),truck.mesh.material);
 flap.position.set(...(ural?CURTAIN:[0,3.019,-3.227]));flap.name='Rolled rear curtain';truck.mesh.add(flap);
 let tail=0;
 function curtain(dt){
  if(transport.manifest.length&&!truck.wreck&&transport.eta<=1)tail=1.4;
  else tail=Math.max(0,tail-dt);
  const goal=tail>0?.065:1;
  flap.scale.y+=clamp(goal-flap.scale.y,-2.35*dt,2.35*dt)
 }
 function load(list){
  for(const seat of seats)if(seat)truck.mesh.remove(seat);
  if(truck.wreck)return;
  for(const [i,q] of list.entries()){
   const kind=q.type==='heavy'?'bench-heavy':'bench-rifleman';
   if(!kits.has(kind))kits.set(kind,bare(fleetGeometry(kind,'near')));
   const side=q.side??i,seat=seats[side]??=militaryBench(g,truck,side);
   seat.name='Replacement '+q.id;seat.userData.rider=q.id;
   seat.load(kind,kits.get(kind));
   seat.position.set(side?.52:-.52,0,-2.44);
   truck.mesh.add(seat)
  }
 }
 const transport=troopCarrier(truck,supply||road,load);
 const checkIn=supply?truckCheck(g,traffic[0],truck,transport):null;
 const skip=supply&&groups.length?bypass(g,traffic.slice(0,2),()=>transport.manifest.length>0||!!g.city.seizures?.truckBusy||!!truck.checkingIn||!!g.city.resistance?.spikes||alert>0):null;
 let answeringFire=false;
 const optic=turretSight(),horn=streetHorn(g,traffic),scare=trafficScare(bus);let radio=0;
 let alert=0,cooldown=0,fire=0,burst=0,cameraOff=!!survey,turretOff=false,panic=0;
 function withdraw(a){
  if(a.i===0){turretOff=true;alert=0;optic.reset();radio=0}
  else {sent=true;transport.cancel();tail=0}
 }
 const capture=installCapture(g,traffic,transport,withdraw,patrols);
 const toast=(text,mood)=>g.ui?.toast?.(text,mood);
 const led=()=>{if(!post)return;post.material.emissive.setHex(cameraOff?0:0xff2104);post.material.color.setHex(cameraOff?0x292d2b:0xff340e)};
 led();
 let hitT=0;
 function react(a,turret,by,crewHit=false){
  panic=8;
  if(a.army){
   for(const k of patrols.partners(a))k.stop=Math.max(6,k.stop||0);
   if(!crewHit&&by==='player'&&(a.wreck||hitT<=0)){
    toast((a.army==='apc'?'Carrier':'Transport')+(a.wreck?' destroyed':'  ·  '+Math.ceil(100*a.health/a.max)+'% hull'),a.wreck?'good':'warn');hitT=.8
   }
  }
  else if(a.i<2){
   // The escort takes up a firing position. Once released, each driver
   // accelerates separately, so one roadblock does not freeze the city.
   for(const k of traffic.slice(0,2))k.stop=Math.max(6,k.stop||0);
   if(!a.i&&(a.wreck||turret&&a.health<a.max*.5)&&!turretOff){
    turretOff=true;alert=0;bus.emit('city:gunOff',{pos:apc.position.clone()})
   }
   if(!crewHit&&by==='player'&&(a.wreck||hitT<=0)){
    const name=a.i?'Transport':'Carrier';
    toast(name+(a.wreck?' destroyed':'  ·  '+Math.ceil(100*a.health/a.max)+'% hull'),a.wreck?'good':'warn');
    hitT=.8
   }
  }
  else if(!a.wreck)a.stop=Math.max(.65,a.stop||0);
  if(by==='player')alarm()
 }
 function disable(){
  if(cameraOff)return;
  cameraOff=true;led();toast('Rustaveli camera offline','good');bus.emit('city:cameraOff',{pos:base.clone()})
 }
 // One reserve pair for the boulevard. Only a witnessed vehicle offence
 // calls them out. They investigate the report, not the player's live position.
 function reportCar(){
  alarm();
  if(survey||sent||g.mission?.id!=='stairs'||!g.story?.roaming)return;
  for(const [x,z] of [[-322,-367],[-279,-367],[-287,-405],[-316,-308]]){
   const point=at(x,z);
   if(point.distanceToSquared(P.pos)<22**2||g.physics.lineOfSight(P.eye(),point.clone().add(V(0,1.6,0))))continue;
   if(g.ai.dispatchPair(point,P.pos.clone())){
    sent=true;toast('Two soldiers are checking the road','warn');break
   }
  }
 }
 bus.on('city:brandish',({observer}={})=>{
  if(String(observer).startsWith('boulevard-')||apc.position.distanceToSquared(P.pos)<100**2)alarm()
 });
 function alarm(){
  if(turretOff||traffic[0].gunnerOut)return;
  if(!alert){toast('Radio alert   ·   Break sight with the convoy','warn');fire=1.4;burst=0;g.journal?.mark('city:alert',{street:'Rustaveli'})}
  alert=35;panic=8
 }
 if(base)bus.on('reset',()=>P.addInteractable({kind:'camera',id:'boulevard',pos:base,hold:1.2,radius:2.6,text:'Disconnect traffic camera',enabled:()=>!cameraOff,onUse:disable}));
 bus.on('city:transmission',alarm);
 if(!survey)bus.on('city:checkpointReport',alarm);
 const ray=new T.Ray(),sphere=new T.Sphere(panel,.47),hit=V();
 bus.on('shot',({by,pos,dir,suppressed})=>{
  if(by!=='player'||!pos||!dir)return;
  if(!cameraOff&&pos.distanceToSquared(panel)<180**2&&ray.set(pos,dir).intersectSphere(sphere,hit)&&g.physics.lineOfSight(pos,hit)){
   disable();g.weapons.fx.impact(hit.clone(),dir.clone().negate(),'metal')
  }
  if(pos.distanceToSquared(apc.position)<(suppressed?12:78)**2||!cameraOff&&pos.distanceToSquared(panel)<40**2)alarm();
  if(survey||Math.abs(pos.x+300)<58&&pos.z< -300)panic=6
 });
 bus.on('explosion',({pos,radius=6,by})=>{
  if(!cameraOff&&pos.distanceTo(panel)<radius)disable();
  if(!turretOff&&pos.distanceTo(apc.position)<radius+1.8){
   alert=0;turretOff=true;toast('Convoy gun disabled','good');bus.emit('city:gunOff',{pos:apc.position.clone()})
  }else if(by!=='resistance'&&pos.distanceToSquared(apc.position)<90**2)alarm()
 });
 function position(a,dt=0){
   const roadway=a.road||road;
   const t=a.s/roadway.step,i=Math.floor(t),n=roadway.pts.length;
   const p=roadway.pts[i%n],q=roadway.pts[(i+1)%n],r=roadway.pts[(i+2)%n];
   const m=a.mesh;m.position.lerpVectors(p,q,t-i);
   a.dir.subVectors(q,p).lerp(hit.subVectors(r,q),t-i).normalize();m.rotation.y=Math.atan2(a.dir.x,a.dir.z)+(a.veer||0);
   if(survey){m.rotation.order='YXZ';m.rotation.x=-Math.asin(clamp(a.dir.y,-1,1))}
   m.position.x+=a.dir.z*a.shift;m.position.z-=a.dir.x*a.shift;
   const d2=P.pos.distanceToSquared(m.position);
   m.visible=d2<sightOf(a)**2;m.castShadow=d2<65**2;
   // through the glasses it is as close as it looks
   if(a.lod&&m.visible)a.lod(d2*(g.camera?.fov?Math.tan(g.camera.fov*Math.PI/360)/.767:1)**2);
   if(a.cabin&&(a.cabin.near||m.castShadow)){
    a.look=g.city?.roadInspections?.examiner?.(a);
    a.cabin.sync(dt,d2,a)
   }
 }
 function place(){for(const a of traffic)if(!a.captured&&!a.away)position(a)}
 // Project oriented chassis onto the other driver's forward/right axes.
 function project(dir,axis,w,h){
  if(!axis)return [w,h];
  const f=Math.abs(dir.dot(axis)),r=Math.abs(dir.x*axis.z-dir.z*axis.x);
  return [f*w+r*h,f*h+r*w]
 }
 // The driven car, or Tako on foot, against one traffic vehicle. Null when it is out of the way;
 // `normal` points away from the traffic vehicle and is there only when they touch.
 function contact(a,car){
  const d=hit.subVectors(car?.pos||P.pos,a.mesh.position);
  if(Math.abs(d.y)>2.8||d.lengthSq()>18**2)return null;
  const forward=d.dot(a.dir),side=d.x*a.dir.z-d.z*a.dir.x;
  const [w,h]=car?project(a.dir,car.B,...(car.kit?.extents??[1,2.2])):[.34,.36];
  const clearance=a.width+w,length=a.half+h;
  if(Math.abs(side)>clearance)return null;
  const across=clearance-Math.abs(side),along=length-Math.abs(forward);
  const normal=along<=0?null:along<across?a.dir.clone().multiplyScalar(Math.sign(forward)||1):V(a.dir.z,0,-a.dir.x).multiplyScalar(Math.sign(side)||1);
  return {forward,length,across,along,normal}
 }
 // Same consequences as against a parked car. Soldiers hear it like any other crash. Only a
 // military vehicle that the player drives into also counts as an attack on the convoy.
 function crash(a,car,normal){
  const e=strike(a,car,normal);
  if(!e||e.v<=HARD)return;
  const army=a.i<2||!!a.army,attack=e.own>FAULT&&(army||!survey);
  let harm=(e.v-5)*5;
  // a civilian car is left standing by an accident, however fast: its driver must not blow up
  if(!army)harm=Math.min(harm,a.health-a.max*.15);
  convoy.hit(a,harm,attack?'player':'accident');
  if(!a.wreck)a.stop=Math.max(a.stop||0,e.v>10?5:2.5);
  if(attack)reportCar()
 }
 function obstruction(a){
  const p=a.mesh.position;
  function penetration(q,axis,w,h){
   const x=q.x-p.x,z=q.z-p.z;
   if(Math.abs(q.y-p.y)>2.8||Math.abs(x)>10||Math.abs(z)>10)return 0;
   const [width,length]=project(a.dir,axis,w,h);
   let depth=Math.min(width+a.width-Math.abs(a.dir.z*x-a.dir.x*z),length+a.half-Math.abs(a.dir.x*x+a.dir.z*z));
   if(axis&&depth>0){
    const [l,m]=project(axis,a.dir,a.width,a.half);
    depth=Math.min(depth,l+w-Math.abs(axis.z*x-axis.x*z),m+h-Math.abs(axis.x*x+axis.z*z))
   }
   return depth
  }
  const hull=g.physics?.tankHull;
  let depth=hull?.root.visible?Math.max(0,penetration(hull.root.position,hull.dir,hull.width,hull.half)):0;
  if(!(a.ghost>0))for(const b of traffic)if(b!==a&&!b.away)depth=Math.max(depth,penetration(b.mesh.position,b.dir,b.width,b.half));
  for(const car of g.vehicles?.cars||[])depth=Math.max(depth,penetration(car.body.pos,car.body.B,...(car.body.kit?.extents??[1,2.2])));
  if(P.mode==='walk')depth=Math.max(depth,penetration(P.pos,null,.34,.34));
  return depth
 }
 // Where two rounds cross at a turnaround, two drivers can end up nose to flank, each waiting for the other. After some
 // seconds the one who is only held by the other squeezes past. Never when the player, his car or somebody on foot is in the way.
 function unjam(a,dt,front,shoved,open){
  a.ghost=Math.max(0,(a.ghost||0)-dt);
  const turned=front&&front.dir.dot(a.dir)<.85&&!front.stop&&!front.held&&!front.wreck&&!front.driverOut&&!front.checkingIn;
  a.jam=open&&a.speed<.25&&!a.stop&&!a.driverOut&&!a.held&&(shoved||turned)?(a.jam||0)+dt:Math.max(0,(a.jam||0)-dt*2);
  if(a.jam>3&&!traffic.some(b=>b.ghost>0&&b.mesh.position.distanceToSquared(a.mesh.position)<40**2)){a.jam=0;a.ghost=2.6}
 }
 // Local steering on the parallel straightaways. Deflect toward the
 // median past a wreck and merge once the rear has cleared. On a bend
 // or when room runs out, queue behind the obstacle instead.
 // Every driver sees the same ten pooled pedestrians. Collect the visible
 // walkers once instead of scanning every street for each passing vehicle.
 const footTraffic=[];
 function drive(dt){
  footTraffic.length=0;
  if(survey)for(const w of walkers)if(w.actors?.length){
   for(const actor of w.actors)if(actor?.root.visible)footTraffic.push(actor.root.position)
  }
  for(const a of traffic){
   if(a.away)continue;
   if(a.captured||a.wreck){
    a.crew?.roadblock?.(dt,null);
    if(a.cabin?.near)a.cabin.sync(0,Infinity,a);
    continue
   }
   const p=a.mesh.position;
   let limit=a.limit,shift=0,front=null;
   if((a.i<2||a.army)&&g.city?.forts?.offline('fuel'))limit*=.65;
   const avoid=(other,width,half,stationary)=>{
    const dx=other.x-p.x,dz=other.z-p.z;
    const ahead=dx*a.dir.x+dz*a.dir.z;
    if(ahead< -14||ahead>26)return;
    const side=dx*a.dir.z-dz*a.dir.x+a.shift;
    if(stationary&&(survey?a.limit>=9:Math.abs(a.dir.z)>.96&&p.z<-338&&p.z>-512)&&Math.abs(side)<width+a.width+.35){
     const target=side+width+a.width+.4;
     if(target<=4){
      const turn=clamp((22-ahead)/12,0,1)*clamp((ahead+14)/6,0,1);
      shift=Math.max(shift,target*turn);limit=Math.min(limit,7.5)
     }
    }
    if(ahead>0&&Math.abs(side-a.shift)<a.width+width+.15)
     limit=Math.min(limit,Math.max(0,(ahead-a.half-half-1.2)*1.7))
   };
   if(!(a.ghost>0))for(const b of traffic)if(b!==a&&!b.away){
    const was=limit;avoid(b.mesh.position,b.width,b.half,b.wreck||b.driverOut||(a.i<2||a.army)&&b.held);
    if(limit<was&&limit<.3)front=b
   }
   if(g.city?.keyTraffic)for(const b of g.city.keyTraffic)
    if(b.active)avoid(b.mesh.position,b.width,b.half,b.speed<.5);
   const roadOnly=limit;
   const hull=g.physics?.tankHull;
   if(hull?.root.visible&&hull.root.position.distanceToSquared(p)<32**2&&Math.abs(hull.root.position.y-p.y)<2.8){
    const [w,h]=project(a.dir,hull.dir,hull.width,hull.half);
    avoid(hull.root.position,w,h,true)
   }
   let blocker=null;
   for(const k of g.vehicles?.cars||[])if(k!==g.vehicles.mine){
    const obstacle=roadObstacle(a,k);
    if(!obstacle)continue;
    avoid(k.body.pos,obstacle.width,obstacle.brakeHalf,obstacle.stationary);
    if(obstacle.blocked)blocker=k
   }
   if(survey)for(const w of survey.crossing){
    const walker=w.actors[0];
    if(walker)avoid(walker.root.position,.48,.4,false)
   }
   if(a.road)for(const pos of footTraffic)avoid(pos,.48,.4,false);
   const kerb=a.berth?berth(a,traffic):null;
   if(kerb!==null){shift=kerb;limit=Math.min(limit,a.berth?.limit??limit)}
   if(a.engineLimp)limit=Math.min(limit,4.2);
   if((a.stop-=dt)>0)limit=0;else a.stop=0;
   if(a.crew?.roadblock?.(dt,blocker)){
    // Hold the cab still until the investigating passenger returns.
    a.speed=0;limit=0;shift=a.shift
   }
   if(a.driverOut)limit=0;
   const open=limit>=roadOnly;let shoved=false;
   const oldS=a.s,oldShift=a.shift,oldDepth=obstruction(a);
   // shoved backwards in a crash: it skids to a halt first
   a.speed=a.speed<0?Math.min(0,a.speed+9*dt):clamp(limit,a.speed-17*dt,a.speed+3.4*dt);
   a.shift+=clamp(shift-a.shift,-2.9*dt,2.9*dt);
   // its nose follows the way to the kerb and back
   if(a.berth||a.veer)a.veer=a.speed>.4?a.veer+(Math.atan((a.shift-oldShift)/(a.speed*dt))-a.veer)*Math.min(1,dt*6):Math.abs(a.veer)<.004?0:a.veer;
   {const n=(a.road||road).length;a.s=(a.s+a.speed*dt+n)%n}
   position(a,dt);
   if(obstruction(a)>oldDepth+.0001){
    // it drove into the player's vehicle: that counts, before it is put back
    const car=g.vehicles?.mine?.body,c=car&&a.speed>1.5&&contact(a,car);
    if(c?.normal)crash(a,car,c.normal);
    shoved=!c&&!(P.mode==='walk'&&P.pos.distanceToSquared(p)<6**2)&&!(g.vehicles?.cars||[]).some(k=>k.body.pos.distanceToSquared(p)<7**2);
    a.s=oldS;a.shift=oldShift;a.speed=0;position(a)
   }
   if(groups.length)unjam(a,dt,front,shoved,open)
  }
 }
 // A driver looks a second and a half down his own lane, round the bend too, and stops when the player's
 // vehicle is coming the other way on his side.
 function meets(a,path,car){
  const {x,z}=car.vel;if(x*x+z*z<9||a.mesh.position.distanceToSquared(car.pos)>40**2||x*a.dir.x+z*a.dir.z>0)return false;
  for(let t=.25;t<1.6;t+=.25){
   const p=path.pts[Math.floor((a.s+Math.max(a.speed,0)*t)/path.step)%path.pts.length];
   if(Math.abs(p.y-car.pos.y)<3&&(car.pos.x+x*t-p.x)**2+(car.pos.z+z*t-p.z)**2<2.5**2)return true
  }
  return false
 }
 function crowd(dt){
  if(survey)return survey.crowd(dt,traffic);
  for(const [i,w] of walkers.entries()){
   const v=(panic>0?3.65:1.05+i%4*.12),t=w.phase%380;
   const z=-328-Math.min(t,380-t),x=w.x+.36*Math.sin(Math.PI*t/190);
   const d2=(P.pos.x-x)**2+(P.pos.z-z)**2;
   if(d2>1.2)w.phase=(w.phase+v*dt)%380;
   if(d2>92**2){if(w.actor)w.actor.root.visible=false;continue}
   const a=w.actor??=g.actors.spawn('civilian',{variant:i%6,id:'terrace-walker-'+i});
   a.root.visible=true;a.root.position.set(x,W.groundAt(x,z),z);a.root.rotation.y=t<190?0:Math.PI;
   a.setMove(d2>1.2?v:0)
  }
 }
 function update(dt){
  if(!(dt>0)||g.state!=='playing')return;
  horn(dt);cooldown-=dt;panic-=dt;alert=Math.max(0,alert-dt);
  const mine=g.vehicles?.mine,car=mine?.body;
  const close=survey?true:P.pos.z< -277&&Math.abs(P.pos.x+300)<56;
  convoy.update(dt);hitT-=dt;scare.update(dt);patrols?.update(dt);skip?.(dt);
  for(const a of traffic){
   if(a.captured||a.away)continue;
   const path=a.road||road;
   a.limit=path.pts[Math.floor(a.s/path.step)%path.pts.length].v;
   // Only the responding carrier accelerates, before ordinary yielding,
   // braking, obstacles, fuel limits and crew loss take precedence.
   if(a.chasing&&a.limit>9&&path.pts[Math.floor((a.s+16)/path.step)%path.pts.length].v>9)a.limit=19;
   // On a broad two-way avenue a vehicle crossing the centre line to
   // turn around must first yield to oncoming through traffic.
   if(car&&path.turns){
    // These hairpins follow slow bends. Yield before entering, even at
    // low speed. Never stop halfway across the oncoming lane to yield.
    for(const {entry,dir} of path.turns){
     const dx=entry.x-a.mesh.position.x,dz=entry.z-a.mesh.position.z;
     const ahead=dx*dir.x+dz*dir.z;
     if(ahead<0||ahead>9||a.dir.dot(dir)<.7)continue;
     const x=car.pos.x-entry.x,z=car.pos.z-entry.z;
     if(x*x+z*z<48**2&&x*dir.x+z*dir.z>0&&car.vel.dot(dir)<-1)a.limit=0
    }
   }
   // only for one who comes the other way: whoever follows him would run into his back
   if(survey&&car&&a.limit>9&&(car.pos.x-a.mesh.position.x)*a.dir.x+(car.pos.z-a.mesh.position.z)*a.dir.z>0){
    const turn=path.pts[Math.floor((a.s+9)/path.step)%path.pts.length];
    if(turn.v<9&&car.pos.distanceToSquared(turn)<48**2&&
       (turn.x-car.pos.x)*car.vel.x+(turn.z-car.pos.z)*car.vel.z>0)a.limit=0
   }
   if(!a.army){
    a.limit=scare.limit(a,path,traffic)
   }
   // patrols cut the sharp bends too; once they are after him they do not wait
   if(car&&(a.extra||!a.army)&&!(a.army&&g.city?.occupation?.wanted)&&meets(a,path,car))a.limit=0
  }
  if(close){
   for(const a of traffic){
    if(a.captured||a.away)continue;
    const c=contact(a,car);
    if(!c)continue;
    if(c.forward>=0)a.limit=Math.min(a.limit,Math.max(0,(c.forward-c.length-.65)*2.5));
    if(!c.normal)continue;
    const {normal,across,along}=c;
    if(car){
     crash(a,car,normal);
     car.pos.addScaledVector(normal,Math.min(1.5,across,along));car.wake()
    }else if(P.mode==='walk'){
     P.pos.addScaledVector(normal,Math.min(.55,across,along));P._?.move?.motor.resolve(P.pos,P.height,false)
    }
   }
   if(!cameraOff){
    const d=P.pos.distanceToSquared(base);
    if(d<42**2&&cooldown<=0&&!alert){toast('Camera ahead   ·   Keep below 30 km/h or cut power at the striped barrier','warn');cooldown=24}
    if(car&&car.speed>30/3.6&&d<18**2&&g.physics.lineOfSight(panel,P.eye()))reportCar()
   }
  }
  transport.update(dt);checkIn?.update(dt);curtain(dt);drive(dt);crowd(dt);
  for(const seat of seats)if(seat?.parent)seat.tick(dt,alert>0);
  for(const a of traffic)if(!a.away)a.lamps?.sync(dt,a,{road:a.road||road,daylight:g.city?.weather?.daylight});
  answeringFire=false;
  if(turretOff||traffic[0].gunnerOut)return;
  radio-=dt;
  // An APC may turn toward a reported plate during the warning. Only a
  // sustained sighting releases fire. A separate combat alert is unchanged.
  const plate=g.city?.occupation?.plateWatch;
  const playerTrack=optic.update(dt,alert>0||!!plate?.tracking,apc.position,P,g.physics,g.city?.steam);
  const support=g.city?.resistance?.support;
  const counter=!playerTrack&&support?.target;
  const tracking=counter||playerTrack;
  const yaw=tracking?Math.atan2(tracking.x-apc.position.x,tracking.z-apc.position.z)-apc.rotation.y:0;
  const delta=yaw-turret.rotation.y,error=Math.atan2(Math.sin(delta),Math.cos(delta));
  turret.rotation.y+=clamp(error,-2.5*dt,2.5*dt);
  if(counter){
   answeringFire=true;
   if(Math.abs(error)<.12)support.reply(turret.localToWorld(mouth.clone()));
   return
  }
  if(!alert&&!plate?.engaged){
   if(plate?.tracking){fire=0;burst=0}
   return
  }
  if(!tracking||!optic.visible||P.hidden||Math.abs(error)>.22)return;
  fire-=dt;
  if(fire>0)return;
  const muzzle=turret.localToWorld(mouth.clone()),eye=P.eye().clone();
  if(!g.physics.lineOfSight(muzzle,eye)){fire=.3;return}
  if(radio<=0&&g.story?.roaming&&g.mission.id==='stairs'){
   radio=2.5;
   bus.emit('ai:sighting',{id:'boulevard-apc',target:P.pos.toArray()})
  }
  const dir=eye.sub(muzzle);dir.y-=.35;
  dir.add(V(Math.random()*1.6-.8,Math.random()-.5,Math.random()*1.6-.8));
  g.weapons.enemyFire(muzzle,dir.normalize(),{type:'lmg',damage:12,enemy:{id:'boulevard-apc',pos:apc.position}});
  burst=(burst+1)%4;fire=burst?.14:1.55
 }
 place();
 return {capture,raid:patrols?.raid,get answeringFire(){return answeringFire},get turretReady(){return !turretOff&&!traffic[0].gunnerOut&&!traffic[0].wreck},
  update,walkers,crossings:survey?.crossing,traffic,transport,damageTraffic:convoy.hit,get sent(){return sent||transport.manifest.length>0},markSent(){sent=true},get alerted(){return alert>0},snapshot:()=>({patrolSchedule:patrols?.snapshot?.(),taxiRoute:supply&&taxi.road===supply?1:undefined,bathsRoute:baths&&compact.road===baths?1:undefined,supplyRoute:supply?1:undefined,transport:transport.snapshot(),cameraOff,turretOff,sent,alert,distance:traffic[0].s,traffic:convoy.snapshot(),phases:walkers.map(w=>w.phase)}),
  restore(s){
   if(!s)return;
   checkIn?.reset();optic.reset();answeringFire=false;scare.reset();radio=0;for(const a of traffic)a.lamps?.reset();
   sent=s.sent===true;cameraOff=!!survey||s.cameraOff===true;turretOff=s.turretOff===true;led();
   alert=!turretOff&&Number.isFinite(s.alert)?clamp(s.alert,0,35):0;fire=1.4;
   let saved=s.traffic,cargo=s.transport;
   if(baths){
    const old=!s.bathsRoute&&Array.isArray(saved)&&saved.find(a=>a?.id===compact.id);
    // Leave legacy damage, wrecks and stopped cars exactly where they were.
    // Transfer only ordinary moving traffic, once, on loading a checkpoint.
    const keep=old&&Number.isFinite(old.s)&&(old.health<compact.max||old.fire||old.stop||old.crew);
    compact.road=keep?undefined:baths;
    if(old&&!keep)saved=saved.map(a=>a===old?{...a,s:24,shift:0}:a)
   }
   if(supply){
    // Keep old wrecks and stopped taxis in place. Project live passengers
    // onto the corresponding lane rather than restarting the whole trip.
    const old=!s.taxiRoute&&Array.isArray(saved)&&saved.find(a=>a?.id===taxi.id&&Number.isFinite(a.s));
    const turn=old&&road.pts[Math.floor(clamp(old.s,0,road.length)/road.step)%road.pts.length].v<9;
    const keep=old&&(turn||old.health<taxi.max||old.fire||old.stop||old.crew);
    taxi.road=keep?undefined:supply;
    if(old&&!keep)saved=saved.map(a=>a===old?{...a,s:projectDistance(road,supply,clamp(a.s,0,road.length))}:a)
   }
   if(supply&&!s.supplyRoute){
    const migrate=d=>projectDistance(road,supply,clamp(d,0,road.length));
    if(Array.isArray(saved))saved=saved.map(a=>
     ['boulevard-apc','boulevard-truck'].includes(a?.id)&&Number.isFinite(a.s)?{...a,s:migrate(a.s)}:a);
    if(Number.isFinite(cargo?.stop))cargo={...cargo,stop:migrate(cargo.stop)}
   }
   convoy.restore(saved,road.length,Number.isFinite(s.distance)?clamp(s.distance,0,road.length):58);
   for(const a of traffic.slice(0,2))a.away=false;
   restoredSchedule=s.patrolSchedule;patrols?.reset(restoredSchedule);transport.restore(cargo);tail=0;flap.scale.y=1;
   for(const a of traffic)if(a.captured){retire(a);withdraw(a)}
   if(traffic[0].wreck){turretOff=true;alert=0}
   walkers.forEach((w,i)=>{if(Number.isFinite(s.phases?.[i]))w.phase=clamp(s.phases[i],0,survey?2*w.span:380)});
   place()
  }}
}
