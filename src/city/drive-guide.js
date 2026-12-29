import {surveyRoute} from '../ui/directory.js';

// Feed the HUD only. Pin arrival, map icons and the walking path still use the
// actual destination. A moving convoy or report keeps its direct bearing.
export function driveGuide(g){
 const u=g.world.uptown;
 if(!u?.survey||!u.lines?.length)return ()=>null;
 // The campaign consumes a pin before the next compass draw. Remember the
 // driver's displayed destination only, so other HUD queries remain pure.
 let last=null,arrival=null;
 function reset(){last=arrival=null}
 g.bus?.on('reset',reset);
 const route=roadGuide(g,u);
 return t=>{
  const {mode,pos:p}=g.player,pin=g.city.pin;
  if(mode!=='drive'||g.vehicles?.driver?.post||t?.prompt||t?.parcel!=null||t?.incident!=null||t?.transport!=null){
   reset();return null
  }
  if(pin){
   arrival=null;
   last=t===pin&&!pin.escape&&pin.label?pin:null;
   return route(t)
  }
  if(last&&Math.hypot(last.x-p.x,last.z-p.z)<3)
   arrival={x:last.x,z:last.z,until:g.time+6,notice:last.label+' · Arrived'};
  last=null;
  if(arrival&&(g.time>=arrival.until||Math.hypot(arrival.x-p.x,arrival.z-p.z)>=25))arrival=null;
  return arrival
 }
}
function roadGuide(g,u){
 const seam=u.lines[0][0][1],cue={x:0,z:0,metres:0};
 let pin,tx,tz,originX,originZ,route=[],length=0;
 function plan(p,t){
  pin=t;tx=t.x;tz=t.z;originX=p.x;originZ=p.z;
  const points=surveyRoute(u.lines,p,t);
  route=[];length=0;
  const end=points.at(-1);
  if(!end||Math.hypot(end.x-t.x,end.z-t.z)>40)return;
  for(let i=1;i<points.length;i++){
   const {x,z}=points[i-1],dx=points[i].x-x,dz=points[i].z-z,n=Math.hypot(dx,dz);
   if(n<.001)continue;
   route.push({x,z,dx:dx/n,dz:dz/n,n,at:length});length+=n
  }
 }
 function project(p){
  let gap=Infinity,at=0;
  for(const s of route){
   const x=p.x-s.x,z=p.z-s.z,along=Math.max(0,Math.min(s.n,x*s.dx+z*s.dz));
   const d=(x-s.dx*along)**2+(z-s.dz*along)**2;
   if(d<gap){gap=d;at=s.at+along}
  }
  return gap>14**2?null:at
 }
 return t=>{
  const player=g.player,p=player.pos;
  if(t!==g.city.pin||p.z>seam||t.z>seam||u.distance(p.x,p.z)>14){
   pin=null;return null
  }
  if(pin!==t||tx!==t.x||tz!==t.z)plan(p,t);
  let at=project(p);
  // A missed turn or a drive past the start of the line merits a new route.
  // Bound retries on disconnected streets by distance travelled.
  if(at===null&&(p.x-originX)**2+(p.z-originZ)**2>14**2){
   plan(p,t);at=project(p)
  }
  if(at===null)return null;
  const remaining=length-at;
  // Don't direct a driver across a wall just because the next street doubles
  // back near the pin. Only hand off on the final approach.
  if(remaining<7||remaining<45&&Math.hypot(t.x-p.x,t.z-p.z)<35)return null;
  const ahead=at+Math.min(remaining,18+Math.min(8,Math.abs(player.speed||0)*.5));
  for(const s of route)if(s.at+s.n>=ahead-.001){
   cue.x=s.x+s.dx*(ahead-s.at);cue.z=s.z+s.dz*(ahead-s.at);
   cue.metres=remaining;return cue
  }
  return null
 }
}
