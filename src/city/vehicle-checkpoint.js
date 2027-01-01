// Vehicle inspections belong to a driver, a hull and one approach. Boom
// animation is independent: a taxi lifting an arm grants nobody a pass.
import {Vector3} from 'three';
import {postDistrict} from './territories.js';
import {armyRide} from './military-ride.js';
import {awake,available,windowVisit} from './checkpoint-guard.js';

const local=(q,p)=>[(p.x-q.x)*q.dx+(p.z-q.z)*q.dz,(p.z-q.z)*q.dx-(p.x-q.x)*q.dz];
const live=(g,q)=>g.city.war?.active?g.city.war.holds(q,q.district):!g.city.territories?.liberated(q.district);
const night=g=>{const h=g.city.weather?.hour??12;return h>=22||h<6};

// Interpolate at the plane, even when both endpoints miss the approach.
// A position restored on the far side is not motion: reset discards it.
export function crossing(q,a,b){
 const [m,o]=local(q,a),[n,r]=local(q,b);
 if(m===n||m<0&&n<0||m>0&&n>0||m===0)return;
 const t=m/(m-n),lateral=o+t*(r-o);
 if(Math.abs(lateral)>(q.arms?8:7.5))return;
 const pos=a.clone().lerp(b,t);
 if(Math.abs(pos.y-q.y)>4)return;
 return {side:Math.sign(n-m),lane:Math.sign(lateral)||Math.sign(n-m),pos}
}
function soldiers(g,q,p){
 const id='post-'+q.post;
 return g.ai.enemies.filter(e=>awake(e)&&(q.guards?.some(m=>m.id===e.id)||q.post&&(e.id===id||e.id===id+'-foot'))&&
  Math.hypot(e.pos.x-q.x,e.pos.z-q.z)<25&&Math.abs(e.pos.y-q.y)<4)
  .sort((a,b)=>a.pos.distanceToSquared(p)-b.pos.distanceToSquared(p))
}
function compact(g,posts){
 return [...posts,{post:'square',x:-321,z:-286,dx:1,dz:0}].map(q=>({
  ...q,id:q.post,district:postDistrict(q.post),y:g.world.groundAt(q.x,q.z)
 }))
}

export function vehicleCheckpoints(g,posts,orders){
 const p=g.player,previous=new Vector3(),tank={id:'tank',body:{pos:p.pos,vel:p.vel,kit:{extents:[1.85,3.6]}}};
 let active,prior,tail,small,message='',kind='',noticeTime=0;
 const daily=()=>g.city.dailyAnswer;
 const fields=a=>({post:a.q.id,car:a.car.id,observer:a.e.id,side:a.side});
 function stage(a,value){
  if(a.stage===value)return;
  a.stage=value;
  g.bus.emit('city:gateCheck',{...fields(a),stage:value})
 }
 function say(text='',style='stop'){
  if(text===message&&style===kind)return;
  message=text;kind=style;daily()?.ui?.notice(text,style)
 }
 function dismiss(a){
  a.visit?.cancel();a.visit=null;a.wait=0;
  if(a.stage==='challenge')daily()?.cancel()
 }
 function end(value){
  if(!active)return;
  const a=active;active=null;
  dismiss(a);
  orders.finish(a,value==='rushed'?'refused':value==='passed'?'cleared':value);
  stage(a,value);say()
 }
 function reset(){
  end('cancelled');prior=tail=null;noticeTime=0;say()
 }
 function grant(a){
  dismiss(a);a.e.actor?.play?.('salute');
  a.validFor=20;stage(a,'clear');orders.finish(a,'cleared');
  say('Cleared · Drive through','clear')
 }
 function report(a,pos,crew,reason,arm){
  const raised=!!arm&&arm.open>=.55,broken=!!arm&&!raised&&!arm.broken&&reason==='rushed';
  if(broken){
   arm.broken=70;
   const at=new Vector3(arm.x,arm.y+1,arm.z);
   g.bus.emit('noise',{pos:at,radius:16,kind:'metal'});
   g.audio?.playAt?.('impact_metal',at,{volume:.9})
  }
  let witnessed=false;
  for(const e of crew)if(g.city.occupation.ranBarrier(e,pos,{gate:a.q.id,side:a.side,car:a.car,reason,raised,broken})){
   witnessed=true;a.e=e;break
  }
  if(active===a)end('rushed');else stage(a,'rushed');
  noticeTime=2.5;say(!witnessed?'No clearance':reason==='wrong'?'Wrong answer · Checkpoint alerted':'Checkpoint breached · Break sight','rushed')
 }
 function approach(a,dt,dist,offset,speed){
  const {q,e,car}=a;
  if(a.stage==='clear'){
   if(dist>18)end('withdrawn');
   return
  }
  if(a.stage==='refused'){
   if(dist>17||!night(g)&&!a.military)end('withdrawn');
   return
  }
  const offer=!night(g)&&orders.offer(a,dt,dist,speed);
  if(speed>=.55||dist>12||dist<2||Math.abs(offset)>6.7||a.visit&&!a.visit.update(dt)){
   dismiss(a);stage(a,'stop');
   return say(offer||(dist>12?'Checkpoint · Stop 5-10 m before the guard':dist<2?'Back up to the guard':'Stop for inspection · Hold the brake'))
  }
  if(!a.visit){
   if(!available(e))return say('Wait for the guard','wait');
   a.visit=windowVisit(g,e,car,q);
   if(!a.visit)return say('Move into the lane and stop','stop');
   stage(a,'approach')
  }
  if(!a.visit.ready)return say('Hold still · Guard approaching','wait');
  if(a.stage==='challenge'){
   const result=daily().result;
   if(result==='correct')grant(a);
   else if(result==='wrong')report(a,car.body.pos,[e,...soldiers(g,q,car.body.pos).filter(v=>v!==e)],'wrong');
   else if(result==='cancelled'){dismiss(a);stage(a,'refused');say('No clearance · Turn back','refused')}
   return
  }
  stage(a,'checking');
  if(a.military){
   if(daily().start(fields(a))){
    a.day=daily().read().day;
    stage(a,'challenge');say()
   }
   return
  }
  if(night(g)){
   dismiss(a);stage(a,'refused');e.actor?.play?.('point');
   say('Curfew until 06:00 · Turn back','refused');return
  }
  a.wait+=dt;
  if(a.wait>=(a.manifest ? .5 : a.duration))grant(a);
  else say(a.paper?'Checking papers · Keep still':'Checking ID · Keep still','wait')
 }
 function update(dt,tracked,wanted){
  const c=g.city;
  const car=p.tankSeat?tank:g.vehicles?.mine;
  if(!daily()||!p.alive||p.mode!=='drive'||!car?.body?.pos||!g.story?.roaming||g.mission?.id!=='stairs'||
   c.chapters?.running||g.metro?.active||g.replayId){reset();return false}
  const gates=g.world.uptown?.survey?c.army?.gates:(small??=compact(g,posts));
  if(!gates?.length){reset();return false}
  const continuing=car===prior;
  if(!continuing){reset();prior=car}
  if(car===tank)tank.body.speed=p.speed;
  const pos=car.body.pos,speed=Math.abs(car.body.speed??car.body.vel.length());
  if(noticeTime>0&&(noticeTime-=dt)<=0)say();
  if(tail){
   const [m,o]=local(tail.q,pos);
   if(Math.abs(m)>10||Math.abs(o)>9||o*tail.lane<0)tail=null
  }
  if(active&&(!live(g,active.q)||!awake(active.e)||!g.ai.enemies.includes(active.e)||wanted))end('cancelled');
  // Validate at the crossing tick too. A jump can skip the approach entirely.
  if(active?.stage==='clear'&&((active.validFor-=dt)<=0||
    (active.military?active.day!==daily().read().day:night(g))))end('withdrawn');
  let target;
  for(const q of gates){
   const [m,o]=local(q,pos);
   const hit=continuing?crossing(q,previous,pos):null;
   if(!hit&&(Math.abs(m)>42||Math.abs(o)>9||Math.abs(pos.y-q.y)>4))continue;
   if(!live(g,q))continue;
   const crew=soldiers(g,q,pos);
   if(!crew.length)continue;
   if(hit){
    const a=active?.q===q?active:null;
    if(a?.stage==='clear'&&a.side===hit.side&&a.lane===hit.lane){
     tail={q,lane:hit.lane};end('passed')
    }else{
     const arm=q.arms?.find(v=>v.e===hit.lane);
     report(a||{q,car,e:crew[0],side:hit.side},hit.pos,crew,'rushed',arm)
    }
    continue
   }
   if(noticeTime>0||wanted||tail?.q===q)continue;
   const side=m<0?1:-1;
   const toward=((car.body.vel?.x||0)*q.dx+(car.body.vel?.z||0)*q.dz)*side;
   if(active?.q!==q&&(toward<=0&&Math.abs(m)>12||toward<-.3))continue;
   if(!target||Math.abs(m)<target.dist)target={q,crew,side,dist:Math.abs(m),offset:o}
  }
  previous.copy(pos);
  if(active?.q!==target?.q)end('withdrawn');
  if(target){
   const {q,crew,side,dist,offset}=target;
   const lane=Math.sign(offset)||side;
   if(active&&(active.lane!==lane||!crew.includes(active.e)))end('withdrawn');
   if(!active){
    // Let the established courier diversion transfer its guard first.
    const held=c.roadInspections?.active;
    const handoff=held?.stage==='checking'&&held.post===q.post&&(car===tank||armyRide(car.id))&&
     crew.find(e=>e.id===held.observer);
    const e=handoff||crew.find(available);
    if(!e)return true;
    active={q,car,e,side,lane,post:q.id,military:car===tank||armyRide(car.id),wait:0,duration:1.5};
    stage(active,'stop');orders.begin(active,tracked);
    e.actor?.play?.('point')
   }
   approach(active,dt,dist,offset,speed)
  }
  return true
 }
 return {update,reset,get active(){return active},get message(){return message},
  queuedBehind:(q,lane,m)=>active?.q===q&&active.lane===lane&&active.stage!=='clear'&&
   (m-local(q,active.car.body.pos)[0])*active.side<0,
  staffed:q=>live(g,q)&&soldiers(g,q,q).length>0,
  lifted:(q,lane)=>active?.q===q&&active.stage==='clear'&&active.lane===lane||tail?.q===q&&tail.lane===lane}
}
