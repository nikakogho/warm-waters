import {Mesh,Vector3} from 'three';
import {modernCar,modernScan} from '../vehicles/modern.js';
import {mmcPaint} from '../vehicles/mmc-paint.js';
import {along} from './survey-sites.js';

// The boulevard has its own convoy and junction reservations. Local drivers
// turn back inside their street rather than crossing those reservations.
// Kiacheli's south end has a 149 degree hairpin. Leave it to player vehicles.
function sample(points,loop=false){
 const dist=[0];
 for(let i=1;i<points.length;i++)dist.push(dist[i-1]+points[i-1].distanceTo(points[i]));
 const length=dist.at(-1),n=Math.ceil(length/.65),step=length/n,pts=[];
 for(let j=0,i=1;j<n+(loop?0:1);j++){
  const s=j*step;
  while(i<dist.length-1&&dist[i]<s)i++;
  pts.push(points[i-1].clone().lerp(points[i],(s-dist[i-1])/(dist[i]-dist[i-1])))
 }
 return {length,pts,step}
}
function smooth(pts,r){
 return pts.map((p,i)=>{
  const out=p.clone(),n=Math.min(i,r,pts.length-1-i);
  for(let k=1;k<=n;k++)out.add(pts[i-k]).add(pts[i+k]);
  return out.multiplyScalar(1/(2*n+1))
 })
}
// Stop well short of the military supply route. The first and last 31m
// are run-out for a full U-turn between the two directions of traffic.
export function bathsCircuit(uptown,ground){
 const street=uptown.roads?.[0];
 if(!street||street.length<2)return;
 const points=Array.from({length:216},(_,i)=>along(street,i*2));
 return localCircuit({points},ground,true)
}
export function localCircuit(lane,ground,avenue=false){
 const line=sample(lane.points.map(([x,z])=>new Vector3(x,0,z)));
 const span=avenue?18:10;
 const path=smooth(smooth(line.pts,span),span);
 const start=Math.ceil((lane.label==='Kiacheli'?131:31)/line.step);
 const end=path.length-1-Math.ceil(31/line.step);
 if(end<=start+36)return;
 const side=[],other=[];
 const radius=avenue?4.4:2.58;
 for(let i=start;i<=end;i++){
  const p=path[i],dir=path[i+1].clone().sub(path[i-1]).normalize();
  const bend=path[i-13].clone().sub(p).normalize().add(path[i+13].clone().sub(p).normalize()).length();
  const d=Math.min(i-start,end-i)*line.step;
  const width=avenue?radius:Math.max(.35,1.95-bend*2.3);
  const w=radius+(width-radius)*Math.min(1,d/11);
  side.push(new Vector3(p.x-dir.z*w,0,p.z+dir.x*w));
  other.push(new Vector3(p.x+dir.z*w,0,p.z-dir.x*w))
 }
 const raw=[],turns=[];
 function half(list,i){
  raw.push(...list);
  const p=path[i],right=list.at(-1).clone().sub(p);
  const dir=new Vector3(right.z,0,-right.x);
  turns.push({entry:list.at(-1),dir:dir.clone().normalize()});
  const segments=avenue?24:16;
  for(let j=1;j<segments;j++){
   const a=j*Math.PI/segments;
   raw.push(p.clone().addScaledVector(right,Math.cos(a)).addScaledVector(dir,Math.sin(a)))
  }
 }
 half(smooth(side,avenue?8:3),end);half(smooth(other.reverse(),avenue?8:3),start);
 raw.push(raw[0]);
 const road=sample(raw,true),{pts,step}=road,n=pts.length;
 road.turns=turns;
 for(let i=0;i<n;i++){
  const p=pts[i],before=pts[(i+n-2)%n],after=pts[(i+2)%n];
  const a=Math.atan2(p.x-before.x,p.z-before.z),b=Math.atan2(after.x-p.x,after.z-p.z);
  const bend=Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))/(step*2);
  p.v=Math.min(avenue?9.4:7.6,Math.sqrt(2.75/Math.max(.01,bend)));
  p.y=ground(p.x,p.z);
  if(!Number.isFinite(p.y))return
 }
 // Brake ahead of turns. A second pass blends across the wrap point.
 for(let j=n*2-1;j>=0;j--){
  const i=j%n;
  pts[i].v=Math.min(pts[i].v,Math.sqrt(pts[(i+1)%n].v**2+step*6))
 }
 return road
}
export function appendSidecars(g,traffic){
 for(const [i,lane] of (g.world.uptown.lanes||[]).entries()){
  const road=localCircuit(lane,g.world.groundAt);
  if(!road)continue;
  // Keep stable lane IDs and driver slots. Start with the distant mesh,
  // occupant() swaps to its open shell and seated driver up close.
  const style=lane.label==='Kostava'?'coupe':lane.label==='Kirile Ukleba'?'offroader':null;
  const geo=style&&modernScan(style)&&modernCar(style,style==='coupe'?mmcPaint(1):0x95b7c9,{far:true});
  const mesh=geo?new Mesh(geo,geo.userData.material):traffic[2+i%3].mesh.clone();
  mesh.receiveShadow=true;
  mesh.name='Local car · '+lane.label;g.scene.add(mesh);
  traffic.push({mesh,i:traffic.length,id:'local-'+lane.label,dir:new Vector3(),width:.92,half:2.23,
   lane:lane.label,road,offset:road.length*((.17+i*.191)%1)})
 }
}
