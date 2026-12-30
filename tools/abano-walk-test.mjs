import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Scene,Vector3} from 'three';
import {readFileSync} from 'node:fs';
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
 run(.2);assert.ok(!a.rig.shopping);assert.equal(a.speed,0);
 const pos=a.root.position;
 assert.ok(Math.hypot(pos.x-w.shop.x,pos.z-w.shop.z)<2);
 assert.ok(Math.cos(a.root.rotation.y-Math.atan2(pos.x-w.shop.x,pos.z-w.shop.z))>.98);
 run(4);
 assert.ok(a.rig.shopping&&a.root.getObjectByName('Laundry tote'));
 assert.ok(!a.root.getObjectByName('Market tote'));
 run(2);assert.ok(a.speed>0);
 waitFor(()=>!a.rig.shopping,28);assert.ok(!a.root.getObjectByName('Laundry tote'));
 g.player.pos.z=-220;run(1);assert.equal(w.actors.length,0)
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
