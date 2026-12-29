// Dimensions in body-local metres. Wheel and eye offsets follow the same
// rigid transform as the rendered cabin and the exterior collision volumes.
import {CAR} from './tune.js';

function chassis(label,{tall=false,roof=1.72,accel,power,vmax,brake,springs,armor=1}){
 const eye=tall?[-.38,1.13,-.93]:[-.38,.69,.09];
 const extents=tall?[1,2.6]:[.9,2.15], [x,z]=extents;
 const axle=tall?1.56:1.27;
 const hull=[];
 for(let i=0;i<(tall?6:5);i++){
  const at=(z-.36)*(i*2/(tall?5:4)-1);
  for(const side of [-1,1]){
   hull.push([side*(x-.37),.055,at,.37]);
   if(tall||Math.abs(at)<1.23)hull.push([side*(x-.27),roof-CAR.ride-.27,at,.27])
  }
 }
 return {label,tall,roof,eye,extents,hull,axle,armor,springs,
  wheelAt:[eye[0],eye[1]-.34,eye[2]-.52],
  drive:{...CAR.drive,accel,power,vmax,brake},
  cabin:[-x,-.6,-z,x,roof,z],
  box:[[-x,-.27,-z,x,.4,z],[-x+.08,.4,tall?-2.27:-.8,x-.08,roof-CAR.ride,tall?2.44:1.34]]}
}
import {kit as bike} from './bike.js';
import {HATCH} from './hatch.js';
import {military} from './military.js';
// a shorter boot, seats and openings where hatch.js has them
function hatchback(k){const z=HATCH.half;return Object.assign(k,{hatch:true,axle:HATCH.axle,extents:[k.extents[0]+.03,z],cabin:[-.93,-.6,-z,.93,k.roof,z],box:[[-.93,-.27,-z,.93,.4,z],[-.80,.4,-.72,.80,k.roof-CAR.ride-.08,1.55]]})}
export const variants={
 sedan:chassis('Saloon',{accel:7.6,power:87,vmax:31,springs:[.8,.72],brake:12,armor:.82}),
 compact:hatchback(chassis('Hatchback',{roof:HATCH.roof,accel:7.3,power:74,vmax:29,springs:[.78,.66],brake:12.2,armor:.78})),
 taxi:chassis('Taxi',{accel:7.1,power:75,vmax:28,springs:[.72,.6],brake:12,armor:.82}),
 bus:chassis('Marshrutka',{tall:true,roof:2.47,accel:5.3,power:52,vmax:21,springs:[.8,.62],brake:9.8,armor:1.12}),
 truck:chassis('Troop carrier',{tall:true,roof:2.6,accel:4.95,power:46,vmax:19,springs:[1.3,.85],brake:9,armor:1.65}),
 bike,
 ...military
};
