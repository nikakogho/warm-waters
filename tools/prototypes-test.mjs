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
test('O only works through binoculars in free roam; the saved preference follows the dashboard switch',t=>{
 const f=scene(),{g,proto:p}=f;
 const toggle=()=>f.press('thermal'),row=()=>p.gear().find(q=>q.id==='stairs');
 assert.equal(row().known,false);assert.equal(row().run,undefined);
 const notices=[];g.ui={toast:s=>notices.push(s)};
 p.unlock('stairs');p.unlock('stairs');assert.equal(notices.length,1);
 assert.equal(p.thermal,true);toggle();assert.equal(p.thermal,true);
 g.player.binoculars=true;g.city.chapters.inside=true;toggle();assert.equal(p.thermal,true);g.city.chapters.inside=false;
 const old=globalThis.document;
 try{globalThis.document={querySelector:()=>true};toggle();assert.equal(p.thermal,true)}
 finally{if(old)globalThis.document=old;else delete globalThis.document}
 toggle();assert.equal(row().status,'Off');assert.equal(f.saves,1);
 const next=scene();next.proto.restore(JSON.parse(JSON.stringify(p.snapshot())));
 assert.equal(next.proto.thermal,false);assert.equal(next.proto.gear()[1].action,'Switch on');
 next.g.state='paused';let wrote=false;next.g.city.save=()=>wrote=true;
 next.proto.gear()[1].run();assert.ok(wrote&&next.proto.thermal);
 assert.deepEqual(scene(false).proto.gear(),[]);assert.deepEqual(scene(true,'stairs').proto.gear(),[])
});
test('older base receipts restore only extracted gear, ignition codes and the first pulse charge',()=>{
 const f=scene(),{proto:p,sites}=f;
 sites[0].state={extracted:true};sites[1].state={extracted:true};sites[2].state={captured:true,taken:true};
 sites.push({id:'mast',state:{taken:true}});
 p.restore();
 assert.deepEqual(p.gear().map(q=>q.known),[true,true,false,true]);
 assert.equal(p.thermal,true);assert.equal(p.gear()[0].status,'Charged');
 f.press('basePulse');assert.match(p.gear()[0].status,/Active/);
 p.update(13);p.restore(p.snapshot());assert.equal(p.gear()[0].status,'Needs recharge')
});
