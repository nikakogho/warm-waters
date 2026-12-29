import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Bus} from '../src/core/bus.js';
import {hotelRecon} from '../src/city/recon.js';

test('the hotel approach needs a continuous unobstructed view and clears on hand-in',()=>{
 const eye=new Vector3(0,1.6,34),at=(x,z,y=0)=>new Vector3(x,y,z);
 let clear=true,saves=0;
 const g={world:{uptown:{hotel:{at,phone:at(9,7)}}},mission:{id:'stairs'},story:{roaming:true},
  city:{guestbook:{done:false},requestSave(){saves++}},bus:new Bus(),
  camera:{getWorldDirection:v=>v.set(0,0,-1)},player:{eye:()=>eye,binoculars:true},
  physics:{lineOfSight:()=>clear},ui:{toast(){},subtitle(){}}};
 const r=hotelRecon(g),aim=n=>{while(n--)r.update(.13)};
 aim(3);clear=false;aim(6);clear=true;aim(3);assert.equal(r.locations.length,0);
 g.bus.emit('state',{state:'paused'});aim(3);assert.equal(r.locations.length,0);
 aim(10);assert.equal(saves,1);assert.equal(r.locations[0].label,'Hotel lobby');
 const saved=r.snapshot();r.restore(0);assert.equal(r.locations.length,0);
 r.restore(saved);g.city.pin=r.locations[0];g.city.guestbook.done=true;g.bus.emit('city:guestbook',{});
 assert.equal(g.city.pin,null);assert.deepEqual(r.locations,[])
});
