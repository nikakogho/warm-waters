import test from 'node:test';
import assert from 'node:assert/strict';
import {Body} from '../src/vehicles/body.js';
import {HULL} from '../src/vehicles/tune.js';
import {installHijack} from '../src/vehicles/hijack.js';
import {armyRide} from '../src/city/military-ride.js';
import {showroomSite} from '../src/city/showroom-site.js';
import {showroomCars,showroomExit} from '../src/city/showroom-cars.js';

function fixture(s={}){
 const site=showroomSite(),events=[],listeners={},offers=new Map();
 let cost=0;
 const bus={
  emit(name,data){events.push(name);for(const fn of listeners[name]||[])fn(data)},
  on(name,fn){(listeners[name]??=new Set()).add(fn);return ()=>listeners[name].delete(fn)}
 };
 const vehicles={cars:[],adopt(m){
  let k=this.cars.find(q=>q.id===m.id);
  if(!k){
   k={m,id:m.id,door:m.pos.clone(),body:new Body(),view:{sync(){},burn(){}}};
   this.cars.push(k)
  }
  k.body.place(m.pos,m.yaw);k.wreck=false;k.health=HULL.health;return k
 }};
 const g={bus,vehicles,world:{uptown:{}},story:{roaming:true},player:{mode:'walk',pos:site.at(1.6,-27),
  addInteractable(o){offers.set(o.id,o);return ()=>offers.delete(o.id)}},
  city:{progression:{claimed:()=>false,spend(n){cost+=n;return true}},territories:{liberated:()=>true}},ui:{toast(){}}};
 const hijack=installHijack(g),cars=showroomCars(g,site,s);
 const enter=k=>{vehicles.mine=k;bus.emit('vehicle:enter',{id:k.id})};
 return {site,cars,s,enter,events,offers,g,hijack,get cost(){return cost}}
}
test('outbound threshold through the fleet opening only, at ground level',()=>{
 const site=showroomSite(),a=site.at;
 assert.ok(showroomExit(site,a(0,-15),a(.6,-14)));
 for(const [from,to] of [[a(-6,-16),a(-6,-13)],[a(0,-14),a(0,-15)],[a(0,-16),a(0,-15)],
  [a(0,-16,5),a(0,-12,5)],[a(3,-15),a(5,-13)]]){
  assert.equal(showroomExit(site,from,to),false)
 }
});
test('showroom titles are distinct from theft, temporary patrols and wedding cars',()=>{
 const {cars:{fleet,demo},s,g,hijack}=fixture();
 assert.ok(armyRide(fleet.id));assert.ok(!armyRide(demo.id)&&!armyRide('key-sport'));
 assert.ok(fleet.m.entry().deny);assert.ok(demo.m.entry().deny);
 assert.equal(g.vehicles.theft(fleet),null);
 assert.ok(g.vehicles.theft(demo));s.sold=true;
 assert.equal(demo.m.entry(),null);assert.equal(g.vehicles.theft(demo),null);
 assert.equal(hijack.snapshot(),null);
 assert.deepEqual(g.vehicles.cars.map(k=>k.m.streetBody),['executive','coupe'])
});
test('both quiet and loud require a driven crossing after entry, exactly once',()=>{
 for(const route of ['service','alarm']){
  const {cars,s,site,events,enter,g}=fixture({[route]:true});
  const {fleet,demo}=cars;
  assert.equal(fleet.m.entry().hold,1.3);
  s.sold=true;enter(demo);cars.update(.1);assert.ok(!s.stolen);
  enter(fleet);assert.ok(s.stolen&&!s.escaped);
  assert.ok(fleet.m.showroomLocked());
  fleet.body.pos.copy(site.at(0,-15));cars.update(.1);assert.ok(!s.escaped);
  g.vehicles.mine=null;fleet.body.pos.copy(site.road);cars.update(.1);assert.ok(!s.escaped);
  fleet.body.pos.copy(site.at(0,-15));enter(fleet);
  fleet.body.pos.copy(site.at(0,-14));cars.update(.1);assert.ok(s.escaped);
  assert.ok(!fleet.m.showroomLocked());enter(fleet);cars.update(.1);
  assert.deepEqual(events.filter(v=>v.startsWith('city:showroom')),['city:showroomTheft','city:showroomEscape'])
 }
});
test('real garage round trip keeps damage and position, no duplicate or crossing on load',()=>{
 const f=fixture({stolen:true,escaped:true,sold:true});
 const {fleet,demo}=f.cars;
 fleet.body.pos.copy(f.site.road);fleet.engine=.42;fleet.blind=1;fleet.body.wheels[1].air=.35;
 demo.health=0;demo.wreck=true;
 f.cars.snapshot();
 const h=fixture(JSON.parse(JSON.stringify(f.s)));h.cars.restore();h.cars.update(.05);
 assert.equal(h.g.vehicles.cars.length,2);assert.equal(h.cars.fleet.engine,.42);
 assert.equal(h.cars.fleet.blind,1);assert.equal(h.cars.fleet.body.wheels[1].air,.35);
 assert.ok(h.cars.fleet.body.pos.equals(f.site.road));assert.ok(h.cars.demo.wreck);
 assert.ok(h.s.escaped);assert.deepEqual(h.events,[])
});
test('pre-theft wreck cannot pay twice or bypass theft',()=>{
 const h=fixture(),k=h.cars.fleet;
 const offer=h.offers.get('rebuild-showroom-fleet');
 k.wreck=true;k.fire=2;assert.equal(offer.enabled(),false);
 k.fire=0;offer.onUse();offer.onUse();
 assert.equal(h.cost,530);assert.ok(!k.wreck&&!h.s.stolen&&!h.s.escaped);
 assert.equal(h.g.vehicles.cars.length,2);
 h.cars.dispose();assert.equal(h.offers.size,0)
});
