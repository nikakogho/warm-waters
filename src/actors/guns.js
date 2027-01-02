// Third-person weapons, authored in weapon-bone space: origin = centre of the pistol grip, bore along -z.
// SOCK: fore (support hand), butt, muzzle, sight height, mag centre.
import {M,S,shade} from './kit.js';import {B} from './bones.js';
export const GUN={
 rifle:{fore:[0,.052,-.267],butt:[0,.034,.262],muzzle:[0,.074,-.60],sight:.125,mag:[0,-.02,-.135],hold:'rifle'},
 mg:{fore:[0,.032,-.273],butt:[0,.045,.30],muzzle:[0,.082,-.80],sight:.155,mag:[0,-.05,-.15],hold:'mg'},
 long:{fore:[0,.042,-.26],butt:[0,.028,.31],muzzle:[0,.070,-.92],sight:.140,mag:[0,-.005,-.15],hold:'rifle'},
 carbine:{fore:[0,.052,-.205],butt:[0,.034,.225],muzzle:[0,.072,-.45],sight:.122,mag:[0,-.02,-.125],hold:'rifle'},
 pistol:{fore:[-.004,-.012,-.004],butt:[0,.03,.03],muzzle:[0,.062,-.165],sight:.082,mag:[0,-.045,.006],hold:'pistol'}};
const steel=0x2b2d30,poly=0x23251f;
const grip=(k,c=poly)=>k.at(M(0,-.012,.006,.28),()=>k.box(.028,.105,.042,{c,s:S.rubber,b:.009}));
export function gun(k,type,{furn=0x3b3f33,wood=null}={}){const fc=wood||furn,fs=wood?S.wood:S.rubber;k.bone(B.weapon,()=>{const bx=(x,y,z,w,h,d,c=steel,s=S.dark,o={})=>k.at(M(x,y,z,o.rx||0),()=>k.box(w,h,d,{c,s,b:.004,ao0:.9,...o}));
 if(type==='pistol'){k.at(M(0,-.01,.004,.2),()=>k.box(.027,.1,.040,{c:0x3a2a1e,s:S.rubber,b:.008}));bx(0,.032,-.055,.026,.022,.155);bx(0,.058,-.065,.027,.032,.19,0x34373b,S.metal);k.rod(0,.062,-.155,-.168,.007,{c:0x111111});k.mid(()=>{bx(0,.079,-.15,.005,.008,.008);bx(0,.079,.018,.014,.008,.008);k.tube([[0,.02,-.03,.003],[0,-.004,-.045,.003],[0,.0,-.066,.003],[0,.022,-.075,.003]],{c:steel,s:S.dark,seg:5,up:[1,0,0]})});return}
 grip(k);
 const mag=(fn)=>k.bone(B.mag,fn);
 if(type==='rifle'||type==='carbine'){const sh=type==='carbine'?.7:1;
  bx(0,.058,-.075,.036,.062,.25);k.at(M(0,.086,-.07,0,0,0),()=>k.loft([{y:0,rx:.0,rz:.0}].length?[{y:.0,rx:.017,rz:.12},{y:.012,rx:.012,rz:.115}]:[],{seg:12,c:0x33363a,s:S.dark,n:6})); // receiver + cover
  k.rod(0,.074,-.18,-.60*sh,.0095,{c:steel});k.rod(0,.074,-.56*sh,-.60*sh,.0135,{c:0x1c1d1f});
  k.at(M(0,.056,-.285*sh-.02*(1-sh),-Math.PI/2),()=>k.loft([{y:-.09*sh,rx:.022,rz:.030},{y:-.08*sh,rx:.025,rz:.034},{y:.07*sh,rx:.023,rz:.031},{y:.085*sh,rx:.018,rz:.026}],{seg:12,c:fc,s:fs,n:3}));
  if(wood){k.at(M(0,.045,.16,-Math.PI/2+.10),()=>k.loft([{y:-.12,rx:.019,rf:.058,rb:.034},{y:-.105,rx:.02,rf:.060,rb:.034},{y:.02,rx:.018,rf:.034,rb:.024},{y:.11,rx:.016,rf:.024,rb:.022}],{seg:12,c:fc,s:fs,n:3}))}
  else{k.at(M(0,.030,.248,.06),()=>k.box(.030,.125,.026,{c:poly,s:S.rubber,b:.008}));k.rod(0,.072,.24,.04,.0085,{c:steel});k.rod(0,-.0,.24,.05,.0075,{c:steel});bx(0,.060,.17,.026,.045,.085,fc,S.rubber,{b:.008})}
  k.mid(()=>{bx(0,.099,-.43*sh,.012,.05,.014);bx(0,.101,-.165,.024,.026,.05);bx(.021,.066,-.05,.012,.007,.05,0x45484c,S.metal);if(!wood){k.at(M(0,.128,-.075),()=>{k.at(M(0,0,0,-Math.PI/2),()=>k.loft([{y:-.045,rx:.019,rz:.019},{y:.045,rx:.021,rz:.021}],{seg:12,c:0x1d1f22,s:S.dark}));k.at(M(0,0,-.0457,-Math.PI/2),()=>k.loft([{y:0,rx:.016,rz:.016},{y:.001,rx:.015,rz:.015}],{seg:12,c:0x5a2a18,s:S.glass}))});bx(0,.105,-.075,.018,.018,.05)}
   k.tube([[0,.028,-.02,.003],[0,.004,-.038,.003],[0,.006,-.07,.003],[0,.03,-.085,.003]],{c:steel,s:S.dark,seg:5,up:[1,0,0]})});
  mag(()=>{const n=k.lod?2:5,p=[];for(let i=0;i<=n;i++){const t=i/n;p.push({y:.03-.165*t,rx:.0125,rz:.031,z:-.135-.052*t*t-.01*t,tilt:0})}k.loft(p,{seg:10,c:wood?0x6a3a20:0x2a2c2e,s:S.rubber,n:4});k.at(M(0,-.137,-.197,.25),()=>k.box(.03,.012,.068,{c:0x1f2022,s:S.dark,b:.003}))});
  k.fine(()=>k.tube([[-.02,.045,-.36*sh,.0045],[-.035,-.05,-.18,.0045],[-.035,-.075,.03,.0045],[-.02,-.005,.24,.0045]],{c:0x3a3b30,s:S.nylon,seg:4,flat:.4,up:[1,0,0]}))}
 if(type==='mg'){bx(0,.062,-.10,.052,.085,.34);bx(0,.112,-.09,.056,.022,.25,0x383b40);k.rod(0,.082,-.26,-.80,.0125,{c:steel});k.rod(0,.082,-.28,-.58,.024,{c:0x34363a,seg:12});k.rod(0,.082,-.74,-.80,.019,{c:0x18191b});
  k.at(M(0,.036,-.31,-Math.PI/2),()=>k.loft([{y:-.10,rx:.027,rz:.028},{y:.10,rx:.024,rz:.025}],{seg:12,c:fc,s:fs,n:3}));
  k.at(M(0,.045,.235,-Math.PI/2+.06),()=>k.loft([{y:-.085,rx:.024,rf:.066,rb:.042},{y:-.07,rx:.026,rf:.068,rb:.043},{y:.06,rx:.022,rf:.036,rb:.028},{y:.13,rx:.02,rf:.03,rb:.026}],{seg:12,c:fc,s:fs,n:3.4}));
  k.mid(()=>{k.both(()=>k.tube([[.012,.06,-.60,.006],[.035,.03,-.50,.006],[.038,.022,-.36,.006]],{c:0x3a3c40,s:S.dark,seg:5}));k.tube([[0,.125,-.21,.007],[-.01,.17,-.17,.008],[-.01,.17,-.09,.008],[0,.125,-.06,.007]],{c:0x1d1e1f,s:S.rubber,seg:6,up:[1,0,0]});bx(0,.125,-.66,.009,.05,.012)});
  mag(()=>{k.at(M(-.03,-.052,-.155,0,0,.0),()=>k.box(.125,.135,.115,{c:0x4a5140,s:S.paint,b:.014}));k.fine(()=>{for(let i=0;i<5;i++)k.at(M(-.045+.004*i,.022+.017*i,-.13,Math.PI/2),()=>k.loft([[0,.006,.006],[.05,.006,.006],[.062,.002,.002]],{c:0xa88442,s:S.metal,seg:6}))})})}
 if(type==='long'){const W=wood||0x5a3820;bx(0,.062,-.10,.036,.052,.25);k.rod(0,.070,-.20,-.88,.0098,{c:steel});k.rod(0,.070,-.84,-.94,.016,{c:0x1b1c1e});
  k.at(M(0,.046,-.27,-Math.PI/2),()=>k.loft([{y:-.17,rx:.021,rz:.027},{y:.06,rx:.022,rz:.026},{y:.17,rx:.016,rz:.019},{y:.185,rx:.012,rz:.014}],{seg:12,c:W,s:S.wood,n:2.8}));
  k.at(M(0,.040,.17,-Math.PI/2+.05),()=>k.loft([{y:-.145,rx:.020,rf:.062,rb:.034},{y:-.13,rx:.021,rf:.064,rb:.036},{y:-.03,rx:.022,rf:.045,rb:.040},{y:.03,rx:.018,rf:.030,rb:.026},{y:.14,rx:.017,rf:.026,rb:.022}],{seg:12,c:W,s:S.wood,n:2.8}));
  k.at(M(0,.142,-.09,-Math.PI/2),()=>k.loft([{y:-.17,rx:.021,rz:.021},{y:-.12,rx:.021,rz:.021},{y:-.10,rx:.015,rz:.015},{y:.07,rx:.015,rz:.015},{y:.11,rx:.026,rz:.026},{y:.19,rx:.026,rz:.026}],{seg:12,c:0x1c1e20,s:S.dark}));k.at(M(0,.142,-.281,-Math.PI/2),()=>k.loft([{y:0,rx:.022,rz:.022},{y:.001,rx:.02,rz:.02}],{seg:12,c:0x35506a,s:S.glass}));
  k.mid(()=>{bx(0,.108,-.03,.016,.04,.02);bx(0,.108,-.15,.016,.04,.02);k.tube([[.018,.066,.0,.005],[.045,.06,.008,.005],[.056,.045,.012,.009]],{c:0x4a4d52,s:S.metal,seg:6});k.both(()=>k.tube([[.012,.03,-.42,.005],[.022,.026,-.30,.005]],{c:steel,s:S.dark,seg:5}))});
  // camo wrap
  k.mid(()=>{for(const[z,c]of[[-.50,0x6d6a48],[-.56,0x57613f],[-.70,0x6d6a48]])k.rod(0,.070,z,z-.05,.0145,{c,s:S.cloth,seg:8})});
  mag(()=>bx(0,.006,-.15,.024,.055,.07,0x26282a))}
})}
// Combat knife held in the right palm (authored in B.handR bone space: palm at y=-0.075, blade pointing -Z).
export function combatKnife(k){
 k.bone(B.weapon,()=>{
  const bx=(x,y,z,w,h,d,c,s)=>k.at(M(x,y,z),()=>k.box(w,h,d,{c,s,b:.003}));
  // Rubberized tactical grip centred in the curled right fist.
  k.at(M(-.014,-.074,.012,0,0,0),()=>k.box(.024,.030,.115,{c:0x232520,s:S.rubber,b:.008}));
  // Steel pommel cap & crossguard.
  bx(-.014,-.074,.072,.026,.032,.014,0x34383d,S.metal);
  bx(-.014,-.074,-.048,.018,.056,.012,0x3a3e44,S.metal);
  // 17 cm dark-steel tactical blade with bright honed edge along -Z.
  k.at(M(-.014,-.074,-.138,-Math.PI/2),()=>k.loft([
   {y:-.088,rx:.0038,rz:.0165},
   {y:.015,rx:.0034,rz:.0155},
   {y:.062,rx:.0026,rz:.0115},
   {y:.088,rx:.0012,rz:.0022}
  ],{seg:8,c:0x8c949c,s:S.metal,n:3}));
 })
}
