// node tools/gpu.mjs tools/test-line-prints.mjs
// Stage each saved impression for a matched view. Start on the pavement,
// use ordinary movement to the gallery forks and back. No map transitions.
import {controls} from '../src/player/tests/ghost.js';
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='shots/benchmark/gallery-prints'+(process.env.WW_PACKAGED==='1'?'-packaged':'-dev');
mkdirSync(dir,{recursive:true});
const {p,close}=await open({page:'?mission=stairs&city=1&hold=1&auto=1&survey=1',tag:'gallery-prints',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 await p.exposeFunction('postPhoto',(name,data)=>writeFileSync(dir+'/'+name+'.jpg',Buffer.from(data.split(',')[1],'base64')));
 const run=async controls=>{
  const g=window.__game,{player:P,input:I,city:c}=g,sub=g.world.uptown.subsurface;
  const {wait,walk,look}=controls(g),draw=g.render,log=[];
  const mouth=sub.mouths.find(m=>m.id==='collector-north').pos;
  const job=c.underLine.jobs.mosaic,before=job.snapshot();
  const restore=outcome=>job.restore(outcome?{started:true,pieces:3,fitted:true,rubbed:true,outcome}:undefined);
  async function shot(name,x,y,z){
   if(!g.weapons.holstered){I.tap('holster');wait(.65)}
   const eye=P.eye();
   look(x,z,Math.atan2(y-eye.y,Math.hypot(x-eye.x,z-eye.z)));wait(.23);
   for(let i=0;i<6;i++)draw.call(g,1/60);
   const mesh=g.scene.getObjectByName('Gallery route prints');
   if(!mesh)throw Error('No gallery print at '+name);
   log.push({name,at:P.pos.toArray(),outcome:job.snapshot().outcome,posters:mesh.geometry.index.count/12});
   await window.postPhoto(name,g.renderer.domElement.toDataURL('image/jpeg',.94))
  }
  try{
   g.render=()=>{};wait(.4);
   for(const stage of ['roof','scout','power','radios','out'])g.story.advance(stage);
   wait(.65);g.story.hush();
   if(!g.weapons.holstered)I.tap('holster');wait(.45);
   c.weather.advance((13-c.weather.hour+24)%24);
   const start=mouth.clone();start.x-=.84;start.z-=1.48;start.y=g.world.groundAt(start.x,start.z)+.05;
   P.teleport(start,Math.PI);wait(2);if(!g.weapons.holstered)I.tap('holster');wait(1);
   // The weapon mask settles on rendered frames, not simulation ticks.
   g.render=draw;
   try{
    for(let j=0;j<3;j++){
     g.step(1/30,1/30);g.render(1/30);
     await new Promise(done=>setTimeout(done,35))
    }
   }finally{g.render=()=>{}}
   const rescues=P._.move.rescues.length;
   for(const outcome of ['','name','signatures']){
    restore(outcome);await shot(outcome||'before',mouth.x+1.88,mouth.y+1.61,mouth.z+2.21)
   }
   c.weather.advance((23-c.weather.hour+24)%24);
   await shot('night',mouth.x+1.88,mouth.y+1.61,mouth.z+2.21);
   walk(-723,-498);walk(-741,-498);
   await shot('junction',-741,14.95,-496.04);
   walk(-784,-498);walk(-784,-512);walk(-784,-499);
   await shot('exit',-784,11.94,-496.04);
   walk(-784,-498);walk(-741,-498);walk(-741,-573);walk(-789,-573);
   await shot('relay',-790.96,15.4,-573);
   walk(-789,-553);walk(-864,-553);walk(-864,-538);
   walk(-864,-552);await shot('north',-864,12.08,-554.96);
   walk(-864,-553);walk(-789,-553);
   await shot('bend',-787.04,15.08,-553);
   walk(-789,-573);walk(-741,-573);walk(-741,-498);walk(-723,-498);
   await shot('stairs',-721.04,mouth.y-5.9,-498);
   walk(-723,-518);
   return {log,alive:P.alive,at:P.pos.toArray(),rescues:P._.move.rescues.length-rescues,errors:g.errors}
  }finally{I.clear();g.render=draw;job.restore(before)}
 };
 const result=await p.evaluate('('+run+')('+controls+')');
 console.log(result);writeFileSync(dir+'/walk.json',JSON.stringify(result,null,2));
 assert.ok(result.alive&&result.rescues===0);assert.deepEqual(result.errors,[]);
 assert.deepEqual(result.log.slice(0,3).map(q=>q.outcome),['','name','signatures']);
 assert.ok(result.log.every(q=>q.posters===8))
}finally{await close()}
