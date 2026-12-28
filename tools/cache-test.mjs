import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pick,recesses} from '../src/city/caches.js';
import {makeSurvey,roadHeight,surveyLimits} from '../src/city/ribbon.js';
test('all six caches are off the boulevard with unique save keys',()=>{
 const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
 const [west,north]=surveyLimits(u.lines);
 for(const line of u.lines)for(const [x,z] of line)assert.ok(x-west>=40&&z-north>=40);
 const spots=recesses({...u,ground:roadHeight});
 assert.equal(new Set(spots.map(s=>s.key)).size,6);
 for(const s of spots)assert.ok(u.distance(s.x,s.z)>=12.95&&s.district)
});
test('a missed latch resets progress and all lock patterns are solvable',()=>{
 for(let i=0;i<6;i++)for(const skilled of [false,true]){
  const l=pick(i,skilled);
  const hit=()=>{l.tick(l.center/(skilled?.87:1.12));return l.press()};
  assert.equal(hit(),'next');assert.equal(l.press(),'jam');assert.equal(l.pins,0);
  assert.deepEqual([hit(),hit(),hit()],['next','next','open'])
 }
 assert.ok(pick(0,true).width>pick(0,false).width)
});
