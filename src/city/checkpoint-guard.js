// Borrow a real post soldier for the window visit. The AI still owns motion,
// detection and combat. Only its calm duty and final facing are ours.
import {Vector3} from 'three';
import {go,halt} from '../ai/move.js';
import {goHome} from '../ai/calm.js';
import {yawTo,wrap} from '../ai/types.js';

export const awake=e=>e?.alive&&!e.yielded&&!e.held&&!e.tied&&!e.disarmed&&!e.asleep;
export const available=e=>awake(e)&&['post','patrol'].includes(e.state)&&!e.duty&&!e.chat&&!e.egress&&!e.script;

export function windowVisit(g,e,car,q){
 const body=car.body,center=body.pos.clone();
 const normal=new Vector3(-q.dz,0,q.dx);
 if((e.pos.x-center.x)*normal.x+(e.pos.z-center.z)*normal.z<0)normal.negate();
 const width=body.kit?.extents?.[0]??(body.kit?.bike ? .46 : .92);
 const goal=center.clone().addScaledVector(normal,width+.76);
 goal.y=g.world.groundAt(goal.x,goal.z);
 if(!Number.isFinite(goal.y))return;
 const face=center.clone().setY(goal.y+1.35);
 let owner,ready=false,elapsed=0;
 function duty(A){
  e.chatCd=Math.max(e.chatCd,1.5);
  if(!owner){
   owner=A;e.faceYaw=null;
   halt(A,e);go(A,e,goal,2.55);return
  }
  if(e.waiting)return;
  if(e.path){
   const end=e.path.at(-1);
   if(end.distanceToSquared(goal)<.85**2&&A.paths.ok(goal.x,goal.y,goal.z))end.copy(goal);
   return
  }
  if(e.noPath||e.pos.distanceToSquared(goal)>.87**2)return;
  e.faceYaw=yawTo(e.pos,face);
  if(!ready&&Math.abs(wrap(e.yaw-e.faceYaw))<.5){
   ready=true;e.actor.play?.('talk')
  }
 }
 function cancel(){
  if(e.duty!==duty)return;
  e.duty=null;
  if(owner&&available(e)&&g.ai.enemies.includes(e))goHome(owner,e)
 }
 e.turnT=0;e.chatCd=2;e.duty=duty;
 return {goal,cancel,get ready(){return ready},update(dt){
  elapsed+=dt;
  return awake(e)&&e.duty===duty&&['post','patrol'].includes(e.state)&&
   (ready||elapsed<13)&&center.distanceToSquared(body.pos)<.42**2&&
   (!ready||e.pos.distanceToSquared(goal)<1.1**2)
 }}
}
