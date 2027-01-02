import {CAR} from '../vehicles/tune.js';
import {saveEngine,restoreEngine} from '../vehicles/engine.js';
import {saveWindows,restoreWindows} from '../vehicles/windows.js';
import {saveTyres,restoreTyres} from '../vehicles/tyres.js';
import {saveHeads,readHeads} from '../vehicles/headlights.js';
import {saveCustom,applyCustom} from './garage-custom.js';
import {lowBeam} from '../vehicles/coachwork.js';
import {Quaternion,Vector3} from 'three';
import {create,HULL} from '../vehicles/index.js';

import {CITY_ROAD} from '../world/maps/old-town-road.js';
export {CITY_ROAD};
export const PARKING=[
 ['baths-scout','green',...CITY_ROAD[0],...CITY_ROAD[1]],
 ['gomi-runabout','courier',-358,-109.8,-346.3,-106.9],
 ['liberty-saloon','sedan',-259,-282,-270,-282],
 ['square-taxi','taxi',-333,-290,-322,-290],
 ['east-transport','truck',-206,-431,-206,-422],
 ['market-bus','bus',-214,-323,-214,-330],
 ['vera-scout','sand',-333,-459.8,-405,-459.8]
];

// Save parked state, including tilt on steep streets. A mission handover never
// repairs, rights or respawns a stolen vehicle. Checkpoints are taken on foot.
export function saveCars(cars,layout){
 return cars.filter(k=>!k.m?.temporary).map(k=>({id:k.id,layout,at:k.body.pos.toArray(),rot:k.body.q.toArray(),
  health:k.health,fire:k.fire||0,by:k.by,tyres:saveTyres(k)||undefined,
  motor:saveEngine(k)||undefined,glass:saveWindows(k)||undefined,lamps:saveHeads(k),custom:saveCustom(k)}))
}
function valid(a,n){return Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)}
function surveyOverlap(survey,v,body){
 const bypass=!(v.layout>=9)&&survey.bypassBlocked;
 const service=!(v.layout>=10)&&survey.serviceResume;
 const quay=!(v.layout>=11)&&survey.quay;
 if((!bypass&&!service&&!quay)||!valid(v.rot,4))return false;
 const q=new Quaternion().fromArray(v.rot).normalize();
 const stranded=(x,y,z,r)=>quay&&quay.blocked(x,z,r)&&Math.abs(y-quay.original(x,z))<.85;
 if(quay&&body.wheels?.some(w=>{
  const p=new Vector3(w.x,-CAR.ride,w.z).applyQuaternion(q);
  return stranded(v.at[0]+p.x,v.at[1]+p.y,v.at[2]+p.z,.1)
 }))return true;
 return body.spheres.some(({l,r})=>{
  const p=l.clone().applyQuaternion(q);
  const x=v.at[0]+p.x,y=v.at[1]+p.y-r,z=v.at[2]+p.z;
  return stranded(x,y,z,r)||(service&&service(x,y,z,r,2*r))||(bypass&&bypass(x,y,z,r,2*r))
 })
}
export function restoreCars(cars,saved,bounds,survey){
 if(!Array.isArray(saved))return;
 for(const k of cars){
  if(k.m?.temporary)continue;
  let v=saved.find(v=>v?.id===k.id);
  // Check only obsolete survey coordinates. A car embedded in a new gate
  // returns to its bay with its existing damage, never to a foot landing.
  const oldGate=survey&&valid(v?.at,3)&&(
   surveyOverlap(survey,v,k.body)||
   !(v.layout>=7)&&survey.hotelResume?.(v.at[0],v.at[2])||
   !(v.layout>=6)&&survey.courtResume?.(v.at[0],v.at[2]));
  if(v?.repark||oldGate)v={...v,at:k.body.pos.toArray(),rot:k.body.q.toArray()};
  if(!v||!valid(v.at,3)||!valid(v.rot,4)||Math.abs(Math.hypot(...v.rot)-1)>.01||!Number.isFinite(v.health))continue;
  const p=new Vector3(...v.at);
  if(bounds&&!bounds.containsPoint(p))continue;
  const b=k.body;
  b.place(p,0);b.q.fromArray(v.rot).normalize();b.q0.copy(b.q);b.axes();
  k.health=Math.max(0,Math.min(HULL.health,v.health));
  k.by=v.by==='enemy'?'enemy':'player';
  k.running=false;k.wreck=b.dead=k.health===0;k.view.burn(k.wreck);
  k.burning=!k.wreck&&k.health<HULL.health*HULL.fire;
  k.fire=k.wreck&&Number.isFinite(v.fire)?Math.min(9,v.fire):0;
  if(b.wheels)restoreTyres(k,v.tyres);
  restoreEngine(k,v.motor);restoreWindows(k,v.glass);k.blind=readHeads(v.lamps);
  applyCustom(k,v.custom);
  k.view.sync(b,1)
 }
}

// Keep the two narrow bays separate from car-sized pedestrian exclusions.
export function bikeBays(u){
 const point=s=>u.along(u.roads[0],s,8.5);
 return [['betlemi-bike',98],['vera-bike',2842]].map(([id,s])=>[id,'bike',...point(s),...point(s+2)])
}
export function installGarage(g){
 const w=g.world;
 if(g.vehicles||!g.player._||!g.weapons.fx||!g.ai.debug)return;
 g.cityRoute=CITY_ROAD;
 const parking=w.uptown?.survey?[...PARKING.slice(0,2),...w.uptown.parking,...bikeBays(w.uptown)]:PARKING;
 w.markers.vehicles=parking.filter(([,,x,z])=>w.uptown||z>=-180).map(([id,paint,x,z,tx,tz])=>({
  id,paint,pos:new Vector3(x,w.groundAt(x,z),z),yaw:Math.atan2(x-tx,z-tz)
 }));
 const fleet=g.vehicles=create(g);
 fleet.init();fleet.reset();
 const headlights=lowBeam(g.scene);
 let mission=g.mission.id,engine=0;
 // Use the same hearing rules as ordinary motor noise. Restarting cannot
 // summon reinforcements by itself or reveal the driver's exact position.
 g.bus.on('vehicle:ignition',({id,on,pos})=>{
  if(fleet.mine?.id!==id||g.state!=='playing')return;
  if(on)g.ai.noise(pos,16,'engine');
  engine=on?1.25:0
 });
 const {reset,update,snapshot,restore}=w;
 w.reset=function(){
  const carry=mission!==g.mission.id?saveCars(fleet.cars):null;
  mission=g.mission.id;engine=0;
  reset.call(this);fleet.reset();restoreCars(fleet.cars,carry,this.bounds)
 };
 w.snapshot=function(){return {...snapshot.call(this),vehicles:saveCars(fleet.cars,this.uptown?.layoutVersion)}};
 w.restore=function(s){restore.call(this,s);restoreCars(fleet.cars,s?.vehicles,this.bounds,this.uptown)};
 w.update=function(dt,raw){
  update.call(this,dt,raw);fleet.update(dt);headlights(fleet.mine,g.city?.weather?.daylight);
  // An idling or moving scout can be heard even before an actual collision.
  if(!fleet.mine||dt<=0||g.state!=='playing'){engine=0;return}
  if((engine-=dt)<=0){
   const radius=fleet.hum(fleet.mine);
   if(radius>0)g.ai.noise(fleet.mine.body.pos.clone(),radius,'engine');
   engine=1.25
  }
 };
 return fleet
}
