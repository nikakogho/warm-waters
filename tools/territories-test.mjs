import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {create} from '../src/ai/index.js';
import {installPosts} from '../src/city/posts.js';
import {installOccupation} from '../src/city/occupation.js';
import {installTerritories,postDistrict} from '../src/city/territories.js';
import {ledger} from '../src/city/progression.js';

test('a fresh taxi gets neither the old plate report nor its checkpoint pass',()=>{
 const {g,desk}=fixture();
 const id='street-taxi';
 desk.restore({tracked:id,plateTime:90,passes:[['park:'+id,31],['park:other',31]]});
 g.bus.emit('vehicle:replaced',{id:'street-bus'});
 assert.equal(desk.snapshot().tracked,id);
 assert.ok(desk.inspection.hasPass('park',id));
 g.bus.emit('vehicle:replaced',{id});
 assert.equal(desk.snapshot().tracked,'');
 assert.equal(desk.snapshot().plateTime,0);
 assert.ok(!desk.inspection.hasPass('park',id));
 assert.ok(desk.inspection.hasPass('park','other'))
});
function fixture(){
 const bus=new Bus(),g={bus,ui:{},state:'playing',mission:{id:'stairs'},stats:{},story:{roaming:true},
  difficulty:{enemyHealth:1,detection:1,comms:.5},
  player:{alive:true,pos:new Vector3(),tagged:[],eye(){return this.pos.clone().setY(11.6)}},
  world:{MAP:{city:true},groundAt:()=>10,markers:{alarms:[]}},
  physics:{lineOfSight:()=>true},vehicles:{mine:null},
  actors:{spawn:()=>({root:{position:new Vector3(),rotation:{y:0}}})},
  city:{weather:{hour:10},progression:ledger(change=>bus.emit('progress:change',change))}};
 bus.onError=e=>{throw Error(e)};
 const ai=g.ai=create(g);ai.debug.running=true;ai.debug.paths={snap:v=>v.clone(),cancel(){}};
 const control=g.city.territories=installTerritories(g),desk=g.city.occupation=installOccupation(g),posts=g.city.posts=installPosts(g);
 bus.emit('reset');posts.update(.1);
 return {g,control,desk,posts,ai,award:key=>g.city.progression.award(key,{xp:5})}
}
test('mission and relay receipts are order independent and survive campaign restore',()=>{
 const {g,control,award}=fixture();
 const state=id=>control.status(id).state;
 assert.equal(state('vake'),'restricted');assert.equal(state('constructor'),'restricted');
 award('baths:rescue:c0');award('generator');
 for(const id of ['baths','stairs']){
  assert.equal(state(id),'contested');award('mission:'+id);assert.ok(control.liberated(id))
 }
 for(const [i,id] of ['liberty','rustaveli','vera','mast'].entries()){
  const keys=['mission:'+(i?id:'winter'),'relay:'+i];
  assert.equal(state(id),'occupied');award(keys[i%2]);assert.equal(state(id),'contested');
  award(keys[1-i%2]);assert.equal(state(id),'liberated');
 }
 const game=fixture();game.g.city.progression.restore(JSON.parse(JSON.stringify(g.city.progression.snapshot())));
 for(const id of ['baths','stairs','liberty','rustaveli','vera','mast'])assert.ok(game.control.liberated(id));
 assert.equal(postDistrict('post-camera-foot'),'rustaveli')
});
test('retire distant posts without kills, preserve visible, tagged, close and hostile soldiers',()=>{
 const {g,posts,ai,award}=fixture();
 const deaths=[],departed=[];
 g.bus.on('enemy:killed',q=>deaths.push(q));g.bus.on('city:postWithdrawn',q=>departed.push(q));
 award('mission:rustaveli');award('relay:1');posts.update(2);
 assert.equal(ai.enemies.length,10);
 const soldiers=ai.enemies.filter(e=>postDistrict(e.id)==='rustaveli');
 g.physics.lineOfSight=()=>false;
 g.player.pos.copy(soldiers[0].pos);posts.update(2);assert.equal(ai.enemies.length,10);
 g.player.pos.set(0,0,0);soldiers[1].tagged=true;soldiers[2].state='combat';posts.update(2);
 assert.equal(ai.enemies.length,8);assert.equal(ai.debug.alive,8);
 assert.ok(ai.enemies.includes(soldiers[1])&&ai.enemies.includes(soldiers[2]));
 assert.equal(departed.length,2);assert.deepEqual(deaths,[]);
 ai.enemies.length=0;ai.debug.alive=0;g.bus.emit('reset');posts.update(.1);
 assert.equal(ai.enemies.length,6);assert.equal(ai.debug.alive,6)
});
test('a vehicle already stopped is released, but the same criminal report still brings heat and lockdown',()=>{
 const {g,desk,award}=fixture(),pos=g.player.pos.set(-300,10,-332);
 g.vehicles.mine={id:'east-transport',body:{pos,vel:new Vector3(0,0,-5),speed:5}};
 desk.update(.25);assert.ok(desk.inspection.active);
 award('relay:1');award('mission:rustaveli');desk.update(.25);
 assert.equal(desk.inspection.active,false);assert.equal(desk.wanted,false);
 const calls=[];g.ai.respondToReport=(p,n,level)=>{calls.push(level);return 2};
 const offence=()=>{g.bus.emit('city:convoyDown',{pos,by:'player'});desk.update(.25)};
 offence();offence();assert.equal(desk.heat,3);assert.deepEqual(calls,[]);
 offence();offence();assert.equal(desk.heat,5);assert.deepEqual(calls,[5]);

});
test('a captured site with its relay wins local control without granting story credit',()=>{
 const {control,award,g}=fixture();
 award('fort:depot');assert.equal(control.status('liberty').state,'contested');
 award('relay:0');assert.equal(control.status('liberty').state,'liberated');
 assert.ok(!g.city.progression.claimed('mission:winter'))
});
test('a fort sighting stays local until a call gets through, then dispatch searches the alarm',()=>{
 const {g,desk,ai}=fixture(),pos=g.player.pos.set(-300,10,-332);
 const alarm=pos.clone().add(new Vector3(5,0,0)),reports=[];
 ai.respondToReport=v=>{reports.push(v.clone());return 1};
 g.bus.emit('ai:sighting',{enemyId:'fort-radio-1',target:pos.toArray()});
 desk.update(.25);assert.ok(!desk.wanted);assert.equal(reports.length,0);
 g.bus.emit('city:fortAlarm',{pos:alarm});desk.update(.25);
 assert.deepEqual(reports,[alarm])
});

test('City Hall and Parliament fly the current district colours after capture and save restore',()=>{
 const bus=new Bus(),colours={},standards=['liberty','rustaveli'].map(district=>({district}));
 const world={uptown:{standards},districtFlag:({district})=>free=>{colours[district]=free}};
 const progression=ledger(change=>bus.emit('progress:change',change));
 const t=installTerritories({bus,world,city:{progression}});
 assert.deepEqual(colours,{liberty:false,rustaveli:false});
 const saved=progression.snapshot();
 progression.award('relay:1',{xp:5});
 assert.equal(colours.rustaveli,false);
 progression.award('fort:radio',{xp:5});
 bus.emit('city:fortCaptured',{district:'rustaveli'});
 assert.deepEqual(colours,{liberty:false,rustaveli:true});
 progression.award('mission:winter',{xp:5});
 progression.award('relay:0',{xp:5});
 assert.deepEqual(colours,{liberty:true,rustaveli:true});
 progression.restore(saved);t.restore();
 assert.deepEqual(colours,{liberty:false,rustaveli:false})
});
