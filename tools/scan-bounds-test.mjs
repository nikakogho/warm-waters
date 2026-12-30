import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createCascades} from '../src/cine/csm.js';
import {packScanBounds} from '../src/world/scan-bounds.js';
import {Scans} from '../src/world/scans.js';

const fr=createCascades(new T.DirectionalLight()).shadow.getFrustum().setFromProjectionMatrix(new T.Matrix4());
const basic=T.Frustum.prototype.intersectsObject;
function geometry(tris=2500){
 const geo=new T.BoxGeometry();
 geo.setIndex(Array.from({length:tris*3},(_,i)=>i%24));return geo;
}
function pair(tris){
 const m=new T.InstancedMesh(geometry(tris),new T.MeshBasicMaterial(),2);
 m.castShadow=true;
 m.setMatrixAt(0,new T.Matrix4().makeTranslation(-12,0,0));
 m.setMatrixAt(1,new T.Matrix4().makeTranslation(12,0,0));
 m.computeBoundingSphere();return m;
}

test('only prepacked shadow scans at or above 5000 submitted triangles get refined',()=>{
 for(const tris of [2499,2500,3000]){
  const m=pair(tris);
  assert.ok(fr.intersectsObject(m));
  packScanBounds(m,1);
  assert.ok(basic.call(fr,m));
  assert.equal(fr.intersectsObject(m),tris<2500);
  m.matrixWorld.makeTranslation(12,0,0);
  assert.ok(fr.intersectsObject(m));
  m.matrixWorld.identity();m.castShadow=false;packScanBounds(m,1);
  assert.ok(fr.intersectsObject(m));
 }
});

test('frozen bounds preserve ordinary culling and off-centre, rotated, stretched and wind-padded casters',()=>{
 const m=pair(5000),t=new T.Matrix4();
 m.geometry.translate(0,.8,0);
 let misses=0;
 for(let i=0;i<100;i++){
  t.makeRotationZ(i*.1).scale(new T.Vector3(.4,3,.75)).setPosition(8-i*.12,0,0);
  m.setMatrixAt(1,t);m.computeBoundingSphere();
  const baseline=m.boundingSphere.clone();baseline.radius+=1;
  packScanBounds(m,1);assert.ok(baseline.equals(m.boundingSphere));
  m.getMatrixAt(1,t);
  const part=m.geometry.boundingSphere.clone().applyMatrix4(t);part.radius+=1;
  const hit=fr.intersectsSphere(part);
  assert.equal(fr.intersectsObject(m),hit);
  if(!hit)misses++;
 }
 assert.ok(misses>0&&misses<100);
 const edge=pair(2500);
 edge.setMatrixAt(1,t.makeTranslation(2.6,0,0));
 packScanBounds(edge,0);assert.equal(fr.intersectsObject(edge),false);
 packScanBounds(edge,1);assert.ok(fr.intersectsObject(edge));
});

test('live packer tracks warmup, visibility, LOD threshold crossings and lifts at rest',async()=>{
 const camera=new T.PerspectiveCamera(75,1,.1,200);
 const part={name:'part',material:new T.MeshBasicMaterial(),lods:[geometry(),geometry(),geometry()]};
 const scan=new Scans({camera,settings:{quality:'high'},props:{loadAll:async()=>[{parts:[part]}]}});
 scan.put('prop',-13,0,0,0,1,{shadow:true});
 const control=scan.put('prop',13,0,0);
 await scan.finish(new T.Scene());
 const meshes=scan.sets[0].meshes.flat();
 for(let i=0;i<3;i++){scan.update();assert.ok(meshes.every(m=>!m.frustumCulled))}
 scan.update();
 const far=meshes[2];
 assert.equal(far.count,2);assert.equal(fr.intersectsObject(far),false);
 control.visible=false;scan.update();assert.equal(far.count,1);
 control.visible=true;scan.update();assert.equal(far.count,2);
 camera.fov=55;scan.update();assert.equal(meshes[1].count,2);
 assert.equal(fr.intersectsObject(meshes[1]),false);
 const before=meshes[1].boundingSphere.clone();
 control.lift(3);scan.update();assert.ok(!before.equals(meshes[1].boundingSphere));
 camera.fov=75;scan.update();assert.equal(far.count,2);
 assert.equal(fr.intersectsObject(far),false);
});
