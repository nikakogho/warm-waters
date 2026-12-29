import {thinkCombat} from '../src/ai/combat.js';
import {Motor} from '../src/player/motor.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3 as V} from 'three';
import {Bus} from '../src/core/bus.js';
import {createBallistics} from '../src/weapons/ballistics.js';
import {drumRange,installFuelDrums} from '../src/city/fuel-drums.js';

function fixture(clear=true){
 const bus=new Bus(),blasts=[],damage=[],debug={ownBlast:false};
 const player={pos:new V(14,0,-12),eye:()=>player.pos.clone().setY(1.63),damage:n=>damage.push(n)};
 const fort={id:'depot',at:(x,z)=>new V(x,0,z)};
 const g={scene:new Scene(),story:{roaming:true},mission:{id:'stairs'},city:{},player,bus,camera:{position:player.eye()},
  world:{uptown:{survey:true,forts:[fort]},markers:{explosives:[]}},
  physics:{shot:()=>null,raycast:()=>null,lineOfSight:()=>clear},
  ai:{debug,raycast:()=>null,explosion:()=>blasts.push(debug.ownBlast)}};
 const fx=new Proxy({},{get:()=>()=>{}});
 const ball=createBallistics(g,{M:{}},fx);g.weapons={ball,fx};
 const drums=g.city.fuelDrums=installFuelDrums(g,()=>()=>{});
 drums.restore();bus.emit('reset');bus.emit('reset');assert.equal(g.world.markers.explosives.length,2);
 const pos=new V(14,.92,12),dir=new V(0,0,-1);
 const tick=seconds=>{for(let i=0;i<Math.round(seconds*60);i++)drums.update(1/60)};
 return {g,drums,ball,blasts,damage,pos,dir,tick}
}
test('Tight drum collision covers the cap and rejects grazing rays or a nearer wall',()=>{
 const base=new V(),down=new V(0,-1,0);
 assert.equal(drumRange(base,new V(0,3,0),down,10),1.9);
 assert.equal(drumRange(base,new V(.401,3,0),down,10),Infinity);
 assert.equal(drumRange(base,new V(0,3,0),down,1.89),Infinity);
 const {g,drums,pos,dir}=fixture();
 assert.equal(drums.scan(pos,dir,7),null);
 assert.match(drums.scan(pos,dir,20).label,/Delayed/);
 g.city.steam={blocks:()=>true};
 assert.equal(drums.scan(pos,dir,20),null)
});
test('Incoming fire stops at the first drum. Two blasts retain enemy credit through reload',()=>{
 const {g,drums,ball,pos,dir,damage,blasts,tick}=fixture();
 assert.equal(ball.enemyFire(pos,dir),false);
 assert.deepEqual(damage,[]);
 tick(.8);assert.equal(blasts.length,0);
 const mid=drums.snapshot();
 assert.equal(mid.length,1);assert.equal(mid[0].by,'enemy');
 ball.enemyFire(pos,dir);assert.deepEqual(drums.snapshot(),mid);
 drums.restore(mid);tick(1);
 assert.deepEqual(blasts,[true]);
 assert.equal(g.ai.debug.ownBlast,false);
 const next=drums.snapshot();assert.equal(next.length,2);
 drums.restore(next);tick(1);
 assert.deepEqual(blasts,[true,true]);assert.equal(ball.gone.size,2);
 drums.restore(drums.snapshot());tick(3);assert.equal(blasts.length,2);
 assert.equal(ball.barrel(pos,dir,60),null);
 assert.equal(ball.enemyFire(pos,dir),true);assert.equal(damage.length,1)
});
test('A wall blocks the chain and a player in front of a drum takes the round',()=>{
 const {g,drums,ball,pos,dir,blasts,tick}=fixture(false);
 g.player.pos.z=6;assert.equal(ball.enemyFire(pos,dir),true);
 assert.deepEqual(drums.snapshot(),[]);
 ball.barrel(pos,dir,20).x.arm('player');tick(4);
 assert.deepEqual(blasts,[false]);assert.equal(ball.gone.size,1)
});
test('Old layouts keep the spent ledger. Other chapters cannot set it off',()=>{
 const {g,drums,ball,pos,dir,tick}=fixture();
 g.mission.id='baths';assert.equal(drums.hit(pos,dir,20),null);
 assert.equal(ball.barrel(pos,dir,20),null);
 g.mission.id='stairs';ball.barrel(pos,dir,20).x.arm('player');tick(3);
 const legacy=installFuelDrums({world:{}});legacy.restore(drums.snapshot());
 drums.restore(legacy.snapshot());assert.equal(ball.gone.size,2);
 drums.restore();assert.equal(ball.gone.size,0)
});

test('On foot a drum has a solid side and lid until it blows',()=>{
 const {g,drums}=fixture();
 g.physics.bvh={shapecast:()=>false,raycastFirst:()=>null};
 const m=new Motor(g.physics),side=new V(14.3,0,2.35),lid=new V(14,1.1,2.35);
 assert.equal(m.fits(side,1.75),false);
 const pushed=side.clone();
 m.resolve(pushed,1.75,false);
 assert.ok(pushed.x>=14.7199);
 assert.equal(m.support(lid,.28,.1).surface,'metal');
 g.story.roaming=false;
 assert.equal(m.fits(side,1.75),true);
 g.story.roaming=true;
 drums.restore([{id:'drum-depot-1'}]);
 assert.equal(m.fits(side,1.75),true);
 assert.equal(m.support(lid,.28,.1).hit,false);
 assert.equal(m.fits(new V(10,0,.5),1.75),false);
});

test('A pinned guard cannot run from the fuse until released and able to see the fire',()=>{
 const {g,drums,ball,pos,dir,tick}=fixture();
 const e={type:'rifleman',role:'hold',phase:'duck',duckUntil:2,token:1,burst:2,
  pos:new V(14,0,5),eye:new V(14,1.6,5),goal:new V(),mem:{pos:new V(14,0,-12)}};
 const A={ctx:g,t:1,squad:{t:0},los:()=>true,paths:{snap:v=>v.clone(),request:()=>{}}};
 ball.enemyFire(pos,dir);
 tick(.15);assert.equal(drums.dangerAt(e.pos),null);
 tick(.2);assert.ok(drums.dangerAt(e.pos));
 thinkCombat(A,e,.05);assert.equal(e.phase,'duck');
 A.t=2.1;
 const hidden={...e,phase:'',role:'guard',pt2:1};
 thinkCombat({...A,los:()=>false},hidden,.05);
 assert.equal(hidden.role,'guard');
 thinkCombat(A,e,.05);
 assert.equal(e.role,'retreat');assert.equal(e.canShoot,false);assert.equal(e.token,0);
 assert.ok(e.goal.z>8);assert.equal(e.waiting,true);
 tick(3);assert.equal(drums.dangerAt(e.pos),null)
});
