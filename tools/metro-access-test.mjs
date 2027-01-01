import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from 'three';
import {installMetro} from '../src/metro/index.js';
import {Input} from '../src/core/input.js';

test('service mouths need a fresh hold at the signed end, transfer both ways, ordinary train still runs',()=>{
 const previous=globalThis.document,noop=()=>{},doors=[],logs=[],entered=[],street=[],events=[];
 const paint={beginPath:noop,arc:noop,fill:noop,save:noop,restore:noop,translate:noop,rotate:noop,lineTo:noop,closePath:noop,scale:noop,fillRect:noop,createRadialGradient:()=>({addColorStop:noop}),fillText:noop};
 const element=()=>({style:{},append:noop,remove:noop,getContext:()=>paint,set textContent(t){logs.push(t)}});
 globalThis.document={createElement:element,getElementById:element,body:element()};
 try{
  const I=Object.assign(Object.create(Input.prototype),{held:new Set(),up:new Set(),edge:new Set(),move:{},enabled:true});I.clear();I.endFrame();
  let available=false,permit=true;
  const ctx={state:'playing',settings:{},audio:{},bus:{on:noop,emit:(key,o)=>events.push([key,o])},
   world:{MAP:{city:true},uptown:{survey:true},groundAt:()=>3,isReal:true},scene:new T.Scene(),canTravel:()=>true,
   city:{underLine:{available:()=>available,enter:id=>{if(permit)entered.push(id);return permit}}},
   player:{alive:true,addInteractable:d=>doors.push(d),teleport:p=>street.push(p)},input:I};
  installMetro(ctx);const m=ctx.metro,step=n=>{while(n-->0)m.tick(1/60,false)};
  doors[0].onUse();step(370);assert.doesNotMatch(logs.at(-1),/Track access/);
  I.tap('reload');step(1);assert.ok(!m.active);
  available=true;
  for(const [i,side] of [[0,1],[1,-1]]){
   const id=m.stops[i].id;
   doors[i].onUse();step(5);assert.match(logs.at(-1),/Track access/);
   I.look((side*Math.PI/2-.52)/.002,0);
   I.set('forward',true);I.set('interact',true);step(460);I.clear();step(1);
   assert.equal(m.phase,'wait');assert.match(logs.at(-1),/Live tracks/);
   I.set('interact',true);step(27);I.clear();step(10);
   assert.equal(entered.length,i);
   if(i===0){
    permit=false;I.set('interact',true);step(100);I.clear();step(2);
    assert.equal(m.phase,'wait');assert.equal(entered.length,0);permit=true
   }
   I.set('interact',true);step(45);assert.equal(m.phase,'service');step(50);
   assert.equal(entered.at(-1),id);assert.ok(!m.active);assert.equal(street.length,i);
   assert.ok(m.returnFromLine(id));assert.ok(!m.returnFromLine(id));
   assert.equal(m.phase,'wait');assert.ok(street.at(-1).distanceTo(m.stops[i].pos)<2);
   if(!i){I.tap('reload');step(1);assert.ok(!m.active)}
  }
  I.set('forward',true);step(340);I.clear();step(1);
  assert.match(logs.at(-1),/Board for Liberty/);
  I.tap('interact');step(1100);assert.equal(m.phase,'arrived');
  I.tap('interact');step(180);assert.ok(!m.active);
  assert.deepEqual(entered,['stairs','rustaveli']);
  assert.ok(events.some(([k,o])=>k==='metro:arrive'&&o.to==='stairs'))
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
});
