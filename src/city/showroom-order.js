// The kerb carries no inventory. The existing garage adopts one car only
// after the title is issued. Restore uses its saved pose, not a new delivery.
import {saveCars,restoreCars} from './garage.js';

export function showroomOrder(g,site,s){
 const id='showroom-goblin',v=g.vehicles;
 let car;
 function clear(){
  if(car||!site.goblin||!Number.isFinite(site.goblinYaw))return false;
  const {x,y,z}=site.goblin,sn=Math.sin(site.goblinYaw),cs=Math.cos(site.goblinYaw);
  function blocked(p,r=.48){
   if(!p||Math.abs(p.y-y)>2)return false;
   const dx=p.x-x,dz=p.z-z;
   return Math.abs(cs*dx-sn*dz)<1+r&&Math.abs(sn*dx+cs*dz)<2.3+r
  }
  if(blocked(g.player.pos)||v.cars.some(k=>k.id===id||blocked(k.body.pos,k.body.kit?.extents?.[1]??2.5)))return false;
  const life=g.city.life;
  for(const a of life?.traffic||[])if(!a.away&&!a.captured&&blocked(a.mesh?.position,a.half||2.4))return false;
  for(const e of g.ai?.enemies||[])if(blocked(e.pos))return false;
  for(const q of g.story?.civilians||[])if(blocked(q.pos))return false;
  for(const w of life?.walkers||[])for(const a of w.actors||[])if(a.root?.visible&&blocked(a.root.position))return false;
  return true
 }
 function adopt(){
  car=v.adopt({id,label:'V12 Goblin',paint:'sedan',streetBody:'goblin',color:0x80ce25,
   pos:site.goblin.clone(),yaw:site.goblinYaw,showroomLocked:()=>false})
 }
 function restore(){
  car=v.cars.find(k=>k.id===id);
  if(s.sale?.goblin!==true){
   if(!car)return;
   // Returning to an earlier receipt in the same scene must also revoke
   // the driver, passenger and repair prompts registered by adopt().
   if(v.mine===car)v.driver?.leave({force:true});
   v.alight?.(car,{force:true});
   for(const off of car.doorOffers||[])off?.();
   car.voice?.stop();car.view.root?.removeFromParent();
   const index=v.cars.indexOf(car);
   if(index>=0)v.cars.splice(index,1);
   car=undefined;
   return
  }
  if(!car)adopt();
  restoreCars([car],[s.sale.vehicle],g.world.bounds,g.world.uptown)
 }
 function snapshot(){
  if(car&&s.sale?.goblin)[s.sale.vehicle]=saveCars([car],g.world.uptown?.layoutVersion)
 }
 return {get goblin(){return car},snapshot,restore,goblinReady:clear,
  deliverGoblin(){
   if(s.sale?.goblin!==true||!clear())return false;
   adopt();snapshot();return true
  }}
}
