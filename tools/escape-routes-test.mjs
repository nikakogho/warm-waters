import assert from 'node:assert/strict';
import test from 'node:test';
import {Vector3} from 'three';
import {escapeRoutes,reachPin} from '../src/city/escape-routes.js';
import {installProgression,ledger} from '../src/city/progression.js';
import {installOccupation} from '../src/city/occupation.js';
import {Bus} from '../src/core/bus.js';
const points=[-335,-345,-366,-380].map(z=>new Vector3(-875,10,z));
function fixture(){
 const messages=[],bus=new Bus(),player={alive:true,pos:points[0].clone(),mode:'walk',eye(){return this.pos.clone().setY(11.6)}};
 const g={state:'playing',mission:{id:'baths'},bus,player,world:{uptown:{survey:true,courtyards:['lermontovi','besiki','kiacheli'].map(id=>({id,points}))}},
  ui:{toast:t=>messages.push(t)},city:{},ai:{enemies:[]},physics:{lineOfSight:()=>true}};
 bus.onError=e=>{throw Error(e)};
 g.city.progression=installProgression(g);
 return {messages,g}
}
test('rescue once, retain route in existing save, never transfer spatial pins to short layout',()=>{
 const {g,messages}=fixture();
 assert.deepEqual(escapeRoutes(g),[]);
 for(const id of ['c0','c0','c1','c2'])g.bus.emit('captive:freed',{id});
 assert.equal(messages.filter(t=>t.includes('added a footpath to your map')).length,3);
 assert.deepEqual(escapeRoutes(g).map(q=>q.status.split(' ')[0]),['Otar','Luka','Zaira']);
 const state=g.city.progression.snapshot();g.city.progression=ledger();
 assert.equal(escapeRoutes(g).length,0);
 g.city.progression.restore(state);g.mission.id='stairs';
 assert.equal(escapeRoutes(g).length,3);
 g.world.uptown.survey=false;assert.deepEqual(escapeRoutes(g),[]);
 g.city.pin={label:'Street'};reachPin(g.city);assert.equal(g.city.pin,null)
});
for(const reverse of [false,true])test('approach '+(reverse?'south':'north')+' · last sight, fresh witness and vehicle change',()=>{
 const {g}=fixture(),start=reverse?points.at(-1):points[0],end=reverse?points[0]:points.at(-1);
 g.bus.emit('captive:freed',{id:'c0'});
 const {player:p,city}=g;p.pos.copy(start);
 city.pin=escapeRoutes(g)[0];assert.equal(city.pin.z,start.z);
 g.vehicles={mine:{id:'taxi'}};g.weapons={holstered:false,aiming:true};
 const desk=city.occupation=installOccupation(g),advance=s=>{for(let i=0;i<s*10;i++)desk.update(.1)};
 g.bus.emit('ai:sighting',{target:start.toArray(),enemyId:'post'});
 g.vehicles.mine=null;
 reachPin(city);assert.equal(city.pin.z,end.z);
 assert.equal(city.footpath[0],start);assert.equal(city.footpath.at(-1),end);
 assert.ok(desk.wanted);assert.equal(desk.snapshot().tracked,'taxi');
 p.pos.copy(end);reachPin(city);assert.equal(city.pin,null);assert.equal(city.footpath,null);assert.ok(desk.wanted);
 advance(16);assert.ok(!desk.wanted);
 g.ai.enemies.push({streetPost:true,alive:true,pos:end.clone().setZ(end.z+5),yaw:0,id:'post-exit'});
 advance(.5);assert.ok(desk.wanted);
 g.vehicles.mine={id:'saloon'};advance(32);assert.ok(!desk.wanted);
 assert.equal(desk.snapshot().tracked,'taxi');
 assert.ok(desk.snapshot().plateTime>0)
});

test('a desk lends just the blue-rug route and the far exit retains its job for cancellation',()=>{
 const {g}=fixture(),c=g.city;
 c.activities={needsPassage:true};
 const [tip]=escapeRoutes(g);assert.equal(escapeRoutes(g).length,1);
 assert.equal(tip.request,'edition');assert.ok(tip.passage);
 c.pin=tip;reachPin(c);assert.equal(c.pin.request,'edition');assert.ok(c.pin.passage);
 c.activities.needsPassage=false;assert.deepEqual(escapeRoutes(g),[]);
 g.bus.emit('captive:freed',{id:'c1'});c.activities.needsPassage=true;
 assert.equal(escapeRoutes(g).length,1);
 c.activities.needsPassage=false;
 assert.match(escapeRoutes(g)[0].status,/Luka/)
});

test('a rescue names the remote shortcut and distance to its nearer entrance',()=>{
 const {g,messages}=fixture();
 g.player.pos.copy(points.at(-1));g.player.pos.z-=2465;
 g.bus.emit('captive:freed',{id:'c2'});
 assert.ok(messages.includes('Zaira added a footpath to your map · Kiacheli, 2.5 km away'));
 g.player.pos.z=points[0].z+245;
 g.bus.emit('captive:freed',{id:'c0'});
 assert.ok(messages.includes('Otar added a footpath to your map · Lermontovi, 245 m away'));
 assert.equal(g.city.pin,undefined)
});
