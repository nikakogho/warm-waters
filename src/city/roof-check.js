// Now and then one or both men of a pair on foot (the beats of army-presence.js) turn in at a public stairwell (sadarbazo.js),
// climb it, look over the roof and the street from its edge, come down and go on with their round. Nobody is added: while they
// are up there the street has fewer eyes. Only the full-scale city, only free roaming in an occupied district, one at a time.
// A check is a `duty` of the ordinary AI (ai/calm.js), asked only while the man is calm. Whatever he notices comes first; when
// he is calm again and still up there he walks down. Nothing is saved: after a load the men are on their beat.
//
//   door -> up -> look -> wait -> down -> back on his beat        alert: the ordinary AI has him
import {Vector3} from 'three';
import {inside} from '../world/geo.js';
import {go,halt} from '../ai/move.js';
import {goHome} from '../ai/calm.js';
import {TYPES,wrap,yawTo,d2,rnd} from '../ai/types.js';
import {roofWatch} from './roof-watch.js';

// How often, by difficulty level; owner's word 2026-12-31: per rooftop, not for the city as a whole. every: seconds from one check
// of a roof to the next, on average, while the player roams within reach of it in occupied streets. With several roofs about him
// the time runs as many times faster. A patrol must also be near, and only one check happens at a time.
// both: how often the second man goes along instead of staying on the beat.
export const ROOF_CHECKS={
 story:{every:1500,both:.25},
 rebel:{every:900,both:.5},
 partisan:{every:540,both:.5}
};
// `presence` of core/difficulty.js: .65 story, 1 rebel, 1.6 partisan
export const checksAt=presence=>ROOF_CHECKS[presence<.9?'story':presence>1.2?'partisan':'rebel'];

const NEAR=20,FAR=110,GONE=230;        // metres from the player to the door: not at his feet, not beyond notice; too far to matter
const REACH=95;                        // metres from the pair to the door
const HOIST=45395;                     // its roof belongs to the hoist (roof-hoist.js)
const LINES={
 door:['Roof. You count the stairs, I count the days.','They said every roof. Nobody said how many stairs.','Up, a look round, down. Then tea.'],
 roof:['Pigeons. Write down: pigeons.','Somebody hung washing up here. Leave it.','Quiet. You can almost forget where you are.'],
 down:['Roof is clear.','All that for a cat.','Nothing. Let’s go before my knees notice.']
};
const flat=(a,x,z)=>Math.hypot(a.x-x,a.z-z);
const calm=e=>e.alive&&/^(patrol|post|return)$/.test(e.state)&&!e.held&&!e.yielded&&!e.tied&&!e.disarmed&&!e.script&&!e.egress&&!e.aid&&!e.asleep&&!e.freeing;

// Stairwells a patrol may use: not the hoist's, no roof with a sniper's post, none beside a base, prison, picket or mission door
export function openStairs(u){
 const things=[[u.forts,65],[u.prisons,65],[u.bases,65],[u.war,25],[[u.hotel,u.kitchen?.door],25],
  [Object.values(u.chapters||{}).map(([x,z])=>({x,z})),25]];
 return (u.walkups||[]).filter(s=>{
  const {x,z}=s.path[0],core=s.at(0,-2);
  return s.id!==HOIST&&!(u.roofPosts||[]).some(q=>inside(q.poly,core.x,core.z))&&
   !things.some(([list,r])=>Array.isArray(list)&&list.some(q=>q&&flat(q,x,z)<r))
 })
}

// Where to stand on the roof: places at its street edge that navigation reaches from the head of the stairs, nearest first
export function lookouts(site,paths,poly){
 const {nav,comp}=paths,top=site.path.at(-1),from=nav.nearest(top,2),h=site.roof-site.y,list=[];
 if(!from)return list;
 const add=(a,b)=>{
  const q=site.at(a,b,h),n=nav.nearest(q,1);
  if(!n||Math.abs(n.y-site.roof)>.3||comp[n.id]!==comp[from.id]||poly&&!inside(poly,n.x,n.z))return;
  const [x,z]=site.local(n.x,n.z);
  // not inside the stairs' own house
  if(Math.abs(x)<3.1&&z>-8.8||list.some(p=>flat(p,n.x,n.z)<2.1))return;
  const p=new Vector3(n.x,n.y,n.z);p.yaw=yawTo(p,site.at(x,12));list.push(p)
 };
 // along the edge; where that is short, a step back from it; where the door is at the back, behind the stairs' house
 for(let a=3.4;a<=13;a+=.7)add((site.side||1)*a,-.9);
 if(list.length<2&&site.side)for(let a=3.4;a<=8;a+=.7)add(site.side*a,-3.6);
 if(!site.side)for(const a of [0,2.4,-2.4,4.6,-4.6])add(a,-9.6);
 if(!list.length){const p=new Vector3(from.x,from.y,from.z);p.yaw=yawTo(p,site.at(0,12));list.push(p)}
 return list
}

export function installRoofCheck(g){
 const u=g.world?.uptown,day=g.city.armyDay,army=g.city.army;
 if(!u?.survey||!u.walkups?.length||!army?.roster||!day||!g.ai?.debug)return {};
 const {player:p,bus,ai}=g,A=ai.debug,beats=new Map(),views=new Map(),said=new Map();
 const sense=roofWatch(g,'Patrol on the roof · Get down, or they will shoot');
 for(const s of army.roster)if(s.beat){if(!beats.has(s.beat))beats.set(s.beat,[]);beats.get(s.beat).push(s.id)}
 const sites=openStairs(u);
 let clock=0,tick=0,check=null,due=0,last=[],quiet=0;
 // A weaker army checks less often, never an untouched one more often than the table says
 const pause=()=>checksAt(day.level).every*rnd(.75,1.25)/Math.max(.35,Math.min(1,day.density));
 const roaming=()=>day.roam()&&!g.replayId;
 const undisturbed=()=>roaming()&&!g.city.chapters?.running&&!g.city.activities?.summary?.()&&!g.city.occupation?.wanted&&ai.alert!=='combat';
 const present=e=>ai.enemies.includes(e);
 // above the pavement: on the roof, a landing or the stairs
 const up=(e,s)=>{const [a,b]=s.local(e.pos.x,e.pos.z);return e.pos.y>g.world.groundAt(e.pos.x,e.pos.z)+1.2||Math.abs(a)<2.7&&b<0&&b>-8.8};
 const views_=s=>{
  if(!views.has(s.id)){const c=s.at(0,-2),poly=u.footprintsSurvey?.find(b=>b[0]===s.id&&inside(b[3],c.x,c.z))?.[3];views.set(s.id,lookouts(s,A.paths,poly))}
  return views.get(s.id)
 };
 function say(e,kind){
  if(quiet>clock||e.pos.distanceTo(p.pos)>28||g.story?.talking||ai.alert!=='calm')return;
  const list=LINES[kind];let l=list[Math.random()*list.length|0];if(l===said.get(kind))l=list[(list.indexOf(l)+1)%list.length];
  said.set(kind,l);quiet=clock+4.5;g.ui?.subtitle?.('Soldier',l,3);g.audio?.playAt?.('vox_mumble',e.eye,{volume:.8})
 }

 // ---- one man
 function leg(m,name,wait=0){m.leg=name;m.t=0;m.tries=0;m.wait=wait;halt(A,m.e)}
 function take(m){m.e.duty=m.duty;m.cd=m.e.chatCd;m.e.chatCd=1e9}
 function letGo(m){
  const e=m.e;if(e.duty===m.duty)e.duty=null;
  if(e.chatCd>1e6)e.chatCd=Math.max(15,Math.min(40,m.cd))
 }
 function drop(m){letGo(m);check.men.splice(check.men.indexOf(m),1)}
 const release=m=>{drop(m);goHome(A,m.e)};
 // The second man keeps two steps behind: at the door too
 const doorway=(m,s)=>{if(!m.second)return s.path[0];const q=s.at(.6,3.5);q.y=g.world.groundAt(q.x,q.z);return q};
 // on foot over the navigation. true: there; null: no way
 function walk(m,to,speed){
  const e=m.e;
  if(e.path||e.waiting){e.faceYaw=null;return false}
  if(d2(e.pos,to)<1.3&&Math.abs(e.pos.y-to.y)<1.2)return true;
  if(++m.tries>3)return null;
  go(A,e,to,speed);return false
 }
 // The measured middle of the stairs, should navigation ever fail him in there: nobody is left on a roof
 function guide(m,s){
  const e=m.e,path=s.path,near=path.reduce((b,q,i)=>q.distanceToSquared(e.pos)<path[b].distanceToSquared(e.pos)?i:b,0);
  go(A,e,path[0],1.2,{direct:true});e.path=path.slice(0,near+1).reverse().map(q=>q.clone());e.pi=0
 }
 function duty(m,s,dt){
  const e=m.e,speed=TYPES[e.type].walk*e.gait*1.1;m.t+=dt;
  if(m.wait>0){m.wait-=dt;if(m.look!==undefined)e.faceYaw=m.look;return}
  m.look=undefined;
  if(m.leg==='door'){
   const there=walk(m,doorway(m,s),speed);
   if(there===null||m.t>(m.second?190:150))return release(m);
   if(there){
    if(!m.second){e.actor.play?.('point');say(e,'door')}
    leg(m,'up',m.second?4:1.6);m.look=yawTo(e.pos,s.at(0,-1))
   }
  }else if(m.leg==='up'){
   const there=walk(m,s.path.at(-1),speed);
   if(there===null||m.t>s.walk)return down(m);
   if(there)leg(m,'look')
  }else if(m.leg==='look'){
   const q=m.stops[m.n];
   if(!q||m.t>75)return leg(m,'wait');
   if(!m.at){
    const there=walk(m,q,speed);if(there===false)return;
    m.at=true;m.stay=there?rnd(9,14):0;m.glance=0;m.turns=0;if(!m.second&&!m.n)say(e,'roof')
   }
   // over the edge, and every third look back across the roof
   if((m.glance-=dt)<=0){m.glance=rnd(1.8,3.2);e.faceYaw=++m.turns%3?wrap(q.yaw+rnd(-.9,.9)):wrap(q.yaw+Math.PI+rnd(-.6,.6))}
   if((m.stay-=dt)<=0){m.at=false;m.n++;m.tries=0}
  }else if(m.leg==='wait'){
   if(m.t<40&&check.men.some(o=>o!==m&&/^(up|look)$/.test(o.leg)))return;
   if(!m.second)say(e,'down');down(m,m.second?4:0)
  }else if(m.leg==='down'){
   if(m.guided){if(e.path){e.faceYaw=null;return}return release(m)}
   const there=walk(m,doorway(m,s),speed);
   if(there)return release(m);
   if(there===null||m.t>s.walk+30){if(!up(e,s))return release(m);m.guided=true;guide(m,s)}
  }
 }
 const down=(m,wait=0)=>{m.guided=false;leg(m,'down',wait)};
 // Enough: who is still on the pavement goes back to his beat, who is up there walks down
 function recall(){
  if(!check)return;check.over=true;
  for(const m of [...check.men]){
   if(m.leg==='alert'||m.leg==='down')continue;
   if(up(m.e,check.site))down(m);else release(m)
  }
 }

 // ---- begin
 const ready=e=>e&&present(e)&&calm(e)&&e.state==='patrol'&&e.streetPost&&!e.duty&&!e.chat&&!(e.turnT>0)&&!(e.awareness>.05)&&
  !(e.health<e.maxHealth)&&!(e.stagger>0)&&!A.joins?.some(j=>j.e===e);
 function pairs(){
  const out=[];
  for(const [beat,ids] of beats){const men=ids.map(id=>army.placed.get(id));if(men.length>1&&men.every(ready))out.push({beat,men})}
  return out
 }
 function begin(site,pair,both=Math.random()<checksAt(day.level).both){
  last=[site.id,...last].slice(0,3);
  const door=site.path[0],points=views_(site);if(!points.length)return null;
  const near=pair.men.slice().sort((a,b)=>d2(a.pos,door)-d2(b.pos,door));
  let length=0;for(let i=1;i<site.path.length;i++)length+=site.path[i].distanceTo(site.path[i-1]);
  // the first goes to the far end and comes back by a nearer place, the second stays close to the stairs
  const far=points.at(-1),two=both&&points.length>1,mid=points[two?points.length>>1:0];
  check={site,beat:pair.beat,t:0,over:false,mates:pair.men,men:[]};
  site.walk=length/TYPES.rifleman.walk+45;
  for(const [i,e] of near.slice(0,two?2:1).entries()){
   const m={e,second:i>0,n:0,at:false,stops:i?[points[0]]:mid===far?[far]:[far,mid]};
   m.duty=(_,q,dt)=>duty(m,check.site,dt);take(m);leg(m,'door',i*1.5);check.men.push(m)
  }
  return check
 }
 const about=s=>flat(s.path[0],p.pos.x,p.pos.z)<=FAR&&day.occupied(s.path[0]);
 function choose(){
  if(!undisturbed()||!day.calm()||!p.alive||p.mode==='drive')return;
  let best=null,score=1e9;
  const list=pairs();if(!list.length)return;
  for(const s of sites){
   const door=s.path[0],d=flat(door,p.pos.x,p.pos.z);
   // from a roof the door may be right below him
   if(!about(s)||d<NEAR&&p.pos.y<door.y+8)continue;
   for(const q of list){
    const r=Math.min(...q.men.map(e=>d2(e.pos,door))),v=r+rnd(0,40)+(last.includes(s.id)?200:0);   // another roof first, if there is one
   
    if(r<REACH&&v<score&&q.men.every(e=>e.pos.distanceTo(p.pos)>8)){score=v;best=[s,q]}
   }
  }
  return best&&begin(...best)
 }

 // ---- five times a second
 function follow(dt){
  const {site:s}=check;check.t+=dt;
  let trouble=!undisturbed()||!day.occupied(s.path[0])||s.path[0].distanceTo(p.pos)>GONE||check.t>s.walk*2+280||
   check.mates.some(e=>!e.alive||e.yielded||present(e)&&!calm(e));
  for(const m of [...check.men]){
   const e=m.e;
   if(!present(e)||!e.alive||e.yielded||e.tied){drop(m);trouble=true;continue}
   if(!calm(e)){
    trouble=true;if(m.leg!=='alert'){letGo(m);m.leg='alert'}
   }else if(m.leg==='alert'){
    // it is over; from up there he walks down in good order, from the street the ordinary AI brings him home
    if(!up(e,s)){drop(m);continue}
    A.enter(e,'patrol');take(m);down(m,1)
   }
   if(e.pos.y>s.roof-1.2)sense(e,dt,clock)
  }
  if(trouble&&!check.over)recall();
  if(!check.men.length){check=null;due=clock+pause()}
 }
 function reset(){if(check)for(const m of [...check.men])letGo(m);check=null;last=[];tick=0;quiet=0;due=clock+pause()*rnd(.5,1)}
 bus.on('reset',reset);reset();
 return {
  sites,lookouts:views_,
  get active(){return check},get due(){return Math.max(0,due-clock)},set due(s){due=clock+s},
  // On demand, for tests and a look in the game: the nearest calm pair to this stairwell, whatever the hour
  send(id,both){
   const s=sites.find(q=>q.id===id);if(check||!s||!undisturbed())return null;
   const list=pairs().sort((a,b)=>Math.min(...a.men.map(e=>d2(e.pos,s.path[0])))-Math.min(...b.men.map(e=>d2(e.pos,s.path[0]))));
   return list.length?begin(s,list[0],both):null
  },
  update(dt){
   if(!(dt>0)||g.state!=='playing')return;
   if((tick-=dt)>0)return;const t=.2-tick;tick=.2;
   if(check){clock+=t;return follow(Math.min(t,.4))}
   // the clock runs only where a check could happen at all
   if(!roaming()||!day.occupied(p.pos))return;
   let n=0;for(const s of sites)if(about(s))n++;
   // a check that is due and finds nobody free is tried again every two seconds
   clock+=t;if(clock<due)due-=t*(n-1);else if(!choose())due=clock+2*Math.max(1,n)
  }
 }
}
