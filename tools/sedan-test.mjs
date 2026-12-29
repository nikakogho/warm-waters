import test from 'node:test';
import assert from 'node:assert/strict';
import {sedan,SHAPES,WHEEL} from '../src/vehicles/sedan.js';
const cars=Object.keys(SHAPES).map(k=>[k,sedan(0x7a4433,k)]);
test('three cars: saloon, taxi and compact, the saloon by default',()=>{
 assert.deepEqual(Object.keys(SHAPES),['saloon','taxi','compact']);
 assert.equal(sedan(0x7a4433).index.count,cars[0][1].index.count);
 assert.throws(()=>sedan(0,'limousine'),/Unknown car/);
 assert.equal(new Set(cars.map(([,g])=>g.index.count)).size,3);
});
for(const [name,g] of cars)test(name+' keeps the traffic contract',()=>{
 const p=g.attributes.position,b=g.boundingBox;
 assert.ok(g.index&&g.attributes.color&&g.attributes.normal);
 assert.deepEqual(Object.keys(g.attributes).sort(),['color','normal','position']);
 for(const a of Object.values(g.attributes)){assert.equal(a.count,p.count);assert.ok(a.array.every(Number.isFinite))}
 for(const i of g.index.array)assert.ok(i<p.count);
 // the box the first car filled: life.js drives with half length 2.2 and half width .92
 assert.ok(b.min.x>=-1.01&&b.max.x<=1.01&&b.min.z>=-2.2301&&b.max.z<=2.2301,JSON.stringify(b));
 assert.ok(b.max.z>2&&b.min.z<-2);assert.ok(b.max.y<1.7);
 assert.ok(b.min.y>=-.001&&b.min.y<.012,'wheels stand on the road');
 // each wheel touches the ground under its own centre
 for(const x of [-1,1])for(const z of [-1,1]){
  let low=9;for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-x*WHEEL.x)<.1&&Math.abs(p.getZ(i)-z*WHEEL.z)<.06)low=Math.min(low,p.getY(i));
  assert.ok(low<.012,name+' wheel '+[x,z]+' '+low)
 }
 assert.ok(g.index.count/3<8000,'triangle budget');
 let bad=0;const n=g.attributes.normal;for(let i=0;i<n.count;i++)if(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)>.01)bad++;
 assert.equal(bad,0,'unit normals');
});
test('the front is +Z: white lamps ahead, red behind',()=>{
 for(const [name,g] of cars){const p=g.attributes.position,c=g.attributes.color;let front=0,back=0;
  for(let i=0;i<p.count;i++){const [r,G,b]=[c.getX(i),c.getY(i),c.getZ(i)];if(Math.abs(p.getZ(i))>1.8&&r>.25&&G<.02&&b<.015)p.getZ(i)>0?front++:back++}
  assert.equal(front,0,name);assert.ok(back>8,name)}
});
