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
// The save upgrade checks the full outer envelope for legacy street positions.
export function stationShell(C,s,i,y){
 const {yaw}=s;
 if(i){
  const [a,b]=pointAt(s,-8.5);
  C.cyl('stone',a,y-2.5,b,8,11,32);
 }else{
  const [a,b]=pointAt(s,-2.45);
  C.box('stone',a,y-1,b,12,6.2,4,yaw)
 }
 const [a,b]=pointAt(s,-.53);
 C.box('metal',a,y-1,b,7.6,4.4,1,yaw);
}
// Runtime station solids leave the centre 3.0 m stair vestibule open so players walk straight in.
function walkableShell(C,s,i,y){
 const {yaw}=s;
 if(i){
  const [a,b]=pointAt(s,-11.5);
  C.cyl('stone',a,y-2.5,b,5.5,11,24);
  for(const side of [-1,1]){
   const [wx,wz]=pointAt(s,-3.8,side*3.75);
   C.box('stone',wx,y-1,wz,4.3,6.2,7.2,yaw)
  }
 }else{
  for(const side of [-1,1]){
   const [wx,wz]=pointAt(s,-2.45,side*3.8);
   C.box('stone',wx,y-1,wz,4.4,6.2,4,yaw)
  }
 }
 for(const side of [-1,1]){
  const [a,b]=pointAt(s,-.53,side*2.65);
  C.box('metal',a,y-1,b,2.3,4.4,1,yaw)
 }
}
export function buildStations(B,C,u){
 const cream=0xf3e9ce,bronze=0x865439,stone=0xceae8d,iron=0x283135;
 for(const [i,s] of portals.entries()){
  const {x,z,yaw}=s,y=u.ground(x,z);
  walkableShell(C,s,i,y);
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
  // Open centre 3.0 m vestibule lobby (forward 0 -> -3.8): flat tiled floor over street ground
  // with marble side walls, warm ceiling strips & framed stairhead portal down to the platform.
  {
   const [bx,bz]=pointAt(s,-3.95);C.box('stone',bx,y-.5,bz,3.4,4.2,.35,yaw);
   for(const side of [-1,1]){const [sx,sz]=pointAt(s,-1.95,side*1.65);C.box('stone',sx,y-.5,sz,.3,4.2,4.0,yaw)}
   const [cx,cz]=pointAt(s,-1.95);C.box('ceiling',cx,y+2.85,cz,3.4,.3,4.0,yaw);
  }
  B.at(x,y,z,yaw,()=>{
   // Marble vestibule lobby floor, side walls, bronze guide rails, warm ceiling lights & stairhead arch.
   B.box(0,.025,-1.95,3.15,.04,4.0,L.pavers,0xd8cab2);
   for(const side of [-1,1]){
    B.box(side*1.62,-.2,-1.95,.22,3.2,4.0,L.ashlar,cream);
    B.box(side*1.48,1.15,-1.95,.06,.18,3.8,L.paint,i?0x703020:0x11454b);
    B.beam([side*1.40,.92,-.2],[side*1.40,.92,-3.55],.045,.055,L.metal,0xd2a862)
   }
   B.box(0,-.2,-3.85,3.2,3.2,.24,L.ashlar,0x1d2529);
   B.box(0,1.2,-3.68,2.4,2.2,.08,L.glass,0xffe4ae,{em:.55,skip:''});
   B.box(0,2.85,-1.95,3.3,.22,4.0,L.concrete,0x4a4742);
   for(const lz of [-1.0,-2.6])B.box(0,2.72,lz,1.6,.06,.24,L.glass,0xffe8bc,{em:.95,skip:''});
   if(i){
    B.cyl(0,2.9,-8.5,8,5.6,48,L.ashlar,stone);
    B.cyl(0,-2.5,-11.5,5.5,5.4,32,L.ashlar,stone);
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
    for(const side of [-1,1])B.box(side*3.35,-1,-1.35,3.5,4.0,2,L.ashlar,stone);
    B.box(0,2.9,-1.35,10.2,2.3,2,L.ashlar,stone);
    // Relief of folding copper and limestone across the entrance.
    for(let k=-11;k<=11;k++){
     const top=4.36+.45*Math.cos(k*.91);
     B.beam([k*.42-.18,3.44,-.09],[k*.42+.17,top,-.09],.21,.29,L.ashlar,k%3?cream:bronze)
    }
   }else{
    for(const side of [-1,1])B.box(side*3.8,-1,-2.45,4.4,4.0,4,L.ashlar,cream);
    B.box(0,2.9,-2.45,12,2.3,4,L.ashlar,cream);
    for(const side of [-1,1])for(let j=0;j<5;j++)
     B.box(side*(4.15+.37*j),-.55,-.38,.22,5.7,.35,L.ashlar,stone)
   }
   for(const side of [-1,1])B.box(side*2.65,-.64,-.52,2.34,4,1,L.metal,iron);
   for(let j=-3;j<4;j++){
    if(Math.abs(j)<=1)continue;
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
