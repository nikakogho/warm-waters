// Data Guluas approach, then west on Betlemi. Also used by route validation.
export const CITY_ROAD=[
 [-99,-1],[-109.6,-14.1],[-123.3,-27.1],[-132.5,-38.6],[-142.4,-54.5],
 [-150.2,-71],[-151.7,-76.7],[-152.6,-87],[-160.7,-90],[-177.9,-92.8],
 [-209.2,-104.1],[-214,-102.6],[-241.9,-114.9],[-252.5,-120.5],
 [-265,-125.7],[-273.4,-126.1],[-294.3,-123.3],[-312.5,-124],
 [-323.4,-126.9],[-339.7,-134.3],[-367,-138.9]
];

// Two independent approaches meet the north side of the terrain.
export const WEST_APPROACH=[CITY_ROAD.at(-1),[-372.2,-142.2],[-388.6,-156.4],[-399.2,-172.4],[-405,-180]];
export const EAST_APPROACH=[CITY_ROAD[7],[-137.3,-121.2],[-129,-134.8],[-160.7,-164.8],[-150,-180]];
export const CITY_LANES=[CITY_ROAD,WEST_APPROACH,EAST_APPROACH];

// The survey narrows to a 2.8 m lane between 842 and 1297. In the city
// only, set back the handful of facing corners. Joined buildings share
// points, so key them by surveyed coordinates to keep party walls closed.
const setbacks=new Map([
 ['-376.5,-143.8',[-376.5,-142.8]],
 ['-140.3,-147',[-138.9,-147.7]],
 ['-133.6,-124.7',[-132.6,-124.1]],
 ['-140.1,-47.2',[-140.7,-46.9]],
 ['-178.7,-91',[-178.7,-90.4]],
 ['-187.6,-94.4',[-187.6,-93.4]],
 ['-194.9,-97.3',[-194.9,-96.3]],
 ['-219.2,-103.2',[-219.2,-102.2]],
 ['-207.7,-105.5',[-207.7,-106.2]],
 ['-199.7,-102.4',[-199.7,-103.4]],
 ['-182.1,-95.4',[-182.1,-97]],
 ['-177.3,-94.9',[-177.3,-95.6]]
]);
export function widenStreet(geo){
 for(const id of [1302,1297,1296,1279,842,844,1183,828,829]){
  const b=geo.buildings[id];
  b.poly=b.poly.map(p=>setbacks.get(p.join(','))||p);
 }
}

// Flatten short rises at street junctions without moving the larger hill.
// Only the carriageway is filtered. Keep the house plinths and steps intact.
export function gradeRoad({H,x0,z0,ix,smooth,lerp}){
 const weights=new Map();
 for(const lane of CITY_LANES)for(let i=1;i<lane.length;i++){
  const [a,b]=lane[i-1],[c,d]=lane[i],dx=c-a,dz=d-b;
  for(let z=Math.floor(Math.min(b,d))-4;z<=Math.max(b,d)+4;z++)
   for(let x=Math.floor(Math.min(a,c))-4;x<=Math.max(a,c)+4;x++){
    if(z<=z0)continue;
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    const w=1-smooth(1.8,4,Math.hypot(x-a-t*dx,z-b-t*dz)),q=ix(x-x0,z-z0);
    // The eastern lane drops a metre in one mesh cell at the turn.
    // Regrade to the adjoining junctions, feathering into the sidewalks.
    if(lane===EAST_APPROACH&&i===1&&w>0&&z<=b&&z>=d)
     H[q]=lerp(H[q],lerp(11.2,1.86,t),w);
    if(w>0)weights.set(q,Math.max(weights.get(q)||0,w));
   }
 }
 const previous=H.slice(),stride=ix(0,1);
 for(let pass=0;pass<9;pass++){
  for(const q of weights.keys())previous[q]=H[q];
  for(const [q,w] of weights){
   const mean=(previous[q-1]+previous[q+1]+previous[q-stride]+previous[q+stride])/4;
   H[q]=lerp(previous[q],mean,.7*w);
  }
 }
}

// Houses centred outside the play area that reach into it: world/index.js makes them solid, world/far.js draws them.
// Past the old northern edge the city has streets and houses of its own, and far.js leaves the surveyed footprints there out
// (`extended`, the same rule). They must not be solid either: they stood unseen across the road from Betlemi to Freedom Square.
export const replaced=(map,[x,z],survey)=>!!map.city&&z<map.fx.z0&&(survey||x>=map.fx.x0&&x<=map.fx.x1);
export function edgeHouses(blds,map,play,survey){
 const [x0,x1,z0,z1]=map.lid,inside=(x,z)=>x>x0&&x<x1&&z>z0&&z<z1;
 return blds.filter(b=>!play(b)&&!replaced(map,b.c,survey)&&b.poly.some((p,i)=>{
  const q=b.poly[(i+1)%b.poly.length];
  return [0,.25,.5,.75].some(t=>inside(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t))
 }))
}
