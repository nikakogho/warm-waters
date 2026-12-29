import {Vector3} from 'three';
import {postDistrict} from './territories.js';

// A sentry can hold a passing civilian car. The driver brakes with ordinary
// traffic physics. Each pulse expires on its own, even across a save/load.
// There is one inspection at most, with the player's own papers taking priority.
export function installRoadInspections(g){
 const {city:c,player:p,bus,ai}=g;
 if(!g.world.uptown?.survey)return {};
 const from=new Vector3(),to=new Vector3(),look=new Vector3();
 const sites=(c.posts?.approaches||[]).map(q=>({...q,district:postDistrict(q.post),
  ids:['post-'+q.post,'post-'+q.post+'-foot'],cool:0}));
 let live=null,poll=0,hint=0;
 const ready=e=>e?.alive&&e.streetPost&&!e.held&&!e.asleep&&!e.disarmed&&!e.yielded&&e.state==='post'&&!e.chat;
 const control=q=>c.territories.status(q.district).state;
 function clearView(e,pos){
  from.copy(e.pos);from.y+=1.55;
  to.copy(pos);to.y+=1.12;
  return Math.abs(from.y-to.y)<3&&from.distanceToSquared(to)<22**2&&g.physics.lineOfSight(from,to)
 }
 function event(stage){
  const {q,e,a}=live;
  return {stage,district:q.district,post:q.post,observer:e.id,car:a.id,pos:a.mesh.position.clone()}
 }
 function release(stage){
  if(!live)return;
  const ev=event(stage);
  if(stage==='cleared')live.e.actor?.play?.('salute');
  live=null;
  bus.emit('city:roadInspection',ev)
 }
 function observe(dt){
  if(live.heard)return;
  if(p.mode!=='walk'||p.handsBusy||c.chapters?.running){live.focus=0;return}
  const eye=p.eye(),distance=eye.distanceToSquared(to);
  if(distance>125**2){live.focus=0;return}
  const hear=distance<=13**2;
  const scoped=p.binoculars&&g.camera.getWorldDirection(look).dot(from.subVectors(to,eye).normalize())>.996;
  if(!hear&&!scoped||!g.physics.lineOfSight(eye,to)){live.focus=0;return}
  if((live.focus+=dt)<(hear?1.4:.85))return;
  live.heard=true;
  bus.emit('city:papersHeard',event('checking'));
  g.ui.toast('Patrol schedule passed to the couriers','good');
  c.requestSave?.()
 }
 function check(dt){
  const {q,e,a}=live,pos=a.mesh.position;
  if(!ready(e)||!ai.enemies.includes(e)||a.wreck||a.driverOut||control(q)==='liberated'||
     !clearView(e,pos)||(live.left-=dt)<=0){release('cancelled');return}
  a.stop=Math.max(a.stop,.32);
  e.turnYaw=Math.atan2(e.pos.x-pos.x,e.pos.z-pos.z);e.turnT=.38;
  if(a.speed>.25)return;
  if(!live.checking){
   live.checking=true;
   bus.emit('city:roadInspection',event('checking'));
   if(!hint&&p.pos.distanceToSquared(pos)<70**2&&!c.chapters?.running&&g.physics.lineOfSight(p.eye(),to)){
    g.ui.toast('Papers check · Listen nearby or watch through binoculars');
    hint=90
   }
  }
  observe(dt);
  if((live.wait-=dt)<=0)release('cleared')
 }
 function begin(){
  for(const q of sites){
   if(q.cool>0)continue;
   for(const a of c.life.traffic){
    if(a.i<2||a.wreck||a.driverOut||a.speed<2||a.stop>0)continue;
    const pos=a.mesh.position,dx=q.x-pos.x,dz=q.z-pos.z;
    if(Math.abs(dx)>16||Math.abs(dz)>16)continue;
    const ahead=dx*a.dir.x+dz*a.dir.z;
    if(ahead<3||ahead>4.5+a.speed*a.speed/34||Math.abs(dx*q.dz-dz*q.dx)>8||
       Math.abs(a.dir.x*q.dx+a.dir.z*q.dz)<.92)continue;
    const state=control(q);
    if(state!=='occupied'&&state!=='contested')break;
    const e=ai.enemies.find(b=>q.ids.includes(b.id)&&ready(b)&&clearView(b,pos));
    if(!e)continue;
    const occupied=state==='occupied';
    q.cool=occupied?48:80;
    live={q,e,a,wait:occupied?11:7,left:14,checking:false,heard:false,focus:0};
    a.stop=Math.max(a.stop,.32);
    e.actor?.play?.('point');
    bus.emit('city:roadInspection',event('ordered'));return
   }
  }
 }
 function interrupt({pos}){
  if(live&&pos&&live.a.mesh.position.distanceToSquared(pos)<48**2)release('cancelled')
 }
 bus.on('shot',interrupt);bus.on('explosion',interrupt);
 bus.on('reset',()=>{live=null;poll=0});
 function update(dt){
  if(dt<=0||g.state!=='playing')return;
  if((poll+=dt)<.12)return;
  const elapsed=Math.min(poll,.3);poll=0;
  for(const q of sites)q.cool=Math.max(0,q.cool-elapsed);
  hint=Math.max(0,hint-elapsed);
  if(g.mission.id!=='stairs'||!g.story.roaming||c.occupation.wanted||c.occupation.inspection?.active||!p.alive){
   release('cancelled');return
  }
  if(live)check(elapsed);else begin()
 }
 return {update,get active(){return live?event(live.checking?'checking':'ordered'):null},
  snapshot:()=>Object.fromEntries(sites.filter(q=>q.cool).map(q=>[q.post,q.cool])),
  restore(s){
   live=null;poll=0;
   for(const q of sites)q.cool=Number.isFinite(s?.[q.post])?Math.max(0,Math.min(80,s[q.post])):0
  }}
}
