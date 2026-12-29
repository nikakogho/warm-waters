import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {installJump,markFlight} from '../src/world/mast-jump.js';

test('the launch markings stay on the tower, leaving the hillside clear',()=>{
 const boxes=[];
 markFlight({}, {box:(...args)=>boxes.push(args)});
 assert.ok(boxes.length>0);
 for(const [x,y,z] of boxes)assert.ok(x>=-7.1&&x<=-6&&y>=70&&Math.abs(z)<2)
});

test('flight unlocks only on the west stripe after pickup, persists after a refused launch and resets cleanly',()=>{
 const hooks={},offers=[],attempts=[],notes=[];
 const g={story:{phase:'radios'},player:{
  mode:'walk',pos:new Vector3(-6.1,70,.75),grounded:true,addInteractable:o=>offers.push(o),
  flight:{launch:(yaw,aim)=>{attempts.push([yaw,aim]);return attempts.length>1}}
 },bus:{on:(signal,fn)=>hooks[signal]=fn},ui:{toast:t=>notes.push(t)}};
 installJump(g);
 const restore=()=>{offers.length=0;hooks.reset();assert.equal(offers.length,1);return offers[0]};
 const o=restore();
 assert.ok(!o.enabled());g.story.phase='out';
 assert.ok(o.enabled());assert.equal(o.once,false);
 for(const z of [-3,3]){g.player.pos.z=z;assert.ok(!o.enabled())}
 g.player.pos.z=.75;
 o.onUse();assert.ok(o.enabled());assert.equal(notes.length,1);
 o.onUse();assert.equal(attempts[1][1].deployY,35);
 assert.ok(attempts[1][0]>Math.PI/2);
 assert.ok(restore().enabled());hooks['player:flight']({phase:'land',pos:g.player.pos});
 assert.equal(notes.length,1);
 offers[0].onUse();hooks['player:flight']({phase:'land',pos:new Vector3(-195,-4,12)});
 assert.match(notes.at(-1),/Follow the path west/);
 g.player.grounded=false;assert.ok(!offers[0].enabled())
});
