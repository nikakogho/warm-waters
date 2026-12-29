// The packed army vehicles (tools/vehicles/build-uaz, build-btr, build-ural), read without a browser.
//   node --no-warnings --test tools/army-models-test.mjs
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
// size: width, height, length of the whole near model, wheels in place
const cars={
 uaz:{by:'hawol',bytes:1.5e6,near:11000,size:[1.91,1.86,3.80],parts:['body','wheel_front','wheel_rear'],hubs:4,maps:3},
 btr:{by:'Coozy',bytes:2e6,near:25000,size:[3.05,4.05,7.64],parts:['body','turret','gun','wheel'],hubs:8,maps:3},
 ural:{by:'Brout',bytes:1.5e6,near:9000,size:[2.94,3.14,7.27],parts:['body','canvas','wheel'],hubs:6,maps:2}};
const near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,`${m}: ${a} is not ${b}`);
const grow=(b,p)=>p.forEach((x,k)=>{b[0][k]=Math.min(b[0][k],x);b[1][k]=Math.max(b[1][k],x)}),empty=()=>[[1e9,1e9,1e9],[-1e9,-1e9,-1e9]];
for(const [name,c] of Object.entries(cars))test(name,async()=>{
 const file=fileURLToPath(new URL(`../assets/vehicles/${name}.glb`,import.meta.url));assert.ok(fs.statSync(file).size<c.bytes,'file size');
 const root=(await io.read(file)).getRoot(),part={};assert.match(root.getAsset().copyright,new RegExp(c.by+'.*CC BY 4\\.0'));
 assert.equal(root.listMaterials().length,1);assert.equal(root.listTextures().length,c.maps);
 for(const t of root.listTextures())assert.deepEqual(t.getSize(),t.getName()==='color'?[2048,2048]:[1024,1024]);
 for(const n of root.listNodes()){const p=n.getMesh().listPrimitives()[0],a=p.getAttribute('POSITION'),at=n.getTranslation(),s=n.getScale()[0],v=[];assert.deepEqual(n.getRotation(),[0,0,0,1]);
  for(let i=0;i<a.getCount();i++)v.push(a.getElement(i,[]).map(x=>x*s));for(const i of p.getIndices().getArray())assert.ok(i<v.length);
  part[n.getName()]={at,v,tris:p.getIndices().getCount()/3,extras:n.getExtras()}}
 assert.deepEqual(Object.keys(part),[...c.parts,'far']);
 const box=empty(),far=empty();let tris=0,hubs=0;
 for(const k of c.parts){const {at,v,extras:{wheels,radius},tris:t}=part[k];tris+=t*(wheels?.length??1);
  if(!wheels){for(const p of v)grow(box,p.map((x,i)=>x+at[i]));continue}
  hubs+=wheels.length;const own=empty();for(const p of v)grow(own,p);
  wheels[0].forEach((x,i)=>near(at[i],x,.001,k+' pivot'));assert.ok(at[0]>0);
  for(const i of [1,2]){near(own[0][i],-radius,.02,k+' round its hub');near(own[1][i],radius,.02,k+' round its hub')}
  for(const h of wheels){near(h[1],radius,.012,k+' on the road');const s=Math.sign(h[0]);assert.ok(wheels.some(o=>Math.abs(o[0]+h[0])<.01&&o[2]===h[2]),'pairs');for(const p of v)grow(box,[s*p[0]+h[0],p[1]+h[1],s*p[2]+h[2]])}}
 assert.equal(hubs,c.hubs);assert.ok(tris<=c.near,'near triangles '+tris);assert.ok(part.far.tris>=1200&&part.far.tris<=2000,'far triangles '+part.far.tris);
 near(box[0][1],0,.02,'road');for(const k of [0,1,2])near(box[1][k]-box[0][k],c.size[k],.04,'size '+k);
 near(box[0][0]+box[1][0],0,.04,'centred x');near(box[0][2]+box[1][2],0,.04,'centred z');
 for(const p of part.far.v)grow(far,p);near(far[0][1],0,.06,'far road');near(far[1][2]-far[0][2],c.size[2],.2,'far length');
 if(name==='btr'){const {at,v,extras}=part.gun,tip=Math.max(...v.map(p=>p[2]));part.turret.at.forEach((x,i)=>near(at[i]-x,extras.inTurret[i],.001,'gun in turret'));
  near(tip,extras.muzzle[2],.005,'muzzle');near(extras.muzzle[0],0,.02,'gun straight ahead');near(part.turret.at[0],0,.001,'ring centred');
  const ring=part.turret.v.filter(p=>p[1]<.05).map(p=>Math.hypot(p[0],p[2]));near(Math.max(...ring),.665,.03,'ring round its pivot')}
});
