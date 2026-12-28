import {L} from '../world/textures.js';
// West pavements. These doorway anchors follow the playable kerb rather
// than the underground station centroids or the earlier map survey pins.
// +Z points out of each entrance.
export const portals=[
 {x:-852.41,z:-690.93,yaw:2.045},
 {x:-1713.61,z:-1730.38,yaw:1.976}
];
export function pointAt({x,z,yaw},forward,side=0){
 return [x+Math.sin(yaw)*forward+Math.cos(yaw)*side,z+Math.cos(yaw)*forward-Math.sin(yaw)*side]
}
// The save upgrade checks these same solids for legacy street positions.
export function stationShell(C,s,i,y){
 const {yaw}=s;
 if(i){
  const [a,b]=pointAt(s,-8.5);
  C.cyl('stone',a,y-2.5,b,8,11,32);
 }else{
  const [a,b]=pointAt(s,-2.45);
  C.box('stone',a,y-1,b,12,6.2,4,yaw)
 }
 // Shared bank of folding glazed doors. Geometry stops at the threshold.
 const [a,b]=pointAt(s,-.53);
 C.box('metal',a,y-1,b,7.6,4.4,1,yaw);
}
export function buildStations(B,C,u){
 const cream=0xf3e9ce,bronze=0x865439,stone=0xceae8d,iron=0x283135;
 for(const [i,s] of portals.entries()){
  const {x,z,yaw}=s,y=u.ground(x,z);
  stationShell(C,s,i,y);
  // Cover the gap between the surveyed walkway and the entrance. Follow
  // the grade locally without generating a second collision floor.
  const apron=(a,b)=>{
   const [u0,v0]=pointAt(s,b,a);
   return [u0,u.ground(u0,v0)+.026,v0]
  };
  for(let j=-7;j<7;j++)for(let k=-2;k<3;k++){
   B.quad(apron(j,k+1),apron(j+1,k+1),apron(j+1,k),apron(j,k),L.pavers,
    j===-7||j===6||k===2?0xa4907b:0xe9dabe)
  }
  B.at(x,y,z,yaw,()=>{
   if(i){
    B.cyl(0,-2.5,-8.5,8,11,48,L.ashlar,stone);
    // Close the lower face of the cantilever where a plain cylinder
    // would leave the sky visible from the pavement.
    B.lathe(0,8.48,-8.5,[[7.92,-.12],[8.35,0],[8.35,0],[8.35,.28],[8.35,.28],[0,.28]],48,L.ashlar,cream);
    B.cyl(0,8.76,-8.5,8.18,.16,48,L.tin,iron);
    B.cyl(0,8.91,-8.5,6.2,.72,48,L.tin,0x576661,{r1:3});
    for(let j=0;j<48;j++)B.at(0,0,-8.5,j*Math.PI/24,()=>{
     B.box(0,5.1,8,.1,3.4,.19,L.ashlar,cream);
     B.box(0,6.16,8,.83,1.9,.03,L.glass,0x344a53);
     if(j>=4&&j<=44)B.box(0,-1.8,8,.14,6.9,.14,L.ashlar,cream)
    });
    B.box(0,-1,-1.35,10.2,6.2,2,L.ashlar,stone);
    // Relief of folding copper and limestone across the entrance.
    for(let k=-11;k<=11;k++){
     const top=4.36+.45*Math.cos(k*.91);
     B.beam([k*.42-.18,3.44,-.09],[k*.42+.17,top,-.09],.21,.29,L.ashlar,k%3?cream:bronze)
    }
   }else{
    B.box(0,-1,-2.45,12,6.2,4,L.ashlar,cream);
    for(const side of [-1,1])for(let j=0;j<5;j++)
     B.box(side*(4.15+.37*j),-.55,-.38,.22,5.7,.35,L.ashlar,stone)
   }
   B.box(0,-.64,-.52,7.64,4,1,L.metal,iron);
   for(let j=-3;j<4;j++){
    const q=j*1.01;
    B.box(q,.08,.003,.93,2.45,.045,L.glass,0x415561);
    B.box(q,2.62,.003,.93,.45,.045,L.glass,0xbdd9dd);
    B.box(q,-.25,.04,.95,.57,.06,L.metal,bronze);
    B.box(q,.91,.065,.98,.08,.06,L.ashlar,cream);
    B.box(q+.36,.75,.095,.043,.63,.068,L.metal,0xeabe78)
   }
   for(const side of [-1,1])B.box(side*3.78,-.63,.02,.46,4.16,.57,L.ashlar,cream);
   B.box(0,3.1,.57,9.9,.19,2.82,L.metal,iron,{skip:''});
   for(let k=-3;k<=3;k++)B.box(k*1.29,3.04,1.46,.78,.055,.17,L.glass,cream,{em:1,skip:''});
   B.box(0,3.29,1.76,9.9,.89,.32,L.metal,iron);
   B.box(0,4.18,1.81,10,.08,.38,L.ashlar,stone)
  })
 }
}
