import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {hostedScenes} from '../src/city/replay-scenes.js';
import {createDirector} from '../src/cine/director.js';
import {missionOf} from '../src/missions/index.js';
import {mastSite} from '../src/city/mast-site.js';
import {cookhouse} from '../src/city/cookhouse.js';
import {Batch,Colliders} from '../src/world/batch.js';

const u={survey:true,roads:[[[0,0],[0,-2200]]],ground:()=>13,chapters:{cups:[-15,-88]},mast:mastSite()};
cookhouse(new Batch(),new Colliders(),u);
const context=id=>({replayId:id,world:{uptown:u},mission:missionOf('stairs'),camera:new PerspectiveCamera(),physics:{}});
test('campaign, direct Stairs and standalone scenes retain the normal shot list',()=>{
 for(const id of [null,'baths','stairs','winter']){
  assert.equal(hostedScenes(context(id),'intro'),null)
 }
 assert.equal(hostedScenes({...context('cups'),world:{uptown:{}}},'outro'),null);
 assert.equal(hostedScenes(context('vera'),'watch1'),null)
});
for(const id of ['cups','vera','rustaveli','mast'])test(id+' uses its original beats, lines and timings with city camera paths',()=>{
 const ctx=context(id),d=createDirector(ctx,{});
 for(const mode of ['intro','outro']){
  const source=missionOf(id).text[mode],actual=d.build(mode);
  assert.deepEqual(actual.map(s=>s.id),source.map(s=>s.id));
  for(const [i,s] of actual.entries()){
   assert.ok(s.seconds>=source[i].seconds);
   assert.deepEqual(s.lines.map(l=>l.text),source[i].lines.map(l=>l.text));
   for(const l of s.lines){
    assert.ok(l.at+l.seconds<=s.seconds);
    if(id==='cups')assert.ok(l.voice.say)
   }
   for(const f of [0,.5,1]){
    d.pose(s,s.seconds*f);
    const {position,quaternion,fov}=ctx.camera;
    assert.ok([...position,...quaternion,fov].every(Number.isFinite)&&fov>25&&fov<70);
    if(id==='cups'&&s.id!=='cupsBack'){
     assert.ok(u.kitchen.inside(position.x,position.z)&&position.y>u.kitchen.nan.y)
    }
   }
  }
 }
});
