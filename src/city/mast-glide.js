import {installJump} from '../world/mast-jump.js';

// The park is a walkable strip above the city. Ease out the outward component
// of drift before the walls, preserving bank control, descent and impact tests.
// No nav query on touchdown: this elevated park has no street-level nav link.
export function installMastGlide(g,enabled){
 const mast=g.world.uptown?.mast;
 if(!mast||!g.player.flight)return;
 const origin=mast.at(0,0);
 function bound(pos,vel){
  const x=pos.x-origin.x,z=pos.z-origin.z;
  vel.z=Math.max((-16-z)*2,Math.min((56-z)*2,vel.z));
  vel.x=Math.max((-352-x)*2,Math.min((26-x)*2,vel.x))
 }
 installJump(g,{origin,enabled,bound})
}
