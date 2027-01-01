import {Vector3} from 'three';
import {TYPES,clamp,wrap,yawTo,d2,d3,rnd} from './types.js';
import {go,halt} from './move.js';
import {keepsRear} from './combat.js';
// Everything that is not a firefight: posts, patrols, small talk, "what was that?", organised searches, running for the alarm.
const v=new Vector3(),w=new Vector3();
// a direction worth looking at (not a wall two metres away)
function openYaw(A,e,base,spread){let best=base,bd=-1;for(let i=0;i<4;i++){const y=wrap(base+rnd(-spread,spread));v.set(-Math.sin(y),0,-Math.cos(y));const h=A.ctx.physics.raycast(e.eye,v,14),d=h?h.distance:14;if(d>7)return y;if(d>bd){bd=d;best=y}}return best}
const glance=(A,e,dt,base,spread,lo,hi)=>{e.lookT-=dt;if(e.lookT<=0){e.lookT=rnd(lo,hi);e.faceYaw=openYaw(A,e,base,spread)}};
export function home(A,e){e.crouch=false;e.actor.aimAt?.(null);e.actor.play?.('lower');A.enter(e,e.route.length>1?'patrol':'post');e.wait=0;halt(A,e);e.faceYaw=e.route.length>1?null:e.postYaw;e.lookT=rnd(1,3)}
// Static sentries occasionally key their radio or shift their kit. Use
// audio only so a guard cannot investigate his own foley or auto-tag himself.
export function sentryCue(A,e){
 if(!A.ctx.city||!A.ctx.audio?.playAt||e.state!=='post'||e.held||e.yielded||e.asleep||
    e.chat||e.awareness>.08||!e.alive||A.level!=='calm')return;
 const t=A.t;
 if(t<(A.nextSentrySound??0)||t<(e.nextSentrySound??0))return;
 const p=A.P.pos;
 if(Math.abs(e.pos.y-p.y)>3.4||e.pos.distanceToSquared(p)>13**2)return;
 if(e.nextSentrySound==null){e.nextSentrySound=t+2+(e.id?.length??0)%4;return}
 e.nextSentrySound=t+17+Math.floor(t%8);
 A.nextSentrySound=t+8;
 A.ctx.audio.playAt((Math.floor(t)&1)?'radio_off':'vox_mumble',e.eye,{volume:.54})
}
export function thinkCalm(A,e,dt){
 // anything noticed at all: stop and stare; more than a hunch: go and look
 if(e.awareness>.35){halt(A,e);e.chat=null;A.enter(e,'suspicious');e.wait=rnd(1.4,2.2);if(e.rate>0)e.stim.copy(e.mem.pos);e.faceYaw=yawTo(e.pos,e.stim);A.bark(e,e.rate>0?'suspicious':'heard');e.actor.play?.('point');return}
 e.wait-=dt;
 if(e.chat){const q=e.chat;if(!q.alive||q.state!==e.state||e.chatT<=0||d2(q.pos,e.pos)>5){if(e.chat&&e.chatT>0&&!q.alive){}e.chat=null;e.chatCd=rnd(40,80);e.wait=0;e.lookT=0;e.actor.play?.('idle')}
  else{e.chatT-=dt;e.talkT-=dt;e.lookT-=dt;if(e.lookT<=0){e.lookT=rnd(5,10);e.glanceT=Math.random()<.45?rnd(1.5,3):0;if(e.glanceT)e.faceYaw=openYaw(A,e,e.yaw,1.6)}
   if(e.glanceT>0)e.glanceT-=dt;else e.faceYaw=yawTo(e.pos,q.pos);
   if(e.talkT<=0){e.talkT=rnd(5,8);if(e.speaks){e.actor.play?.('talk');A.bark(e,'chat')}e.speaks=!e.speaks}return}}
 e.chatCd-=dt;
 if(e.type==='rifleman'&&(e.saluteCd=(e.saluteCd??0)-dt)<=0)for(const q of A.enemies)if(q.alive&&q.type==='officer'&&q.speed>.3&&d3(q.pos,e.pos)<4.5&&A.los(e.eye,q.eye)){e.saluteCd=60;e.faceYaw=yawTo(e.pos,q.pos);e.lookT=2.5;e.actor.play?.('salute');break}
 if(e.chatCd<=0&&e.pathless!==1)for(const q of A.enemies)if(q!==e&&q.alive&&!q.chat&&q.chatCd<=0&&(q.state==='post'||q.state==='patrol')&&d3(q.pos,e.pos)<3.4&&A.los(e.eye,q.eye)){
  const T=e.route.length>1||q.route.length>1?rnd(7,13):rnd(40,90);for(const[a,b]of[[e,q],[q,e]]){a.chat=b;a.chatT=T;a.talkT=a===e?0:3;a.speaks=a===e;a.lookT=rnd(4,8);a.glanceT=0;halt(A,a)}return}
 if(e.state==='return'){if(e.arrived&&!e.waiting)home(A,e);else e.faceYaw=null;return}
 if(e.turnT>0){e.turnT-=dt;halt(A,e);e.faceYaw=e.turnYaw;e.lookT=0;return} // told to look, or not to look (story: the cage)
 if(e.duty&&e.duty(A,e,dt)!==false)return; // a fixed job (ai/watch.js): timed rounds, a man at a screen, a sleeper
 if(e.state==='patrol'){if(e.path||e.waiting){e.faceYaw=null;return}
  if(e.moving){e.moving=false;e.wait=rnd(2,6);e.lookT=.3;e.baseYaw=e.yaw}               // reached a waypoint: pause, look about
  if(e.wait>0){glance(A,e,dt,e.baseYaw,1.3,1.2,2.6);return}
  e.ri=(e.ri+1)%e.route.length;e.moving=true;go(A,e,e.route[e.ri],TYPES[e.type].walk*e.gait);return}
 sentryCue(A,e);
 // post: sweep the sector, now and then a few steps to stretch the legs
 if(e.path||e.waiting){e.faceYaw=null;return}
 if(e.wait<=0){e.wait=rnd(14,30);if(e.type!=='sniper'&&Math.random()<.6){A.paths.near(e.away?e.home:e.home,e.away?.1:2.6,v);e.away=!e.away;go(A,e,v,TYPES[e.type].walk*.9);return}if(Math.random()<.3)e.actor.play?.('idle')}
 glance(A,e,dt,e.postYaw,e.type==='sniper'?.6:1,2.2,5.5)}
export function thinkSuspicious(A,e,dt){e.wait-=dt;if(e.rate>0)e.stim.copy(e.mem.pos);e.faceYaw=yawTo(e.pos,e.stim);if(e.wait>0)return;
 if((e.awareness>=.6||e.curious)&&e.type!=='sniper'){e.curious=false;A.enter(e,'investigate');e.actor.play?.('aim');A.bark(e,'investigate');go(A,e,e.stim,1.9);e.phase='walk';e.goalAt=A.t;return}
 if(e.awareness<.3||(e.st>7&&e.rate<=0)){e.awareness=Math.min(e.awareness,.3);A.bark(e,'nothing');goHome(A,e)}}
export function goHome(A,e){e.curious=false;e.body=null;e.crouch=false;e.actor.aimAt?.(null);e.actor.play?.('lower');e.awareness=Math.min(e.awareness,.3);A.enter(e,'return');e.chat=null;const to=e.route.length>1?e.route[e.ri]:e.home;go(A,e,to,TYPES[e.type].walk*1.1);e.faceYaw=null}
// A room nobody likes (world.shun={box,door,back,look}): he stops in its doorway, points his lamp at the far wall once, and then keeps watch outside for a while.
const shunned=(A,p)=>{const s=A.ctx.world.shun;return s&&s.box.containsPoint(p)?s:null};
function doorstep(A,e,dt,p){if(!A.ctx.world.shun)return false;if(e.shunT!==undefined&&A.t-e.shunT>1)e.shun=0;if(!e.shun){const s=p&&shunned(A,p);if(!s||shunned(A,e.pos))return false;e.shun=1;e.claim=null;go(A,e,s.door,1.9)}
 const s=A.ctx.world.shun;e.shunT=A.t;if(e.shun===1){e.faceYaw=null;if(e.arrived&&!e.waiting){halt(A,e);e.shun=2;e.wait=3.5}return true}e.wait-=dt;
 if(e.shun===2){e.faceYaw=yawTo(e.pos,s.look);if(e.wait<=0){e.shun=3;e.wait=20;e.faceYaw=null;go(A,e,s.back,1.4)}return true}
 if(e.path||e.waiting)return true;if(e.wait>0){glance(A,e,dt,yawTo(s.back,s.door),1.5,1.4,3);return true}e.shun=0;e.stim.copy(e.pos);e.mem.pos.copy(e.pos);e.wary=true;if(e.state==='investigate'){A.bark(e,'nothing');goHome(A,e)}else{e.phase='look';e.wait=.5}return true}
export function thinkInvestigate(A,e,dt){if(doorstep(A,e,dt,e.rate>0?e.mem.pos:e.stim))return;
 if(e.rate>0){e.stim.copy(e.mem.pos);e.faceYaw=yawTo(e.pos,e.stim);if(e.awareness<.9&&d2(e.pos,e.goal)>1&&A.t-e.goalAt>1.5&&d2(e.goal,e.stim)>3){go(A,e,e.stim,1.9);e.goalAt=A.t}}
 else if(e.phase==='walk'){e.faceYaw=null;if(d2(e.goal,e.stim)>3.5&&A.t-e.goalAt>1.2){go(A,e,e.stim,1.9);e.goalAt=A.t}}
 if(e.phase==='walk'&&e.arrived&&!e.waiting){e.phase='look';e.wait=e.lookFor||rnd(4,6.5);e.lookFor=0;e.lookT=.2;e.baseYaw=e.yaw}
 if(e.phase==='look'){if(d2(e.goal,e.stim)>3.5){e.phase='walk';go(A,e,e.stim,1.9);e.goalAt=A.t;return}e.wait-=dt;if(e.rate<=0)glance(A,e,dt,e.baseYaw,2.2,.9,1.7);if(e.wait<=0&&e.awareness<.85){A.bark(e,'nothing');e.wary=true;goHome(A,e)}}
 if(e.st>45)goHome(A,e)}
// Search: one shared area, every man claims the point farthest from the others' claims, the circle widens with time.
// post {at,keep}: a team called to a walled site from outside. It searches round the entrance and leaves the yard, keep(x,z), to the garrison.
export function startSearch(A,center,who,vel=null,post=null){const S=A.search,joins=!!post&&S.on&&A.enemies.some(e=>e.alive&&e.state==='search'&&!who.includes(e));if(!post)who=who.filter(e=>!(e.alive&&e.cordon&&e.state==='search')); // called from outside: they keep to the entrance when the garrison starts anew
 for(const e of who)e.cordon=post;
 if(!joins){S.on=true;S.t0=A.t;S.center.copy(center);if(vel&&vel.lengthSq()>1){v.copy(center).addScaledVector(vel,1.6);if(A.paths.snap(v,w,3))S.center.copy(w)}S.done.length=0}
 for(const e of who){if(!e.alive||e.state==='alarm')continue;e.curious=false;halt(A,e);e.crouch=false;e.claim=null;e.watch=e.type==='sniper'||!post&&(e.state==='combat'&&keepsRear(A,e,center)||e.role==='guard'&&d2(e.pos,center)>45);A.enter(e,'search');e.awareness=Math.max(Math.min(e.awareness,.7),.55);e.wait=rnd(.2,1.5);e.phase='look';e.baseYaw=yawTo(e.pos,center);e.lookT=0;e.wary=true;e.actor.aimAt?.(null);e.actor.play?.('aim')}
 if(who[0])A.bark(who[0],'search',true)}
function claim(A,e){const S=A.search,r=Math.min(38,9+(A.t-S.t0)*.75);let best=null,bs=-1e9;const cordon=e.cordon,C=cordon?cordon.at:S.center;
 for(let i=0;i<9;i++){const p=new Vector3();const hz=!cordon&&A.hides.length&&i<2?A.hides[Math.random()*A.hides.length|0]:null;if(hz&&d2(hz,S.center)<r+4){if(!A.paths.snap(hz,p,3))continue}else A.paths.near(C,r,p);if(cordon?.keep(p.x,p.z))continue;const no=shunned(A,p);if(no)p.copy(no.back);
  let s=-d2(p,e.pos)*.25;for(const q of A.enemies)if(q!==e&&q.alive&&q.claim)s+=Math.min(d2(p,q.claim),12)-12;for(const q of S.done)s+=(Math.min(d2(p,q),7)-7)*1.5;if(s>bs){bs=s;best=p}}
 e.claim=best;return best}
export function thinkSearch(A,e,dt){const S=A.search;
 if(e.rate>0){halt(A,e);e.phase='look';e.wait=1.5;e.faceYaw=yawTo(e.pos,e.mem.pos);return}
 const back=e.watch&&e.type!=='sniper'&&e.rear;
 if(back&&!back.ok()){e.watch=false;e.wait=0;e.phase='look'}else if(back&&e.curious&&d2(e.stim,back.at)>=14)e.curious=false;
 if(e.shun||e.curious){const c=e.curious;e.curious=false;if(doorstep(A,e,dt,c?e.stim:null))return;e.curious=c}
 if(e.curious){e.curious=false;e.claim=e.stim.clone();e.phase='walk';go(A,e,e.claim,2.8)}
 if(A.t-S.t0>A.D.searchTime+(e.n%5)*1.3){e.claim=null;A.bark(e,'lost');goHome(A,e);return}
 if(e.watch&&back){if(d2(e.pos,back.at)>2){e.faceYaw=null;if(!e.path&&!e.waiting&&(e.wait-=dt)<=0){e.wait=2;go(A,e,back.at,2.7)}return}
  if(e.path)halt(A,e);glance(A,e,dt,yawTo(e.pos,back.look),.6,1.2,2.6);return}
 if(e.watch){glance(A,e,dt,yawTo(e.pos,S.center),1.1,1.2,2.6);return}
 if(e.phase==='walk'){e.faceYaw=null;if(!e.arrived||e.waiting)return;e.phase='look';e.wait=rnd(1.6,3.4);e.lookT=0;e.baseYaw=e.yaw;S.done.push(e.goal.clone());if(S.done.length>14)S.done.shift();return}
 e.wait-=dt;glance(A,e,dt,e.baseYaw,2.4,.7,1.3);if(e.wait<=0){const p=claim(A,e);if(p){e.phase='walk';go(A,e,p,2.7);if(Math.random()<.25)A.bark(e,'search')}else e.wait=2}}
// The runner. Three metres of open ground between him and the panel are the player's chance.
export function sendRunner(A,e,al){e.alarm=al;e.crouch=false;halt(A,e);A.enter(e,'alarm');e.token=0;e.actor.aimAt?.(null);e.actor.play?.('lower');A.bark(e,'alarm',true);e.wait=0;e.faceYaw=null;go(A,e,al.pos,TYPES[e.type].run)}
export function thinkAlarm(A,e,dt){const al=e.alarm;if(!al||A.off.has(al.id)||A.raised){e.alarm=null;if(A.off.has(al?.id))A.bark(e,'alarmDead',true);A.engage(e);return}
 if(d2(e.pos,al.pos)<1.7&&Math.abs(e.pos.y-al.pos.y)<2){halt(A,e);if(e.wait<=0)e.actor.play?.('valve');e.wait+=dt;e.faceYaw=yawTo(e.pos,al.pos);if(e.wait>1.9){e.alarm=null;A.raise(al,e);A.engage(e)}return}
 e.faceYaw=null;if(e.arrived&&!e.waiting){if(e.noPath||d2(e.pos,al.pos)<4){if(e.noPath){A.badAlarm.add(al.id);e.alarm=null;A.engage(e)}else go(A,e,al.pos,2,{direct:true})}else go(A,e,al.pos,TYPES[e.type].run)}}
