import * as T from 'three';
import {L} from '../world/textures.js';

// Face the last open intersection. An outbound arm beyond it remains visible
// through the upper bars. The original street centre line stays driveable.
export const gates=[
 ...[-300,-210].map(x=>({x,z:-550,axis:'z',width:10})),
 ...[-463,-367,-286,-232].map(z=>({x:-136,z,axis:'x',width:10}))
];

function order(){
 const c=document.createElement('canvas');c.width=1024;c.height=384;
 const p=c.getContext('2d');
 p.fillStyle='#e7debe';p.fillRect(0,0,1024,384);
 p.fillStyle='#992c20';p.fillRect(10,10,1004,248);
 p.fillStyle='#fff4dd';p.textAlign='center';p.font='bold 102px sans-serif';
 p.fillText('გზა ჩაკეტილია',512,110,955);
 p.font='bold 107px sans-serif';p.fillText('ПРОЕЗД ЗАКРЫТ',512,227,945);
 p.fillStyle='#282820';p.font='bold 55px sans-serif';p.fillText('ROAD CLOSED',373,316,680);
 p.font='40px sans-serif';p.fillText('AUTHORISED TRAFFIC ONLY',373,361,705);
 for(let i=0;i<3;i++){
  p.fillStyle=['#94866c','#b8a683','#fff4cd'][i];p.fillRect(738+i*10,287-i*7,250,88);
 }
 p.fillStyle='#20251e';p.font='bold 53px monospace';p.fillText('14 DAYS',883,336,237);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 return new T.Mesh(new T.PlaneGeometry(3.6,1.35),new T.MeshStandardMaterial({map:tex,roughness:.78}))
}
const iron=0x303b35,green=0x59604a,stone=0xb3a996,ivory=0xf6edd2,red=0xca4133;
export function buildCordon(B,C,ground,scene){
 const sign=order();
 function fence(x,z,len,angle){
  const y=ground(x,z);
  C.box('metal',x,y,z,len,2.84,.17,angle);
  B.at(x,y,z,angle,()=>{
   B.box(0,0,0,len,.55,.32,L.concrete,stone);
   B.box(0,.55,0,len,2.22,.14,L.corrugated,green);
   B.box(0,2.75,0,len,.09,.19,L.metal,iron);
   const n=Math.ceil(len/4);
   for(let j=0;j<=n;j++)B.box(len*(j/n-.5),0,0,.16,2.95,.24,L.metal,iron)
  })
 }
 // Anchor the north end to masonry. The street on the public side of
 // each checkpoint stays open to vehicles even after the guards leave.
 function run(start,end,axis){
  const ns=axis==='z';
  const panel=to=>{
   const mid=(start+to)/2;
   fence(ns?mid:-136,ns?-550:mid,to-start,ns?0:-Math.PI/2)
  };
  for(const q of gates)if(q.axis===axis){
   const along=ns?q.x:q.z;
   panel(along-q.width/2);start=along+q.width/2
  }
  panel(end)
 }
 run(-353,-136,'z');run(-550,-220,'x');
 fence(-353,-553,6,-Math.PI/2);
 for(const {x,z,axis,width} of gates){
  const y=ground(x,z),angle=axis==='z'?0:-Math.PI/2,cs=Math.cos(angle),sn=Math.sin(angle);
  const hit=(surface,u,h,v,w,height,d)=>C.box(surface,x+cs*u+sn*v,y+h,z-sn*u+cs*v,w,height,d,angle);
  B.at(x,y,z,angle,()=>{
   const length=axis==='z'?35:64,apron=axis==='z'?6:8;
   B.box(0,.012,apron-length/2,width,.012,length,L.asphalt,0xb1aaa4);
   B.box(0,.031,4.7,width,.01,.32,L.paint,ivory);
   for(let i=0;i<4;i++)B.box(0,.03,-4-i*6,.12,.01,3,L.paint,ivory);
   for(const s of [-1,1]){
    const post=s*width/2,mid=post/2;
    B.box(post,0,0,.56,3.32,.58,L.concrete,stone);
    hit('stone',post,0,0,.56,3.32,.58);
    B.box(post,3.32,0,.66,.12,.68,L.metal,iron);
    B.cyl(post,3.44,0,.13,.24,8,L.glass,0xf18625,{em:.8});
    B.box(mid,.07,0,width/2-.08,1.7,.12,L.metalWorn,green);
    hit('metal',mid,.07,0,width/2-.08,1.7,.12);
    B.beam([post,.18,.095],[s*.08,1.65,.095],.095,.09,L.metal,iron);
    for(const h of [.1,1.68,2.89])B.box(mid,h,0,width/2,.14,.21,L.metal,iron);
    hit('metal',mid,2.89,0,width/2,.14,.21);
    for(let i=0;i<15;i++){
     const u=s*(i+.5)*width/30;
     B.box(u,1.77,0,.063,1.12,.075,L.metal,iron);
     hit('metal',u,1.77,0,.063,1.12,.075)
    }
    B.box(.08*s,.12,0,.11,2.86,.18,L.metal,iron);
    B.box(post,.12,.92,.19,1.21,1.26,L.metal,iron);
    B.box(post,0,1.46,.38,1.39,.38,L.concrete,stone);
    hit('stone',post,0,.97,.38,1.39,1.36);
    for(let k=0;k<5;k++)B.box(post,.14+.25*k,1.665,.38,.25,.03,L.paint,k%2?ivory:red);
   }
   B.box(0,.57,.18,1.36,.12,.15,L.metal,iron);
   B.box(0,.44,.27,.13,.18,.09,L.metal,0xbb903b);
   B.box(0,.94,.14,3.68,1.42,.12,L.metal,iron);
   hit('metal',0,.94,.14,3.68,1.42,.12);
  });
  const board=sign.clone();
  board.position.set(x+.21*sn,y+1.65,z+.21*cs);
  board.rotation.y=angle;scene.add(board)
 }
}
