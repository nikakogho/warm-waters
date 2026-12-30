import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Scene,MeshBasicMaterial} from 'three';
import {Physics} from '../src/core/physics.js';
import {Batch,Colliders} from '../src/world/batch.js';
import {Nav} from '../src/core/nav.js';
import {Paths} from '../src/ai/paths.js';
import {go,move} from '../src/ai/move.js';
import {installGates} from '../src/city/prison-hall.js';
import {installShutters} from '../src/city/prison-shutters.js';
import {installBaseGates} from '../src/city/base-yard-gates.js';
import {installVaultGate} from '../src/city/base-interior.js';

globalThis.location={search:'?city=1&survey=1&cityMast=0'};
const {buildSurvey}=await import('../src/city/survey.js');
const B=new Batch(),C=new Colliders(),scene=new Scene(),m=new MeshBasicMaterial();
const materials={opaque:m,cutout:m,farWall:m};
const save=globalThis.fetch;
let u;
try{
 globalThis.fetch=async url=>new Response(readFileSync(url));
 u=await buildSurvey({heightAt:()=>8.52},B,C,materials,scene)
}finally{globalThis.fetch=save}
const ph=new Physics();
ph.build(C.build());
for(const [kind,t,entries] of [
 ['base',u.bases.find(t=>t.id==='liberty'),[['outer',0,54,1],['service',-40,54,1],['inner',0,27,1],['vault',0,-31,1],['side',-34,-6,1,true]]],
 ['prison',u.prisons.find(t=>t.id==='liberty'),[['front',0,30,1],['wicket',-23,30,1],['cell',4,-8,-1]]]
]){
 test(kind+' live shutters block riflemen until opened and release their nav links without drift',async()=>{
  if(kind==='base')u.prepBase(ph,t);else u.prepGates(ph,t);
  const nav=new Nav(ph),r=kind==='base'?83:49;
  await nav.build({min:new Vector3(Math.floor(t.x-r),0,Math.floor(t.z-r)),max:new Vector3(Math.ceil(t.x+r),200,Math.ceil(t.z+r))});
  const graph=()=>nav.nodes.map(n=>n.nb.map(([m])=>m.id).join(','));
  const baked=graph();
  const paths=new Paths(nav,[t.at(0,0)]);
  const g={physics:ph,scene,world:{materials,uptown:u},nav,player:{pos:t.at(0,68)},ai:{enemies:[]}};
  let close;
  if(kind==='base'){
   const a=installBaseGates(g,t),b=installVaultGate(g,t);
   close=value=>{a(!value,!value);b(!value)}
  }else{
   const a=installGates(g,t),b=installShutters(g,t);
   close=value=>{a.setVisible(value);b(!value)}
  }
  function run(mode,id,x,z,d,side){
   if(side)x*=t.sign;
   const at=(dist,y=0)=>side?t.at(x+dist*t.sign,z,y):t.at(x,z+dist*d,y);
   const pos=at(1.6);
   const e={n:0,pos,gy:t.y,actor:{root:{rotation:{}}},goal:new Vector3(),speed:0,stagger:0,
    type:'rifleman',faceYaw:null,state:'combat',yaw:0,eye:new Vector3()};
   const A={ctx:g,paths,enemies:[e],stats:{stuck:0}};
   const goal=at(-1.6);
   close(mode!=='open'&&mode!=='stale');
   go(A,e,goal,4.4,{direct:mode==='direct'});
   paths.update(100);
   if(mode==='stale')close(true);
   const blocked=!ph.lineOfSight(at(1,1),at(-1,1));
   assert.equal(blocked,mode!=='open',id+' '+mode+' physical collision');
   for(let i=0;i<60;i++){paths.update(10);A.frame=i;move(A,e,1/30)}
   const out=t.local(pos.x,pos.z);
   const delta=side?(out[0]-x)*t.sign:(out[1]-z)*d;
   assert.ok(blocked?delta>.29:delta<-.7,id+' '+mode+' displacement '+delta);
   paths.cancel(e)
  }
  for(const q of entries)for(const m of ['open','closed','stale','direct','open'])run(m,...q);
  assert.deepEqual(graph(),baked,'edges after re-opening all gates');
  for(const [id,x,z] of entries){
   const a=id==='side'?x*t.sign:x;
   const actor={alive:true,pos:t.at(a,z)};
   const line=()=>ph.lineOfSight(t.at(a+(id==='side'?1:0),z+(id==='side'?0:1),1),t.at(a-(id==='side'?1:0),z-(id==='side'?0:1),1));
   g.ai.enemies=[actor];close(false);close(true);
   assert.ok(line(),id+' must not shut on a soldier');
   actor.pos=t.at(0,68);close(true);
   assert.ok(!line(),id+' should latch when the soldier moves clear')
  }
  close(false);
  assert.deepEqual(graph(),baked,'edges after obstruction');
 });
}
