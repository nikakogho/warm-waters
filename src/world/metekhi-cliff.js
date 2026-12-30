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
 const crack=vnoise(x*.51,z*.39,34),ledge=vnoise(x*.13,z*.13,52);
 const weight=smooth(-14,-5,h);
 return beds.map(([t,d],i)=>{
  const w=Math.sin(t*Math.PI);
  const rough=vnoise(x*.8+i*.13,z*.55,i);
  const fissure=smooth(.46,.18,crack);
  const out=weight*(d+w*(1.7*(ledge-.5)-1.95*fissure+.86*(rough-.5)));
  return [x+dx*out+weight*(1-t)*4.7,lerp(-17,h,t+w*(dip+.026*(rough-.5))),z+dz*out]
 })
}

function strip(B,columns){
 const last=beds.length-1;
 for(let j=1;j<columns.length;j++){
  const a=columns[j-1],b=columns[j];
  const grain=.64+.40*vnoise(a[last][0]*.47,a[last][2]*.38,34);
  for(let k=0;k<last;k++){
   const lo=grain*beds[k][3],hi=grain*beds[k+1][3];
   B.quad(a[k],b[k],b[k+1],a[k+1],L.rock,beds[k][2],{ao:[lo,lo,hi,hi]})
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
  const r=.47+q*.88;
  for(const a of [-.45,.52]){
   const d=Math.cos(a)*r,b=Math.sin(a)*r;
   B.card([x-d,y-.37,z-b+.36],[x+d,y-.37,z+b+.36],[x+d,y+r,z+b+.36],[x-d,y+r,z-b+.36],L.leaves,0xb7c28e)
  }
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
