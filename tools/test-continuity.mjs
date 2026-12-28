// Stage the prerequisites, approach the gate with normal movement and force
// an evacuation plan receipt to check underground map switching.
// Optional --memory records snapshots of the Electron process tree on Windows.
import {open} from './lib/open.mjs';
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
 await p.evaluate(async id=>{
  const g=window.__game,{player:P,input:I}=g;
  const {landing}=await import('/src/city/doorsteps.js');
  const gate=landing(g.world.uptown,id),[x,z]=gate.at(0,2.5);
  P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.08,z),gate.yaw);P.pitch=.01;
  g.step(.55);
  if(!g.city.save())throw Error('Cannot save gate approach');
  return gate.yaw
 },id);
 const state=await p.evaluate(id=>{
  const g=window.__game,{player:P,input:I,city:c}=g,a=window.testAnchor;
  const render=g.render;g.render=()=>{};
  I.set('forward',true);g.step(1.5,1/60);I.clear();g.step(.55);g.render=render;render(1/60);
  const op=id==='vera'?c.chapters.shelter:c.chapters.kitchen;
  return {running:op.running,same:g===a.g&&P===a.P&&g.world===a.world&&g.scene===a.scene&&g.nav===a.nav&&c===a.city&&a.v===c.life.traffic[0]&&location.href===a.href,
   away:c.chapters.snapshot().away,errors:g.errors,sizes:testSizes()}
 },id);
 console.log(id,state);assert.ok(state.running&&state.same&&!state.away);
 assert.deepEqual(state.errors,[]);assert.deepEqual(state.sizes,before.sizes);
 await sample(id);
 if(id==='vera'){
  const status=await p.evaluate(()=>{
   const g=window.__game,ch=g.city.chapters;
   const visible=()=>!!document.querySelector('.campaign-map.on');
   g.input.tap('map');g.step(.25);const locked=!visible();
   ch.restore({...ch.snapshot(),shelter:{running:true,bits:1}});
   g.step(.25);g.input.tap('map');g.step(.3);
   return {locked,title:document.querySelector('.campaign-map.on.below header b')?.textContent,errors:g.errors}
  });
  console.log(status);assert.ok(status.locked);assert.equal(status.title,'Shelter');assert.deepEqual(status.errors,[]);

  await p.evaluate(()=>window.__game.step(.2));await p.waitForTimeout(400);
  const image=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return Promise.race([wc.capturePage(undefined,{stayHidden:true,stayAwake:true}).then(img=>img.isEmpty()?null:img.resize({width:1440}).toJPEG(93).toString('base64')),new Promise(r=>setTimeout(()=>r(null),5000))])
  });
  assert.ok(image);mkdirSync('shots/milestones',{recursive:true});
  writeFileSync('shots/milestones/vera-plan.jpg',Buffer.from(image,'base64'));
  if(process.argv.includes('--resume')){
   const saved=await p.evaluate(()=>{
    const g=window.__game;
    g.input.tap('map');g.step(.2);
    return {ok:g.city.save(),pos:g.player.pos.toArray(),alert:g.ai.alert,ground:g.player.grounded}
   });
   console.log('underground save',saved);assert.ok(saved.ok);
   await p.reload();
   await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});
   const resumed=await p.evaluate(()=>{
    const g=window.__game;g.step(.3);
    const a=g.city.chapters.shelter;
    return {inside:a.inside,plan:a.hasPlan,running:a.running,guards:g.ai.enemies.filter(e=>e.shelterGuard).length,pos:g.player.pos.toArray(),errors:g.errors}
   });
   console.log('resumed',resumed);assert.deepEqual(resumed.errors,[]);
   assert.ok(resumed.inside&&resumed.plan&&resumed.running);assert.equal(resumed.guards,11);
   assert.ok(Math.hypot(...saved.pos.map((n,i)=>n-resumed.pos[i]))<.5)
  }
 }

 assert.deepEqual(errors,[])
}finally{clearInterval(diagnostic);await close()}
