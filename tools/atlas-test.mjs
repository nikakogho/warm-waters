import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {atlasPoint,landmarks} from '../src/ui/atlas.js';

test('Tbilisi geographic sheet uses the Royal Bath metre frame',()=>{
 assert.deepEqual(atlasPoint(41.68815,44.81085),[3000,2800]);
 const point=label=>atlasPoint(...landmarks.find(([name])=>name===label).slice(1));
 for(const [label] of landmarks){
  const [x,y]=point(label);
  assert.ok(x>0&&x<3900&&y>0&&y<3190,label);
 }
 const [x,y]=point('Freedom Square');
 assert.ok(Math.hypot(x-2219,y-2217)<3);
 for(const label of ['TV Tower','Vera Park','Rustaveli Metro','Opera']){
  const [u,v]=point(label);
  assert.ok(u<x&&v<y,label+' must be north-west of Freedom Square')
 }
 const png=fs.readFileSync(new URL('../src/ui/tbilisi-atlas.png',import.meta.url));
 assert.equal(png.readUInt32BE(16),1950);assert.equal(png.readUInt32BE(20),1700)
});
