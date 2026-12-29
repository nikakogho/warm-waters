// Civilian drivers and gun battles. Loud fire makes a place dangerous for a while. A driver whose own
// road leads into it stops short of it, on a straight; one who is already in it and on the way out
// keeps driving. When it has been quiet for some seconds they go on. Nothing is saved: a loaded game is calm.
//   const scare=trafficScare(bus)   scare.update(dt)   a.limit=scare.limit(a,path,traffic)
// Army vehicles are not asked. a.held is true while a driver waits, so that the army can pass him.
export const SCARE={shot:22,blast:30,single:3.5,fight:7,window:4,shots:3,ahead:64,brake:4.5,gap:3,closer:6,max:4,merge:20,height:14,behind:34};
export function trafficScare(bus){
 const zones=[];let now=0;
 function danger(pos,r,hold){
  let z=zones.find(z=>(z.x-pos.x)**2+(z.z-pos.z)**2<SCARE.merge**2&&Math.abs(z.y-pos.y)<SCARE.height);
  if(!z){
   if(zones.length>=SCARE.max)zones.splice(zones.reduce((m,q,i)=>q.until<zones[m].until?i:m,0),1);
   zones.push(z={x:pos.x,y:pos.y,z:pos.z,r,until:0,from:now,n:0})
  }
  // The place stays where the fight began, unless it moves on for good: then a new one is made.
  if(now-z.from>SCARE.window){z.from=now;z.n=0}
  z.n++;z.r=Math.max(z.r,r);
  z.until=Math.max(z.until,now+(z.n>=SCARE.shots?Math.max(hold,SCARE.fight):hold))
 }
 bus.on('shot',e=>{if(e?.pos&&!e.suppressed&&e.weapon!=='crossbow')danger(e.pos,SCARE.shot,SCARE.single)});
 // Brake for the road under fire, even if the muzzle is upstairs.
 bus.on('resistance:shot',({target})=>danger(target,SCARE.shot,SCARE.fight));
 bus.on('resistance:reply',({pos})=>danger(pos,SCARE.shot,SCARE.fight));
 bus.on('explosion',e=>{if(e?.pos)danger(e.pos,SCARE.blast,SCARE.fight)});
 const reset=()=>{zones.length=0};bus.on('reset',reset);
 // metres until he has to stand still, or Infinity
 function room(a,path){
  const n=path.pts.length,i0=Math.floor(a.s/path.step),steps=Math.ceil(SCARE.ahead/path.step),at=i=>path.pts[((i0+i)%n+n)%n];
  let best=Infinity;
  for(const z of zones){
   const p=a.mesh.position;if(Math.abs(p.y-z.y)>SCARE.height||(p.x-z.x)**2+(p.z-z.z)**2>(SCARE.ahead+z.r)**2)continue;
   const d=i=>Math.hypot(at(i).x-z.x,at(i).z-z.z),here=d(0);let enter=-1,least=here;
   for(let i=0;i<=steps;i++){const q=d(i);if(q<z.r&&enter<0)enter=i;least=Math.min(least,q)}
   if(enter<0)continue;
   // inside already: on, unless the road leads him right up to it
   if(here<z.r&&here-least<SCARE.closer)continue;
   // never wait in a bend, where he would stand across the other lane: before it, or not at all
   let stop=Math.max(0,Math.floor((enter*path.step-a.half-SCARE.gap)/path.step));
   while(stop>0&&at(stop).v<straight(path))stop--;
   if(at(stop).v<straight(path))continue;
   best=Math.min(best,Math.max(0,stop*path.step-a.s%path.step))
  }
  return best
 }
 const straight=path=>path.straight??=Math.max(...path.pts.map(p=>p.v))*.8;
 return {zones,reset,
  update(dt){now+=dt;for(let i=zones.length-1;i>=0;i--)if(zones[i].until<=now)zones.splice(i,1)},
  limit(a,path,traffic){
   if(!zones.length||a.i<2||a.wreck||a.driverOut){a.held=false;return a.limit}
   const m=room(a,path);a.held=m<Infinity&&a.speed<1;
   if(m===Infinity)return a.limit;
   // An army vehicle close behind can pass on a fast straight only. Elsewhere do not stop in front of it.
   if(a.limit<9&&traffic.some(b=>b.i<2&&!b.captured&&!b.wreck&&chases(b,a))){a.held=false;return a.limit}
   return Math.min(a.limit,m<.4?0:Math.sqrt(2*SCARE.brake*m))
  }}
}
function chases(b,a){
 const x=a.mesh.position.x-b.mesh.position.x,z=a.mesh.position.z-b.mesh.position.z,ahead=x*b.dir.x+z*b.dir.z;
 return ahead>0&&ahead<SCARE.behind&&Math.abs(x*b.dir.z-z*b.dir.x)<3&&a.dir.dot(b.dir)>.5
}
