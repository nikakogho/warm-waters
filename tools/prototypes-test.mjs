import test from 'node:test';
import assert from 'node:assert/strict';
import {installPrototypes} from '../src/city/prototypes.js';
import {Bus} from '../src/core/bus.js';
import {Vector3} from 'three';

function scene(survey=true,replayId=null){
 const pos=new Vector3(),keys=new Set();
 const sites=['baths','stairs','rustaveli'].map((id,i)=>({id,x:i*200,y:0,lab:new Vector3(i*200,0,-38),
  inside(x,z){return Math.abs(x-this.x)<=56&&Math.abs(z)<=56},captured:false}));
 let launches=0,saves=0;
 const g={world:{uptown:{survey}},replayId,state:'playing',input:{pressed:k=>keys.has(k)},
  city:{bases:{sites},requestSave:()=>saves++,decoy:{launch:()=>launches++},chapters:{}},
  player:{pos,mode:'walk',alive:true,get handsBusy(){return this.binoculars||!!this.carrying}},
  mission:{id:'stairs'},story:{roaming:true},bus:new Bus()};
 const proto=installPrototypes(g);
 return {g,proto,pos,sites,get launches(){return launches},get saves(){return saves},
  press(key){keys.add(key);proto.update(.05);keys.clear()}}
}
test('Prototype switches are recovered, keep separate identities and are inert in replay or Compact',()=>{
 const f=scene(),{proto:p,pos}=f;
 f.press('basePulse');assert.equal(p.jammed(pos),false);
 assert.equal(p.unlock('baths'),true);assert.equal(p.unlock('baths'),false);
 assert.match(p.hint('baths'),/12 s/);
 f.press('basePulse');assert.ok(p.jammed(pos));assert.equal(f.saves,1);
 assert.ok(!p.jammed(pos.clone().setX(25)));
 const save=JSON.parse(JSON.stringify(p.snapshot()));
 for(const q of [scene(false),scene(true,'stairs')]){
  q.proto.restore(save);assert.equal(q.proto.jammed(pos),false);
  assert.deepEqual(q.proto.snapshot(),save);assert.equal(q.proto.unlock('vera'),false)
 }
 const next=scene();next.proto.restore(save);assert.ok(next.proto.jammed(pos));
 next.proto.update(13);assert.equal(next.proto.jammed(pos),false);next.press('basePulse');assert.equal(next.proto.jammed(pos),false);
 next.sites[0].captured=true;next.pos.copy(next.sites[0].lab);next.proto.update(.05);next.press('basePulse');
 assert.ok(next.proto.jammed(next.pos))
});
test('T with binoculars can launch a recovered decoy while they occupy the hands',()=>{
 const f=scene(),{g,proto:p}=f;const use=()=>f.press('throwRock');
 g.player.binoculars=true;use();assert.equal(f.launches,0);
 p.unlock('rustaveli');g.player.binoculars=false;use();assert.equal(f.launches,0);
 g.player.binoculars=true;assert.ok(g.player.handsBusy);use();assert.equal(f.launches,1);
 g.city.chapters.running=true;use();assert.equal(f.launches,1);
 g.city.chapters.running=false;g.state='paused';use();assert.equal(f.launches,1)
});
