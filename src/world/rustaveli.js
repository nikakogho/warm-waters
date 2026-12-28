// Last Dispatch. The tent positions and all checkpoint infrastructure are invented.
import {installPatrol} from '../vehicles/patrol.js';
import {L} from './textures.js';
import {archBay} from './arch.js';
export function parts(route){
 function prepare(G){
  G.houseOpts={};
  for(const b of G.blds){
   if(b.name==='Melik-Azaryants House')G.houseOpts[b.id]={floors:5,fh:3.4,flat:true};
   else if(b.A>500)G.houseOpts[b.id]={floors:Math.min(5,b.floors||3),flat:true}
  }
 }
 function build(G,B,C,mats,scene){
  // Pavement and a limestone vestibule behind the real subway entrance. Local +Z faces the street.
  const X=-157.5,Z=-114.2,Y=G.ground(X,Z);
  G.noTree=[[-152,-114,14],[-139,-106,5],[105,-80,11],[60,-10,10]];
  B.at(X,Y,Z,Math.PI/2,()=>{
   const stone=0xe4caa1,trim=0xf8e5bf,brass=0xc28c4a;
   B.box(0,-1,-3,19,8.55,8,L.ashlar,stone);
   B.box(0,-.12,6.5,22,.14,10,L.pavers,0xcac9c3);
   for(let i=-2;i<=2;i++){
    const x=i*3.8;
    archBay(B,(a,b,c)=>[a,b,c+2.25],x-1.9,x+1.9,-.18,6.25,
      {w:3,spring:4.15,k:1,lay:L.ashlar,col:stone,d:1.2,back:L.window,backCol:0x374048,trim:L.ashlar,trimCol:trim});
    for(const j of [-1.52,1.52]){
     B.box(x+j,-.05,2.29,.27,4.1,.22,L.ashlar,trim);
     B.box(x+j,3.99,2.29,.43,.23,.4,L.ashlar,trim)
    }
    B.box(x,0,1.15,.11,5.48,.12,L.metal,brass);
    for(const j of [-.73,.73]){
     B.box(x+j,0,1.16,1.36,.48,.12,L.metal,0x204947);
     B.box(x+j,2.72,1.16,1.36,.11,.12,L.metal,brass);
     B.box(x+j*.2,1,1.24,.055,.4,.055,L.metal,brass)
    }
   }
   for(const i of [-1,1])B.box(i*9.1,-.25,1.61,.8,6.5,1.25,L.ashlar,stone);
   B.box(0,6.25,1.62,19.5,.35,2.1,L.ashlar,trim,{skip:''});
   B.box(0,6.6,1.53,19,.8,1.4,L.metal,0x155055,{skip:''});
   B.box(0,7.4,-2.3,19.8,.34,10.6,L.ashlar,trim,{skip:''});
   for(let i=-4;i<=4;i++){
    B.box(i*2,6.83,2.24,.34,.34,.05,L.metal,brass,{ry:.785});
    B.box(i*2,7.74,-2.35,.12,.08,10.5,L.tin,0x346a62)
   }
  });
  C.box('stone',X-2.36,Y-1,Z,19,8.74,9.25,Math.PI/2);
  // Two faded pedestrian crossings. Small strips follow the road grade.
  for(const [x,z,r] of [[-76,-44,.63],[51,32,.23]]){
   for(let i=-7;i<=7;i++){
    const a=x-i*1.05*Math.sin(r),b=z+i*1.05*Math.cos(r);
    for(let j=-2;j<=2;j++){
     const u=a+j*.73*Math.cos(r),v=b+j*.73*Math.sin(r);
     B.box(u,G.heightAt(u,v)+.025,v,.74,.02,.47,L.paint,0xdfdbbb,{ry:-r})
    }
   }
  }
  // Road paint follows the stamped terrain, including each end of the convoy route.
  const road=(x,z)=>[x,G.heightAt(x,z)+.037,z];
  let distance=0;
  for(let i=1;i<route.length;i++){
   const [x,z]=route[i-1],a=route[i][0]-x,b=route[i][1]-z,d=Math.hypot(a,b);
   const p=(u,w)=>road(x+(u*a-w*b)/d,z+(u*b+w*a)/d);
   for(let j=0;j<d;j+=.75){
    for(const w of [-7.9,0,7.9]){
     if(!w&&(j+distance)%6<3)continue;
     B.beam(p(j,w),p(Math.min(d,j+.75),w),.135,.02,L.paint,w?0xe7e1cb:0xf8cb5f)
    }
   }
   distance+=d
  }
  // A bus shelter with an open front, protected back and a line of empty seats.
  function shelter(x,z,yaw){
   const y=G.ground(x,z),c=Math.cos(yaw),s=Math.sin(yaw);
   const box=(u,v,d,w,h,l,k,t,solid=false)=>{
    const X=x+u*c+d*s,Z=z-u*s+d*c;
    B.box(X,y+v,Z,w,h,l,k,t,{ry:yaw,skip:''});if(solid)C.box('metal',X,y+v,Z,w,h,l,yaw)
   };
   for(const i of [-1,1])for(const j of [-1,1])box(3*i,-.5,j,.09,3.35,.09,L.metal,0x214846,true);
   box(0,2.74,0,6.55,.16,2.6,L.metal,0x195452,true);
   box(0,2.87,0,6.65,.055,2.7,L.tin,0xcce1df);
   box(0,0,-1,6,2.5,.09,L.metalWorn,0x164644,true);
   for(let i=-2;i<3;i++){
    box(i,.45,-.38,.84,.09,.5,L.planks,0xe0954c);
    box(i,.5,-.64,.84,.46,.055,L.planks,0xc6763b);
    box(i,-.2,-.38,.08,.65,.18,L.metal,0x253433);
    box(i,1.3,-.94,.9,.95,.06,L.paint,i%2?0xdecfa8:0xd88362)
   }
   C.box('metal',x-.41*s,y-.1,z-.41*c,4.9,.66,.55,yaw)
  }
  shelter(-54,-14,2.53);shelter(77,20,-.12);shelter(-8,-115,2.36);
  // A string of closed book stalls along the square.
  for(let i=0;i<5;i++){
   const x=42+i*7,z=-105+i*8,y=G.ground(x,z),ry=-.84;
   B.box(x,y-1,z,4.8,3.7,2.7,L.corrugated,0xb6b7ae,{ry});
   C.box('metal',x,y-1,z,4.8,3.7,2.7,ry);
   B.box(x,y+2.7,z,5.1,.14,3.4,L.metal,i%2?0x125545:0x77332a,{ry,skip:''});
   B.box(x,y+2.53,z,4.99,.17,3.2,L.paint,0xe2a458,{ry});
  }
 }
 function wrap(world,{ctx}){
  return installPatrol(ctx,world,{route,park:[73,50,1.38],crew:[['driver-1','gunner-1'],['driver-2','gunner-2']]})
 }
 return {prepare,build:[build],wrap}
}
