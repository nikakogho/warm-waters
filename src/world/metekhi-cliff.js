// Visual-only stonework in the same batch as Metekhi. The church, path and
// parapet keep their original rim. Leaning fissures and small pockets of
// vegetation after Kober's 2006 photograph, commons:File:Metekhi_cliff.JPG.
import {densify,lerp,smooth,vnoise} from './geo.js';
import {L} from './textures.js';

const beds=[
 // fraction of height, outward displacement, colour, ambient light
 [0,3.8,0x736860,.39],[.18,2.9,0x918379,.52],[.25,2.4,0xbaa598,.74],
 [.38,2.25,0xb7ac97,.87],[.45,2.3,0xb2a38e,.82],
 [.52,2.28,0xc1ba9f,.92],[.57,1.95,0xb9ac91,.78],[.68,1.65,0xb2ab93,.85],
 [.76,1.46,0xb9ae99,.81],[.83,.95,0xcebaa2,.95],
 [.975,.23,0x998879,.76],[1,0,0xb3a38b,1]
];

function profile(x,z,h,dx,dz){
 const dip=.034*Math.sin(x*.102+z*.06)+.035*(vnoise(x*.11,z*.09,71)-.5);
 const ledge=vnoise(x*.13,z*.13,52);
 const weight=smooth(-14,-5,h);
 return beds.map(([t,d],i)=>{
  const w=Math.sin(t*Math.PI);
  const rough=vnoise(x*.8+i*.13,z*.55,i);
  // Vary the depth and dip of each joint along its length so it fades
  // back into stone rather than casting a full-height stripe.
  const crack=vnoise(x*.39+t*.94,z*.31+t*1.65,34);
  const fissure=smooth(.4,.14,crack);
  const out=weight*(d+w*(1.3*(ledge-.5)-1.22*fissure+.76*(rough-.5)));
  return [x+dx*out+weight*(1-t)*(2+4.2*ledge),lerp(-17,h,t+w*(dip+.026*(rough-.5))),z+dz*out]
 })
}

function strip(B,columns){
 const last=beds.length-1;
 // Share a normal across adjacent columns, retaining the ledge breaks
 // between beds. Work only at build time, using the existing normal bytes.
 const sides=columns.map((col,i)=>col.map(([x,y,z],k)=>{
  const a=columns[Math.max(i-1,0)][k],b=columns[Math.min(i+1,columns.length-1)][k];
  const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1;
  const q=col[Math.min(last,k+1)],tilt=((q[0]-x)*dz-(q[2]-z)*dx)/(l*Math.max(.3,q[1]-y));
  const up=Math.max(-.24,Math.min(.52,tilt)),m=Math.hypot(1,up);
  return {normal:[-dz/l/m,up/m,dx/l/m],light:beds[k][3]*(.86+.19*vnoise(x*.28,y*.32+z*.2,34))}
 }));
 for(let j=1;j<columns.length;j++){
  const a=columns[j-1],b=columns[j];
  const left=sides[j-1],right=sides[j];
  for(let k=0;k<last;k++){
   const A=left[k],D=right[k];
   B.quad(a[k],b[k],b[k+1],a[k+1],L.rock,beds[k][2],{
    ao:[A.light,D.light,right[k+1].light,left[k+1].light],
    nrm:[A.normal,D.normal,D.normal,A.normal]
   })
  }
 }
}

// The same cutout atlas as the far trees. Anchor each tuft in a ledge,
// leaving most of the rock face bare and the water line entirely clear.
function tufts(B,columns){
 const previous=B.kind;
 B.kind='cutout';
 for(let i=1;i<columns.length;i++){
  const [x0,,z0]=columns[i].at(-1);
  const q=vnoise(x0*.28,z0*.33,13);
  if(z0<-221||q<.63)continue;
  const [x,y,z]=columns[i][2+Math.floor(7*vnoise(x0,z0,3))];
  if(y<-12)continue;
  const v=vnoise(x,z,24),r=.48+v*1.06,h=.69+vnoise(z,x,14)*1.3;
  const top=y+h*.48,low=y-h*.52,tilt=r*(v-.45);
  B.card([x-r*.48+tilt,low,z+.31],[x+r*.58+tilt,low,z+.38],
   [x+r,top,z+.29],[x-r,top,z+.26],v<.52?L.ivy:L.shrubLeaf,v<.4?0xafb385:0x8d905f)
 }
 B.kind=previous
}

export function cliffFace(B,rim,river){
 const edge=densify([...rim,rim[0]],1.9);
 const face=edge.map(([x,z])=>{
  const l=Math.hypot(x-36,z+226);
  return profile(x,z,2.2,(x-36)/l,(z+226)/l)
 });
 strip(B,face);tufts(B,face);
 const kind=B.kind;
 for(const [x,z,h] of [[-10,-230,10],[14,-231,5.5]]){
  B.cyl(x,2.15,z,h*.038,h*.65,6,L.bark,0x948472,{r1:h*.014,cap:false});
  B.kind='cutout';
  for(const a of [0,1.05,2.1]){
   const d=Math.cos(a)*h*.51,b=Math.sin(a)*h*.51;
   B.card([x-d,2.1,z-b],[x+d,2.1,z+b],[x+d,h+2.1,z+b],[x-d,h+2.1,z-b],L.leaves,0xbcc797)
  }
  B.kind=kind
 }
 // The old ashlar segment ended abruptly at the far-map clip. Carry the
 // slope downstream along the actual left bank, receding into the bend.
 const bank=river.filter(([x,z])=>x>=98&&x<=258&&z<-180).sort((a,b)=>a[0]-b[0]);
 const lip=densify(bank,3.2).map(([x,z])=>{
  const taper=smooth(98,240,x);
  const y=lerp(1.9,-8.3,taper)+1.8*(vnoise(x*.077,z*.09,42)-.5)-6*smooth(225,255,x);
  return [x,y,z-1.85-.94*vnoise(x*.17,z*.12,3)]
 });
 const shoulder=lip.map(([x,h,z])=>profile(x,z,h,0,1));
 strip(B,shoulder);tufts(B,shoulder);
 for(let i=1;i<lip.length;i++){
  const a=lip[i-1],b=lip[i],back=([x,h,z])=>[x,h-2.3,z-12];
  B.quad(a,b,back(b),back(a),L.grass,0xa4996e)
 }
}
