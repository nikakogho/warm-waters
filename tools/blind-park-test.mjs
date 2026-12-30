import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {parks,closes,memory,waiting,LEASES,LEASE,HARD,WRAP,WAIT,NEED,KEEP,ONCARD,RAMNEED,RAMKEEP,INTEL} from './lib/blind-park.mjs';
const fight={alert:'combat',saves:false,lease:1,free:NEED,used:ONCARD,ram:RAMNEED,others:0};
test('a blind game waits only in a fight that cannot be saved, once, with memory to spare',()=>{
 assert.equal(parks(fight),true);
 for(const o of [{alert:'calm'},{alert:'suspicious'},{saves:true},{lease:LEASES},{free:NEED-1},{free:NaN},{used:0},{used:NaN,ram:INTEL},{used:0,ram:INTEL-1},{ram:RAMNEED-1},{others:1},{others:undefined}])assert.equal(parks({...fight,...o}),false,JSON.stringify(o));
 assert.equal(parks({...fight,used:0,ram:INTEL}),true,'on the Intel chip ordinary memory decides');
 assert.equal(LEASES,2);assert.equal(LEASE,180e3);assert.ok(WRAP<HARD&&HARD<LEASE)
});
test('a waiting game closes when abandoned, when memory runs short or cannot be read',()=>{
 const o={now:WAIT-1,since:0,free:KEEP,ram:RAMKEEP,others:0};assert.equal(closes(o),null);assert.equal(closes({...o,free:0,card:false}),null);
 assert.equal(closes({...o,now:WAIT}),'abandoned');assert.equal(closes({...o,free:KEEP-1}),'graphics memory needed');assert.equal(closes({...o,free:NaN}),'graphics memory unknown');
 assert.equal(closes({...o,others:1}),'somebody else needs the card');assert.equal(closes({...o,ram:RAMKEEP-1}),'memory needed')
});
test('graphics memory is read, and unknown without the tool',()=>{
 const m=memory(()=>'5716, 2184\n');assert.deepEqual([m.free,m.used],[5716,2184]);assert.ok(m.ram>0);assert.ok(Number.isNaN(memory(()=>{throw Error('missing')}).free))
});
test('everybody else in the queue counts, its own turns and the dead do not',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ww-park-')),put=(n,o)=>fs.writeFileSync(path.join(dir,n+'-1.json'),JSON.stringify({pid:1,task:'tools/blind-lease.mjs',cwd:'here',...o})),count=()=>waiting('here',dir,pid=>pid!==9);
 try{put(1,{});assert.equal(count(),0);put(2,{pid:9,cwd:'there'});assert.equal(count(),0);
  put(3,{task:'tools/test-a.mjs'});assert.equal(count(),1);put(4,{cwd:'there'});assert.equal(count(),2);
  assert.equal(waiting('here',path.join(dir,'missing')),1)}finally{fs.rmSync(dir,{recursive:true,force:true})}
});
