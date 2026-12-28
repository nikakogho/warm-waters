import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {upgradeCity} from '../src/city/migration.js';
test('credit actual legacy saves once, leave incomplete operations unpaid',()=>{
 const old=JSON.parse(fs.readFileSync(new URL('./fixtures/city-a215adc.json',import.meta.url)));
 const save=upgradeCity({...old,life:{...old.life,cameraOff:true}});
 assert.equal(save.occupation.cameraOff,true);
 assert.equal(save.progression.earned.includes('home'),false);
 for(const id of ['mission:baths','mission:stairs','relay:3','camera'])assert.ok(save.progression.earned.includes(id));
 assert.deepEqual(upgradeCity(structuredClone(save)),save);
 assert.equal(old.progression,undefined);
});
test('no free chapter rewards during the Baths',()=>{
 assert.equal(upgradeCity({mission:'baths'}).progression.cash,125)
});
