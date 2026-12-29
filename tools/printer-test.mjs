import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {Vector3} from 'three';
import {installPrinter} from '../src/city/printer.js';

function setup(){
 const bus=new EventEmitter(),start=new Vector3(),goal=new Vector3(6,0,0);
 const e={id:'post-camera-foot',pos:new Vector3(14,0,0),eye:new Vector3(14,1.5,0),alive:true,state:'post'};
 const options={},calls=[],saves=[],lines=[],moves=[];
 const p={alive:true,grounded:true,mode:'walk',pos:new Vector3(0,0,2),eye:()=>new Vector3(0,1.6,2),
  addInteractable(q){options[q.id]=q}};
 const c={progression:{claimed:()=>false},press:{liberated:true},requestSave:()=>saves.push(m.snapshot())};
 const g={bus,player:p,ai:{alert:'calm',enemies:[e]},city:c,mission:{id:'stairs'},story:{roaming:true},
  weapons:{holstered:true},ui:{subtitle:(...args)=>lines.push(args)},physics:{lineOfSight:()=>true}};
 const m=c.printer=installPrinter(g,{start,goal,create:()=>({actor:{},move:(q,y,v)=>moves.push([q.clone(),y,v]),dispose(){}})});
 bus.on('noise',q=>{calls.push(q);if(!e.missed)Object.assign(e,{stim:q.pos.clone(),curious:true,heard:q.kind})});
 bus.emit('reset');m.update(.1);
 const step=t=>{for(let i=0;i<t*30;i++)m.update(1/30)};
 return {m,bus,g,p,c,e,call:options['printer-call'],meet:options['printer-meet'],lines,saves,calls,step,moves}
}
test('Besiki advice leads into either real receipt and only a heard call saves the favour',()=>{
 const {m,c,meet,call,step,lines,saves,calls,moves}=setup();
 c.press.liberated=false;
 assert.ok(meet.enabled());assert.ok(!call.enabled());
 meet.onUse();assert.match(lines[0][1],/Besiki/);
 c.progression.claimed=id=>id==='side.edition';step(7);
 assert.ok(call.enabled());call.onUse();step(2);
 assert.equal(m.calling,true);assert.equal(calls.length,0);
 assert.ok(Math.abs(m.position.x-4)<.1);assert.ok(moves[0][1]<0);
 step(1.2);assert.equal(calls.length,1);assert.ok(m.spent&&m.calling);
 assert.deepEqual(saves,[{spent:true}]);assert.equal(calls[0].kind,'printer');
 assert.equal(calls[0].radius,17);assert.ok(calls[0].pos.equals(m.goal));
 step(10);assert.ok(m.position.equals(m.start));assert.ok(!call.enabled());
 m.restore(saves[0]);step(1);assert.ok(m.spent&&!call.enabled());
 m.restore();step(1);assert.ok(!m.spent&&call.enabled())
});
test('no remote call, combat distraction, key conflict or forfeited favour on interruption',()=>{
 for(const block of [
  ({p})=>p.pos.x=28,({g})=>g.weapons.holstered=false,({g})=>g.ai.alert='combat',
  ({e})=>e.yielded=true,({e})=>e.held=true,({e})=>e.alive=false,({e})=>e.duty={},
  ({e})=>e.pos.x=36,({c})=>c.territories={liberated:()=>true},
  ({c})=>c.chapters={running:true},({c})=>c.activities={summary:()=>({id:'edition'})},
  ({c})=>c.steam={blocks:()=>true},({g})=>g.physics.lineOfSight=()=>false,
  ({bus,m})=>bus.emit('shot',{pos:m.start}),({m})=>m.restore(m.snapshot())
 ]){
  const t=setup();t.call.onUse();t.step(1);block(t);t.step(6);
  assert.ok(!t.calls.length&&!t.saves.length&&!t.m.calling&&!t.m.spent&&t.m.position.equals(t.m.start),String(block))
 }
});
test('an unheard call is retryable and old compact saves carry the receipt',()=>{
 const {m,c,e,step,call,saves}=setup();e.missed=true;
 c.chapters={running:true,avenue:{running:true}};call.onUse();step(12);
 assert.ok(!m.spent&&!saves.length&&call.enabled());
 const compact=installPrinter({},null);compact.restore({spent:true});
 m.restore(compact.snapshot());assert.equal(m.spent,true)
})
