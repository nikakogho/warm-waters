import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {ledger} from '../src/city/progression.js';
import {installConsequences} from '../src/city/consequences.js';
import {installResidents} from '../src/city/residents.js';
import {trackTripConduct} from '../src/city/conduct.js';
import {returnTrip,cityKey} from '../src/city/trips.js';

const baths=new Vector3(-125,10,25),park=new Vector3(-340,10,-510);
function city(rep=22){
 const progression=ledger(),bus=new Bus(),errors=[],feedback=[];
 bus.onError=s=>errors.push(s);
 progression.award('seed',{rep});
 const g={state:'playing',mission:{id:'baths'},player:{pos:baths.clone()},bus,
  ui:{toast:text=>feedback.push(text)},city:{progression}};
 const c=g.city.consequences=installConsequences(g);
 return {g,c,book:progression,bus,feedback,errors}
}

test('grants survive reputation loss, legacy saves and crossing the same tier again',()=>{
 const {book}=city(51);
 const {paidGrants,...old}=book.snapshot();
 assert.equal(paidGrants,2);
 book.restore(old);
 book.award('loss',{repCost:40});assert.equal(book.rep,11);
 book.restore(book.snapshot());
 book.award('back',{rep:39});assert.equal(book.cash,275);
 book.award('third',{rep:25});assert.equal(book.cash,350);
 book.award('bad',{repCost:-50});assert.equal(book.rep,75)
});

test('one report per person, ambient chatter stays local and hearsay needs witnesses',()=>{
 const {bus,c,book,errors}=city();
 const d={enemy:{id:'gate'},pos:baths};
 bus.emit('enemy:questioned',d);
 bus.emit('enemy:released',d);bus.emit('enemy:released',d);
 assert.equal(book.rep,23);assert.equal(book.xp,0);
 assert.equal(c.recall(park),undefined);
 assert.match(c.recall(baths),/Keep his name/);
 assert.equal(c.recall(baths),undefined);
 bus.emit('enemy:prisonerHurt',{...d,witnesses:[],lethal:true});
 assert.equal(book.rep,23);assert.equal(c.recall(baths),undefined);
 const report={enemy:{id:'second'},pos:baths,witnesses:['one'],lethal:true};
 bus.emit('enemy:prisonerHurt',report);bus.emit('enemy:prisonerHurt',report);
 assert.equal(book.rep,17);assert.match(c.recall(baths),/gave up/);
 bus.emit('enemy:prisonerHurt',{...report,enemy:{id:'third'},by:'enemy'});
 assert.equal(book.rep,17);assert.deepEqual(errors,[])
});

test('aid repairs only actual trust lost, even after saving at zero',()=>{
 const {bus,c,book}=city(1),d={id:'gia',pos:baths};
 bus.emit('friendly:aid',d);assert.equal(book.rep,1);
 bus.emit('friendly:wounded',d);assert.equal(book.rep,0);
 const copy=city();
 copy.book.restore(book.snapshot());copy.c.restore(JSON.parse(JSON.stringify(c.snapshot())));
 copy.bus.emit('friendly:aid',d);copy.bus.emit('friendly:aid',d);
 assert.equal(copy.book.rep,1);assert.equal(copy.book.cash,125);
 assert.match(copy.c.recall(baths),/clean one/);
 assert.equal(copy.c.recall(baths),undefined)
});

test('street post releases persist across mission switches and generate no guard XP',()=>{
 const {g,bus,c,book}=city(),event={enemy:{id:'post-park',streetPost:true,reinf:true},pos:park};
 bus.emit('enemy:released',event);g.mission.id='stairs';bus.emit('enemy:released',event);
 bus.emit('enemy:released',{enemy:{id:'wave',reinf:true},pos:park});
 assert.equal(book.xp,0);assert.equal(book.rep,23);
 assert.equal(book.influence.vera,2);assert.match(c.recall(park),/dice/)
});

test('chapter choices rewind with checkpoint, move on victory only and cannot pay twice',()=>{
 const away={bus:new Bus(),state:'playing',stats:{}};
 trackTripConduct(away);
 away.bus.emit('friendly:wounded',{id:'gia'});
 const checkpoint={...away.stats};
 away.bus.emit('friendly:aid',{id:'gia'});
 assert.equal(checkpoint.conduct.length,1);
 away.stats={...checkpoint};
 const save={chapters:{away:'vera',done:['winter','cups']}};
 let json=JSON.stringify(save);
 const store={getItem:key=>key===cityKey?json:null,setItem:(k,value)=>{json=value}};
 assert.ok(returnTrip('vera',false,store,away.stats.conduct));assert.equal(JSON.parse(json).chapters.conduct,undefined);
 json=JSON.stringify(save);
 assert.ok(returnTrip('vera',true,store,away.stats.conduct));
 const {conduct}=JSON.parse(json).chapters;
 const {bus,c,book}=city();
 for(let i=0;i<2;i++)bus.emit('city:fieldReport',{id:'vera',district:'vera',conduct});
 assert.equal(book.rep,20);assert.match(c.recall(park),/dressings/)
});

test('Ketevan receives the promised dressing before discussing the release',()=>{
 const {g,bus,c}=city(),offers=[],spoken=[];
 Object.assign(g,{scene:new Group(),story:{},world:{groundAt:()=>10},nav:{nearest:v=>v,path:(a,b)=>[a,b]},
  actors:{spawn:()=>({root:new Group(),setWeaponVisible(){},play(){},dispose(){},setMove(){}})},
  physics:{raycast:()=>null},ai:{alert:'calm'}});
 Object.assign(g.player,{medkits:2,mode:'walk',addInteractable:q=>offers.push(q)});
 g.city.weather={hour:10};g.city.save=()=>true;
 g.ui.subtitle=(who,text)=>spoken.push(text);
 const residents=installResidents(g);bus.emit('reset');
 const k=residents.people.find(q=>q.name==='Ketevan');
 g.player.pos.copy(k.pos);
 bus.emit('enemy:released',{enemy:{id:'west'},pos:k.pos});
 residents.update(.1);
 const give=offers.find(o=>o.text.startsWith('Give Ketevan'));
 assert.ok(give.enabled());give.onUse();assert.equal(g.player.medkits,1);
 assert.match(spoken[0],/bind his arm/);
 residents.update(6);
 const talk=offers.find(o=>o.text==='Talk to Ketevan');
 assert.ok(talk.enabled());talk.onUse();assert.match(spoken[1],/steps/);
 assert.equal(c.recall(k.pos),undefined)
})

test('witnessed executions upgrade a prior injury once, including after a reload',()=>{
 const {bus,book,c}=city();
 const incident={enemy:{id:'second'},pos:baths,witnesses:['one'],lethal:false};
 bus.emit('enemy:prisonerHurt',incident);assert.equal(book.rep,18);
 book.restore(book.snapshot());
 for(let i=0;i<2;i++)bus.emit('enemy:prisonerHurt',{...incident,lethal:true,escalated:true});
 assert.equal(book.rep,16);assert.match(c.recall(baths),/gave up/);
 assert.equal(c.recall(baths),undefined);
 bus.emit('enemy:prisonerHurt',{...incident,enemy:{id:'third'},witnesses:[]});
 assert.equal(book.rep,16);
 bus.emit('enemy:prisonerHurt',{...incident,enemy:{id:'third'},lethal:true});
 assert.equal(book.rep,10)
});

test('district neighbours remember interrupted deliveries and car theft, without double billing',()=>{
 const {bus,c,book}=city(),district='baths';
 bus.emit('city:parcelSeized',{district});bus.emit('city:parcelRescued',{district});
 bus.emit('vehicle:stolen',{district,driver:false,cost:0});
 bus.emit('vehicle:stolen',{district,driver:true,cost:12});
 const saved=c.snapshot();c.restore(saved);
 assert.match(c.recall(baths),/batteries/);assert.match(c.recall(baths),/walked home/);
 assert.equal(c.recall(baths),undefined);assert.equal(book.rep,22)
});
