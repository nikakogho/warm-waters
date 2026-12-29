// Node-only static survey integration audit. Dynamic vehicles and mission NPCs
// are separate tests. This builds the actual collider BVH with a flat seam.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';

globalThis.location={search:'?city=1&survey=1'};
const {buildSurvey}=await import('../src/city/survey.js');
async function localSurvey(){
 const material=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics(),scene=new T.Scene();
 const mats={opaque:material,cutout:material,farWall:material};
 const fetch=globalThis.fetch;
 let u;
 try{
  globalThis.fetch=async url=>{
   assert.equal(url.protocol,'file:');
   return new Response(await fs.readFile(url))
  };
  u=await buildSurvey({heightAt:()=>8.52},new Batch(),C,mats,scene);
 }finally{globalThis.fetch=fetch}
 ph.build(C.build());
 return {u,ph}
}
import {Body} from '../src/vehicles/body.js';
import {roadTest} from './survey-driver.mjs';
import {surveyRoute} from '../src/ui/directory.js';
const {u,ph}=await localSurvey();
// Exercise both new turns as well as the individual street segments.
const point=([x,z])=>({x,z});
const route=surveyRoute(u.lines,point(u.lanes[3].points[6]),point(u.roads[1][36]));
const bypass={label:'Griboedov to hill',points:route.map(({x,z})=>[x,z])};
for(const {label,points} of [...u.lanes,bypass]){
 const expected=points.slice(1).reduce((a,[x,z],i)=>a+Math.hypot(x-points[i][0],z-points[i][1]),0);
 for(const direction of [1,-1]){
  const route=direction===1?points:points.slice().reverse();
  const b=new Body(ph),test=roadTest(route,[],{through:true});
  const [[x,z],[x1,z1]]=route;
  b.place(new T.Vector3(x,u.ground(x,z)+.62,z),Math.atan2(x-x1,z-z1));
  for(let i=0;i<60;i++)b.step();
  let worst=0,impact=0,air=0;
  for(let i=0;i<5000&&test.index<test.end;i++){
   const a=test.action(b);
   if(!a)break;
   b.in.throttle=a.forward-a.back;b.in.steer=a.left-a.right;
   for(let j=0;j<4;j++)b.step();
   worst=Math.max(worst,u.kerb(b.pos.x,b.pos.z)-5.5);
   impact=Math.max(impact,b.hitV);
   if(!b.grounded)air++
  }
  const s=test.stats();
  console.log({label,direction,expected,driven:s.driven,worst,impact,air,flips:b.flips});
  assert.ok(s.driven>expected-21&&s.nearest<2);
  assert.ok(worst<4.5&&!b.flips&&!air&&impact<7);
 }
}
