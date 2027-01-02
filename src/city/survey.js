import {roofEntry} from './roof-entry.js';
import {buildHotel} from './hotel.js';
import {footCourts} from './foot-courts.js';
import {buildSkyblocks} from './skyblocks.js';
import {buildSkyridge} from './skyridge.js';
import {buildBaseSites} from './base-sites.js';
import {buildBaseIdentity} from './base-identity.js';
import {buildBaseYards} from './base-yard.js';
import {buildBaseLabs} from './base-lab.js';
import {dressScannedCity} from './scanned-dressing.js';
import {dressBoulevardAndFoliage} from './boulevard-life.js';
import {prepBaseGates} from './base-yard-gates.js';
import {prepVaultGate} from './base-interior.js';
import {buildPrisonSites} from './prison-sites.js';
import {buildPrisonYards} from './prison-yard.js';
import {buildPrisonPA} from './prison-pa.js';
import {prepShutters} from './prison-shutters.js';
import {prepGates} from './prison-hall.js';
import {buildForts} from './fort-geometry.js';
import {installKitchen} from './kitchen.js';
import {installShelter,watches} from './shelter.js';
import {cookhouse} from './cookhouse.js';
import {buildShelter} from './shelter-geometry.js';
import {buildVeraPark} from './vera-park.js';
import {summitPark} from './summit-park.js';
import {buildIveriaSite} from './iveria-site.js';
import {installSurveyResume} from './survey-resume.js';
import {streetEntries} from './street-entries.js';
import {chapterEntries} from './doorsteps.js';
import {buildSubsurface} from './subsurface.js';
import {buildRibbon} from './ribbon.js';
import {buildWalkups} from './sadarbazo.js';
import {buildFrontage} from './frontage.js';
import {buildNorthHomes} from './houses-north.js';
import {loadStreetArt} from './street-art.js';
import {buildForecourts} from '../metro/forecourt.js';
import {buildLandmarks} from './survey-landmarks.js';
import {shopCounters} from './shop-sites.js';

// All northern interactions in this layout are located by distance along a
// surveyed road, in the same metre frame as Old Town. Positive offset is right.
import {along} from './survey-sites.js';
import {dressStreet} from './street-dressing.js';
import {sideRoutes} from './side-routes.js';
import {roofPosts} from './roof-posts.js';
import {warPlaces} from './war-plan.js';
import {buildOutposts} from './war-outposts.js';
import {buildDepots} from './war-depots.js';
import {avenueChurch} from './avenue-church.js';
import {parkedRow,parkedSolids,BUSY} from './parked-cars.js';
import {armySites,buildArmy} from './army-sites.js';
export {along};
export function layout(roads){
 const [main,spur]=roads;
 const point=(s,o=11,road=main)=>along(road,s,o);
 const stops=['Betlemi','Freedom Square','Rustaveli Metro','Vera Park','Lower funicular']
  .map((label,i)=>{
   const [x,z]=[point(8,0),point(748,0),point(2159,0),point(2924,0),point(1220,0,spur)][i];
   return {label,x,z}
  });
 const car=(id,paint,s,o)=>[id,paint,...point(s,o),...point(s+2,o)];
 return {survey:true,stops,
  parking:[car('survey-scout','green',10,9),car('liberty-saloon','sedan',702,-9),
   car('square-taxi','taxi',831,9),car('east-transport','truck',1375,-9),
   car('market-bus','bus',1975,9),car('vera-scout','sand',2790,9)],
  chapters:{winter:point(723),cups:point(46,-11),vera:point(2901,-11),rustaveli:point(1820),mast:point(1214,11,spur)},
  relays:[point(758,-11),point(1600,-11),point(2861),point(1185,-11,spur)]}
}
export async function buildSurvey(G,B,C,mats,scene){
 const data=await (await fetch(new URL('../world/tbilisi-route.json',import.meta.url))).json();
 const u=buildRibbon(G,B,C,mats,scene,data);
 u.subsurface=buildSubsurface(B,C,u);
 Object.assign(u,layout(u.roads),{along});
 await buildSkyridge(u,scene);
 await loadStreetArt();
 buildFrontage(G,B,C,mats,scene,data,u);
 buildWalkups(B,C,u);
 buildNorthHomes(G,B,C,u,scene);
 buildLandmarks(G,B,C,mats,scene,data,u);
 buildForecourts(G,B,u,scene);
 shopCounters(C,u.ground,u);
 chapterEntries(C,u);
 streetEntries(B,u);
 cookhouse(B,C,u);
 buildForts(B,C,u,scene,mats);
 roofEntry(G,B,u);
 footCourts(B,C,u);
 buildHotel(B,C,u,scene);
 u.installKitchen=installKitchen;
 // Full worlds include the summit. Street-only geometry probes use a
 // minimal height field with no campaign, gear scans or zipline registry.
 if(G.MAP?.city&&new URLSearchParams(globalThis.location?.search).get('cityMast')!=='0'){
  const [{buildMastSite},{buildMastProps},{buildMastEquipment},{installMastStory}]=await Promise.all([
   import('./mast-site.js'),import('./mast-props.js'),import('./mast-equipment.js'),import('./mast-story.js')
  ]);
  u.cityMast=true;
  const m=buildMastSite(G,B,C,mats,scene,u);
  const ground=u.ground,where=u.navWhere,update=u.update;
  u.ground=(x,z)=>m.ground(x,z)??ground(x,z);
  u.navWhere=(x,z)=>m.inside(x,z)||where(x,z);
  u.limits[0]=Math.min(u.limits[0],-2520);
  buildMastProps(G,m.batch,C,mats,m.group,u);
  buildMastEquipment(G,m.batch,C,mats,m.group,u);
  m.finish();
  u.update=dt=>{update(dt);m.spin(dt)};
  u.installMastStory=installMastStory
 }
 summitPark(C,u);
 buildVeraPark(B,C,u,scene);
 buildShelter(B,C,u,mats,scene);
 u.installShelter=installShelter;
 u.shelter.areas=watches().map(s=>s.pos);
 installSurveyResume(u);
 buildIveriaSite(B,C,u,scene,mats);
 dressStreet(G,B,C,u);
 sideRoutes(G,B,C,u);
 avenueChurch(B,C,u);
 u.army=armySites(u,BUSY);buildArmy(G,C,u);
 roofPosts(G,B,C,u);
 u.war=warPlaces(u);buildOutposts(G,B,C,u);buildDepots(G,B,C,u);
 buildPrisonSites(B,C,u,G);
 buildPrisonYards(B,C,u,scene,mats);
 buildPrisonPA(G,u);
 u.prepGates=(ph,t)=>{prepGates(ph,t);prepShutters(ph,t)};
 u.baseAccess.build(B,C);
 buildBaseSites(B,C,u,G);
 buildBaseYards(B,C,u,G);
 buildBaseIdentity(B,u);
 buildBaseLabs(G,B,u,scene,mats);
 u.prepBase=(ph,t)=>{prepBaseGates(ph,t);prepVaultGate(ph,t)};
 u.parked=parkedRow(u);parkedSolids(C,u.parked);
 dressScannedCity(G,u);
 dressBoulevardAndFoliage(G,u);
 buildSkyblocks(u,mats,scene);
 return u
}
