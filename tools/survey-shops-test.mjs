import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Vector3} from 'three';
import {Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {locations,locationsFor,shopCounters} from '../src/city/shop-sites.js';
import {boards,boardsFor} from '../src/city/activity-data.js';
import {surveyPosts} from '../src/city/survey-posts.js';
import {buildRibbon} from '../src/city/ribbon.js';
globalThis.location={search:'?city=1&survey=1'};
const {layout}=await import('../src/city/survey.js');

const data=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const noop={quad(){}},u=buildRibbon({heightAt:()=>8.52},noop,noop,null,null,data);
Object.assign(u,layout(u.roads));
const shops=locationsFor(u),desks=boardsFor(u),jobs=desks.flatMap(b=>b.jobs);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' expected '+b);
test('survey layout keeps the original progression, job identity and Old Town anchors',()=>{
 assert.equal(locationsFor({}),locations);assert.equal(boardsFor(),boards);
 assert.deepEqual(shops.map(s=>s.id),locations.map(s=>s.id));
 const payouts=list=>list.map(j=>[j.id,j.cash,j.xp,j.stages.map(s=>s.kind)]);
 assert.equal(jobs.length,20);assert.deepEqual(payouts(jobs),payouts(boards.flatMap(b=>b.jobs)));
 assert.deepEqual(desks[0],boards[0]);
 assert.deepEqual(desks[1].jobs.slice(0,3),boards[1].jobs.slice(0,3));
 assert.equal(jobs.flatMap(j=>j.stages).length,47);
 assert.equal(boards[2].jobs[3].seconds,92)
});

test('survey counters face the road, with rotated collision and a kerbside garage bay',()=>{
 const C=new Colliders(),ph=new Physics();
 shopCounters(C,u.ground,u);ph.build(C.build());
 for(const s of shops){
  const {x,z,yaw}=s,y=u.ground(x,z),dx=Math.sin(yaw),dz=Math.cos(yaw);
  assert.ok(Number.isFinite(y));near(u.distance(x,z),13);
  near(u.distance(x+dx*1.65,z+dz*1.65),11.35);
  const hit=ph.raycast(new Vector3(x+dx*1.65,y+.8,z+dz*1.65),new Vector3(-dx,0,-dz),2);
  assert.equal(hit?.surface,'wood',s.id);
  if(s.id==='car'){
   const {x:bx,z:bz,yaw:by}=s.bay;
   for(let i=-4;i<=4;i+=.5){
    const ax=bx+i*Math.sin(by),az=bz+i*Math.cos(by);
    near(u.distance(ax,az),8.5);
    assert.ok(Number.isFinite(u.ground(ax,az)))
   }
  }
 }
});

test('survey interactions stay clear of parked cars, relays and chapters',()=>{
 const reserved=[...u.parking.map(k=>k.slice(2,4)),...Object.values(u.chapters),...u.relays];
 for(const s of [...desks,...shops,...jobs.flatMap(j=>j.stages)]){
  if(s.z>=-180)continue;
  assert.ok(Number.isFinite(u.ground(s.x,s.z)));
  near(u.distance(s.x,s.z),s.kind==='gate'?0:s.kind?9:shops.includes(s)?13:11.4);
  for(const [x,z] of reserved)assert.ok(Math.hypot(s.x-x,s.z-z)>4.5,s.label||s.verb)
 }
});

test('long timed drives budget a vehicle pickup and a sustained 7 m/s',()=>{
 for(const [id,m] of [['ice',2704-780],['loop',1669-597+4],['descent',979-130]]){
  assert.ok(jobs.find(j=>j.id===id).seconds>=m/7+25,id)
 }
});

test('patrol routes leave room to approach each counter and request on foot',()=>{
 const stops=[...shops,...desks,...jobs.flatMap(j=>j.stages)].filter(s=>s.z<-180&&s.kind!=='gate');
 for(const [name,x,z,,tx,tz] of surveyPosts(u.roads).stations){
  const dx=tx-x,dz=tz-z;
  for(const s of stops){
   const t=Math.max(0,Math.min(1,((s.x-x)*dx+(s.z-z)*dz)/(dx*dx+dz*dz)));
   assert.ok(Math.hypot(s.x-x-dx*t,s.z-z-dz*t)>5,name+' at '+(s.label||s.verb))
  }
 }
});
