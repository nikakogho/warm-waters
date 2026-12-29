import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {bind} from '../src/audio/events.js';
import {armed,inBurstGrace} from '../src/ai/surrender-orders.js';
import {ONE_HAND} from '../src/weapons/defs.js';
import {AIM} from '../src/player/ski-tune.js';

function recorder(){
 const bus=new Bus(),sounds=[];
 bus.onError=msg=>assert.fail(msg);
 const play=(name,options={})=>{
  const event={name,options,stopped:false};
  sounds.push(event);
  return {stop(){event.stopped=true}}
 };
 bind({bus,THREE},{
  engine:{on:true,ear:new THREE.Vector3()},play,playAt:(name,pos,options)=>play(name,options),
  mixer:{duck(){}},ambience:{startle(){}}
 });
 return {bus,sounds}
}

test('the revolver keeps its brass in the cylinder and uses a distinct unsuppressed report',()=>{
 const {bus,sounds}=recorder();
 bus.emit('shot',{by:'player',weapon:'revolver'});
 assert.deepEqual(sounds.map(s=>s.name),['shot_pistol']);
 assert.ok(sounds[0].options.pitch<1);
 bus.emit('shot',{by:'player',weapon:'pistol',suppressed:true});
 assert.deepEqual(sounds.slice(1).map(s=>s.name),['shot_pistol_sup','casing'])
});

test('each actual round and cylinder closure makes its own sound, even when the reload ends early',()=>{
 const {bus,sounds}=recorder(),d={id:'revolver'};
 bus.emit('weapon:reload',{...d,duration:3.56,empty:true});
 assert.deepEqual(sounds.map(s=>s.name),['cloth','dry']);
 assert.ok(sounds[1].options.delay<.46);
 for(let i=0;i<2;i++)bus.emit('weapon:shell',d);
 bus.emit('weapon:cylinder',{...d,open:false});
 assert.deepEqual(sounds.slice(2).map(s=>s.name),['shell_in','shell_in','dry']);
 bus.emit('weapon:reload',d);
 bus.emit('weapon:switch',{id:'ak'});
 assert.ok(sounds.at(-2).stopped);
 assert.equal(sounds.at(-1).name,'weapon_switch')
});

test('the revolver is a one-handed sidearm with ordinary surrender safeguards',()=>{
 assert.equal(AIM.oneHand,ONE_HAND);
 assert.ok(ONE_HAND.includes('revolver'));
 const w={current:{id:'revolver',mag:1}},ctx={weapons:w,player:{},input:{pressed:()=>false}};
 assert.ok(armed(ctx));w.current.mag=0;assert.ok(!armed(ctx));
 const state={t:2,ctx},guard={yielded:true,graceUntil:2.12},shot={weapon:w.current};
 assert.ok(inBurstGrace(state,guard,shot));
 ctx.input.pressed=key=>key==='fire';
 assert.equal(inBurstGrace(state,guard,shot),false)
});
