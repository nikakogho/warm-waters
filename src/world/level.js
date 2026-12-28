// Gameplay layout. fixed: what stands on this map whatever the mission (it is built with colliders); layout(): a mission's placements (src/missions) as markers.
// Coordinates are x,z on the real map; y comes from the ground or a named deck.
import * as THREE from 'three';
import {MAP} from './maps/index.js';
export function level(G){const V=(x,z,y)=>new THREE.Vector3(x,y??G.ground(x,z),z);
 const look=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z));
 const boxZone=(x,z,w,d,h=1.7)=>{const y=G.ground(x,z);return new THREE.Box3(new THREE.Vector3(x-w/2,y-1.2,z-d/2),new THREE.Vector3(x+w/2,y+h,z+d/2))};
 const W=(x,z,h)=>V(x,z).add(new THREE.Vector3(0,h,0));for(const z of MAP.ziplines||[])G.ziplines.push({...z,from:W(...z.from),to:W(...z.to)});
 const post=({at,...o})=>({...o,pos:V(...at)}),anchor=([p,l])=>({pos:p[3]?V(...p):W(...p),look:V(...l)});
 const fixed={flag:MAP.flag?{pos:V(...MAP.flag)}:null,alarms:(MAP.alarms||[]).map(post),cages:(MAP.cages||[]).map(post),
  cover:(G.coverPts||[]).map(([x,z,nx,nz,y])=>({pos:V(x,z,y),normal:new THREE.Vector3(nx,0,nz)})),hideZones:(G.hides||[]).map(h=>boxZone(...h)),climbs:G.climbs||[],ziplines:G.ziplines||[],
  cineAnchors:Object.fromEntries(Object.entries(MAP.anchors||{}).map(([k,a])=>[k,anchor(a)]))};
 // ---- a mission's placements: [x,z], [x,z,y] or a named spot of the map
 const spots={...G.spots};if(G.TOWER)spots.tower=[G.TOWER.x,G.TOWER.z];
 const xz=a=>{const p=typeof a==='string'?spots[a]:a;if(!p)throw new Error('no spot called '+a+' on this map');return p},at=a=>V(...xz(a));
 const facing=o=>({pos:at(o.at),yaw:o.look?look(...xz(o.at).slice(0,2),...o.look):0});
 const pick=(k,id)=>{const f=fixed[k].find(f=>f.id===id);if(!f)throw new Error('no '+id+' among the '+k+' of this map');return f};
 const layout=m=>{
  const stairs=MAP.city&&m.id==='stairs';
  if(stairs&&G.stairsTower)spots.tower=[G.stairsTower.x,G.stairsTower.z];
  else if(G.TOWER)spots.tower=[G.TOWER.x,G.TOWER.z];
  const o={flag:stairs?{pos:V(...MAP.stairsFlag)}:fixed.flag,playerSpawn:facing(m.spawn),extraction:{pos:at(m.exit||m.spawn.at)},goals:{},
   enemySpawns:(m.enemies||[]).map(e=>({id:e.id,...facing(e),type:e.type,...e.loot&&{loot:e.loot},...e.as&&{look:e.as},...e.surrender!==undefined&&{surrender:e.surrender},patrol:e.patrol?[e.at,...e.patrol].map(at):[]})),
   reinforcementSpawns:(m.reinforcements?.from||[]).map(facing),reinforcementKinds:m.reinforcements?.kinds||null,rally:null,
   alarms:(m.alarms||[]).map(id=>pick('alarms',id)),cages:Object.entries(m.captives||{}).map(([id,who])=>({...pick('cages',id),who})),
   ammoCrates:(m.ammo||[]).map(at),medkits:(m.medkits||[]).map(at),explosives:(m.barrels||[]).map(b=>({id:b.id,pos:at(b.at)})),intel:(m.papers||[]).map(p=>({id:p.id,pos:at(p.at)})),radios:(m.radios||[]).map(p=>({id:p.id,pos:at(p.at)}))};
  const place=a=>a==='flag'?o.flag.pos:a==='exit'?o.extraction.pos:a==='generator'?V(MAP.power.generator[0],MAP.power.generator[1]):a?at(a):null;if(m.reinforcements?.rally)o.rally=place(m.reinforcements.rally);
  for(const g of m.objectives)o.goals[g.id]=place(g.at);return o};
 return{fixed,layout}}
