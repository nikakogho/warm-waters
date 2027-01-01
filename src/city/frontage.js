import {isShowroom,buildShowroom} from './showroom-shell.js';
import {streetFixtures} from './pavement.js';
import {doorSafeRuns,entryRuns,walkupRoof,walkupMask} from './sadarbazo.js';
import {surveyWalkup} from './sadarbazo-sites.js';
import {StaticMapLayer} from '../world/static-scene.js';
import {planeTree} from './street-trees.js';
import {shopfronts} from './shopfronts.js';
import {spanLights} from './span-lights.js';
import {trim,upperTrim} from './frontage-trim.js';
import {northHome} from './houses-north.js';
import {streetArt} from './street-art.js';
import {front} from '../world/facade.js';
// Real footprint shells on the geographic city routes. OSM coordinates are
// already clipped around the kerbs and authored landmarks by tools/geo/frontage.py.
import {approachFrontage} from './base-frontage.js';
import {buildings,reserves} from '../world/frontage-data.js';
import {gardenReserve} from './foot-courts.js';
import {makeSurvey,roadHeight} from './ribbon.js';
import {Batch,shade} from '../world/batch.js';
import {rng,inside} from '../world/geo.js';
import {along} from './survey-sites.js';
import {L,sizeOf} from '../world/textures.js';
import {pitchedRoof} from './skyblocks.js';
import {wallOpenings,lintel} from './side-routes.js';

const paint=[0xe1c099,0xe3cca9,0xf2dfbf,0xbfc5ba,0xc5d4db,0xd2af9c,0xcac2ae,0xd8ad80];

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
// Follow the grass on either side of the two steep links and open avenue verges.
// No trunks or obstacles in the playable area. Each card follows the grade under
// its own two ends, including the downhill edge of an open corner lot.
function verges(B,geo,height){
 const R=rng(15404),U=[0,1,0],nrm=[U,U,U,U],lots=[];
 const links=geo.lanes.filter(l=>l.label==='Kirile Ukleba'||l.label==='Griboedov South');
 for(const [,,,poly] of buildings){
  const xs=poly.map(q=>q[0]),zs=poly.map(q=>q[1]);
  lots.push([Math.min(...xs)-1,Math.max(...xs)+1,Math.min(...zs)-1,Math.max(...zs)+1,poly])
 }
 function occupied(x,z,margin=1){
  for(const [l,r,t,b,p] of lots){
   if(x<l-margin||x>r+margin||z<t-margin||z>b+margin)continue;
   if(inside(p,x,z))return true;
   const m2=margin*margin;
   for(let i=0;i<p.length;i++){
    const [a,b]=p[i],[c,d]=p[(i+1)%p.length],dx=c-a,dz=d-b;
    const u=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    if((x-a-u*dx)**2+(z-b-u*dz)**2<m2)return true
   }
  }
  return false
 }
 let plants=0;
 const previous=B.kind;
 // Low dressed-stone edging along the outer pavement seam (d=15.08) where open
 // grass meets Rustaveli/Vera sidewalks. Use B.box so all visible faces wind outward on both sides.
 for(const road of geo.roads){
  const length=road.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-road[i][0],z-road[i][1]),0);
  for(const side of [-1,1])for(let at=24;at<length-16;at+=4){
   const a=along(road,at,side*15.08),b=along(road,Math.min(length,at+4),side*15.08);
   if(a[1]>-240&&b[1]>-240)continue;
   const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
   if(geo.distance(a[0],a[1])<14.85||geo.distance(b[0],b[1])<14.85||geo.distance(mid[0],mid[1])<14.85)continue;
   const outA=along(road,at,side*15.7),outB=along(road,Math.min(length,at+4),side*15.7);
   if(geo.distance(outA[0],outA[1])<15.35||geo.distance(outB[0],outB[1])<15.35)continue;
   if(occupied(outA[0],outA[1],.85)||occupied(outB[0],outB[1],.85))continue;
   const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
   if(l<1||l>4.6)continue;
   const ym=(height(a[0],a[1])+height(b[0],b[1]))/2;
   const tone=shade(0xcab99f,.86+.14*R());
   B.at(mid[0],ym,mid[1],Math.atan2(dx,dz),()=>{
    B.box(0,-.04,0,.22,.15,l+.05,L.ashlar,tone,{skip:'b',ao:.82})
   })
  }
 }
 // Cast-iron kerbside litter bins tucked next to avenue benches (exact kerb-edge line, zero obstruction).
 for(const f of streetFixtures(geo.roads,geo.distance)){
  if(f.kind!=='bench')continue;
  const bx=f.x+Math.cos(f.yaw)*1.32,bz=f.z-Math.sin(f.yaw)*1.32;
  if(geo.distance(bx,bz)<13.9||occupied(bx,bz,.5))continue;
  const by=height(bx,bz);
  B.at(bx,by,bz,f.yaw,()=>{
   B.box(0,-.04,0,.2,.14,.2,L.metal,0x223335,{skip:'b'});
   B.box(0,.1,0,.42,.72,.34,L.metal,0x243b3e,{skip:'b'});
   B.box(0,.82,0,.46,.07,.38,L.metal,0xc89d54,{skip:'b'})
  })
 }
 B.kind='cutout';
 const placeTuft=(x,z,shrub)=>{
  const w=shrub?.85:.66,h=shrub?.72+.48*R():.28+.32*R();
  const layer=shrub?L.shrubLeaf:R()<.24?L.flowers:R()<.40?L.weeds:L.blades;
  const color=shade(shrub?0xdde7ba:0xe2dfad,.74+.32*R());
  const start=R()*Math.PI,count=shrub?3:2;
  for(let j=0;j<count;j++){
   const angle=start+j*Math.PI/count,dx=w*Math.cos(angle),dz=w*Math.sin(angle);
   const a=[x-dx,height(x-dx,z-dz)-.085,z-dz],b=[x+dx,height(x+dx,z+dz)-.085,z+dz];
   B.card(a,b,[b[0],b[1]+h,b[2]],[a[0],a[1]+h,a[2]],layer,color,
    {nrm,ao:[.55,.55,1,1],wind:[0,0,.36,.36]})
  }
  plants++
 };
 for(const {points} of links){
  const length=points.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-points[i][0],z-points[i][1]),0);
  for(const side of [-1,1])for(let at=2;at<length;at+=2+R()*2.3){
   const strip=10.9+R()*1.7;
   for(let i=0;i<7;i++){
    const [x,z]=along(points,Math.min(length,at+2.8*R()),side*(strip+R()*(i<4?1:9)));
    if(geo.distance(x,z)<16.25||occupied(x,z))continue;
    placeTuft(x,z,i>=4)
   }
  }
 }
 // Natural roadside grass tufts, wildflowers and low clipped shrubs along open Rustaveli/Vera verges.
 for(const road of geo.roads){
  const length=road.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-road[i][0],z-road[i][1]),0);
  for(const side of [-1,1])for(let at=28;at<length-20;at+=3.4+R()*2.4){
   const base=16.05+R()*3.2;
   for(let c=0;c<2;c++){
    const [x,z]=along(road,Math.min(length-16,at+c*(.9+R()*1.4)),side*(base+(c?R()*1.6:0)));
    if(z>-240||geo.distance(x,z)<16.1||occupied(x,z,1.1))continue;
    if(reserves.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+6))continue;
    placeTuft(x,z,c===0&&R()<.28)
   }
  }
 }
 B.kind=previous;
 return plants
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
     planeTree(B,C,X,y,Z,h,i,height,dx,dz);(geo.crowns??=[]).push([X,y,Z,h])   // leaf-cover.js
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
 const stores=shopfronts(uptown,scene),art=streetArt(height);
 let solid=0,fronts=0,homes=0,planters=0,plinths=0;
 const footprints=approachFrontage(buildings,uptown.bases);
 for(const [seed,n,flags,poly] of footprints){
  const ys=poly.map(([x,z])=>height(x,z)),low=Math.min(...ys)-1;
  const y=Math.max(...ys),top=y+3.2*n,color=paint[seed%paint.length],style=n>6?3:seed%3;
  // The back of a hillside terrace can expose several extra storeys.
  // Sample long edges too, without moving the roof, pavement or colliders.
  let foot=low;
  for(let i=0;i<poly.length;i++){
   const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length];
   const steps=Math.ceil(Math.hypot(u-x,v-z)/8);
   for(let j=1;j<steps;j++)foot=Math.min(foot,height(x+(u-x)*j/steps,z+(v-z)*j/steps)-1);
  }
  const rear=y-3.2*Math.min(31-n,Math.round((y-foot-1)/3.2));
  let near=false;
  const dealer=uptown.survey&&isShowroom(seed,poly);
  const home=northHome(seed,poly),split=top-3.2*(n-1);   // its ground floor is built in houses-north.js
  const core=surveyWalkup(seed,poly,top,height);
  const holes=wallOpenings(seed,poly);   // a covered passage leaves part of the ground floor open
  for(let i=0;i<poly.length;i++){
   if(dealer&&i===3)continue;
   const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length],dx=u-x,dz=v-z,width=Math.hypot(dx,dz);
   const cx=(x+u)/2,cz=(z+v)/2,d=geo.distance(cx,cz);
   if(d<34||geo.distance(x,z)<34)near=true;
   const facing=width>3&&d<34&&geo.distance(cx-dz/width,cz+dx/width)<d-.45;
   const street=facing&&d<23;
   // The shops end at the kerbside row, but several long institutional
   // facades stand behind a lawn. Never bake a shop into the hillside.
   const setback=facing&&!street&&!holes;
   // A level roof may stand more than one floor above a steep side
   // entrance. Step the frontages down the slope, fitting complete
   // storeys to the common roof, with each doorway at pavement height.
   const slope=Math.abs(ys[i]-ys[(i+1)%poly.length]);
   const preferred=street?Math.max(1,Math.min(Math.floor(width/6),Math.ceil(slope/1.25))):1;
   // The core stores a metre offset on the whole face. Keep uphill
   // and downhill neighbours intact when this wall steps with the street.
   const onEdge=core&&i===core.edge;
   const runs=onEdge?doorSafeRuns(width,core.centre,preferred):preferred;
   const doorRun=onEdge?Math.floor(core.centre*runs/width):-1;
   for(let run=0;run<runs;run++){
    const entrance=run===doorRun;
    const a=x+dx*run/runs,b=z+dz*run/runs,f=x+dx*(run+1)/runs,g=z+dz*(run+1)/runs;
    const w=width/runs,mx=(a+f)/2,mz=(b+g)/2;
    const bays=Math.max(1,Math.round(w/3.16)),door=((Math.floor(bays/2)+.5)/bays-.5)/runs;
    // Keep the service wall's lowest windows above the uphill corner.
    // Split the existing wall at the stone base, avoiding overlapping faces.
    const grade=street?0:Math.max(ys[i],ys[(i+1)%poly.length],height(mx,mz));
    // A setback entrance opens directly onto the lawn. The continuous
    // plinth and pilasters on blind walls would cover the actual door.
    const stepped=!entrance&&!home&&(setback||!street&&w>1.9&&geo.local(mx,mz)<26&&(grade>rear+.22||!!(flags&1)));
    const floor=entrance&&setback?core.y:street?height(mx+dx*door,mz+dz*door):stepped?Math.min(grade,top-2.5):rear;
    const base=stepped?floor+.32:foot;
    if(stepped){
     // Keep the downhill stone exposed to the sky, and darken the lip
     // where the same foundation almost disappears into rising ground.
     const rim=y=>.52+.35*Math.min(1,Math.max(0,base-y)/1.4);
     shell.quad([a,foot,b],[f,foot,g],[f,base,g],[a,base,b],L.ashlar,0xb39d82,
      {ao:[.31,.31,rim(ys[(i+1)%poly.length]),rim(ys[i])]});
     plinths++
    }
    const h=top-floor,floors=Math.max(1,Math.round(h/3.2)),bottom=(base-floor)*floors/h;
    const hole=holes?.[i],over=hole&&lintel(top,height(x+dx*(hole[0]+hole[1])/2,z+dz*(hole[0]+hole[1])/2));
    const panels=home?[[0,1,split]]:entrance?entryRuns(w,core.centre-run*w,base,core):hole?[[0,hole[0],base],[hole[0],hole[1],over],[hole[1],1,base]]:[[0,1,base]];
    for(const [s,e,lo] of panels){
     if(e-s<.001)continue;
     const A=[a+(f-a)*s,b+(g-b)*s],D=[a+(f-a)*e,b+(g-b)*e],v=bottom+(lo-base)*floors/h;
     walls.quad([A[0],lo,A[1]],[D[0],lo,D[1]],[D[0],top,D[1]],[A[0],top,A[1]],(w<1.9?4:style)+8*floors,color,{
      ao:street?undefined:[.58,.58,1,1],uv:[bays*s,v,bays*e,v,bays*e,floors,bays*s,floors],em:(seed%255)/255,wind:w/bays/10,streak:(street&&!entrance&&!home?flags|8:stepped?flags&~1:flags)/255
     });
     if(onEdge||home||near&&hole)C.walls('plaster',[A,D],lo===base?low:lo,top,false)
    }
    if(setback&&!entrance&&w>=24&&style!==3){
     // Align stone pilasters with existing bay divisions, preserving
     // the roofline and pavement. All relief shares the stone batch.
     shell.at(mx,floor,mz,-Math.atan2(dz,dx),()=>{
      const stone=0xceba9c,band=(y,rise,depth,c)=>shell.box(0,y,depth/2,w,rise,depth,L.ashlar,c,{skip:'ks',ao:.68});
      band(.27,.16,.24,0xaa9074);
      band(h-.29,.29,.31,stone);
      if(floors>=3)band(h/floors-.13,.14,.17,stone);
      for(let j=3;j<=bays-2;j+=3){
       const x=(j/bays-.5)*w;
       shell.box(x,.42,.055,.37,h-.69,.121,L.ashlar,stone,{skip:'bkt',ao:.62});
       shell.box(x,h-.47,.09,.55,.19,.197,L.ashlar,stone,{skip:'kt'});
       shell.box(x,.428,.088,.51,.29,.183,L.ashlar,0xb49b7d,{skip:'kb'})
      }
     })
    }
    // Keep the spray tags on service walls.
    if(stepped&&!setback&&w>2.6&&style!==3){
     const bare=front(seed%255,w/bays,style);
     B.at(mx,grade,mz,-Math.atan2(dz,dx),()=>{for(let k=0;k<bays;k++)if(bare.blank(k,0))art.tag(B,((k+.5)/bays-.5)*w,seed+i*5+k*7,Math.min(2.7,w/bays))})
    }
    if(home&&street){
     homes++;
     B.with(1,()=>B.at(mx,floor,mz,-Math.atan2(dz,dx),()=>upperTrim(B,w,floors,bays,seed+i,flags&1,h,style,seed%255)))
    }else if(street&&!entrance){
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
     B.with(1,()=>B.at(mx,floor,mz,-Math.atan2(dz,dx),()=>trim(B,w,floors,bays,seed+i,flags&1,h,style,seed%255,stores.draw,art)))
    }
   }
  }
  const layer=n<4?L.terracotta:L.tin,tint=n<4?0xbb775a:0x8a857d;
  if(core){
   walkupRoof(shell,C,core,poly,layer,tint);
   poly.forEach((p,i)=>{if(i!==core.edge)C.walls('plaster',[p,poly[(i+1)%poly.length]],low,top,false)});

   (uptown.walkups??=[]).push(core);solid++;
   continue
  }
  // Leave every playable roof flat. Pitch only the scenic second row.
  if(near||n>5||!pitchedRoof(poly.map(([x,z])=>[x,top,z]),(a,b,c)=>{
   const m=sizeOf(layer);
   shell.tri(a,b,c,layer,tint,{uv:[a,b,c,c].flatMap(([x,,z])=>[x/m,-z/m])});
  }))shell.poly(poly,top,layer,tint);
  if(home)(uptown.northHomes??=[]).push({plan:home,poly,y,top,split,low:foot,color});
  if(near){
   if(!home){
    if(dealer)poly.forEach((p,i)=>{if(i!==3)C.walls('plaster',[p,poly[(i+1)%poly.length]],low,top,false)});
    else if(!holes)C.walls('plaster',poly,low,top);
    else poly.forEach((p,i)=>holes[i]||C.walls('plaster',[p,poly[(i+1)%poly.length]],low,top,false))
   }
   C.poly('plaster',poly,top);solid++
  }
 }
 if(uptown.walkups?.length)uptown.navWhere=walkupMask(uptown.walkups,uptown.navWhere);
 const resident=G.MAP?.city?new StaticMapLayer(scene):scene;
 for(const m of walls.build(resident,mats))m.material=mats.farWall;
 const trees=avenue(shell,C,geo,height);uptown.crowns=[...uptown.crowns||[],...geo.crowns||[]];
 const garden=gardens(shell,geo,height);
 garden.verges=verges(shell,geo,height);
 const suspended=spanLights(shell,height,uptown.streetLamps??[]);
 shell.build(resident,mats);
 uptown.footprintsSurvey=footprints;
 uptown.frontage={blocks:footprints.length,solid,fronts,homes,trees,garden,suspended,planters,plinths,shops:stores.shops,...art.build(resident)};
 if(uptown.survey)buildShowroom(B,C,uptown);
 return uptown.frontage
}
