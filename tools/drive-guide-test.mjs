import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeSurvey} from '../src/city/ribbon.js';
import {along} from '../src/city/survey-sites.js';
import {driveGuide} from '../src/city/drive-guide.js';

const survey=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
function street(s,offset=0){
 const [x,z]=along(survey.lines[0],s,offset);
 return {x,z}
}
function setup(pos,pin,u=survey){
 const g={world:{uptown:{survey:true,...u}},city:{pin},player:{mode:'drive',pos,speed:10},vehicles:{driver:{}}};
 const guide=driveGuide(g);
 return {g,read:()=>guide(g.city.pin),guide}
}

test('Scout to detention yard counts road metres and follows the bend, leaving the destination intact',()=>{
 const pin=Object.freeze(street(310,24)),{g,read}=setup(street(10),pin);
 assert.equal(Math.round(read().metres),300);
 for(const s of [100,125,150]){
  g.player.pos=street(s);
  const q=read(),expected=street(s+23);
  assert.equal(Math.round(q.metres),310-s);
  assert.ok(Math.hypot(q.x-expected.x,q.z-expected.z)<.1)
 }
 g.player.pos=street(295);
 assert.equal(read(),null);
 assert.equal(g.city.pin,pin)
});
test('change destination, reverse and recover after passing the original start',()=>{
 const {g,read}=setup(street(150),street(310,24));
 assert.equal(Math.round(read().metres),160);
 g.player.pos=street(100);
 assert.equal(Math.round(read().metres),210);
 g.city.pin=street(10);
 assert.equal(Math.round(read().metres),90);
 Object.assign(g.city.pin,street(310,24));
 assert.equal(Math.round(read().metres),210)
});
test('retain direct bearing on foot, on a turret, for moving or unselected targets and off network',()=>{
 const {g,read,guide}=setup(street(10),street(310,24));
 assert.equal(guide({...g.city.pin}),null);
 for(const detail of [{transport:0},{incident:1},{prompt:'Talk'}]){
  g.city.pin={...street(310,24),...detail};assert.equal(read(),null)
 }
 g.city.pin=street(310,24);
 g.player.mode='walk';assert.equal(read(),null);
 g.player.mode='drive';g.vehicles.driver.post=true;assert.equal(read(),null);
 g.vehicles.driver.post=false;g.player.pos=street(100,45);assert.equal(read(),null);
 g.player.pos=street(10);g.city.pin=street(100,70);assert.equal(read(),null);
 assert.equal(setup(street(10),street(310),{survey:false}).read(),null)
});
test('nearby hairpin destination still requires a trip around the block',()=>{
 const lines=[[[0,0],[0,-160],[24,-160],[24,0]]];
 const {read}=setup({x:0,z:-10},{x:24,z:-10},{lines,distance:()=>0});
 assert.deepEqual(read(),{x:0,z:-33,metres:324})
});
test('disconnected street falls back without repeating a graph search every frame',()=>{
 const lines=[[[0,0],[0,-160]],[[50,0],[50,-160]],[[100,0],[100,-160]]];
 let scans=0;
 const network=new Proxy(lines,{get(a,k){scans++;return a[k]}});
 const {g,read}=setup({x:0,z:-10},{x:100,z:-10},{lines:network,distance:()=>0});
 assert.equal(read(),null);
 const first=scans;
 for(let i=0;i<10;i++){g.player.pos.z--;assert.equal(read(),null)}
 assert.equal(scans,first);
 g.player.pos.z-=10;assert.equal(read(),null);assert.ok(scans>first)
});

function approach(){
 const pin={...street(2924),label:'Vera Park'},story={...street(780),label:'The Second Winter'};
 const {g,guide}=setup(street(2900),pin);
 g.time=12;
 guide(pin);
 g.player.pos=street(2922);
 return {pin,story,g,guide}
}
test('Vera arrival replaces the distant story arrow for six simulation seconds, including time parked',()=>{
 const {g,guide,story}=approach();
 g.city.pin=null;
 assert.equal(guide(story).notice,'Vera Park · Arrived');
 g.time+=3;
 assert.equal(guide(null).notice,'Vera Park · Arrived');
 g.time+=3;
 assert.equal(guide(story),null)
});
test('drive-through arrival clears at 25m and never retriggers on return',()=>{
 const {g,guide,story,pin}=approach();
 g.city.pin=null;
 assert.ok(guide(story).notice);
 g.player.pos={x:pin.x+25,z:pin.z};
 assert.equal(guide(story),null);
 g.player.pos=pin;
 assert.equal(guide(story),null)
});
test('a follow-up pin, prompt or change of seat immediately ends the arrival',()=>{
 for(const cancel of [
  g=>g.city.pin={...street(745),label:'Freedom Square'},
  g=>g.city.pin={...street(745),label:'Convoy',transport:0},
  g=>g.city.pin={...street(745),label:'Call',incident:0},
  g=>{g.player.mode='walk'},g=>{g.vehicles.driver.post=true},()=>({prompt:'Leave vehicle'})
 ]){
  const {g,guide,story}=approach();
  g.city.pin=null;
  assert.ok(guide(story).notice);
  const next=cancel(g),cue=guide(next);
  assert.ok(!cue?.notice);
  if(next?.label==='Freedom Square')assert.ok(cue.metres>2000);
  g.city.pin=null;g.player.mode='drive';g.vehicles.driver.post=false;
  assert.equal(guide(story),null)
 }
});
test('report, escape, transport, on-foot and distant cancellations never announce a driving arrival',()=>{
 for(const change of [
  p=>p.transport=0,p=>p.incident=1,p=>p.escape=[{x:1,z:1}],
  (p,g)=>g.player.mode='walk',(p,g)=>g.player.pos=street(2890)
 ]){
  const {g,guide,pin,story}=approach();
  change(pin,g);guide(pin);
  g.city.pin=null;
  g.player.mode='drive';
  assert.equal(guide(story),null)
 }
});
