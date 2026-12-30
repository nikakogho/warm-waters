import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {Batch,Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {along} from '../src/city/survey-sites.js';
import {prisonSites,buildPrisonSites} from '../src/city/prison-sites.js';
import {districtAt} from '../src/city/occupation.js';
import {warPlaces,DISTRICTS} from '../src/city/war-plan.js';
import {fortSites} from '../src/city/fort-sites.js';
import {hotelSite} from '../src/city/hotel.js';

const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
Object.assign(u,{ground:roadHeight,along});
const sites=u.prisons=prisonSites(u);
test('One reachable street address per district, including the Baths outside the district war',()=>{
 assert.deepEqual(sites.map(s=>s.id).sort(),['baths',...Object.keys(DISTRICTS)].sort());
 const lots=[...warPlaces(u),...fortSites(u),hotelSite(u)];
 for(const s of sites){
  assert.equal(districtAt(s.approach,true),s.district);
  assert.equal(districtAt(s.gate,true),s.district);
  const [m,n]=s.local(s.approach.x,s.approach.z);
  assert.ok(Math.abs(m-(s.id==='stairs'?1.7:0))<1e-5&&n>40);
  for(let x=-32;x<=32;x+=2)for(let z=-32;z<=32;z+=2){
   const p=s.at(x,z);
   if(Math.max(Math.abs(x),Math.abs(z))<=28)assert.equal(districtAt(p,true),s.district);
   assert.ok(s.inside(p.x,p.z,.00001));
   assert.ok(u.distance(p.x,p.z)>35,s.id+' intersects the street');
   for(const f of lots)assert.ok(f.inside?!f.inside(p.x,p.z):Math.hypot(p.x-f.x,p.z-f.z)>11,s.id+' intersects '+f.id)
  }
 }
});
test('Six retaining slabs support the full yard, both openings and the outside walkway',()=>{
 const C=new Colliders(),ph=new Physics();
 assert.equal(buildPrisonSites(new Batch(),C,u),sites);
 ph.build(C.build());
 const down=new Vector3(0,-1,0);
 for(const s of sites){
  for(const x of [-31,-23,-18,0,18,31])for(const z of [-31,-16,0,16,31]){
   const hit=ph.raycast(s.at(x,z,.45),down,1);
   assert.ok(hit&&Math.abs(hit.point.y-s.y)<.001,s.id+' missing deck')
  }
  for(const x of [-23,0,20]){
   const p=s.at(x,31.86,.02);
   assert.equal(!!ph.depenetrate(p,.35,1.85).wall,x===20)
  }
 }
});
