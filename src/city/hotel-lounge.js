// Warm reading corners. Use the existing city atlas, batch and distance rules.
import {L} from '../world/textures.js';
import {chair,sofa} from './lobby-seats.js';
const bronze=0xc99f67,teal=0x24545b;
export function buildLounge(B,C,s){
 function solid(x,z,w,h,d,yaw=0){
  const p=s.at(x,z,0);
  C.box('wood',p.x,p.y,p.z,w,h,d,s.yaw+yaw);
 }
 function seat(model,x,z,yaw){
  const {v,f}=model,P=[],N=[];
  if(model===sofa)solid(x,z,1.78,.58,.73,yaw);
  else solid(x,z,.91,.74,.84,yaw);
  B.at(x,s.y,z,yaw,()=>{
   for(let i=0;i<v.length;i+=6){
    P.push([v[i]/1000,v[i+1]/1000,v[i+2]/1000]);
    N.push([v[i+3]/127,v[i+4]/127,v[i+5]/127]);
   }
   for(let i=0;i<f.length;i+=4){
    const a=f[i],b=f[i+1],c=f[i+2];
    // Lift the original black upholstery to teal in the shaded lobby.
    const rgb=f[i+3],value=Math.min(78,(rgb>>16)+(rgb>>8&255));
    const tint=model===sofa?(30+(value>>1))*65536+(75+value)*256+83+value:rgb;
    B.tri(P[a],P[b],P[c],L.cloth,tint,{age:0,ln:true,nrm:[N[a],N[b],N[c],N[c]]});
   }
  });
 }
 B.with(1,()=>{
  for(const [x,z] of [[-12.6,1.7],[13.6,5.7]]){
   solid(x,z,.76,.86,.76);
   B.at(x,s.y,z,0,()=>{
    B.cyl(0,0,0,.32,.81,12,L.paint,teal,{r1:.46,cap:false});
    B.cyl(0,.81,0,.465,.05,12,L.metal,bronze);
    B.cyl(0,.86,0,.41,.01,12,L.dirt,0x614337);
    // Split, folded leaves fan from the soil in two ranks.
    for(let i=0;i<13;i++)B.at(0,.87,0,2.4*i+x,()=>{
     const h=1.06+.42*Math.sin(i*6.7),r=1.34-.65*h;
     const root=[0,0,.04],mid=[0,h*.71,r*.47],tip=[0,h,r],t=i%2?0x84a653:0x527950;
     for(const k of [-1,1]){
      const edge=[k*.122,h*.67,r*.49];
      B.tri(root,mid,edge,L.paint,t);
      B.tri(root,edge,mid,L.paint,t);
      B.tri(mid,tip,edge,L.paint,t);
      B.tri(mid,edge,tip,L.paint,t);
     }
    });
   });
  }
  seat(sofa,-10,1.3,0);
  seat(chair,-11.1,4.5,2.65);
  seat(chair,-8.9,4.5,-2.65);
  seat(sofa,11,5,0);
  for(const [x,z] of [[-10,2.86],[11,6.47]]){
   B.at(x,s.y,z,0,()=>{
    B.card([-2.3,.014,1.98],[2.3,.014,1.98],[2.3,.014,-1.98],[-2.3,.014,-1.98],L.carpet,0xffede2);
    B.cyl(0,.425,0,.135,.035,10,L.metal,bronze);
    B.cyl(0,.46,0,.026,.315,6,L.metal,bronze,{cap:false});
    B.cyl(0,.775,0,.21,.22,12,L.cloth,0xffdf9a,{r1:.145,em:.69});
    B.cyl(0,.013,0,.33,.35,12,L.metal,bronze,{r1:.66});
    B.cyl(0,.363,0,.64,.062,16,L.woodTrim,0xefc694);
   });
   solid(x,z,1,.425,1);
  }
 });
}


