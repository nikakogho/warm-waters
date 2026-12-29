import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3,Group} from 'three';
import {Bus} from '../src/core/bus.js';
import {installCourtSupper,supperGeometry,supperSite} from '../src/city/court-supper.js';
import {installTerritories} from '../src/city/territories.js';
import {ledger} from '../src/city/progression.js';
import {footCourts} from '../src/city/foot-courts.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {readFileSync} from 'node:fs';

const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
u.ground=roadHeight;
footCourts(new Batch(),new Colliders(),u);
const court=u.courtyards.find(q=>q.id==='kiacheli'),site=supperSite(court);
function fixture(){
 const events=[],bus=new Bus(),scene=new Scene(),player={pos:court.at(10,1),eye(){return this.pos.clone().setY(this.pos.y+1.6)}};
 const g={bus,player,physics:{lineOfSight:()=>true},world:{uptown:u},scene,mission:{id:'stairs'},story:{civilians:[]},ai:{alert:'calm'},actors:{
  spawn(type,opts){
   assert.equal(type,'civilian');assert.equal(opts.look,'zaira');
   const root=new Group();scene.add(root);
   return {root,setWeaponVisible(v){assert.equal(v,false)},play:s=>events.push(s),dispose:()=>root.removeFromParent()}
  }
 },city:{weather:{hour:17},progression:ledger(change=>bus.emit('progress:change',change))}};
 g.city.territories=installTerritories(g);
 const api=installCourtSupper(g);
 return {g,api,events,update:(dt=.1)=>api.update(dt),award:key=>g.city.progression.award(key,{xp:5})}
}
test('the table and host fit above the existing footway and stay in the same bay as their supports',()=>{
 const {table,guest}=site;
 const gate=court.gates[0],geo=supperGeometry();
 geo.rotateY(court.yaw).translate(table.x,table.y,table.z);geo.computeBoundingBox();
 assert.ok(geo.boundingBox.min.y>gate.y+3.4);
 assert.ok(Math.abs(guest.y-gate.y-3.37)<.01);
 assert.ok(geo.index.count/3<2800);
 const bytes=[geo.index,...Object.values(geo.attributes)].reduce((n,a)=>n+a.array.byteLength,0);
 assert.ok(bytes<140000);
 assert.ok(guest.distanceTo(court.at(gate.d-2.56,-2.07).setY(guest.y))<.01);
 geo.dispose()
});
test('both orders of rescue and Vera control, restore and second approach',()=>{
 for(const keys of [['baths:rescue:c2','relay:2','mission:vera'],['fort:barracks','relay:2','baths:rescue:c2']]){
  const {g,events,update,award,api}=fixture();
  const old=g.city.progression.snapshot();
  for(const key of keys){update();assert.equal(g.scene.children.length,0);award(key)}
  update();update();assert.deepEqual(events,['idle','wave']);
  assert.equal(g.scene.children.length,2);
  g.player.pos.set(0,0,0);update();assert.equal(g.scene.children.length,1);
  assert.equal(g.scene.children[0].visible,false);
  g.player.pos.copy(court.at(10,1));update();assert.equal(g.scene.children.length,2);
  g.city.progression.restore(old);api.restore();update();
  assert.equal(g.scene.children.filter(o=>o.visible).length,0)
 }
});
test('no double, no wave through a wall or in a firefight, no ghost after reset',()=>{
 const {g,events,update,award}=fixture();
 for(const id of ['baths:rescue:c2','relay:2','mission:vera'])award(id);
 g.story.civilians.push({who:'zaira'});update();assert.deepEqual(events,[]);
 g.story.civilians=[];g.city.weather.hour=1;update();assert.deepEqual(events,[]);
 g.city.weather.hour=8;g.player.pos.copy(court.at(26));update();assert.deepEqual(events,['idle']);
 g.ai.alert='combat';g.player.pos.copy(court.at(10));update();assert.deepEqual(events,['idle']);
 g.bus.emit('shot',{pos:g.player.pos});update();assert.equal(events.at(-1),'panic');
 g.ai.alert='calm';g.physics.lineOfSight=()=>false;update(10);assert.equal(events.at(-1),'idle');
 g.physics.lineOfSight=()=>true;update(.4);assert.equal(events.at(-1),'wave');
 g.bus.emit('reset');assert.equal(g.scene.children.filter(o=>o.visible).length,0)
});
test('only full-scale Kiacheli has a supper',()=>{
 assert.deepEqual(installCourtSupper({world:{}}),{})
});
