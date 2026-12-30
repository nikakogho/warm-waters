import * as T from 'three';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Batch,Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {buildBaseYards,baseYard} from '../src/city/base-yard.js';
import {prepBaseGates,installBaseGates} from '../src/city/base-yard-gates.js';
import {prepVaultGate} from '../src/city/base-interior.js';
import {baseDetail} from '../src/city/base-guards.js';
import {makeSurvey,roadHeight} from '../src/city/ribbon.js';
import {baseSites} from '../src/city/base-sites.js';

test('military yards keep patrols, fire lanes, layered closures and emergency exits clear in every district',()=>{
 const u=makeSurvey(JSON.parse(readFileSync(new URL('../src/world/tbilisi-route.json',import.meta.url))));
 u.ground=roadHeight;
 const sites=baseSites(u),b=new Batch(),C=new Colliders(),ph=new Physics(),G={};
 buildBaseYards(b,C,{bases:sites},G);
 ph.build(C.build());
 assert.equal(sites.length,6);
 for(const t of sites){
  prepBaseGates(ph,t);prepVaultGate(ph,t);
  const box=new Batch(),cc=new Colliders();
  box.at(t.x,0,t.z,t.yaw,()=>baseYard(box,cc,t));
  const persistent=[...box.b].filter(([k])=>k.split('|')[1]==='0').reduce((n,[,v])=>n+v.v/2-v.q,0);
  assert.ok(persistent<1500&&box.tris()<4600);
  assert.ok(Object.values(cc.s).reduce((n,p)=>n+p.length/9,0)<1100);
  for(const v of box.b.values())for(let i=0;i<v.v;i++){
   const [x,y,z]=v.p.subarray(3*i,3*i+3);
   assert.ok(t.inside(x,z,.001)&&y>t.y-.13&&y<t.y+15.2)
  }
  const walk=(p,q=p)=>{
   const n=1+Math.ceil(p.distanceTo(q)/.25);
   for(let i=0;i<=n;i++){
    const a=p.clone().lerp(q,i/n);
    const hit=ph.depenetrate(a.clone().setY(a.y+.025),.36,1.87);
    assert.ok(!hit.wall&&!hit.ceil,t.id+' '+t.local(a.x,a.z))
   }
  };
  for(const m of baseDetail(t,1.45)){
   walk(m.pos);
   if(m.tier===1||m.tier===2)for(let j=1;j<m.patrol.length;j++){
    const eye=k=>m.patrol[k].clone().add(new T.Vector3(0,1.6,0));
    assert.ok(ph.lineOfSight(eye(j-1),eye(j)),m.id+' blocked view along badge walk')
   }
   for(let j=1;j<m.patrol.length;j++)walk(m.patrol[j-1],m.patrol[j])
  }
  for(const [x,z,a,d] of [[0,58,0,-29],[-40,57,-40,-6],[-40,40,40,40],
   [-40*t.sign,-6,27*t.sign,-6],[-27,19,27,19],[-27,-32,-20,-32],[-27,19,-27,-37],[27,19,27,-37]])
   walk(t.at(x,z),t.at(a,d));
  for(const [a,d] of [[[-27,33,1.56],[0,48,1.38]],[[47,48,7.58],[8,40,1.45]],[[-48,-46,7.56],[-40,20,1.45]]])
   assert.ok(ph.lineOfSight(t.at(...a),t.at(...d)));
  // The flank equipment should cut a standing patrol's view to a
  // crouched player. Crossing the same gap upright stays dangerous.
  const [sx,sz]={
   baths:[-40,16],stairs:[40,31],liberty:[-40,28],
   rustaveli:[40,14],vera:[-40,13],mast:[40,22]
  }[t.district];
  const hide=sx+(t.district==='stairs'?4.5:-4.5);
  walk(t.at(hide,sz));
  assert.equal(ph.lineOfSight(t.at(sx,sz,1.6),t.at(hide,sz,1.08)),false,t.id);
  assert.equal(ph.lineOfSight(t.at(sx,sz,1.6),t.at(hide,sz,1.68)),true,t.id);
  const pos=t.at(-5,56),g={player:{pos},physics:ph,world:{materials:{opaque:new T.MeshBasicMaterial()}},
   scene:new T.Scene(),vehicles:{cars:[]}};
  const update=installBaseGates(g,t),cells=[[0,54],[-40,54],[0,27],[-34*t.sign,-6]];
  function pass(i,d){
   const [x,z]=cells[i];
   return i===3?t.at(x-d*t.sign,z,1.1):t.at(x,z+d,1.1)
  }
  function state(a,b,escape=-1){
   update(a,b);
   for(let i=0;i<4;i++){
    const open=escape===i||(i<2?a:b);
    assert.equal(ph.lineOfSight(pass(i,1.5),pass(i,-1.5)),open,t.id+' gate '+i)
   }
  }
  state(false,false);state(true,false);state(true,true);state(false,false);
  for(let i=0;i<4;i++){
   pos.copy(pass(i,.6));state(false,false);
   pos.copy(pass(i,-2));state(false,false,i);
   pos.copy(pass(i,.46));state(false,false,i);
   pos.copy(pass(i,1.4));state(false,false)
  }
  g.player.mode='drive';pos.copy(pass(0,-5.4));state(false,false,0);
  pos.copy(pass(0,-1));state(false,false,0);
  pos.copy(pass(0,7));g.vehicles.cars.push({body:{pos:pass(0,2)}});
  state(false,false,0);
  g.vehicles.cars=[];state(false,false);
  t.powerOff(true);state(true,true);
  assert.ok(g.scene.children.every(m=>!m.visible))
 }
});
