import {landing} from './doorsteps.js';

// Stay on the approach side of the automatic crossing. Both the dispatch
// gate and the lower station still require an ordinary player action.
export function replaySummit(g,id){
 const u=g.world.uptown;
 if(!u?.survey||!u.chapters?.[id])return null;
 if(id==='rustaveli'){
  const gate=landing(u,id),[x,z]=gate.at(0,-1.47);
  return {x,y:g.world.groundAt(x,z)+.08,z,yaw:gate.yaw,pitch:-.25}
 }
 if(id==='mast'&&u.cityMast){
  const [x,z]=u.chapters.mast;
  return {x,y:g.world.groundAt(x,z+1.45)+.08,z:z+1.45,yaw:0,pitch:-.2}
 }
 return null
}
