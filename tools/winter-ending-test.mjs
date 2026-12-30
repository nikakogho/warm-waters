import test from 'node:test';
import assert from 'node:assert/strict';
import {standing} from '../src/winter/ending.js';
import {missed} from '../src/ui/fatal-hit.js';
const row=(...a)=>a.map(alive=>({alive:!!alive}));
test('only the living dig in the ending',()=>{
 assert.deepEqual(standing(row(1,1,1,1)),[0,1,2,3]);assert.deepEqual(standing(row(0,1,0,1)),[1,3]);
 assert.deepEqual(standing(row(0,0,0,0)),[]);assert.deepEqual(standing([]),[0,1,2,3])
});
test('"You fell" is kept for a death',()=>{
 for(const r of ['civilian','yield','door','time','gela'])assert.equal(missed(r),true,r);
 for(const r of ['slide',null,undefined])assert.equal(missed(r),false)
});
