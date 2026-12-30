// Native active street. Complete The Stairs, place the player by a working
// footway and stage one guard. Normal E, sightline, crowd and credit rules.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir='shots/benchmark/courier-look';
mkdirSync(dir,{recursive:true});
const page='?city=1&survey=1&mission=stairs&auto=1&hold=1',difficulty=process.argv.includes('--difficulty');
const {p,app,close}=await open({page:difficulty?'':page,tag:'courier-look',args:['--ww-hidden','--mute-audio']});
try{
 let titleFailure;
 if(difficulty){
  const {checkDifficulty}=await import('./lib/check-difficulty.mjs');
  try{await checkDifficulty(p,app)}catch(e){titleFailure=e;console.error('Difficulty focus',e)}
  await p.goto(new URL(page,p.url()).href)
 }
 await p.exposeFunction('saveFrame',async id=>{
  const frame=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(94).toString('base64'));
  writeFileSync(dir+'/'+id+'.jpg',Buffer.from(frame,'base64'))
 });
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const result=await p.evaluate(async()=>{
  const g=window.__game,{player:p,city:c,world,ai,input}=g;
  const w=c.life.walkers.find(a=>a.seed===1005);
  const draw=g.render,step=(s=1/30)=>g.step(s,1/30);
  const frames=[];
  try{
   for(let j=0;j<8;j++)step();
   step(.5);
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   if(!g.weapons.holstered)input.tap('holster');
   step(.75);
   if(!g.weapons.holstered)throw Error('holster');
   g.render=()=>{};c.weather.restore({time:16.5});step(.6);g.story.hush();
   const point=(d,side=0)=>{
    const x=w.x+w.dx*d+w.dz*side,z=w.z+w.dz*d-w.dx*side;
    return new g.THREE.Vector3(x,world.groundAt(x,z)+.07,z)
   };
   const d=Math.min(w.phase,2*w.span-w.phase)+(w.phase>w.span?-2:2);
   p.teleport(point(d,-1.76));p.pitch=-.15;
   const face=q=>{p.yaw=Math.atan2(p.pos.x-q.x,p.pos.z-q.z)};
   face(point(d));step(.35);
   const actor=w.actors[0];
   if(!actor)throw Error('walker off shift');
   const at=actor.root.position;
   for(let i=0;i<66&&!/patrol sightings/.test(p.promptText);i++){face(at);step()}
   if(!/patrol sightings/.test(p.promptText))throw Error(JSON.stringify({prompt:p.promptText,d:p.pos.distanceTo(at),fear:w.fear,intel:c.resistance.report('stairs'),alert:ai.alert,mode:p.mode}));
   input.set('interact',true);
   for(let i=0;i<21&&!w.courier;i++){face(at);step()}
   input.clear();
   if(!w.courier)throw Error('not listening '+JSON.stringify({prompt:p.promptText,phase:w.phase,d:p.pos.distanceTo(at),pose:w.pose}));
   // Stage the sentry from the actual stopping point, after nav snapping.
   // Check the ray before picking a spot, never force the civilian's gaze.
   const {clearSight}=await import('/src/city/street-sight.js');
   const eye=at.clone();eye.y+=1.55;
   const chest=pos=>pos.clone().setY(pos.y+1.48);
   const anchor=Math.min(w.phase,2*w.span-w.phase);
   const spot=[4.25,5.25,-4.25,-5.25].map(n=>ai.debug.paths.snap(point(anchor+n),new g.THREE.Vector3(),2))
    .find(v=>v&&v.distanceTo(at)>3.5&&Math.abs(v.y-at.y)<3&&clearSight(g,eye,chest(v)));
   if(!spot)throw Error('No visible sentry site');
   const guard=ai.placePost({id:'courier-probe',type:'rifleman',pos:spot,yaw:Math.atan2(-w.dx,-w.dz),patrol:[]});
   if(!guard)throw Error('unreachable guard');
   const after=c.resistance.report('stairs');
   let sight,focus;
   async function frame(name){
    face(at);step();
    const target=actor.rig.target;
    const angle=Math.atan2(at.x-p.pos.x,at.z-p.pos.z);
    frames.push({name,t:w.courier?.t,pose:w.pose,phase:w.phase,facing:Math.cos(actor.root.rotation.y-angle),
     guard:target&&focus?target.distanceTo(focus):null,postDistance:target?.distanceTo(chest(guard.pos)),
     speed:actor.rig.vf,shopping:actor.rig.shopping});
    for(let i=0;i<4;i++)draw.call(g,1/30);
    await new Promise(resolve=>setTimeout(resolve,140));await window.saveFrame(name)
   }
   step(.73);await frame('listen');
   // Record where the soldier stood at acquisition. A later look should
   // stay there even if the patrol moves on during the next half second.
   for(let i=0;i<20&&w.courier&&!w.courier.glanced;i++)step();
   if(!w.courier?.glanced)throw Error('No street glance');
   const target=actor.rig.target;
   const nearest=ai.enemies.filter(e=>e.alive&&!e.held&&!e.tied&&!e.yielded&&Math.abs(e.pos.y-at.y)<3&&
     e.pos.distanceToSquared(at)>9&&e.pos.distanceToSquared(at)<22**2)
    .sort((a,b)=>at.distanceToSquared(a.pos)-at.distanceToSquared(b.pos))[0];
   if(!nearest)throw Error('No valid soldier at acquisition');
   focus=chest(nearest.pos);
   sight={t:w.courier.t,id:nearest.id,visible:clearSight(g,eye,focus),error:target?.distanceTo(focus),
    target:target?.toArray(),point:focus.toArray(),staged:chest(guard.pos).toArray()};
   step(.4);await frame('glance');
   step(1.2);await frame('resume');
   return {frames,sight,after,cool:c.resistance.snapshot().contactIn,errors:g.errors}
  }finally{g.render=draw}
 });
 console.log(JSON.stringify(result));
 const [listen,glance,resume]=result.frames;
 assert.deepEqual(result.errors,[]);assert.equal(result.after.intel,2);assert.ok(result.cool>=86);
 assert.equal(listen.pose,'listen');assert.ok(listen.facing>.95);
 assert.equal(result.sight.visible,true);
 assert.ok(result.sight.error!=null&&result.sight.error<.05);
 assert.equal(glance.phase,listen.phase);assert.ok(glance.guard!=null&&glance.guard<.05);
 assert.ok(resume.guard===null&&resume.speed>0&&resume.phase!==listen.phase)
 if(titleFailure)throw titleFailure
}finally{await close()}
