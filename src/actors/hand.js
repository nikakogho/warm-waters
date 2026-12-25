// Shared hand sculpt. Right hand in wrist space: fingers point -y, palm faces -x, thumb side -z (forward).
import {M,S,shade} from './kit.js';
export const FINGERS=[{n:'index',z:-.0315,y:-.092,l:[.043,.026,.021],r:.0098},{n:'middle',z:-.0105,y:-.096,l:[.047,.030,.022],r:.0101},{n:'ring',z:.0105,y:-.094,l:[.044,.028,.021],r:.0096},{n:'pinky',z:.030,y:-.087,l:[.034,.021,.018],r:.0086}];
export const THUMB={p:[-.012,-.028,-.034],l:[.038,.030,.022],r:.0122};
// w: {hand, f:[[a,b,c] x4], th:[a,b,c]} bone indices; opts: glove colour etc.
export function buildHand(k,w,{c,s=S.leather,skin,bare=false,accent,tips=false,cuff=true,fat=1}={}){
 const seg=k.lod?6:10,H=[[w.hand,1]],col=c;
 // palm: slightly cupped, wider at knuckles, with thumb mound
 k.loft([{y:.012,rx:.0205,rz:.029,w:H},{y:-.006,rx:.0195,rz:.031,w:H},{y:-.03,rx:.019,rz:.0385,z:-.002,x:-.001,w:H},{y:-.06,rx:.0175,rz:.0425,w:H},{y:-.083,rx:.0155,rz:.0425,w:H,ao:.96},{y:-.098,rx:.0125,rz:.0385,x:-.002,w:H,ao:.85}],{seg:14,c:col,s,n:2.7,round1:.004});
 k.mid(()=>k.at(M(-.012,-.036,-.022,0,0,0),()=>k.bone(H,()=>k.ball(.0125,.027,.017,{c:col,s,seg:10,rings:6}))));
 FINGERS.forEach((f,i)=>{const[a,b,d]=w.f[i],r=f.r*fat,[l0,l1,l2]=f.l;let y=f.y;const R=(dy,q,ww,ao=1,x=0,cc)=>({y:y-dy,rx:r*q,rz:r*q*.97,z:f.z,x,w:ww,ao,c:cc});
  const tipc=tips?skin:col,sk=tips?S.skin:s;
  if(k.lod===2){k.loft([R(-.012,1.05,H),R(l0,1,[[a,.5],[b,.5]]),R(l0+l1+l2,.75,[[d,1]])],{seg:5,c:col,s,round1:.004});return}
  k.loft([R(-.02,.95,H,.8),R(0,1.12,[[w.hand,.5],[a,.5]],.95),R(l0*.45,.98,[[a,1]]),R(l0*.86,1.04,[[a,.75],[b,.25]]),R(l0*1.02,1.08,[[a,.5],[b,.5]],.93),{...R(l0*1.18,1,[[a,.2],[b,.8]],1,0,tips?skin:undefined),s:sk},R(l0+l1*.55,.95,[[b,1]]),R(l0+l1,1.0,[[b,.5],[d,.5]],.95),R(l0+l1+l2*.5,.92,[[d,1]]),R(l0+l1+l2*.85,.78,[[d,1]])],{seg,c:col,s,round0:.004,round1:r*.62});
  if(bare)k.fine(()=>k.bone(d,()=>k.at(M(r*.62,y-l0-l1-l2*.68,f.z,0,0,-.12),()=>k.ball(.0035,.0075,.0062,{c:shade(skin,1.18),s:[.35,0,0,0],seg:8,rings:4}))))});
 // thumb points down-forward-inward
 const[ta,tb,td]=w.th,T=THUMB,r=T.r*fat,[l0,l1,l2]=T.l;
 k.at(thumbRest(),()=>{k.loft([{y:.012,rx:r*.95,rz:r*1.15,w:[[w.hand,1]],ao:.85},{y:0,rx:r*1.1,rz:r*1.2,w:[[w.hand,.5],[ta,.5]]},{y:-l0*.6,rx:r*1.05,rz:r*1.1,w:[[ta,1]]},{y:-l0,rx:r*1.04,rz:r*1.04,w:[[ta,.5],[tb,.5]],ao:.95},{y:-l0-l1*.5,rx:r*.93,rz:r*.95,w:[[tb,1]]},{y:-l0-l1,rx:r*.96,rz:r,w:[[tb,.5],[td,.5]]},{y:-l0-l1-l2*.6,rx:r*.82,rz:r*.92,w:[[td,1]]},{y:-l0-l1-l2*.9,rx:r*.6,rz:r*.7,w:[[td,1]]}],{seg,c:col,s,round0:.004,round1:.006})});
 if(!bare&&k.lod===0&&accent){ // knuckle guard and wrist strap make gloves read as gloves
  k.bone(H,()=>{k.at(M(.0155,-.080,-.001,0,0,.12),()=>k.box(.011,.026,.074,{c:accent,s:S.rubber,b:.005}));if(cuff)k.loft([{y:.004,rx:.0235,rz:.034,w:H,sharp:true},{y:-.013,rx:.0225,rz:.035,w:H,sharp:true}],{seg:14,c:accent,s:S.nylon,n:2.6})})}
}
export const thumbRest=()=>M(...THUMB.p,.62,0,-.38);
