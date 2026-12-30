import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,Vector3,BoxGeometry,Scene} from 'three';
import {Bus} from '../src/core/bus.js';
import {Physics} from '../src/core/physics.js';
import {Body} from '../src/vehicles/body.js';
import {CAR} from '../src/vehicles/tune.js';
import {variants} from '../src/vehicles/transport.js';
import {installBaseWinch} from '../src/city/base-winch.js';

function setup({wall=true,floor=true,edge=false,blocked=false,roof=false}={}){
 const ph=new Physics(),meshes=[];
 function box(x,y,z,w,h,d){
  const mesh=new Mesh(new BoxGeometry(w,h,d));
  mesh.position.set(x,y,z);mesh.userData.surface='stone';meshes.push(mesh)
 }
 box(0,-.5,edge?4.5:floor?0:-3,24,1,edge?11:floor?24:10);
 if(wall)box(0,1,-2.23,5,2,.1);
 if(blocked)box(0,.8,3,4,1.6,.04);
 if(roof)box(0,2,3,4,.2,4);
 ph.build(meshes);
 const b=new Body(ph,variants.sedan);
 b.place(new Vector3(0,CAR.ride,0),0);
 for(const w of b.wheels)w.ground=true;
 const k={m:{paint:'sedan'},body:b,id:'liberty-saloon',health:160,blind:1};
 let offer,saves=0;
 const g={scene:new Scene(),state:'playing',canTravel:()=>true,physics:ph,bus:new Bus(),vehicles:{cars:[k],mine:k},
  player:{pos:new Vector3(2.25,0,0),mode:'drive',alive:true,grounded:true,eye(){return this.pos.clone().setY(1.65)},
   addInteractable(q){offer=q;return()=>{offer=null}}},
  city:{prototypes:{has:id=>id==='liberty'},requestSave(){saves++}},ai:{alert:'calm'},story:{roaming:true},ui:{toast(){}}};
 const api=installBaseWinch(g);
 function tick(seconds){for(let i=0;i<Math.round(seconds*60);i++){b.step();b.step();api.update(1/60)}}
 function getOut(){
  g.player.mode='walk';g.vehicles.mine=null;b.in.throttle=0;api.update(.015);return offer
 }
 function stall(){
  b.in.throttle=1;api.update(1.3);return getOut()
 }
 return {b,k,g,api,tick,stall,getOut,saved:()=>saves}
}
test('wall-stalled saloon moves gradually out of the obstruction with existing damage intact',()=>{
 const {k,b,tick,stall,saved}=setup();
 b.wheels[1].air=.42;
 const action=stall();assert.ok(action.enabled());assert.ok(action.hold>=1);
 action.onUse();tick(.7);
 assert.ok(b.pos.z>.2&&b.pos.z<1.65);
 tick(1.2);assert.ok(Math.abs(b.pos.z-1.85)<.05);
 assert.equal(saved(),1);assert.equal(k.health,160);assert.equal(k.blind,1);assert.equal(b.wheels[1].air,.42)
});
test('no ordinary parking nudge, handbrake exploit or transfer to a different car',()=>{
 for(const mode of ['parking','brake','different']){
  const {g,b,stall}=setup({wall:mode!=='parking'});
  b.in.hand=mode==='brake';
  const q=stall();
  if(mode==='different')g.vehicles.cars=[];
  assert.ok(!q.enabled())
 }
});
test('rechecks story, prototype access, ownership and vehicle type on hold completion',()=>{
 for(const deny of [
  ({g})=>g.city.prototypes.has=()=>false,({g})=>g.story.roaming=false,({g})=>g.city.bases={active:true},
  ({g})=>g.city.activities={summary:()=>({id:'school'})},({g})=>g.city.occupation={wanted:true},
  ({g})=>g.vehicles.theft=()=>({cost:0}),({g})=>g.vehicles.passenger=()=>({}),({g})=>g.ai.alert='combat',
  ({k})=>k.m.temporary=true,({k})=>k.m.paint='truck',({k})=>k.id='seized-boulevard-apc',({k})=>k.mount={},
  ({k})=>k.crew={},({k})=>k.burning=true,({k})=>k.wreck=true,({g,k})=>g.vehicles.mine=k]){
  const s=setup(),q=s.stall();deny(s);assert.ok(!q.enabled());q.onUse();
  s.tick(1.6);assert.equal(s.saved(),0)
 }
});
test('refuses a missing wheel footprint, static barrier, low roof, people or moving traffic',()=>{
 for(const mode of ['pit','barrier','roof','person','car','pedestrian','traffic']){
  const {g,tick,stall,saved,b}=setup({floor:mode!=='pit',blocked:mode==='barrier',roof:mode==='roof'});
  const q=stall(),position=new Vector3(0,.65,2.9);
  if(mode==='person')g.player.pos.x=1.2;
  if(mode==='car')g.vehicles.cars.push({body:{pos:position}});
  if(mode==='pedestrian')g.actors={list:[{root:{visible:true,position}}]};
  if(mode==='traffic')g.city.life={traffic:[{mesh:{position}}]};
  q.onUse();tick(1.6);assert.equal(saved(),0,mode);assert.ok(b.pos.z<.05,mode)
 }
});
test('an overturned saloon is lifted upright without being towed through the street',()=>{
 const {api,b,tick,saved,getOut}=setup({wall:false});
 b.q.setFromAxisAngle(new Vector3(0,0,1),Math.PI);b.axes();b.pos.y=1.1;
 api.update(.01);const q=getOut();assert.ok(q.enabled());q.onUse();tick(1.8);
 assert.ok(b.U.y>.98&&b.pos.length()<1);assert.equal(saved(),1)
})
test('an actual failed drive into a wall qualifies after getting out',()=>{
 const {b,tick,getOut,saved}=setup();
 b.in.throttle=1;tick(2.6);
 const q=getOut();tick(.4);assert.ok(q.enabled(),JSON.stringify([b.pos,b.speed,b.grounded]));
 q.onUse();tick(1.6);assert.equal(saved(),1)
});
test('a moving obstruction cancels the pull and releases physics',()=>{
 const {g,b,tick,stall,saved}=setup();
 const q=stall();q.onUse();tick(.42);
 g.city.life={traffic:[{mesh:{position:new Vector3(0,0,5)}}]};
 tick(.1);assert.equal(saved(),0);assert.ok(!b.asleep);assert.ok(b.pos.z<1)
});

test('two unloaded tyres over an edge qualify. A flat car with stale wheel flags does not',()=>{
 for(const edge of [false,true]){
  const {g,b,api,getOut,tick,saved}=setup({edge,wall:false});
  b.wheels[0].ground=b.wheels[1].ground=false;
  api.update(.01);const q=getOut();assert.equal(!!q.enabled(),edge);
  if(!edge)continue;
  q.onUse();assert.equal(g.scene.children.length,3);tick(1.8);
  assert.equal(saved(),1);assert.equal(g.scene.children.length,0);assert.equal(b.grounded,4)
 }
});
