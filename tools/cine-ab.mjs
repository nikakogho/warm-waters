import {open,root} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {writeFileSync,unlinkSync,mkdirSync} from 'node:fs';
import path from 'node:path';

// Compare both pass chains against the same frozen scene, with the same render targets.
if(process.env.WW_PACKAGED==='1')throw Error('This test imports a historical pass and must run against source.');
const baseline='b9258c8',files=[];
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1&survey=1',tag:'cine-ab',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))});
 const imports=[];
 for(const name of ['post','grade']){
  const src=execFileSync('git',['show',baseline+':src/cine/'+name+'.js'],{encoding:'utf8'});
  const file='tools/.pass-'+name+'-'+process.pid+'.js';
  writeFileSync(path.join(root,file),src.replaceAll("from './","from '../src/cine/"),{flag:'wx'});
  files.push(file);imports.push('./'+file)
 }
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:160000,polling:120});
 const result=await p.evaluate(async ([post,grade])=>{
  const g=window.__game,R=g.renderer,gl=R.getContext(),P=g.cine.post;
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if(!ext)throw Error('GPU timers unavailable');
  g.settings.quality='high';g.settings.renderScale=1;g.bus.emit('settings',g.settings);
  const old=(await import(post)).createPost(g,g.cine.bg);
  old.apply('high');
  const [scene,cine,final]=[P.scenePass.render,P.cinePass.render,P.T.final];
  old.T.final.m.fragmentShader='varying vec2 vUv;\n'+(await import(grade)).FINAL;
  old.T.final.m.uniforms=final.u;
  old.T.final.u=final.u;
  const select=prior=>{
   P.scenePass.render=prior?old.scenePass.render:scene;
   P.cinePass.render=prior?old.cinePass.render:cine;
   P.T.final=prior?old.T.final:final;
   if(P.bloom)P.bloom.blendMaterial.visible=prior
  };
  R.setPixelRatio(1);R.setSize(3840,2160,false);g.camera.aspect=16/9;g.camera.updateProjectionMatrix();g.bus.emit('resize',{w:3840,h:2160});
  const draw=()=>g.render(0);
  for(let i=0;i<10;i++)g.step(.016,1/60);
  if(P.quality!=='high'||gl.drawingBufferWidth!==3840||gl.drawingBufferHeight!==2160)throw Error('wrong target '+[P.quality,gl.drawingBufferWidth,gl.drawingBufferHeight]);
  const shot=prior=>{
   select(prior);P.cut=true;draw();
   const pixels=new Uint8Array(3840*2160*4);
   gl.readPixels(0,0,3840,2160,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   const thumb=document.createElement('canvas');thumb.width=960;thumb.height=540;
   thumb.getContext('2d').drawImage(R.domElement,0,0,960,540);
   return {pixels,image:thumb.toDataURL('image/jpeg',.95)}
  };
  select(true);draw();draw();select(false);draw();draw();
  const a=shot(true),b=shot(false);
  let sum=0,max=0,over=0;
  for(let i=0;i<a.pixels.length;i++){
   const d=Math.abs(a.pixels[i]-b.pixels[i]);sum+=d;max=Math.max(d,max);if(d>2)over++
  }
  const times=[[],[]],sleep=()=>new Promise(r=>setTimeout(r,3));
  for(const k of [0,1,1,0,1,0,0,1]){
   select(!k);draw();draw();
   const queries=[];
   for(let n=0;n<10;n++){
    const q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q);draw();gl.endQuery(ext.TIME_ELAPSED_EXT);queries.push(q)
   }
   gl.flush();
   const deadline=performance.now()+15000;
   while(!gl.getQueryParameter(queries.at(-1),gl.QUERY_RESULT_AVAILABLE)){
    if(gl.isContextLost()||performance.now()>deadline)throw Error('GPU timer did not resolve');
    await sleep()
   }
   const valid=!gl.getParameter(ext.GPU_DISJOINT_EXT);
   for(const q of queries){if(valid)times[k].push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q)}
  }
  select(false);
  return {before:a.image,after:b.image,mean:sum/a.pixels.length,max,over,
   ms:times.map(t=>{t.sort((x,y)=>x-y);return {n:t.length,p25:t[t.length/4],p50:t[t.length/2],p75:t[t.length*3/4]}}),
   glError:gl.getError(),errors:g.errors}
 },imports);
 mkdirSync('shots/milestones',{recursive:true});
 for(const n of ['before','after']){
  writeFileSync('shots/milestones/cine-'+n+'.jpg',Buffer.from(result[n].split(',')[1],'base64'));delete result[n]
 }
 console.log(result,errors);assert.deepEqual(errors,[]);assert.deepEqual(result.errors,[]);assert.equal(result.glError,0);
 assert.ok(result.mean<.25&&result.over<50000);assert.ok(result.ms.every(t=>t.n>=20));
}finally{await close();for(const file of files)unlinkSync(path.join(root,file))}
