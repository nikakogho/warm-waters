import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {boards} from '../src/city/activity-data.js';
import {installActivities} from '../src/city/activities.js';

function fixture(){
 const actions=new Map(),awards=[],messages=[],listeners=new Map(),seen=[];
 const p={pos:new T.Vector3(),eye(){return this.pos.clone().setY(1.6)},addInteractable(q){actions.set(q.id,q);return ()=>actions.delete(q.id)},
  makeNoise(...args){messages.push(args)},grounded:true,mode:'walk'};
 const g={state:'playing',scene:new T.Scene(),world:{groundAt:()=>0},nav:{nearest:()=>null},player:p,
  physics:{lineOfSight:()=>true},camera:new T.PerspectiveCamera(),vehicles:{mine:null},
  ui:{toast(){},subtitle(){}},city:{save:()=>true,progression:{award(...args){awards.push(args)}}},
  bus:{on(k,f){listeners.set(k,f)},emit(k,data){seen.push([k,data]);listeners.get(k)?.(data)}}};
 const A=installActivities(g);g.bus.emit('reset');
 const run=j=>{
  for(const [index,t] of j.stages.entries()){
   assert.equal(A.target().x,t.x);
   if(t.kind==='watch'){
    p.pos.set(t.x,0,t.z+10);g.camera.position.copy(p.eye());g.camera.lookAt(t.x,2.45,t.z);
    p.binoculars=true;A.update(1.26);p.binoculars=false
   }else if(t.kind==='gate'){
    p.pos.set(t.x,0,t.z);g.vehicles.mine=true;A.update(.1);g.vehicles.mine=null
   }else actions.get(j.id+index).onUse()
  }
 };
 return {g,p,actions,A,awards,run,messages,seen}
}
test('all 20 authored requests complete exactly once across full restores',()=>{
 const {g,A,actions,run,awards,messages,seen}=fixture();
 for(const b of boards){
  for(const j of b.jobs){
   actions.get(b.district).onUse();
   assert.equal(A.snapshot().active,j.id);
   A.restore(JSON.parse(JSON.stringify(A.snapshot())));
   g.bus.emit('reset');
   run(j);assert.equal(A.target(),null);
   assert.equal(awards.at(-1)[0],'side.'+j.id);
   assert.equal(awards.at(-1)[1].district,b.district)
  }
  assert.equal(actions.has(b.district),false)
 }
 assert.equal(awards.length,20);assert.equal(new Set(awards.map(q=>q[0])).size,20);
 assert.equal(messages.length,9);assert.equal(seen.filter(([name])=>name==='city:transmission').length,9);
 assert.equal(actions.size,0);
 A.restore({...A.snapshot(),active:'laundry'});assert.equal(A.target(),null)
});
test('timed runs expire and cannot be cleared on foot, shots fail only quiet requests',()=>{
 const {A,p,g,actions,awards}=fixture();
 A.restore({active:'school',remaining:3});const t=A.target();
 p.pos.set(t.x,0,t.z);A.update(1);
 assert.equal(A.snapshot().index,0);
 A.update(2);assert.equal(A.target(),null);
 A.restore({active:'bell'});g.bus.emit('shot',{by:'enemy'});assert.ok(A.target());
 g.bus.emit('shot',{by:'player'});assert.equal(A.target(),null);
 actions.get('stairs').onUse();actions.get('mast').onUse();
 assert.equal(A.target(),null);assert.equal(awards.length,0)
});
test('binoculars require uninterrupted focus, range and line of sight',()=>{
 const {A,p,g}=fixture();
 A.restore({active:'lists'});
 const {x,z}=A.target();
 p.pos.set(x,0,z+12);g.camera.position.copy(p.eye());g.camera.lookAt(x,2.45,z);
 A.update(2);
 p.binoculars=true;A.update(.8);
 g.physics.lineOfSight=()=>false;A.update(2);
 g.physics.lineOfSight=()=>true;A.update(.8);
 assert.equal(A.snapshot().index,0);A.update(.5);
 assert.equal(A.snapshot().index,1)
});

test('a paused return cancels only the matching request, persists and allows one later payment',()=>{
 const {g,A,actions,awards,run}=fixture();
 const [job]=boards[0].jobs;
 assert.equal(A.summary(),null);
 assert.match(A.locations[0].label,/Optional.*Clean sheets/);
 actions.get('baths').onUse();
 assert.deepEqual(A.summary(),{id:'laundry',title:job.title,step:1,total:2,cash:34,xp:100});
 assert.ok(A.locations.every(b=>b.label.endsWith('Cancel Clean sheets')));
 assert.equal(A.target().request,'laundry');
 const save=[];
 g.state='paused';g.city.save=()=>{save.push(A.snapshot());return true};
 g.city.pin=A.target();g.city.footpath=[{}];
 assert.equal(A.returnJob('lists'),false);
 assert.equal(save.length,0);assert.equal(A.target().request,'laundry');
 assert.equal(A.returnJob('laundry'),true);
 assert.equal(A.returnJob('laundry'),false);
 assert.equal(save.length,1);assert.equal(save[0].active,undefined);
 assert.equal(g.city.pin,null);assert.equal(g.city.footpath,null);
 assert.equal(awards.length,0);assert.equal(A.lead(),null);
 g.state='playing';A.restore(save[0]);assert.equal(A.summary(),null);
 actions.get('baths').onUse();run(job);
 assert.equal(A.summary(),null);assert.equal(awards.length,1);
 assert.match(A.locations[0].label,/Guest register/)
});
test('returning during a pursuit retries the save and leaves unrelated routes untouched',()=>{
 const {g,A,actions}=fixture();
 const path=[{}],pin={label:'Betlemi'};
 let saves=0;
 g.city.pin=pin;g.city.footpath=path;
 g.city.save=()=>++saves===2;
 actions.get('baths').onUse();
 g.state='paused';assert.ok(A.returnJob('laundry'));A.update(1);
 assert.equal(saves,1);
 g.state='playing';A.update(.5);A.update(5);
 assert.equal(saves,2);assert.equal(g.city.pin,pin);assert.equal(g.city.footpath,path)
});
test('stage changes release only their own pin, including completion and expiry',()=>{
 const {g,A,actions}=fixture();
 actions.get('baths').onUse();
 for(const step of [1,2]){
  assert.equal(A.summary().step,step);
  g.city.pin=A.target();g.city.footpath=[{}];
  actions.get('laundry'+(step-1)).onUse();
  assert.equal(g.city.pin,null);assert.equal(g.city.footpath,null)
 }
 A.restore({active:'school',remaining:1});
 const pin={request:'other'},path=[{}];
 g.city.pin=pin;g.city.footpath=path;A.update(2);
 assert.equal(A.summary(),null);assert.equal(g.city.pin,pin);assert.equal(g.city.footpath,path);
 A.restore({active:'school',remaining:1});
 g.city.pin=A.target();A.update(2);
 assert.equal(g.city.pin,null);assert.equal(g.city.footpath,null)
});
test('the porter offers a cable landmark until Zaira is free, with no automatic pin or alarm spoilers',()=>{
 for(const cut of [false,true]){
  const {g,A,actions,run}=fixture(),lines=[];
  g.mission={id:'baths'};g.story={rescued:['c1']};
  g.ai={alarmDisabled:id=>cut&&id==='alarmNorth'};
  g.ui.subtitle=(...q)=>lines.push(q);
  assert.equal(A.lead(),null);
  actions.get('baths').onUse();run(boards[0].jobs[0]);
  const clue=A.lead();
  assert.match(clue.label,/Zaira/);
  assert.ok(Math.hypot(clue.x+45.5,clue.z+29)>10);
  assert.equal(lines.at(-1)[0],'Night porter');
  assert.equal(lines.at(-1)[1].includes('alarm'),!cut);
  assert.equal(g.city.pin,undefined);
  A.restore(A.snapshot());assert.deepEqual(A.lead(),clue);
  assert.equal(clue.crewTip,'c2');
  const pin=cut?{label:'Betlemi'}:clue,path=[{}];
  g.city.pin=pin;g.city.footpath=path;
  g.bus.emit('captive:freed',{id:'c0'});
  assert.equal(g.city.pin,pin);
  g.story.rescued.push('c2');g.bus.emit('captive:freed',{id:'c2'});
  assert.equal(A.lead(),null);
  assert.equal(g.city.pin,cut?pin:null);assert.equal(g.city.footpath,cut?path:null);
  g.story.rescued=[];g.mission.id='stairs';assert.equal(A.lead(),null)
 }
});
