// The new tower occupies part of OSM hotel way 1299930496. Its driveway and
// forecourt are authored, in the same east/south frame as the Royal Bath.
import {Vector3} from 'three';
import {along} from './survey-sites.js';
import {compoundAccess} from './prison-access.js';
import {buildHotel} from './hotel-architecture.js';
import {L,sizeOf} from '../world/textures.js';

const half=26,front=35,width=6;
const amber=0xc99e53,stone=0xb6ac9c,ink=0x41484a;
export function iveriaAccess(roads,roadHeight,profile){
 const x=-1430,y=38.25,z=-1752,[a,b]=along(roads[0],2072.5,11);
 const yaw=Math.atan2(a-x,b-z),c=Math.cos(yaw),s=Math.sin(yaw);
 const at=(m,n,h=0)=>new Vector3(x+m*c+n*s,y+h,z-m*s+n*c);
 const local=(X,Z)=>[(X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c];
 const inside=(X,Z,pad=0)=>{
  const [m,n]=local(X,Z);
  return Math.abs(m)<=22+pad&&Math.abs(n)<=12+pad
 };
 const site={id:'iveria',district:'vera',x,y,z,yaw,at,local,inside,approach:new Vector3(a,roadHeight(a,b),b),
  entry:at(0,12.8),parking:[-18,-14,14,18].map(m=>at(m,30))};
 // Match the street grade along the last few metres. The rest of the
 // causeway follows a single pitch, with raised stone on either edge.
 function grade(site,ground,m,n,end){
  const p=at(m,n),q=at(m,end);
  const h=ground(q.x,q.z)+.055;
  return Math.max(ground(p.x,p.z)+.055,y+(h-y)*(n-front)/(end-front))
 }
 const access=compoundAccess([site],{HALF:half,FRONT:front,WIDTH:width,LEFT:-22,RIGHT:22,grade,pave});
 return {site,...access,build:(B,C)=>access.build(B,C,profile)}
}

// Cut every strip on the same diagonal as the collision slab, including
// where the camber of the street changes at the mouth of the driveway.
function pave(B,site,point,p,q){
 const seam=x=>{
  const t=(x+width)/(2*width);
  return [point(x,q.n,q.l+t*(q.r-q.l)),point(x,q.n+t*(p.n-q.n),q.l+t*(p.r-q.l)),point(x,p.n,p.l+t*(p.r-p.l))]
 };
 function strip(a,b,layer,color){
  const l=seam(a),r=seam(b),m=sizeOf(layer);
  const quad=(...points)=>B.quad(...points,layer,color,{uv:points.flatMap(([x,,z])=>{
   const [i,j]=site.local(x,z);
   return [i/m,-j/m]
  })});
  quad(l[0],r[0],r[1],l[1]);
  quad(l[1],r[1],r[2],l[2])
 }
 strip(-6,-3.7,L.pavers,stone);strip(-3.7,-3.55,L.paint,amber);
 strip(-3.55,3.55,L.asphalt,0xb2aeaa);
 strip(3.55,3.7,L.paint,amber);strip(3.7,6,L.pavers,stone)
}

export function buildIveriaSite(B,C,u,scene,mats){
 u.iveriaAccess.build(B,C);
 const s=u.iveria,{at,y,yaw}=s;
 const deck=[[-half,half],[half,half],[half,-half],[-half,-half]].map(([x,z])=>at(x,z));
 C.walls('stone',deck.map(p=>[p.x,p.z]),y-18,y);
 C.quad('stone',...deck.map(p=>p.toArray()));
 B.at(s.x,0,s.z,yaw,()=>{
  B.box(0,y-18,0,52,18,52,L.ashlar,0x907d68,{top:L.pavers,topColor:0xd0c7b1,ao:.44});
  const curb=(x,z,w,d)=>{
   const p=at(x,z);
   C.box('stone',p.x,y-.04,p.z,w,1.3,d,yaw);
   B.box(x,y,z,w,1.26,d,L.ashlar,stone,{top:L.metalWorn,topColor:ink,ao:.55})
  };
  curb(0,-25.8,52,.4);
  for(const k of [-1,1]){
   curb(25.8*k,0,.4,51.2);
   curb(23.8*k,25.8,3.6,.4);
   // A pair of waiting benches face the turning court.
   const seat=at(17*k,17);
   C.box('wood',seat.x,y,seat.z,4,.45,.72,yaw);
   B.box(17*k,y,17,4,.38,.72,L.ashlar,stone);
   for(const d of [-.27,-.09,.09,.27])B.box(17*k,y+.38,17+d,4,.07,.16,L.woodTrim,0x945f38);
   for(const x of [12,16,20])B.box(x*k,y+.012,30,.11,.018,6,L.paint,0xf3e2b9);
   B.box(16*k,y+.012,33,8,.018,.11,L.paint,0xf3e2b9);
   for(const x of [14,18]){
    B.box(x*k,y+.01,32.5,2.1,.14,.22,L.concrete,ink);
    for(const j of [-1,1])B.box(x*k+j*.67,y+.151,32.5,.33,.013,.22,L.paint,amber)
   }
   for(const z of [18,32]){
    const x=10*k,p=at(x,z);
    C.box('metal',p.x,p.y,p.z,.26,4.8,.26,yaw);
    B.box(x,y,z,.26,4.8,.26,L.metalWorn,ink);
    B.box(x,y+4,z,.34,.69,.34,L.paint,0xffe8ba,{em:.93});
    B.box(x,y+4.69,z,.46,.12,.46,L.metalWorn,ink)
   }
  }
  // Reflectors on the inside of the approach parapets, high enough
  // to mark the drive even when the parked cars are out of view.
  for(let n=42;n<115;n+=12)for(const k of [-1,1]){
   const p=at(k*5.9,n),h=u.iveriaAccess.ground(p.x,p.z);
   B.box(k*5.97,h+.65,n,.08,.15,.62,L.paint,0xffdb8f,{em:.86})
  }
  buildHotel(B,C,s,scene,mats)
 });
 // Earlier worlds ended at the street parapet. Keep every legal save
 // intact, including the occupied lift. Rescue below-grade saves only.
 const resume=u.resumePosition;
 u.resumePosition=(pos,version)=>{
  const p=resume?.(pos,version)??pos;
  if(p[1]<s.y-.25&&s.inside(p[0],p[2],1))return at(0,14,.04).toArray();
  return p
 };
 return s
}
