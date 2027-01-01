// Screening bays near the route of an actual guard. The back of each
// bay has more than one exit, and the player must expose themselves to
// reach the control beyond it. Dimensions are [x,z,width,depth] in metres.
import {L} from '../world/textures.js';

// Reuse exactly three sections of the requisitioned yard's iron hoarding.
// The service gate and both evacuation corridors stay open.
const yards={
 // The boiler return conceals a runner on the long west approach.
 baths:[[-24.4,-6,.2,6],[-27.6,-1,.2,8],[16.9,15,.2,12]],
 // Loading doors leave a cut between the two halves of the factory.
 stairs:[[14,3.6,6,.2],[17,-1.2,.2,5],[11.5,20.6,7,.2]],
 // Opposing stacks give a short crossing behind the registry.
 liberty:[[-24.4,-16,.2,6],[-18,-18,.2,5],[17.7,13,.2,9]],
 // A blind running lane outside the scenery store. The corner watch
 // can still catch the player emerging onto the return leg.
 rustaveli:[[23.5,-11,.2,5],[26.6,-15,.2,7],[17,16,.2,12]],
 // Greenhouse windbreaks give the west half a shield against the yard rifle.
 vera:[[-11,8.4,5,.2],[-15.7,10,.2,4],[13.5,20.7,6,.2]],
 // Maintenance intake. Approach behind the watch at the staff gate.
 mast:[[-24.4,14,.2,7],[-27.6,10,.2,7],[17,16,.2,8]]
};

export function yardPartitions(steel,t){
 for(const [x,z,w,d] of yards[t.district]??yards.stairs)steel(x,z,w,2.43,d)
}

// Roofed waiting bays along a different shift route at each installation.
// A full-depth roof sits on the screen and a shorter opposing return;
// changing the end of the return changes where the player can be seen.
// [centre of screen, width along tangent, inward normal, return offset, tint]
const bays={
 baths:[-29.25,-16,4,-1,0,1,0x795344],
 stairs:[-42.2,13,6,-1,0,-1,0x6c6848],
 liberty:[-23,42.2,5,0,1,-1,0x516475],
 rustaveli:[9,21.25,6,0,1,1,0x965f44],
 vera:[29.35,-24,4,1,0,1,0x53736b],
 mast:[42.28,-6,5,1,0,-1,0x906547]
};

export function basePassage(B,C,t){
 const [x,z,w,nx,nz,end,tint]=bays[t.district];
 const yaw=Math.atan2(nx,nz);
 B.at(x,t.y,z,yaw,()=>{
  const panel=(u,v,width,depth,bottom,height,l,c)=>{
   const p=t.at(x+u*nz+v*nx,z-u*nx+v*nz,bottom);
   C.box('metal',p.x,p.y,p.z,width,height,depth,t.yaw+yaw);
   B.box(u,bottom,v,width,height,depth,l,c,{skip:bottom<0?'b':'',ao:.51})
  };
  panel(0,0,w,.22,-.08,2.56,L.tin,tint);
  const split=t.district==='stairs'||t.district==='rustaveli';
  const enclosed=t.district==='liberty'||t.district==='mast';
  const rear=split?0:enclosed?w*.5:w*.26;
  if(split){
   // An optics darkroom or signal booth. A narrow rear entrance
   // admits a tailing guard as well as the player.
   for(const s of [-1,1])panel(s*(w+2)/4,2.96,(w-2)/2,.22,-.08,2.56,L.tin,tint)
  }else{
   // The machine shops have a long protected aisle. A shorter return
   // in the two treatment bays leaves one side open to observation.
   panel(end*(w/2-rear),2.96,rear*2,.22,-.08,2.56,enclosed?L.metalWorn:L.tin,tint)
  }
  panel(0,1.48,w+.34,3.5,2.48,.175,L.metalWorn,0x6d7066);
  B.with(1,()=>{
   // Folded eaves, stanchions, inset kick plates and dull yellow trim.
   for(const s of [-1,1]){
    B.box(s*(w/2-.08),0,0,.18,2.48,.31,L.metalWorn,0x4b514e);
    B.box(s*(w/2+.085),2.37,1.48,.127,.21,3.38,L.metalWorn,0x69665d)
   }
   B.box(0,.05,0,w,.33,.26,L.metalWorn,0x55564e);
   B.box(0,1.6,0,w,.109,.245,L.paint,0xdab875);
   if(split)B.box(0,2.18,2.96,2.21,.29,.27,L.metalWorn,0x55564e);
   else B.box(end*(w/2-rear),.05,2.96,rear*2,.33,.26,L.metalWorn,0x55564e)
  })
 })
}
