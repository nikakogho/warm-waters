import test from 'node:test';
import assert from 'node:assert/strict';
import {readRide} from '../src/city/tank-command.js';

const ride={pos:[35,4,-52],yaw:0,shells:0,reload:1.2};
test('Parked hull saves zero ammunition and copies its location',()=>{
 const s=readRide(ride);
 assert.deepEqual(s,ride);
 assert.notEqual(s.pos,ride.pos);
 assert.equal(readRide({...ride,reload:999}).reload,5);
 assert.equal(readRide({...ride,reload:-2}).reload,0)
});
test('Old checkpoints and invalid parking records cannot create a captured tank',()=>{
 for(const data of [null,{},...[
  {pos:[1,2]},{pos:[0,null,0]},{pos:[1e8,0,0]},{yaw:NaN},{shells:7},{shells:-1},{shells:2.5}
 ].map(p=>({...ride,...p}))])assert.equal(readRide(data),null)
});
