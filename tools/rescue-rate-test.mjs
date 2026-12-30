import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,rate,summary} from './lib/rescue-rate.mjs';
const run={style:'cautious',errors:[],problems:[],events:[[1,'captive:freed','c2'],[2,'alarm:disabled','alarmNorth']],clips:[{label:'outcome'}],end:{hp:100}};
test('a completed but exposed trial is a real observation and still fails strict rescue',()=>{
 const exposed=classify({...run,events:[[.8,'ai:sighting','north1'],...run.events,[3,'alarm:triggered','alarmSouth']]});
 assert.ok(exposed.exposed&&exposed.objectives&&exposed.alarm&&!exposed.quiet);
 assert.equal(exposed.first,'north1');assert.deepEqual(exposed.issues,['Quiet route exposed']);
 assert.equal(summary([classify(run),exposed]).quiet,rate(1,2))
});
test('deaths remain in the denominator, missing prompts and failed launches do not',()=>{
 const dead=classify({...run,end:{hp:0},events:[[.9,'ai:sighting','street1']],problems:['Stopped: dead','Missing captive:freed']});
 const blocked=classify({...run,problems:['No prompt at wire']});
 const totals=summary([dead,blocked,{error:'launch'}]);
 assert.equal(totals.invalid,2);assert.equal(totals.dead,rate(1,1));assert.equal(totals.objectives,rate(0,1));
 assert.equal(summary([]).quiet,'unmeasured');assert.match(rate(0,1),/0% to 79%/)
})
