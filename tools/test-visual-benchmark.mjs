// node tools/gpu.mjs tools/test-visual-benchmark.mjs before
// Then pass a fresh label and the previous label to check camera registration.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
import {makeSurvey} from '../src/city/ribbon.js';
import {surveyPosts} from '../src/city/survey-posts.js';
const [label='before',match]=process.argv.slice(2);
for(const name of [label,match].filter(Boolean))assert.match(name,/^[a-z0-9_-]+$/i);
const root='shots/benchmark/',dir=root+label;
const reference=match&&JSON.parse(readFileSync(root+match+'/stats.json'));
function verify(report){
 const track=report.frames.filter(f=>f.name.startsWith('track-'));
 assert.equal(track.length,217);
 assert.ok(track.every(f=>Number.isInteger(f.lod)),'Missing Parliament guard');
 if(!reference)return;
 const camera=({name,position,rotation,fov})=>[name,position,rotation,fov];
 assert.equal(report.hz,reference.hz);
 assert.equal(report.quality,reference.quality);
 assert.deepEqual(report.resolution,reference.resolution);
 for(const [i,f] of reference.frames.entries())
  assert.deepEqual(camera(report.frames[i]),camera(f),'Camera mismatch: '+f.name);
 const different=reference.frames.filter((f,i)=>f.name.startsWith('track-')&&report.frames[i].lod!==f.lod);
 console.log('Matched',reference.frames.length,'cameras from',match,'· rail LOD differences:',different.length)
}
if(process.argv.includes('--verify-only')){
 assert.ok(reference,'Supply a reference label');
 verify(JSON.parse(readFileSync(dir+'/stats.json')));
 process.exit(0)
}
mkdirSync(root,{recursive:true});mkdirSync(dir);
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const report={version:process.env.WW_PACKAGED==='1'?readFileSync('dist/Warm Water/version.txt','utf8').trim():'dev',
 revision:git('rev-parse','HEAD'),dirty:git('status','--short','--','src','assets'),quality:'high',resolution:[1280,720],hz:24,frames:[]};
const {roads}=makeSurvey(JSON.parse(readFileSync('src/world/tbilisi-route.json')));
const site=surveyPosts(roads).approaches.find(a=>a.post==='parliament');
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'benchmark',args:['--mute-audio','--ww-hidden','--force-device-scale-factor=1']});
const errors=[];
try{
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'&&/shader error|validate_status|fragment shader|vertex shader/i.test(m.text()))errors.push(m.text().slice(0,500))});
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 await p.exposeFunction('benchFrame',(frame,data)=>{
  const suffix=data.startsWith('data:image/png')?'.png':'.jpg';
  writeFileSync(dir+'/'+frame.name+suffix,Buffer.from(data.split(',')[1],'base64'));
  report.frames.push(frame);
  if(suffix==='.png')console.log(frame.name,frame.position,frame.calls,frame.triangles,frame.lod);
 });
 await p.evaluate(async ({site,hz,quality})=>{
  const g=window.__game,{camera:C,renderer:R,player:P,input:I,world:w,city:c,THREE:{Vector3:V}}=g;
  const check=()=>{if(!g.ready||g.errors.length||g.state!=='playing')throw Error(g.state+' '+g.errors)};
  check();Object.assign(g.settings,{quality,renderScale:1,guide:false});g.bus.emit('settings',g.settings);
  const draw=g.render,gl=R.getContext(),step=t=>g.step(t,1/30),at=(x,z)=>new V(x,w.groundAt(x,z)+.07,z);
  const view=C.getObjectByName('viewmodel'),round=x=>+x.toFixed(4);
  document.querySelector('#ui').style.display='none';
  async function frame(name,eye,target,fov,motion=false){
   check();
   if(eye){C.position.copy(eye);C.lookAt(target);if(view)view.visible=false}
   C.fov=fov;C.updateProjectionMatrix();
   if(!motion)for(let i=0;i<6;i++)draw(1/60);
   const start=performance.now();draw(1/hz);
   const submit=performance.now()-start,{calls,tris}=g.cine.post.scenePass;
   if(!calls||!tris||gl.drawingBufferWidth!==1280||gl.drawingBufferHeight!==720)throw Error('render failed');
   const e=g.ai.enemies.find(a=>a.id==='post-parliament');
   const info={name,position:C.position.toArray().map(round),rotation:C.quaternion.toArray().map(round),fov,
    calls,triangles:tris,submitMs:round(submit),lod:e?.actor?.lod,actor:e?.pos.toArray().map(round)};
   await window.benchFrame(info,R.domElement.toDataURL(motion?'image/jpeg':'image/png',.92))
  }
  step(.5);g.render=()=>{};
  g.weapons.give('ak');g.weapons.select('ak');step(7.5);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  step(.7);
  P.teleport(at(-1138.331,-1264.317),0);
  if(g.weapons.holstered)I.tap('holster');step(.35);
  P.yaw=-1.547;P.pitch=-.084;step(.1);
  C.position.set(-1138.331,38.617,-1264.317);C.rotation.set(-.084,-1.547,0,'YXZ');
  await frame('patrol',null,null,75);
  if(!g.weapons.holstered)I.tap('holster');step(.6);
  c.progression.award('baths:rescue:c0',{xp:5});step(.5);
  P.teleport(at(-878.357,-340.376),0);step(1.5);
  await frame('neighbour',new V(-878.007,15.282,-340.376),new V(-878.357,15.182,-342.526),43);
  await frame('garden',new V(-875.857,15.5,-342),new V(-874.357,17,-349),55);
  P.teleport(at(3,78),1);step(1.2);
  await frame('vista',new V(-105,61,54),new V(19,11,-20),54);
  // Track along the surveyed street on a rail. Advance the normal city tick
  // and move the observer as well as the lens so streaming and LOD both run.
  const {x,z,dx,dz}=site;
  const lane=(d,side)=>at(x-dx*d-dz*side,z-dz*d+dx*side);
  const target=lane(0,11.5).add(new V(0,1,0));
  function rail(d,side,dt=1/hz){
   const feet=lane(d,side),eye=feet.clone().add(new V(0,1.54,0));
   C.position.copy(eye);C.lookAt(target);C.fov=65;C.updateProjectionMatrix();
   P.teleport(feet,Math.atan2(eye.x-target.x,eye.z-target.z));
   P.pitch=Math.atan2(target.y-eye.y,Math.hypot(eye.x-target.x,eye.z-target.z));
   g.step(dt,1/hz);return eye
  }
  const start=rail(43,8.5,1.3);
  await frame('avenue',start,target,65);
  for(let i=0;i<=216;i++){
   const d=43-Math.min(i,216-i,96)*40/96;
   const side=8.5+(i>=96&&i<=120?2*Math.sin((i-96)*Math.PI/24):0);
   const eye=rail(d,side);
   await frame('track-'+String(i).padStart(3,'0'),eye,target,65,true);
   if([8,60,96].includes(i))await frame('guard-'+Math.round(d),eye,target,65)
  }
  // Supplement the original traffic pass from the pavement. Keep this last
  // so earlier cameras and simulation times still match the first baseline.
  for(let i=0;i<=72;i++){
   const d=18-14*Math.min(i,48)/48;
   const eye=rail(d,12.5,i?1/hz:.5);
   await frame('path-'+String(i).padStart(3,'0'),eye,target,65,true)
  }
  check()
 },{site,hz:report.hz,quality:report.quality});
 const track=report.frames.filter(f=>f.name.startsWith('track-'));
 report.transitions=track.filter((f,i)=>i&&track[i-1].lod!==f.lod).map(({name,lod})=>[name,lod]);
 console.log('LOD changes',report.transitions);
 writeFileSync(dir+'/stats.json',JSON.stringify(report,null,1));
 assert.deepEqual(errors,[]);
 // Compare persisted numbers, since JSON normalizes signed zero.
 verify(JSON.parse(readFileSync(dir+'/stats.json')));
 console.log(dir,report.frames.length,'frames');
}finally{await close()}
