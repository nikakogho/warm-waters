import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.location={search:'?city=1'};
const {makeSurvey,roadHeight}=await import('../src/city/ribbon.js');
const {layout}=await import('../src/city/survey.js');
const {crossings}=await import('../src/city/pavement.js');
const {parkedRow,parkedSolids,KERB,SIZE}=await import('../src/city/parked-cars.js');
const {fortSites}=await import('../src/city/fort-sites.js');
const {Colliders}=await import('../src/world/batch.js');
const geo=makeSurvey(JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
const u=Object.assign({},geo,layout(geo.roads),{ground:roadHeight});u.forts=fortSites(u);const row=parkedRow(u);
test('cars line both kerbs, outside the traffic and off the pavement',()=>{
 console.log(row.length+' cars');
 assert.ok(row.length>120&&row.length<330);
 for(const q of row){const d=geo.distance(q.x,q.z);assert.ok(d>8.4&&d<9.3,q.id+' '+d);assert.ok(d-SIZE[0]/2>7.3&&d+SIZE[0]/2<10.2)}
 assert.ok(Math.abs(KERB-8.8)<1e-9)
});
test('crossings, side streets, shops and other parked cars stay open',()=>{
 for(const q of row){
  for(const c of crossings(u.roads))assert.ok(Math.hypot(c.x-q.x,c.z-q.z)>11);
  for(const f of u.forts)assert.ok(!f.inside(q.x,q.z)&&Math.hypot(f.x-q.x,f.z-q.z)>=30);
  for(const [,,x,z] of u.parking)assert.ok(Math.hypot(x-q.x,z-q.z)>8);
  for(const o of row)assert.ok(o===q||Math.hypot(o.x-q.x,o.z-q.z)>5)
 }
});
test('the same cars every time, each with a collider that can be switched off',()=>{
 assert.deepEqual(parkedRow(u),row);assert.equal(new Set(row.map(q=>q.id)).size,row.length);
 const C=new Colliders();parkedSolids(C,row);const parts=C.build().map(m=>m.userData.part);
 assert.equal(parts.length,row.length);assert.ok(parts.every(p=>p.includes('#door')))
});
test('every vehicle that drives by itself has room beside them, turns included',async()=>{
 const {supplyRoad}=await import('../src/city/supply-road.js'),{boulevardCircuit}=await import('../src/city/survey-life.js'),{bathsCircuit}=await import('../src/city/sidecars.js');
 const world={uptown:u,groundAt:roadHeight},box=(q,p)=>{const c=Math.cos(q.yaw),s=Math.sin(q.yaw),x=p.x-q.x,z=p.z-q.z;return Math.hypot(Math.max(0,Math.abs(x*c-z*s)-SIZE[0]/2),Math.max(0,Math.abs(x*s+z*c)-SIZE[2]/2))};
 const worst=(pts,half)=>{const bad=new Map();for(const p of pts)for(const q of row){const d=box(q,p);if(d<half&&d<(bad.get(q.id)??9))bad.set(q.id,+d.toFixed(2))}return [...bad]};
 assert.deepEqual(worst(supplyRoad(world).pts,1.6),[],'convoy');assert.deepEqual(worst(boulevardCircuit(world).pts,1.6),[],'boulevard');assert.deepEqual(worst(bathsCircuit(u,roadHeight).pts,1.1),[],'baths')
});
