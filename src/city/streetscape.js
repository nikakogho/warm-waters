import {L} from '../world/textures.js';
import {archBay,smallDome} from '../world/arch.js';

// The square is compressed around an open southern through-road. Keep the
// clock on the existing pharmacy block, seen over the counter from the avenue.
// Detail reference: visit-tbilisi.com/images/commons/rustaveli-avenue-4.jpg
const ivory=0xfff2cf, rose=0xe6b89b, red=0x964431, ochre=0xffcb65, roof=0x5c727e;
function arch(B,x,y,z,width,hole,height,k=1.12,col=rose,trim=ivory,door=false,d=.2){
 archBay(B,(u,v,a)=>[u,v,z+a],x-width/2,x+width/2,y,y+height,{
  w:hole,b:y+(door?.02:.38),spring:y+height-hole/2*k-.26,k,d,
  lay:L.plaster,col,trim:L.ashlar,trimCol:trim,tw:.13,
  back:door?L.door:L.window,backCol:door?0x926049:0x647488
 });
}
export function cityHall(B,y,x0=-288,z0=-221,angle=Math.PI){
 B.at(x0,y,z0,angle,()=>{
  for(let i=-6;i<=6;i++){
   const step=27/13,x=step*i;
   arch(B,x,0,.43,step,1.12,3.21,1.1,rose,ivory,!i);
   arch(B,x,3.37,.43,step,1.1,2.95,1.05);
   for(const h of [.67,1.19,1.72,2.28,4,4.6,5.18]){
    for(const side of [-1,1])B.box(x+.864*side,h,.444,.35,.12,.04,L.plaster,ivory)
   }
   B.box(x,6.72,.14,1.74,.4,.36,L.plaster,ivory);
  }
  for(const h of [0,3.18,6.24,6.58])B.box(0,h,.25,27.25,.19,.73,L.ashlar,ivory);
  for(const x of [-13.3,-4.15,4.15,13.3]){
   B.box(x,0,.45,.37,7.2,.34,L.ashlar,ivory);
   B.cyl(x,7.2,.45,.11,.88,8,L.metal,roof);
  }
  B.at(0,6.52,-1.94,0,()=>{
   B.box(0,0,0,4.4,3.78,4.4,L.plaster,rose);
   B.box(0,3.7,0,3.42,2.7,3.42,L.plaster,ivory);
   for(let j=0;j<8;j++)B.box(0,.24+.44*j,0,4.46,.14,4.46,L.plaster,ivory);
   for(const [level,w] of [[.5,4.7],[3.53,4.8],[3.81,3.83],[6.21,3.92],[6.48,4.1]])
    B.box(0,level,0,w,.2,w,L.ashlar,ivory);
   for(let i=0;i<4;i++)B.at(0,0,0,i*Math.PI/2,()=>{
    for(const x of [-.91,0,.91])arch(B,x,.73,2.31,.9,.54,2.72,1.14,rose,ivory,false,.06);
    for(const x of [-1.5,1.5])B.box(x,4,1.78,.15,2.23,.19,L.ashlar,rose);
    const v=(a,r,z)=>[r*Math.sin(a),5.09+r*Math.cos(a),z];
    for(let k=0;k<32;k++){
     const a=k*Math.PI/16,b=a+Math.PI/16;
     B.tri([0,5.09,1.73],v(b,.96,1.73),v(a,.96,1.73),L.paint,0xfff4d6);
     B.quad(v(a,.96,1.74),v(b,.96,1.74),v(b,1.08,1.74),v(a,1.08,1.74),L.metal,roof);
    }
    for(let t=0;t<12;t++){
     const a=t*Math.PI/6;B.beam(v(a,.76,1.75),v(a,.94,1.75),.064,.046,L.metal,0x27191b)
    }
    for(const [a,r] of [[-1.1,.57],[.69,.8]])B.beam([0,5.09,1.76],v(a,r,1.76),.085,.044,L.metal,0x211919);
   });
   B.lathe(0,6.66,0,[[2.69,0],[1.36,1],[1.34,2.1],[1.7,2.15],[.53,3.41],[0,5.35]],4,L.tin,roof,{a0:Math.PI/4,a1:Math.PI*2.25,smooth:false});
   B.cyl(0,11.04,0,.055,2.26,6,L.metal,roof);
  })
 })
}

// Striped corner towers, cream central portal and low lateral wings.
// Detail reference: visit-tbilisi.com/images/commons/opera-theatre-tbilisi.jpg
export function operaFront(B){
 const band=(x,y,z,w,h,c=ivory)=>B.box(x,y,z,w,h,.17,L.plaster,c,{skip:''});
 for(const s of [-1,1]){
  for(let i=0;i<3;i++){
   const x=s*(11.55+i*3.18);
   arch(B,x,0,.64,3.18,1.81,3.21,1.1,ivory,ivory,true,.45);
   arch(B,x,3.18,.64,3.18,1.85,5.27,1.28,ochre,ivory,false,.46);
   for(const q of [-1,1])for(let k=0;k<8;k++)band(x+q*1.34,3.58+k*.6,.674,.52,.16,red);
   for(const q of [-1,1])arch(B,x+q*.795,8.42,.65,1.59,.84,2.68,1.37,ochre,red,false,.4);
   for(const q of [-1,1])arch(B,x+q*.795,11.22,.64,1.59,.83,2.93,1.18,ochre,ivory,false,.4);
  }
  for(const l of [.17,3.04,8.35,11.1,14.1])band(s*14.73,l,.74,9.53,.22);
  const x=s*8.43;
  B.box(x,0,-1.21,3.14,17.32,4.25,L.plaster,ochre);
  for(let j=0;j<24;j++)B.box(x,.56+j*.68,-1.21,3.19,.19,4.31,L.plaster,red);
  for(const y of [0,5.19,10.65,15.94,17.22])B.box(x,y,-1.21,3.48,.24,4.61,L.ashlar,ivory,{skip:''});
  for(const y of [1,6.43,11.57])arch(B,x,y,1.01,1.32,.86,3.41,1.46,ochre,ivory,false,.065);
  smallDome(B,x,17.45,-1.21,1.53,1.58,L.tin,roof,16);
  const u=s*4.92;
  arch(B,u,0,.93,3.88,2.14,5.29,1.47,ivory,ivory,true,.8);
  arch(B,u,5.43,.89,3.88,2.53,6.13,1.52,ochre,ivory,false,.75);
  for(let k=0;k<7;k++)band(u,11.58+k*.51,.85,3.96,.2,red);
 }
 arch(B,0,5.29,.94,6,4.56,9.46,1.46,ivory,ivory,false,.86);
 for(let x=-2;x<=2;x+=2)arch(B,x,0,.97,2,1.52,5.29,1.36,ivory,ivory,true,.85);
 for(const x of [-6.31,-2.85,2.85,6.31]){
  B.box(x,0,.8,1.11,14.88,.5,L.plaster,ochre);
  for(let i=0;i<17;i++)band(x,1+i*.77,1.02,1.14,.26,red);
  band(x,14.6,1,1.54,.4);
  smallDome(B,x,15,.52,.62,.86,L.tin,roof,10);
 }
 for(let i=-20;i<=20;i++)B.box(i*.346,5.24,1.05,.11,.85,.17,L.ashlar,ivory);
 for(const y of [5.15,6.01,14.66])band(0,y,1.07,14.1,.21);
 for(let j=-7;j<=7;j++)band(.29*j,14.02,1.01,.16,.26,ochre);
}
