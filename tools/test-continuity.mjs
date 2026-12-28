// Stage the prerequisites, approach the gate with normal movement and force
// victory via game state. The real trip, results UI and reward paths run.
// Optional --memory records snapshots of the Electron process tree on Windows.
import {open} from './lib/open.mjs';
import {operation,returned} from './lib/operation.mjs';
import {execFile} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {promisify} from 'node:util';
import assert from 'node:assert/strict';
const id=process.argv.includes('--vera')?'vera':'cups';
const done=id==='vera'?['winter','cups']:['winter'];
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'continuous',args:['--mute-audio','--ww-hidden']});
const errors=[];
p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
p.on('console',m=>{if(m.type()==='error'||m.text().includes('Chapter stage unavailable'))console.error(m.text().slice(0,400))});
const diagnostic=setInterval(async()=>{
 try{
  const d=await p.evaluate(()=>{
   const g=window.__game,f=document.querySelector('#operation'),c=f?.contentWindow?.__game;
   return [g?.mission?.id,g?.state,g?.city?.chapters.stage?.prepared,f?.dataset.active,c?.mission?.id,c?.state,c?.ready,c?.errors?.length]
  });
  console.log('stage',JSON.stringify(d))
 }catch{/* transitioning */}
},18000);
const sample=async site=>{
 if(!process.argv.includes('--memory'))return;
 const ids=await app.evaluate(({app})=>app.getAppMetrics().map(q=>q.pid));
 const {stdout}=await promisify(execFile)('pwsh.exe',['-NoProfile','-File','tools/budget-sample.ps1','-Ids',ids.join(','),'-Count','1'],{windowsHide:true,timeout:40000});
 const {ws,commit,dedicated,shared}=JSON.parse(stdout);
 const mib=n=>n==null?null:Math.round(n/1048576);
 console.log({site,wsMiB:mib(ws),commitMiB:mib(commit),dedicatedMiB:mib(dedicated),sharedMiB:mib(shared)})
};
try{
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
 const before=await p.evaluate(done=>{
  const g=window.__game,{player:P,input:I,city:c}=g;
  g.step(.1);g.step(.1);g.step(.3);
  if(!g.weapons.holstered)I.tap('holster');g.step(.5);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.story.roaming)throw Error('Roaming was not activated');
  c.chapters.restore({done});
  const v=c.life.traffic[0];
  window.testAnchor={g,city:c,scene:g.scene,world:g.world,nav:g.nav,P,v,href:location.href};
  window.testSizes=()=>{
   const gl=g.renderer.getContext(),post=g.cine.post.composer.readBuffer;
   return {renderer:g.renderer.getSize(new g.THREE.Vector2()).toArray(),
    buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],composer:[post.width,post.height]}
  };
  return {cash:c.progression.cash,errors:g.errors,sizes:testSizes()}
 },done);
 console.log('before',before);assert.deepEqual(before.errors,[]);
 await sample('city');
 const yaw=await p.evaluate(async id=>{
  const g=window.__game,{player:P,input:I}=g;
  const {landing}=await import('/src/city/doorsteps.js');
  const gate=landing(g.world.uptown,id),[x,z]=gate.at(0,2.5);
  P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.08,z),gate.yaw);P.pitch=.01;
  g.step(.55);
  if(!g.city.save())throw Error('Cannot save gate approach');
  return gate.yaw
 },id);
 if(process.argv.includes('--warm')){
  const t=performance.now();
  await p.waitForFunction(id=>window.__game.city.chapters.stage?.prepared===id,id,{timeout:140000,polling:100});
  console.log('prepared in',Math.round(performance.now()-t),'ms');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('ww.city.v1')).chapters.away),null)
 }
 const departure=await p.evaluate(yaw=>{
  const g=window.__game,{player:P,input:I}=g;
  const start=performance.now();
  I.set('forward',true);g.step(1.5,1/60);I.clear();
  return {start,at:P.pos.toArray(),time:g.time,road:g.city.life.traffic[0].s,yaw}
 },yaw);
 const chapter=await operation(p,id);
 const entering=await p.evaluate(s=>{
  const g=window.__game,child=document.querySelector('#operation').contentWindow.__game;
  const froze=g.time;
  g.step(.12);
  return {citySizes:testSizes(),ms:Math.round(performance.now()-s),frozen:g.time===froze,
   live:child.story.checkpoint.key,frames:document.querySelectorAll('#operation').length}
 },departure.start);
 console.log('entered',entering);assert.ok(entering.frozen);
 assert.equal(entering.live,'warm-water-trip-checkpoint:'+id);assert.equal(entering.frames,1);
 await chapter.evaluate(()=>window.__game.step(.4));
 await sample(id);
 const chapterErrors=await chapter.evaluate(()=>{
  const g=window.__game;
  g.startMission('rebel',{skipIntro:true});g.step(.25);g.setState('complete');
  return g.errors
 });
 assert.deepEqual(chapterErrors,[]);
 await chapter.getByRole('button',{name:'Read results'}).click();
 await chapter.getByRole('button',{name:/Return to city/}).click();
 await returned(p);
 const after=await p.evaluate(({at,time,road,yaw,id})=>{
  const {g,city,scene,world,nav,P,v,href}=window.testAnchor;
  const identical=g===window.__game&&city===g.city&&scene===g.scene&&world===g.world&&nav===g.nav&&P===g.player&&v===city.life.traffic[0]&&href===location.href;
  const frozen=g.time===time&&v.s===road;
  const facing=Math.cos(P.yaw-yaw);
  const drift=P.pos.distanceTo(new g.THREE.Vector3(...at));
  g.step(.85);g.step(1.5);
  const s=JSON.parse(localStorage.getItem('ww.city.v1'));
  return {sizes:testSizes(),identical,frozen,facing,drift,state:g.state,cash:city.progression.cash,roaming:g.story.roaming,
   paid:city.progression.claimed('mission:'+id),saved:s.chapters,errors:g.errors}
 },{...departure,id});
 console.log('returned',after);
 assert.ok(after.identical&&after.frozen&&after.roaming&&after.paid);
 assert.equal(after.state,'playing');assert.ok(after.drift<.5&&after.facing<-.98);
 assert.deepEqual(after.sizes,before.sizes);
 await p.waitForTimeout(400); // Let Chromium present the restored WebGL buffer.
 const image=await app.evaluate(async({BrowserWindow})=>{
  const wc=BrowserWindow.getAllWindows()[0].webContents;
  const capture=await Promise.race([
   wc.capturePage(undefined,{stayHidden:true,stayAwake:true}),
   new Promise(resolve=>setTimeout(()=>resolve(null),8000))
  ]);
  if(!capture||capture.isEmpty())throw Error('No return frame captured');
  return capture.resize({width:1280}).toJPEG(92).toString('base64')
 });
 mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/return-'+id+'.jpg',Buffer.from(image,'base64'));
 assert.equal(after.cash,before.cash+210);
 assert.deepEqual(after.saved.done,[...done,id]);assert.equal(after.saved.pending,null);assert.equal(after.saved.away,null);
 assert.deepEqual(after.errors,[]);assert.deepEqual(errors,[]);
 await sample('returned');console.log('PASS continuity')
}finally{clearInterval(diagnostic);await close()}
