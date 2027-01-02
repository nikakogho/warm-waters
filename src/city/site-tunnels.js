// Local metres, looking from the public apron. Each gallery starts at the
// front wall and ends in the works room. Only the last leg is shared.
import {L} from '../world/textures.js';

const works={
 base:{
  baths:[[-33,32],[-47,32]],
  stairs:[[-24,43],[-39,43],[-39,4],[-47,4]],
  liberty:[[-14,15],[-32,15],[-32,29],[-47,29]],
  rustaveli:[[-36,35],[-21,35],[-21,-7],[-47,-7]],
  vera:[[-29,41],[-47,41],[-47,24],[-35,24],[-35,9],[-47,9]],
  mast:[[-18,45],[-41,45],[-41,19],[-26,19],[-26,-10],[-47,-10]]
 },
 prison:{
  baths:[[-14,20],[-27,20]],
  stairs:[[-10,22],[-20,22],[-20,9],[-27,9]],
  liberty:[[-20,12],[-11,12],[-11,4],[-27,4]],
  rustaveli:[[-12,24],[-27,24],[-27,16],[-19,16],[-19,5],[-27,5]],
  vera:[[-16,7],[-27,7]],
  mast:[[-8,22],[-25,22],[-25,13],[-15,13],[-15,5],[-27,5]]
 }
};
const obstacles={
  base:{
   baths:[[-33,42],[-47,17]],
   stairs:[[-39,34,1],[-39,28,-1],[-39,22,1]],
   liberty:[[-14,39,-1],[-32,22]],
   rustaveli:[[-21,29],[-21,18,1],[-21,2]],
   vera:[[-47,36,1],[-35,17,-1],[-47,-4]],
   mast:[[-41,31],[-26,11,-1],[-26,4,1],[-26,-4]]
  },
  prison:{
   baths:[[-14,26],[-27,13,-1]],
   stairs:[[-20,18,-1],[-20,13,1]],
   liberty:[[-20,24,1],[-20,18]],
   rustaveli:[[-27,20,1],[-19,10]],
   vera:[[-16,26],[-16,19,1],[-16,14,-1]],
   mast:[[-25,18],[-15,9]]
  }
 };
const floor=-4.4,soffit=-1.8,amber=0xe2ab42,iron=0x474644;
const lining={
 baths:[L.brick,0x995944],stairs:[L.ashlar,0x9d8570],liberty:[L.concrete,0x627980],
 rustaveli:[L.brick,0x90694e],vera:[L.plasterWorn,0x617969],mast:[L.metalWorn,0x95704e]
};
const cuts=xs=>[...new Set(xs)].sort((a,b)=>a-b);

export function tunnelPlan(s,kind){
 const base=kind==='base',half=base?56:32,route=works[kind][s.id];
 const start=[route[0][0],half-1],end=base?[-47,-25]:[-27,-14];
 const path=[start,...route,end],obstructions=obstacles[kind][s.id],walk=[start];
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],dir=Math.sign(v-z);
  const gates=obstructions.filter(([a,b])=>a===x&&x===u&&(b-z)*(b-v)<0);
  for(const [,b,k] of gates.sort((a,b)=>(a[1]-b[1])*dir)){
   const lane=x-(k||0)*.78;
   walk.push([lane,b-dir*1.3],[lane,b+dir*1.3])
  }
  walk.push(path[i])
 }
 return {half,start,end,path,walk,obstructions}
}

// Keep the deck a single thickness-free surface. Splitting only at the
// shafts avoids extra walls through rooms below, or false navigation floors.
export function buildSiteTunnel(B,C,s,kind,G){
 const {half,start,end,path,obstructions}=tunnelPlan(s,kind),[stone,tint]=lining[s.id];
 const openings=[{x:start[0],z:start[1],r:.62,n:-1},{x:end[0],z:end[1],r:1,n:1}];
 const inHole=(x,z)=>openings.some(h=>Math.abs(x-h.x)<1&&Math.abs(z-h.z)<h.r);
 const pt=(x,z,h)=>s.at(x,z,h).toArray();
 function face(points,layer,color,surface='stone'){
  B.quad(...points,layer,color);
  C.quad(surface,...points)
 }
 function plane(a,b,c,d,y,layer,color,up=true){
  const p=[pt(a,d,y),pt(b,d,y),pt(b,c,y),pt(a,c,y)];
  face(up?p:p.reverse(),layer,color,up?'stone':'ceiling')
 }
 function box(x,z,h,w,k,d,layer,col,solid=false,em=0){
  const p=s.at(x,z,h);
  B.box(p.x,p.y,p.z,w,k,d,layer,col,{ry:s.yaw,em,skip:'',ao:.6});
  // Flush duct and baffle tops share the soffit's non-walkable surface.
  // Float32 rounding otherwise makes a 1.8 m void appear tall enough for AI.
  if(solid)C.box(Math.abs(h+k-soffit)<.001?'ceiling':'metal',p.x,p.y,p.z,w,k,d,s.yaw)
 }
 const deck=cuts([-half,half,...openings.flatMap(({z,r})=>[z-r,z+r])]);
 for(let i=1;i<deck.length;i++){
  const c=deck[i-1],d=deck[i],hole=openings.find(h=>Math.abs((c+d)/2-h.z)<h.r);
  for(const [a,b] of hole?[[-half,hole.x-1],[hole.x+1,half]]:[[-half,half]])
   plane(a,b,c,d,0,L.concrete,kind==='base'?0x979787:0xa39c8c)
 }

 // Form a union of rectangular runs. Shared edges are open at every
 // elbow. Both shafts continue through the soffit to the deck above.
 const runs=path.slice(1).map(([x,z],i)=>{
  const [u,v]=path[i];
  return [Math.min(x,u)-1.4,Math.max(x,u)+1.4,Math.min(z,v)-1.4,Math.min(half-.1,Math.max(z,v)+1.4)]
 });
 const breachX=kind==='prison'&&s.id==='liberty'?-20:kind==='base'&&s.id==='vera'?-29:null;
 const xs=cuts([...runs.flatMap(([a,b])=>[a,b]),...openings.flatMap(({x})=>[x-1,x+1])]);
 const zs=cuts([...runs.flatMap(([,,c,d])=>[c,d]),...openings.flatMap(({z,r})=>[z-r,z+r])]);
 const inside=(x,z)=>runs.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d);
 function wall(a,c,b,d,lo,hi){
  face([pt(a,c,lo),pt(b,d,lo),pt(b,d,hi),pt(a,c,hi)],stone,tint)
 }
 for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
  const a=xs[i-1],b=xs[i],c=zs[j-1],d=zs[j],x=(a+b)/2,z=(c+d)/2;
  if(!inside(x,z))continue;
  plane(a,b,c,d,floor,L.concrete,0x827966);
  if(!inHole(x,z))plane(a,b,c,d,soffit,L.concrete,0x77695c,false);
  if(!inside(a-.01,z))wall(a,d,a,c,floor,soffit);
  if(!inside(b+.01,z))wall(b,c,b,d,floor,soffit);
  if(!inside(x,c-.01))wall(a,c,b,c,floor,soffit);
  if(!inside(x,d+.01)&&!(breachX!==null&&Math.abs(d-(half-.1))<.01&&x>breachX-1.4&&x<breachX+1.4))wall(b,d,a,d,floor,soffit)
 }
 const climbs=[];
 for(const {x,z,r,n} of openings){
  wall(x-1,z+r,x-1,z-r,soffit,0);wall(x+1,z-r,x+1,z+r,soffit,0);
  wall(x-1,z-r,x+1,z-r,soffit,0);wall(x+1,z+r,x-1,z+r,soffit,0);
  const edge=z-r*n,rung=edge+.15*n;
  const ladder={tunnel:kind+'-'+s.id,surface:'metal',normal:s.at(x,z+n).sub(s.at(x,z)),
   bottom:s.at(x,z,floor),top:s.at(x,edge-.6*n),hold:s.at(x,rung+.42*n,floor),
   rungs:{first:s.at(x,rung,floor+.32),step:.32,end:s.y+.82}};
  climbs.push(ladder);
  G?.climbs?.push(ladder);
  for(const k of [-1,1]){
   box(x+k*.27,rung,floor,.065,.84-floor,.065,L.paint,amber);
   box(x+k*.99,z,0,.09,.09,2*r,L.paint,amber);
   box(x+k*.99,z,.81,.07,.08,2*r,L.paint,amber);
   for(const e of [-1,1])box(x+k*.99,z+r*e,0,.07,.85,.07,L.paint,amber)
  }
  // Guard the opening from every direction. The player engages the
  // ladder from the landing, then hangs on the clear inboard line.
  for(const k of [-1,1]){
   box(x,z+k*r,.81,2,.08,.07,L.paint,amber);
   const a=s.at(x+k*.99,z),b=s.at(x,z+k*r);
   C.box('metal',a.x,a.y,a.z,.07,.89,2*r,s.yaw);
   C.box('metal',b.x,b.y,b.z,2,.89,.07,s.yaw)
  }
  for(let i=1;i<=16;i++)box(x,rung,floor+.32*i-.02,.56,.04,.05,L.metalWorn,i>13?amber:0xb0aca1)
 }
 s.tunnel={entrance:climbs[0].top,exit:climbs[1].top,climbs};
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],len=Math.hypot(x-u,z-v);
  const dx=(u-x)/len,dz=(v-z)/len;
  for(let j=0;j<Math.ceil(len/9);j++){
   const t=(j+.5)/Math.ceil(len/9),a=x+(u-x)*t,b=z+(v-z)*t;
   box(a,b,soffit-.11,.22+.86*Math.abs(dz),.09,.22+.86*Math.abs(dx),L.paint,0xffe4a0,false,.96)
  }
 }
 // Low mains, opposing baffles and overhead duct runs. Never pinch the
 // ladder or the service cabinet. Yellow bands mark the low edges.
 const low=(x,z)=>{
  box(x,z,floor+1.31,2.8,1.29,.8,L.metalWorn,iron,true);
  for(const d of [-.4,.4])box(x,z+d,floor+1.31,2.8,.13,.025,L.paint,amber)
 };
 const baffle=(x,z,k)=>{
  box(x+.79*k,z,floor,1.22,2.6,.62,L.concrete,0x776957,true);
  box(x+.18*k,z,floor+.9,.06,.18,.65,L.paint,amber)
 };
 for(const [x,z,k] of obstructions)k?baffle(x,z,k):low(x,z);
 if(kind==='prison'){
  box(-28.2,-7,-3.71,.4,.97,1.15,L.paint,0xd17b33,true);
  box(-27.99,-7,-3.54,.04,.58,.84,L.metalWorn,iron);
  box(-27.96,-7,-3.17,.04,.09,.54,L.paint,0xffdf8c,false,.95)
 }
 return s.tunnel
}
