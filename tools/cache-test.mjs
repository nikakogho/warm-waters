import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pick,recesses} from '../src/city/caches.js';
import {makeSurvey,roadHeight,surveyLimits} from '../src/city/ribbon.js';
const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
const spots=recesses({...u,ground:roadHeight});
test('all eight side streets have a cache off the boulevard with a unique save key',()=>{
 const [west,north]=surveyLimits(u.lines);
 for(const line of u.lines)for(const [x,z] of line)assert.ok(x-west>=40&&z-north>=40);
 assert.equal(u.lanes.length,8);
 assert.deepEqual(spots.map(s=>s.key),u.lanes.map(l=>'cache:'+l.label));
 assert.equal(new Set(spots.map(s=>s.key)).size,u.lanes.length);
 for(const s of spots)assert.ok(u.distance(s.x,s.z)>=12.95&&s.district)
});
test('a missed latch resets progress and all lock patterns are solvable',()=>{
 for(const {seed} of spots)for(const skilled of [false,true]){
  const l=pick(seed,skilled);
  const hit=()=>{l.tick(l.center/(skilled?.87:1.12));return l.press()};
  assert.equal(hit(),'next');assert.equal(l.press(),'jam');assert.equal(l.pins,0);
  assert.deepEqual([hit(),hit(),hit()],['next','next','open'])
 }
 assert.ok(pick(0,true).width>pick(0,false).width)
});
