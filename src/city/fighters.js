import {Vector3} from 'three';
import {clearSight} from './street-sight.js';
import {yawTo} from '../ai/types.js';

// One opportunist striking a regular pavement beat. Never register a second
// kind of hostile with the squad, weapon rewards or mission death counters.
const name='street-rebel';
const safe=(c,p)=>!c.forts?.sites?.some(s=>Math.hypot(s.x-p.x,s.z-p.z)<65);
const guard=e=>e?.streetPost&&e.alive&&!e.aid&&!e.held&&!e.chat&&!e.script&&!e.asleep&&!e.egress&&
 !e.disarmed&&!e.yielded&&!e.checkingVan&&!e.freeing&&!(e.sees>0||e.awareness>.1)&&
 ['patrol','post','return'].includes(e.state);
function hidden(g,q){
 const p=g.player,dx=q.x-p.pos.x,dz=q.z-p.pos.z;
 return dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw)>0||
  !g.physics.lineOfSight(p.eye(),q.clone().setY(q.y+1.5))
}

// Use the same surveyed pavements as the station. Require a plotted route
// out before exposing an actor. A cul-de-sac can't host an ambush.
function pitch(g,s,e){
 const {x,z,dx,dz}=s;
 const point=(a,b)=>{
  const u=x+dx*a+dz*b,v=z+dz*a-dx*b;
  return new Vector3(u,g.world.groundAt(u,v),v)
 };
 for(const side of [-1,1])for(const along of [-1,1]){
  const q=point(along*23,side*13.8),d=q.distanceToSquared(e.pos);
  if(d<16**2||d>37**2||!safe(g.city,q)||q.distanceToSquared(g.player.pos)<13**2||!hidden(g,q))continue;
  const out=point(along*54,side*13.8);
  const path=g.nav.path(q,out,{maxNodes:380});
  if(!path||path.length<2||path[0].distanceTo(q)>1.25||path.at(-1).distanceTo(out)>2||
    path.some(p=>p.link||!safe(g.city,p)))continue;
  const source=path[0].clone();source.y+=1.32;
  if(!hidden(g,path[0])||!clearSight(g,source,e.eye))continue;
  return {path,source}
 }
}
export function installFighters(g){
 const {city:c,bus,ai,player}=g;
 // A campaign can start in the baths and reach free roam in this same world.
 if(!g.world.uptown?.survey){
  let archive;return {snapshot:()=>archive,restore:s=>{archive=s}}
 }
 let contact,last,wait=12,serial=0;
 const roam=()=>g.mission.id==='stairs'&&g.story.roaming&&!c.chapters?.running&&!c.chapters?.inside&&!g.metro?.active;
 const quiet=()=>!c.occupation?.wanted&&!c.life?.alerted&&ai.alert==='calm'&&
   !c.activities?.snapshot?.().active&&player.alive;
 function cease(f){
  if(f.over)return;
  f.over=true;f.actor.aimAt(null);
  if(f.shots)bus.emit('resistance:withdraw',{fighter:name,pos:f.source.clone()})
 }
 function remove(){
  if(!contact)return;
  cease(contact);contact.actor.dispose();contact=null
 }
 function leave(f){
  cease(f);f.actor.play('lower');f.actor.setMove(3.8);
  f.i=1;f.check=.6
 }
 function fall(f,from){
  cease(f);f.fallen=true;f.check=24;
  f.actor.die({dir:f.source.clone().sub(from).normalize(),part:'body'});
  wait=360;c.requestSave?.()
 }
 function shot(a,b,reply){
  const fx=g.weapons?.fx;
  fx?.tracer(a,b,{speed:200,len:5,width:.018,color:reply?[9,3,.7]:[7,6,2]});
  fx?.worldFlash(a,b.clone().sub(a).normalize(),1);
  g.audio?.playAt?.(reply?'shot_ak':'shot_sniper',a,{volume:.76})
 }
 bus.on('resistance:reply',({pos,target,fighter})=>{
  const f=contact;
  if(fighter!==name||!f||f.over||!f.shots||target.distanceToSquared(f.source)>.01)return;
  shot(pos,target,true);
  if(++f.hits===2)fall(f,pos);
  else f.actor.play('hit',{dir:target.clone().sub(pos).normalize(),part:'body'})
 });
 bus.on('explosion',({pos,radius})=>{
  const f=contact;
  if(!f||f.fallen)return;
  const chest=f.actor.root.position.clone();chest.y+=1;
  if(pos.distanceToSquared(chest)<radius**2&&g.physics.lineOfSight(pos,chest))fall(f,pos)
 });
 bus.on('reset',remove);
 function seek(){
  wait=4;
  // Waiting in one doorway cannot farm an entire post.
  if(last){
   const site=c.posts.approaches.find(s=>s.post===last);
   if(site&&Math.hypot(site.x-player.pos.x,site.z-player.pos.z)<110)return;
   last=null
  }
  if(!quiet()||!safe(c,player.pos)||player.mode!=='walk')return;
  for(const s of c.posts?.approaches||[]){
   if(Math.hypot(player.pos.x-s.x,player.pos.z-s.z)>87)continue;
   for(const e of ai.enemies){
    if((e.id!=='post-'+s.post&&e.id!=='post-'+s.post+'-foot')||!guard(e)||
      !safe(c,e.pos)||e.pos.distanceToSquared(player.pos)<24**2)continue;
    const spot=pitch(g,s,e);if(!spot)continue;
    const actor=g.actors.spawn('rebel',{variant:serial++%3,id:name});
    actor.root.position.copy(spot.path[0]);actor.root.rotation.y=yawTo(actor.root.position,e.pos);
    actor.play('aim');actor.aimAt(e.eye);
    contact={...spot,actor,e,shots:0,hits:0,next:.9};
    last=s.post;wait=215;c.requestSave?.();return
   }
  }
 }
 function update(dt){
  if(dt<=0)return;
  if(!roam())return remove();
  wait=Math.max(0,wait-dt);
  const f=contact;
  if(!f){if(!wait)seek();return}
  const {actor,e,source,path}=f,p=actor.root.position;
  if(actor.gone||p.distanceToSquared(player.pos)>145**2)return remove();
  if(f.over){
   if((f.check-=dt)<=0){
    if(hidden(g,p))return remove();
    f.check=.65
   }
   if(f.fallen||!path[f.i])return;
   const q=path[f.i],d=q.distanceTo(p);
   if(d>0){actor.root.rotation.y=yawTo(p,q);p.lerp(q,Math.min(1,3.8*dt/d))}
   if(d<=3.8*dt&&!path[++f.i])actor.setMove(0);
   return
  }
  if(!guard(e)||!quiet()||!ai.enemies.includes(e)||e.pos.distanceToSquared(p)>40**2||
    e.pos.distanceToSquared(player.pos)<14**2||!safe(c,e.pos))return leave(f);
  actor.root.rotation.y=yawTo(p,e.pos);actor.aimAt(e.eye);
  if((f.next-=dt)>0)return;
  const muzzle=actor.muzzle();
  if(f.shots>=5||!clearSight(g,muzzle,e.eye)||!clearSight(g,source,e.eye))return leave(f);
  f.next=1.38;f.shots++;
  if(f.shots===1)g.ui?.toast('Resistance ambush · Keep your distance');
  actor.play('fire');shot(muzzle,e.eye,false);
  bus.emit('resistance:shot',{fighter:name,foe:e.id,pos:source.clone(),target:e.eye.clone()});
  ai.rebelHit(e,21,muzzle)
 }
 // Street post HP persists separately. Never replay a half-finished burst
 // or respawn a casualty on loading a game saved during contact.
 return {update,get current(){return contact},
  snapshot:()=>({wait,serial,last}),
  restore(s){
   remove();last=c.posts?.approaches?.find(p=>p.post===s?.last)?.post;
   wait=Number.isFinite(s?.wait)?Math.max(0,Math.min(360,s.wait)):12;
   serial=Number.isSafeInteger(s?.serial)&&s.serial>=0?s.serial:0
  }}
}
