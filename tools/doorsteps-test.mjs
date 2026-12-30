import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {covered,landing,crossed,chapterEntries} from '../src/city/doorsteps.js';
import {makeSurvey} from '../src/city/ribbon.js';
import {Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {returnTrip,cityKey} from '../src/city/trips.js';
globalThis.location={search:'?city=1&survey=1'};
const {layout}=await import('../src/city/survey.js');
const data=JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url)));
const {roads,distance}=makeSurvey(data),u={...layout(roads),roads,ground:()=>2};
test('all three pedestrian gates leave the kerb and centre aisle open',()=>{
 const C=new Colliders(),ph=new Physics();chapterEntries(C,u);ph.build(C.build());
 for(const id of covered){
  const {at,yaw,local}=landing(u,id);
  const vector=new Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  for(const x of [-.5,0,.5]){
   const [a,b]=at(x,0),[i,j]=local({x:a,z:b});
   assert.ok(Math.abs(i-x)+Math.abs(j)<1e-6);
   const hit=ph.raycast(new Vector3(a,3,b),vector,5);
   if(id==='cups')assert.ok(!hit,'The courtyard is open');
   else assert.ok(hit?.distance>3&&hit.distance<3.4,id);
   assert.ok(distance(a,b)>10.7,id);
   assert.ok(distance(...at(x,-3))>13.5,id)
  }
  const [a,b]=at(1.26,0);
  assert.ok(ph.raycast(new Vector3(a,3,b),vector,1)?.distance<1)
 }
});
test('a forward crossing launches once, restoring inside or passing the kerb cannot',()=>{
 assert.equal(crossed([0,-2.1],[0,-2.2]),true);
 for(const [from,to] of [[null,[0,-2.3]],[[0,-2.45],[0,-2.5]],[[0,-2.4],[0,-2]],[[0,1],[0,-2.2]],[[2,-2],[2,-2.25]]]){
  assert.equal(crossed(from,to),false)
 }
});
test('on abort or success face the street without changing city position or equipment',()=>{
 for(const completed of [true,false]){
  let data={survey:true,chapters:{done:['winter'],away:'cups',exitYaw:3.45},checkpoint:{player:{pos:[1,2,3],yaw:.31,pitch:-.27,medkits:2}}};
  const store={getItem:()=>JSON.stringify(data),setItem:(key,value)=>{assert.equal(key,cityKey);data=JSON.parse(value)}};
  assert.ok(returnTrip('cups',completed,store));
  assert.deepEqual(data.checkpoint.player,{pos:[1,2,3],yaw:3.45,pitch:0,medkits:2});
  assert.equal(data.chapters.exitYaw,undefined);
  assert.equal(data.chapters.done.includes('cups'),completed);
  assert.equal(returnTrip('cups',completed,store),false)
 }
});

test('full campaign gate logic guards against accidental launches and an interrupted departure',async()=>{
 const {Bus}=await import('../src/core/bus.js'),{Scene}=await import('three');
 const {installChapters}=await import('../src/city/chapters.js');
 const {trips}=await import('../src/city/trips.js');
 const urls=[],actions=[],notes=[],writes=[],warnings=[];
 globalThis.location={search:'?city=1&survey=1',href:'http://localhost/?city=1&survey=1',replace:url=>urls.push(url)};
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
 const player={mode:'walk',grounded:true,pos:new Vector3(),addInteractable:a=>actions.push(a)};
 let active=false,canSave=true;
 const g={ai:{enemies:[],placePost:()=>null},bus:new Bus(),player,world:{uptown:u,groundAt:u.ground},scene:new Scene(),mission:{id:'stairs'},story:{roaming:true},state:'playing',difficultyId:'rebel',recorder:{busy:false},
  ui:{toast:t=>warnings.push(t),subtitle(){},note:n=>notes.push(n)},city:{activities:{snapshot:()=>({active})},save(){if(canSave)writes.push(ch.snapshot());return canSave}}};
 const ch=installChapters(g);g.bus.emit('reset');
 for(const id of ['winter','mast']){
  ch.restore({done:trips.slice(0,trips.findIndex(q=>q.id===id)).map(q=>q.id)});
  const door=actions.find(q=>q.id===id&&q.kind==='departure');
  player.pos.copy(door.pos);
  active=true;
  assert.equal(door.enabled(),false);
  assert.match(ch.target().prompt,/current request · M → R/);
  door.onUse();assert.equal(warnings.at(-1),ch.target().prompt);
  assert.equal(ch.snapshot().away,null);
  active=false;assert.ok(door.enabled())
 }
 for(const id of covered){
  const t=landing(u,id),step=(b,x=0)=>{const [a,c]=t.at(x,b);player.pos.set(a,t.y,c);ch.update(.033)};
  const notice=actions.find(q=>q.id==='entry-'+id);
  ch.restore({done:[]});assert.ok(notice.enabled());notice.onUse();assert.ok(notes.at(-1).body);
  const restore=()=>ch.restore({done:trips.slice(0,trips.findIndex(q=>q.id===id)).map(q=>q.id)});
  const walk=()=>{step(0);step(-1.93);step(-2.22);step(-2.7)};
  const count=urls.length;restore();assert.equal(notice.enabled(),false);
  player.mode='drive';walk();player.mode='walk';step(-2.25);
  const door=actions.find(q=>q.id===id&&q.kind==='departure');
  // Like the interaction registry, score a copied record. Both ways
  // through the gate should warn before the hold or crossing commits.
  let pressure=2;
  g.city.war={active:true,force:chapter=>{assert.equal(chapter,id);return pressure}};
  const prompt={...door};assert.equal(ch.nextId,id);
  for(const b of [6,4,0,-1.90]){
   step(b,1.8);
   assert.match(ch.target().prompt,/Locks in 2\.0× guards/);
   assert.equal(ch.snapshot().away,null)
  }
  step(0);assert.ok(prompt.enabled());
  assert.match(prompt.text,/Locks in 2\.0× guards/);
  assert.match(ch.target().prompt,/Locks in 2\.0× guards/);
  pressure=1.35;assert.ok(prompt.enabled());assert.match(prompt.text,/Locks in 1\.4×/);
  pressure=1;assert.ok(prompt.enabled());assert.doesNotMatch(prompt.text,/guards/);
  delete g.city.war;
  g.city.prisons={active:true};walk();
  assert.equal(door.enabled(),false);
  assert.match(ch.target().prompt,/prisoner/);
  assert.equal(warnings.at(-1),ch.target().prompt);
  assert.equal(ch.snapshot().away,null);
  g.city.prisons.active=false;
  active=true;walk();
  assert.equal(door.enabled(),false);
  assert.match(ch.target().prompt,/current request · M → R/);
  assert.equal(warnings.at(-1),ch.target().prompt);
  active=false;assert.ok(door.enabled());
  g.recorder.busy=true;walk();g.recorder.busy=false;
  canSave=false;walk();canSave=true;
  assert.equal(ch.snapshot().away,null);
  assert.equal(urls.length,count);
  walk();
  if(id==='rustaveli'){
   assert.equal(urls.length,count);assert.ok(ch.avenue.running);
   assert.ok(writes.at(-1).avenue.running);assert.equal(ch.snapshot().away,null);
   assert.equal(ch.locations.length,2);
   g.story.roaming=false;ch.restore(writes.at(-1));g.story.roaming=true;assert.ok(ch.avenue.running);
   continue
  }
  assert.equal(urls.length,count+1);
  assert.equal(urls.at(-1).searchParams.get('trip'),id);
  assert.equal(writes.at(-1).away,id);assert.equal(writes.at(-1).exitYaw,t.yaw+Math.PI);
  restore();step(-2.34);step(-2.39);assert.equal(urls.length,count+1)
 }
});

test('gate ceilings close the sky and the Vera lintel covers the storefront canopy edge',async()=>{
 const {Mesh,Raycaster}=await import('three');
 const {Batch}=await import('../src/world/batch.js');
 const {streetEntries}=await import('../src/city/street-entries.js');
 const B=new Batch();
 streetEntries(B,u);
 const walls=[...B.b.values()].map(buffer=>new Mesh(B.geometry(buffer)));
 for(const id of covered){
  const {at,y}=landing(u,id);
  const pos=(a,z,h)=>{const [x,b]=at(a,z);return new Vector3(x,h+y,b)};
  for(const depth of [-1.64,-2.63]){
   const up=new Raycaster(pos(0,depth,1.6),new Vector3(0,1,0),0,2);
   assert.ok(up.intersectObjects(walls).length,id)
  }
  if(id!=='vera')continue;
  for(let i=-20;i<=20;i++)for(let j=0;j<6;j++){
   const origin=pos(0,-.3,1.6),end=pos(i*.1,-2.95,2.38+j*.04);
   const ray=new Raycaster(origin,end.clone().sub(origin).normalize(),0,origin.distanceTo(end));
   assert.ok(ray.intersectObjects(walls).length,'Canopy exposed above gate')
  }
 }
});
test('overhead links reach the adjacent surveyed walls without sealing a pavement',async()=>{
 const {buildings}=await import('../src/world/frontage-data.js');
 const {Batch}=await import('../src/world/batch.js');
 const {streetEntries}=await import('../src/city/street-entries.js');
 const B=new Batch();
 streetEntries(B,u);
 const inside=(x,z,p)=>{
  let hit=false;
  for(let i=0;i<p.length;i++){
   const [a,b]=p[i],[c,d]=p[(i+1)%p.length];
   if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))hit=!hit
  }
  return hit
 };
 for(const [id,seed] of [['cups',65417],['rustaveli',18009]]){
  const {local,y}=landing(u,id);
  const [,n,,p]=buildings.find(r=>r[0]===seed);
  let near=0,connected=0;
  for(const b of B.b.values())for(let k=0;k<b.v;k++){
   const x=b.p[k*3],h=b.p[k*3+1]-y,z=b.p[k*3+2],a=local({x,z});
   if(Math.hypot(...a)>21||Math.abs(a[0])<2.75)continue;
   assert.ok(h>3,id+' low attachment '+h);
   near++;
   if(inside(x,z,p)&&h<n*3.2)connected++
  }
  assert.ok(near>0&&connected>0,id+' has no anchor')
 }
});
