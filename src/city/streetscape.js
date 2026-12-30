import {L} from '../world/textures.js';
import {archBay,smallDome} from '../world/arch.js';

// The square is compressed around an open southern through-road. Keep the
// clock on the existing pharmacy block, seen over the counter from the avenue.
// Detail reference: visit-tbilisi.com/images/commons/rustaveli-avenue-4.jpg
const ivory=0xfff2cf, rose=0xe6b89b, red=0x964431, ochre=0xffcb65, roof=0x5c727e;
function arch(B,x,y,z,width,hole,height,k=1.12,col=rose,trim=ivory,door=false,d=.2){
 archBay(B,(u,v,a)=>[u,v,z+a],x-width/2,x+width/2,y,y+height,{
  w:hole,b:y+(door?.02:.38),spring:y+height-hole/2*k-.26,k,d,
  // The three narrow belfry slots need fewer arc samples than the main windows.
  n:hole<.6?4:6,lay:L.plaster,col,trim:L.ashlar,trimCol:trim,tw:.13,
  back:door?L.door:L.window,backCol:door?0x926049:0x647488
 });
}
// Painted masonry between the lancets. The stripes are flush, so the
// entire rhythm fits in fewer vertices than the old disconnected boxes.
export function hallCourses(B,x,y,z,w,h){
 for(let j=0;j<4;j++){
  const a=y+.41+j*(h-.95)/3,b=a+.145;
  B.quad([x-w/2,a,z],[x+w/2,a,z],[x+w/2,b,z],[x-w/2,b,z],L.plaster,ivory)
 }
}
function councilBalcony(B){
 const iron=0x383638;
 // Cantilevered above the existing pavement, no support in the walking lane.
 B.box(0,3.08,.98,6.74,.24,1.18,L.ashlar,ivory,{skip:'k'});
 B.box(0,3.28,1.02,6.9,.11,1.24,L.ashlar,ivory,{skip:'k'});
 for(const x of [-3,-1,1,3]){
  B.beam([x,2.46,.43],[x,3.1,1.48],.19,.2,L.ashlar,ivory);
  B.box(x,3.38,1.49,.16,.86,.16,L.ashlar,ivory);
  B.box(x,4.2,1.49,.24,.09,.24,L.ashlar,ivory)
 }
 const rail=(x,y,z,w,h,d)=>B.box(x,y,z,w,h,d,L.metal,iron,{skip:'s'});
 for(const y of [3.45,4.14]){
  rail(0,y,1.5,6.25,.074,.09);
  for(const side of [-1,1])B.box(3.04*side,y,1,.08,.074,.97,L.metal,iron)
 }
 for(let i=-7;i<=7;i++){
  const x=i*.4;
  rail(x,3.49,1.49,.046,.66,.046);
  for(const s of [-1,1]){
   const a=[x,3.82+s*.31,1.52];
   B.beam(a,[x-.17,3.82,1.52],.031,.03,L.metal,iron);
   B.beam(a,[x+.17,3.82,1.52],.031,.03,L.metal,iron)
  }
 }
 for(const side of [-1,1])for(let i=0;i<4;i++)
  B.box(3.04*side,3.48,.68+i*.21,.043,.66,.043,L.metal,iron,{skip:'bt'})
}
export function cityHall(B,y,x0=-288,z0=-221,angle=Math.PI){
 B.at(x0,y,z0,angle,()=>{
  for(let i=-6;i<=6;i++){
   const step=27/13,x=step*i;
   arch(B,x,0,.43,step,1.12,3.21,1.1,rose,ivory,!i);
   arch(B,x,3.37,.43,step,1.1,2.95,1.05);
   for(const level of [0,3.37]){
    hallCourses(B,x-step/2+(i===-6?.195:0),level,.443,i===-6?.4:.79,2.55);
    if(i===6)hallCourses(B,x+.84,level,.443,.39,2.55);
    if(level||i)B.box(x,level+.27,.458,1.47,.115,.264,L.ashlar,ivory,{skip:'k'});
    // Projecting keystones pick up the afternoon light over the arch.
    const top=level?6.06:2.95;
    B.quad([x-.076,top-.075,.497],[x+.076,top-.075,.497],
      [x+.15,top+.16,.529],[x-.15,top+.16,.529],L.plaster,ivory)
   }
   B.box(x,6.72,.14,1.74,.4,.36,L.plaster,ivory,{skip:'k'});
  }
  councilBalcony(B);
  for(const h of [0,3.18,6.24,6.58])B.box(0,h,.25,27.25,.19,.73,L.ashlar,ivory);
  for(const x of [-13.3,-4.15,4.15,13.3]){
   B.box(x,0,.45,.37,7.2,.34,L.ashlar,ivory);
   B.box(x,7.13,.45,.49,.18,.49,L.ashlar,ivory);
   B.lathe(x,7.31,.45,[[.24,0],[.21,.36],[.29,.4],[.19,.62],[.02,.89]],8,L.tin,roof);
   B.cyl(x,8.19,.45,.055,.18,6,L.metal,ochre);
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
     // Matt ivory face avoids the olive tint of the painted metal scan.
     B.tri([0,5.09,1.73],v(b,.96,1.73),v(a,.96,1.73),L.plaster,0xfffef7);
     B.quad(v(a,1.08,1.74),v(b,1.08,1.74),v(b,1.125,1.715),v(a,1.125,1.715),L.ashlar,ochre);
     B.quad(v(a,.96,1.74),v(b,.96,1.74),v(b,1.08,1.74),v(a,1.08,1.74),L.metal,roof);
    }
    for(let t=0;t<12;t++){
     const a=t*Math.PI/6,r=t%3?.74:.65,w=t%3?.042:.064;
     B.quad(v(a-w,r,1.75),v(a+w,r,1.75),v(a+w,.91,1.75),v(a-w,.91,1.75),L.metal,0x27191b)
    }
    for(const [a,r] of [[-1.1,.57],[.69,.8]])B.beam(v(a,-.11,1.78),v(a,r,1.78),.091,.044,L.metal,0x211919);
    B.box(0,5.025,1.812,.13,.13,.043,L.ashlar,ochre,{skip:'k'});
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
