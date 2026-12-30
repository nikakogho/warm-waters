import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Box3} from 'three';
import {Batch,Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {testWalkupMotor} from './lib/sadarbazo-motor.mjs';
import {Nav} from '../src/core/nav.js';
import {move} from '../src/ai/move.js';
import {surveyWalkup,terraceWalkup} from '../src/city/sadarbazo-sites.js';
import {doorSafeRuns,walkup,buildSadarbazo,walkupRoof,entryRuns,resumeWalkup,walkupMask} from '../src/city/sadarbazo.js';

import {buildings} from '../src/world/frontage-data.js';
import {roadHeight} from '../src/city/ribbon.js';
const poly=buildings.find(([id])=>id===21507)[3];
const sites=[
 {...surveyWalkup(21507,poly,94.71120157576,(x,z)=>73.40227037-.1*(x+1395)),poly},
 {...terraceWalkup(-273,-506,10,26,38,23.12),poly:[[-286,-525],[-286,-487],[-260,-487],[-260,-525]]}
];

test('optional address matching does not alter unrelated blocks',()=>{
 assert.equal(terraceWalkup(-238,-506,10,26,38,23.12),null);
 assert.equal(surveyWalkup(21507,[[0,0]]),null);
 assert.equal(surveyWalkup(35000,poly),null)
});

function fixture(q){
 const s=q,B=new Batch(),C=new Colliders(),ph=new Physics();
 const lo=q.y-1;
 for(let i=0;i<q.poly.length;i++){
  const [x,z]=q.poly[i],[u,v]=q.poly[(i+1)%q.poly.length];
  const w=Math.hypot(u-x,v-z),door=Math.hypot((x+u)/2-q.x,(z+v)/2-q.z)<1;
  const point=t=>[x+t*(u-x),z+t*(v-z)];
  for(const [a,b,y] of door?entryRuns(w,Math.hypot(x-q.x,z-q.z),lo,s):[[0,1,lo]])
   C.walls('plaster',[point(a),point(b)],y,q.roof,false)
 }
 if(q.sill){
  for(let i=-4;i<4;i++)for(let j=-4;j<4;j++){
   const x=6*(Math.floor(q.x/6)+i),z=6*(Math.floor(q.z/6)+j);
   C.quad('stone',...[[x,z+6],[x+6,z+6],[x+6,z],[x,z]].map(([a,b])=>[a,roadHeight(a,b),b]))
  }
 }else C.box('stone',q.x,q.y-.4,q.z,64,.4,64);
 buildSadarbazo(B,C,s);
 walkupRoof(B,C,s,q.poly);
 ph.build(C.build());
 return {s,B,ph}
}
function soldier(nav,path){
 const e={alive:true,n:0,stagger:0,speedWant:3.6,speed:0,pi:0,path,pos:path[0].clone(),gy:path[0].y,eye:new Vector3(),
  type:'rifleman',faceYaw:null,yaw:0,actor:{root:{rotation:{}}},stuckT:0,stuck:0};
 const A={enemies:[e],ctx:{physics:nav.ph},frame:0,stats:{stuck:0},paths:{ok:(x,y,z)=>!!nav.nearest(new Vector3(x,y,z),1)}};
 let worst=0;
 for(;A.frame<6000&&!e.arrived;A.frame++){
  move(A,e,1/60);
  const probe=e.pos.clone();probe.y+=.42;
  const before=probe.clone();
  nav.ph.depenetrate(probe,.27,1.25);
  worst=Math.max(worst,probe.distanceTo(before))
 }
 assert.ok(worst<.12,'soldier capsule correction '+worst);
 assert.ok(e.arrived&&e.pos.distanceTo(path.at(-1))<.3);
 assert.equal(A.stats.stuck,0)
}

for(const q of sites)test(q.id+' street to roof and return',async t=>{
 const {s,B,ph}=fixture(q),list=s.path;
 const persistent=[...B.b].filter(([k])=>k.includes('|0|')).reduce((n,[,buf])=>n+buf.v/2,0);
 assert.ok(persistent<275&&B.tris()<2800);
 t.diagnostic('triangles '+B.tris()+' persistent '+persistent);
 assert.ok(!ph.lineOfSight(s.at(-1.18,-4.3,2),s.at(1.18,-4.3,2)),'central wall is cover');
 assert.ok(!ph.lineOfSight(s.at(0,-1,1.55),s.at(0,-1,1.55+s.rise)),'landing is solid');
 testWalkupMotor(ph,s);
 const box=new Box3(new Vector3(Math.floor(q.x)-15,q.y-2,Math.floor(q.z)-15),new Vector3(Math.floor(q.x)+15,q.roof+4,Math.floor(q.z)+15));
 for(const where of [s.contains,undefined]){
  const nav=new Nav(ph);
  await nav.build(box,{where,skip:['water','ceiling']});
  const path=nav.path(list[0],list.at(-1));
  assert.ok(path,'AI route');
  t.diagnostic('path '+path.length+' nav nodes '+nav.nodes.length);
  soldier(nav,path);soldier(nav,nav.path(list.at(-1),list[0]))
 }
})

test('old roof saves move off new voids and walls only',()=>{
 for(const s of sites){
  const h=s.roof-s.y;
  const safe=[s.at(0,-1.2,h),s.at(s.side*2.48,-1,h),s.at(4,-5,h),s.at(0,-4)];
  for(const p of safe){
   const v=p.toArray();
   assert.equal(resumeWalkup(sites,v),v)
  }
  for(const p of [s.at(1,-4,h),s.at(0,-8.6,h),s.at(2.5,-3,h)]){
   const before=p.toArray(),out=resumeWalkup(sites,before);
   assert.deepEqual(p.toArray(),before);
   assert.deepEqual(out,s.at(4*s.side,-1.25,h+.03).toArray());
   assert.equal(resumeWalkup(sites,out),out)
  }
 }
})

test('walkup bins match the full union on the sampled neighbourhoods and preserve the prior mask',()=>{
 const prior=(x,z)=>x>26&&z>9;
 const set=sites;
 const mask=walkupMask(set,prior);
 for(const site of set)for(let x=site.x-14;x<=site.x+14;x+=.33)
  for(let z=site.z-14;z<=site.z+14;z+=.33)
   assert.equal(mask(x,z),prior(x,z)||set.some(q=>q.contains(x,z)));
 assert.equal(mask(42,15),true);
 assert.equal(mask(5,5),false)
});
test('v12 preserves existing stair positions when v13 adds adjacent buildings',()=>{
 const [first,extra]=sites,second={...extra,v:13};
 const p=first.at(1,-4,first.roof-first.y).toArray();
 const q=second.at(1,-4,second.roof-second.y).toArray();
 assert.equal(resumeWalkup([first,second],p,12),p);
 assert.notEqual(resumeWalkup([first,second],q,12),q);
 assert.equal(resumeWalkup([first,second],q,13),q)
});

test('compact core fits a rear roof exit with an odd number of flights',async()=>{
 const q=walkup({id:'rear',x:.5,z:0,y:10,roof:26,yaw:0,side:0,small:true});
 const {ph}=fixture({...q,poly:[[-10,0],[11,0],[11,-14],[-10,-14]]});
 testWalkupMotor(ph,q);
 const goal=q.path.at(-1),street=q.path[0],nav=new Nav(ph);
 assert.equal(goal.y,q.roof);
 assert.ok(goal.z< -8);
 const clear=q.at(-1.1,-6.4,16).toArray();
 assert.equal(resumeWalkup([q],clear),clear);
 assert.equal(resumeWalkup([q],goal.toArray())[2],goal.z);
 const saved=q.at(0,-4,16).toArray();
 assert.deepEqual(resumeWalkup([q],saved),[goal.x,goal.y+.03,goal.z]);
 await nav.build(new Box3(new Vector3(-15,8,-15),new Vector3(15,30,15)),{where:q.contains,skip:['water','ceiling']});
 soldier(nav,nav.path(street,goal));
 soldier(nav,nav.path(goal,street))
});

test('steeper native grade at 47911 cannot split the doorway between runs',()=>{
 let checked=0;
 for(const [id,n,,P] of buildings){
  const site=surveyWalkup(id,P,n*3.2,()=>0);
  if(!site)continue;
  const [a,b]=P[site.edge],[c,d]=P[(site.edge+1)%P.length];
  const w=Math.hypot(c-a,d-b);
  for(let i=1;i<=Math.max(1,Math.floor(w/6));i++){
   const runs=doorSafeRuns(w,site.centre,i),span=w/runs;
   const centre=site.centre-Math.floor(site.centre*runs/w)*span;
   const [,door]=entryRuns(span,centre,-1,site);
   assert.ok(Math.abs((door[1]-door[0])*span-2.2)<1e-6);
   if(id===47911&&i===2){assert.equal(runs,1);checked++}
  }
 }
 assert.equal(checked,1)
});
