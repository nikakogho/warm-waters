import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {buildSkyridge} from '../src/city/skyridge.js';
import {quayProfile} from '../src/cine/riverbank.js';

globalThis.location={search:'?city=1&survey=1'};
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){},beginPath(){},arc(){},fill(){}})})};
globalThis.fetch=async url=>new Response(fs.readFileSync(url));
const {createBackdrop}=await import('../src/cine/backdrop.js');
const data=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const uptown={...makeSurvey(data),ground:roadHeight,survey:true};
await buildSkyridge(uptown);
function background(u){
 const scene=new T.Scene();
 createBackdrop({world:{uptown:u,MAP:{city:true}},mission:{id:'baths'}},scene,330,[-190,0]);
 return scene
}
const scene=background(uptown);
const water=scene.getObjectByName('far-water').geometry.attributes.position;
const quay=scene.getObjectByName('avlabari-quay');

test('left bank follows the draped water, including the closing bend',()=>{
 const rows=quayProfile(uptown.skyGround,water);
 assert.deepEqual(rows.map(r=>[r.x,r.z]).filter(([x])=>[386,802,952].includes(x)),
  [[386,-170],[802,-23],[952,193]]);
 for(const [i,r] of rows.entries()){
  if(i)assert.ok(Math.hypot(r.x-rows[i-1].x,r.z-rows[i-1].z)<=10.001);
  assert.ok(r.top>r.y+2&&r.top<r.y+6);
  assert.ok(r.top>=r.land(1)+1);
  assert.ok(r.point(5,0)[0]>=380);
  assert.ok(r.z<0?r.point(5,0)[2]<r.z:r.point(5,0)[0]>r.x)
 }
});

test('one bounded static batch clear of playable city and Metekhi',()=>{
 assert.ok(quay?.isMesh&&!quay.castShadow&&!quay.receiveShadow);
 assert.equal(quay.children.length,0);
 const g=quay.geometry;
 assert.ok(g.attributes.position.count/3<4300);
 let bytes=0;
 for(const a of Object.values(g.attributes)){
  assert.ok(a.array.every(Number.isFinite));
  bytes+=a.array.byteLength
 }
 assert.ok(bytes<235000);
 g.computeBoundingBox();
 assert.ok(g.boundingBox.min.x>380&&g.boundingBox.max.x<985);
 assert.ok(g.boundingBox.min.z>-190&&g.boundingBox.max.z<210)
});

test('compact streets keep the original backdrop',()=>{
 assert.equal(background({}).getObjectByName('avlabari-quay'),undefined)
});

test('the bridge glazing no longer has a second apartment shell',()=>{
 const view=scene.getObjectByName('far-city').geometry.attributes.position;
 for(let i=0;i<view.count;i++){
  const x=view.getX(i),z=view.getZ(i);
  if(x>-268&&x<-162&&Math.abs(z+536)<13&&view.getY(i)>-2)assert.fail('building on the Peace Bridge at '+[x,z])
 }
});
