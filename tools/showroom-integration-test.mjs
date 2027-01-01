// Whole shop controller, real body records and counters, simulated roster,
// vehicle entry and territory. Native probe separately verifies walk and drive.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Scene} from 'three';
import {Body} from '../src/vehicles/body.js';
import {HULL} from '../src/vehicles/tune.js';
import {Bus} from '../src/core/bus.js';
import {installShowroom} from '../src/city/showroom.js';

function setup(data){
 const offers=new Map(),doors=new Map(),events=[];
 let market;
 const g={bus:new Bus(),mission:{id:'stairs'},state:'playing',canTravel:()=>true,
  scene:new Scene(),world:{uptown:{survey:true}},weapons:{holstered:true},story:{roaming:true,civilians:[]},
  ai:{enemies:[]},physics:{setPart(id,v){doors.set(id.split('-').at(-1),v)}},
  player:{mode:'walk',grounded:true,alive:true,addInteractable(q){
   offers.set(q.id,q);return ()=>offers.delete(q.id)
  }},
  actors:{spawn:()=>({root:new Group(),setWeaponVisible(){},hand(a,v){return v.copy(this.root.position)},
   play(){},setMove(){},dispose(){this.gone=true}})},
  vehicles:{cars:[],adopt(m){
   const k={id:m.id,m,body:new Body(),health:HULL.health,door:m.pos.clone(),view:{burn(){},sync(){}}};
   k.body.place(m.pos,m.yaw);this.cars.push(k);return k
  }},
  city:{territories:{status:()=>({state:'liberated'})},occupation:{witnessTheft:()=>false},
   progression:{cash:420,has:()=>false,spend(n){this.cash-=n;return true}},
   shops:{openCounter(_,q){market=q;g.state='shopping'}},requestSave(){}},
  ui:{toast:m=>events.push(m),subtitle:(name,m)=>events.push(m)}
 };
 const j=installShowroom(g);
 g.player.pos=j.site.entry.clone();
 j.restore(data);j.update(.1);
 function use(id){
  const q=offers.get(id);g.player.pos.copy(q.pos);assert.ok(q.enabled());q.onUse();j.update(.1)
 }
 function pay(){
  use('counter');const id=market.offers()[0].key;
  assert.ok(market.trade(null,id));assert.ok(!market.trade(null,id));
  g.state='playing';j.update(1)
 }
 return {g,j,use,pay,doors,events}
}
test('liberated showroom still waits for the key to reach the customer, including on reload',()=>{
 const a=setup();
 a.use('red');a.use('blue');a.use('quiet');a.j.update(2);
 assert.equal(a.j.snapshot().delivered,false);
 const {g,j,pay,doors,events}=setup(a.j.snapshot());
 assert.equal(g.story.civilians.length,3);
 assert.equal(doors.get('service'),true);
 for(let n=0;n<60;n++)j.update(.1);
 assert.equal(j.snapshot().delivered,true);assert.equal(j.snapshot().service,true);
 assert.equal(doors.get('service'),false);assert.equal(doors.get('sold'),true);
 const k=j.cars.fleet;
 assert.equal(k.m.entry().hold,1.3);
 g.vehicles.mine=k;g.bus.emit('vehicle:enter',{id:k.id});j.update(.1);
 assert.equal(j.snapshot().escaped,false);
 k.body.pos.copy(j.site.at(0,-13,.5));j.update(.1);j.update(.1);
 assert.equal(j.snapshot().escaped,true);assert.equal(events.filter(m=>m.includes('taken')).length,1);
 g.vehicles.mine=null;pay();assert.equal(doors.get('sold'),false);
 assert.equal(g.city.progression.cash,0);
 const b=setup(j.snapshot());
 assert.equal(b.j.cars.demo.m.entry(),null);assert.equal(b.j.cars.fleet.m.entry(),null);
 assert.ok(k.body.pos.distanceTo(b.j.cars.fleet.body.pos)<.01);
 assert.equal(b.g.vehicles.cars.length,2);
 assert.equal(b.g.story.civilians.length,3);
 assert.equal(b.events.length,0)
})
test('partial match and emergency do not sell the demo or issue family keys',()=>{
 const {j,use,doors}=setup();
 use('red');use('alarm');j.update(1);
 const s=j.snapshot();assert.equal(s.watch.rang,true);assert.equal(s.tags,1);
 assert.equal(s.sold||s.escaped||s.delivered,false);
 assert.ok(j.cars.demo.m.entry().deny);assert.equal(j.cars.fleet.m.entry().hold,1.3);
 assert.equal(doors.get('service')||doors.get('sold'),false)
})
