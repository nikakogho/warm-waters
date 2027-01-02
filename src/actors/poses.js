// Pose vector layout and the clip library. Clips write absolute values into P; the rig blends them by mask and weight.
// Hand positions are in the chest frame (origin = chest joint, x right, y up, -z forward), metres before scale.
let n=0;const I={};const def=(...k)=>{for(const q of k)I[q]=n++};
def('hx','hy','hz','hrx','hry','hrz','sx','sy','sz','hdx','hdy','hdz');           // hips offset+rotation, spine bend, head
def('rx','ry','rz','rroll','rflex','rcurl','rel','lx','ly','lz','lroll','lflex','lcurl','lel');// free hands: position, roll, wrist flex, finger curl, elbow swivel
def('wx','wy','wz','wrx','wry','wrz','wr','wl');                                   // weapon (chest frame) and hand-on-weapon weights
def('fr','fl','frx','fry','frz','frp','flx','fly','flz','flp');                    // direct foot weight, foot pos (character space) and pitch
def('jaw','shrug','lid','flex');
export const N=n;export {I};
const R=(x,lo,hi)=>{x=(x-lo)/(hi-lo);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};export const ss=R;
export const bump=(t,a,b,c,d)=>R(t,a,b)*(1-R(t,c,d));
const {sin,cos,PI,abs,max,min}=Math;
export const UPPER=[],ARMS=[],LEFT=[],RIGHT=[],BODY=[],HEAD=[];
for(const k in I){if(/^(sx|sy|sz|r|l|w|jaw|shrug|flex)/.test(k))UPPER.push(I[k]);if(/^(rx|ry|rz|rroll|rflex|rcurl|rel|wr$)/.test(k))RIGHT.push(I[k]);if(/^(lx|ly|lz|lroll|lflex|lcurl|lel|wl$)/.test(k))LEFT.push(I[k]);if(/^hd/.test(k))HEAD.push(I[k]);BODY.push(I[k])}
ARMS.push(...LEFT,...RIGHT);
export const rh=(P,x,y,z,roll=0,flex=0,curl=.3,el=0)=>{P[I.rx]=x;P[I.ry]=y;P[I.rz]=z;P[I.rroll]=roll;P[I.rflex]=flex;P[I.rcurl]=curl;P[I.rel]=el};
export const lh=(P,x,y,z,roll=0,flex=0,curl=.3,el=0)=>{P[I.lx]=x;P[I.ly]=y;P[I.lz]=z;P[I.lroll]=roll;P[I.lflex]=flex;P[I.lcurl]=curl;P[I.lel]=el};
const wp=(P,x,y,z,rx,ry,rz)=>{P[I.wx]=x;P[I.wy]=y;P[I.wz]=z;P[I.wrx]=rx;P[I.wry]=ry;P[I.wrz]=rz};
// ---- base stances --------------------------------------------------------------------------------------------
export function relaxed(P,a){const t=a.t+a.seed*10,s=sin(t*.43),b=sin(t*1.75);P.fill(0);P[I.fr]=P[I.fl]=0;
 P[I.hx]=.018*s;P[I.hrz]=-.028*s;P[I.sz]=.03*s;P[I.hy]=-.002-.003*abs(s);P[I.sx]=-.02+.010*b;P[I.shrug]=.012*b;P[I.hry]=.03*sin(t*.31);P[I.hdy]=.10*sin(t*.37+1)*max(0,sin(t*.13));P[I.hdx]=.03*sin(t*.53);
 rh(P,.246,-.31+.003*b,-.065,-.30,.0,.32,0);lh(P,-.246,-.31+.003*b,-.05,.30,0,.32,0);if(a.hold==='pistol')wp(P,.175,-.50,.005,-1.45,0,0);else wp(P,.06,-.20,-.20,-.45,.95,.1)}
export function carry(P,a){relaxed(P,a);const t=a.t+a.seed*10,b=sin(t*1.75),s=sin(t*.43);P[I.wr]=P[I.wl]=1;
 if(a.shield){P[I.wl]=0;lh(P,-.20,-.11,-.230,0,0,.96,.15);wp(P,.28,-.14,-.22,-.45,.04,0);return}
 if(a.hold==='pistol'){if(a.officer){if(a.spec.towel){P[I.wr]=P[I.wl]=0;lh(P,-.13,-.17,-.24,-1.5,0,.5,.1);rh(P,.05,-.21,.205,1.6,.2,.6,-.4);P[I.hdx]-=.06;return}P[I.wl]=0;P[I.wr]=0;lh(P,-.05,-.20,.20,-1.6,.2,.6,.4);rh(P,.05,-.21,.205,1.6,.2,.6,-.4);P[I.sx]=-.05;return}P[I.wl]=0;wp(P,.24,-.30,-.12,-1.05,.12,0);return}
 if(a.hold==='mg'){wp(P,.17,-.155+.004*b,-.10,-.22,.52,0);return}
 if(a.sniper){wp(P,.17,-.13+.004*b,-.135,-.42,.85,.12);return}
 if(a.style===1){wp(P,.135,-.02+.004*b,-.205,.62,.72,.25);return}                  // high port
 wp(P,.125,-.115+.004*b,-.215,-.50+.03*s,.62,.10)}                                 // low ready across the body
export function sit(P,a){const t=a.t+a.seed*10,b=sin(t*1.6),h=(a.seat??.44)/a.scale;P.fill(0);P[I.hy]=h+.125-.97;P[I.hz]=.06;P[I.hrx]=.10;P[I.sx]=-.16+.012*b+(a.armed?-.12:0);P[I.fr]=P[I.fl]=1;P[I.frx]=.15;P[I.frz]=-.40;P[I.flx]=-.16;P[I.flz]=-.36;P[I.hdy]=.18*sin(t*.4)*max(0,sin(t*.17));P[I.hdx]=.05;P[I.shrug]=.01*b;if(a.spec.lap){P[I.frx]=.09;P[I.flx]=-.09;P[I.flz]=-.40} // knees together in a skirt
 if(a.broken){P[I.frz]=-.80;P[I.frx]=.10;P[I.hrx]=.16;P[I.sx]=.06+.02*b;P[I.hdx]=-.06}
 if(a.vehicleSeat){
  // Feet stay in the footwell even when ducking into the cab. The
  // roof-line silhouette, eye point and hands all follow this one rig.
  const {role,cover,entry,hatch}=a.vehicleSeat;
  P[I.hz]=.035;P[I.sx]=-.105+.014*b-.25*entry-.12*cover;
  P[I.hy]-=.09*entry+.035*cover;
  P[I.hdy]+=(role==='passenger'?.48:.085)*sin(t*1.12);
  P[I.hdx]+=.25*cover;P[I.sy]=entry*(role==='driver'?-.35:.35);
  if(role==='bench'){
   P[I.wr]=P[I.wl]=1;wp(P,.125,-.12,-.21,.08,1.28,.07)
  }else if(hatch){
   rh(P,.15,-.08,-.17,.95,0,.68,.16);lh(P,-.15,-.08,-.17,-.95,0,.68,-.16)
  }else if(role==='driver'){
   // Ural rim centre is (-.01,.394,.43) from the seat, radius .248.
   // The lower corners rise towards the windscreen at about 45°.
   const turn=.012*sin(t*1.7);
   rh(P,.286,.040+turn,-.365-turn,-.06,.07,.88,.12);
   lh(P,-.261,.030-turn,-.365+turn,.06,.07,.88,-.12)
  }else{
   rh(P,.14,-.14,-.30,-1.1,0,.3,.08);lh(P,-.14,-.14,-.30,1.1,0,.3,-.08)
  }
  return
 }
 // The seated apron rides up over the thighs. Rest both palms on top,
 // with the knuckles forward and the thumbs facing each other.
 if(a.spec.apronLap&&!a.armed){
  rh(P,.157,-.094,-.32,-1.04,0,.36,.08);
  lh(P,-.157,-.094,-.32,1.04,0,.36,-.08);return
 }
 rh(P,.17,-.235,-.27,.9,-.15,.3,.2);lh(P,-.17,-.235,-.27,-.9,-.15,.3,-.2);if(a.armed){P[I.wr]=P[I.wl]=1;wp(P,.13,-.20,-.24,-.12,.95,.1)}}
export function surrender(P,a){
 // Release the grip, flinch and open the empty hands before straightening.
 // The support hand leads by a fraction of a beat as the rifle falls.
 const t=a.t,u=a.modeT??1,r=R(u,.04,.44),l=R(u,0,.35);
 relaxed(P,a);
 const w=.004*sin(t*9),dip=bump(u,0,.15,.23,.53);
 rh(P,.14+.16*r,-.14+.44*r+w,-.30+.20*r,PI*.95*r,.1,.65-.55*r,-.35);
 lh(P,-.16-.14*l,-.06+.36*l-w,-.37+.27*l,-PI*.95*l,.1,.52-.42*l,.35);
 P[I.wr]=P[I.wl]=0;P[I.sx]=.03-.12*dip;P[I.hdx]=-.10-.17*dip;
 P[I.shrug]=.06*r;P[I.hy]=-.03-.055*dip
}
export function bound(P,a){relaxed(P,a);const b=sin(a.t*1.4);rh(P,.045,-.27,-.27+.003*b,.9,-.2,.5,.1);lh(P,-.045,-.27,-.27+.003*b,-.9,-.2,.5,-.1);P[I.sx]=-.12;P[I.hdx]=-.12}
export function panic(P,a){
 const t=a.t+a.seed*7,q=sin(t*13)*.006;
 // Keep a forearm across the temple while running. The locomotion layer
 // lifts and swings the hands, so lower the wrist target and counter-swing.
 // As the feet settle, fold back into the two-handed protective crouch.
 const dash=R(-(a.vz||0),.75,3.45)*(a.gait||0);
 P.fill(0);P[I.hy]=-.42+.37*dash;P[I.hz]=.06-.05*dash;
 P[I.sx]=-.75+.57*dash;P[I.hrx]=-.18+.14*dash;P[I.hdx]=-.35+.12*dash;
 rh(P,.105+.075*dash,.30+q-.119*dash,-.12+dash*(.084-.248*sin((a.phase||0)*2*PI)),2.2,.5,.5,-.8);
 lh(P,-.105-.143*dash,.30-q-.63*dash,-.12+.07*dash,-2.2+1.9*dash,.5-.45*dash,.5,.8);
 P[I.shrug]=.1;P[I.fr]=P[I.fl]=0
}
// both hands on his own rifle, held across the chest against somebody who wants it. a.push: 1 he is winning, -1 he is losing
export function struggle(P,a){const t=a.t,u=max(-1,min(1,a.push||0)),j=sin(t*17)*.010+sin(t*11.3)*.008;relaxed(P,a);P[I.wr]=P[I.wl]=1;P[I.hy]=-.09;P[I.hz]=-.05*u;P[I.hrx]=-.10*u;P[I.sx]=-.16*u-.04;P[I.sy]=.10*sin(t*3.1);P[I.sz]=.05*sin(t*2.3);P[I.hdx]=.10+.1*u;P[I.jaw]=.10+.05*sin(t*8);P[I.shrug]=.05;wp(P,.17+j,.10+.03*sin(t*2.7),-.36-.05*u,.02+j,1.42,.16*sin(t*2.1))}
export function grabbed(P,a){ // taken from behind: pulled back, hands to the throat, knees going
 const t=a.modeT,k=R(t,0,.16),s=R(t,.45,1.1),j=sin(t*26)*.012*(1-s);relaxed(P,a);P[I.hy]=-.07*k-.30*s;P[I.hz]=.05*k+.10*s;P[I.hrx]=.22*k+.12*s;P[I.sx]=.30*k+.05*s;P[I.sy]=.12*sin(t*9)*(1-s);P[I.hdx]=.45*k-.25*s;P[I.hdy]=.3*k+j*3;P[I.jaw]=.22*k*(1-s*.6);
 rh(P,.10+.12*s,.17-.36*s,-.19+j,1.7*(1-s),.4,.55,-.3);lh(P,-.10-.14*s,.17-.34*s,-.19-j,-1.7*(1-s),.4,.55,.3);P[I.wr]=0;P[I.wl]=0;P[I.shrug]=.1*(1-s);P[I.lid]=.5*s}
// ---- one-shot / looping clips: {dur, mask, fn(P,t,a), in, out, loop}. P arrives holding the current base pose. ------------
const talkA=(P,t,a)=>{const s=a.seed*20,g=sin(t*2.1+s)*.5+.5,h=sin(t*1.7+s*2)*.5+.5;P[I.jaw]=max(0,.10*sin(t*11+sin(t*3)*2))*(.6+.4*sin(t*2.3));P[I.hdx]+=.05*sin(t*2.6);P[I.hdy]+=.07*sin(t*1.3);P[I.hdz]=.04*sin(t*1.9);P[I.sy]+=.05*sin(t*1.1)};
export const HATOFF=.78;
export const CLIPS={
 readPaper:{loop:true,mask:BODY,in:.34,out:.2,fn(P,t){
  const open=R(t,.3,.76),x=.118+.049*open,y=-.14+.19*open+.004*sin(t*4),z=-.18-.184*open;
  rh(P,x,y,z,-.1,.1,.5,.18);lh(P,-x,y,z,.1,.1,.5,.18);
  P[I.sx]=-.105;P[I.hdx]=-.46;P[I.hdy]=.085*sin(t*3)
 }},
 readAlong:{loop:true,mask:BODY,in:.58,out:.25,fn(P,t){
  P[I.sx]=-.23;P[I.hdx]=-.29;P[I.hdy]=.12*sin(t*2);P[I.hz]=-.042
 }},
 tuckPaper:{dur:.56,mask:BODY,in:.04,out:.16,fn(P,t){
  const shut=R(t,.01,.30),pocket=R(t,.17,.46),x=.167-.049*shut,y=.05-.12*pocket,z=-.364+.256*pocket;
  rh(P,x+.13*pocket,y,z,-.1,.1,.55,.18);lh(P,-x+.13*pocket,y,z,.1,.1,.55,.18);
  P[I.hdx]=-.46*(1-shut)
 }},
 // Disarmed soldier melee knife guard and diagonal lunge slash (inspired by Two Cups knife pose).
 knifeReady:{loop:true,mask:UPPER,in:.18,out:.22,fn(P,t){
  const b=sin(t*3.8)*.008;
  P[I.wr]=P[I.wl]=0;
  rh(P,.22,-.04+b,-.31,.12,-.12,.92,-.18);
  lh(P,-.22,-.06-b,-.34,.55,.08,.45,.18);
  P[I.sx]-=.08;P[I.sy]=-.14;P[I.shrug]=.04
 }},
 knifeSlash:{dur:.72,mask:UPPER,in:.06,out:.18,fn(P,t){
  const w=R(t,.0,.32),s=R(t,.34,.50),f=R(t,.52,.72);
  P[I.wr]=P[I.wl]=0;
  const x=.22+.12*w-.30*s+.14*f,y=-.02+.36*w-.42*s+.06*f,z=-.24+.10*w-.34*s+.18*f;
  rh(P,x,y,z,1.35*w+.35*s-.4*f,-.18,.95,-.35);
  lh(P,-.24,-.08-.04*s,-.26+.08*w,.45,.08,.5,.2);
  P[I.sx]=.08*w-.28*s+.14*f;P[I.sy]=-.34*w+.64*s-.22*f
 }},
 // Kneeling field aid. Retain the rifle in the right hand and press,
 // regrip and tighten with the left rather than aiming at the casualty.
 dressWound:{dur:3,mask:BODY,in:.24,out:.32,fnFree:true,fn(P,t){
  const reach=bump(t,.16,.58,2.45,2.8),pull=bump(t,1.05,1.26,1.42,1.69)+bump(t,1.97,2.17,2.28,2.48);
  P[I.wl]=0;P[I.sx]-=.22*reach;P[I.sy]+=.14*reach;P[I.hdx]=-.25;
  P[I.wx]+=.1;P[I.wry]-=.34;
  lh(P,-.14-.06*pull,-.08+.13*reach,-.20-.36*reach+.095*pull,-1.32+.48*pull,.12,.21+.32*pull,.27)
 }},
 talk:{dur:3.4,mask:BODY,in:.3,out:.4,fn(P,t,a){talkA(P,t,a);if(a.armed&&!a.sitting&&a.hold!=='pistol'){P[I.wl]*=1-bump(t,.4,.7,2.2,2.7);const g=bump(t,.4,.8,2.2,2.7);if(g>0)lh(P,-.24-.05*sin(t*4),-.10+.04*sin(t*5),-.30,-1.5+.6*sin(t*3.3),.1,.15,0);return}
  const g=bump(t,.1,.6,2.5,3.2),q=sin(t*3.1+a.seed*9),r=sin(t*2.3+1);const mR=(x,y,z,ro,cu)=>{P[I.rx]+=(x-P[I.rx])*g;P[I.ry]+=(y-P[I.ry])*g;P[I.rz]+=(z-P[I.rz])*g;P[I.rroll]+=(ro-P[I.rroll])*g;P[I.rcurl]=.2},mL=(x,y,z,ro)=>{const h=g*(.45+.55*R(sin(t*1.2+a.seed*5),-.2,.5));P[I.lx]+=(x-P[I.lx])*h;P[I.ly]+=(y-P[I.ly])*h;P[I.lz]+=(z-P[I.lz])*h;P[I.lroll]+=(ro-P[I.lroll])*h;P[I.lcurl]=.2};mR(.20+.05*q,-.10+.06*r,-.32,1.35+.5*q);mL(-.21-.04*r,-.12+.05*q,-.30,-1.35+.5*r);P[I.wr]=0;P[I.wl]=0}},
 point:{dur:1.9,mask:BODY,in:.18,out:.35,fn(P,t,a){const d=a.dirL,k=1;const x=-.20+d.x*.52,y=.17+d.y*.45,z=.02+d.z*.52;lh(P,x+.02*sin(t*9)*0,y+.012*sin(t*8),z,-.9,-.05,.06,0);P[I.wl]=0;P[I.sy]+=.18+max(-.3,min(.3,-d.x*.4));P[I.hdy]+=-Math.atan2(d.x,-d.z)*.7;P[I.jaw]=.09*max(0,sin(t*12))*(t<1.2?1:0)}},
 salute:{dur:2.0,mask:BODY,in:.16,out:.25,fn(P,t,a){rh(P,.215,.325,-.115,2.5,-.15,.0,-.5);P[I.wr]=0;P[I.sx]=.04;P[I.hrz]=0;P[I.hx]=0;P[I.shrug]=.02;P[I.hdx]=.03}},
 alert:{dur:1.0,mask:BODY,in:.07,out:.4,fn(P,t,a){const k=1-R(t,.25,.9);P[I.hy]-=.07*k;P[I.sx]+=.10*k;P[I.shrug]=.07*k;P[I.hdy]+=.35*sin(t*7)*R(t,.3,.5)*(1-R(t,.8,1));P[I.jaw]=.10*k;if(a.armed){P[I.wy]+=.09;P[I.wrx]*=.35;P[I.wry]*=.6}else{P[I.ry]+=.16;P[I.ly]+=.16;P[I.rz]-=.12;P[I.lz]-=.12}}},
 throw:{dur:1.35,mask:BODY,in:.14,out:.3,fn(P,t,a){P[I.wr]=0;const u=R(t,.12,.55),v=R(t,.58,.76),f=R(t,.80,1.2);P[I.sy]=-.62*u*(1-v)+.55*v*(1-f);P[I.hry]=-.25*u*(1-v)+.18*v*(1-f);P[I.sx]=.16*u*(1-v)-.30*v*(1-f);P[I.hdy]=.4*u*(1-v)-.3*v*(1-f);
  const x=.22+.12*u*(1-v)-.12*v,y=-.18+.50*u-.30*v-.12*f,z=-.12+.30*u-.62*v+.28*f;rh(P,x,y,z,1.2-.8*v,.35*u-.7*v,.75*(1-v)+.05,-.6*u*(1-f));P[I.wl]=0;lh(P,-.22-.04*u,-.02+.12*u*(1-v),-.30*u-.1,-.8,0,.1,0);if(a.armed){P[I.wx]=-.02;P[I.wy]=-.20;P[I.wz]=-.17;P[I.wrx]=-.35;P[I.wry]=.9;P[I.wl]=1}}},
 cheer:{dur:3.2,mask:BODY,in:.2,out:.5,fn(P,t,a){const b=abs(sin(t*5.2)),c=sin(t*5.2+a.seed*3);P[I.wr]=0;P[I.wl]=0;rh(P,.29+.03*c,.55+.07*b,-.07,2.6,-.1,.95,-.25);if(a.seed>.45)lh(P,-.29,.53+.07*abs(cos(t*5)),-.07,-2.6,-.1,.95,.25);else lh(P,-.20,-.13,-.24,-1.2,0,.9,0);P[I.hy]=-.045+.05*b;P[I.sx]=.12;P[I.hdx]=.18;P[I.jaw]=.16+.08*b}},
 toast:{dur:7,mask:BODY,in:.6,out:.7,fn(P,t,a){talkA(P,t*.8,a);const u=R(t,4.6,5.2),d=R(t,5.3,5.8)*(1-R(t,6.3,6.8));rh(P,.17-.09*d,.14+.17*u-.02*d+.012*sin(t*2),-.36+.20*d,.3,-.45,.62,-.2);P[I.hdx]+=.08*u+.28*d;P[I.sx]+=.03;if(d>.2)P[I.jaw]=0;lh(P,-.13,-.16,-.20,-1.3,0,.35,0);P[I.wr]=P[I.wl]=0}},
 valve:{dur:6,loop:1,mask:BODY,in:.35,out:.5,fn(P,t,a){const p=(t*.62)%1,u=p<.6?R(p,0,.6):1-R(p,.62,1),g=p<.6?1:0,an=-.75+1.5*u;const Rr=.17;P[I.sx]=-.34-.05*g;P[I.hy]=-.10-.02*g;P[I.sy]=.20*sin(an);P[I.hx]=.03*sin(an);rh(P,Rr*cos(an)+.0,-.08+Rr*sin(-an),-.40,.9,0,.85,0);lh(P,-Rr*cos(an),-.08+Rr*sin(an),-.40,-.9,0,.85,0);P[I.wr]=P[I.wl]=0;P[I.hdx]=.10}},
 flag:{dur:6,loop:1,mask:BODY,in:.35,out:.5,fn(P,t,a){const h=q=>{q=q%1;return q<.62?R(q,0,.62):1-R(q,.62,1)};const u=h(t*.75),v=h(t*.75+.5);P[I.sx]=.10-.10*abs(u-v);P[I.hdx]=.42;P[I.hy]=-.03*abs(u-v);rh(P,.05,.44-.52*u,-.28,1.7*(1-u*.4),0,.85,-.2);lh(P,-.05,.44-.52*v,-.28,-1.7*(1-v*.4),0,.85,.2);P[I.wr]=P[I.wl]=0}},
 // takes his cap off (grip at HATOFF s, both hands on it from 2.3 s) and stays like that
 hatoff:{dur:30,mask:BODY,in:.25,out:.6,fn(P,t,a){const u=R(t,0,HATOFF-.08),v=R(t,HATOFF+.06,HATOFF+.75),w=R(t,HATOFF+.35,HATOFF+1.35),L=(p,q,r,s)=>{const x=p+(q-p)*u,y=x+(r-x)*v;return y+(s-y)*w};
  rh(P,L(P[I.rx],.159,.175,.198),L(P[I.ry],.434,.47,-.212),L(P[I.rz],-.172,-.27,-.169),L(-.30,1.886,1.7,.03),L(0,-.03,-.03,0),L(.32,.45,.55,.55),L(0,-.11,-.11,-.26));const m=(p,q)=>p+(q-p)*w;lh(P,m(P[I.lx],-.088),m(P[I.ly],-.205),m(P[I.lz],-.326),m(.30,.01),m(0,-.12),m(.32,.6),0);P[I.wr]=P[I.wl]=0;P[I.hdx]=.06*u-.30*w;P[I.hdy]*=1-u;P[I.sx]-=.05*w}},
 // digging snow: bend, push, lift, throw over the side (the shovel itself: winter/finale.js)
 dig:{dur:1.9,loop:1,mask:BODY,in:.4,out:.4,fn(P,t,a){const u=((t+a.seed*1.9)%1.9)/1.9,d=bump(u,.02,.24,.40,.62),l=bump(u,.42,.62,.74,.96);P[I.wr]=P[I.wl]=0;P[I.hy]=-.06-.13*d;P[I.sx]=-.42-.34*d+.12*l;P[I.sy]=.12+.62*l;P[I.hrx]=-.10-.06*d;P[I.hdx]=-.34;rh(P,.17,-.20-.06*d+.10*l,-.20-.10*d,.9,0,.95,0);lh(P,-.04,-.36-.10*d+.22*l,-.46-.10*d,-.9,0,.95,0)}},
 wave:{dur:2.6,mask:BODY,in:.25,out:.35,fn(P,t,a){rh(P,.30+.07*sin(t*8),.42,-.10,2.9,0,.02,-.3);P[I.wr]=0;P[I.hdz]=.08}},
 reload:{dur:2.4,mask:[...LEFT,...HEAD,I.sx,I.sy,I.wx,I.wy,I.wz,I.wrx,I.wry,I.wrz,I.shrug],in:.18,out:.25,weapon:true,fn(P,t,a){const u=t/2.4;P[I.wx]=.155;P[I.wy]=.015;P[I.wz]=-.17;P[I.wrx]=.34-.1*bump(u,.7,.76,.8,.86);P[I.wry]=.38;P[I.wrz]=.42*bump(u,.05,.18,.74,.84);P[I.hdx]=-.32*bump(u,.05,.2,.8,.95);P[I.hdy]=.05;P[I.sx]+=-.06;
  P[I.wl]=0;a.magT=u;// hand path: magazine -> pouch -> magazine -> bolt
  const k1=R(u,.06,.18),k2=R(u,.26,.40),k3=R(u,.46,.60),k4=R(u,.68,.78),k5=R(u,.84,.98);const Mx=-.005,My=-.09,Mz=-.32,Bx=-.10,By=-.27,Bz=-.13,Cx=.10,Cy=.055,Cz=-.27;
  let x=P[I.lx],y=P[I.ly],z=P[I.lz];const L=(q,X,Y,Z)=>{x+=(X-x)*q;y+=(Y-y)*q;z+=(Z-z)*q};x=-.02;y=-.02;z=-.42;L(k1,Mx,My,Mz);L(k2,Bx,By,Bz);L(k3,Mx,My,Mz);L(k4,Cx,Cy,Cz+.06*R(u,.79,.83));L(k5,-.02,-.02,-.42);lh(P,x,y,z,-1.9+.8*k4,0,.6+.2*sin(u*20),0)}},
 dead:{dur:1,mask:BODY,in:.1,out:.1,fn(){}}};
