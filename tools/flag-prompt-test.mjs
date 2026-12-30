import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createInteract} from '../src/player/interact.js';

function fixture(){
 const events=[],progress=[],P={pos:new THREE.Vector3(0,0,2),yaw:0,pitch:0,mode:'walk',alive:true};
 let visible=true,held=false,edge=false;
 const g={THREE,mission:{id:'baths'},story:{canRaiseFlag:false},ai:{},
  input:{down:()=>held,pressed:()=>edge},physics:{lineOfSight:()=>visible},
  bus:{on(){},emit:(key,v)=>events.push([key,v.kind])},
  world:{markers:{flag:{pos:new THREE.Vector3()}},raiseFlag:p=>progress.push(p)}};
 const combat={},api=createInteract(g,P,{},combat);api.reset();
 const step=(down=false,dt=.1)=>{edge=down&&!held;held=down;api.update(dt);return P.promptText};
 return {P,g,events,progress,api,step,combat,sight(v){visible=v}}
}

test('A locked flag only explains itself when focused, visible and usable',()=>{
 const {P,g,events,api,step,sight}=fixture();
 P.pos.z=3;assert.ok(!step());P.pos.z=2;
 P.yaw=Math.PI;assert.ok(!step());P.yaw=0;
 sight(false);assert.ok(!step(true));sight(true);
 assert.match(step(),/Clear the quarter/);
 g.ai.reinforcementsPending=true;assert.match(step(true),/Reinforcements inbound/);
 step(true);assert.deepEqual(events,[['flag:early',undefined]]);
 assert.equal(api.used.size,0);assert.equal(P.interactProgress,0);
 g.story.roaming=true;assert.ok(!step());
 g.story.roaming=false;g.mission.id='stairs';api.reset();assert.ok(!step())
});

test('Pickup and takedown have priority over the early explanation',()=>{
 const {g,events,api,step,combat}=fixture();
 combat.target={};assert.match(step(),/Takedown/);
 combat.target=null;g.world.markers.ammoCrates=[new THREE.Vector3()];api.reset();
 assert.match(step(),/ammunition/);step(true);
 assert.deepEqual(events,[['pickup','ammo'],['interact','ammo']])
});

test('A wave on the last frame cancels the hoist, then a fresh hold can win',()=>{
 const {g,P,events,progress,api,step}=fixture();
 g.story.canRaiseFlag=true;
 for(let i=0;i<179;i++)step(true,1/60);
 assert.ok(P.interactProgress>.99);
 g.story.canRaiseFlag=false;step(true,.03);
 assert.equal(progress.at(-1),0);
 assert.deepEqual(events,[]);assert.equal(api.used.size,0);assert.equal(P.interactProgress,0);
 g.story.canRaiseFlag=true;step(true);assert.equal(P.interactProgress,0);
 step();for(let i=0;i<185;i++)step(true,1/60);
 assert.equal(progress.at(-1),1);assert.deepEqual(events,[['interact','flag']]);
 assert.ok(!step())
});

test('Release resets the flag mesh and leaving range on the last frame never consumes it',()=>{
 const {g,P,events,progress,api,step}=fixture();
 g.story.canRaiseFlag=true;
 step(true,.2);step(false,.1);
 assert.equal(progress.at(-1),0);
 for(let i=0;i<179;i++)step(true,1/60);
 P.pos.z=3;step(true,.03);
 assert.equal(progress.at(-1),0);
 assert.deepEqual(events,[]);assert.equal(api.used.size,0);assert.equal(P.interactProgress,0)
});
