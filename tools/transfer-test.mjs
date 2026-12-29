import test from 'node:test';
import assert from 'node:assert/strict';
import {transferLayout} from '../src/city/transfer.js';
import {Vector3,Quaternion} from 'three';
import {restoreCars} from '../src/city/garage.js';

test('a layout change reparks northern cars without repairing, reviving or moving southern cars',()=>{
 const parked=[-259,10,-282];
 const before={checkpoint:{player:{},extra:{world:{vehicles:[
  {id:'liberty-saloon',health:45,tyres:[0,1,1,1],motor:{engine:.4,spare:0},glass:[1,0,0,0],at:parked,rot:[0,0,0,1]},
  {id:'taxi',health:0,at:[-266,10,-283],rot:[0,0,0,1]},
  {id:'baths-scout',health:300,at:[-100,22,-8],rot:[0,0,0,1]}
 ]}}},progression:{cash:77},life:{cameraOff:true,traffic:[{id:'apc',health:10,s:900}]}};
 const trip=transferLayout(before);
 const real=trip.checkpoint.extra.world.vehicles;
 assert.equal(trip.survey,true);assert.equal(real[1].repark,true);assert.deepEqual(real[0].tyres,[0,1,1,1]);
 assert.equal(real[0].motor.engine,.4);assert.deepEqual(real[0].glass,[1,0,0,0]);
 assert.deepEqual(real[2].at,[-100,22,-8]);
 const cars=real.map(({id})=>({id,body:{pos:new Vector3(-800,22,-585),q:new Quaternion(),q0:new Quaternion(),place(p){this.pos.copy(p)},axes(){}},view:{burn(){},sync(){}}}));
 restoreCars(cars,real);
 assert.equal(cars[0].health,45);assert.equal(cars[1].wreck,true);
 assert.equal(cars[0].body.pos.x,-800);
 real[0].health=30;
 const back=transferLayout(JSON.parse(JSON.stringify(trip)));
 restoreCars(cars,back.checkpoint.extra.world.vehicles);assert.deepEqual(cars[0].body.pos.toArray(),parked);
 assert.equal(back.survey,false);assert.equal(back.progression.cash,77);
 const car=back.checkpoint.extra.world.vehicles[0];
 assert.deepEqual(car.at,parked);assert.equal(car.health,30);
 assert.equal(back.life.traffic[0].health,10);assert.equal(back.life.traffic[0].s,900);
 assert.throws(()=>transferLayout({...back,activities:{active:'timed'}}))
});

test('layout transfer disbands the live load once without refunding landed troops or casualties',()=>{
 const make=health=>({checkpoint:{player:{},extra:{world:{vehicles:[]}}},
  posts:{stock:6,men:{'post-camera':{hp:0},'post-camera-foot':{hp:72}}},
  life:{traffic:[{id:'boulevard-truck',health}],transport:{manifest:[{id:'post-camera',type:'rifleman'}]}}});
 const next=transferLayout(make(220));
 assert.equal(next.posts.stock,7);assert.equal(next.life.transport,undefined);
 const back=transferLayout(next);
 assert.equal(back.posts.stock,7);assert.equal(back.life.transport,undefined);
 assert.equal(transferLayout(make(0)).posts.stock,6);
 const full=make(220);full.posts.stock=8;
 assert.equal(transferLayout(full).posts.stock,8)
});

test('a captured military slot stays absent while its parked vehicle is archived by layout',()=>{
 const hijack={survey:true,cars:[{id:'seized-boulevard-truck',health:162,at:[-1045,5,-1732]}]};
 const before={survey:true,hijack,checkpoint:{player:{},extra:{world:{vehicles:[]}}},
  life:{traffic:[{id:'boulevard-truck',captured:true,health:162,fire:0,s:1979,crew:{driver:0,second:0}}]}};
 const compact=transferLayout(before);
 assert.ok(compact.life.traffic[0].captured);assert.equal(compact.hijack,undefined);
 assert.equal(compact.life.traffic[0].s,undefined);
 const back=transferLayout(JSON.parse(JSON.stringify(compact)));
 assert.deepEqual(back.hijack,hijack);assert.deepEqual(back.life.traffic[0],before.life.traffic[0])
});
test('layout change returns a surviving attached investigator once, never casualties or released soldiers',()=>{
 for(const [driver,hp,released,captured,expected] of [[2,1,false,false,[2,1]],[0,2,false,false,[2,0]],
  [2,0,false,false,[2,0]],[0,2,true,false,[0,0]],[0,2,false,true,[0,0]]]){
  const crew={driver,second:0,wait:0,away:{hp,released,blocker:'east-transport'}};
  const before={checkpoint:{player:{},extra:{world:{vehicles:[]}}},
   life:{traffic:[{id:'boulevard-truck',health:162,captured,crew}]}};
  const trip=transferLayout(before);
  for(const {life} of [trip,transferLayout(trip)]){
   const c=life.traffic[0].crew;
   assert.equal(c.away,undefined);assert.deepEqual([c.driver,c.second],expected)
  }
  assert.equal(crew.away.hp,hp)
 }
});

test('both surrendered crew remain archived across layouts without creating a spare seat',()=>{
 const crew={driver:0,second:0,wait:0,
  prisoner:{pos:[200,16,-270],health:43,yaw:2,yielded:true,tied:true,asked:true},
  away:{pos:[198,16,-272],hp:1,health:20,yaw:0,released:true,blocker:'east-transport',
   custody:{yielded:true,tied:true,asked:false}}};
 const life={traffic:[{id:'boulevard-truck',captured:true,health:160,crew}]};
 const trip=transferLayout({survey:true,checkpoint:{player:{},extra:{world:{vehicles:[]}}},life});
 assert.deepEqual(trip.life.traffic[0].crew,crew);
 const back=transferLayout(structuredClone(trip));
 assert.deepEqual(back.life.traffic[0].crew,crew);
 assert.equal(back.life.traffic[0].captured,true)
});

test('A Vera heavy in transit refunds one reinforcement, keeping the tank and locker across a transfer',()=>{
 const before={survey:true,checkpoint:{player:{},extra:{world:{vehicles:[]}}},
  posts:{stock:4},forts:{barracks:{armorCodes:true,guards:Array.from({length:8},()=>({hp:0}))}},
  tank:{disabled:true},fighters:{health:42},
  life:{traffic:[{id:'boulevard-truck',health:100}],
   transport:{manifest:[{id:'fort-barracks-6',type:'heavy'}]}}};
 const after=transferLayout(transferLayout(before));
 assert.equal(after.posts.stock,5);assert.deepEqual(after.tank,before.tank);
 assert.deepEqual(after.fighters,before.fighters);assert.equal(after.forts.barracks.armorCodes,true)
});
