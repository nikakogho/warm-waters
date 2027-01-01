import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Bus} from '../src/core/bus.js';
import {keyVisit} from '../src/city/key-visit.js';
import {SITE} from '../src/city/key-site.js';
import {keyReview} from '../src/city/key-review.js';
import {destinations} from '../src/ui/directory.js';
import {category,locked} from '../src/ui/map-actions.js';

function mount(record={},mast=true){
 const messages=[],saves=[],empty={target:()=>null};
 const player={pos:new THREE.Vector3(),grounded:true,alive:true,mode:'walk',addInteractable:()=>()=>{}};
 const city={jobs:empty,home:empty,chapters:{finished:id=>id!=='mast'||mast},requestSave(){saves.push(JSON.parse(JSON.stringify(visit.snapshot())))}};
 const g={THREE,player,city,mission:{id:'stairs'},story:{roaming:true},state:'playing',input:{},world:{groundAt:()=>0,
  uptown:{survey:true,roads:[[[0,0],[100,0]]],relays:Array(4).fill([0,0])}},bus:new Bus(),
  ai:{alert:'calm',enemies:[]},weapons:{holstered:true},ui:{toast:text=>messages.push(text)}};
 const stub=()=>({update(){}});
 const visit=city.secondKey=keyVisit(g,stub,stub,keyReview);
 visit.restore(record);
 const rows=()=>destinations(g,false).filter(q=>q.mark==='K');
 return {g,city,visit,messages,saves,rows,tick:(n=3)=>{for(let i=0;i<n*10;i++)visit.update(.1)}}
}

test('Preview in Story & jobs is locked without taking the S shortcut, no leads in replay or during a chapter',()=>{
 const {g,visit,rows,tick,messages}=mount({},false);
 const [q]=rows();assert.equal(category(q),'Story & jobs');assert.ok(locked(q));assert.notEqual(q.kind,'Story');
 assert.match(q.summary,/One More Turn/);assert.match(visit.lead,/One More Turn/);
 tick();assert.deepEqual(messages,[]);
 g.city.chapters.finished=()=>true;
 const [desk,contract]=rows();assert.ok(!locked(desk)&&locked(contract));assert.equal(desk.secondKey,'read');
 assert.match(contract.summary,/The Second Key/);
 assert.match(desk.summary,/red wedding coupé with an armed escort/);
 g.replayId='mast';tick();assert.equal(visit.lead,'');assert.deepEqual(rows(),[]);
 g.replayId=null;g.city.chapters.running=true;tick();assert.deepEqual(messages,[]);assert.deepEqual(rows(),[])
});

test('Existing post-tower save receives one quiet offer away from the desk, no forced route or reload repeat',()=>{
 const {g,city,tick,messages,saves}=mount();
 g.ai.alert='combat';tick();g.ai.alert='calm';g.ui.coversGuide=true;tick();g.ui.coversGuide=false;
 g.input.mapped=true;tick();g.input.mapped=false;
 city.pin={label:'Other'};tick();assert.equal(city.pin.label,'Other');city.pin=null;
 city.fatherRide={active:true};tick();city.fatherRide.active=false;
 assert.deepEqual(messages,[]);tick(12);assert.equal(messages.length,1);assert.match(messages[0],/The Second Key/);
 assert.equal(city.pin,null);assert.equal(saves[0].notified,1);
 const reload=mount(saves[0]);reload.tick();assert.deepEqual(reload.messages,[]);
 const read=mount({read:true});read.tick();assert.deepEqual(read.messages,[])
});

for(const outcome of ['published','keys','staff','hearing'])test('Separate voluntary follow-up after '+outcome+' survives reload and dismissal',()=>{
 const {tick,messages,rows,g,visit,saves}=mount({read:true,outcome});
 tick(7);assert.ok(locked(rows()[0]));assert.match(visit.lead,/pending/);
 g.ui.coversGuide=true;tick(5);assert.deepEqual(messages,[]);assert.equal(rows()[0].secondKey,'contract');
 g.ui.coversGuide=false;tick();assert.equal(messages.length,1);assert.match(messages[0],/In Person/);
 assert.equal(visit.snapshot().review.accepted,false);assert.equal(saves[0].notified,2);
 const reload=mount(saves[0]);reload.tick();assert.deepEqual(reload.messages,[]);
 const done=mount({...saves[0],review:{accepted:true,result:'challenged'}});done.tick();
 assert.equal(done.visit.lead,'');assert.deepEqual(done.rows(),[]);assert.deepEqual(done.messages,[])
});

test('Legacy K waypoint acquires action ID, clears on changed offer, never clears a custom or unrelated pin',()=>{
 const {visit,tick,rows,city}=mount();
 const {x,z,label}=rows()[0];
 city.pin={x,z,label};city.footpath=[1];tick();assert.equal(city.pin.secondKey,'read');
 visit.restore({read:true});tick();assert.equal(city.pin,null);assert.equal(city.footpath,null);
 city.pin=rows().find(q=>q.secondKey==='recall');tick();assert.equal(city.pin.secondKey,'recall');
 visit.restore({read:true,requested:true});tick();assert.equal(city.pin,null);
 for(const pin of [{x,z,label:'Independent stop'},{x,z,label,custom:true}]){
  city.pin=pin;city.footpath=[2];tick();assert.equal(city.pin,pin);assert.deepEqual(city.footpath,[2])
 }
});

test('Changing a choice, walking away or accepting the contract cannot retain a stale pin',()=>{
 const {visit,tick,rows,city,g}=mount({phase:'exchange',read:true,foot:SITE.contact});
 city.pin=rows().find(q=>q.secondKey==='hearing');assert.ok(city.pin);tick();assert.equal(city.pin,null);
 visit.restore({outcome:'staff',after:10});g.player.pos.set(SITE.contact[0],0,SITE.contact[1]);tick();
 city.pin=rows()[0];city.footpath=[1];assert.ok(visit.review.target().use());
 assert.equal(city.pin,null);assert.equal(city.footpath,null);assert.equal(rows()[0].secondKey,'annex')
})
test('Resistance stop beside the optional lead describes the existing order and retires when complete',()=>{
 const {city,g}=mount();
 const find=()=>destinations(g,false).find(q=>q.kind==='Resistance');
 city.jobs={target:()=>({x:1,z:2,label:'Relay'})};
 assert.equal(find().status,'Roll call');assert.match(find().summary,/Homecoming/);
 city.jobs.target=()=>null;city.home={target:()=>({x:3,z:4,label:'Nanuli'})};
 assert.equal(find().status,'Homecoming');assert.equal(find().label,'Nanuli');
 g.replayId='stairs';assert.equal(find(),undefined);g.replayId=null;city.home.target=()=>null;assert.equal(find(),undefined)
})

test('Existing commitments explain a missing E prompt without hiding the planned stop',()=>{
 const {city,rows,tick,messages}=mount();
 city.activities={summary:()=>({step:1})};tick();
 assert.match(rows()[0].summary,/return it/);assert.ok(!locked(rows()[0]));
 city.activities=null;city.prisons={active:true};tick();assert.match(rows()[0].summary,/operation/);
 city.prisons.active=false;city.extraction={active:true};tick();assert.match(rows()[0].summary,/passenger/);
 assert.deepEqual(messages,[]);city.extraction.active=false;assert.match(rows()[0].summary,/with E/)
})
