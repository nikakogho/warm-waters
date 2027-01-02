// West Clinic, Vera: the civil defence basement of a disused hospital, with the long gallery that reaches it from the
// Rustaveli stairs and its own stairs up to the street. Fictional, no patients. Local metres: +x the gallery, -z the street stairs.
//
//   north  store | admission (stairs) | records | operating room      records and operating room: pass, charge, or the bolt between
//   middle hall, open from the gallery to the west end                 admission and records, drawn from the records side
//   south  ward 1 | ward 2 | ward 3
import {Vector3} from 'three';
import {L} from '../world/textures.js';
import {gallery,onLine,plateSheet} from './subsurface-kit.js';

const X=-1683,Y=26,Z=-1741,HX=18,HZ=13,TOP=2.95;
const tile=0xb9cfc4,cream=0xe4dcc3,ink=0x3a3d3a,oak=0x84623f,metal=0x7a807d,rust=0x8d5a3f,amber=0xe1a54b,red=0xb7543d,green=0x5f9c86;
export const STREET={x:-1689,z:-1776};
const at=(x,z,h=0)=>new Vector3(X+x,Y+h,Z+z);
// Under the middle of the avenue for most of the way. 7 m of ground above the floor at the least, 10 m from the third bend on.
export const LINE=[[-921,-862,17.5],[-1010,-1050,19.5],[-1088,-1200,21],[-1272,-1402,23.4],[-1453,-1603,25.5],[-1590,-1662,26],[-1637,-1725,26],[X+HX,Z,Y]];

export function buildClinic(B,C,u,{run,apron,gate,legs}){
 const {x,z}=STREET,y=apron(B,C,u,x,z,1,green);
 const mouth={id:'clinic-vera',district:'vera',dir:1,pos:new Vector3(x,y,z)};
 run(B,C,x,z,0,1,12,y,y-6.6,green,true);
 run(B,C,x,z+12,0,1,Z-HZ-z-12,y-6.6,Y,green);
 gallery(B,C,legs,LINE,[0,-1],[-1,0],green);
 const walls=[];
 B.at(X,Y,Z,0,()=>rooms(B,C,walls));
 const inner={branch:'clinic',y:Y,district:'vera'};
 const gates=[gate(B,C,Z-4,'card',amber,{...inner,x:X+4.5,alongZ:true}),gate(B,C,Z-4,'blast',red,{...inner,x:X+13.5,alongZ:true}),
  gate(B,C,Z-8.5,'oneway',green,{...inner,x:X})];
 const clinic={id:'clinic',x:X,y:Y,z:Z,at,halfX:HX,halfZ:HZ,walls,inside:(a,b)=>Math.abs(a-X)<=HX&&Math.abs(b-Z)<=HZ,
  sealed:(a,b)=>a>=X&&a<=X+HX&&b>=Z-HZ&&b<Z-4,                                // records and operating room
  ledger:at(4.5,-11.95,1.06),phone:at(-17.55,0,1.3),trolley:at(16.75,-6.2,1)};
 // where a walker can be, for the navigation grid
 const where=(a,b)=>clinic.inside(a,b)||a>=x-2&&a<=x+2&&b>=z&&b<=Z-HZ||onLine(LINE,a,b);
 return {clinic,mouth,gates,where,bind:scene=>signs(scene,y)}
}

function rooms(B,C,walls){
 function solid(x,z,w,d,h,l=L.concrete,c=0xaca28c,lo=0,mat='stone'){
  C.box(mat,X+x,Y+lo,Z+z,w,h-lo,d);
  B.box(x,lo,z,w,h-lo,d,l,c,{skip:lo>0?'':'b',ao:.53})
 }
 solid(0,0,2*HX,2*HZ,0,L.concrete,0x958e80,-.15);
 solid(0,0,2*HX,2*HZ,3.16,L.concrete,0x857d6d,TOP);
 // Tiled to shoulder height, limewash above, the paint gone in places
 function wall(x,z,w,d,c=tile){
  walls.push([x-w/2,z-d/2,w,d]);                                             // for the map
  solid(x,z,w,d,TOP,L.plasterWorn,0xcbc6b2);
  B.with(1,()=>{
   B.box(x,.01,z,w+.022,1.5,d+.022,L.paint,c,{skip:'b'});
   B.box(x,1.5,z,w+.028,.07,d+.028,L.paint,green);
   B.box(x,.003,z,w+.05,.15,d+.05,L.concrete,0x55524a)
  })
 }
 const alongX=(z,...gaps)=>{for(let i=0;i<gaps.length;i+=2)wall((gaps[i]+gaps[i+1])/2,z,gaps[i+1]-gaps[i],.24)};
 const alongZ=(x,...gaps)=>{for(let i=0;i<gaps.length;i+=2)wall(x,(gaps[i]+gaps[i+1])/2,.24,gaps[i+1]-gaps[i])};
 const lintel=(x,z,along)=>solid(x,z,along?2.4:.24,along?.24:2.4,TOP,L.metalWorn,ink,2.4);
 wall(-16.6,-HZ+.14,2.8,.28);wall(-10.4,-HZ+.14,4.8,.28);wall(7,-HZ+.14,22,.28);wall(0,HZ-.14,36,.28);
 wall(-HX+.14,0,.28,26);wall(HX-.14,-7.5,.28,11);wall(HX-.14,7.5,.28,11);
 alongX(-4,-18,-15.2,-12.8,-7.2,-4.8,2.5,6.5,11.5,15.5,18);
 alongX(4,-18,-13.2,-10.8,-1.2,1.2,10.8,13.2,18);
 alongZ(-11,-13,-4);alongZ(0,-13,-10.5,-6.5,-4);alongZ(9,-13,-9.7,-7.3,-4);
 alongZ(-6,4,7.3,9.7,13);alongZ(6,4,7.3,9.7,13);
 for(const x of [-14,-6])lintel(x,-4,true);
 lintel(-14,-HZ+.14,true);
 for(const x of [-12,0,12])lintel(x,4,true);
 lintel(9,-8.5,false);lintel(-6,8.5,false);lintel(6,8.5,false);
 // Nurses' station: breaks the long view down the hall and leaves three metres on either side
 solid(-1,0,3.4,1.7,2.3,L.planks,0x6f7f74,0,'wood');
 solid(8.9,3.25,2.1,.85,1.12,L.metalWorn,metal,0,'metal');                    // laundry trolley, cover at the inner doors
 solid(-9.4,3.35,1.9,.75,.95,L.planks,oak,0,'wood');                          // bench
 // records
 solid(4.5,-12.1,2.8,1.05,1.02,L.planks,oak,0,'wood');
 for(const x of [1.5,7.6])solid(x,-12.3,1.9,.8,2.3,L.metalWorn,metal,0,'metal');
 solid(7.95,-5.5,1.4,.95,1.25,L.planks,0x74603f,0,'wood');
 // operating room
 solid(13.5,-11,.85,2.1,.92,L.metalWorn,metal,.05,'metal');
 solid(16.95,-6.2,.75,1.25,.94,L.metalWorn,metal,0,'metal');
 solid(10.1,-12.2,1.5,.8,1.9,L.metalWorn,0x9fada6,0,'metal');
 // admission, store, telephone box
 solid(-1.55,-5.5,2.6,.85,1.12,L.planks,oak,0,'wood');
 solid(-16.6,-11.6,2,1.9,1.5,L.planks,0x74603f,0,'wood');solid(-12.3,-11.9,1.6,1.4,1.1,L.cloth,0xa49b80,0,'wood');
 solid(-17.65,0,.18,.8,1.75,L.metalWorn,ink,.85,'metal');
 // iron beds with their heads to the south wall
 const beds=[-16,-12.9,-9.4,-3.6,0,3.6,8.6,12,15.4];
 for(const x of beds)solid(x,11.6,1.03,2.16,.6,L.cloth,x===0?0x8d8672:0xb4ae99,.32,'metal');
 B.with(1,()=>dress(B,beds))
}

function dress(B,beds){
 const trim=(x,y,z,w,h,d,c=ink,l=L.metalWorn,em=0)=>B.box(x,y,z,w,h,d,l,c,{em});
 // One lamp in three is dead
 const lamps=[[-14,-8.5],[-6,-8.5],[4.5,-7.6],[13.5,-7],[-14,0],[-7,0],[6,0],[13,0],[-12,8.3],[0,8.3],[12,8.3]];
 lamps.forEach(([x,z],i)=>{trim(x,2.8,z,1.7,.15,.46);trim(x,2.755,z,1.5,.05,.3,i%3===0?0x8c8a80:0xffe9c0,L.paint,i%3===0?0:.85)});
 // operating lamp over the table
 trim(13.5,2.3,-11,.1,.65,.1);B.cyl(13.5,2.12,-11,.52,.2,12,L.metalWorn,metal,{r1:.34});trim(13.5,2.1,-11,.5,.03,.5,0xfff2d2,L.paint,.8);
 trim(13.5,.925,-11,.72,.07,1.9,0x5d6f66,L.cloth);trim(13.5,.99,-11.75,.5,.1,.32,cream,L.cloth);
 // the trolley: a box of dressings and an instrument tray
 trim(16.95,.945,-6.45,.42,.16,.34,cream,L.paint);trim(16.95,.945,-5.95,.36,.05,.42,metal);
 // bed frames, pillows, bed cards
 for(const x of beds){
  for(const a of [-1,1])for(const [k,h] of [[12.62,1.12],[10.58,.86]])trim(x+a*.48,0,k,.05,h,.05);
  for(const [k,h] of [[12.62,1.08],[12.62,.84],[10.58,.82]])trim(x,h,k,.98,.045,.045);
  if(x!==0)trim(x,.6,12.2,.7,.12,.38,cream,L.cloth);
  trim(x,.66,10.54,.3,.2,.02,cream,L.paint)
 }
 // records: pigeonholes on the racks, the open ledger and a lamp
 for(const x of [1.5,7.6])for(let j=0;j<4;j++){trim(x,.3+j*.5,-11.88,1.86,.05,.06);for(const k of [-.6,0,.6])trim(x+k,.36+j*.5,-11.88,.42,.3,.05,(j+k*5)%2?cream:rust,L.paint)}
 trim(4.5,1.02,-11.95,.76,.05,.5,cream,L.paint);trim(4.5,1.07,-11.95,.02,.012,.5,ink,L.paint);
 for(let j=0;j<5;j++)for(const a of [-1,1])trim(4.5+a*.19,1.071,-12.1+j*.075,.28,.004,.014,j===2?red:ink,L.paint);
 for(let j=0;j<3;j++)trim(5.5,1.02+j*.09,-12.15,.5,.085,.66,j%2?rust:0x5b7468,L.cloth);
 trim(3.5,1.02,-12.2,.06,.42,.06);trim(3.5,1.42,-12.12,.3,.12,.24,green,L.paint);trim(3.5,1.405,-12.12,.22,.02,.18,0xffe6b0,L.paint,.9);
 // telephone box: two lines, one lever
 trim(-17.54,1.2,0,.05,.5,.56,0x59665f,L.paint);trim(-17.5,1.32,0,.08,.26,.08,red,L.paint);trim(-17.52,1.6,.14,.05,.05,.12,amber,L.paint,.7);
 trim(-17.72,1.75,.2,.05,1.2,.05);trim(-17.72,1.75,-.2,.05,1.2,.05);
 // where the paint has come away, and damp along the foot of the wards
 for(const [x,h,w,k] of [[-16,1.72,1.3,.5],[-8.4,1.9,.9,.6],[2.4,1.66,1.6,.42],[9.6,1.8,1,.7],[16.6,1.7,1.1,.5]])trim(x,h,12.71,w,k,.02,0xa39a82,L.concrete);
 for(const [x,h,w,k] of [[-10.2,1.75,1.1,.6],[9,1.8,1.7,.5],[17,1.7,1,.6]])trim(x,h,-3.87,w,k,.02,0xa39a82,L.concrete);
 // pipes under the ceiling of the hall, floor lines: green to the street, amber to the inner doors
 for(const s of [-1,1])trim(0,2.84,s*3.62,35.4,.14,.16,s>0?ink:rust);
 trim(-6,.006,-7.6,.1,.008,10.2,green,L.paint);trim(4.2,.006,-2.5,20.4,.008,.1,green,L.paint);
 trim(11.2,.006,-2.9,13.4,.008,.1,amber,L.paint)
}

// Enamel plates: Georgian first, then the old Soviet lettering or the street name in English. One texture, one draw.
export const PLATES=[
 ['ვერა','VERA   ·   WEST CLINIC'],['რუსთაველი','RUSTAVELI AVE'],['დასავლეთის კლინიკა','ЗАПАДНАЯ КЛИНИКА'],['თავშესაფარი','УБЕЖИЩЕ ГО'],
 ['მიმღები','ПРИЁМНАЯ'],['არქივი','АРХИВ   ·   PASS 01'],['საოპერაციო','ОПЕРАЦИОННАЯ   ·   CHARGES'],['პალატა','ПАЛАТА'],
 ['სიჩუმე','ТИШИНА'],['გასასვლელი','EXIT   ·   VERA'],['ჩამკეტი','ЗАСОВ   ·   LATCH INSIDE'],['ტელეფონი','ТЕЛЕФОН']
];
function signs(scene,y){
 const sheet=plateSheet(PLATES,i=>i<2||i===9?['#1d5a4c','#eeddb2']:i===6?['#7a2f25','#eeddb2']:['#e9e2cb','#26413a']);
 if(!sheet)return;
 const {face}=sheet;
 const S=0,N=Math.PI,E=Math.PI/2,W=-Math.PI/2,on=(row,x,z,ry,w,h=2.62)=>face(row,X+x,Y+h,Z+z,ry,w);
 const {x,z}=STREET;
 face(0,x,y+2.615,z-.141,N,3.03);face(9,x,y+2.615,z+.141,S,3.03);
 // the branch at the Rustaveli stairs, both ways, and a plate at every bend
 face(0,-910.98,19.1,-786,E,3.04);face(1,-911.02,19.1,-786,W,3.04);face(0,-922.98,18.2,-786,E,3.04);face(1,-921,18.2,-784.02,N,3.04);
 LINE.slice(1,-1).forEach(([a,b,h],i)=>{
  const [p,q]=[LINE[i],LINE[i+2]];
  for(const [row,from] of [[0,p],[1,q]]){
   const dx=a-from[0],dz=b-from[1],n=Math.hypot(dx,dz),r=[-dz/n,dx/n];
   // flat on his right-hand wall, 5 m before the bend
   face(row,a-dx/n*5+r[0]*1.93,h+1.85,b-dz/n*5+r[1]*1.93,Math.atan2(-r[0],-r[1]),2.6)
  }
 });
 // over both ways in: the clinic to those who arrive, the way out to those who leave
 on(2,-6,-13.02,N,3.2,2.7);on(9,-6,-12.7,S,3.2,2.7);on(2,18.02,0,E,3.2,2.7);on(1,17.7,0,W,3.2,2.7);
 on(4,-6,-3.86,S,2.2);on(9,-8.4,-3.86,S,1.5,2.2);on(4,-6,-4.14,N,2.2);
 on(5,4.5,-3.74,S,1.9);on(6,13.5,-3.74,S,1.9);on(10,-.23,-8.5,W,1.8);on(10,.23,-8.5,E,1.8);
 for(const a of [-12,0,12])on(7,a,3.86,N,1.9);
 on(8,-1,.87,S,1.8,1.9);on(8,-1,-.87,N,1.8,1.9);on(3,-14,-3.86,S,1.9);on(11,-17.7,0,E,1.1,2.1);on(9,-17.7,-2.6,E,2);
 on(6,9.14,-8.5,E,1.9);on(5,8.86,-8.5,W,1.9);
 sheet.hang(scene,'West Clinic signs')
}
