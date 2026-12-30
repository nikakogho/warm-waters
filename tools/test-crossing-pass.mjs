// node tools/gpu.mjs tools/test-crossing-pass.mjs [--sim] [--shot]
// Stage an existing crossing after a gap and a real APC approaching it.
// No actors spawned here, no forced vehicle path or pedestrian reaction.
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const sim=process.argv.includes('--sim');
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1'+(sim?'&sim=1':''),tag:'crossing-pass',args:['--ww-hidden','--mute-audio']});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:300000});
 const shot=!sim&&process.argv.includes('--shot');
 if(shot)await p.exposeFunction('capturePass',async()=>{
  const bytes=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(94).toString('base64'));
  mkdirSync('shots/benchmark',{recursive:true});
  writeFileSync('shots/benchmark/crossing-pass.jpg',Buffer.from(bytes,'base64'))
 });
 const q=await p.evaluate(async shot=>{
  const g=window.__game,{player:p,city:c,story,input}=g;
  if(g.state==='paused')g.setState('playing');
  const step=(n=1)=>{for(let j=0;j<n;j++)g.step(1/30,1/30)};
  for(let i=0;i<8;i++){
   if(g.simOnly&&i<2)g.renderer.info.render.frame++;
   step()
  }
  for(const phase of ['roof','scout','power','radios','out'])story.advance(phase);
  if(!g.weapons.holstered)input.tap('holster');
  step(24);story.hush();c.weather.restore({time:12});
  if(!story.roaming||!g.weapons.holstered)throw Error('Expected holstered roam');
  const {life}=c,w=life.crossings.find(a=>a.seed===1116),apc=life.traffic.find(a=>a.id==='boulevard-apc');
  const x=w.x+4*w.dz,z=w.z-4*w.dx;
  p.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.1,z),Math.atan2(-w.dx,-w.dz));p.pitch=-.1;
  const snap=life.snapshot(),slot=snap.traffic.find(a=>a.id===apc.id);
  slot.s=331.49;slot.speed=10;life.restore(snap);
  const draw=g.render;
  g.render=()=>g.camera.updateWorldMatrix(true,false);
  step(12);
  const a=w.actors[0];if(!a)throw Error('No walker at crossing');
  w.phase=13.4;w.wait=0;
  let min=Infinity,peak=0,observed=false;
  const samples=[];
  for(let n=0;n<110;n++){
   const before=w.phase;step();
   if(a!==w.actors[0]||w.phase<before)throw Error('Walker removed or turned back');
   const speed=(w.phase-before)*30,d=apc.mesh.position.distanceTo(a.root.position);
   if(n===0)observed=g.physics.lineOfSight(a.root.position.clone().add(new g.THREE.Vector3(0,1.5,0)),apc.mesh.position.clone().add(new g.THREE.Vector3(0,1.15,0)));
   min=Math.min(min,d);peak=Math.max(peak,speed);
   if(shot&&n===38){draw(1/30);draw(1/30);await window.capturePass()}
   if(n%15===0)samples.push({n,speed,d,phase:w.phase,s:apc.s})
  }
  return {observed,min,peak,samples,stopped:w.phase===w.span,passed:apc.s>355.49,errors:g.errors}
 },shot);
 console.log(JSON.stringify(q));
 assert.deepEqual([...errors,...q.errors],[]);
 assert.ok(q.observed&&q.passed&&q.stopped&&q.min>4&&Math.abs(q.peak-3.9)<.01);
}finally{await close()}
