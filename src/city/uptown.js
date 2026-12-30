import {buildSadarbazo,entryRuns,walkupRoof,resumeWalkup} from './sadarbazo.js';
import {terraceWalkup} from './sadarbazo-sites.js';
import {buildCordon} from './cordon.js';
import {buildFunicular} from './funicular.js';
import {shopCounters} from './shop-sites.js';
// A compressed, authored northern extension. Coordinates in metres relative to Royal Bath.
// Preserve each vertex of the existing northern terrain edge, including non-road cuts.
import * as THREE from 'three';
import {L} from '../world/textures.js';
import {Batch} from '../world/batch.js';
import {plants} from '../world/nature.js';
import {clamp,lerp,rng} from '../world/geo.js';
import {buildBoulevard} from './boulevard.js';
import {buildHill,mastSite} from './hill.js';

const locations={liberty:[-300,-286],rustaveli:[-300,-400],vera:[-300,-523],mast:mastSite,cups:[-352,-220]};
const roads=[
 [[-405,-180],[-405,-232],[-150,-232],[-150,-180]],
 [[-300,-232],[-300,-264],[-288,-277],[-288,-295],[-300,-308],[-300,-538]],
 [[-300,-308],[-312,-295],[-312,-277],[-300,-264]],
 [[-405,-232],[-405,-367],[-150,-367],[-150,-232]],
 [[-405,-286],[-312,-286]], [[-288,-286],[-150,-286]],
 [[-456,-283],[-456,-463],[-150,-463],[-150,-367]],
 [[-405,-367],[-405,-463]], [[-210,-232],[-210,-538],[-300,-538]]
];
function landscape(G,B,C){
 const X0=-525,X1=130,Z0=-580,Z1=-180;
 const seam=Array.from({length:X1-X0+1},(_,i)=>G.heightAt(X0+i,Z1));
 const edge=x=>{const a=clamp(x-X0,0,seam.length-1),i=Math.floor(a);return lerp(seam[i],seam[Math.min(i+1,seam.length-1)],a-i)};
 // A short ramp carries the lanes inland. West of the avenue a second, longer grade
 // turns back south onto the TV mast plateau. No collision-only steps at the joins.
 function yAt(x,z){
  // Courtyard cellar. A sunken lane joins the street and a ramp inside runs
  // back up to the dining room. Both use the same triangles as the nav mesh.
  if(x>=-362&&x<=-343&&z>=-226&&z<=-210)
   return 10-2.4*clamp((x+362)/2)*clamp((-353-x)/4)*clamp((z+226)/6);
  // Western houses sit on a level shoulder; the next 24 m of rise
  // happens on a paved traverse, rather than one sheer grass triangle.
  const shoulder=clamp((-x-365)/5)*1.4+clamp((-x-395)/19)*5.3375;
  const base=x<-414?11*clamp((-x-365)/80):shoulder;
  const summit=lerp(11*clamp((-x-365)/80),30,clamp((z+463)/119));
  const path=lerp(5.6,30,clamp((-z-224)/88));
  const west=lerp(lerp(base,path,clamp((-x-412)/6)),summit,clamp((-x-423)/8));
  const hill=lerp(west,lerp(base,summit,clamp((-x-412)/11)),clamp((-z-316)/16));
  return lerp(edge(x),10+hill,clamp((-180-z)/(x<=-423?30:40)));
 }
 const lines=(first,last,step,extra)=>[...new Set([...Array.from({length:Math.ceil((last-first)/step)},(_,i)=>first+i*step),last,...extra])].sort((a,b)=>a-b);
 const xs=lines(X0,X1,10,[-462,-450,-445,-431,-423,-418,-412,-411,-391,-399,-365,-362,-360,-357,-353,-343,-321,-314,-308,-292,-286,-279,-216,-204,-156,-144]);
 const zs=lines(Z0,-220,10,[-544,-532,-469,-463,-457,-373,-361,-344,-332,-316,-312,-307,-292,-283,-280,-265,-238,-226,-224]);
 const table=new Map();
 function tile(x0,x1,z0,z1){
  const x=(x0+x1)/2,z=(z0+z1)/2,d=Math.abs(x+300);
  const road=(d<8&&z>=-544&&z<=-226)||(d<21&&Math.abs(z+286)<21)||
   (Math.abs(x+456)<6&&z>=-469&&z<=-283)||
   (Math.abs(x+405)<6&&z>=-469)||(Math.abs(x+150)<6&&z>=-469)||
   (Math.abs(x+210)<6&&z>=-544&&z<=-226)||
   (x>-411&&x<-144&&[232,286,367].some(k=>Math.abs(z+k)<6))||
   (x>-462&&x<-144&&Math.abs(z+463)<6)||(x>-300&&x<-204&&Math.abs(z+538)<6);
  const trail=x>-423&&x<-418&&z>=-316&&z<=-220;
  const steep=Math.abs(yAt(x1,z)-yAt(x0,z))>.65*(x1-x0)||Math.abs(yAt(x,z1)-yAt(x,z0))>.65*(z1-z0);
  const bank=x<-411&&steep;
  const green=(x<-414||z<-480&&x<-314||x>-132)&&z<-202;
  const [layer,color]=road?[L.asphalt,0xb1aaa4]:trail?[L.cobble,0xe8d8bf]:bank?[L.rock,0xcab398]:green?[L.grass,0xa4a68a]:[L.pavers,0xd8c9b8];
  const a=[x0,yAt(x0,z1),z1],b=[x1,yAt(x1,z1),z1],c=[x1,yAt(x1,z0),z0],d0=[x0,yAt(x0,z0),z0];
  const house=x>-360&&x<-345&&z>-220&&z<-210;
  B.quad(a,b,c,d0,house?(x<-353?L.ashlar:L.planks):layer,house?0xb89871:color);
  C.quad(road?'asphalt':trail||bank?'stone':green?'grass':'stone',a,b,c,d0);
 }
 for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++)tile(xs[i-1],xs[i],zs[j-1],zs[j]);
 // One metre cells in the short boundary strip are required for the DEM seam.
 for(let x=X0;x<X1;x++)for(let z=-220;z<Z1;z+=10)tile(x,x+1,z,z+10);
 // Interpolate on the same diagonal as the physics triangle. Cache cell lookups.
 function left(list,n){
  let i=0,j=list.length-1;while(j-i>1){const m=(i+j)>>1;if(n>=list[m])i=m;else j=m}return i;
 }
 return (x,z)=>{
  if(x<X0||x>X1||z<Z0||z>Z1)return;
  const key=(Math.floor(x)-X0)*512+Math.floor(z)-Z0;
  let cell=table.get(key);
  if(!cell){
   const i=left(xs,x),j=left(zs,z);
   cell=z>=-220?[Math.floor(x),Math.floor(x)+1,Math.floor(z/10)*10,Math.floor(z/10)*10+10]:[xs[i],xs[i+1],zs[j],zs[j+1]];
   table.set(key,cell);
  }
  const [l,r,n,s]=cell,u=(x-l)/(r-l),v=(s-z)/(s-n);
  return u>v?yAt(l,s)*(1-u)+yAt(r,s)*(u-v)+yAt(r,n)*v:yAt(l,s)*(1-v)+yAt(l,n)*(v-u)+yAt(r,n)*u;
 };
}

// The same shader-generated window bays used on Old Town's skyline. Solid walls,
// cornices, lintels and shop canopies are batched separately from the facade shader.
function terraces(B,C,mats,scene,Y,footprints,walkups){
 const W=new Batch({chunk:132,name:'boulevard-'}),R=rng(153),paint=[0xdfba95,0xf4dfb8,0xb7b9aa,0xcc9e89,0xd2cbb8,0xb3c1c4];
 function block(x,z,w,d,n,solid=true){
  const color=paint[Math.floor(R()*paint.length)],h=n*3.28,style=Math.floor(R()*4);
  // On sloping lots put the first sill above the highest street corner.
  // A masonry plinth and lower windows meet the exposed downhill face.
  const corners=solid?[-1,1].flatMap(i=>[-1,1].map(j=>Y(x+i*w/2,z+j*d/2))):[9];
  const y=Math.max(...corners),low=Math.min(...corners)-.5;
  if(solid)footprints.push([x,z,w,d]);
  const core=solid&&terraceWalkup(x,z,y,w,d,y+h);
  if(core){
   walkups.push(core);
   buildSadarbazo(B,C,core);
   const poly=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>[x+a*w/2,z+b*d/2]);
   walkupRoof(B,C,core,poly,L.tin,0x8c7e73);
  }else{
   if(solid)C.box('plaster',x,low,z,w,h+y-low,d);
   B.box(x,low,z,w+.02,y-low+.18,d+.02,L.ashlar,0xb9a895);
   B.box(x,y+h-.25,z,w+.65,.42,d+.65,L.plaster,0xe6d7bc);
   B.box(x,y+h+.15,z,w,.22,d,L.tin,0x8c7e73);
  }
  B.box(x+w*.26,y+h+(core?0:.37),z-d*.15,1.4,1.5,1.2,L.brick,0xca9b78);
  for(let k=0;k<4;k++){
   const width=k%2?d:w,depth=k%2?w:d,nb=Math.max(2,Math.round(width/3.2)),a=width/2,f=depth/2;
   const yaw=k*Math.PI/2,em=R();
   const panels=core&&k===core.edge?entryRuns(width,core.centre,y,core):[[0,1,y]];
   W.at(x,y,z,yaw,()=>{
    for(const [u,v,lo] of panels){
     const l=u*width-a,r=v*width-a;
     W.quad([l,lo-y,f],[r,lo-y,f],[r,h,f],[l,h,f],style+8*n,color,
      {uv:[u*nb,(lo-y)/3.28,v*nb,(lo-y)/3.28,v*nb,n,u*nb,n],em,wind:width/nb/10,streak:1.5/255});
     if(core){
      const world=m=>[x+m*Math.cos(yaw)+f*Math.sin(yaw),z-m*Math.sin(yaw)+f*Math.cos(yaw)];
      C.walls('plaster',[world(l),world(r)],lo===y?low:lo,y+h,false)
     }
    }
   });
   if(solid)B.with(1,()=>B.at(x,y,z,k*Math.PI/2,()=>{
    B.box(0,3.2,f,width+.24,.18,.34,L.plaster,0xefe0c8);
    if(x===-383||z===-213){
     for(let floor=1;floor<n;floor++){
      const v=floor*3.28;
      B.box(0,v-.03,f,width,.09,.14,L.plaster,0xc6bda9);
      for(let i=0;i<nb;i++){
       const pos=(i+.5)*width/nb-a;
       B.box(pos,v+.6,f,1.63,.11,.36,L.ashlar,0xd9c7a6)
      }
     }
     for(const side of [-1,1])B.cyl(side*(a-.24),.04,f+.09,.06,h-.18,6,L.metal,0x65615b);
     if(x===-383&&k===3){
      // Domestic entries sit at pedestrian eye height along the west road.
      B.box(0,.08,f+.13,1.35,2.36,.23,L.door,0x70523d,{uvw:true});
      B.box(0,2.42,f+.24,1.65,.17,.5,L.ashlar,0xe4cda6);
      B.box(0,.0,f+.16,1.7,.16,.58,L.ashlar,0xc2b49d)
     }
    }
    if(R()<.55)B.box(0,2.9,f+.58,width*.63,.19,1.16,L.cloth,R()<.5?0x965348:0x42756d,{skip:''});
   }));
  }
 }
 for(const [x,w] of [[-383,24],[-228,14],[-180,34],[-110,47],[-45,54],[30,52],[91,44]]){
  for(const [a,b] of [[-451,-380],[-354,-299],[-273,-245],[-525,-478]]){
   if(x===-383&&a===-525)continue;
   const count=Math.ceil((b-a)/26),step=(b-a)/count;
   for(let i=0;i<count;i++)block(x,a+(i+.5)*step,w,step-1.7,2+Math.floor(R()*4));
  }
 }
 // The two streets beyond the locked gates continue past the last row.
 for(let x=-470;x<110;x+=29){
  const gate=x===-296||x===-209;
  block(x,gate?-588:-563,26,17,3+Math.floor(R()*5),!gate)
 }
 for(const x of [-273,-238])block(x,-506,26,38,4);
 for(let z=-609;z>-725;z-=37)for(let x=-595;x<220;x+=36)block(x,z,26,23,3+Math.floor(R()*8),false);
 // Neighbours leave the lane and rear footpath open on either side of the courtyard.
 for(const [x,w,n] of [[-384,20,2],[-368,10,3],[-335,12,2],[-319,15,3],[-288,27,2],[-259,20,3],[-232,18,2],[-192,14,2],[-172,17,3]])
  block(x,-213,w,16,n);
 for(const m of W.build(scene,mats))m.material=mats.farWall;
}
function courtyard(B,C,Y){
 const x=-352,y=Y(x,-220),z=-215;
 function wall(i,j,w,h,d,l,c){
  B.box(x+i,y-2.9,z+j,w,h+2.9,d,l,c);
  C.box('plaster',x+i,y-2.9,z+j,w,h+2.9,d);
 }
 const plaster=0xe3bb96,oak=0x805036,teal=0x41726c;
 // Ground floor, two open street doors and a closed upper floor.
 wall(0,5.34,15,3,.32,L.plasterWorn,plaster);
 for(const s of [-1,1])wall(7.34*s,1,.32,3,9,L.plasterWorn,plaster);
 for(const [l,r] of [[-7.5,-6.96],[-4.98,-1.1],[1.1,7.5]])wall((l+r)/2,-3.34,r-l,3,.32,L.plasterWorn,plaster);
 B.box(x,y+3,z+1,15,3.6,9,L.plasterWorn,plaster,{skip:''});
 C.box('plaster',x,y+3,z+1,15,3.6,9);
 B.box(x-6,y+.14,z-3.34,2.08,2.9,.35,L.brick,plaster,{skip:''});
 C.box('brick',x-6,y+.14,z-3.34,2.08,2.9,.35);
 B.box(x,y+2.54,z-3.34,2.22,.46,.35,L.woodTrim,oak,{skip:''});
 // Table, cover, two small cups and a lamp. Leave the ledger surface free.
 B.box(-351,10.71,-213.9,1.9,.09,1,L.planks,oak,{skip:''});
 C.box('wood',-351,10,-213.9,1.9,.8,1);
 for(const s of [-1,1]){
  for(const t of [-1,1])B.box(-351+s*.81,10,-213.9+t*.38,.085,.72,.085,L.woodTrim,oak);
  B.cyl(-351+s*.7,10.8,-213.88,.1,.115,10,L.paint,0xf4e5c8);
  B.cyl(-351+s*.7,10.916,-213.88,.08,.008,10,L.paint,0x4e2412);
 }
 B.box(-349.2,10.01,-213.5,6.3,.025,5.8,L.carpet,0xb67765);
 for(const [u,v,w] of [[-351,12.42,-213.9],[-357.9,9.96,-212.4]]){
  B.cyl(u,v,w,.022,13-v,5,L.metal,0x24232b);
  B.cyl(u,v-.04,w,.32,.17,10,L.metal,0x884a28,{r1:.092});
  B.cyl(u,v-.19,w,.12,.14,10,L.glass,0xffd795,{em:1});
 }
 // Shelves, storing jars, tracks of the service ramp and a crate for the duplicate receipt.
 B.box(-357.8,7.6,-211.3,1.2,.86,.83,L.planks,0xbc8e54);
 C.box('wood',-357.8,7.6,-211.3,1.2,.86,.83);
 for(const s of [-1,1])B.box(-357.8+s*.48,7.6,-211.3,.08,.855,.865,L.metalWorn,0x5c5950);
 for(let i=0;i<3;i++){
  B.box(-347.5,10.75+i*.55,-210.15,4.5,.08,.55,L.woodTrim,oak,{skip:''});
  for(let j=0;j<8;j++){
   const px=-349.3+j*.51,v=10.83+i*.55;
   B.cyl(px,v,-210.18,.145,.31,8,L.glass,[0xa55f36,0xa88749,0x556443][(j+i)%3]);
   B.cyl(px,v+.31,-210.18,.15,.04,8,L.metal,0xdaab5e);
  }
 }
 for(let k=0;k<12;k++){
  const u=-357+k/3;
  B.box(u,7.6+k*.2,-215.45,.3,.047,2.12,L.woodTrim,0xab8562);
 }
 // A handrail helps identify the lower passage from the kitchen.
 for(const side of [-1,1]){
  const w=-215.45+1.18*side;
  B.beam([-357,8.51,w],[-353,10.91,w],.084,.084,L.woodTrim,teal);
  for(let k=0;k<=4;k++)B.box(-357+k,7.6+k*.6,w,.072,.92,.072,L.woodTrim,teal);
 }

 for(const i of [-8,8])wall(i,-4,.5,2.5,11,L.ashlar,0xceb39b);
 B.at(x,y,z,Math.PI,()=>{
  B.box(0,6.56,-1,16,.44,10,L.terracotta,0x955441);
  for(const side of [-1,1]){
   B.box(1.14*side,0,3.53,.135,2.63,.26,L.woodTrim,teal);
   B.box(6+side*1.015,-2.4,3.55,.14,2.64,.22,L.woodTrim,teal);
  }
  B.box(0,2.57,3.55,1.94,.2,.32,L.plaster,0xffe8cd);
  for(const i of [-5,-2.6,0,2.6,5]){
   for(const j of [0,1])if(i||j)B.box(i,1+j*3,3.55,1.2,1.68,.12,L.window,0x627671,{uvw:true});
   B.box(i,3.14,4.7,.14,3.5,.14,L.woodTrim,0x41726c);
  }
  B.box(0,3,4.18,13,.19,1.56,L.planks,0x866346);
  B.box(0,4.1,4.8,13,.1,.1,L.woodTrim,0x2e5653);
  for(let i=-6;i<=6;i+=.25)B.box(i,3.19,4.8,.048,.93,.06,L.woodTrim,0x346e69);
  B.box(0,6.44,4.3,13.6,.19,1.6,L.tin,0x937166);
  B.box(-1.18,2,3.65,.24,.44,.28,L.glass,0xffc578,{em:1});
 });
}
function streets(G,B,C,scene,Y,streetLamps){
 const R=rng(692),{plane,cypress,shrub}=plants({ground:Y,scan:G.scan},B,C,R);
 // Keep a lane on each sidewalk clear for ambient pedestrians.
 const white=0xf9ecc3,iron=0x2e3939;
 function lamp(x,z){
  const y=Y(x,z);
  streetLamps.push([x,y+4.7,z]);
  B.lathe(x,y,z,[[.2,0],[.2,.3],[.1,.52],[.065,4.34],[.2,4.46]],7,L.metal,iron);
  B.cyl(x,y+4.45,z,.19,.5,6,L.glass,0xffdfa5,{r1:.27,em:.92});
  B.cyl(x,y+4.95,z,.37,.28,6,L.metal,iron,{r1:.026});
  C.cyl('metal',x,y,z,.11,4.9,5);
 }
 function bench(x,z){
  const y=Y(x,z);
  for(let i=-2;i<=2;i++)B.box(x+i*.11,y+.43,z,.096,.07,2.2,L.woodTrim,0xb07e56);
  for(let i=0;i<3;i++)B.box(x-.27,y+.63+i*.13,z,.07,.11,2.2,L.woodTrim,0x976748);
  for(const s of [-1,1]){
   B.box(x,y,z+s*.82,.55,.45,.08,L.metal,iron);
   B.box(x-.27,y+.43,z+s*.82,.08,.56,.08,L.metal,iron);
  }
  C.box('wood',x,y,z,.62,.82,2.2);
 }
 for(const x of [-312,-288])for(let z=-526;z<=-246;z+=12){
  if([286,321,349,367,400,424,463,538].some(t=>Math.abs(z+t)<7))continue;
  if(z%24===-22)lamp(x,z);else plane(x,z,10+R()*3);
 }
 for(const x of [-388,-364,-340,-316,-299,-254,-228,-182]){
  plane(x,-223,8+R()*5);
  shrub(x+1.2,-223,.7);
 }
 for(const [x,z] of [[-343,-222],[-361,-221],[-365,-225],[-334,-224],[-370,-223]])lamp(x,z);
 // Human-scale landmarks along the uphill pedestrian route. The central
 // four metres of the path stay clear, including the two end landings.
 for(let z=-312;z<=-224;z+=4){
  const x=-418.3,y=Y(x,z);
  if(z<-224){
   const edge=Y(x,z+4);
   B.beam([x,y+.95,z],[x,edge+.95,z+4],.085,.1,L.metal,iron);
   B.beam([x,y+.5,z],[x,edge+.5,z+4],.045,.04,L.metal,iron)
  }
  B.box(x,y-.25,z,.1,1.25,.1,L.metal,iron);
  C.box('metal',x,y-.25,z,.1,1.25,.1);
  if(z%16===0)lamp(-422.62,z)
 }
 for(let z=-218;z>-322;z-=8){
  const x=-414.35;
  if(z>-306&&z<-225)cypress(x,z,7+R()*4);
  shrub(x+.7,z,.67);
  if(z>-300)plane(-426,z,7+R()*3)
 }
 for(let z=-250;z>-453;z-=13){
  if(Math.abs(z+367)<11||Math.abs(z+286)<10)continue;
  plane(-397,z,8+R()*4);
  lamp(-412,z-3);
 }
 // Vera lawns and a paved walk around the fountain.
 for(let i=0;i<48;i++){
  const x=-393+R()*69,z=-545+R()*66;
  if(Math.abs(x+351)<15||Math.abs(z+516)<5)continue;
  if(i%4)cypress(x,z,7+R()*6);else plane(x,z,11);
  shrub(x+1,z,.66);
 }
 const y=Y(-351,-516);
 B.cyl(-351,y,-516,6,.5,24,L.ashlar,0xebd5ac);
 B.cyl(-351,y+.51,-516,5.55,.02,24,L.glass,0x34727a);
 B.lathe(-351,y,-516,[[1.5,.5],[.55,1.4],[.55,2.5],[2,2.92],[2,3.05],[.22,3.09],[.04,4.1]],18,L.ashlar,0xd9ccb7);
 C.cyl('stone',-351,y,-516,6,.52,16);C.cyl('stone',-351,y,-516,.9,3,8);
 for(const z of [-504,-528]){bench(-339,z);lamp(-342,z);bench(-362,z);lamp(-365,z)}
 for(const x of [-351,-329])for(const z of [-490,-504,-528,-541])shrub(x,z,.68);
 B.box(-333,10,-516,38,.025,4,L.pavers,0xe6d9c0);
 for(let z=-542;z<=-240;z+=13){
  if([286,367,463].some(v=>Math.abs(z+v)<8))continue;
  plane(-141,z,9+R()*5);
 }
 // Lane markings and pedestrian crossings. Paint only, not a second physical floor.
 B.with(1,()=>{
  const bar=(x,z,w,d,color=white)=>B.box(x,10.025,z,w,.009,d,L.paint,color);
  for(let z=-534;z<=-244;z+=6){
   if([232,286,367,463,538].some(t=>Math.abs(z+t)<(t===286?25:10)))continue;
   for(const i of [-4,4])bar(-300+i,z,.12,2.7);
   for(const i of [-.14,.14])bar(-300+i,z,.088,5.98,0xe4b651);
  }
  for(const z of [-477,-449,-380,-354,-311,-261])for(let i=0;i<16;i++)bar(-307.5+i,z,.54,3.4);
  for(const z of [-232,-286,-367,-463])for(let x=-359;x<-160;x+=6){
   if([300,210].some(t=>Math.abs(x+t)<(t===300?23:10)))continue;
   bar(x,z,2.8,.13);
  }
 });
 function sign(x,z,angle,ka,en){
  const y=Y(x,z),canvas=document.createElement('canvas');canvas.width=512;canvas.height=144;
  const p=canvas.getContext('2d');
  p.fillStyle='#f3ebde';p.fillRect(0,0,512,144);p.fillStyle='#154b56';p.fillRect(6,6,500,132);
  p.fillStyle='#f5ebd4';p.textAlign='center';p.font='bold 48px sans-serif';p.fillText(ka,256,62,470);
  p.font='bold 43px sans-serif';p.fillText(en,256,115,470);
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(4.5,1.26),new THREE.MeshStandardMaterial({map:t,roughness:.66}));
  plate.position.set(x+Math.sin(angle)*.09,y+3.2,z+Math.cos(angle)*.09);plate.rotation.y=angle;scene.add(plate);
  B.box(x,y+2.55,z,4.6,1.32,.14,L.metal,iron,{ry:angle});
  B.cyl(x,y,z,.087,3,7,L.metal,0x777268);C.cyl('metal',x,y,z,.09,3,6);
 }
 sign(-397,-223,0,'თავისუფლების მოედანი →','Liberty Square →');
 sign(-142,-222,0,'← ძველი ქალაქი','← Old Town');
 sign(-309,-247,0,'რუსთაველის გამზირი ↑','Rustaveli Avenue ↑');
 sign(-288,-339,0,'ვერის პარკი ↑','Vera Park ↑');
 sign(-311,-454,0,'← მთაწმინდა','← Mtatsminda');
 sign(-288,-318,Math.PI,'აბანოთუბანი ↑','Baths ↑');
 sign(-350,-240,-Math.PI/2,'აბანოთუბანი ↑','Baths ↑');
}

// City saves before layout 2 can be standing in midair after moving the
// tower. Preserve the exact spot on the corresponding deck, including its
// rail. Keep all regular ground saves except those inside new supports.
function resumePosition(pos,version=1){
 if(version!==1)return pos;
 const [x,y,z]=pos,[X,Z]=mastSite,u=x+456,v=z+265;
 for(const [h,r] of [[63,9],[86,8],[110,7]]){
  if(Math.abs(y-h)<1.3&&Math.max(Math.abs(u),Math.abs(v))<r+.5)return [X+u,y,Z+v];
 }
 if(Math.abs(y-40)<.3&&(Math.hypot(x-X,z-Z)<3.85||
   (Math.abs(x-(X+19))<4.35&&Math.abs(z-(Z-25))<4.35)))return [X+10,40,Z+4];
 return pos;
}

export function buildUptown(G,B,C,mats,scene){
 const ground=landscape(G,B,C);
 const footprints=[[-352,-214,15,9],[-337,-258,22,35],[-261,-258,25,35],[-340,-330,29,53],[-264,-330,21,53],[-334,-415,31,72],[-268,-399,28,39],[-269,-437,26,31]];
 const walkups=[];
 terraces(B,C,mats,scene,ground,footprints,walkups);
 const streetLamps=[];
 streets(G,B,C,scene,ground,streetLamps);
 courtyard(B,C,ground);
 shopCounters(C,ground);
 buildCordon(B,C,ground,scene);
 buildBoulevard(G,B,C,mats,scene,ground);
 const fair=buildHill(G,B,C,mats,scene,ground);
 buildFunicular(B,C,ground);
 return {layoutVersion:3,walkups,
  resumePosition:(pos,version)=>resumePosition(version>=3?pos:resumeWalkup(walkups,pos),version),
  ground,streetLamps,colliders:[],locations,roads,footprints,update(dt){fair?.spin?.(dt)}};
}
