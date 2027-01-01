// Rustaveli arc 1875. m runs along the avenue, o toward the street.
// A fixed survey frame keeps saved vehicles and the building coincident.
import {Vector3} from 'three';

const poses={
 entry:[-11,-17],counter:[-10,-22],invoice:[5,-22],red:[-13.58,-26],blue:[6,-26],
 quiet:[-11.6,-29.55],alarm:[4,-17.25],fleet:[0,-27],demo:[-6,-22],family:[7,-30],
 alcove:[-11,-30],watch:[3,-24],check:[-9,-27],road:[0,-5]
};

export function showroomSite(g){
 if(g?.world?.uptown?.showroom)return g.world.uptown.showroom;
 const x=-1386.4501534616586,y=36.84,z=-1528.304856491779,yaw=2.3144154500146237;
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const at=(m,o,h=0)=>new Vector3(x+c*m+s*o,y+h,z-s*m+c*o);
 function local(p){
  const a=p.x-x,b=p.z-z;
  return [c*a-s*b,s*a+c*b]
 }
 // Driver bodies point down local -Z. Leave both shutters a straight run out.
 const site={x,y,z,yaw,at,local,goblin:at(6,-8.8,-.04),goblinYaw:yaw+Math.PI/2};
 for(const [k,[m,o]] of Object.entries(poses))site[k]=at(m,o);
 return site
}
