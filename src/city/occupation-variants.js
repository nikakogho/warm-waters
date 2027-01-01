// Routes are district-specific, not rolled on entry. Only use points on
// the authored clear walks, including the closing edge of each loop.
// Keep the roster and save IDs intact. A held flank still hears, sees,
// surrenders and fights normally, but won't be drawn by a remote breach.
import {yawTo} from '../ai/types.js';

function duty(s,men,role,points,type,hold=false){
 const m=men.find(m=>m.id.endsWith('-'+role));
 if(!m)return;
 if(type)m.type=type;
 if(hold)m.holdFlank=true;
 if(!points)return;
 m.patrol=points.map(([x,z])=>s.at(x,z));
 m.pos=m.patrol[0];m.yaw=yawTo(m.pos,m.patrol[1])
}

export function prisonRounds(s,men){
 const set=(...args)=>duty(s,men,...args);
 switch(s.district){
  case 'baths':
   // Boiler yard. The service lane is the long route, and spare keys
   // are left of the gate guard's back.
   set('yard',[[18,6],[1,6],[-11,6],[1,6]]);
   set('north',[[20,-24],[-7,-24]]);
   break;
  case 'stairs':
   // A short sentry checks the wicket. Use the east aisle to pull
   // the courtyard rifle away from the factory floor.
   set('service',[[-22,21],[-22,3]]);
   set('yard',[[21,20],[21,6],[-17,6],[21,6]]);
   set('hall',[[-13,-12],[4,-12]],'heavy',true);
   break;
  case 'liberty':
   // The papers officer circles the registry. The hall rifle stays
   // on its route even when the bell pulls the yard.
   set('service',[[-22,-16],[-22,5]],'officer');
   set('yard',[[-15,6],[18,6]]);
   set('hall',[[13,-12],[0,-12],[-12,-12],[0,-12]],null,true);
   break;
  case 'rustaveli':
   // Cover both ends of the scenery store by a single dogleg. The
   // front gate is slow to cross, the service hall is clear in cycles.
   set('north',[[-20,-24],[21,-24],[21,4],[21,-24]]);
   set('service',[[-22,14],[-22,-16]]);
   set('gate',null,'heavy');
   set('hall',[[13,-12],[-6,-12]]);
   break;
  case 'vera':
   // The entrance guard is the only officer. His comrades linger at
   // the nursery's side entrance, leaving long gaps at the main door.
   set('gate',null,'officer');
   set('service',[[-22,6],[-22,-16]],null,true);
   set('yard',[[12,6],[-16,6],[-2,6]]);
   break;
  case 'mast':
   // The strongest patrol is out back. Sneaking through reception
   // avoids the two long watches overlapping on the service lane.
   set('north',[[20,-24],[-20,-24]],'heavy',true);
   set('hall',[[-14,-12],[13,-12]]);
   set('service',[[-22,-16],[-22,-4],[-22,21],[-22,-4]]);
   set('yard',[[21,-4],[21,6],[1,6],[21,6]]);
   break
 }
 return men
}

// The inspector checks the side approach or the inside of the technical
// fence. The relief rifle moves on a separate walk, free to investigate.
const inspections={
 baths:[[[27,17],[27,-35],[27,-6],[8,-6],[27,-6]],[[40,-18],[40,40],[32,40],[40,40]]],
 stairs:[[[-27,-32],[-27,13]],[[40,-23],[40,27]]],
 liberty:[[[-27,-21],[-27,-6],[-8,-6],[-27,-6]],[[40,34],[40,-32]]],
 rustaveli:[[[-40,12],[-40,-6],[-40,-29],[-40,-6]],[[-27,-36],[-27,-11]]],
 vera:[[[-27,-34],[-27,12]],[[40,23],[40,40],[15,40],[40,40]]],
 mast:[[[-27,-11],[-27,19],[-5,19],[-27,19]], [[-40,24],[-40,-27]]]
};

export function baseRounds(s,men){
 const set=(...args)=>duty(s,men,...args);
 const [inspector,relief]=inspections[s.district]||inspections.stairs;

 set('inspector',inspector);
 set('relief',relief);
 switch(s.district){
  case 'baths':
   // Pulse lab: west service door covered. The officer passes the
   // central gate twice on each long loop past the tanks.
   set('works',[[25,40],[0,40],[-26,40],[0,40]]);
   set('service',[[-27,-36],[-27,14]],null,true);
   break;
  case 'stairs':
   // Night optics. The outer fence patrol overlooks its own breach,
   // then walks to the far end and leaves it unattended.
   set('fence',[[-40,43],[-40,4],[-40,-38],[-40,4]]);
   set('hall',[[18,-20],[2,-20],[-18,-20],[2,-20]]);
   break;
  case 'liberty':
   // Recovery works: a slow machine gun covers the outside fence.
   // The first two officers cross the same alley on opposite beats.
   set('fence',[[-40,-22],[-40,41]],'heavy');
   set('pass',[[8,58],[-33,58]]);
   set('works',[[-28,40],[10,40]]);
   set('lab',[[11,-27],[-11,-27],[-11,-46],[11,-46]]);
   break;
  case 'rustaveli':
   // Signal range. A decoy at the front pulls the cross guard, but
   // the back stairs stay watched. Short patrol by the vault reader.
   set('pass',[[-9,58],[8,58]]);
   set('fence',[[40,31],[40,-38]]);
   set('rear-watch',[[-40,-38],[-40,38]]);
   set('cross',[[23,19],[-27,19],[-27,-7],[-27,19]]);
   set('lab',[[-11,-27],[11,-27]]);
   set('hall',[[-18,-20],[18,-20]],null,true);
   break;
  case 'vera':
   // Medical stores: no extra armor. The first officer pauses at
   // the reader. Cross the courtyard while the east patrol is north.
   set('pass',[[-25,58],[0,58],[8,58],[0,58]]);
   set('works',[[30,40],[-12,40]]);
   set('service',[[27,-37],[27,19],[11,19],[27,19]]);
   set('lab',[[-11,-46],[-11,-27],[11,-27],[11,-46]]);
   break;
  case 'mast':
   // Walker hangar. The hall gunner will not leave to inspect a
   // broken outer lock. The lab officer takes the long way around.
   set('works',[[-31,40],[24,40]]);
   set('fence',[[40,-38],[40,36]]);
   set('rear-watch',[[-40,38],[-40,-38]]);
   set('lab',[[11,-46],[-11,-46],[-11,-27],[11,-27]]);
   set('hall',[[18,-20],[-12,-20]],'heavy',true);
   set('cross',[[22,19],[-27,19]]);
   break
 }
 return men
}

// Existing perimeter walk nodes only. In a picket the first four men
// remain riflemen on every setting. Slot 4 is the Rebel specialist and
// the platform sniper is never replaced by a pavement guard.
const pickets={
 'stairs-outpost-1':[[0,1,2,1],5],
 'stairs-outpost-2':[[0,1,4,1,2,1],-6],
 'liberty-outpost-1':[[0,1,4,1],-7,'heavy'],
 'liberty-outpost-2':[[2,1,4,1],4,'officer'],
 'liberty-outpost-3':[[0,1,2,1,4,1],-5],
 'rustaveli-outpost-1':[[0,1,2,1],8],
 'rustaveli-outpost-2':[[2,1,4,1],-4,'heavy'],
 'rustaveli-outpost-3':[[0,1,2,1],4],
 'rustaveli-outpost-4':[[4,1,2,1],-8],
 'vera-outpost-1':[[0,1,4,1,2,1],5],
 'vera-outpost-2':[[4,1,2,1],-5],
 'vera-outpost-3':[[0,1,4,1,2,1],6],
 'mast-outpost-1':[[0,1,4,1],-7],
 'mast-outpost-2':[[0,1,2,1],7]
};
export function picketRounds(s){
 const plan=pickets[s.id];
 if(!plan)return;
 const [indices,watch,specialist]=plan,rover=s.men[1],walk=rover.walk;
 rover.walk=indices.map(i=>walk[i]);
 rover.pos=rover.walk[0];rover.yaw=yawTo(rover.pos,rover.walk[1]);
 s.men[0].yaw=yawTo(s.men[0].pos,s.P(watch,10));
 if(specialist)s.men[4].type=specialist
}

// Keep the relief roster, alarm operator and muster candidates intact.
// What changes is the watch on the connecting lane, not which seat owns it.
const lanes={prison:[0,1,2,1],depot:[0,1,2,3,2,1],radio:[0,2,3,2],barracks:[0,1,3,2,1],fuel:[0,1,3,1]};
export function fortRound(h){
 const route=lanes[h.id];
 return route&&h.patrol.length===4?route.map(i=>h.patrol[i]):h.patrol
}
