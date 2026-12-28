import {test} from 'node:test';
import assert from 'node:assert/strict';
import {line,travel,carriageAt} from '../src/city/summit.js';

test('ride stops smoothly at both platforms with symmetric travel',()=>{
 assert.equal(travel(-.1),0);
 assert.equal(travel(1.1),1);
 assert.ok(travel(.001)<.00001);
 for(let i=0;i<270;i++){
  const t=i/270;
  assert.ok(travel(t)<travel((i+1)/270));
  assert.ok(Math.abs(travel(t)+travel(1-t)-1)<1e-9)
 }
});
test('counterbalanced cars clear each other and climb west of the city',()=>{
 const a=carriageAt(0,-1),b=carriageAt(1,-1);
 assert.ok(Math.abs(b.x-a.x-line.dx)<1e-8);
 assert.ok(Math.abs(b.z-a.z-line.dz)<1e-8);
 assert.ok(b.y>320&&b.x<-2000);
 for(let i=0;i<=270;i++){
  const t=travel(i/270);
  assert.ok(carriageAt(t,-1).distanceTo(carriageAt(1-t,1))>=4.399)
 }
});
