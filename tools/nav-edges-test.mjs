import assert from 'node:assert/strict';
import test from 'node:test';
import {Nav} from '../src/core/nav.js';
import {packNav,restoreNav} from '../src/core/nav-bake.js';
import {degree,neighbour,edgeCost} from '../src/core/nav-edges.js';
import {Paths} from '../src/ai/paths.js';
import {Vector3} from 'three';

async function build({heights=()=>[0],where,headroom,cell=1}={}){
 const nav=new Nav({
  raycastAll:o=>heights(o).map(y=>({point:{y},face:{normal:{y:1}},faceIndex:0})),
  raycast:()=>null,depenetrate(){},lineOfSight:()=>true,surfaces:['stone'],surf:[0]
 });
 await nav.build({min:{x:0,y:-1,z:0},max:{x:8*cell,y:10,z:5*cell}},{where,headroom,cell});
 return nav
}
function restore(src,bytes=packNav(src)){
 const nav=new Nav(src.ph);
 Object.assign(nav,{cell:src.cell,b:src.b,nx:src.nx,nz:src.nz,cols:new Array(src.cols.length)});
 restoreNav(nav,bytes);
 return nav
}
const points=path=>path.map(v=>[v.x,v.y,v.z]);
test('cached and generated nav preserve movement cost and ordering on stacked floors',async()=>{
 const original=await build({heights:o=>[4+.2*o.x,.2*o.x],cell:.8});
 const bytes=packNav(original);
 const loaded=restore(original,bytes);
 assert.deepEqual(packNav(loaded),bytes);
 for(const nav of [original,loaded]){
  const paths=new Paths(nav,[new Vector3(.4,.08,.4)]);
  const start=new Vector3(.4,.2*.4,.4),finish=new Vector3(6,.2*6,3.6);
  const upper=finish.clone();upper.y+=4;
  assert.equal(nav.path(start,upper),null);
  assert.deepEqual(points(nav.path(start,finish)),[start.toArray(),finish.toArray()]);
  let answer;
  paths.request({},start,finish,p=>answer=p);
  paths.update(100);
  assert.deepEqual(points(answer),[[4.4,.2*4.4,3.6],finish.toArray()]);
  assert.ok(nav.nodes.every(n=>n.pairs===null),'normal pathfinding expanded the graph');
  const n=nav.cols[0][1];
  assert.equal(degree(n),3);
  assert.deepEqual([0,1,2].map(i=>neighbour(n,i).id),[3,17,19]);
  for(let k=0;k<3;k++){
   const m=neighbour(n,k);
   assert.equal(edgeCost(n,k,m,nav.cell),(.8*(k===2?1.414:1))+Math.abs(n.y-m.y))
  }
  assert.deepEqual(n.nb.map(([m])=>m.id),[3,17,19]);
  assert.deepEqual(packNav(nav),bytes)
 }
});
test('doorway links detach masked columns without modifying shared empty cells',async()=>{
 const original=await build({where:x=>x<3||x>5});
 const start=new Vector3(1.5,0,2.5),end=new Vector3(6.5,0,2.5);
 for(const nav of [original,restore(original)]){
  assert.equal(nav.path(start,end),null);
  assert.ok(Object.isFrozen(nav.cols[3]));
  assert.equal(nav.cols[3],nav.cols[19]);
  assert.ok(nav.link({at:[4,0,2.5],n:[1,0,0]}));
  assert.deepEqual(nav.path(start,end).filter(p=>p.link).map(p=>p.x),[3.5,4.5]);
  assert.deepEqual(nav.cols[3],[]);
  assert.notEqual(nav.cols[19],nav.cols[20]);
  assert.equal(nav.cols[19].length,1);
  assert.equal(nav.cols[20].length,1);
  const paths=new Paths(nav,[new Vector3(.4,.08,.4)]);
  assert.equal(paths.comp[nav.nearest(start).id],paths.comp[nav.nearest(end).id]);
 }
});
test('packed adjacency grows past eight neighbours for dense multilevel cells',async()=>{
 const original=await build({heights:()=>[.4,.2,0],headroom:.1});
 for(const nav of [original,restore(original)]){
  assert.equal(degree(nav.cols[10][0]),24);
  assert.equal(nav.cols[10][0].nb.length,24)
 }
});
test('malformed baked neighbour id leaves live graph untouched',async()=>{
 const nav=await build();
 const bytes=packNav(nav);
 new DataView(bytes.buffer).setUint32(bytes.length-4,nav.nodes.length,true);
 assert.throws(()=>restoreNav(nav,bytes),/invalid nav edge/);
 assert.notDeepEqual(packNav(nav),bytes)
});
