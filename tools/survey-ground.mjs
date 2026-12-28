// Optional terrain preflight using the complete survey BVH and real scout tyres.
// Runs before Electron. No old town colliders, stop 12 m before its seam.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Scene,Vector3} from 'three';
import {Body} from '../src/vehicles/body.js';
import {Physics} from '../src/core/physics.js';
import {roadTest} from './survey-driver.mjs';
globalThis.location={search:'?city=1&survey=1'};
const {MAP}=await import('../src/world/maps/index.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const {buildGeo}=await import('../src/world/geo.js');
const {buildRibbon}=await import('../src/city/ribbon.js');
const json=file=>JSON.parse(fs.readFileSync(new URL('../src/world/'+file+'.json',import.meta.url)));
const G=buildGeo(json('geo-data')),C=new Colliders(),B=new Batch(),data=json('tbilisi-route');
Object.assign(G,{decks:[],climbs:[],MAP,scan:{put(){}}});
(await MAP.parts()).prepare(G);
const U=buildRibbon(G,B,C,{},new Scene(),data);
const physics=new Physics();
physics.build(C.build());
const b=new Body(physics);
const test=roadTest(U.roads[0],[]);
const x=-412.55,z=-186.23;
b.place(new Vector3(x,U.ground(x,z)+.62,z),1.09);
for(let i=0;i<60;i++)b.step();
let worst=0,impact=0,air=0;
for(let i=0;i<30000&&test.index<test.end-12;i++){
 const a=test.action(b);
 if(!a)break;
 b.in.throttle=a.forward-a.back;b.in.steer=a.left-a.right;
 for(let j=0;j<4;j++)b.step();
 const d=U.distance(b.pos.x,b.pos.z);
 worst=Math.max(worst,d);
 impact=Math.max(impact,b.hitV);
 if(!b.grounded)air++
}
const s=test.stats();
console.log({driven:s.driven,closestToVera:s.nearest,peakSpeed:s.peak,peakDeviation:worst,impact,air,flips:b.flips,last:b.pos.toArray()});
assert.ok(s.driven>5700&&s.nearest<7&&s.end-s.next<=12);
assert.ok(worst<8&&!b.flips&&!air&&impact<7);
