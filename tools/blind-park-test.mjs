import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {parks,closes,memory,waiting,foreign,bounded,fresh,LEASES,LEASE,HARD,WRAP,WAIT,NEED,KEEP,ONCARD,RAMNEED,RAMKEEP,INTEL} from './lib/blind-park.mjs';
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
test('everybody else in the queue counts, also other runs from the same folder; only the own places and the dead do not',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'ww-park-')),dir=path.join(root,'q'),lock=path.join(root,'lock');fs.mkdirSync(dir);
 const put=(n,o)=>fs.writeFileSync(path.join(dir,n+'-1.json'),JSON.stringify({pid:n,task:'tools/blind-lease.mjs',cwd:'here',...o})),look=()=>waiting([1,2],{dir,lock,alive:pid=>pid!==9});
 try{put(1,{started:1});put(2,{});put(9,{});assert.deepEqual(look(),{others:0,lock:false,mine:2});
  put(3,{});assert.equal(look().others,1);put(4,{task:'tools/test-a.mjs'});assert.equal(look().others,2);
  for(const n of [3,4])fs.rmSync(path.join(dir,n+'-1.json'));
  fs.mkdirSync(lock);assert.equal(look().lock,false,'our own turn holds it');put(1,{});assert.equal(look().lock,true);
  assert.equal(waiting([],{dir:path.join(root,'missing'),lock,alive:()=>true}).others,1)}finally{fs.rmSync(root,{recursive:true,force:true})}
});
test('a lock without a place in the queue is somebody else once it lasts',()=>{
 const f=foreign(),q={others:0,lock:true,mine:0};assert.equal(f(q,1000),0);assert.equal(f(q,2400),0);assert.equal(f(q,2600),1);
 assert.equal(f({...q,lock:false},2700),0);assert.equal(f({...q,mine:1},3000),0);assert.equal(f({...q,mine:1},7000),0);assert.equal(f({...q,mine:1},8100),1);assert.equal(f({others:1,lock:false,mine:0},9000),1)
});
test('a page that never answers and a stopped heartbeat are noticed',async()=>{
 await assert.rejects(bounded(new Promise(()=>{}),20,'freezing'),/no answer/);assert.equal(await bounded(Promise.resolve(3),1000,'x'),3);
 const f=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ww-beat-')),'b');assert.equal(fresh(f),false);fs.writeFileSync(f,'');assert.equal(fresh(f,5000),true);assert.equal(fresh(f,5000,Date.now()+6000),false);fs.rmSync(path.dirname(f),{recursive:true})
});
