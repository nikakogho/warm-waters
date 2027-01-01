import test from 'node:test';
import assert from 'node:assert/strict';
import {Input} from '../src/core/input.js';

// Let lock changes arrive independently of the key event, as in Electron.
function setup(t){
 const win=new EventTarget(),canvas=new EventTarget(),doc=new EventTarget();
 const requests={lock:0,exit:0,pause:0};
 const emit=(target,type,data={})=>target.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),data));
 const send=(type,data)=>emit(win,type,data);
 const change=locked=>{doc.pointerLockElement=locked?canvas:null;emit(doc,'pointerlockchange')};
 const mouse=button=>emit(canvas,'mousedown',{button});
 const previous=new Map();
 for(const [key,value] of Object.entries({addEventListener:win.addEventListener.bind(win),document:doc})){
  previous.set(key,Object.getOwnPropertyDescriptor(globalThis,key));
  Object.defineProperty(globalThis,key,{value,configurable:true})
 }
 t.after(()=>{for(const [key,value] of previous)if(value)Object.defineProperty(globalThis,key,value);else delete globalThis[key]});
 doc.exitPointerLock=()=>requests.exit++;
 canvas.requestPointerLock=()=>{requests.lock++};
 const i=new Input(canvas);i.onUnlock=()=>requests.pause++;
 return {win,canvas,requests,i,change,mouse,send}
}

test('M releases a locked cursor without pause, Esc returns, real unlock still pauses',t=>{
 const {requests:r,i,change,mouse,send}=setup(t);
 change(true);mouse(0);mouse(2);send('mousemove',{movementX:3,movementY:-1});send('wheel',{deltaY:1});
 i.mapMode(true);assert(i.mapped);assert.equal(r.exit,1);assert.equal(i.dx,0);
 assert.equal(i.wheel,0);assert(!i.down('fire')&&!i.pressed('aim'));
 change(false);assert.equal(r.pause,0);
 send('keydown',{code:'Escape'});assert(i.pressed('map')&&!i.pressed('pause'));
 i.mapMode(false);assert.equal(r.lock,1);change(true);assert(!i.mapped&&i.locked);
 mouse(0);assert(i.down('fire'));change(false);assert.equal(r.pause,1)
});

test('map routes keys and mouse to its own listeners without moving, firing, aiming or switching',t=>{
 const {win,requests:r,i,mouse,send}=setup(t);
 const keys=[];win.addEventListener('keydown',e=>keys.push(e.code));
 mouse(2);send('keydown',{code:'KeyM'});mouse(0);assert(!i.down('fire')&&!i.pressed('aim'));
 i.mapMode(true);i.fallback=true;
 for(const code of ['KeyB','KeyF','ArrowUp','KeyW','Enter'])send('keydown',{code});
 assert.deepEqual(keys,['KeyM','KeyB','KeyF','ArrowUp','KeyW','Enter']);
 mouse(0);mouse(2);send('mousemove',{movementX:9,movementY:9,buttons:1});send('wheel',{deltaY:-12});
 assert.equal(send('contextmenu'),false);
 i.tap('fire');i.set('aim',true);i.move.x=1;
 assert.deepEqual(i.axis(),{x:0,y:0});assert(!i.edge.size&&!i.held.size);
 assert.equal(i.wheel,0);assert.equal(i.dx,0);
 send('keydown',{code:'KeyM'});assert(i.pressed('map'));
 i.mapMode(false);send('mouseup',{button:2});assert(!i.released('aim'));
 assert.equal(r.lock,1);assert.deepEqual(i.axis(),{x:0,y:0})
});

test('fast close waits for unlock and consumes a failed recapture click',t=>{
 const {requests:r,i,change,mouse}=setup(t);
 change(true);i.mapMode(true);i.mapMode(false);
 assert.equal(r.lock,0);change(false);assert.equal(r.lock,1);assert.equal(r.pause,0);
 mouse(2);assert(!i.pressed('aim'));assert.equal(r.lock,2);
 change(true);mouse(2);assert(i.pressed('aim'))
});

test('late lock is released, transition out of play and touch never reacquire',t=>{
 const {requests:r,i,change}=setup(t);
 i.lock();i.mapMode(true);change(true);assert.equal(r.exit,1);
 i.enabled=false;i.mapMode(false,false);change(false);
 assert.equal(r.pause,0);assert.equal(r.lock,1);
 i.enabled=true;i.usingTouch=true;i.mapMode(true);i.mapMode(false);i.lock();
 assert.equal(r.lock,1)
});
