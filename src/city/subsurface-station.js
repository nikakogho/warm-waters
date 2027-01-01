// A parallel bay south of the steps on Rustaveli Avenue. Local +Z faces Relay 6.
import {Vector3} from 'three';
import {L} from '../world/textures.js';
import {plateSheet} from './subsurface-kit.js';
import {stationArt} from './station-art.js';
import {addSodaMachine} from '../metro/soda-machine.js';
import {addBreaker} from '../metro/breaker.js';

const X=-904,Y=15.5,Z=-760,H=4.8,cream=0xeee4d5;
const at=(x,z,h=0)=>new Vector3(X+x,Y+h,Z+z);

export function buildStation(B,C){
 const walls=[];
 const s={id:'station',x:X,y:Y,z:Z,yaw:0,halfX:13,halfZ:20,at,walls,desk:at(-9.25,-12,1),
  inside:(x,z)=>Math.abs(x-X)<=13&&Math.abs(z-Z)<=20,
  bind(scene){
   if(typeof document==='undefined')return;
   signs(scene);
   addSodaMachine(scene,X+12.6,Y,Z,-Math.PI/2);
   addBreaker(scene,s)
  }};
 B.at(X,Y,Z,0,()=>{
  const box=(x,z,w,d,h=H,layer=L.plaster,color=cream,lo=0,surface='stone')=>{
   B.box(x,lo,z,w,h-lo,d,layer,color,{skip:lo>0?'':'b'});
   C.box(surface,X+x,Y+lo,Z+z,w,h-lo,d)
  };
  function wall(x,z,w,d,...opts){
   walls.push([x-w/2,z-d/2,w,d]);
   box(x,z,w,d,...opts)
  }
  box(0,0,26,40,0,L.concrete,0x292b2d,-.15);
  box(0,0,26.54,40.54,H+.18,L.plaster,cream,H,'ceiling');
  box(-13.13,0,.26,40);
  box(13.13,0,.26,24);
  // West offices share a path behind the desk. Leave space beside the bunks.
  for(const d of [-1,1]){
   box(0,d*20.13,26.52,.26);
   box(13.13,d*18,.26,4);
   box(13.13,d*14,.26,4,H,L.plaster,cream,2.95);
   wall(-7,d*18,.24,4);
   wall(-7,d*7.25,.24,11.5);
   box(-7,d*14.5,.24,3,H,L.plaster,cream,2.3);
   wall(-8.75,d*6,3.5,.24);
   wall(8.5,d*6.5,.24,7,2.35,L.paint,0x20686a);
   for(const z of [-15,-9,-3,3,9,15])wall(d*4,z,.96,.96)
  }
  box(-7,0,.24,3,H,L.plaster,cream,2.3);
  wall(-9.25,-11.95,2.5,1.1,.9,L.woodTrim,0x67422c,0,'wood');
  for(const z of [-4,-1.4])C.box('metal',X-12.64,Y,Z+z,.62,1.78,2);
  C.box('wood',X-12.7,Y,Z+3,.56,.96,1.5);
  C.box('metal',X+12.6,Y,Z,.67,1.85,.92);
  C.box('metal',X-9,Y+1.03,Z+19.87,.6,.74,.24);
  C.box('metal',X-10.4,Y+1.15,Z+19.865,.8,.62,.25);
  stationArt(B,s)
 });
 return s
}

function signs(scene){
 const sheet=plateSheet([
  ['თავშესაფარი','SHELTER'],['სადგურის უფროსი','STATION MASTER'],
  ['თავისუფლების მოედანი','LIBERTY SQUARE'],['კავშირი','COMMUNICATIONS'],
  ['რუსთაველის გამზირი','RUSTAVELI AVE'],['რელე №6','RELAY No. 6'],
  ['←  თავშესაფარი','←  SHELTER'],['თავშესაფარი  →','SHELTER  →']
 ],()=>['#11454b','#ffebc3']);
 const east=Math.PI/2;
 // Face the person coming down the avenue stairs, then guide each turn.
 // Above the existing gallery plates on these three walls.
 sheet.face(6,-909,18.85,-784.03,Math.PI,3.35);
 sheet.face(7,-883.03,18.35,-786,-east,3.35);
 sheet.face(7,-886.97,17.35,-735,east,3.35);
 for(const d of [-1,1]){
  sheet.face(0,-883.03,Y-d*.3+1.92,Z+14*d,-east,3.45);
  sheet.face(d<0?4:5,X+12.95,Y+3.4,Z+14*d,-east,3.8)
 }
 for(const [row,z] of [[1,-14.5],[0,0],[3,14.5]])sheet.face(row,X-6.855,Y+2.62,Z+z,east,3);
 for(const z of [-7.25,7.25])sheet.face(2,X-6.855,Y+2.62,Z+z,east,5.4);
 sheet.hang(scene,'Liberty Square shelter plates')
}
