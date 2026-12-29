import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3 as V,Scene} from 'three';
import {Bus} from '../src/core/bus.js';
import {blastSmoke,portableScreen} from '../src/city/steam.js';

test('a pair of plumes covers two lanes but leaves high angles and the bolt cloud alone',()=>{
 const g={scene:new Scene(),bus:new Bus()},burn=blastSmoke(g),bolt=portableScreen(g);
 const across=(screen,z,h=1.3)=>screen.blocks(new V(-6,h,z),new V(6,h,z));
 assert.equal(g.scene.children.length,0);
 bolt.start(new V(0,0,15));
 burn.start(new V());burn.update(.04);assert.equal(across(burn,0),false);
 burn.start(new V(0,0,5));burn.update(.5);bolt.update(.54);
 assert.ok(across(burn,0)&&across(burn,5)&&across(bolt,15));
 assert.equal(across(burn,0,5),false);
 assert.equal(burn.blocks(new V(0,1,0),new V(.5,1,0)),false);
 burn.update(3.2);bolt.update(3.2);
 assert.equal(across(burn,0),false);assert.equal(across(burn,5),false);
 assert.ok(across(bolt,15));
 burn.start(new V());burn.update(.6);
 assert.equal(g.scene.children.length,3);
 g.bus.emit('reset');assert.equal(across(burn,0),false);
 assert.ok(g.scene.children.every(m=>!m.visible))
});
