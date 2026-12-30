// Relay No. 6, a buried switching room in an old civil defence clinic.
// Coordinates in local metres. +X leads to Liberty, +Z is the blast entrance.
// The passage roof and door cutouts meet the tunnel kit at exactly 2.95 m.
import {Vector3} from 'three';
import {L} from '../world/textures.js';

const X=-855,Y=15,Z=-735,teal=0x447675,ochre=0xd8a04b,ink=0x393b37,
 cream=0xe6dcbe,brick=0x985241,oak=0x87613e,metal=0x737976;
const at=(x,z,h=0)=>new Vector3(X+x,Y+h,Z+z);

export function buildRelay(B,C){
 const relay={id:'relay6',x:X,y:Y,z:Z,at,inside:(x,z)=>Math.abs(x-X)<=15&&Math.abs(z-Z)<=12,
  desk:at(-11,-10.8,1.04),breaker:at(11,11.55,1.3),board:at(.58,0,1.35)};
 B.at(X,Y,Z,0,()=>{
  function solid(x,z,w,d,h,l=L.concrete,c=0xaca28c,lo=0,mat='stone'){
   C.box(mat,X+x,Y+lo,Z+z,w,h-lo,d);
   B.box(x,lo,z,w,h-lo,d,l,c,{skip:lo>0?'':'b',ao:.53})
  }
  // No floor thickness inside either approach. Both joins share a line
  // of vertices with the horizontal floor planes of the surveyed branch.
  solid(0,0,30,24,0,L.concrete,0x938979,-.15);
  solid(0,0,30,24,3.16,L.concrete,0x827766,2.95);
  function wall(x,z,w,d,c=teal){
   solid(x,z,w,d,2.95,L.plasterWorn,0xc6bfaa);
   B.with(1,()=>{
    B.box(x,.01,z,w+.022,1.16,d+.022,L.paint,c,{skip:'b'});
    B.box(x,1.16,z,w+.027,.063,d+.027,L.paint,cream);
    B.box(x,.003,z,w+.053,.165,d+.053,L.concrete,0x514c41)
   })
  }
  wall(0,-11.86,30,.28);
  wall(-4,11.86,22,.28,brick);wall(13,11.86,4,.28,brick);
  for(const s of [-1,1]){
   wall(s*14.86,-6.86,.28,9.72);
   wall(s*14.86,6.86,.28,9.72,brick);
   // Six doorways onto the hall, two more between the three wards.
   wall(s*4.5,-4,6.6,.24);wall(s*12.46,-4,4.52,.24);
   wall(s*4,-5.46,.24,2.68);wall(s*4,-10.46,.24,2.52)
  }
  wall(-12.46,4,4.52,.24,brick);wall(-4.5,4,6.6,.24,brick);
  wall(4.24,4,6.08,.24,brick);wall(13,4,3.44,.24,brick);
  wall(4,5.46,.24,2.68,brick);wall(4,10.46,.24,2.52,brick);
  for(const z of [-4,4])for(const x of [-9,0,9]){
   const width=x===9&&z===4?4:2.4,mid=width===4?9.28:x;
   solid(mid,z,width,.24,2.95,L.metalWorn,ink,2.4)
  }
  // Central distributor blocks both long views, but leaves two 2.08 m
  // passages. From the service spur the live patch panel is on the west as
  // one walks north into the main Liberty corridor.
  solid(0,0,1.1,3.6,2.32,L.metalWorn,0x45554d,0,'metal');
  solid(-11,-11.13,3,1.06,1,L.planks,oak,0,'wood');
  solid(-14.3,-6.22,.73,3.74,2.4,L.metalWorn,metal,0,'metal');
  solid(11,11.65,.78,.16,1.73,L.metalWorn,ink,.82,'metal');
  // Cots and instrument boxes leave all lateral patrols clear. The dark
  // linen chest affords cover from the officer but not the return aisle.
  solid(-5,10.73,3.35,1.1,1.37,L.planks,0x887352,0,'wood');
  solid(5.77,5.18,2.38,1.44,1.4,L.metalWorn,metal,0,'metal');
  for(const x of [6.1,9.32,12.54])solid(x,-10.45,1.03,2.16,.66,L.cloth,0xada894,.34,'metal');
  for(const x of [-12.8,-10.1])solid(x,10.41,1.03,2.16,.66,L.cloth,0x94896b,.34,'metal');
  B.with(1,()=>dress(B))
 });
 return relay
}

function dress(B){
 const trim=(x,y,z,w,h,d,c=ink,l=L.metalWorn,em=0)=>B.box(x,y,z,w,h,d,l,c,{em});
 for(const z of [-8,0,8])for(const x of [-10,0,10]){
  trim(x,2.799,z,2.03,.15,.49,ink);
  for(const k of [-1,1])trim(x,2.75,z+k*.116,1.77,.062,.103,0xffe7b8,L.paint,.85)
 }
 for(const s of [-1,1]){
  const c=s>0?teal:ochre;
  trim(0,2.66,s*3.54,30,.158,.19,c);
  for(const x of [-13,-5,5,13])trim(x,2.62,s*3.54,.133,.33,.25);
  trim(s*8,.008,s*.86,13.76,.009,.097,c,L.paint);
  trim(s*2.75,.009,s*1.87,.102,.009,2.05,c,L.paint);
  trim(s*3.7,.01,s*2.85,2,.009,.102,c,L.paint);
  // Vented covers on the two accessible ends.
  for(let i=0;i<6;i++)trim(0,1.73-i*.25,s*1.82,.69,.082,.05,i===0?ochre:cream,L.paint);
  trim(s*1.45,2.26,0,.12,.14,3.73,metal);
  trim(s*1.45,2.4,0,.08,.55,.08,metal);
  for(const z of [-1.41,1.41])B.beam([s*.3,2.32,z],[s*1.45,2.32,z],.1,.08,L.metalWorn,ink);
  // Enamel header on the old aid rooms.
  const x=s>0?9:-9,z=s>0?-3.826:3.826;
  trim(x,2.414,z,1.31,.502,.108,teal,L.paint);
  trim(x,2.611,z,.341,.103,.118,cream,L.paint);
  trim(x,2.497,z,.103,.335,.13,cream,L.paint)
 }
 // Painted six on the otherwise blind rear face. The two travelling
 // directions see a different side of the same piece of equipment.
 trim(-.56,.3,0,.04,1.81,2.84,teal,L.paint);
 for(const h of [.54,1.17,1.79])trim(-.586,h,0,.022,.105,.76,cream,L.paint);
 for(const k of [-1,1])trim(-.586,.645,k*.325,.022,.525,.11,cream,L.paint);
 trim(-.586,1.275,-.325,.022,.515,.11,cream,L.paint);
 for(const k of [-1,1]){
  trim(-.589,.3,k*1.18,.031,1.81,.16,ochre,L.paint);
  trim(-.609,.81,k*1.18,.051,.42,.06,ink)
 }
 // East-facing patch panel, lead banks and porcelain handles.
 trim(.562,.71,0,.046,1.4,3.12,ink);
 for(let j=-4;j<=4;j++){
  const z=j*.325;
  trim(.591,1.87,z,.038,.116,.26,cream,L.paint);
  trim(.596,1.63,z,.05,.079,.112,j===0?ochre:teal,L.paint,j===0 ? .68:0);
  trim(.61,.87,z,.082,.43,.167,metal);
  trim(.69,j%2?1.2:.93,z,.12,.083,.216,brick)
 }
 for(const x of [-.31,.25])trim(x,2.31,1.22,.13,.62,.11,ink);
 trim(11,1.04,11.54,.36,.59,.083,brick);
 trim(11,1.43,11.47,.32,.104,.1,ochre);
 trim(11,1.71,11.648,.086,1.24,.072);
 // Records pigeonholes, radio log and a marked page.
 for(let j=0;j<5;j++){
  trim(-13.915,.29+j*.427,-6.22,.092,.055,3.71,ink);
  for(const z of [-7.4,-6.22,-5.04])trim(-13.91,.4+j*.427,z,.085,.102,.384,cream,L.paint)
 }
 for(let i=0;i<4;i++)trim(-11.88,1+i*.079,-11.17,.69,.078,.59,i%2?teal:cream,L.cloth);
 trim(-11,1,-10.94,.43,.026,.51,cream,L.paint);
 for(const z of [-11.1,-11,-10.9])trim(-11,1.028,z,.3,.006,.032,z===-11?brick:ink,L.paint);
 for(const x of [6.1,9.32,12.54,-12.8,-10.1]){
  const s=x>0?-1:1,z=s<0?-10.45:10.41;
  for(const a of [-1,1])for(const k of [-1,1])trim(x+a*.476,0,z+k*.969,.056,.652,.057);
  trim(x,.66,z+s*.736,.752,.128,.406,cream,L.cloth);
  trim(x,.659,z-s*.453,1.043,.084,.76,s<0?teal:brick,L.cloth)
 }
}
