import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {replayIds,isHostedReplay} from '../src/core/replay-route.js';

const memory=new Map(),touches=[];
globalThis.localStorage={
 getItem(k){touches.push(k);return memory.get(k)??null},
 setItem(k,v){touches.push(k);memory.set(k,v)},
 removeItem(k){touches.push(k);memory.delete(k)}
};
globalThis.location={search:'?mission=winter&replay=winter&survey=1'};
const {replayPrefix,latestReplay,clearReplay}=await import('../src/core/replay-storage.js');
const {createCheckpoints}=await import('../src/story/checkpoint.js');
const {createResults}=await import('../src/story/results.js');
const {cityKey,tripKey}=await import('../src/city/trips.js');
const {installTravel}=await import('../src/core/travel.js');
const {installJournal}=await import('../src/core/journal.js');

test('replay saves, scores, migrations, travel, journal and clears never touch normal slots',()=>{
 const writes=[];
 globalThis.window={desktop:{journal:s=>writes.push(s)}};
 globalThis.addEventListener=()=>{};
 const g={bus:new Bus(),THREE,world:{markers:{},bounds:{containsPoint:()=>true}},
  mission:{id:'winter'},player:{pos:new THREE.Vector3(),health:90,pitch:0,yaw:0,medkits:1,rocks:4},
  ai:{enemies:[]},weapons:{slots:[]},story:{snapshot:()=>({time:15}),valid:()=>true},stats:{},ui:{},difficultyId:'rebel'};
 const cp=createCheckpoints(g,g.story),results=createResults(g);
 installTravel(g);installJournal(g);
 assert.equal(cityKey,replayPrefix+'ww.city.v1');
 assert.equal(tripKey('mast'),replayPrefix+'warm-water-trip-checkpoint:mast');
 assert.ok(cp.save('test'));
 assert.equal(cp.latest().story.time,15);
 assert.equal(latestReplay().mission,'winter');
 results.record('rebel',{rank:'A',time:15});
 assert.equal(results.best('rebel').rank,'A');
 g.bus.emit('state',{state:'playing'});g.bus.emit('state',{state:'complete'});
 results.clear(true);cp.clear(true);clearReplay();
 assert.equal(latestReplay(),null);
 assert.deepEqual(writes,[]);
 assert.deepEqual(touches.filter(k=>!k.startsWith('ww.replay.v1:')),[]);
});

test('hosted replay results belong to the guest mission and selected layout only',()=>{
 const page={mission:{id:'stairs'},replayId:'cups'};
 const scores=createResults(page,{replayId:'cups',survey:true});
 scores.record('rebel',{rank:'S',time:50});
 assert.ok(scores.key.endsWith('survey:cups:warm-water-results:cups'));
 const title={mission:{id:'baths'}};
 assert.equal(createResults(title,{replayId:'cups',survey:true}).best('rebel').rank,'S');
 assert.equal(createResults(title,{replayId:'cups',survey:false}).best('rebel'),null);
 assert.equal(createResults(title,{replayId:'stairs',survey:true}).best('rebel'),null);
 assert.ok(createResults(page).key.endsWith('warm-water-results:cups'));
});

test('14 chapter/layout slots stay distinct, invalid newest is ignored, clearing one preserves the rest',async()=>{
 const profiles=new Set();
 let i=0,first;
 for(const id of replayIds)for(const full of [true,false]){
  const host=isHostedReplay(id,full),mission=host?'stairs':id;
  location.search='?mission='+mission+'&survey='+Number(full)+'&replay='+id;
  const mod=await import('../src/core/replay-storage.js?case='+(++i));
  first??=mod;
  const s={v:1,mission,difficulty:'rebel',player:{pos:[1,2,3]},weapons:{},enemies:[],story:{time:i}};
  const key=mod.replayKey(host?'ww.city.v1':'warm-water-checkpoint:'+id);
  profiles.add(key);
  localStorage.setItem(key,JSON.stringify(host?{mission,survey:full,checkpoint:s}:s));
  mod.replaySaved(true);
  if(host)assert.equal(localStorage.getItem(mod.replayKey('savedAt')),null);
  mod.replaySaved();
  assert.ok(+localStorage.getItem(mod.replayKey('savedAt'))>0);
  localStorage.setItem(mod.replayKey('savedAt'),String(i));
  assert.equal(latestReplay().story.time,i);
  assert.equal(latestReplay().mission,id);
  assert.equal(latestReplay().survey,full);
 }
 assert.equal(profiles.size,14);
 localStorage.setItem([...profiles].at(-1),'broken');
 assert.equal(latestReplay().story.time,13);
 first.clearReplay();
 assert.equal(first.replaySave('baths',true),null);
 assert.equal(first.replaySave('baths',false).story.time,2);
});
