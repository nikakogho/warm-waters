import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Bus} from '../src/core/bus.js';
import {installJournal} from '../src/core/journal.js';
import rustaveli from '../src/missions/rustaveli.js';
import mast from '../src/missions/mast.js';
test('local history tracks game actions, time, inactive surrendered guards and story consequences',()=>{
 const memory=new Map(),writes=[];
 globalThis.localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
 globalThis.addEventListener=()=>{};
 globalThis.window={desktop:{journal:s=>writes.push(JSON.parse(s))}};
 const vec={toArray:()=>[1,2,3]};
 const g={mission:{id:'baths'},player:{pos:vec,eye:()=>vec,yaw:0,pitch:0,health:100,mode:'walk'},stats:{detected:1,alarms:0},
  ai:{enemies:[{id:'spared',yielded:true,alive:false},{id:'dead',alive:false}]},story:{rescued:['c2'],phase:'scout'},input:{held:new Set(),edge:new Set(['aim']),up:new Set()},bus:new Bus(),difficultyId:'rebel'};
 const state=state=>{g.state=state;g.bus.emit('state',{state})};
 installJournal(g);state('playing');
 g.journal.tick(.1,.1);g.input.edge.clear();
 state('paused');g.journal.tick(10,10);state('playing');
 g.bus.emit('ai:sighting',{enemyId:'guard'});g.story.phase='flag';g.journal.tick(.25,.25);
 state('complete');
 const r=writes.at(-1).at(-1);
 assert.deepEqual(r.sections,{scout:.1,flag:.25});
 assert.equal(r.events.find(e=>e.type==='ai:sighting').enemyId,'guard');
 assert.deepEqual(r.controls[0][1],['aim']);
 assert.deepEqual(g.journal.city.baths.spared,['spared']);
 assert.ok(g.journal.city.baths.seen);
 assert.match(rustaveli.remember(g.journal.city),/Zaira/);
 assert.notEqual(mast.remember({rustaveli:{seen:true}}),mast.remember({rustaveli:{seen:false}}));
 for(let i=0;i<12;i++){state('playing');state('dead')}
 assert.equal(g.journal.recent().length,10);
 g.journal.clear();assert.deepEqual(writes.at(-1),[]);
});
