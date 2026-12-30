// Abano Street, the two grassy verges between the promenade, the street
// and the uphill footway. Static groundcover only, no cover or hide zones.
import {L} from './textures.js';
import {FX,rng} from './geo.js';
import {shade} from './batch.js';

export function abanoVerge(G,B){
 // The four branches of the small fig start just above the sloping turf.
 // Join them below the fork with a flared, low root collar.
 const fig=G.MAP?.plants.f.find(([x,z])=>Math.hypot(x+13.1,z+93.17)<.05);
 if(fig){
  const [x,z]=fig;
  B.lathe(x,G.heightAt(x,z)-.24,z,[[.33,0],[.24,.25],[.135,.49],[.023,.62]],
   7,L.bark,0xb8ad98,{ao:[.55,.74,.9,1]})
 }
 // Heights on the two triangles in a ground cell differ on steep slopes.
 // Sink both feet of each tuft into the actual rendered surface.
 function ground(x,z){
  const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j,k=G.ix(i-FX.x0,j-FX.z0);
  return G.H[k]*(1-Math.max(a,b))+G.H[k+G.nx+1]*Math.min(a,b)
    +G.H[k+(a>b?1:G.nx)]*Math.abs(a-b)
 }
 const R=rng(844),prior=B.kind,up=[0,1,0];
 B.kind='cutout';
 // Leave gaps and taper the outline. Flowers are concentrated around
 // two little planted pockets, with sparse dry blades at the edges.
 for(const [X,Z,flower] of [
  [-13.1,-93.17,1],[-13.68,-92.1],[-14.72,-91],[-15.05,-87.3],
  [-16.3,-83.7],[-15.2,-82.1],
  [-23.65,-95],[-24.4,-92.1],[-25.8,-90.8],[-24.65,-87.4],
  [-26.6,-84.3,1],[-25.74,-83.5,1]
 ]){
  for(let i=0;i<14;i++){
   const a=R()*6.283,r=Math.sqrt(R()),x=X+Math.cos(a)*r,z=Z+Math.sin(a)*r*1.75;
   if(G.roadDist(x,z)<.52||G.bldAt(x,z))continue;
   const h=.15+R()*.105+.17*(1-r),w=.21+R()*.23;
   const layer=flower&&i%3===0?L.flowers:i%4===0?L.weeds:i%7===0?L.dry:L.blades;
   const tint=shade(layer===L.flowers?0xffe3cc:0xead9a5,.66+R()*.29);
   for(let k=0;k<2;k++){
    const u=a+k*1.57,dx=w*Math.cos(u),dz=w*Math.sin(u);
    const edge=s=>[x+s*dx,ground(x+s*dx,z+s*dz)-.047,z+s*dz];
    const p=edge(-1),q=edge(1),top=([x,y,z])=>[x+.029,y+h+.047,z];
    B.card(p,q,top(q),top(p),layer,tint,{nrm:[up,up,up,up],wind:[0,0,.13,.13],ao:[.48,.48,1,1]})
   }
  }
 }
 B.kind=prior
}
