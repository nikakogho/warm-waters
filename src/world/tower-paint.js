// Shared silhouette for the climb, campaign and distant views. Approximate
// heights from the Mtatsminda skyline seen from the Metekhi cliff.
// Virtual opaque layer, decoded to L.paint before texture lookup. Never
// allocate another atlas slice for the tower's colour-neutral enamel.
export const towerFinish=63;
export const enamel=0xb5433d,porcelain=0xfdfdff,glass=0x324859;
export const bands=[-1,20,80,132,174,204,225,254,267,274.5];
export const coat=y=>y<20||y>=80&&y<132||y>=174&&y<204||y>=225&&y<254||y>=267?enamel:porcelain;
export function towerShape(cyl,bar,leg){
 // The lower red service bridge links all three pylons.
 const a=leg(-1,53),b=leg(1,53),o=[0,53,0];
 bar(a,b,4.4,enamel);
 // Route thin stays behind the fictional service ladders at z = -3.
 o[2]=Math.sign(a[2])*2.6;
 for(const p of [a,b])bar(p,o,1.35,enamel);
 for(const h of [31,80,103])
  for(const s of [-1,1])bar(leg(s,h),[0,h,0],1.3,coat(h));
 // Flaring skirt and two glazed storeys below the roof rail.
 cyl(141,5,3,9.1,0x9eacb5);
 cyl(146,11,9.1,10.1,porcelain);
 for(const y of [148,153])cyl(y,1.9,9.42+(y-148)*.09,9.59+(y-148)*.09,glass);
 cyl(156.8,.8,10.45,10.45,porcelain);
 for(const [y,r] of [[193,4.9],[221,4.1],[253,3.5],[272,1.7]]){
  cyl(y-1.3,1.3,r*.55,r,coat(y));cyl(y,.65,r,r,glass)
 }
}
