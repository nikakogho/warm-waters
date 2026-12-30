import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';

globalThis.location={search:'?city=1&survey=1&mission=baths'};
const {terrain}=await import('../src/world/terrain.js');
const {buildGeo}=await import('../src/world/geo.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const geo=JSON.parse(fs.readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
const river=geo.water.find(w=>w.area&&w.cls==='river').pts;

function build(survey){
 globalThis.location.search='?city=1&mission=baths'+(survey?'&survey=1':'');
 const G=buildGeo(structuredClone(geo));
 Object.assign(G,{geo,ground:G.heightAt,decks:[]});
 const s=new T.Scene(),m=new T.MeshBasicMaterial({side:T.DoubleSide});
 const cols=terrain(G,{terrain:m},s,new Batch(),new Colliders(),river);
 const far=s.getObjectByName('w:far-ground');
 assert.ok(!cols.some(c=>c.geometry.attributes.position===far.geometry.attributes.position));
 return far
}

test('opening river view has no foreground terrain spike at the survey seam',()=>{
 const mesh=build(true);
 // openA2, first gameplay frame, 2560 x 1600. Bed triangles farther
 // down the ray are fine. The artifact was above the surface at -13.2.
 const camera=new T.PerspectiveCamera(75,1.6,.05,1500);
 camera.position.set(-118.7,46.62,21.2);
 camera.quaternion.set(-.029823489959,-.665652591662,-.026640313349,.745189560021);
 camera.updateMatrixWorld();
 const ray=new T.Raycaster();
 for(const x of [936,942,948,954])for(const y of [816,824,832,840,848]){
  ray.setFromCamera(new T.Vector2(x/1280-1,1-y/800),camera);
  const first=ray.intersectObject(mesh)[0];
  assert.ok(!first||first.point.y<=-13.2,'dry ground in river at '+[x,y])
 }
});

test('only the survey hands off the final land row to the backdrop',()=>{
 for(const survey of [false,true]){
  const mesh=build(survey);
  const ground=(x,z)=>new T.Raycaster(new T.Vector3(x,100,z),new T.Vector3(0,-1,0)).intersectObject(mesh).length>0;
  for(let x=312;x<345;x+=5){
   assert.equal(ground(x,-178),!survey);
   assert.equal(ground(x,-173),true)
  }
  assert.equal(ground(308,-178),true)
 }
});
