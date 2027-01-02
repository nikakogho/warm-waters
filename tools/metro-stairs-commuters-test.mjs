// Focused CPU tests for Metro physical stair entry/exit + living Metro commuters.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {installMetro} from '../src/metro/index.js';
import {portals,pointAt} from '../src/metro/entrances.js';
import {railway} from '../src/metro/railway.js';
import {stairY} from '../src/metro/commuters.js';
import {Input} from '../src/core/input.js';

test('Living metro commuters populate both platforms & R46 train, walk stairs, and board/alight when doors open',()=>{
 const original=globalThis.document;
 try{
  const noop=()=>{},c2d={beginPath:noop,arc:noop,fill:noop,save:noop,restore:noop,translate:noop,rotate:noop,lineTo:noop,closePath:noop,scale:noop,fillRect:noop,createRadialGradient:()=>({addColorStop:noop}),fillText:noop};
  globalThis.document={createElement:()=>({getContext:()=>c2d})};
  const r=railway({id:'stairs',ka:'A',en:'Liberty Square'},{id:'rustaveli',ka:'B',en:'Rustaveli'});
  assert.ok(r.commuters,'commuters installed on railway');
  assert.equal(r.commuters.crowds.length,2,'both station halls populated');
  assert.equal(r.commuters.crowds[0].people.length,12,'12 commuters per station');
  assert.equal(r.commuters.riders.riders.length,8,'8 fellow riders inside R46 coaches');

  r.depart(0);
  const crowd=r.commuters.crowds[0].people;
  const stairWalker=crowd.find(p=>p.role==='stairs');
  const boarder=crowd.find(p=>p.role==='board');
  const alighter=crowd.find(p=>p.role==='alight');
  const zBefore=stairWalker.z;
  assert.equal(alighter.rig.root.visible,false,'alighting rider hidden until doors open');

  // Step while doors closed: stairway commuter walks down stairs smoothly.
  for(let i=0;i<30;i++)r.update(1/30,{stage:'approach',speed:.4,px:-6,pz:12});
  assert.notEqual(stairWalker.z,zBefore,'stairway commuter moves along steps');
  assert.equal(boarder.boarded,false,'boarder waits until train doors open');

  // Open doors and step: alighting rider steps onto platform and heads for exit stairs; boarder walks onto train!
  r.open(1);
  for(let i=0;i<150;i++)r.update(1/30,{stage:'wait',speed:0,px:-6,pz:6});
  assert.equal(alighter.active,true,'alighting commuter stepped off train');
  assert.ok(alighter.z>4.5,'alighting commuter heading toward exit stairs');
  assert.equal(boarder.boarded,true,'waiting commuter boarded the open R46 coach');
 }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original}
});

test('Walking into street Metro vestibule enters stairs automatically and walking up platform stairs exits to street',()=>{
 const original=globalThis.document,noop=()=>{},teleports=[];
 const c2d={beginPath:noop,arc:noop,fill:noop,save:noop,restore:noop,translate:noop,rotate:noop,lineTo:noop,closePath:noop,scale:noop,fillRect:noop,createRadialGradient:()=>({addColorStop:noop}),fillText:noop};
 const el=()=>({style:{},append:noop,remove:noop,getContext:()=>c2d,set textContent(v){}});
 globalThis.document={createElement:el,getElementById:el,body:el()};
 try{
  const I=Object.assign(Object.create(Input.prototype),{held:new Set(),up:new Set(),edge:new Set(),move:{},enabled:true});I.clear();I.endFrame();
  const door=portals[0];
  const [sx,sz]=pointAt(door,-2.6);
  const player={alive:true,mode:'walk',grounded:true,handsBusy:false,binoculars:false,pos:new T.Vector3(sx,22.2,sz),
   addInteractable(){},teleport(p,yaw){teleports.push({p:p.clone(),yaw});this.pos.copy(p)}};
  const ctx={state:'playing',settings:{},audio:{},ai:{alert:'calm'},bus:{on:noop,emit:noop},
   world:{MAP:{city:true},uptown:{survey:true},groundAt:()=>22.2,isReal:true},scene:new T.Scene(),canTravel:()=>true,
   player,input:I,ui:{toast:noop}};
  installMetro(ctx);
  const m=ctx.metro;

  // Walking inside vestibule (fwd = -2.6) triggers seamless stairwell entry without pressing [E]!
  assert.equal(m.active,false);
  m.tick(1/30,false);
  assert.equal(m.active,true,'entered metro via street vestibule stairs');
  assert.equal(m.phase,'approach');

  // Verify stair elevation math rises smoothly from z = 9.3 (0 m) to z = 17.0 (3.5 m) at x = -6.
  assert.equal(stairY(9.0,-6),0);
  assert.ok(stairY(13.15,-6)>1.5&&stairY(13.15,-6)<2.0);
  assert.equal(stairY(17.0,-6),3.5);

  // Walking backward/up the marble exit stairs (z >= 15.8) seamlessly exits back to the street vestibule!
  I.set('back',true);
  for(let i=0;i<60&&m.active;i++)m.tick(1/30,false);
  I.clear();
  assert.equal(m.active,false,'walking up grand marble stairs returned cleanly to street');
  assert.equal(teleports.length,1,'player placed cleanly at street vestibule exit');
 }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original}
});
