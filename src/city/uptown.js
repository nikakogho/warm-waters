// A compressed, authored northern extension. Coordinates in metres relative to Royal Bath.
// Preserve each vertex of the existing northern terrain edge, including non-road cuts.
import * as THREE from 'three';
import {L} from '../world/textures.js';
import {Batch} from '../world/batch.js';
import {plants} from '../world/nature.js';
import {clamp,hash,lerp,rng} from '../world/geo.js';
import {buildBoulevard} from './boulevard.js';
import {buildHill} from './hill.js';

const locations={liberty:[-300,-286],rustaveli:[-300,-400],vera:[-300,-523],mast:[-456,-265],cups:[-352,-220]};
const roads=[
 [[-405,-180],[-405,-232],[-150,-232],[-150,-180]],
 [[-300,-232],[-300,-264],[-288,-277],[-288,-295],[-300,-308],[-300,-538]],
 [[-300,-308],[-312,-295],[-312,-277],[-300,-264]],
 [[-405,-232],[-405,-367],[-150,-367],[-150,-232]],
 [[-405,-286],[-312,-286]], [[-288,-286],[-150,-286]],
 [[-456,-283],[-456,-463],[-150,-463],[-150,-367]],
 [[-405,-367],[-405,-463]], [[-210,-232],[-210,-538],[-300,-538]]
];
function landscape(G,B,C){
 const X0=-525,X1=130,Z0=-580,Z1=-180;
 const seam=Array.from({length:X1-X0+1},(_,i)=>G.heightAt(X0+i,Z1));
 const edge=x=>{const a=clamp(x-X0,0,seam.length-1),i=Math.floor(a);return lerp(seam[i],seam[Math.min(i+1,seam.length-1)],a-i)};
 // A short ramp carries the lanes inland. West of the avenue a second, longer grade
 // turns back south onto the TV mast plateau. No collision-only steps at the joins.
 function yAt(x,z){
  const hill=clamp((-x-365)/58)*(11+19*clamp((z+463)/119));
  return lerp(edge(x),10+hill,clamp((-180-z)/(x<=-423?30:40)));
 }
 const lines=(first,last,step,extra)=>[...new Set([...Array.from({length:Math.ceil((last-first)/step)},(_,i)=>first+i*step),last,...extra])].sort((a,b)=>a-b);
 const xs=lines(X0,X1,10,[-462,-450,-423,-411,-399,-365,-321,-314,-308,-292,-286,-279,-216,-204,-156,-144]);
 const zs=lines(Z0,-220,10,[-544,-532,-469,-463,-457,-373,-361,-344,-307,-292,-283,-280,-265,-238,-226]);
 const table=new Map();
 function tile(x0,x1,z0,z1){
  const x=(x0+x1)/2,z=(z0+z1)/2,d=Math.abs(x+300);
  const road=(d<8&&z>=-544&&z<=-226)||(d<21&&Math.abs(z+286)<21)||
   (Math.abs(x+456)<6&&z>=-469&&z<=-283)||
   (Math.abs(x+405)<6&&z>=-469)||(Math.abs(x+150)<6&&z>=-469)||
   (Math.abs(x+210)<6&&z>=-544&&z<=-226)||
   (x>-411&&x<-144&&[232,286,367].some(k=>Math.abs(z+k)<6))||
   (x>-462&&x<-144&&Math.abs(z+463)<6)||(x>-300&&x<-204&&Math.abs(z+538)<6);
  const green=(x<-414||z<-480&&x<-314||x>-132)&&z<-202;
  const [layer,color]=road?[L.asphalt,0xb1aaa4]:green?[L.grass,0xa4a68a]:[L.pavers,0xd8c9b8];
  const a=[x0,yAt(x0,z1),z1],b=[x1,yAt(x1,z1),z1],c=[x1,yAt(x1,z0),z0],d0=[x0,yAt(x0,z0),z0];
  B.quad(a,b,c,d0,layer,color);
  C.quad(road?'asphalt':green?'grass':'stone',a,b,c,d0);
 }
 for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++)tile(xs[i-1],xs[i],zs[j-1],zs[j]);
 // One metre cells in the short boundary strip are required for the DEM seam.
 for(let x=X0;x<X1;x++)for(let z=-220;z<Z1;z+=10)tile(x,x+1,z,z+10);
 // Interpolate on the same diagonal as the physics triangle. Cache cell lookups.
 function left(list,n){
  let i=0,j=list.length-1;while(j-i>1){const m=(i+j)>>1;if(n>=list[m])i=m;else j=m}return i;
 }
 return (x,z)=>{
  if(x<X0||x>X1||z<Z0||z>Z1)return;
  const key=(Math.floor(x)-X0)*512+Math.floor(z)-Z0;
  let cell=table.get(key);
  if(!cell){
   const i=left(xs,x),j=left(zs,z);
   cell=z>=-220?[Math.floor(x),Math.floor(x)+1,Math.floor(z/10)*10,Math.floor(z/10)*10+10]:[xs[i],xs[i+1],zs[j],zs[j+1]];
   table.set(key,cell);
  }
  const [l,r,n,s]=cell,u=(x-l)/(r-l),v=(s-z)/(s-n);
  return u>v?yAt(l,s)*(1-u)+yAt(r,s)*(u-v)+yAt(r,n)*v:yAt(l,s)*(1-v)+yAt(l,n)*(v-u)+yAt(r,n)*u;
 };
}

// The same shader-generated window bays used on Old Town's skyline. Solid walls,
// cornices, lintels and shop canopies are batched separately from the facade shader.
function terraces(B,C,mats,scene,Y){
 const W=new Batch({chunk:132,name:'boulevard-'}),R=rng(153),paint=[0xdfba95,0xf4dfb8,0xb7b9aa,0xcc9e89,0xd2cbb8,0xb3c1c4];
 function block(x,z,w,d,n,solid=true){
  const color=paint[Math.floor(R()*paint.length)],y=Y(x,z)??9,h=n*3.55,style=Math.floor(R()*4);
  if(solid)C.box('plaster',x,y-6,z,w,h+6,d);
  B.box(x,y-6,z,w,6.32,d,L.ashlar,0xb9a895);
  B.box(x,y+h-.25,z,w+.65,.42,d+.65,L.plaster,0xe6d7bc);
  B.box(x,y+h+.15,z,w,.22,d,L.tin,0x8c7e73);
  B.box(x+w*.26,y+h+.37,z-d*.15,1.4,1.5,1.2,L.brick,0xca9b78);
  for(let k=0;k<4;k++){
   const width=k%2?d:w,depth=k%2?w:d,nb=Math.max(2,Math.round(width/3.2)),a=width/2,f=depth/2;
   W.at(x,y,z,k*Math.PI/2,()=>W.quad([-a,0,f],[a,0,f],[a,h,f],[-a,h,f],style+8*n,color,
     {uv:[0,0,nb,0,nb,n,0,n],em:R(),wind:width/nb/10,streak:1.5/255}));
   if(solid)B.with(1,()=>B.at(x,y,z,k*Math.PI/2,()=>{
    B.box(0,3.47,f,width+.24,.21,.34,L.plaster,0xefe0c8);
    if(R()<.55)B.box(0,2.9,f+.58,width*.63,.19,1.16,L.cloth,R()<.5?0x965348:0x42756d,{skip:''});
   }));
  }
 }
 for(const [x,w] of [[-383,24],[-228,14],[-180,34],[-110,47],[-45,54],[30,52],[91,44]]){
  for(const [a,b] of [[-451,-380],[-354,-299],[-273,-245],[-525,-478]]){
   if(x===-383&&a===-525)continue;
   const count=Math.ceil((b-a)/26),step=(b-a)/count;
   for(let i=0;i<count;i++)block(x,a+(i+.5)*step,w,step-1.7,2+Math.floor(R()*4));
  }
 }
 for(let x=-470;x<110;x+=29)block(x,-563,26,17,3+Math.floor(R()*5));
 for(const x of [-273,-238])block(x,-506,26,38,4);
 for(let z=-609;z>-725;z-=37)for(let x=-595;x<220;x+=36)block(x,z,26,23,3+Math.floor(R()*8),false);
 for(const m of W.build(scene,mats))m.material=mats.farWall;
}
function courtyard(B,C,Y){
 const x=-352,y=Y(x,-220),z=-215;
 function wall(i,j,w,h,d,l,c){
  B.box(x+i,y-1,z+j,w,h+1,d,l,c);
  C.box('plaster',x+i,y-1,z+j,w,h+1,d);
 }
 wall(0,1,15,6.6,9,L.plasterWorn,0xe3bb96);
 for(const i of [-8,8])wall(i,-4,.5,2.5,11,L.ashlar,0xceb39b);
 B.at(x,y,z,Math.PI,()=>{
  B.box(0,6.56,-1,16,.44,10,L.terracotta,0x955441);
  B.box(0,0,3.55,1.6,2.5,.12,L.door,0x82583d,{uvw:true});
  B.box(0,2.57,3.55,1.94,.2,.32,L.plaster,0xffe8cd);
  for(const i of [-5,-2.6,0,2.6,5]){
   for(const j of [0,1])if(i||j)B.box(i,1+j*3,3.55,1.2,1.68,.12,L.window,0x627671,{uvw:true});
   B.box(i,3.14,4.7,.14,3.5,.14,L.woodTrim,0x41726c);
  }
  B.box(0,3,4.18,13,.19,1.56,L.planks,0x866346);
  B.box(0,4.1,4.8,13,.1,.1,L.woodTrim,0x2e5653);
  for(let i=-6;i<=6;i+=.25)B.box(i,3.19,4.8,.048,.93,.06,L.woodTrim,0x346e69);
  B.box(0,6.44,4.3,13.6,.19,1.6,L.tin,0x937166);
  B.box(-1.18,2,3.65,.24,.44,.28,L.glass,0xffc578,{em:1});
 });
}
export function buildUptown(G,B,C,mats,scene){
 const ground=landscape(G,B,C);
 terraces(B,C,mats,scene,ground);
 courtyard(B,C,ground);
 buildBoulevard(G,B,C,mats,scene,ground);
 const fair=buildHill(G,B,C,mats,scene,ground);
 return {ground,colliders:[],locations,roads,update(dt){fair?.spin?.(dt)}};
}
