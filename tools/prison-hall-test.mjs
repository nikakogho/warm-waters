import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {Batch,Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {buildWing,CELLS,installGates,prepGates} from '../src/city/prison-hall.js';

function wing(yaw){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const site={x:-1720,z:1306,y:29,id:'vera',yaw};
 const at=site.at=(x,z,y=0)=>new Vector3(site.x+x*c+z*s,site.y+y,site.z-x*s+z*c);
 const b=new Batch(),C=new Colliders();
 b.at(site.x,0,site.z,yaw,()=>buildWing(b,C,site));
 C.box('stone',site.x,site.y-1,site.z,64,1,64,yaw);
 const physics=new Physics(),scene=new Scene();
 physics.build(C.build());
 const travel=(x,z,u,v)=>{
  const p=at(x,z,.001),end=at(u,v),steps=Math.ceil(p.distanceTo(end)/.16);
  const speed=end.clone().sub(p).multiplyScalar(30/steps).setY(-.3);
  for(let i=0;i<steps;i++)physics.moveCapsule(p,speed.clone(),.36,1.8,1/30);
  return p.distanceTo(end)<.04
 };
 const install=()=>installGates({scene,physics,world:{materials:{opaque:new MeshBasicMaterial()}}},site);
 return {b,C,physics,scene,site,at,travel,install}
}

for(const angle of [0,.87,-2.3])test('cross hall, street exit and independent cell locks at yaw '+angle,()=>{
 const {physics,scene,site,travel,install,at}=wing(angle);
 assert.equal(CELLS.length,12);assert.equal(physics.parts.size,12);
 prepGates(physics,site);
 assert.ok(travel(-18,-12,14,-12));
 assert.ok(travel(0,-18,0,-1));
 for(const {x,z} of CELLS)assert.ok(travel(x,z,x,-12));
 const gates=install();
 assert.equal(scene.children.length,0);
 gates.setVisible(true);assert.equal(scene.children.length,1);
 const mesh=scene.children[0],p=mesh.geometry.attributes.position,closed=p.array.slice();
 for(const [i,{x,z}] of CELLS.entries()){
  assert.ok(!travel(x,z,x,-12),'closed '+i);
  gates.setOpen(i,true);
  assert.ok(travel(x,z,x,-12),'open '+i);
  assert.ok(physics.lineOfSight(at(x,z,1.3),at(x,-12,1.3)));
  assert.ok(travel(x,-12,0,-12))
 }
 assert.notDeepEqual(p.array,closed);
 gates.setVisible(false);assert.equal(mesh.visible,false);
 gates.setOpen(0,false);assert.ok(travel(-13,-18,-13,-12));
 gates.setVisible(true);assert.ok(!travel(-13,-18,-13,-12));assert.ok(travel(4,-6,4,-12));
 for(let i=0;i<12;i++)gates.setOpen(i,false);
 assert.deepEqual(p.array,closed)
});

test('one near gate draw, streamed cots and fittings, bounded triangle count',t=>{
 const {b,scene,install}=wing(.5);
 const gates=install();gates.setVisible(true);
 const dynamic=scene.children[0].geometry.index.count/3;
 const core=[...b.b].filter(([k])=>k.includes('|0|')).reduce((s,[,buf])=>s+buf.v/2,0);
 t.diagnostic(JSON.stringify({static:b.tris(),dynamic,core}));
 assert.ok(core<1800);assert.ok(b.tris()+dynamic<9500)
})

test('lamp spill fades at thresholds and interpolates continuously across slab seams',()=>{
 const {b,site}=wing(0),lights=new Map();
 for(const buf of b.b.values())for(let i=0;i<buf.v;i++){
  const [x,y,z]=buf.p.subarray(i*3,i*3+3);
  if(Math.abs(y-site.y-.01)>.0001||buf.n[i*3+1]!==127)continue;
  const key=[x-site.x,z-site.z].join(','),em=buf.f[i*4+1];
  if(lights.has(key))assert.equal(em,lights.get(key));
  lights.set(key,em);
  assert.ok(em<=5);
  if(Math.abs(x-site.x)>15.9||Math.abs(z-site.z+12)>8.9)assert.equal(em,0)
 }
 assert.equal(lights.get('0,-12'),5);
 assert.equal(lights.get('-13,-18'),2);
 assert.equal(lights.get('13,-6'),2)
})
