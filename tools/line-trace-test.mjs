import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from 'three';
import {lineTrace} from '../src/city/line-trace.js';

test('weigh recorder streams only within the active underground room envelope',()=>{
 const previous=globalThis.document;
 const at=(x,z,h=1)=>new Vector3(x-848,h+9,z-525);
 const g={scene:new Scene(),player:{pos:at(-35,9)},city:{underLine:{active:true}}};
 const s={trace:[18,27,18],printed:true,outcome:'inspection'};
 const art=lineTrace(g,{at},s,{scale:at(-35,8.2),printer:at(-24,20),buttons:[-49.2,-47,-44.8].map(x=>at(x,-6.62))});
 const noop=()=>{},labels=[];
 const ctx={beginPath:noop,rect:noop,fill:noop,fillRect:noop,arc:noop,moveTo:noop,lineTo:noop,fillText:t=>labels.push(t)};
 function check(count){art.update();assert.equal(g.scene.children.length,count)}
 try{
  delete globalThis.document;check(0);
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  g.simOnly=true;check(0);assert.equal(labels.length,0);
  g.simOnly=false;check(1);
  for(const pos of [at(-100.1,0),at(100.1,0),at(0,30.1),at(0,-30.1),at(0,0,5.6)]){
   g.player.pos=pos;check(0);
   g.player.pos=at(100,-30,5.59);check(1)
  }
  g.simOnly=true;check(0);
  g.simOnly=false;labels.length=0;check(1);
  assert.ok(labels.includes('INSPECT   /   TRIANGLE'));
  g.city.underLine.active=false;check(0)
 }finally{
  art.dispose();
  if(previous===undefined)delete globalThis.document;else globalThis.document=previous
 }
});
