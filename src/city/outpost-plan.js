// The fourteen mini outposts: which of four layouts stands where, and who has what to do in it. Metres in the lot of war-plan.js:
// m along the street (-5..5), n towards it (-3.5..3.5). `flip` mirrors a lot, so that even two of a kind do not look alike.
// Layouts: camp (tent, stove, wire), kiosk (a street stall behind sandbags), box (a freight container under a net),
// yard (a sheet-iron fence with a lookout platform). No two neighbours along a road have the same.
export const LOT=[5,3.5];
export const SITES={
 'stairs-outpost-1':{layout:'camp'},
 'stairs-outpost-2':{layout:'yard',flip:true},
 'liberty-outpost-1':{layout:'box'},
 'liberty-outpost-2':{layout:'kiosk'},
 'liberty-outpost-3':{layout:'camp',flip:true},
 'rustaveli-outpost-1':{layout:'yard'},
 'rustaveli-outpost-2':{layout:'camp'},
 'rustaveli-outpost-3':{layout:'box',flip:true},
 'rustaveli-outpost-4':{layout:'box'},
 'vera-outpost-1':{layout:'kiosk'},
 'vera-outpost-2':{layout:'yard'},
 'vera-outpost-3':{layout:'box'},
 'mast-outpost-1':{layout:'yard',flip:true},
 'mast-outpost-2':{layout:'kiosk',flip:true}
};
// men, in the order in which they are there: four on story, five on rebel, six on partisan.
//  at, look: where he stands and what he watches; walk: his round; seat: he sits there by day; bunk: and sleeps there at night
// rear: the man who stays to cover the quiet way in a fight. Without one (camp, box) everybody comes out and the back is left open
// front, quiet: the two ways in, from outside to inside. keep: the two people who look after the place later. help: men sent from next door
const round=[[0,1.5],[0,4.7],[-3.9,4.8],[0,4.7],[3.9,4.8]];
export const LAYOUT={
 camp:{
  men:[{type:'rifleman',at:[1.75,2.2],look:[1.4,14]},{type:'rifleman',at:[0,1.5],look:[0,14],walk:round},
   {type:'rifleman',seat:[1.0,-1.1],look:[1.9,-.5],bunk:[-3.2,-1.6],bed:[-1,-1.6],clip:'rtEat'},
   {type:'rifleman',seat:[2.8,-.95],look:[1.9,-.5],bunk:[-1.8,-1.9],bed:[-4,-1.9],clip:'rtSmoke'},
   {type:'officer',at:[-.35,.9],look:[2,14]},{type:'heavy',at:[-3.9,2.1],look:[-3,14]}],
  front:[[0,6.5],[0,1.2]],quiet:[[6.1,2.6],[6.1,-1],[3.9,-1]],
  pole:[3.7,2.3],phone:[-.15,-2.75],crate:[3.8,-2.75],stove:[1.9,-.3],keep:[[.9,2.2],[1.0,.7]],help:[[-1.4,1.9],[2.8,1.3]]},
 kiosk:{rear:3,
  men:[{type:'rifleman',at:[-1.45,2.4],look:[-1,14]},{type:'rifleman',at:[.3,1.5],look:[0,14],walk:round},
   {type:'rifleman',seat:[2.2,-1.75],look:[3.3,-1.75],clip:'rtPlay'},{type:'rifleman',seat:[4.2,-1.75],look:[3,-1.75],clip:'rtTalk'},
   {type:'heavy',at:[-2.6,.65],look:[-3.5,14]},{type:'rifleman',at:[3.4,2.2],look:[4.5,14]}],
  front:[[.3,6.5],[.3,1.2]],quiet:[[-6.1,-1.5],[-6,-4.6],[1.3,-4.7],[1.3,-2.5]],
  pole:[-4.45,2.45],phone:[.05,-2.7],crate:[-3.0,-1.4],stove:[.95,-.7],keep:[[-1.1,2.3],[1.6,.4]],help:[[1.7,2.2],[2.2,.6]]},
 box:{
  men:[{type:'rifleman',at:[2.2,2.3],look:[2,14]},{type:'rifleman',at:[.4,1.5],look:[0,14],walk:round},
   {type:'rifleman',seat:[-3.75,.75],look:[-2.6,.75],bunk:[-2.6,-2.5],bed:[-2.6,0],clip:'rtPlay'},
   {type:'rifleman',seat:[-1.75,.75],look:[-2.8,.75],bunk:[-.5,-2.5],bed:[-.5,0],clip:'rtTalk'},
   {type:'officer',at:[-.4,.4],look:[1,14]},{type:'rifleman',at:[4.05,1.5],look:[4.6,14]}],
  front:[[.4,6.5],[.4,1.2]],quiet:[[6.1,2.5],[6.1,-1.6],[3.6,-1.6]],
  pole:[-4.45,2.6],phone:[1.0,-.42],crate:[-3.95,-1.75],stove:[3.2,-.1],keep:[[1.5,2.3],[2.3,.7]],help:[[-.8,2.1],[3.2,1.4]]},
 yard:{rear:2,
  men:[{type:'rifleman',at:[-1.8,2.35],look:[-.5,14]},{type:'rifleman',at:[0,1.5],look:[0,14],walk:round},
   {type:'rifleman',seat:[-.25,-1.75],look:[-.95,-1],bunk:[4.05,1.3],bed:[1,1.3],clip:'rtSmoke'},
   {type:'rifleman',seat:[-.1,-.25],look:[-.95,-1],clip:'rtEat'},
   {type:'sniper',up:true,at:[-3.45,-1.75],look:[-2,14]},{type:'rifleman',at:[2.4,-.9],look:[2,-9]}],
  front:[[0,6.5],[0,1.2]],quiet:[[6.1,2.5],[6,-4.6],[2.3,-4.7],[2.3,-2.4]],
  pole:[-4.45,2.6],phone:[4.35,-1.75],crate:[3.0,-.2],stove:[-.95,-1],keep:[[-1.4,2.2],[.6,.4]],help:[[1.5,2.2],[1,.6]],
  tower:[-3.45,-2.05],floor:2.95}
};
// men in a garrison by g.difficulty.presence (core/difficulty.js): more places, never a tougher man
export const crew=(presence=1)=>presence<.9?4:presence>1.2?6:5;
