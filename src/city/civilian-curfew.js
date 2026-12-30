// These specific home doors / complete walking beats overlap a scripted
// garrison. Leave the public approaches and other districts on normal shifts.
// Rescue targets, prisoners and mission actors do not use the resident pool.
const WEST=1,LANE=2,YARD=4,PARK=8,STREET=16,DESK=32;
export const residentLane={
 n1:WEST,w6:WEST,w7:WEST,w8:LANE,n2:YARD,w9:YARD,w10:YARD,w11:YARD,
 w3:PARK,w4:PARK,w5:STREET
};
const stairs={stairs1:WEST,upper:WEST,fireLane:LANE,street1:LANE,generator:YARD,yard:YARD,eastHeavy:YARD,steps:YARD};
const baths={street1:STREET,parkGuard:PARK};
export function dispatchClosed(g,site){
 return g.city?.chapters?.avenue?.running||g.ai?.enemies?.some(e=>e.alive&&e.dispatchGuard&&e.id.startsWith('dispatch-'+site+'-'))
}
export function closedLanes(g){
 const id=g.mission?.id;
 if(id!=='baths'&&id!=='stairs')return 0;
 const hill=id==='stairs';
 if(!g.story?.roaming)return hill?WEST|LANE|YARD:PARK|STREET;
 // A stealth finish can leave a living patrol on a neighbour's doorstep.
 const posts=hill?stairs:baths;
 let mask=0;
 for(const e of g.ai?.enemies||[])if(e.alive&&!e.streetPost)mask|=posts[e.id]||0;
 if(hill&&g.world.uptown?.survey&&dispatchClosed(g,1))mask|=DESK;
 return mask
}
export const deskLane=DESK;
