// Industrial enamel plates. Mount on the public face, left of the reader
// and above the apron rail. The paint follows the instrument in each lab.
import {L} from '../world/textures.js';
import {labTint} from './base-lab-models.js';

function badge(B,id){
 const tint=labTint(id),cream=0xf1e5bf;
 B.box(0,-1.51,0,3.12,3.02,.11,L.metalWorn,0x292e31);
 const plate=(x,y,w,h,z,color)=>B.quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],
  [x+w/2,y+h/2,z],[x-w/2,y+h/2,z],L.paint,color);
 plate(0,0,2.98,2.88,.069,cream);
 plate(0,0,2.86,2.76,.079,0x213038);
 // The strokes are cut from the same sheet, entirely in the opaque batch.
 let depth=.085;
 function stroke(x,y,X,Y,width=.23){
  const k=width*.5/Math.hypot(X-x,Y-y),a=(Y-y)*k,b=(x-X)*k;
  depth+=.002;
  B.quad([x+a,y+b,depth],[X+a,Y+b,depth],[X-a,Y-b,depth],[x-a,y-b,depth],L.paint,tint)
 }
 function path(points,width){
  for(let i=1;i<points.length;i++)stroke(...points[i-1],...points[i],width)
 }
 switch(id){
  case 'baths': // pulse
   path([[-1.15,0],[-.55,0],[-.21,.95],[.24,-.95],[.54,0],[1.15,0]]);
   break;
  case 'stairs': // optic
   for(const k of [-1,1]){
    path([[-1.14,0],[-.54,.51*k],[.54,.51*k],[1.14,0]],.19);
    stroke(0,k*.35,0,k*1.04,.16)
   }
   stroke(-.14,0,.14,0,.28);
   break;
  case 'liberty': // crane hook
   stroke(-.53,.9,.53,.9,.28);
   path([[0,.9],[0,.1],[.49,-.24],[.49,-.67],[.19,-.95],[-.33,-.95],[-.65,-.63],[-.65,-.28]],.29);
   break;
  case 'rustaveli': // signal tower
   for(const k of [-1,1]){
    stroke(0,.24,k*.45,-.94);
    for(const r of [.54,1.03])path([[k*r*.58,.32+.62*r],[k*r,.32],[k*r*.58,.32-.62*r]],.17)
   }
   stroke(-.17,.31,.17,.31,.34);
   break;
  case 'vera': // hospital
   stroke(0,-.98,0,.98,.6);
   stroke(-.98,0,.98,0,.6);
   break;
  case 'mast': // walking chassis
   stroke(-.77,.53,.77,.53,.72);
   for(const k of [-1,1]){
    path([[k*.48,.19],[k*.87,-.25],[k*.53,-.86]],.25);
    stroke(k*.36,-.86,k*.98,-.86)
   }
 }
}

export function buildBaseIdentity(B,u){
 for(const t of u.bases)B.at(t.x,t.y,t.z,t.yaw,()=>
  B.at(-8.6,2.97,54.327,0,()=>badge(B,t.district)))
}
