// Visual identification only. Keep gunfire, sound, interactions and offscreen
// streaming on the physical ray so a transient cloud never serves as a wall.
export function clearSight(g,a,b){
 return !g.city?.steam?.blocks?.(a,b)&&g.physics.lineOfSight(a,b)
}
