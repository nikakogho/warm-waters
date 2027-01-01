// Route surveys use the Royal Bath metre frame. Preserve every junction exactly;
// the driver may round sharp corners within the union of the two road strips.
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
export function routeLines(data){
 const survey=data.routes.filter(r=>r.mode==='survey');
 const spur=data.routes.find(r=>r.start==='liberty'&&r.end==='funicular');
 const line=rs=>rs.flatMap(({steps},j)=>steps.slice(j?1:0).map(([,x,z])=>[x,z]));
 return [[[-405,-180],...line(survey)],line([spur])]
}

// The original chapter offsets constrain the grade at Rustaveli and Vera.
// Intermediate grades are authored, not sampled curb heights. The spur climbs
// westward to the funicular. This function is shared by distant facades.
export function roadHeight(x,z){
 const north=-z-180;
 const boulevard=10+12*smooth(north/440)+15*smooth((north-440)/970)
                 -28.5*smooth((north-1490)/550);
 const slope=65*smooth((-x-900)/730)*(1-smooth((north-690)/580));
 return boulevard+slope
}

import {pavementShade} from './pavement-shade.js';
import {streetRepairs,avenueWear,asphaltLight,vergeLight} from './road-surface.js';
import {buildings} from '../world/frontage-data.js';
import {streetNames} from './street-names.js';
import {lanes} from '../world/lanes-data.js';
const BUCKET=64,key=(i,j)=>i*4096+j;
export function makeSurvey(data){
 const roads=routeLines(data),lines=roads.concat(lanes.map(l=>l.points));
 const main=field(roads),local=field(lines.slice(2));
 // Keep the base 10 m kerb and 15 m paving thresholds on the avenue. Side
 // streets instead have 4.5 m of asphalt and a 5 m pavement on each side.
 const distance=(x,z)=>Math.min(main(x,z),local(x,z)+5.5);
 return {roads,lanes,lines,distance,local}
}
function field(roads){
 const bins=new Map();
 for(const points of roads)for(let n=1;n<points.length;n++){
  const [x,z]=points[n-1],[u,v]=points[n],dx=u-x,dz=v-z;
  if(dx===0&&dz===0)continue;
  const seg={x,z,dx,dz,k:1/(dx*dx+dz*dz)};
  // One extra bucket per side. Empty bins are also fast negative nav queries.
  for(let i=Math.floor(Math.min(x,u)/BUCKET)-1;i<=Math.floor(Math.max(x,u)/BUCKET)+1;i++)
   for(let j=Math.floor(Math.min(z,v)/BUCKET)-1;j<=Math.floor(Math.max(z,v)/BUCKET)+1;j++){
    const q=key(i,j);
    if(!bins.has(q))bins.set(q,[]);
    bins.get(q).push(seg)
   }
 }
 // Exact for all points within 64 metres. Outside that band the returned
 // distance is a lower-detail proximity test and may be Infinity.
 function distance(x,z){
  const segs=bins.get(key(Math.floor(x/BUCKET),Math.floor(z/BUCKET)));
  if(!segs)return Infinity;
  let d=Infinity;
  for(const s of segs){
   const a=x-s.x,b=z-s.z,t=clamp((a*s.dx+b*s.dz)*s.k),u=a-s.dx*t,v=b-s.dz*t;
   d=Math.min(d,u*u+v*v)
  }
  return Math.sqrt(d)
 }
 return distance
}

import {dressPavement,paintCrossings} from './pavement.js';
import {prisonSites} from './prison-sites.js';
import {baseAccess} from './base-access.js';
import {baseSites} from './base-sites.js';
import {iveriaAccess} from './iveria-site.js';
import {prisonAccess} from './prison-access.js';
import {L,sizeOf} from '../world/textures.js';

const STEP=6,EDGE=34.17,SEAM=-180;
// Keep the recovery clamp outside the ribbon walls, including secondary roads.
export function surveyLimits(lines){
 let west=-1930,north=-2260;
 for(const line of lines)for(const [x,z] of line){
  west=Math.min(west,x-EDGE-STEP);
  north=Math.min(north,z-EDGE-STEP)
 }
 return [Math.floor(west/10)*10,Math.floor(north/10)*10]
}
// A continuous distance field avoids overlapping road quads and divergent
// normals at switchbacks. Walkable and vehicle physics share these triangles.
// Only allocate cells around the route rather than its whole bounding box.
function tiles(roads){
 const cells=new Set();
 for(const line of roads)for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[u,v]=line[i],n=Math.ceil(Math.hypot(u-x,v-z)/STEP);
  for(let j=0;j<=n;j++){
   const a=Math.floor((x+(u-x)*j/n)/STEP),b=Math.floor((z+(v-z)*j/n)/STEP);
   for(let t=b-9;t<=b+9&&t<SEAM/STEP;t++)
    for(let k=a-9;k<=a+9;k++)cells.add(key(k,t))
  }
 }
 return cells
}
function barrier(B,C,a,b,low=false){
 const left=(p,h)=>[p[0],p[1]+h,p[2]];
 const panel=(l,h,layer,color)=>B.quad(left(a,l),left(a,h),left(b,h),left(b,l),layer,color);
 // Lower parapets overlook the park and the public landmarks.
 C.quad('stone',left(a,-.4),left(a,3.6),left(b,3.6),left(b,-.4));
 panel(-.45,.94,L.ashlar,0xc7b8a7);
 if(!low)panel(.94,2.96,L.corrugated,0x697262);
}
// On straight stretches the two halves are the same wall. Drop the
// diagonal seam only when the 3D profile and parapet height agree.
function joinFence([a,b,low],[c,d,other]){
 if(low!==other||b.some((v,k)=>Math.abs(v-c[k])>1e-6))return;
 const t=Math.hypot(b[0]-a[0],b[2]-a[2])/Math.hypot(d[0]-a[0],d[2]-a[2]);
 if(t<=1&&a.every((v,k)=>Math.abs(v+t*(d[k]-v)-b[k])<1e-5))return [a,d,low]
}
// Split a triangle along a constant-distance isoline. Preserve the common
// height interpolation and UVs so shoulder and asphalt fit without z-fighting.
function split(poly,r,distance){
 const near=[],far=[];
 let a=poly.at(-1);
 for(const b of poly){
  if((a.d<r)!==(b.d<r)){
   let t=(r-a.d)/(b.d-a.d);
   // A 6 m diagonal can cross the centre of a narrow road before
   // reaching its other kerb. Straight interpolation of absolute distances
   // leaves triangular paving spikes on those diagonals. Bisect at the
   // actual boundary, preserving shared-edge height and the collision grid.
   if(distance){
    const x=a.v[0],z=a.v[2],dx=b.v[0]-x,dz=b.v[2]-z;
    let lo=a.d<r?0:1,hi=1-lo;
    for(let i=0;i<13;i++){
     const mid=(lo+hi)*.5;
     if(distance(x+mid*dx,z+mid*dz)<r)lo=mid;else hi=mid
    }
    t=(lo+hi)*.5
   }
   const p={d:r,v:a.v.map((x,i)=>x+t*(b.v[i]-x))};
   near.push(p);far.push(p)
  }
  (b.d<r?near:far).push(b);a=b
 }
 return [near,far]
}
const decks=[
 [10,L.asphalt,0xb1aaa4],
 [15,L.pavers,0xded5bc],
 [EDGE,L.grass,0xaeb590],
 [50,L.grass,0x9ea985]
];
const vistas=[[-780,-583,53],[-777,-503,40],[-1066,-956,104],[-1210,-1440,76],[-1596,-802,49],[-1885,-2259,89]];
// Survey ways 1132923058 and 523678605 enter the unmarked sett ring
// (523248533, 1314387709). The north exit stays stone through 1016915335.
// Snap the three joins to whole 6 m cells, including the short Leonidze
// spur (523491512). Keep the same clipped faces, drainage and road shade.
const setts=[10,L.pavers,0xb5bfcb,1.68];
function onSetts([x,,z]){
 return x>=-828&&x< -726&&z<=-540&&z> -648&&(x>=-804||z<=-558)
}
function surface(B,C,poly,distance,shade,fencePiece){
 const square=onSetts(poly[0].v);
 function face(p,q,r,s,i){
  const [,layer,color,m=sizeOf(layer)]=square&&i===0?setts:decks[i];
  const a=p.v,b=q.v,c=r.v,d=s.v;
  const ao=[p,q,r,s].map(v=>shade(v.v)*(i===0?asphaltLight(v):vergeLight(v,i===2)));
  B.quad(a,b,c,d,layer,color,{ao,uv:[a[0]/m,-a[2]/m,b[0]/m,-b[2]/m,c[0]/m,-c[2]/m,d[0]/m,-d[2]/m]})
 }
 function piece(points,i){
  if(points.length<3)return;
  const [a,b,c,d,e]=points;
  face(a,b,c,d||c,i);
  if(e)face(a,d,e,e,i);
  // Follow the actual clipped asphalt boundary through every junction.
  if(i===0)for(let j=0;j<points.length;j++){
   const u=points[j],v=points[(j+1)%points.length];
   if(u.d!==10||v.d!==10)continue;
   const dx=v.v[0]-u.v[0],dz=v.v[2]-u.v[2],l=Math.hypot(dx,dz);
   if(l<.04)continue;
   const k=([x,y,z],w)=>[x-dz*w/l,y+.023,z+dx*w/l];
   const left=shade(u.v)*vergeLight(u,false),right=shade(v.v)*vergeLight(v,false);
   B.quad(k(u.v,-.19),k(u.v,.18),k(v.v,.18),k(v.v,-.19),L.ashlar,0xf4e6ce,
    {ao:[left*.36,left*.74,right*.74,right*.36]})
  }
 }
 // The same grass covers both sides of the fence. Keep the contour for
 // barriers without splitting the underlying ground or duplicating its UVs.
 function fence(tri){
  const [points]=split(tri,EDGE);
  for(let j=0;j<points.length;j++){
   const u=points[j],v=points[(j+1)%points.length];
   if(u.d===EDGE&&v.d===EDGE){
    const [x,,z]=u.v;
    return [u.v,v.v,vistas.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)]
   }
  }
 }
 const min=Math.min(...poly.map(p=>p.d)),max=Math.max(...poly.map(p=>p.d));
 const i=decks.findIndex(([r])=>min<r);
 if(i<0)return;
 const [a,b,c,d]=poly;
 if(i<3)C.quad('stone',a.v,b.v,c.v,d.v);
 if(min<EDGE&&max>=EDGE){
  const first=fence([a,b,c]),last=fence([a,c,d]);
  const whole=first&&last&&(joinFence(first,last)||joinFence(last,first));
  if(whole)fencePiece(...whole);
  else{
   if(first)fencePiece(...first);
   if(last)fencePiece(...last)
  }
 }
 if(max<decks[i][0]||i>=2){face(a,b,c,d,Math.min(i,2));return}
 for(let tri of [[a,b,c],[a,c,d]]){
  for(let k=i;k<2&&tri.length;k++){
   const [inner,outer]=split(tri,decks[k][0],distance);
   piece(inner,k);tri=outer
  }
  piece(tri,2)
 }
}
// Filter completed paint and repair quads only. Preserve manhole covers,
// drainage and the random sequence of wear on the asphalt beyond the square.
function roadDetails(B){
 return {quad(a,b,c,d,layer,color,o){
  if((layer===L.asphalt||layer===L.concrete)&&(onSetts(a)||onSetts(b)||onSetts(c)||onSetts(d)))return;
  B.quad(a,b,c,d,layer,color,o)
 }}
}
function roadPaint(B,roads,ground,distance){
 const crossings=paintCrossings(B,roads,ground);
 // Short guides and edge paint follow each surveyed tangent. Leave the
 // centre open at an intersection and stop well ahead of sharp bends.
 for(const line of roads){
  let previous=0;
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[u,v]=line[i];
   const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length;
   const p=(t,r)=>{const a=x+dx*t-dz*r,b=z+dz*t+dx*r;return [a,ground(a,b)+.035,b]};
   for(let t=3-previous;t+2<length;t+=7){
    if(t<0||z+t*dz>SEAM-3||Math.hypot(x+t*dx+805,z+t*dz+578)<40)continue;
    if(crossings.some(q=>Math.hypot(q.x-x-dx*(t+1),q.z-z-dz*(t+1))<5))continue;
    B.quad(p(t,-.08),p(t+.01,.08),p(t+2,.08),p(t+2,-.08),L.concrete,0xfdfdfa)
    // Leave a 3 m strip for parked vehicles. Sample beyond the shoulder
    // as well as on it so a lane mouth or a switchback breaks the line.
    for(const side of [-1,1]){
     const clear=(s,r)=>{
      const a=x+dx*s-dz*side*r,b=z+dz*s+dx*side*r;
      return b<SEAM-4&&distance(a,b)>r-.13
     };
     if(!clear(t,7)||!clear(t+2,7)||!clear(t-1,11.4)||!clear(t+3,11.4))continue;
     const l=side*7-.075,r=side*7+.075;
     B.quad(p(t,l),p(t,r),p(t+2,r),p(t+2,l),L.concrete,0xe1dece)
    }
   }
   previous=(previous+length)%7
  }
 }
}
import {subsurfaceCut} from "./subsurface.js";
export function buildRibbon(G,B,C,mats,scene,data){
 const {roads,lanes,lines,distance}=makeSurvey(data);
 const prisons=prisonSites({roads,lanes,lines,distance,ground:roadHeight,oldGround:G.heightAt});
 const access=prisonAccess(prisons);
 const bases=baseSites({roads,lanes,lines,distance,ground:roadHeight,oldGround:G.heightAt});
 const profile=(x,z)=>z>SEAM?G.heightAt(x,z):ground(x,z)??roadHeight(x,z);
 const links=baseAccess(bases,profile),hotel=iveriaAccess(roads,roadHeight,profile);
 const barrierPiece=(a,b,low)=>barrier(B,C,a,b,low);
 const emit=(a,b,low)=>hotel.fence(a,b,low,barrierPiece);
 const baseFence=(a,b,low)=>links.fence(a,b,low,emit);
 const fencePiece=(a,b,low)=>access.fence(a,b,low,baseFence);
 const envelope=tiles(lines);
 // Flare the outer kerb beside the Kiacheli hairpin. Keep the widening
 // within the original paved deck so navigation and the boundary stay put.
 const [tx,tz]=lanes.find(l=>l.label==='Kiacheli').points[3];
 const kerb=(x,z)=>{
  const d=distance(x,z);
  if(d>=15||Math.abs(x-tx)>24||Math.abs(z-tz)>24)return d;
  return d-2.65*smooth((24-Math.hypot(x-tx,z-tz))/12)*smooth((15-d)/2)
 };
 const edge=Array.from({length:656},(_,i)=>G.heightAt(-525+i,SEAM));
 const height=(x,z)=>{
  const y=roadHeight(x,z);
  if(z<=SEAM-30)return y;
  const n=clamp((x+525)/655)*655,i=Math.floor(n),k=n-i;
  const h=edge[i]+((edge[i+1]??edge[i])-edge[i])*k;
  return y+(h-y)*smooth((z-SEAM+30)/30)
 };
 const inside=new Set(),sky=pavementShade(buildings);
 // Broaden the contact shadow under masonry without requiring decals.
 const shade=p=>{const light=sky(p);return light*(.45+.55*light)};
 const vertex=(x,z)=>{
  // Sample the first seam at old town's 1 m resolution. The next row
  // interpolates onto the coarse mesh, keeping every shared edge planar.
  const l=Math.floor(x/STEP)*STEP,t=(x-l)/STEP;
  const y=z===SEAM-STEP&&t?height(l,z)*(1-t)+height(l+STEP,z)*t:height(x,z);
  return {v:[x,y,z],d:kerb(x,z)}
 };
 for(const id of envelope){
  const i=Math.round(id/4096),x=i*STEP,z=(id-i*4096)*STEP;
  if(distance(x+STEP/2,z+STEP/2)>50)continue;
  inside.add(id);
  if(subsurfaceCut(x,z))continue;
  const w=z===SEAM-STEP?1:STEP;
  for(let j=x;j<x+STEP;j+=w){
   const a=vertex(j,z+STEP),b=vertex(j+w,z+STEP),c=vertex(j+w,z),d=vertex(j,z);
   surface(B,C,[a,b,c,d],kerb,shade,fencePiece)
  }
 }
 // Seal the former north and west map boundaries except at Betlemi.
 for(let x=-570;x<(G.quay?.start??120);x++){
  const entrance=distance(x+.5,SEAM)<EDGE&&x>=-497;
  if(entrance)continue;
  const a=vertex(x,SEAM),b=vertex(x+1,SEAM);
  if(x>=-497)fencePiece(b.v,a.v);
  else if(Math.min(a.d,b.d)<=EDGE+1)fencePiece(a.v,b.v)
 }
 function ground(x,z){
  if(z>SEAM)return;
  const i=Math.floor(x/STEP),j=Math.min(SEAM/STEP-1,Math.floor(z/STEP));
  if(!inside.has(key(i,j)))return;
  const s=(j+1)*STEP,n=j*STEP,w=s===SEAM?1:STEP,l=Math.floor(x/w)*w;
  const u=(x-l)/w,v=(s-z)/STEP;
  const a=height(l,s),c=w===1?vertex(l+w,n).v[1]:height(l+w,n);
  return u>v?a*(1-u)+height(l+w,s)*(u-v)+c*v:a*(1-v)+c*u+(w===1?vertex(l,n).v[1]:height(l,n))*(v-u)
 }
 const details=roadDetails(B);
 roadPaint(details,roads,ground,kerb);
 if(B.with)B.with(1,()=>{streetRepairs(details,lanes,ground,kerb);avenueWear(details,roads,ground,kerb)});
 const locations=Object.fromEntries(Object.entries(data.anchors).map(([k,v])=>[k,v.xz]));
 locations.mast=[-2152,-851.5];locations.cups=[-352,-160];
 access.build(B,C,profile);
 return {prisons,prisonAccess:access,bases,baseAccess:links,iveria:hotel.site,iveriaAccess:hotel,
  ground:(x,z)=>links.ground(x,z)??access.ground(x,z)??hotel.ground(x,z)??ground(x,z),quay:G.quay,roads,lanes,lines,streetName:streetNames(data,lanes),limits:surveyLimits(lines),kerb,locations,distance,navWhere:(x,z)=>z>=SEAM||distance(x,z)<18||hotel.inside(x,z),
  colliders:[],streetLamps:dressPavement(B,C,roads,distance,ground),footprints:[],update(){}}
}
