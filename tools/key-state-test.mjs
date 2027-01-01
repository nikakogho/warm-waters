import test from 'node:test';
import assert from 'node:assert/strict';
import {keyState,advanceKey,chooseKey,keyOptions} from '../src/city/key-state.js';
import {SITE as site} from '../src/city/key-site.js';
const save=s=>keyState(JSON.parse(JSON.stringify(s)));
const visit=()=>keyState({phase:'visit',remaining:45,foot:site.walk[0]});
const use=(s,id,q=site[id],paired=true)=>chooseKey(s,site,id,paired,q);
test('An untouched or missed visit commits nothing. Dispatch holds the next visit.',()=>{
 const s=visit();
 assert.equal(keyState().outcome,null);advanceKey(s,46);assert.equal(s.phase,'drive');assert.equal(s.foot,null);
 assert.equal(s.outcome,null);assert.ok(use(s,'read',site.desk));assert.ok(use(s,'recall',site.radio));
 const next=save(s);next.phase='visit';next.foot=site.walk[0];advanceKey(next,90);
 assert.equal(next.phase,'recalled');assert.equal(next.outcome,null)
});
test('Publication survives old records, a missing radio and death without a replacement',()=>{
 for(const dead of [false,true]){
  const s=visit();
  if(dead)s.phase='dead';
  assert.ok(use(s,'read',site.desk,false));assert.equal(use(s,'recall',site.radio,false),false);
  assert.ok(use(s,'publish',site.publish,false));
  const t=save(s);assert.equal(t.outcome,'published');assert.equal(t.dead,dead);
  assert.equal(t.phase,dead?'dead':'resolved');assert.deepEqual(keyOptions(t,site,true),[])
 }
});
for(const car of ['ok','stolen','wrecked'])for(const pick of ['return','hearing']){
 test('One signed concession after a physical handover · '+car+' · '+pick,()=>{
  let s=visit();s.escort='lost';s.car=car;
  assert.equal(use(s,'take',s.foot),false);
  assert.ok(use(s,'read',site.desk));assert.ok(use(s,'recall',site.radio));
  s=save(s);assert.ok(use(s,'take',s.foot));assert.equal(use(s,'deliver',site.contact),false);
  s.foot=site.contact;s=save(s);assert.equal(use(s,'deliver',site.desk),false);
  assert.ok(use(s,'deliver',site.contact));advanceKey(s,900);
  s=save(s);assert.equal(keyOptions(s,site,true).length,2);
  assert.ok(use(s,pick,pick==='return'?site.keys:site.hearing));s=save(s);
  assert.equal(s.outcome,pick==='hearing'?'hearing':car==='ok'?'keys':'staff');assert.equal(s.car,car);assert.equal(s.escort,'lost');
  assert.equal(use(s,'publish'),false);assert.equal(use(s,'return',site.keys),false);assert.equal(use(s,'hearing'),false)
 })
}
test('Street surrender allows live custody, and snapshots have independent subrecords',()=>{
 const s=visit();s.phase='yielded';s.cars={distance:123};s.people={health:65};s.review={};
 assert.ok(use(s,'read',site.desk));const t=keyState(s);t.cars.distance=200;t.people.health=12;
 assert.equal(s.cars.distance,123);assert.equal(s.people.health,65);
 assert.ok(use(s,'take',s.foot,false));assert.equal(save(s).phase,'custody')
})
