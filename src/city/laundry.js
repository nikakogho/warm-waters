import baths from '../world/maps/abanotubani.js';

// Give directions from a real landmark. The map never discloses the cage
// coordinates, tags a soldier, changes an alarm or overrides the chosen pin.
export function laundryLead(g,done){
 if(!done.has('laundry')||g.mission?.id!=='baths'||g.story?.rescued?.includes('c2'))return null;
 const [x,z]=baths.ziplines[0].to;
 return {x,z,crewTip:'c2',label:'Zaira · West of the cable landing'}
}
export function porterTip(g,done){
 if(!laundryLead(g,done))return;
 const alarm=g.ai?.alarmDisabled?.('alarmNorth')||g.story?.roaming?'':' The alarm is just north of her.';
 g.ui.subtitle('Night porter','They’re holding Zaira just west of the cable landing.'+alarm,6)
}

// A chosen pin leads to the cable, never to a captive. Once in the
// neighbourhood, stop drawing the route back to the landing. A player
// coming from the west may already be on the correct side of the cable.
export function porterBearing(g){
 const c=g.city,pin=c.pin;
 if(pin?.crewTip!=='c2')return;
 const dx=g.player.pos.x-pin.x,dz=g.player.pos.z-pin.z,d=Math.hypot(dx,dz);
 if(g.story.roaming||!c.activities.lead()||pin.searching&&d>24){
  c.pin=c.footpath=null;
  return
 }
 const west=dx<0&&Math.abs(dz)<9&&d<18;
 if(!pin.searching&&d>6&&!west)return;
 pin.searching=true;c.footpath=null;
 return 'Look for Zaira west of the cable landing'
}
