import test from 'node:test';
import assert from 'node:assert/strict';
import {strain,fresh} from '../src/vehicles/engine.js';
import {Body} from '../src/vehicles/body.js';
import {variants} from '../src/vehicles/transport.js';
import {Vector3} from 'three';
const car=()=>{const k={body:new Body({},variants.sedan),wreck:false};fresh(k);return k};
test('an engine destroyed by one hit is reported dead, small hits still step down',()=>{
 let k=car();k.engine=.68;assert.equal(strain(k,.7),'dead');assert.equal(k.engine,0);assert.equal(strain(k,.1),false);
 k=car();k.engine=.7;assert.equal(strain(k,.5),'stall');
 k=car();const seen=[];for(let i=0;i<20;i++){const r=strain(k,.09);if(r)seen.push(r)}assert.deepEqual(seen,['rough','stall','dead'])
});
test('a motorcycle put back in its place has nobody on it',()=>{
 const b=new Body({},variants.bike);b.ridden=true;b.place(new Vector3(),0);assert.equal(b.ridden,false)
});
