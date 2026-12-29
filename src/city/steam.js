import {Vector3} from 'three';
import {vapour} from '../cine/vapour.js';
import {pressureBleed} from './pressure-bleed.js';
import {steamHardware} from './steam-hardware.js';

export function installSteam(g){
 if(!g.world?.uptown?.survey||!g.scene)return {};
 const at=(x,z)=>new Vector3(x,g.world.groundAt(x,z),z);
 const base=at(-23.5,46.5),vent=at(-17.5,43.5);
 const fittings=steamHardware(g,base,vent,Math.PI);
 let cloud;
 const api=pressureBleed(g,base,vent,(pressure,density,time)=>{
  fittings.update(pressure);
  if(!density){if(cloud)cloud.mesh.visible=false;return}
  if(!cloud){
   // A low, broad bank and the thinner rising jet share one draw and
   // the same soft texture as the plumes above the brick domes.
   cloud=vapour([
    {p:vent,n:32,rise:2.3,size:2.75,life:2.9,drift:[.45,-.25],spread:3.8,alpha:.91},
    {p:vent,n:14,rise:4.8,size:1.35,life:1.9,drift:[.6,-.25],spread:.36,alpha:.78}
   ],{near:.03,lit:.42});
   g.scene.add(cloud.mesh)
  }
  cloud.mesh.visible=true;cloud.u.amount.value=density;cloud.u.time.value=time
 });
 return {...api,base,vent}
}
