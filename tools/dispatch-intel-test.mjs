import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installDispatchIntel} from '../src/city/dispatch-intel.js';
function setup(){
 const bus=new Bus(),d={id:1,x:0,z:-40,count:2,dropX:120,dropZ:-300};
 let truck=d;
 const g={bus,player:{eye:()=>new Vector3(0,1.65,0)},camera:{getWorldDirection:v=>v.set(0,0,-1)},
  physics:{lineOfSight:()=>true},ui:{toast(){}},city:{posts:{delivery:()=>truck},
  life:{traffic:[null,{mesh:{position:new Vector3(0,0,-40)}}]}}};
 const intel=installDispatchIntel(g);
 return {g,d,intel,end:()=>{truck=null},step:()=>intel.update(.12)}
}
test('questioning reveals only one manifest, tracking stops when the truck is lost',()=>{
 const {g,d,intel,end,step}=setup();step();assert.equal(intel.marker,null);
 g.bus.emit('enemy:questioned',{});step();assert.equal(intel.marker.transport,1);assert.equal(intel.drop.x,120);
 g.city.pin={...intel.marker};d.z=-12;step();assert.equal(g.city.pin.z,-12);
 const save=intel.snapshot();intel.restore(save);step();assert.equal(intel.marker.z,-12);
 d.id=2;step();assert.equal(intel.marker,null);
 g.bus.emit('enemy:questioned',{});step();g.city.pin={...intel.marker};end();step();
 assert.equal(g.city.pin,null);assert.equal(intel.marker,null)
});
test('binoculars require sustained unobstructed aim and tips expire',()=>{
 const {g,intel,step}=setup();
 g.player.binoculars=true;g.physics.lineOfSight=()=>false;
 for(let i=0;i<12;i++)step();assert.equal(intel.marker,null);
 g.physics.lineOfSight=()=>true;
 for(let i=0;i<5;i++)step();assert.equal(intel.marker,null);
 step();assert.equal(intel.marker.transport,1);assert.equal(intel.drop.x,120);
 intel.restore({tip:1});g.player.binoculars=false;intel.update(2);assert.equal(intel.marker,null)
});

test('a smoke screen breaks the binocular dwell but keeps interrogated intelligence',()=>{
 const {g,intel,step}=setup();
 g.player.binoculars=true;
 for(let i=0;i<5;i++)step();
 g.city.steam={blocks:()=>true};
 for(let i=0;i<6;i++)step();
 assert.equal(intel.marker,null);
 g.bus.emit('enemy:questioned',{});step();assert.equal(intel.marker.transport,1)
});

test('only a known live destination reaches the scope, stale drop directions expire',()=>{
 const {g,d,intel,step,end}=setup(),lines=[];
 g.ui.toast=line=>lines.push(line);
 d.label='Parliament · Replacement truck';
 assert.equal(intel.destination(),undefined);
 g.bus.emit('enemy:questioned');step();
 assert.match(lines[0],/2 aboard → Parliament/);
 g.city.pin={...intel.drop};g.city.footpath=[1];
 d.count=1;step();assert.equal(intel.destination(),'Parliament');
 assert.equal(g.city.pin.dropFor,1);
 d.id++;assert.equal(intel.destination(),undefined);
 g.bus.emit('enemy:questioned');step();
 assert.equal(g.city.pin,null);assert.equal(g.city.footpath,null);
 g.city.pin={...intel.drop};end();step();
 assert.equal(g.city.pin,null);assert.equal(intel.destination(),undefined)
});
