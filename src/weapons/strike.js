// A swing of the knife at a thing. combat.js sends 'player:strike' {from: chest, dir: level unit vector, hit: false};
// whoever owns something breakable in reach sets hit, so the swing sounds like one.
export function struck({from,dir},p,reach=1.75){
 const x=p.x-from.x,z=p.z-from.z,l=Math.hypot(x,z);
 return l<=reach&&Math.abs(p.y-from.y)<.9&&(l<.35||(x*dir.x+z*dir.z)/l>.8)
}
