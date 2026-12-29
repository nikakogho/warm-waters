// A traffic vehicle follows its lane, so it has a speed but no body of its own. The vehicle the
// player drives is a real body. One contact between the two is worked out here, and the driven
// vehicle then goes through the same wear as after any other crash (src/vehicles/index.js):
// glass, engine, hull, the driver, a rider thrown off, thud, sparks and noise.
const BOUNCE=.18,MASS=[5,3]; // carrier and truck; every other traffic vehicle is a car, 1
export const HARD=6,FAULT=3; // m/s: an accident with consequences; own approach that makes it the player's doing
const cl=(v,a,b)=>v<a?a:v>b?b:v;
// n: unit normal on the ground from the traffic vehicle to the body. Returns the closing speed
// and the body's own part of it, or null when they are already parting.
export function strike(a,body,n){
 const along=a.dir.dot(n),own=0-body.vel.dot(n),v=own+a.speed*along;
 if(v<=0)return null;
 const still=a.wreck||a.driverOut,m=MASS[a.i]||a.mass||1,mk=body.mk||1,share=still?1:m/(m+mk),push=(1+BOUNCE)*v;
 // it can only be shoved along its lane: slowed or shoved back by a head-on, sent forward from behind
 if(!still)a.speed=cl(a.speed-push*(1-share)*along,-8,Math.max(a.speed,14));
 body.vel.addScaledVector(n,push*share);
 const left=(still?0:a.speed*along)-body.vel.dot(n);
 if(left>0)body.vel.addScaledVector(n,left);
 if(v>(body.hitV||0)&&body.hitN){body.hitV=v;body.hitN.copy(n)}
 body.wake?.();
 return {v,own}
}
