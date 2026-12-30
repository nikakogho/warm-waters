import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3,Group} from 'three';
import {installLife} from '../src/city/life.js';
import {Bus} from '../src/core/bus.js';
function game(){
 const pos=new Vector3(-320,0,-380),bus=new Bus(),vehicles={cars:[],raycast:()=>null};
 const g={scene:new Scene(),bus,state:'playing',vehicles,world:{uptown:{},groundAt:()=>0},actors:{spawn:()=>({root:new Group(),setMove(){}})},
  player:{pos,mode:'walk',eye:()=>pos.clone().setY(1.6)},physics:{lineOfSight:()=>true},weapons:{fx:{},enemyFire(){}}};
 const life=installLife(g),[apc,truck]=life.traffic;
 const events=[];
 bus.on('city:crewDown',e=>events.push(e.role));
 function shoot(a,from,to,weapon='carbine'){
  a.mesh.updateWorldMatrix(true,true);
  const pos=a.mesh.localToWorld(new Vector3(...from)),dir=a.mesh.localToWorld(new Vector3(...to)).sub(pos).normalize();
  bus.emit('shot',{by:'player',weapon,dir,pos});
  const h=vehicles.raycast(pos,dir,8);
  assert.ok(h);
  bus.emit('impact',h)
 }
 const side=(s=1)=>shoot(truck,[s*3,2.386,1.58],[s*.51,2.386,1.58]);
 const advance=n=>{for(let i=0;i<n*30;i++)life.update(1/30)};
 return {life,apc,truck,events,shoot,bus,advance,side}
}
test('nearest truck crew member takes a side hit, safe stop then saved takeover',()=>{
 const {life,truck,events,side,advance}=game();
 side();assert.ok(truck.driverOut);assert.deepEqual(events,['driver']);
 assert.equal(truck.health,truck.max);
 advance(2);assert.equal(truck.speed,0);
 const next=game();next.life.restore(life.snapshot());
 assert.ok(next.truck.driverOut);next.advance(3);assert.ok(next.truck.driverOut);
 next.advance(2);assert.ok(next.truck.speed>0&&!next.truck.driverOut);
 assert.deepEqual(next.truck.crew.snapshot(),{driver:2,second:0,wait:0})
});
test('driver and co-driver lost, vehicle no longer moves or takes new orders',()=>{
 const {truck,life,advance,events,side}=game();
 side(-1);side(1);advance(10);
 assert.deepEqual(events,['co-driver','driver']);assert.ok(truck.crew.empty);
 assert.equal(truck.speed,0);
 const parked=truck.s;advance(4);assert.equal(truck.s,parked);
 assert.equal(life.transport.dispatch({x:-308,z:-407},[{id:'post-parliament',type:'rifleman'}]),false)
});
test('armour blocks low impacts, APC optic stops on a direct gunner hit',()=>{
 const {apc,events,shoot}=game();
 shoot(apc,[3,1.4,-.3],[0,1.4,-.3]);
 assert.ok(apc.health<apc.max);assert.deepEqual(events,[]);
 shoot(apc,[3,2.912,-.35],[0,2.912,-.35]);
 assert.deepEqual(events,['gunner']);assert.ok(apc.gunnerOut&&!apc.driverOut)
});
test('an exposed carrier driver can be replaced only by the remaining gunner',()=>{
 const {apc,events,shoot,advance}=game();
 shoot(apc,[.65,2.17,6],[.65,2.17,1.12]);
 assert.deepEqual(events,['driver']);assert.ok(apc.gunnerOut&&apc.driverOut);
 const eye=new Vector3();
 assert.equal(apc.crew.cabEye(0,eye),false);
 advance(7);assert.ok(apc.gunnerOut&&!apc.driverOut);
 assert.equal(apc.crew.cabEye(1,eye),false);
 assert.ok(apc.crew.cabEye(0,eye));
 assert.ok(eye.y>apc.mesh.position.y+1)
});
test('wreck casualties are emitted once and legacy saves restore living crews',()=>{
 const {truck,life,bus,events}=game();
 for(let i=0;i<2;i++)bus.emit('explosion',{by:'player',radius:6,pos:truck.mesh.position.clone()});
 assert.deepEqual(events,['driver','co-driver']);assert.ok(truck.crew.empty);
 life.restore(life.snapshot());assert.ok(truck.crew.empty);
 life.restore({distance:72});assert.deepEqual(truck.crew.snapshot(),{driver:2,second:2,wait:0})
});
