// Opaque coachwork only. Keep the windows open to sight and leave hit
// resolution to the actual vehicles. Coordinates are from the road, +Z forward.
import {Vector3,Quaternion,Box3,Ray} from 'three';
import {CAR} from '../vehicles/tune.js';

const slab=(x,y0,y1,z0,z1)=>new Box3(new Vector3(-x,y0,z0),new Vector3(x,y1,z1));
const saloon=[slab(.81,.35,.88,-1.88,1.83)];
const minibus=[slab(.94,.38,1.23,-2.40,2.28)];
const cargo=[...minibus,slab(.91,1.22,2.46,-2.37,-.18)];
const armour=[slab(1.25,.68,1.69,-2.85,2.76)];
const supply=[slab(1.12,.77,1.53,-3.22,3.14),slab(1.13,1.53,2.81,-3.18,-.15),slab(1.04,1.53,2.02,.12,1.52)];
const profiles={bus:minibus,truck:cargo,apc:armour,shuttle:supply,sedan:saloon,compact:saloon,taxi:saloon};
const ray=new Ray(),end=new Vector3(),hit=new Vector3(),inv=new Quaternion();
function crosses(a,b,p,q,shape,driven){
 // Cheap broad phase first, including on long uphill sightlines.
 if(!p||!q||!shape||Math.abs(p.x-b.x)>64||Math.abs(p.z-b.z)>64)return false;
 const x=b.x-a.x,z=b.z-a.z,t=Math.min(1,Math.max(0,((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1)));
 if((p.x-a.x-x*t)**2+(p.z-a.z-z*t)**2>25)return false;
 inv.copy(q).invert();
 const eye=ray.origin.subVectors(a,p).applyQuaternion(inv);
 end.subVectors(b,p).applyQuaternion(inv);
 if(driven){
  // Drivable bodies pivot at ride height and face -Z.
  eye.y+=CAR.ride;end.y+=CAR.ride;eye.z*=-1;end.z*=-1
 }
 // The observer's own cab mustn't mask his sight through the windshield.
 const hull=shape[0];
 if(Math.abs(eye.x)<hull.max.x+.2&&eye.z>hull.min.z-.4&&eye.z<hull.max.z+.4&&eye.y<3.6)return false;
 if(Math.abs(end.x)<hull.max.x&&end.z>hull.min.z&&end.z<hull.max.z&&end.y<3)return false;
 const d2=ray.direction.subVectors(end,eye).lengthSq();
 ray.direction.normalize();
 for(const box of shape)if(ray.intersectBox(box,hit)&&hit.distanceToSquared(eye)<d2)return true;
 return false
}
function trafficBlocks(list,a,b){
 if(list)for(const k of list){
  if(k.away||k.captured||k.active===false||!k.mesh?.visible)continue;
  const shape=k.i===0||k.army==='apc'?armour:k.i===1||k.army==='truck'?supply:saloon;
  if(crosses(a,b,k.mesh.position,k.mesh.quaternion,shape,false))return true
 }
 return false
}
export function vehicleScreens(g,a,b){
 if(!g.world?.uptown?.survey||!g.story?.roaming||g.replayId||g.player?.mode!=='walk'||g.city?.chapters?.running||g.metro?.active)return false;
 if(trafficBlocks(g.city?.life?.traffic,a,b)||trafficBlocks(g.city?.keyTraffic,a,b))return true;
 const v=g.vehicles;
 if(v?.cars)for(const k of v.cars){
  if(k===v.mine||!k.view?.root?.visible)continue;
  if(crosses(a,b,k.body.pos,k.body.q,profiles[k.m.paint],true))return true
 }
 return false
}
