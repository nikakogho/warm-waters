import {postDistrict} from './territories.js';
import {surveyPosts} from './survey-posts.js';
import {Vector3} from 'three';

// Posts stay on the shoulders. A patrol visits the second point, then comes
// back to its partner. Yaw zero faces north, positive pi/2 faces west.
export const stations=[
 ['square',-321,-280,-1.5],
 ['square-foot',-326,-292,1.5,-364,-292],
 ['camera',-292,-353,2.3],
 ['camera-foot',-308,-356,0,-308,-319],
 ['parliament',-308,-407,-1.6],
 ['parliament-foot',-308,-418,0,-308,-446],
 ['park',-308,-517,-1.8],
 ['park-foot',-292,-510,Math.PI,-292,-476],
 ['hill',-411,-309,-1.6],
 ['hill-foot',-399,-317,Math.PI,-399,-267]
];
// Duty alternates after dark. Patrols each walk their own pavement, never
// teleport across a busy road or abandon an investigation to change shifts.
const relief=[[-353,-280],[-292,-324],[-308,-382],[-308,-485],[-411,-276]];
export function installPosts(g){
 const {ai,bus,world,player}=g;
 const point=(x,z)=>new Vector3(x,world.groundAt(x,z),z);
 const survey=world.uptown?.survey?surveyPosts(world.uptown.roads):null;
 const roster=(survey?.stations||stations).map(([name,x,z,yaw,u,v],i)=>{
  const pos=point(x,z);
  const beat=[u?point(u,v):point(...relief[i/2]),pos];
  return {id:'post-'+name,district:postDistrict(name),pos,yaw,type:'rifleman',patrol:i%2?beat:[],relief:i%2?[]:beat}
 });
 // Campaign saves and district handovers reset the garrison. Keep a separate
 // roll here so these soldiers never enter a story checkpoint or respawn as
 // reinforcements stripped of their patrol routes and street recognition.
 let saved={},pending=[],timer=0;
 const placed=new Map();
 function snapshot(){
  const men={...saved};
  for(const [id,e] of placed)men[id]={hp:e.alive?e.health:0,tagged:e.alive&&e.tagged};
  return {men}
 }
 function reset(){
  saved=snapshot().men;placed.clear();timer=0;
  pending=roster.filter(s=>saved[s.id]?.hp!==0).map(s=>({s,wait:false}))
 }
 bus.on('reset',reset);
 bus.on('city:brandish',({observer,pos})=>ai.challengePost(observer,pos));
 bus.on('enemy:killed',({enemy})=>{if(enemy?.streetPost)g.city.requestSave?.()});
 const relieved=s=>g.city.territories?.liberated(s.district);
 const sight=new Vector3();
 function rotate(){
  const hour=g.city.weather?.hour;
  if(!Number.isFinite(hour)||g.city.occupation?.wanted||g.city.occupation?.inspection?.active)return;
  for(const [i,s] of roster.entries()){
   const e=placed.get(s.id);
   if(!e?.alive)continue;
   // A patrol in sight, identified with binoculars or still responding
   // finishes its shift. Offscreen relief must never count as a kill.
   if(relieved(s)){
    if(!e.tagged&&player.pos.distanceToSquared(e.pos)>110**2&&
       !g.physics.lineOfSight(player.eye(),sight.copy(e.pos).setY(e.pos.y+1.65))&&ai.withdrawPost(e)){
     placed.delete(s.id);
     bus.emit('city:postWithdrawn',{id:e.id,district:s.district})
    }
    continue
   }
   const offset=Math.floor(i/2)*.2;
   const night=hour>=19+offset||hour<5+offset;
   if(night===!!e.nightWatch)continue;
   if(ai.rotatePost(e,night?s.relief:s.patrol)){
    e.nightWatch=night;
    bus.emit('city:shift',{id:e.id,night})
   }
  }
 }
 function update(dt){
  if(dt<=0||(timer-=dt)>0)return;
  timer=1;
  if(pending.length)pending=pending.filter(entry=>{
   const {s}=entry,d=player.pos.distanceTo(s.pos);
   if(relieved(s))return false;
   // An old save can load in a previously unguarded location. Do not create
   // a soldier beside the player or pop one in as they walk away.
   if(d<15){entry.wait=true;return true}
   if(entry.wait&&d<150&&g.physics.lineOfSight(player.eye(),s.pos.clone().setY(s.pos.y+1.6)))return true;
   const e=ai.placePost(s);
   if(!e)return true;
   placed.set(s.id,e);
   const q=saved[s.id];
   if(Number.isFinite(q?.hp)&&q.hp>0)e.health=Math.min(e.maxHealth,q.hp);
   if(q?.tagged){e.tagged=true;player.tagged.push(e);e.actor.highlight?.(true)}
   return false
  });
  rotate()
 }
 return {update,snapshot,approaches:survey?.approaches,restore(s){placed.clear();saved=s?.men||{};reset()}}
}
