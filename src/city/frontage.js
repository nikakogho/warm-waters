// Real footprint shells on the geographic city routes. OSM coordinates are
// already clipped around the kerbs and authored landmarks by tools/geo/frontage.py.
import {buildings,reserves} from '../world/frontage-data.js';
import {makeSurvey,roadHeight} from './ribbon.js';
import {Batch,shade} from '../world/batch.js';
import {rng} from '../world/geo.js';
import {L} from '../world/textures.js';

const paint=[0xe1c099,0xe3cca9,0xf2dfbf,0xbfc5ba,0xc5d4db,0xd2af9c,0xcac2ae,0xd8ad80];
const fascia=[0x315a60,0x872f2f,0x405e44,0x384964,0x994329,0x865b39];
const stone=0xe2d0ac;

// Front detail goes into the existing 44 m detail cells. Windows, shutters
// and glazing on the always-visible walls use the game's facade shader.
function trim(B,w,n,bays,seed,shops){
 const bay=w/bays,k=fascia[seed%fascia.length],a=w*.5;
 B.box(0,3.07,.09,w,.19,.32,L.ashlar,stone);
 B.box(0,n*3.2-.2,.11,w,.23,.46,L.plaster,stone);
 const door=(Math.floor(bays*.5)+.5)*bay-a;
 B.box(door,.02,.1,Math.min(1.55,bay*.83),2.47,.18,L.door,0x6a5540,{uvw:true});
 B.box(door,2.49,.16,Math.min(1.91,bay*.9),.13,.48,L.ashlar,stone);
 if(shops){
  // Sloping cloth canopy and valance at pedestrian scale.
  for(let i=0;i<bays;i+=2){
   const l=i*bay-a+.14,r=Math.min(a,bay*(i+2)-a)-.14;
   B.quad([l,2.45,1.06],[r,2.45,1.06],[r,2.95,.05],[l,2.95,.05],L.cloth,k);
   B.quad([l,2.25,1.06],[r,2.25,1.06],[r,2.45,1.06],[l,2.45,1.06],L.cloth,k);
   B.quad([l,2.25,1.065],[r,2.25,1.065],[r,2.30,1.065],[l,2.30,1.065],L.cloth,stone)
  }
 }else if(n>1&&seed%3){
  const center=door,l=Math.min(bay*.47,1.42);
  B.box(center,3.16,.58,l*2,.17,1.22,L.woodTrim,k);
  for(const y of [3.52,4.05])B.box(center,y,1.12,l*2,.07,.065,L.woodTrim,k);
  for(let i=-3;i<=3;i++)B.box(center+i*l/3,3.31,1.12,.05,.75,.05,L.woodTrim,k);
  for(const s of [-1,1])B.box(center+l*s,4.05,.58,.06,.07,1.11,L.woodTrim,k)
 }
 if(n>1&&seed%4===0)for(const s of [-1,1]){
  B.box(s*(a-.2),.02,.08,.32,n*3.2-.26,.15,L.ashlar,stone)
 }
}

function avenue(B,C,geo,height){
 // Rows follow the actual avenue. Skip junctions, adjacent streets,
 // protected views and other trees, and never plant on the driving line.
 const R=rng(1705),placed=[];
 // Preserve both approaches to the shops, the garage bay and job boards.
 const keepOpen=[[138,499,508,591,780,896,1665,2670],[979]];
 for(const [route,road] of geo.roads.entries()){
  let at=15,travel=0;
  for(let i=1;i<road.length;i++){
   const [x,z]=road[i-1],[u,v]=road[i],dx=u-x,dz=v-z,d=Math.hypot(dx,dz);
   if(d<.01)continue;
   for(;at<d;at+=z< -850?18:28){
    if(keepOpen[route].some(s=>Math.abs(travel+at-s)<7))continue;
    for(const sign of [-1,1]){
     const X=x+(dx*at+dz*sign*12.95)/d,Z=z+(dz*at-dx*sign*12.95)/d;
     if(Z> -240||geo.distance(X,Z)<12.5||reserves.some(([a,b,r])=>Math.hypot(X-a,Z-b)<r+10)
        ||placed.some(([a,b])=>(X-a)**2+(Z-b)**2<115))continue;
     const y=height(X,Z),h=7+R()*5;
     placed.push([X,Z]);
     B.lathe(X,y-.2,Z,[[.28,0],[.16,h*.35],[.09,h*.65]],6,L.bark,0xd5ceb7);
     C.cyl('wood',X,y-.2,Z,.22,h*.55,6);
     for(let j=0;j<3;j++){
      const angle=j*2.1+i;
      B.beam([X,y+h*.29,Z],[X+Math.cos(angle)*1.62,y+h*.66,Z+Math.sin(angle)*1.62],.14,.14,L.bark,0xc1b7a4)
     }
     B.kind='cutout';
     for(let j=0;j<32;j++){
      const a=j*2.4,q=Math.sin(a),r=Math.cos(a),t=(j+.5)/32,spread=Math.sin(t*Math.PI)*h*.21;
      const X0=X+q*spread,Y=y+h*(.4+t*.54),Z0=Z+r*spread,w=h*.135;
      const up=1.1*t-.15,scale=1/Math.hypot(1,up),n=[q*scale,up*scale,r*scale];
      B.card([X0-r*w,Y-w,Z0+q*w],[X0+r*w,Y-w,Z0-q*w],
        [X0+(r+q*.6)*w,Y+w,Z0+(r*.6-q)*w],[X0+(q*.6-r)*w,Y+w,Z0+(r*.6+q)*w],
        L.plane,shade(0xdceac5,.68+.38*t),{wind:[.1,.1,.55,.55],nrm:[n,n,n,n]})
     }
     B.kind='opaque'
    }
   }
   at-=d;travel+=d
  }
 }
 return placed.length
}

export function buildFrontage(G,B,C,mats,scene,data,uptown){
 const geo=makeSurvey(data),height=(x,z)=>uptown.ground(x,z)??roadHeight(x,z);
 const walls=new Batch({chunk:155,name:'frontage-'}),shell=new Batch({chunk:155,name:'avenue-'});
 let solid=0,fronts=0;
 for(const [seed,n,flags,poly] of buildings){
  const ys=poly.map(([x,z])=>height(x,z)),low=Math.min(...ys)-1;
  const y=Math.max(...ys),top=y+3.2*n,color=paint[seed%paint.length],style=n>6?3:seed%3;
  let near=false;
  for(let i=0;i<poly.length;i++){
   const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length],dx=u-x,dz=v-z,width=Math.hypot(dx,dz);
   const bays=Math.max(1,Math.round(width/3.16)),bottom=(low-y)/3.2;
   const cx=(x+u)/2,cz=(z+v)/2,d=geo.distance(cx,cz);
   if(d<34||geo.distance(x,z)<34)near=true;
   walls.quad([x,low,z],[u,low,v],[u,top,v],[x,top,z],(width<1.9?4:style)+8*n,color,{
    uv:[0,bottom,bays,bottom,bays,n,0,n],em:(seed%255)/255,wind:width/bays/10,streak:flags/255
   });
   if(width>3&&d<28&&geo.distance(cx-dz/width,cz+dx/width)<d-.45){
    fronts++;
    B.with(1,()=>B.at(cx,y,cz,-Math.atan2(dz,dx),()=>trim(B,width,n,bays,seed+i,flags&1)))
   }
  }
  shell.poly(poly,top,n<4?L.terracotta:L.tin,n<4?0xbb775a:0x8a857d);
  if(near){C.walls('plaster',poly,low,top);C.poly('plaster',poly,top);solid++}
 }
 for(const m of walls.build(scene,mats))m.material=mats.farWall;
 const trees=avenue(shell,C,geo,height);
 shell.build(scene,mats);
 uptown.footprintsSurvey=buildings;
 uptown.frontage={blocks:buildings.length,solid,fronts,trees};
 return uptown.frontage
}
