import {open} from './lib/open.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'hotel-doors',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(()=>{
  const g=window.__game,h=g.world.uptown.hotel,P=g.player,I=g.input;
  g.step(.4);const render=g.render;g.render=()=>{};g.ai.update=()=>{};
  const shots=[],walks=[];
  function place(x,z,a=0,b=0){
   P.teleport(h.at(x,z,.26),h.yaw+Math.atan2(x-a,z-b));P.pitch=-.04;g.step(.5)
  }
  function shot(){
   render(.03);shots.push(g.renderer.domElement.toDataURL('image/jpeg',.87).split(',')[1])
  }
  place(0,19);P.pitch=.17;g.step(.2);shot();
  for(const x of [0,-10]){
   place(x,9.5,x,0);I.set('forward',true);g.step(1.57,1/60);I.clear();g.step(.2);
   const entered=h.inside(P.pos.x,P.pos.z);shot();
   I.set('back',true);g.step(2.4,1/60);I.clear();g.step(.2);
   walks.push([entered,!h.inside(P.pos.x,P.pos.z)])
  }
  place(-2,4,-4,0);shot();
  place(-4,-3,-4,-6);P.pitch=-.2;g.step(.3);shot();
  const guards=h.guards.map(q=>{const n=g.nav.nearest(q,2);return n&&Math.hypot(q.x-n.x,q.y-n.y,q.z-n.z)});
  return {walks,shots,guards,errors:g.errors}
 });
 const {shots,...summary}=result;
 console.log(summary);
 shots.forEach((s,i)=>writeFileSync('shots/milestones/hotel-'+i+'.jpg',Buffer.from(s,'base64')));
 assert.deepEqual(summary.errors,[]);
 assert.deepEqual(summary.walks,[[true,true],[true,true]]);
 assert.ok(summary.guards.every(d=>d!=null&&d<1))
}finally{await close()}
