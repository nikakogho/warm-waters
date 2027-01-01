// Fictional contemporary tower, not a reconstruction of Hotel Iveria.
// Local +Z faces the square. The scenic lift runs in a continuous notch
// in the rear of every slab. All dimensions are in surveyed metres.
import {L} from '../world/textures.js';
import {buildLounge} from './hotel-lounge.js';
import {buildHotelLift} from './hotel-lift.js';

const bronze=0xb88b52,ink=0x26363d,teal=0x35626b,frost=0xe6dfce,oak=0x8b6244,light=0xffdc9a;
export function buildHotel(B,C,s,scene,mats){
 const box=(x,y,z,w,h,d,c,l=L.paint,em=0)=>B.box(x,s.y+y,z,w,h,d,l,c,{skip:y>0?'':'b',em,age:0});
 function solid(x,y,z,w,h,d,col,layer=L.concrete,surf='stone'){
  const p=s.at(x,z,y);
  C.box(surf,p.x,p.y,p.z,w,h,d,s.yaw);
  if(col!==null)box(x,y,z,w,h,d,col,layer)
 }
 const face=(x,y,z,yaw,w,h,n,m,col,layer=L.glass,lit=0)=>{
  B.at(x,s.y+y,z,yaw,()=>B.quad([-w/2,0,0],[w/2,0,0],[w/2,h,0],[-w/2,h,0],
   layer,col,{uv:[0,0,n,0,n,m,0,m],age:0,em:lit,streak:.25}))
 };
 function deck(y,h,col){
  solid(0,y,2.2,44,h,19.6,col);
  for(const k of [-1,1])solid(k*12.1,y,-9.8,19.8,h,4.4,col)
 }
 // One closed volume for the unvisited guest floors. No scenery inside.
 deck(5.8,.5,frost);
 deck(6.3,57.24,null);
 deck(63.54,.46,frost);
 deck(68.4,3.6,ink);
 // Alternate deep reflective rooms with long bands of spandrel glass.
 // Each vertical module spans 17 floor cells, avoiding individual meshes.
 const glass=(x,z,yaw,width,n)=>{
  B.at(x,0,z,yaw,()=>{
   const bay=width/n;
   for(let i=0;i<n;i++){
    const u=(i+.5)*bay-width/2,blue=[0x5995a1,0x3e7e90,0x7ca0a6,0x498193][(i*7+3)%4];
    face(u,6.3,0,0,bay,57.24,1,17,blue,L.glass,.03+(i%5===1?.18:0));
    const f=i%4===1;
    box(u-bay/2+.06,6.22,.073,f?.21:.096,57.55,f?.33:.18,f?bronze:ink,L.metal);
    face(u+bay*.35,6.3,.022,0,bay*.29,57.24,1,1,blue,L.paint,.04)
   }
   for(let j=0;j<=17;j++){
    const h=6.3+57.24*j/17;
    face(0,h-.114,.049,0,width,.21,1,1,ink,L.metal);
    if(j%4===1)box(0,h-.39,.146,width,.28,.26,teal,L.paint)
   }
   // An opaque crown holds plant behind narrow bronze louvres.
   face(0,68.45,.021,0,width,3.29,n,1,teal,L.glass,.24);
   box(0,68.34,.14,width,.18,.29,bronze,L.metal);
   box(0,71.76,.12,width,.117,.25,light,L.paint,.53)
  })
 };
 glass(0,12,0,44,18);
 for(const k of [-1,1]){
  glass(k*22,0,k*Math.PI/2,24,10);
  glass(k*12.1,-12,Math.PI,19.8,8)
 }
 // Ground floor. Recessed entries, stone piers and dark glazed bays.
 function partition(x,z,w,d,y,h,col=frost,layer=L.ashlar){
  solid(x,y,z,w,h,d,col,layer)
 }
 for(const k of [-1,1]){
  partition(k*12.1,-11.84,19.8,.32,0,5.8);
  partition(k*12,11.84,20,.32,0,5.8,ink,L.paint);
  face(k*12,.39,12.01,0,19.8,5.1,6,1,bronze,L.glass,.42);
  partition(k*21.84,3.6,.32,16.8,0,5.8);
  partition(k*21.84,-9.6,.32,4.8,0,5.8);
  face(k*22.01,.48,3.6,k*Math.PI/2,16.3,4.96,5,1,ink,L.glass,.22);
  for(const x of [2.23,8.72,15.11,21.71])partition(k*x,12.08,.43,.47,0,5.8);
  for(const z of [-7.34,-4.68])box(k*21.84,0,z,.42,3.08,.19,bronze,L.metal);
  partition(k*21.84,-6,.32,2.4,3,2.8,ink);
  partition(k*6.9,16.85,.35,.35,0,4.53,bronze,L.metal)
 }
 // Only west service access is open.
 partition(21.84,-6,.32,2.4,0,3,teal,L.paint);
 partition(0,11.84,4,.32,3.72,2.08,ink);
 solid(0,4.46,14.68,16,.48,5.91,ink,L.metal,'metal');
 box(0,4.55,17.66,16,.087,.094,light,L.paint,.71);
 for(const k of [-1,1])box(0,4.398,14.55+k*1.39,13,.075,.14,light,L.paint,.74);
 // Hand-cut capitals on a dark enamel blade. The two hanging rods
 // anchor it to the stone above the entrance.
 function nameplate(z,y,scale){
  B.at(0,s.y+y,z,0,()=>{
   const letters=[
    [[.42,0,.42,1]],[[0,1,.41,0],[.41,0,.82,1]],
    [[.12,0,.12,1],[.12,1,.78,1],[.12,.5,.67,.5],[.12,0,.78,0]],
    [[.1,0,.1,1],[.1,1,.64,1],[.64,1,.8,.84],[.8,.84,.8,.67],[.8,.67,.62,.51],[.62,.51,.1,.51],[.42,.51,.84,0]],
    [[.42,0,.42,1]],[[0,0,.4,1],[.4,1,.82,0],[.16,.37,.66,.37]]
   ];
   for(const [i,strokes] of letters.entries())for(const [x1,y1,x2,y2] of strokes){
    const point=(u,v)=>[scale*(u+i*1.17-3.34),v*scale,0];
    B.beam(point(x1,y1),point(x2,y2),.096*scale,.075*scale,L.paint,light,{em:.67})
   }
  })
 }
 box(0,4.93,17.43,9.55,1.45,.34,ink);
 nameplate(17.65,5.15,1.01);
 box(0,6.32,17.43,9.6,.079,.49,bronze,L.metal);
 // Reception with a slatted oak backdrop and hanging brass pendants.
 solid(11,0,-2,10,1.1,1.08,oak,L.woodTrim,'wood');
 partition(11,-4.51,10,.29,0,4.25,teal,L.paint);
 B.with(1,()=>{
  box(11,1.073,-2,10.21,.095,1.22,frost,L.ashlar);
  box(11,.946,-1.45,10,.055,.061,light,L.paint,.51);
  for(let i=0;i<30;i++)box(6.14+i*.335,.04,-4.28,.083,4.15,.18,oak,L.woodTrim);
  for(const x of [7.7,11,14.3]){
   box(x,1.168,-2,.12,.34,.15,ink);
   box(x,1.38,-2,.73,.43,.079,ink);
   box(x,3.02,-1.89,.035,2.78,.035,bronze);
   B.cyl(x,s.y+2.79,-1.89,.323,.28,10,L.metal,bronze);
   box(x,2.755,-1.89,.38,.057,.38,light,L.paint,.74)
  }
  B.at(11,0,-4.06,0,()=>nameplate(0,1.91,.71));
  box(0,.012,2,4.4,.009,19,0x894f3b,L.carpet);
  for(const k of [-1,1])box(2.04*k,.023,2,.079,.006,19,bronze)
 });
 // Three occupied guest suites opening onto a shared viewing gallery.
 for(const k of [-1,1]){
  partition(k*12.1,-11.84,19.8,.32,64,4.4);
  partition(k*21.84,-2,.32,20,64,4.4);
  partition(k*7.25,3,.25,10,64,4.4,oak,L.woodTrim);
  face(k*22.01,64.3,-2,k*Math.PI/2,19.7,3.86,6,1,ink,L.glass,.28)
 }
 for(const x of [-14.5,0,14.5]){
  for(const k of [-1,1]){
   partition(x+4.17*k,-2,6.14,.26,64,4.4);
   partition(x+5.48*k,8,3.49,.22,64,4.4,teal,L.paint)
  }
  partition(x,-2,2.2,.26,66.6,1.8,oak,L.woodTrim);
  solid(x+4.6,64,2.25,3,.68,3.36,frost,L.cloth);
  partition(x+6.21,2.25,.25,3.5,64,1.47,oak,L.woodTrim);
  solid(x-3.7,64,4.6,3.4,.91,1.25,oak,L.woodTrim,'wood');
  B.with(1,()=>{
   box(x,64.014,3,4.45,.014,7.1,teal,L.carpet);
   for(const d of [-.8,.8])box(x+5.66,64.68,2.25+d,.68,.17,1.29,frost,L.cloth);
   box(x+3.56,64.68,2.25,.82,.12,3.46,0x875443,L.cloth);
   box(x-3.7,64.9,4.6,3.49,.057,1.32,bronze,L.woodTrim);
   box(x-4.76,64.962,4.6,.08,.5,.08,bronze);
   box(x-4.76,65.37,4.6,.45,.38,.45,light,L.cloth,.39);
   for(const k of [-1,1])box(x+3.87*k,64,7.96,.32,4.31,.42,0xd5bc86,L.cloth);
   box(x,68.26,1,.94,.14,.94,light,L.paint,.64)
  })
 }
 // Balcony and the planted roof. The top edge stays below a standing
 // camera. The rooftop lift core covers the notch in the rear parapet.
 for(const h of [64,72]){
  const roof=h===72;
  const rail=(x,z,w,d)=>{
   solid(x,h,z,w,.91,d,teal,L.paint,'metal');
   box(x,h+.91,z,w,.113,d,bronze,L.metal)
  };
  rail(0,11.89,44,.22);
  for(const k of [-1,1]){
   rail(k*21.89,roof?0:10,.22,roof?23.6:3.8);
   if(roof)rail(k*12.1,-11.89,19.8,.22)
  }
 }
 solid(9,72,8.9,7,1,1,oak,L.woodTrim,'wood');
 box(9,73,8.9,7.1,.066,1.15,frost,L.ashlar);
 for(const k of [-1,1]){
  for(const x of [10,16])solid(k*x,72,-6,4.91,1.78,3.91,ink,L.grating,'metal');
  solid(k*17,72,4,1.2,.91,8,bronze,L.woodTrim);
  for(const z of [2,4,6])B.cyl(k*17,s.y+72.91,z,.54,.87,8,L.grass,0x5f7453,{r1:.63})
 }
 // Folded room stationery and the brass stand of a public telescope.
 B.with(1,()=>{
  box(-18.2,64.96,4.6,.67,.027,.46,frost,L.paint,.22);
  for(let i=0;i<4;i++)box(-18.24,64.989,4.47+i*.073,.406,.004,.018,teal);
  B.cyl(6,s.y+73.066,8.9,.21,.07,12,L.metal,bronze);
  B.cyl(6,s.y+73.136,8.9,.061,.325,8,L.metal,ink);
  B.beam([6,s.y+73.51,8.56],[6,s.y+73.42,9.43],.172,.152,L.metal,bronze,{caps:true});
  B.cyl(6,s.y+73.412,8.9,.094,.08,8,L.metal,ink);
  for(const x of [8,11,12]){
   B.cyl(x,s.y+73.07,8.9,.127,.226,8,L.paint,frost,{r1:.78});
   B.cyl(x,s.y+73.295,8.9,.087,.014,8,L.paint,teal)
  }
 });
 s.recon=s.at(6,8.9,73.1);s.desk=s.at(-18.2,4.6,64.99);
 buildLounge(B,C,s,scene,mats);
 buildHotelLift(B,C,s)
}
