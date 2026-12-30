import {L} from '../world/textures.js';

// The board origin is its bottom edge. Two dipped cloth panels hang from
// the post faces. Icons follow the same fold, facing the street (+Z).
export function aidSign(b,w){
 const teal=0x195753,cream=0xffedc5,brass=0xffc557,twine=0xb48654;
 const point=(x,y,z=0)=>{
  const sag=1-Math.abs(x)/.34;
  return [w*x,-.13+w*(y-.026*sag),-.031+.024*sag+z]
 };
 function strip(x0,x1,y0,y1,c,z=.005){
  b.quad(point(x0,y0,z),point(x1,y0,z),point(x1,y1,z),point(x0,y1,z),L.cloth,c)
 }
 for(const s of [-1,1]){
  const x=s*.34,l=Math.min(0,x),r=Math.max(0,x);
  strip(l,r,-.28,0,teal,0);
  strip(r,l,-.28,0,0x24534c,-.001);
  for(const y of [-.267,-.023])strip(l,r,y,y+.009,cream);
  for(const y of [-.242,-.04]){
   // Straps run back across each timber and fasten at the outer edge.
   const edge=(u,v,z)=>[s*w*u,-.13+w*v,z];
   const a=edge(.326,y,-.022),d=edge(.326,y+.021,-.022);
   const e=edge(.38+.035/w,y,-.033),f=edge(.38+.035/w,y+.021,-.033);
   const g=edge(.38+.035/w,y,-.105),h=edge(.38+.035/w,y+.021,-.105);
   if(s>0){b.quad(a,e,f,d,L.cloth,twine);b.quad(e,g,h,f,L.cloth,twine)}
   else{b.quad(e,a,d,f,L.cloth,twine);b.quad(g,e,f,h,L.cloth,twine)}
  }
 }
 strip(-.254,-.074,-.171,-.109,cream);
 strip(-.195,-.133,-.23,-.171,cream);
 strip(-.195,-.133,-.109,-.05,cream);
 for(const x of [.093,.164,.235]){
  strip(x-.027,x+.027,-.23,-.212,cream);
  strip(x-.024,x+.024,-.207,-.11,brass);
  b.quad(point(x-.024,-.11,.005),point(x+.024,-.11,.005),
   point(x+.014,-.087,.005),point(x-.014,-.087,.005),L.cloth,brass);
  b.tri(point(x-.014,-.087,.005),point(x+.014,-.087,.005),point(x,-.045,.005),L.cloth,cream)
 }
}
