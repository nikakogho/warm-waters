// Captives: spawned in the cages, freed by the player, then they slip away to the extraction point. Hurting one fails the mission.
const WHO=['otar','luka','zaira'];
export class Civilians{
 constructor(ctx,onHurt){this.ctx=ctx;this.onHurt=onHurt;this.list=[];this.v=new ctx.THREE.Vector3();this.d=new ctx.THREE.Vector3()}
 reset(){for(const c of this.list)c.actor.dispose?.();this.list=[];
  (this.ctx.world.markers.cages||[]).forEach((m,i)=>{const who=m.who||WHO[i%3],actor=this.ctx.actors.spawn('captive',{look:who,id:'captive-'+m.id,seed:i});
   actor.root.position.copy(m.pos);actor.root.rotation.y=m.yaw||0;actor.setWeaponVisible?.(false);actor.play?.('sit');
   this.list.push({id:m.id,who,actor,pos:actor.root.position,yaw:m.yaw||0,home:m.pos,state:'held',path:null,i:0,t:0})})}
 get(id){return this.list.find(c=>c.id===id)}
 free(id){const c=this.get(id);if(!c||c.state!=='held')return null;c.state='freed';c.t=0;c.actor.play?.('idle');return c}
 // After a checkpoint: those already freed are waiting at the extraction point.
 restore(ids){const e=this.ctx.world.markers.extraction?.pos;for(const c of this.list)if(ids.has(c.id)){const i=this.list.indexOf(c),n=e&&(this.ctx.nav?.nearest?.(this.v.copy(e).setX(e.x+i*1.1),2)||e);if(n)c.pos.set(n.x,n.y,n.z);c.state='safe';c.path=[];c.actor.play?.('idle');c.actor.setMove?.(0,0,true)}}
 update(dt){const{ctx}=this,p=ctx.player?.pos;
  for(const c of this.list){if(c.state==='held'){if(p&&this.near(c,p,7)){c.near=true;this.turn(c,p,dt)}else c.near=false;continue}
   if(c.state==='safe')continue;c.t+=dt;
   const hot=ctx.ai?.alert==='combat';
   if(hot||c.t<4){c.actor.setMove?.(0,0,hot);if(!hot&&p)this.turn(c,p,dt);continue}                    // talk first, hide while there is shooting
   if(!c.path){const e=ctx.world.markers.extraction?.pos;c.path=(e&&ctx.nav?.path?.(c.pos,e))||[];c.i=0}
   const w=c.path[c.i];if(!w||c.i===c.path.length-1&&this.near(c,w,.4+1.1*this.list.indexOf(c))){c.state='safe';c.actor.setMove?.(0,0,true);continue}
   const dx=w.x-c.pos.x,dz=w.z-c.pos.z,l=Math.hypot(dx,dz),s=2.1*dt;
   if(l<=s+.05){c.pos.set(w.x,w.y,w.z);c.i++}else{c.pos.x+=dx/l*s;c.pos.z+=dz/l*s;c.pos.y+=(w.y-c.pos.y)*s/l;this.v.set(c.pos.x,c.pos.y+1,c.pos.z);const g=ctx.physics.raycast(this.v,this.d.set(0,-1,0),2.2);if(g)c.pos.y=g.point.y;this.turn(c,w,dt)}
   c.actor.setMove?.(2.1,0,true)}}
 near(c,p,r){return Math.hypot(c.pos.x-p.x,c.pos.z-p.z)<r&&Math.abs(c.pos.y-p.y)<4}
 turn(c,to,dt){const want=Math.atan2(-(to.x-c.pos.x),-(to.z-c.pos.z));let d=want-c.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));c.yaw+=d*Math.min(1,dt*7);c.actor.root.rotation.y=c.yaw}
 // First civilian on a ray: {civilian,distance}|null
 raycast(o,dir,max=200){let best=null;const d=this.d.copy(dir).normalize();for(const c of this.list){const t=this.v.copy(c.pos).sub(o).dot(d);if(t<-1||t>max)continue;
   for(const z of c.actor.hitZones?.()||[]){const n=z.c?1:4;for(let k=0;k<n;k++){this.v.copy(z.c||z.a);if(n>1)this.v.lerp(z.b,k/3);this.v.sub(o);const f=this.v.dot(d),gap=Math.sqrt(Math.max(0,this.v.lengthSq()-f*f));if(f>0&&f<max&&gap<z.r&&(!best||f<best.distance))best={civilian:c,distance:f}}}}return best}
 shot(o,dir){const w=this.ctx.physics.raycast(o,dir,200),h=this.raycast(o,dir,w?w.distance:200);if(!h)return;const e=this.ctx.ai.raycast?.(o,dir,h.distance);if(!e)this.onHurt(h.civilian)}
 blast(pos,r){for(const c of this.list){const head=this.v.copy(c.pos);head.y+=1.1;if(head.distanceTo(pos)<r*.75&&this.ctx.physics.lineOfSight(pos.clone().setY(pos.y+.4),head.clone()))return this.onHurt(c)}}
}
