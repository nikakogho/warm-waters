import {walkup} from './sadarbazo.js';
import {surveyLots} from './sadarbazo-lots.js';

const addresses=new Map(surveyLots.map(q=>[q.id,q]));
export function walkupLot(seed,poly){
 const lot=addresses.get(seed);
 if(!lot||poly[0][0]!==lot.corner[0]||poly[0][1]!==lot.corner[1])return null;
 return lot
}
export function surveyWalkup(seed,poly,roof,height){
 const lot=walkupLot(seed,poly);
 if(!lot)return null;
 const {edge,side,sill,offset,spine}=lot;
 const [a,b]=poly[edge],[c,d]=poly[(edge+1)%poly.length];
 const width=Math.hypot(c-a,d-b),bays=Math.max(1,Math.round(width/3.16));
 const centre=(Math.floor(bays/2)+.5)*width/bays+offset;
 const x=a+(c-a)*centre/width,z=b+(d-b)*centre/width;
 const core=walkup({id:seed,x,z,y:height(x,z)+sill,sill,side,roof,spine,small:lot.small,yaw:Math.atan2(b-d,c-a)});
 const p=core.path[0];
 p.y=height(p.x,p.z);
 return {...core,edge,centre,v:lot.v??12}
}

// Generated terraces. Match the exact row and rounded centre, then
// align to a grid half metre so guards clear both ends of the spine.
const terraces=[
 [-273,-506,3,1],[-228,-391.833,3,-1],[-228,-252,3,-1],
 // -228, -513.25 overlaps an adjacent block. Its core would be obstructed.
 [-180,-415.5,3,-1],[-180,-391.833,3,-1]
];
export function terraceWalkup(x,z,y,w,d,roof){
 const lot=terraces.find(([a,b])=>x===a&&Math.abs(z-b)<.001);
 if(!lot)return null;
 const [,,edge,side]=lot,dir=edge===3?-1:1;
 const Z=Math.floor(z)+.5;
 const id=x===-273?'Vera terrace':'terrace-'+x+'-'+Z;
 const site=walkup({id,x:x+dir*w/2,z:Z,y,roof,yaw:dir*Math.PI/2,side,spine:3.8});
 return {...site,edge,centre:d/2-dir*(Z-z)}
}
