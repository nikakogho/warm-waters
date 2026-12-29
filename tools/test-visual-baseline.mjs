// node tools/gpu.mjs tools/test-visual-baseline.mjs before [--details]
// Repeat with another label after editing. Fresh profile, fixed-step game,
// live actors, then a frozen scene. Compare calls and triangles first.
// Submission timings exclude the game tick and do not measure GPU time.
// Working sets include shared pages. Neither textures nor heap imply VRAM.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const label=process.argv[2]||'baseline';
assert.match(label,/^[a-z0-9][a-z0-9_-]*$/i);
const dir='shots/visual/'+label;
mkdirSync(dir,{recursive:true});
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const report={revision:git('rev-parse','HEAD'),modified:git('status','--porcelain','--','src','assets','desktop').split('\n').filter(Boolean),
 details:process.argv.includes('--details'),quality:'high',renderScale:1,resolution:[1280,720],samples:24,scenes:[]};
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'visual',args:['--mute-audio','--ww-hidden','--force-device-scale-factor=1']});
const shaderErrors=[];
p.on('console',m=>{
 if(m.type()==='error'&&/shader error|validate_status|fragment shader|vertex shader/i.test(m.text()))shaderErrors.push(m.text().slice(0,1200))
});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 await p.exposeFunction('saveView',async row=>{
  await new Promise(resolve=>setTimeout(resolve,200));
  const {png,rssMiB,ids}=await app.evaluate(async({app,BrowserWindow})=>{
   const img=await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true});
   const rssMiB={};
   for(const q of app.getAppMetrics())rssMiB[q.type]=(rssMiB[q.type]||0)+Math.round(q.memory.workingSetSize/1024);
   return {png:img.toPNG().toString('base64'),rssMiB,ids:app.getAppMetrics().map(q=>q.pid)}
  });
  const bytes=Buffer.from(png,'base64');
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],report.resolution);
  writeFileSync(dir+'/'+row.name+'.png',bytes);
  if(row.name==='street-hud')return;
  const mem={};
  if(process.platform==='win32'){
   const sample=JSON.parse(execFileSync('pwsh.exe',['-NoProfile','-File','tools/budget-sample.ps1','-Ids',ids.join(','),'-Count','1'],{windowsHide:true,timeout:40000,encoding:'utf8'}));
   for(const key of ['commit','dedicated','shared'])mem[key]=sample[key]==null?null:Math.round(sample[key]/1048576)
  }
  report.scenes.push({...row,rssMiB,processMiB:mem});
  writeFileSync(dir+'/stats.json',JSON.stringify(report,null,1));
  console.log(row.name,row.calls,row.triangles,row.submitMs,rssMiB)
 });
 await p.evaluate(async ({quality,renderScale,samples,details})=>{
  const g=window.__game,{camera:C,renderer:R,player:P,input:I,world:w,city:c,THREE:{Vector3:V}}=g;
  const check=()=>{if(!g.ready||g.errors.length||g.state!=='playing')throw Error(g.state+' '+g.errors)};
  check();
  Object.assign(g.settings,{quality,renderScale,guide:false});g.bus.emit('settings',g.settings);
  const step=t=>g.step(t,1/30),round=x=>+x.toFixed(3),at=(x,z)=>new V(x,w.groundAt(x,z)+.07,z);
  const draw=g.render,view=C.getObjectByName('viewmodel'),ui=document.querySelector('#ui');
  const gl=R.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
  async function photo(name,from,target,fov){
   check();
   const hud=!from;
   if(ui)ui.style.display=hud?'':'none';
   if(from){C.position.copy(from);C.lookAt(target);C.fov=fov;C.updateProjectionMatrix();if(view)view.visible=false}
   const times=[];
   const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');
   const query=timer&&gl.createQuery();
   for(let j=-16;j<samples;j++){
    if(!j&&query)gl.beginQuery(timer.TIME_ELAPSED_EXT,query);
    const t=performance.now();draw(1/60);
    if(j>=0)times.push(performance.now()-t)
   }
   // One elapsed query across the entire batch avoids per-draw fences.
   // This can include GPU idle time while the host prepares commands.
   let gpuBatchMsPerFrame=null;
   if(query){
    gl.endQuery(timer.TIME_ELAPSED_EXT);gl.flush();
    const ready=()=>gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE);
    const until=performance.now()+1500;
    while(!ready()&&performance.now()<until)await new Promise(r=>setTimeout(r,12));
    if(ready()&&!gl.getParameter(timer.GPU_DISJOINT_EXT)){
     gpuBatchMsPerFrame=round(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6/samples)
    }
    gl.deleteQuery(query)
   }
   times.sort((a,b)=>a-b);
   const {calls,tris}=g.cine.post.scenePass;
   const size=[gl.drawingBufferWidth,gl.drawingBufferHeight];
   if(size.join()!=='1280,720'||!calls||!tris)throw Error('unexpected render '+size+' '+calls);
   await window.saveView({name,hud,position:C.position.toArray().map(round),rotation:C.rotation.toArray().slice(0,3).map(round),
    fov:round(C.fov),calls,triangles:tris,geometries:R.info.memory.geometries,textures:R.info.memory.textures,
    heapMiB:Math.round(performance.memory.usedJSHeapSize/1048576),
    gpuBatchMsPerFrame,submitMs:{median:round(times[samples>>1]),p95:round(times[Math.floor(samples*.95)])},
    adapter:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null});
   // Same frozen frame and camera, only restore the real holstered HUD.
   if(name==='street'&&ui){
    ui.style.display='';
    await window.saveView({name:'street-hud'})
   }
  }
  step(.5);g.render=()=>{};
  g.weapons.give('ak');g.weapons.select('ak');step(7.5);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  step(.7);
  // Never anchor to a live soldier. City activity can change his path.
  P.teleport(at(-1138.331,-1264.317),0);
  if(g.weapons.holstered)I.tap('holster');step(.35);
  P.yaw=-1.547;P.pitch=-.084;step(.1);
  // Align even when atmospheric sway, recoil or a bump displaces the eye.
  C.position.set(-1138.331,38.617,-1264.317);C.rotation.set(-.084,-1.547,0,'YXZ');
  await photo('patrol');
  if(!g.weapons.holstered)I.tap('holster');step(.6);
  c.progression.award('baths:rescue:c0',{xp:5});step(.5);
  const {x,z}=c.fatherRide.locations[0],b=g.vehicles.cars.find(k=>k.id==='square-taxi').body;
  b.place(at(x-1,-338).add(new V(0,.61,0)),-1.52);
  P.teleport(at(x,z+2.35),0);step(1.5);
  const otar=g.scene.getObjectByName('Otar · Cold water').position;
  await photo('neighbour',otar.clone().add(new V(.35,1.58,2.15)),otar.clone().add(new V(0,1.48,0)),43);
  await photo('garden',new V(x+2.5,15.5,-342),new V(x+4,17,-349),55);
  await photo('street',at(x+3.1,-340.8).add(new V(0,1.43,0)),b.pos.clone().add(new V(0,.52,0)),60);
  P.teleport(at(3,78),1);step(1.2);
  await photo('vista',new V(-105,61,54),new V(19,11,-20),54);
  if(details){
   // Keep these additional close views after the original five samples so
   // measuring them cannot warm buffers or stream extra detail into a score.
   P.teleport(at(x,z+2.35),0);step(1.5);
   await photo('portrait',otar.clone().add(new V(.18,1.62,1.19)),otar.clone().add(new V(0,1.54,0)),36);
   await photo('window',new V(x+4,15.96,-341.8),new V(x+7.2,16.44,-345),36)
  }
  check()
 },report);
 assert.deepEqual(shaderErrors,[],'Shader compilation failed: '+shaderErrors.join('\n'))
}finally{await close()}
