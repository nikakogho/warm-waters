// Wearables: armour, headgear, bags, scarves.
import {M,S,col,mix,shade} from './kit.js';import {B} from './bones.js';import {section,torsoW,SHIRT} from './body.js';import {headY as HY,wrap} from './head.js';import {vn,puff} from './cloth.js';
const ang=(y,d,pad,t,out=0)=>{const q=section(y,d,pad),cs=Math.cos(t),sn=Math.sin(t),e=2/q.n;return[Math.sign(cs)*Math.abs(cs)**e*(q.rx+out),y,Math.sign(sn)*Math.abs(sn)**e*((sn<0?q.rf:q.rb)+out)+q.z,Math.atan2(-cs,-sn)]}; // point + yaw facing outward
export const onBody=(k,d,y,deg,pad,fn,tiltX=0)=>{const t=(deg-90)*Math.PI/180,p=ang(y,d,pad,t);k.at(M(p[0],p[1],p[2],tiltX,p[3],0),fn)}; // local -z faces outward; deg 0 = front, + = right
// Padded panel lying on the body between two angles (deg, 0 = front, + = right): plates, flaps, cummerbunds. taper narrows the top.
export function panel(k,d,{y0,y1,a0=-40,a1=40,pad=.02,th=.02,c,s=S.nylon,taper=1,puff=0,wf=torsoW,drop=0}){const L=k.lod,U=L===2?[0,.03,.5,.97,1]:L?[0,.03,.3,.7,.97,1]:[0,.015,.05,.28,.5,.72,.95,.985,1],V=L===2?[0,.02,.98,1]:L?[0,.02,.5,.98,1]:[0,.012,.045,.35,.65,.955,.988,1],e=(u,A)=>{const i=A.indexOf(u);return i===0||i===A.length-1?0:(L===0&&(i===1||i===A.length-2))?.72:1},m=(a0+a1)/2,h=(a1-a0)/2;
 return k.surface(V.map(v=>({c,s,ao:v<.02?.7:1,pts:U.map(u=>{const y=y0+(y1-y0)*v-drop*(1-(2*u-1)**2)*(1-v),t=((m+(2*u-1)*h*(1+(taper-1)*v))-90)*Math.PI/180,q=Math.min(e(u,U),e(v,V)),b=q?0:-.012,p=ang(y,d,pad,t,th*q+b+puff*(1-(2*u-1)**2)*(1-(2*v-1)**2));return[p[0],y,p[2],q>0&&q<1||L&&q===1&&(u<.05||u>.95)?1:0]})})),{closed:false,wf:(x,y)=>wf(x,y)})}
// strap laid over the torso through [height, degrees, offset] points
export const strapOn=(k,d,P,{c,s=S.nylon,r=.013,flat=.28,pad=.02}={})=>{const A=P.map(([y,a,o=0])=>ang(y,d,pad,(a-90)*Math.PI/180,o));k.tube(A.map(p=>[p[0],p[1],p[2],r]),{c,s,seg:6,flat,round:false,up:[.6,.75,0],ws:P.map(p=>torsoW(0,p[0]))})};
export function belt(k,d,{c=0x2c2a24,pad=.016,y=.985,buckle=0x8a7a55,h=.045,s=S.nylon}={}){k.loft([section(y-h/2,d,pad),section(y-h/2+.001,d,pad+.006),section(y+h/2,d,pad+.006),section(y+h/2+.001,d,pad)].map(r=>({...r,sharp:true})),{seg:24,c,s,cap0:false,cap1:false,wf:torsoW});if(buckle)k.bone(B.hips,()=>onBody(k,d,y,0,pad+.008,()=>k.box(.055,h*.9,.012,{c:buckle,s:S.metal,b:.004})))}
export function pouch(k,d,y,deg,pad,w,h,dp,c,{flap=true,bone=B.spine,s=S.nylon}={}){k.bone(bone,()=>onBody(k,d,y,deg,pad+dp/2-.003,()=>{k.box(w,h,dp,{c,s,b:.007,taper:.96});if(flap)k.mid(()=>{k.at(M(0,h*.30,-.003),()=>k.box(w*1.05,h*.45,dp*1.06,{c:shade(c,1.12),s,b:.006}));k.at(M(0,h*.02,-dp/2-.004),()=>k.box(.014,.022,.006,{c:shade(c,.55),s,b:.002}))})}))}
export function vest(k,d,{c=0x3f4838,pad=.028,y0=1.075,y1=1.405,pouches=true,c2,thick=1}={}){const pc=c2??shade(c,1.12);
 const R=[[y0,-.010],[y0+.004,.002],[y0+.02,.006],[1.16,.007],[1.25,.008*thick],[1.33,.007],[y1-.03,.002],[y1,-.004],[y1+.012,-.022]].map(([y,p],i)=>({...section(y,d,pad+p*thick),n:2.9,sharp:i===1,ao:i<2?.6:1}));k.loft(R,{seg:30,c,s:S.molle,wf:torsoW,cap0:false,cap1:false});
 // front + back plates standing proud, shoulder straps
 k.bone(B.chest,()=>{onBody(k,d,1.285,0,pad+.012,()=>k.box(.235,.225,.028,{c,s:S.nylon,b:.02,taper:.86,tz:1}));onBody(k,d,1.27,180,pad+.012,()=>k.box(.26,.27,.03,{c,s:S.nylon,b:.02,taper:.9,tz:1}));
  k.both(()=>k.tube([[.082,1.36,-.142,.026],[.092,1.425,-.108,.026],[.098,1.468,-.03,.026],[.094,1.455,.055,.026],[.084,1.37,.135,.026]],{c:shade(c,.86),s:S.nylon,seg:8,flat:.42,up:[1,0,0]}))});
 k.mid(()=>{for(const y of[1.225,1.335])k.bone(B.chest,()=>onBody(k,d,y,0,pad+.028,()=>k.box(.21,.022,.006,{c:shade(c,.74),s:S.nylon,b:.002})))});
 if(pouches){for(const a of[-26,0,26])pouch(k,d,1.135,a,pad+.012,.074,.135,.042,pc);pouch(k,d,1.12,68,pad+.008,.075,.11,.05,pc);pouch(k,d,1.12,-68,pad+.008,.075,.11,.05,pc);
  k.bone(B.chest,()=>{onBody(k,d,1.33,-30,pad+.034,()=>{k.box(.045,.10,.03,{c:0x20231e,s:S.rubber,b:.005});k.mid(()=>k.at(M(.012,.10,0),()=>k.loft([[-.05,.004,.004],[.09,.0025,.0025]],{c:0x151613,s:S.rubber,seg:5})))});onBody(k,d,1.30,33,pad+.03,()=>k.box(.055,.05,.03,{c:pc,s:S.nylon,b:.007}))})}}
// Plate carrier: cummerbund with webbing, front and back plate bags, padded shoulder straps, magazine pouches with magazines showing, radio, medical and utility pouches.
export function carrier(k,d,{c=0x43483d,c2,mags='open',radio=true,admin=true,back=true,med=0x43483d,cable=true}={}){const pc=c2??shade(c,1.10),dk=shade(c,.72);
 k.loft([1.085,1.09,1.13,1.19,1.235,1.24].map((y,i)=>({...section(y,d,i===0||i===5?.012:.026),n:2.6,sharp:i===1||i===4,ao:i<2?.7:1})),{seg:30,c:shade(c,.94),s:S.molle,wf:torsoW,cap0:false,cap1:false});
 for(const m of back?[0,180]:[0])panel(k,d,{y0:1.095,y1:m?1.415:1.395,a0:m-43,a1:m+43,taper:.66,pad:.022,th:.030,c,s:S.molle,puff:.004});
 k.mid(()=>{for(const m of[0,180])panel(k,d,{y0:1.345,y1:1.385,a0:m-27,a1:m+27,pad:.050,th:.007,c:dk,s:S.nylon});
  k.both(()=>{const o=.030;strapOn(k,d,[[1.355,31,o],[1.405,38,.022]],{c:shade(c,.86),r:.024,flat:.4});k.bone(B.chest,()=>k.tube([[.088,1.380,-.146,.026],[.099,1.430,-.113,.028],[.108,1.473,-.052,.030],[.109,1.480,.010,.030],[.103,1.455,.075,.028],[.090,1.400,.142,.026]],{c:shade(c,.9),s:S.canvas,seg:8,flat:.34,up:[1,0,0]}));
   k.bone(B.chest,()=>k.at(M(.098,1.437,-.130,-.72,.1),()=>k.box(.036,.014,.012,{c:0x20211c,s:S.rubber,b:.003})))})});
 if(k.lod===2)k.both(()=>k.bone(B.chest,()=>k.tube([[.090,1.385,-.142,.026],[.106,1.484,-.02,.030],[.090,1.400,.142,.026]],{c:shade(c,.9),s:S.nylon,seg:5,flat:.42,up:[1,0,0]})));
 if(admin)k.mid(()=>panel(k,d,{y0:1.285,y1:1.342,a0:-20,a1:14,pad:.050,th:.014,c:pc,s:S.canvas,puff:.003}));
 // front magazine row
 if(mags)for(const a of[-25,0,25])k.bone(B.spine,()=>onBody(k,d,1.165,a,.052+.018,()=>{if(mags==='open'){k.box(.070,.110,.036,{c:pc,s:S.canvas,b:.009,taper:1.03});k.mid(()=>{k.at(M(-.002,.075,.002,0,0,0),()=>k.box(.050,.060,.022,{c:0x23251f,s:S.rubber,b:.005}));k.at(M(0,.012,-.020),()=>k.box(.072,.016,.004,{c:dk,s:S.nylon,b:.002}));k.fine(()=>k.tube([[-.030,.045,-.016,.0022],[-.012,.108,-.012,.0022],[.012,.108,-.012,.0022],[.030,.045,-.016,.0022]],{c:0x15160f,s:S.nylon,seg:4}))})}
   else{k.box(.074,.135,.040,{c:pc,s:S.canvas,b:.011,taper:.97});k.mid(()=>{k.at(M(0,.040,-.003),()=>k.box(.078,.062,.044,{c:shade(pc,1.06),s:S.canvas,b:.009}));k.at(M(0,.002,-.024),()=>k.box(.018,.034,.006,{c:dk,s:S.nylon,b:.002}))})}}));
 // sides: utility pouches, medical pouch with a pull tab
 pouch(k,d,1.165,66,.030,.085,.105,.052,pc,{s:S.canvas});pouch(k,d,1.16,-70,.030,.095,.120,.056,med,{s:S.canvas});
 // radio behind the left shoulder, antenna, cable to the chest switch
 if(radio)k.bone(B.chest,()=>onBody(k,d,1.285,-112,.040,()=>{k.at(M(0,-.02,0),()=>k.box(.068,.125,.044,{c:pc,s:S.canvas,b:.010}));k.mid(()=>{k.at(M(0,.062,0),()=>k.box(.054,.045,.030,{c:0x1c1e1a,s:S.rubber,b:.005}));k.at(M(.016,.085,0),()=>k.loft([[0,.006,.006],[.03,.0055,.0055],[.035,.0032,.0032],[.27,.0022,.0022]],{c:0x131411,s:S.rubber,seg:6}));k.at(M(-.012,.088,0),()=>k.loft([[0,.006,.006],[.012,.006,.006]],{c:0x131411,s:S.rubber,seg:6}))})}));
 if(cable)k.fine(()=>{strapOn(k,d,[[1.37,-105,.050],[1.415,-70,.034],[1.40,-42,.050],[1.34,-30,.046],[1.315,-24,.046]],{c:0x131411,s:S.rubber,r:.0032,flat:1});k.bone(B.chest,()=>onBody(k,d,1.315,-25,.066,()=>k.box(.030,.044,.018,{c:0x1b1c18,s:S.rubber,b:.004})))});
 if(back)k.mid(()=>k.bone(B.chest,()=>k.tube([[-.035,1.405,.172,.008],[-.03,1.432,.178,.008],[.03,1.432,.178,.008],[.035,1.405,.172,.008]],{c:dk,s:S.nylon,seg:5,flat:.5})))}
// Loose neck tube; up pulls it over the nose
export function gaiter(k,{c=0x565848,s=S.cloth,up=true,f0}={}){const w=(x,y)=>y<1.48?[[B.chest,.7],[B.neck,.3]]:y<1.545?[[B.chest,.25],[B.neck,.75]]:[[B.neck,.55],[B.head,.45]];
 k.loft([{y:1.450,rx:.128,rf:.088,rb:.102,z:.010,ao:.75},{y:1.476,rx:.118,rf:.093,rb:.102,z:.008},{y:1.505,rx:.096,rf:.088,rb:.092,z:.004},{y:1.534,rx:.083,rf:.083,rb:.083,z:.002},{y:1.560,rx:.071,rf:.079,rb:.074,z:.002},{y:up?1.592:1.572,rx:.064,rf:up?.082:.072,rb:.070,z:.004,ao:.9},{y:up?1.600:1.560,rx:.050,rf:.060,rb:.055,z:.004,ao:.5}],{seg:26,dy:.0095,c,s,cap0:false,cap1:false,wf:w,f:(q,t,r)=>{const n=vn(Math.cos(t)*1.5,q[1]*14,Math.sin(t)*1.5+4),a=.0055*puff(q[1]*88+1.3*Math.sin(t+.5)+.9*Math.sin(2*t+1)+2.5*n)*(r.ao<.7?0:1),l=Math.hypot(q[0],q[2])||1;q[0]+=q[0]/l*a;q[2]+=q[2]/l*a;q[1]+=.006*Math.sin(t+.8);return q}});
 if(up)wrap(k,{c,s,top:.074,f0})}
// Eye protection: a wrapped lens; down = sealed goggles with a frame and strap
export function eyepro(k,{c=0x16150f,frame=0x1d1e1a,sealed=false}={}){k.bone(B.head,()=>{const a=[Math.PI*1.10,Math.PI*1.90],y=HY+.100,L=(o,h,z=0)=>[{y:y-h,rx:.0755+o,rz:.103+o,z},{y:y-h*.3,rx:.0775+o,rz:.1065+o,z},{y:y+h*.4,rx:.0775+o,rz:.107+o,z},{y:y+h,rx:.0765+o,rz:.105+o,z}],nose=(q,t)=>{const x=Math.abs(q[0]);if(q[1]<y&&x<.022)q[1]+=(y-q[1])*.75*(1-x/.022);return q};
 if(!sealed){k.loft(L(0,.0185),{seg:30,arc:a,c,s:S.glass,cap0:false,cap1:false,f:nose});k.mid(()=>{k.tube(Array.from({length:9},(_,i)=>{const t=a[0]+(a[1]-a[0])*i/8;return[Math.cos(t)*.0775,y+.0190,Math.sin(t)*.1065,.0028]}),{c:frame,s:S.rubber,seg:5,up:[0,1,0]});k.both(()=>k.tube([[.0735,y+.012,-.034,.0034],[.078,y+.008,.0,.003],[.078,y-.002,.026,.003]],{c:frame,s:S.rubber,seg:5,up:[0,1,0]}))});return}
 k.loft(L(.012,.0225),{seg:30,arc:a,c,s:S.glass,cap0:false,cap1:false,f:nose});
 for(const[q,h]of[[-1,.0065],[1,.0065]])k.loft([[-h,-.006],[-h,.0165],[h,.0165],[h,-.006]].map(([dy,o])=>({y:y+q*.0255+dy,rx:.0765+o,rz:.105+o,sharp:true})),{seg:30,arc:a,c:frame,s:S.rubber,cap0:false,cap1:false,f:(z,t)=>{const x=Math.abs(z[0]);if(q<0&&x<.022)z[1]+=.014*(1-x/.022);return z}});
 k.both(()=>k.at(M(.081,y,-.034,0,.25),()=>k.box(.016,.058,.030,{c:frame,s:S.rubber,b:.005})));k.loft([[-.013,0],[-.013,.004],[.013,.004],[.013,0]].map(([dy,o])=>({y:y+dy+.006,rx:.083+o,rf:.02,rb:.108+o,z:-.002,sharp:true})),{seg:24,arc:[-.35,Math.PI+.35],c:0x2b2d25,s:S.nylon,cap0:false,cap1:false})})}
// Ear defenders with a boom microphone, worn under the helmet rim
export function headset(k,{c=0x3a3d31}={}){k.bone(B.head,()=>{k.both(sd=>k.at(M(.083,HY+.080,.010,0,0,-Math.PI/2+.10),()=>{k.loft([{y:-.012,rx:.029,rz:.023},{y:.004,rx:.030,rz:.024},{y:.012,rx:.027,rz:.021},{y:.018,rx:.020,rz:.015}],{seg:16,c,s:S.rubber,n:2.6,round1:.002});k.loft([{y:-.018,rx:.031,rz:.025},{y:-.006,rx:.033,rz:.027},{y:-.002,rx:.030,rz:.024}],{seg:16,c:0x141511,s:S.leather,n:2.6})}));k.mid(()=>k.tube([[-.088,HY+.060,-.004,.0028],[-.082,HY+.036,-.040,.0025],[-.052,HY+.030,-.078,.0025],[-.030,HY+.032,-.0935,.0055]],{c:0x141511,s:S.rubber,seg:6}))})}
export function helmet(k,{c=0x4b553f,band=0x31372b,goggles=true,strap=true,big=1,cover=true}={}){k.bone(B.head,()=>{const cy=HY+.143;big*=1.035;
 k.at(M(0,cy,.008,.09),()=>{const f=q=>{const z=q[2],ax=Math.abs(q[0]);if(q[1]<.02){const back=Math.max(0,Math.min(1,(z+.03)/.09)),side=Math.max(0,1-Math.abs(z-.01)/.05);q[1]-=(.02-q[1])*(.2+.9*back+.5*side*(ax>.06?1:0))}return q};
  k.loft([{y:-.028,rx:.094*big,rf:.110*big,rb:.112*big,ao:.4},{y:-.022,rx:.1015*big,rf:.121*big,rb:.119*big,sharp:true},{y:-.012,rx:.1015*big,rf:.119*big,rb:.119*big,c:shade(c,.86)},{y:-.004,rx:.0995*big,rf:.113*big,rb:.117*big,c,sharp:true},{y:.03,rx:.0985*big,rf:.1105*big,rb:.1155*big},{y:.058,rx:.092*big,rf:.103*big,rb:.108*big},{y:.082,rx:.079*big,rf:.088*big,rb:.093*big},{y:.100,rx:.060*big,rf:.066*big,rb:.070*big},{y:.112,rx:.034*big,rf:.037*big,rb:.039*big}],{seg:34,dy:.011,c,s:cover?S.cover:S.paint,cap0:false,round1:.004,f:cover?(q,t)=>{const n=vn(q[0]*26,q[1]*30,q[2]*26),m=1+.012*(n-.5)*2+.006*puff(t*4+q[1]*40+3*n);q[0]*=m;q[2]*=m;return f(q)}:f});
  k.loft([{y:.0,rx:.1005*big,rf:.113*big,rb:.1185*big},{y:.002,rx:.103*big,rf:.1155*big,rb:.121*big},{y:.020,rx:.1025*big,rf:.115*big,rb:.1205*big},{y:.022,rx:.0995*big,rf:.112*big,rb:.1175*big}].map(r=>({...r,rx:r.rx+.0022,rf:r.rf+.0022,rb:r.rb+.0022,sharp:true})),{seg:30,c:band,s:S.nylon,cap0:false,cap1:false,f});
  if(cover)k.mid(()=>{k.at(M(0,.040,-.1125*big,-.22),()=>{k.box(.040,.036,.009,{c:0x2c2e26,s:S.rubber,b:.004});k.at(M(0,0,-.005),()=>k.box(.020,.022,.005,{c:0x171812,s:S.rubber,b:.002}))});k.both(()=>k.at(M(.1035*big,.016,.012,-.06,0,.10),()=>k.box(.010,.020,.090,{c:0x24261f,s:S.rubber,b:.004})));k.at(M(0,.040,.1185*big,.22),()=>k.box(.062,.040,.026,{c:shade(c,.8),s:S.canvas,b:.009}))});
  if(goggles)k.mid(()=>{const a=[Math.PI*1.17,Math.PI*1.83],g=(o,h,yy=.036)=>[-1,-.4,.4,1].map(v=>({y:yy+v*h,rx:(.1015-.010*v)*big+o,rf:(.1185-.013*v)*big+o,rb:.1,z:0}));k.loft(g(.017,.019),{seg:26,arc:a,c:0x1a1510,s:S.glass,cap0:false,cap1:false});for(const y of[.013,.059])k.loft([[-.005,-.004],[-.005,.021],[.005,.021],[.005,-.004]].map(([dy,o])=>({y:y+dy,rx:(.1015-.010*(y-.036)/.019)*big+o,rf:(.1185-.013*(y-.036)/.019)*big+o,rb:.1,sharp:true})),{seg:26,arc:a,c:0x20221c,s:S.rubber,cap0:false,cap1:false});k.both(()=>k.at(M(.094*big,.034,-.050*big,0,.62,.10),()=>k.box(.018,.054,.024,{c:0x20221c,s:S.rubber,b:.005})))})});
 if(strap)k.mid(()=>k.both(()=>{k.tube([[.080,HY+.10,.0,.0055],[.071,HY+.045,-.020,.0055],[.048,HY+.003,-.055,.0055],[.0,HY-.017,-.068,.006]],{c:0x26281f,s:S.nylon,seg:4,flat:.45,up:[0,0,1]})}))})}
export function visor(k,{c=0x3b4236}={}){k.bone(B.head,()=>{ // heavy: full-face armoured shield with narrow window
 const arc=[Math.PI*1.04,Math.PI*1.96],sh=(o)=>k.loft([{y:HY-.045,rx:.088+o,rz:.108+o,z:-.012},{y:HY-.03,rx:.099+o,rz:.124+o,z:-.012},{y:HY+.04,rx:.107+o,rz:.134+o,z:-.010},{y:HY+.112,rx:.108+o,rz:.133+o,z:-.006},{y:HY+.150,rx:.107+o,rz:.127+o,z:-.002}],{seg:22,arc,c,s:S.paint,cap0:false,cap1:false});sh(0);
 k.loft([{y:HY+.077,rx:.1095,rz:.1375,z:-.008},{y:HY+.081,rx:.112,rz:.140,z:-.008,c:0x2d4852},{y:HY+.117,rx:.1115,rz:.1385,z:-.006,c:0x141917,s:S.rubber,sharp:true},{y:HY+.123,rx:.109,rz:.136,z:-.006}],{seg:18,arc:[Math.PI*1.16,Math.PI*1.84],c:0x567a87,s:S.glass,cap0:false,cap1:false});
 k.loft([{y:HY+.066,rx:.108,rz:.136,z:-.009},{y:HY+.067,rx:.113,rz:.141,z:-.009,c:0x1c211c},{y:HY+.076,rx:.113,rz:.141,z:-.008,c:0x9e9c85,s:S.metal},{y:HY+.077,rx:.108,rz:.136,z:-.008}].map(r=>({...r,sharp:true})),{seg:18,arc:[Math.PI*1.12,Math.PI*1.88],c:shade(c,.7),s:S.paint,cap0:false,cap1:false});
 k.both(()=>k.at(M(.104,HY+.125,-.022,0,0,-Math.PI/2),()=>k.loft([[-.006,.022,.022],[.012,.019,.019]],{c:shade(c,.65),s:S.metal,seg:10})));
 k.at(M(0,HY-.028,-.128,-.18),()=>{for(let i=-1;i<2;i++)k.at(M(i*.024,.016,-.0055),()=>k.box(.014,.03,.006,{c:0x161815,s:S.rubber,b:.002}))})})}
export function heavyArmour(k,d,{c=0x465039,c2=0x383f30,rust}={}){const pad=.05;
 vest(k,d,{c,pad,thick:1.8,pouches:false,y0:1.02,y1:1.42});
 k.bone(B.chest,()=>{onBody(k,d,1.29,0,pad+.03,()=>{k.box(.30,.27,.045,{c:c2,s:S.paint,b:.03,taper:.82,tz:1});k.mid(()=>{k.at(M(0,-.085,-.024),()=>k.box(.24,.03,.012,{c:shade(c2,.75),s:S.paint,b:.004}));k.at(M(0,.035,-.024),()=>k.box(.20,.10,.012,{c:shade(c2,1.25),s:S.paint,b:.008,taper:.9}));k.both(()=>k.at(M(.10,.09,-.022,0,0,.0),()=>k.box(.022,.022,.012,{c:0x6d6f62,s:S.metal,b:.004})))})});
  // gorget collar
  k.loft([{y:1.43,rx:.150,rf:.125,rb:.135,z:.012,ao:.7},{y:1.47,rx:.135,rf:.122,rb:.125,z:.008},{y:1.555,rx:.136,rf:.130,rb:.130,z:.004},{y:1.570,rx:.130,rf:.124,rb:.124,z:.004,sharp:true},{y:1.50,rx:.108,rf:.104,rb:.104,z:.006,ao:.4}],{seg:24,c:c2,s:S.nylon,cap0:false,cap1:false});
  // ammo drum pack
  k.at(M(0,1.27,.245),()=>{k.box(.30,.36,.16,{c:c2,s:S.nylon,b:.035});k.at(M(0,-.11,.05),()=>k.box(.32,.12,.11,{c:shade(c2,.85),s:S.nylon,b:.02}));k.mid(()=>k.both(()=>k.at(M(.09,.02,.084),()=>k.box(.02,.33,.008,{c:0x23261d,s:S.nylon,b:.003}))))})});
 k.both(sd=>{const A=sd>0?B.armR:B.armL,F=sd>0?B.foreR:B.foreL,H=sd>0?B.thighR:B.thighL,K=sd>0?B.shinR:B.shinL;
  // A flared shell over a darker sliding plate, with a bound outer lip.
  // Both follow the existing upper-arm bone. The flat crown saves the
  // rounded cap's extra rings, leaving room for two near-view rivets.
  k.bone(A,()=>k.at(M(.218,1.415,.008,0,0,-.20),()=>{
   for(const [y,r,h] of [[0,1,.10],[-.065,.94,.09]]){
    k.at(M(0,y,0),()=>k.loft([
     {y:-h*.59,rx:.080*r,rz:.095*r,ao:.55,c:0x191e19},
     {y:-h*.56,rx:.089*r,rz:.103*r,sharp:true,c:0x242a23},
     {y:-h*.44,rx:.089*r,rz:.103*r,sharp:true,c:y?shade(c,.69):c},
     {y:h*.18,rx:.080*r,rz:.092*r,roll:-.12},
     {y:h*.52,rx:.061*r,rz:.074*r,roll:-.18,sharp:true,c:shade(c,1.26)},
     {y:h*.62,rx:.056*r,rz:.069*r,roll:-.18}
    ],{seg:12,n:2.7,c,s:S.paint,cap0:false}))
   }
   k.mid(()=>{for(const x of [-.047,.047])k.rod(x,-.026,-.086,-.099,.008,{c:0x93907a,s:S.metal,seg:6})})
  }));
  k.bone(F,()=>k.loft([{y:1.09,rx:.058,rz:.062,x:.19,z:.008},{y:1.088,rx:.064,rz:.068,x:.19,z:.008},{y:.96,rx:.056,rz:.060,x:.19,z:.008},{y:.958,rx:.050,rz:.054,x:.19,z:.008}].map(r=>({...r,sharp:true})),{seg:12,c:c2,s:S.paint,cap0:false,cap1:false,n:2.5}));
  k.bone(H,()=>k.at(M(.118,.755,-.022,0,-.55),()=>{k.box(.15,.25,.05,{c,s:S.nylon,b:.022,taper:1.1,tz:1});k.mid(()=>k.at(M(0,-.07,-.027),()=>k.box(.13,.02,.006,{c:shade(c,.7),s:S.nylon,b:.002})))}));
  k.bone(K,()=>{k.at(M(.097,.315,-.062,.05),()=>k.box(.125,.27,.05,{c:c2,s:S.paint,b:.022,taper:1.1,tz:1}));k.at(M(.096,.498,-.072),()=>k.ball(.066,.072,.042,{c,s:S.paint,seg:12,rings:8}))})});
 for(const[y,r]of[[1.03,.0],[1.10,.004],[1.17,.006]])k.loft([{...section(y-.030,d,pad+.006+r)},{...section(y-.028,d,pad+.020+r)},{...section(y+.022,d,pad+.026+r)},{...section(y+.030,d,pad+.010+r)}].map((q,i)=>({...q,n:2.9,sharp:true,ao:i<1?.6:1})),{seg:24,c:shade(c,y===1.10?.92:1.05),s:S.paint,cap0:false,cap1:false,wf:torsoW});
 // hanging groin plate
 k.bone(B.skirtF,()=>k.at(M(0,.86,-.165),()=>k.box(.17,.22,.028,{c,s:S.nylon,b:.02,taper:1.25,tz:1})))}
export function kneepads(k,c=0x34372d){k.both(sd=>k.bone(sd>0?B.shinR:B.shinL,()=>{k.at(M(.096,.492,-.058,.04),()=>{k.box(.112,.165,.036,{c:shade(c,.8),s:S.canvas,b:.016,puff:.010});k.at(M(0,.004,-.014),()=>k.ball(.047,.064,.024,{c,s:S.rubber,seg:14,rings:7}));k.fine(()=>{for(const y of[-.022,.004,.030])k.at(M(0,y,-.0355+Math.abs(y-.004)*.12),()=>k.box(.052,.007,.008,{c:shade(c,.7),s:S.rubber,b:.002}))})});k.mid(()=>{for(const y of[.428,.548])k.loft([{y:y-.011,rx:.070,rz:.074,x:.096,z:.004},{y:y-.010,rx:.076,rz:.081,x:.096,z:.004},{y:y+.010,rx:.077,rz:.082,x:.096,z:.003},{y:y+.011,rx:.071,rz:.075,x:.096,z:.003}].map(r=>({...r,sharp:true})),{seg:18,c:shade(c,.62),s:S.nylon,cap0:false,cap1:false})})}))}
export function holster(k,c=0x2b241c){k.bone(B.thighR,()=>k.at(M(.183,.78,-.004,.06,0,.05),()=>{k.box(.035,.17,.07,{c,s:S.leather,b:.010,taper:1.1});k.at(M(.0,.10,.012,.25),()=>k.box(.026,.06,.034,{c:0x26221d,s:S.rubber,b:.008}))}))}
export function pack(k,{c=0x4c553f,w=.26,h=.32,d=.12,y=1.27,z=.205,roll=null}={}){k.bone(B.chest,()=>k.at(M(0,y,z),()=>{const dk=shade(c,.62);k.box(w,h,d,{c,s:S.canvas,b:.038,taper:.90,puff:.016});k.at(M(0,h*.37,.004),()=>k.box(w*1.02,h*.30,d*1.08,{c:shade(c,1.08),s:S.canvas,b:.030,puff:.012}));k.at(M(0,-h*.17,d*.5+.016),()=>k.box(w*.72,h*.46,.052,{c:shade(c,.94),s:S.molle,b:.018,puff:.008}));
 k.mid(()=>{k.at(M(0,h*.02,d*.5+.020),()=>k.box(w*.74,h*.13,.056,{c:shade(c,1.05),s:S.canvas,b:.012}));k.both(()=>{k.at(M(w*.5+.016,-h*.18,0),()=>k.box(.046,h*.48,d*.72,{c:shade(c,.96),s:S.canvas,b:.016,puff:.008}));k.at(M(w*.27,h*.04,d*.5+.022),()=>k.box(.020,h*.80,.010,{c:dk,s:S.nylon,b:.003}));k.fine(()=>k.at(M(w*.27,-h*.10,d*.5+.048),()=>k.box(.026,.020,.010,{c:0x1b1c17,s:S.rubber,b:.003})));k.at(M(w*.5+.006,h*.12,0),()=>k.box(.012,.018,d*1.0,{c:dk,s:S.nylon,b:.003}))})});
 if(roll){k.at(M(0,h*.5+.042,.004,0,0,Math.PI/2),()=>k.loft([[-w*.56,.012,.012],[-w*.56,.044,.044],[-w*.2,.047,.047],[w*.2,.046,.046],[w*.56,.044,.044],[w*.56,.012,.012]],{c:roll,s:S.wool,seg:16,dy:.05,f:(q,t)=>{const a=1+.05*Math.sin(t*3+q[1]*40);q[0]*=a;q[2]*=a;return q}}));k.mid(()=>k.both(()=>k.at(M(w*.27,h*.5+.042,.004,0,0,Math.PI/2),()=>k.loft([[-.010,.046,.046],[-.010,.050,.050],[.010,.050,.050],[.010,.046,.046]].map(([y,a])=>({y,rx:a,rz:a,sharp:true})),{c:dk,s:S.nylon,seg:14,cap0:false,cap1:false}))))}
 k.mid(()=>k.both(()=>k.tube([[.090,h*.36,-d*.45,.016],[.098,1.478-y,-.165,.019],[.106,1.500-y,-.225,.020],[.102,1.44-y,-.318,.019]],{c:dk,s:S.nylon,seg:6,flat:.35,up:[1,0,0]})))}))}
export function peakedCap(k,{c=0x5b6650,band=0xa8482a,peak=0x17130f}={}){k.bone(B.head,()=>k.at(M(0,HY+.159,.006,.17,0,0,1,.86,1),()=>{
 k.loft([{y:-.026,rx:.0835,rf:.098,rb:.104,ao:.6},{y:-.024,rx:.0855,rf:.100,rb:.106,c:band},{y:.012,rx:.0865,rf:.101,rb:.107,c:shade(c,.8)},{y:.017,rx:.0865,rf:.101,rb:.107,c},{y:.034,rx:.104,rf:.121,rb:.117},{y:.056,rx:.128,rf:.142,rb:.130,z:-.004,tilt:-.10},{y:.066,rx:.131,rf:.146,rb:.133,z:-.004,tilt:-.12},{y:.075,rx:.120,rf:.134,rb:.122,z:-.004,tilt:-.13},{y:.080,rx:.07,rf:.08,rb:.075,z:-.004,tilt:-.13}],{seg:28,c:band,s:S.wool,cap0:false});
 k.surface(Array.from({length:4},(_,i)=>{const u=i/3;return{c:peak,s:[.25,0,0,0],pts:Array.from({length:13},(_,j)=>{const a=(j/12-.5)*2.3,r=.100+.064*u*Math.cos(a*.62)**1.5;return[Math.sin(a)*(.088+.018*u),-.020-.030*u*u-.012*u+.012*Math.abs(Math.sin(a))*0,-Math.cos(a)*r]})}}).concat([0,1].map(i=>({c:0x0c0a08,s:[.95,0,0,0],sharp:!i,pts:Array.from({length:13},(_,j)=>{const a=(j/12-.5)*2.3;return i?[Math.sin(a)*.096,-.034,-Math.cos(a)*.104]:[Math.sin(a)*.106,-.0625,-Math.cos(a)*(.100+.064*Math.cos(a*.62)**1.5)]})}))),{closed:false});
 k.mid(()=>{k.tube(Array.from({length:7},(_,j)=>{const a=(j/6-.5)*2.4;return[Math.sin(a)*.090,-.015,-Math.cos(a)*.1055,.0035]}),{c:0xb08d4f,s:S.metal,seg:5,up:[0,1,0]});k.both(()=>k.at(M(.084,-.012,-.042),()=>k.ball(.006,.006,.006,{c:0xb08d4f,s:S.metal,seg:6,rings:4})))})}))}
export function hood(k,d,{c=0x5f624a,c2=0x716c50,face=0x1f211a,len=.62,strips=true}={}){ // sniper: pointed hood and ragged shoulder cape
 k.bone([[B.head,.8],[B.neck,.2]],()=>{const rim=(q,t,r)=>{const sn=Math.sin(t);if(sn<-.35){q[2]+=(r.rec||0)*Math.min(1,(-sn-.35)*3)}return q};
  k.loft([{y:HY-.075,rx:.105,rf:.095,rb:.115,z:.008},{y:HY-.01,rx:.099,rf:.112,rb:.118,rec:.055},{y:HY+.05,rx:.101,rf:.120,rb:.122,rec:.072},{y:HY+.11,rx:.103,rf:.126,rb:.125,rec:.06},{y:HY+.155,rx:.099,rf:.131,rb:.125,rec:.015},{y:HY+.195,rx:.085,rf:.115,rb:.120,z:.006},{y:HY+.228,rx:.060,rf:.074,rb:.105,z:.018},{y:HY+.252,rx:.031,rf:.026,rb:.070,z:.045},{y:HY+.262,rx:.013,rf:.010,rb:.026,z:.085}],{seg:32,dy:.016,c,s:S.camo,cap0:false,round1:.006,f:(q,t,r)=>{q=rim(q,t,r);const n=vn(q[0]*22,q[1]*20,q[2]*22),a=1+.05*(n-.5)+.018*puff(q[1]*46+2*t+3*n);q[0]*=a;q[2]=(q[2]-.01)*a+.01;return q},warp:.25});
  k.tube([[-.074,HY-.02,-.066,.012],[-.081,HY+.06,-.072,.013],[-.075,HY+.125,-.095,.014],[-.040,HY+.165,-.119,.015],[0,HY+.172,-.126,.015],[.040,HY+.165,-.119,.015],[.075,HY+.125,-.095,.014],[.081,HY+.06,-.072,.013],[.074,HY-.02,-.066,.012]],{c:c2,s:S.cloth,seg:8,up:[0,0,1]})});
 const cw=(x,y,z)=>{if(y>1.40)return[[B.chest,.75],[Math.abs(x)<.06?B.chest:x>0?B.clavR:B.clavL,.25]];const t=Math.max(0,Math.min(1,(1.22-y)/.3)),a=Math.max(0,Math.min(1,(Math.abs(x)-.12)/.1))*(1-t);return[[B.chest,(1-a*.55)*(1-t)+.001],[x>0?B.armR:B.armL,a*.55],[B.hips,t*.45],[z<0?B.skirtF:B.skirtB,t*.55]]};
 const rag=(q,t,r)=>{if(r.rag){q[1]+=.055*Math.sin(t*7)*Math.sin(t*3+1)+.02*Math.sin(t*17)}const l=Math.hypot(q[0],q[2])||1,w=.008*Math.sin(t*8+q[1]*6)*(r.u||0);q[0]+=q[0]/l*w;q[2]+=q[2]/l*w;return q};
 const b=1.46-len;k.loft([{y:1.535,rx:.085,rf:.078,rb:.085,z:.01},{y:1.50,rx:.115,rf:.095,rb:.105,z:.012},{y:1.465,rx:.182,rf:.112,rb:.125,z:.012},{y:1.41,rx:.248,rf:.140,rb:.150,z:.010,u:.5},{y:1.32,rx:.268,rf:.163,rb:.172,z:.010,u:1},{y:1.18,rx:.270,rf:.172,rb:.185,z:.012,u:1.4},{y:1.02,rx:.268,rf:.176,rb:.196,z:.014,u:1.8},{y:b,rx:.272,rf:.185,rb:.208,z:.016,u:2,rag:1},{y:b+.01,rx:.262,rf:.175,rb:.198,z:.016,rag:1,ao:.5,sharp:true},{y:1.2,rx:.24,rf:.14,rb:.155,z:.012,ao:.3}],{seg:40,dy:.03,c,s:S.camo,cap0:false,cap1:false,f:rag,wf:cw});
 if(strips)k.mid(()=>{const n=k.lod?26:84,C=[c2,0x4d5340,0x7c7859,c];for(let i=0;i<n;i++){const t=i*2.39996,u=(i*.618)%1,y=1.44-u*(len-.14),q={rx:.25+.022*Math.min(1,(1.46-y)*3),rz:.150+.04*Math.min(1,(1.46-y)*2)};const sn=Math.sin(t),cs=Math.cos(t);if(sn<-.75&&y>1.05&&Math.abs(cs)<.35)continue;const x=cs*q.rx,z=sn*q.rz+.012,L=.07+.06*((i*7%5)/5),sw=.018*Math.sin(i*5.1);const W=k.lod?1:1;
   k.tube([[x,y,z,.004],[x*1.05+sw*.5,y-L*.5,z*1.06,.011*W],[x*1.035+sw,y-L,z*1.04,.002]],{c:C[i%4],s:S.cloth,seg:4,flat:.3,round:false,up:[cs,0,sn],ws:[cw(x,y,z),cw(x,y-L*.5,z),cw(x,y-L,z)]})}
  k.bone(B.head,()=>{for(let i=0;i<(k.lod?6:14);i++){const t=i*2.4,h=.10+.1*((i*.618)%1),sn=Math.sin(t),cs=Math.cos(t);if(sn<-.3)continue;const x=cs*.104,z=sn*.124;k.tube([[x*.96,HY+h+.03,z*.96,.004],[x*1.1,HY+h-.01,z*1.1,.010],[x*1.12,HY+h-.06,z*1.1,.002]],{c:C[i%4],s:S.cloth,seg:4,flat:.3,round:false,up:[cs,0,sn]})}})})}
export function flatCap(k,c=0x4a4038){k.bone(B.head,()=>k.at(M(0,HY+.150,-.004,.10),()=>{k.loft([{y:-.018,rx:.083,rf:.098,rb:.104,ao:.6},{y:.004,rx:.090,rf:.108,rb:.110},{y:.030,rx:.094,rf:.122,rb:.108,z:-.004},{y:.050,rx:.086,rf:.113,rb:.096,z:-.004,tilt:.05},{y:.064,rx:.062,rf:.08,rb:.065,tilt:.08},{y:.070,rx:.03,rf:.04,rb:.03,tilt:.08}],{seg:24,c,s:S.wool,cap0:false});
 k.loft([{y:-.004,rx:.074,rf:.062,rb:.02,z:-.076,tilt:.24},{y:.004,rx:.078,rf:.066,rb:.02,z:-.076,tilt:.24},{y:.010,rx:.072,rf:.060,rb:.02,z:-.076,tilt:.24}],{seg:18,c:shade(c,.85),s:S.wool})}))}
export function beanie(k,c=0x7a2f24){k.bone(B.head,()=>k.at(M(0,HY+.135,.006,-.12),()=>{k.loft([{y:-.004,rx:.0805,rf:.098,rb:.103,ao:.7},{y:-.002,rx:.086,rf:.1035,rb:.108},{y:.028,rx:.087,rf:.104,rb:.109},{y:.031,rx:.082,rf:.098,rb:.104,c:shade(c,.85)},{y:.034,rx:.084,rf:.100,rb:.106,c},{y:.062,rx:.080,rf:.091,rb:.099},{y:.088,rx:.062,rf:.068,rb:.076},{y:.104,rx:.034,rf:.036,rb:.042}],{seg:26,c,s:S.knit,cap0:false,round1:.005,f:(q,t)=>{const w=1+.012*Math.sin(t*26);return[q[0]*w,q[1],q[2]*w]}})}))}
export function headscarf(k,{c=0x8a2f3a,c2=0xf0e4cc,tail=true}={}){k.bone([[B.head,.9],[B.neck,.1]],()=>{const f=(q,t)=>{const sn=Math.sin(t);if(sn<-.42&&q[1]<HY+.165){q[2]+=Math.min(1,(-sn-.42)*4)*.07*Math.min(1,(HY+.170-q[1])*16)}const w=.0025*Math.sin(t*7+q[1]*50);return[q[0]+w,q[1],q[2]+w]};
 k.loft([{y:HY-.052,rx:.068,rf:.066,rb:.082,z:.01},{y:HY-.015,rx:.075,rf:.092,rb:.084,z:.004},{y:HY+.04,rx:.083,rf:.099,rb:.094},{y:HY+.09,rx:.086,rf:.100,rb:.102},{y:HY+.135,rx:.0865,rf:.103,rb:.107},{y:HY+.170,rx:.083,rf:.096,rb:.104},{y:HY+.200,rx:.069,rf:.074,rb:.087},{y:HY+.221,rx:.045,rf:.045,rb:.056}],{seg:28,c,s:S.cloth,cap0:false,round1:.012,f,warp:.3});k.tube([[-.055,HY-.025,-.062,.008],[-.074,HY+.03,-.050,.009],[-.0775,HY+.09,-.056,.0095],[-.066,HY+.140,-.080,.010],[-.036,HY+.166,-.0985,.0105],[0,HY+.172,-.1035,.0105],[.036,HY+.166,-.0985,.0105],[.066,HY+.140,-.080,.010],[.0775,HY+.09,-.056,.0095],[.074,HY+.03,-.050,.009],[.055,HY-.025,-.062,.008]],{c:mix(c,c2,.8),s:S.cloth,seg:8,up:[0,0,1]});
 k.loft([{y:HY-.02,rx:.058,rb:.105,rf:-.03},{y:HY-.07,rx:.10,rb:.128,rf:-.02,z:.004},{y:HY-.13,rx:.085,rb:.142,rf:-.05,z:.006},{y:HY-.19,rx:.03,rb:.150,rf:-.10,z:.004}],{seg:16,c,s:S.cloth,cf:(q,i,j,C)=>i>=3?mix(C,c2,.8):C})});
 if(tail)k.bone([[B.neck,.5],[B.chest,.5]],()=>{k.at(M(0,1.530,-.052),()=>k.ball(.022,.018,.018,{c:shade(c,.9),seg:8,rings:6}));k.both(sd=>k.tube([[.006,1.525,-.06,.012],[.030,1.48,-.100,.018],[.040+.01*sd,1.435,-.112,.004]],{c,s:S.cloth,seg:6,flat:.4}))})}
export function scarf(k,{c=0xa8452c,tail=1,chunky=1,back=false}={}){const w=()=>[[B.chest,.5],[B.neck,.5]];k.loft([{y:1.452,rx:.092,rf:.080,rb:.088,z:.010,ao:.75},{y:1.472,rx:.099*chunky,rf:.092*chunky,rb:.094*chunky,z:.008},{y:1.497,rx:.093*chunky,rf:.090*chunky,rb:.089*chunky,z:.006},{y:1.505,rx:.085,rf:.081,rb:.083,z:.006,ao:.75},{y:1.520,rx:.090*chunky,rf:.088*chunky,rb:.086*chunky,z:.004},{y:1.542,rx:.080,rf:.077,rb:.078,z:.006},{y:1.538,rx:.062,rf:.058,rb:.062,z:.008,ao:.5}],{seg:26,c,s:S.knit,cap0:false,cap1:false,wf:w,f:(q,t,r)=>{const a=.0045*Math.sin(t*4+q[1]*130);return[q[0]+a,q[1]+.008*Math.sin(t+.6),q[2]+a]}});
 if(tail)k.bone(B.chest,()=>{const z=back?.125:-.128,s=back?-1:1;k.tube([[.030,1.475,z*.72,.020],[.052,1.425,z*1.02,.030],[.058,1.34,z*1.13,.034],[.062,1.25,z*1.12,.036],[.064,1.235,z*1.10,.034]],{c,s:S.knit,seg:10,flat:.34,round:false,up:[0,0,1]});k.fine(()=>{for(let i=0;i<7;i++)k.tube([[.036+i*.0092,1.237,z*1.1,.003],[.035+i*.0095,1.208,z*1.1,.0022]],{c:shade(c,.85),s:S.knit,seg:4})})})}
export function apron(k,d,{c=0xe2d8c4,bib=true,bottom=.52,flare=.05,wf}={}){
 // A starched bib and a soft, worn skirt. The waist and lap retain the
 // original rest positions so the captive's hands still rest on the cloth.
 const linen=[...S.cloth];linen[2]=.29;
 const trim=wf?0x486487:0x663624,thread=wf?0x984c39:0xe0b677;
 const cloth=shade(c,.91),edge=shade(c,.74);
 // The work shirt already describes dressed measurements. Tie the
 // waist close to it, retaining knee clearance and Zaira's seated fit.
 const work=d.T===SHIRT,waist=work?{...d,wa:.965}:d;
 const ring=(y,color=cloth)=>{
  const t=(1-y)/(1-bottom),pad=work?.003+.027*Math.min(1,t*1.6):.030;
  // Retain the resting height under both hands, then turn in over the knees.
  const hem=wf?Math.min(1,Math.max(0,(.57-y)/.11)):0;
  return {...section(Math.max(y,.92),waist,pad+flare*t*(1-.43*hem)),y,c:color}
 };
 const rows=[ring(bottom,edge)];
 if(k.lod<2){
  rows.push(ring(bottom+.012),ring(bottom+.032,trim),ring(bottom+.052));
  if(!k.lod)rows.push(ring(bottom+.062,thread),ring(bottom+.071));
 }
 // Match the dress's shin/thigh blend at the knee. Spanning that bend
 // with one long quad left the skirt poking through when seated.
 if(wf)for(const y of [.48,.51,.54,.57,.60,.63])if(y>rows.at(-1).y&&y<.66)rows.push(ring(y));
 rows.push(ring(.66),ring(.8),ring(.92),ring(1));
 const drape=wf||((x,y)=>{const t=Math.min(1,Math.max(0,(1-y)/.14));return[[B.hips,1-t*.9],[B.skirtF,t*.9]]});
 // A seated knee spreads the hem outwards. Keep the pinafore on the
 // front panel of the dress instead of wrapping around both thighs.
 const arc=wf?[Math.PI*1.24,Math.PI*1.76]:[Math.PI*1.08,Math.PI*1.92];
 k.loft(rows,{seg:20,arc,c,s:linen,cap0:false,cap1:false,wf:drape,lodKeep:!!wf,
  f:wf?(q,t,r)=>{
   const fall=Math.min(1,Math.max(0,(.87-r.y)/.31));
   const angle=(t-Math.PI*1.5)*(1-.46*fall);
   q[0]=r.x+r.rx*Math.sin(angle);q[2]=r.z-r.rf*Math.cos(angle)
  }:work?(q,t)=>{
   const fall=(1-q[1])/(1-bottom),fold=Math.cos(q[0]*75+q[1]*3);
   q[2]+=.009*fall*fold;
   q[1]+=.003*fall*fold
  }:null,
  cf:(q,i,j,C)=>shade(C,.96-.08*Math.cos(q[0]*75+q[1]*3)-.13*Math.abs(q[0])/.3)});
 if(!bib)return;
 const bibPad=y=>work?.004+.009*Math.min(1,(y-1)*6):.022;
 const bibRow=(y,color=cloth)=>({...section(y,d,bibPad(y)),y,c:color});
 const chest=[1,1.08,1.18,1.28].map(y=>bibRow(y));
 if(k.lod<2)chest.push(bibRow(1.334,trim),bibRow(1.345));
 chest.push(bibRow(1.36));
 k.loft(chest,{seg:12,arc:[Math.PI*1.26,Math.PI*1.74],c,s:linen,cap0:false,cap1:false,wf:torsoW});
 // A patch pocket, rolled lip and two bar tacks share the character draw.
 k.mid(()=>{
  const pocket=(y,pad,color)=>({...section(y,d,pad+(bibPad(y)-.022)),y,c:color});
  k.loft([pocket(1.089,.028,edge),pocket(1.097,.031,c),pocket(1.18,.035,c),pocket(1.202,.037,trim),pocket(1.214,.037,edge),pocket(1.216,.028,edge)],
   {seg:8,arc:[Math.PI*1.40,Math.PI*1.60],s:linen,cap0:false,cap1:false,wf:torsoW});
  k.fine(()=>k.both(()=>{
   const tack=(y,pad)=>[...ang(y,d,pad,-76*Math.PI/180).slice(0,3),.002];
   k.tube([tack(1.193,.037),tack(1.214,.038)],{c:thread,s:linen,seg:4,round:false,ws:[torsoW(0,1.193),torsoW(0,1.214)]})
  }))
 });
 k.bone(B.chest,()=>k.both(()=>k.tube([[.085,1.355,-.138,.010],[.078,1.44,-.09,.010],[.055,1.482,.0,.010],[.03,1.48,.07,.010]],{c,s:linen,seg:5,flat:.35,up:[1,0,0]})));
 belt(k,waist,{c:shade(c,.70),pad:work?.009:.030,buckle:null,h:.032,y:1.0,s:linen});
 if(work)k.mid(()=>k.bone(B.hips,()=>{
  // The side ties meet in a knot at the small of the back.
  k.at(M(0,1,.126,.1,0,-.24),()=>k.box(.042,.032,.026,{c:edge,s:linen,b:.006}));
  for(const sign of [-1,1])k.tube([[0,1,.128,.011],[sign*.027,.97,.135,.012],[sign*.041,.91+sign*.024,.144,.011]],
    {c:shade(c,.8),s:linen,seg:4,flat:.21,up:[0,0,1],round:false})
 }))
}
export function glasses(k,c=0x2a241f){k.bone(B.head,()=>k.mid(()=>{k.both(()=>{const n=10,p=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;p.push([.033+Math.cos(a)*.0195,HY+.096+Math.sin(a)*.014,-.0905+Math.abs(Math.cos(a))*Math.max(0,Math.cos(a))*.006,.0013])}k.tube(p,{c,s:S.metal,seg:4,round:false,up:[0,0,1]});k.tube([[.0525,HY+.098,-.085,.0014],[.074,HY+.099,-.04,.0014],[.078,HY+.092,.012,.0016]],{c,s:S.metal,seg:4,up:[0,1,0]})});k.tube([[-.0135,HY+.099,-.0945,.0013],[0,HY+.102,-.099,.0013],[.0135,HY+.099,-.0945,.0013]],{c,s:S.metal,seg:4,up:[0,1,0]})}))}
export function strapBag(k,d,{c=0x8a7a56,strap=0x5b4a30,side=-1,big=1}={}){k.bone(B.hips,()=>k.at(M(side*.215,.90,.045,0,side*-.12,side*.05),()=>{k.box(.10*big,.22*big,.27*big,{c,s:S.cloth,b:.03,taper:.88,tz:.95});k.at(M(side*.052*big,.045,0),()=>k.box(.012,.13*big,.25*big,{c:shade(c,.86),s:S.cloth,b:.005}));k.mid(()=>k.at(M(side*.06*big,-.01,0),()=>k.box(.008,.03,.022,{c:0xa88a4a,s:S.metal,b:.003})));k.fine(()=>{k.at(M(0,.15,.06,.2),()=>k.loft([[-.05,.011,.011],[.03,.011,.011],[.035,.021,.012],[.065,.021,.012]],{c:0x9a2f22,s:S.paint,seg:8}))})}));
 const w=(y)=>torsoW(0,y),P=side<0?[[-.195,1.0,.02],[-.13,1.12,-.135],[-.02,1.26,-.158],[.075,1.38,-.137],[.115,1.472,-.03],[.075,1.42,.12],[-.03,1.27,.152],[-.14,1.1,.13],[-.195,1.0,.05]]:[[.195,1.0,.02],[.13,1.12,-.135],[.02,1.26,-.158],[-.075,1.38,-.137],[-.115,1.472,-.03],[-.075,1.42,.12],[.03,1.27,.152],[.14,1.1,.13],[.195,1.0,.05]];k.tube(P.map(p=>[...p,.017]),{c:strap,s:S.leather,seg:6,flat:.28,round:false,up:[side<0?.9:-.9,.45,0],ws:P.map(p=>w(p[1]))})}
export function crossStrap(k,d,c=0x3a2618){const P=[[-.165,1.0,-.02],[-.12,1.09,-.126],[-.01,1.24,-.150],[.085,1.38,-.126],[.115,1.462,-.01],[.075,1.40,.128],[-.04,1.22,.144],[-.14,1.07,.10],[-.165,1.0,.03]];k.tube(P.map(p=>[p[0]*(d.ch??1),p[1],p[2]*(d.ch??1),.015]),{c,s:S.leather,seg:6,flat:.3,round:false,up:[.9,.45,0],ws:P.map(p=>torsoW(0,p[1]))})}
export function waistcoat(k,d,{c=0x4a3a2c,pad=.020,y0=.95}={}){k.loft([y0,y0+.01,1.03,1.12,1.22,1.31].map((y,i)=>({...section(y,d,pad+(i?0:-.012)),sharp:i===1})),{seg:26,c,s:S.wool,cap0:false,cap1:false,wf:torsoW});
 k.loft([1.31,1.36,1.40,1.43,1.455].map(y=>({...section(y,d,pad)})),{seg:14,arc:[Math.PI*.04,Math.PI*.96],c,s:S.wool,cap0:false,cap1:false,wf:()=>[[B.chest,1]]});
 k.both(()=>k.loft([1.31,1.36,1.40,1.43,1.455].map(y=>({...section(y,d,pad)})),{seg:8,arc:[Math.PI*(1.60),Math.PI*1.90],c,s:S.wool,cap0:false,cap1:false,wf:()=>[[B.chest,1]]}));
 k.fine(()=>{for(let i=0;i<4;i++){const y=.99+i*.075;k.bone(torsoW(0,y),()=>onBody(k,d,y,0,pad+.003,()=>k.ball(.007,.007,.004,{c:0x1c1612,s:S.rubber,seg:7,rings:4})))}})}
export function towel(k,c=0xe6dfd0){k.bone(B.foreL,()=>{for(const[dy,cc]of[[0,c],[.052,0x9fb6bd]])k.at(M(-.19,1.0+dy*1.9-.02,.0),()=>k.tube([[-.066,0,.20,.007],[-.064,0,.10,.008],[-.062,0,.02,.009],[-.044,0,-.044,.010],[0,0,-.062,.010],[.044,0,-.044,.010],[.062,0,.02,.009],[.066,0,.10,.008],[.068,0,.25,.007]],{c:cc,s:S.wool,seg:10,flat:dy?1.6:8.5,round:false,up:[0,1,0]}))})}
// A small wind-up watch for Otar after he gets his belongings back.
export function wristwatch(k){
 k.mid(()=>k.bone([[B.foreL,.82],[B.handL,.18]],()=>k.at(M(-.19,.923,.008),()=>{
  k.loft([[-.012,.032,.036],[-.010,.035,.038],[.010,.037,.040],[.012,.034,.038]],
   {c:0x48291d,s:S.leather,seg:14,cap0:false,cap1:false});
  k.at(M(-.034,0,0,0,0,Math.PI/2),()=>{
   k.loft([[-.004,.018],[.003,.020],[.007,.018],{y:.0073,rx:.015,c:0xefe0b8},{y:.0076,rx:.014}],
    {c:0xc5995e,s:S.metal,seg:16,cap0:false});
   k.fine(()=>k.tube([[-.009,.008,0,.0012],[0,.008,0,.0012],[.005,.008,.009,.0012]],
    {c:0x2f211c,s:S.dark,seg:4,round:false,up:[0,1,0]}));
  });
 })));
}
export function braces(k,d,c=0x5a3a26,fitted=false){k.both(()=>{
 // Otar wears Gia’s shirt. Follow the actual chest and scapula profile of that mesh.
 if(fitted){
  const strap=[[.075,.99,-.13],[.078,1.12,-.13],[.080,1.25,-.132],[.082,1.32,-.123],
   [.084,1.36,-.111],[.092,1.41,-.078],[.092,1.46,-.031],[.092,1.49,.007],
   [.092,1.492,.047],[.092,1.46,.095],[.078,1.36,.126],[.06,1.22,.122],[.035,1.08,.122],[.03,.99,.117]];
  k.tube(strap.map(p=>[...p,.0038]),{c,s:S.leather,seg:8,flat:3.75,round:false,up:[1,0,0],ws:strap.map(p=>torsoW(0,p[1]))});
  k.mid(()=>k.bone(torsoW(0,1.0),()=>k.at(M(.075,1.002,-.133),()=>{
   k.box(.029,.029,.009,{c:0xb98955,s:S.metal,b:.002});
   k.at(M(0,.013,-.004),()=>k.box(.021,.032,.006,{c:0x442718,s:S.leather,b:.002}));
   k.fine(()=>k.at(M(0,.012,-.007),()=>k.ball(.004,.004,.002,{c:0xcaa26f,s:S.metal,seg:6,rings:4})));
  })));
  if(!k.lod)k.bone(torsoW(0,1.25),()=>k.at(M(.080,1.25,-.137),()=>{
   const brass={c:0xc9a164,s:S.metal,seg:5,round:false};
   k.tube([[-.016,-.014],[.016,-.014],[.016,.014],[-.016,.014],[-.016,-.014]].map(([x,y])=>[x,y,0,.0024]),brass);
   k.tube([[-.017,0,0,.0024],[.017,0,0,.0024]],brass);
  }));
  return;
 }
 const P=[[.075,1.0],[.078,1.12],[.080,1.25],[.082,1.36]].map(([x,y])=>{const q=section(y,d,.016);return[x,y,q.z-q.rf*Math.pow(1-Math.pow(x/q.rx,2.35),1/2.35),.013]}),K=[[.078,1.36],[.06,1.22],[.035,1.08],[.03,1.0]].map(([x,y])=>{const q=section(y,d,.016);return[x,y,q.z+q.rb*Math.pow(1-Math.pow(x/q.rx,2.35),1/2.35),.013]}),A=[...P,[.092,1.462,-.02,.013],...K];k.tube(A,{c,s:S.leather,seg:5,flat:.3,round:false,up:[1,0,0],ws:A.map(p=>torsoW(0,p[1]))})})}
