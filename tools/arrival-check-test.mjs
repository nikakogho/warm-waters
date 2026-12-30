import test from 'node:test';
import assert from 'node:assert/strict';
import {checkArrival} from './arrival-check.mjs';
const good=()=>({errors:[],out:['first','again'].map(pass=>({pass,frames:5500,reached:'86/86',worst:44,heavy:[{ms:44}]}))});
test('a clean repeat walk can pass, a single profile or abbreviated walk cannot',()=>{
 const r=good();assert.deepEqual(checkArrival(r),[]);
 r.out.pop();assert.ok(checkArrival(r).length);
 const short=good();short.out[1].reached='30/30';assert.match(checkArrival(short)[0],/full route/)
});
test('the two pre-fix Freedom Square walks fail for both duration and incompleteness',()=>{
 const r=good();
 for(const [i,p] of r.out.entries()){
  p.reached='79/86';p.worst=i?8348:8322;p.heavy=[{ms:p.worst,x:-747,z:i?-509:-511,draw:15}]
 }
 const issues=checkArrival(r);assert.equal(issues.length,4);
 assert.match(issues[1],/8322 ms near -747, -511/);assert.match(issues[3],/8348 ms/)
});
test('teleport fallback, missing timings, truncated traces and game errors fail closed',()=>{
 for(const patch of [{heavy:[{stuck:true},{ms:44}]},{frames:0},{heavy:[]},{worst:250,heavy:[{ms:250}]}]){
  const r=good();Object.assign(r.out[0],patch);assert.ok(checkArrival(r).length)
 }
 assert.ok(checkArrival({...good(),errors:['oops']}).length)
});
