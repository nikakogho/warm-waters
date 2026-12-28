import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Scene,Vector3,MeshBasicMaterial} from 'three';
import {installResidents} from '../src/city/residents.js';
import {Bus} from '../src/core/bus.js';
import {Physics} from '../src/core/physics.js';
globalThis.location={search:'?city=1&survey=1'};
const {districtAt}=await import('../src/city/occupation.js');
const {makeSurvey,roadHeight}=await import('../src/city/ribbon.js');
const {layout,along}=await import('../src/city/survey.js');
const {buildFrontage}=await import('../src/city/frontage.js');
const {buildLandmarks}=await import('../src/city/survey-landmarks.js');
const {shopCounters}=await import('../src/city/shop-sites.js');
const {pavementWalks}=await import('../src/city/survey-life.js');
const {Batch,Colliders}=await import('../src/world/batch.js');

test('five surveyed neighbours stand on public pavements clear of traffic, static walls and pedestrians',()=>{
 const data=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
 const u=makeSurvey(data);
 Object.assign(u,layout(u.roads),{along,ground:roadHeight});
 const scene=new Scene(),B=new Batch(),C=new Colliders(),physics=new Physics();
 const material=new MeshBasicMaterial(),mats={opaque:material,cutout:material,farWall:material};
 buildFrontage({},B,C,mats,scene,data,u);
 buildLandmarks({},B,C,mats,scene,data,u);
 shopCounters(C,roadHeight,u);
 physics.build(C.build());
 const g={world:{groundAt:roadHeight,uptown:u},nav:{path:(a,b)=>[a,b],nearest:v=>v},bus:new Bus(),scene};
 const {people}=installResidents(g),walks=pavementWalks(u);
 const names=people.filter(q=>q.name);
 assert.equal(names.length,8);
 assert.deepEqual(names.map(q=>districtAt(q.pos,true)),['baths','stairs','stairs','liberty','rustaveli','vera','vera','mast']);
 for(const {pos,name} of names.slice(3)){
  const {x,z}=pos,dist=u.distance(x,z);
  assert.ok(dist>10&&dist<15,name+' off kerb '+dist);
  const chest=pos.clone().add(new Vector3(0,1.2,0));
  for(let i=0;i<8;i++){
   const ray=new Vector3(Math.cos(i*Math.PI/4),0,Math.sin(i*Math.PI/4));
   assert.equal(physics.raycast(chest,ray,.9),null,name+' against wall');
  }
  for(const w of walks){
   const t=Math.max(0,Math.min(w.span,(x-w.x)*w.dx+(z-w.z)*w.dz));
   const gap=Math.hypot(x-w.x-w.dx*t,z-w.z-w.dz*t);
   assert.ok(gap>1,name+' walking crowd crosses '+gap)
  }
  for(const point of [...u.relays,...Object.values(u.chapters)])assert.ok(Math.hypot(x-point[0],z-point[1])>4,name+' blocks a marker')
 }
})

test('neighbour advice reflects the local post standing down',async()=>{
 const {localLine}=await import('../src/city/residents.js');
 const g={world:{uptown:{survey:true}},city:{territories:{liberated:id=>id==='rustaveli'}}};
 const q={id:'n4',line:'Old checkpoint',pos:{x:-1100,z:-1400}};
 assert.match(localLine(g,q),/No one took my plate/);
 q.pos.z=-1880;
 assert.equal(localLine(g,q),q.line)
});
