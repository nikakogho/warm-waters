import {dropToken} from './fire.js';
import {halt,go} from './move.js';

// The weapons update emits shot before resolving hitscan. Consume its result
// once, at the start of the AI update, never by extending a ray past a wall.
export function queueBurst(A,s){
 if(A.level!=='combat'||s.by!=='player'||!s.dir||!A.ctx.weapons?.def?.(s.weapon)?.auto)return;
 A.incoming=s;
 A.previousRay=A.ctx.weapons.lastShot
}

export function reactToBurst(A){
 const shot=A.incoming,ray=A.ctx.weapons.lastShot,old=A.previousRay;
 A.incoming=A.previousRay=null;
 if(!ray||ray===old||!ray.dir?.equals(shot.dir)||!(ray.distance>6))return;
 const {pos:p,dir:d}=shot;
 let soldier=null,best=1.1**2;
 for(const e of A.enemies){
  if(!e.alive||e.aid||e===ray.enemy||e.state!=='combat'||e.type!=='rifleman'||e.role!=='hold'||
     !e.canShoot||e.crouch||e.held||e.egress||e.script||e.disarmed||e.phase==='move'||
     e.busyT>0||e.stagger>0||e.reload>0||e.duckReady>A.t)continue;
  const x=e.pos.x-p.x,y=e.pos.y+1.4-p.y,z=e.pos.z-p.z;
  const along=x*d.x+y*d.y+z*d.z;
  if(along<6||along>55||along>ray.distance)continue;
  const gap=x*x+y*y+z*z-along*along;
  if(gap<best){best=gap;soldier=e}
 }
 // One reaction per round at most. Check the side of the wall too: a shot
 // skimming a corridor shouldn't move someone in the room next door.
 const e=soldier;
 if(!e||A.apart(p,e.pos)||!A.los(p,e.eye))return;
 const gap=A.t-(e.missAt??-Infinity);e.missAt=A.t;
 if(gap>.33)return;
 e.missAt=-Infinity;e.duckReady=A.t+6;e.duckUntil=A.t+.52;
 e.phase='duck';e.crouch=true;e.burst=0;e.canShoot=false;
 dropToken(e,.65);
 // A peeking rifleman already knows his way back behind the corner.
 if(e.spot&&!e.spot.low)go(A,e,e.spot.hide,2.6,{direct:true});
 else halt(A,e)
}
