import test from 'node:test';import assert from 'node:assert/strict';
import {summarise,text,serious} from './lib/play-summary.mjs';
const run=(o={})=>({mission:'baths',difficulty:'rebel',time:120,result:'dead',sections:{scout:20,clear:100},frames:{maxMs:30},events:[{type:'ai:sighting',enemyId:'kitchen-0'},{type:'alert',level:'combat'},
 {type:'enemy:killed',weapon:'ak'},{type:'player:damaged',damage:40},{type:'player:died',phase:'clear',pos:[10,1,10]}],...o});
test('groups by mission and level, and joins deaths at one place',()=>{
 const r=summarise([run(),run({events:[{type:'player:died',phase:'clear',pos:[20,1,12]}]}),run({difficulty:'story',result:'complete',events:[]})]);
 assert.equal(r.length,2);assert.deepEqual([r[0].died,r[0].done,r[0].kills,r[0].hurt,r[0].sight],[2,0,1,40,1]);assert.deepEqual(r[0].deaths.map(d=>d.n),[2]);
 assert.deepEqual(r[0].phases[0],['clear',200]);assert.deepEqual(r[0].seers,[['kitchen',1]]);assert.match(text(r),/Died 2 times in "clear"/)
});
test('leaves short runs and idle restarts out, and says when the log was full',()=>{
 assert.equal(serious(run({time:17})),false);assert.equal(serious(run({result:'restart',events:[]})),false);
 const r=summarise([run({time:17}),run({events:Array(180).fill({type:'stall'})})]);assert.equal(r[0].left,1);assert.equal(r[0].cuts,1);assert.match(text(r),/too low/);
 assert.doesNotThrow(()=>text(summarise([run({time:5})])));assert.doesNotThrow(()=>text(summarise([])))
});
