// WW_PACKAGED=1 node tools/gpu.mjs tools/test-opening-views.mjs openA
// Optional second argument compares camera tracks against an earlier label.
// --replay-only runs just Full-scale replay plus the two parapet sightlines.
// --compact adds Compact replay and campaign. All layouts must follow the same
// path, even if the reference build has no Compact images.
import {open} from './lib/open.mjs';
import {packageDir} from './lib/package-location.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const args=process.argv.slice(2),compact=args.includes('--compact');
const single=args.includes('--replay-only');
assert(!(single&&compact),'Choose either --replay-only or --compact');
const [label,compare]=args.filter(q=>!['--compact','--replay-only'].includes(q));
const modes=single?['baths']:compact?['baths','full','compactReplay','compact']:['baths','full'];
const fresh='?mission=baths&auto=1&hold=1';
assert(label);
for(const n of [label,compare].filter(Boolean))assert.match(n,/^[a-z0-9_-]+$/i);
const base='shots/benchmark/',dir=base+label;
const expected=compare&&JSON.parse(readFileSync(base+compare+'/stats.json'));
const report={version:process.env.WW_PACKAGED==='1'?readFileSync(packageDir+'/version.txt','utf8').trim():'dev',views:{}};
mkdirSync(base,{recursive:true});mkdirSync(dir);
const {app,p,close}=await open({windowed:false,page:fresh,tag:'opening',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 // On a multi-monitor desktop reproduce the reference panel, not whichever
 // screen Windows picked for the hidden fullscreen window. Never change OS settings.
 report.display=await app.evaluate(async({screen,BrowserWindow},pin)=>{
  const w=BrowserWindow.getAllWindows()[0],current=()=>screen.getDisplayMatching(w.getBounds());
  if(pin){
   const matches=screen.getAllDisplays().filter(d=>d.size.width===pin.size.width&&d.size.height===pin.size.height&&d.scaleFactor===pin.scaleFactor);
   const d=matches.find(m=>m.internal)??matches[0];
   if(!d)throw Error('Reference display unavailable: '+JSON.stringify(pin));
   if(current().id!==d.id){
    w.setFullScreen(false);
    w.setBounds({x:d.bounds.x+30,y:d.bounds.y+30,width:800,height:500});
    w.setFullScreen(true);
    await new Promise(resolve=>setTimeout(resolve,250));
    if(current().id!==d.id)throw Error('Hidden window did not reach reference display')
   }
  }
  const {size,scaleFactor,internal}=current();return {size,scaleFactor,internal}
 },single?expected?.display:null);
 console.log('Capture panel',report.display);
 for(const id of modes){
  const replay=id==='baths'||id==='compactReplay',survey=id==='baths'||id==='full';
  if(id!=='baths'){
   // Never inherit replayContinue, replay, survey or campaign state from the previous URL.
   const url=new URL(fresh,p.url());
   url.searchParams.set('survey',survey?'1':'0');
   if(!replay){url.searchParams.set('city','1');url.searchParams.set('cityNew','1')}
   await p.goto(url.href,{timeout:360000})
  }
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:600000});
  const config=await p.evaluate(async()=>{
   const g=window.__game,R=g.renderer,gl=R.getContext();
   if(!g.ready||g.state!=='playing'||g.errors.length)throw Error(g.state+' '+g.errors);
   // Warm-up must include actual render ticks to retire the scope overlay.
   for(let k=0;k<30;k++)g.step(1/30,1/30);
   for(let i=0;i<8;i++)g.render(1/60);
   // Compare static building batches inside the opening frustum independently
   // of HUD, moving objects and post-processing. This does not test occlusion.
   const {Frustum,Matrix4}=g.THREE,C=g.camera,parts=[];
   const frustum=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse));
   g.scene.traverseVisible(m=>{
    if(m.geometry&&m.name.startsWith('w:far-')&&frustum.intersectsObject(m))
     parts.push([m.name,m.geometry.attributes.position.array,m.geometry.index?.array??null])
   });
   const {hashParts}=await import('/src/core/baked.js');
   const buildings={count:parts.length,walls:parts.filter(([name])=>name.startsWith('w:far-wall')).length,
    hash:await hashParts(...parts.flat())};
   const q=new URLSearchParams(location.search);
   return {buildings,mission:g.mission.id,replay:g.replayId??null,urlReplay:q.get('replay'),cityMap:!!g.world.MAP.city,
    settings:g.settings,quality:g.cine.post.quality,scale:g.cine.post.scale,city:!!g.city,survey:!!g.world.uptown?.survey,
    css:[innerWidth,innerHeight],devicePixelRatio,pixelRatio:R.getPixelRatio(),buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
  });
  console.log(id,config);
  assert.equal(config.mission,'baths');assert.equal(config.replay,replay?'baths':null);
  assert.equal(config.urlReplay,config.replay);
  assert.ok(config.city&&config.cityMap);assert.equal(config.survey,survey);
  assert.ok(config.buildings.walls>0,'Missing far buildings');
  if(!replay)assert.deepEqual(config.buildings,report.views[survey?'baths':'compactReplay'].config.buildings,id+' far geometry');
  const take=async name=>{
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   // Fractional DPI can round the desktop compositor one pixel above GL.
   // Preserve both, but take crops from the untouched scene buffer.
   const clean=name==='clean'?await p.evaluate(()=>{
    const g=window.__game;g.render(0);return g.renderer.domElement.toDataURL('image/png')
   }):null;
   const shot=await app.evaluate(async({BrowserWindow,nativeImage},clean)=>{
    const img=clean?nativeImage.createFromDataURL(clean):await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true});
    const {width,height}=img.getSize(),parts={};
    if(clean)for(let i=0;i<3;i++)parts[i]=img.crop({x:Math.floor(i*width/3),y:Math.floor(height*.24),width:Math.floor(width/3),height:Math.floor(height*.34)}).toPNG().toString('base64');
    return {size:[width,height],raw:img.toPNG().toString('base64'),parts}
   },clean);
   writeFileSync(dir+'/'+id+'-'+name+'.png',Buffer.from(shot.raw,'base64'));
   for(const [i,data] of Object.entries(shot.parts))writeFileSync(dir+'/'+id+'-crop'+i+'.png',Buffer.from(data,'base64'));
   return shot.size
  };
  config.capture=await take('hud');
  await p.evaluate(()=>document.querySelector('#ui').style.display='none');
  config.clean=await take('clean');assert.deepEqual(config.clean,config.buffer);
  const frames=await p.evaluate(()=>{
   document.querySelector('#ui').style.display='';
   const g=window.__game,C=g.camera,I=g.input,frames=[];
   // Longer walks drop off the parapet. Stay at the overlook.
   I.set('forward',true);
   try{
    for(let i=0;i<=14;i++){
     const t=performance.now();if(i)g.step(1/30,1/30);
     const {calls,tris}=g.cine.post.scenePass;
     frames.push({i,ms:performance.now()-t,calls,tris,position:C.position.toArray(),rotation:C.quaternion.toArray(),fov:C.fov})
    }
   }finally{I.clear()}
   if(g.errors.length)throw Error(g.errors);
   return frames
  });
  await take('walk');
  if(single){
   // Blind run 1 frames 13 and 14 stayed at spawn. Only yaw was logged.
   // Supplement the matched walk with approximate pitch at the native aspect.
   config.parapet=[];
   for(const [name,yaw,pitch,zoom] of [['wall',-1.60,-.48,false],['scout',-1.38,-.39,true]]){
    const shot=await p.evaluate(({yaw,pitch,zoom})=>{
     const g=window.__game,P=g.player,C=g.camera;
     if(!zoom)P.teleport(new g.THREE.Vector3(-118.7,45,21.2),yaw);
     P.yaw=yaw;P.pitch=pitch;
     if(zoom)g.input.tap('binoculars');
     for(let i=0;i<24;i++)g.step(1/30,1/30);
     return {eye:C.position.toArray(),rotation:C.quaternion.toArray(),fov:C.fov,zoom:!!P.binoculars}
    },{yaw,pitch,zoom});
    assert.equal(shot.zoom,zoom);
    config.parapet.push({name,...shot});
    await take(name)
   }
  }else if(id==='baths'){
   // Inspect the current paper map only after the last registered pose.
   await p.evaluate(()=>{const g=window.__game;g.input.tap('map');g.step(.3)});
   await take('map')
  }
  const [x,,z]=frames[0].position,[u,,v]=frames.at(-1).position;
  const metres=Math.hypot(x-u,z-v);
  report.views[id]={config,frames,metres,hz:30};
  writeFileSync(dir+'/stats.json',JSON.stringify(report,null,1));
  console.log(id,frames[0],metres);
  assert.ok(metres>1);
  if(expected&&!expected.views[id]){
   assert.ok(id.startsWith('compact'),'Missing reference for '+id);
   console.log(id,'has no old capture. Checking against the current opening.')
  }
  for(const ref of [id!=='baths'&&report.views.baths,expected?.views[id]].filter(Boolean)){
   for(const k of ['buffer','css','capture','quality','scale','pixelRatio'])assert.deepEqual(config[k],ref.config[k],k);
   assert.equal(frames.length,ref.frames.length);
   for(const f of frames)for(const k of ['position','rotation','fov'])assert.deepEqual(f[k],ref.frames[f.i][k],id+' '+k+' '+f.i)
  }
 }
 assert.deepEqual(errors,[]);
}finally{await close()}
