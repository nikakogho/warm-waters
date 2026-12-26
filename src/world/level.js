// Gameplay layout. fixed: what stands on this map whatever the mission (it is built with colliders); layout(): a mission's placements (src/missions) as markers.
// Coordinates are x,z on the real map; y comes from the ground or a named deck.
import * as THREE from 'three';
export function level(G){const V=(x,z,y)=>new THREE.Vector3(x,y??G.ground(x,z),z);
 const look=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z));
 const boxZone=(x,z,w,d,h=1.7)=>{const y=G.ground(x,z);return new THREE.Box3(new THREE.Vector3(x-w/2,y-1.2,z-d/2),new THREE.Vector3(x+w/2,y+h,z+d/2))};
 const W=(x,z,h)=>V(x,z).add(new THREE.Vector3(0,h,0));G.ziplines.push({from:W(-120.6,17.6,2.3),to:W(-31.5,-27.4,2.4)});
 const fixed={flag:{pos:V(-12.2,-13)},
  alarms:[{id:'alarmNorth',pos:V(-19.6,-24),yaw:Math.PI/2},{id:'alarmSouth',pos:V(-15.3,46),yaw:Math.PI/2}],
  cages:[{id:'c0',pos:V(-16.5,31.5),yaw:-Math.PI/2},{id:'c1',pos:V(-16.5,35.5),yaw:-Math.PI/2},{id:'c2',pos:V(.5,-31.5),yaw:Math.PI/2}],
  cover:(G.coverPts||[]).map(([x,z,nx,nz,y])=>({pos:V(x,z,y),normal:new THREE.Vector3(nx,0,nz)})),hideZones:(G.hides||[]).map(h=>boxZone(...h)),climbs:G.climbs||[],ziplines:G.ziplines||[],
  cineAnchors:{cage:{pos:V(-12,36.5).add(new THREE.Vector3(0,1.6,0)),look:V(-16.5,33)},balconies:{pos:V(-45,48).add(new THREE.Vector3(0,3,0)),look:V(-49,72)},overlook:{pos:V(-121,19.6).add(new THREE.Vector3(0,1.7,0)),look:V(4,4)},domes:{pos:V(-4,-6).add(new THREE.Vector3(0,7,0)),look:V(16,14)},chreli:{pos:V(18,86).add(new THREE.Vector3(0,5,0)),look:V(0,90,8)},square:{pos:V(-14,30).add(new THREE.Vector3(0,1.6,0)),look:V(-14,-10)},church:{pos:V(-122,34).add(new THREE.Vector3(0,3,0)),look:V(-145,26,56)},gorge:{pos:V(-105,147).add(new THREE.Vector3(0,2,0)),look:V(-153,149,18)},mosque:{pos:V(-40,66).add(new THREE.Vector3(0,14,0)),look:V(-60,104,24)},fortress:{pos:V(-60,-30).add(new THREE.Vector3(0,30,0)),look:V(-170,10,56)},flag:{pos:V(-19,-3).add(new THREE.Vector3(0,1.4,0)),look:V(-12.2,-13,7)},river:{pos:V(10,-60).add(new THREE.Vector3(0,16,0)),look:V(35,-220,10)},high:{pos:new THREE.Vector3(-70,75,-60),look:V(0,40)}}};
 // ---- a mission's placements: [x,z], [x,z,y] or a named spot of the map
 const spots={...G.spots,tower:[G.TOWER.x,G.TOWER.z]};
 const xz=a=>{const p=typeof a==='string'?spots[a]:a;if(!p)throw new Error('no spot called '+a+' on this map');return p},at=a=>V(...xz(a));
 const facing=o=>({pos:at(o.at),yaw:o.look?look(...xz(o.at).slice(0,2),...o.look):0});
 const pick=(k,id)=>{const f=fixed[k].find(f=>f.id===id);if(!f)throw new Error('no '+id+' among the '+k+' of this map');return f};
 const layout=m=>{const o={playerSpawn:facing(m.spawn),extraction:{pos:at(m.exit||m.spawn.at)},goals:{},
   enemySpawns:(m.enemies||[]).map(e=>({id:e.id,...facing(e),type:e.type,patrol:e.patrol?[e.at,...e.patrol].map(at):[]})),
   reinforcementSpawns:(m.reinforcements?.from||[]).map(facing),reinforcementKinds:m.reinforcements?.kinds||null,rally:null,
   alarms:(m.alarms||[]).map(id=>pick('alarms',id)),cages:Object.entries(m.captives||{}).map(([id,who])=>({...pick('cages',id),who})),
   ammoCrates:(m.ammo||[]).map(at),medkits:(m.medkits||[]).map(at),explosives:(m.barrels||[]).map(b=>({id:b.id,pos:at(b.at)})),intel:(m.papers||[]).map(p=>({id:p.id,pos:at(p.at)}))};
  const place=a=>a==='flag'?fixed.flag.pos:a==='exit'?o.extraction.pos:a?at(a):null;if(m.reinforcements?.rally)o.rally=place(m.reinforcements.rally);
  for(const g of m.objectives)o.goals[g.id]=place(g.at);return o};
 return{fixed,layout}}
