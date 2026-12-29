import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {directory} from '../src/ui/directory.js';

function fixture(t){
 let handle,active=true,returned=0;
 function element(){return {style:{},append(){},insertBefore(){},querySelector:()=>({}),
  replaceChildren(){},classList:{contains:s=>s==='on',toggle(){},remove(){}},lastChild:{}}}
 globalThis.document={createElement:element};
 globalThis.addEventListener=(e,f)=>{if(e==='keydown')handle=f};
 t.after(()=>{delete globalThis.document;delete globalThis.addEventListener});
 const job={id:'laundry',title:'Clean sheets',step:1,total:2,cash:34,xp:100};
 const activities={
  lead:()=>({x:30,z:42,label:'Look west of the cable landing'}),
  summary:()=>active?job:null,
  target:()=>active?{request:job.id,x:-91,z:28,label:'Clean sheets'}:null,
  returnJob(id){
   assert.equal(id,job.id);
   if(g.city.pin?.request===id)g.city.pin=null;
   active=false;returned++
  }
 };
 const g={state:'playing',story:{roaming:true},mission:{id:'baths'},THREE:{Vector3},
  city:{activities,meetup:{x:-464,z:-131.5,label:'The Stairs'}},world:{groundAt:()=>0},
  bus:{on(){}},player:{pos:new Vector3()},ui:{toast(){}},nav:{path:(a,b)=>[a,b]}};
 const screen=directory(g,element());screen.draw();
 const key=(code,repeat=false)=>handle({code,repeat,preventDefault(){},stopImmediatePropagation(){}});
 return {g,screen,key,get returned(){return returned}}
}
test('Return requires explicit confirmation in the street index and closing the map cancels that intent',t=>{
 const f=fixture(t),{screen,key,g}=f;
 key('KeyR');assert.equal(screen.selected.request,'laundry');
 key('Enter');assert.equal(g.city.pin.request,'laundry');
 key('Delete');key('Enter',true);assert.equal(f.returned,0);
 key('Delete');key('Enter');assert.equal(f.returned,0);
 key('Delete');screen.reset();screen.draw();key('Enter');assert.equal(f.returned,0);
 key('Delete');key('Enter');assert.equal(f.returned,1);
 assert.equal(g.city.pin,null);assert.ok(!screen.points.some(p=>p.request))
});
test('Pinning story after liberation gives the meeting route, preserves an unfinished job and survives returning it',t=>{
 const f=fixture(t),{screen,key,g}=f;
 key('KeyR');key('Delete');key('KeyS');
 assert.deepEqual(g.city.pin,g.city.meetup);assert.equal(f.returned,0);
 assert.equal(g.city.footpath.at(-1).x,g.city.meetup.x);
 key('KeyR');key('Delete');key('Enter');
 assert.equal(f.returned,1);assert.deepEqual(g.city.pin,g.city.meetup);
 assert.ok(screen.points.some(p=>p.kind==='Neighbour tip'))
});

test('The nearest captive can be pinned without duplicating a pre-liberation tip',t=>{
 const {screen,key,g}=fixture(t);
 g.city.lastCall={locations:[{x:1,z:2,detained:'c2',label:'Free Zaira'},{x:3,z:4,detained:'c1',label:'Free Luka'}]};
 screen.draw();key('KeyC');
 assert.equal(g.city.pin.detained,'c2');
 assert.equal(g.city.footpath.at(-1).z,2);
 assert.ok(!screen.points.some(q=>q.kind==='Neighbour tip'));
 g.city.lastCall.locations.shift();
 screen.draw();key('KeyC');assert.equal(g.city.pin.detained,'c1');
 key('KeyS');assert.equal(g.city.pin.detained,undefined)
});
