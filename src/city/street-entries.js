// Three different transition spaces. Yard gates are fictional. Keep both
// missions' outdoor approaches, including the ladder behind the bar in Vera.
import {covered,landing,shell} from './doorsteps.js';
import {L} from '../world/textures.js';
const iron=0x352f29,oak=0x986137,brass=0xedbb62,stone=0xf8e2c7;
// Both connections are above the pavement, anchored to existing upper
// storeys on the survey. No support or obstacle is added at street level.
function dryingLine(B){
 const pt=t=>[-2.31-8.35*t,5.4-.92*4*t*(1-t)-.34*t,-2.01-3.1*t];
 for(let j=0;j<16;j++)B.beam(pt(j/16),pt((j+1)/16),.029,.029,L.metal,iron);
 const linens=[0xe7d3ac,0x758ca0,0xbf613d,0xf6eacb,0x7f9a74,0xc5a291];
 for(const [i,tint] of linens.entries()){
  const t=.067+i*.145,h=[.88,.68,1.16,.97,.53,.84][i],w=i===2?.108:.092;
  const base=(t,j)=>{
   const [x,y,z]=pt(t);
   return [x+.084,y-h-.044*Math.cos(j*1.7),z+.175+.078*Math.sin(j*1.7)]
  };
  for(let j=0;j<5;j++){
   const a=t+j*w/5,b=t+(j+1)*w/5,A=pt(a),D=pt(b),C=base(b,j+1),E=base(a,j);
   B.quad(A,D,C,E,L.cloth,tint);B.quad(E,C,D,A,L.cloth,tint)
  }
  for(const k of [t+.008,t+w-.008]){
   const [x,y,z]=pt(k);B.box(x,y-.067,z,.038,.13,.05,L.woodTrim,oak)
  }
 }
}
function dispatchLink(B){
 // Enclosed staff gallery to the offices behind the gate. Sink both
 // end sections into the wall so the reveal is closed at the oblique cut.
 const span=Math.hypot(10.55,10.95),half=span/2,n=11,pitch=span/n;
 B.at(6.425,0,-7.925,Math.atan2(10.95,10.55),()=>{
  B.box(0,3.36,0,span,.27,1.87,L.metalWorn,iron,{skip:''});
  B.box(0,3.63,0,span,.68,1.58,L.planks,0x865348);
  B.box(0,4.29,0,span,1.57,1.55,L.glass,0x435564);
  B.box(0,5.85,0,span,.2,1.89,L.tin,iron,{skip:''});
  for(const s of [-1,1]){
   for(const y of [3.7,4.27,5.38])B.box(0,y,s*.817,span,.072,.101,L.metal,0xb0926c,{skip:''});
   for(let i=0;i<n;i++){
    const x=i*pitch-half;
    B.box(x,3.49,s*.813,.103,2.42,.11,L.metal,iron);
    B.beam([x,i%2?5.87:3.58,s*.887],[x+pitch,i%2?3.58:5.87,s*.887],.078,.079,L.metal,iron)
   }
  }
 })
}
function hipRoof(B){
 const edge=[[-2.68,6.55,-.2],[2.68,6.55,-.2],[2.68,6.55,-3.84],[-2.68,6.55,-3.84]];
 const a=[-1,7.63,-2.02],b=[1,7.63,-2.02];
 B.quad(edge[0],edge[1],b,a,L.terracotta,0xd68257);
 B.tri(edge[1],edge[2],b,L.terracotta,0x9a533e);
 B.quad(edge[2],edge[3],a,b,L.terracotta,0xcb7851);
 B.tri(edge[3],edge[0],a,L.terracotta,0xb27057);
 B.beam(a,b,.13,.11,L.terracotta,0xf29869);
 for(const [i,e] of edge.entries())B.beam(e,i===1||i===2?b:a,.095,.11,L.terracotta,0xe28d5d);
 B.box(1.54,6.67,-2.8,.45,1.31,.44,L.brick,0xe8b48f);
 B.box(1.54,7.91,-2.8,.58,.12,.57,L.ashlar,stone)
}
function entry(B,id){
 const home=id==='cups',park=id==='vera',wood=home?0x2c7771:park?0x536654:0x792d28;
 const wall=home?L.brick:park?L.concrete:L.ashlar;
 const finish=park?L.metalWorn:L.woodTrim;
 shell((x,y,z,w,h,d)=>B.box(x,y,z,w,h,d,wall,home?0xf5d9bc:park?0xc6beb2:0xf2dcc5,{skip:''}),home);
 B.box(0,3.51,-2.14,5.14,.12,3.04,park?L.tin:L.terracotta,park?0x545955:0xb8785a);
 B.box(0,3.23,-.61,5.06,.12,.18,finish,wood);
 B.box(0,2.49,-.79,2.41,.73,.158,finish,iron);
 // Recessed lights sit on two short suspension bars. Keep bottom faces
 // even for the lintels and ceiling, which are above the first-person view.
 for(const x of [-.36,.36])B.box(x,3.11,-2.14,.038,.18,.038,L.metal,iron);
 for(const z of [-1.26,-2.97])B.box(0,3.065,z,4.43,.22,.123,finish,wood,{skip:''});
 if(!park){
  // A narrow upper flat over the covered passage. The gallery runs along
  // the front elevation, with a shallow wrought-iron balcony on Rustaveli.
  const coat=home?0xf2c08a:0xe6ceac,trim=home?wood:iron;
  B.box(0,3.55,-2.19,4.79,2.75,2.6,home?L.plasterWorn:L.ashlar,coat);
  B.box(0,3.46,-.75,5.1,.17,1.01,finish,trim,{skip:''});
  B.box(0,6.24,-2.02,5.21,.19,3.51,finish,trim,{skip:''});
  B.box(0,6.43,-2.02,5.37,.15,3.64,home?L.terracotta:L.tin,home?0xdf976f:0x63494e,{skip:''});
  for(let j=-1;j<=1;j++){
   const x=1.49*j;
   for(const side of [-1,1]){
    const z=side===1?-.89:-3.49;
    B.box(x,3.95,z,1.06,1.96,.154,finish,trim);
    B.box(x,4.036,z+side*.086,.884,1.75,.048,L.glass,j===0?0x915538:0x2e3d44,{em:j===0?.23:0});
    B.box(x,4.016,z+side*.119,.048,1.83,.032,finish,trim);
    B.box(x,5.32,z+side*.119,.924,.047,.032,finish,trim);
    B.box(x,3.906,z+side*.066,1.26,.09,.243,L.ashlar,stone,{skip:''})
   }
  }
  for(let j=0;j<=3;j++){
   const x=1.51*(j-1.5);
   B.box(x,3.61,-.335,.123,home?2.65:.96,.123,finish,trim);
   if(home)for(const s of [-1,1]){
    if(!j&&s<0||j===3&&s>0)continue;
    B.beam([x,5.72,-.33],[x+s*.48,6.25,-.33],.095,.072,finish,trim)
   }
  }
  for(const y of [3.7,4.53])B.box(0,y,-.33,4.71,.084,.107,finish,trim,{skip:''});
  for(let i=-17;i<=17;i++){
   const x=i*.124;
   B.box(x,3.76,-.33,.036,.8,.036,finish,trim);
   if(home)B.box(x,4.05,-.33,.068,.187,.064,finish,stone)
  }
 }
 if(home){
  hipRoof(B);dryingLine(B);
  // Eaves, stone jambs and arched iron grilles on the kitchen court.
  for(let i=-8;i<=8;i++)B.box(i*.28,3.11,-.56,.12,.14,.28,L.woodTrim,stone);
  for(const s of [-1,1]){
   B.box(s*1.015,-.16,-.797,.12,2.56,.18,L.ashlar,stone);
   B.box(s*1.01,2.35,-.75,.24,.11,.26,L.ashlar,stone);
   B.beam([s*1.66,2.27,-.88],[s*1.66,2.18,-.36],1.12,.07,L.tin,wood);
   for(const x of [-.41,.41])B.beam([s*1.66+x,1.99,-.79],[s*1.66+x,2.18,-.37],.032,.03,L.metal,iron);
   for(let i=-1;i<=1;i++)for(let j=0;j<12;j++){
    const curl=k=>[s*1.66+i*.235+(.118-.006*k)*Math.cos(.64*k),1.49+(.118-.006*k)*Math.sin(.64*k),-.649];
    B.beam(curl(j),curl(j+1),.015,.015,L.metal,iron)
   }
  }
  for(let j=0;j<12;j++){
   const wire=k=>[.4*k-2.4,3.13-.09*Math.sin(Math.PI*k/12),-.39];
   B.beam(wire(j),wire(j+1),.018,.018,L.metal,iron)
  }
 }else if(park){
  for(const s of [-1,1]){
   B.box(s*1.67,2.56,-.82,.57,.23,.16,L.metal,iron);
   B.box(s*1.67,2.61,-.73,.42,.115,.04,L.cloth,0xf3d395,{em:.76});
   for(let j=-2;j<=2;j++)B.box(s*1.67+.081*j,2.58,-.705,.018,.176,.015,L.metal,iron)
  }
 }else{
  dispatchLink(B);
  B.box(0,3.095,-.25,5.04,.145,1.2,L.tin,wood);
  for(let j=-3;j<=3;j++)B.box(j*.697,3.062,.351,.683,.132,.036,L.metal,brass);
  for(const s of [-1,1])B.beam([s*2.22,2.26,-.776],[s*2.22,3.16,.224],.08,.08,L.metal,iron)
 }
 // Recessed double door at the end of a short passage.
 if(!home)B.box(0,-.3,-3.3,2.2,2.89,.16,L.planks,iron);
 for(const s of [-1,1]){
  if(!home)B.box(s*.492,-.28,-3.2,.964,2.64,.09,park?L.metal:L.planks,wood);
  B.box(s*1.055,-.3,-3.14,.15,2.86,.18,finish,oak);
  B.box(s*1.65,-.28,-.84,1.56,.78,.15,wall,0x978979);
  B.box(s*.944,-.1,-.843,.104,2.59,.129,finish,wood);
  if(park){
   B.box(s*1.67,1.32,-.82,.88,.66,.11,L.metal,iron);
   for(let k=0;k<8;k++)B.box(s*1.67,1.36+k*.075,-.735,.83,.023,.12,L.metal,0x648178);
   B.box(s*2.32,-.3,-.815,.12,3.52,.095,L.concrete,stone);
   for(let k=0;k<4;k++)B.box(s*.49,.24+.59*k,-3.12,.96,.059,.058,L.metalWorn,iron)
  }else{
   B.box(s*1.66,.92,-.81,.92,1.24,.124,L.planks,wood);
   B.box(s*1.66,.99,-.74,.8,1.095,.04,L.glass,0x88643c,{em:.45});
   B.box(s*1.66,.835,-.75,1.126,.1,.35,L.ashlar,stone);
   for(let k=-2;k<=2;k++)B.box(s*1.66+.167*k,.965,-.7,.032,1.18,.04,finish,iron);
   for(const y of [1.13,1.74])B.box(s*1.66,y,-.69,.9,.04,.04,finish,iron);
   if(!home)for(const y of [.22,1.18]){
    B.box(s*.49,y,-3.139,.721,.81,.034,L.woodTrim,oak);
    B.box(s*.49,y+.06,-3.114,.601,.698,.018,L.planks,wood)
   }
   if(!home)B.box(s*.49,2.06,-3.121,.72,.22,.024,L.glass,0xffce7b,{em:.46});
   if(home){
    for(let k=0;k<3;k++){
     const x=s*(1.42+.23*k);
     B.cyl(x,.94,-.58,.069,.17,10,L.terracotta,0xca7845,{r1:.108});
     for(let j=0;j<3;j++){
      const tx=x+.09*(j-1),ty=1.22+.05*((j+k)%3);
      B.beam([x,1.07,-.58],[tx,ty,-.55],.03,.035,L.leaves,0x729959);
      B.cyl(tx,ty,-.55,.034,.061,7,L.cloth,k===1?0xffdd64:0xeb4a44)
     }
    }
   }else if(s===1){
    B.box(1.65,.95,-.64,.79,.98,.055,L.woodTrim,oak);
    for(let j=0;j<4;j++){
     const x=1.475+.336*(j%2),y=1.01+.44*(j>>1);
     B.box(x,y,-.6,.285,.38,.02,L.cloth,j===1?0xe2ae68:stone);
     for(let k=0;k<6;k++)B.box(x,y+.08+.041*k,-.583,k%3?.196:.12,.008,.018,L.metal,iron)
    }
   }
  }
 }
 // A pinned notice is readable before the story lead activates.
 const notice=home?-1.55:-.494;
 B.box(notice,1.325,-3.076,.304,.39,.014,L.cloth,0xf1e3ba);
 B.box(notice,1.634,-3.064,.228,.024,.014,L.metal,0x412f24);
 for(let k=0;k<5;k++)B.box(notice,1.417+.036*k,-3.064,k===2?.17:.225,.009,.014,L.metal,iron);
 // The adjacent market canopy reaches 37 cm inside the back wall.
 // Seat its edge behind the park service lintel, above head clearance.
 if(park)B.box(0,2.32,-3.125,4.4,.5,.55,L.concrete,0x887e72,{skip:''});
 else B.box(0,2.375,-3.136,2.26,.16,.18,finish,oak,{skip:''});
 B.box(0,3.07,-2.14,.95,.105,.275,L.metal,iron,{skip:''});
 B.box(0,3.03,-2.14,.86,.07,.2,L.cloth,0xffd381,{em:1,skip:''});
 if(!park&&!home){
  B.box(.206,.93,-3.09,.12,.29,.055,L.metal,brass);
  B.beam([.188,1.02,-3.04],[.38,1.02,-3.04],.057,.053,L.metal,brass)
 }else if(park){
  // Dull twin utility pipes and a rusted handwheel.
  for(const x of [-1.91,-1.58]){
   B.cyl(x,-.5,-3.07,.125,3.76,10,L.metalWorn,0x8c8b84);
   for(const y of [.47,2.2])B.cyl(x,y,-3.07,.151,.1,10,L.metal,iron)
  }
  for(let k=0;k<14;k++){
   const pt=i=>[.44+.273*Math.cos(i*Math.PI/7),1.1+.273*Math.sin(i*Math.PI/7),-3.055];
   B.beam(pt(k),pt(k+1),.03,.03,L.metal,0xbd5027);
   if(k%4===0)B.beam([.44,1.1,-3.12],pt(k),.035,.035,L.metal,0xbd5027)
  }
 }
}
export function streetEntries(B,u){
 for(const id of covered){
  const {x,y,z,yaw}=landing(u,id);
  B.at(x,y,z,yaw,()=>entry(B,id))
 }
}
