// WW_PACKAGED=1 node tools/gpu.mjs tools/test-opening-views.mjs openA
// Optional second argument compares camera tracks against an earlier label.
// --compact adds a fresh Compact campaign. All layouts must follow the same
// path, even if the reference build has no Compact images.
import {open} from './lib/open.mjs';
import {packageDir} from './lib/package-location.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const args=process.argv.slice(2),compact=args.includes('--compact');
const [label,compare]=args.filter(q=>q!=='--compact');
const modes=compact?['baths','full','compact']:['baths','full'];
assert(label);
for(const n of [label,compare].filter(Boolean))assert.match(n,/^[a-z0-9_-]+$/i);
const base='shots/benchmark/',dir=base+label;
const expected=compare&&JSON.parse(readFileSync(base+compare+'/stats.json'));
const report={version:process.env.WW_PACKAGED==='1'?readFileSync(packageDir+'/version.txt','utf8').trim():'dev',views:{}};
mkdirSync(base,{recursive:true});mkdirSync(dir);
const {app,p,close}=await open({windowed:false,page:'?mission=baths&auto=1&hold=1',tag:'opening',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 report.display=await app.evaluate(({screen})=>{
  const {size,scaleFactor}=screen.getPrimaryDisplay();return {size,scaleFactor}
 });
 for(const id of modes){
  if(id!=='baths'){
   const url=new URL(p.url());url.searchParams.set('city','1');
   if(id==='full')url.searchParams.set('survey','1');
   else{url.searchParams.delete('survey');url.searchParams.set('cityNew','1')}
   await p.goto(url.href,{timeout:360000})
  }
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:600000});
  const config=await p.evaluate(()=>{
   const g=window.__game,R=g.renderer,gl=R.getContext();
   if(!g.ready||g.state!=='playing'||g.errors.length)throw Error(g.state+' '+g.errors);
   // Warm-up must include actual render ticks to retire the scope overlay.
   for(let k=0;k<30;k++)g.step(1/30,1/30);
   for(let i=0;i<8;i++)g.render(1/60);
   return {settings:g.settings,quality:g.cine.post.quality,scale:g.cine.post.scale,city:!!g.city,survey:!!g.world.uptown?.survey,
    css:[innerWidth,innerHeight],devicePixelRatio,pixelRatio:R.getPixelRatio(),buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
  });
  console.log(id,config);
  assert.equal(config.city,id!=='baths');assert.equal(config.survey,id==='full');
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
  const [x,,z]=frames[0].position,[u,,v]=frames.at(-1).position;
  const metres=Math.hypot(x-u,z-v);
  report.views[id]={config,frames,metres,hz:30};
  writeFileSync(dir+'/stats.json',JSON.stringify(report,null,1));
  console.log(id,frames[0],metres);
  assert.ok(metres>1);
  if(expected&&!expected.views[id]){
   assert.equal(id,'compact','Missing reference for '+id);
   console.log('Compact has no old capture. Checking poses against current standalone only.')
  }
  for(const ref of [id!=='baths'&&report.views.baths,expected?.views[id]].filter(Boolean)){
   for(const k of ['buffer','css','capture','quality','scale','pixelRatio'])assert.deepEqual(config[k],ref.config[k],k);
   assert.equal(frames.length,ref.frames.length);
   for(const f of frames)for(const k of ['position','rotation','fov'])assert.deepEqual(f[k],ref.frames[f.i][k],id+' '+k+' '+f.i)
  }
 }
 assert.deepEqual(errors,[]);
}finally{await close()}
