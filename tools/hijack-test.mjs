import test from 'node:test';
import assert from 'node:assert/strict';
import {price,refill,STREET} from '../src/vehicles/hijack.js';
import {THEFT} from '../src/vehicles/tune.js';
import {variants} from '../src/vehicles/transport.js';
test('the owner\'s three prices',()=>{
 assert.equal(price({liberated:false}),0);
 assert.equal(price({liberated:true}),THEFT.empty);
 assert.equal(price({occupied:true,liberated:false}),THEFT.driver);
 assert.equal(price({occupied:true,liberated:true}),THEFT.driver);
 assert.ok(THEFT.empty>0&&THEFT.driver>=THEFT.empty*2)
});
test('traffic refills out of sight and with room, or not at all',()=>{
 const pts=Array.from({length:600},(_,i)=>({x:0,z:i*1.5})),i=refill(pts,{x:0,z:0},[{x:0,z:600}]);
 assert.ok(pts[i].z>=THEFT.hidden&&Math.abs(pts[i].z-600)>THEFT.room);
 assert.equal(refill(pts.slice(0,100),{x:0,z:0},[]),-1);
});
test('every street car has something to drive',()=>{for(const [paint] of Object.values(STREET))assert.ok(variants[paint])});
