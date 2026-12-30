// node tools/gpu.mjs tools/perf-route.mjs [label] [--reverse] [--ultra] [--scale=0.85] [--1440]
// One native city, one walk repeated. Hidden uncapped rAF intervals include
// gameplay, HUD and GPU backpressure, not physical display presentation.
// RSS includes shared pages. Sample memory after each pass, outside timing.
import {open} from './lib/open.mjs';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
assert(!process.argv.includes('--vsync'),'Hidden synced windows can throttle to 1 Hz');
const reverse=process.argv.includes("--reverse");
const renderScale=Number(process.argv.find(a=>a.startsWith('--scale='))?.split('=')[1]??1);
assert(renderScale>=.5&&renderScale<=1&&Number.isInteger(renderScale*20),'Use a scale from 0.5 to 1 in 0.05 steps');
const label=process.argv[2]||'walk';
assert.match(label,/^[a-z0-9][a-z0-9_-]*$/i);
const dir='shots/perf-route/'+label;
mkdirSync(dir,{recursive:true});
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const report={version:process.env.WW_PACKAGED==='1'?readFileSync('dist/Warm Water/version.txt','utf8').trim():'dev',revision:git('rev-parse','HEAD'),modified:git('status','--porcelain','--','src','assets','desktop'),
 quality:process.argv.includes('--ultra')?'ultra':'high',renderScale,mode:'hidden uncapped native rAF, warm walk, post-pass memory',passes:[]};
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'walk',vsync:false,
 args:['--mute-audio','--ww-hidden','--force-device-scale-factor=1']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'&&/shader error|validate_status|fragment shader|vertex shader/i.test(m.text()))errors.push(m.text().slice(0,500))});
 // CPU seconds for game processes only. Keep counter IPC outside the timed
 // loop. Drop the estimate if a process restarts or counters are absent.
 await p.exposeFunction('sampleCpu',()=>app.evaluate(({app})=>{
  const procs=app.getAppMetrics().sort((a,b)=>a.pid-b.pid);
  return {ids:procs.map(a=>a.pid).join(),seconds:procs.every(a=>Number.isFinite(a.cpu.cumulativeCPUUsage))?
   procs.reduce((n,a)=>n+a.cpu.cumulativeCPUUsage,0):null,t:performance.now()}
 }));
 const resize=size=>app.evaluate(({BrowserWindow},s)=>BrowserWindow.getAllWindows()[0].setContentSize(...s),size);
 await resize([1280,720]);
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 report.route=await p.evaluate(({quality,renderScale})=>{
  const g=window.__game,{world:w,input:i,player:P,renderer:R,THREE:{Vector3:V}}=g;
  const gl=R.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
  Object.assign(g.settings,{quality,renderScale,guide:false});g.bus.emit('settings',g.settings);
  g.step(.5);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  // Wait for the chapter handoff and weapon prewarm before sending the
  // stow input. Otherwise an open-carry response can kill a later pass.
  g.step(.5);
  for(let n=0;n<3&&!g.weapons.holstered;n++){i.tap('holster');g.step(.3)}
  if(!g.weapons.holstered)throw Error('Could not stow weapon before the walk');
  const {service,tags}=w.uptown.frontage;
  const doors=service.slice().sort((a,b)=>Math.hypot(a.x,a.z+340)-Math.hypot(b.x,b.z+340));
  // Walk parallel to a surveyed wall, looking diagonally toward the door.
  // Confirm clearance in simulation first. No transforms during timed play.
  const keys=value=>{i.set('forward',value);i.set('right',value)};
  for(const door of doors.slice(0,8)){
   const {x,z,nx,nz}=door,yaw=Math.atan2(nx,nz)-Math.PI/4;
   const start=new V(x+4*nx-15*nz,0,z+4*nz+15*nx);
   start.y=w.groundAt(start.x,start.z)+.08;
   const reset=()=>{P.teleport(start.clone(),yaw);P.pitch=-.065;g.step(.3)};
   const along=()=>nz*(P.pos.x-start.x)-nx*(P.pos.z-start.z);
   const drift=()=>nx*(P.pos.x-start.x)+nz*(P.pos.z-start.z);
   reset();keys(true);g.step(4.6);keys(false);
   if(along()<18||Math.abs(drift())>.6)continue;
   const mesh=g.scene.getObjectsByProperty('name','scanned-door').find(m=>Math.hypot(m.position.x-x,m.position.z-z)<.05);
   if(!mesh)throw Error('Missing scanned door');
   let seen=0;
   const old=mesh.onAfterRender;
   mesh.onAfterRender=function(r,scene,camera,...args){
    if(camera===g.camera)seen++;
    old.call(this,r,scene,camera,...args)
   };
   const frame=()=>new Promise(requestAnimationFrame);
   window.walk=async()=>{
    reset();g.hold=false;
    let since=performance.now();
    do{await frame()}while(performance.now()-since<1600);
    const samples=[],pos=()=>P.pos.toArray().map(v=>+v.toFixed(2)),from=pos();
    const before=await window.sampleCpu();
    await frame();
    seen=0;keys(true);
    let last=performance.now();since=last;
    while(along()<18&&last-since<14000){
     await frame();
     const now=performance.now(),{calls,tris}=g.cine.post.scenePass;
     samples.push([+(now-last).toFixed(2),calls,tris]);last=now
    }
    keys(false);g.hold=true;
    const after=await window.sampleCpu();
    const cpuCores=before.ids===after.ids&&before.seconds!=null&&after.seconds!=null?
     +((after.seconds-before.seconds)*1000/(after.t-before.t)).toFixed(2):null;
    if(g.state!=='playing'||g.errors.length||g.cine.post.quality!==quality)throw Error(JSON.stringify({state:g.state,errors:g.errors,quality:g.cine.post.quality,hp:P.health,weaponStowed:g.weapons.holstered,alert:g.ai.alert,reason:g.story.failReason}));
    return {cpuCores,viewport:[innerWidth,innerHeight],size:[gl.drawingBufferWidth,gl.drawingBufferHeight],from,to:pos(),metres:+along().toFixed(2),
     drift:+drift().toFixed(2),doorDraws:seen,samples}
   };
   return {door,service:service.length,tags:tags.length,adapter:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)}
  }
  throw Error('No clear surveyed route')
 },report);
 console.log(report.route);
 const sizes=process.argv.includes("--1440")?[[2560,1440]]:[[1280,720],[1920,1080],[2560,1440]];
 for(const size of reverse?sizes.reverse():sizes){
  await resize(size);
  // Some desktop configurations constrain the hidden window to the monitor.
  // In that case match the full 3D buffer and report the actual HUD viewport.
  await p.evaluate(async([w,h])=>{
   await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
   if(innerWidth!==w||innerHeight!==h){
    const g=window.__game;g.renderer.setSize(w,h,false);g.camera.aspect=w/h;g.camera.updateProjectionMatrix();g.bus.emit('resize',{w,h})
   }
  },size);
  const row=await p.evaluate(()=>window.walk());
  const {samples,...info}=row,n=samples.length;
  const times=samples.map(s=>s[0]).sort((a,b)=>a-b);
  const pct=q=>times[Math.ceil(q*n)-1];
  const elapsed=times.reduce((a,b)=>a+b,0);
  Object.assign(info,{frames:n,fps:+(1000*n/elapsed).toFixed(1),ms:{median:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1)},
   over33:times.filter(t=>t>1000/30).length,over50:times.filter(t=>t>50).length,over100:times.filter(t=>t>100).length,
   maxCalls:Math.max(...samples.map(s=>s[1])),maxTriangles:Math.max(...samples.map(s=>s[2]))});
  console.log(info);
  assert.deepEqual(errors,[]);
  info.target=size;
  assert.deepEqual(info.size,size.map(v=>Math.floor(v*renderScale)));
  assert.ok(info.metres>=18&&Math.abs(info.drift)<.75&&info.doorDraws>0,'Blocked walk or missing door');
  if(process.platform==='win32'){
   const ids=await app.evaluate(({app})=>app.getAppMetrics().map(q=>q.pid));
   const mem=JSON.parse(execFileSync('pwsh.exe',['-NoProfile','-File','tools/budget-sample.ps1','-Ids',ids.join(','),'-Count','1'],{windowsHide:true,timeout:40000,encoding:'utf8'}));
   info.processMiB=Object.fromEntries(['ws','commit','dedicated','shared'].map(k=>[k,mem[k]==null?null:Math.round(mem[k]/1048576)]));
   console.log(info.processMiB)
  }
  report.passes.push({...info,frameMs:samples.map(s=>s[0])});
  writeFileSync(dir+'/stats.json',JSON.stringify(report,null,1))
 }
}finally{await close()}
