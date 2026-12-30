import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {Vector3,Scene} from 'three';
import {installResistance} from '../src/city/resistance.js';

// Simulate a dispatched load, sighting, road contact and onward travel. No
// direct "snag" events. The real ambush code has to catch the front axle.
function setup(rescued=true){
 const pts=Array.from({length:800},(_,i)=>Object.assign(new Vector3(-625,10,-420-i),{v:10.5}));
 const truck={s:0,speed:10,road:{pts,step:1,length:800},mesh:{position:pts[0].clone()}};
 const traffic=[{mesh:{position:pts[300].clone()}},truck];
 const bus=new EventEmitter(),news=[],hits=[];
 bus.on('city:resistance',e=>news.push(e.kind));
 const g={bus,mission:{id:'stairs'},world:{uptown:{survey:true}},story:{roaming:true},
  ai:{enemies:[]},player:{pos:new Vector3()},city:{
   progression:{claimed:key=>rescued&&key==='baths:rescue:c1'},
   posts:{delivery:()=>({id:7,district:'vera',x:-625,z:-420})},
   life:{traffic,transport:{truck,manifest:[{}],eta:55,stop:500},damageTraffic:()=>hits.push(1)}
  }};
 const a=installResistance(g);
 // Remove the normal spare in Sololaki so a 42 s supply trip cannot
 // mask the difference between collecting the frame and losing it.
 const initial=a.snapshot();initial.blocks.stairs.tools=0;a.restore(initial);
 const tick=n=>{while(n-->0)a.update(1)};
 const move=s=>{truck.s=s;truck.mesh.position.copy(pts[s])};
 function dispatch(){
  bus.emit('city:papersHeard',{district:'liberty'});
  bus.emit('city:truckWitness',{district:'liberty',serial:7});
  tick(1);
  assert.equal(a.snapshot().trap.index,220)
 }
 function hit(){
  move(205);a.update(.35);move(218);a.update(.2);
  assert.equal(hits.length,1)
 }
 return {a,bus,g,pts,truck,traffic,news,hits,tick,move,hit,dispatch}
}
test('Luka waits for a clear lane and hands one repaired kit to the same courier across saves',()=>{
 const {a,news,hits,traffic,tick,move,hit,dispatch,pts}=setup();
 dispatch();
 const save=()=>JSON.parse(JSON.stringify(a.snapshot()));
 a.restore(save());tick(24);
 assert.equal(save().bags[0].to,null);
 hit();tick(15);
 assert.equal(save().pickup.clear,0);
 move(250);tick(3);assert.equal(save().pickup.clear,3);
 traffic[0].mesh.position.copy(pts[221]);tick(1);assert.equal(save().pickup.clear,0);
 traffic[0].mesh.position.copy(pts[380]);tick(2);
 a.restore(save());tick(2);
 assert.equal(save().bags[0].kit,true);
 assert.equal(save().bags[0].patched,true);
 assert.equal(save().pickup,undefined);
 assert.equal(a.report('liberty').tools,0);
 assert.equal(a.report('liberty').intel,0);
 a.restore(save());tick(7);
 assert.equal(save().bags[0].patched,true);
 assert.deepEqual(news,['ambush','snag','salvage']);assert.equal(hits.length,1)
});
for(const cause of ['not freed','reused','pressure','blast','sentry','wreck','timeout','inactive','stale']){
 test('no replacement kit after '+cause,()=>{
  const {a,bus,g,truck,pts,dispatch,hit,move,tick}=setup(cause!=='not freed');
  if(cause==='reused'){const s=a.snapshot();s.bags[0].patched=true;a.restore(s)}
  dispatch();hit();
  if(cause==='pressure')bus.emit('city:heat',{level:3,district:'liberty'});
  if(cause==='blast')bus.emit('explosion',{pos:pts[220],radius:4});
  if(cause==='sentry')g.ai.enemies.push({alive:true,pos:pts[221]});
  if(cause==='wreck')truck.wreck=true;
  if(cause==='inactive')g.metro={active:true};
  if(cause==='stale'){const s=a.snapshot();s.pickup.serial++;a.restore(s)}
  if(cause!=='timeout')move(260);
  tick(46);
  assert.equal(a.snapshot().pickup,undefined);
  assert.equal(a.snapshot().bags[0].kit,false)
 })
}
test('an abandoned trap releases the courier but gives no kit',()=>{
 const {a,bus,pts,dispatch}=setup();
 dispatch();bus.emit('explosion',{pos:pts[220],radius:4});
 assert.equal(a.snapshot().pickup,undefined);assert.equal(a.snapshot().bags[0].kit,false)
});

test('a recovered case keeps its directions but never rearms the strip',()=>{
 const {g,a,dispatch,hit,pts,move,tick}=setup();
 g.scene=new Scene();g.world.groundAt=()=>10;
 dispatch();g.player.pos.copy(pts[225]).add(new Vector3(10,0,0));
 const marker=a.locations[0];
 g.city.pin={incident:marker.id,label:marker.label};
 hit();tick(1);
 const kit=g.scene.getObjectByName('Resistance · road trap');
 assert.ok(kit.visible);assert.equal(kit.children[1].visible,false);
 assert.equal(a.spikes,false);assert.equal(a.locations[0].id,marker.id);
 assert.equal(g.city.pin.label,'Luka’s case');
 a.restore(a.snapshot());assert.ok(kit.visible);
 move(250);tick(4);
 assert.equal(kit.visible,false);assert.equal(g.city.pin,null);assert.equal(a.locations.length,0)
});
