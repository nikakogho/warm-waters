import {vehicleCheckpoints} from './vehicle-checkpoint.js';
import {armyRide,temporaryRide} from './military-ride.js';
import {clearSight} from './street-sight.js';
import {civilInspection} from './civil-inspection.js';
import {unlit} from '../vehicles/headlights.js';
// At the staffed approaches, a marked van or recognised plate needs papers.
// Public travellers have separate ID checks, never a delivery-list pass.
import {postDistrict} from './territories.js';
import {Vector3} from 'three';

// Road centre, half-width and sign of the two pavement positions. The two
// sentries exchange observation and walking duty without crossing traffic.
const approaches=[
 ['camera',-300,-353],
 ['parliament',-300,-407],
 ['park',-300,-517],
 ['hill',-405,-309]
].map(([post,x,z])=>({post,x,z,dx:0,dz:1}));
export function installInspection(g,submit,papers,decision){
 const {player:p,bus,ai}=g;
 const from=new Vector3(),to=new Vector3();
 const passes=new Map(),parked=new Map();
 let stop=null,t=0,poll=0,text='';
 const announced=new Set();
 const passenger=(car,post)=>!!g.city?.extraction?.scrutiny?.(car,post);
 // An empty van's paperwork cannot vouch for a subsequently loaded case.
 const passKey=(car,post)=>(passenger(car,post)?'carbon:':
  g.city?.smuggling?.searchable?.(car.id,post)?'cargo:':'')+post+':'+car.id;
 const hasPass=(post,carId)=>(passes.get(post+':'+carId)||0)>t;
 const emit=(stage,check)=>bus.emit('city:inspection',{stage,observer:check.e.id,car:check.car.id,post:check.post,
  ...(stage==='ordered'&&check.resumed?{resumed:true}:{}),
  ...(stage==='cleared'&&check.manifest?{manifest:true}:{})});
 function finish(stage){
  const check=stop;stop=null;text='';
  if(check){decision?.(stage,check);emit(stage,check)}
 }
 function visible(e,pos){
  from.copy(e.pos);from.y+=1.6;
  to.copy(pos);to.y+=.65;
  return Math.abs(to.y-from.y)<3&&clearSight(g,from,to)
 }
 const ready=e=>e?.alive&&e.streetPost&&!e.held&&!e.asleep&&!e.disarmed&&e.state==='post';
 const civil=civilInspection(g,submit,papers,passes,visible,ready);
 function inspect(car,pos,dt){
  const {e,x,z,dx,dz,side,key,started}=stop;
  // Keep his gaze trained on the driver until the order expires. A player
  // can turn back, break sight, or take the opportunity to leave on foot.
  if(!ready(e)||Math.abs((pos.x-x)*dz-(pos.z-z)*dx)>10||!visible(e,pos)){finish('lost');return}
  const ahead=((pos.x-x)*dx+(pos.z-z)*dz)*side;
  if(ahead>35){finish('withdrawn');return}
  e.turnYaw=Math.atan2(e.pos.x-pos.x,e.pos.z-pos.z);e.turnT=.55;
  const speed=Math.abs(car.body.speed);
  if(ahead< -5&&t-started>=1.6){
   finish('refused');
   submit(pos,37,true);
   ai.challengePost?.(e.id,pos);
   g.ui?.toast?.('Checkpoint reported your plate','warn');
   return
  }
  const offer=papers?.vehicle(stop,dt,ahead,speed);
  // The civilian delivery list cannot clear a captured military hull.
  // Waiting is safe. Only crossing against the order reports the plate.
  if(stop.military&&offer!=='accepted'){
   text=offer&&!stop.canSign?offer:ahead<0?'Military vehicle · Back up':offer?
    'Military vehicle · Roll at 2–15 km/h and hold Y, or turn back':
    'Military vehicle · Manifest required · Turn back';
   return
  }
  const checking=ahead>=-5&&ahead<=19&&speed<.55;
  stop.wait=checking?stop.wait+dt:0;
  const left=stop.duration-stop.wait;
  if(offer==='accepted'||left<=0){
   if(offer==='accepted')stop.manifest=true;
   passes.set(key,t+120);
   const seize=!stop.manifest&&g.city.smuggling?.searchable(car.id,stop.post);
   e.actor?.play?.(seize?'point':'salute');
   if(!seize&&(!passenger(car,stop.post)||stop.manifest))g.ui?.toast?.(offer==='accepted'?'Manifest retained · Proceed through this checkpoint':
    stop.listed?'Your name is on the delivery list. Go.':'Transit permit checked. Move on.','good');
   finish('cleared');return
  }
  if(checking){
   text=(passenger(car,stop.post)?'Natia’s name goes on record in ':'Checking papers  ·  Hold still  ')+Math.ceil(left)+' s'
  }else{
   text=offer||(ahead>19?'Inspection ahead  ·  Slow down':ahead< -5?'Checkpoint  ·  Back up':'Stop for inspection  ·  Space')
  }
 }
 // A driver can walk away. The same sentry remembers the same vehicle
 // inside the approach, without accruing inspection time while unoccupied.
 const order=q=>({id:q.car.id,post:q.post,side:q.side,observer:q.e.id,listed:q.listed});
 function resume(car){
  const q=parked.get(car.id);
  if(!q)return;
  parked.delete(car.id);
  const lane=(g.city?.posts?.approaches||approaches).find(a=>a.post===q.post);
  if(!lane||g.city?.territories?.liberated(postDistrict(q.post)))return;
  const {x,z,dx,dz,post}=lane,pos=car.body.pos;
  const e=ai.enemies.find(a=>a.id===q.observer&&ready(a)&&Math.hypot(a.pos.x-x,a.pos.z-z)<20);
  if(!e||!visible(e,pos)||Math.abs((pos.x-x)*dz-(pos.z-z)*dx)>10||
    Math.abs((pos.x-x)*dx+(pos.z-z)*dz)>35)return;
  stop={e,x,z,dx,dz,side:q.side,key:passKey(car,post),post,car,military:army(car),
   listed:q.listed===true,started:t,wait:0,duration:q.listed===true?1.5:3,resumed:true};
  emit('ordered',stop)
 }
 const army=car=>armyRide(car.id);
 // Keep the papers ledger, courier handoffs and passenger consequences.
 // A valid manifest settles the paperwork, never a military countersign.
 const checkpoint=vehicleCheckpoints(g,approaches,{
  begin(a,tracked){
   const {car,post}=a;
   if(!a.q.post)return;
   const saved=parked.get(car.id);
   a.resumed=saved?.post===post;
   if(a.resumed)parked.delete(car.id);
   a.key=passKey(car,post);
   a.paper=!a.military&&(car.id==='east-transport'||car.id===tracked||passenger(car,post)||a.resumed)&&
    !((passes.get(a.key)||0)>t);
   if(!a.paper&&!a.military)return;
   a.listed=a.resumed?saved.listed:(g.city.progression?.rep||0)>=25&&car.id!==tracked;
   if(a.paper)a.duration=a.listed?1.5:3;
   a.ordered=true;
   emit('ordered',a)
  },
  offer(a,dt,ahead,speed){
   if(!a.paper||a.manifest)return;
   const text=papers?.vehicle(a,dt,ahead,speed);
   if(text==='accepted'){a.manifest=true;return 'Manifest retained · Stop at the guard'}
   return text
  },
  finish(a,stage){
   if(!a.ordered)return;
   a.ordered=false;
   if(stage==='cleared'&&a.paper)passes.set(a.key,t+120);
   if(stage==='cancelled'&&a.paper&&p.alive&&!g.city.occupation?.wanted)parked.set(a.car.id,{...order(a),side:-a.side});
   decision?.(stage,a);emit(stage,a)
  }
 });
 function update(dt,tracked,wanted){
  t+=dt;poll+=dt;
  if(checkpoint.update(dt,tracked,wanted)){
   if(stop)finish('cancelled');
   if(civil.active)civil.cancel();
   poll=0;return ''
  }
  const car=g.vehicles?.mine;
  if(!wanted&&!stop&&p.alive&&(!car||car.body&&!army(car)&&car.id!=='east-transport'&&car.id!==tracked&&
     !parked.has(car.id)&&!passenger(car,'camera'))){
   poll=0;
   return civil.update(dt,t,car)
  }
  civil.cancel();
  if(stop&&g.city?.territories?.liberated(postDistrict(stop.post)))finish('withdrawn');
  if(wanted||!p.alive||!car||!car.body||stop&&stop.car!==car){
   if(stop){
    if(p.alive&&!wanted)parked.set(stop.car.id,order(stop));
    finish('cancelled')
   }
   poll=0;return ''
  }
  if(poll<.2)return text;
  const elapsed=Math.min(.4,poll);poll=0;
  const pos=car.body.pos;
  if(!stop&&pos&&parked.size)resume(car);
  if(stop){inspect(car,pos,elapsed);return text}
  const military=army(car),ordinary=military||car.id==='east-transport'||car.id===tracked;
  if(!pos||(!ordinary&&!passenger(car,'camera')))return '';
  for(const {post,x,z,dx,dz} of g.city?.posts?.approaches||approaches){
   const along=(pos.x-x)*dx+(pos.z-z)*dz;
   if(Math.abs((pos.x-x)*dz-(pos.z-z)*dx)>8||Math.abs(along)>31)continue;
   if(g.city?.territories?.liberated(postDistrict(post)))continue;
   const side=Math.sign(along);
   if(!car.body.vel||(car.body.vel.x*dx+car.body.vel.z*dz)*side>-.5)continue;
   if(!ordinary&&!passenger(car,post))continue;
   const key=passKey(car,post);
   if((passes.get(key)||0)>t)continue;
   const e=ai.enemies.find(q=>ready(q)&&(q.id==='post-'+post||q.id==='post-'+post+'-foot')&&Math.hypot(q.pos.x-x,q.pos.z-z)<20);
   if(!e||!visible(e,pos))continue;
   // A slow unlit vehicle in a switched-off pool can pass before a
   // challenge. Going dark after the order never voids a live stop.
   if(unlit(car)&&g.city.weather?.daylight<.16&&g.city.grid?.outAt?.(post)&&
      g.city.grid.darkAt(pos)&&Math.abs(car.body.speed)<=4)continue;
   // A short grace period starts before the stop line. Give the driver
   // no retroactive penalty for appearing next to the guard on load.
   if(Math.abs(along)<13)continue;
   const listed=(g.city?.progression?.rep||0)>=25&&car.id!==tracked;
   stop={e,x,z,dx,dz,side,key,post,car,military,listed,started:t,wait:0,duration:listed?1.5:3};
   e.actor?.play?.('point');
   emit('ordered',stop);
   if(!announced.has(post)){
    announced.add(post);g.ui?.toast?.(military?'Checkpoint · Military manifest required':'Checkpoint  ·  Stop beside the guard or turn back','warn')
   }
   inspect(car,pos,0);return text
  }
  return ''
 }
 bus.on('vehicle:replaced',({id})=>{
  if(checkpoint.active?.car.id===id)checkpoint.reset();
  parked.delete(id);
  if(stop?.car.id===id)finish('cancelled');
  for(const key of passes.keys())if(key.endsWith(':'+id))passes.delete(key)
 });
 bus.on('reset',()=>{checkpoint.reset();parked.clear();finish('cancelled');civil.cancel();poll=0});
 return {update,hasPass,checkpoint,get active(){return !!stop||civil.active||!!checkpoint.active&&checkpoint.active.stage!=='clear'},get civilian(){return civil.active},get message(){return checkpoint.message||text||civil.message},
  snapshot:()=>[...passes].filter(([key,until])=>until>t&&!temporaryRide(key.slice(key.lastIndexOf(':')+1))).map(([key,until])=>[key,until-t]),
  pending:()=>[...parked.values(),...(stop?[order(stop)]:[]),...(checkpoint.active?.paper&&checkpoint.active.ordered?[{...order(checkpoint.active),side:-checkpoint.active.side}]:[])].filter(q=>!temporaryRide(q.id)),
  restore(saved,pending){
   checkpoint.reset();
   civil.cancel();
   parked.clear();
   if(Array.isArray(pending))for(const q of pending.slice(0,32)){
    if(typeof q?.id==='string'&&typeof q.post==='string'&&(q.side===1||q.side===-1)&&
      (q.observer==='post-'+q.post||q.observer==='post-'+q.post+'-foot'||
       q.observer==='gate-'+q.post+'-l'||q.observer==='gate-'+q.post+'-r'))parked.set(q.id,q)
   }
   finish('cancelled');passes.clear();t=poll=0;
   if(Array.isArray(saved))for(const item of saved.slice(0,32)){
    if(Array.isArray(item)&&typeof item[0]==='string'&&Number.isFinite(item[1])&&item[1]>0)
     passes.set(item[0],Math.min(120,item[1]))
   }
  }}
}
