// life.drive() steers back to the unshifted lane after passing. Keep a car
// in consideration until it clears both lines, even when it is now behind.
const fallback=[1,2.2]; // Same half-extents as life's penetration check.
export function roadObstacle(a,k){
 const b=k.body,p=a.mesh.position,q=b.pos,x=q.x-p.x,z=q.z-p.z;
 if(Math.abs(x)>30||Math.abs(z)>30||Math.abs(q.y-p.y)>2.8)return null;
 const dx=a.dir.x,dz=a.dir.z,ahead=x*dx+z*dz;
 if(ahead< -14||ahead>26)return null;
 const side=x*dz-z*dx,home=side+(a.shift||0);
 const [w,h]=b.kit?.extents??fallback;
 if(Math.min(Math.abs(side),Math.abs(home))>a.width+w+h+.35)return null;

 // Work in plan view. Body.B points backwards and may be pitched by
 // suspension or a grade. Its sign cancels in the projected dimensions.
 const axis=b.B;
 let c=1,s=0;
 if(axis){
  const dot=axis.x*dx+axis.z*dz,cross=axis.x*dz-axis.z*dx;
  const len=Math.sqrt(dot*dot+cross*cross);
  if(len>1e-6){c=dot/len;s=cross/len}
 }
 const C=Math.abs(c),S=Math.abs(s),width=w*C+h*S,half=h*C+w*S;
 if(Math.min(Math.abs(side),Math.abs(home))>=a.width+width+.35)return null;

 // On a diagonal the nearest corner can be outside our lane. Intersect
 // the forward sweep with both parked-car axes to get first contact, not
 // just the end of its bounding box. This also lets the patrol approach
 // to the same 1.2 m braking distance used for a straight obstruction.
 let brakeHalf=half;
 if(C>1e-6&&S>1e-6&&Math.abs(side)<a.width+width){
  const offset=c*s<0?-side:side;
  brakeHalf=Math.min(half,(h+S*(a.width-offset))/C,(w+C*(a.width+offset))/S)
 }
 const stationary=(b.speed??Math.hypot(b.vel?.x||0,b.vel?.z||0))<.55;
 const blocked=stationary&&ahead>0&&ahead<=a.half+brakeHalf+1.65&&Math.abs(side)<a.width+width;
 return {width,half,brakeHalf,stationary,blocked}
}
