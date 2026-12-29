/** WW_PACKAGED=1 node tools/gpu.mjs tools/budget.mjs
 * By default a fixed camera with manual 60 Hz ticks. Add --drive 1080 to
 * steer the scout in real traffic, one resolution per fresh launch.
 * Single profile to measure realistic render-target resize costs. No release changes.
 */
import {roadTest} from './survey-driver.mjs';
import {open} from './lib/open.mjs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';

const child=promisify(execFile),sizes={720:1280,1080:1920,1440:2560,2160:3840};
const args=process.argv.slice(2),drive=args.includes('--drive'),survey=drive||args.includes('--survey');
const requested=args.filter(a=>a!=='--survey'&&a!=='--drive');
const res=requested.length?requested.map(Number):Object.keys(sizes).map(Number);
if(drive)assert.equal(res.length,1,'Choose one height for a moving run');
assert.ok(res.every(h=>sizes[h]),'Pass heights in {720,1080,1440,2160}');
const version=process.env.WW_PACKAGED==='1'?readFileSync('dist/Warm Water/version.txt','utf8').trim():'dev';
const {app,p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1'+(survey?'&survey=1':''),tag:survey?'survey-budget':'budget',args:['--mute-audio','--ww-hidden']});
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
  return {quality:g.cine.post.quality,gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):null,logical:navigator.hardwareConcurrency,position:g.player.pos.toArray()}
 },survey);
 console.log({version,survey,...env});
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
  const setup=await p.evaluate(([w,h,site])=>{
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
    setTimeout(draw,0)
   };
   draw();
   return [gl.drawingBufferWidth,gl.drawingBufferHeight,g.cine.post.composer.readBuffer.width,g.cine.post.composer.readBuffer.height]
  },[w,h,site]);
  assert.deepEqual(setup,[w,h,w,h]);
  const ids=await app.evaluate(({app})=>app.getAppMetrics().map(m=>m.pid));
  const {stdout}=await child('pwsh.exe',['-NoProfile','-File','tools/budget-sample.ps1','-Ids',ids.join(',')],{windowsHide:true,timeout:40000});
  const data=stdout.trim().split(/\r?\n/).map(s=>JSON.parse(s));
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
  const peak=k=>data.every(d=>d[k]!=null)?round(Math.max(...data.map(d=>d[k]))/1048576):null;
  const row={site,h,route:stat.route,position:stat.position.map(round),frames:stat.frames.length,fps:round(stat.frames.length*1000/(stat.last-stat.start)),
   p50:round(pct(stat.frames)),p95:round(pct(stat.frames,.95)),stepMs:round(pct(stat.js)),gpuMs:round(pct(stat.timers)),queries:stat.timers.length,
   cpuCores:round(1000*sum('cpuSeconds')/sum('ms')),gpuSamples:busy.length,gpu3d:busy.length>=3?round(busy.reduce((a,b)=>a+b,0)/busy.length):null,
   wsMiB:peak('ws'),commitMiB:peak('commit'),dedicatedMiB:peak('dedicated'),sharedMiB:peak('shared'),calls:stat.calls,triangles:stat.tris};
  rows.push(row);console.log(JSON.stringify(row));
  if(drive)assert.ok(row.route.driver&&row.route.driven>10,'Traffic run did not move');
 }
 assert.deepEqual(errors,[]);
 console.log('PASS',rows.length)
}finally{await close()}
