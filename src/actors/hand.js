// Shared hand sculpt. Right hand in wrist space: fingers point -y, palm faces -x, thumb side -z (forward).
import {M,S,shade} from './kit.js';
export const FINGERS=[{n:'index',z:-.0315,y:-.092,l:[.043,.026,.021],r:.0098},{n:'middle',z:-.0105,y:-.096,l:[.047,.030,.022],r:.0101},{n:'ring',z:.0105,y:-.094,l:[.044,.028,.021],r:.0096},{n:'pinky',z:.030,y:-.087,l:[.034,.021,.018],r:.0086}];
export const THUMB={p:[-.012,-.028,-.034],l:[.038,.030,.022],r:.0122};
// w: {hand, f:[[a,b,c] x4], th:[a,b,c]} bone indices; opts: glove colour etc.
export function buildHand(k,w,{c,s=S.leather,skin,bare=false,accent,tips=false,cuff=true,fat=1}={}){
 const seg=k.lod?6:8,H=[[w.hand,1]],col=c;
 // Only the close rig articulates all three thumb bones. Keep crowd meshes intact.
 const close=tips&&!bare&&!k.lod&&w.th[0]!==w.th[2];
 const nail=(bone,x,y,z,r)=>k.bone(bone,()=>k.at(M(x,y,z,0,0,-.105),()=>
  k.ball(.00195,r*.61,r*.575,{c:shade(skin,1.16),s:S.skin,seg:8,rings:4})));
 // palm: slightly cupped, wider at knuckles, with thumb mound
 k.loft([{y:.012,rx:.0205,rz:.029,w:H},{y:-.006,rx:.0195,rz:.031,w:H},{y:-.03,rx:.019,rz:.0385,z:-.002,x:-.001,w:H},{y:-.06,rx:.0175,rz:.0425,w:H},{y:-.083,rx:.0155,rz:.0425,w:H,ao:.96},{y:-.098,rx:.0125,rz:.0385,x:-.002,w:H,ao:.85}],{seg:14,c:col,s,n:2.7,round1:.004});
 k.mid(()=>k.at(M(-.012,-.036,-.022,0,0,0),()=>k.bone(H,()=>k.ball(.0125,.027,.017,{c:col,s,seg:10,rings:6}))));
 FINGERS.forEach((f,i)=>{const[a,b,d]=w.f[i],r=f.r*fat,[l0,l1,l2]=f.l;let y=f.y;const R=(dy,q,ww,ao=1,x=0,cc)=>({y:y-dy,rx:r*q,rz:r*q*.97,z:f.z,x,w:ww,ao,c:cc});
  const sk=tips?S.skin:s;
  if(close){
   const pip=[[a,.5],[b,.5]],mid=[[b,1]],end=[[d,1]],cut=l0*.81;
   k.loft([
    R(-.019,.95,H,.8),R(0,1.13,[[w.hand,.5],[a,.5]],.93),R(l0*.42,1.04,[[a,1]]),
    R(cut-.003,1.03,[[a,1]],.88),{...R(cut-.002,1.10,[[a,1]],1,0,shade(col,1.35)),sharp:true},
    {...R(cut,1.09,[[a,1]]),sharp:true},{...R(cut+.00065,.96,[[a,1]],.75,0,skin),s:sk},
    R(l0-.003,1.0,[[a,.77],[b,.23]]),R(l0,1.02,pip,.93),
    R(l0+.004,.97,[[a,.14],[b,.86]]),R(l0+l1*.56,.87,mid),
    R(l0+l1,.9,[[b,.5],[d,.5]],.92),R(l0+l1+l2*.33,.87,end),
    R(l0+l1+l2*.68,.80,end,1,-.0008)
   ],{seg:10,c:col,s,round0:.004,round1:l2*.32});
   nail(d,r*.69,y-l0-l1-l2*.58,f.z,r);
   return
  }
  if(k.lod===2){k.loft([R(-.012,1.05,H),R(l0,1,[[a,.5],[b,.5]]),R(l0+l1+l2,.75,[[d,1]])],{seg:5,c:col,s,round1:.004});return}
  k.loft([R(-.02,.95,H,.8),R(0,1.12,[[w.hand,.5],[a,.5]],.95),R(l0*.45,.98,[[a,1]]),R(l0*.86,1.04,[[a,.75],[b,.25]]),R(l0*1.02,1.08,[[a,.5],[b,.5]],.93),{...R(l0*1.18,1,[[a,.2],[b,.8]],1,0,tips?skin:undefined),s:sk},R(l0+l1*.55,.95,[[b,1]]),R(l0+l1,1.0,[[b,.5],[d,.5]],.95),R(l0+l1+l2*.5,.92,[[d,1]]),R(l0+l1+l2*.85,.78,[[d,1]])],{seg,c:col,s,round0:.004,round1:r*.62});
  if(bare)k.fine(()=>k.bone(d,()=>k.at(M(r*.62,y-l0-l1-l2*.68,f.z,0,0,-.12),()=>k.ball(.0035,.0075,.0062,{c:shade(skin,1.18),s:[.35,0,0,0],seg:8,rings:4}))))});
 // thumb points down-forward-inward
 const[ta,tb,td]=w.th,T=THUMB,r=T.r*fat,[l0,l1,l2]=T.l;
 if(close){
  // A web from the base of the index finger follows the metacarpal.
  // The broad end stays planted on the palm even when opposing the thumb.
  k.loft([
   {x:-.011,y:-.017,z:-.025,rx:.009,rz:.010,w:H},
   {x:-.015,y:-.033,z:-.034,rx:.014,rz:.018,w:[[w.hand,.52],[ta,.48]]},
   {x:-.016,y:-.047,z:-.038,rx:.014,rz:.020,w:[[w.hand,.38],[ta,.62]]},
   {x:-.012,y:-.059,z:-.037,rx:.011,rz:.015,w:[[w.hand,.65],[ta,.35]]},
   {x:-.006,y:-.076,z:-.033,rx:.009,rz:.008,w:H}
  ],{seg:12,c:col,s,round0:.004,round1:.004});
  k.at(thumbRest(),()=>{
   const base=[[ta,1]],middle=[[tb,1]],end=[[td,1]],cut=l0+l1*.55;
   const T=(dy,q,ww,ao=1)=>({y:-dy,rx:r*q,rz:r*q*1.04,w:ww,ao});
   k.loft([
    T(-.012,1,H,.8),T(0,1.27,[[w.hand,.5],[ta,.5]]),
    T(l0*.45,1.33,base),T(l0*.78,1.19,base),
    T(l0,1.15,[[ta,.5],[tb,.5]],.97),T(l0+.006,1.06,[[ta,.14],[tb,.86]]),
    T(cut-.003,.99,middle,.84),{...T(cut-.002,1.05,middle),sharp:true,c:shade(col,1.48)},
    {...T(cut,1.04,middle),sharp:true},{...T(cut+.0007,.89,middle,.72),c:skin,s:S.skin},
    T(l0+l1-.004,.91,middle),T(l0+l1,.92,[[tb,.5],[td,.5]],.92),
    T(l0+l1+.004,.86,end),{...T(l0+l1+l2*.61,.8,end),x:-.001}
   ],{seg:14,c:col,s,round0:.004,round1:l2*.39});
   // Follow the same weight gradient as the leather. The welt bends
   // with the knuckle instead of floating above it during a reload.
   const path=[[.45,1.33],[.78,1.19],[1,1.15],[1+.006/l0,1.06],[(cut-.003)/l0,.99]];
   k.tube(path.map(([dy,q])=>[q*r*.86,-dy*l0,-q*r*.51,.00088]),{
    c:shade(col,1.95),s:S.canvas,seg:5,ws:[base,base,[[ta,.5],[tb,.5]],[[ta,.14],[tb,.86]],middle]
   });
   nail(td,r*.69,-l0-l1-l2*.52,0,r)
  })
 }else k.at(thumbRest(),()=>{k.loft([{y:.012,rx:r*.95,rz:r*1.15,w:[[w.hand,1]],ao:.85},{y:0,rx:r*1.1,rz:r*1.2,w:[[w.hand,.5],[ta,.5]]},{y:-l0*.6,rx:r*1.05,rz:r*1.1,w:[[ta,1]]},{y:-l0,rx:r*1.04,rz:r*1.04,w:[[ta,.5],[tb,.5]],ao:.95},{y:-l0-l1*.5,rx:r*.93,rz:r*.95,w:[[tb,1]]},{y:-l0-l1,rx:r*.96,rz:r,w:[[tb,.5],[td,.5]]},{y:-l0-l1-l2*.6,rx:r*.82,rz:r*.92,w:[[td,1]]},{y:-l0-l1-l2*.9,rx:r*.6,rz:r*.7,w:[[td,1]]}],{seg,c:col,s,round0:.004,round1:.006})});
 if(!bare&&k.lod===0&&accent){ // knuckle guard and wrist strap make gloves read as gloves
  k.bone(H,()=>{k.at(M(.0155,-.080,-.001,0,0,.12),()=>k.box(.011,.026,.074,{c:accent,s:S.rubber,b:.005}));if(cuff)k.loft([{y:.004,rx:.0235,rz:.034,w:H,sharp:true},{y:-.013,rx:.0225,rz:.035,w:H,sharp:true}],{seg:14,c:accent,s:S.nylon,n:2.6})})}
}
export const thumbRest=()=>M(...THUMB.p,.62,0,-.38);
