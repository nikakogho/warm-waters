// node tools/gpu.mjs tools/test-shafts-skip.mjs
// First held frame is night. Replay the old, unconditional shaft pass
// immediately before recompositing the exact same scene colour and depth.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
process.env.WW_COLD='1';
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'shafts',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{
  if(m.type()==='error'||(m.type()==='warning'&&/shader|sampler|framebuffer|texture.*incomplete|GL_INVALID/i.test(m.text())))errors.push(m.text().slice(0,450))
 });
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000,polling:150});
 const report=await p.evaluate(()=>{
  const g=window.__game,R=g.renderer,gl=R.getContext(),P=g.cine.post,C=P.T.comp,weather=g.city.weather;
  const rows=[];
  if(g.simOnly||P.frame!==0||g.errors.length)throw Error('expected fresh renderer '+JSON.stringify(g.errors));
  for(const [quality,stages] of [['high',[1,5.1,7,9.5,13,23]],['ultra',[23,7]]]){
   g.settings.quality=quality;g.bus.emit('settings',g.settings);
   const vol=P.vol;
   if(!vol||P.quality!==quality)throw Error('missing '+quality+' shafts');
   const real=vol.render.bind(vol),compose=C.render.bind(C);
   let calls=0,delta=null;
   vol.render=(...args)=>{calls++;return real(...args)};
   C.render=(renderer,target)=>{
    compose(renderer,target);
    if(C.u.vK.value>0)return;
    const w=target.width,h=target.height;
    const a=new Uint16Array(w*h*4),b=new Uint16Array(a.length);
    R.readRenderTargetPixels(target,0,0,w,h,a);
    real(R,P.depth,g.camera,P.ivp,P.time);
    C.u.tV.value=vol.texture;
    compose(renderer,target);
    R.readRenderTargetPixels(target,0,0,w,h,b);
    C.u.tV.value=null;
    delta=0;
    for(let i=0;i<a.length;i++)if(a[i]!==b[i])delta++;
    if(!a.some(v=>v!==0))throw Error('empty comparison')
   };
   for(const hour of stages){
    calls=0;delta=null;weather.restore({time:hour});
    g.step(1/60,1/60);
    const k=C.u.vK.value;
    rows.push({quality,hour,k,calls,delta,gl:gl.getError()});
    if(gl.isContextLost())throw Error('context lost')
   }
   C.render=compose;vol.render=real
  }
  return {rows,errors:g.errors}
 });
 console.log(JSON.stringify({report,errors}));
 assert.deepEqual([...errors,...report.errors],[]);
 assert.deepEqual(report.rows.map(r=>r.calls),[0,1,1,0,1,0,0,1]);
 assert.ok(report.rows[1].k>0&&report.rows[1].k<.05,'faint early dawn must draw');
 for(const r of report.rows){
  assert.equal(r.gl,0);
  assert.equal(r.calls,r.k>0?1:0);
  assert.equal(r.delta,r.calls?null:0)
 }
}finally{await close()}
