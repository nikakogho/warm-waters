import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Paths} from '../src/ai/paths.js';
import {Nav} from '../src/core/nav.js';
import {thinkCalm} from '../src/ai/calm.js';
import {move} from '../src/ai/move.js';
import {windowVisit} from '../src/city/checkpoint-guard.js';

test('shipped guards can walk from both shoulders to 144 stopped vehicle windows',
 {skip:process.env.WW_DESCENT_NAV!=='1'},async()=>{
 globalThis.location={search:'?mission=stairs&city=1&survey=1&cityMast=0'};
 await import('../src/world/index.js');
 const {buildGeo}=await import('../src/world/geo.js');
 const {Batch,Colliders}=await import('../src/world/batch.js');
 const {buildSurvey}=await import('../src/city/survey.js');
 const G=buildGeo(JSON.parse(readFileSync(new URL('../src/world/geo-data.json',import.meta.url))));
 const B=new Batch(),C=new Colliders(),m=new MeshBasicMaterial(),scene=new Scene();
 const fetch=globalThis.fetch;
 let u;
 try{
  globalThis.fetch=async url=>new Response(readFileSync(url));
  u=await buildSurvey({heightAt:G.heightAt},B,C,{opaque:m,cutout:m,farWall:m},scene)
 }finally{globalThis.fetch=fetch}
 const ph=new Physics();
 ph.build([...u.colliders,...C.build()]);
 const {surveyGrid}=await import('./lib/survey-grid.mjs');
 const {restoreNav}=await import('../src/core/nav-bake.js');
 const file=name=>new URL('../assets/baked/'+name,import.meta.url);
 const nav=new Nav(ph);
 surveyGrid(nav,u);
 const key=JSON.parse(readFileSync(file('nav-index.json'))).survey;
 restoreNav(nav,readFileSync(file(key+'.bin')).subarray(32));

 assert.equal(u.army.gates.length,8);
 const paths=new Paths(nav);
 for(const q of u.army.gates)for(const side of [1,-1])for(const dist of [5,7,10])for(const width of [.44,.92,1.42]){
  const v=p=>new Vector3(p.x,p.y,p.z),home=paths.snap(v(q.guards[side===1?1:0]),new Vector3(),2);
  const e={id:'gate',n:1,state:'post',alive:true,type:'rifleman',chatCd:0,postYaw:0,wait:0,lookT:0,
   home,pos:home.clone(),goal:new Vector3(),eye:new Vector3(),yaw:0,route:[],actor:{root:{rotation:{}},play(){}},
   awareness:0,speed:0,gy:home.y,stagger:0,faceYaw:null};
  const ai={enemies:[e],stats:{},frame:0,enter(e,state){e.state=state},ctx:{physics:ph,nav},paths};
  const body={pos:v(q.at(-dist*side,3.5*side)),kit:{extents:[width]}};
  const visit=windowVisit({ai,world:{groundAt:u.ground}},e,{body},q);
  for(let i=0;i<750&&!visit.ready;i++){
   assert.ok(visit.update(1/60));
   thinkCalm(ai,e,1/60);ai.frame++;paths.update(5);move(ai,e,1/60)
  }
  assert.ok(visit.ready,[key,q.id,side,dist,width,e.pos.distanceTo(visit.goal)].join(' '));
  visit.cancel();paths.clear()
 }
});
