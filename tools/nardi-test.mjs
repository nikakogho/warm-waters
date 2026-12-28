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

import {startBoard,resume,start,choose} from '../src/city/nardi.js';
test('a single opposing stone is hit and must re-enter before all others',()=>{
 const a=Array(26).fill(0),b=a.slice();a[8]=1;b[20]=1;b[7]=2;
 const move=plays(a,[3],b)[0];
 assert.equal(move.rival[25],1);assert.equal(move.rival[20],0);
 assert.equal(plays(move.rival,[1],move.next)[0].from,25);
 a[3]=2;assert.deepEqual(plays(move.rival,[3],a),[]);
 b[20]=2;assert.deepEqual(plays(a,[3],b),[])
});
test('full games restore only legal positions and block premature bearing off',()=>{
 const s=start(true);assert.deepEqual(resume(s),s);assert.equal(count(startBoard(true)),15);
 assert.ok(plays(s.you,[6],s.vano).every(m=>m.to>0));
 s.vano[1]=1;s.vano[24]--;assert.equal(resume(s),undefined)
});
test('opponents finish contact matches without invalid turns',()=>{
 let seed=1;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
 for(let game=0;game<6;game++){
  let a=startBoard(true),b=startBoard(true);
  for(let i=0;i<500&&count(a)&&count(b);i++){
   let dice=roll(rng);
   for(;;){
    const options=plays(a,dice,b);if(!options.length)break;
    const m=choose(options);a=m.next;b=m.rival;dice=m.left;
    assert.equal(a.some((n,i)=>i&&i<25&&n&&b[25-i]),false)
   }
   [a,b]=[b,a]
  }
  assert.equal(Math.min(count(a),count(b)),0)
 }
});

import {point} from '../src/city/nardi-board.js';
test('player points and reversed opponent points are spatially identical, starting piles clear each other',()=>{
 const points=[];
 for(let n=1;n<=24;n++){
  const p=point(n);assert.deepEqual(p.toArray(),point(25-n,-1).toArray());
  assert.ok(Math.abs(p.x)<.332&&Math.abs(p.z)<.229);
  for(const q of points)assert.ok(p.distanceTo(q)>=.05);
  points.push(p)
 }
 const a=startBoard(true),stacks=[];
 for(const side of [-1,1])for(let n=1;n<=24;n++)for(let i=0;i<a[n];i++){
  const p=point(n,side,i);
  for(const q of stacks)assert.ok(Math.abs(p.y-q.y)>=.01399||p.distanceTo(q)>=.04999);
  stacks.push(p)
 }
 assert.equal(stacks.length,30)
});
test('JSON resume rejects collision, extra bar men or paid-out games',()=>{
 const a=start(false);
 assert.deepEqual(resume(JSON.parse(JSON.stringify(a))),a);
 a.vano[25]=1;assert.equal(resume(a),undefined);
 a.vano.fill(0);assert.equal(resume(a),undefined);
 const b=start(true);b.vano[1]=2;b.vano[24]=0;
 assert.equal(resume(b),undefined)
});
