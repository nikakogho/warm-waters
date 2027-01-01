// The checkpoint checks passes, but the officers recognise a face at
// conversational distance. A break-in revokes cover locally until the
// search cools. Neither a proximity check nor a forced lock files a report.
import {wrap,yawTo} from '../ai/types.js';

export function clearance(s,pos){
 const [x,z]=s.local(pos.x,pos.z);
 if(Math.abs(x)<8&&z< -31&&z> -43)return 3;
 return Math.abs(x)<34&&z<27?2:1
}
function faces(e,pos){return Math.abs(wrap(yawTo(e.pos,pos)-e.yaw))<1.05}
function usable(g){
 const p=g.player;
 return p.mode==='walk'&&p.alive&&!p.carrying&&!g.vehicles?.mine
}
export function permittedEntry(g,s,pos){
 if(s.state.captured||!s.suspect&&g.city.trespass?.dressed())return true;
 return !!(g.weapons?.holstered&&usable(g)&&!g.city.occupation?.wanted&&!s.suspect&&s.state.cards[clearance(s,pos)])
}
export function officerCheck(g,s,guards,dt){
 s.suspect=Math.max(0,s.suspect-dt);
 const p=g.player;
 if(!s.inside(p.pos.x,p.pos.z)||!permittedEntry(g,s,p.pos)){s.scrutiny=0;return}
 for(const id of s.checkers){
  const e=guards.man(id).enemy;
  if(!e?.alive||e.held||e.yielded||e.asleep||e.disarmed||e.pos.distanceToSquared(p.pos)>(e.baseInspector?3.6:2.4)**2||!faces(e,p.pos))continue;
  if(g.city.steam?.blocks?.(e.eye,p.eye())||!g.physics.lineOfSight(e.eye,p.eye()))continue;
  if(!s.scrutiny||s.checking!==id){
   s.scrutiny=0;s.checking=id;
   g.ui?.toast?.(e.baseInspector?'Inspector checking your face · Break sight':'Officer checking your face · Back away','warn')
  }
  if((s.scrutiny+=dt)>=(e.baseInspector?1.75:1.25)){
   s.suspect=12;s.scrutiny=0;
   guards.challenge(s,p.pos.clone(),1)
  }
  return
 }
 s.scrutiny=0
}
export function pocket(g,s,tier,man){
 const p=g.player,e=man.enemy;
 if(!usable(g)||s.state.cards[tier]||!man.at||man.at.distanceToSquared(p.pos)>1.85**2)return false;
 if(man.fallen)return true;
 return !!(e?.alive&&g.weapons.holstered&&!e.held&&!e.disarmed&&!e.yielded&&
  !e.sees&&e.awareness<.3&&Math.abs(wrap(yawTo(e.pos,p.pos)-e.yaw))>2.15)
}
