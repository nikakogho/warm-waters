// Sololaki in the campaign is a night mission: the clock jumps to the evening on arrival and waits before dawn (city/weather.js)
import test from 'node:test';import assert from 'node:assert/strict';
import {conditions,untilNight,heldNight,NIGHT,LATEST} from '../src/city/weather.js';
test('any hour of arrival leads into the dark, without skipping a night that has begun',()=>{
 for(let h=0;h<24;h+=.25){const t=h+untilNight(h);assert.ok(conditions(t).daylight<.02,'hour '+h);assert.ok(untilNight(h)>=0&&untilNight(h)<24)}
 for(const h of [NIGHT,23,0,2])assert.equal(untilNight(h),0);assert.ok(untilNight(12)>9&&untilNight(4)>17)
});
test('the clock runs through the night, stops before dawn, and leaves a daylight save alone',()=>{
 for(let d=0;d<9;d++)for(const dt of [1/7200,1/1800,1/917]){let t=24*d+NIGHT,last=t;for(let i=0;i<30/dt;i++){t=heldNight(t,dt);assert.ok(t>=last);last=t}
  assert.ok(Math.abs(t-(24*d+24+LATEST))<.021,d+' '+dt+' '+t);assert.ok(conditions(t).daylight<.02)}
 assert.equal(heldNight(60,.01),60.01);assert.ok(Math.abs(heldNight(48+5.5,.01)-53.51)<1e-9)
});
