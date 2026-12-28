import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {roomClock,clockHands} from '../src/city/shop-room.js';
test('wall clocks respond to rest, midnight and skips without rewriting the room',()=>{
 const boxes=[new BoxGeometry(4,5,6)];
 clockHands((x,y,z,w,h,d)=>boxes.push(new BoxGeometry(w,h,d).translate(x,y,z)));
 const mesh=mergeGeometries(boxes),tick=roomClock(mesh),a=mesh.attributes.position;
 const center=(from,key)=>Array.from({length:24},(_,i)=>a[key](i+from)).reduce((n,v)=>n+v,0)/24;
 const wall=a.array.slice(0,72);
 tick(3);assert.ok(Math.abs(center(24,'getX')-.06)<1e-5);
 tick(6.25);assert.ok(Math.abs(center(48,'getX')-.09)<1e-5);
 tick(0);assert.ok(Math.abs(center(24,'getY')-2.23)<1e-5);
 const version=a.version;tick(.001);assert.equal(a.version,version);
 assert.deepEqual(a.array.slice(0,72),wall);
 assert.deepEqual(a.updateRanges,[{start:72,count:144}])
});
