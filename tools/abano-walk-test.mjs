import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Scene,Vector3} from 'three';
import {readFileSync} from 'node:fs';
import {B} from '../src/actors/bones.js';
import {Bus} from '../src/core/bus.js';
import {streetCrowd} from '../src/city/pedestrians.js';
import {linenWalk,installSurveyLife} from '../src/city/survey-life.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {layout} from '../src/city/survey.js';
function setup(id='stairs',free=true){
 const w=linenWalk();
 const g={bus:new Bus(),scene:new Scene(),mission:{id},story:{roaming:true},state:'playing',
  player:{pos:new Vector3(24,-2,-52),mode:'walk'},vehicles:{cars:[],raycast:()=>null},weapons:{holstered:true,fx:{}},
  city:{weather:{hour:9.5,rainfall:0},territories:{liberated:d=>free&&d==='baths'}},
  world:{groundAt:()=>-2},actors:{spawn:()=>({rig:{},root:new Group(),setMove(v){this.speed=v},play(p){this.pose=p}})}};
 const update=streetCrowd(g,[w]);
 function run(seconds){for(let n=0;n<Math.round(30*seconds);n++)update(1/30,[])}
 function waitFor(test,seconds){
  for(let n=0;n<30*seconds;n++){update(1/30,[]);if(test())return n/30}
  assert.fail('Pedestrian state did not arrive within '+seconds+' seconds')
 }
 return {g,w,run,waitFor}
}
for(const [id,free] of [['stairs',true],['baths',true],['stairs',false]])test('Bathhouse linen round in '+id+' with free='+free,()=>{
 const {g,w,run,waitFor}=setup(id,free);
 g.story.roaming=false;run(2);assert.equal(w.actors.length,0);
 g.story.roaming=true;waitFor(()=>w.browsing,28);
 assert.equal(w.district,'baths');const [a]=w.actors;
 run(.5);assert.ok(!a.rig.shopping);assert.equal(a.speed,0);
 const pos=a.root.position;
 assert.ok(Math.hypot(pos.x-w.shop.x,pos.z-w.shop.z)<2);
 assert.ok(Math.cos(a.root.rotation.y-Math.atan2(pos.x-w.shop.x,pos.z-w.shop.z))>.98);
 run(3.7);
 assert.ok(a.rig.shopping&&a.root.getObjectByName('Laundry tote'));
 assert.ok(!a.root.getObjectByName('Market tote'));
 run(2);assert.ok(a.speed>0);
 waitFor(()=>w.resting,28);run(8);assert.ok(a.rig.shopping&&!w.browsing);assert.equal(a.speed,0);
 g.player.pos.z=-220;run(1);assert.equal(w.actors.length,0);assert.ok(!a.rig.shopping&&!a.rig.linenReach)
});
test('A shot interrupts browsing and the resident leaves without a bag',()=>{
 const {g,w,run,waitFor}=setup();
 waitFor(()=>w.browsing,28);
 g.bus.emit('shot',{by:'enemy',pos:new Vector3(19,-2,-46)});
 run(.3);assert.ok(w.fear>0&&!w.browsing);
 const [a]=w.actors;assert.equal(a.pose,'panic');assert.ok(a.speed>3);
 run(4);assert.ok(!a.rig.shopping)
});
test('Legacy phases stay in their original slots, laundry walk is append-only',()=>{
 const {g}=setup();
 const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
 Object.assign(u,layout(u.roads));g.world={uptown:u,groundAt:roadHeight};
 const life=installSurveyLife(g),saved=life.snapshot(),w=life.walkers.at(-1);
 assert.equal(w.shop.trade,'towels');
 const phases=saved.phases.slice(0,-1).map((_,i)=>.01*(i%30));
 life.restore({...saved,phases});
 assert.deepEqual(life.snapshot().phases,[...phases,6]);
 w.phase=w.span+1;const snap=life.snapshot();w.phase=0;life.restore(snap);
 assert.equal(w.phase,w.span+1)
});
test('Each footway segment avoids building footprints and steep terrain at 10cm intervals',async()=>{
 globalThis.location={search:'?mission=baths&city=1&survey=1'};
 const {buildGeo}=await import('../src/world/geo.js');
 const G=buildGeo(JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url))));
 let last,start=0;
 for(const leg of linenWalk().legs){
  for(let t=start;t<leg.end;t+=.1){
   const x=leg.x+leg.dx*t,z=leg.z+leg.dz*t,y=G.heightAt(x,z);
   assert.ok(Number.isFinite(y)&&!G.bldAt(x,z),[x,y,z].join(','));
   if(last!==undefined)assert.ok(Math.abs(y-last)<.065);
   last=y
  }
  start=leg.end
 }
});
test('One laundry tote is lifted clear of the sill and stays in hand through panic',()=>{
 const {w,g,run,waitFor}=setup();
 waitFor(()=>w.browsing,28);
 const [a]=w.actors;
 g.scene.add(a.root);
 const parcel=g.scene.getObjectByName('Laundry tote'),sill=parcel.position.clone();
 assert.equal(parcel.parent,g.scene);
 parcel.geometry.computeBoundingBox();
 assert.ok(Math.abs(sill.y+parcel.geometry.boundingBox.min.y-(-2+.986))<.002);
 run(1.6);
 assert.ok(!a.rig.shopping&&a.rig.linenReach);
 const grip=new Vector3(-.003,-.071,-.006);
 const wrist=()=>a.root.localToWorld(a.rig.linenReach.clone().add(grip));
 assert.ok(wrist().distanceTo(sill)<.002);
 waitFor(()=>a.rig.shopping,.4);
 assert.equal(parcel.parent,a.root);
 assert.ok(parcel.getWorldPosition(new Vector3()).distanceTo(sill)<.002);
 const poses=new Float32Array(128);
 Object.assign(a.rig,{X:poses,gait:0,phase:0});a.scale=1;
 const pose=()=>{
  a.rig.linenReach.toArray(poses,B.handL*3);
  a.afterPose(a,5);
  const current=parcel.getWorldPosition(new Vector3());
  assert.ok(current.distanceTo(wrist())<.001);return current
 };
 assert.ok(pose().distanceTo(sill)<.003);
 run(.4);assert.ok(pose().y>sill.y+.08);
 run(.6);assert.ok(pose().z<sill.z-.34);
 g.bus.emit('shot',{pos:new Vector3(19,-2,-46),by:'enemy'});run(.25);
 assert.ok(!a.rig.linenReach&&a.rig.shopping&&a.speed>3);
 assert.equal(parcel.parent,a.root);
 const copies=[];g.scene.traverse(m=>{if(m.name==='Laundry tote')copies.push(m)});
 assert.equal(copies.length,1)
});
test('Interrupted reach leaves the same parcel on the counter and returns the pooled rig clean',()=>{
 const {w,g,run,waitFor}=setup();
 waitFor(()=>w.browsing,28);run(1.4);
 const [a]=w.actors,parcel=g.scene.getObjectByName('Laundry tote');
 assert.ok(a.rig.linenReach);
 g.bus.emit('explosion',{pos:new Vector3(18,-2,-46)});run(.2);
 assert.equal(parcel.parent,g.scene);
 assert.ok(!a.rig.shopping&&!a.rig.linenReach&&a.speed>3);
 g.player.pos.z=-200;run(1);assert.equal(parcel.parent,null);
 g.player.pos.z=-52;run(35);
 assert.equal(g.scene.getObjectByName('Laundry tote')||a.root.getObjectByName('Laundry tote'),parcel)
});
