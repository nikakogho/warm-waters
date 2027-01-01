import {resumeWalkup} from './sadarbazo.js';
import {bypassCollision,bypassLanding} from './bypass-resume.js';
import {covered,landing,shell} from './doorsteps.js';
import {portals,pointAt,stationShell} from '../metro/entrances.js';
import {R} from '../player/motor.js';

// Earlier surveys had no cityLayout field. Their walkable strips now include
// five new solids. Test the solid footprints as a capsule can start entirely
// inside a building, with no triangle touching it. Preserve legal doorways.
const overlaps=(x,z,w,d)=>Math.max(0,Math.abs(x)-w/2)**2+Math.max(0,Math.abs(z)-d/2)**2<R*R;
function inRotunda(x,z,r,n){
 // Fold the offset onto the nearest polygon edge of Colliders.cyl.
 const half=Math.PI/n,t=Math.atan2(z,x);
 const a=t-(Math.floor(t/(2*half))+.5)*2*half;
 const len=Math.hypot(x,z);
 return Math.max(0,len*Math.cos(a)-r*Math.cos(half))**2+
  Math.max(0,len*Math.abs(Math.sin(a))-r*Math.sin(half))**2<R*R
}
export function installSurveyResume(u){
 u.layoutVersion=u.walkups?.some(s=>s.v>=15)?15:u.northHomes?.length?14:u.walkups?.length?13:u.quay?11:10;
 u.bypassBlocked=bypassCollision(u);
 u.resumePosition=(pos,version)=>{
  if(u.subsurface)pos=u.subsurface.resume(pos);
  if(!(version>=14))pos=u.northResume?.(pos)??pos;
  if(!(version>=15))pos=resumeWalkup(u.walkups,pos,version);
  const [x,y,z]=pos;
  if(z>=-180&&u.quay&&!(version>=11))return u.quay.resume(pos);
  if(version>=10||z>=-180)return pos;
  const pavement=([a,b])=>[a,u.ground(a,b)+.04,b];
  const service=u.serviceResume?.(x,y,z,R,1.8);
  if(service)return pavement(service);
  if(version>=9)return pos;
  if(u.bypassBlocked(x,y,z,R,1.8))return pavement(bypassLanding(u,x,z));
  if(version>=8)return pos;
  const park=u.veraResume?.(x,z);
  if(park)return pavement(park);
  if(version>=7)return pos;
  const hotel=u.hotelResume?.(x,z);
  if(hotel)return pavement(hotel);
  if(version>=6)return pos;
  const court=u.courtResume?.(x,z);
  if(court)return pavement(court);
  if(version>=5)return pos;
  const exit=u.fortResume?.(x,z);
  if(exit)return pavement(exit);
  if(version>=4)return pos;
  // The new house occupies a lawn accessible in v3. Keep the old gate
  // passage legal and move former lawn saves out of new walls and stairs.
  if(u.kitchen?.inside(x,z)){
   const gate=landing(u,'cups');
   if(gate.local({x,z})[1]<-3.55&&y<gate.y+7)return pavement(gate.at(0,1.15))
  }
  if(version!=null)return pos;
  for(const id of covered){
   const [a,b]=u.chapters[id];
   if(Math.hypot(x-a,z-b)>5)continue;
   const door=landing(u,id),[side,depth]=door.local({x,z});
   let blocked=false;
   shell((cx,cy,cz,w,h,d)=>{
    const base=door.y+cy;
    if(y<base+h&&y+1.8>base&&overlaps(side-cx,depth-cz,w,d))blocked=true
   });
   if(blocked)return pavement(door.at(0,1.15))
  }
  for(const [i,s] of portals.entries()){
   if(Math.hypot(x-s.x,z-s.z)>18)continue;
   let blocked=false;
   stationShell({
    box(_,a,b,c,w,h,d,yaw){
     const co=Math.cos(yaw),si=Math.sin(yaw);
     if(y<b+h&&y+1.8>b&&overlaps((x-a)*co-(z-c)*si,(x-a)*si+(z-c)*co,w,d))blocked=true
    },
    cyl(_,a,b,c,r,h,n){
     if(y<b+h&&y+1.8>b&&inRotunda(x-a,z-c,r,n))blocked=true
    }
   },s,i,u.ground(s.x,s.z));
   if(blocked)return pavement(pointAt(s,1.4))
  }
  return pos
 }
}
