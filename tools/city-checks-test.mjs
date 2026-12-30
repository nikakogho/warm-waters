import test from 'node:test';
import assert from 'node:assert/strict';
import {affected,verifySession,checks} from './lib/city-checks.mjs';
import {existsSync} from 'node:fs';
test('city selection runs the coupled systems and never treats docs as gameplay',()=>{
 assert.deepEqual(affected(['docs/war.md']),[]);
 const jobs=affected(['src/city/war-plan.js','src/city/war-depots.js','src/city/activities.js']);
 for(const name of ['district','routes','telephone','capture','depots','explore','rescue'])assert.ok(jobs.includes(name),name);
 assert.equal(jobs.length,new Set(jobs).size);
 for(const [name] of Object.values(checks))assert.ok(existsSync('tools/'+name+'.mjs'),name)
});
test('a surviving player and green process alone do not prove the actual rescue',()=>{
 const r={errors:[],problems:[],style:'cautious',events:[[1,'captive:freed','c2'],[2,'alarm:disabled','alarmNorth']],clips:[{label:'outcome'}],end:{hp:100}};
 assert.deepEqual(verifySession('rescue',r),[]);
 for(const change of [{events:[...r.events].reverse()},{clips:[]},{problems:['No prompt']},{end:{hp:0}},
  {events:[...r.events,[3,'ai:sighting','roof']]},{events:[r.events[0],[2,'alarm:disabled','alarmSouth']]}])
  assert.ok(verifySession('rescue',{...r,...change}).length)
});
test('street errand needs acceptance, pickup and drop, including when it comes under fire',()=>{
 const r={style:'explore',problems:[],errors:[],clips:[{label:'outcome'}],end:{hp:40},events:['baths','laundry0','laundry1'].map((id,i)=>[i,'interact',id])};
 r.events.push([4,'ai:sighting','east']);
 assert.deepEqual(verifySession('explore',r),[]);
 r.events.shift();assert.ok(verifySession('explore',r).length)
})

test('a paid errand can expose a near-fatal detection in its outcome',async()=>{
 const {playOutcome}=await import('./lib/city-checks.mjs');
 const r={events:[[30.77,'ai:sighting','street1'],[31,'ai:sighting','north1']],end:{hp:1,alert:'combat'}};
 assert.deepEqual(playOutcome(r),{hp:1,alert:'combat',firstSeen:{at:30.77,by:'street1'},alarm:false});
 r.events.push([35,'alarm:triggered']);assert.ok(playOutcome(r).alarm)
});

test('tip requires the paid request, map walk, rescue and wire in one quiet life',()=>{
 const r={errors:[],problems:[],style:'explore',end:{hp:100},clips:[{label:'landing',pos:[-32,7,-28]},{label:'outcome'}],
  tipPath:[{x:-46,z:13},{x:-31.5,z:-27.5}],events:[[1,'interact','baths'],[2,'interact','laundry0'],[3,'interact','laundry1'],[4,'captive:freed','c2'],[5,'alarm:disabled','alarmNorth']]};
 assert.deepEqual(verifySession('tip',r),[]);
 const approach={...r,clips:[{label:'bearing',pos:[-37.6,4.2,-26]},r.clips[1]],tipPath:[r.tipPath[0],{x:-37.5,z:-26.5},r.tipPath[1]]};
 assert.deepEqual(verifySession('bearing',approach),[]);
 assert.deepEqual(verifySession('tip',approach),['Missed porter landmark']);
 assert.deepEqual(verifySession('bearing',{...approach,events:[...r.events,[8,'ai:sighting','north1']]}),['Quiet route exposed']);
 assert.deepEqual(verifySession('tip',{...r,tipPath:[]}),['Missed porter landmark']);
 assert.match(verifySession('tip',{...r,events:r.events.slice(0,3)})[0],/c2/);
 r.events.push([6,'ai:sighting','north1']);assert.deepEqual(verifySession('tip',r),['Quiet route exposed']);
 assert.deepEqual(verifySession('explore',r),[])
});
