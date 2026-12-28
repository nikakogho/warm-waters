// The two old-town districts share one 1 m ground grid, including the streets
// between the original edge walls. Importing the data alone never builds the city.
import {widenStreet,gradeRoad,CITY_LANES} from './old-town-road.js';
import baths from './abanotubani.js';
import stairs from './sololaki.js';

const both=(a,b,keys)=>Object.fromEntries(keys.map(k=>[k,[...a[k],...b[k]]]));
const a=baths.props,b=stairs.props;
const west=k=>(x,z,d)=>(x<-200?stairs:baths)[k](x,z,d);

export default {
 ...baths,city:true,title:['Old Tbilisi','ძველი თბილისი'],
 fx:{x0:-525,x1:130,z0:-180,z1:175},
 play:[-505,126,-180,171],lid:[-500,122,-180,167],bounds:[-497,120,-180,165],ys:[-20,110],
 far:[-560,330,-430,330],farAt:[-190,0],
 // Neither of the separate lighting bakes covers this grid.
 gi:null,
 prepareGeo:widenStreet,
 edit(grid){baths.edit(grid);gradeRoad(grid)},
 async parts(){
  const [east,west]=await Promise.all([baths.parts(),stairs.parts()]);
  return {
   custom:new Set([...east.custom,...west.custom]),
   prepare(G,ctx){
    // Each district has its own occupied watchtower. Keep the Baths one
    // as the original 'tower' spot for the first chapter.
    west.prepare(G,ctx);
    G.stairsTower=G.TOWER;
    east.prepare(G,ctx);
    Object.assign(G.houseOpts,stairs.houses);
   },
   build:[...east.build,...west.build]
  };
 },
 ...both(baths,stairs,['roads','pads','climbs','ziplines','flags','alarms','hides']),
 town:west('town'),rough:west('rough'),hill:west('hill'),
 houses:stairs.houses,tower:stairs.tower,stairsFlag:stairs.flag,power:stairs.power,lampLux:stairs.lampLux,
 anchors:{...baths.anchors,...stairs.anchors},
 plants:both(baths.plants,stairs.plants,['p','f','c']),scatter:[-505,126,-168,171],
 props:{
  ...a,...both(a,b,['lanes','benches','keep']),
  clearLanes:CITY_LANES,
  mast:b.mast,poleRuns:[a.poles,b.poles],fountains:[a.fountain,b.fountain],
  lamps:pi=>[...a.lamps(pi),...b.lamps(pi)],
  boards:(s,pi)=>[...a.boards(s,pi),...b.boards(s,pi)],
  garrison(K,pi){a.garrison(K,pi);b.garrison(K,pi)}
 },
 mapHalf:355,mapAt:[-190,0],mapView:{x:-190,z:0,w:650,h:370},
 labels:[...baths.labels,...stairs.labels.filter(([name])=>name!=='Narikala')]
};
