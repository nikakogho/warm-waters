import {test} from 'node:test';
import assert from 'node:assert/strict';
import {showroomOrder} from '../src/city/showroom-order.js';
import {showroomSite} from '../src/city/showroom-site.js';
import {Body} from '../src/vehicles/body.js';

function setup(s={sale:{}}){
 const site=showroomSite();
 site.goblin??=site.at(6,-8.8);site.goblinYaw??=site.yaw+Math.PI/2;
 const g={world:{uptown:{}},player:{pos:site.counter},city:{life:{traffic:[],walkers:[]}},
  ai:{enemies:[]},vehicles:{cars:[],adopt(m){
   const k={id:m.id,m,body:new Body(),health:95,view:{burn(){},sync(){}}};
   k.body.place(m.pos,m.yaw);this.cars.push(k);return k
  }}};
 const order=showroomOrder(g,site,s);order.restore();
 return {order,s,g,site}
}
test('order checks the kerb before delivery and rejects a second delivery',()=>{
 const {g,s,site,order:o}=setup();
 assert.equal(o.goblinReady(),true);assert.equal(o.deliverGoblin(),false);
 const position=site.goblin.clone(),root={position,visible:true};
 g.city.life.walkers.push({actors:[{root}]});assert.equal(o.goblinReady(),false);root.visible=false;
 g.ai.enemies.push({pos:position});assert.equal(o.goblinReady(),false);g.ai.enemies=[];
 g.city.life.traffic.push({mesh:{position}});assert.equal(o.goblinReady(),false);
 s.sale.goblin=true;assert.equal(o.deliverGoblin(),false);g.city.life.traffic=[];
 assert.equal(o.deliverGoblin(),true);assert.equal(o.deliverGoblin(),false);
 assert.equal(o.goblin.m.showroomLocked(),false);assert.equal(g.vehicles.cars.length,1)
})
test('pre-order and post-sale saves differ, damage and position survive once',()=>{
 const {order:o,s}=setup();
 assert.equal(o.goblin,undefined);s.sale.goblin=true;o.deliverGoblin();
 o.goblin.health=55;o.goblin.body.pos.z-=78;o.snapshot();
 const {order:back,g}=setup(structuredClone(s));back.restore();
 assert.equal(back.goblin.health,55);assert.equal(g.vehicles.cars.length,1);
 assert.deepEqual(back.goblin.body.pos,o.goblin.body.pos)
})
test('rollback before payment removes the car, then a paid save restores exactly one worn car',()=>{
 const {order:o,g,s}=setup();
 const before=structuredClone(s);
 s.sale.goblin=true;assert.ok(o.deliverGoblin());
 o.goblin.health=46;o.goblin.body.pos.x+=27;o.snapshot();
 const paid=structuredClone(s),events=[];
 const k=o.goblin,v=g.vehicles;
 k.doorOffers=[()=>events.push('door'),()=>events.push('tyre')];
 k.view.root={removeFromParent(){events.push('mesh')}};
 k.voice={stop(){events.push('sound')}};
 v.mine=k;v.driver={leave(){v.mine=null;events.push('driver')}};
 v.alight=()=>events.push('passenger');
 Object.assign(s,before);o.restore();o.restore();
 assert.equal(v.cars.length,0);assert.equal(o.goblin,undefined);assert.equal(o.goblinReady(),true);
 assert.deepEqual(events,['driver','passenger','door','tyre','sound','mesh']);
 Object.assign(s,paid);o.restore();o.restore();
 assert.equal(v.cars.length,1);assert.equal(o.goblin.health,46);
 assert.deepEqual(o.goblin.body.pos,k.body.pos);assert.equal(o.deliverGoblin(),false)
})
test('revocation tolerates pool removal before and during prompt cleanup',()=>{
 for(const before of [true,false]){
  const {g,s,order:o}=setup();
  s.sale.goblin=true;o.deliverGoblin();
  const fleet=g.vehicles.cars,other={id:'unrelated'};
  fleet.push(other);
  const remove=()=>fleet.splice(0,1);
  if(before)remove();else o.goblin.doorOffers=[remove];
  s.sale={};o.restore();
  assert.deepEqual(fleet,[other]);assert.equal(o.goblin,undefined)
 }
})
