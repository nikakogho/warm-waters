// One Honest Frame. Positions follow signed arc length from the camera checkpoint.
// Use the exact occupied kerb slot reserved by armySites. Driving uses -Z forward.
import {Vector3} from 'three';

export function frameSite(g){
 const u=g.world?.uptown;
 if(!u?.survey||g.replayId)return null;
 const gate=u.army?.gates?.find(q=>q.id==='camera');
 const vehicle=u.army?.vehicles?.find(q=>q.id==='army-camera-b');
 if(!gate||!vehicle)return null;
 const at=(m,o)=>new Vector3().copy(gate.at(m,o));
 const face=(m,side)=>{
  const a=gate.at(m-1,0),b=gate.at(m+1,0);
  return Math.atan2(b.x-a.x,b.z-a.z)+side*Math.PI/2;
 };
 return {gate,at,truck:new Vector3().copy(vehicle),yaw:vehicle.yaw+Math.PI,
  desk:at(41.9,-12.5),tail:at(40.6,-9.7),counter:at(41.5,-11.65),wreck:at(38,-10.45),
  deskYaw:face(41.9,-1),intro:at(76.5,12.7),introYaw:face(76.5,1),
  press:at(15,12.7),audit:at(22,12.7),pressYaw:face(15,1),
  stop:at(-74,-8.6),shop:at(-76,-12.7),service:at(-72,-12.7),shopYaw:face(-74,-1)};
}


