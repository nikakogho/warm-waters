// The real tower's silhouette and wheel centres. The climb, cable and park
// occupation are fictional. Each ladder transfers onto a smaller balcony.
import * as T from 'three';
import {L} from './textures.js';
import {markFlight,installJump} from './mast-jump.js';
import {fair} from './mast-fair.js';
import {coat,bands,towerShape,porcelain,enamel,towerFinish} from './tower-paint.js';
import {builder} from '../cine/landmarks.js';
const V=(...v)=>new T.Vector3(...v);
const red=0xbe4235,white=0xebe8d6,steel=0x829099,blue=0x224355,yellow=0xf3ae29;
const runs=[
 [[3,0,9.75],[3,23,7.9],[0,1]],
 [[8.75,23,-3],[6.9,46,-3],[1,0]],
 [[-7.75,46,-3],[-5.9,70,-3],[-1,0]]
];
export function install(G,B,C,spread=41){
 const beam=(a,b,d,c=white)=>B.beam(a,b,d,d,c===porcelain||c===enamel?towerFinish:L.metal,c);
 const deck=(y,r,side,gap)=>{
  B.box(0,y-.4,0,2*r,.4,2*r,L.metal,steel,{skip:''});C.box('metal',0,y-.4,0,r*2,.4,r*2);
  for(let k=0;k<4;k++){
   const p=(u,h)=>[[u,y+h,r],[r,y+h,u],[u,y+h,-r],[-r,y+h,u]][k];
   for(let u=-r;u<r;u++){
    if((side===k&&Math.abs(u+.5-gap)<1.1)||(k===3&&y===70&&Math.abs(u+.5-3)<1.1))continue;
    beam(p(u,0),p(u,1.05),.055,white);
    for(const h of [.14,.55,1.05])beam(p(u,h),p(u+1,h),h===1.05?.09:.05,h===1.05?yellow:steel);
    C.box('metal',...p(u+.5,0),k%2?.07:1,1.02,k%2?1:.07);
   }
   for(const u of [-r+1,0,r-1]){
    const v=p(u,-.4);beam([v[0]*.32,y-5,v[2]*.32],v,.34,steel)
   }
   beam(p(-r,-.24),p(r,-.24),.43,red)
  }
 };
 // Broad centre tube, collar bands, diagonal struts and two splayed legs.
 const radius=h=>h<=157?3.5-(h+1)*1.4/197:2.05-(h-157)*.0138;
 const skin=(y,h,r,r1,c)=>B.cyl(0,y,0,r,h,24,towerFinish,c,{r1});
 for(let i=1;i<bands.length;i++){
  const a=bands[i-1],b=bands[i];skin(a,b-a,radius(a),radius(b),coat(a))
 }
 C.cyl('metal',0,-1,0,3.5,102,20,2.8);
 for(let h=0;h<274;h+=4)skin(h,.27,radius(h)+.1,radius(h)+.1,coat(h));
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,p=(h,d=0)=>[(radius(h)+.05)*Math.cos(a+d),h,(radius(h)+.05)*Math.sin(a+d)];
  for(let h=0;h<140;h+=4){
   beam(p(h),p(h+4),.17,coat(h));
   beam(p(h),p(h+4,Math.PI/6),.075,coat(h))
  }
 }
 const heights=new Map([-1,1].map(s=>[s,G.heightAt(s*spread,-25)]));
 const leg=(s,h,u=0,v=0)=>{
  const x=s*spread,z=-25,y=heights.get(s);
  return [x*(152-h)/(152-y)+u,h,z*(152-h)/(152-y)+v]
 };
 for(const s of [-1,1]){
  const x=s*spread,z=-25,y=G.heightAt(x,z);
  B.box(x,y-4,z,8,6,8,L.ashlar,steel);C.box('stone',x,y-4,z,8,6,8);
  for(const [h,t] of [[y,20],[20,80],[80,132],[132,152]])beam(leg(s,h),leg(s,t),4.2,coat(h));
  for(let h=0;h<150;h+=5){
   for(const q of [-1,1]){
    beam(leg(s,h,2.2*q,-2),leg(s,h+5,2.2*q,2),.26,coat(h));
    beam(leg(s,h,2.2*q,2),leg(s,h+5,2.2*q,-2),.26,coat(h))
   }
   if(h<35){const [x1,,z1]=leg(s,h);C.box('metal',x1,h,z1,4.3,5,4.3)}
  }
 }
 towerShape(skin,beam,leg);
 for(let h=85;h<131;h+=6)skin(h,.34,radius(h)+.36,radius(h)+.36,0x6f3936);
 for(let h=163;h<254;h+=3){
  const d=radius(h)+.85;
  beam([-d,h,0],[d,h,0],.15,coat(h));
  beam([0,h,-d],[0,h,d],.15,coat(h))
 }
 const [end,,back]=leg(1,53);
 for(const h of [51.15,54.85])beam([-end,h,back-2.2],[end,h,back-2.2],.34,0x6f3936);
 for(let x=-end+1;x<end;x+=2)B.box(x,52.55,back-2.24,1.23,.9,.11,L.metal,blue);
 // Window divisions, skirt ribs, parapet and rooftop antennae.
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16,at=(r,h,da=0)=>[r*Math.sin(a+da),h,r*Math.cos(a+da)];
  beam(at(3,141),at(9.2,146),.21,steel);
  beam(at(9.35,146),at(10.35,157),.47,porcelain);
  beam(at(10,157),at(10,158.8),.11,porcelain);
  beam(at(10,158.8),at(10,158.8,Math.PI/16),.13,porcelain);
  if(i%4===0)beam(at(8,157),at(8,161+i%3),.22,steel)
 }
 deck(23,9,0,3);deck(46,8,1,-3);deck(70,7,3,-3);
 for(const [a,b,n] of runs){
  const p=(u,h,d=.32)=>[a[0]-n[0]*d+n[1]*u,h,a[2]-n[1]*d-n[0]*u];
  for(const q of [-1,1])beam(p(q*.27,a[1]),p(q*.27,b[1]+1),.085,yellow);
  for(let h=a[1]+.3;h<b[1]+.75;h+=.32)beam(p(-.25,h),p(.25,h),.055,white);
  for(let h=a[1]+1;h<b[1];h+=2){
   for(const q of [-1,1])beam(p(q*.29,h),p(q*.29,h,1.18),.12,red);
   beam(p(-.34,h,1.18),p(.34,h,1.18),.12,red)
  }
  // Suspended service channels give the ladder supports and a visible backing.
  B.box(...p(0,a[1],1.13),n[0]?.21:1.1,b[1]-a[1],n[0]?1.1:.21,L.metal,blue);
  G.climbs.push({bottom:V(...a),top:V(...b),normal:V(n[0],0,n[1]),surface:'metal',hold:V(...p(0,a[1],-.1)),
    rungs:{first:V(...p(0,a[1]+.3)),step:.32,end:b[1]+.75}})
 }
}
export function wheel(G,B,C,scene,x=-316.6,z=26.3,angle=1.04){
 const y=G.heightAt(x,z);
 const frame=new T.Group();frame.position.set(x,y+35,z);frame.rotation.y=angle;scene.add(frame);
 const rotor=new T.Group();frame.add(rotor);
 const color=c=>new T.Color(c).toArray(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.54});
 const w=builder();
 for(const d of [-1.38,1.38]){
  for(const r of [27.5,30])w.add(new T.TorusGeometry(r,.29,6,80),color(white),0,0,d);
  for(let n=0;n<32;n++){
   const a=n*Math.PI/16,p=(r,t=0)=>[Math.cos(a+t)*r,Math.sin(a+t)*r,d];
   w.bar(color(steel),[0,0,d*.45],p(30),.1);
   w.bar(color(red),p(27.5),p(30,Math.PI/16),.16);
   w.bar(color(white),p(30),p(27.5,Math.PI/16),.13)
  }
 }
 w.add(new T.CylinderGeometry(3,3,5,18),color(red),0,0,0,Math.PI/2);
 rotor.add(w.build(mat));
 const cabins=[];
 const variants=[red,0x14618e,yellow,0x128579].map(tint=>{
  const c=builder();c.box(color(tint),0,-2,0,2.45,.85,2.35);c.box(color(blue),0,-1.15,0,2.31,1.04,2.24);
  c.box(color(tint),0,-.11,0,2.52,.25,2.5);for(const s of [-1,1])for(const t of [-1,1])c.box(color(white),s*1.16,-1.15,t*1.13,.1,1.1,.1);
  return c.build(mat)
 });
 for(let i=0;i<32;i++){const m=variants[i%4].clone(),t=i*Math.PI/16;m.position.set(30*Math.cos(t),30*Math.sin(t),0);rotor.add(m);cabins.push(m)}
 const p=(u,v,h)=>[x+u*Math.cos(angle)+v*Math.sin(angle),h,z-u*Math.sin(angle)+v*Math.cos(angle)];
 for(const s of [-1,1])for(const d of [-1,1]){
  const [X,,Z]=p(s*12,d*5.5,0),h=G.ground(X,Z);
  C.box('stone',X,h-1,Z,4,2,4,angle);B.box(X,h-1,Z,4,2,4,L.ashlar,steel,{ry:angle});
  B.beam([X,h,Z],p(0,d*2.7,y+35),1.34,1.34,L.metal,white);
  B.beam([X,h,Z],p(0,d*3,y+19),.55,.55,L.metal,red)
 }
 return dt=>{rotor.rotation.z+=dt*.028;for(const c of cabins)c.rotation.z=-rotor.rotation.z}
}
export function parts(){
 let spin;
 return {
  prepare(G){G.noTree=[[0,0,26],[-316,26,38],[-227,18,13],[65,89,6],...Array.from({length:11},(_,i)=>[-120-i*10,11+i*.68,14])]},
  build:[(G,B,C,mats,scene)=>{install(G,B,C);markFlight(G,B);fair(G,B,C,mats,scene);spin=wheel(G,B,C,scene)}],
  wrap(world,{ctx}){installJump(ctx);const tick=world.update;world.update=(dt,raw)=>{tick(dt,raw);spin(dt)};return world}
 }
}
