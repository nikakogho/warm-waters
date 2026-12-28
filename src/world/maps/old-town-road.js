// Data Guluas approach, then west on Betlemi. Also used by route validation.
export const CITY_ROAD=[
 [-99,-1],[-109.6,-14.1],[-123.3,-27.1],[-132.5,-38.6],[-142.4,-54.5],
 [-150.2,-71],[-151.7,-76.7],[-152.6,-87],[-160.7,-90],[-177.9,-92.8],
 [-209.2,-104.1],[-214,-102.6],[-241.9,-114.9],[-252.5,-120.5],
 [-265,-125.7],[-273.4,-126.1],[-294.3,-123.3],[-312.5,-124],
 [-323.4,-126.9],[-339.7,-134.3],[-367,-138.9]
];

// The survey narrows to a 2.8 m lane between 842 and 1297. In the city
// only, set back the handful of facing corners. Joined buildings share
// points, so key them by surveyed coordinates to keep party walls closed.
const setbacks=new Map([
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
 for(const id of [1302,1297,1296,1279,842,844]){
  const b=geo.buildings[id];
  b.poly=b.poly.map(p=>setbacks.get(p.join(','))||p);
 }
}

// Flatten short rises at street junctions without moving the larger hill.
// Only the carriageway is filtered. Keep the house plinths and steps intact.
export function gradeRoad({H,x0,z0,ix,smooth,lerp}){
 const weights=new Map();
 for(let i=1;i<CITY_ROAD.length;i++){
  const [a,b]=CITY_ROAD[i-1],[c,d]=CITY_ROAD[i],dx=c-a,dz=d-b;
  for(let z=Math.floor(Math.min(b,d))-4;z<=Math.max(b,d)+4;z++)
   for(let x=Math.floor(Math.min(a,c))-4;x<=Math.max(a,c)+4;x++){
    const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    const w=1-smooth(1.8,4,Math.hypot(x-a-t*dx,z-b-t*dz)),q=ix(x-x0,z-z0);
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
