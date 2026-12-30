import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {HULL} from '../src/vehicles/tune.js';
import {mend} from '../src/vehicles/tyres.js';
import {createMarket} from '../src/city/shop-market.js';
import {locations,shopCounters} from '../src/city/shop-sites.js';

function fixture(forts){
 const events=[],opts={cash:125,level:1,bargain:false,has(k){return k==='bargain'&&this.bargain},
  spend(n){if(n>this.cash)return false;this.cash-=n;return true},credit(n){this.cash+=n;return true}};
 const clock={hour:23.5,advance(n){this.hour=(this.hour+n)%24}};
 const player={health:90,maxHealth:100,medkits:2,maxMedkits:4,heal(n){this.health=Math.min(this.maxHealth,this.health+n)}};
 const ak={id:'ak',reserve:90},mods=new Set(),guns=new Set(['ak']);
 const w={current:ak,slots:[ak],room:()=>210-ak.reserve,take(_,n){ak.reserve+=n;return n},
  owns:id=>guns.has(id),give:id=>guns.add(id),has:(id,m)=>mods.has(id+m),attach:(id,m)=>mods.add(id+m)};
 const car={id:'truck',body:{wake(){},wheels:Array.from({length:4},()=>({air:1,leak:0})),pos:{x:-232,z:-231},speed:0},view:{burn(){}},health:170};
 const fleet=[car],job={remaining:0};
 const m=createMarket({world:{groundAt:()=>10},city:{forts,progression:opts,weather:clock,activities:{snapshot:()=>job}},player,weapons:w,vehicles:{cars:fleet,overhaul(k){mend(k);k.engine=1;k.spare=1;k.view.windows?.mend()}},bus:{emit:(k,e)=>events.push(e)}});
 const trade=(id,key)=>m.trade(locations.find(l=>l.id===id),key);
 return {m,trade,opts,job,fleet,player,events,clock,car,ak,mods,guns}
}
test('temporary patrol vehicles occupy the garage bay but cannot be serviced or rebuilt',()=>{
 const {m,opts,trade,car,fleet}=fixture();opts.cash=2000;
 const k={id:'patrol-ride-apc',m:{taken:true,temporary:true},body:{pos:new Vector3(-241,10,-224),speed:0},health:70,mount:{belt:1}};
 fleet.push(k);car.wreck=true;
 const offers=()=>m.offers(locations.find(l=>l.id==='car'));
 assert.equal(offers().find(row=>row.key==='rebuild.truck').why,'Bay occupied');
 assert.ok(!trade('car',k.id)&&!trade('car','belt.'+k.id));
 k.wreck=true;assert.ok(!trade('car','rebuild.'+k.id));
 assert.equal(opts.cash,2000);assert.equal(k.mount.belt,1)
});
test('no bills for unavailable stock, over-capacity or exhausted wallet',()=>{
 const {trade,opts,player,events}=fixture();
 assert.ok(trade('bread','bread'));assert.equal(player.health,100);
 assert.equal(trade('bread','bread'),false);
 assert.ok(trade('med','kit'));assert.ok(trade('med','kit'));
 assert.equal(trade('med','kit'),false);assert.equal(player.medkits,4);
 assert.equal(trade('arms','suppressor'),false);
 assert.equal(opts.cash,50);assert.equal(events.length,3)
});
test('discount, sale and level gates preserve cash and fitted parts',()=>{
 const {trade,opts,mods,guns}=fixture();
 opts.bargain=true;opts.cash=2500;
 assert.ok(trade('med','kit'));assert.ok(trade('med','sell'));assert.equal(opts.cash,2482);
 assert.ok(trade('arms','suppressor'));assert.ok(mods.has('aksuppressor'));
 assert.equal(trade('arms','suppressor'),false);
 assert.equal(trade('arms','smg'),false);
 opts.level=3;assert.ok(trade('arms','smg'));assert.ok(guns.has('smg'));
 assert.equal(trade('arms','smg'),false);assert.equal(opts.cash,1631);
});
test('locker conserves supplies through JSON restore and partial retrieval',()=>{
 const {trade,player,m,ak}=fixture();
 assert.ok(trade('house','put'));assert.ok(trade('house','store'));
 const saved=JSON.parse(JSON.stringify(m.snapshot()));
 assert.deepEqual(saved,{kits:1,rounds:30});
 m.restore(saved);assert.ok(trade('house','get'));assert.equal(player.medkits,2);
 ak.reserve=204;assert.ok(trade('house','take'));assert.equal(ak.reserve,210);
 assert.equal(m.snapshot().rounds,24);
 m.restore({kits:99,rounds:-1});assert.deepEqual(m.snapshot(),{kits:8,rounds:0})
});
test('rest crosses midnight, garage rejects wrecks and distant cars',()=>{
 const {trade,clock,car,opts}=fixture();
 assert.ok(trade('house','sleep6'));assert.equal(clock.hour,6);
 opts.cash=500;car.wreck=true;assert.equal(trade('car','truck'),false);
 car.wreck=false;car.body.pos.z=-280;assert.equal(trade('car','truck'),false);
 car.body.pos.z=-232;assert.ok(trade('car','truck'));assert.equal(car.health,320);
 assert.equal(trade('car','truck'),false);assert.equal(opts.cash,376)
});
test('a full hull with a puncture can be repaired exactly once',()=>{
 const {car,opts,trade}=fixture();
 car.health=HULL.health;car.body.wheels[0].leak=.4;
 assert.ok(trade('car','truck'));assert.equal(opts.cash,105);
 assert.equal(car.body.wheels[0].leak,0);assert.equal(trade('car','truck'),false)
});

test('workshop offers a full overhaul for glass, engine or spent spares alone',()=>{
 const {car,trade}=fixture();car.health=HULL.health;
 car.view.windows={panes:[{broken:true}],mend(){this.panes[0].broken=false}};
 assert.ok(trade('car','truck'));assert.equal(car.view.windows.panes[0].broken,false);
 car.engine=.6;assert.ok(trade('car','truck'));assert.equal(car.engine,1);
 car.spare=0;assert.ok(trade('car','truck'));assert.equal(car.spare,1);
 assert.equal(trade('car','truck'),false)
});

test('five service counters leave the street clear',()=>{
 const counters=[];shopCounters({box:(...a)=>counters.push(a)},()=>10);
 assert.equal(counters.length,5);
 for(const [,x,y,z,w,h,d] of counters){
  assert.ok(y<10&&y+h>=11&&w>3);
  for(const street of [-232,-463])assert.ok(Math.abs(z-street)-d/2>7)
 }
});

test('wreck rebuild blocks while burning or occupied and charges exactly once',()=>{
 const {car,fleet,opts,trade}=fixture();
 opts.cash=1000;car.body.wheels[1].air=0;car.wreck=true;car.fire=2;car.body.dead=true;
 car.ram=new Map();car.body.pos=new Vector3(30,20,10);
 car.body.place=point=>car.body.pos.copy(point);car.view.sync=()=>{};
 assert.equal(trade('car','rebuild.truck'),false);
 car.fire=0;fleet.push({body:{pos:new Vector3(-241,10,-224)},wreck:true,id:'other'});
 assert.equal(trade('car','rebuild.truck'),false);
 fleet.pop();assert.ok(trade('car','rebuild.truck'));
 assert.equal(car.body.wheels[1].air,1);assert.equal(car.body.pos.x,-241);assert.equal(car.wreck,false);assert.equal(car.body.dead,false);
 assert.equal(trade('car','rebuild.truck'),false);assert.equal(opts.cash,470);
});

test('safehouse refit persists and a timed delivery cannot be slept through',()=>{
 const {m,player,opts,job,trade,clock}=fixture();
 opts.cash=1600;assert.equal(trade('house','upgrade'),false);
 opts.level=3;assert.ok(trade('house','upgrade'));
 const save=m.snapshot();assert.equal(save.upgraded,true);
 m.restore({...save,kits:12,rounds:300});
 assert.equal(trade('house','upgrade'),false);assert.equal(opts.cash,850);
 assert.equal(m.snapshot().kits,12);assert.equal(m.snapshot().rounds,300);
 job.remaining=45;assert.equal(trade('house','sleep6'),false);assert.equal(clock.hour,23.5);
 job.remaining=0;player.health=10;assert.ok(trade('house','sleep6'));
 assert.equal(player.health,85);
});

test('garage sells an existing vehicle once and delivers it without repairing it',()=>{
 const {m,trade,opts,car,fleet,job}=fixture();
 car.engine=.4;car.spare=0;car.body.wheels[1].air=0;
 car.id='liberty-saloon';car.ram=new Set();car.view.sync=()=>{};
 car.body.pos=new Vector3(-259,10,-282);car.body.place=p=>car.body.pos.copy(p);
 opts.cash=1000;
 const buy='title.'+car.id,deliver='deliver.'+car.id;
 assert.equal(trade('car',buy),false);
 opts.level=2;
 job.active='drive';assert.equal(trade('car',buy),false);delete job.active;
 assert.ok(trade('car',buy));assert.equal(opts.cash,640);
 assert.equal(car.health,170);assert.equal(car.body.wheels[1].air,0);assert.equal(car.body.pos.x,-241);
 assert.equal(trade('car',buy),false);assert.equal(trade('car',deliver),false);
 const save=JSON.parse(JSON.stringify(m.snapshot()));
 m.restore({...save,titles:[...save.titles,'unknown',car.id]});
 assert.deepEqual(m.snapshot().titles,[car.id]);
 car.body.pos.set(-259,10,-282);
 fleet.push({id:'obstruction',health:300,body:{pos:{x:-241,z:-224}}});
 assert.equal(trade('car',deliver),false);fleet.pop();
 assert.ok(trade('car',deliver));assert.equal(opts.cash,610);
 assert.equal(car.engine,.4);assert.equal(car.spare,0);assert.equal(car.body.wheels[1].air,0);
 assert.equal(fleet.length,1);assert.equal(car.health,170)
});

test('intact mounted scout can buy a partial belt, depot stock requires capture',()=>{
 let depot=false;
 const {trade,opts,car}=fixture({has:id=>id==='depot'&&depot});
 car.mount={belt:65};car.health=HULL.health;
 car.body.speed=4;assert.ok(!trade('car','belt.truck'));car.body.speed=0;
 assert.ok(trade('car','belt.truck'));assert.equal(car.mount.belt,105);assert.equal(opts.cash,45);
 depot=true;assert.ok(trade('car','belt.truck'));assert.equal(car.mount.belt,120);
 assert.ok(!trade('car','belt.truck'));assert.equal(opts.cash,30);
 car.mount.belt=0;car.wreck=true;assert.ok(!trade('car','belt.truck'))
});
