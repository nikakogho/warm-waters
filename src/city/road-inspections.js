import {clearSight} from './street-sight.js';
import {Vector3} from 'three';
import {inspectionDetail} from './inspector.js';
import {postDistrict} from './territories.js';

// A sentry can hold a passing civilian car. The driver brakes with ordinary
// traffic physics. Each pulse expires on its own, even across a save/load.
// There is one inspection at most, with the player's own papers taking priority.
export function installRoadInspections(g){
 const {city:c,player:p,bus,ai}=g;
 if(!g.world.uptown?.survey)return {};
 const inspector=inspectionDetail(g);
 const from=new Vector3(),to=new Vector3(),look=new Vector3();
 const sites=(c.posts?.approaches||[]).map(q=>({...q,district:postDistrict(q.post),
  ids:['post-'+q.post,'post-'+q.post+'-foot'],cool:0}));
 let live=null,departing=null,handoff=null,poll=0,hint=0;
 const military=id=>id==='seized-boulevard-truck'||id==='seized-boulevard-apc';
 const ready=(e,job)=>e?.alive&&e.streetPost&&(!e.duty||e.duty===job?.duty)&&!e.held&&!e.asleep&&!e.disarmed&&!e.yielded&&e.state==='post'&&!e.chat;
 const control=q=>c.territories.status(q.district).state;
 function clearView(e,pos){
  from.copy(e.pos);from.y+=1.55;
  to.copy(pos);to.y+=1.12;
  return Math.abs(from.y-to.y)<3&&from.distanceToSquared(to)<22**2&&g.physics.lineOfSight(from,to)
 }
 function event(stage){
  const {q,e,a}=live;
  return {stage,district:q.district,post:q.post,observer:e.id,seen:live.seen,car:a.id,parcel:live.parcel,pos:a.mesh.position.clone()}
 }
 function release(stage,reason,order){
  if(!live)return;
  const ev=event(stage);
  const {a,e,parcel,heard,job}=live;
  const seized=parcel&&stage==='cleared'&&!reason;
  const atWindow=!!(seized&&job?.ready);
  // A return walk takes the guard out of 'post' and voids the player's
  // order. Keep him at the kerb until the vehicle inspection ends.
  if(order&&job)handoff={job,e};
  job?.cancel(atWindow||!!order);
  if(stage==='cleared')e.actor?.play?.(seized?'point':'salute');
  // Let the ordinary traffic controller handle acceleration and obstructions.
  // The kit is still in transit until this particular car gets through.
  if(parcel&&reason)departing={a,ev,reason,heard,left:9,health:live.health,order};
  live=null;
  bus.emit('city:roadInspection',ev);
  if(seized){
   bus.emit('city:parcelSeized',{...ev,atWindow,stage:'seized',witnessed:!!(heard||ev.seen)});
   if(atWindow&&!e.duty)job.resume();
   if(heard&&!c.seizures?.marker)g.ui.toast('Checkpoint seized the courier’s batteries','warn')
  }
 }
 function follow(dt){
  const {a,health,ev,reason,heard,order}=departing,pos=a.mesh.position;
  if(!c.life.traffic.includes(a)||a.wreck||a.driverOut||a.health!==health||(departing.left-=dt)<=0){departing=null;return}
  if(order){
   const car=g.vehicles?.mine;
   if(!c.occupation.inspection?.active||car?.id!==order.car||p.mode!=='drive'){departing=null;return}
   if(!departing.hinted){
    departing.hinted=true;
    g.ui.toast('Courier slipping past · Stop and hold the guard’s attention until the car flashes')
   }
   if(Math.abs(car.body.speed)>.55){
    if(pos.distanceToSquared(ev.pos)>=9**2)departing=null;
    return
   }
  }
  if(a.speed<1||pos.distanceToSquared(ev.pos)<9**2)return;
  departing=null;
  bus.emit('city:parcelRescued',{...ev,stage:'rescued',pos:pos.clone(),reason});
  if(heard||ev.seen)g.ui.toast('Courier through · Radio batteries delivered','good');
  c.requestSave?.()
 }
 // Last Dispatch plays on the same sidewalks as the checks. Other chapters
 // retain exclusive prompts and controls. Forged papers stay a free-roam action.
 const watching=()=>!c.chapters?.running||c.chapters.avenue?.running;
 function observe(dt){
  if(live.heard)return;
  if(p.mode!=='walk'||(p.handsBusy&&!p.binoculars)||!watching()){live.focus=0;return}
  const eye=p.eye(),distance=eye.distanceToSquared(to);
  if(distance>125**2){live.focus=0;return}
  const hear=distance<=13**2;
  const scoped=p.binoculars&&g.camera.getWorldDirection(look).dot(from.subVectors(to,eye).normalize())>.996;
  if((!hear&&(!scoped||c.steam?.blocks?.(eye,to)))||!g.physics.lineOfSight(eye,to)){live.focus=0;return}
  if((live.focus+=dt)<(hear?1.4:.85))return;
  live.heard=true;
  bus.emit('city:papersHeard',event('checking'));
  if(live.parcel){
   g.ui.toast(c.resistance.jammed(live.q.district)?'Courier batteries · Radio jam active. Let the car clear.':
    c.skills?.canDivert?.(live.a.mesh.position)?'Courier batteries · [6] Rattle the decoy to distract the guard':
    !c.chapters?.running&&c.occupation.papers?.available()?'Courier batteries · Holster and approach the guard with your manifest':'Courier batteries · Toss a rock past the guard (T)');
  }else g.ui.toast('Patrol schedule passed to the couriers','good');
  c.requestSave?.()
 }
 function check(dt){
  const {q,e,a}=live,pos=a.mesh.position;
  if(!ai.enemies.includes(e)||!c.life.traffic.includes(a)||a.wreck||a.driverOut||a.health!==live.health||control(q)==='liberated'||
     !clearView(e,pos)||(live.left-=dt)<=0){release('cancelled');return}
  if(!ready(e,live.job)){
   const distracted=live.diversion>0&&e.heard===live.sound&&e.alive&&!e.held&&!e.yielded&&!e.asleep&&!e.disarmed&&
    (e.state==='suspicious'||e.state==='investigate');
   release('cancelled',distracted?'distraction':null);return
  }
  live.diversion=Math.max(0,live.diversion-dt);
  a.stop=Math.max(a.stop,.32);
  if(!live.checking&&a.speed>.25){
   e.turnYaw=Math.atan2(e.pos.x-pos.x,e.pos.z-pos.z);e.turnT=.38;return
  }
  if(!live.checking){
   live.checking=true;e.turnT=0;
   live.job=e.actor&&inspector.start(e,a);
   if(live.job)live.left+=6;
   bus.emit('city:roadInspection',event('checking'));
   live.seen=p.pos.distanceToSquared(pos)<70**2&&watching()&&clearSight(g,p.eye(),to);
  }
  if(!live.seen&&p.mode==='drive'&&watching()&&p.pos.distanceToSquared(pos)<58**2)
   live.seen=clearSight(g,p.eye(),to);
  if(live.seen&&!hint&&!live.hinted){
   g.ui.toast(live.parcel&&military(g.vehicles?.mine?.id)?'Courier stopped · Get the same guard to stop your army vehicle':
    p.mode==='drive'?'Papers check · Pull over to listen or honk [H] to draw attention':'Papers check · Listen nearby or watch through binoculars');
   live.hinted=true;hint=90
  }
  if(live.job){
   live.job.update(dt);
   if(live.job.failed){release('cancelled');return}
   if(!live.job.ready)return
  }else{
   // A blocked pavement or a lone sentry across the road. Keep the
   // checkpoint working without walking through vehicles.
   e.turnYaw=Math.atan2(e.pos.x-pos.x,e.pos.z-pos.z);e.turnT=.38
  }
  observe(dt);
  if(live.heard&&live.parcel&&!c.chapters?.running&&!c.resistance.jammed(q.district)&&c.occupation.papers?.courier(live,dt)){
   g.ui.toast('Manifest retained · Let the courier drive clear','good');
   release('cleared','manifest');return
  }
  if((live.wait-=dt)<=0)release('cleared',live.parcel&&c.resistance.jammed(q.district)?'jam':null)
 }
 function begin(){
  for(const q of sites){
   if(q.cool>0)continue;
   for(const a of c.life.traffic){
    if(a.i<2||a.army||a.away||a.wreck||a.driverOut||a.speed<2||a.stop>0)continue;
    const pos=a.mesh.position,dx=q.x-pos.x,dz=q.z-pos.z;
    if(Math.abs(dx)>16||Math.abs(dz)>16)continue;
    const ahead=dx*a.dir.x+dz*a.dir.z;
    if(ahead<3||ahead>4.5+a.speed*a.speed/34||Math.abs(dx*q.dz-dz*q.dx)>8||
       Math.abs(a.dir.x*q.dx+a.dir.z*q.dz)<.92)continue;
    const state=control(q);
    if(state!=='occupied'&&state!=='contested')break;
    const side=q.dx*a.dir.x+q.dz*a.dir.z>0?0:1;
    const eligible=b=>ready(b)&&clearView(b,pos)&&!c.steam?.blocks?.(from,to);
    const e=ai.enemies.find(b=>q.ids[side]===b.id&&eligible(b))||
      ai.enemies.find(b=>q.ids[1-side]===b.id&&eligible(b));
    if(!e)continue;
    const occupied=state==='occupied';
    q.cool=occupied?48:80;
    // Local information gives a driver a route, scarce kits give them a reason.
    const cell=a.i<=3&&c.resistance?.report?.(q.district);
    const parcel=!!cell&&cell.intel>0&&cell.tools<2&&!c.seizures?.marker;
    live={q,e,a,parcel,diversion:0,health:a.health,wait:occupied?11:7,left:14,checking:false,heard:false,focus:0};
    a.stop=Math.max(a.stop,.32);
    e.actor?.play?.('point');
    bus.emit('city:roadInspection',event('ordered'));return
   }
  }
 }
 bus.on('city:inspection',order=>{
  if(order.stage!=='ordered'){
   // A parked vehicle may still be challenged on re-entry. Leave its
   // guard on normal sentry duty instead of forcing a return walk.
   if(order.stage==='cancelled')handoff=null;
   if(departing?.order)departing=null;
   return
  }
  if(!live?.checking||order.post!==live.q.post||order.observer!==live.e.id)return;
  const {a,e,job,parcel}=live;
  const draw=parcel&&!order.resumed&&military(order.car)&&order.car===g.vehicles?.mine?.id&&
   p.mode==='drive'&&watching()&&ready(e,job)&&a.speed<=.25&&clearView(e,a.mesh.position)&&clearSight(g,p.eye(),to);
  if(draw)live.seen=true;
  release('cancelled',draw?'diversion':null,order)
 });
 bus.on('impact',({point,by})=>{
  if(!live?.parcel||!live.heard||by!=='rock'||!point)return;
  // Gadgets emit impact after hearing runs. A miss outside earshot cannot
  // distract this guard, even if a different soldier heard the same rock.
  const {e,a}=live;
  if(e.heard==='rock'&&e.stim?.distanceToSquared(point)<.25&&a.mesh.position.distanceToSquared(point)>4**2){live.sound='rock';live.diversion=.7}
 });
 // A noise only arms a short window. The examiner must independently
 // break off the check, and the driver still has to make it out intact.
 bus.on('noise',({kind,pos})=>{
  if(!live?.parcel||!live.checking||!pos)return;
  const {e,a}=live;
  if(kind==='printer'){
   // Many soldiers may hear the call. Only the investigator leaves his post.
   if(!(live.seen||live.heard)||e.id!=='post-camera-foot'||!e.curious||
      !c.printer?.calling||!(c.printer.position?.distanceToSquared(pos)<.1))return
  }else if(kind!=='horn'||!live.seen||p.mode!=='drive')return;
  const clearance=kind==='printer'?4:7;
  if(e.heard===kind&&e.stim?.distanceToSquared(pos)<.25&&a.mesh.position.distanceToSquared(pos)>clearance**2){
   live.sound=kind;live.diversion=.7
  }
 });
 function interrupt({pos}){
  if(departing&&pos&&departing.a.mesh.position.distanceToSquared(pos)<48**2)departing=null;
  if(live&&pos&&live.a.mesh.position.distanceToSquared(pos)<48**2)release('cancelled')
 }
 // A stolen slot may be reassigned on a distant road on the next tick.
 // The replacement driver never inherits the parcel or the stop.
 bus.on('vehicle:stolen',({id,driver})=>{
  if(!driver)return;
  if(departing&&id==='street-'+departing.a.id)departing=null;
  if(live&&id==='street-'+live.a.id)release('cancelled')
 });
 bus.on('shot',interrupt);bus.on('explosion',interrupt);
 bus.on('reset',()=>{live?.job?.cancel();live=departing=handoff=null;poll=0});
 function update(dt){
  if(dt<=0||g.state!=='playing')return;
  if((poll+=dt)<.12)return;
  const elapsed=Math.min(poll,.3);poll=0;
  for(const q of sites)q.cool=Math.max(0,q.cool-elapsed);
  hint=Math.max(0,hint-elapsed);
  const inspecting=c.occupation.inspection?.active;
  if(handoff&&!ready(handoff.e))handoff=null;
  if(handoff&&!inspecting&&!(handoff.e.turnT>0)){
   handoff.job.resume();handoff=null
  }
  if(g.mission.id!=='stairs'||!g.story.roaming||c.occupation.wanted||!p.alive||c.chapters?.inside||g.metro?.active){
   departing=null;release('cancelled');return
  }
  if(departing)follow(elapsed);else if(inspecting)release('cancelled');else if(live)check(elapsed);else begin()
 }
 // Reuse the guard position for horizontal gaze, without cloning an event per car per frame.
 function examiner(car){return live?.checking&&live.a===car?live.e.pos:null}
 return {update,examiner,get active(){return live?event(live.checking?'checking':'ordered'):null},
  snapshot:()=>Object.fromEntries(sites.filter(q=>q.cool).map(q=>[q.post,q.cool])),
  restore(s){
   live?.job?.cancel();live=departing=handoff=null;poll=0;
   for(const q of sites)q.cool=Number.isFinite(s?.[q.post])?Math.max(0,Math.min(80,s[q.post])):0
  }}
}
