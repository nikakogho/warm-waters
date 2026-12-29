import {CatmullRomCurve3,Vector3} from 'three';
import {along} from './survey-sites.js';

// Patrols only: a point of the lane beside c, with a and b ten metres before and after it. Fillet the inside of a sharp junction, independent
// of the variable spacing of the survey points. The outside keeps its full distance: filleted as well, a truck came round the
// bend in the middle of the road and stood nose to nose with whoever came the other way.
function inLane(a,b,c,side,r){
 const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
 const inside=((c[0]-a[0])*(b[1]-c[1])-(c[1]-a[1])*(b[0]-c[0]))*side>0;
 const k=(inside?Math.max(3.6,r-(20-l)*.95):r)*side/l,m=inside?1:0;
 return [c[0]+m*((a[0]+b[0])*.25-c[0]*.5)-dz*k,c[1]+m*((a[1]+b[1])*.25-c[1]*.5)+dx*k]
}

// One continuous route. Leave Freedom Square for Vera, return uphill to
// the funicular road, then loop down to the southern checkpoint. The truck
// and its escort share exactly the same distance frame including all bends.
export function supplyRoad(world){
 const [avenue,hill]=world.uptown.roads;
 const join=avenue.findIndex(([x,z])=>x===hill[0][0]&&z===hill[0][1]);
 if(join<1)throw Error('Missing Freedom Square junction');
 const controls=[],r=5.4;
 const add=([x,z])=>controls.push(new Vector3(x,0,z));
 const push=(line,stop)=>{
  const section=(d,side)=>{
   const a=along(line,d-10),b=along(line,d+10),c=along(line,d);
   const dx=b[0]-a[0],dz=b[1]-a[1],k=Math.max(3.6,r-(20-Math.hypot(dx,dz))*.95)*side/Math.hypot(dx,dz);
   // Fillet the inside of sharp junctions. Keep the offset independent
   // of the variable spacing of the original survey points.
   return [(a[0]+b[0]+2*c[0])*.25-dz*k,(a[1]+b[1]+2*c[1])*.25+dx*k]
  };
  const n=Math.round((stop-13)/6),at=i=>13+i*(stop-13)/n;
  for(let i=controls.length&&line!==hill?2:0;i<=n;i++)add(section(at(i),1));
  const a=section(stop,1),b=section(stop,-1);
  for(let i=1;i<6;i++){
   const t=i*Math.PI/6,c=Math.cos(t),s=Math.sin(t);
   add([(a[0]+b[0]+(a[0]-b[0])*c+(a[1]-b[1])*s)/2,
        (a[1]+b[1]+(a[1]-b[1])*c-(a[0]-b[0])*s)/2])
  }
  for(let i=n;i>=(line===hill?4:0);i--)add(section(at(i),-1))
 };
 push(avenue.slice(join),1873);
 push(hill,949);
 push(avenue.slice(0,join+1).reverse(),270);
 return ring(world,controls)
}
// Smooth in arc-length space. Near a tight bend the inside controls
// bunch up and could otherwise make the cab double back within a metre.
function ring(world,controls){
 const seed=new CatmullRomCurve3(controls,true,'centripetal');
 seed.arcLengthDivisions=controls.length*10;
 const span=seed.getLength(),count=Math.round(span);
 let track=Array.from({length:count},(_,i)=>seed.getPointAt(i/count));
 for(let pass=0;pass<2;pass++)track=track.map((p,i)=>{
  const q=new Vector3();
  for(let j=-6;j<=6;j++)q.add(track[(i+j+count)%count]);
  return q.multiplyScalar(1/13)
 });
 const curve=new CatmullRomCurve3(track,true,'centripetal');
 curve.arcLengthDivisions=controls.length*10;
 const length=curve.getLength(),n=Math.round(length/1.5),step=length/n;
 const pts=Array.from({length:n},(_,i)=>{
  const v=curve.getPointAt(i/n);
  v.y=world.groundAt(v.x,v.z);v.v=10.5;
  return v
 });
 for(let i=0;i<n;i++){
  const p=pts[i],a=pts[(i+n-3)%n],b=pts[(i+3)%n];
  const dot=(p.x-a.x)*(b.x-p.x)+(p.z-a.z)*(b.z-p.z);
  if(dot<.99*Math.hypot(p.x-a.x,p.z-a.z)*Math.hypot(b.x-p.x,b.z-p.z))
   for(let j=-4;j<=2;j++)pts[(i+n+j)%n].v=5.4
 }
 return {length,step,pts}
}

// A round for patrols that stay in one district: out between two places on a road and back on the other side.
export function patrolLoop(world,line,from,to,r=5.2){
 const controls=[],n=Math.round((to-from)/6);
 const lane=(d,side)=>{
  const a=along(line,d-10),b=along(line,d+10),c=along(line,d);
  return inLane(a,b,c,side,r)
 };
 const add=([x,z])=>controls.push(new Vector3(x,0,z));
 const turn=(d,side)=>{
  const a=lane(d,side),b=lane(d,-side);
  for(let i=1;i<6;i++){
   const c=Math.cos(i*Math.PI/6),s=Math.sin(i*Math.PI/6);
   add([(a[0]+b[0]+(a[0]-b[0])*c+(a[1]-b[1])*s)/2,(a[1]+b[1]+(a[1]-b[1])*c-(a[0]-b[0])*s)/2])
  }
 };
 for(let i=0;i<=n;i++)add(lane(from+i*(to-from)/n,1));
 turn(to,1);
 for(let i=n;i>=0;i--)add(lane(from+i*(to-from)/n,-1));
 turn(from,-1);
 return ring(world,controls)
}

// Migrate a distance on the old Rustaveli-only ring to the matching lane.
// Only used when reading unversioned saves and locating the original formation.
export function projectDistance(from,to,s){
 const t=s/from.step,i=Math.floor(t),n=from.pts.length;
 const p=from.pts[i%n].clone().lerp(from.pts[(i+1)%n],t-i);
 let best=Infinity,arc=0;
 for(let j=0;j<to.pts.length;j++){
  const a=to.pts[j],b=to.pts[(j+1)%to.pts.length];
  const dx=b.x-a.x,dz=b.z-a.z;
  const f=Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));
  const dist=(p.x-a.x-f*dx)**2+(p.z-a.z-f*dz)**2;
  if(dist<best){best=dist;arc=(j+f)*to.step}
 }
 return arc%to.length
}
