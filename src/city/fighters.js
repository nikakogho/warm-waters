import {Vector3} from 'three';
import {clearSight} from './street-sight.js';
import {yawTo} from '../ai/types.js';

// Regular pavement beats only. This squad never enters the military roster,
// mission objectives, kill rewards, player detection or reinforcement pools.
const safe=(c,p)=>!c.forts?.sites?.some(s=>Math.hypot(s.x-p.x,s.z-p.z)<65);
const guard=e=>e?.streetPost&&e.alive&&!e.aid&&!e.held&&!e.chat&&!e.script&&!e.asleep&&!e.egress&&
 !e.disarmed&&!e.yielded&&!e.checkingVan&&!e.freeing&&!(e.sees>0||e.awareness>.1)&&
 ['patrol','post','return'].includes(e.state);
function hidden(g,q){
 const p=g.player,dx=q.x-p.pos.x,dz=q.z-p.pos.z;
 return dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw)>0||
  !g.physics.lineOfSight(p.eye(),q.clone().setY(q.y+1.5))
}

// Plot a retreat on each pavement before committing anybody. The point
// fighter starts a few metres back on the same path and runs in under cover.
function positions(g,s,foes,flank){
 const {x,z,dx,dz}=s,px=g.player.pos.x-x,pz=g.player.pos.z-z;
 const side=px*dz-pz*dx<0?-1:1,near=px*dx+pz*dz<0?-1:1;
 const point=(a,b)=>{
  const u=x+dx*a+dz*b,v=z+dz*a-dx*b;
  return new Vector3(u,g.world.groundAt(u,v),v)
 };
 function spot(a,b,advance,other){
  const q=point(a,b);
  if(!safe(g.city,q)||q.distanceToSquared(g.player.pos)<14**2||!hidden(g,q))return;
  const out=point(Math.sign(a)*55,b);
  const path=g.nav.path(q,out,{maxNodes:380});
  if(!path||path.length<2||path[0].distanceTo(q)>1.25||path.at(-1).distanceTo(out)>2||
    path.some(p=>p.link||!safe(g.city,p)))return;
  const start=path[0].clone().lerp(path[1],Math.min(1,advance/Math.max(.01,path[0].distanceTo(path[1]))));
  if(!hidden(g,path[0])||!hidden(g,start)||start.distanceToSquared(g.player.pos)<13**2)return;
  const source=path[0].clone();source.y+=1.32;
  let e,score=Infinity;
  for(const foe of foes){
   const d=foe.pos.distanceToSquared(q),cost=d+(other===foe?800:0);
   if(d<15**2||d>38**2||cost>=score||!clearSight(g,source,foe.eye))continue;
   score=cost;e=foe
  }
  if(e)return {path,source,start,e}
 }
 for(const a of [near,-near])for(const b of [side,-side]){
  const rear=spot(a*26,b*11.15,0);
  if(!rear)continue;
  const lead=spot(a*18,b*14.1,3.4,rear.e);
  if(!lead)continue;
  const wing=flank&&foes.length>1&&spot(a*22,-b*12.7,2.2,rear.e);
  return wing?[rear,lead,wing]:[rear,lead]
 }
}

// The player and withdrawing comrades can physically interrupt a sight line.
// Delay the round instead of sending a decorative tracer through a friendly.
function blocked(a,b,q){
 const x=b.x-a.x,z=b.z-a.z,t=((q.x-a.x)*x+(q.z-a.z)*z)/(x*x+z*z);
 return t>0&&t<1&&Math.abs(q.y+1-a.y-t*(b.y-a.y))<1.2&&
  (q.x-a.x-x*t)**2+(q.z-a.z-z*t)**2<.52**2
}
export function installFighters(g){
 const {city:c,bus,ai,player}=g;
 // A campaign can start in the baths and reach free roam in this same world.
 if(!g.world.uptown?.survey){
  let archive;return {snapshot:()=>archive,restore:s=>{archive=s}}
 }
 let wait=12,serial=0,last,team=[],foes=[],age=0,announced;
 const roam=()=>g.mission.id==='stairs'&&g.story.roaming&&!c.chapters?.running&&!c.chapters?.inside&&!g.metro?.active;
 const quiet=()=>!c.occupation?.wanted&&!c.life?.alerted&&ai.alert==='calm'&&
   player.alive;
 const onJob=()=>c.deadLetter?.active||c.activities?.snapshot?.().active;
 function cease(f){
  if(f.over)return;
  f.over=true;f.actor.aimAt(null);
  if(f.shots)bus.emit('resistance:withdraw',{fighter:f.id,pos:f.source.clone()})
 }
 function remove(){
  if(!team.length)return;
  for(const f of team){cease(f);f.actor.dispose()}
  team=[];foes=[]
 }
 function leave(f){
  cease(f);f.actor.play('lower');f.actor.setMove(3.8);
  f.i=1;f.check=1.6
 }
 function fall(f,from){
  cease(f);f.fallen=true;f.check=24;
  f.actor.die({dir:f.actor.root.position.clone().sub(from).normalize(),part:'body'});
  // Break contact by bounds. The rear guard stays for one last covering
  // shot, while a nearer survivor falls back first.
  let cover=true;
  for(const mate of team)if(!mate.over){
   mate.until=Math.min(mate.until,age+(cover?2.35:.45));
   mate.rounds=Math.min(mate.rounds,mate.shots+Number(cover));
   cover=false
  }
  wait=360;c.requestSave?.()
 }
 function shot(a,b,reply){
  const fx=g.weapons?.fx;
  fx?.tracer(a,b,{speed:200,len:5,width:.018,color:reply?[9,3,.7]:[7,6,2]});
  fx?.worldFlash(a,b.clone().sub(a).normalize(),1);
  g.audio?.playAt?.(reply?'shot_ak':'shot_sniper',a,{volume:.76})
 }
 bus.on('resistance:reply',({pos,target,fighter,shooter})=>{
  const f=team.find(q=>q.id===fighter);
  if(!f||f.over||!f.shots||target.distanceToSquared(f.source)>.01)return;
  shot(pos,target,true);
  // Shift one partner onto the responding sentry without giving them
  // knowledge of a hidden soldier or any contact outside their assignment.
  const e=foes.find(q=>shooter?q.id===shooter:q.pos.distanceToSquared(pos)<3**2);
  if(guard(e))for(const mate of team){
   if(mate===f||mate.over||mate.source.distanceToSquared(e.pos)>38**2||!clearSight(g,mate.source,e.eye))continue;
   mate.e=e;mate.next=Math.max(mate.next,age+.35);break
  }
  if(++f.hits===2)fall(f,pos);
  else f.actor.play('hit',{dir:target.clone().sub(pos).normalize(),part:'body'})
 });
 bus.on('explosion',({pos,radius})=>{
  for(const f of team){
   if(f.fallen)continue;
   const chest=f.actor.root.position.clone();chest.y+=1;
   if(pos.distanceToSquared(chest)<radius**2&&g.physics.lineOfSight(pos,chest))fall(f,pos)
  }
 });
 bus.on('reset',remove);
 function seek(){
  wait=4;
  if(last){
   const site=c.posts.approaches.find(s=>s.post===last);
   if(site&&Math.hypot(site.x-player.pos.x,site.z-player.pos.z)<110)return;
   last=null
  }
  if(!quiet()||onJob()||!safe(c,player.pos)||player.mode!=='walk')return;
  for(const s of c.posts?.approaches||[]){
   if(Math.hypot(player.pos.x-s.x,player.pos.z-s.z)>87)continue;
   const patrol=ai.enemies.filter(e=>(e.id==='post-'+s.post||e.id==='post-'+s.post+'-foot')&&guard(e)&&
      safe(c,e.pos)&&e.pos.distanceToSquared(player.pos)>=24**2);
   if(!patrol.length)continue;
   const slots=positions(g,s,patrol,serial%3===1);
   if(!slots)continue;
   age=0;announced=false;foes=patrol;
   team=slots.map((spot,i)=>{
    const id='street-rebel-'+i,actor=g.actors.spawn('rebel',{variant:(serial+i)%3,id});
    actor.root.position.copy(spot.start);actor.root.rotation.y=yawTo(spot.start,spot.e.pos);
    if(i)actor.setMove(3.5);else{actor.play('aim');actor.aimAt(spot.e.eye)}
    return {...spot,actor,id,inbound:!!i,shots:0,hits:0,next:[.85,1.55,2.2][i],
     rounds:(slots.length===3?[4,2,2]:[4,3])[i],until:[9,6.25,5.4][i]}
   });
   serial++;last=s.post;wait=215;c.requestSave?.();return
  }
 }
 function walk(f,q,step){
  const r=f.actor.root,p=r.position,d=q.distanceTo(p);
  if(d>0){r.rotation.y=yawTo(p,q);p.lerp(q,Math.min(1,step/d))}
  return d<=step
 }
 function updateMember(f,dt,abort){
  const {actor,e,source,path}=f,p=actor.root.position;
  if(actor.gone||p.distanceToSquared(player.pos)>145**2)return false;
  if(f.over){
   if((f.check-=dt)<=0){
    if(hidden(g,p))return false;
    f.check=.65
   }
   if(!f.fallen&&path[f.i]&&walk(f,path[f.i],3.8*dt)&&!path[++f.i])actor.setMove(0);
   return true
  }
  if(abort||age>=f.until||!guard(e)||!ai.enemies.includes(e)||e.pos.distanceToSquared(p)>40**2||
    e.pos.distanceToSquared(player.pos)<14**2||!safe(c,e.pos)){leave(f);return true}
  if(f.inbound){
   if(!walk(f,path[0],3.5*dt))return true;
   f.inbound=false;actor.setMove(0);actor.play('aim')
  }
  actor.root.rotation.y=yawTo(p,e.pos);actor.aimAt(e.eye);
  if(age<f.next||f.shots>=f.rounds)return true;
  const muzzle=actor.muzzle();
  if(onJob()||!clearSight(g,muzzle,e.eye)||!clearSight(g,source,e.eye)){leave(f);return true}
  if(blocked(muzzle,e.eye,player.pos)||team.some(q=>q!==f&&!q.fallen&&blocked(muzzle,e.eye,q.actor.root.position))){
   f.next=age+.25;return true
  }
  f.next=age+2.15;f.shots++;
  if(!announced){announced=true;g.ui?.toast('Resistance ambush · Keep your distance')}
  actor.play('fire');shot(muzzle,e.eye,false);
  bus.emit('resistance:shot',{fighter:f.id,foe:e.id,pos:source.clone(),target:e.eye.clone()});
  ai.rebelHit(e,16,muzzle);
  return true
 }
 function update(dt){
  if(dt<=0)return;
  if(!roam())return remove();
  wait=Math.max(0,wait-dt);
  if(!team.length){if(!wait)seek();return}
  age+=dt;
  const abort=!quiet();
  for(let i=team.length-1;i>=0;i--){
   const f=team[i];
   if(updateMember(f,dt,abort))continue;
   cease(f);f.actor.dispose();team.splice(i,1)
  }
  if(!team.length)foes=[]
 }
 return {update,get current(){return team[0]},get squad(){return team},
  snapshot:()=>({wait,serial,last}),
  restore(s){
   remove();last=c.posts?.approaches?.find(p=>p.post===s?.last)?.post;
   wait=Number.isFinite(s?.wait)?Math.max(0,Math.min(360,s.wait)):12;
   serial=Number.isSafeInteger(s?.serial)&&s.serial>=0?s.serial:0
  }}
}
