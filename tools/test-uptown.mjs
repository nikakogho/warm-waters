// Fast, CPU-only checks. This isolates northern colliders from Old Town geometry.
// Use test-city.mjs for integrated input travel, shot-uptown.mjs for visual checks.
import * as T from 'three';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

globalThis.location={search:'?city=1'};
// Signs are painted at construction time. They have no bearing on collision.
globalThis.document={createElement(){return {getContext(){return {fillRect(){},fillText(){},strokeRect(){}}}}}};
const {MAP}=await import('../src/world/maps/index.js');
const {buildUptown}=await import('../src/city/uptown.js');
const {Batch,Colliders}=await import('../src/world/batch.js');
const {buildGeo}=await import('../src/world/geo.js');
const {Physics}=await import('../src/core/physics.js');
const geo=JSON.parse(fs.readFileSync(new URL('../src/world/geo-data.json',import.meta.url)));
const G=buildGeo(geo),B=new Batch(),C=new Colliders();
Object.assign(G,{decks:[],climbs:[],MAP,scan:{put(){}}});
(await MAP.parts()).prepare(G);
const U=buildUptown(G,B,C,{},new T.Scene());
const physics=new Physics();
physics.build(C.build());
const close=(a,b,label)=>assert.ok(Math.abs(a-b)<.001,label+' expected '+b+' observed '+a);
const ray=(x,y,z,distance)=>physics.raycast(new T.Vector3(x,y,z),new T.Vector3(0,-1,0),distance);
test('shared Old Town edge agrees every quarter metre',()=>{
 assert.ok(MAP.city);
 for(let x=-497;x<=120;x+=.25)close(U.ground(x,-180),G.heightAt(x,-180),'north edge at '+x);
 assert.equal(U.ground(-400,-179),undefined);
});
test('car lanes on every northern road have continuous ground and a traversable grade',()=>{
 let n=0,peak=0;
 for(const path of U.roads)for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[r,t]=path[i],l=Math.hypot(x-r,z-t);
  for(let k=0;k<l;k++){
   const u=x+(r-x)*k/l,v=z+(t-z)*k/l;
   for(const s of [-1.5,0,1.5]){
    const a=u+(t-z)*s/l,b=v+(x-r)*s/l;
    if(b>-180)continue;
    const y=U.ground(a,b),h=ray(a,y+3,b,4);
    close(h?.point.y,y,'road at '+[a,b]);
    const grade=Math.sqrt(Math.max(0,1-h.normal.y**2))/h.normal.y;
    assert.ok(grade<.33,'grade '+grade+' at '+[a,b]);
    peak=Math.max(peak,grade);n++;
   }
  }
 }
 assert.ok(n>7000);
 console.log(n+' road samples, maximum grade '+peak.toFixed(3));
});
test('Nanuli’s street doors and internal ramp have headroom down to the receipt crate',()=>{
 function floor(x,z){
  const y=U.ground(x,z);
  close(ray(x,y+1.9,z,2.1)?.point.y,y,'room at '+[x,z]);
  return y;
 }
 for(let z=-226;z<=-215;z+=.25){floor(-352,z);floor(-358,z)}
 for(let x=-352;x>=-358;x-=.25)floor(x,-215.45);
 for(let z=-215;z<=-212.25;z+=.25)floor(-358,z);
 close(floor(-358,-212.25),7.6,'cellar');close(floor(-352,-216),10,'kitchen');
});
test('western street floors clear all four lot corners at human scale',()=>{
 const west=U.footprints.filter(([x,z])=>x===-383&&z>=-451&&z<=-245);
 assert.equal(west.length,8);
 for(const [x,z,w,d] of west){
  const corners=[-1,1].flatMap(i=>[-1,1].map(j=>U.ground(x+i*w/2,z+j*d/2)));
  const spread=Math.max(...corners)-Math.min(...corners);
  assert.ok(spread<.65,'buried shopfront on '+[x,z]+' spread '+spread);
  const roof=ray(x,95,z,95);
  const height=roof.point.y-Math.max(...corners);
  assert.ok(Math.abs(height/3.28-Math.round(height/3.28))<.02,'nonstandard storey height '+height);
 }
});
test('western pedestrian traverse has a clear central path from street to summit',()=>{
 const path=[[-406,-222],[-420,-222],[-420,-314],[-436,-314]];
 let peak=0,count=0;
 for(let k=1;k<path.length;k++){
  const [a,b]=path[k-1],[u,v]=path[k],d=Math.hypot(u-a,v-b);
  for(let i=0;i<d;i+=.25){
   const x=a+(u-a)*i/d,z=b+(v-b)*i/d,y=U.ground(x,z);
   const hit=ray(x,y+2.1,z,2.5);
   close(hit?.point.y,y,'pedestrian ground at '+[x,z]);
   const grade=Math.sqrt(Math.max(0,1-hit.normal.y**2))/hit.normal.y;
   assert.ok(grade<.42,'steep path section '+[x,z]+' grade '+grade);
   peak=Math.max(peak,grade);count++
  }
 }
 console.log(count+' trail samples, maximum grade '+peak.toFixed(3))
});
test('campaign TV mast lies northwest of Liberty with room for all three ladders',async()=>{
 const {trips}=await import('../src/city/trips.js');
 const {liberty:[lx,lz],mast:[x,z]}=U.locations;
 assert.ok(x<lx&&z<lz);
 const y=U.ground(x,z);
 const climbs=G.climbs.filter(k=>Math.hypot(k.bottom.x-x,k.bottom.z-z)<12);
 assert.equal(climbs.length,3);
 for(const [i,k] of climbs.entries()){
  close(k.bottom.y,y+[0,23,46][i],'ladder bottom');
  close(k.top.y,y+[23,46,70][i],'ladder top');
  for(const p of [k.bottom,k.top]){
   assert.ok(p.x>=-496&&p.x<=-463,'ladder clear of road and edge');
   close(ray(p.x,p.y+2,p.z,2.5)?.point.y,p.y,'ladder deck at '+p.toArray())
  }
 }
 const t=trips.find(t=>t.id==='mast');
 assert.ok(t.x>x+5&&t.x<-462&&Math.abs(t.z-z)<5);
 const clear=(a,b)=>{
  for(let i=0;i<=100;i++){
   const x=a[0]+(b[0]-a[0])*i/100,z=a[1]+(b[1]-a[1])*i/100;
   close(ray(x,y+2,z,2.5)?.point.y,y,'access at '+[x,z])
  }
 };
 clear([-456,t.z],[t.x,t.z]);
 const p=climbs[0].bottom;
 clear([t.x,t.z],[p.x,p.z]);
 for(const [x,z] of [[-446,-305],[-465,-249],[-441,-227],[-465,-311],[-441,-241],[-465,-279],[-449,-231],[-456,-337]])clear([-456,z],[x,z]);
});
test('restore legacy city saves on the same deck without moving current saves',()=>{
 for(const [y,dx,dz] of [[63,3,7.9],[86,6.9,-3],[110,-5.9,-3]]){
  const old=[-456+dx,y,-265+dz],next=U.resumePosition(old);
  assert.deepEqual(next,[-486+dx,y,-315+dz]);
  close(ray(next[0],y+2,next[2],2.5)?.point.y,y,'restored deck');
  assert.equal(U.resumePosition(old,U.layoutVersion),old);
  assert.equal(U.resumePosition(next),next);
 }
 for(const pos of [[-456,40,-265],[-470,63,-265],[-456,46,-265],[-455,40,-338]])assert.equal(U.resumePosition(pos),pos);
 for(const pos of [[-486,40,-315],[-467,40,-340]]){
  assert.deepEqual(U.resumePosition(pos),[-476,40,-311]);
  assert.equal(U.resumePosition(pos,U.layoutVersion),pos);
 }
});
