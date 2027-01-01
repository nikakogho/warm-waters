import test from 'node:test';import assert from 'node:assert/strict';
import {shelve,swap,kept,progress,SHELF} from '../src/city/campaign-shelf.js';import {cityKey as KEY} from '../src/city/trips.js';
const store=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}};
const run=(mission,xp=0,roaming=false,name='')=>({mission,name,difficulty:'rebel',progression:{xp},checkpoint:{story:{roaming}}});
const put=(s,v)=>s.setItem(KEY,JSON.stringify(v));
test('a further campaign counts for more',()=>{assert.ok(progress(run('stairs'))>progress(run('baths',9e9,true)));assert.ok(progress(run('stairs',0,true))>progress(run('stairs',4000)));assert.equal(progress(null),-1);assert.equal(progress({}),-1)});
test('a new game keeps the old campaign, and hasty new games do not push it off',()=>{
 const s=store();put(s,run('stairs',900,true,'long'));assert.ok(shelve(s));s.removeItem(KEY);
 put(s,run('baths',5,false,'short'));assert.equal(shelve(s),false);assert.equal(kept(s).name,'long')
});
test('swapping gives it back and keeps the other one',()=>{
 const s=store();put(s,run('stairs',900,true,'long'));shelve(s);put(s,run('baths',5,true,'short'));
 assert.equal(swap(s).name,'long');assert.equal(JSON.parse(s.getItem(KEY)).name,'long');assert.equal(kept(s).name,'short');assert.equal(swap(s).name,'short');assert.equal(kept(s).name,'long')
});
test('nothing to keep, damaged or full storage: the game goes on',()=>{
 const s=store();assert.equal(shelve(s),false);assert.equal(swap(s),null);s.setItem(KEY,'{');s.setItem(SHELF,'?');assert.equal(shelve(s),false);assert.equal(kept(s),null);assert.equal(swap(s),null);
 const full=store();put(full,run('stairs'));full.setItem=()=>{throw Error('quota')};assert.equal(shelve(full),false)
});
