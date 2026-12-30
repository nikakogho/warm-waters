// An inset stair core. Local +Z faces the pavement. A host cuts the
// entrance in its own facade and calls walkupRoof instead of filling the lid.
// There are no teleporters or off-map floors; the same ramps serve Nav,
// the player Motor and real pursuit. No world registration in this module.
import {Vector2,Vector3,ShapeUtils} from 'three';
import {L,sizeOf} from '../world/textures.js';

const W=2.6,inner=2.4,front=-2.5,rear=-6.1,end=-8.5;
export const coreSize={width:W*2,depth:8.7,door:2.2,lintel:2.4};

export function walkup({id,x,y,z,yaw,roof,side=1,sill=0,spine=3.6}){
 const h=roof-y,levels=Math.round(h/3.2),rise=h/levels;
 if(!(levels>=1&&rise>=2.85&&rise<=3.55))throw Error('Unusable storey height '+id);
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const at=(a,b,u=0)=>new Vector3(x+c*a+s*b,y+u,z-s*a+c*b);
 const local=(X,Z)=>[(X-x)*c-(Z-z)*s,(X-x)*s+(Z-z)*c];
 const contains=(X,Z)=>{
  if(Math.abs(X-x)>11||Math.abs(Z-z)>11)return false;
  const a=(X-x)*c-(Z-z)*s,b=(X-x)*s+(Z-z)*c;
  // Bridge the deepest legal setback (23 m) to the 18 m street mask.
  if(b>=3)return b<9&&Math.abs(a)<=1.8;
  return a>=-W-(side<0?3:0)&&a<=W+(side>0?3:0)&&b>=-8.7&&b<3
 };
 // Inward winding is corrected per triangle by walkupRoof.
 const hole=[[-inner,front],[inner,front],[inner,end],[-inner,end]].map(([a,b])=>{
  const p=at(a,b);return [p.x,p.z]
 });
 const path=[at(0,1.8,-1.4*sill),at(0,-1.25)];
 for(let i=0;i<levels;i++){
  const a=i*rise,b=a+rise*.5;
  path.push(at(-1.18,-1.25,a),at(-1.18,front,a),at(-1.18,rear,b),at(-1.18,-7.25,b),
   at(1.18,-7.25,b),at(1.18,rear,b),at(1.18,front,a+rise),at(1.18,-1.25,a+rise))
 }
 path.push(at(side*4,-1.25,h));
 return {id,x,y,z,yaw,roof,side,sill,spine,levels,rise,at,local,contains,hole,path}
}

// Split only on the door's own wall run, preserving the caller's UV basis.
export function entryRuns(width,centre,low,site){
 const a=(centre-coreSize.door/2)/width,b=(centre+coreSize.door/2)/width;
 if(a<0||b>1)throw Error('Door crosses facade corner '+site.id);
 return [[0,a,low],[a,b,site.y+coreSize.lintel],[b,1,low]]
}

export function walkupRoof(B,C,site,poly,layer=L.concrete,tint=0xa39e95){
 const vec=p=>p.map(([x,z])=>new Vector2(x,z));
 const points=[...poly,...site.hole].map(([x,z])=>[x,site.roof,z]);
 for(const tri of ShapeUtils.triangulateShape(vec(poly),[vec(site.hole)])){
  const [a,b,c]=tri.map(i=>points[i]);
  const up=(b[2]-a[2])*(c[0]-a[0])>(b[0]-a[0])*(c[2]-a[2]);
  const corners=up?[a,b,c]:[a,c,b];
  const m=sizeOf(layer);
  B.tri(...corners,layer,tint,{uv:[...corners,corners[2]].flatMap(([x,,z])=>[x/m,-z/m])});
  C.tri('plaster',...corners)
 }
}

export function buildWalkups(B,C,u){
 for(const core of u.walkups||[])buildSadarbazo(B,C,core)
}

export function buildSadarbazo(B,C,site){
 const {x,y,z,yaw,at,side,levels,rise}=site,h=site.roof-y;
 const stone=0xb6af9f,green=0x527468,cream=0xe2d7b9;
 const block=(a,b,u,w,d,v,l=L.plaster,c=stone,s='stone')=>{
  const p=at(a,b,u);C.box(s,p.x,p.y,p.z,w,v,d,yaw);
  B.box(a,u,b,w,v,d,l,c,{skip:u>0?'':'b',ao:.64,em:1/255})
 };
 const light=(a,b,u,w,v,d,l,c,em=0)=>B.box(a,u,b,w,v,d,l,c,{skip:'',em});
 function flight(k,u){
  const left=k<0,lo=left?front:rear,hi=left?rear:front;
  const top=u+rise/2,steps=Math.round(rise/.36);
  const point=(t,j)=>[k*(j?inner:.075),u+t*rise/2,lo+t*(hi-lo)];
  const world=q=>at(q[0],q[2],q[1]).toArray();
  // A thin slab leaves a full storey free underneath. Keep the floor
  // exactly flush with both landing planes even when the block rotates.
  const corners=[point(0,0),point(0,1),point(1,1),point(1,0)];
  C.quad('stone',...corners.map(world));
  const underside=corners.map(([a,v,b])=>[a,v-.14,b]);
  C.quad('ceiling',...underside.map(world));
  B.quad(...underside,L.concrete,stone);
  for(let i=0;i<steps;i++){
   const t=i/steps,q=(i+1)/steps;
   const a=point(t,0),b=point(t,1),c=point(q,1),d=point(q,0);
   const A=[a[0],d[1],a[2]],D=[b[0],d[1],b[2]];
   B.quad(b,a,A,D,L.concrete,0x847e73,{em:1/255});
   B.quad(D,A,d,c,L.concrete,cream,{em:3/255})
  }
  B.with(2,()=>{
   B.beam([k*.18,u+.9,lo],[k*.18,top+.9,hi],.072,.065,L.woodTrim,0x935439,{caps:true});
   for(const i of [.08,.45,.91])B.beam([k*.075,u+.78+i*rise/2,lo+i*(hi-lo)],[k*.18,u+.9+i*rise/2,lo+i*(hi-lo)],.038,.042,L.metal,0x555453)
  })
 }
 B.at(x,y,z,yaw,()=>{
  block(0,-8.6,0,5.2,.2,h+2.72);
  // Tune the ends to the 1 m nav lattice; avoid a corner-cutting turn.
  block(0,-4.3,0,.15,site.spine,h+2.72,L.paint,green);
  const base=site.sill+.12;
  block(0,-1.25,-base,4.8,2.5,base,L.concrete);
  if(site.sill){
   // A short stoop bridges the vestibule and rising kerb on hillside lots.
   const drop=site.sill*1.4;
   C.quad('stone',...[[-1.18,1.6,-drop],[1.18,1.6,-drop],[1.18,0,0],[-1.18,0,0]].map(q=>at(...q).toArray()));
   for(let i=0;i<4;i++)B.box(0,-drop-.13,(i+.5)*.4,2.36,drop*(1-i/4)+.13,.4,L.ashlar,stone)
  }
  // Close the dead underside of the descending flight on the ground floor.
  block(1.23,front-.1,0,2.34,.2,rise-.14,L.paint,green);
  block(0,-.116,2.4,4.8,.19,h+.32);
  for(const j of [-1,1]){
   block(j*1.75,-.116,0,1.3,.19,2.4);
   if(j!==side)block(j*2.5,-4.3,0,.2,8.6,h+2.72);
   else{
    block(j*2.5,-4.3,0,.2,8.6,h);
    block(j*2.5,-5.54,h,.2,6.12,2.72);
    block(j*2.5,-.15,h,.2,.3,2.72);
    block(j*2.5,-1.39,h+2.37,.2,2.18,.35)
   }
  }
  // The final landing has no further ascending flight. Enclose its drop.
  block(-1.23,front-.09,h,2.34,.18,1.16,L.paint,green);
  block(0,-4.35,h+2.72,5.32,8.84,.16,L.concrete);
  B.with(1,()=>{
   // Recessed street entrance, distinguishable from painted doors nearby.
   for(const j of [-1,1])light(j*1.21,0,0,.218,2.42,.53,L.ashlar,stone);
   light(0,.39,2.44,2.84,.15,1.23,L.metalWorn,green);
   light(0,.25,2.405,.82,.035,.19,L.cloth,0xffefc7,.58);
   light(0,-1.25,h+2.55,.85,.17,.09,L.cloth,cream,.54);
   for(let i=0;i<levels;i++){
    const u=i*rise;
    if(i)block(0,-1.25,u-.14,4.8,2.5,.14,L.concrete);
    block(0,-7.3,u+rise/2-.14,4.8,2.4,.14,L.concrete);
    flight(-1,u);flight(1,u+rise/2);
    if(site.spine<3.6){
     const lip=(3.6-site.spine)/2;
     for(const [b,v] of [[rear+lip/2,u+rise/2],[front-lip/2,u+rise]])
      block(0,b,v-.14,.15,lip,.14,L.concrete)
    }
    B.with(2,()=>{
     // Mail slots at street level and closed apartment doors above.
     for(const j of [-1,1]){
      if(i){
       light(j*2.377,-1.31,u,.046,2.16,1.08,L.woodTrim,j>0?0x845843:green);
       light(j*2.344,-1.31,u+2.14,.085,.085,1.2,L.woodTrim,0x463a30);
       light(j*2.314,-1.67,u+.99,.092,.037,.14,L.metal,0xc4aa78)
      }else for(let r=0;r<4;r++){
       light(j*2.35,-1.33,u+.76+r*.185,.1,.17,1.23,L.metalWorn,green);
       light(j*2.295,-1.33,u+.85+r*.185,.012,.033,.82,L.cloth,0x212e32)
      }
      light(j*2.38,-7.3,u+rise/2,.04,1.1,2.35,L.paint,green)
     }
     light(0,-8.44,u+rise/2+2.08,.68,.18,.12,L.cloth,0xffefd8,.46);
     light(0,-.26,u+2.51,.64,.12,.13,L.cloth,0xffefd8,.44)
    })
   }
  })
 })
}

// Only for earlier layouts. A saved roof position may now be over the
// stair opening or in a headhouse wall. Preserve the open upper landing,
// either side of the exit, and every position clear of the new footprint.
export function resumeWalkup(sites,pos){
 const [X,Y,Z]=pos;
 for(const site of sites||[]){
  if(Math.abs(Y-site.roof)>.25)continue;
  const [x,z]=site.local(X,Z);
  if(Math.abs(x)>W+.32||z< -9.02||z>.32)continue;
  const onLanding=z>front+.32&&z<-.54&&Math.abs(x)<inner-.32;
  const inDoor=x*site.side>0&&z>-2.16&&z<-.62;
  if(onLanding||inDoor)continue;
  return site.at(4*site.side,-1.25,site.roof-site.y+.03).toArray()
 }
 return pos
}
