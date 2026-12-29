import {broadcast,REF,CUES} from '../src/world/broadcast.js';
import {Bus} from '../src/core/bus.js';
import test from 'node:test';
import assert from 'node:assert/strict';

test('The source edition without recordings can finish the Vera broadcast with all narrative cues',async()=>{
 const g={bus:new Bus(),state:'playing'},cues=[],ends=[];
 g.bus.on('broadcast:cue',e=>cues.push(e.id));
 g.bus.on('broadcast:end',e=>ends.push(e.finished));
 const b=broadcast(g,{src:null});
 await b.load();await b.decode();await b.play();
 b.update(12);g.state='paused';b.update(100);assert.equal(b.time,12);
 g.state='playing';b.update(REF);
 assert.deepEqual(cues,CUES.map(c=>c[1]));
 assert.deepEqual(ends,[true]);assert.equal(b.playing,false)
});
