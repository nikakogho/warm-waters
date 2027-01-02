// Zero-MB city & military compound dressing using multi-LOD scanned props already shipped in assets/props/.
// Purely visual instanced placements via G.scan (zero collision or nav-mesh footprint changes).
import {along} from './survey-sites.js';
import {reserves} from '../world/frontage-data.js';
import {rng} from '../world/geo.js';

const R_MANHOLE=55,R_AIRCON=85,R_BOX=55,R_UTIL=70,R_GEN=95,R_CRATE=85,R_LIGHT=90;

export function dressScannedCity(G,u){
 const scan=G?.scan;
 if(!scan?.put)return {manholes:0,aircons:0,powerBoxes:0,utilityBoxes:0,generators:0,crates:0,lights:0};
 const counts={manholes:0,aircons:0,powerBoxes:0,utilityBoxes:0,generators:0,crates:0,lights:0};
 const compoundLights=[],compoundGenerators=[];
 const addGen=(kind,site,idx,lx,lz,ry,scale=1)=>{
  const g=site.at(lx,lz);
  if(put('portable_generator',g.x,g.y,g.z,ry,scale,{range:R_GEN})){
   counts.generators++;
   compoundGenerators.push({id:`${kind}-${site.id}-gen-${idx}`,kind,siteId:site.id,district:site.district,
    pos:[g.x,g.y,g.z],yaw:ry})
  }
 };
 const addLight=(kind,site,idx,lx,lz,lh,ry)=>{
  const p=site.at(lx,lz,lh);
  if(put('security_light',p.x,p.y,p.z,ry,kind==='base'?1.1:kind==='prison'?1.05:1,{range:R_LIGHT})){
   counts.lights++;
   compoundLights.push({id:`${kind}-${site.id}-light-${idx}`,kind,siteId:site.id,district:site.district,
    pos:[p.x,p.y,p.z],dir:[Math.sin(ry),Math.cos(ry)],yaw:ry})
  }
 };
 const R=rng(202701);
 const H=u.ground;
 const put=(id,x,y,z,ry,s,o)=>{
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))return false;
  scan.put(id,x,y,z,ry,s,o);
  return true
 };

 // 1. Flush cast-iron water manhole covers on Rustaveli/Freedom/Vera pavement aprons (d = 10.6 m, outside driving lane).
 const placedManholes=[];
 for(const road of u.roads||[]){
  const length=road.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-road[i][0],z-road[i][1]),0);
  let idx=0;
  for(let at=38;at<length-24;at+=46){
   const side=(idx++%2)?1:-1;
   const [x,z]=along(road,at,side*10.6);
   if(z>-240)continue;
   if(u.distance(x,z)<10.2||u.distance(x,z)>12.8)continue;
   if(reserves.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+3))continue;
   if(placedManholes.some(([a,b])=>(a-x)**2+(b-z)**2<196))continue;
   const [x2,z2]=along(road,Math.min(length,at+2),side*10.6);
   const yaw=Math.atan2(x2-x,z2-z);
   const y=H(x,z);
   if(put('water_manhole_cover',x,y+.002,z,yaw,1,{range:R_MANHOLE,shadow:false})){
    placedManholes.push([x,z]);
    counts.manholes++
   }
  }
 }

 // 2. Modern Tbilisi facade AC units (2nd/3rd storeys), wall-mounted electrical boxes and tucked corner utility cabinets.
 const placedBoxes=[];
 const footprints=u.footprintsSurvey||[];
 for(const [seed,n,,poly] of footprints){
  const ys=poly.map(([x,z])=>H(x,z));
  const yMax=Math.max(...ys),top=yMax+3.2*n;
  for(let i=0;i<poly.length;i++){
   const [x,z]=poly[i],[u2,v2]=poly[(i+1)%poly.length];
   const dx=u2-x,dz=v2-z,width=Math.hypot(dx,dz);
   if(width<5.2)continue;
   const cx=(x+u2)/2,cz=(z+v2)/2,d=u.distance(cx,cz);
   if(d>=26)continue;
   const nx=-dz/width,nz=dx/width;
   // Only street-facing facade edges whose outward normal points toward the road.
   if(u.distance(cx+nx,cz+nz)>=d-.45)continue;
   const ry=Math.atan2(nx,nz);
   const edgeHash=((seed*73+i*19)>>>0)%100;

   // Upper-storey AC compressors: seated flush on 2nd/3rd floors (zero ground/door obstruction).
   if(n>=2&&edgeHash<52){
    const slots=width>=13?2:1;
    for(let s=0;s<slots;s++){
     const t=slots===1?(.22+(edgeHash%17)/30):(s===0?.24:.76);
     const ax=x+dx*t+nx*.22,az=z+dz*t+nz*.22;
     const g=H(x+dx*t,z+dz*t);
     const floorStep=(n>=3&&((edgeHash+s)%3===0))?6.65:3.55;
     const ay=g+floorStep;
     if(ay>top-1.15)continue;
     const piece=((seed+i+s)%3===0)?'rusted':'unit$';
     if(put('exterior_aircon_unit',ax,ay,az,ry,.92,{piece,range:R_AIRCON})){
      counts.aircons++
     }
    }
   }

   // Wall-mounted breaker panel near building corner (1.05 m from edge start so doorways stay clear).
   if(width>=7&&edgeHash%4===1){
    const t=1.05/width;
    const px=x+dx*t+nx*.16,pz=z+dz*t+nz*.16;
    if(u.distance(px,pz)>14.2&&!placedBoxes.some(([a,b])=>(a-px)**2+(b-pz)**2<100)){
     const py=H(x+dx*t,z+dz*t)+1.48;
     if(put('power_box_01',px,py,pz,ry,.9,{range:R_BOX})){
      placedBoxes.push([px,pz]);
      counts.powerBoxes++
     }
    }
   }

   // Freestanding utility cabinet tucked right against the wall corner off the main footpath.
   if(width>=9&&edgeHash%7===2){
    const t=(width-.85)/width;
    const ux=x+dx*t+nx*.24,uz=z+dz*t+nz*.24;
    if(u.distance(ux,uz)>14.8&&!placedBoxes.some(([a,b])=>(a-ux)**2+(b-uz)**2<225)){
     const uy=H(ux,uz);
     if(put('utility_box_01',ux,uy,uz,ry,.95,{range:R_UTIL})){
      placedBoxes.push([ux,uz]);
      counts.utilityBoxes++
     }
    }
   }
  }
 }

 // 3. Military Forts (5 sites): generator beside power/comms console, military crates beside cargo pallet, wall-mounted security floodlights.
 for(const t of u.forts||[]){
  addGen('fort',t,0,12.85,-2.85,t.yaw,1);
  const crate=t.at(10.1,1.0);
  if(put('old_military_crate',crate.x,crate.y,crate.z,t.yaw+.15,.95,{range:R_CRATE}))counts.crates++;
  const box=t.at(10.5,-6.82,1.48);
  if(put('power_box_01',box.x,box.y,box.z,t.yaw,.9,{range:R_BOX}))counts.powerBoxes++;
  [[-12,-6.82,2.08,t.yaw],[12,-6.82,2.08,t.yaw],[-18.82,-4,2.12,t.yaw+Math.PI/2],[18.82,-4,2.12,t.yaw-Math.PI/2]].forEach(([lx,lz,lh,ry],i)=>addLight('fort',t,i,lx,lz,lh,ry))
 }

 // 4. Prisons (6 sites): field generator next to the breaker cabinet, military crate near requisition depot, tower & gate security lights.
 for(const t of u.prisons||[]){
  addGen('prison',t,0,-17.4,4.0,t.yaw,1.05);
  const crate=t.at(-11.2,21.0);
  if(put('old_military_crate',crate.x,crate.y,crate.z,t.yaw+.12,.95,{range:R_CRATE}))counts.crates++;
  const box=t.at(-24.8,-22.85,1.55);
  if(put('power_box_01',box.x,box.y,box.z,t.yaw,.9,{range:R_BOX}))counts.powerBoxes++;
  [[26,22.92,2.9,t.yaw+Math.PI],[-26,-22.92,2.9,t.yaw],[0,29.65,4.55,t.yaw+Math.PI]].forEach(([lx,lz,lh,ry],i)=>addLight('prison',t,i,lx,lz,lh,ry))
 }

 // 5. Military Bases (6 sites): generators at inner gate & lookout, military crates, and gatehouse floodlights.
 for(const t of u.bases||[]){
  [[5.2,26.2,t.yaw],[44.2,47.6,t.yaw-Math.PI/2]].forEach(([gx,gz,ry],i)=>addGen('base',t,i,gx,gz,ry,1.05));
  const crate=t.at(-7.5,26.1);
  if(put('old_military_crate',crate.x,crate.y,crate.z,t.yaw+.08,1,{range:R_CRATE}))counts.crates++;
  [[-4.2,53.58,4.85,t.yaw+Math.PI],[4.2,53.58,4.85,t.yaw+Math.PI],[0,26.68,4.35,t.yaw+Math.PI]].forEach(([lx,lz,lh,ry],i)=>addLight('base',t,i,lx,lz,lh,ry))
 }

 u.scannedDressing=counts;
 u.compoundLights=compoundLights;
 u.compoundGenerators=compoundGenerators;
 return counts
}
