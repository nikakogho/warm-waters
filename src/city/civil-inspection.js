import {postDistrict} from './territories.js';

// One checkpoint per two-hour watch. The occupied street still has its
// ordinary patrols. This pass grants no protection from the rest of the AI.
const fee=40;
export function civilInspection(g,submit,papers,passes,visible,ready){
 const {player:p,ai}=g;
 let check=null,poll=0,text='';
 function cancel(){
  const active=!!check;
  check=null;poll=0;text='';
  if(active)g.city.requestSave?.();
  return text
 }
 function end(stage,t){
  const {q,e,car}=check;
  if(stage==='reported'){
   submit(car?car.body.pos:p.pos,32,true);
   ai.challengePost?.(e.id,p.pos);
   g.ui.toast('Checkpoint called it in · Break sight','warn')
  }else{
   passes.set('civil:'+q.post,t+120);
   passes.set('civil:recent',t+50);
   e.actor?.play?.('salute');
   g.ui.toast(({manifest:'Manifest retained',paid:'Paid ₾40',bluff:'Delivery accepted',id:'ID returned'})[stage]+' · Go ahead','good');
  }
  g.bus.emit('city:papersCheck',{post:q.post,observer:e.id,car:car?.id,stage});
  return cancel()
 }
 function update(dt,t,car){
  const c=g.city,w=g.weapons;
  if(!g.world?.uptown?.survey||g.replayId||g.mission?.id!=='stairs'||!g.story?.roaming||!p.alive||
     ai.alert!=='calm'||c.chapters?.running||c.life?.alerted||c.bases?.active||c.prisons?.active||c.extraction?.active||g.metro?.active||
     c.caches?.choosing||(!check&&(passes.get('civil:recent')||0)>t))return cancel();
  const foot=!car;
  if(foot&&c.trespass?.dressed())return cancel();
  if(check&&check.car!==car)return cancel();
  if(foot?p.mode!=='walk'||!w?.holstered||p.hidden||(!check&&p.carrying):
     p.mode!=='drive'||!w?.hidden||car.mount||['apc','shuttle','truck'].includes(car.m?.paint)||g.vehicles.driver?.post)return cancel();
  if((poll+=dt)<.15)return text;
  const elapsed=Math.min(.3,poll);poll=0;
  const line=c.posts?.approaches,hour=c.weather?.hour??12,watch=Math.floor((c.weather?.time??hour)/2);
  const q=check?.q||line?.[watch%line.length];
  if(!q)return cancel();
  const pos=foot?p.pos:car.body.pos,vel=foot?p.vel:car.body.vel;
  const {x,z,dx,dz,post}=q;
  const along=(pos.x-x)*dx+(pos.z-z)*dz,lateral=(pos.x-x)*dz-(pos.z-z)*dx;
  if(Math.abs(along)>(foot?19:38)||Math.abs(lateral)>15||c.roadInspections?.active||
     c.territories?.status?.(postDistrict(post))?.state!=='occupied')return cancel();
  if(!check){
   if((passes.get('civil:'+post)||0)>t||!vel||(vel.x*dx+vel.z*dz)*Math.sign(along)>-.4||
      (foot?Math.abs(along)<7||Math.abs(along)>13:Math.abs(along)<17||Math.abs(along)>31)||
      c.weather?.daylight<.16&&c.grid?.darkAt?.(pos))return '';
   const e=ai.enemies.find(a=>ready(a)&&!a.chat&&!a.duty&&!a.yielded&&
    (a.id==='post-'+post||a.id==='post-'+post+'-foot')&&
    Math.hypot(a.pos.x-x,a.pos.z-z)<15&&a.pos.distanceToSquared(pos)<(foot?17:35)**2&&visible(a,pos));
   if(!e)return '';
   const night=hour>=22||hour<6;
   check={q,e,car,night,side:Math.sign(along),start:t,wait:0,held:0,
    strict:e.type==='heavy'||post==='camera',corrupt:e.type==='rifleman'&&(post==='park'||post==='hill')};
   e.actor?.play?.('point');
   g.ui.subtitle?.('Sentry',night?'Curfew. Who sent you?':'Stop. ID and destination.',3);
   g.bus.emit('city:papersCheck',{post,observer:e.id,car:car?.id,stage:'ordered'})
  }
  const a=check,{e,night,strict}=a;
  if(!ready(e)||e.yielded||e.duty||!visible(e,pos))return cancel();
  e.turnYaw=Math.atan2(e.pos.x-pos.x,e.pos.z-pos.z);e.turnT=.55;
  const ahead=along*a.side;
  if(ahead<(foot?-2:-5)&&t-a.start>1.5)return end('reported',t);
  const y=g.input.down('order'),u=g.input.down('releasePrisoner');
  if(ahead>(foot?10:19)||(foot?p.speed:Math.abs(car.body.speed))>.5){
   a.armed=false;a.held=a.wait=0;
   return text=foot?'Stop for ID · Or turn back':'Stop for ID · Space to brake or turn back'
  }
  // Never share Y/U with questioning or releasing a nearby prisoner.
  const busy=foot&&(p.binoculars||p.handsBusy||ai.enemies.some(b=>b.tied&&b.yielded&&b.pos.distanceToSquared(p.pos)<=2.25**2));
  if(busy)a.armed=false;
  else if(!y&&!u)a.armed=true;
  const manifest=papers?.available(),listed=c.progression?.rep>=25||c.progression?.has?.('runner');
  const paid=a.corrupt&&c.progression?.cash>=fee;
  const key=busy||!a.armed||y===u?'':y?'order':paid?'pay':'';
  if(key!==a.key){a.key=key;a.held=0}
  if(key&&(a.held+=elapsed)>=.75){
   if(key==='pay'){
    if(c.progression.spend(fee))return end('paid',t)
   }else if(manifest){
    if(papers.civilian())return end('manifest',t)
   }else return end(strict&&!listed?'reported':'bluff',t)
  }
  if(!night&&(a.wait+=elapsed)>=5)return end('id',t);
  const intro=night?'Curfew · Turn back':'Checking ID · '+Math.ceil(5-a.wait)+' s';
  if(busy)return text=intro;
  if(!a.armed&&(u||y))return text='Release Y and U to answer';
  const reply=manifest?'Spend manifest':listed?'Delivery list':strict?'Bluff delivery (list checked)':'Bluff delivery';
  return text=intro+' · Hold Y: '+reply+(paid?' · Hold U: pay ₾40':'')
 }
 return {update,cancel,get active(){return !!check},get message(){return text}}
}
