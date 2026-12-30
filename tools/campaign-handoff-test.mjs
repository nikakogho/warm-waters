import assert from 'node:assert/strict';
import {writeHandoff} from '../src/city/campaign.js';
import {cityKey} from '../src/city/trips.js';

const old=JSON.stringify({mission:'baths',checkpoint:{mission:'baths'}});
const next={mission:'stairs',checkpoint:{mission:'stairs',player:{health:73}}};
const href='http://localhost/?city=1&survey=1&mission=baths&auto=1&diff=rebel#test';
function browser(before=old){
 const db=new Map(),state={test:true};
 if(before!==null)db.set(cityKey,before);
 const location=new URL(href);
 const localStorage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)};
 const history={state,replaceState(s,title,url){
  assert.equal(s,state);
  assert.equal(localStorage.getItem(cityKey),JSON.stringify(next));
  location.href=url.href
 }};
 return {history,localStorage,location}
}
const resumes=env=>env.location.searchParams.get('mission')===JSON.parse(env.localStorage.getItem(cityKey))?.checkpoint.mission;
// Control: the former storage-only write leaves the checkpoint ineligible on reload.
const stale=browser();
assert.ok(resumes(stale));
stale.localStorage.setItem(cityKey,JSON.stringify(next));
assert.equal(resumes(stale),false);

const ok=browser();
writeHandoff(next,ok);
assert.ok(resumes(ok));
assert.equal(ok.location.href,href.replace('mission=baths','mission=stairs'));
assert.throws(()=>writeHandoff({...next,checkpoint:{mission:'baths'}},ok),/Invalid chapter/);
assert.ok(resumes(ok));

const full=browser();
full.localStorage.setItem=()=>{throw Error('storage full')};
assert.throws(()=>writeHandoff(next,full),/storage full/);
assert.equal(full.location.href,href);
assert.ok(resumes(full));
for(const before of [old,null]){
 const hidden=browser(before);
 hidden.history.replaceState=()=>{throw Error('inactive')};
 assert.throws(()=>writeHandoff(next,hidden),/inactive/);
 assert.equal(hidden.localStorage.getItem(cityKey),before);
 assert.equal(hidden.location.href,href)
}
console.log('Campaign handoff: stale URL reproduced, reload match, state and query preserved, storage and inactive page rollback OK');
