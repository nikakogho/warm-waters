import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.location={search:'?city=1&survey=1'};
const {makeSurvey,roadHeight}=await import('../src/city/ribbon.js');
const {besideRoad}=await import('../src/cine/backdrop.js');
const {landmarks}=await import('../src/cine/landmarks.js');
const {CITY}=await import('../src/cine/far-data.js');
const {avenueChurch}=await import('../src/city/avenue-church.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const u=makeSurvey(JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
test('no skyline church stands beside a street',()=>{
 const p=landmarks(()=>0,true,true,u.distance).geometry.attributes.position;let near=1e9;
 for(let i=0;i<p.count;i++)near=Math.min(near,u.distance(p.getX(i),p.getZ(i)));
 assert.ok(near>40,'nearest '+near);
 const old=landmarks(()=>0,true,true).geometry.attributes.position;let was=1e9;
 for(let i=0;i<old.count;i++)was=Math.min(was,u.distance(old.getX(i),old.getZ(i)));
 assert.ok(was<10,'the check sees the old fault');
});
test('long far blocks are judged by their walls, not their centre',()=>{
 let caught=0;for(let i=0;i<CITY.length;i+=7){const [x,z,a,b,deg]=CITY.slice(i,i+5);if(u.distance(x,z)>=75&&besideRoad(u.distance,x,z,a,b,deg))caught++}
 console.log('blocks reaching a street:',caught);assert.ok(caught>0&&caught<60);
});
test('the avenue church stands behind the pavement and has walls',()=>{
 const B=new Batch(),C=new Colliders();avenueChurch(B,C,{ground:roadHeight});
 let near=1e9,top=0;for(const b of B.b.values())for(let i=0;i<b.v;i++){near=Math.min(near,u.distance(b.p[i*3],b.p[i*3+2]));top=Math.max(top,b.p[i*3+1])}
 console.log({near:+near.toFixed(1),tris:B.tris(),top:+top.toFixed(1)});
 assert.ok(near>15);assert.ok(B.tris()<6000);assert.ok(C.build().length);
});

test('distant roofs include gables, tile and metal within the old footprint budget',async()=>{
 const {Scene,Matrix4,Vector3,PerspectiveCamera,Raycaster}=await import('three');
 const {buildSkyridge}=await import('../src/city/skyridge.js');
 const {createBackdrop}=await import('../src/cine/backdrop.js');
 const bg=new Scene(),before=globalThis.document,previousFetch=globalThis.fetch;
 const geo=JSON.parse(fs.readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
 const uptown={...u,ground:roadHeight,survey:true};
 try{
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){},strokeRect(){},beginPath(){},arc(){},fill(){}})})};
  globalThis.fetch=async url=>new Response(fs.readFileSync(url));
  await buildSkyridge(uptown);
  createBackdrop({world:{uptown,geo:{geo},MAP:{city:true}},mission:{id:'baths'}},bg,330,[-190,0])
 }finally{globalThis.document=before;globalThis.fetch=previousFetch}
 // Recorded low quay camera. The old coarse water plane intersected
 // these three rays before the skyline only 6–10 m from the camera.
 const camera=new PerspectiveCamera(65,1280/720,.02,6000),ray=new Raycaster();
 camera.position.set(73.3,-7.52,-130.9675);
 camera.quaternion.set(.0451,.1959,-.009,.9795).normalize();
 camera.updateMatrixWorld();bg.updateMatrixWorld(true);
 for(const [x,y] of [[1050,189],[419,286],[813,310]]){
  ray.setFromCamera({x:x/640-1,y:1-y/360},camera);
  assert.equal(ray.intersectObject(bg.getObjectByName('far-water')).length,0)
 }
 const {inside}=await import('../src/world/geo.js');
 const {riverPoly,RIVER_Y}=await import('../src/world/far.js');
 const ring=riverPoly(geo);
 for(let x=-75;x<190;x+=2)for(let z=-250;z< -114;z+=2){
  if(inside(ring,x,z))assert.ok(uptown.skyGround(x,z)<RIVER_Y,'exposed bed at '+x+','+z)
 }
 const gardens=bg.getObjectByName('avlabari-gardens'),west=bg.getObjectByName('foothill-brush');
 assert.equal(gardens.geometry,west.geometry);
 assert.equal(gardens.material,west.material);
 assert.ok(gardens.count>70&&gardens.count*gardens.geometry.attributes.position.count/3<6000);
 const matrix=new Matrix4(),pt=new Vector3();
 for(let i=0;i<gardens.count;i++){
  gardens.getMatrixAt(i,matrix);
  pt.setFromMatrixPosition(matrix);
  const grade=uptown.skyGround(pt.x,pt.z),radius=matrix.elements[5];
  assert.ok(pt.y>grade&&pt.y-radius*.84<grade,'unsupported crown');
  assert.ok(uptown.distance(pt.x,pt.z)>60,'trees on foreground road')
 }
 const {attributes}=bg.getObjectByName('far-city').geometry;
 const {normal,color,aW}=attributes;
 const size=Object.values(attributes).reduce((n,attr)=>n+attr.array.byteLength,0);
 assert.ok(size<7500000&&normal.count/3<70000,'far-city payload '+size+' bytes, '+normal.count/3+' triangles');
 let tile=0,tin=0,gable=0;
 for(let i=0;i<aW.count;i+=3){
  if(aW.getW(i)!==-1)continue;
  const y=normal.getY(i);
  assert.ok(y>=0,'inverted roof');
  if(y===0)gable++;
  else if(y<.99){
   if(color.getX(i)>color.getZ(i)*1.7)tile++;else tin++
  }
 }
 assert.ok(gable>100&&tile>1000&&tin>1000)
});

test('survey eastern hotel renders in front of the detailed hillside from the Baths, east and above',async()=>{
 const {MeshBasicMaterial,Scene,Vector3,Raycaster,PerspectiveCamera}=await import('three');
 const {far,eastBank}=await import('../src/world/far.js');
 const {buildGeo}=await import('../src/world/geo.js');
 const {MAP}=await import('../src/world/maps/index.js');
 const geo=JSON.parse(fs.readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
 const G=buildGeo(geo),scene=new Scene(),m=new MeshBasicMaterial();
 G.geo=geo;
 const [x0,x1,z0,z1]=MAP.play;
 G.play=({c:[x,z]})=>x>=x0&&x<=x1&&z>=z0&&z<=z1;
 far(G,{water:()=>m,opaque:m,cutout:m,farWall:m},scene);
 scene.updateMatrixWorld(true);
 const b=G.blds[468],[x,z]=b.c;
 assert.equal(b.floors,8);
 assert.ok(eastBank(x,z)&&!eastBank(337,-191));
 assert.ok(G.farTris<45000,G.farTris+' foreground triangles');
 // The rifle sightline in test-baths-sight frame 0110. Check the
 // course and basement window on #583 and the lower Mirza Shapi curb.
 const {L}=await import('../src/world/textures.js');
 const ads=new PerspectiveCamera(2*Math.atan(Math.tan(75*Math.PI/360)/1.35)*180/Math.PI,16/9,.02,6000);
 ads.position.set(-22.2,.02,-64.2);ads.rotation.set(.07,-28.07,0,'YXZ');ads.updateMatrixWorld();
 for(const [y,layer,z] of [[457,L.ashlar,203.54],[465,L.window,204.01],[483,L.ashlar,193.35]]){
  const line=new Raycaster();
  line.setFromCamera({x:1000/960-1,y:1-y/540},ads);
  const [hit]=line.intersectObjects(scene.children);
  assert.ok(hit&&Math.abs(hit.point.z-z)<.25,'missing Mirza Shapi relief at row '+y);
  assert.equal(Math.round(hit.object.geometry.attributes.fx.getX(hit.face.a)*255),layer)
 }
 // From the opening overlook, the corners of the cruciform church
 // expose sky between rear-facing roof slopes and the recessed walls.
 const camera=new PerspectiveCamera(75,1.6,.02,6000),ray=new Raycaster();
 camera.position.set(-118.7,46.62,21.2);
 camera.quaternion.set(-.02982349,-.66565259,-.02664031,.74518956).normalize();
 camera.updateMatrixWorld();
 ray.setFromCamera({x:2421/1280-1,y:1-480/800},camera);
 const [soffit]=ray.intersectObjects(scene.children);
 assert.ok(soffit&&soffit.point.distanceTo(new Vector3(176,105,273))<2,'sky gap below church eaves');
 const target=new Vector3(x,G.heightAt(x,z)+19,z);
 for(const p of [[-118.7,46.62,21.2],[310,20,-40],[215,145,-38]]){
  const eye=new Vector3(...p);
  const [hit]=new Raycaster(eye,target.clone().sub(eye).normalize()).intersectObjects(scene.children);
  assert.ok(hit&&Math.abs(hit.point.x-x)<10&&Math.abs(hit.point.z-z)<3);
  if(p[1]>100)assert.ok(hit.point.y>target.y+4,'roof below the mapped eighth floor');
  else assert.match(hit.object.name,/^w:far-wall/)
 }
});
