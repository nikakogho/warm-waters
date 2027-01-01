import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Batch} from '../src/world/batch.js';
import {buildPrisonPuzzles,prisonInfiltration} from '../src/city/prison-infiltration.js';

function fixture(district){
 const at=(x,z,y=0)=>new Vector3(x,y,z),s={district,y:0,inside:()=>true,at,local:(x,z)=>[x,z],
  covert:at(-23,30),station:at(-27,-20),stationB:at(-27,-3),state:{},people:{prisoners:[{state:'locked'}]}};
 const p={pos:at(-27,-7,-4.4),grounded:true},cloud=[],investigate=[],controls={},g={
  player:p,ai:{alert:'calm'},weapons:{holstered:true},city:{steam:{screen:q=>cloud.push(q)}}};
 const api=prisonInfiltration(g,{challenge:(site,q,n)=>investigate.push([q,n])});
 api.attach(s,(key,text,hold,ok,act)=>controls[key]={ok,act});
 function use(key,allowed=true){
  p.pos.copy(s[key]);p.pos.z+=key==='station'?1:key==='stationB'?-1:0;
  if(key==='cache')p.pos.x+=.8;
  assert.equal(!!controls[key].ok(),allowed,key);if(allowed)controls[key].act()
 }
 return {use,g,s,p,q:s.state,api,cloud,investigate,controls}
}
for(const district of ['baths','stairs','liberty','rustaveli','vera','mast']){
 test(district+' · indoor mechanics use the existing batch and require the cellar',()=>{
  const {g,p,s,use,controls,api}=fixture(district);
  const b=new Batch();buildPrisonPuzzles(b,s);
  const tris=[...b.b.values()].reduce((n,q)=>n+q.v/2,0);
  assert(tris>0&&tris<=250,'triangles '+tris);
  use('station',false);use('stationB',false);
  g.weapons.holstered=false;use('cache',false);g.weapons.holstered=true;
  g.ai.alert='combat';use('cache',false);g.ai.alert='calm';
  p.pos.y=0;assert(!controls.cache.ok());
  use('cache');use('cache',false);assert(api.goal(s));
  api.reset();assert.equal(api.goal(s)[0],s.cache);use('station',false);
  use('cache');use(district==='liberty'?'stationB':'station');
  if(district==='vera')use('stationB');
  assert(s.state.bypass||s.state.pick);assert(!s.state.keys);
  assert.equal(s.people.prisoners[0].state,'locked');use('cache',false)
 })
}
test('Boiler Works releases cover once, at the chosen crossing',()=>{
 for(const key of ['station','stationB']){
  const {s,api,use,p,cloud}=fixture('baths');use('cache');use(key);
  api.opened(s);assert.equal(cloud.length,key==='station'?1:0);
  s.people.escort={};p.pos.copy(s.covert);api.update(s,.1,true);api.update(s,.1,true);
  assert.deepEqual(cloud,[key==='station'?s.at(-12,-13):s.at(-23,28)])
 }
});
test('shoe factory pick can be upgraded after reloading',()=>{
 const {use,q,s,api}=fixture('stairs');use('cache');use('station');api.reset();
 assert(q.pick&&!q.bypass);use('stationB');assert(q.bypass&&!q.pick);api.opened(s)
});
test('wrong permit ledger draws one responder and requires another seal',()=>{
 const {s,use,investigate,q}=fixture('liberty');use('cache');use('station');
 assert.deepEqual(investigate,[[s.station,1]]);assert(!q.bypass);use('stationB',false);
 use('cache');use('stationB');assert(q.bypass)
});
test('stage cue redirects a pair into either the yard or hall only once',()=>{
 for(const key of ['station','stationB']){
  const {use,s,investigate}=fixture('rustaveli');use('cache');use(key);
  assert.deepEqual(investigate,[[key==='station'?s.at(10,-12):s.at(0,2),2]]);
  use('cache',false)
 }
});
test('nursery pressure drains and can be primed again',()=>{
 const {use,s,api}=fixture('vera');use('cache');use('stationB',false);
 use('station');api.update(s,46,true);use('stationB',false);
 use('cache');use('station');api.update(s,44,true);use('stationB')
});
test('battery spent cutting the radio cannot also bypass the lock',()=>{
 const {use,q,api}=fixture('mast');use('cache');use('stationB');
 assert(q.fuse&&q.batteryUsed&&!q.bypass);api.reset();use('station',false);use('cache',false)
});
