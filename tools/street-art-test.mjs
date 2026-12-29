import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,statSync} from 'node:fs';import * as T from 'three';
globalThis.location={search:'?city=1'};
const {Batch,Colliders}=await import('../src/world/batch.js'),{L}=await import('../src/world/textures.js'),{buildFrontage}=await import('../src/city/frontage.js'),{roadHeight,makeSurvey}=await import('../src/city/ribbon.js'),{setStreetArt}=await import('../src/city/street-art.js');
const data=JSON.parse(readFileSync('src/world/tbilisi-route.json')),geo=makeSurvey(data);
function build(){const B=new Batch(),m=new T.MeshBasicMaterial(),scene=new T.Scene();let doors=0;const quad=B.quad;B.quad=function(a,b,c,d,l,...r){if(l===L.door&&c[1]-a[1]>1.9)doors++;return quad.call(this,a,b,c,d,l,...r)};
 return {out:buildFrontage({},B,new Colliders(),{opaque:m,cutout:m,farWall:m},scene,data,{ground:roadHeight}),scene,doors}}
const near=(l,i)=>Math.min(...l.filter((_,j)=>j!==i).map(q=>Math.hypot(q.x-l[i].x,q.z-l[i].z)));
test('without the files every doorway keeps its ordinary door',()=>{setStreetArt(null,null);const r=build();assert.equal(r.out.service.length+r.out.tags.length,0);assert.equal(r.scene.getObjectByName('scanned-door'),undefined)});
test('scanned doors replace ordinary ones, face the street and stand far apart',()=>{
 setStreetArt(null,null);const plain=build().doors,g=new T.PlaneGeometry();setStreetArt({a:g,b:g,material:new T.MeshBasicMaterial()},new T.Texture());const {out,scene,doors}=build();
 console.log('scanned doors',out.service.length,'tags',out.tags.length,'of',plain,'doorways');
 assert.ok(out.service.length>=5);assert.equal(doors+out.service.length,plain);
 out.service.forEach((s,i)=>{assert.ok(near(out.service,i)>=120);assert.ok(Math.abs(Math.hypot(s.nx,s.nz)-1)<1e-6);assert.ok(geo.distance(s.x+s.nx,s.z+s.nz)<geo.distance(s.x,s.z))});
 assert.ok(out.tags.length>=15);out.tags.forEach((s,i)=>assert.ok(near(out.tags,i)>=21));
 const doorsIn=[];scene.traverse(o=>{if(o.name==='scanned-door')doorsIn.push(o)});assert.equal(doorsIn.length,out.service.length);
 const f=new T.Vector3(0,0,1).applyQuaternion(doorsIn[0].quaternion);assert.ok(f.x*out.service[0].nx+f.z*out.service[0].nz>.999)});
test('the picture files stay small',()=>assert.ok(statSync('assets/doors/tbilisi-doors.glb').size+statSync('assets/doors/graffiti.png').size<1.6e6));
