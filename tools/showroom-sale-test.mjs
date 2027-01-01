import {test} from 'node:test';
import assert from 'node:assert/strict';
import {showroomSale} from '../src/city/showroom-sale.js';

function fixture({cash=600,bargain=false,sold=false}={}){
 let market,counter,saves=0;
 const events=[],s={sold},cars={demo:{id:'showroom-demo',body:{speed:0}}};
 const wallet={cash,has:k=>k==='bargain'&&bargain,spend(n){if(n>this.cash)return false;this.cash-=n;return true}};
 const g={state:'playing',city:{shops:{open:false,openCounter(site,m){counter=site;market=m;g.state='shopping';return true}},
  progression:wallet,occupation:{wanted:false},requestSave(){saves++}},vehicles:{mine:null},
  bus:{emit:(...args)=>events.push(args)},ui:{toast(){}},canTravel:()=>true};
 const sale=showroomSale(g,{},s,cars);
 return {s,cars,g,sale,wallet,events,get saves(){return saves},quote:()=>market.offers(counter)[0],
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
