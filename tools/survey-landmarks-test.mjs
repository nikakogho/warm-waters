import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
globalThis.location={search:'?city=1&survey=1'};
const {Batch,Colliders}=await import('../src/world/batch.js');
const {buildLandmarks,sites}=await import('../src/city/survey-landmarks.js');
const {makeSurvey}=await import('../src/city/ribbon.js');
const data=JSON.parse(fs.readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const B=new Batch(),C=new Colliders(),survey=makeSurvey(data);
buildLandmarks(null,B,C,null,null,data,{});
test('Royal Bath landmarks keep the asphalt and both shoulders clear',()=>{
 for(const [name,[x,z]] of Object.entries(sites))assert.ok(survey.distance(x,z)>19,name);
 for(const {geometry} of C.build()){
  const pos=geometry.getAttribute('position');
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i);
   const next=i%3===2?i-2:i+1;
   const dx=pos.getX(next)-x,dz=pos.getZ(next)-z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)*2));
   for(let s=0;s<n;s++){
    const d=survey.distance(x+dx*s/n,z+dz*s/n);
    assert.ok(d>14.25,'collider edge near road at '+x+' '+z)
   }
  }
 }
});
test('bounded landmark geometry uses the existing material atlas',()=>{
 let total=0;
 for(const b of B.b.values()){
  const g=B.geometry(b);
  for(const a of [...Object.values(g.attributes),g.index])total+=a.array.byteLength;
  g.dispose()
 }
 console.log({triangles:B.tris(),bytes:total,drawCells:B.b.size});
 assert.ok(total>0&&total<5*1024*1024)
});
