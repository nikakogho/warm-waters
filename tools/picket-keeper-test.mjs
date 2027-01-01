// The man who covers the back of a kiosk or a yard in a fight (outpost-plan.js rear, ai/combat.js): what he sees from his station
// in the real survey, that both ways past him stay open to a body, and when he holds and lets go. No soldier's numbers change.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';
import {Physics} from '../src/core/physics.js';import {Motor} from '../src/player/motor.js';import {Batch,Colliders} from '../src/world/batch.js';
import {TYPES,yawTo,wrap} from '../src/ai/types.js';import {assign,thinkCombat,keepsRear} from '../src/ai/combat.js';import {startSearch,thinkSearch} from '../src/ai/calm.js';
globalThis.location={search:'?city=1&survey=1'};
const {buildSurvey}=await import('../src/city/survey.js'),{LAYOUT}=await import('../src/city/outpost-plan.js');
const m=new T.MeshBasicMaterial(),C=new Colliders(),ph=new Physics(),fetch=globalThis.fetch,V=(x,y,z)=>new T.Vector3(x,y,z);
globalThis.fetch=async url=>new Response(await fs.readFile(url));
const u=await buildSurvey({heightAt:()=>8.52},new Batch(),C,{opaque:m,cutout:m,farWall:m},new T.Scene());globalThis.fetch=fetch;ph.build(C.build());
const floor=q=>{const h=ph.raycast(V(q.x,q.y+1.5,q.z),V(0,-1,0),2.6);return h?h.point.y:NaN};
const along=pts=>{const out=[];for(let i=1;i<pts.length;i++){const n=Math.ceil(pts[i-1].distanceTo(pts[i])/.25);for(let k=0;k<n;k++)out.push(pts[i-1].clone().lerp(pts[i],k/n))}return [...out,pts.at(-1).clone()]};
const watched=u.outposts.filter(s=>LAYOUT[s.layout].rear!==undefined);

test('from his station he sees the last steps of the quiet way, and the way round the outside is still partly blind',()=>{
 assert.equal(watched.length,7);
 for(const s of watched){
  const at=s.men[LAYOUT[s.layout].rear].pos,end=s.quiet.at(-1),eye=V(at.x,floor(at)+1.64,at.z),yaw=yawTo(eye,end);
  const sees=q=>Math.abs(wrap(yawTo(eye,q)-yaw))<1.6&&ph.lineOfSight(eye,V(q.x,floor(q)+1.2,q.z));
  assert.ok(sees(end),s.id+' the inside end');
  const all=along(s.quiet),share=all.filter(sees).length/all.length;console.log(s.id,s.layout,'sees',Math.round(share*100)+'%');
  assert.ok(share>.12&&share<.95,s.id+' '+share);
 }
});
test('a body still gets in by both ways while he stands there',()=>{
 const motor=new Motor(ph),walk=(pts)=>{const p=pts[0].clone(),v=V(0,0,0);p.y=floor(p)+.03;motor.grounded=true;
  for(const q of pts.slice(1)){let n=600;while(Math.hypot(q.x-p.x,q.z-p.z)>.25&&n--){const d=Math.hypot(q.x-p.x,q.z-p.z);v.set((q.x-p.x)/d*2.4,motor.grounded?0:v.y-.33,(q.z-p.z)/d*2.4);motor.move(p,v,1.8,1/60)}if(n<0)return null}return p};
 for(const s of watched){
  const man=s.men[LAYOUT[s.layout].rear].pos,clear=pts=>Math.min(...along(pts).map(q=>Math.hypot(q.x-man.x,q.z-man.z)));
  assert.ok(walk(s.front),s.id+' front');assert.ok(walk(s.quiet.slice(0,-1)),s.id+' outside');
  const [a,b]=s.quiet.slice(-2),y=Math.max(floor(a),floor(b)),d=b.clone().sub(a).setY(0);
  // over the low wall: room for a crouched body above it, standing room behind it, and his body is not in the opening
  assert.ok(!ph.raycast(V(a.x,y+1.35,a.z),d.clone().normalize(),d.length()),s.id+' opening');
  assert.ok(motor.fits(V(b.x,floor(b)+.05,b.z),1.78),s.id+' landing');
  assert.ok(clear([a,b])>.8,s.id+' he stands in the opening '+clear([a,b]).toFixed(2));assert.ok(clear(s.front)>.8,s.id+' he stands in the front way')
 }
});

function fight(keeper=true){
 const squad={known:true,t:4,pos:V(0,0,0),vel:V(0,0,0)},moves=[],live={ok:true};
 const enemies=[20,22,24,26].map((z,n)=>({n,id:'m'+n,pos:V(0,0,z),eye:V(0,1.64,z),home:V(0,0,z),goal:V(0,0,z),mem:{pos:V(0,0,0),vel:V(0,0,0),t:4},state:'combat',type:'rifleman',role:null,alive:true,phase:'',st:10,
  reload:0,spotCd:9,flankCd:0,mag:22,stagger:0,busyT:0,pt2:0,health:100,maxHealth:100,wait:3,canShoot:true,sees:0,rate:0,lastSeen:-99,token:0,yaw:0,awareness:1,lookT:9,route:[],actor:{play(){},aimAt(){}}}));
 const A={enemies,alive:4,squad,search:{done:[],center:V(0,0,0)},hides:[],ctx:{world:{},physics:{raycast:()=>null}},D:{flankers:2,searchTime:30},t:10,combatT:5,pullT:4,flankSign:1,spotBudget:0,cover:[],apart:()=>false,los:()=>false,bark(){},enter(e,s){e.state=s},
  paths:{cancel(){},request(e,to){moves.push([e.id,to.clone()])},near:(p,r,o)=>o.copy(p),snap:(p,o)=>(o||V()).copy(p),ok:()=>true}};
 const k=enemies[2];if(keeper)k.rear={at:k.pos.clone(),look:V(3,1.2,26),ok:()=>live.ok};
 return {A,k,enemies,live,moves}
}
test('he neither hunts nor flanks; the others hunt as before, one man fewer at most',()=>{
 const count=f=>f.enemies.filter(e=>e.role==='hunt').length;
 const with_=fight(),without=fight(false);assign(with_.A);assign(without.A);
 assert.equal(with_.k.role,'rear');assert.equal(count(without),3);assert.equal(count(with_),2);
 const near=fight();near.A.squad.t=9;near.enemies[0].sees=1;near.k.flankCd=0;assign(near.A);assert.equal(near.k.role,'rear')
});
test('sight, a close last known place, a wound, a lost crew or a script give him back to the ordinary rules',()=>{
 for(const [why,change] of Object.entries({
  sees:f=>f.k.sees=1,'saw a moment ago':f=>f.k.lastSeen=f.A.t-3,close:f=>f.k.mem.pos.set(0,0,14),fled:f=>f.k.fled=true,crew:f=>f.live.ok=false,script:f=>f.k.script=()=>true,held:f=>f.k.held=true,type:f=>f.k.type='officer'
 })){const f=fight();assign(f.A);assert.equal(f.k.role,'rear');change(f);assert.ok(!keepsRear(f.A,f.k),why);assign(f.A);assert.notEqual(f.k.role,'rear',why)}
});
test('he stands still at his station and may shoot from it',()=>{
 const f=fight();assign(f.A);for(let i=0;i<40;i++){f.A.t+=.11;thinkCombat(f.A,f.k,.11)}
 assert.equal(f.k.role,'rear');assert.ok(f.k.canShoot&&!f.k.crouch&&!f.k.path&&!f.k.waiting);assert.equal(f.moves.length,0)
});
test('in the search after a fight he watches the back way until the others give up; a search from elsewhere takes him along',()=>{
 const f=fight();assign(f.A);startSearch(f.A,V(0,0,0),f.enemies);assert.ok(f.k.watch);assert.ok(!f.enemies[0].watch);
 f.k.lookT=0;thinkSearch(f.A,f.k,.14);assert.ok(Math.abs(wrap(f.k.faceYaw-yawTo(f.k.pos,f.k.rear.look)))<=.61);
 f.k.curious=true;f.k.stim=V(0,0,0);thinkSearch(f.A,f.k,.14);assert.ok(!f.k.curious&&f.k.phase!=='walk','a far noise');
 f.live.ok=false;thinkSearch(f.A,f.k,.14);assert.ok(!f.k.watch,'crew lost');
 const g=fight();for(const e of g.enemies)e.state='post';startSearch(g.A,V(0,0,0),g.enemies);assert.ok(!g.k.watch,'an ordinary street report')
});
test('health, armour, range and fire are what they were',()=>{
 const {health,range,acc,dmg,rate,mag,run}=TYPES.rifleman;assert.deepEqual([health,range,acc,dmg,rate,mag,run],[100,70,.62,11,8,30,4.4]);
 const f=fight(),before=f.enemies.map(e=>[e.health,e.maxHealth,e.type,e.mag]);assign(f.A);thinkCombat(f.A,f.k,.1);assert.deepEqual(f.enemies.map(e=>[e.health,e.maxHealth,e.type,e.mag]),before)
});
