import test from 'node:test';import assert from 'node:assert/strict';
import {uniformRules,KINDS,DISTRICTS,POOLS} from '../src/city/uniform.js';
test('three different answers, one of them right, and the right one is not always in the same place',()=>{
 const r=uniformRules(7),at=[0,0,0];
 for(const d of DISTRICTS)for(let i=0;i<200;i++){const q=r.question(d);assert.equal(new Set(q.options).size,3);assert.equal(q.options[q.right],POOLS[q.kind].say(r.answer(d,q.kind)));at[q.right]++}
 for(const n of at)assert.ok(n>300,'places '+at)
});
test('a second question is a different one',()=>{const r=uniformRules(3);for(let i=0;i<99;i++)assert.notEqual(r.question('vera',['word']).kind,'word')});
test('each prisoner tells something new until nothing is left, and what he says is right',()=>{
 const r=uniformRules(5),got=new Set();for(let i=0;i<4;i++){const q=r.learn('mast',.6);assert.equal(q.value,r.answer('mast',q.kind));got.add(q.kind)}
 assert.equal(got.size,KINDS.length);assert.equal(r.learn('mast'),null);assert.equal(r.notes('mast').length,4);assert.equal(r.notes('vera').length,0);assert.equal(r.learn('nowhere'),null)
});
test('found out: every answer there changes and the notes are worthless, other districts keep theirs',()=>{
 for(let s=1;s<40;s++){const r=uniformRules(s);r.learn('vera');r.learn('stairs');const a=KINDS.map(k=>r.answer('vera',k)),b=KINDS.map(k=>r.answer('stairs',k));
  for(let n=0;n<5;n++){const before=KINDS.map(k=>r.answer('vera',k));r.changed('vera');KINDS.forEach((k,i)=>assert.notEqual(r.answer('vera',k),before[i]))}
  assert.equal(r.notes('vera').length,0);assert.deepEqual(KINDS.map(k=>r.answer('stairs',k)),b);assert.equal(r.notes('stairs').length,1)}
});
test('survives a save, and a damaged or old save',()=>{
 const r=uniformRules(9);r.changed('vera');r.learn('vera');const q=uniformRules(1);q.restore(JSON.parse(JSON.stringify(r.snapshot())));
 for(const d of DISTRICTS)for(const k of KINDS)assert.equal(q.answer(d,k),r.answer(d,k));assert.deepEqual(q.notes('vera'),r.notes('vera'));
 for(const bad of [undefined,null,{},{known:'x',turns:{vera:-3}},{known:['vera:zzz',4]}]){const z=uniformRules(2);z.restore(bad);assert.equal(z.notes('vera').length,0);assert.ok(z.question('vera').options.length===3)}
});
