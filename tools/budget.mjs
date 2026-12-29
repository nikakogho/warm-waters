/** WW_PACKAGED=1 node tools/gpu.mjs tools/budget.mjs
 * By default a fixed camera with manual 60 Hz ticks. Add --drive 1080 to
 * steer the scout in real traffic, one resolution per fresh launch.
 * --reference replays 7a604bd source with the current dev runtime and shared assets.
 * --legacy-hill disables the linked summit for earlier survey comparisons.
 * --fixed with --drive: 700 draw ticks in seven sections. GPU timers and
 * frame pacing only. No external counter sampler, same route length every run.
 * --cpu samples renderer JS stacks (timings include profiler overhead).
 * Single profile to measure realistic render-target resize costs. No release changes.
 */
import {roadTest} from './survey-driver.mjs';
import {openReference,reference} from './lib/budget-reference.mjs';
import {open} from './lib/open.mjs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';

const child=promisify(execFile),sizes={720:1280,1080:1920,1440:2560,2160:3840};
const ref=process.argv.includes('--reference');
const args=process.argv.slice(2).filter(a=>a!=='--reference'),drive=args.includes('--drive'),survey=drive||args.includes('--survey');
const cpu=args.includes('--cpu'),legacyHill=args.includes('--legacy-hill');
const fixed=args.includes('--fixed');
if(fixed)assert.ok(drive&&!cpu,'--fixed requires --drive without --cpu');
const requested=args.filter(a=>a!=='--fixed'&&a!=='--survey'&&a!=='--drive'&&a!=='--cpu'&&a!=='--legacy-hill');
const res=requested.length?requested.map(Number):Object.keys(sizes).map(Number);
if(drive)assert.equal(res.length,1,'Choose one height for a moving run');
assert.ok(res.every(h=>sizes[h]),'Pass heights in {720,1080,1440,2160}');
const version=ref?reference:process.env.WW_PACKAGED==='1'?readFileSync('dist/Warm Water/version.txt','utf8').trim():'dev';
const {app,p,close}=await (ref?openReference:open)({page:'?city=1&mission=baths&auto=1&hold=1'+(survey?'&survey=1':'')+(legacyHill?'&cityMast=0':''),tag:survey?'survey-budget':'budget',args:['--mute-audio','--ww-hidden']});
const rows=[],errors=[],round=x=>x==null?null:Math.round(x*100)/100;
try{
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:150});
 const env=await p.evaluate(survey=>{
  const g=window.__game,R=g.renderer,gl=R.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');
  if(!g.city||g.state!=='playing')throw Error('game did not start');
  if(!!g.world.uptown?.survey!==survey)throw Error('Requested layout did not load');
  g.settings.quality='high';g.settings.renderScale=1;g.bus.emit('settings',g.settings);
  return {linkedSummit:!!g.world.uptown?.cityMast,quality:g.cine.post.quality,gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):null,logical:navigator.hardwareConcurrency,position:g.player.pos.toArray()}
 },survey);
 if(legacyHill)assert.equal(env.linkedSummit,false);
 console.log({version,survey,...env});
 const cdp=cpu?await p.context().newCDPSession(p):null;
 if(cdp)await cdp.send('Profiler.enable');
 const trials=res.map(h=>({h,site:drive?'drive':'spawn'}));
 if(drive)await p.evaluate('('+function setup(test){
  const g=window.__game,k=g.vehicles.cars.find(c=>c.id==='survey-scout');
  g.step(.4);g.vehicles.driver.enter(k);g.step(.5);
  if(g.vehicles.mine!==k||g.vehicles.driver.post)throw Error('No driver');
  const route=test(g.world.uptown.roads[0],[],{through:true});
  window.driveCheck={
   tick(){
    const action=route.action(k.body);
    for(const key in action)g.input.set(key,action[key])
   },
   report:()=>({...route.stats(),health:k.health,driver:g.vehicles.mine===k,alert:g.ai.alert})
  }
 }.toString()+')('+roadTest.toString()+')');
 // Finish the entire comparable overlook run before moving the player.
 if(!drive&&survey&&res.includes(1080))trials.push({h:1080,site:'freedom'});
 for(const {h,site} of trials){
  const w=sizes[h];
  const setup=await p.evaluate(([w,h,site,fixed])=>{
   const g=window.__game,R=g.renderer,gl=R.getContext();
   R.setPixelRatio(1);R.setSize(w,h,false);g.camera.aspect=w/h;g.camera.updateProjectionMatrix();g.bus.emit('resize',{w,h});
   if(site==='freedom'){
    // Looking from the Rustaveli pavement toward the column in Freedom Square.
    if(!g.weapons.holstered)g.input.tap('holster');
    g.step(.4);
    const u=g.world.uptown,[x,z]=u.along(u.roads[0],790,8);
    g.player.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.05,z),Math.atan2(x+780.51,z+582.49));
    g.player.pitch=.14;g.step(.6);
    if(Math.hypot(g.player.pos.x-x,g.player.pos.z-z)>1)throw Error('Could not stage square');
   }
   for(let i=0;i<20;i++)g.step(.016,1/60);
   const bytes=new Uint8Array(4);
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
   const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
   let q=null;
   const s=window.__budget={frames:[],js:[],timers:[],active:true,start:performance.now(),last:performance.now()};
   s.sections=[];
   const draw=()=>{
    if(!s.active)return;
    if(gl.isContextLost())throw Error('lost context');
    if(q&&gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
     if(!gl.getParameter(ext.GPU_DISJOINT_EXT))s.timers.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);
     gl.deleteQuery(q);q=null
    }
    const sample=ext&&!q;
    if(sample){q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q)}
    const t=performance.now();
    window.driveCheck?.tick();g.step(.016,1/60);
    const end=performance.now();
    if(sample)gl.endQuery(ext.TIME_ELAPSED_EXT);
    s.frames.push(end-s.last);s.last=end;s.js.push(end-t);
    if(fixed&&s.frames.length%100===0){
     const recent=s.frames.slice(-100).sort((a,b)=>a-b);
     const pass=g.cine.post.scenePass;
     s.sections.push({metre:Math.round(window.driveCheck.report().driven),
      fps:Math.round(100000/recent.reduce((a,b)=>a+b)),p95:+recent[94].toFixed(1),
      draws:pass.calls,triangles:pass.tris,cabins:g.city.life.traffic.filter(a=>a.cabin?.near).length});
     if(s.frames.length===700){s.active=false;return}
    }
    setTimeout(draw,0)
   };
   draw();
   return [gl.drawingBufferWidth,gl.drawingBufferHeight,g.cine.post.composer.readBuffer.width,g.cine.post.composer.readBuffer.height]
  },[w,h,site,fixed]);
  assert.deepEqual(setup,[w,h,w,h]);
  const ids=await app.evaluate(({app})=>app.getAppMetrics().map(m=>m.pid));
  if(cdp)await cdp.send('Profiler.start');
  if(fixed)await p.waitForFunction(()=>!window.__budget.active,null,{timeout:90000,polling:250});
  const {stdout}=fixed?{stdout:''}:await child('pwsh.exe',['-NoProfile','-File','tools/budget-sample.ps1','-Ids',ids.join(',')],{windowsHide:true,timeout:40000});
  const profile=cdp?(await cdp.send('Profiler.stop')).profile:null;
  const data=fixed?[]:stdout.trim().split(/\r?\n/).map(s=>JSON.parse(s));
  // Windows occasionally returns wrapped engine counters with status OK.
  // Allow small scheduling skew, discard impossible values and show coverage.
  const busy=data.map(d=>d.gpu3d).filter(v=>Number.isFinite(v)&&v>=0&&v<=110);
  if(busy.length!==data.length)console.warn('Missing or invalid GPU utilisation samples:',data.length-busy.length);
  const stat=await p.evaluate(()=>{
   const g=window.__game,s=window.__budget;s.active=false;
   return {...s,route:window.driveCheck?.report(),state:g.state,position:g.player.pos.toArray(),errors:g.errors,calls:g.cine.post.scenePass.calls,tris:g.cine.post.scenePass.tris}
  });
  assert.deepEqual(stat.errors,[]);assert.equal(stat.state,'playing');assert.ok(stat.frames.length>5);
  const pct=(a,p=.5)=>a.length?a.sort((x,y)=>x-y)[Math.floor((a.length-1)*p)]:null;
  const sum=k=>data.reduce((v,d)=>v+d[k],0);
  const peak=k=>data.length&&data.every(d=>d[k]!=null)?round(Math.max(...data.map(d=>d[k]))/1048576):null;
  const row={site,h,route:stat.route,position:stat.position.map(round),frames:stat.frames.length,fps:round(stat.frames.length*1000/(stat.last-stat.start)),
   p50:round(pct(stat.frames)),p95:round(pct(stat.frames,.95)),stepMs:round(pct(stat.js)),gpuMs:round(pct(stat.timers)),queries:stat.timers.length,
   cpuCores:fixed?null:round(1000*sum('cpuSeconds')/sum('ms')),gpuSamples:busy.length,gpu3d:busy.length>=3?round(busy.reduce((a,b)=>a+b,0)/busy.length):null,
   wsMiB:peak('ws'),commitMiB:peak('commit'),dedicatedMiB:peak('dedicated'),sharedMiB:peak('shared'),calls:stat.calls,triangles:stat.tris};
  if(fixed){assert.equal(row.frames,700);row.sections=stat.sections}
  rows.push(row);console.log(JSON.stringify(row));
  if(profile){
   showCPU(profile);
   console.log('Resident map matrix pass',await p.evaluate(compareMatrices))
  }
  if(drive)assert.ok(row.route.driver&&row.route.driven>10,'Traffic run did not move');
 }
 assert.deepEqual(errors,[]);
 console.log('PASS',rows.length)
}finally{await close()}

// Aggregate identical call sites across parents, counting inclusive samples
// just once per frame in recursive routines like scene traversal.
function showCPU({nodes,samples}){
 const frames=new Map(),parents=new Map(),byName=new Map();
 for(const {id,callFrame:f,children=[]} of nodes){
  const file=f.url.split('/').slice(-2).join('/');
  const name=(f.functionName||'<anonymous>')+(file?' '+file+':'+(f.lineNumber+1):'');
  if(!byName.has(name))byName.set(name,{name,self:0,stack:0});
  frames.set(id,byName.get(name));
  for(const c of children)parents.set(c,id)
 }
 const seen=new Set();
 for(const id of samples){
  frames.get(id).self++;seen.clear();
  for(let n=id;n;n=parents.get(n)){
   const frame=frames.get(n);
   if(!seen.has(frame)){frame.stack++;seen.add(frame)}
  }
 }
 const rows=Array.from(byName.values());
 const top=(key,filter)=>rows.filter(filter).sort((a,b)=>b[key]-a[key]).slice(0,18);
 console.log('Renderer JS sample shares incl idle',samples.length);
 const pct=n=>Math.round(n*1000/samples.length)/10;
 console.table([...new Set([...top('self',()=>true),...top('stack',r=>r.name.includes('.js:'))])]
  .map(r=>({frame:r.name,self:pct(r.self),inclusive:pct(r.stack)})))
}

// After sampling, time the same resident meshes with and without the skip.
// Parent matrices, visibility and all game state remain unchanged.
function compareMatrices(){
 const {scene,THREE}=window.__game,layers=scene.children.filter(o=>o.name==='resident-map');
 if(!layers.length)return null;
 const base=THREE.Object3D.prototype.updateMatrixWorld;
 const groups={};
 for(const root of scene.children){
  const key=root.name.split(/[:|]/)[0]||root.type;
  root.traverse(()=>groups[key]=(groups[key]||0)+1)
 }
 const before=layers.flatMap(l=>l.children.map(m=>[m,m.matrixWorld.clone()]));
 const run=(full,n=200)=>{
  const start=performance.now();
  for(let i=0;i<n;i++)for(const layer of layers){
   if(full)base.call(layer,true);
   else layer.updateMatrixWorld(true)
  }
  return (performance.now()-start)/n
 };
 run(true,8);run(false,8);
 const median=full=>Array.from({length:5},()=>run(full)).sort((a,b)=>a-b)[2];
 const oldMs=median(true),skipMs=median(false);
 if(before.some(([m,prior])=>!m.matrixWorld.equals(prior)))throw Error('A map transform changed on forced matrix update');
 // Alternate short blocks of identical-camera renders to avoid comparing
 // two different drives, actor states or laptop clock periods. Drain GL at
 // each boundary so queued driver work is charged to the right block.
 const g=window.__game,gl=g.renderer.getContext(),px=new Uint8Array(4);
 const fence=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
 const drawMs={full:[],cached:[]};
 fence();
 try{
  for(const full of [true,false,false,true,false,true,true,false]){
   for(const layer of layers){
    if(full)layer.updateMatrixWorld=base;
    else delete layer.updateMatrixWorld
   }
   const start=performance.now();
   for(let i=0;i<30;i++)g.render(0);
   fence();
   drawMs[full?'full':'cached'].push((performance.now()-start)/30)
  }
 }finally{for(const layer of layers)delete layer.updateMatrixWorld}
 return {meshes:before.length,oldMs,skipMs,drawMs,sceneNodes:Object.entries(groups).sort((a,b)=>b[1]-a[1]).slice(0,10)}
}
