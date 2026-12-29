import {shopfronts} from './shopfronts.js';
import {spanLights} from './span-lights.js';
import {trim} from './frontage-trim.js';
// Real footprint shells on the geographic city routes. OSM coordinates are
// already clipped around the kerbs and authored landmarks by tools/geo/frontage.py.
import {buildings,reserves} from '../world/frontage-data.js';
import {gardenReserve} from './foot-courts.js';
import {makeSurvey,roadHeight} from './ribbon.js';
import {Batch,shade} from '../world/batch.js';
import {rng} from '../world/geo.js';
import {L} from '../world/textures.js';

const paint=[0xe1c099,0xe3cca9,0xf2dfbf,0xbfc5ba,0xc5d4db,0xd2af9c,0xcac2ae,0xd8ad80];

function planeTree(B,C,X,y,Z,h,i){
 B.lathe(X,y-.2,Z,[[.28,0],[.16,h*.35],[.09,h*.65]],6,L.bark,0xd5ceb7);
 C?.cyl('wood',X,y-.2,Z,.22,h*.55,6);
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

// Two garden plots on Lermontovi. Trunks sit behind the city barrier.
// Street-facing beds consist only of walk-through cutout vegetation.
function gardens(B,geo,height){
 const R=rng(872),reserved=gardenReserve(geo.lines);
 let trees=0,beds=0,minimumDistance=Infinity;
 for(const [a,b,z,side] of [[-799,-749,-342,1],[-901,-879,-336,-1]]){
  for(let x=a+3;x<b;x+=7+R()*3){
   const v=z+side*(32+R()*3);
   const distance=geo.distance(x,v);
   if(distance<36)continue;
   minimumDistance=Math.min(distance,minimumDistance);
   planeTree(B,null,x,height(x,v)-.6,v,8+R()*5,trees++)
  }
  B.kind='cutout';
  const U=[0,1,0],nrm=[U,U,U,U];
  for(let j=0;j<(b-a)*4;j++){
   const x=a+R()*(b-a),d=10+R()*17,v=z+d*side;
   const r=geo.distance(x,v);
   if(r<16.4||r>32)continue;
   const y=height(x,v)-.085,h=.22+R()*.3+(d>22?.33:0);
   const f=R(),layer=f<.24?L.flowers:f<.46?L.weeds:L.blades;
   const color=shade(0xd8dfaa,.72+R()*.32),angle=R()*Math.PI;
   if(reserved(x,v))continue;
   for(const t of [angle,angle+Math.PI/2]){
    const dx=Math.sin(t)*.74,dz=Math.cos(t)*.74;
    B.card([x-dx,y,v-dz],[x+dx,y,v+dz],[x+dx,y+h,v+dz],[x-dx,y+h,v-dz],
     layer,color,{nrm,wind:[0,0,.55,.55]})
   }
   beds++
  }
  B.kind='opaque'
 }
 return {trees,beds,minimumDistance}
}
function avenue(B,C,geo,height){
 // Rows follow the actual avenue. Skip junctions, adjacent streets,
 // protected views and other trees, and never plant on the driving line.
 const R=rng(1705),placed=[];
 // Preserve both approaches to the shops, the garage bay and job boards.
 const keepOpen=[[46,138,499,508,591,780,896,1665,1820,2670,2901],[979]];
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
     planeTree(B,C,X,y,Z,h,i)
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
 const stores=shopfronts(uptown,scene);
 let solid=0,fronts=0,planters=0;
 for(const [seed,n,flags,poly] of buildings){
  const ys=poly.map(([x,z])=>height(x,z)),low=Math.min(...ys)-1;
  const y=Math.max(...ys),top=y+3.2*n,color=paint[seed%paint.length],style=n>6?3:seed%3;
  let near=false;
  for(let i=0;i<poly.length;i++){
   const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length],dx=u-x,dz=v-z,width=Math.hypot(dx,dz);
   const cx=(x+u)/2,cz=(z+v)/2,d=geo.distance(cx,cz);
   if(d<34||geo.distance(x,z)<34)near=true;
   const street=width>3&&d<23&&geo.distance(cx-dz/width,cz+dx/width)<d-.45;
   // A level roof may stand more than one floor above a steep side
   // entrance. Step the frontages down the slope, fitting complete
   // storeys to the common roof, with each doorway at pavement height.
   const slope=Math.abs(ys[i]-ys[(i+1)%poly.length]);
   const runs=street?Math.max(1,Math.min(Math.floor(width/6),Math.ceil(slope/1.25))):1;
   for(let run=0;run<runs;run++){
    const a=x+dx*run/runs,b=z+dz*run/runs,f=x+dx*(run+1)/runs,g=z+dz*(run+1)/runs;
    const w=width/runs,mx=(a+f)/2,mz=(b+g)/2;
    const bays=Math.max(1,Math.round(w/3.16)),door=((Math.floor(bays/2)+.5)/bays-.5)/runs;
    const floor=street?height(mx+dx*door,mz+dz*door):y;
    const h=top-floor,floors=Math.max(1,Math.round(h/3.2)),bottom=(low-floor)*floors/h;
    walls.quad([a,low,b],[f,low,g],[f,top,g],[a,top,b],(w<1.9?4:style)+8*floors,color,{
     uv:[0,bottom,bays,bottom,bays,floors,0,floors],em:(seed%255)/255,wind:w/bays/10,streak:flags/255
    });
    if(street){
     fronts++;
     if(w>5&&seed%3===1&&geo.local(mx,mz)<14){
      const t=.93/w,px=a+t*(f-a)-.55*dz/width,pz=b+t*(g-b)+.55*dx/width;
      if(geo.distance(px,pz)>14){
       B.with(1,()=>{
        const y=height(px,pz),layer=seed%2?L.flowers:L.ivy;
        B.cyl(px,y-.09,pz,.204,.58,7,L.terracotta,0xb46742,{r1:.344});
        B.kind='cutout';
        for(let j=0;j<3;j++){
         const angle=j*Math.PI/3,rx=.45*Math.sin(angle),rz=.45*Math.cos(angle);
         B.card([px-rx,y+.31,pz-rz],[px+rx,y+.31,pz+rz],
          [px+rx,y+1.06,pz+rz],[px-rx,y+1.06,pz-rz],layer,0xe7e7cf)
        }
        B.kind='opaque'
       });
       planters++
      }
     }
     B.with(1,()=>B.at(mx,floor,mz,-Math.atan2(dz,dx),()=>trim(B,w,floors,bays,seed+i,flags&1,h,style,seed%255,stores.draw)))
    }
   }
  }
  shell.poly(poly,top,n<4?L.terracotta:L.tin,n<4?0xbb775a:0x8a857d);
  if(near){C.walls('plaster',poly,low,top);C.poly('plaster',poly,top);solid++}
 }
 for(const m of walls.build(scene,mats))m.material=mats.farWall;
 const trees=avenue(shell,C,geo,height),garden=gardens(shell,geo,height);
 const suspended=spanLights(shell,height,uptown.streetLamps??[]);
 shell.build(scene,mats);
 uptown.footprintsSurvey=buildings;
 uptown.frontage={blocks:buildings.length,solid,fronts,trees,garden,suspended,planters,shops:stores.shops};
 return uptown.frontage
}
