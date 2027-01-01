// Run via node tools/gpu.mjs tools/test-iveria-views.mjs [label]
// Matched eye-height checks. Movement between floors is tested separately.
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';

const label=process.argv[2]??'iveria';
assert.match(label,/^[a-z0-9_-]+$/i);
const dir='shots/benchmark/'+label;
mkdirSync(dir,{recursive:true});
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'hotel-views',
 args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:320000});
 const r=await p.evaluate(async()=>{
  const g=window.__game,{city,player,story}=g,draw=g.render,shots={},checks=[];
  const s=g.world.uptown.iveria,wait=t=>g.step(t,1/30);
  const shot=async(name,from,to,settle=.46)=>{
   player.teleport(from,Math.atan2(from.x-to.x,from.z-to.z));
   player.pitch=Math.atan2(to.y-from.y-1.56,Math.hypot(to.x-from.x,to.z-from.z));
   wait(settle);
   for(let i=0;i<6;i++)draw(1/30);
   await new Promise(r=>setTimeout(r,85));
   draw(1/30);
   const {calls,triangles}=g.renderer.info.render;
   checks.push({name,offset:player.pos.distanceTo(from),eye:player.eye().toArray(),calls,triangles});
   shots[name]=g.renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1]
  };
  try{
   g.render=()=>{};wait(.3);
   for(const phase of ['roof','scout','power','radios','out'])story.advance(phase);
   wait(6);story.hush();if(!g.weapons.holstered)g.input.tap('holster');wait(1);
   g.ai.update=()=>{};
   for(const [hour,tag] of [[13,'sun'],[23,'night']]){
    city.weather.advance((hour-city.weather.hour+24)%24);
    await shot(tag+'-street',s.approach.clone().addScalar(.04),s.at(0,0,33),1.4);
    await shot(tag+'-facade',s.at(0,34,.08),s.at(0,12,27));
    await shot(tag+'-entrance',s.at(5,23,.08),s.at(0,12,3.4));
    await shot(tag+'-lobby',s.at(4,6,.08),s.at(11,-2,1.9));
    await shot(tag+'-gallery',s.at(0,-3,.08),s.at(-12,4,1.38));
    await shot(tag+'-suite',s.at(-14.5,-.96,64.08),s.at(-17,5,65.3));
    await shot(tag+'-balcony',s.at(-14,9,64.08),s.at(-18.2,4.6,65));
    await shot(tag+'-outlook',s.at(-14,10.45,64.08),s.at(8,178,20));
    await shot(tag+'-roof',s.at(3,4,72.08),s.at(6,8.9,73.35));
    await shot(tag+'-panorama',s.at(21,9,72.08),s.at(146,56,23))
   }
   return {checks,shots,errors:g.errors}
  }finally{g.render=draw}
 });
 for(const [name,image] of Object.entries(r.shots))writeFileSync(dir+'/'+name+'.jpg',Buffer.from(image,'base64'));
 writeFileSync(dir+'/checks.json',JSON.stringify(r.checks,null,2));
 assert.deepEqual(r.errors,[]);
 console.log(label,r.checks.length,'views, displacements',r.checks.filter(c=>c.offset>.45))
}finally{await close()}
