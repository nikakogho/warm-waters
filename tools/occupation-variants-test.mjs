import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Batch,Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {buildPrisonYards} from '../src/city/prison-yard.js';
import {prisonSites} from '../src/city/prison-sites.js';
import {prisonDetail} from '../src/city/prison-guards.js';
import {prepBaseGates} from '../src/city/base-yard-gates.js';
import {yawTo,wrap,TYPES} from '../src/ai/types.js';
import {baseSites} from '../src/city/base-sites.js';
import {baseDetail} from '../src/city/base-guards.js';
import {buildBaseYards} from '../src/city/base-yard.js';
import {SITES,LAYOUT} from '../src/city/outpost-plan.js';
import {fortSites} from '../src/city/fort-sites.js';
import {picketRounds,fortRound} from '../src/city/occupation-variants.js';

const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
u.ground=roadHeight;
u.prisons=prisonSites(u);u.bases=baseSites(u);
for(const family of ['prisons','bases'])test(family+' have six different routes with physically clear turns',()=>{
 const C=new Colliders(),ph=new Physics(),base=family==='bases';
 if(base)buildBaseYards(new Batch(),C,u,{});
 else buildPrisonYards(new Batch(),C,u);
 ph.build(C.build());
 const patterns=new Set(),coverage=new Set();
 for(const s of u[family]){
  const detail=base?baseDetail:prisonDetail;
  const men=detail(s,1.45),ids=men.map(m=>m.id);
  assert.equal(new Set(ids).size,base?14:8);
  assert.deepEqual(detail(s,1).map(m=>m.id),ids.slice(0,-1));
  const local=p=>s.local(p.x,p.z).map(Math.round);
  patterns.add(JSON.stringify(men.map(m=>[m.type,...m.patrol.map(local)])));
  // A head-count or reversed route alone is insufficient. At quiet
  // entry, compare the actual sight lines across the service entrance.
  if(base)prepBaseGates(ph,s);
  const target=base?s.at(-38*s.sign,-6,1.1):s.at(-23,28,1.1);
  const observers=men.filter(m=>{
   const eye=m.pos.clone();eye.y+=1.64;
   return Math.abs(wrap(yawTo(eye,target)-m.yaw))<1.25&&eye.distanceTo(target)<TYPES[m.type].range&&ph.lineOfSight(eye,target)
  });
  coverage.add(observers.length);
  if(base){
   const inspector=men.filter(m=>m.inspector);
   assert.equal(inspector.length,1);assert.equal(inspector[0].type,'officer');
   for(const a of men.filter(m=>m.inspector||m.id.endsWith('-relief'))){
    assert.ok(men.every(b=>a===b||a.pos.distanceToSquared(b.pos)>1),a.id+' overlaps a sentry');
    const eye=a.pos.clone();eye.y+=1.64;
    const look=a.patrol[1].clone().sub(a.pos).setLength(3.6).add(eye);
    assert.ok(ph.lineOfSight(eye,look),a.id+' cannot see up his lane')
   }
   assert.deepEqual(men.filter(m=>m.tier).map(m=>m.tier),[1,2,3]);
   assert.equal(men.filter(m=>m.mount).length,1);
  }
  for(const m of men){
   const path=m.patrol.length?m.patrol:[m.pos];
   for(const [i,a] of path.entries()){
    const b=path[(i+1)%path.length],n=1+Math.ceil(a.distanceTo(b)/.25);
    for(let j=0;j<=n;j++){
     const p=a.clone().lerp(b,j/n),[x,z]=local(p);
     const hit=ph.depenetrate(p.clone().setY(p.y+.025),.36,1.87);
     assert.ok(!hit.wall&&!hit.ceil,m.id+' blocked '+[x,z]);
     if(m.tier===1)assert.ok(z>56,m.id);
     if(m.tier===2)assert.ok(z>27&&z<54,m.id);
     if(m.tier===3)assert.ok(z> -31||z< -43||Math.abs(x)>8,m.id)
    }
   }
  }
 }
 assert.equal(patterns.size,6);assert.ok(coverage.size>=2)
});
test('pickets never move a sleeper or lend out the tower position',()=>{
 const jobs=new Set();
 for(const [id,{layout,flip}] of Object.entries(SITES)){
  const P=(x,z)=>new Vector3(flip?-x:x,0,z);
  const men=LAYOUT[layout].men.map(m=>({...m,pos:P(...(m.at||m.seat)),walk:(m.walk||[]).map(p=>P(...p))}));
  const legal=new Set(men[1].walk);
  picketRounds({id,men,P});
  assert.ok(men[1].walk.every(p=>legal.has(p)));
  assert.ok(men.slice(0,4).every(m=>m.type==='rifleman'));
  if(men[4].up)assert.equal(men[4].type,'sniper');
  jobs.add(JSON.stringify([layout,men[0].yaw,men[4].type,men[1].walk]))
 }
 assert.equal(jobs.size,14)
});
test('fort watch rotations stay on the original alarm lane and keep their dismount point',()=>{
 const beats=new Set();
 for(const h of fortSites(u)){
  const lane=fortRound(h);
  assert.equal(lane[0],h.patrol[0]);assert.ok(lane.every(p=>h.patrol.includes(p)));
  beats.add(lane.map(p=>h.patrol.indexOf(p)).join(''))
 }
 assert.equal(beats.size,5)
});
