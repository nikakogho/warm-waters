import {Vector3} from 'three';
import {L} from '../world/textures.js';
import {roadHeight} from './ribbon.js';

// The same solid roof polygons as frontage.js. Paired fire escapes give
// the player a way out without dropping onto the patrol below.
const routes=[
 ['prison',59234,[[0,.63],[3,.61]]],
 ['barracks',30127,[[2,.65],[4,.43]]]
];

export function roofEntry(G,B,u){
 G.climbs??=[];
 for(const [site,seed,ends] of routes){
  const [,n,,poly]=u.footprintsSurvey.find(([id])=>id===seed);
  const roof=Math.max(...poly.map(([x,z])=>u.ground(x,z)??roadHeight(x,z)))+3.2*n;
  for(const [edge,t] of ends){
   const [ax,az]=poly[edge],[bx,bz]=poly[edge+1];
   const x=ax+(bx-ax)*t,z=az+(bz-az)*t;
   const normal=new Vector3(az-bz,0,bx-ax).normalize();
   const point=(across,y,out=.23)=>new Vector3(x+normal.x*out+normal.z*across,y,z+normal.z*out-normal.x*across);
   const bottom=point(0,0,.78),top=point(0,roof,-.96);
   const base=bottom.y=u.ground(bottom.x,bottom.z);
   const end=roof+.86,step=.32,first=point(0,base+.32);
   const bar=(a,b,r,color=0x5a605c)=>B.beam(a.toArray(),b.toArray(),r,r,L.metalWorn,color);
   // Close the rail ends. The player sees these elbow joints at eye level.
   const rail=(a,b)=>B.beam(a.toArray(),b.toArray(),.052,.052,L.paint,0xedb14d,{caps:true});
   for(const side of [-.24,.24]){
    bar(point(side,base-.08),point(side,roof),.052);
    rail(point(side,roof),point(side,end-.085));
    rail(point(side,end-.11),point(side,end,.12));
    rail(point(side,end,.138),point(side,end,-.158));
    rail(point(side,end,-.14),point(side,end-.11,-.25));
    rail(point(side,end-.085,-.25),point(side,roof,-.25));
    for(let y=base+.38;y<roof;y+=2.2)bar(point(side,y,-.02),point(side,y),.048)
   }
   for(let y=first.y;y<end;y+=step)
    bar(point(-.24,y),point(.24,y),.037,y<base+1.1||y>roof-.18?0xedb14d:0x98988b);
   G.climbs.push({roofSite:site,normal,bottom,top,hold:point(0,base,.65),surface:'metal',rungs:{first,step,end}})
  }
 }
}
