// Underground infiltration breach connecting West Clinic (Vera, Store north wall at -1697,-1754)
// directly into Vera Military Base's (base-vera) under-yard works tunnel at local (-29, 55.9).
// Offers three parallel ways through a single underground lock chamber north-west of West Clinic:
//   - south  (z=-1780): security pass (vera tier 1, quiet infiltration)
//   - centre (z=-1792): structural blast bulkhead (explosive breach)
//   - north  (z=-1804): inside escape latch (one-way bolt drawn from the Vera Base side)
import {L} from '../world/textures.js';
import {baseSites} from './base-sites.js';
import {gallery,onLine,plateSheet} from './subsurface-kit.js';

const amber=0xe1a54b,red=0xb7543d,teal=0x40978d,iron=0x414846;

export function buildVeraBreach(B,C,u,{gate,legs,room,passage}){
 if(!u?.lines?.length)return {gates:[],where:()=>false,bind(){}};
 const vb=baseSites(u).find(b=>b.id==='vera');
 if(!vb)return {gates:[],where:()=>false,bind(){}};

 const y0=25,y1=vb.y-4.4; // 20.6 m: exact floor of Vera Military Base's under-yard works tunnel
 const startLeg=legs.length;

 // Clinic Store north portal (-1697,-1754,26) -> west manifold (-1713) -> 3 parallel E-W lock lanes -> east manifold (-1697, base side).
 const stub=room(-1697,-1768,y0);
 const westS=room(-1713,-1768,y0),westM=room(-1713,-1780,y0),westN=room(-1713,-1792,y0),westTop=room(-1713,-1804,y0);
 const eastM=room(-1697,-1780,y0),eastN=room(-1697,-1792,y0),eastTop=room(-1697,-1804,y0);

 passage({x:-1697,z:-1754,y:26},stub,teal);
 passage(stub,westS,teal);
 passage(westS,westM,amber);
 passage(westM,eastM,amber);
 passage(westM,westN,red);passage(westN,eastN,red);passage(eastM,eastN,red);
 passage(westN,westTop,teal);passage(westTop,eastTop,teal);passage(eastN,eastTop,teal);

 // Smooth underground gallery following the solid ground ridge north from eastTop (-1697,-1806,25)
 // squarely into Vera Military Base's +Z works tunnel portal at local (-29, 55.9), floor y = 20.6 m.
 const joinPt=vb.at(-29,55.9,-4.4);
 const prePt=vb.at(-29,60.0,-4.4);
 const inDir=joinPt.clone().sub(prePt).normalize(); // points -localZ into Vera Base's tunnel
 const line=[
  [-1697,-1806,y0],
  [-1697,-1848,22.2],
  [-1668,-1910,18.0],
  [-1636,-1968,15.8],
  [-1620,-1984,17.2],
  [-1620,-2002,19.2],
  [prePt.x,prePt.z,y1],
  [joinPt.x,joinPt.z,y1]
 ];
 eastTop.ports.push(-2);
 gallery(B,C,legs,line,[0,-1],[inDir.x,inDir.z],red);
 for(let i=startLeg;i<legs.length;i++)legs[i].breach=true;

 // Watertight steel portal collar sealing the 4.0 x 2.95 m gallery onto the
 // 2.8 x 2.60 m Vera Base under-yard tunnel mouth at local z = 55.9.
 const header=vb.at(-29,56.04,-1.8);
 B.box(header.x,header.y,header.z,4.16,.40,.28,L.metalWorn,iron,{ry:vb.yaw,skip:''});
 C.box('metal',header.x,header.y,header.z,4.16,.40,.28,vb.yaw);
 for(const s of [-1,1]){
  const cheek=vb.at(-29+s*1.74,56.04,-4.4);
  B.box(cheek.x,cheek.y,cheek.z,.68,2.60,.28,L.metalWorn,iron,{ry:vb.yaw,skip:''});
  C.box('metal',cheek.x,cheek.y,cheek.z,.68,2.60,.28,vb.yaw);
  B.box(cheek.x,cheek.y+1.25,cheek.z,.70,.16,.31,L.paint,red,{ry:vb.yaw,skip:''})
 }

 const opt={branch:'vera-breach',y:y0,district:'vera',tier:1};
 const gates=[
  gate(B,C,-1780,'card',amber,{...opt,x:-1705}),
  gate(B,C,-1792,'blast',red,{...opt,x:-1705}),
  gate(B,C,-1804,'oneway',teal,{...opt,x:-1705})
 ];

 const box=(a,b)=>a>=-1715&&a<=-1695&&b>=-1806&&b<=-1754;
 const where=(a,b)=>box(a,b)||onLine(line,a,b);

 function bind(scene){
  const sheet=plateSheet([
   ['ვერას სამხედრო ბაზა','VERA BASE   /   WORKS'],
   ['დასავლეთის კლინიკა','WEST CLINIC   /   VERA'],
   ['ბარათი','PASS   /   VERA 01'],
   ['ასაფეთქებელი','BREACH   /   CHARGES'],
   ['ჩამკეტი','LATCH   /   BASE SIDE']
  ],i=>[i===3?'#754422':i===0?'#5c2d24':'#195653','#eeddb2']);
  if(!sheet)return;
  const right=Math.PI/2;
  // Sign mounted on the Store-facing lintel pointing north toward Vera Military Base.
  sheet.face(0,-1697,26+2.64,-1753.72,0,2.3);
  // Signs over each of the three parallel breach doors (both sides).
  for(const d of [-1,1]){
   sheet.face(2,-1705+d*.23,y0+2.60,-1780,d*right,1.78);
   sheet.face(3,-1705+d*.23,y0+2.60,-1792,d*right,1.78);
   sheet.face(4,-1705+d*.23,y0+2.60,-1804,d*right,1.78)
  }
  // Return sign above the base-side portal facing into Vera Base's under-yard tunnel (-localZ).
  const back=vb.at(-29,55.86,-2.08);
  sheet.face(1,back.x,back.y,back.z,vb.yaw+Math.PI,2.4);
  sheet.hang(scene,'Vera base breach signs')
 }

 return {gates,where,line,joinPt,prePt,bind}
}
