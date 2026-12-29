import * as T from 'three';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
globalThis.location={search:'?city=1'};
const {Batch,Colliders}=await import('../src/world/batch.js');
const {buildGeo}=await import('../src/world/geo.js');
const {Physics}=await import('../src/core/physics.js');
const {buildRibbon,routeLines,makeSurvey}=await import('../src/city/ribbon.js');
const {streetRepairs,asphaltLight,vergeLight}=await import('../src/city/road-surface.js');
const load=f=>JSON.parse(fs.readFileSync(new URL('../src/world/'+f,import.meta.url)));
const data=load('tbilisi-route.json');
const G=buildGeo(load('geo-data.json')),B=new Batch(),C=new Colliders();
const t=performance.now();
const U=buildRibbon(G,B,C,{},new T.Scene(),data);
const sum=Object.values(C.s).reduce((s,a)=>s+a.length/9,0);
console.log('metre route ms',Math.round(performance.now()-t),'graphics',B.tris(),'physics',sum);
const physics=new Physics();physics.build(C.build());
const ray=(x,y,z)=>physics.raycast(new T.Vector3(x,y+2,z),new T.Vector3(0,-1,0),3);

test('drains and repair seams stay on the asphalt and follow the grade',()=>{
 let quads=0;
 streetRepairs({quad(a,b,c,d){
  quads++;
  for(const [p,q,r] of [[a,b,c],[a,c,d]]){
   assert.ok((q[2]-p[2])*(r[0]-p[0])>(q[0]-p[0])*(r[2]-p[2]),'upward face');
   for(const [x,y,z] of [p,q,r,p.map((v,i)=>(v+q[i]+r[i])/3)]){
    const lift=y-U.ground(x,z);
    assert.ok(lift>.01&&lift<.026,'floating or buried road detail');
    assert.ok(U.kerb(x,z)<9.8,'clear of kerb')
   }
  }
 }},U.lanes,U.ground,U.kerb);
 assert.ok(quads>800&&quads<1340);
 const v=[-1200,42,-1168];
 assert.ok(asphaltLight({v,d:10})<asphaltLight({v,d:7}))
});

test('Betlemi extension continues existing road and joins survey branches',()=>{
 const [main,spur]=routeLines(data);
 assert.deepEqual(main[0],[-405,-180]);
 assert.deepEqual(main.at(-1),data.anchors.vera.xz);
 assert.deepEqual(spur[0],data.anchors.liberty.xz);
 assert.deepEqual(spur.at(-1),data.anchors.funicular.xz);
 assert.ok(main.some(([x,z])=>x===spur[0][0]&&z===spur[0][1]));
 assert.ok(sum<45000,'collision triangle budget');
 assert.ok(B.tris()<115000,'draw triangle budget');
 assert.equal(U.ground(-400,-179),undefined);
 assert.equal(U.ground(-1200,-2100),undefined);
 assert.equal(U.navWhere(-1200,-2100),false);
 for(let x=-425;x<=-384;x+=.25)assert.ok(Math.abs(U.ground(x,-180)-G.heightAt(x,-180))<1e-5);
});
test('every segment matches actual collision across both lanes and the shoulder',()=>{
 let samples=0,peak=0;
 for(const path of U.roads)for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[r,t]=path[i],l=Math.hypot(x-r,z-t);
  for(let k=0;k<l;k+=.5){
   const u=x+(r-x)*k/l,v=z+(t-z)*k/l;
   for(const s of [-11,-6,-1.5,0,1.5,6,11]){
    const a=u+(t-z)*s/l,b=v+(x-r)*s/l;
    if(b>=-180)continue;
    const y=U.ground(a,b),h=ray(a,y,b);
    assert.ok(U.navWhere(a,b));
    assert.ok(Math.abs(h?.point.y-y)<.001,'height at '+[a,b]+' was '+h?.point.y+' expected '+y);
    const grade=Math.sqrt(Math.max(0,1-h.normal.y**2))/h.normal.y;
    assert.ok(grade<.33,'grade '+grade+' at '+[a,b]);peak=Math.max(peak,grade);samples++
   }
  }
 }
 assert.ok(samples>56000);
 console.log('road samples',samples,'peak',peak)
});
test('solid perimeter around Vera, park spur and Rustaveli',()=>{
 const {distance}=makeSurvey(data);
 for(const id of ['vera','funicular','rustaveli']){
  const [x,z]=data.anchors[id].xz;
  for(let angle=0;angle<Math.PI*2;angle+=Math.PI/24){
   const dx=Math.cos(angle),dz=Math.sin(angle);
   let hit;
   for(let i=1;i<=90;i++){
    const xx=x+dx*i,zz=z+dz*i;
    const d=distance(xx,zz);
    if(d<28)continue;
    const start=Math.max(0,i-2);
    hit=physics.raycast(new T.Vector3(x+dx*start,U.ground(x+dx*start,z+dz*start)+1.6,z+dz*start),new T.Vector3(dx,0,dz),4);
    if(hit)break;
    assert.ok(d<38,'open perimeter '+[id,angle])
   }
  }
 }
});

test('the survey leaves Betlemi open, while old campaign colliders stay closed',()=>{
 for(const open of [true,false]){
  const c=new Colliders(),world=new Physics();
  const footprint=[[-496,-180],[-496,164],[119,164],[119,-180]];
  c.walls('stone',footprint,-30,140,...(open?[false]:[]));
  world.build(c.build());
  const hit=world.raycast(new T.Vector3(-405,11,-177),new T.Vector3(0,0,-1),6);
  assert.equal(!!hit,!open);
  assert.ok(world.raycast(new T.Vector3(-493,11,-177),new T.Vector3(-1,0,0),6))
 }
});

test('survey gutters and lawn edges weather continuously across shared vertices',()=>{
 for(let x=-1500;x<0;x+=7){
  const v=[x,15,x/3],sample=(d,lawn=false)=>vergeLight({v,d},lawn);
  assert.ok(sample(10)<sample(12));
  for(const lawn of [false,true]){
   const edge=sample(15,lawn);
   assert.ok(edge>0&&edge<sample(17,lawn));
   assert.equal(edge,vergeLight({v:[...v],d:15},lawn))
  }
 }
});
