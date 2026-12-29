import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {smugglingProp} from '../src/city/smuggling-prop.js';
import {buildCar} from '../src/vehicles/model.js';
import {CAR} from '../src/vehicles/tune.js';
import {along} from '../src/city/survey-sites.js';
import {Motor} from '../src/player/motor.js';

test('East transport case sits on the kerb clear of the truck and driver prompt',async()=>{
 const [{Batch,Colliders},{Physics},{buildSurvey}]=await Promise.all([
  import('../src/world/batch.js'),import('../src/core/physics.js'),import('../src/city/survey.js')
 ]);
 const C=new Colliders(),m=new T.MeshBasicMaterial(),before=globalThis.fetch;
 let city;
 try{
  globalThis.fetch=async url=>new Response(readFileSync(url));
  city=await buildSurvey({heightAt:()=>8.52},new Batch(),C,{opaque:m,cutout:m,farWall:m},new T.Scene())
 }finally{globalThis.fetch=before}
 const physics=new Physics();physics.build(C.build());
 const motor=new Motor(physics),scene=new T.Scene(),view=buildCar({},'truck');
 const [,,x,z,tx,tz]=city.parking.find(([id])=>id==='east-transport');
 view.root.position.set(x,city.ground(x,z)+CAR.ride,z);
 view.root.rotation.y=Math.atan2(x-tx,z-tz);
 scene.add(view.root);
 const prop=smugglingProp({scene,world:{uptown:city}},{view});
 const initial=scene.children.length;
 prop.show('ready');prop.show('ready');
 const mark=view.body.getObjectByName('Courier tie'),caseRoot=scene.getObjectByName('Courier battery');
 assert.ok(mark&&caseRoot);assert.equal(scene.children.length,initial+1);
 const [cx,cz]=along(city.roads[0],1371.6,-10.65),p=caseRoot.position;
 assert.ok(Math.hypot(cx-p.x,cz-p.z)<.001);
 assert.ok(motor.fits(p,1.85)&&city.navWhere(p.x,p.z));
 const driver=view.root.localToWorld(new T.Vector3(-.55,-.55,-.93));
 assert.ok(driver.distanceTo(p)>1.75+2.5);
 for(const a of [-.22,.22])for(const b of [-.12,.12]){
  const q=caseRoot.localToWorld(new T.Vector3(a,0,b));
  assert.ok(Math.abs(q.y-city.ground(q.x,q.z))<.01);
  assert.ok(view.root.worldToLocal(q).z>2.6)
 }
 const item=caseRoot.children[0];
 assert.ok(item.geometry.drawRange.count+mark.geometry.index.count<3000);
 prop.show('loaded');
 assert.equal(caseRoot.parent,null);assert.equal(mark.parent,view.body);
 assert.equal(scene.children.length,initial);
 prop.show('hidden');
 assert.equal(mark.parent,null);
 prop.show('ready');
 assert.equal(scene.getObjectByName('Courier battery'),caseRoot);
 assert.equal(view.body.getObjectByName('Courier tie'),mark)
});
