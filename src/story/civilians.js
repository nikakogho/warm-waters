// Protected characters share fire discipline and first aid. Their story
// state (held, freed or safe) stays independent of whether they need help.
import {friendlyName} from '../weapons/fire-guard.js';
const WAIT=2.5,REARM=2;
const WHO=['otar','luka','zaira'];
export class Civilians{
 constructor(ctx,onHurt){this.ctx=ctx;this.onHurt=onHurt;this.list=[];this.v=new ctx.THREE.Vector3();this.d=new ctx.THREE.Vector3()}
 reset(){this.shots=this.ctx.stats?.shots;this.fired=0;for(const c of this.list){c.offAid?.();c.actor.dispose?.()}this.list=[];
  (this.ctx.world.markers.cages||[]).forEach((m,i)=>{const who=m.who||WHO[i%3],actor=this.ctx.actors.spawn('captive',{look:who,id:'captive-'+m.id,seed:i});
   actor.root.position.copy(m.pos);actor.root.rotation.y=m.yaw||0;actor.setWeaponVisible?.(false);actor.play?.('sit');
   this.list.push({id:m.id,who,actor,pos:actor.root.position,yaw:m.yaw||0,home:m.pos,state:'held',path:null,i:0,t:0,waited:0,travel:0})})}
 get(id){return this.list.find(c=>c.id===id)}
 free(id){const c=this.get(id);if(!c||c.state!=='held')return null;c.state='freed';c.t=0;c.actor.play?.('idle');return c}
 // After a checkpoint: those already freed are waiting at the extraction point.
 restore(ids){const e=this.ctx.world.markers.extraction?.pos;for(const c of this.list)if(ids.has(c.id)){const i=this.list.indexOf(c),n=e&&(this.ctx.nav?.nearest?.(this.v.copy(e).setX(e.x+i*1.1),2)||e);if(n)c.pos.set(n.x,n.y,n.z);c.state='safe';c.path=[];c.actor.play?.('idle');c.actor.setMove?.(0,0,true)}}
 update(dt){const{ctx}=this,p=ctx.player?.pos;
  const shots=ctx.stats?.shots;
  this.fired=shots>this.shots ? .55:Math.max(0,this.fired-dt);this.shots=shots;
  for(const c of this.list){if(c.actor.gone)continue;if(c.state==='held'){if(p&&this.near(c,p,7)){c.near=true;this.turn(c,p,dt)}else c.near=false;continue}
   if(c.state==='safe')continue;c.t+=dt;
   // A freed captive should not walk out of a held medical interaction.
   const hot=ctx.ai?.alert==='combat';
   if(c.wounded&&(ctx.time-c.hurtAt<6||p&&this.near(c,p,2.5))){
    c.actor.setMove?.(0,0,true);continue
   }
   if(hot||c.t<4){c.actor.setMove?.(0,0,hot);if(!hot&&p)this.turn(c,p,dt);continue}                    // talk first, hide while there is shooting
   if(!c.path){const e=ctx.world.markers.extraction?.pos;c.path=(e&&ctx.nav?.path?.(c.pos,e))||[];c.i=0}
   const w=c.path[c.i];if(!w||c.i===c.path.length-1&&this.near(c,w,.4+1.1*this.list.indexOf(c))){c.state='safe';c.actor.setMove?.(0,0,true);continue}
   const dx=w.x-c.pos.x,dz=w.z-c.pos.z,l=Math.hypot(dx,dz),s=2.1*dt;
   if(l>.05&&ctx.mission?.id==='baths'&&(this.fired||ctx.weapons?.aiming&&c.waited<WAIT)&&this.crossing(c,dx/l,dz/l,l)){
    // A steady sight picture is not sustained fire. Once committed to
    // crossing, brief aim changes cannot renew a full wait on this spot.
    if(this.fired||!this.fleeing(c,dx/l,dz/l)){
     c.waited+=dt;c.actor.setMove?.(0,0,true);continue
    }
    c.waited=WAIT
   }
   if(c.waited&&(c.travel+=l<=s+.05?l:s)>=REARM)c.waited=c.travel=0;
   if(l<=s+.05){c.pos.set(w.x,w.y,w.z);c.i++}else{c.pos.x+=dx/l*s;c.pos.z+=dz/l*s;c.pos.y+=(w.y-c.pos.y)*s/l;this.v.set(c.pos.x,c.pos.y+1,c.pos.z);const g=ctx.physics.raycast(this.v,this.d.set(0,-1,0),2.2);if(g)c.pos.y=g.point.y;this.turn(c,w,dt)}
   c.actor.setMove?.(2.1,0,true)}}
 // Only consult live ordnance when otherwise waiting. Keep the route,
 // and only break the wait if that route already leads away from danger.
 fleeing(c,ux,uz){
  const {ai,weapons,physics,city}=this.ctx,ball=weapons.ball;
  const head=this.v.copy(c.pos);head.y+=1.2;
  const behind=q=>{
   const x=c.pos.x-q.x,z=c.pos.z-q.z;
   if(x*ux+z*uz<=0||x*x+z*z>16||Math.abs(c.pos.y-q.y)>1.8)return false;
   const src=this.d.copy(q);src.y+=.15;
   return !city?.steam?.blocks?.(head,src)&&physics.lineOfSight(head,src)
  };
  return ai?.grenades?.some(g=>behind(g.pos))||ball?.live?.some(o=>o.k==='grenade'&&behind(o.p))||ball?.fires?.some(f=>behind(f.p))
 }
 // Look a quarter second along the current escape leg. Queue short of a
 // raised muzzle (including when catching up from behind), never in its path.
 crossing(c,ux,uz,length){
  const {player,weapons,camera,physics,city}=this.ctx;
  if(player?.mode!=='walk'||weapons.holstered||weapons.hidden||!this.near(c,player.pos,6))return false;
  const eye=player.eye(),dir=camera.getWorldDirection(this.d),flat=Math.hypot(dir.x,dir.z);
  if(flat<.7)return false;
  const x=c.pos.x-eye.x,z=c.pos.z-eye.z;
  if(x*ux+z*uz>1.5)return false; // the shooter is behind the runner
  const ahead=(x*dir.x+z*dir.z)/flat,side=(x*dir.z-z*dir.x)/flat;
  if(ahead>=0&&Math.abs(side)<.65)return false;
  const step=Math.min(.55,length),f=ahead+step*(ux*dir.x+uz*dir.z)/flat;
  const lateral=side+step*(ux*dir.z-uz*dir.x)/flat;
  if(Math.hypot(Math.min(f,0),lateral)>=Math.min(.65,Math.hypot(Math.min(ahead,0),side)))return false;
  const y=eye.y+Math.max(0,f)*dir.y/flat-c.pos.y;
  if(y<.2||y>1.9)return false;
  const head=this.v.copy(c.pos);head.y+=1.2;
  return !city?.steam?.blocks?.(head,eye)&&physics.lineOfSight(head,eye)
 }
 near(c,p,r){return Math.hypot(c.pos.x-p.x,c.pos.z-p.z)<r&&Math.abs(c.pos.y-p.y)<4}
 turn(c,to,dt){const want=Math.atan2(-(to.x-c.pos.x),-(to.z-c.pos.z));let d=want-c.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));c.yaw+=d*Math.min(1,dt*7);c.actor.root.rotation.y=c.yaw}
 visible(c){return !c.actor.gone&&c.actor.root?.visible!==false}
 // Same capsule distances as ai/targets so a civilian behind a soldier
 // cannot intercept the round before it reaches the soldier.
 raycast(o,dir,max=200){
  let best=null;
  const T=this.ctx.THREE,ray=this.ray??=new T.Ray(),tmp=this.tmp??=new T.Vector3();
  ray.origin.copy(o);ray.direction.copy(dir).normalize();
  for(const c of this.list){
   if(!this.visible(c))continue;
   this.v.copy(c.pos);this.v.y+=.95;
   if(ray.distanceSqToPoint(this.v)>2.56)continue;
   const t=this.v.sub(o).dot(ray.direction);
   if(t< -1.6||t>max+1.6)continue;
   for(const z of c.actor.hitZones?.()||[]){
    const d2=z.c?ray.distanceSqToPoint(z.c):ray.distanceSqToSegment(z.a,z.b,tmp,this.d);
    if(d2>=z.r*z.r)continue;
    const f=this.v.copy(z.c||this.d).sub(o).dot(ray.direction)-Math.sqrt(z.r*z.r-d2);
    if(f>-.2&&f<max&&(!best||f<best.distance))best={civilian:c,distance:Math.max(f,0)}
   }
  }
  return best
 }
 wounds(){return this.list.filter(c=>c.wounded).map(c=>c.id)}
 restoreWounds(ids){
  if(!Array.isArray(ids))return;
  for(const c of this.list)if(ids.includes(c.id))this.wound(c)
 }
 wound(c){
  const {ctx}=this;
  if(c.wounded)return;
  c.wounded=true;c.hurtAt=ctx.time;
  c.offAid=ctx.player.addInteractable({
   kind:'aid',id:c.id,pos:c.pos,radius:2.3,hold:1.8,once:false,
   text:'Give first aid to '+friendlyName(c),
   enabled:()=>c.wounded&&this.visible(c)&&this.list.includes(c)&&ctx.player.mode==='walk',
   onUse:()=>{
    if(!c.wounded||!this.list.includes(c))return;
    c.wounded=false;c.offAid?.();c.offAid=null;
    ctx.ui?.toast?.(friendlyName(c)+' is stable','good');
    ctx.bus.emit('friendly:aid',{id:c.id,who:c.who,pos:c.pos.clone()})
   }
  })
 }
 hurt(c,source){
  const {ctx}=this;
  if(!this.visible(c)||ctx.state!=='playing')return;
  if(c.wounded){
   // A blast chain or a cluster of pellets is a single incident.
   if(ctx.time-c.hurtAt>1.5)this.onHurt(c);
   return
  }
  this.wound(c);
  ctx.ui?.toast?.(friendlyName(c)+' is wounded. Hold [E] nearby to help.','warn');
  ctx.bus.emit('friendly:wounded',{id:c.id,who:c.who,pos:c.pos.clone(),source})
 }
 blast(pos,r){
  for(const c of this.list){
   if(!this.visible(c))continue;
   const head=this.v.copy(c.pos);head.y+=1.1;
   if(head.distanceTo(pos)<r*.75&&this.ctx.physics.lineOfSight(pos.clone().setY(pos.y+.4),head.clone()))this.hurt(c,'blast')
  }
 }
}
