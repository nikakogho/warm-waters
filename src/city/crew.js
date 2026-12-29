import {driverDemand} from './driver-demand.js';
import {installRoadblock} from './roadblock.js';
import {seats as armySeats} from '../vehicles/army.js';
import {Mesh} from 'three';

// The seats own the visible silhouettes and the only per-person hit meshes.
// No invisible colliders and no additional AI agents per traffic vehicle.
const delay=6;
export function installCrew(g,a,geo,passenger=geo){
 const carrier=a.i===0,hull=a.mesh;
 const turret=carrier&&hull.getObjectByName('Boulevard turret');
 const positions=armySeats(carrier?'apc':'shuttle')??(carrier?[[.65,1.572,1.12],[0,2.309,-.052]]:[[.51,1.781,1.56],[-.51,1.781,1.56]]);
 const hp=[2,2],seats=positions.map((p,i)=>{
  const m=new Mesh(i?passenger:geo,hull.material);
  m.name=(i?(carrier?'Gunner':'Co-driver'):'Driver')+' · '+a.id;
  m.position.set(...p);m.userData.seat=i;
  (i&&turret||hull).add(m);
  return m
 });
 let wait=0;
 const slump=[0,0];
 function refresh(){
  a.driverOut=!hp[0];
  a.gunnerOut=carrier&&(!hp[1]||wait>0);
  for(let i=0;i<2;i++){
   // A casualty folds into the cab. The relief driver ducks under the
   // dash on departure and rises through the driving hatch at takeover.
   const down=slump[i]?1-slump[i]/.56:0;
   const swap=wait?(i?Math.min(1,delay-wait):Math.min(1,wait*2)):0;
   const m=seats[i];
   m.visible=slump[i]>0||!!hp[i]&&swap<1||!i&&wait>0&&swap<1;
   m.userData.inactive=!hp[i];
   m.rotation.x=down*.63;
   m.position.y=positions[i][1]-.79*(slump[i]?down:swap)
  }
 }
 function casualty(i,by){
  const role=i?(carrier?'gunner':'co-driver'):'driver';
  wait=!hp[0]&&hp[1]?delay:0;
  slump[i]=.56;
  refresh();
  g.bus.emit('city:crewDown',{id:a.id,role,by});
  if(by==='player')g.ui?.toast?.((carrier?'Carrier':'Truck')+' · '+role+' down'+(wait?' · Crew changing seats':''),'warn');
  g.city?.requestSave?.()
 }
 const patrol=installRoadblock(g,a,{
  available:()=>!wait&&hp[0]&&hp[1],
  leave(){hp[1]=0;refresh()},
  board(h){
   const takeover=!hp[0];
   hp[takeover?0:1]=h;wait=0;refresh();
   if(takeover)g.bus.emit('city:driverChanged',{id:a.id})
  }
 });
 const driver=carrier?null:driverDemand(g,a,{
  inspector:()=>patrol.investigator,
  available:()=>!wait&&!hp[1]&&!patrol.away&&hp[0],
  leave(){hp[0]=0;slump[0]=0;refresh()}
 });
 return {
  // Cab only. Leave the turret watch to the carrier. A dead or
  // dismounted occupant cannot see through the empty seat.
  cabEye(i,out){
   if(carrier||!hp[i])return false;
   out.set(...positions[i]);out.y+=.63;
   hull.localToWorld(out);return true
  },
  get away(){return patrol.away},
  roadblock(dt,blocker){driver?.update(dt,blocker);return patrol.roadblock(dt,blocker)},
  get driverStatus(){return driver?.status},
  demand:driver?.demand,get isolated(){return !!driver?.isolated},get driverOutside(){return !!driver?.outside},
  get empty(){return !hp[0]&&!hp[1]},
  hit(i,damage,by){
   if(!hp[i]||a.wreck)return;
   hp[i]=Math.max(0,hp[i]-(damage>=20?2:1));
   if(!hp[i])casualty(i,by)
  },
  destroy(by){
   wait=0;slump.fill(0);
   for(let i=0;i<2;i++)if(hp[i]){
    hp[i]=0;
    g.bus.emit('city:crewDown',{id:a.id,role:i?(carrier?'gunner':'co-driver'):'driver',by})
   }
   refresh()
  },
  update(dt){
   if(!wait&&!slump[0]&&!slump[1])return;
   for(let i=0;i<2;i++)slump[i]=Math.max(0,slump[i]-dt);
   if(wait&&(wait=Math.max(0,wait-dt))===0){
    hp[0]=hp[1];hp[1]=0;
    g.bus.emit('city:driverChanged',{id:a.id});
    g.city?.requestSave?.()
   }
   refresh()
  },
  snapshot(){
   const away=patrol.snapshot(),prisoner=driver?.snapshot();
   return {driver:hp[0],second:hp[1],wait,...(away&&{away}),...(prisoner&&{prisoner})}
  },
  restore(s){
   slump.fill(0);
   const life=n=>a.wreck?0:Number.isInteger(n)&&n>=0&&n<=2?n:2;
   hp[0]=driver?.restore(s?.prisoner)?0:life(s?.driver);hp[1]=patrol.restore(s?.away)?0:life(s?.second);
   wait=hp[0]||!hp[1]?0:s?.wait>0&&s.wait<=delay?Number(s.wait):delay;
   refresh()
  }
 }
}
