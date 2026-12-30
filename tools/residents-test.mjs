import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Group} from 'three';
import {Bus} from '../src/core/bus.js';
import {installResidents} from '../src/city/residents.js';
function create(){
 const offers=[],awards=[];
 const g={state:'playing',player:{pos:new Vector3(-345,10,-517),mode:'walk',medkits:2,addInteractable(q){offers.push(q)}},
  story:{roaming:false},mission:{id:'baths'},scene:new Group(),bus:new Bus(),actors:{spawn(){return {root:new Group(),setWeaponVisible(){},play(){},dispose(){},setMove(){}}}},
  ai:{alert:'calm'},world:{groundAt:()=>10},physics:{raycast:()=>null},nav:{nearest:v=>v,path:(a,b)=>[a,b]},ui:{subtitle(){}},
  city:{weather:{hour:11},save:()=>true,progression:{award:(...args)=>awards.push(args)},jobs:{snapshot:()=>({bits:15})}}};
 const r=installResidents(g);g.bus.emit('reset');r.update(.1);
 return {r,g,offers,awards}
}
test('report, flight and night shift',()=>{
 const {g,r}=create();
 const visible=()=>r.people.filter(p=>p.actor);
 assert.ok(visible().some(q=>q.id==='n5'));
 const walker=visible().find(q=>q.track);
 g.bus.emit('shot',{pos:walker.pos.clone()});r.update(.1);
 assert.ok(walker.fear>0);
 g.city.weather.hour=2;g.player.pos.set(0,0,0);r.update(1);
 assert.equal(visible().length,0);
});
test('bandage consent, single award and JSON save',()=>{
 const {g,r,offers,awards}=create();
 const k=r.people.find(q=>q.id==='n1');
 g.player.pos.copy(k.pos);r.update(1);
 const opt=offers.find(o=>o.text.startsWith('Give Ketevan'));
 assert.equal(opt.enabled(),true);opt.onUse();
 assert.equal(g.player.medkits,1);assert.equal(awards.length,1);
 r.restore(JSON.parse(JSON.stringify(r.snapshot())));r.update(5);
 assert.equal(opt.enabled(),false);
 assert.equal(offers.find(o=>o.text.startsWith('Talk to Ketevan')).enabled(),true)
});
test('repeatable chatter cannot farm roll call',()=>{
 const {r,awards,offers}=create(),vano=offers.find(o=>o.text==='Talk to Vano');
 assert.equal(vano.enabled(),true);
 vano.onUse();r.update(6);vano.onUse();
 assert.equal(awards.length,1)
});

test('Vano can still talk when only the player stands inside a hostile gate',()=>{
 const {g,offers}=create(),table=offers.find(o=>o.kind==='nardi');
 const {x,z}=table.pos;
 g.player.grounded=true;g.player.pos.set(x+1,10,z);
 g.world.uptown={forts:[{x,z,id:'test',label:'Gate',inside:a=>a>x+.5}]};
 assert.ok(table.enabled());assert.match(table.deny,/Gate/);
 assert.ok(offers.find(o=>o.text==='Talk to Vano').enabled());
 g.player.pos.x=x;assert.ok(table.enabled());assert.equal(table.deny,null)
});
test('Only active compound residents shelter. A survivor closes their own lane after a stealth finish.',()=>{
 const {g,r,offers,awards}=create(),person=id=>r.people.find(q=>q.id===id);
 const visit=id=>{g.player.pos.copy(person(id).pos);r.update(.1)};
 const gate=offers.find(o=>o.text.startsWith('Give Ketevan'));
 g.city.weather.hour=16;
 g.mission.id='stairs';g.ai.enemies=[{id:'stairs1',alive:true}];
 const old=r.snapshot();
 for(const id of ['n1','w7','w8','n2','w11']){
  visit(id);assert.equal(r.people.some(q=>q.actor&&q.lane),false);
 }
 g.bus.emit('shot',{pos:person('n1').pos});r.restore(old);visit('n1');
 assert.equal(gate.enabled(),false);gate.onUse();assert.equal(awards.length,0);
 assert.equal(person('n1').fear,0);
 assert.deepEqual(r.snapshot().paths.filter(([id])=>/^w(6|7|8|9|10|11)$/.test(id)),old.paths.filter(([id])=>/^w(6|7|8|9|10|11)$/.test(id)));
 g.story.roaming=true;visit('n2');assert.ok(person('n2').actor);
 visit('n1');assert.ok(!person('n1').actor);
 g.ai.enemies[0].alive=false;r.update(.1);assert.ok(!person('n1').actor,'no visible pop on patrol removal');
 visit('n2');visit('n1');assert.ok(gate.enabled());gate.onUse();assert.equal(awards.length,1);
});
test('Park and cage roads stay quiet at the Baths, not the western approach',()=>{
 const {g,r}=create();
 g.city.weather.hour=16;const at=id=>r.people.find(q=>q.id===id);
 for(const id of ['w3','w4','w5']){
  g.player.pos.copy(at(id).pos);r.update(.1);assert.ok(!at(id).actor);
 }
 g.player.pos.copy(at('n0').pos);r.update(.1);assert.ok(at('n0').actor);
 g.story.roaming=true;g.ai.enemies=[{id:'stairs1',alive:true}];r.update(.1);
 g.player.pos.copy(at('w5').pos);r.update(.1);assert.ok(at('w5').actor);
});
