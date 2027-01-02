// Living Tbilisi Boulevard & Lush Multi-LOD Foliage Pass (0 MB new assets).
// Auto-dresses Rustaveli, Freedom Square & Vera storefronts with trade-matched sidewalk vignettes
// (café tables/chairs, wine barrels, flower planters) and populates bare verges, parks & slopes
// with unused multi-LOD scanned foliage already shipped in assets/props/. Purely visual (G.scan).
import {along} from './survey-sites.js';
import {reserves} from '../world/frontage-data.js';
import {rng} from '../world/geo.js';

const R_CAFE=75,R_FOLIAGE=95;
const SHRUBS=['shrub_01','shrub_02','shrub_03','shrub_04','searsia_lucida'];
const GROUND_PLANTS=['fern_02','periwinkle_plant','weed_plant_02','nettle_plant'];
const POTS=['potted_plant_01','potted_plant_02','potted_plant_04','planter_pot_clay'];

export function dressBoulevardAndFoliage(G,u){
 const scan=G?.scan;
 const counts={cafes:0,barrels:0,planters:0,shrubs:0,ferns:0,boulders:0};
 if(!scan?.put||!u?.survey)return counts;

 const R=rng(202706);
 const H=u.ground;
 const put=(id,x,y,z,ry,s,o)=>{
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))return false;
  scan.put(id,x,y,z,ry,s,o);
  return true
 };
 const nearReserve=(x,z,pad=4)=>reserves.some(([a,b,r])=>Math.hypot(x-a,z-b)<r+pad);

 // 1. Trade-matched sidewalk vignettes tucked tight against ground-floor street facades
 // (offset <= 1.25 m from wall so >= 2.2 m clear pedestrian corridor remains open).
 const placed=[];
 const footprints=u.footprintsSurvey||[];
 for(const [seed,n,,poly] of footprints){
  if(n<1||!Array.isArray(poly))continue;
  for(let i=0;i<poly.length;i++){
   const [x0,z0]=poly[i],[x1,z1]=poly[(i+1)%poly.length];
   const dx=x1-x0,dz=z1-z0,width=Math.hypot(dx,dz);
   if(width<7.5)continue;
   const cx=(x0+x1)/2,cz=(z0+z1)/2;
   if(cz>-245)continue;
   const d=u.distance(cx,cz);
   if(d<15.2||d>24.5)continue;
   const nx=-dz/width,nz=dx/width;
   // Outward normal pointing toward road
   if(u.distance(cx+nx,cz+nz)>=d-.45)continue;
   const tx=dx/width,tz=dz/width;
   const ry=Math.atan2(nx,nz);
   // Place vignette at 0.28 along edge (away from centre doorway at 0.5)
   const vx=x0+dx*.26+nx*.92,vz=z0+dz*.26+nz*.92;
   if(u.distance(vx,vz)<13.2||nearReserve(vx,vz,5))continue;
   if(placed.some(([a,b])=>(a-vx)**2+(b-vz)**2<64))continue;

   const trade=(Math.abs(seed*17+i*7))%6;
   const vy=H(vx,vz);
   if(trade===0||trade===3){
    // Tbilisi sidewalk café terrace: table + 2 facing chairs + potted greenery
    if(put('painted_wooden_table',vx,vy,vz,ry,.92,{range:R_CAFE})){
     put('painted_wooden_chair_01',vx-tx*.72,H(vx-tx*.72,vz-tz*.72),vz-tz*.72,ry+Math.PI*.5,.92,{range:R_CAFE});
     put('painted_wooden_chair_01',vx+tx*.72,H(vx+tx*.72,vz+tz*.72),vz+tz*.72,ry-Math.PI*.5,.92,{range:R_CAFE});
     const px=vx+tx*1.35-nx*.35,pz=vz+tz*1.35-nz*.35;
     put(POTS[seed%POTS.length],px,H(px,pz),pz,R()*6.28,.95,{range:R_CAFE});
     if(!u.boulevardCafe)u.boulevardCafe={x:vx,y:vy,z:vz,nx,nz,tx,tz};
     placed.push([vx,vz]);counts.cafes++
    }
   }else if(trade===1){
    // Marani (wine cellar): oak wine barrel pair + vintage crate
    if(put('wine_barrel_01',vx,vy,vz,ry,.92,{range:R_CAFE})){
     const bx=vx+tx*.82,bz=vz+tz*.82;
     put('wine_barrel_01',bx,H(bx,bz),bz,ry+.6,.88,{range:R_CAFE});
     const cx2=vx-tx*.85,cz2=vz-tz*.85;
     put('wooden_crate_01',cx2,H(cx2,cz2),cz2,ry+.15,.85,{range:R_CAFE});
     placed.push([vx,vz]);counts.barrels++
    }
   }else if(trade===2||trade===4){
    // Flower shop / bakery display: planter box + clay pots + wicker basket
    if(put('planter_box_01',vx,vy,vz,ry,.95,{range:R_CAFE})){
     const fx=vx+tx*1.05,fz=vz+tz*1.05;
     put(POTS[(seed+1)%POTS.length],fx,H(fx,fz),fz,R()*6.28,1.05,{range:R_CAFE});
     const bx=vx-tx*.95,bz=vz-tz*.95;
     put(trade===2?'wicker_basket_01':'watering_can_metal_01',bx,H(bx,bz),bz,ry+.4,1.0,{range:R_CAFE});
     placed.push([vx,vz]);counts.planters++
    }
   }else{
    // Bookshop / atelier flank: twin potted plants framing facade
    if(put(POTS[seed%POTS.length],vx,vy,vz,R()*6.28,1.0,{range:R_CAFE})){
     const fx=vx+tx*1.2,fz=vz+tz*1.2;
     put(POTS[(seed+2)%POTS.length],fx,H(fx,fz),fz,R()*6.28,.9,{range:R_CAFE});
     placed.push([vx,vz]);counts.planters++
    }
   }
  }
 }

 // 2. Lush multi-LOD scanned shrubs, ferns & moss boulders along avenue tree verges & parks
 const foliPlaced=[];
 for(const [rIdx,road] of (u.roads||[]).entries()){
  const length=road.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-road[i][0],z-road[i][1]),0);
  const step=rIdx===0?22:26;
  for(let at=26;at<length-20;at+=step){
   for(const side of [-1,1]){
    if(R()<.38)continue;
    const off=15.35+R()*.85;
    const [x,z]=along(road,at,side*off);
    if(z>-225)continue;
    if(u.distance(x,z)<14.8||nearReserve(x,z,3.5))continue;
    if(foliPlaced.some(([a,b])=>(a-x)**2+(b-z)**2<16))continue;
    const y=H(x,z);
    const id=SHRUBS[(Math.floor(R()*SHRUBS.length))%SHRUBS.length];
    const sc=.68+R()*.42;
    if(put(id,x,y-.03,z,R()*6.28,sc,{range:R_FOLIAGE,shadow:false})){
     foliPlaced.push([x,z]);counts.shrubs++;
     // Tuck a fern or periwinkle right at the shrub base for layered Far Cry ground cover
     const fx=x+(R()-.5)*1.1,fz=z+(R()-.5)*1.1;
     if(u.distance(fx,fz)>=14.6){
      const gid=GROUND_PLANTS[Math.floor(R()*GROUND_PLANTS.length)];
      if(put(gid,fx,H(fx,fz)-.02,fz,R()*6.28,.75+R()*.35,{range:R_FOLIAGE-15,shadow:false}))counts.ferns++
     }
    }
   }
  }
 }

 // 3. Dense greenery & natural boulders in Vera Park & hillside green pockets
 const greenPockets=[];
 if(u.parks?.length){
  for(const pk of u.parks)if(Number.isFinite(pk.x)&&Number.isFinite(pk.z))greenPockets.push([pk.x,pk.z,pk.r||26])
 }
 // Also enrich Freedom Square lawn edges & lower slopes near road starts
 if(u.stops?.length){
  const veraStop=u.stops.find(s=>/vera/i.test(s.label));
  if(veraStop)greenPockets.push([veraStop.x-28,veraStop.z,28]);
  const funiStop=u.stops.find(s=>/funicular/i.test(s.label));
  if(funiStop)greenPockets.push([funiStop.x+24,funiStop.z,24])
 }
 for(const [gx,gz,rad] of greenPockets){
  for(let k=0;k<22;k++){
   const ang=R()*6.283,dist=5+Math.sqrt(R())*rad;
   const x=gx+Math.cos(ang)*dist,z=gz+Math.sin(ang)*dist;
   if(u.distance(x,z)<15.5||nearReserve(x,z,4))continue;
   const y=H(x,z);
   if(k%5===0){
    if(put('boulder_01',x,y-.08,z,R()*6.28,.55+R()*.5,{range:R_FOLIAGE}))counts.boulders++
   }else{
    const id=k%2?SHRUBS[k%SHRUBS.length]:GROUND_PLANTS[k%GROUND_PLANTS.length];
    if(put(id,x,y-.03,z,R()*6.28,.75+R()*.55,{range:R_FOLIAGE,shadow:false})){
     if(k%2)counts.shrubs++;else counts.ferns++
    }
   }
  }
 }

 u.boulevardCounts=counts;
 return counts
}
