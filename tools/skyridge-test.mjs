import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {buildSkyblocks} from '../src/city/skyblocks.js';
import {buildSkyridge} from '../src/city/skyridge.js';
globalThis.location={search:'?city=1&survey=1'};
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){},beginPath(){},arc(){},fill(){}})})};
globalThis.fetch=async url=>new Response(fs.readFileSync(url));
const {createBackdrop}=await import('../src/cine/backdrop.js');
const data=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const uptown={...makeSurvey(data),ground:roadHeight,survey:true};
await buildSkyridge(uptown);
buildSkyblocks(uptown);
const bg=new THREE.Scene();
createBackdrop({world:{uptown,MAP:{city:true}},mission:{id:'baths'}},bg,330,[-190,0]);
const geom=bg.getObjectByName('survey-relief').geometry;
test('finite indexed relief within budget, aligned with shells and summit',()=>{
 for(const attr of Object.values(geom.attributes))assert.ok(attr.array.every(Number.isFinite));
 assert.ok(geom.index.count/3<70000);
 const trees=bg.getObjectByName('survey-canopy').geometry.index.count/3;
 assert.ok(trees>0&&trees<=12000);
 const p=geom.attributes.position;
 for(let i=0;i<p.count;i+=47){
  const y=uptown.ridge.height(p.getX(i),p.getZ(i));
  if(y!==undefined)assert.ok(Math.abs(y-p.getY(i))<.002);
 }
 assert.ok(uptown.skyGround(-2152,-851)>300);
});
test('keep both shoulders and centre below the survey',()=>{
 let worst=-Infinity,at;
 for(const line of uptown.lines)for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[u,v]=line[i],d=Math.hypot(u-x,v-z);
  for(let s=0;s<d;s+=2)for(const t of [-20,0,20]){
   const a=x+((u-x)*s-(v-z)*t)/d,b=z+((v-z)*s+(u-x)*t)/d;
   const delta=uptown.ridge.height(a,b)-roadHeight(a,b);
   if(delta>worst){worst=delta;at=[a,b]}
  }
 }
 assert.ok(worst<-.5,'highest overlap '+worst+' at '+at);
});
test('control skips the patch and retains fallback height',async()=>{
 globalThis.location.search='?skyridge=0';
 const u={ground:roadHeight};await buildSkyridge(u);
 assert.equal(u.ridge,undefined);assert.equal(u.skyGround(-1300,-800),roadHeight(-1300,-800));
});
test('skyline foundations follow the final blended terrain',()=>{
 const blocks=bg.getObjectByName('skyblocks'),city=bg.getObjectByName('far-city');
 assert.equal(blocks.children.length,uptown.skyblocks.tiles);
 for(const mesh of blocks.children){
  assert.equal(mesh.material,city.material);
  const {position:p,aW:w}=mesh.geometry.attributes;
  for(let i=0;i<w.count;i++){
   const clearance=p.getY(i)-uptown.skyGround(p.getX(i),p.getZ(i));
   if(w.getW(i)<0)assert.ok(clearance>=1.79&&clearance<85,'roof clearance '+clearance);
   else if(w.getY(i)<0)assert.ok(clearance<=-3.99,'exposed footing '+clearance);
  }
 }
});
test('Mtkvari stays above its bed and descends through four city bends',()=>{
 let previous=Infinity;
 for(const [x,z] of [[-1660,-2350],[-1290,-1850],[-300,-1350],[-195,-850]]){
  const level=uptown.ridge.water(x,z,0);
  assert.ok(level<previous);
  assert.ok(level-uptown.skyGround(x,z)>2.5);
  previous=level;
 }
});

test('mast skirts cannot show through the ridge below the playable plateau',async()=>{
 const {mastSite}=await import('../src/city/mast-site.js');
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
 const mast=mastSite();
 mast.group=new THREE.Group();
 const world={uptown:{...makeSurvey(data),mast,ground:roadHeight,survey:true},MAP:{city:true}};
 createBackdrop({world,mission:{id:'stairs'}},scene,330,[-190,0]);
 const skyline=scene.getObjectByName('survey-mast-skyline');
 assert.ok(skyline.geometry.attributes.position.array.every(Number.isFinite));
 const check=(eye,full)=>{
  camera.position.copy(eye);camera.updateMatrixWorld(true);
  scene.onBeforeRender(null,scene,camera);
  assert.equal(mast.group.visible,full);
  assert.equal(skyline.visible,!full)
 };
 // Lower service yard, cable midway, upper station, west walk and high tower.
 check(new THREE.Vector3(-1511,85,-784),false);
 check(new THREE.Vector3(-1830,221,-772),false);
 check(new THREE.Vector3(-2040,335,-745),true);
 check(mast.at(-227,18,.8),true);
 check(mast.at(0,0,160),true);
 check(mast.at(800,0,1),false)
});
