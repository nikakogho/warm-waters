import {stairTurns} from './stair-turns.js';
import {Vector3} from 'three';
import {TYPES,clamp,wrap,yawTo,d2} from './types.js';
// Path following, avoidance, turning, grounding. Enemies are kinematic and stay on nav cells.
const down=new Vector3(0,-1,0),o=new Vector3(),q=new Vector3();
export function go(A,e,to,speed,{avoid=null,direct=false}={}){e.speedWant=speed;e.arrived=false;e.goal.copy(to);e.stuck=0;e.stuckT=0;e.repath=0;
 if(direct){A.paths.cancel(e);e.path=[to.clone()];e.pi=0;e.waiting=false;return}
 e.waiting=true;e.avoid=avoid;A.paths.request(e,e.pos,to,p=>{e.waiting=false;if(!p){e.path=null;e.arrived=true;e.noPath=true;return}e.noPath=false;e.path=stairTurns(A.ctx?.world?.uptown?.walkups,e.pos,p);e.pi=0},avoid)}
export function halt(A,e){A.paths.cancel(e);e.waiting=false;e.path=null;e.arrived=true;e.speedWant=0}
export function move(A,e,dt){const p=e.pos;let vx=0,vz=0,want=0;
 if(e.path&&e.stagger<=0){let w=e.path[e.pi],dx=w.x-p.x,dz=w.z-p.z,d=Math.hypot(dx,dz);
  const last=e.pi===e.path.length-1;
  if(d<(last?.18:.45)){if(last){e.path=null;e.arrived=true}else{w=e.path[++e.pi];dx=w.x-p.x;dz=w.z-p.z;d=Math.hypot(dx,dz)}}
  if(e.path){want=last?Math.min(e.speedWant,.5+d*3):e.speedWant;vx=dx/(d||1);vz=dz/(d||1)}}
 e.speed+=clamp(want-e.speed,-dt*9,dt*(e.speedWant>3?7:3.5));if(e.speed<.02)e.speed=0;
 // separation from the others: a push when overlapping, a sidestep to the right when about to walk into someone
 let sx=0,sz=0;for(const q of A.enemies){if(q===e||!q.alive)continue;const dx=p.x-q.pos.x,dz=p.z-q.pos.z;if(Math.abs(dx)>1.7||Math.abs(dz)>1.7||Math.abs(p.y-q.pos.y)>1.5)continue;const d=Math.hypot(dx,dz)||.01;
  if(d<.8){const k=(.8-d)*3;sx+=(dx/d||(e.n&1?.5:-.5))*k;sz+=dz/d*k}
  if(want&&d<1.7&&-(dx*vx+dz*vz)/d>.6){sx-=vz*.9;sz+=vx*.9}}
 const nx=p.x+(vx*e.speed+sx)*dt,nz=p.z+(vz*e.speed+sz)*dt,moved=Math.abs(nx-p.x)+Math.abs(nz-p.z)>1e-5;
 // Distant street actors already run at 8 Hz. A fixed frame stride can
 // miss every floor or collision sample on a long sloping approach.
 const sample=e.farWatch?(e.walkSample=(e.walkSample??e.n)+1):A.frame+e.n;
 if(moved){
  if(A.ctx.nav?.gateStop?.(p,nx,nz)){
   halt(A,e);e.noPath=true;e.speed=0;e.actor.setMove?.(0,0,e.crouch);return
  }
  if((sx||sz)&&!A.paths.ok(nx,p.y,nz)){p.x+=vx*e.speed*dt;p.z+=vz*e.speed*dt}else{p.x=nx;p.z=nz}
  if(e.farWatch||sample%2===0||e.speed>2){// the nav line says roughly where the floor is; props hit at chest height or a gap below never win over it
   let ey=p.y;if(e.path){const w=e.path[e.pi];if(e.segW!==w){e.segW=w;e.segY=p.y;e.segL=Math.max(.3,Math.hypot(w.x-p.x,w.z-p.z))}ey=w.y+(e.segY-w.y)*clamp(Math.hypot(w.x-p.x,w.z-p.z)/e.segL,0,1)}
   const h=A.ctx.physics.raycast(o.set(p.x,ey+1.1,p.z),down,2.2);e.gy=h&&Math.abs(h.point.y-ey)<.8?h.point.y:e.path?ey:e.gy}}
 // nav cells know nothing about the edge of a crate: ease bodies out of props and walls (capsule lifted clear of the floor)
 if(sample%3===0&&(moved||e.squeezed)){q.set(p.x,p.y+.42,p.z);A.ctx.physics.depenetrate(q,.27,1.25);let dx=q.x-p.x,dz=q.z-p.z;if(want){const back=dx*vx+dz*vz;if(back<0){dx-=vx*back;dz-=vz*back}}const l=Math.hypot(dx,dz);e.squeezed=l>.01;if(l>.002){const k=Math.min(1,.14/l);dx*=k;dz*=k;if(A.paths.ok(p.x+dx,p.y,p.z+dz)){p.x+=dx;p.z+=dz}}}
 p.y+=clamp((e.gy-p.y)*Math.min(1,dt*14),-dt*7,dt*5);
 // stuck: no progress toward the waypoint for a while -> new path, then a nudge to the nearest cell
 if(e.path&&want>.3&&e.stagger<=0){e.stuckT+=dt;if(e.stuckT>.9){const w=e.path[e.pi],d=d2(p,w)+(e.path.length-e.pi)*50;if(e.lastD-d<.2&&e.lastPath===e.path){e.stuck++;A.stats.stuck++;if(e.stuck>2){const s=A.paths.snap(p);if(s){p.x=s.x;p.z=s.z;e.gy=s.y}e.stuck=0}go2(A,e)}e.lastD=d;e.lastPath=e.path;e.stuckT=0}}
 // facing
 const run=TYPES[e.type].run;let f=e.faceYaw;if(f===null)f=want>.1&&e.path?yawTo(p,e.path[e.pi]):e.yaw;
 const df=wrap(f-e.yaw),mx=e.state==='combat'?6.5:e.state==='patrol'||e.state==='post'||e.state==='return'?(want>.1?3:1.7):4;e.yaw=wrap(e.yaw+clamp(df*(mx>4?9:4),-mx,mx)*dt);
 e.actor.root.rotation.y=e.yaw;
 const S=Math.sin(e.yaw),C=Math.cos(e.yaw),fw=-(vx*S+vz*C)*e.speed,st=(vx*C-vz*S)*e.speed;e.actor.setMove?.(clamp(fw,-run,run),st,e.crouch);
 e.eye.set(p.x-S*.12,p.y+(e.crouch?1.12:1.64),p.z-C*.12)}
function go2(A,e){const s=e.stuck;go(A,e,e.goal,e.speedWant,{avoid:e.avoid});e.stuck=s}
