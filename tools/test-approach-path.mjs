// node tools/gpu.mjs tools/test-approach-path.mjs
// Stage earlier receipts, then try nearby walkable grid points at each gate.
// Some sides are cut off. Require a rendered route from at least one approach.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1&auto=1',tag:'approach',args:['--mute-audio','--ww-hidden']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,P=g.player,I=g.input,ch=g.city.chapters,V=g.THREE.Vector3;
  g.setState('playing');g.step(.3);g.render=()=>{};
  if(!g.weapons.holstered)I.tap('holster');g.step(.5);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  const planner=g.nav.path.bind(g.nav),rows=[],probes=[],done=[];
  g.nav.path=(a,b,opts)=>{
   if(opts?.maxNodes!==2048)return planner(a,b,opts);
   const t=performance.now(),r=planner(a,b,opts);probes.push([r?.length||0,performance.now()-t]);return r
  };
  const canvas=document.querySelector('canvas.mini'),ctx=canvas.getContext('2d'),set=ctx.setLineDash.bind(ctx);let dots=0;
  ctx.setLineDash=d=>{if(d[0]===.01)dots++;set(d)};
  for(const id of ['winter','cups','vera','rustaveli','mast']){
   ch.restore({done});
   const goal=ch.locations[0];if(!goal)break;
   const {x,z}=goal;
   for(const a of [0,1.6,3.2,4.8]){
    const q=x+Math.cos(a)*55,r=z+Math.sin(a)*55;
    const node=g.nav.nearest(new V(q,g.world.groundAt(q,r),r),10);if(!node)continue;
    const before=dots;
    P.teleport(new V(node.x,node.y+.08,node.z),Math.atan2(node.x-x,node.z-z));P.pitch=0;
    g.time+=2.1;g.step(.5);
    rows.push([id,a,g.city.target()?.label,P.mode,P.grounded,g.ai.alert,dots-before,probes.length,dots>before?canvas.toDataURL().split(',')[1]:null]);
    if(dots>before)break
   }
   done.push(id)
  }
  return {rows,probes,errors:g.errors}
 });
 mkdirSync('shots/milestones',{recursive:true});
 for(const r of result.rows){const image=r.pop();if(image)writeFileSync('shots/milestones/approach-'+r[0]+'.png',Buffer.from(image,'base64'))}
 console.log(JSON.stringify(result));
 assert.deepEqual(result.errors,[]);
 assert.deepEqual(result.rows.filter(r=>r[6]>0).map(r=>r[0]),['winter','cups','vera','rustaveli','mast']);
 assert.ok(result.probes.length<=result.rows.length,'unnecessary searches while standing still')
}finally{await close()}
