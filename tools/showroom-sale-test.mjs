import {test} from 'node:test';
import assert from 'node:assert/strict';
import {showroomSale} from '../src/city/showroom-sale.js';

function fixture({cash=600,bargain=false,sold=false,sale:receipt={}}={}){
 let market,counter,saves=0;
 const events=[],s={sold,sale:receipt},cars={goblinAvailable:()=>true,demo:{id:'showroom-demo',body:{speed:0}}};
 const wallet={cash,credit(n){this.cash+=n;return true},has:k=>k==='bargain'&&bargain,spend(n){if(n>this.cash)return false;this.cash-=n;return true}};
 const g={state:'playing',city:{shops:{open:false,openCounter(site,m){counter=site;market=m;g.state='shopping';return true}},
  progression:wallet,occupation:{wanted:false},requestSave(){saves++}},vehicles:{mine:null},
  bus:{emit:(...args)=>events.push(args)},ui:{toast(){}},canTravel:()=>true};
 const sale=showroomSale(g,{},s,cars);
 return {s,cars,g,sale,wallet,events,get saves(){return saves},quote:(i=0)=>market.offers(counter)[i],
  buy:(id='title.showroom-demo')=>market.trade(counter,id)}
}

test('Delivery 38 sells the existing blue demonstrator once with a permanent title',()=>{
 for(const [bargain,price] of [[false,420],[true,357]]){
  const f=fixture({bargain}),car=f.cars.demo;
  assert.equal(f.sale.open(),true);
  assert.equal(f.quote().price,price);
  assert.equal(f.wallet.cash,600);
  assert.equal(f.buy('title.showroom-fleet'),false);
  assert.equal(f.buy(),true);
  assert.equal(f.s.sold,true);
  assert.equal(f.cars.demo,car);
  assert.equal(f.buy(),false);
  assert.equal(f.wallet.cash,600-price);
  assert.equal(f.saves,1);
  assert.deepEqual(f.events,[['city:trade',{shop:'showroom',item:'title.showroom-demo',price}]]);
  const loaded=fixture(JSON.parse(JSON.stringify(f.s)));
  loaded.sale.open();assert.equal(loaded.quote().why,'Owned');
  assert.equal(loaded.buy(),false);assert.equal(loaded.wallet.cash,600)
 }
});

test('Delivery 38 rejects unsafe entry and rechecks the quote at checkout',()=>{
 const blocked=fixture();blocked.g.canTravel=()=>false;
 assert.equal(blocked.sale.open(),false);
 for(const alter of [
  f=>f.wallet.cash=419,f=>f.wallet.spend=()=>false,f=>f.cars.demo=null,
  f=>f.cars.demo.wreck=true,f=>f.cars.demo.burning=true,f=>f.cars.demo.body.speed=.5,
  f=>f.cars.demo.id='showroom-fleet',f=>f.g.city.occupation.wanted=true,
  f=>f.g.vehicles.mine={},f=>f.g.state='playing'
 ]){
  const f=fixture();f.sale.open();assert.equal(f.quote().why,'');
  alter(f);const before=f.wallet.cash;assert.equal(f.buy(),false);
  assert.equal(f.wallet.cash,before);assert.equal(f.s.sold,false);
  assert.equal(f.saves,0);assert.equal(f.events.length,0)
 }
});

const goblin='title.showroom-goblin';
test('Goblin delivery and the floor car have independent permanent titles in either order',()=>{
 for(const [bargain,price,demo] of [[false,1800,420],[true,1530,357]])for(const first of [true,false]){
  const f=fixture({cash:price+demo,bargain});
  let deliveries=0;
  f.cars.goblinReady=()=>true;
  f.cars.deliverGoblin=()=>{assert.equal(f.s.sale.goblin,true);deliveries++;return true};
  f.sale.open();
  assert.equal(f.quote(1).price,price);
  if(!first)assert.equal(f.buy(),true);
  assert.equal(f.buy(goblin),true);
  assert.equal(f.s.sold,!first);
  assert.equal(f.s.sale.goblin,true);
  assert.equal(f.buy(goblin),false);
  if(first)assert.equal(f.buy(),true);
  assert.equal(f.wallet.cash,0);assert.equal(deliveries,1);
  assert.equal(f.events.length,2);assert.equal(f.saves,2);
  const loaded=fixture({...JSON.parse(JSON.stringify(f.s)),cash:3000});
  loaded.sale.open();assert.equal(loaded.quote(1).why,'Owned');
  assert.equal(loaded.buy(goblin),false);assert.equal(loaded.wallet.cash,3000)
 }
});

test('Goblin clearance, payment and failed delivery leave the existing stock alone',()=>{
 const f=fixture({cash:1799});
 f.cars.goblinReady=()=>true;f.cars.deliverGoblin=()=>false;
 f.sale.open();
 assert.equal(f.quote(1).why,'Short ₾1');
 assert.equal(f.buy(goblin),false);
 f.wallet.credit(1);assert.equal(f.quote(1).why,'');
 f.cars.goblinAvailable=()=>false;
 assert.equal(f.quote(1).why,'Unavailable');assert.equal(f.buy(goblin),false);
 f.cars.goblinAvailable=()=>true;
 f.cars.goblinReady=()=>false;
 assert.equal(f.buy(goblin),false);assert.equal(f.quote(1).why,'Clear the kerb');
 f.cars.goblinReady=()=>true;
 assert.equal(f.buy(goblin),false);
 assert.equal(f.wallet.cash,1800);assert.equal(f.s.sale.goblin,false);
 assert.equal(f.saves,0);assert.equal(f.events.length,0);
 f.cars.goblinReady=()=>false;
 assert.equal(f.buy(),true);assert.equal(f.wallet.cash,1380)
});
