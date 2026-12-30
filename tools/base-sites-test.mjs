import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {Batch,Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {along} from '../src/city/survey-sites.js';
import {prisonSites} from '../src/city/prison-sites.js';
import {baseSites,buildBaseSites,bathsBase} from '../src/city/base-sites.js';
import {districtAt} from '../src/city/occupation.js';
import {warPlaces,DISTRICTS} from '../src/city/war-plan.js';
import {fortSites} from '../src/city/fort-sites.js';
import {hotelSite} from '../src/city/hotel.js';

const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
Object.assign(u,{ground:roadHeight,along});
const sites=u.bases=baseSites(u),prisons=prisonSites(u),forts=fortSites(u),hotel=hotelSite(u);
test('A separate base inside every district with no lost roads or military objectives',()=>{
 assert.deepEqual(sites.map(s=>s.id).sort(),['baths',...Object.keys(DISTRICTS)].sort());
 const places=warPlaces(u);
 for(const s of sites){
  assert.equal(districtAt(s.approach,true),s.id);
  const [m,n]=s.local(s.approach.x,s.approach.z);
  assert.ok(Math.abs(m)<1e-5&&n>66);
  assert.ok(Math.abs(s.approach.y-s.y)/(n-66)<.24);
  function check(p){
   assert.equal(districtAt(p,true),s.id);
   for(const other of [...sites,...prisons])if(other!==s)assert.ok(!other.inside(p.x,p.z,1));
   assert.ok(!hotel.inside(p.x,p.z,2));
   for(const f of forts)assert.ok(!f.inside(p.x,p.z));
   for(const q of places)assert.ok(Math.hypot(q.x-p.x,q.z-p.z)>10);
  }
  for(let x=-56;x<=56;x+=2)for(let z=-56;z<=56;z+=2){
   const p=s.at(x,z);
   assert.ok(s.inside(p.x,p.z,.001));
   assert.ok(u.distance(p.x,p.z)>35,s.id+' over the street');
   if(s.id!=='baths')assert.ok(roadHeight(p.x,p.z)<s.y);
   check(p)
  }
  for(let z=56;z<=n;z+=2)for(const x of (z<=66?[-42,-24,0,10]:[-6,0,6]))check(s.at(x,z));
 }
});
test('The Baths ramp aims between #528 and #591 at the old wall',()=>{
 const s=bathsBase();
 const x=s.x+(165-s.z)*Math.tan(s.yaw);
 assert.ok(Math.abs(x-93.125)<.01);
});
test('Load bearing decks meet both entries without a step or blocking rail',()=>{
 const C=new Colliders(),ph=new Physics(),down=new Vector3(0,-1,0);
 assert.equal(buildBaseSites(new Batch(),C,u),sites);
 ph.build(C.build());
 for(const s of sites){
  for(const x of [-55,-40,0,20,55])for(const z of [-55,0,55]){
   const hit=ph.raycast(s.at(x,z,.5),down,1);
   assert.ok(hit&&Math.abs(hit.point.y-s.y)<.001,s.id+' missing floor')
  }
  for(const x of [-51,-40,0,30]){
   const p=s.at(x,55.86,.02);
   assert.equal(!!ph.depenetrate(p,.35,1.85).wall,x< -42||x>10)
  }
 }
});
