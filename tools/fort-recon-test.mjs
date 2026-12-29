import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {hotelRecon} from '../src/city/recon.js';
import {transferLayout} from '../src/city/transfer.js';

function trial(ids=['prison']){
 const eye=new Vector3(-14,1.6,20),look=new Vector3();
 const forts=ids.map((id,i)=>{
  const at=(x,z,y=0)=>new Vector3(x+300*i,y,z);
  return {at,id,phone:at(-14,7.24,.87),alarm:at(-12,.77,1.25),console:at(11,-2.54,1)}
 });
 const at=(x,z,y=0)=>new Vector3(x-400,y,z);
 const sites=ids.map(id=>({id,label:id}));
 let clear=true,rays=0,saves=0;
 const g={world:{uptown:{forts,hotel:{at}}},mission:{id:'stairs'},story:{roaming:true},bus:new Bus(),
  city:{forts:{sites,codes:0},guestbook:{done:true},requestSave(){saves++}},
  camera:{getWorldDirection:v=>v.copy(look)},player:{eye:()=>eye,binoculars:true},
  physics:{lineOfSight(){rays++;return clear}},ui:{toast(){},subtitle(){}}};
 const r=hotelRecon(g);
 const aim=(point,n=6)=>{look.subVectors(point,eye).normalize();while(n--)r.update(.13)};
 return {g,r,eye,aim,forts,sites,setClear:b=>clear=b,rays:()=>rays,saves:()=>saves}
}

test('one shared LOS probe, sustained gaze and no reconnaissance through cover',()=>{
 const {g,r,eye,aim,forts:[f],rays,saves,setClear}=trial();
 eye.z=130;aim(f.phone);assert.equal(rays(),0);
 eye.z=20;g.player.binoculars=false;aim(f.phone);assert.equal(rays(),0);
 g.player.binoculars=true;aim(f.phone,3);setClear(false);aim(f.phone,1);setClear(true);aim(f.phone,3);
 assert.equal(rays(),7);assert.equal(saves(),0);
 aim(f.console,3);aim(f.phone,3);assert.equal(saves(),0);
 g.bus.emit('state');aim(f.phone,3);assert.equal(saves(),0);
 aim(f.phone,3);assert.equal(saves(),1);
 const after=rays();aim(f.phone);assert.equal(rays(),after);
 assert.equal(r.locations[0].id,'scout-prison-phone');assert.ok(r.locations[0].z>7.24);
 assert.match(r.locations[0].summary,/another yard/);
 g.city.forts.codes=1;assert.match(r.locations[0].summary,/spend a code/);
 assert.ok(r.locations[0].status)
});

test('the binocular phone hint tracks the worn coat and prioritises duty codes',()=>{
 const {g,r,aim,forts:[f]}=trial();
 g.city.guestbook.coat='worn';
 let line;
 g.ui.subtitle=(_,text)=>line=text;
 aim(f.phone);
 assert.match(line,/holstered.*2 s.*coat.*one rifleman.*12 s/);
 g.city.forts.codes=1;assert.match(r.locations[0].summary,/spend a code/);
 g.city.forts.codes=0;g.city.guestbook.coat='spent';
 assert.match(r.locations[0].summary,/another yard/)
});

test('repaired alarms reappear, used phones and objectives clear only their own pins',()=>{
 const {g,r,aim,forts:[f],sites:[s]}=trial();
 aim(f.phone);aim(f.alarm);aim(f.console);
 assert.equal(r.locations.length,3);
 s.remaining=0;assert.equal(r.locations.length,2);s.remaining=1;
 g.city.pin=r.locations[0];g.city.footpath=[1];g.player.binoculars=false;
 s.muted=true;r.update(.1);
 assert.equal(r.locations.length,2);assert.ok(g.city.pin);
 s.musterUsed=true;r.update(.1);
 assert.equal(g.city.pin,null);assert.equal(g.city.footpath,null);
 assert.equal(r.locations.length,1);s.muted=false;
 assert.equal(r.locations.length,2);
 s.sabotaged=true;assert.equal(r.locations[0].id,'scout-prison-alarm');
 g.city.pin={label:'Elsewhere'};s.captured=true;r.update(.1);
 assert.deepEqual(r.locations,[]);assert.equal(g.city.pin.label,'Elsewhere')
});

test('four hotel bits, all fifteen fort notes and an old compact save retain stable identities',()=>{
 const ids=['prison','fuel','depot','radio','barracks'];
 const {g,r,forts,eye,aim}=trial(ids);
 g.city.guestbook.done=false;r.restore(15);assert.equal(r.locations.length,4);
 for(const f of forts){
  eye.copy(f.at(-14,20,1.6));aim(f.phone);aim(f.alarm);aim(f.console)
 }
 assert.equal(r.locations.length,19);
 const state={survey:true,hotelRecon:r.snapshot(),checkpoint:{player:{},extra:{world:{}}}};
 const compact=transferLayout(state);
 const stub=hotelRecon({world:{},bus:new Bus(),city:{}});
 stub.restore(compact.hotelRecon);assert.deepEqual(stub.locations,[]);
 const back=transferLayout({...compact,hotelRecon:stub.snapshot()});
 const next=trial(['fuel']);next.r.restore(back.hotelRecon);
 assert.equal(next.r.locations.length,3);
 next.g.city.guestbook.done=false;assert.equal(next.r.locations.length,7);
 r.restore(15);r.restore(15|(1<<4));assert.equal(r.locations.at(-1).id,'scout-prison-phone');
 next.r.restore(r.snapshot());assert.equal(next.r.locations.length,4)
});
