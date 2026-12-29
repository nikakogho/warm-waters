// The parcel travels on the existing truck. Locate its rear door on the
// actual road samples and keep the bag on the right-hand pavement. Nothing
// here owns movement, vehicle state, the troop manifest or road reservations.
import {Vector3} from 'three';
import {postDistrict} from './territories.js';

export function parcelTransit(g){
 const city=g.city,transport=city.life?.transport,truck=transport?.truck;
 const road=truck?.road,u=g.world.uptown;
 if(!u?.survey||!road)return {truck,pickup:()=>null,drop:()=>null,hold:()=>false};
 const {pts,length,step}=road;
 const forward=s=>(s-truck.s+length)%length;
 const stops=new Map();
 function curbs(q){
  const id=q.post||q.id;
  if(stops.has(id))return stops.get(id);
  const choices=[];
  for(let i=0;i<pts.length;i++){
   const cab=pts[i];
   if(Math.abs(cab.x-q.x)>25||Math.abs(cab.z-q.z)>25||cab.v<9)continue;
   const before=pts[(i+pts.length-5)%pts.length],after=pts[(i+4)%pts.length];
   if(before.v<9||after.v<9)continue;
   const dx=after.x-before.x,dz=after.z-before.z,n=Math.hypot(dx,dz);
   const x=cab.x-(3.44*dx+5.7*dz)/n,z=cab.z+(5.7*dx-3.44*dz)/n;
   const distance=Math.hypot(x-q.x,z-q.z);
   if(distance>14)continue;
   // Keep the bag three metres beyond the stationary guard, clear of the
   // relief beat. At forts line up with the central gap in the roadblocks.
   const dir=q.post&&dx*q.dx+dz*q.dz<0?-1:1;
   const score=q.post?Math.abs(dir*((x-q.x)*q.dx+(z-q.z)*q.dz)-3):distance;
   if(q.post&&score>1)continue;
   const index=dir<0?1:0;
   if(choices[index]?.score<=score)continue;
   const y=g.world.groundAt(x,z);
   if(!Number.isFinite(y))continue;
   const district=q.post?postDistrict(id):q.district;
   choices[index]={score,site:{id,district,x,y,z,s:i*step,distance,pos:new Vector3(x,y,z)}}
  }
  const list=choices.filter(Boolean).map(c=>c.site);
  stops.set(id,list);
  return list
 }
 function pickup(post,observer){
  const q=city.posts?.approaches?.find(a=>a.post===post);
  if(!q)return null;
  const stops=curbs(q);
  // Keep a witnessed confiscation on the sentry's side, even when a
  // vehicle on the opposite carriageway would arrive earlier.
  if(observer&&stops.length)return stops.reduce((a,b)=>
   a.pos.distanceToSquared(observer)<=b.pos.distanceToSquared(observer)?a:b);
  let best=null,wait=Infinity;
  for(const site of stops){
   const d=forward(site.s);
   // If a call comes too late to brake, use the other side of the post.
   if(d>=truck.speed**2/34&&d<wait){best=site;wait=d}
  }
  return best
 }
 function drop(pos,excludedDistrict){
  if(!Number.isFinite(pos?.x)||!Number.isFinite(pos?.z))return null;
  let best=null,wait=Infinity;
  for(const f of city.forts?.sites||[]){
   if(f.captured||f.district===excludedDistrict)continue;
   // Only direct curb access. The distant relief stops serving the prison
   // and barracks require a walk far longer than a loading window.
   for(const site of curbs(f)){
    const d=forward(site.s);
    if(d>=80&&d<wait&&Math.hypot(site.x-pos.x,site.z-pos.z)>45){best=site;wait=d}
   }
  }
  return best
 }
 let live=null,cool=0,time=0;
 function release(){
  if(live){cool=live.last+20;live=null}
  return false
 }
 function hold(site,dt){
  if(!(dt>0))return false;
  time=Math.max(time+dt,g.time||0);
  if(live&&(site?.s!==live.s||time-live.last>.4||time>=live.end))release();
  if(!site||!Number.isFinite(site.s)||truck.captured||truck.wreck||truck.driverOut||
     transport.manifest.length||transport.stop!=null||transport.arrived)return release();
  if(time<cool)return false;
  const d=forward(site.s),gap=d>length/2?d-length:d;
  // life.drive brakes at 17 m/s². Refresh a short pulse, never clear a
  // longer combat or obstruction stop belonging to another system.
  const margin=live ? .8 : .2;
  if(gap<-.8||gap>truck.speed**2/34+margin)return release();
  const cab=pts[Math.round(site.s/step)%pts.length];
  if(!cab||truck.mesh.position.distanceToSquared(cab)>5**2)return release();
  const fort=city.forts?.sites?.find(f=>f.id===site.id);
  if(fort?.captured||(!fort&&!city.posts?.approaches?.some(a=>a.post===site.id)))return release();
  if(!live)live={s:site.s,end:time+(fort?18:13)};
  live.last=time;truck.stop=Math.max(truck.stop,.14);
  return truck.speed<.2&&Math.abs(gap)<.8&&truck.mesh.position.distanceToSquared(cab)<1.25**2
 }
 return {truck,pickup,drop,hold}
}
