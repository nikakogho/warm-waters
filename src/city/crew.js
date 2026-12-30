import {driverDemand} from './driver-demand.js';
import {installRoadblock} from './roadblock.js';
import {installSeats} from './crew-seats.js';

// The supply pair always owns duty. Street patrols reserve it on demand.
export function installCrew(g,a,geo,passenger=geo){
 return bindCrewDuty(g,a,installSeats(g,a,geo,passenger))
}
export function bindCrewDuty(g,a,crew){
 const {hp,leave,board}=crew;
 const patrol=installRoadblock(g,a,{
  available:()=>!crew.changing&&hp[0]&&hp[1],
  leave(){leave(1,patrol.investigator?.actor)},
  board(h,e){
   const takeover=!hp[0];
   board(takeover?0:1,h,e);
   if(takeover)g.bus.emit('city:driverChanged',{id:a.id})
  }
 });
 const driver=driverDemand(g,a,{
  inspector:()=>patrol.investigator,
  available:()=>!crew.changing&&!hp[1]&&!patrol.away&&hp[0],
  leave(actor){leave(0,actor)}
 });
 return {
  cabEye:crew.cabEye,hit:crew.hit,destroy:crew.destroy,update:crew.update,
  get empty(){return crew.empty},
  get away(){return patrol.away},
  roadblock(dt,blocker){driver.update(dt,blocker);return patrol.roadblock(dt,blocker)},
  get driverStatus(){return driver.status},
  demand:driver.demand,get isolated(){return !!driver.isolated},get driverOutside(){return !!driver.outside},
  snapshot(){
   const away=patrol.snapshot(),prisoner=driver.snapshot();
   return {...crew.snapshot(),...(away&&{away}),...(prisoner&&{prisoner})}
  },
  restore(s){
   const absent=driver.restore(s?.prisoner),away=patrol.restore(s?.away);
   crew.restore({...s,...(absent&&{driver:0}),...(away&&{second:0})})
  }
 }
}
