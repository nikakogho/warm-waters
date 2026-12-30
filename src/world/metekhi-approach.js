// The survey stops drawing the old terrain north of z=-180. Continue the
// secondary road through the two mapped bends to the existing bridge deck.
// Part of the distant scenery only. No collision, light sources or street graph.
import {L} from './textures.js';

export function approaches(G,f,y){
 const station=(x,z,h,w)=>({x,z,h,w});
 const end=u=>({x:f.at(u)[0],z:f.at(u)[1],h:y,w:9,dx:f.nx,dz:f.nz});
 const seam=G.heightAt(-88.4,-180);
 const west=[
  {...station(-88.4,-180,seam+.08,8.7),dx:1,dz:0},
  station(-108.5,-197.9,y-.53,6.5),
  station(-114.3,-205,y-.22,6.5),
  station(-115.2,-208.4,y-.12,6.5),
  station(-114.8,-213,y-.06,6.5),
  station(-113,-216.5,y,6.5),
  station(-108,-220.6,y,7),
  end(-14)
 ];
 const east=[end(f.len+14),station(-2.8,-280.1,y+.27,8),station(9.2,-286.6,y+.75,7),station(23.5,-296.1,y+1.45,6.5)];
 return [west,east].map(path=>path.map((a,i)=>{
  const p=path[Math.max(0,i-1)],q=path[Math.min(i+1,path.length-1)];
  const d=Math.hypot(q.x-p.x,q.z-p.z);
  const nx=a.dx??(p.z-q.z)/d,nz=a.dz??(q.x-p.x)/d;
  return (side=0,lift=0)=>{
   const x=a.x+side*nx*a.w,z=a.z+side*nz*a.w;
   return [x,(z===-180?G.heightAt(x,z)+.08:a.h)+lift,z]
  }
 }))
}

export function dressBridge(G,B,f,y){
 const pale=0xead8bd,iron=0x47473f;
 for(const path of approaches(G,f,y)){
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i];
   B.quad(a(1),b(1),b(-1),a(-1),L.asphalt,0xddd7cc);
   for(const sign of [-1,1]){
    const [p,q]=sign===1?[a,b]:[b,a];
    B.quad(p(sign,-12),q(sign,-12),q(sign),p(sign),L.rubble,0xb79e89,{ao:[.45,.45,1,1]});
    B.beam(p(sign,.24),q(sign,.24),.54,.55,L.ashlar,pale)
   }
  }
 }
 // Seat both ends of the span in stone, keeping the centre open to water.
 // The two mapped banks cross near deck stations 0 and 46.
 for(const [u,v] of [[-14,-4],[f.len+4,f.len+14]]){
  const [x,z]=f.at((u+v)/2);
  B.at(x,y,z,f.ry,()=>{
   B.box(0,-13,0,v-u,12.2,17.9,L.rubble,0xc8b39c);
   B.box(0,-.83,0,v-u+.2,.81,18.4,L.ashlar,pale)
  })
 }
 for(const s of [-1,1]){
  // Pale coping with a dark metal rail. Posts on the existing parapet
  // carry pairs of warm glass lanterns, without dynamic light sources.
  const at=(u,h,d=0)=>f.F(u,y+h,(8.86+d)*s);
  const length=f.len+28;
  B.beam(at(-14,.92),at(f.len+14,.92),.48,.15,L.ashlar,pale);
  B.beam(at(-14,1.24),at(f.len+14,1.24),.105,.105,L.metal,iron);
  for(let i=0;i<=12;i++){
   const u=length*i/12-14;
   B.beam(at(u,.96),at(u,1.25),.096,.096,L.metal,iron);
   if(i%4)continue;
   const [x,base,z]=at(u,.95);
   B.cyl(x,base,z,.26,.86,5,L.metal,iron,{r1:.14,cap:false});
   B.cyl(x,base+.84,z,.105,3.31,5,L.metal,iron,{r1:.067,cap:false});
   B.beam(at(u,5.05,-.63),at(u,5.05,.63),.095,.1,L.metal,iron);
   for(const offset of [-.54,.54]){
    const [X,H,Z]=at(u,5.08,offset);
    B.cyl(X,H,Z,.14,.47,5,L.paint,0xffdfa6,{r1:.25,em:.14,cap:false});
    B.cyl(X,H+.47,Z,.32,.23,5,L.metal,iron,{r1:.001,cap:false})
   }
  }
 }
}
