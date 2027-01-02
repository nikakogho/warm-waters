// Weapon tuning. Angles in degrees, metres, seconds. hip/ads = camera-space position of the trigger; rotations in radians.
import {revolverDef,revolverAnim} from './revolver-action.js';
const D=Math.PI/180;
export const DEFS={
 revolver:revolverDef,
 pistol:{id:'pistol',name:'Suppressed Pistol',ka:'ჩუმი',mag:8,reserve:40,maxReserve:80,crate:24,dmg:36,rate:.135,auto:false,suppressed:true,loud:8,range:70,falloff:[18,50,.6],
  hipSpread:1.5,adsSpread:.18,bloom:.55,moveSpread:1.4,zoom:1.18,adsT:.16,adsZ:.44,hip:[.115,-.135,-.40],hipR:[.015,.045,-.02],vmFov:58,adsFov:36,
  recoil:[[.75,.05],[.8,-.12],[.85,.14],[.8,-.1]],kick:{z:.022,p:.085,r:.03},drawT:.32,reload:{tac:1.45,empty:1.8},casing:.72},
 ak:{id:'ak',name:'Folding-Stock Rifle',ka:'ძმა',mag:30,reserve:90,maxReserve:210,crate:60,dmg:34,rate:.1,auto:true,loud:70,range:220,falloff:[35,110,.62],
  hipSpread:2.1,adsSpread:.14,bloom:.32,moveSpread:1.9,zoom:1.35,adsT:.23,adsZ:.40,hip:[.162,-.185,-.416],hipR:[-.003,.075,-.067],vmFov:68,adsFov:36,
  recoil:[[.62,.02],[.58,.08],[.55,.14],[.5,.2],[.46,.18],[.42,.05],[.4,-.12],[.38,-.24],[.36,-.28],[.36,-.2],[.35,-.05],[.35,.14],[.35,.26],[.34,.24],[.34,.08],[.34,-.14]],kick:{z:.026,p:.03,r:.022},drawT:.5,reload:{tac:2.15,empty:2.85},casing:1},
 carbine:{id:'carbine',name:'Hunting Carbine',ka:'ბაბუა',mag:5,reserve:20,maxReserve:40,crate:10,dmg:105,rate:1.15,auto:false,loud:75,range:420,falloff:[150,350,.8],
  hipSpread:3.4,adsSpread:.02,bloom:1.5,moveSpread:2.4,zoom:4.2,scope:true,adsT:.30,adsZ:.175,hip:[.135,-.180,-.31],hipR:[.012,.04,-.03],vmFov:60,adsFov:50,
  recoil:[[2.5,.25],[2.5,-.25]],kick:{z:.06,p:.075,r:.03},drawT:.55,cycle:.92,perRound:.52,byRound:true,manual:true,big:1.5,reload:{tac:0,empty:0},casing:1.35},
 crossbow:{id:'crossbow',name:'Khevsur Crossbow',ka:'ხევსური',mag:1,reserve:14,maxReserve:24,crate:8,dmg:120,rate:.3,auto:false,suppressed:true,loud:3,range:120,falloff:[200,300,1],projectile:62,straight:25,
  hipSpread:1.7,adsSpread:.03,bloom:0,moveSpread:1.4,zoom:1.5,adsT:.26,adsZ:.40,hip:[.135,-.170,-.32],hipR:[.02,.045,-.04],vmFov:60,adsFov:36,
  recoil:[[.7,.1]],kick:{z:.018,p:-.02,r:.02},drawT:.5,reload:{tac:1.9,empty:1.9},casing:0},
 // found in the level (W.give). Shotgun: dmg is one pellet; cone = pellet spread [hip,aimed]; stagger: up to range m, seconds (heavies less)
 smg:{id:'smg',name:'Submachine Gun',ka:'ბზიკი',found:true,mag:30,reserve:90,maxReserve:210,crate:60,dmg:22,rate:.07,auto:true,loud:55,range:150,falloff:[14,48,.42],
  hipSpread:1.7,adsSpread:.28,bloom:.2,moveSpread:1.2,zoom:1.25,adsT:.17,adsZ:.36,hip:[.135,-.180,-.37],hipR:[.012,.04,-.03],vmFov:64,adsFov:36,
  recoil:[[.34,.03],[.32,.09],[.3,-.08],[.28,.1],[.27,-.1],[.26,.12],[.26,-.06],[.26,-.12]],kick:{z:.014,p:.016,r:.014},drawT:.36,reload:{tac:1.8,empty:2.35},casing:.72},
 shotgun:{id:'shotgun',name:'Pump Shotgun',ka:'ბიძია',found:true,mag:6,reserve:18,maxReserve:36,crate:12,dmg:17,pellets:8,cone:[2.9,2.1],stagger:{range:9,t:1.15,heavy:.5},rate:.5,auto:false,loud:85,range:70,falloff:[7,26,.14],
  hipSpread:1.2,adsSpread:.15,bloom:.8,moveSpread:1.2,zoom:1.2,adsT:.24,adsZ:.40,hip:[.140,-.195,-.36],hipR:[.012,.04,-.03],vmFov:64,adsFov:38,
  recoil:[[2.7,.3],[2.7,-.3]],kick:{z:.058,p:.075,r:.034},drawT:.5,cycle:.54,perRound:.48,byRound:true,manual:true,big:1.6,reload:{tac:0,empty:0},casing:1.6},
 // radius/dmg are those of the blast
 launcher:{id:'launcher',name:'Rocket Launcher',ka:'მეხი',found:true,mag:1,reserve:2,maxReserve:3,crate:1,dmg:320,radius:8,rate:.7,auto:false,loud:130,range:300,projectile:72,
  hipSpread:2.6,adsSpread:.08,bloom:0,moveSpread:2.4,zoom:1.4,adsT:.36,adsZ:.27,hip:[.150,-.215,-.36],hipR:[.012,.03,-.03],vmFov:66,adsFov:46,
  recoil:[[2.4,.35]],kick:{z:.055,p:.06,r:.035},drawT:.8,reload:{tac:3.8,empty:3.8},casing:0}};
// Number keys: guns that share a key (press again for the other one). ORDER is also the order of the wheel and [Q].
export const ONE_HAND=['pistol','smg','revolver'];
export const SLOTS=[ONE_HAND,['ak','shotgun'],['carbine'],['crossbow'],['launcher']],ORDER=SLOTS.flat();
// Attachments: found, kept per gun (W.attach), no menu. fits: gun -> what changes in its numbers; the first gun listed is the first choice.
export const ATTACH={
 suppressor:{name:'Suppressor',fits:{ak:{suppressed:true,loud:15,dmg:31,falloff:[30,95,.55]},smg:{suppressed:true,loud:10,dmg:20,falloff:[12,40,.4]}}},
 reddot:{name:'Red dot sight',fits:{ak:{adsSpread:.09,adsT:.19,zoom:1.45},smg:{adsSpread:.18,adsT:.14,zoom:1.35},shotgun:{adsSpread:.08,adsT:.2,zoom:1.3}}},
 bigmag:{name:'Large magazine',fits:{ak:{mag:45},smg:{mag:50}}}};
// What a dead soldier's gun gives, by enemy type (player/loot.js). A mission may set enemy.loot={weapon,n,nade} instead; any gun in DEFS works, also one the player does not own yet.
export const LOOT={rifleman:{weapon:'ak',n:18},heavy:{weapon:'ak',n:45,nade:.35},shield:{weapon:'pistol',n:12,nade:.2},officer:{weapon:'pistol',n:12,nade:.5},sniper:{weapon:'carbine',n:4}};
export const THROW={grenade:{n:3,max:5,fuse:3.1,speed:15,radius:7,dmg:170},molotov:{n:2,max:4,speed:13.5,radius:2.7,dmg:14},smoke:{n:2,max:3,fuse:1.4,speed:15.5,radius:6.2,dur:14}};
// Animation tracks. Times are fractions of the action duration. root: [t, x,y,z, rx,ry,rz]; mag likewise (weapon space);
// hand: [t, anchor] with s=support, m=on magazine, o=out of view, b=bolt handle/slide, p=round at the breech. bolt: [t,0..1]
export const ANIM={
 revolver:revolverAnim,
 pistol:{tac:{root:[[0,0,0,0,0,0,0],[0.12,-0.032,0.085,0.02,0.3,0.1,-0.38],[0.45,-0.035,0.089,0.02,0.34,0.12,-0.42],[0.62,-0.035,0.105,0.02,0.37,0.12,-0.4],[0.68,-0.03,0.085,0.02,0.28,0.1,-0.34],[1,0,0,0,0,0,0]],mag:[[0,0,0,0,0,0,0],[.14,0,0,0,0,0,0],[.26,0,-.20,.05,.2,0,0],[.27,-.02,-.45,.1,0,0,0],[.40,-.02,-.40,.1,0,0,0],[.56,0,-.075,.018,.12,0,0],[.64,0,0,0,0,0,0]],hand:[[0,'s'],[.14,'s'],[.30,'o'],[.36,'o'],[.44,'m'],[.68,'m'],[.86,'s']],ev:[[.62,'in']]},
  empty:{root:[[0,0,0,0,0,0,0],[0.1,-0.032,0.085,0.02,0.3,0.1,-0.38],[0.38,-0.035,0.089,0.02,0.34,0.12,-0.42],[0.5,-0.035,0.105,0.02,0.37,0.12,-0.4],[0.56,-0.03,0.075,0.02,0.2,0.1,-0.28],[0.72,-0.05,0.083,0.05,0.1,0.22,0.25],[0.8,-0.05,0.081,0.065,0.12,0.22,0.27],[1,0,0,0,0,0,0]],mag:[[0,0,0,0,0,0,0],[.10,0,0,0,0,0,0],[.20,0,-.20,.05,.2,0,0],[.21,-.02,-.45,.1,0,0,0],[.32,-.02,-.40,.1,0,0,0],[.44,0,-.075,.018,.12,0,0],[.51,0,0,0,0,0,0]],hand:[[0,'s'],[.10,'s'],[.24,'o'],[.29,'o'],[.36,'m'],[.54,'m'],[.68,'b'],[.80,'b'],[.94,'s']],bolt:[[0,1],[.70,1],[.79,1.12],[.82,0],[1,0]],ev:[[.49,'in']]}},
 ak:{tac:{root:[[0,0,0,0,0,0,0],[0.1,-0.055,0.075,0.02,0.22,0.12,-0.42],[0.22,-0.055,0.068,0.02,0.24,0.12,-0.48],[0.52,-0.059,0.084,0.02,0.28,0.14,-0.52],[0.66,-0.059,0.102,0.015,0.33,0.14,-0.48],[0.73,-0.051,0.080,0.02,0.22,0.1,-0.4],[1,0,0,0,0,0,0]],mag:[[0,0,0,0,0,0,0],[.15,0,0,0,0,0,0],[.21,0,-.012,-.022,.42,0,0],[.32,-.03,-.24,-.03,.5,0,.1],[.36,-.08,-.5,0,.3,0,0],[.42,-.08,-.48,0,.4,0,0],[.56,-.01,-.05,-.055,.5,0,0],[.63,0,-.008,-.012,.30,0,0],[.69,0,0,0,0,0,0]],hand:[[0,'s'],[.05,'s'],[.15,'m'],[.72,'m'],[.90,'s']],ev:[[.67,'in']]},
  empty:{root:[[0,0,0,0,0,0,0],[0.08,-0.055,0.075,0.02,0.22,0.12,-0.42],[0.16,-0.055,0.068,0.02,0.24,0.12,-0.48],[0.38,-0.059,0.084,0.02,0.28,0.14,-0.52],[0.48,-0.059,0.102,0.015,0.33,0.14,-0.48],[0.54,-0.051,0.080,0.02,0.2,0.12,-0.26],[0.66,-0.065,0.090,0.03,0.12,0.2,0.42],[0.76,-0.065,0.086,0.052,0.14,0.21,0.46],[0.8,-0.065,0.092,0.022,0.1,0.19,0.4],[1,0,0,0,0,0,0]],mag:[[0,0,0,0,0,0,0],[.11,0,0,0,0,0,0],[.155,0,-.012,-.022,.42,0,0],[.24,-.03,-.24,-.03,.5,0,.1],[.27,-.08,-.5,0,.3,0,0],[.31,-.08,-.48,0,.4,0,0],[.41,-.01,-.05,-.055,.5,0,0],[.46,0,-.008,-.012,.30,0,0],[.505,0,0,0,0,0,0]],hand:[[0,'s'],[.04,'s'],[.11,'m'],[.53,'m'],[.655,'b'],[.765,'b'],[.93,'s']],bolt:[[0,0],[.67,0],[.76,1],[.785,0],[1,0]],ev:[[.49,'in']]}},
 crossbow:{tac:{root:[[0,0,0,0,0,0,0],[.12,-.05,.035,.0,-.24,.12,.10],[.22,-.05,.020,-.01,-.28,.12,.10],[.46,-.05,.035,.04,-.20,.12,.08],[.52,-.05,.035,.03,-.18,.12,.06],[.66,-.03,.02,.03,.10,.12,.16],[.84,-.02,.02,.03,.10,.10,.14],[1,0,0,0,0,0,0]],string:[[0,0],[.18,0],[.45,1],[1,1]],hand:[[0,'s'],[.06,'s'],[.19,'b'],[.47,'b'],[.58,'o'],[.66,'p'],[.82,'p'],[.95,'s']],round:[[.62,-.05,.06,-.10,.25,.3,0],[.76,0,.012,-.05,.05,0,0],[.82,0,0,0,0,0,0]],ev:[[.80,'in']]}},
 carbine:{cycle:{root:[[0,0,0,0,0,0,0],[.2,-.008,.004,.012,.03,.03,.10],[.45,-.008,.0,.03,.05,.04,.13],[.75,-.008,.006,.0,.02,.03,.10],[1,0,0,0,0,0,0]],lift:[[0,0],[.18,0],[.30,1],[.70,1],[.82,0],[1,0]],bolt:[[0,0],[.30,0],[.46,1],[.54,1],[.70,0],[1,0]],rhand:[[0,'g'],[.14,'b'],[.84,'b'],[1,'g']]},
  open:{root:[[0,0,0,0,0,0,0],[1,-.03,.035,.03,.20,.16,.30]],lift:[[0,0],[.35,0],[.55,1],[1,1]],bolt:[[0,0],[.55,0],[.9,1],[1,1]],rhand:[[0,'g'],[.3,'b'],[.92,'b'],[1,'g']],dur:.55},
  round:{root:[[0,-.03,.035,.03,.20,.16,.30],[.55,-.03,.026,.03,.23,.16,.31],[.7,-.03,.036,.03,.19,.16,.30],[1,-.03,.035,.03,.20,.16,.30]],lift:[[0,1],[1,1]],bolt:[[0,1],[1,1]],hand:[[0,'q'],[.45,'p'],[.68,'p'],[1,'q']],round:[[0,-.07,.10,.02,.5,.4,0],[.42,-.006,.038,-.004,.22,.08,0],[.66,0,.0,-.012,0,0,0]],ev:[[.6,'in1']]},
  close:{root:[[0,-.03,.035,.03,.20,.16,.30],[.55,-.02,.02,.01,.1,.1,.2],[1,0,0,0,0,0,0]],lift:[[0,1],[.48,1],[.65,0],[1,0]],bolt:[[0,1],[.12,1],[.48,0],[1,0]],rhand:[[0,'g'],[.1,'b'],[.68,'b'],[.95,'g']],dur:.6}}};
ANIM.launcher={empty:{root:[[0,0,0,0,0,0,0],[.12,-.02,.03,.10,.10,.10,.10],[.26,-.05,.075,.20,.20,.34,.22],[.62,-.05,.070,.20,.18,.34,.22],[.71,-.05,.074,.225,.17,.34,.22],[.80,-.04,.05,.14,.10,.18,.12],[1,0,0,0,0,0,0]],
 round:[[.34,-.16,-.24,.05,.5,.2,0],[.52,-.01,.004,-.16,.06,.02,0],[.58,0,0,-.13,0,0,0],[.71,0,0,0,0,0,0]],hand:[[0,'s'],[.14,'s'],[.27,'o'],[.28,'o'],[.38,'p'],[.71,'p'],[.92,'s']],ev:[[.71,'in']]}};ANIM.launcher.tac=ANIM.launcher.empty;
// Shotgun: open, then one 'round' per shell (firing cuts it short), close; 'cycle' is the pump, also after loading an empty gun.
{const L=[-.050,.070,.035,.30,.20,-.62];ANIM.shotgun={cycle:{root:[[0,0,0,0,0,0,0],[.22,-.004,-.004,.004,.03,.01,.03],[.48,-.008,-.012,.024,.07,.03,.07],[.78,-.003,.002,-.010,-.01,.01,.02],[1,0,0,0,0,0,0]],bolt:[[0,0],[.24,0],[.47,1],[.54,1],[.76,0],[1,0]],hand:[[0,'s'],[1,'s']],ev:[[.24,'pump']]},
 open:{root:[[0,0,0,0,0,0,0],[1,...L]],hand:[[0,'s'],[.25,'s'],[1,'q']],dur:.34},
 round:{root:[[0,...L],[.48,-.050,.068,.036,.31,.20,-.63],[.62,-.049,.080,.030,.33,.20,-.60],[1,...L]],round:[[.0,-.075,-.115,.075,.5,.3,0],[.40,-.004,-.034,.012,.22,.05,0],[.52,0,-.020,-.004,.08,0,0],[.66,0,0,-.040,0,0,0],[.67,0,.006,-.05,0,0,0]],hand:[[0,'q'],[.12,'p'],[.60,'p'],[1,'q']],ev:[[.62,'in1']]},
 close:{root:[[0,...L],[1,0,0,0,0,0,0]],hand:[[0,'q'],[.75,'s'],[1,'s']],dur:.28}}}
ANIM.smg={tac:{root:[[0,0,0,0,0,0,0],[.12,-.050,.075,.02,.24,.12,-.40],[.48,-.052,.080,.02,.28,.13,-.46],[.62,-.052,.100,.015,.33,.13,-.42],[.69,-.046,.078,.02,.22,.1,-.36],[1,0,0,0,0,0,0]],mag:[[0,0,0,0,0,0,0],[.15,0,0,0,0,0,0],[.27,0,-.20,.02,.08,0,0],[.31,-.05,-.48,.06,.1,0,0],[.40,-.05,-.44,.06,.2,0,0],[.55,0,-.060,.004,.05,0,0],[.64,0,0,0,0,0,0]],hand:[[0,'s'],[.04,'s'],[.14,'m'],[.67,'m'],[.88,'s']],ev:[[.62,'in']]},
 empty:{root:[[0,0,0,0,0,0,0],[.10,-.050,.075,.02,.24,.12,-.40],[.37,-.052,.080,.02,.28,.13,-.46],[.48,-.052,.100,.015,.33,.13,-.42],[.54,-.046,.078,.02,.20,.1,-.30],[.68,-.040,.060,.03,.14,.16,-.16],[.77,-.040,.058,.052,.17,.17,-.18],[.81,-.040,.062,.022,.12,.15,-.14],[1,0,0,0,0,0,0]],mag:[[0,0,0,0,0,0,0],[.12,0,0,0,0,0,0],[.21,0,-.20,.02,.08,0,0],[.24,-.05,-.48,.06,.1,0,0],[.31,-.05,-.44,.06,.2,0,0],[.43,0,-.060,.004,.05,0,0],[.49,0,0,0,0,0,0]],hand:[[0,'s'],[.03,'s'],[.11,'m'],[.52,'m'],[.655,'b'],[.77,'b'],[.93,'s']],bolt:[[0,0],[.68,0],[.77,1],[.80,0],[1,0]],ev:[[.47,'in']]}};
export function sample(tr,t,out){let i=0;while(i<tr.length-1&&tr[i+1][0]<=t)i++;const a=tr[i],b=tr[Math.min(i+1,tr.length-1)];let k=b[0]>a[0]?(t-a[0])/(b[0]-a[0]):0;k=k<0?0:k>1?1:k;k=k*k*(3-2*k);if(typeof a[1]==='string'){out.a=a[1];out.b=b[1];out.k=k;return out}if(a.length===2)return a[1]+(b[1]-a[1])*k;for(let j=1;j<a.length;j++)out[j-1]=a[j]+(b[j]-a[j])*k;return out}
