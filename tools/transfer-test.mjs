import test from 'node:test';
import assert from 'node:assert/strict';
import {transferLayout} from '../src/city/transfer.js';
import {Vector3,Quaternion} from 'three';
import {restoreCars} from '../src/city/garage.js';

test('a layout change reparks northern cars without repairing, reviving or moving southern cars',()=>{
 const parked=[-259,10,-282];
 const before={checkpoint:{player:{},extra:{world:{vehicles:[
  {id:'liberty-saloon',health:45,at:parked,rot:[0,0,0,1]},
  {id:'taxi',health:0,at:[-266,10,-283],rot:[0,0,0,1]},
  {id:'baths-scout',health:300,at:[-100,22,-8],rot:[0,0,0,1]}
 ]}}},progression:{cash:77},life:{cameraOff:true,traffic:[{id:'apc',health:10,s:900}]}};
 const trip=transferLayout(before);
 const real=trip.checkpoint.extra.world.vehicles;
 assert.equal(trip.survey,true);assert.equal(real[1].repark,true);
 assert.deepEqual(real[2].at,[-100,22,-8]);
 const cars=real.map(({id})=>({id,body:{pos:new Vector3(-800,22,-585),q:new Quaternion(),q0:new Quaternion(),place(p){this.pos.copy(p)},axes(){}},view:{burn(){},sync(){}}}));
 restoreCars(cars,real);
 assert.equal(cars[0].health,45);assert.equal(cars[1].wreck,true);
 assert.equal(cars[0].body.pos.x,-800);
 real[0].health=30;
 const back=transferLayout(JSON.parse(JSON.stringify(trip)));
 assert.equal(back.survey,false);assert.equal(back.progression.cash,77);
 const car=back.checkpoint.extra.world.vehicles[0];
 assert.deepEqual(car.at,parked);assert.equal(car.health,30);
 assert.equal(back.life.traffic[0].health,10);assert.equal(back.life.traffic[0].s,900);
 assert.throws(()=>transferLayout({...back,activities:{active:'timed'}}))
});
