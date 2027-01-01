// Under Freedom Square. +X towards Liberty, +Z towards the weigh house.
import {Vector3} from 'three';
import {L} from '../world/textures.js';
import {plateSheet} from './subsurface-kit.js';
import {buildLineRooms} from './subsurface-line-rooms.js';
const X=-848,Y=9,Z=-525,H=5.6;
const cream=0xd9d1bc,teal=0x286760,coal=0x252a2b,ochre=0xe8ac41,iron=0x626061;
const cross=[-36,0,36],bays=[-60,-28,18,56];
const at=(x,z,h=1)=>new Vector3(X+x,Y+h,Z+z);
export function buildLine(B,C){
 const l={id:'line',x:X,y:Y,z:Z,at,cross,bays,halfX:72,halfZ:7,bind:signs};
 B.at(X,Y,Z,0,()=>{
  const box=(...a)=>B.box(...a);
  function solid(x,y,z,w,h,d,c,mat='stone'){
   C.box(mat,X+x,Y+y,Z+z,w,h,d);
   box(x,y,z,w,h,d,L.concrete,c,{skip:y>1?'':'b'})
  }
  solid(0,-.2,0,180,.2,6,0x443f38);
  solid(0,H,0,181,.2,14.6,0x8c897c,'ceiling');
  for(const side of [-1,1]){
   for(const [a,b] of [[-72,-39],[-33,-3],[3,33],[39,72]]){
    solid((a+b)/2,0,side*5,b-a,1,4,0x838378);
    box((a+b)/2,1.006,side*3.23,b-a,.011,.19,L.paint,ochre,{em:.18});
    box((a+b)/2,.68,side*2.98,b-a,.22,.05,L.metalWorn,iron)
   }
   for(const x of cross){
    solid(x,0,side*6,6,1,2,0x838378);
    const pt=(a,t)=>[x+a,t,side*(2+3*t)];
    const p=[pt(-3,0),pt(-3,1),pt(3,1),pt(3,0)];
    if(side<0)p.reverse();
    C.quad('stone',...p.map(([a,h,b])=>[X+a,Y+h,Z+b]));
    B.quad(...p,L.concrete,0xaaa596);
    for(const j of [-1,1])B.beam(pt(j*2.85,.01),pt(j*2.85,1),.16,.035,L.paint,ochre);
    for(let k=1;k<7;k++)box(x,k/7,side*(2+3*k/7),4.95,.028,.05,L.metal,iron)
   }
   box(0,.012,side*.76,180,.046,.085,L.metal,0xaca9a0)
  }
  for(let x=-89.6;x<90;x+=.85)box(x,.001,0,.19,.016,2.2,L.planks,0x585043);
  for(const x of cross)for(const z of [-1.4,0,1.4])box(x,.02,z,6,.027,1.25,L.metalWorn,0x87745a);
  function wall(a,b,side,base=1,top=H){
   const x=(a+b)/2,z=side*7.12;
   solid(x,base,z,b-a,top-base,.24,cream);
   if(base===1){
    box(x,1,side*6.993,b-a,.37,.023,L.paint,coal);
    box(x,1.46,side*6.993,b-a,.16,.023,L.paint,teal)
   }
  }
  for(const [a,b] of [[-72,-50],[-46,-39],[-32,-18],[-14,14],[18,30],[34,62],[66,72]])wall(a,b,1);
  wall(-39,-32,1,1,2);wall(-39,-32,1,3.5);
  for(const x of [-48,-16,16,32])wall(x-2,x+2,1,4);
  wall(62,66,1,3.95);
  for(const [a,b] of [[-72,-63],[-57,-31],[-25,-18],[-14,15],[21,53],[59,72]])wall(a,b,-1);
  wall(-18,-14,-1,3.95);
  for(const x of bays){
   solid(x,.8,-8.5,6,.2,3,0x777971);
   solid(x,H,-8.6,6.48,.2,3.2,cream,'ceiling');
   solid(x,1,-10.12,6.48,H-1,.24,teal);
   for(const a of [-1,1])solid(x+a*3.12,1,-8.62,.24,H-1,2.76,cream);
   solid(x-.98,1,-7.14,3.9,2.1,.28,teal);
   box(x-.98,3.1,-7.14,3.9,.08,.28,L.metalWorn,ochre)
  }
  for(const d of [-1,1]){
   // The train passes through the marked player limit at either throat.
   C.box('metal',X+d*72.25,Y,Z,.2,H,6);
   solid(d*90.12,0,0,.24,H,6,0x090b0d);
   solid(d*72.12,0,-5,.24,H,4,coal);
   solid(d*72.12,0,5,.24,H,4,coal);
   for(const j of [-1,1]){
    solid(d*81,0,j*2.5,18,H,1,0x21221f);
    box(d*71.94,1,-5+j*1.18,.13,2.5,.16,L.paint,ochre);
    for(let h=1.18;h<3.5;h+=.4)box(d*71.932,h,-5+j*1.18,.15,.15,.165,L.paint,coal);
    box(d*71.8,1,j*3.08,.13,1.88,.15,L.metalWorn,ochre);
    box(d*71.8,2.88,j*3.08,.17,.2,.19,L.paint,0xf79a4c,{em:.95})
   }
   for(let j=-5;j<=5;j++)box(d*71.85,.06,j*.5,.27,.018,.26,L.paint,ochre,{em:.25});
   box(d*71.94,3.5,-5,.13,.16,2.52,L.paint,ochre);
   box(d*71.97,1,-5,.02,2.5,2.2,L.paint,0x111719)
  }
  fixtures(B);
  l.rooms=buildLineRooms(B,C,l)
 });
 l.inside=(x,z)=>Math.abs(x-X)<=72.25&&(Math.abs(z-Z)<=7.05||
  z>=Z-10&&z<Z-7&&bays.some(a=>Math.abs(x-X-a)<=3))||l.rooms.inside(x,z);
 return l
}

function fixtures(B){
 // Twin utility light runs below transverse steel ribs. Keep 5 m clear
 // above the rail head, including the top of the train.
 for(let x=-69;x<=69;x+=6){
  B.box(x,5.24,0,.14,.36,14,L.metalWorn,iron,{skip:''});
  B.box(x,5.2,0,.27,.06,14,L.metalWorn,coal,{skip:''});
  for(const d of [-1,1]){
   B.beam([x,4.22,d*6.96],[x,5.32,d*5.67],.15,.18,L.metalWorn,iron);
   B.box(x,5.01,d*4.5,3.4,.17,.54,L.metalWorn,coal,{skip:''});
   B.box(x,4.96,d*4.5,3.12,.06,.38,L.paint,0xfff0c2,{skip:'',em:.92})
  }
 }
 for(const d of [-1,1]){
  for(let j=0;j<3;j++)B.box(0,4.46+j*.17,d*6.83,144,.09,.09,L.metalWorn,j===1?ochre:iron);
  for(let x=74;x<90;x+=4)B.box(x*d,1.68,1.98,.11,.23,.07,L.paint,ochre,{em:.64})
 }
}

function signs(scene){
 const sheet=plateSheet([
  ['თავისუფლების მოედანი','LIBERTY SQUARE'],['რუსთაველი','RUSTAVELI'],
  ['მოქმედი ხაზი','LIVE TRACK'],['გასასვლელი','SERVICE GALLERY'],
  ['თავშესაფარი','REFUGE'],['გადასვლა აკრძალულია','NO ENTRY']
 ],i=>i===2||i===5?['#80352a','#ffedb1']:['#086470','#fff6cb']);
 if(!sheet)return;
 const {face}=sheet;
 for(const d of [-1,1]){
  face(d<0?1:0,X+d*71.96,Y+3.99,Z-5,-d*Math.PI/2,3.6);
  face(5,X+d*71.96,Y+2.62,Z+5,-d*Math.PI/2,3.45)
 }
 for(const x of bays)face(4,X+x-.98,Y+2.5,Z-6.98,0,3.2);
 face(3,X-16,Y+4.22,Z-6.97,0,3.88);
 face(3,X+64,Y+4.22,Z+6.97,Math.PI,3.88);
 face(2,-790.98,16.57,-573,Math.PI/2,3.3);
 face(2,-741,15.9,-496.02,Math.PI,3.3);
 // Repeat the destination at each bend. These are the walls opposite
 // the arriving walker, beyond the junction stripe.
 face(2,-785.96,12.48,-498,Math.PI/2,3.3);
 face(2,-789,15.58,-551.04,Math.PI,3.3);
 face(2,-865.96,12.58,-553,Math.PI/2,3.3);
 sheet.hang(scene,'Live line enamel signs')
}
