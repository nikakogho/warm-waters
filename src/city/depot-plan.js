// What stands where in a supply dump, at a signal tower, in a lockup and at a reserve post, in the lot's own metres: m along
// the street, n towards it. Numbers only: geometry (depot-geometry.js), men (depot-guards.js) and what the player does there
// (war-depots.js) all read the same ones, and the tests as well.
export const LOT={supply:[8,4.5],lockup:[8,4.5],reserve:[7,4.25],tower:[3,2.25]};      // half sizes
export const NAME={supply:'Supply dump',tower:'Signal tower',lockup:'Lockup',reserve:'Reserve post'};
// What he is told the first time he comes near: the loud way and the quiet one
export const HINT={
 supply:'Hut desk · Stow your gun and crouch for the stamp or stand for the charge',
 tower:'Cut the cable, climb for the transmitter, or blow the generator',
 lockup:'One guard has the keys. The lock can be shot',
 reserve:'Ruin both trucks. The men in the tent are asleep'
};
// Drums and fuel tanks: they burn a moment and go up (war-depots.js). r, h, up: cylinder and its height over the ground
export const PLAN={
 supply:{
  truck:[[-5.7,-.2]],stack:[1,-2.1],hut:[6.1,-2.5],charge:[6.1,-3.05],ammo:[3.5,.75],pole:[7.55,4],
  fuel:[[-1.35,-2.6],[-1.95,-1.85],[-1.2,-1.75]].map(([m,n])=>({m,n,r:.4,h:1.1,up:0})),
  men:[
   // the storekeeper with his list, the man at the way in, one between truck and stack, two more on the hard level
   {at:[2.7,-.5],look:[1,-2.1],type:'officer',clip:'rtRead',hold:{M:'papers'}},
   {at:[3.3,3.6],look:[3.3,9]},
   {at:[-3.2,3.5],look:[-3.2,9],patrol:[[-3.2,3.5],[-3.1,-3.6]]},
   {at:[.4,2.6],look:[-6,8]},
   {at:[4.15,-2.9],look:[2,0],clip:'rtSmoke',hold:{R:'smoke'}}]},
 tower:{
  mast:[-1.2,-.75],half:.85,floor:8.2,tip:11.8,generator:[1.85,-1.15],box:[.72,.1],pole:null,
  fuel:[{m:1.85,n:-1.15,r:.62,h:1.05,up:.1}],
  men:[
   {at:[1.1,1.75],look:[1.1,9]},
   {at:[-2.6,1.7],look:[-9,4],patrol:[[-2.6,1.7],[2.7,1.6]]},
   {at:[2.8,.6],look:[9,2],clip:'rtSmoke',hold:{R:'smoke'}},
   {at:[-.2,2.1],look:[-4,9]}]},
 lockup:{
  cell:[-3.1,-2.75],size:[6.2,2.5,2.5],door:[-1.15,-1.5],desk:[5.4,-2.3],pole:[-7.55,4],way:[2,4.6],fuel:[],
  // where the people in the cell stand and sit
  people:[[-2.6,-2.2],[-3.5,-2.9],[-4.5,-2.3],[-1.6,-3.1],[-5.4,-2.9]],
  men:[
   // he walks from the desk to the door and back: his belt can be reached from behind
   {at:[3.4,-1.4],look:[-1,-1],keys:true,patrol:[[3.4,-1.4],[.3,-.6]]},
   {at:[2.2,3.7],look:[2,9]},
   {at:[5.4,-3.1],look:[5.4,2],type:'officer',clip:'rtRead',hold:{M:'papers'}},
   {at:[-6.6,.9],look:[-6,9]},
   {at:[6.9,2.2],look:[9,9],clip:'rtSmoke',hold:{R:'smoke'}}]},
 reserve:{
  truck:[[-5.35,-.2],[-1.35,-.2]],tent:[3.9,-1.75],size:[5.2,4.6],fire:[4.2,2.3],pole:[6.6,3.8],
  // beside the front wheels, where he kneels; a tank on the same side
  tyre:[[-3.35,2],[.55,2]],
  fuel:[[-3.98,.1],[.02,.1]].map(([m,n])=>({m,n,r:.52,h:.85,up:.5})),
  men:[
   {at:[-3.3,4],look:[-3.3,10]},
   {at:[3.2,2.6],look:[4.2,2.3],clip:'rtSmoke',hold:{R:'smoke'}},
   {at:[2.0,-2.4],look:[4,-2.4],sleep:true},
   {at:[5.8,-1.2],look:[4,-1.2],sleep:true},
   {at:[2.0,-.7],look:[4,-.7],sleep:true}]}
};
// Men on duty by the difficulty's `presence` (.65 story, 1 rebel, 1.6 partisan). Never fewer than two, never more than planned
const HEADS={supply:[2,3,5],tower:[2,3,4],lockup:[2,4,5],reserve:[3,4,5]};
export const heads=(kind,presence=1)=>HEADS[kind][presence<.9?0:presence>1.2?2:1];
export const captives=presence=>presence<.9?3:presence>1.2?5:4;
