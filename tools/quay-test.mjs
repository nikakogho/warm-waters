import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
globalThis.location={search:'?city=1&survey=1&mission=stairs'};
const {buildGeo,inside}=await import('../src/world/geo.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const {riverPoly,RIVER_Y}=await import('../src/world/far.js');
const {bathsBase}=await import('../src/city/base-sites.js');
const {baseGrade}=await import('../src/city/base-grade.js');
const {terrain}=await import('../src/world/terrain.js');
const {installSurveyResume}=await import('../src/city/survey-resume.js');
const {makeSurvey}=await import('../src/city/ribbon.js');
const {layout}=await import('../src/city/survey.js');
const load=s=>JSON.parse(fs.readFileSync(new URL('../src/world/'+s,import.meta.url)));
const geo=load('geo-data.json'),river=riverPoly(geo),G=buildGeo(geo),old=G.H.slice();
const B=new Batch(),C=new Colliders(),scene=new T.Scene(),mat=new T.MeshBasicMaterial({side:T.DoubleSide});
const colliders=terrain(G,{terrain:mat},scene,B,C,river);
B.build(scene,{opaque:mat});
colliders.push(...C.build());for(const m of colliders)m.material=mat;
const {roads}=makeSurvey(load('tbilisi-route.json'));
const u={roads,...layout(roads),quay:G.quay};
installSurveyResume(u);

test('Only the riverbed and base approach beyond the old southern boundary are regraded',()=>{
 let n=0,apron=0;const base=bathsBase();
 for(let j=0;j<G.nz;j++)for(let i=0;i<G.nx;i++){
  const k=G.ix(i,j);
  if(G.H[k]===old[k])continue;
  const x=i-525,z=j-180;
  if(z>=166&&z<=175&&x>=75&&x<115){
   assert.equal(G.H[k],Math.fround(baseGrade(base,x,z,old[k])));
   // Outside the former z=165 boundary the ramp passes between 591 and 528.
   // Some feathered vertices lie under their unrendered interior terrain.
   assert.ok(G.H[k]<old[k]&&G.H[k]>=39,'apron '+x+','+z);
   apron++;continue
  }
  assert.ok(inside(river,x,z)&&G.roadDist(x,z)>0&&!G.bldAt(x,z)&&G.H[k]<RIVER_Y);
  n++
 }
 assert.ok(n>5500);assert.ok(apron>0&&apron<=400);
 for(const b of G.blds.filter(b=>b.id===679))for(const p of b.poly)assert.ok(!G.quay.blocked(...p))
});

test('Metekhi view has open water and a continuous physical quay below the road',()=>{
 const from=new T.Vector3(10,16,-60);
 for(const x of [60,70,80,90,110]){
  const d=new T.Vector3(x,RIVER_Y,-172).sub(from);
  assert.ok(inside(river,x,-172));
  const ray=new T.Raycaster(from,d.clone().normalize(),0,d.length());
  assert.equal(ray.intersectObjects(scene.children).length,0);
  assert.equal(ray.intersectObjects(colliders).length,0)
 }
 const wall=C.build()[0];wall.material=mat;
 for(let x=-45.5;x<119;x++){
  const cut=G.quay.cuts[Math.floor(x)-G.quay.start];
  const p=new T.Vector3(x,G.heightAt(x,cut)+1.2,cut+2);
  const hit=new T.Raycaster(p,new T.Vector3(0,0,-1),0,6).intersectObject(wall);
  assert.ok(hit.length,'parapet gap at '+x)
 }
});

test('old checkpoints in the bed return to firm streets, valid pavement and current saves stay fixed',()=>{
 assert.equal(u.layoutVersion,11);
 for(let x=-45;x<=119;x+=2){
  const pos=[x,G.quay.original(x,-180),-180];
  for(const version of [undefined,4,9,10]){
   const safe=u.resumePosition(pos,version),[a,y,b]=safe;
   assert.ok(!G.quay.blocked(a,b,.35)&&G.roadDist(a,b)<-2&&y>RIVER_Y);
   assert.equal(u.resumePosition(safe,version),safe)
  }
  assert.equal(u.resumePosition(pos,11),pos);
  for(const d of [-8,4,12]){
   const elevated=[x,pos[1]+d,-180];assert.equal(u.resumePosition(elevated,10),elevated)
  }
 }
 for(const pos of [[41,0,-145],[75,-12,-131],[-300,8,-168]])assert.equal(u.resumePosition(pos,10),pos)
});
