// Neighbours who tell the garrison what they see (INFORMANTS in war-plan.js). One stands in the street near a checkpoint or a
// picket, by day. If he sees the player with a gun in his hands or wanted, he takes out his phone, and a few seconds later the
// army knows the place. There is no way to hurt him: he is a frightened man, not a soldier. Talk to him with the gun away and no
// soldier looking, and he stops; he also names the places he has seen.
import {Vector3} from 'three';
import {clearSight} from './street-sight.js';
import {districtAt} from './occupation.js';
import {INFORMANTS} from './war-plan.js';

const NEAR=70,GONE=95,SEES=34,CALL=4.5,AGAIN=75,PRICE=60;
// The yard receipt confirms the records were seized. It says nothing about
// the prisoners' fate, or whether he can afford to stop taking money.
const YARD_RECORDS=[
 'Gigo Maisuradze. My brother. Let me see the transfer records.',
 'He signed for his coat. No more calls. Show me your map.'
];
const LINES=[
 ['My brother Gigo’s in the yard. I give them street names. They give him soup.','Nobody asks me again. If they do, I have seen nothing.'],
 ['Flour. They pay in flour. You think I am proud of it?','All right. From today my eyes are bad.'],
 ['I only say who comes and goes. I never said a name. Never a name.','Then I will say less. I will say nothing.'],
 ['My shop is open because I talk. The others are closed.','So be it. I will close early, like everybody.'],
 ['The lieutenant writes it all down. He never looks at my face.','Good. Then he will not see that I am lying.'],
 ['You knew. The whole street knows, yes?','Tell them I stopped. Tell my neighbour first.']
];
// Beside the pavement, some way along the street from an outpost of his district
export function informantSpots(u,places=u.war){
 const used={};
 return INFORMANTS.map((q,i)=>{
  const list=places.filter(p=>p.district===q.district&&p.kind==='outpost'),n=used[q.district]=(used[q.district]??-1)+1,p=list[(n*2+1)%list.length];
  const line=u.lines[p.line],off=Math.sign(p.o)*(p.line<2?11.6:6.7),long=line.slice(1).reduce((a,b,k)=>a+Math.hypot(b[0]-line[k][0],b[1]-line[k][1]),0);
  const at=s=>{const [x,z]=u.along(line,s,off),[a,b]=u.along(line,s);return {x,z,yaw:Math.atan2(x-a,z-b),s}};
  const spots=[46,-46,54,-54,38,-38,62,-62,30,-30].map(d=>p.s+d).filter(s=>s>12&&s<long-12).map(at).filter(k=>districtAt(k,true)===q.district);
  return {...q,i,spots,line,off,lines:LINES[i%LINES.length]}
 })
}
export function installInformants(g){
 const u=g.world.uptown,war=g.city.war;
 if(!u?.survey||!war?.active||!u.war?.length)return {};
 const p=g.player,all=informantSpots(u).map(q=>({...q,fee:'informant-fee:'+q.id,spot:new Vector3(0,-999,0),place:null,actor:null,left:0,cool:0,going:0,pose:'idle'}));
 for(const q of all)Object.assign(war.get(q.id),{x:q.spots[0]?.x,z:q.spots[0]?.z});
 const eye=new Vector3(),d2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2;
 let tick=0,clock=0,told=-99,talk=null;
 const show=(q,pose)=>{if(q.pose!==pose){q.pose=pose;q.actor?.play?.(pose)}};
 const drop=q=>{q.actor?.dispose?.();q.actor=null;q.spot.set(0,-999,0);q.left=0;q.going=0;q.pose='idle'};
 // the first spot where a man can stand; the others are behind a parked car, a stall, a tree
 function settle(q){
  if(q.place)return q.place;
  for(const k of q.spots){const y=g.world.groundAt(k.x,k.z),s=g.ai.debug?.paths?.snap(new Vector3(k.x,y,k.z),new Vector3(),1);
   if(s&&Math.hypot(s.x-k.x,s.z-k.z)<.6&&Math.abs(s.y-y)<.4){Object.assign(war.get(q.id),{x:k.x,z:k.z});return q.place={...k,pos:new Vector3(k.x,y,k.z)}}}
  return q.place=null
 }
 const works=q=>!war.done(q.id)&&!war.free(q.district);
 const hour=()=>g.city.weather?.hour??12,awake=()=>hour()>=7&&hour()<22;
 const sees=(q,r)=>q.actor&&d2(q.actor.root.position,p.pos)<r*r&&clearSight(g,eye.copy(q.actor.root.position).setY(q.actor.root.position.y+1.6),p.eye());
 const guilty=()=>g.weapons?.holstered===false&&!p.handsBusy||g.city.occupation?.wanted||g.ai.alert==='combat';
 const watched=q=>g.ai.enemies.some(e=>e.alive&&!e.yielded&&!e.asleep&&!e.held&&e.pos.distanceToSquared(q.actor.root.position)<20**2&&clearSight(g,e.eye,p.eye()));
 // A conversation can end early or be interrupted by a save. Keep payment
 // separate from war.take(), which only grants intel after the last line.
 const price=q=>g.city.progression.claimed(q.fee)||war.list(q.district).some(t=>t.kind==='outpost'&&war.done(t.id))?0:PRICE;
 function confront(q){
  if(talk||!q.actor||!works(q)||q.going)return;
  if(g.weapons?.holstered===false){g.ui.toast('Put the gun away first','warn');return}
  if(watched(q)){g.ui.toast('Not in front of the soldiers','warn');return}
  const cost=price(q);
  if(cost){
   if(!g.city.progression.spend(cost)){g.ui.toast('More afraid of them than of you · '+cost+' ₾, or take an outpost here first','warn');return}
   g.city.progression.award(q.fee)
  }
  const lines=q.id==='stairs-informant'&&war.done('prison')?YARD_RECORDS:q.lines;
  q.left=0;show(q,'talk');talk={q,lines,t:0,line:0}
 }
 g.bus.on('reset',()=>{
  talk=null;for(const q of all){drop(q);q.cool=0;
   for(const cost of [0,PRICE])p.addInteractable({id:'war-'+q.id+(cost?'-pay':''),kind:'informant',once:false,pos:q.spot,radius:2.1,hold:.7,
    text:'Say you know about the calls'+(cost?' · '+cost+' ₾':''),enabled:()=>price(q)===cost&&!!q.actor&&works(q)&&!q.going&&!talk&&p.grounded&&p.mode==='walk'&&!p.handsBusy,onUse:()=>confront(q)})}
 });
 function speak(dt){
  const {q,lines}=talk;talk.t+=dt;
  if(!q.actor){talk=null;return}
  if(talk.line===0){talk.line=1;g.ui.subtitle('Neighbour',lines[0],4.4)}
  else if(talk.line===1&&talk.t>4.6){talk.line=2;g.ui.subtitle('Neighbour',lines[1],3.8)}
  else if(talk.line===2&&talk.t>8.2){talk=null;war.take(q.id);war.reveal(q.district);show(q,'idle');q.going=1}
 }
 // Check once, at the end of the conversation. On Lermontov the pavement
 // runs through a picket fence, even after its defenders have gone.
 function departure(q){
  const dist=dir=>{const [x,z]=u.along(q.line,q.s+dir*4,q.off);return d2({x,z},p.pos)};
  const preferred=dist(1)>dist(-1)?1:-1;
  const blocked=dir=>{
   for(let i=1;i<=40;i++){
    const [x,z]=u.along(q.line,q.s+i*dir,q.off);
    if(u.outposts?.some(s=>Math.abs(x-s.x)<7&&Math.abs(z-s.z)<7&&s.inside(x,z)))return true
   }
   return false
  };
  return blocked(preferred)&&!blocked(-preferred)?-preferred:preferred
 }
 function leave(q,dt){
  const r=q.actor.root;q.s??=q.place.s;q.dir??=departure(q);
  q.s+=q.dir*1.3*dt;const [x,z]=u.along(q.line,q.s,q.off),y=g.world.groundAt(x,z);
  if(Math.hypot(x-r.position.x,z-r.position.z)>.001)r.rotation.y=Math.atan2(-(x-r.position.x),-(z-r.position.z));
  r.position.set(x,Number.isFinite(y)?y:r.position.y,z);q.actor.setMove?.(1.3,0);
  if(d2(r.position,p.pos)>40**2&&!sees(q,GONE)||d2(r.position,p.pos)>GONE**2)drop(q)
 }
 function phone(q,dt){
  if(q.left>0){
   if(!sees(q,SEES+8)&&(q.left+=dt*.5)>CALL*1.6){q.left=0;show(q,'idle');return}                   // lost sight of him, puts it away
   if((q.left-=dt)<=0){q.left=0;q.cool=AGAIN;show(q,'idle');war.know(q.id);g.city.occupation?.tip?.(p.pos);g.bus.emit('city:informantCall',{id:q.id,district:q.district});g.ui.toast('A neighbour called the garrison · Marked on the map','warn')}
   return
  }
  if((q.cool-=dt)>0||!guilty()||!sees(q,SEES))return;
  q.left=CALL;show(q,'talk');if(clock-told>20){told=clock;g.ui.toast('Someone across the street takes out a phone','warn')}
 }
 return {
  get list(){return all},confront,
  update(dt){
   if(g.state!=='playing'||!(dt>0))return;clock+=dt;
   if(talk)speak(dt);
   for(const q of all)if(q.actor){
    if(q.going)leave(q,dt);else{if(!talk&&works(q))phone(q,dt);
     if(q.left>0||talk?.q===q){const a=q.actor.root;const e=Math.atan2(-(p.pos.x-a.position.x),-(p.pos.z-a.position.z))-a.rotation.y;a.rotation.y+=Math.atan2(Math.sin(e),Math.cos(e))*Math.min(1,dt*5)}
     q.actor.setMove?.(0,0)}
    q.actor?.update?.(dt)
   }
   if((tick-=dt)>0)return;tick=.5;
   const on=g.mission.id==='stairs'&&g.story?.roaming;
   for(const q of all){
    const k=q.actor?q.actor.root.position:q.place||q.spots[0];if(!k)continue;const d=d2(k,p.pos);
    if(q.actor){if(d>GONE**2||!on||!works(q)&&!q.going&&!sees(q,GONE)||!awake()&&!sees(q,GONE))drop(q);continue}
    if(!on||d>NEAR**2||!works(q)||!awake())continue;
    const at=settle(q);if(!at||d2(at,p.pos)<30**2&&clearSight(g,p.eye(),eye.copy(at.pos).setY(at.pos.y+1.5)))continue;
    q.actor=g.actors.spawn('civilian',{variant:(q.i*2+1)%6,id:'war-'+q.id});q.actor.setWeaponVisible?.(false);q.actor.root.position.copy(at.pos);q.spot.copy(at.pos);q.actor.root.rotation.y=at.yaw;q.s=q.dir=undefined;q.pose='';show(q,'idle')
   }
  }
 }
}
