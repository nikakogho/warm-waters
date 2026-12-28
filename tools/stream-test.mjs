import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DetailStream} from '../src/world/detail-stream.js';
test('detail residency, bounds, eviction and reload',()=>{
 const visible=new Set();let releases=0;
 const stream=new DetailStream({add:m=>visible.add(m),remove:m=>visible.delete(m)});
 const cam={matrixWorld:{elements:new Float32Array(16)},fov:75};
 const build=()=>({geometry:{dispose:()=>releases++}});
 for(let i=0;i<15;i++)stream.add(i,i*22,0,2,build);
 stream.update(cam,'ultra');
 const first=stream.cells.filter(c=>c.mesh?.visible).map(c=>c.id);
 assert.deepEqual(first,[0,1,2,3]);
 cam.matrixWorld.elements[12]=75;stream.update(cam,'ultra');
 assert.ok(stream.cells[0].mesh&&!stream.cells[0].mesh.visible);
 cam.matrixWorld.elements[12]=300;stream.update(cam,'ultra');
 assert.ok(!stream.cells[0].mesh&&releases>0);
 cam.matrixWorld.elements[12]=0;stream.update(cam,'ultra');
 assert.deepEqual(stream.cells.filter(c=>c.mesh?.visible).map(c=>c.id),first);
 assert.equal(stream.stats.loaded,visible.size);
 assert.equal(stream.stats.evicted,releases);
});

test('approaching streets prefetch without rendering or evicting ahead of a car',()=>{
 const stream=new DetailStream({add(){},remove(){}});
 const cam={matrixWorld:{elements:new Float32Array(16)},fov:75};
 for(const x of [-90,90])stream.add(x,x,0,2,()=>({geometry:{dispose(){}}}));
 for(let i=0;i<4;i++)stream.update(cam,'high',{x:20,z:0});
 assert.equal(stream.stats.created,1);
 assert.equal(stream.cells[0].mesh,null);
 assert.equal(stream.cells[1].mesh.visible,false);
 cam.matrixWorld.elements[12]=43;
 stream.update(cam,'high',{x:20,z:0});
 assert.equal(stream.cells[1].mesh.visible,true);
 assert.equal(stream.stats.evicted,0);
});
