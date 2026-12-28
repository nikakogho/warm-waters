import {roomShell} from './shop-room.js';
import {placeShops} from './survey-sites.js';
// One local frame per shop. z is the counter front. dir faces the street.
export const locations=[
 {id:'house',x:-382,z:-222.4,dir:-1,label:'Safehouse',name:'The blue key',ka:'თავშესაფარი',color:'#275b79',variant:3},
 {id:'bread',x:-319,z:-222.4,dir:-1,label:'Bakery',name:'Tamar’s bakery',ka:'თონე',color:'#ad452a',variant:2},
 {id:'med',x:-288,z:-222.4,dir:-1,label:'Pharmacy',name:'Night pharmacy',ka:'აფთიაქი',color:'#237665',variant:5},
 {id:'car',x:-232,z:-222.4,dir:-1,label:'Garage',name:'Giorgi’s garage',ka:'ავტოსერვისი',color:'#925421',variant:4},
 {id:'arms',x:-274,z:-485.6,dir:1,label:'Arms dealer',name:'Vera workshops',ka:'სახელოსნო',color:'#594961',variant:1}
];
export const locationsFor=u=>u?.survey?placeShops(u.roads[0],locations):locations;
export function shopCounters(C,ground,uptown){
 for(const {x,z,dir,yaw} of locationsFor(uptown)){
  const y=ground(x,z);
  if(yaw!==undefined){
   C.box('wood',x-.66*Math.sin(yaw),y-.38,z-.66*Math.cos(yaw),4.04,1.4,1.38,yaw);
   const sin=Math.sin(yaw),cos=Math.cos(yaw);
   roomShell((a,b,c,w,h,d)=>C.box('wood',x+a*cos+c*sin,y+b-h/2,z-a*sin+c*cos,w,h,d,yaw));
   continue
  }
  C.box('wood',x,y-.38,z-.66*dir,4.04,1.4,1.38);
 }
}
