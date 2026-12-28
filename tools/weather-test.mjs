import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {conditions} from '../src/city/weather.js';

test('seven simulated days have bounded daylight, rain, cloud and wet roads',()=>{
 for(let m=0;m<7*1440;m++){
  const s=conditions(m/60);
  for(const k of ['daylight','high','dusk','rainfall','cloud','wet'])assert.ok(s[k]>=0&&s[k]<=1,k);
  assert.ok(s.wet>=s.rainfall);
  assert.ok(s.hour>=0&&s.hour<24);
  assert.ok(s.elevation>0&&s.elevation<Math.PI*.5)
 }
 assert.equal(conditions(6.85).daylight,1);
 assert.equal(conditions(9.4).rainfall,1);
 assert.equal(conditions(10.8).rainfall,0);
 assert.ok(conditions(10.8).wet>0);
 assert.equal(conditions(23.5).daylight,0)
});
test('the shadow direction is continuous at the dawn, dusk and midnight joins',()=>{
 for(const t of [6,19,24,30]){
  const a=conditions(t-.0001),b=conditions(t+.0001);
  for(const k of ['azimuth','elevation'])assert.ok(Math.cos(a[k]-b[k])>.99999)
 }
});
