import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {installDeadLetter} from '../src/city/dead-letter.js';
import {ledger} from '../src/city/progression.js';

function fixture({witness=false,full=false}={}){
 const bus=new Bus(),inputs={},shown=[];
 const slip=new Vector3(),door=new Vector3(0,0,122);
 const player={alive:true,pos:slip.clone(),grounded:true,mode:'walk',addInteractable(a){inputs[a.id]=a}};
 let count=0;
 const city={progression:ledger(),resistance:{canSupply:()=>!full,supply(id){assert.equal(id,'rustaveli');count++}},
  occupation:{witnessTheft(pos){assert.equal(pos,player.pos);this.wanted=witness;return witness}},
  chapters:{},life:{},extraction:{},activities:{},pin:{deadLetter:true}};
 const g={player,city,mission:{id:'stairs'},story:{roaming:true},world:{uptown:{survey:true}},bus,
  ai:{alert:'calm'},ui:{toast(){},subtitle(){}}};
 const job=installDeadLetter(g,()=>({slip,door,show:s=>shown.push(s)}));
 job.restore();bus.emit('reset');
 return {g,city,job,bus,inputs,shown,count:()=>count}
}

test('Quiet knock gives tools only once and leaves an unrelated pin alone',()=>{
 const {job,inputs,count,city,shown}=fixture();
 assert.equal(job.locations.length,1);inputs.slip.onUse();
 assert.equal(city.pin,null);assert.ok(job.target().label.includes('95'));
 job.update(23);const s=job.snapshot();job.restore(s);
 assert.equal(job.snapshot().left,72);
 city.pin={shop:true};
 inputs.door.onUse();inputs.door.onUse();job.restore(s);
 assert.equal(city.pin.shop,true);
 assert.equal(job.phase,'saved');assert.equal(shown.at(-1),'saved');
 assert.equal(city.progression.xp,205);assert.equal(count(),1);assert.equal(job.locations.length,0)
});
test('Witnessed theft advances search only once and blocks a hot knock',()=>{
 const {job,inputs,count,city,bus}=fixture({witness:true});
 inputs.slip.onUse();bus.emit('ai:sighting',{});job.update(3);
 assert.equal(job.snapshot().left,57);assert.equal(inputs.door.enabled(),false);
 inputs.door.onUse();assert.equal(job.active,true);
 city.occupation.wanted=false;inputs.door.onUse();
 assert.equal(city.progression.xp,105);assert.equal(count(),0)
});
test('Late exposure seals the workshop and ends travel lock without credit, even through Compact',()=>{
 const {job,inputs,city,bus}=fixture();inputs.slip.onUse();job.update(65);
 bus.emit('ai:sighting',{});inputs.door.onUse();assert.equal(job.phase,'late');
 assert.equal(job.active,false);assert.equal(city.progression.xp,0);
 const compact=installDeadLetter({world:{}});compact.restore(job.snapshot());
 job.restore(compact.snapshot());assert.equal(inputs.slip.enabled(),false)
});
test('Other commitments suppress the offer; full tool stores pay cash',()=>{
 const {job,city,inputs,count}=fixture({full:true});
 for(const conflict of [{prisons:{active:true}},{extraction:{active:true}},{chapters:{running:true}},
    {activities:{summary:()=>({id:'ice'})}},{smuggling:{phase:'loaded'}},{fatherRide:{active:true}}]){
  const prev={...city};Object.assign(city,conflict);
  assert.equal(inputs.slip.enabled(),false);inputs.slip.onUse();assert.equal(job.active,false);
  for(const key in conflict)city[key]=prev[key]
 }
 const before=city.progression.cash;inputs.slip.onUse();inputs.door.onUse();
 assert.equal(city.progression.cash-before,45);assert.equal(count(),0)
});

test('Nino keeps a set of picks for Tako only when her tools made it out unseen',()=>{
 for(const witness of [false,true]){
  const {job,city,inputs}=fixture({witness,full:true});
  assert.equal(job.picks,false);
  inputs.slip.onUse();city.occupation.wanted=false;inputs.door.onUse();
  assert.equal(job.picks,!witness);
  job.restore(job.snapshot());assert.equal(job.picks,!witness)
 }
});
test('reading the order through binoculars respects depth and smoke, with no advance sighting',()=>{
 const {job,city,inputs}=fixture();
 const eye=new Vector3(0,1.32,20),dir=new Vector3(0,0,-1);
 city.occupation.taggedWatch=()=>null;
 assert.equal(job.scan(eye,dir,15),null);
 assert.equal(job.scan(eye,new Vector3(1,0,0),50),null);
 city.steam={blocks:()=>true};
 assert.equal(job.scan(eye,dir,50),null);city.steam=null;
 assert.match(job.scan(eye,dir,50).label,/95 s/);
 city.occupation.taggedWatch=()=>'watch';
 assert.match(job.scan(eye,dir,50).label,/Tagged/);
 assert.equal(job.phase,'open');inputs.slip.onUse();
 assert.equal(job.scan(eye,dir,50),null)
});
