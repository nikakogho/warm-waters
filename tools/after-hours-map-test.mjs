import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installNightBell} from '../src/city/night-bell.js';
import {installTwoHares} from '../src/city/two-hares.js';
import {destinations} from '../src/ui/directory.js';
import {category,locked} from '../src/ui/map-actions.js';

function setup(survey=true,replayId=null){
 const at=(x,z,y=0)=>new Vector3(x,y,z);
 const empty={target:()=>null};
 const city={chapters:{},jobs:empty,home:empty,weather:{daylight:1}};
 const uptown={survey,iveria:{at},subsurface:{clinic:{at},mouths:[{id:'clinic-vera',pos:at(-1689,-1776)}]}};
 const g={city,world:{uptown},bus:new Bus(),mission:{id:'stairs'},story:{roaming:true},replayId};
 city.nightBell=installNightBell(g);
 city.twoHares=installTwoHares(g);
 const leads=()=>destinations(g,false).filter(q=>q.id==='night-bell'||q.label.startsWith('Two Hares'));
 return {g,city,leads}
}
test('Both activities appear as reachable jobs with daylight directions to the night performance',()=>{
 const {g,city,leads}=setup();
 assert.equal(leads().length,2);
 for(const q of leads()){
  assert.equal(category(q),'Story & jobs');assert.ok(!locked(q));assert.notEqual(q.kind,'Story')
 }
 const play=()=>leads().find(q=>q.label.startsWith('Two Hares'));
 assert.equal(play().status,'After dark');
 city.weather.daylight=0;assert.notEqual(play().status,'After dark');
 city.chapters.running=true;assert.deepEqual(leads(),[]);
 city.chapters.running=false;g.story.roaming=false;assert.deepEqual(leads(),[])
});
test('No replay or Compact leads. A round-trip via Compact retains the bell outcome and both prints',()=>{
 const {city}=setup(),compact=setup(false);
 assert.deepEqual(compact.leads(),[]);
 assert.deepEqual(setup(true,'stairs').leads(),[]);
 city.nightBell.restore({fault:2,started:true,outcome:'fixed',flags:[false,false,true]});
 city.twoHares.restore({solo:true,pair:true});
 for(const key of ['nightBell','twoHares']){
  const saved=city[key].snapshot();
  compact.city[key].restore(saved);
  const loaded=setup().city[key];
  loaded.restore(compact.city[key].snapshot());
  assert.deepEqual(loaded.snapshot(),saved)
 }
});
