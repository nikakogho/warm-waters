import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {sedan} from '../src/vehicles/sedan.js';
import {occupant,parts,NEAR,FAR,DRIVERS} from '../src/vehicles/occupant.js';
const car=(kind='saloon')=>new T.Mesh(sedan(0x596c75,kind),new T.MeshStandardMaterial());
const drawn=o=>[o.cabin.visible,o.head.visible,o.glass.visible];

test('far away, and until it is synced, the car is exactly the old one',()=>{
 const m=car(),g=m.geometry,o=occupant(m);
 assert.equal(m.geometry,g);assert.deepEqual(drawn(o),[false,false,false]);
 o.sync(.1,(NEAR+1)**2);assert.equal(m.geometry,g);assert.deepEqual(drawn(o),[false,false,false]);
 o.sync(.1,(NEAR-1)**2);assert.notEqual(m.geometry,g);assert.deepEqual(drawn(o),[true,true,true]);
 o.sync(.1,(NEAR+1)**2);assert.ok(o.near,'no flicker at the edge');
 o.sync(.1,(FAR+1)**2);assert.equal(m.geometry,g);assert.deepEqual(drawn(o),[false,false,false]);
});
test('driver out, pulled out, wrecked',()=>{
 const m=car(),g=m.geometry,o=occupant(m),full=(o.sync(.1,4),o.cabin.geometry);
 o.sync(.1,4,{driverOut:true});assert.deepEqual(drawn(o),[true,false,true]);assert.notEqual(o.cabin.geometry,full);
 o.sync(.1,4);assert.equal(o.cabin.geometry,full);
 o.out=true;o.sync(.1,4);assert.equal(o.head.visible,false);o.out=false;
 o.sync(.1,4,{wreck:true});assert.equal(m.geometry,g);assert.deepEqual(drawn(o),[false,false,false]);
 o.sync(.1,4);o.remove();assert.equal(m.geometry,g);assert.equal(m.children.length,0);
});
test('rays meet the closed car whatever is drawn',()=>{
 for(const kind of ['saloon','taxi','compact']){
  const m=car(kind),o=occupant(m);m.updateMatrixWorld(true);
  const shots=[[3,1.2,-.05,-1,0,0],[-3,1.2,.1,1,0,0],[.37,1.2,4,0,0,-1],[0,1.2,-4,0,0,1],[3,.6,0,-1,0,0]];
  const hit=()=>shots.map(s=>new T.Raycaster(new T.Vector3(...s.slice(0,3)),new T.Vector3(...s.slice(3))).intersectObject(m,true).map(h=>[h.object===m,+h.distance.toFixed(4)]));
  const far=hit();assert.ok(far.every(v=>v.length));o.sync(.1,4);assert.deepEqual(hit(),far)
 }
});
test('he turns to whoever speaks to him, within reason',()=>{
 const m=car(),o=occupant(m);m.position.set(40,2,-7);m.rotation.y=1.1;
 const see=p=>{for(let i=0;i<90;i++)o.sync(1/30,4,{look:p&&m.localToWorld(new T.Vector3(...p))});return o.head.rotation.y};
 assert.ok(see([3,1.2,1.5])>.6);assert.ok(see([-3,1.2,1.5])<-.6);assert.ok(see([1,1.2,-6])<=1.2001);assert.ok(Math.abs(see(null))<.01);
});
test('clones share geometry, damage tint follows the car, budget holds',()=>{
 const m=car(),c=m.clone();c.material=m.material.clone();
 const a=occupant(m,{seed:1}),b=occupant(c,{seed:1});a.sync(.1,4);b.sync(.1,4);
 assert.equal(m.geometry,c.geometry);assert.equal(a.cabin.geometry,b.cabin.geometry);assert.equal(b.cabin.material,c.material);
 for(const kind of ['saloon','taxi','compact'])for(let s=0;s<DRIVERS.length;s++){
  const p=parts(sedan(0,kind),s),n=g=>(g.index?.count??g.attributes.position.count)/3;
  assert.ok(n(p.taken)+n(p.head)+n(p.glass)<4500,kind+s);
  for(const g of [p.shell,p.taken,p.head])assert.ok(g.attributes.position.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite));
  // nobody's head goes through the roof
  g:{p.head.computeBoundingBox();assert.ok(p.head.boundingBox.max.y+1.04<p.shell.userData.cabin.rail+.06,kind+s)}
 }
 assert.throws(()=>occupant(new T.Mesh(new T.BoxGeometry(1,1,1))),/sedan/);
});
