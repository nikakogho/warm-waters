import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import '../src/missions/index.js'; // Ensure mission bootstrap does not import Batch through the Vera props.
import '../src/cine/shots.js';
import {fleetGeometry} from '../src/vehicles/fleet.js';
import {buildCar} from '../src/vehicles/model.js';
import {kit} from '../src/world/kit.js';
import {Batch} from '../src/world/batch.js';
import {Body} from '../src/vehicles/body.js';

for(const kind of ['truck','apc'])test(kind+' LOD, collision and geometry',()=>{
 const b=new Batch(),calls=[],coverPts=[],world={ground:()=>0,coverPts,noTree:[]};
 const K=kit(world,b,{box:(...a)=>calls.push(a),cyl:(...a)=>calls.push(a)});
 K[kind](0,0,0);
 const lod=[...b.b.keys()].map(k=>k.split('|')[1]);
 assert.ok(lod.includes('0')&&lod.includes('1'));
 assert.deepEqual(calls[0].slice(4,7),kind==='truck'?[2.4,2.5,6.6]:[2.9,2.05,6.3]);
 assert.ok(coverPts.length>0);
 const g=fleetGeometry(kind),near=fleetGeometry(kind,'street');
 assert.ok(g.index.count<near.index.count);
 for(const mesh of [g,near])for(const attribute of Object.values(mesh.attributes))assert.ok(attribute.array.every(Number.isFinite));
 assert.ok(g.boundingBox.min.y>=-.02&&g.boundingBox.min.y<.05);
 assert.ok(g.boundingBox.max.z<3.55&&g.boundingBox.min.z>-3.55);
});
test('patrol kit keeps the same seat, wheel and body transforms',()=>{
 const camera=new THREE.PerspectiveCamera(),ctx={camera},a=buildCar(ctx,'sand'),b=buildCar(ctx,'green'),B=new Body({});
 B.place(new THREE.Vector3(1,2,3),1);B.steer=.2;
 for(const v of [a,b])v.sync(B,1);
 assert.deepEqual(a.root.matrixWorld,b.root.matrixWorld);
 assert.deepEqual(a.column.matrixWorld,b.column.matrixWorld);
 for(let i=0;i<4;i++)assert.deepEqual(a.wheels[i].g.matrixWorld,b.wheels[i].g.matrixWorld);
 const panels=b.root.children.at(-1);
 assert.equal(panels.visible,true);
 b.burn(true);assert.equal(panels.material,b.body.material);
 b.burn(false);assert.equal(panels.material,b.body.material);
 camera.position.x=200;b.sync(B,1);assert.equal(panels.visible,false);
});
