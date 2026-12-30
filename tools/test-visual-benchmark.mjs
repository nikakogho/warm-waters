import {packageDir} from './lib/package-location.mjs';
// node tools/gpu.mjs tools/test-visual-benchmark.mjs before
// --junction starts on Abano, walks east, and repeats the river cameras.
// --abano walks both approaches, with a staged clothing check at the end.
// Then pass a fresh label and the previous label to check camera registration.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
import {makeSurvey} from '../src/city/ribbon.js';
import {surveyPosts} from '../src/city/survey-posts.js';
import {B} from '../src/actors/bones.js';
const [label='before',match]=process.argv.slice(2).filter(q=>!q.startsWith('--'));
const stride=process.argv.includes('--stride'),junction=process.argv.includes('--junction');
const abano=process.argv.includes('--abano'),sparse=abano&&process.argv.includes('--sparse');
assert(stride+junction+abano<=1);
for(const name of [label,match].filter(Boolean))assert.match(name,/^[a-z0-9_-]+$/i);
const root='shots/benchmark/',dir=root+label;
const reference=match&&JSON.parse(readFileSync(root+match+'/stats.json'));
function gait(samples){
 // Project opposing joints onto the walking line, independent of camera.
 const [x,,z]=samples[0].actor,[u,,v]=samples.at(-1).actor;
 const forward=([a,,b])=>(u-x)*a+(v-z)*b;
 const centre=a=>{const mean=a.reduce((s,n)=>s+n,0)/a.length;return a.map(n=>n-mean)};
 const difference=i=>centre(samples.map(({joints:j})=>forward(j[i])-forward(j[i+1])));
 const feet=difference(0),hands=difference(2);
 const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0);
 const corr=dot(feet,hands)/Math.sqrt(dot(feet,feet)*dot(hands,hands));
 const y=samples.map(f=>f.joints[4][1]-f.actor[1]);
 return {samples:samples.length,armLegCorrelation:+corr.toFixed(3),hipRangeMm:+((Math.max(...y)-Math.min(...y))*1000).toFixed(1)}
}
function crossing(frames){
 const run=frames.filter(q=>q.name.startsWith('cross-'));
 assert.equal(run.length,121);
 const [x,,z]=run[0].position,[u,,v]=run.at(-1).position;
 const stats={metres:+Math.hypot(x-u,z-v).toFixed(2)};
 for(const key of ['calls','triangles','submitMs']){
  const sorted=run.map(q=>q[key]).sort((a,b)=>a-b);
  stats[key]={median:sorted[60],p95:sorted[114]}
 }
 return stats
}
function verify(report){
 const track=report.frames.filter(f=>f.name.startsWith(report.mode==='stride'?'stride-':'track-'));
 if(report.mode==='abano'){
  for(const id of ['west','east']){
   const run=report.frames.filter(q=>q.name.startsWith(id+'-'));
   assert.equal(run.length,report.sparse?25:97);
   const [x,,z]=run[0].position,[u,,v]=run.at(-1).position;
   const median=key=>run.map(f=>f[key]).sort((a,b)=>a-b)[run.length>>1];
   console.log(id,'metres',Math.hypot(x-u,z-v).toFixed(2),'median calls, tris, submit ms',median('calls'),median('triangles'),median('submitMs'))
  }
 }else if(report.mode==='junction'){
  const walk=crossing(report.frames);
  console.log('Crossing',walk);
  assert(walk.metres>16,'Blocked junction');
  if(reference)console.log('Reference',crossing(reference.frames))
 }else{
  assert.equal(track.length,report.mode==='stride'?193:217);
  assert.ok(track.every(f=>Number.isInteger(f.lod)),'Missing actor')
 }
 if(report.mode==='stride'){
  assert.equal(report.frames.filter(f=>f.name.startsWith('quay-')).length,73);
  assert.ok(track.every(f=>f.person==='civilian5'&&f.joints.length===5));
  const [x,,z]=track[0].actor,[u,,v]=track.at(-1).actor;
  assert.ok(Math.abs(Math.hypot(x-u,z-v)-11.2)<.001,'Unexpected stride route');
  console.log('Close stride',gait(track.slice(96)))
 }
 if(!reference)return;
 assert.equal(report.mode??'track',reference.mode??'track');
 if(report.mode==='stride'){
  assert.deepEqual(track.map(f=>f.actor),reference.frames.filter(f=>f.name.startsWith('stride-')).map(f=>f.actor),'Walking route changed');
  console.log('Reference stride',gait(reference.frames.filter(f=>f.name.startsWith('stride-')).slice(96)))
 }
 const camera=({name,position,rotation,fov})=>[name,position,rotation,fov];
 assert.equal(report.hz,reference.hz);
 assert.equal(report.quality,reference.quality);
 assert.deepEqual(report.resolution,reference.resolution);
 const expected=report.sparse?reference.frames.filter(f=>!f.name.match(/^(east|west)-/)||Number(f.name.slice(-3))%4===0):reference.frames;
 let matched=0;
 for(const [i,f] of expected.entries()){
  if(f.name==='stall'&&report.mode==='abano'&&report.stallLens!==reference.stallLens){
   // Legacy lens used wall height. The observer must still be in place.
   assert.deepEqual(report.frames[i].position,f.position);
   assert.equal(report.frames[i].name,f.name);
   console.log('Excluded revised stall angle');continue
  }
  assert.deepEqual(camera(report.frames[i]),camera(f),'Camera mismatch: '+f.name);
  matched++
 }
 if(['junction','abano'].includes(report.mode)){console.log('Matched',matched,'cameras from',match);return}
 const different=reference.frames.filter((f,i)=>/^(track|stride)-/.test(f.name)&&report.frames[i].lod!==f.lod);
 console.log('Matched',reference.frames.length,'cameras from',match,'· rail LOD differences:',different.length)
}
if(process.argv.includes('--verify-only')){
 assert.ok(reference,'Supply a reference label');
 verify(JSON.parse(readFileSync(dir+'/stats.json')));
 process.exit(0)
}
mkdirSync(root,{recursive:true});mkdirSync(dir);
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const report={mode:abano?'abano':junction?'junction':stride?'stride':'track',sparse,version:process.env.WW_PACKAGED==='1'?readFileSync(packageDir+'/version.txt','utf8').trim():'dev',
 revision:git('rev-parse','HEAD'),dirty:git('status','--short','--','src','assets'),quality:'high',resolution:[1280,720],hz:24,frames:[]};
if(abano)report.stallLens=2;
const {roads}=makeSurvey(JSON.parse(readFileSync('src/world/tbilisi-route.json')));
const site=surveyPosts(roads).approaches.find(a=>a.post==='parliament');
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'benchmark',args:['--mute-audio','--ww-hidden','--force-device-scale-factor=1']});
const errors=[];
try{
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'&&/shader error|validate_status|fragment shader|vertex shader/i.test(m.text()))errors.push(m.text().slice(0,500))});
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:600000});
 await p.exposeFunction('benchFrame',(frame,data)=>{
  const suffix=data.startsWith('data:image/png')?'.png':'.jpg';
  writeFileSync(dir+'/'+frame.name+suffix,Buffer.from(data.split(',')[1],'base64'));
  report.frames.push(frame);
  if(suffix==='.png')console.log(frame.name,frame.position,frame.calls,frame.triangles,frame.lod);
 });
 await p.evaluate(async ({site,hz,quality,stride,junction,abano,sparse,bones})=>{
  const g=window.__game,{camera:C,renderer:R,player:P,input:I,world:w,city:c,THREE:{Vector3:V}}=g;
  const check=()=>{if(!g.ready||g.errors.length||g.state!=='playing')throw Error(g.state+' '+g.errors)};
  check();Object.assign(g.settings,{quality,renderScale:1,guide:false});g.bus.emit('settings',g.settings);
  const draw=g.render,gl=R.getContext(),step=t=>g.step(t,1/30),at=(x,z)=>new V(x,w.groundAt(x,z)+.07,z);
  const view=C.getObjectByName('viewmodel'),round=x=>+x.toFixed(4);
  document.querySelector('#ui').style.display='none';
  let subject;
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
    calls,triangles:tris,submitMs:round(submit),lod:subject?.lod??e?.actor?.lod,actor:(subject?.root.position??e?.pos)?.toArray().map(round)};
   if(subject){
    info.person=subject.key;
    info.phase=round(subject.rig.phase);
    info.joints=bones.map(b=>new V().setFromMatrixPosition(subject.bone(b)).toArray().map(round))
   }
   await window.benchFrame(info,R.domElement.toDataURL(motion?'image/jpeg':'image/png',.92))
  }
  step(.5);g.render=()=>{};
  g.weapons.give('ak');g.weapons.select('ak');step(7.5);
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  step(.7);
  if(abano){
   if(!g.weapons.holstered)I.tap('holster');step(.6);
   for(const [id,x,z,u,v] of [['west',-17.9,-100,-21.4,-77.7],['east',26.7,-69.3,21.9,-47.3]]){
    const theta=Math.atan2(x-u,z-v);
    P.teleport(at(x,z),theta);P.pitch=-.08;step(.7);
    I.set('forward',true);
    for(let i=0;i<=96;i++){
     if(i)g.step(1/hz,1/hz);
     if(sparse&&i%4)continue;
     const lens=P.eye().clone(),focus=lens.clone().add(new V(u-x,-1.85,v-z));
     await frame(id+'-'+String(i).padStart(3,'0'),lens,focus,70,true);
     if(!(i%48))await frame(id+i,lens,focus,70)
    }
    I.clear();step(.25);
    P.teleport(at(u,v),theta+Math.PI);step(.7);
    const lens=P.eye().clone();
    await frame(id+'Back',lens,lens.clone().add(new V(x-u,-1.85,z-v)),70)
   }
   for(const [name,x,z,u,v] of [['footbridge',-2,-103,-17,-84],['lane',-21.4,-77.7,-43,-68],['gardenPath',15.8,-72.2,25,-58],['domes',21.9,-47.3,12,3]]){
    P.teleport(at(x,z),Math.atan2(x-u,z-v));step(.6);
    const lens=P.eye().clone();
    await frame(name,lens,lens.clone().add(new V(u-x,-.65,v-z)),70)
   }
   P.teleport(at(18,-53.5),Math.atan2(-.29,-6.5));step(.65);
   // Aim from the pavement grade. At the hatch groundAt can hit the roof.
   await frame('stall',P.eye().clone(),new V(18.29,w.groundAt(19.68,-48.68)+1.25,-47),65);
   // A staged civilian in open space keeps clothing inspection independent
   // of the pedestrian pool. Never count this figure in the two route tests.
   P.teleport(at(11,-110),Math.PI);step(.6);
   subject=g.actors.spawn('civilian',{variant:5,id:'apron-control'});
   const base=at(11,-107).add(new V(0,-.07,0));
   subject.root.position.copy(base);
   Object.assign(subject.rig,{seed:.4,phase:.4,t:20,style:0,blink:3.2});
   step(.7);
   for(const [name,a] of [['apron',Math.PI/3],['apronSide',Math.PI/2],['apronBack',Math.PI]]){
    const eye=base.clone().add(new V(Math.sin(a)*3,1.61,-Math.cos(a)*3));
    await frame(name,eye,base.clone().add(new V(0,.94,0)),50)
   }
   subject.dispose();
   g.render=draw;document.querySelector('#ui').style.display='';
   if(view)view.visible=true;
   step(.25);check();return
  }
  if(junction){
   if(!g.weapons.holstered)I.tap('holster');step(.6);
   // Keep the approach and parapet as context, then walk the open road
   // east of the bridge. A straight chord from the corner hits masonry.
   P.teleport(at(-15,-103),Math.atan2(-21,8));P.pitch=-.07;step(1);
   const focus=at(42,-107).add(new V(0,.5,0));
   await frame('corner',P.eye().clone(),focus,75);
   await frame('bridge',new V(-2.8895,-5.225,-106.1133),focus,75);
   P.teleport(at(5,-109),Math.atan2(-21,-3));step(.6);
   I.set('forward',true);
   for(let i=0;i<=120;i++){
    if(i)g.step(1/hz,1/hz);
    const lens=P.eye().clone();
    await frame('cross-'+String(i).padStart(3,'0'),lens,focus,75,true);
    if(i===0||i===120)await frame(i?'crossing':'exit',lens,focus,75)
   }
   I.clear();step(.3);
   for(const [name,x,z,u,v] of [['service',40.8,-102.5,-8.9,-112.8],['curb',38,-122,20,-107]]){
    const a=at(x,z);P.teleport(a,Math.atan2(x-u,z-v));step(.5);
    await frame(name,a.clone().add(new V(0,1.54,0)),at(u,v).add(new V(0,.5,0)),70)
   }
   P.teleport(at(69,-87),0);step(.6);
   await frame('metekhi',new V(10,16,-60),new V(35,10,-220),60);
   await frame('avlabari',new V(73.3,-7.52,-130.9675),new V(23.3,4.48,-250.9675),65);
   P.teleport(at(70,-122),0);P.pitch=0;step(.45);I.set('forward',true);step(2);I.clear();step(.35);
   const lens=P.eye().clone();
   await frame('bank-foot',lens,lens.clone().add(new V(-50,12,-120)),65);
   check();return
  }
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
  if(stride){
   await frame('verge',rail(8,11.5,.2),target,65);
   // Camera-only walk on far.js's scenic quay, within the city grid.
   // Keep the observer inland and sample the coarse grade under its paving.
   P.teleport(at(69,-87),0);step(1);
   await frame('bank',at(69,-87).add(new V(0,1.55,0)),new V(38,12,-225),65);
   await frame('metekhi',new V(10,16,-60),new V(35,10,-220),60);
   for(let i=0;i<=72;i++){
    const x=76-i*.075,z=-134.6+(x-75.8)*.147;
    const eye=new V(x,Math.max(-9.5,w.geo.coarse(x-1,z+7))+1.98,z+4);
    const aim=eye.clone().add(new V(-50,12,-120));
    g.step(1/hz,1/hz);
    await frame('quay-'+String(i).padStart(3,'0'),eye,aim,65,true);
    if(i===36)await frame('avlabari',eye,aim,65)
   }
   // Repeatable civilian stride. The real actor system drives pose and LOD.
   // Only the walking line, speed and lens are staged.
   rail(40,12,.5);
   subject=g.actors.spawn('civilian',{variant:5,id:'stride-control'});
   Object.assign(subject.rig,{seed:.4,phase:.4,t:20,style:0,blink:3.2});
   const place=(d,side)=>lane(d,side).add(new V(0,-.07,0));
   for(let i=-24;i<=192;i++){
    const distance=i<0?40:i<78?40-15*i/39:i<96?10-7*(i-78)/18:3;
    const along=30+1.4*i/hz;
    const offset=i<96?Math.min(2.6,distance*.866):2.598;
    const feet=place(along,11.7);
    subject.root.position.copy(feet);subject.root.rotation.y=Math.atan2(dx,dz);
    subject.setMove(1.4);
    const eye=place(along+Math.sqrt(distance*distance-offset*offset),11.7+offset).add(new V(0,1.61,0));
    const aim=feet.clone().add(new V(0,.98,0));
    C.position.copy(eye);C.lookAt(aim);C.fov=75;C.updateProjectionMatrix();
    P.teleport(eye.clone().add(new V(0,-1.54,0)),Math.atan2(eye.x-aim.x,eye.z-aim.z));
    P.pitch=Math.atan2(aim.y-eye.y,distance);
    g.step(1/hz,1/hz);
    if(i<0)continue;
    await frame('stride-'+String(i).padStart(3,'0'),eye,aim,75,true);
    if([0,39,78,96].includes(i))await frame('walker-'+Math.round(distance),eye,aim,75)
   }
   subject.dispose();subject=null;
   // Preserve the first 279 axes. The original quay lens clears the raised
   // masonry, but is over five metres above the joined city's fine terrain.
   // Repeat at a standing eye from the tested pavement on the approach.
   const foot=at(70,-122);
   P.teleport(foot,0);P.pitch=0;step(.45);
   I.set('forward',true);step(2);I.clear();step(.35);
   if(P.pos.z>foot.z-4||w.uptown.quay?.blocked(P.pos.x,P.pos.z,.3))throw Error('Quay approach blocked');
   const lens=P.eye().clone();
   await frame('bank-foot',lens,lens.clone().add(new V(-50,12,-120)),65);
   check();return
  }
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
 },{site,hz:report.hz,quality:report.quality,stride,junction,abano,sparse,bones:[B.footR,B.footL,B.handR,B.handL,B.hips]});
 const track=report.frames.filter(f=>f.name.startsWith(stride?'stride-':'track-'));
 if(junction)report.crossing=crossing(report.frames);
 else report.transitions=track.filter((f,i)=>i&&track[i-1].lod!==f.lod).map(({name,lod})=>[name,lod]);
 if(!junction)console.log('LOD changes',report.transitions);
 writeFileSync(dir+'/stats.json',JSON.stringify(report,null,1));
 assert.deepEqual(errors,[]);
 // Compare persisted numbers, since JSON normalizes signed zero.
 verify(JSON.parse(readFileSync(dir+'/stats.json')));
 console.log(dir,report.frames.length,'frames');
 if(abano&&process.argv.includes('--linen'))await (await import('./lib/abano-proof.mjs')).checkLinen(app,p)
}finally{await close()}
