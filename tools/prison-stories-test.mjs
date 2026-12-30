import test from 'node:test';
import assert from 'node:assert/strict';
import {PRISON_STORIES} from '../src/city/prison-stories.js';
import {DISTRICTS} from '../src/city/war-plan.js';
import {NAMES} from '../src/story/voices/cast.js';

test('Every full-scale district has a distinct civilian and prison',()=>{
 const stories=Object.values(PRISON_STORIES);
 assert.deepEqual(Object.keys(PRISON_STORIES).sort(),['baths',...Object.keys(DISTRICTS)].sort());
 for(const field of ['title','role','name','variant'])
  assert.equal(new Set(stories.map(s=>s[field])).size,stories.length,field);
 assert.deepEqual(stories.map(s=>s.variant).sort(),[0,1,2,3,4,5]);
 for(const s of stories){
  assert.ok(!Object.values(NAMES).includes(s.name),s.name);
  assert.ok(s.brief.split(' ').includes(s.name),s.brief)
 }
});

test('Prison text fits one short prompt per rescue stage',()=>{
 for(const [district,s] of Object.entries(PRISON_STORIES)){
  for(const [k,n] of Object.entries({title:24,name:16,role:20,brief:65,progress:55,freed:55})){
   const text=s[k];
   assert.ok(text&&text===text.trim()&&text.length<=n&&!text.includes('\n'),district+' '+k)
  }
 }
});
