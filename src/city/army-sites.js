// Where the army stands in the occupied districts, and what is left of it in the free ones. A plan only: places, solids and
// scanned props, all known at load. src/city/army-presence.js switches them with the state of their district.
import {along} from './survey-sites.js';
import {crossings} from './pavement.js';
import {obstacles,pavementWalks} from './survey-life.js';
import {districtAt} from './occupation.js';
import {supplyRoad,patrolLoop} from './supply-road.js';
import {shape} from '../vehicles/army.js';
import {streetPose} from '../world/kit.js';

// Checkpoints across the avenues: name, road, metres along it. The first four stand between the sentries of survey-posts.js.
export const GATES=[['square',0,515],['parliament',0,1090],['camera',0,1508],['park',0,2528],['hill',1,855],['theatre',0,1776],['metro',0,2284],['climb',1,360]];
export const LANE=7.5;                      // half the width a gate closes; traffic by itself keeps inside 7
export const LEG=9.45;                     // the sign's legs stand on the road side of the kerb, clear of the walkers
const KERB=8.6,HALF=[1.49,3.82],hash=n=>Math.abs(Math.sin(n*127.1)*43758.54)%1;
const both=[-1,1];

// Rounds of the patrols: road, from, to. Each turns back inside its own district, so nothing drives into a free one.
export const ROUNDS=[['stairs',0,40,440],['liberty',0,572,905],['rustaveli',0,962,2190],['vera',0,2320,2890],['mast',1,392,949]];

export function armySites(u,busy=[]){
 const world={uptown:u,groundAt:u.ground},loops=ROUNDS.map(([district,route,from,to])=>({district,...patrolLoop(world,u.roads[route],from,to)}));
 // the sides of a carrier all along every route the army drives
 const swept=[];
 for(const {pts} of [supplyRoad(world),...loops])for(let i=0;i<pts.length;i+=2){
  const p=pts[i],q=pts[(i+1)%pts.length],l=Math.hypot(q.x-p.x,q.z-p.z),dx=(q.x-p.x)/l,dz=(q.z-p.z)/l;
  for(const a of both)for(const m of [-3.8,0,3.8])swept.push([p.x+a*1.5*dz+m*dx,p.z-a*1.5*dx+m*dz])
 }
 const cross=crossings(u.roads),mouths=(u.lanes||[]).flatMap(({points})=>[points[0],points.at(-1)]);
 const keep=obstacles(u).filter(q=>q.r!==1.6),forts=u.forts||[];   // 1.6: the sentries' own walk, on the pavement
 // the lines people walk along the paving; nothing solid may stand on them (tools/district-clearance.mjs)
 const paths=[];for(const w of pavementWalks(u))for(const r of w.pair?[.52,-.52]:[0])for(let d=0;d<=w.span;d+=.5)paths.push([w.x+r*w.dz+d*w.dx,w.z-r*w.dx+d*w.dz]);
 const lengths=u.roads.map(r=>{let l=0;for(let i=1;i<r.length;i++)l+=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]);return l});
 const gates=GATES.map(([id,route,s])=>{
  const road=u.roads[route],[x,z]=along(road,s),[a,b]=along(road,s-6),[c,d]=along(road,s+6),n=Math.hypot(c-a,d-b),dx=(c-a)/n,dz=(d-b)/n;
  // metres along the road and to its right
  const at=(m,o)=>{const [X,Z]=along(road,s+m,o);return {x:X,z:Z,y:u.ground(X,Z)}};
  return {id,route,s,x,z,y:u.ground(x,z),dx,dz,yaw:Math.atan2(dx,dz),at,district:districtAt({x,z},true),
   post:id==='square'||id==='parliament'||id==='camera'||id==='park'||id==='hill'?id:null,
   // one man at each arm, behind his sandbags
   guards:both.map(e=>({id:'gate-'+id+(e>0?'-r':'-l'),...at(-e*1.2,e*9.15),yaw:Math.atan2(dx,dz)+(e>0?0:Math.PI)}))}
 });
 const vehicles=[];
 function free(route,s,side){
  const road=u.roads[route];if(s<14||s>lengths[route]-14)return null;
  const [x,z]=along(road,s,side*KERB),a=along(road,s-3.8,side*KERB),b=along(road,s+3.8,side*KERB),n=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const h=u.ground(x,z),rise=(u.ground(...b)-u.ground(...a))/7.6;
  if(Math.abs(n-7.6)>.45||!Number.isFinite(h)||Math.abs(rise)>.16||z>-200)return null;
  if([a,b,[x,z]].some(([X,Z])=>u.distance(X,Z)<KERB-.4))return null;
  if(route===0&&busy.some(m=>Math.abs(m-s)<14))return null;
  if(cross.some(q=>Math.hypot(q.x-x,q.z-z)<Math.hypot(KERB,8.5))||mouths.some(([X,Z])=>Math.hypot(X-x,Z-z)<20))return null;
  if(keep.some(q=>Math.hypot(q.x-x,q.z-z)<(q.r??2.7)+5.6)||forts.some(f=>Math.hypot(f.x-x,f.z-z)<32))return null;
  if(vehicles.some(q=>Math.hypot(q.x-x,q.z-z)<11)||gates.some(q=>Math.abs((x-q.x)*q.dx+(z-q.z)*q.dz)<13.5&&Math.hypot(q.x-x,q.z-z)<18))return null;
  const dx=(b[0]-a[0])/n,dz=(b[1]-a[1])/n;
  if(swept.some(([X,Z])=>Math.abs((X-x)*dz-(Z-z)*dx)<HALF[0]+.1&&Math.abs((X-x)*dx+(Z-z)*dz)<HALF[1]+.1))return null;
  if(paths.some(([X,Z])=>Math.abs((X-x)*dz-(Z-z)*dx)<HALF[0]+.55&&Math.abs((X-x)*dx+(Z-z)*dz)<HALF[1]+.55))return null;
  return {x,z,y:h,yaw:Math.atan2(b[0]-a[0],b[1]-a[1])+(side>0?0:Math.PI)}
 }
 function park(id,kind,route,s,side,reach,dir=0){
  for(let d=0;d<=reach;d+=2)for(const e of dir?[dir]:both){
   const q=free(route,s+d*e,side);
   if(q){vehicles.push({...q,id:'army-'+id,kind,route,s:s+d*e,side,district:districtAt(q,true)});return}
  }
 }
 // a carrier covers one approach, a truck the other
 for(const [i,q] of gates.entries()){
  park(q.id+'-a',i%2?'truck':'apc',q.route,q.s-14,1,44,-1);
  park(q.id+'-b',i%2?'apc':'truck',q.route,q.s+14,-1,44,1)
 }
 // and between the checkpoints one left at the kerb every couple of hundred metres
 for(const [route,from,to] of [[0,560,2880],[1,60,1180]]){
  let i=0;for(let s=from;s<to;s+=170,i++)if(!gates.some(q=>q.route===route&&Math.abs(q.s-s)<70))park('kerb-'+route+'-'+s,i%3===1?'apc':'truck',route,s,i%2?1:-1,50)
 }
 // pairs on foot: a stretch of the paving behind the walkers
 const beats=[];
 function beat(id,road,s,o,n){
  const a=along(road,s,o),b=along(road,s+n,o),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
  if(z>-215||gates.some(q=>q.post&&Math.hypot(q.x-x,q.z-z)<46)||forts.some(f=>Math.hypot(f.x-x,f.z-z)<75)||Math.abs(Math.hypot(b[0]-a[0],b[1]-a[1])-n)>2)return;
  beats.push({id:'beat-'+id,district:districtAt({x,z},true),x,z,a:{x:a[0],z:a[1]},b:{x:b[0],z:b[1]}})
 }
 for(const [route,road] of u.roads.entries())for(let s=route?70:430,i=0;s<lengths[route]-60;s+=130,i++)beat(route+'-'+s,road,s,i%2?12.4:-12.4,42);
 for(const l of u.lanes||[]){
  let n=0;for(let i=1;i<l.points.length;i++)n+=Math.hypot(l.points[i][0]-l.points[i-1][0],l.points[i][1]-l.points[i-1][1]);
  for(let s=36,i=0;s<n-60;s+=110,i++)beat(l.label.toLowerCase().replace(/ /g,'-')+'-'+s,l.points,s,i%2?7.4:-7.4,38)
 }
 return {gates,vehicles,beats,loops}
}

const part=(id,state)=>'metal#door-army-'+id+'-'+state;
// Solids go by their models: one part for everything of a place that is drawn equally far, switched by `drawn` below.
function solids(q){
 q.parts=[];
 return (list,free,range,n=1)=>{
  const id=part(q.id,(free?'f':'o')+range);let p=q.parts.find(p=>p.id===id);if(!p)q.parts.push(p={id,free,range,models:[]});
  p.models.push(...list.slice(-n));return id
 }
}
// Is every model of this part on, and near enough to be drawn (scans.js)? A few metres early: a car may cover 30 m in a second.
export function drawn(p,scan,x,y,z){
 const r=p.range*Math.min(1.4,scan.k||1)-14;
 return p.models.every(m=>m.visible&&(m.x-x)**2+(m.y-y)**2+(m.z-z)**2<r*r)
}

// G.scan is missing in the probes that only want the ground
export function buildArmy(G,C,u){
 const H=u.ground,plan=u.army;plan.scan=G.scan;
 const stand=(id,x,y,z,...o)=>Object.assign(G.scan.put(id,x,y,z,...o),{id,x,y,z});
 const put=(list,id,x,z,ry=0,s=1,o={},up=0)=>{if(G.scan)list.push(stand(id,x,H(x,z)+up,z,ry,s,o))};
 for(const q of plan.vehicles){
  const apc=q.kind==='apc',model=shape(q.kind),half=model?.half||HALF,h=apc?1.9:2.9;
  q.shown=[];
  if(model&&G.scan){
   const {base,along:a,across}=streetPose(H,q.x,q.z,q.yaw,q.kind,q.y+.03,model);
   q.shown.push(stand(apc?'army_btr':'army_ural',q.x,base,q.z,q.yaw,1,{rx:-Math.atan(a),rz:Math.atan(across),range:260}))
  }
  if(q.shown.length)C.box(solids(q)(q.shown,false,260),q.x,q.y-.1,q.z,half[0]*2,h,half[1]*2,q.yaw)
 }
 for(const q of plan.gates){
  const on=q.occupied=[],off=q.free=[],solid=solids(q);
  // sandbags lie across the kerb lane, `from` towards the middle of the road and `n` bags long
  function bags(list,m,e,from,n,rows){
   const c=q.at(m,e*(from+n*.35));
   for(let r=0;r<rows;r++)for(let i=0;i<n-r%2;i++){
    const h=hash(q.s+m*3+r*7+i*13),p=q.at(m+(h-.5)*.06,e*(from+.35+(i+(r%2)*.5)*.7));
    put(list,'sandbag',p.x,p.z,q.yaw+Math.PI+(h-.5)*.18,1.14,{range:200,rz:(h-.5)*.08,sy:1.06,tint:[0xd8d2c0,0xc6bea8,0xe4decc,0xb8b098][h*4|0]},-.04+r*.15)
   }
   C.box(solid(list,list===off,200,G.scan?rows*n-(rows>>1):0),c.x,c.y-.3,c.z,n*.7,rows*.15+.35,.5,q.yaw)
  }
  for(const e of both){
   // approach side of the arm: wall, two concrete blocks and a drum
   bags(on,-e*2.7,e,7.85,3,7);
   for(const m of [5.4,7.7]){const p=q.at(-e*m,e*8);put(on,'concrete_road_barrier',p.x,p.z,q.yaw+Math.PI/2,1.27,{range:240},-.05);C.box(solid(on,false,240),p.x,p.y-.05,p.z,1.96,1.05,.5,q.yaw+Math.PI/2)}
   const d=q.at(-e*9.5,e*7.8);put(on,'barrel_03',d.x,d.z,e,.98,{range:150});C.cyl(solid(on,false,150),d.x,d.y,d.z,.31,.9,7);
   // what nobody has carried off yet
   bags(off,-e*2.7,e,8.5,2,2);
   const b=q.at(-e*6,e*9.25);put(off,'concrete_road_barrier',b.x,b.z,q.yaw+Math.PI/2+.12*e,1.27,{range:240},-.05);C.box(solid(off,true,240),b.x,b.y-.05,b.z,1.96,1.05,.5,q.yaw+Math.PI/2+.12*e);
   const t=q.at(-e*4.2,e*9.2);put(off,'old_tyre',t.x,t.z,e,1,{range:70},.08)
  }
  const light=q.at(2.4,-9.1);put(on,'portable_searchlight',light.x,light.z,q.yaw,1,{range:90});C.box(solid(on,false,90),light.x,light.y,light.z,.7,1.4,.7,q.yaw);
  // the hut stays: a guard hut, then a tea stand
  const hut=q.at(2.7,8.95);q.hut=hut;C.box('metal',hut.x,hut.y-.2,hut.z,1.6,2.9,1.6,q.yaw);
  const table=q.at(5.1,8.95);put(off,'painted_wooden_table',table.x,table.z,q.yaw+Math.PI/2,.76,{range:110});C.box(solid(off,true,110),table.x,table.y,table.z,.8,.8,1.8,q.yaw);
  for(const [m,o,r] of [[4.7,8.1,.4],[5.7,9.8,3]]){const p=q.at(m,o);put(off,'plastic_monobloc_chair_01',p.x,p.z,q.yaw+r,1,{range:90})}
  const crate=q.at(6.8,9);put(off,'wooden_crate_02',crate.x,crate.z,q.yaw,.9,{range:110});
  // the two legs of the sign over the road and the posts the arms turn on
  for(const e of both){const p=q.at(0,e*LEG),a=q.at(0,e*7.8);C.cyl('metal',p.x,p.y-.2,p.z,.14,6,5);C.box('metal',a.x,a.y-.2,a.z,.34,1.25,.34,q.yaw)}
 }
}
