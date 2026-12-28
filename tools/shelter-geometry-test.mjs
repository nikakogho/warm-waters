import {buildShelter,underground as b} from '../src/city/shelter-geometry.js';
import {watches} from '../src/city/shelter.js';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {uniforms as GI} from '../src/cine/gi.js';
import * as T from 'three';
import assert from 'node:assert/strict';

const C=new Colliders(),ph=new Physics(),scene=new T.Scene(),mat=new T.MeshBasicMaterial();
const api=buildShelter(new Batch(),C,{}, {cutout:mat,opaque:mat},scene);
ph.build(C.build());
const down=new T.Vector3(0,-1,0),pos=b(2.2,19.2);
const camera=new T.PerspectiveCamera(),uploads=[];
const g={player:{pos},camera,physics:ph,scene,renderer:{initTexture:t=>uploads.push(t.image.data.byteLength)}};
function step(p){
 pos.copy(p);camera.position.copy(pos);camera.position.y+=1.65;
 camera.updateMatrixWorld(true);api.update(g)
}
const street=GI.cineVol.value;
assert.equal(api.root.visible,false);
step(pos);
const lit=GI.cineVol.value;
assert.notEqual(lit,street);
for(const [x,z] of [[2.2,19.2],[-5.4,19],[-11.4,15.5],[-54,53],[-19.2,56.5]]){
 const p=b(x,z,.14),hit=ph.raycast(p,down,.25);
 assert.ok(hit&&hit.normal.y>.7,'floor at '+[x,z]);
 const r=ph.depenetrate(b(x,z,.02),.35,1.85);
 assert.ok(!r.wall&&!r.ceil,'clearance at '+[x,z]);
 step(b(x,z));
 assert.ok(api.root.children.some(m=>m.isMesh&&m.visible))
}
assert.ok(api.data.hot.mic.distanceTo(pos)<2);
for(const point of [b(-52.7,53.5),b(-19.7,61.3),...watches().map(s=>s.pos)]){
 const hit=ph.raycast(point.clone().addScaledVector(down,-.14),down,.25);
 assert.ok(hit&&hit.normal.y>.7,'actor floor at '+point.toArray());
 const r=ph.depenetrate(point.clone().addScaledVector(down,-.02),.35,1.85);
 assert.ok(!r.wall&&!r.ceil,'actor clearance at '+point.toArray())
}
const bright=api.lightAt(pos);
api.powered=false;
step(pos);
assert.ok(api.lightAt(pos)<bright);
assert.notEqual(GI.cineVol.value,lit);
step(b(2.2,19.2,23));
assert.equal(api.root.visible,false);
assert.equal(GI.cineVol.value,street);
api.powered=true;
step(b(2.2,19.2));
assert.equal(GI.cineVol.value,lit);
assert.equal(uploads.length,4);
console.log('Shelter clearance, lighting, exit & re-entry passed. GI MiB',uploads.reduce((a,b)=>a+b,0)/1048576);
