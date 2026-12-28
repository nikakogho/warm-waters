import test from 'node:test';
import assert from 'node:assert/strict';
import {startRace,roll,plays,count,opponent} from '../src/city/nardi.js';
test('higher die takes precedence for one remaining checker and one usable roll',()=>{
 const [m,...rest]=plays([0,1,0,0,0,0,0],[3,6]);
 assert.equal(m.die,6);assert.equal(rest.length,0);assert.equal(count(m.next),0)
});
test('overshoot may only remove the highest point and both dice must play when possible',()=>{
 const legal=plays([0,1,0,1,0,0,0],[6]);
 assert.deepEqual(legal.map(m=>m.from),[3]);
 const both=plays([0,0,0,1,0,0,0],[3,1]);
 assert.deepEqual(both.map(m=>m.die),[1]);assert.equal(both[0].used,2)
});
test('all opening rolls move six checkers toward home and preserve original position',()=>{
 const a=startRace(),pips=b=>b.reduce((n,v,i)=>n+i*v,0);
 for(let i=1;i<=6;i++)for(let j=1;j<=6;j++){
  const dice=i===j?roll(()=>(i-.5)/6):[i,j];
  const moves=plays(a,dice),end=opponent(a,dice);
  assert.ok(moves.length);assert.ok(moves.every(m=>m.used===dice.length));
  assert.ok(pips(end)<pips(a));assert.ok(end.every(v=>v>=0));
  assert.deepEqual(a,startRace())
 }
});
