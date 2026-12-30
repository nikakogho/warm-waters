import {Batch} from '../world/batch.js';
import {L} from '../world/textures.js';
import {prototype,labTint} from './base-lab-models.js';

const iron=0x353d40,olive=0x65705c,white=0xe1d6b7,cyan=0x64e4b7;
function consoleDesk(B,accent){
 const box=(x,y,z,w,h,d,c)=>B.box(x,y,z,w,h,d,L.metalWorn,c);
 // World em adds fixed amber regardless of tint. Keep the CRT dark behind its traces.
 const light=(x,y,z,w,h,c,em=0)=>B.quad([x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],L.paint,c,{em});
 // CRT housing, flanked by the drive and a fan bank.
 box(0,0,-.159,.99,.12,.56,iron);
 box(0,.116,-.223,.828,.566,.482,olive);
 box(0,.136,-.017,.935,.591,.163,white);
 box(-.046,.2,.067,.711,.473,.032,iron);
 light(-.374,.226,.087,.655,.416,0x0f3336);
 box(.757,0,-.19,.406,.62,.51,iron);
 box(-.056,0,.325,.912,.06,.315,iron);
 B.with(2,()=>{
  for(let i=0;i<8;i++)light(.595,.046+i*.026,.068,.317,.009,olive);
  light(.601,.529,.068,.086,.019,accent);
  for(let i=0;i<2;i++)box(.754,.34+i*.083,.068,.302,.026,.021,0x121916);
  for(let i=0;i<3;i++)box(.368,.248+i*.108,.084,.057,.064,.044,i===2?accent:iron);
  for(let i=0;i<4;i++)box(-.056,.06,.213+.072*i,.805,.018,.045,white);
  for(let i=0;i<9;i++)box(-.411+.088*i,.077,.322,.009,.002,.262,iron);
  // Status bars and a single trace in the colour of this prototype.
  light(-.322,.563,.094,.224,.026,cyan,.12);
  for(let i=0;i<11;i++)light(-.32+.052*i,.269,.094,.037,.065+.11*Math.sin(.42*i)**2,accent,.085);
  light(-.323,.501,.094,.537,.011,0x82b8ac,.1);
  B.at(-.771,0,.163,.14,()=>{
   B.box(0,0,0,.359,.028,.512,L.cloth,white);
   B.box(0,.028,-.205,.121,.011,.06,L.metal,iron)
  })
 })
}
function supplies(B,accent,side){
 // Both sample benches face the central aisle. Keep the short ends
 // clear and leave space between the open tray and the radio case.
 B.at(-1.137,0,-.05,0,()=>{
  B.box(0,0,0,1.14,.387,.85,L.metalWorn,olive);
  B.box(0,.358,0,1.158,.105,.869,L.metal,iron);
  B.with(2,()=>{
   for(const x of [-.412,.412]){
    B.box(x,.217,.446,.107,.181,.064,L.metal,white);
    B.box(x,.462,0,.06,.023,.867,L.metal,olive)
   }
   B.box(0,.129,.431,.359,.105,.018,L.cloth,accent)
  })
 });
 B.box(.276,0,.071,.828,.104,.722,L.metal,iron);
 B.box(1.285,0,-.021,.709,.271,.82,L.metalWorn,olive);
 B.with(2,()=>{
  for(const x of [1.1,1.274,1.448])B.box(x,.117,.403,.099,.087,.049,L.metal,white);
  B.box(1.285,.267,-.021,.657,.036,.378,L.metal,iron);
  B.box(1.092,.206,.394,.097,.022,.015,L.paint,accent,{em:.27});
  for(let i=0;i<3;i++){
   const x=.027+i*.242,z=.088+side*.092*Math.sin(i*2.3);
   B.cyl(x,.104,z,.097,.216+.049*i,8,L.metal,white);
   B.cyl(x,.315+.049*i,z,.108,.051,8,L.metal,i===1?accent:olive)
  }
 })
}

export function buildBaseLabs(_G,B,u,scene,mats){
 for(const t of u.bases){
  const accent=labTint(t.district);
  B.at(t.x,t.y,t.z,t.yaw,()=>B.with(1,()=>{
   B.at(-14,.86,-38,0,()=>consoleDesk(B,accent));
   for(const s of [-1,1])B.at(20*s,.91,-42,-s*Math.PI/2,()=>supplies(B,accent,s));
   // A coloured border remains on the plinth after the item is taken.
   for(const s of [-1,1]){
    B.box(.94*s,1,-38,.051,.007,1.401,L.paint,accent,{em:.24});
    B.box(0,1,-38+.742*s,1.926,.007,.047,L.paint,accent,{em:.24})
   }
  }));
  t.showPrototype=()=>{};
  if(!scene||!mats?.opaque)continue;
  const batch=new Batch({chunk:0,name:'prototype-'+t.district});
  batch.at(t.x,t.y+1,t.z,t.yaw,()=>batch.at(0,0,-38,0,()=>prototype(batch,t.district)));
  const [mesh]=batch.build(scene,mats,{shadow:false});
  t.showPrototype=visible=>{mesh.visible=!!visible}
 }
}
