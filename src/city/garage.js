import {Vector3} from 'three';
import {create,HULL} from '../vehicles/index.js';

// Data Guluas approach, then west on Betlemi. Also used by route validation.
export const CITY_ROAD=[
 [-99,-1],[-109.6,-14.1],[-123.3,-27.1],[-132.5,-38.6],[-142.4,-54.5],
 [-150.2,-71],[-151.7,-76.7],[-152.6,-87],[-160.7,-90],[-177.9,-92.8],
 [-209.2,-104.1],[-214,-102.6],[-241.9,-114.9],[-252.5,-120.5],
 [-265,-125.7],[-273.4,-126.1],[-294.3,-123.3],[-312.5,-124],
 [-323.4,-126.9],[-339.7,-134.3],[-367,-138.9]
];
export const PARKING=[
 ['baths-scout','green',...CITY_ROAD[0],...CITY_ROAD[1]],
 ['gomi-runabout','sand',-358,-109.8,-346.3,-106.9]
];

// Save parked state, including tilt on steep streets. A mission handover never
// repairs, rights or respawns a stolen vehicle. Checkpoints are taken on foot.
export function saveCars(cars){
 return cars.map(k=>({id:k.id,at:k.body.pos.toArray(),rot:k.body.q.toArray(),
  health:k.health,fire:k.fire||0,by:k.by}))
}
function valid(a,n){return Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)}
export function restoreCars(cars,saved,bounds){
 if(!Array.isArray(saved))return;
 for(const k of cars){
  const v=saved.find(v=>v?.id===k.id);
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
  k.view.sync(b,1)
 }
}

export function installGarage(g){
 const w=g.world;
 if(g.vehicles||!g.player._||!g.weapons.fx||!g.ai.debug)return;
 g.cityRoute=CITY_ROAD;
 w.markers.vehicles=PARKING.map(([id,paint,x,z,tx,tz])=>({
  id,paint,pos:new Vector3(x,w.groundAt(x,z),z),yaw:Math.atan2(x-tx,z-tz)
 }));
 const fleet=g.vehicles=create(g);
 fleet.init();fleet.reset();
 let mission=g.mission.id,engine=0;
 const {reset,update,snapshot,restore}=w;
 w.reset=function(){
  const carry=mission!==g.mission.id?saveCars(fleet.cars):null;
  mission=g.mission.id;engine=0;
  reset.call(this);fleet.reset();restoreCars(fleet.cars,carry,this.bounds)
 };
 w.snapshot=function(){return {...snapshot.call(this),vehicles:saveCars(fleet.cars)}};
 w.restore=function(s){restore.call(this,s);restoreCars(fleet.cars,s?.vehicles,this.bounds)};
 w.update=function(dt,raw){
  update.call(this,dt,raw);fleet.update(dt);
  // An idling or moving scout can be heard even before an actual collision.
  if(!fleet.mine||dt<=0||g.state!=='playing'){engine=0;return}
  if((engine-=dt)<=0){
   const b=fleet.mine.body;
   g.ai.noise(b.pos.clone(),10+Math.min(28,2*b.speed+7*Math.abs(b.in.throttle)),'engine');
   engine=1.25
  }
 };
 return fleet
}
