import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Scene,Group,Mesh,BoxGeometry,MeshBasicMaterial} from 'three';
import {Bus} from '../src/core/bus.js';
import {SITE} from '../src/city/key-site.js';
import {keyCars} from '../src/city/key-cars.js';
import {keyState,advanceKey} from '../src/city/key-state.js';

function model(){
 const mesh=new Group(),body=new Mesh(new BoxGeometry(1.8,.84,4),new MeshBasicMaterial());
 body.position.y=.48;mesh.add(body);
 return {mesh,sync(){}}
}
function setup(saved){
 const bus=new Bus(),pos=SITE.road.pts[0].clone().add(new Vector3(0,0,22)),controls=new Map();
 const ai={enemies:[],placePost(m){const e={...m,health:100,alive:true};this.enemies.push(e);return e},
  withdrawPost(e){this.enemies.splice(this.enemies.indexOf(e),1);return true}};
 const s=keyState(saved),g={bus,player:{pos,eye:()=>pos,mode:'walk',alive:true,grounded:true,
  addInteractable(o){controls.set(o.id,o);return ()=>controls.delete(o.id)}},
  state:'playing',story:{roaming:true},world:{},physics:{lineOfSight:()=>true},ai,scene:new Scene(),city:{},
  vehicles:{cars:[],raycast(){return null},adopt(m){const k={id:m.id};this.cars.push(k);return k},driver:{enter(k){g.vehicles.mine=k}}},
  weapons:{holstered:true}};
 const api=keyCars(g,SITE,s,{sport:model(),suv:model(),staff:model()});
 function advance(t){
  for(let i=0;i<Math.round(t*30);i++){api.update(1/30);advanceKey(s,1/30)}
 }
 return {s,g,api,advance,controls,...s.fleet}
}

test('both cars drive a complete circuit and preserve distance through a seat reload',()=>{
 const {s,g,advance,api,sport,suv}=setup();
 advance(1);assert(sport.speed>0&&suv.speed>0);
 assert.equal(s.phase,'drive');api.snapshot();
 const b=setup(JSON.parse(JSON.stringify(s)));
 assert(b.sport.mesh.position.distanceTo(sport.mesh.position)<.001);
 assert(b.suv.mesh.position.distanceTo(suv.mesh.position)<.001);
 advance(12);
 assert.equal(s.phase,'visit');
 assert(sport.mesh.position.distanceTo(SITE.road.pts[0])<.01);
 assert(Math.hypot(s.foot[0]-SITE.walk[0][0],s.foot[1]-SITE.walk[0][1])<1.6);
 assert.equal(g.ai.enemies.length,1);assert(suv.driverOut);
 advance(45);assert.equal(s.phase,'drive');assert(!suv.driverOut);assert.equal(g.ai.enemies.length,0);
 advance(40);assert.equal(s.phase,'visit');
 assert(Math.abs(s.cars.distance)<.01);
 api.dispose();assert(!g.city.keyTraffic)
});
test('player physically blocks lane, only an armed blockade secures a surrender',()=>{
 const {g,s,advance,sport}=setup();
 g.player.pos.copy(sport.at(0,3.2));
 advance(5);assert.equal(s.phase,'drive');
 g.weapons.holstered=false;advance(5);
 assert.equal(s.phase,'yielded');assert.equal(sport.speed,0);assert.ok(s.foot)
});
test('a culled car still obstructs live traffic, a suspended appointment does not',()=>{
 const {api,g,sport,suv}=setup();
 g.player.pos.copy(sport.at(305,0));
 api.update(.1,false);
 assert(!sport.mesh.visible&&sport.speed>0);
 assert(g.city.keyTraffic.includes(sport)&&g.city.keyTraffic.includes(suv));
 g.player.pos.copy(sport.at(410,0));api.update(.1,true);
 assert(!g.city.keyTraffic);
 g.player.pos.copy(sport.at(10,0));api.update(.1,false);
 assert(sport.mesh.visible&&g.city.keyTraffic.includes(sport))
});
test('escort loss does not destroy the appointment or re-create a guard',()=>{
 const {g,s,advance,suv}=setup();
 g.bus.emit('explosion',{pos:suv.at(0,0),radius:3});
 assert.equal(s.escort,'lost');assert(suv.wreck);advance(11);
 assert.equal(s.phase,'visit');assert.equal(g.ai.enemies.length,0);
 const b=setup(s);b.advance(1);assert(b.suv.driverOut&&b.suv.wreck&&!b.g.ai.enemies.length)
});
test('real hull and seat impacts resolve once, and a wall in front wins',()=>{
 const {s,g,sport}=setup();
 const seat=new Mesh(new BoxGeometry(.4,.42,.4),new MeshBasicMaterial());
 seat.position.set(.38,1.15,0);seat.userData.keySeat='son';sport.mesh.add(seat);
 const origin=sport.at(.38,4,1.15),dir=sport.dir.clone().negate();
 assert.equal(g.vehicles.raycast(origin,dir,1),null);
 const hit=g.vehicles.raycast(origin,dir,8);
 assert.equal(s.phase,'drive');g.bus.emit('impact',hit);
 assert.equal(s.phase,'dead');const hp=s.cars.hp;g.bus.emit('impact',hit);assert.equal(s.cars.hp,hp);
 assert.equal(s.car,'ok')
});
test('officer survives a wreck on foot, replacement departs only once boarded',()=>{
 const {s,g,sport,advance}=setup();
 advance(14);g.bus.emit('explosion',{pos:sport.at(0,0),radius:3});
 assert.equal(s.phase,'visit');assert.equal(s.car,'wrecked');
 s.phase='resolved';s.outcome='staff';advance(.5);
 const staff=s.fleet.staff;assert(staff.ready&&!staff.departing);staff.boarded=true;
 const start=staff.mesh.position.clone();
 advance(5);assert(staff.departing&&s.cars.departed&&staff.speed>0);
 assert(start.distanceTo(staff.mesh.position)>20,'staff car stopped behind the wreck')
});
test('theft hands the same unduplicated hull to the garage once',()=>{
 const {s,g,controls,sport,advance}=setup();
 const offer=controls.get('take-key-sport');assert(!offer.enabled());
 advance(11);g.player.pos.copy(sport.door);
 assert(offer.enabled());offer.onUse();assert.equal(s.car,'stolen');
 assert(!sport.mesh.visible&&!offer.enabled());assert.equal(g.vehicles.mine.id,sport.id);
 advance(50);assert.equal(s.phase,'visit')
});
