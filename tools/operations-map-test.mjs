import {test} from 'node:test';
import assert from 'node:assert/strict';
import {operations} from '../src/ui/operations-map.js';

const site={x:50,z:50,id:'prison',label:'Detention yard',district:'stairs'};
test('local sabotage and final capture have different intelligence effects',()=>{
 const city={forts:{sites:[{...site}]}};
 const first=operations(city,false)[0];
 assert.match(first.summary,/The Stairs/);
 city.forts.sites[0].sabotaged=true;
 const disabled=operations(city)[0];
 assert.equal(disabled.status,'Disabled');assert.match(disabled.summary,/Capture to share/);
 city.forts.sites[0].captured=true;
 const free=operations(city)[0];
 assert.equal(free.status,'Captured');assert.match(free.summary,/shared intelligence/);
 assert.equal(first.status,'Occupied')
});
test('temporary report and permanent destination at the same point remain individually pinnable',()=>{
 const city={forts:{sites:[site]},resistance:{locations:[{...site,id:'jam-prison',summary:'Radio jammed · 5 s left'}]}};
 const [post,jam]=operations(city);
 assert.notEqual(post.label,jam.label);
 assert.equal(post.incident,undefined);assert.equal(jam.incident,'jam-prison');
 city.resistance.locations=[];
 assert.deepEqual(operations(city),[post])
});
test('missing systems and invalid destinations are omitted',()=>{
 assert.deepEqual(operations({}),[]);
 assert.deepEqual(operations({forts:{sites:[{...site,x:NaN}]}}),[])
});

test('a captured code points to eligible yards only',()=>{
 const s={...site,remaining:3},city={forts:{sites:[s],codes:1}};
 assert.match(operations(city)[0].summary,/1 duty code/);
 assert.doesNotMatch(operations(city,false)[0].summary,/duty code/);
 for(const k of ['musterUsed','captured']){
  s[k]=true;assert.doesNotMatch(operations(city)[0].summary,/duty code/);s[k]=false
 }
 s.remaining=0;assert.doesNotMatch(operations(city)[0].summary,/duty code/)
});

test('the blue phone names the actual payment before the player travels',()=>{
 const s={...site,remaining:5},city={forts:{sites:[s],codes:0},guestbook:{coat:'worn'}};
 assert.match(operations(city)[0].summary,/Spend coat to divert one sentry/);
 assert.doesNotMatch(operations(city,false)[0].summary,/coat/);
 city.forts.codes=1;
 const order=operations(city)[0].summary;
 assert.match(order,/1 duty code/);assert.doesNotMatch(order,/coat/);
 city.forts.codes=0;s.musterUsed=true;
 assert.doesNotMatch(operations(city)[0].summary,/coat/);
 s.musterUsed=false;city.guestbook.coat='spent';
 assert.doesNotMatch(operations(city)[0].summary,/coat/)
});
