import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Physics} from '../src/core/physics.js';
import {createLineTrain,lineContact} from '../src/city/line-train.js';

const at=(x,z,h=1)=>new T.Vector3(-848+x,9+h,-525+z);
function fixture(x=0,z=3){
 const scene=new T.Scene(),physics=new Physics(),hits=[],events=[],warnings=[];
 const wall=new T.Mesh(new T.BoxGeometry(90,4,.2));
 wall.position.copy(at(0,7,2));wall.userData.surface='brick';
 physics.build([wall]);
 const p={pos:at(x,z,0),alive:true,yaw:0,damage(n,info){hits.push({n,...info});this.alive=false}};
 const g={player:p,state:'playing',scene,physics,ui:{toast:text=>warnings.push(text)}};
 const train=createLineTrain(g,{at},()=>({root:new T.Group(),update(dt,dir,braking,v){events.push({dir,braking,v})},dispose(){}}));
 const step=seconds=>{for(let i=0;i<Math.round(seconds*60);i++)train.update(1/60)};
 return {train,s:train.state,p,g,events,warnings,hits,step}
}
test('whole train passes both ways, local warnings precede and clear behind it',()=>{
 for(const x of [-36,0,36]){
  const {train,s,step,hits,warnings,events}=fixture(x,2);
  for(const d of [1,-1]){
   let warned=0,blocked=0;
   while(s.direction===d&&s.pass<2){
    step(1/60);
    const a=train.crossing(x);
    if(a==='warning')warned++;
    if(a==='blocked')blocked++;
   }
   assert.ok(warned>=292&&warned<=302);assert.ok(blocked>180&&blocked<360);
   assert.ok(events.some(e=>e.dir===d&&e.braking&&e.v<12))
  }
  assert.equal(warnings.length,2);assert.equal(hits.length,0);
  train.dispose()
 }
});
test('a moving body blocks bullets and sight both ways without hiding nearer walls',()=>{
 const {train,s,step,g}=fixture(),ph=g.physics,a=at(0,-4),b=at(0,4),dir=new T.Vector3(0,0,4);
 assert.ok(ph.lineOfSight(a,b));
 step(15);
 assert.ok(s.front>0&&s.tail<0);
 assert.ok(!ph.lineOfSight(a,b)&&!ph.lineOfSight(b,a));
 const hit=ph.shot(a,dir,15,100);
 assert.equal(hit.surface,'metal');assert.ok(Math.abs(hit.distance-2.6)<.01);
 assert.equal(hit.normal.z,-1);
 assert.equal(ph.raycast(a,dir,2),null);assert.equal(ph.raycast(at(0,9),dir.clone().negate(),10).surface,'brick');
 assert.ok(ph.lineOfSight(at(0,-4,4),at(0,4,4)));
 step(8);assert.equal(ph.shot(a,dir,15).surface,'brick');assert.ok(ph.lineOfSight(a,b));
 train.dispose();assert.equal(g.scene.children.length,0)
});
test('sweep catches intersecting paths, not an earlier crossing, overhead or a refuge',()=>{
 const c=(x,z,x2,z2,h=0)=>lineContact(at(x,z,h),at(x2,z2,h),at(0,0,0),-30,-25);
 assert.ok(c(0,0,0,0));assert.ok(c(-3,-3,-3,3));assert.ok(!c(0,0,0,4));assert.ok(!c(0,0,0,0,4));
 assert.ok(!c(0,1.8,0,1.8));assert.ok(!c(0,-2,0,-2))
});
test('track start always allows an escape but waiting is lethal',()=>{
 const {train,step,hits}=fixture(-70,0);step(5.5);assert.deepEqual(hits,[]);step(1);
 assert.equal(hits.length,1);assert.equal(hits[0].type,'train');assert.ok(hits[0].n>500);
 train.dispose()
});
test('pause, teleport and reset do not inherit a moving hazard',()=>{
 const {train,p,s,g,step,hits}=fixture(0,5);
 step(15);assert.ok(g.physics.lineTrain);g.state='paused';step(3);assert.ok(Math.abs(s.time-15)<.001);
 g.state='playing';p.pos.copy(at(0,0,0));step(.2);
 assert.equal(s.phase,'warning');assert.equal(g.physics.lineTrain,undefined);
 for(let i=0;i<90;i++){p.pos.z-=.04;step(1/60)}
 step(15);assert.deepEqual(hits,[]);train.reset();
 assert.equal(g.scene.children.length,0);assert.equal(g.physics.lineTrain,undefined);
 p.pos.copy(at(0,0,20));step(16);assert.ok(!s.active)
});
test('spatial warnings start before entry, pan across listener and release every source',()=>{
 const {train,g,step}=fixture(),sources=[],pans=[];
 const param=(log=[])=>({setTargetAtTime(v){assert.ok(Number.isFinite(v));log.push(v)}});
 const mixer={sfx:{},ac:{currentTime:0,state:'running',
  createOscillator(){const o={frequency:param(),connect(node){return node},start(){},stop(){this.stopped=true}};sources.push(o);return o},
  createGain(){const log=[];sources.at(-1).log=log;return {gain:param(log),connect(){}}},
  createStereoPanner(){return {pan:param(pans),connect(){},disconnect(){}}}
 }};
 g.audio={mixer};g.player.yaw=0;
 for(let i=0;i<420;i++){
  mixer.ac.currentTime=i/20;step(.05);
  if(i===80)assert.ok(sources[2].log.some(v=>v>0)&&sources[3].log.some(v=>v>0));
 }
 assert.ok(Math.min(...pans)<-.9&&Math.max(...pans)>.9);
 assert.ok(sources[1].log.some(v=>v>0));
 train.dispose();assert.ok(sources.every(o=>o.stopped))
});
