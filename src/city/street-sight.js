import {vehicleScreens} from './vehicle-screen.js';
// Visual identification only. Keep gunfire, sound, interactions and offscreen
// streaming on the physical ray so a transient cloud never serves as a wall.
export function clearSight(g,a,b){
 if(g.city?.steam?.blocks?.(a,b)||!g.physics.lineOfSight(a,b))return false;
 // Only identification of the player. Leave recon objectives and reports
 // of distant impacts alone.
 const p=g.player?.pos;
 return !p||(p.x-b.x)**2+(p.z-b.z)**2>1||Math.abs(p.y-b.y)>2.2||!vehicleScreens(g,a,b)
}
