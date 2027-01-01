// CPU integration of the actual public approach, stairwell and rooftop.
// Run layouts sequentially so only one district's collision BVH is needed.
import {testWalkupMotor} from './lib/sadarbazo-motor.mjs';
import {testStreetApproach} from './lib/walkup-street.mjs';

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3,Vector3,Scene,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Nav} from '../src/core/nav.js';
import {Paths} from '../src/ai/paths.js';

import {move} from '../src/ai/move.js';

// Batch imports geo, which selects its map once at module evaluation.
globalThis.location={search:'?mission=stairs&city=1&survey=1'};
const {Batch,Colliders}=await import('../src/world/batch.js');
const {testRoofHoist}=await import('./lib/roof-hoist.mjs');
const {buildGeo}=await import('../src/world/geo.js');
const {thinkSuspicious,thinkInvestigate,goHome}=await import('../src/ai/calm.js');
const {enterCombat,thinkCombat}=await import('../src/ai/combat.js');
const {worldExtent,openArmyAlley}=await import('../src/world/index.js');
const {MAP}=await import('../src/world/maps/index.js');
assert.ok(MAP.city,'fixture must load the combined city grid');

async function city(survey){
 const B=new Batch(),C=new Colliders(),scene=new Scene(),m=new MeshBasicMaterial();
 let u;
 const data=JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
 if(survey)openArmyAlley(data);
 const G=buildGeo(data);
 if(survey){
  const {buildSurvey}=await import('../src/city/survey.js');
  const fetch=globalThis.fetch;
  try{
   globalThis.fetch=async url=>new Response(readFileSync(url));
   u=await buildSurvey({heightAt:G.heightAt},B,C,{opaque:m,cutout:m,farWall:m},scene)
  }finally{globalThis.fetch=fetch}
 }else{
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){}})})};
  try{
   const {buildUptown}=await import('../src/city/uptown.js');
   Object.assign(G,{decks:[],climbs:[],MAP,scan:{put(){}}});
   (await MAP.parts()).prepare(G);
   u=buildUptown(G,B,C,{},scene)
  }finally{delete globalThis.document}
 }
 const ph=new Physics();
 ph.build([...u.colliders,...C.build()]);
 for(const t of u.prisons||[])u.prepGates(ph,t);
 u.subsurface?.prepNav(ph);
 for(const t of u.bases||[])u.prepBase(ph,t);
 return {u,ph,...worldExtent(MAP,u,survey)}
}

// The only stimulus is a point on the roof. Let the soldier request his
// own path and walk it in real time, including corners and floor selection.
function pursue(nav,site,home,noise,paths){
 const roof=site.path.at(-1);
 const e={type:'rifleman',state:'suspicious',st:0,wait:0,awareness:.7,rate:0,
  stim:roof.clone(),home,route:[],eye:new Vector3(),pos:home.clone(),goal:new Vector3(),
  actor:{root:{rotation:{}}},alive:true,n:0,stagger:0,speed:0,gy:home.y,yaw:0,faceYaw:null};
 const A={ctx:{physics:nav.ph,world:{uptown:{walkups:[site]}}},squad:{known:false,t:-1},paths,frame:0,t:0,enemies:[e],stats:{stuck:0},
  bark(){},enter(q,state){q.state=state;q.st=0}};
 const gauge=process.env.WW_WALKUP_GAUGE==='1';
 const dt=gauge?1/60:1/30,probe=new Vector3(),before=new Vector3();
 let correction=0;
 if(noise){
  thinkSuspicious(A,e,dt);
  assert.equal(e.state,'investigate')
 }else{
  // Dispatch the assigned hunter to the last known position. No fresh
  // sighting, gunfire or squad reassignment while measuring this route.
  e.mem={pos:roof.clone(),t:0};
  enterCombat(A,e);
  e.role='hunt';
  thinkCombat(A,e,dt)
 }
 for(const dest of [roof,home]){
  if(dest===home&&e.state!=='return')goHome(A,e);
  for(let k=0;k<140/dt&&!e.arrived;k++){
   A.t+=dt;A.frame++;e.st+=dt;
   paths.update(2);
   if(noise&&dest===roof){
    thinkInvestigate(A,e,dt);
    if(e.state==='return'){
     // A single sound expires on tall climbs. It must still provoke a
     // real ascent, not an immediate path failure at the threshold.
     assert.ok(e.st===0&&A.t>=45&&e.pos.y>home.y+2);
     break
    }
   }
   move(A,e,dt);
   if(gauge){
    probe.copy(e.pos);probe.y+=.42;
    before.copy(probe);
    nav.ph.depenetrate(probe,.27,1.25);
    correction=Math.max(correction,probe.distanceTo(before))
   }
  }
  if(noise&&dest===roof&&e.state==='return')continue;
  assert.ok(e.arrived&&!e.noPath&&e.pos.distanceTo(dest)<1.4,
   site.id+' soldier at '+e.pos.toArray()+' expected '+dest.toArray()+' state '+e.state+' t='+A.t);
  assert.equal(A.stats.stuck,0,site.id+' needed unsticking');
  assert.ok(correction<=.1,site.id+' soldier clips stairwell by '+correction+' m')
 }
}

for(const survey of [false,true])test((survey?'Full-scale':'Compact')+' street to rooftop',async t=>{
 const {u,ph,navWhere,navSkip,navBounds,navAreas}=await city(survey);
 assert.ok(u.walkups?.length>=(survey?40:5));
 if(survey)await t.test('raids retain separate doors beside real stairways',async()=>{
  const {raidSites}=await import('../src/city/army-raids.js');
  const doors=raidSites(u);
  for(const q of doors)assert.ok(!u.walkups.some(w=>Math.hypot(w.x-q.x,w.z-q.z)<1.5),q.id);
  // Keep both the straight kerb and the chamfered Liberty approach.
  const liberty=doors.filter(q=>q.district==='liberty');
  const align=q=>Math.sin(q.door.yaw)*q.dz-Math.cos(q.door.yaw)*q.dx;
  assert.ok(liberty.some(q=>align(q)>=.93)&&liberty.some(q=>align(q)<.93))
 });
 if(survey)await t.test('facade hoist',()=>testRoofHoist(u,ph));
 // The local grid proves both directions even before a bake. Release
 // validation must also reject isolated islands in the entire city.
 let cityNav,cityPaths;
 if(process.env.WW_DESCENT_NAV==='1'){
  const {restoreNav}=await import('../src/core/nav-bake.js');
  const file=name=>new URL('../assets/baked/'+name,import.meta.url);
  const index=JSON.parse(readFileSync(file('nav-index.json')));
  cityNav=new Nav(ph);
  if(survey)(await import('./lib/survey-grid.mjs')).surveyGrid(cityNav,u);
  else{
   cityNav.b=navBounds;
   cityNav.nx=navBounds.max.x-navBounds.min.x;
   cityNav.nz=navBounds.max.z-navBounds.min.z;
   cityNav.cols=new Array(cityNav.nx*cityNav.nz)
  }
  restoreNav(cityNav,readFileSync(file(index[survey?'survey':'city']+'.bin')).subarray(32));
  cityPaths=new Paths(cityNav,navAreas)
 }
 for(const s of u.walkups)await t.test(String(s.id),async()=>{
  const former=s.at(0,-4,s.roof-s.y).toArray();
  assert.equal(u.resumePosition(former,u.layoutVersion),former);
  const introduced=survey?s.v:3;
  assert.equal(u.resumePosition(former,introduced),former);
  const restored=u.resumePosition(former,introduced-1);
  assert.notEqual(restored,former);
  // Recovered saves land on the tested roof exit, including rear exits.
  assert.ok(new Vector3(...restored).distanceTo(s.path.at(-1))<.05,s.id+' save on roof');
  testWalkupMotor(ph,s);
  const street=testStreetApproach(u,ph,s,navWhere);
  const x=Math.floor(s.x),z=Math.floor(s.z);
  const box=new Box3(new Vector3(x-15,s.y-3,z-15),new Vector3(x+15,s.roof+4,z+15));
  box.expandByPoint(new Vector3(Math.floor(street.x)-4,street.y-2,Math.floor(street.z)-4));
  box.expandByPoint(new Vector3(Math.ceil(street.x)+4,street.y+2,Math.ceil(street.z)+4));
  const nav=new Nav(ph);
  await nav.build(box,{where:navWhere,skip:navSkip});
  for(const path of [s.path,s.path.slice().reverse()]){
   const result=nav.path(path[0],path.at(-1));
   assert.ok(result&&result.at(-1).distanceTo(path.at(-1))<1.3,'street and roof disconnected '+result?.at(-1)?.toArray())
  }
  assert.ok(nav.path(street,s.path[0]),s.id+' cut off from street');
  if(cityNav)for(const pt of [street,s.path.at(-1)]){
   const node=cityNav.nearest(pt,2);
   assert.ok(node&&cityPaths.comp[node.id]===cityPaths.main,s.id+' isolated from city at '+pt.toArray())
  }
  const paths=cityPaths??new Paths(nav,[street]);
  pursue(cityNav??nav,s,street,false,paths);
  pursue(cityNav??nav,s,s.path[0],true,paths)
 })
});
