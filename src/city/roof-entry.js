import {Vector3} from 'three';
import {L} from '../world/textures.js';
import {roadHeight} from './ribbon.js';

// The same solid roof polygons as frontage.js. Paired fire escapes give
// the player a way out without dropping onto the patrol below.
// [name, block, first corner, [edge, part of the edge, {onto, clear}]...]. Survey numbers repeat, the corner settles it.
// onto: the foot stands on that block's roof. clear: metres from wall to rungs, more where a cornice sticks out.
const routes=[
 ['prison',59234,null,[0,.63],[3,.61]],
 ['barracks',30127,null,[2,.65],[4,.43]],
 // Two tall roofs over army posts. The same ladder is the way back.
 ['rustaveli',12415,[-856.6,-912.1],[19,1/9]],   // the pier between two garage doors
 ['vera',29047,[-1782.8,-1785.5],[3,.1317]],
 // Roofs a player can jump down to but not leave: see docs/changes/roof-ladders.md
 ['off-37118',37118,[-1198.6,-1037.7],[3,.457]],
 ['off-64292',53826,null,[0,.5,{onto:64292}]],
 ['off-40683',40683,[-1699.3,-2029.3],[3,1/3,{onto:40681}]],
 ['off-40681',40681,null,[3,.5,{onto:40700,clear:.48}]],
 ['off-40700',40700,null,[0,.072]],
 // The rest of the roofs one can land on alive (tools/roof-ways.mjs finds them): back up to an open roof,
 ['off-1326',1325,[-652.5,-321.3],[1,.2,{onto:1326}]],
 ['off-23634',9144,[-1854.6,-2082.3],[6,.25,{onto:23634}]],
 ['off-40695',40682,[-1704.7,-2037],[1,.5,{onto:40695}]],
 ['off-30668',39374,[-1284.7,-1385.6],[8,.1667,{onto:30668}]],
 ['off-2245',2244,[-1579.6,-1590.8],[5,.25,{onto:2245}]],
 ['off-58109',39374,[-1284.7,-1385.6],[3,.125,{onto:58109}]],
 ['off-28791',21264,[-1898.3,-2125.6],[7,.2,{onto:28791}]],
 ['off-9138',8862,[-1906.7,-2063.4],[7,.1429,{onto:9138}]],
 ['off-53825',53826,[-1422,-874.5],[4,.3333,{onto:53825}]],
 ['off-27386',27384,[-1831.1,-1898.4],[5,.1429,{onto:27386}]],
 ['off-29049',29047,[-1782.8,-1785.5],[6,.1429,{onto:29049}]],
 ['off-13097',55805,[-864.6,-485.9],[9,.5,{onto:13097}]],
 ['off-30664',30663,[-1294.9,-1294.9],[0,.1818,{onto:30664,clear:.48}]],
 // or, where no open roof is next door, down to the street.
 ['off-57214',57214,[-671,-376.8],[3,.8]],
 ['off-18012',18012,[-1245.1,-1088.5],[1,.6667]],
 ['off-10602',10602,[-1774.1,-1967.6],[5,.5]],
 ['off-53839',53839,[-1274.9,-875.3],[4,.5]],
 ['off-21505',21505,[-1361.2,-863.2],[5,.8333]],
 ['off-32569',32569,[-1154.8,-669.4],[5,.4444]],
 ['off-53827',53827,[-1387.9,-841.5],[1,.2]],
 ['off-64481',64481,[-564.1,-262.2],[1,.3333]],
 ['off-47065',47065,[-1865,-2091.6],[5,.5]],
 ['off-60174',60174,[-1077.3,-454.3],[2,.6667]],
 ['off-55189',55189,[-1895,-2003.1],[0,.5]],
 // Return paths from the lower roofs reached from layout 15 stairways.
 ['off-40698',40678,[-1749.7,-2058.5],[0,6/13,{onto:40698}]],
 ['off-9508',9508,[-1782.2,-2069.8],[3,7/13]],
 ['off-9139',9139,[-1787.1,-2189.7],[7,5/9]],
 ['off-21945',21943,[-1827.6,-1945.8],[2,1/2,{onto:21945}]],
 ['off-23407',23407,[-1675.6,-1832.3],[10,1/2]],
 ['off-23411',23406,[-1690.8,-1841],[6,6/13,{onto:23411}]],
 ['off-5862',5862,[-949.5,-371.2],[4,5/11]],
 ['off-61059',61062,[-986.8,-451.8],[4,4/9,{onto:61059}]],
 ['off-5864',61059,[-971.4,-457.9],[2,1/2,{onto:5864}]],
 ['off-64742',6798,[-1338.3,-1313.8],[0,9/19,{onto:64742}]],
 ['off-64740',64742,[-1359.4,-1336.9],[0,7/15,{onto:64740}]],
 ['off-16746',16724,[-1226,-1164.5],[0,5/11,{onto:16746}]],
 ['off-16735',16729,[-1274.5,-1226.8],[0,1/2,{onto:16735}]],
 ['off-11802',16732,[-1254.2,-1283.2],[0,4/7,{onto:11802}]],
 ['off-59197',59197,[-638.8,-491.4],[2,4/7]],
 ['off-53816',53815,[-1505.9,-808.5],[0,2/5,{onto:53816}]]
];
const block=(u,seed,corner)=>u.footprintsSurvey.find(([id,,,[[x,z]]])=>id===seed&&(!corner||Math.hypot(x-corner[0],z-corner[1])<.2));
const roofOf=(u,[,n,,poly])=>Math.max(...poly.map(([x,z])=>u.ground(x,z)??roadHeight(x,z)))+3.2*n;

// One fire escape on a wall from a to b (the outside is on the right hand): drawing and climb, no collider.
export function roofLadder(G,B,{site,a:[ax,az],b:[bx,bz],t,roof,floor,clear=.23}){
 const x=ax+(bx-ax)*t,z=az+(bz-az)*t,shift=clear-.23;
 const normal=new Vector3(az-bz,0,bx-ax).normalize();
 const at=(across,y,out)=>new Vector3(x+normal.x*out+normal.z*across,y,z+normal.z*out-normal.x*across);
 const point=(across,y,out=.23)=>at(across,y,out+shift);   // everything on the street side of the parapet
 const bottom=point(0,0,.78),top=at(0,roof,-.96);
 const base=bottom.y=floor(bottom.x,bottom.z);
 const end=roof+.86,step=.32,first=point(0,base+.32);
 const bar=(a,b,r,color=0x5a605c)=>B.beam(a.toArray(),b.toArray(),r,r,L.metalWorn,color);
 // Close the rail ends. The player sees these elbow joints at eye level.
 const rail=(a,b)=>B.beam(a.toArray(),b.toArray(),.052,.052,L.paint,0xedb14d,{caps:true});
 for(const side of [-.24,.24]){
  bar(point(side,base-.08),point(side,roof),.052);
  rail(point(side,roof),point(side,end-.085));
  rail(point(side,end-.11),point(side,end,.12));
  rail(point(side,end,.138),at(side,end,-.158));
  rail(at(side,end,-.14),at(side,end-.11,-.25));
  rail(at(side,end-.085,-.25),at(side,roof,-.25));
  for(let y=base+.38;y<roof;y+=2.2)bar(at(side,y,-.02),point(side,y),.048)
 }
 for(let y=first.y;y<end;y+=step)
  bar(point(-.24,y),point(.24,y),.037,y<base+1.1||y>roof-.18?0xedb14d:0x98988b);
 const climb={roofSite:site,normal,bottom,top,hold:point(0,base,.65),surface:'metal',rungs:{first,step,end}};
 (G.climbs??=[]).push(climb);
 return climb
}
export function roofEntry(G,B,u){
 for(const [site,seed,corner,...ends] of routes){
  const own=block(u,seed,corner),poly=own[3],roof=roofOf(u,own);
  for(const [edge,t,{onto,clear}={}] of ends){
   const y=onto&&roofOf(u,block(u,onto));
   roofLadder(G,B,{site,a:poly[edge],b:poly[(edge+1)%poly.length],t,roof,clear,floor:onto?()=>y:u.ground})
  }
 }
}
