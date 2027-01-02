// Underground infiltration breach connecting the Relay No. 6 service spine (spur -821,-710)
// directly into Liberty Detention Yard's (prison-liberty) under-yard works tunnel at local (-20, 31.9).
// Offers three parallel ways through a single underground lock chamber under the prison approach:
//   - south  (z=-710): security pass (liberty tier 1, quiet infiltration)
//   - centre (z=-698): structural blast bulkhead (explosive breach)
//   - north  (z=-686): inside escape latch (one-way bolt drawn from the prison side)
import {L} from '../world/textures.js';
import {prisonSites} from './prison-sites.js';
import {gallery,onLine,plateSheet} from './subsurface-kit.js';

const amber=0xe1a54b,red=0xb7543d,teal=0x40978d,iron=0x414846;

export function buildBreach(B,C,u,{gate,legs,room,passage},spur){
 if(!u?.lines?.length)return {gates:[],where:()=>false,bind(){}};
 const lp=prisonSites(u).find(p=>p.id==='liberty');
 if(!lp)return {gates:[],where:()=>false,bind(){}};

 const y0=15,y1=lp.y-4.4; // 18.6 m: exact floor of Liberty Prison's under-yard service tunnel
 const forkW=room(-811,-710,y0),forkE=room(-795,-710,y0);
 const midW=room(-811,-698,y0),midE=room(-795,-698,y0);
 const northW=room(-811,-686,y0),northE=room(-795,-686,y0);

 // Connect Relay spur (-821,-710,15) east into the 3-lane lock chamber (all under defined street/apron ground).
 passage(spur,forkW,red);
 passage(forkW,forkE,amber);
 passage(forkW,midW,red);passage(midW,midE,red);passage(midE,forkE,red);
 passage(midW,northW,teal);passage(northW,northE,teal);passage(northE,midE,teal);

 // Smooth climbing gallery from forkE's east port (-793,-710,15) squarely into Liberty Prison's
 // +Z works tunnel portal at local (-20, 31.9), floor y = 18.6 m.
 const joinPt=lp.at(-20,31.9,-4.4);
 const prePt=lp.at(-20,35.4,-4.4);
 const inDir=joinPt.clone().sub(prePt).normalize(); // points -localZ into Liberty Prison's tunnel
 const line=[
  [-793,-710,y0],
  [prePt.x,prePt.z,y1],
  [joinPt.x,joinPt.z,y1]
 ];
 forkE.ports.push(1);
 gallery(B,C,legs,line,[1,0],[inDir.x,inDir.z],red);

 // Watertight steel portal collar sealing the 4.0 x 2.95 m service gallery onto the
 // 2.8 x 2.60 m Liberty Prison under-yard tunnel mouth at local z = 31.9.
 const header=lp.at(-20,32.04,-1.8);
 B.box(header.x,header.y,header.z,4.16,.40,.28,L.metalWorn,iron,{ry:lp.yaw,skip:''});
 C.box('metal',header.x,header.y,header.z,4.16,.40,.28,lp.yaw);
 for(const s of [-1,1]){
  const cheek=lp.at(-20+s*1.74,32.04,-4.4);
  B.box(cheek.x,cheek.y,cheek.z,.68,2.60,.28,L.metalWorn,iron,{ry:lp.yaw,skip:''});
  C.box('metal',cheek.x,cheek.y,cheek.z,.68,2.60,.28,lp.yaw);
  B.box(cheek.x,cheek.y+1.25,cheek.z,.70,.16,.31,L.paint,red,{ry:lp.yaw,skip:''})
 }

 const opt={branch:'breach',y:y0,district:'liberty',tier:1};
 const gates=[
  gate(B,C,-710,'card',amber,{...opt,x:-803}),
  gate(B,C,-698,'blast',red,{...opt,x:-803}),
  gate(B,C,-686,'oneway',teal,{...opt,x:-803})
 ];

 const box=(a,b)=>a>=-823&&a<=-793&&b>=-712&&b<=-684;
 const where=(a,b)=>box(a,b)||onLine(line,a,b);

 function bind(scene){
  const sheet=plateSheet([
   ['თავისუფლების ციხე','LIBERTY PRISON   /   WORKS'],
   ['კავშირგაბმულობა','RELAY No. 6   /   FREEDOM SQ'],
   ['ბარათი','PASS   /   LIBERTY 01'],
   ['ასაფეთქებელი','BREACH   /   CHARGES'],
   ['ჩამკეტი','LATCH   /   PRISON SIDE']
  ],i=>[i===3?'#754422':i===0?'#5c2d24':'#195653','#eeddb2']);
  if(!sheet)return;
  const right=Math.PI/2;
  // Sign on the east entrance of Relay spur pointing toward Liberty Prison.
  sheet.face(0,-819.02,y0+2.58,-710,-right,2.6);
  // Signs over each of the three parallel breach doors (both sides).
  for(const d of [-1,1]){
   sheet.face(2,-803+d*.23,y0+2.60,-710,d*right,1.78);
   sheet.face(3,-803+d*.23,y0+2.60,-698,d*right,1.78);
   sheet.face(4,-803+d*.23,y0+2.60,-686,d*right,1.78)
  }
  // Return sign above the prison-side portal facing into Liberty Prison's tunnel (-localZ).
  const back=lp.at(-20,31.86,-2.08);
  sheet.face(1,back.x,back.y,back.z,lp.yaw+Math.PI,2.4);
  sheet.hang(scene,'Prison breach signs')
 }

 return {gates,where,line,joinPt,prePt,bind}
}
