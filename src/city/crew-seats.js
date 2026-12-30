import {seats as armySeats} from '../vehicles/army.js';
import {militarySeat} from '../actors/vehicle-seats.js';

// The seats own the visible silhouettes and the only per-person hit meshes.
// No invisible colliders and no additional AI agents per traffic vehicle.
const delay=6;
export function installSeats(g,a,geo,passenger=geo){
 const carrier=a.i===0||a.army==='apc',hull=a.mesh;
 const turret=a.head||carrier&&hull.getObjectByName('Boulevard turret');
 const positions=armySeats(carrier?'apc':'shuttle')??(carrier?[[.65,1.572,1.12],[0,2.309,-.052]]:[[.51,1.781,1.56],[-.51,1.781,1.56]]);
 const hp=[2,2],seats=positions.map((p,i)=>militarySeat(g,a,i,
  i?(carrier?'gunner':'passenger'):'driver',i?passenger:geo,i&&turret||hull,p));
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
   // The last half-second of a takeover uses the driver mesh, but
   // the one surviving soldier still owns his second-seat health.
   m.userData.inactive=!hp[i]&&!(i===0&&wait>0&&swap<1);
   m.userData.changing=wait>0;
   m.rotation.x=down*.63;
   m.position.y=positions[i][1]-.79*(slump[i]?down:swap)
  }
 }
 function casualty(i,by,visibleSeat){
  g.player?.seatedTags?.remove(a,i);
  const role=i?(carrier?'gunner':'co-driver'):'driver';
  wait=!hp[0]&&hp[1]?delay:0;
  slump[visibleSeat]=.56;
  refresh();
  g.bus.emit('city:crewDown',{id:a.id,role,by});
  if(!a.extra&&by==='player')g.ui?.toast?.((carrier?'Carrier':'Truck')+' · '+role+' down'+(wait?' · Crew changing seats':''),'warn');
  if(!a.extra)g.city?.requestSave?.()
 }
 return {
  // Only a seated driver can substitute for a missing turret watch.
  // Neither seat has a clear view during the handover.
  cabEye(i,out){
   if(!hp[i]||wait||carrier&&(i!==0||!a.gunnerOut))return false;
   out.set(...positions[i]);out.y+=.63;
   hull.localToWorld(out);return true
  },
  hp,get changing(){return wait>0},
  leave(i,actor){g.player?.seatedTags?.leave(a,i,actor);hp[i]=slump[i]=0;seats[i].exit?.(actor);refresh()},
  board(i,h,e){g.player?.seatedTags?.board(a,i,e);hp[i]=h;wait=slump[i]=0;refresh();seats[i].board?.()},
  get empty(){return !hp[0]&&!hp[1]},
  hit(i,damage,by){
   if(a.wreck||!(damage>0))return;
   const visibleSeat=i;
   if(i===0&&wait>0&&wait<.5)i=1;
   if(!hp[i])return;
   hp[i]=Math.max(0,hp[i]-(damage>=20?2:1));
   if(!hp[i])casualty(i,by,visibleSeat);
   else if(!a.extra)g.city?.requestSave?.();
   return {killed:!hp[i]}
  },
  destroy(by){
   g.player?.seatedTags?.remove(a);
   wait=0;slump.fill(0);
   for(let i=0;i<2;i++)if(hp[i]){
    hp[i]=0;
    g.bus.emit('city:crewDown',{id:a.id,role:i?(carrier?'gunner':'co-driver'):'driver',by})
   }
   refresh()
  },
  update(dt){
   if(hull.visible)for(const m of seats)m.tick?.(dt,!!g.city?.life?.alerted);
   if(!wait&&!slump[0]&&!slump[1])return;
   for(let i=0;i<2;i++)slump[i]=Math.max(0,slump[i]-dt);
   if(wait&&(wait=Math.max(0,wait-dt))===0){
    g.player?.seatedTags?.takeover(a);
    hp[0]=hp[1];hp[1]=0;
    g.bus.emit('city:driverChanged',{id:a.id});
    if(!a.extra)g.city?.requestSave?.()
   }
   refresh()
  },
  snapshot(){return {driver:hp[0],second:hp[1],wait}},
  restore(s){
   if(!s)g.player?.seatedTags?.remove(a);
   for(const m of seats)m.reset?.();
   slump.fill(0);
   const life=n=>a.wreck?0:Number.isInteger(n)&&n>=0&&n<=2?n:2;
   hp[0]=life(s?.driver);hp[1]=life(s?.second);
   wait=hp[0]||!hp[1]?0:s?.wait>0&&s.wait<=delay?Number(s.wait):delay;
   refresh()
  }
 }
}
