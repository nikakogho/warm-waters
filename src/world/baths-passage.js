// Walk from Botanikuri around the barrier into the narrow gap between
// houses 628 and 629. Finish on the mapped footway at the stair junction.
import {L,SIGN} from './textures.js';
import {sign,face} from './arch.js';
import {pavement} from './baths-junction.js';

const path=[
 [-42.45,16.88,.98],[-40.5,16.33,.81],[-39.25,15.91,.64],
 [-38.2,15.66,.59],[-35.3,15.57,.66],[-34,15.71,.68],
 [-32.25,16.44,.73],[-30.4,17.11,.71],[-29.37,17.3,.68]
];

export function bathsPassage(G,B){
 yardRunoff(G,B);
 const iron=0x594638,brass=0xd5ad66;
 for(let i=1;i<path.length;i++){
  const p=path[i-1],q=path[i],at=([x,z,r],edge)=>[x,z+r*edge];
  const strip=(a,b,col)=>pavement(G,B,[at(p,b),at(q,b),at(q,a),at(p,a)],L.pavers,col,.011,1/3);
  strip(-1,-.8,0xa58d72);
  strip(-.8,.8,0xfaf4e6);
  strip(.8,1,0xa58d72)
 }
 // Two faces on one bracket so the sign can be read from either street
 // approach. The projecting parts sit above head height over the barrier.
 const x=-41.11,z=18.81,y=G.heightAt(x,z);
 B.at(x,y,z,0,()=>{
  const metal=(x,y,w,h,d,c=iron)=>B.box(x,y,0,w,h,d,L.metalWorn,c);
  metal(-.012,2.77,.064,.59,.144);
  metal(-.55,3.04,1.19,.066,.065);
  B.beam([-.03,3.3,0],[-.79,3.08,0],.037,.037,L.metal,iron);
  for(const a of [-.88,-.31])metal(a,2.93,.024,.14,.024,brass);
  metal(-.595,2.14,.82,.81,.07,brass);
  for(const s of [-1,1]){
   sign(B,(u,v,d)=>[-.595+s*u,v,s*d],0,2.17,.75,.75,SIGN.baths,.039,{board:false})
  }
 });
 // Repeat the enamel at the actual turn, under a small shaded light.
 // The amber lens uses the existing emissive atlas channel.
 B.at(-38.2,G.heightAt(-38.2,17.23),17.23,-Math.PI/2,()=>{
  sign(B,(u,v,d)=>[u,v,d],0,1.38,.85,.85,SIGN.baths,.065);
  B.box(0,2.39,.097,.19,.125,.226,L.metal,iron);
  B.cyl(0,2.3,.199,.094,.146,8,L.paint,0xffd68d,{em:.55});
  B.cyl(0,2.44,.199,.19,.102,8,L.metal,brass,{r1:.083});
  B.cyl(0,2.28,.199,.105,.024,8,L.metal,iron)
 })
}

// Back of #628. The slope into the closed corner is grass, not a route
// behind #652. Carry the foot of the wall right up the slope and end its
// drainage channel under a rainwater shoe at the lowest point.
export function yardRunoff(G,B){
 const f=face([-28.3,.9],[-36.4,1.9]),s=3.02;
 const toe=(u,d)=>G.heightAt(...f.at(u,d));
 const strip=(a,b,l,r,lay,col,h=.011)=>
  pavement(G,B,[f.at(a,r),f.at(b,r),f.at(b,l),f.at(a,l)],lay,col,h,.53);
 const a=2.72,b=f.len-.03;
 strip(a,b,.005,.19,L.cobble,0x685b4d);
 strip(a,b,.19,.51,L.rubble,0x928474);
 strip(a,b,.51,.64,L.concrete,0xbaa689);
 for(let j=0;j<8;j++){
  const l=a+(b-a)*j/8,r=a+(b-a)*(j+1)/8;
  const p=(u,h,d)=>f.F(u,toe(u,.025)+h,d);
  B.quad(p(l,-.15,.036),p(r,-.15,.036),p(r,.24,.036),p(l,.24,.036),
   L.ashlar,j%3?0xb7a898:0xa69988,{ao:[.33,.33,.96,.97]});
  B.quad(p(l,.24,.036),p(r,.24,.036),p(r,.24,0),p(l,.24,0),L.concrete,0xbca98f)
 }
 const y=toe(s,.08),m=0x67716c;
 B.at(...f.F(s,y,.097),f.ry,B=>{
  B.cyl(0,.29,0,.068,12.35-y-.29,8,L.metalWorn,m,{cap:false});
  B.beam([0,.32,0],[0,.083,.21],.12,.12,L.metalWorn,m);
  for(const h of [.31,1.45,3.9,6.55]){
   B.cyl(0,h,0,.084,.056,8,L.metalWorn,0x604335);
   B.box(0,h,-.078,.19,.05,.055,L.metal,0x564c41)
  }
 });
 strip(s-.245,s+.245,.162,.47,L.grating,0x5f554c,.019)
}
