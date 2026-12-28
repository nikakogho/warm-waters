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
export function installPosts(g){
 const {ai,bus,world,player}=g;
 const point=(x,z)=>new Vector3(x,world.groundAt(x,z),z);
 const roster=stations.map(([name,x,z,yaw,u,v])=>{
  const pos=point(x,z);
  return {id:'post-'+name,pos,yaw,type:'rifleman',patrol:u?[point(u,v),pos]:[]}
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
 function update(dt){
  if(!pending.length||dt<=0||(timer-=dt)>0)return;
  timer=1;
  pending=pending.filter(entry=>{
   const {s}=entry,d=player.pos.distanceTo(s.pos);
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
  })
 }
 return {update,snapshot,restore(s){placed.clear();saved=s?.men||{};reset()}}
}
