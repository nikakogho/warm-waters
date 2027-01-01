import {inBurstGrace} from './surrender-orders.js';
import {Vector3,Ray} from 'three';
import {TYPES,PART,clamp,wrap,yawTo,d2,d3} from './types.js';
import {hear,concealed} from './perception.js';
// Being shot at: raycast against hit zones, damage, death, takedowns, blast.
const QUIET=/^(takedown|knife|melee|rock|crossbow|pistol)$/;
const r=new Ray(),a=new Vector3(),b=new Vector3(),c=new Vector3();
export function raycast(A,o,d,max=300){r.origin.copy(o);r.direction.copy(d).normalize();let best=null,bt=max,part='';
 for(const e of A.enemies){if(!e.alive&&!e.yielded||e.shield?.(o,d))continue;c.copy(e.pos);c.y+=.95;if(r.distanceSqToPoint(c)>1.7)continue;const along=c.sub(o).dot(r.direction);if(along<-1.3||along-1.3>max)continue;
  for(const z of e.actor.hitZones()){let q,D2;if(z.c){q=z.c;D2=r.distanceSqToPoint(z.c)}else{D2=r.distanceSqToSegment(z.a,z.b,a,b);q=b}
   if(D2>=z.r*z.r)continue;const t=c.copy(q).sub(o).dot(r.direction)-Math.sqrt(z.r*z.r-D2);if(t>-.2&&t<bt){bt=Math.max(t,0);best=e;part=z.part}}}
 return best?{enemy:best,part,distance:bt,point:r.at(bt,new Vector3())}:null}
// A front plate absorbs up to 60 points of incoming fire. Rear quarter and head bypass it.
export const PLATE=60;
export function resolvePlate(e,i,raw){
 if(e.type!=='heavy'||!i.dir||/^(knife|rock|explosion|molotov|melee|vehicle)$/.test(i.weapon?.id??i.weapon))return raw;
 if(i.part==='head')return raw*1.5;
 if(!['body','torso','chest'].includes(i.part))return raw;
 const front=Math.sin(e.yaw)*i.dir.x+Math.cos(e.yaw)*i.dir.z;
 if(front<-.5)return raw*1.5;
 if(front<.25||!(e.armor>0))return raw;
 const stopped=Math.min(e.armor,raw*.65);e.armor-=stopped;return raw-stopped
}
export function damage(A,e,i={}){if(!e.alive&&!e.yielded||inBurstGrace(A,e,i))return;const mul=i.part==='head'?TYPES[e.type].head:PART[i.part]??1,old=e.armor,amount=resolvePlate(e,i,(i.amount||0)*mul);e.health-=amount;
 if(old>e.armor){
  if(!e.armor)A.ctx.ui?.toast?.('Chest plate broken');
  A.ctx.bus.emit('armor:hit',{id:e.id,remaining:e.armor,broken:e.armor===0,point:i.point})
 }
 // A second rebel hitting during recovery still does damage. It cannot
 // chain-stagger a sentry or keep restarting his aim on the player.
 const flinch=i.by!=='resistance'||!(e.rebelRecover>A.t);
 if(flinch){
  const hit=e.type==='heavy'?(old>0&&!e.armor?.4:.08):.38;
  if(i.by==='resistance'){
   e.rebelRecover=A.t+1.5;
   e.stagger=Math.max(e.stagger,Math.min(.22,hit))
  }else e.stagger=hit;
  e.ramp*=.45;e.charge=0
 }
 A.ctx.bus.emit('enemy:hit',{enemy:e,...i,amount,killed:e.health<=0});
 if(e.health<=0)return kill(A,e,i);
 if(flinch&&A.t-e.hitT>.6){e.hitT=A.t;e.actor.play?.('hit',{dir:i.dir,part:i.part});A.bark(e,'hit')}
 if(e.yielded)return A.yields.shot(e,i);
 if(i.by==='player'||i.by===undefined){ // he knows roughly where that came from
  if(e.sees<=0){const D=d3(e.pos,A.P.pos),err=i.weapon==='rock'?2:2+D*.12;e.mem.pos.copy(A.P.pos);e.mem.pos.x+=(Math.random()-.5)*err*2;e.mem.pos.z+=(Math.random()-.5)*err*2;A.paths.snap(e.mem.pos,e.mem.pos);e.mem.t=A.t;e.mem.known=true}
  if(e.state!=='combat'&&e.state!=='alarm')A.engage(e);A.report(e,true)}}
export function kill(A,e,i={}){if(!e.alive&&!e.yielded)return;const gave=!!e.yielded;if(gave){A.yields.shot(e,{...i,lethal:true});A.yields.gone(e)}const stealth=!gave&&e.state!=='combat'&&e.state!=='alarm'&&e.awareness<1&&(i.by??'player')==='player'&&(!!i.takedown||QUIET.test(i.weapon?.id??i.weapon??'')||!!A.ctx.weapons?.slots?.find(s=>s.id===(i.weapon?.id??i.weapon))?.suppressed); // unaware victim AND a quiet weapon
 e.alive=false;e.health=0;e.awareness=0;e.sees=0;e.token=0;e.state='dead';e.spot=null;e.claim=null;e.chat=null;A.paths.cancel(e);e.path=null;if(!gave)A.alive--;
 A.glint?.off(e);e.actor.highlight?.(false);e.actor.aimAt?.(null);e.actor.die?.({dir:i.dir,part:i.part,drop:i.drop,takedown:i.takedown,hold:i.hold,weapon:i.weapon});
 const s=A.ctx.stats;if(i.by!=='resistance')s.kills=(s.kills||0)+1;if(stealth)s.stealthKills=(s.stealthKills||0)+1;if(i.part==='head')s.headshots=(s.headshots||0)+1;
 A.bodies.push({pos:e.pos.clone(),found:A.level==='combat'&&!stealth,enemy:e,carried:false,where:concealed(A,e.pos),get hidden(){return!!this.where}});
 A.ctx.bus.emit('enemy:killed',{enemy:e,by:'player',...i,stealth,...gave&&{surrendered:true}});if(!stealth){let m=null,md=30;for(const q of A.enemies)if(q.alive&&q.state==='combat'){const d=d3(q.pos,e.pos);if(d<md){md=d;m=q}}if(m)A.bark(m,'mandown')}
 hear(A,e.pos,i.takedown?3:e.type==='heavy'?10:7,'bodyfall',e);A.checkCleared()}
export function takedownTarget(A,pos,yaw){let best=null,bd=2.1;for(const e of A.enemies){if(!e.alive||Math.abs(e.pos.y-pos.y)>1.1)continue;const d=d2(e.pos,pos);if(d>=bd)continue;
  if(d>.6&&Math.abs(wrap(yawTo(pos,e.pos)-yaw))>.85)continue;                 // player must face him
  const open=e.open>A.t;
  // Heavies cannot be grabbed from the front even at point blank.
  if(e.type==='heavy'&&Math.abs(wrap(yawTo(e.pos,pos)-e.yaw))<1.57)continue;
  if(!open&&Math.abs(wrap(yawTo(e.pos,pos)-e.yaw))<1.1&&(e.awareness>=1||d>1.5))continue; // not into his face unless he has not registered you
  if(!open&&e.state==='combat'&&e.sees>0)continue;a.copy(pos);a.y+=1.2;b.copy(e.pos);b.y+=1.2;if(!A.los(a,b))continue;bd=d;best=e}return best}
export function explosion(A,pos,rad=6,dmg=120){for(const e of A.enemies.slice()){if(!e.alive&&!e.yielded)continue;a.copy(e.pos);a.y+=1;const d=a.distanceTo(pos);if(d>rad)continue;b.copy(pos);b.y+=.35;
  const cover=A.los(b,a)?1:.3,k=(1-clamp((d-1)/(rad-1||1),0,1)*.85)*cover;a.sub(pos).normalize();damage(A,e,{amount:dmg*k,part:'body',point:e.pos.clone(),dir:a.clone(),weapon:'explosion',by:A.ownBlast?'enemy':'player'})}}
