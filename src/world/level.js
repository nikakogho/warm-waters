// Gameplay layout: every marker other systems need. Coordinates are x,z on the real map; y comes from the ground or a named deck.
import * as THREE from 'three';
export function level(G){const V=(x,z,y)=>new THREE.Vector3(x,y??G.ground(x,z),z),P=(...a)=>a.map(p=>V(...p));
 const look=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z));
 const E=(id,x,z,type,tx,tz,...patrol)=>({id,pos:V(x,z),yaw:look(x,z,tx,tz),type,patrol:patrol.length?P([x,z],...patrol):[]});
 const enemySpawns=[
  E('north1',-27.5,-31.5,'rifleman',-12,-20,[-27.5,-24.5]),
  E('north2',G.TOWER.x,G.TOWER.z,'rifleman',-18,-60),
  E('east1',33.5,-16,'rifleman',60,6,[41.5,-12],[23.5,-16]),
  E('flagHeavy',-15.5,-9,'heavy',-16,-40),
  E('officer',-15.5,4,'officer',-10,20,[-14,16],[-15,-3]),
  E('square1',11.5,-18,'rifleman',9,-14,[-13,8],[-12.5,22]),
  E('cageGuard',-13.5,37,'rifleman',-10,20,[-13.4,29.8],[-13.5,43]),
  E('southHeavy',-10.5,51,'heavy',6,70,[3,52.5],[-12,46]),
  E('sniper',...G.spots.sniper,'sniper',0,60),
  E('roof',...G.spots.roofA,'rifleman',-14,10,G.spots.roofB),
  E('street1',-43,24,'rifleman',-43,60,[-43,4],[-47,52]),
  E('street2',-59,81,'rifleman',-75,102,[-73,100],[-53,65]),
  E('chreli',2.5,78,'rifleman',6,100,[-2,63],[14.5,103]),
  E('east2',33.5,20,'rifleman',50,10,[24.5,23],[39.5,14]),
  E('parkGuard',2.5,-37,'rifleman',4,-60,[3.5,-43],[-17,-46])];
 const boxZone=(x,z,w,d,h=1.7)=>{const y=G.ground(x,z);return new THREE.Box3(new THREE.Vector3(x-w/2,y-1.2,z-d/2),new THREE.Vector3(x+w/2,y+h,z+d/2))};
 const sp=[-118.7,21.2];
  const W=(x,z,h)=>V(x,z).add(new THREE.Vector3(0,h,0));G.ziplines.push({from:W(-120.6,17.6,2.3),to:W(-31.5,-27.4,2.4)});
 return{
  playerSpawn:{pos:V(...sp),yaw:look(...sp,-2,8)},extraction:{pos:V(-9.5,14)},flag:{pos:V(-12.2,-13)},enemySpawns,
  reinforcementSpawns:[[-20,-86,-18,-40],[-18.5,-82,-18,-40],[112,45,60,6],[108,42,60,6],[-126,120.5,-80,112]].map(([x,z,a,b])=>({pos:V(x,z),yaw:look(x,z,a,b)})),
  alarms:[{id:'alarmNorth',pos:V(-19.6,-24),yaw:Math.PI/2},{id:'alarmSouth',pos:V(-15.3,46),yaw:Math.PI/2}],
  ammoCrates:P([-18.6,-1.5],[-8.2,41.5],G.spots.roofAmmo,[-49.3,63.5],[-120.5,24.5]),medkits:P([-18.4,14.6],[5.8,60.5],[-45.6,32],[1,-24.8],[-96,149.6]),
  explosives:[{id:'fuel0',pos:V(-11,-26)},{id:'fuel1',pos:V(-9.8,33)},{id:'fuel2',pos:V(24,-9.4)},{id:'fuel3',pos:V(-19.2,-51)},{id:'fuel4',pos:V(-8,57)}],
  intel:[{id:'map',pos:V(-16.9,6.4)},{id:'roster',pos:V(...G.spots.roofIntel)},{id:'letter',pos:V(-90,145.3)},{id:'orders',pos:V(-44.8,44.4)},{id:'ledger',pos:V(12.6,99.2)}],
  cages:[{id:'c0',pos:V(-16.5,31.5),yaw:-Math.PI/2},{id:'c1',pos:V(-16.5,35.5),yaw:-Math.PI/2},{id:'c2',pos:V(.5,-31.5),yaw:Math.PI/2}],
  cover:(G.coverPts||[]).map(([x,z,nx,nz,y])=>({pos:V(x,z,y),normal:new THREE.Vector3(nx,0,nz)})),hideZones:(G.hides||[]).map(h=>boxZone(...h)),climbs:G.climbs||[],ziplines:G.ziplines||[],
  cineAnchors:{cage:{pos:V(-12,36.5).add(new THREE.Vector3(0,1.6,0)),look:V(-16.5,33)},balconies:{pos:V(-45,48).add(new THREE.Vector3(0,3,0)),look:V(-49,72)},overlook:{pos:V(-121,19.6).add(new THREE.Vector3(0,1.7,0)),look:V(4,4)},domes:{pos:V(-4,-6).add(new THREE.Vector3(0,7,0)),look:V(16,14)},chreli:{pos:V(18,86).add(new THREE.Vector3(0,5,0)),look:V(0,90,8)},square:{pos:V(-14,30).add(new THREE.Vector3(0,1.6,0)),look:V(-14,-10)},church:{pos:V(-122,34).add(new THREE.Vector3(0,3,0)),look:V(-145,26,56)},gorge:{pos:V(-105,147).add(new THREE.Vector3(0,2,0)),look:V(-153,149,18)},mosque:{pos:V(-40,66).add(new THREE.Vector3(0,14,0)),look:V(-60,104,24)},fortress:{pos:V(-60,-30).add(new THREE.Vector3(0,30,0)),look:V(-170,10,56)},flag:{pos:V(-19,-3).add(new THREE.Vector3(0,1.4,0)),look:V(-12.2,-13,7)},river:{pos:V(10,-60).add(new THREE.Vector3(0,16,0)),look:V(35,-220,10)},high:{pos:new THREE.Vector3(-70,75,-60),look:V(0,40)}}}}
