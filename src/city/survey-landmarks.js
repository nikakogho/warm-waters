import {buildStations} from '../metro/entrances.js';
// Royal Bath offset in metres. Except the column these are street-facing
// facade anchors, not the centroids used to label the geographic atlas.
import {roadHeight} from './ribbon.js';
import {liberty} from './boulevard.js';
import {cityHall,hallCourses,operaFront} from './streetscape.js';
import {L} from '../world/textures.js';
import {archBay} from '../world/arch.js';

const stone=0xf3dbb6,cream=0xffebc6,rose=0xe3b39d,roof=0x476367,iron=0x37424b;
export const sites={
 freedom:[-780.51,-582.49,0],
 cityHall:[-776,-521.5,Math.PI+.052],
 parliament:[-1025,-977,2.0533],
 opera:[-1240,-1413,-.8304],
 park:[-1885,-2259,.2508],
 station:[-1591,-805,1.8763]
};

function arcade(B,n,pitch,h,y,colour,depth){
 for(let j=0;j<n;j++){
  const x=(j-(n-1)/2)*pitch,w=pitch*.72,back=depth+.04;
  archBay(B,(u,v,z)=>[u,v,z+back],x-pitch/2,x+pitch/2,y,y+h,{
   w,b:y+.12,spring:y+h-w*.5-.8,k:1,d:depth,
   lay:L.ashlar,col:colour,back:L.window,backCol:0x6f6965,
   trim:L.ashlar,trimCol:cream,tw:.2
  });
  for(let v=2.5;v<h-w*.5;v+=3)B.box(x,y+v,.09,w,.17,.23,L.ashlar,colour);
  for(const s of [-1,1])B.box(x+s*.16*pitch,y,.09,.12,h-w*.5,.22,L.metal,iron)
 }
}

function lamp(B,x,z){
 B.at(x,0,z,0,()=>{
  B.cyl(0,0,0,.22,.53,8,L.metal,iron);
  B.cyl(0,.5,0,.087,4,8,L.metal,iron);
  for(const s of [-1,1]){
   B.beam([0,3.8,0],[.51*s,4.25,0],.061,.061,L.metal,iron);
   B.cyl(.51*s,4.22,0,.16,.4,6,L.glass,cream,{em:.5});
   B.cyl(.51*s,4.62,0,.21,.17,6,L.metal,roof,{r1:.03})
  }
 })
}

// On approach, the player sees the long sides before the entrance.
// Flat lit glazing costs one quad per bay. Keep the sills in streamed cells.
function sideBays(B,w,h,d,striped,hall){
 const bays=Math.max(3,Math.round(d/4)),n=Math.max(2,Math.round(h/4));
 for(const side of [-1,1])B.at(side*w/2,0,-d/2,side*Math.PI/2,()=>{
  for(let i=0;i<n;i++){
   const y=(i+.5)*h/n;
   B.box(0,y-h/n/2,.04,d,.18,.18,L.ashlar,striped?0x9b4434:cream);
   for(let j=0;j<bays;j++){
    const x=(j+.5)*d/bays-d/2;
    if(hall){
     const r=d/bays*.5;
     for(const dir of [-1,1]){
      hallCourses(B,x+dir*(r+.84)*.5,i*h/n,.032,r-.84,2.82);
      B.box(x+.81*dir,y-1,.08,.12,2.06,.18,L.ashlar,cream,{skip:'bk'})
     }
     B.box(x,y+1,.084,1.91,.146,.26,L.ashlar,cream,{skip:'k'})
    }
    B.quad([x-.74,y-1,.04],[x+.74,y-1,.04],[x+.74,y+1,.04],[x-.74,y+1,.04],L.window,0x788087,{uv:[0,0,1,0,1,1,0,1]});
    B.with(1,()=>B.box(x,y-1.17,.09,1.83,.17,.32,L.ashlar,cream))
   }
  }
  B.box(0,h-.25,.04,d+.25,.3,.32,L.ashlar,cream)
 })
}

// The long wall behind City Hall is the first thing seen of the square from the baths.
function backBays(B,w,h,d){
 const n=14,pitch=w/n;
 B.at(0,0,-d,Math.PI,()=>{
  for(const [y,tall] of [[0,3.3],[3.3,h-3.3]])for(let j=0;j<n;j++){
   const x=(j+.5)*pitch-w/2;
   archBay(B,(u,v,a)=>[u,v,a+.24],x-pitch/2,x+pitch/2,y,y+tall,{w:1.24,b:y+.62,spring:y+tall-1.18,k:1.08,d:.2,n:4,
    lay:L.plaster,col:rose,back:L.window,backCol:0x647488,trim:L.ashlar,trimCol:cream,tw:.14});
   for(const dir of [-1,1])hallCourses(B,x+dir*1.14,y,.251,.72,2.77);
   B.with(1,()=>B.box(x,y+.48,.3,1.6,.14,.26,L.ashlar,cream))
  }
  for(const y of [0,3.2,h-.3])B.box(0,y,.27,w+.3,.24,.36,L.ashlar,cream);
  for(const x of [-w/2+.2,-w/6,w/6,w/2-.2])B.box(x,0,.3,.4,h,.3,L.ashlar,cream)
 })
}

function parliament(B){
 const warm=0xe5c4a0;
 B.box(0,0,-19,109,23,38,L.ashlar,warm,{top:L.tin,topColor:roof});
 B.box(0,22,-26,77,7,24,L.ashlar,warm);
 // Set the ceremonial steps behind the parapet, clear of the pavement.
 // Each course sinks into the grade. The low outer riser is 13 m forward.
 B.box(0,-6,1.8,109,6,3.7,L.ashlar,warm);
 for(let i=0;i<22;i++){
  const edge=13-i*.44;
  B.box(0,-5,edge-.23,77,3.18+i*.167,.46,L.ashlar,i%2?stone:cream)
 }
 B.box(0,-5,1.84,77,6.7,3.68,L.ashlar,cream);
 arcade(B,13,5.4,19.7,1.7,warm,2.7);
 for(const y of [21.4,22,22.8])B.box(0,y,-18,110,.45,42.5,L.ashlar,cream,{skip:''});
 for(const s of [-1,1]){
  B.box(s*44.85,.03,1,19.5,22,4.1,L.ashlar,warm);
  for(let j=0;j<4;j++)for(let k=0;k<5;k++){
   const x=s*(38.1+4.4*j),y=1.3+k*4;
   B.box(x,y,3.1,1.55,2.72,.1,L.window,0x81827c,{uvw:true});
   B.box(x,y-.15,3.17,2.22,.2,.42,L.ashlar,cream)
  }
  for(const z of [5,11])B.at(0,1.35-(z-3.4)*.38,0,0,()=>lamp(B,s*34,z));
  B.box(s*40,-4,6,3,5.4,8,L.ashlar,stone);
  B.box(s*40,1.4,6,3.2,.25,8.2,L.ashlar,cream);
  B.box(s*40,1.65,6,2.8,1.1,7.8,L.leaves,0x496f3a)
 }
}

function station(B){
 B.box(0,0,-8,17,9,16,L.ashlar,rose,{top:L.tin,topColor:roof});
 B.box(0,8.88,-8,18,.41,17.7,L.ashlar,cream,{skip:''});
 arcade(B,3,5.64,7.73,.3,rose,1.6);
 for(const y of [0,7.94,8.48])B.box(0,y,.9,17.65,.3,2,L.ashlar,cream);
 for(const x of [-8,-2.83,2.83,8]){
  B.cyl(x,0,1.85,.33,7.8,10,L.ashlar,cream);
  B.box(x,7.5,1.85,.94,.43,.94,L.ashlar,cream)
 }
 B.tri([-9,9,.93],[9,9,.93],[0,12.9,.93],L.ashlar,rose);
 B.cyl(0,12.7,.89,.08,2,7,L.metal,iron);
 for(const s of [-1,1]){
  B.beam([9.15*s,9.12,.93],[0,13,.93],.42,.82,L.ashlar,cream);
  const a=[9.15*s,9,.93],b=[9.15*s,9,-16.6],c=[0,13,-16.6],d=[0,13,.93];
  B.quad(...(s>0?[a,b,c,d]:[d,c,b,a]),L.tin,roof);
  lamp(B,7*s,4.5)
 }
 // Roundel beneath the central pediment
 for(let i=0;i<16;i++){
  const p=j=>[Math.cos(j*Math.PI/8),10.7+Math.sin(j*Math.PI/8),1];
  B.tri([0,10.7,1],p(i),p(i+1),L.metal,roof);
  B.beam(p(i),p(i+1),.13,.16,L.ashlar,cream)
 }
}

function park(B){
 B.cyl(0,0,0,17,.12,36,L.pavers,cream);
 B.cyl(0,.12,0,7.8,.73,32,L.ashlar,stone);
 B.cyl(0,.85,0,7.3,.19,32,L.grass,0xb5c865);
 for(let i=0;i<11;i++){
  B.at(0,0,0,.46+.53*i,()=>{
   const r=4+2*Math.cos(i*13.7),h=7+3*Math.cos(2.25*i);
   // Irregular clumps of evergreens around the central stone planter.
   for(const [z,base] of [[r,1],[19+(i%4)*1.7,0]]){
    B.cyl(0,base,z,.18,2,7,L.bark,0x795747);
    B.lathe(0,base+1,z,[[0,0],[1.7,.4],[1.2,h*.62],[.56,h*.93],[0,h]],8,L.leaves,i%2?0x527249:0x475d32)
   }
   if(i%2===0){
    for(const x of [-.84,.84])B.box(x,.12,11,.1,.53,.64,L.metal,iron);
    B.box(0,.61,11,2.36,.1,.66,L.planks,0xbb805a);
    B.box(0,.68,10.72,2.36,.53,.09,L.planks,0xbb805a)
   }
  })
 }
 lamp(B,-9,8);lamp(B,9,8)
}

export function buildLandmarks(G,B,C,mats,scene,data,uptown){
 if(uptown?.survey){buildStations(B,C,uptown);uptown.standards=[]}
 const [x,z]=sites.freedom,y=roadHeight(x,z);
 liberty(B,C,y,x,z);
 B.cyl(x,y-.3,z,5.32,.3,32,L.grass,0xa1b661);
 for(const [id,w,h,d] of [['cityHall',42,7,17],['opera',39.2,15,41],['parliament',109,23,38],['station',17,9,16],['park',65,0,40]]){
  const [a,b,angle]=sites[id],cs=Math.cos(angle),sn=Math.sin(angle);
  const grade=roadHeight(a,b);
  const lift=id==='park'?.16:id==='parliament'?1.3:.5;
  const base=grade+lift;
  if(id!=='park')C.box('stone',a-sn*d/2,base-5,b-cs*d/2,w,h+5,d+1,angle);
  B.at(a,base,b,angle,()=>{
   // Extend the visual grade past the edge of the walkable ribbon.
   if(id==='park')B.box(0,-5,-5,w,5,52,L.grass,0x98b56d);
   else {
    B.box(0,-6,-d/2,w+.3,6,d+.6,L.ashlar,stone);
    if(id==='opera')B.box(0,-3,.41,w,3,1.42,L.pavers,stone)
   }
   // Tie each cloth anchor to its roof in exactly the same coordinate frame.
   if(uptown?.survey&&(id==='parliament'||id==='cityHall')){
    const [district,x,y,z,h,scale]=id==='parliament'?['rustaveli',0,23,-1,7.4,1.65]:['liberty',-7,7,-1,5.4,1.14];
    B.box(x,y,z,.8,.45,.8,L.ashlar,cream);
    B.cyl(x,y,z,.074,h,8,L.metal,cream,{r1:.047});
    B.cyl(x,y+h,z,.14,.28,8,L.metal,0xe7b34d,{r1:.02});
    uptown.standards.push({district,x:a+cs*x+sn*z,y:base+y+h-scale,z:b-sn*x+cs*z,yaw:angle+.22,scale})
   }
   if(h)sideBays(B,w,h,d,id==='opera',id==='cityHall');
   if(id==='parliament')parliament(B);
   if(id==='station')station(B);
   if(id==='park')park(B);
   if(id==='cityHall'){
    backBays(B,w,h,d);
    B.box(0,0,-d/2,w,h,d,L.plaster,rose,{top:L.tin,topColor:roof});
    for(const side of [-1,1]){
     B.at(side*17.25,0,0,0,()=>{
      for(const level of [0,3.3]){
       arcade(B,3,2.5,3.28,level,rose,.34);
       for(const m of [-1.25,1.25])hallCourses(B,m,level,.394,.46,2.6)
      }
      for(const y of [0,3.22,6.5])B.box(0,y,.29,7.5,.21,.73,L.ashlar,cream);
      B.box(side*3.6,0,.36,.38,7.24,.42,L.ashlar,cream)
     })
    }
   }
   if(id==='opera'){
    B.box(0,0,-d/2,w,h,d,L.ashlar,0xe6b858,{top:L.tin,topColor:roof});
    B.box(0,h,-d*.55,w*.82,6,d*.6,L.ashlar,0xce9552);
    operaFront(B);
    for(const s of [-1,1])B.at(0,-.8,0,0,()=>lamp(B,s*16,3))
   }
  });
  if(id==='cityHall')cityHall(B,base,a,b,angle)
 }
}
