import {installShowroom} from './showroom.js';
import {installHonestFrame} from './honest-frame.js';
import {installSecondKey} from './second-key.js';
import {installHotelLift} from './hotel-lift.js';
import {installNurseryFern} from './nursery-fern.js';
import {installWorkshopWindows} from './workshop-window.js';
import {installReadingRoom} from './reading-room.js';
import {installTank} from './tank.js';
import {installFighters} from './fighters.js';
import {installDeadLetter} from './dead-letter.js';
import {installExtraction} from './carbon-copy.js';
import {installSmuggling} from './smuggling.js';
import {installPrinter} from './printer.js';
import {installSmokeBolt} from './smoke-bolt.js';
import {installSteam} from './steam.js';
import {installSeizures} from './seizures.js';
import {installRoadInspections} from './road-inspections.js';
import {installFuelDrums} from './fuel-drums.js';
import {installBaseSterilizer} from './base-sterilizer.js';
import {installBaseWalker} from './base-walker.js';
import {installBaseDecoy} from './base-decoy.js';
import {installBaseWinch} from './base-winch.js';
import {installShelter} from './station-shelter.js';
import {installUnderLine} from './under-line.js';
import {installRelay} from './relay.js';
import {installClinic} from './clinic.js';
import {installNightBell} from './night-bell.js';
import {installTwoHares} from './two-hares.js';
import {installPumpHouse} from './pump-house.js';
import {installSubsurfaceHijack} from './subsurface-hijack.js';
import {installCompoundLights} from './compound-lights.js';
import {installTowerSearchlights} from './tower-searchlights.js';
import {installBusStops} from './bus-stops.js';
import {installCompoundCctv} from './compound-cctv.js';
import {installReconDrones} from './recon-drones.js';
import {installHotelBalconyRoom} from './hotel-balcony-room.js';
import {installGrapple} from './grapple.js';
import {installBreachLocks} from './breach-locks.js';
import {installCompoundGenerators} from './compound-generators.js';
import {installCarAlarms} from './car-alarms.js';
import {installFortLiberation} from './fort-liberation.js';
import {installRadioCallers} from './radio-callers.js';
import {installRoofZiplines} from './roof-ziplines.js';
import {installFlares} from './flares.js';
import {installWeatherTactics} from './weather-tactics.js';
import {installPostFeatures} from './post-features.js';
import {installRoofHoist} from './roof-hoist.js';
import {tunnelLocks} from './tunnel-locks.js';
import {installSiteRelief} from './site-relief-art.js';
import {installBases} from './bases.js';
import {installMotorCover} from './motor-cover.js';
import {installPrototypes} from './prototypes.js';
import {installBaseOptics} from './base-optics.js';
import {installPrisons} from './prisons.js';
import {installForts} from './forts.js';
import {installResistance} from './resistance.js';
import {installFieldRadio} from './field-radio.js';
import {installSkills} from './skills.js';
import {installDispatchIntel} from './dispatch-intel.js';
import {installCaches} from './caches.js';
import {installGrid} from './grid.js';
import {installTerritories} from './territories.js';
import {installWar} from './war.js';
import {installOutposts} from './war-outposts.js';
import {installDepots} from './war-depots.js';
import {installInformants} from './war-informants.js';
import {installConsequences} from './consequences.js';
import {installPosts} from './posts.js';
import {installArmyPresence} from './army-presence.js';
import {installArmyDay} from './army-day.js';
import {installArmyRaids} from './army-raids.js';
import {installArmyRoofs} from './army-roofs.js';
import {installArmyRoutine} from './army-routine.js';
import {installRoofCheck} from './roof-check.js';
import {installProgression} from './progression.js';
import {installDailyAnswer} from './daily-answer.js';
import {installWeather} from './weather.js';
import {installTrespass} from './trespass.js';
import {installOccupation} from './occupation.js';
import {installFunicular} from './funicular.js';
import {installShops} from './shops.js';
import {installResidents} from './residents.js';
import {installActivities} from './activities.js';
import {hotelRecon} from './recon.js';
import {installFatherRide} from './father-ride.js';
import {installSpareKey} from './spare-key.js';
import {installPictureShow} from './picture-show.js';
import {installCourtSupper} from './court-supper.js';
import {installPress} from './free-press.js';
import {installBoxing} from './boxing.js';
import {installGuestbook} from './guestbook.js';
import {installHijack} from '../vehicles/hijack.js';
import {installChapters} from './chapters.js';
// Ordered campaign extensions. Install before first reset. Returning chapters
// apply rewards last, after restoring progression and other persistent state.
const factories=[
 ['progression',installProgression],
 ['war',installWar],
 ['territories',installTerritories],
 ['steam',installSteam],
 ['smokeBolt',installSmokeBolt],
 ['consequences',installConsequences],
 ['weather',installWeather],
 ['dailyAnswer',installDailyAnswer],
 ['grid',installGrid],
 ['caches',installCaches],
 ['occupation',installOccupation],
 ['posts',installPosts],
 ['dispatchIntel',installDispatchIntel],
 ['funicular',installFunicular],
 ['shops',installShops],
 ['residents',installResidents],
 ['activities',installActivities],
 ['chapters',installChapters],
 ['forts',installForts],
 ['fortLiberation',installFortLiberation],
 ['compoundLights',installCompoundLights],
 ['towerSearchlights',installTowerSearchlights],
 ['busStops',installBusStops],
 ['compoundCctv',installCompoundCctv],
 ['reconDrones',installReconDrones],
 ['hotelBalconyRoom',installHotelBalconyRoom],
 ['grapple',installGrapple],
 ['breachLocks',installBreachLocks],
 ['compoundGenerators',installCompoundGenerators],
 ['carAlarms',installCarAlarms],
 ['radioCallers',installRadioCallers],
 ['roofZiplines',installRoofZiplines],
 ['flares',installFlares],
 ['weatherTactics',installWeatherTactics],
 ['army',installArmyPresence],
 ['armyDay',installArmyDay],
 ['armyRoofs',installArmyRoofs],
 ['armyRaids',installArmyRaids],
 ['armyRoutine',installArmyRoutine],
 ['roofCheck',installRoofCheck],
 ['warOutposts',installOutposts],
 ['trespass',installTrespass],
 ['postFeatures',installPostFeatures],
 ['warDepots',installDepots],
 ['prisons',installPrisons],
 ['bases',installBases],
 ['siteRelief',installSiteRelief],
 ['roofHoist',installRoofHoist],
 ['tunnels',g=>tunnelLocks(g,g.world.uptown?.subsurface?.bind(g))],
 ['relay',installRelay],
 ['stationShelter',installShelter],
 ['underLine',installUnderLine],
 ['clinic',installClinic],
 ['nightBell',installNightBell],
 ['twoHares',installTwoHares],
 ['pumpHouse',installPumpHouse],
 ['subsurfaceHijack',installSubsurfaceHijack],
 ['prototypes',installPrototypes],
 ['motorCover',installMotorCover],
 ['sterilizer',installBaseSterilizer],
 ['thermal',installBaseOptics],
 ['warInformants',installInformants],
 ['tank',installTank],
 ['fuelDrums',installFuelDrums],
 ['walker',installBaseWalker],
 ['decoy',installBaseDecoy],
 ['winch',installBaseWinch],
 ['resistance',installResistance],
 ['fighters',installFighters],
 ['roadInspections',installRoadInspections],
 ['seizures',installSeizures],
 ['smuggling',installSmuggling],
 ['fieldRadio',installFieldRadio],
 ['skills',installSkills],
 ['guestbook',installGuestbook],
 ['supper',installCourtSupper],
 ['spareKey',installSpareKey],
 ['pictureShow',installPictureShow],
 ['press',installPress],
 ['printer',installPrinter],
 ['boxing',installBoxing],
 ['hotelRecon',hotelRecon],
 ['hijack',installHijack],
 ['fatherRide',installFatherRide],
 ['extraction',installExtraction],
 ['deadLetter',installDeadLetter],
 ['readingRoom',installReadingRoom],
 ['workshopWindows',installWorkshopWindows],
 ['nurseryFern',installNurseryFern],
 ['hotelLift',installHotelLift],
 ['secondKey',installSecondKey],
 ['showroom',installShowroom],
 ['honestFrame',installHonestFrame],
];
export function installSystems(g){
 const live=[];
 for(const [key,create] of factories){
  const api=create(g);
  live.push([key,api]);
  g.city[key]=api
 }
 return {
  update(dt){
   for(const [,api] of live){
    if(g.state!=='playing')break;
    api.update?.(dt)
   }
  },
  snapshot(){
   const out={};
   for(const [key,api] of live)if(api.snapshot)out[key]=api.snapshot();
   return out
  },
  restore(state){
   for(const [key,api] of live)api.restore?.(state[key])
  }
 }
}
