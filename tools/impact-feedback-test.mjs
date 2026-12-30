import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {Scene,PerspectiveCamera,Vector3 as V} from 'three';
import {createFx} from '../src/weapons/fx.js';
import {createBallistics} from '../src/weapons/ballistics.js';
import {DEFS} from '../src/weapons/defs.js';
import {bind} from '../src/audio/events.js';

const scene=new Scene(),bus=new EventEmitter(),sounds=[],hits=[];
const g={THREE:{Vector3:V},scene,camera:new PerspectiveCamera(),bus,world:{markers:{}},stats:{},physics:{shot:()=>null},ai:{raycast:()=>null}};
const fx=createFx(g,{env:null}),ball=createBallistics(g,{M:{}},fx);
const dec=scene.getObjectByName('weapon-decals'),particles=scene.getObjectByName('weapon-particles').geometry;
const origin=new V(),normal=new V(1,1,1).normalize(),dir=new V(0,0,-1),point=new V(0,0,-5);
bind(g,{engine:{on:true,ear:origin},play(){},playAt:n=>sounds.push(n)});
bus.on('impact',e=>hits.push(e));
const fire=()=>ball.fire(DEFS.crossbow,origin,dir,origin);

test('stone chips, timber splinters and hot metal streaks stay in the shared batch',()=>{
 for(const [surface,count] of [['stone',11],['wood',11],['metal',14]]){
  fx.clear();fx.impact(point,normal,surface);fx.update(0);
  assert.equal(particles.instanceCount,count);
  const {imisc,ipos,ivel}=particles.attributes;
  let sparks=0,fibres=0,long=0,spread=0;
  for(let i=0;i<count;i++){
   const f=imisc.getY(i);
   if(f===7&&imisc.getZ(i)===1)sparks++;
   if(f===8){fibres++;if(ipos.getW(i)>.025)long++}
   const v=new V().fromBufferAttribute(ivel,i);
   if(v.cross(normal).length()>.001)spread++
  }
  assert.ok(spread>1,'no fan on equal-component normals');
  assert.equal(sparks,surface==='metal'?12:0);
  assert.equal(fibres,surface==='wood'?7:0);
  assert.equal(long,surface==='wood'?2:0)
 }
});

test('armour hits and transient puffs cannot leave a floating hole or evict a wall mark',()=>{
 fx.clear();
 for(let i=0;i<dec.instanceMatrix.count;i++)fx.decal(new V(i,0,0),normal,3,.1);
 const before=dec.instanceMatrix.array.slice(),enemy={armor:20,health:100,alive:true};
 g.ai.raycast=()=>({point,enemy,distance:5,part:'body'});
 g.ai.damage=e=>{e.armor-=10;e.health-=5};
 const result=fire();
 assert.equal(result.enemy,enemy);assert.equal(hits.at(-1).surface,'metal');
 assert.equal(sounds.at(-1),'impact_metal');assert.equal(fx.count(),14);
 fx.puffs(point,'wood');
 assert.deepEqual(dec.instanceMatrix.array,before);
 g.ai.raycast=()=>null
});

test('vehicle damage keeps car tags, panels ring, panes and tyres defer to their own effects',()=>{
 for(const [surface,extra,name] of [
  ['car',{},'impact_metal'],['car',{pane:0},null],['car',{wheel:0},null],
  ['stone',{},'impact_stone'],['wood',{},'impact_wood'],['metal',{},'impact_metal']
 ]){
  g.ai.raycast=()=>null;g.physics.shot=()=>({surface,...extra,point,normal,distance:5});
  sounds.length=hits.length=0;fire();
  assert.equal(hits.length,1);assert.equal(hits[0].surface,surface);
  assert.deepEqual(sounds,name?[name]:[])
 }
});

test('a bolt cannot hang in the air when a hit car drives away',()=>{
 g.ai.raycast=()=>null;
 g.physics.shot=()=>({surface:'car',normal,point,distance:.35});
 ball.bolt(DEFS.crossbow,origin,dir,origin);
 ball.update(1/60);
 assert.equal(ball.live.length,0);
 assert.equal(ball.stuck.length,0);
 assert.equal(hits.at(-1).surface,'car')
});
