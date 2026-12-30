// The lane driver of tools/test-base-car.mjs against the real Mast ramp, gate and car body. No game launch.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Scene,MeshBasicMaterial} from 'three';
import {laneKeys} from './lib/base-car.mjs';
globalThis.location={search:'?city=1&survey=1&mission=stairs&cityMast=0'};
const {Physics}=await import('../src/core/physics.js'),{Body}=await import('../src/vehicles/body.js'),{CAR,STEP}=await import('../src/vehicles/tune.js');
const {buildSurvey}=await import('../src/city/survey.js'),{buildGeo}=await import('../src/world/geo.js'),{Batch,Colliders}=await import('../src/world/batch.js');
const B=new Batch(),C=new Colliders(),m=new MeshBasicMaterial(),G=buildGeo(JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url))));
const fetch=globalThis.fetch;let u;
try{globalThis.fetch=async url=>new Response(readFileSync(url));u=await buildSurvey({heightAt:G.heightAt},B,C,{opaque:m,cutout:m,farWall:m},new Scene())}finally{globalThis.fetch=fetch}
const ph=new Physics();ph.build([...u.colliders,...C.build()]);
const s=u.bases.find(s=>s.id==='mast');u.prepBase(ph,s);
test('keys alone take the car up the Mast ramp, through the gate, to a stop and back out',()=>{
 const car=new Body(ph),q=s.at(0,104);q.y=(u.ground(q.x,q.z)??s.y)+CAR.ride+.08;car.place(q,s.yaw);
 let wide=0,hit=0;const n=()=>s.local(car.pos.x,car.pos.z)[1];
 const run=(opt,until,seconds)=>{
  for(let i=0;i<seconds/STEP;i++){
   if(until())return true;
   const k=laneKeys(s,car,opt),on=x=>k.includes(x)?1:0;
   car.in.throttle=on('forward')-on('back');car.in.steer=on('left')-on('right');car.step();
   wide=Math.max(wide,Math.abs(s.local(car.pos.x,car.pos.z)[0]));hit=Math.max(hit,car.hitV||0)
  }
  return false
 };
 assert.ok(run({},()=>n()<=49,20),'up: '+n());
 for(let i=0;i<4/STEP&&car.fwd>.3;i++){car.in.throttle=-1;car.in.steer=0;car.step()}
 assert.ok(n()>41.8&&n()<49,'stops short of the officer’s walk at 40, at '+n());
 assert.ok(run({back:true,goal:5},()=>n()>=74,25),'back: '+n());
 assert.ok(wide<2.4,'lane '+wide);assert.ok(hit<1.5,'hit '+hit)
});
