import {TYPES,yawTo} from '../ai/types.js';
import {patrolDetail} from './muster.js';

// A live papers check can borrow the near end of one pavement patrol.
// Keep the heavy and the opposite guard in place, even for a courier.
export function dispatchCover(g,sites,active){
 let current=null;
 function reset(){
  current?.job.release();current=null
 }
 g.bus.on('city:roadInspection',({stage,post,car,pos,district,observer})=>{
  if(stage==='cleared'||stage==='cancelled'){
   if(current?.car===car&&current?.post===post)reset();
   return
  }
  if(stage!=='checking'||current)return;
  const i=post==='camera'?1:post==='parliament'?2:0;
  if(!i||!active(i)||g.ai.alert!=='calm')return;
  const {cover,guards}=sites[i],patrol=guards.find(s=>s.patrol?.length);
  if(!patrol||!cover||!pos||cover.distanceToSquared(pos)>24**2)return;
  // The other lane leaves a sentry standing across our intended path.
  const q=g.city.posts.approaches.find(a=>a.post===post);
  const examiner=g.ai.enemies.find(a=>a.id===observer);
  if(!q||!examiner)return;
  const kerb=p=>Math.sign((p.x-q.x)*q.dz-(p.z-q.z)*q.dx);
  if(kerb(pos)!==kerb(cover)||kerb(examiner.pos)!==kerb(cover))return;
  const e=g.ai.enemies.find(a=>a.id===patrol.id);
  if(!e?.alive||!e.streetPost||!e.dispatchGuard||e.type!=='rifleman'||e.disarmed||
     e.held||e.yielded||e.asleep||e.chat||e.egress||e.duty||e.script||e.turnT>0||
     e.awareness>.15||(e.state!=='post'&&e.state!=='patrol'))return;
  // Reject a displaced guard on the wrong kerb, or a long walk that would
  // outlast the check. Budget a second for turning and settling at the flank.
  const side=patrol.pos.clone().sub(cover).normalize();
  const delta=e.pos.clone().sub(cover),d=delta.length();
  const wait=g.city.territories.status(district).state==='occupied'?11:7;
  if(kerb(e.pos)!==kerb(cover)||delta.dot(side)<d*.9||d<4||d>(wait-1)*TYPES[e.type].walk*1.25)return;
  // Cleared/cancelled ends the job. Allow for the inspector's own walk
  // to the window (up to six seconds) before the papers timer starts.
  current={i,e,post,car,job:patrolDetail(e,cover,yawTo(cover,pos),wait+6)}
 });
 function update(dt){
  if(!current)return;
  const {i,e,job}=current;
  if(!active(i)||g.ai.alert!=='calm'||e.disarmed||e.script||!g.ai.enemies.includes(e))reset()
  else if(!job.update(dt))current=null
 }
 return {update,reset}
}
