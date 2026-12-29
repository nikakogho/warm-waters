// Arc positions on straight approaches. The station branch shares the start
// of the main route around Freedom Square. Do not paint that surface twice.
const stripes=[
 [101,326,467,533,604,876,993,1116,1217,1302,1444,1483,1571,1642,1740,1802,1904,2094,2170,2210,2355,2453,2510,2616,2684,2761],
 [149,260,307,392,432,501,576,639,713,765,834,945,1009,1201]
];
function locate(road,s){
 let left=s;
 for(let i=1;i<road.length;i++){
  const [x,z]=road[i-1],[u,v]=road[i],l=Math.hypot(u-x,v-z);
  if(l<1e-6)continue;
  if(left>l){left-=l;continue}
  const dx=(u-x)/l,dz=(v-z)/l;
  return {x:x+left*dx,z:z+left*dz,dx,dz}
 }
}
export function crossings(roads){
 const result=[];
 for(const [route,line] of roads.entries())for(const s of stripes[route]){
  const p=locate(line,s);
  if(p)result.push({...p,route,s})
 }
 return result
}

// Leave shop doors, the garage bay, dispatch boards, chapter markers and
// patrols clear. Check the complete road network, including adjacent bends.
const reserve=[[68,138,499,508,591,723,758,780,896,1600,1665,1820,2670,2861,2901],[979,1185,1214]];
export function streetFixtures(roads,distance){
 const result=[];
 function place(route,s,side,kind){
  if(reserve[route].some(d=>Math.abs(d-s)<8))return;
  const p=locate(roads[route],s);
  if(!p)return;
  const {dx,dz}=p,x=p.x-dz*side*14.3,z=p.z+dx*side*14.3;
  if(distance(x,z)<14||z>-228||result.some(a=>Math.hypot(a.x-x,a.z-z)<7))return;
  // Local +Z looks back towards the street, local +X follows the kerb.
  result.push({route,s,kind,x,z,yaw:Math.atan2(dz*side,-dx*side)})
 }
 for(const {route,s} of crossings(roads)){
  for(const side of [-1,1])place(route,s-side*3,side,'crossing')
 }
 for(const [route,line] of roads.entries()){
  for(let s=route?107:62;locate(line,s);s+=26){
   const side=((s-(route?107:62))/26)%2?1:-1;
   place(route,s,side,'lamp');
   if(s%3===0)place(route,s+10,-side,'bench')
  }
 }
 return result
}

import {L} from '../world/textures.js';
const iron=0x273d40;
export function bench(B){
 for(const x of [-.68,.68]){
  B.box(x,-.21,0,.1,.64,.42,L.metal,iron);
  B.box(x,.43,-.21,.07,.47,.06,L.metal,iron)
 }
 for(const z of [-.18,0,.18])B.box(0,.43,z,1.75,.063,.16,L.woodTrim,0xb37642);
 for(const y of [.61,.79])B.box(0,y,-.16,1.75,.15,.055,L.woodTrim,0xcd9458)
}
function lantern(B){
 B.lathe(0,0,0,[[.18,-.13],[.16,.49],[.084,.62],[.063,4.02],[.18,4.16]],6,L.metal,iron);
 // Switchable bulbs are instanced by weather.js.
 B.lathe(0,4.68,0,[[.33,0],[.07,.19],[0,.33]],6,L.metal,iron);
 B.with(1,()=>{
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3,dx=Math.cos(a),dz=Math.sin(a);
   const edge=(r,h,t)=>[dx*r-dz*t,h,dz*r+dx*t];
   B.quad(edge(.182,4.15,.016),edge(.182,4.15,-.016),edge(.294,4.69,-.016),edge(.294,4.69,.016),L.metal,iron)
  }
 })
}
export function dressPavement(B,C,roads,distance,ground){
 // Terrain-only callers supply a quad sink and omit 3D prop builders.
 const lamps=[];
 if(!B.at||!C.cyl)return lamps;
 for(const {kind,x,z,yaw} of streetFixtures(roads,distance)){
  const y=ground(x,z);
  if(kind==='bench'){
   C.box('metal',x,y-.12,z,1.75,1.01,.55,yaw);
   B.at(x,y,z,yaw,()=>bench(B))
  }else{
   C.cyl('metal',x,y-.12,z,.16,4.26,6,.075,false);
   lamps.push(Object.assign([x,y+4.42,z],{yaw}));
   B.at(x,y,z,yaw,()=>{lantern(B);if(kind==='crossing')sign(B)})
  }
 }
 return lamps
}

// A blue pedestrian sign faces approaching right-hand traffic. A single
// inset face carries the white triangle and a simple walking pictogram.
function sign(B){
 B.at(.125,2.44,0,Math.PI/2,()=>{
  B.box(0,0,0,.82,.82,.057,L.concrete,0xdce4de);
  const q=(a,b,c,d,color,z)=>B.quad(...[a,b,c,d].map(([x,y])=>[x,y,z]),L.concrete,color);
  q([-.38,.03],[.38,.03],[.38,.79],[-.38,.79],0x1567e9,.032);
  q([-.36,.10],[.36,.10],[0,.73],[0,.73],0xfffceb,.036);
  B.with(1,()=>{
   const ink=(...args)=>q(...args,0x182333,.04);
   ink([-.008,.51],[.057,.51],[.057,.574],[-.008,.574]);
   ink([-.06,.305],[0,.32],[.046,.492],[-.016,.49]);
   ink([-.16,.18],[-.107,.18],[.005,.32],[-.05,.336]);
   ink([.045,.18],[.101,.18],[-.016,.36],[-.05,.32]);
   ink([-.12,.34],[-.094,.33],[.003,.475],[-.01,.49]);
   ink([.102,.36],[.12,.38],[.03,.485],[.01,.47]);
   for(const x of [-.21,-.07,.07,.21])ink([x-.046,.122],[x+.046,.122],[x+.046,.15],[x-.046,.15])
  })
 })
}

// Keep stripes flush with the grade even on the station climb. Each
// crossing has separate stop lines for the two directions of travel.
export function paintCrossings(B,roads,ground){
 const sites=crossings(roads);
 for(const {x,z,dx,dz} of sites){
  const p=(t,r)=>{
   const a=x+t*dx-r*dz,b=z+t*dz+r*dx;
   return [a,ground(a,b)+.022,b]
  };
  function stripe(t,u,r,v,color){
   B.quad(p(t,r),p(t,v),p(u,v),p(u,r),L.concrete,color)
  }
  for(let i=-10;i<10;i++){
   const r=(i+.5)*.95;
   stripe(-1.75,1.75,r-.245,r+.245,i%3?0xfffffe:0xf3f4f0)
  }
  for(const sign of [-1,1])for(let j=0;j<3;j++){
   const t=-3.3*sign,r=sign*(1.65+j*3);
   stripe(t-.17,t+.17,r-1.5,r+1.5,0xfffefa)
  }
 }
 return sites
}
