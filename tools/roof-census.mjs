// CPU inventory, no renderer. Run from repo root. --json exposes every lot, including rejects.
import fs from 'node:fs';
import * as T from 'three';
globalThis.location={search:'?city=1&survey=1&mission=stairs'};
const {Batch,Colliders}=await import('../src/world/batch.js');
const {buildGeo,inside,hash,obb,polyDist}=await import('../src/world/geo.js');
const {buildRibbon,makeSurvey,roadHeight}=await import('../src/city/ribbon.js');
const {buildings}=await import('../src/world/frontage-data.js');
const {approachFrontage}=await import('../src/city/base-frontage.js');
const G=buildGeo(JSON.parse(fs.readFileSync('./src/world/geo-data.json')));
const data=JSON.parse(fs.readFileSync('./src/world/tbilisi-route.json'));
const {distance}=makeSurvey(data);
const mat=new T.MeshBasicMaterial(),mats={opaque:mat,cutout:mat,farWall:mat};

const {MAP}=await import('../src/world/maps/index.js');
const {house,ccw}=await import('../src/world/buildings.js');
const {home}=await import('../src/world/homes.js');
const {edgeHouses}=await import('../src/world/maps/old-town-road.js');
Object.assign(G,{MAP,scan:{put(){}},spots:{},hides:[],climbs:[],ziplines:[],decks:[],channelGaps:[],coverPts:[],navLinks:[],panes:[],breakables:[],ground:(x,z)=>G.heightAt(x,z)});
if(!MAP.city)throw Error('Expected city grid');
const parts=await MAP.parts();
parts.prepare(G);
const custom=parts.custom;
const [x0,x1,z0,z1]=MAP.play;
const play=G.play=b=>b.c[0]>x0&&b.c[0]<x1&&b.c[1]>z0&&b.c[1]<z1||custom.has(b.id);
const old=G.blds.filter(play);
for (const b of old)if(!custom.has(b.id))house(G,new Batch(),new Colliders(),b,G.houseOpts?.[b.id]);
const u=buildRibbon(G,new Batch(),new Colliders(),mats,new T.Scene(),data);
const H=(x,z)=>u.ground(x,z)??roadHeight(x,z);
const survey=approachFrontage(buildings,u.bases);
const {districtAt}=await import('../src/city/occupation.js');
const {POSTS}=await import('../src/city/roof-posts.js');
const {shells}=await import('../src/world/skyblocks-data.js');
const reserved=new Set([
 ...POSTS.map(r=>r.seed),59234,30127, // paired fire escapes
 // side-routes.js: passage, stair and interconnected roof runs
 362,59236,59237,9550,1326,1325,38097,59219,57214,35902,57213,59218,57212,44874,26502,35918,34631,2265,16318,54850
]);

// Screen the inset core, landing on one side, and a 2m external apron.
// This tests a footprint, not full movement, enemy sightlines or prop clearance.
function fit(P,X,Z,nx,nz,ground,free,top){
 const at=(s,k)=>[X+nz*s-nx*k,Z-nx*s-nz*k];
 const h=ground(X,Z);
 if(!Number.isFinite(h))return;
 const dz=(s,k)=>Math.abs(ground(...at(s,k))-h);
 for(const s of [-1,0,1])for(const k of [-.45,-1,-2]){
  if(!free(...at(s,k))||dz(s,k)>.13*(-k)+.12)return
 }
 for(const sign of [-1,1]){
  const tests=[-2.7,-1.35,0,1.35,2.7,3.9,5.6];
  if(!tests.every(s=>[.08,1.5,3,4.5,6,7.5,8.9].every(k=>inside(P,...at(s*sign,k)))))continue;
  // Allow a short stoop. Terrain at the last tread of the first flight must stay below it.
  const sill=Math.max(.05,...[-2.4,0,2.4].flatMap(s=>[.1,1.25,2.5].map(k=>ground(...at(s,k))-h+.03)));
  const rise=top-h-sill,levels=Math.round(rise/3.2);
  if(!(sill<=.52&&rise/levels>=2.85&&rise/levels<=3.55))continue;
  if(![-2.4,-1.2,0].every(s=>[3,4,5,6.1,7.3,8.5].every(k=>ground(...at(s,k))<=h+sill+Math.min(1,(k-2.5)/3.6)*rise/levels*.5)))continue;
  return {X,Z,nx,nz,h,sign,sill,levels}
 }
}
const {surveyLots}=await import('../src/city/sadarbazo-lots.js');
const lots=[];
for(const [id,n,flags,P] of survey){
 const level=Math.max(...P.map(v=>H(...v)));
 let physical=false,entry,stage=0;
 for(const [edge,[x,z]] of P.entries()){
  const [a,b]=P[(edge+1)%P.length],w=Math.hypot(a-x,b-z),nx=(z-b)/w,nz=(a-x)/w;
  const mx=(a+x)/2,mz=(b+z)/2,d=distance(mx,mz);
  if(d<34||distance(x,z)<34)physical=true;
  if(d>=23||distance(mx+nx,mz+nz)>=d-.45)continue;
  stage=Math.max(stage,1);
  if(w<11)continue;
  stage=Math.max(stage,2);
  if(Math.abs(H(x,z)-H(a,b))>1.25)continue;
  stage=3;
  const bays=Math.round(w/3.16),off=((Math.floor(bays/2)+.5)/bays-.5)*w;
  const result=fit(P,mx+nz*off,mz-nx*off,nx,nz,u.ground,
    (X,Z)=>Number.isFinite(u.ground(X,Z))&&!survey.some(row=>inside(row[3],X,Z)),level+3.2*n);
  if(result&&(!entry||d<entry.d))entry={edge,d,...result}
 }
 const [x,z]=entry?[entry.X,entry.Z]:P[0];
 const opened=surveyLots.some(s=>s.id===id&&s.corner[0]===P[0][0]&&s.corner[1]===P[0][1]);
 // The furthest step in the initial standard-core screen is a triage
 // reason, not proof that a bespoke solution cannot work.
 const reason=!opened&&physical&&n>=5?(reserved.has(id)?'reserved':
  ({32327:'soldier-return',21943:'guard-clearance',23406:'physical-traversal'})[id]||
  ['setback-or-facing','short-face','steep-face','core-or-apron'][stage]):undefined;
 lots.push({zone:'Full',opened,reason,district:districtAt({x,z},true),id,corner:P[0],physical,protected:reserved.has(id),n,downhill:level+n*3.2-Math.min(...P.map(v=>H(...v))),top:level+n*3.2,entry})
}
const anchors=[...MAP.alarms.map(a=>a.at),...MAP.ziplines.flatMap(r=>[r.from,r.to]),...MAP.climbs.flatMap(r=>[r.b,r.t])];
for(const b of old){
 const [x,z]=b.c,zone=x< -200?'Stairs':'Baths',id=b.id;
 if(custom.has(id)){lots.push({zone,id,custom:true,physical:true,protected:true});continue}
 const {eave,ref}=b,P=ccw(b.poly),opt=G.houseOpts?.[id],flat=!!opt?.flat||hash(id,31)<.06;
 const guard=!!(opt||home(G,b,P)||b.name||anchors.some(([x,z])=>inside(P,x,z)||polyDist(P,x,z)<8)||P.some(([x,z])=>x<MAP.bounds[0]||x>MAP.bounds[1]||z<MAP.bounds[2]||z>MAP.bounds[3]));
 let entry;
 for(const [edge,[x,z]] of P.entries()){
  const [a,b]=P[(edge+1)%P.length],w=Math.hypot(a-x,b-z),nx=(z-b)/w,nz=(a-x)/w;
  if(w<11)continue;
  const r=fit(P,(a+x)/2,(b+z)/2,nx,nz,G.heightAt,(x,z)=>!G.bldAt(x,z)&&G.inFine(x,z),eave);
  if(!r||Math.abs(r.h-ref)>1.1)continue;
  const d=G.roadDist(r.X+nx,r.Z+nz);
  if(!entry||d<entry.d)entry={edge,d,...r}
 }
 lots.push({zone,id,physical:true,center:b.c,tagged:b.floors,protected:guard,n:Math.round((b.eave-b.ref)/(opt?.fh||3.175)),
  rise:b.eave-b.ref,downhill:b.eave-b.lo,top:b.eave,roof:flat?'flat':obb(P).ratio>.8?'pitch':'offset/flat',entry})
}

// Capture the seeded terrace generation. Ignore text painting and the extra
// props, match just the solid terrace footprints, after the eight custom lots.
const {buildUptown}=await import('../src/city/uptown.js');
const C=new Colliders(), boxes=[], box=C.box.bind(C);
C.box=(...args)=>{boxes.push(args);return box(...args)};
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){},width:10})})})};
const u2=buildUptown(G,new Batch(),C,mats,new T.Scene());
for(const [x,z,w,d] of u2.footprints.slice(8)){
 const solidBox=boxes.find(([m,X,Y,Z,W,H,D])=>m==='plaster'&&x===X&&z===Z&&w===W&&d===D);

 const walkup=u2.walkups?.find(p=>Math.abs(p.x-x)<=w/2+.1&&Math.abs(p.z-z)<=d/2+.1);
 const top=walkup?.roof??(solidBox[2]+solidBox[5]),level=Math.max(...[-1,1].flatMap(i=>[-1,1].map(j=>u2.ground(x+i*w/2,z+j*d/2))));
 const n=Math.round((top-level)/3.28);
 const P=[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]];
 let entry;
 for(const [edge,[nx,nz]] of [[0,1],[1,0],[0,-1],[-1,0]].entries()){
  const r=fit(P,x+w*nx/2,z+d*nz/2,nx,nz,u2.ground,(X,Z)=>!u2.footprints.some(([a,b,c,d])=>Math.abs(X-a)<c/2&&Math.abs(Z-b)<d/2),top);
  if(r&&Math.abs(r.h-level)<.25)entry={edge,...r}
 }
 lots.push({zone:'Compact',id:[x,z],physical:true,outside:x> -136||z< -550,protected:false,n,top,downhill:top-Math.min(...P.map(v=>u2.ground(...v))),w,d,entry})
}
const counts={};
for(const zone of ['Full','Compact','Stairs','Baths']){
 const rows=lots.filter(r=>r.zone===zone),solid=rows.filter(r=>r.physical&&!r.outside),tall=solid.filter(r=>r.n>=3);
 const fit=tall.filter(r=>!r.protected&&r.entry);
 counts[zone]={lots:rows.length,inScope:solid.length,custom:solid.filter(r=>r.custom).length,
  threePlus:tall.length,fourPlus:tall.filter(r=>r.n>=4).length,fivePlus:tall.filter(r=>r.n>=5).length,reserved:tall.filter(r=>r.protected).length,
  wall16:solid.filter(r=>r.downhill>=16).length,fit:fit.length,fit4:fit.filter(r=>r.n>=4).length,fit5:fit.filter(r=>r.n>=5).length}
}
const other={edgeFull:edgeHouses(G.blds,MAP,play,true).length,edgeCompact:edgeHouses(G.blds,MAP,play,false).length,skyShells:shells.length};
if(process.argv.includes('--json'))console.log(JSON.stringify({counts,other,lots}));
else{
 console.table(counts);console.log(other);
 for(const zone of Object.keys(counts)){
  const results=lots.filter(r=>r.zone===zone&&r.n>=3&&r.physical&&!r.outside&&!r.protected&&r.entry);
  console.log(zone,results.sort((a,b)=>b.n-a.n).map(r=>Array.isArray(r.id)?r.id.map(Math.round).join(','):r.id).join(' '))
 }
}
