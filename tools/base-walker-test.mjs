import assert from 'node:assert/strict';
import test from 'node:test';
import {EventEmitter} from 'node:events';
import {Scene,Vector3,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Motor} from '../src/player/motor.js';
import {baseYard} from '../src/city/base-yard.js';
import {installBaseWalker} from '../src/city/base-walker.js';

function rig(){
 const yaw=.73,c=Math.cos(yaw),s=Math.sin(yaw);
 const at=(x,z,h=0)=>new Vector3(456+x*c+z*s,88+h,-124-x*s+z*c);
 const local=(x,z)=>[(x-456)*c-(z+124)*s,(x-456)*s+(z+124)*c];
 const state={open:[],captured:false,taken:false};
 const site={id:'mast',x:456,y:88,z:-124,sign:-1,district:'mast',at,local,yaw,state};
 const b=new Batch(),C=new Colliders(),physics=new Physics();
 b.at(site.x,0,site.z,yaw,()=>baseYard(b,C,site));
 C.box('stone',456,87,-124,112,1,112,yaw);physics.build(C.build());
 const bus=new EventEmitter(),keys=new Set(),offers=new Map(),events=[],drum={pos:at(33,0),radius:.4,height:1};
 physics.walkCylinders=()=>[drum];
 let cash=240,clouds=0;
 const p={pos:at(6,-6),vel:new Vector3(),alive:true,grounded:true,mode:'walk',
  teleport(q){this.pos.copy(q);this.vel.set(0,0,0)},addInteractable(o){offers.set(o.id,o)}};
 const ui={toast(){},prompt(){}},enemies=[];
 const g={player:p,input:{down:k=>keys.has(k),pressed:k=>keys.has(k)},bus,ui,scene:new Scene(),
  mission:{id:'stairs'},story:{roaming:true},state:'playing',physics,
  weapons:{setHidden(on){this.hidden=on}},vehicles:{cars:[],raycast(){return null}},
  world:{uptown:{survey:true,bases:[site]},materials:{opaque:new MeshBasicMaterial()}},
  ai:{enemies,alert:'calm',damage(e,o){e.damage=(e.damage||0)+o.amount}},
  city:{occupation:{},chapters:{},bases:{breach(t,n){assert.equal(t,site);assert.equal(n,2);state.open[n]=true;physics.setPart('metal#door-base-gate-mast-2',false)}},
   progression:{spend(n){if(cash<n)return false;cash-=n;return true}},steam:{screen(){clouds++;return true}}}};
 p._={view:{apply(){}},hands:{root:{visible:true},reset(){g.weapons.setHidden(false)}},move:{motor:new Motor(physics)}};
 const w=installBaseWalker(g);
 for(const event of ['vehicle:enter','vehicle:leave'])bus.on(event,e=>events.push(event+'/'+e.id));
 const run=(n,...held)=>{keys.clear();for(const key of held)keys.add(key);for(let i=0;i<n;i++)w.update(1/30)};
 const stage=(x,z,a=0)=>{
  w.restore({pos:at(x,z).toArray(),yaw:yaw+a,hp:100,smokes:2});
  p.pos.copy(w.rear);run(1)
 };
 const board=()=>{state.taken=true;offers.get('walker').onUse();assert.ok(w.seated)};
 bus.emit('reset');run(1);
 return {w,p,g,offers,state,run,stage,board,events,enemies,at,local,get cash(){return cash},get clouds(){return clouds}}
}

test('cradle, ground, manual exit, save restore and chapter handoff leave a single parked walker',()=>{
 const {p,w,g,events,board,run,offers}=rig();
 assert.equal(g.physics.walkCylinders().length,4);
 offers.get('walker').onUse();assert.ok(!w.seated);
 board();assert.equal(p.tankSeat,true);assert.equal(p.mode,'drive');assert.equal(g.physics.walkCylinders().length,1);
 const old=p.pos.clone();run(45,'forward');assert.ok(p.pos.distanceTo(old)>4);assert.equal(p.pos.y,88);
 run(1,'interact','forward');assert.ok(w.seated);run(14,'jump');run(1,'interact');
 assert.ok(!w.seated&&!p.cam&&!g.weapons.hidden&&p.mode==='walk');
 assert.deepEqual(events,['vehicle:enter/walker','vehicle:leave/walker']);
 assert.equal(g.vehicles.cars.length,0);
 const save=w.snapshot();w.restore(JSON.parse(JSON.stringify(save)));
 assert.deepEqual(w.snapshot(),save);p.pos.copy(w.rear);run(1);board();
 g.city.chapters.running=true;run(1);assert.ok(!w.seated&&!w.root.visible&&!p.tankSeat)
});
test('stops at a solid inner gate until rammed, then stays inside even an open perimeter',()=>{
 const {p,w,g,run,stage,board,state,local}=rig();
 stage(0,21);board();run(90,'forward');
 assert.ok(Math.abs(local(p.pos.x,p.pos.z)[1]-25)<.3);
 run(1,'fire');assert.equal(state.open[2],true);
 g.physics.setPart('metal#door-base-gate-mast-0',false);
 run(250,'forward');
 const z=local(p.pos.x,p.pos.z)[1];
 assert.ok(z>50&&z<52);assert.equal(w.hp,100);
 w.restore({pos:[0,0,0],yaw:0,hp:1000,smokes:12});assert.equal(w.hp,100);assert.equal(w.smokes,2);
 assert.ok(w.root.position.distanceTo(g.world.uptown.bases[0].at(8,-6))<.001)
});
test('short ram arc respects terrain, surrendered soldiers and cooldown. Empty smoke and unpaid wreck stay spent',()=>{
 const f=rig(),{g,run,board,w,p,enemies,state,offers,at}=f;
 board();enemies.push({pos:at(10.5,-6),alive:true},{pos:at(10.5,-6),alive:true,yielded:true},{pos:at(5,-6),alive:true});
 run(2,'fire');assert.deepEqual(enemies.map(e=>e.damage),[70,undefined,undefined]);
 run(1,'grenade');run(160);run(1,'grenade');run(160);run(1,'grenade');
 assert.equal(f.clouds,2);assert.equal(w.smokes,0);
 g.bus.emit('explosion',{pos:at(8,-5,1),radius:4});
 assert.equal(w.hp,45);
 for(let i=0;i<8;i++)g.bus.emit('player:damaged',{enemy:enemies[0]});
 assert.ok(!w.seated&&w.hp===0&&p.mode==='walk');
 const service=offers.get('walker-service');p.pos.copy(service.pos);
 service.onUse();assert.equal(f.cash,240);
 state.captured=true;g.ai.alert='combat';service.onUse();assert.equal(f.cash,240);
 g.ai.alert='calm';assert.ok(service.enabled());service.onUse();service.onUse();
 assert.equal(f.cash,120);assert.equal(w.smokes,2);assert.equal(w.hp,100)
});
test('metal cab blocks incoming fire above the legs, leaves closer cover intact, releases driver on reset',()=>{
 const {g,p,w,at,board}=rig(),dir=at(8,-6).sub(at(14,-6)).normalize();
 const fire=()=>g.vehicles.raycast(at(14,-6,1.3),dir,15);
 assert.equal(g.vehicles.raycast(at(14,-6,.35),dir,15),null);
 assert.equal(g.vehicles.raycast(at(14,-6,1.3),dir,3),null);
 const h=fire();assert.equal(h.surface,'metal');assert.ok(h.normal.dot(dir)<-.99);
 g.bus.emit('impact',h);assert.equal(w.hp,100);
 board();g.bus.emit('impact',fire());assert.equal(w.hp,94);
 const prior=p.pos.clone();g.bus.emit('reset');assert.ok(!w.seated&&!p.tankSeat&&!p.cam);assert.deepEqual(prior,p.pos)
});
