import test from 'node:test';
import assert from 'node:assert/strict';
import {installBasePulse,PULSE} from '../src/city/base-pulse.js';
const box=(id,x,captured=false)=>({id,y:10,captured,lab:{x:x-20,y:10,z:-20},inside:(a,b)=>Math.abs(a-x)<=32&&Math.abs(b)<=32});
function setup(){
 const events=[],g={state:'playing',player:{pos:{x:0,y:10,z:0},alive:true},bus:{emit:(n,e)=>events.push([n,e])},city:{bases:{sites:[box('one',0),box('two',66)]}}};
 const pulse=installBasePulse(g),at=(x,z=0,y=10)=>({x,y,z}),go=(x,z)=>Object.assign(g.player.pos,at(x,z));
 const run=(s,dt=.05)=>{for(let t=0;t<s-1e-9;t+=dt)pulse.update(dt)};
 return {g,pulse,at,go,run,events,one:g.city.bases.sites[0]}
}
test('nothing works before a research bay is found',()=>{
 const {pulse,at,run,one}=setup();one.captured=true;run(5);
 assert.equal(pulse.activate(at(0)),false);assert.equal(pulse.unlock('nowhere'),false);assert.equal(pulse.unlocked,false);assert.equal(pulse.charge,0)
});
test('one charge blinds its surroundings for twelve seconds',()=>{
 const {pulse,at,run,events}=setup();assert.equal(pulse.unlock('one'),true);
 assert.equal(pulse.activate(at(0)),true);assert.equal(pulse.charge,0);assert.equal(pulse.activate(at(0)),false);
 assert.ok(pulse.jammed(at(PULSE.radius-1)));assert.ok(!pulse.jammed(at(PULSE.radius+1)));
 run(11.8);assert.ok(pulse.jammed(at(5)));run(.4);assert.ok(!pulse.jammed(at(5)));assert.equal(pulse.left,0);
 assert.deepEqual(events.map(e=>e[0]),['city:basePulse','city:basePulseEnd'])
});
test('it neither fires outside a base nor reaches past its wall or into the next one',()=>{
 const {pulse,at}=setup();pulse.unlock('one');
 assert.equal(pulse.activate(at(0,50)),false);assert.equal(pulse.activate(at(0,0,60)),false);assert.equal(pulse.charge,1);
 assert.ok(pulse.activate(at(30)));
 assert.ok(pulse.jammed(at(20)));assert.ok(!pulse.jammed(at(33)));assert.ok(!pulse.jammed(at(36)));assert.ok(!pulse.jammed(at(30,0,40)))
});
test('recharges only on a return to a captured bay, never above one',()=>{
 const {pulse,at,go,run,one}=setup();pulse.unlock('one');go(-20,-20);pulse.activate();run(13);
 one.captured=true;run(5);assert.equal(pulse.charge,0,'still standing in the bay');
 one.captured=false;go(30,30);run(1);go(-20,-20);run(1);assert.equal(pulse.charge,0,'not captured');
 one.captured=true;run(1);assert.equal(pulse.charge,1);run(30);assert.equal(pulse.charge,1);
 assert.equal(pulse.unlock('one'),false);assert.equal(pulse.unlock('two'),true);assert.equal(pulse.charge,1);
 pulse.activate(at(0));run(1);assert.equal(pulse.charge,0)
});
test('a second bay does not refill a used device, and waiting does not either',()=>{
 const {pulse,at,go,run}=setup();pulse.unlock('one');pulse.activate(at(0));run(13);pulse.unlock('two');assert.equal(pulse.charge,0);
 go(0,30);run(600,.5);assert.equal(pulse.charge,0)
});
test('pause and death stop it',()=>{
 const {g,pulse,at,run}=setup();pulse.unlock('one');g.player.alive=false;assert.equal(pulse.activate(at(0)),false);g.player.alive=true;
 pulse.activate(at(0));g.state='paused';run(30);assert.equal(pulse.left,PULSE.seconds);for(const dt of [0,-1,NaN,Infinity])pulse.update(dt);assert.equal(pulse.left,PULSE.seconds)
});
test('saving in the middle neither refills nor lengthens it, also before the bases exist',()=>{
 const a=setup();a.pulse.unlock('one');a.pulse.activate(a.at(0));a.run(5);
 const s=JSON.parse(JSON.stringify(a.pulse.snapshot())),b=setup(),sites=b.g.city.bases;
 b.g.city.bases=undefined;b.pulse.restore(s);assert.deepEqual(b.pulse.snapshot(),s);assert.equal(b.pulse.jammed(b.at(0)),false);
 b.g.city.bases=sites;assert.ok(b.pulse.jammed(b.at(0)));b.run(7.2);assert.ok(!b.pulse.jammed(b.at(0)));assert.equal(b.pulse.charge,0);
 s.live.left=1;assert.ok(a.pulse.left>6,'snapshot is a copy')
});
test('damaged and old saves give a safe state',()=>{
 const {pulse,at}=setup();
 for(const s of [undefined,null,{},{labs:'one',charge:1},{labs:[],charge:1},{labs:[3,null],charge:1}]){pulse.restore(s);assert.equal(pulse.charge,0);assert.equal(pulse.activate(at(0)),false)}
 pulse.restore({labs:['one'],charge:9});assert.equal(pulse.charge,0);
 pulse.restore({labs:['one'],charge:1,live:{base:'one',x:0,y:10,z:0,left:900}});assert.equal(pulse.left,PULSE.seconds);assert.equal(pulse.charge,0)
});
