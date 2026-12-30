import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {Batch,Colliders} from '../src/world/batch.js';
import {Physics} from '../src/core/physics.js';
import {buildBaseHall,installVaultGate,prepVaultGate} from '../src/city/base-interior.js';

function build(id,yaw){
 const t={id,district:id,x:-1557,y:17,z:1684,yaw},c=Math.cos(yaw),s=Math.sin(yaw);
 const at=t.at=(x,z,h=0)=>new Vector3(t.x+x*c+z*s,t.y+h,t.z-x*s+z*c);
 const b=new Batch(),C=new Colliders(),G={};
 b.at(t.x,0,t.z,t.yaw,()=>buildBaseHall(b,C,t,G));
 C.box('stone',t.x,t.y-1,t.z,112,1,112,t.yaw);
 const physics=new Physics();physics.build(C.build());
 const g={physics,scene:new Scene(),player:{pos:at(0,3)},world:{materials:{opaque:new MeshBasicMaterial()}}};
 const walk=(from,to)=>{
  const p=at(...from);p.y+=.01;
  const end=at(...to),n=Math.ceil(p.distanceTo(end)/.15);
  const vel=end.clone().sub(p).multiplyScalar(30/n).setY(-.5);
  for(let i=0;i<n;i++)physics.moveCapsule(p,vel.clone(),.36,1.8,1/30);
  return p.distanceTo(end)<.05
 };
 function path(...points){
  for(let i=1;i<points.length;i++)
   assert.ok(walk(points[i-1],points[i]),points[i-1]+' to '+points[i])
 }
 return {t,at,b,C,G,g,physics,walk,path}
}

test('two patrols, three approaches and a sealed floor-to-roof chamber in every district',t=>{
 let total=0,max=0;
 const looks=new Set();
 for(const [k,id] of ['baths','stairs','liberty','rustaveli','vera','mast'].entries()){
  const {b,G,g,physics,at,t:site,path,walk}=build(id,k*.815);
  const primary=b.b.values().next().value;
  looks.add([primary.f[0],...primary.c.subarray(8,11)].join(','));
  total+=b.tris();
  const core=[...b.b].filter(([k])=>k.includes('|0|')).reduce((s,[,buf])=>s+buf.v/2,0);
  max=Math.max(max,core);
  assert.ok(core<1500&&b.tris()<6700,b.tris()+' triangles, '+core+' persistent');
  prepVaultGate(physics,site);
  assert.ok(walk([0,-29],[0,-36]));
  const lock=installVaultGate(g,site);
  assert.equal(lock(false),true);
  path([-11,-27],[11,-27],[11,-46],[-11,-46],[-11,-27]);
  path([-18,-20],[18,-20]);
  path([0,-10],[0,-29]);
  path([-26,-32],[-14,-32],[-14,-36.8]);
  path([16,-23],[16,-20],[0,-20],[0,-29]);
  assert.equal(walk([0,-29],[0,-36]),false);
  assert.equal(physics.lineOfSight(at(0,-29,1.7),at(0,-36,1.7)),false);
  assert.equal(walk([0,-50],[0,-44]),false);
  for(const [x,z] of [[-5,-37],[0,-36],[5,-37]])
   assert.equal(physics.lineOfSight(at(x,z,7),at(x,z,1)),false);
  assert.equal(G.climbs.length,2);
  for(const l of G.climbs){
   assert.ok(Math.abs(l.top.y-l.bottom.y-6)<.001);
   assert.ok(physics.lineOfSight(l.hold.clone().add(new Vector3(0,.5,0)),l.hold.clone().add(new Vector3(0,7,0))));
   assert.ok(physics.raycast(l.top.clone().add(new Vector3(0,.5,0)),new Vector3(0,-1,0),.55))
  }
  path([22.05,-26,6],[16,-24.95,6]);
  assert.equal(lock(true),false);
  path([0,-29],[0,-36],[4,-36],[4,-38])
 }
 assert.equal(looks.size,6);t.diagnostic(JSON.stringify({total,max}))
});

test('a restore in the vault or straddling its gate permits only egress and the gate is lazy',()=>{
 const {g,t,at,walk}=build('stairs',1.2);
 const gate=installVaultGate(g,t);
 g.player.pos=at(400,400);assert.equal(gate(false),true);
 assert.equal(g.scene.children.length,0);
 g.player.pos=at(0,-30.5);assert.equal(gate(false),true);
 assert.ok(!walk([0,-29],[0,-36]));
 assert.equal(g.scene.children.length,1);
 g.player.pos=at(4,-36);assert.equal(gate(false),false);
 assert.ok(walk([0,-36],[0,-29]));
 g.player.pos=at(0,-30.5);assert.equal(gate(false),false);
 g.player.pos=at(0,-29.9);assert.equal(gate(false),true);
 g.player.pos=at(0,-38,6);assert.equal(gate(false),true);
 const restored=installVaultGate(g,t);
 g.player.pos=at(0,-30.5);assert.equal(restored(false),false)
})
