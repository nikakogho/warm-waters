// A rescue ends the assignment, not an ongoing fight. Send one survivor
// at a time down the ramp. Ordinary post streaming retires him out of
// sight; a marked man remains trackable even after the evacuation.
export function prisonWithdrawal(g){
 const sent=new WeakSet(),next=new WeakMap();
 return function leave(s,e){
  const t=g.ai.debug?.t;
  if(!s.approach||!Number.isFinite(t)||sent.has(e)||g.ai.alert!=='calm'||g.city.occupation?.wanted||
     g.city.life?.alerted||e.type==='sniper'||!e.alive||e.yielded||e.held||e.asleep||e.aid||e.script||
     e.chat||e.sees||e.awareness>.15||e.disarmed||e.freeing||!['post','patrol'].includes(e.state))return;
  const last=next.get(s);
  if(last!=null&&t>=last&&t-last<3)return;
  // Stay on the safe side of the ramp mouth, short of the tight turn
  // between houses 903 and 884 in Sololaki. Never loop back into the yard.
  const end=Math.hypot(s.approach.x-s.x,s.approach.z-s.z)-10;
  const lane=(e.n%5-2)*.95,route=[];
  for(const z of [end-6,end]){
   const p=s.at(lane,z);p.y=g.world.groundAt(p.x,p.z);
   if(!Number.isFinite(p.y))return;
   route.push(p)
  }
  if(g.ai.rotatePost?.(e,route)){sent.add(e);next.set(s,t)}
 }
}
