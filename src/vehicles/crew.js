// Soldiers in a vehicle: a driver who follows the road and hunts, a gunner who stands in the bed and uses the ordinary fire control of src/ai.
// Mounted men stay in ai.enemies (so shots, tags, markers and counters work) but do not think: e.ride holds {car,seat}. On foot they are ordinary soldiers again.
import * as THREE from 'three';
import {look} from '../ai/perception.js';
import {CAR,CREW,TYRE,THEFT,MOUNT} from './tune.js';import {flats} from './tyres.js';import {B} from '../actors/bones.js';import {I} from '../actors/poses.js';
const cl=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>{while(a>Math.PI)a-=6.28318531;while(a<-Math.PI)a+=6.28318531;return a};
export function createCrew(ctx,S){const{physics}=ctx,V=()=>new THREE.Vector3(),a=V(),b=V(),c=V(),tgt=V(),tq=new THREE.Quaternion(),hq=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),A=()=>ctx.ai.debug,teams=[];
 const au=ctx.ai.update;ctx.ai.update=dt=>{before(dt);au.call(ctx.ai,dt);if(dt>0)seatAll()};
 // the pose is solved around a still point: at 80 km/h the feet would otherwise chase the ground
 function still(e){const r=e.actor.rig;if(!r)return;const f=r.update.bind(r),fake={position:V(),rotation:{y:0}},rel=V(),flat=(x,y)=>y;r.update=(dt,root,g,lite)=>{fake.rotation.y=root.rotation.y;const t=r.target;if(t)r.target=rel.copy(t).sub(root.position);f(dt,fake,flat,true);r.target=t}}
 // both hands on the spade grips: the arm targets of his own rig, taken relative to the car so they do not lag behind it
 function grasp(e,k){const r=e.actor.rig;if(!r?.ik)return;const ik=r.ik,h=V(),f=V();r.ik=(j,mid,l1,l2,x,y,z,...pole)=>{if(e.ride&&k.mount&&(j===B.armL||j===B.armR)){const s=j===B.armR?1:-1,m=k.view.mount,R=k.view.root;
   h.set(s*MOUNT.grip[0],.045,MOUNT.grip[2]+.05).applyEuler(m.rotation).add(m.position).sub(f.copy(e.pos).sub(R.position).applyQuaternion(hq.copy(R.quaternion).invert())).applyQuaternion(R.quaternion).applyAxisAngle(UP,-e.actor.root.rotation.y).divideScalar(r.scale);x=h.x;y=h.y;z=h.z;r.P[I.rcurl]=r.P[I.lcurl]=.9}
   return ik.call(r,j,mid,l1,l2,x,y,z,...pole)}}
 function mount(){teams.length=0;const all=ctx.ai.enemies||[];for(const k of S.cars){k.crew=null;const m=k.m.crew;if(!m)continue;const T={car:k,driver:all.find(e=>e.id===m.driver),gunner:all.find(e=>e.id===m.gunner),mode:'road',seen:-99,last:V(),i:near(k.body.pos),dir:1,stuck:0,back:0,backS:1,re:null,reT:0,side:1,stopT:0,losT:0,see:false,drift:0,laps:0,run:0};if(!T.driver)continue;teams.push(T);k.crew=T;k.running=true;
   for(const seat of['driver','gunner']){const e=T[seat];if(!e)continue;e.ride={car:k,seat};e.pt=1e9;e.route=[];e.path=null;still(e);if(k.mount&&seat==='gunner'){e.actor.setWeaponVisible(false);grasp(e,k)}if(seat==='driver'){e.actor.setWeaponVisible(false);e.actor.rig&&(e.actor.rig.seat=.34);e.actor.play('sit')}else e.actor.play('aim')}}seatAll()}
 const road=()=>ctx.world.road?.pts||[];function near(p){let i=0,m=1e9;road().forEach((q,k)=>{const d=(q.x-p.x)**2+(q.z-p.z)**2+(q.y-p.y)**2;if(d<m){m=d;i=k}});return i}
 function seatAll(){for(const T of teams)for(const s of['driver','gunner']){const e=T[s];if(!e?.ride||!e.alive)continue;const k=T.car,R=k.view.root,o=CAR.seats[s];a.set(...o).applyQuaternion(R.quaternion).add(R.position);e.pos.copy(a);e.gy=a.y;e.path=null;e.arrived=true;e.waiting=false;e.pt=1e9;e.speed=0;e.crouch=false;b.set(0,0,1).applyQuaternion(R.quaternion);const y=Math.atan2(b.x,b.z);if(s==='driver'||e.state!=='combat')e.yaw=wrap(e.yaw+wrap(y-e.yaw)*.5);if(s==='driver')e.yaw=y;else if(k.mount){const w=cl(wrap(e.yaw-y),-MOUNT.yaw,MOUNT.yaw),m=k.view.mount;m.rotation.y+=wrap(w-m.rotation.y)*.35;if(e.state!=='combat')m.rotation.x*=.95;a.set(Math.sin(w)*MOUNT.back,o[1],MOUNT.pivot[2]+Math.cos(w)*MOUNT.back).applyQuaternion(R.quaternion).add(R.position);e.pos.copy(a);e.gy=a.y}e.actor.root.rotation.y=e.yaw;a.set(...o).applyQuaternion(R.quaternion).add(R.position);e.eye.set(a.x,a.y+(s==='driver'?1.05:1.62),a.z)}}
 // sight and squad knowledge for mounted men, instead of ai/perception
 function before(dt){if(!(dt>0))return;const ai=A(),P=ctx.player;for(const T of teams){const g=T.gunner?.ride&&T.gunner.alive?T.gunner:null,d=T.driver.ride&&T.driver.alive?T.driver:null,w=g||d;if(!w)continue;
   T.losT-=dt;if(T.losT<=0){T.losT=.15;const D=w.eye.distanceTo(P.pos);T.see=!S.crew.blind&&P.alive&&ctx.state==='playing'&&D<CREW.spot*(T.mode==='road'?1:1.4)&&physics.lineOfSight(w.eye,P.eye());
    // first sight takes the front half circle and an open player; a drawn fight takes only a line of sight
    if(ctx.world.road?.city&&!S.mine&&!S.crew.blind){
     // Use the same exposure time, elevation and darkness rules as a guard on foot.
     look(ai,w,.15);T.see=w.sees>0
    }else if(T.see&&T.mode==='road'&&w.state!=='combat'&&!S.mine){a.copy(P.pos).sub(w.pos);if(a.dot(T.car.body.B)>6||P.hidden||(P.visibility??1)*CREW.spot<D)T.see=false}}
   if(T.see){T.seen=ctx.time;T.last.copy(P.pos)}
   if(T.see||w.state==='combat')for(const e of[g,d]){if(!e)continue;if(T.see){e.mem.pos.copy(P.pos);e.mem.vel.copy(P.vel);e.mem.t=ai.t;e.mem.known=true;e.lastSeen=ai.t;if(e.state!=='combat'&&e.state!=='alarm')ai.engage(e);ai.report(e)}else if(ctx.time-T.seen<CREW.forget&&e.state!=='combat')ai.engage(e,{quiet:true})}
   if(g){g.sees=T.see?1:0;g.canShoot=true;g.crouch=false}if(d){d.sees=0;d.canShoot=false}}}
 // ---- driving
 const speedFor=(i,dir,v)=>{const R=road(),n=R.length;let lim=99,s=0;for(let k=1;k<14;k++){const p=R[(i+dir*k*2+n*8)%n],q=R[(i+dir*(k*2+3)+n*8)%n],o=R[(i+dir*(k*2-3)+n*8)%n];s=k*2*ctx.world.road.step;const t=Math.abs(wrap(Math.atan2(q.x-p.x,q.z-p.z)-Math.atan2(p.x-o.x,p.z-o.z))),kap=t/(3*ctx.world.road.step),vc=Math.min((p.v||99),Math.sqrt(CREW.lat/Math.max(kap,1e-3)));lim=Math.min(lim,Math.sqrt(vc*vc+2*6*s))}return Math.min(lim,v)};
 // a marked narrow place (road point with its own speed limit) just ahead: keep to the middle of the road, no short cuts
 const tight=T=>{const R=road(),n=R.length;for(let k=-1;k<17;k+=2)if(R[(T.i+T.dir*k+n*2)%n]?.v)return true;return false};
 // where he is along the road, also while he cuts across
 const track=(T,B)=>{const R=road(),n=R.length,d=i=>(R[i].x-B.pos.x)**2+(R[i].z-B.pos.z)**2;if(!n)return;let m=d(T.i),i=T.i;for(let k=-10;k<=10;k++){const j=(T.i+k+n)%n,q=d(j);if(q<m){m=q;i=j}}T.i=m>900?near(B.pos):i};
 function follow(T,v,dt){const B=T.car.body,R=road(),n=R.length;if(!n)return;for(let k=0;k<8;k++){const j=(T.i+T.dir+n)%n;if((R[j].x-B.pos.x)**2+(R[j].z-B.pos.z)**2<(R[T.i].x-B.pos.x)**2+(R[T.i].z-B.pos.z)**2){T.i=j;T.run++;if(T.run>=n){T.run=0;T.laps++}}else break}
  if((R[T.i].x-B.pos.x)**2+(R[T.i].z-B.pos.z)**2>400)T.i=near(B.pos);const L=Math.max(2,Math.round((tight(T)?4+B.speed*.3:CREW.look[0]+B.speed*CREW.look[1])/ctx.world.road.step));tgt.copy(R[(T.i+T.dir*L+n*8)%n]);
  // off the road with a wall between: go back to the last road point in plain view, and commit to it
  const clear=q=>{a.copy(B.pos).addScaledVector(B.U,.3);b.copy(q);b.y+=.75;return physics.lineOfSight(a,b)};if(T.re&&((T.reT-=dt)<0||Math.hypot(T.re.x-B.pos.x,T.re.z-B.pos.z)<4))T.re=null;
  if(!T.re&&Math.hypot(R[T.i].x-B.pos.x,R[T.i].z-B.pos.z)>4.5&&!clear(tgt))for(let k=0;k<30;k+=2){const q=R[(T.i-T.dir*k+n*8)%n];if(Math.hypot(q.x-B.pos.x,q.z-B.pos.z)>6&&clear(q)){T.re=q;T.reT=7;break}}if(T.re)return steer(T,T.re,7,dt);steer(T,tgt,speedFor(T.i,T.dir,v),dt,true)}
 const feel=[[0,0],[-.32,.55],[.32,.55]];
 function steer(T,to,v,dt,lane=false){const B=T.car.body,I=B.in;if(T.back>0){T.back-=dt;I.throttle=-1;I.steer=T.backS;I.hand=false;return}
  const holes=flats(T.car);if(holes)v*=TYRE.crew**holes;const y=B.yaw,ang=wrap(Math.atan2(-(to.x-B.pos.x),-(to.z-B.pos.z))-y);let st=cl(ang*2.3-B.w.y*.18,-1,1);
  // three feelers at bumper height: away from what is near, slower the nearer it is
  const reach=lane?6+B.speed*.35:7+B.speed*.75;let av=0,front=reach;for(const[f,w]of feel){b.copy(B.B).negate().applyAxisAngle(B.U,-f);a.copy(B.pos).addScaledVector(B.U,.25).addScaledVector(b,1.6);const h=physics.raycast(a,b,reach*(w?.75:1));if(!h||h.normal.y>.6)continue;const q=1-h.distance/reach;if(!w){front=h.distance;if(!lane)av+=(h.normal.dot(B.R)>0?-1:1)*q*.9}else av+=Math.sign(f)*q*w*(lane?.6:1.6)}
  st=cl(st+av,-1,1);if(front<reach&&(!lane||front<4))v=Math.min(v,Math.max(4.5,Math.sqrt(2*7*Math.max(0,front-2))));if(Math.abs(ang)>1.2)v=Math.min(v,7);
  const e=v-B.fwd;I.steer=st;I.throttle=v<.3?(B.fwd>.7?-1:0):cl(e*.55,-1,1);if(I.throttle<0&&e>-1.2)I.throttle=0;I.hand=v<.3&&B.fwd<1.5||(Math.abs(ang)>1&&B.speed>9);
  // stuck: back out with the wheel the other way
  T.stuck=v>2&&B.speed<.8?T.stuck+dt:Math.max(0,T.stuck-dt*2);if(T.stuck>CREW.stuck){T.stuck=0;T.back=1.7;T.backS=-Math.sign(ang||1)*Math.min(1,Math.abs(ang)*3+.2)}}
 function hunt(T,dt){const B=T.car.body;track(T,B);const P=ctx.player,me=S.mine,p=T.last,D=Math.hypot(p.x-B.pos.x,p.z-B.pos.z);
  // straight at him when the way is open, else along the road, whichever way round is shorter
  a.copy(B.pos).addScaledVector(B.U,.35);b.copy(p);b.y+=me?.55:.9;const R=road(),n=R.length,narrow=tight(T)&&(R[T.i].x-B.pos.x)**2+(R[T.i].z-B.pos.z)**2<324,open=!narrow&&D<CREW.near*(me?1.6:1.2)&&physics.lineOfSight(a,b);
  if(!me){if(D<CREW.stop&&T.see||D<9){T.stopT+=dt;return steer(T,p,0,dt)}T.stopT=0;if(open)return steer(T,p,Math.min(13,4+D*.35),dt)}
  else{const M=me.body,ms=M.speed;T.stopT=ms<1.5&&D<13?T.stopT+dt:0;
   if(open){// pull alongside: a point beside him, ahead by the time it takes; the side is kept until he is well past it
    const lx=a.copy(B.pos).sub(M.pos).dot(M.R);if(Math.abs(lx)>2.5)T.side=Math.sign(lx);const fast=ms>4;c.copy(p);if(fast){c.addScaledVector(M.R,T.side*CREW.side).addScaledVector(M.vel,.55);if(physics.raycast(a.copy(M.pos).addScaledVector(M.U,.3),b.copy(M.R).multiplyScalar(T.side),CREW.side+1.2))c.copy(M.pos).addScaledVector(M.B,CREW.gap)}
    const gapF=a.copy(p).sub(B.pos).dot(b.copy(B.B).negate()),v=fast?ms+cl(gapF*.55,-5,9):D<CREW.gap+3?0:Math.min(14,(D-CREW.gap)*.7+3);return steer(T,c,Math.min(CREW.chase,Math.max(0,v)),dt)}}
  const j=near(p),f=(j-T.i+n)%n,want=f<=n/2?1:-1;if(want!==T.dir){// turn round only if the short way is clearly shorter
   if(Math.min(f,n-f)<n*.42){b.copy(R[(T.i+want*4+n)%n]).sub(B.pos);if(b.dot(B.B)<0||B.speed<6)T.dir=want;else return steer(T,R[(T.i+want*4+n)%n],6,dt)}}
  if(Math.min(f,n-f)<3)return steer(T,p,8,dt);follow(T,CREW.chase,dt)}
 // Slow the escort before it catches its leader on bends. An obstructed crew
 // gets out rather than repeatedly driving into a parked car or a friendly post.
 function convoy(T,dt){
  const B=T.car.body;
  let v=T===teams[0]?9:10.5;
  const slow=(p,margin,speed)=>{
   a.subVectors(p,B.pos);
   const gap=-a.dot(B.B);
   if(gap<0||gap>21||Math.abs(a.y)>2||Math.abs(a.dot(B.R))>1.9)return;
   v=Math.min(v,Math.max(0,speed+.65*(gap-margin)))
  };
  for(const k of S.cars)if(k!==T.car){
   const ahead=k.running&&k.body.B.dot(B.B)>.7;
   slow(k.body.pos,ahead?15:6,ahead?k.body.speed:0)
  }
  for(const e of ctx.ai.enemies)if(e.alive&&!e.ride)slow(e.pos,4,0);
  T.blocked=B.speed<.7?(T.blocked||0)+dt:0;
  if(T.blocked>7){all(T);return}
  follow(T,v,dt)
 }
 function drive(dt){for(const T of teams){const k=T.car,B=k.body,d=T.driver,g=T.gunner;if(!d.ride&&!g?.ride)continue;const alive=d.alive&&d.ride;
   if(k.wreck)continue;if(!alive){// nobody at the wheel: the last turn of the wheel, foot off, until something stops it
    k.running=B.speed>1;B.in.throttle=0;B.in.steer=T.drift;B.in.hand=false;if(g?.alive&&g.ride&&(B.speed<2.2||k.burning))out(T,g);continue}
   const age=ctx.time-T.seen,hot=age<CREW.forget;T.mode=hot?'hunt':'road';if(hot)hunt(T,dt);else if(ctx.world.road?.city){T.dir=1;convoy(T,dt)}else{if(T.dir<0){b.copy(road()[(T.i+4)%road().length]).sub(B.pos);if(b.dot(B.B)<0)T.dir=1}follow(T,CREW.cruise,dt)}
   if(k.burning){B.in.throttle=0;B.in.hand=true;if(B.speed<5)all(T)}
   else if(B.U.y<.3&&B.speed<2)all(T);
   else if(k.engine===0&&B.speed<1.5)all(T); // broken down: carry on on foot
   else if(hot&&!S.mine&&T.stopT>.5&&B.speed<1.5&&ctx.time-T.seen<4)all(T);           // he is on foot and close: get out and fight
   else if(hot&&S.mine&&T.stopT>5&&B.speed<1.5)all(T)}}
 const all=T=>{for(const s of['gunner','driver'])if(T[s]?.ride&&T[s].alive)out(T,T[s])};
 // back to an ordinary soldier, standing beside the vehicle on the nav grid
 function out(T,e){const k=T.car,B=k.body,ai=A(),s=e.ride.seat==='driver'?-1:1;let p=null;for(const r of[1.7,2.4,3.4,5]){for(const q of[s,-s]){a.copy(B.pos).addScaledVector(B.R,q*r).addScaledVector(B.B,s>0?.9:0);const n=ai.paths.snap(a,V(),3);if(n&&!S.inside(n,k,.3)&&Math.abs(n.y-B.pos.y)<2.5){p=n;break}}if(p)break}if(!p)p=ai.paths.snap(B.pos,V(),8);if(!p)return false;
  free(e);e.pos.copy(p);e.gy=p.y;e.eye.set(p.x,p.y+1.64,p.z);e.pt=.1;e.stagger=.45;e.home=p.clone();e.route=[];e.actor.setWeaponVisible(true);e.actor.play('stand');e.role=null;e.spot=null;e.phase='';if(e.state==='combat'){e.actor.play('aim');e.canShoot=true}else{e.state='post';e.st=0}k.running=!!(T.driver.ride&&T.driver.alive);if(!k.running)B.in.throttle=B.in.steer=0,B.in.hand=true;ctx.bus.emit('vehicle:dismount',{id:k.id,enemy:e});return true}
 // the player opens the door: the driver lands beside the car and needs a moment, the gunner jumps down after him
 function pulled(k){const T=k.crew,d=T?.driver;if(!d?.alive||!d.ride||!out(T,d))return false;ctx.ai.debug.engage?.(d,{quiet:true});d.stagger=THEFT.stagger;d.actor.play('hit',{dir:k.body.R.clone().negate(),part:'body'});const g=T.gunner;if(g?.alive&&g.ride){out(T,g);ctx.ai.debug.engage?.(g)}k.body.in.hand=true;ctx.bus.emit('vehicle:seized',{id:k.id,pos:k.body.pos.clone()});return true}
 // a mounted soldier's shot leaves the gun, towards the same point he had chosen: nothing changes for the man it is meant for
 function aim(x){const e=x[2]?.enemy,k=e?.ride?.seat==='gunner'&&e.ride.car;if(!k?.mount||!x[0]||!x[1])return;const m=k.view.mount,eye=ctx.player.eye(),s=Math.max(4,x[0].distanceTo(eye)),to=a.copy(x[1]).normalize().multiplyScalar(s).add(x[0]).clone();
  const l=b.copy(to).sub(m.getWorldPosition(c)).applyQuaternion(tq.copy(k.view.root.quaternion).invert());m.rotation.x=cl(Math.atan2(l.y,Math.hypot(l.x,l.z)),...MOUNT.pitch);m.rotation.y=cl(Math.atan2(-l.x,-l.z),-MOUNT.yaw,MOUNT.yaw);m.updateWorldMatrix(true,true);
  const o=m.localToWorld(V().set(...MOUNT.muzzle));k.view.recoil=.03;x[0]=o;x[1]=to.sub(o).normalize();x[2]={...x[2],type:'lmg'}}
 function free(e){e.ride=null;const r=e.actor.rig;if(r)for(const f of ['update','ik'])if(Object.hasOwn(r,f))delete r[f]}
 return S.crew={teams,mount,drive,out,pulled,aim,near,follow,seatAll,blind:false,reset(){teams.length=0;for(const k of S.cars)k.crew=null},
  killed(e){if(!e?.ride)return;const T=e.ride.car.crew,B=e.ride.car.body;if(e.ride.seat==='driver')T.drift=(Math.random()<.5?-1:1)*(.25+Math.random()*.6);const seat=e.ride.seat;free(e);S.fling(e,a.copy(B.vel).addScaledVector(B.R,seat==='driver'?-1.6:1.2).setY(B.vel.y+1.8))},
  blown(k){const T=k.crew;if(!T)return;for(const s of['driver','gunner']){const e=T[s];if(e?.ride&&e.alive)ctx.ai.kill(e,{part:'body',dir:V().set(0,1,0),weapon:'explosion',by:k.by})}}}}
