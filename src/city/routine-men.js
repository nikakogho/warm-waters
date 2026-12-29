// A soldier with something to do. He stays a man of the ordinary AI (placePost, streetPost, his post is where he was sent): all of
// this is his `duty`, which ai/calm.js asks only while he is calm. The moment he notices something his hands are empty again and
// he is on his feet; when he comes back to his place he goes on with what he did.
import {Vector3} from 'three';
import {go,halt} from '../ai/move.js';
import {yawTo,wrap,clamp,d2} from '../ai/types.js';
import {CLIPS} from '../actors/poses.js';

export const calm=e=>e.alive&&e.state==='post'&&!e.held&&!e.yielded&&!e.tied&&!e.disarmed&&!e.egress&&!(e.turnT>0);
export function routineMen(g,kit,places){
 const v=new Vector3(),t=new Vector3();
 function rigPose(e,clip,sit){
  const r=e.actor.rig;if(!r){if(e.shown!==clip+sit){e.shown=clip+sit;e.actor.play?.(clip||'idle')}return}
  if(sit){r.seat=sit;if(r.mode!=='sit')e.actor.play('sit')}else if(r.mode==='sit')r.setMode('normal');
  if(clip){if(r.clip!==CLIPS[clip]&&!(r.clip&&!r.clip.loop))e.actor.play(clip)}else if(r.clip?.loop)r.clipOut()
 }
 // back to an ordinary soldier, at once
 function strip(e){
  if(!e.dressed)return;e.dressed=false;const r=e.actor.rig;
  if(e.litter)for(const s of ['M','R','L']){const m=kit.drop(e.actor,s);if(m)e.litter.push(m)}
  kit.hold(e.actor,null);if(!r||!e.alive)return;
  if(r.clip?.loop)r.clipOut();if(r.mode==='sit'&&!e.yielded&&!e.tied)r.setMode('normal')
 }
 function duty(A,e,dt){
  const a=e.act;if(!a)return;
  e.dressed=true;
  if(a.file){march(A,e,a);return}
  if(!a.at){
   const d=d2(e.pos,a.to);
   if(e.path||e.waiting){e.faceYaw=null;rigPose(e,a.walk||'',0);kit.hold(e.actor,a.carry);
    // the last steps leave the grid, so that he stands exactly where he should
    if(e.path&&!a.close&&d<1.5&&e.path.length-e.pi<=2){a.close=true;go(A,e,a.to,a.speed,{direct:true})}return}
   if(d>(a.close?.3:.12)&&a.tries<7){a.tries++;a.close=d<1.5||e.noPath&&d<9;go(A,e,a.to,a.speed,{direct:a.close});return}
   a.at=true;halt(A,e);a.missed=d>1.2;e.home.copy(e.pos)
  }else if(d2(e.pos,a.to)>.9){a.at=a.close=false;a.tries=0;return} // came back from somewhere
  rigPose(e,a.clip||'',a.sit||0);kit.hold(e.actor,a.hold);
  const base=a.look?yawTo(e.pos,a.look):a.yaw;
  if(a.glance){if((e.lookT-=dt)<=0){e.lookT=2+Math.random()*4;e.faceYaw=wrap(base+(Math.random()*2-1)*a.glance)}}else e.faceYaw=base
 }
 // in a file: his slot runs along the pavement, he keeps up with it
 function march(A,e,a){
  const f=a.file,off=f.lane+(e.dodge||0),dir=f.dir,at=places.point(f.st,f.side,e.ms,off),to=places.point(f.st,f.side,e.ms+dir,off),l=Math.hypot(to.x-at.x,to.z-at.z)||1;
  e.ms+=((e.pos.x-at.x)*(to.x-at.x)+(e.pos.z-at.z)*(to.z-at.z))/l*dir;
  const slot=f.slot(),lag=(slot-e.ms)*dir,yaw=Math.atan2(-(to.x-at.x),-(to.z-at.z));
  rigPose(e,a.clip||'',0);kit.hold(e.actor,a.carry);
  if(!f.moving&&Math.abs(lag)<.3){if(e.path){halt(A,e);e.home.copy(e.pos)}e.faceYaw=f.face?.(e)??yaw;return}
  // the player stands in the way: the file bends round him
  const p=g.player.pos,ax=p.x-e.pos.x,az=p.z-e.pos.z,ahead=-ax*Math.sin(yaw)-az*Math.cos(yaw),side=ax*Math.cos(yaw)-az*Math.sin(yaw);
  let want=0;if(g.player.mode==='walk'&&ahead>-.5&&ahead<2.6&&Math.abs(side)<.95){
   const s=(side>0?-1:1)*.95,k=dir*f.side*s;       // right of the march is towards the wall on the right side of the road
   v.set(e.pos.x+s*Math.cos(yaw),e.pos.y,e.pos.z-s*Math.sin(yaw));want=A.paths.ok(v.x,v.y,v.z)?k:-k
  }
  e.dodge=(e.dodge||0)+clamp(want-(e.dodge||0),-.35,.35);
  const c=places.point(f.st,f.side,e.ms+dir*2.6,f.lane+e.dodge);
  t.set(c.x,g.world.groundAt(c.x,c.z),c.z);
  go(A,e,t,clamp(f.speed+lag*.85,.25,2.5),{direct:true});e.path[0].y=t.y;e.faceYaw=lag<-.6?yaw:null;e.home.copy(e.pos)
 }
 let serial=0;
 function place(type,x,y,z,yaw,act){
  const e=g.ai.placePost({id:'routine-'+(++serial)+'-'+Math.floor(Math.random()*1e6),type,pos:v.set(x,y,z),yaw,patrol:[]});if(!e)return null;
  e.pos.set(x,y,z);e.gy=y;e.home.copy(e.pos);e.eye.set(x,y+1.64,z);e.chatCd=e.saluteCd=1e9;e.duty=duty;e.dodge=0;e.litter=null;
  if(act)tell(e,{to:e.pos,yaw,...act});return e
 }
 // to: where, yaw or look: which way there, clip/hold/sit: what he does there, walk/carry: how he goes there
 function tell(e,a){
  const same=e.act&&!e.act.file&&!a.to;
  e.act={speed:1.3,...a,to:(a.to?new Vector3().copy(a.to):same?e.act.to:e.pos.clone()),at:same?e.act.at:false,close:false,tries:0};
  if(!same)halt(g.ai.debug,e);
  if(e.act.yaw!==undefined)e.postYaw=e.act.yaw;else if(e.act.look)e.postYaw=yawTo(e.act.to,e.act.look);else e.act.yaw=e.postYaw;
  e.home.copy(e.act.to);e.lookT=0;return e.act
 }
 const at=e=>!!e.act?.at;
 // no longer ours: from now on he only stands guard
 function free(e){strip(e);if(e.duty===duty)e.duty=null;e.act=null;e.script=null;e.ghost=false;if(e.chatCd>1e6)e.chatCd=20+Math.random()*40}
 return {place,tell,at,strip,free,duty,tick(e){if(e.dressed&&!calm(e)&&!e.script)strip(e)}}
}
