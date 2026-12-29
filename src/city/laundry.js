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
