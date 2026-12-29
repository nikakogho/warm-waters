import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installDispatchIntel} from '../src/city/dispatch-intel.js';
import {installResistance} from '../src/city/resistance.js';

function setup(){
 const pos=new Vector3(-625,1,-600),messages=[];
 const truck={mesh:{position:pos},s:0,speed:1,road:{step:1,pts:Array.from({length:30},()=>({x:-1200,z:-860}))}};
 const t={truck,manifest:[{}],eta:120};
 const d={x:pos.x,z:pos.z,id:13,count:1,district:'vera'};
 const p={pos:new Vector3(-625,1,-545),alive:true,mode:'walk',binoculars:true,eye:()=>new Vector3(-625,2.65,-545)};
 const c={life:{transport:t,traffic:[{},truck]},posts:{delivery:()=>d}};
 const bus=new Bus(),g={bus,city:c,player:p,state:'playing',mission:{id:'stairs'},story:{roaming:true},
  world:{uptown:{survey:true}},ui:{toast:text=>messages.push(text)},physics:{lineOfSight:()=>true},
  camera:{getWorldDirection:v=>v.set(0,0,-1)}};
 const a=c.resistance=installResistance(g),intel=c.dispatchIntel=installDispatchIntel(g);
 const aim=n=>{for(let i=0;i<n;i++)intel.update(.105)};
 return {aim,truck,t,d,g,a,p,intel,messages}
}
test('binocular request needs continued visibility after the normal marker and resets on interruption',()=>{
 const {aim,truck,d,g,a,p,intel,messages}=setup();
 aim(14);assert.equal(intel.marker.transport,13);assert.ok(!a.snapshot().order);
 g.physics.lineOfSight=()=>false;aim(5);
 g.physics.lineOfSight=()=>true;aim(14);
 p.binoculars=false;aim(1);p.binoculars=true;aim(14);
 g.bus.emit('state',{state:'paused'});aim(14);
 assert.ok(!a.snapshot().order);
 truck.mesh.position.z=-900;aim(24);assert.ok(!a.snapshot().order);
 truck.mesh.position.z=-600;aim(22);
 assert.deepEqual(a.snapshot().order,{id:d.id,left:60});
 a.update(3);a.restore(a.snapshot());aim(30);
 assert.equal(a.snapshot().order.left,57);
 for(let i=0;i<58;i++)a.update(1);
 aim(30);
 assert.equal(a.snapshot().order.left,0);
 assert.equal(messages.filter(m=>m.includes('Request sent')).length,1)
});
test('request biases the next hop toward the road ahead without awarding leads, spending kit or braking',()=>{
 for(const request of [false,true]){
  const {aim,a,truck}=setup();
  const s=a.snapshot();
  s.bags[0].rest=0;s.bags[1].kit=false;
  a.restore(s);
  if(request)aim(30);
  a.update(1);
  const {bags,blocks}=a.snapshot();
  assert.equal(bags[0].to,request?'mast':'rustaveli');
  assert.equal(bags[0].kit,true);assert.ok(Object.values(blocks).every(q=>q.intel===0));
  assert.equal(truck.stop,undefined)
 }
});
test('old tips, aborted delivery, a missing driver and inactive gameplay cannot grant a request',()=>{
 for(const block of [q=>q.t.manifest=[],q=>q.truck.driverOut=true,q=>q.t.eta=12,
  q=>q.p.tagTarget={},q=>q.g.state='paused',q=>q.g.metro={active:true},q=>q.p.alive=false,q=>q.g.story.roaming=false,
  q=>q.g.camera.getWorldDirection=v=>v.set(1,0,0)]){
  const q=setup();
  q.g.bus.emit('enemy:questioned',{});
  q.aim(14);block(q);q.aim(30);
  assert.ok(!q.a.snapshot().order)
 }
 const q=setup();q.aim(20);q.d.id++;q.aim(15);assert.ok(!q.a.snapshot().order)
});
