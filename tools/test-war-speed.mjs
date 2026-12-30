// What the district war costs: the same walks in Rustaveli and Vera, untouched and freed, on Rebel and Partisan.
// node --no-warnings tools/gpu.mjs tools/test-war-speed.mjs [label] [--1440] [--reps=3] [--minutes=8] [--profile]
// --profile: only Rustaveli on Rebel, with the V8 profiler: which functions the time goes to (its own cost included).
// One process holds every setting of a size and takes them in turns, forwards and backwards, so that a slow minute of the
// machine does not fall on one of them only. First visits (shaders, textures) are reported apart.
// Method and limits as in perf-route.mjs: hidden window, uncapped rAF intervals. Not the frame rate a player sees.
// Result: shots/war-speed/<label>-<height>.json and a table on the console.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const profile=process.argv.includes('--profile');
const arg=(n,d)=>Number(process.argv.find(a=>a.startsWith('--'+n+'='))?.split('=')[1]??d);
const label=process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:'now';
assert.match(label,/^[a-z0-9][a-z0-9_-]*$/i);
const size=process.argv.includes('--1440')?[2560,1440]:[1280,720],reps=arg('reps',3),until=Date.now()+arg('minutes',8)*6e4;
const git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim();
const report={revision:git('rev-parse','--short','HEAD'),modified:git('status','--porcelain','--','src','assets'),size,quality:'high',passes:[]};
mkdirSync('shots/war-speed',{recursive:true});
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'wspeed',vsync:false,args:['--mute-audio','--ww-hidden','--force-device-scale-factor=1']});
// Ends by itself: a killed run would leave the window and the queue's lock behind
const guard=setTimeout(async()=>{console.error('Time limit');await close();process.exit(1)},until-Date.now()+75000);
const at=(list,q)=>{const s=[...list].sort((a,b)=>a-b);return s[Math.max(0,Math.ceil(q*s.length)-1)]},r1=x=>+x.toFixed(1),r2=x=>+x.toFixed(2),mean=l=>l.reduce((a,b)=>a+b,0)/l.length;
try{
 const cdp=profile?await p.context().newCDPSession(p):null,self={};let phase='';
 if(cdp){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:250})}
 await p.exposeFunction('warProfile',async on=>{
  if(!cdp)return;if(on){await cdp.send('Profiler.start');return}
  const {profile:q}=await cdp.send('Profiler.stop'),id=new Map(q.nodes.map(n=>[n.id,n])),to=self[phase]??={ms:0,own:{},all:{}};
  const name=n=>(n.callFrame.functionName||'(anonymous)')+' '+n.callFrame.url.split('/').pop()+':'+(n.callFrame.lineNumber+1),up=new Map();
  for(const n of q.nodes)for(const c of n.children||[])up.set(c,n.id);
  q.samples.forEach((s,i)=>{const ms=q.timeDeltas[i]/1000;to.ms+=ms;let n=id.get(s);to.own[name(n)]=(to.own[name(n)]||0)+ms;const seen=new Set();for(;n;n=id.get(up.get(n.id))){const k=name(n);if(!seen.has(k)){seen.add(k);to.all[k]=(to.all[k]||0)+ms}}})
 });
 await app.evaluate(({BrowserWindow},s)=>BrowserWindow.getAllWindows()[0].setContentSize(...s),size);
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:180000});
 report.gpu=await p.evaluate(async([w,h])=>{
  const g=window.__game,P=g.player,I=g.input,u=g.world.uptown,V=g.THREE.Vector3,frame=()=>new Promise(requestAnimationFrame);
  const place=(route,s,o)=>{const [x,z]=u.along(u.roads[route],s,o);return new V(x,g.world.groundAt(x,z)+.08,z)};
  await frame();await frame();
  if(innerWidth!==w||innerHeight!==h){g.renderer.setSize(w,h,false);g.camera.aspect=w/h;g.camera.updateProjectionMatrix();g.bus.emit('resize',{w,h})}
  P.godMode=true;Object.assign(g.settings,{quality:'high',renderScale:1,guide:false});g.bus.emit('settings',g.settings);g.step(.5);
  const clean=g.city.progression.snapshot();
  // ---- clocks round every system. on: only while a walk is measured
  const T={};let on=false,looks=0,slowest=0;
  const time=(o,k,name)=>{const f=o?.[k];if(typeof f!=='function')return;T[name]??=0;o[k]=function(...a){if(!on)return f.apply(this,a);const t=performance.now();try{return f.apply(this,a)}finally{T[name]+=performance.now()-t}}};
  for(const n of ['audio','ui','story','world','actors','weapons','player','ai','cine']){time(g[n],'update',n);time(g[n],'lateUpdate',n)}
  time(g.city,'update','city');time(g.city.life,'update','city.life');time(g,'render','render');
  // first draws of a place while he is put there: shaders and textures arrive in these
  {const f=g.render;g.render=function(...a){const t=performance.now();try{return f.apply(this,a)}finally{slowest=Math.max(slowest,performance.now()-t)}}}
  const pr=()=>g.renderer.info.programs.length;
  for(const [k,v] of Object.entries(g.city))if(k!=='life'&&v&&typeof v==='object'&&typeof v.update==='function')time(v,'update','city.'+k);
  for(const k of ['lineOfSight','raycast']){const f=g.physics[k];g.physics[k]=function(...a){looks++;return f.apply(this,a)}}
  // GPU time of whole frames, every sixth one: with the CPU this slow the intervals alone say nothing about the graphics card
  const gl=g.renderer.getContext(),tq=gl.getExtension('EXT_disjoint_timer_query_webgl2'),asked=[];let gpu=[],turn=0;
  {const f=g.render;g.render=function(...a){
   if(!on||!tq||turn++%6)return f.apply(this,a);
   const q=gl.createQuery();gl.beginQuery(tq.TIME_ELAPSED_EXT,q);try{return f.apply(this,a)}finally{gl.endQuery(tq.TIME_ELAPSED_EXT);asked.push(q)}}}
  const collect=()=>{const bad=gl.getParameter(tq.GPU_DISJOINT_EXT);while(asked.length&&gl.getQueryParameter(asked[0],gl.QUERY_RESULT_AVAILABLE)){const q=asked.shift(),ns=gl.getQueryParameter(q,gl.QUERY_RESULT);gl.deleteQuery(q);if(!bad&&ns>0)gpu.push(+(ns/1e6).toFixed(2))}};
  const PLACES={rustaveli:[0,1112,1172,-10.6],vera:[0,2846,2906,-10.6]};
  const count=()=>{
   const o={all:0,m75:0,m150:0,m240:0,drawn:0,farPosed:0,actors:g.actors.list.size,actorsDrawn:0};
   for(const e of g.ai.enemies)if(e.alive){const d=e.pos.distanceTo(P.pos),v=e.actor.root.visible;o.all++;if(d<75)o.m75++;if(d<150)o.m150++;if(d<240)o.m240++;if(v&&e.actor.vis)o.drawn++;if(v&&d>240)o.farPosed++}
   for(const a of g.actors.list)if(a.root.visible&&a.vis)o.actorsDrawn++;return o};
  window.warWalk=async({where,freed,level})=>{
   g.hold=true;I.clear?.();slowest=0;const known=pr(),[route,from,to,o]=PLACES[where];
   g.city.progression.restore(clean);if(freed)g.city.war.win(where);
   g.startMission(level,{skipIntro:true});for(let i=0;i<4;i++)g.step(.03,.03);
   for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);g.step(.65);g.story.hush?.();P.godMode=true;
   if(!g.weapons.holstered)I.tap('holster');
   g.city.weather.advance((13-g.city.weather.hour+24)%24);
   const start=place(route,from,o),end=place(route,to,o),path=g.nav.path(start,end);
   if(!path?.length)throw Error('No way in '+where);
   const yaw=Math.atan2(-(end.x-start.x),-(end.z-start.z));
   // he comes up the street, as the soldiers' places expect: they are filled before he can see them
   for(const [back,s] of [[210,3],[130,3],[60,2],[0,14]]){P.teleport(place(route,from-back,o),yaw);P.pitch=-.03;g.step(s)}
   if(g.city.war.free(where)!==freed)throw Error('Wrong state of '+where);
   if(!g.weapons.holstered)throw Error('Gun in hand');
   // one frame with another name pins the quality: the game may not lower it halfway
   g.settings.quality='pinned';g.hold=false;await frame();await frame();g.settings.quality='high';
   let t0=performance.now(),settle=[],l=t0;while(l-t0<1500){await frame();const n=performance.now();settle.push(n-l);l=n}
   const first={programs:pr()-known,slowestDraw:Math.round(slowest)};await window.warProfile(true);
   const F=[],men=[],heavy=[],sum={};let k=0,way=0,stuck=0,best=1e9,px=P.pos.x,pz=P.pos.z,metres=0,alert='calm';
   I.set('forward',true);for(const n in T)T[n]=0;looks=0;gpu=[];on=true;let last=performance.now(),programs=pr();const begin=last;
   while(k<path.length&&last-begin<11000){
    await frame();const now=performance.now(),sp=g.cine.post.scenePass,ms=now-last,row={ms:+ms.toFixed(2),calls:sp.calls,tris:sp.tris,looks};
    const own=Object.entries(T).filter(([n])=>!n.startsWith('city.')).reduce((a,[,v])=>a+v,0);row.cpu=+own.toFixed(2);row.render=+T.render.toFixed(2);
    if(ms>50){const n=pr();heavy.push({t:Math.round(now-begin),ms:Math.round(ms),cpu:Math.round(own),programs:n-programs,top:Object.entries(T).filter(([n])=>n!=='city').sort((a,b)=>b[1]-a[1]).slice(0,3).map(([n,v])=>n+' '+v.toFixed(1))})}
    programs=pr();if(tq&&F.length%6===3)collect();
    for(const n in T){(sum[n]??=[0,0]);sum[n][0]+=T[n];sum[n][1]=Math.max(sum[n][1],T[n]);T[n]=0}looks=0;
    F.push(row);if(F.length%25===1)men.push(count());
    if(g.ai.alert!=='calm'||g.city.occupation.wanted)alert=g.ai.alert+(g.city.occupation.wanted?' wanted':'');
    const q=path[k],dx=q.x-P.pos.x,dz=q.z-P.pos.z,d=Math.hypot(dx,dz);
    if(d<.7){k++;best=1e9}else{P.yaw=Math.atan2(-dx,-dz);if(d<best-.05){best=d;stuck=now}else if(now-stuck>700){way=now+500;stuck=now+500}}
    I.set('right',now<way);metres+=Math.hypot(P.pos.x-px,P.pos.z-pz);px=P.pos.x;pz=P.pos.z;last=now
   }
   on=false;I.set('forward',false);I.set('right',false);g.hold=true;await window.warProfile(false);if(tq){await new Promise(r=>setTimeout(r,200));collect()}
   if(g.state!=='playing'||g.errors.length||g.cine.post.quality!=='high')throw Error([g.state,g.errors.join('|'),g.cine.post.quality].join());
   return {where,freed,level,density:+g.city.war.density(where).toFixed(2),metres:+metres.toFixed(1),alert,first,settleWorst:Math.round(Math.max(...settle)),buffer:[g.renderer.domElement.width,g.renderer.domElement.height],target:[g.cine.post.composer.readBuffer.width,g.cine.post.composer.readBuffer.height],gpu,frames:F,men,heavy,sum:Object.fromEntries(Object.entries(sum).map(([n,[a,b]])=>[n,[+(a/F.length).toFixed(3),+b.toFixed(1)]]))}
  };
  const e=gl.getExtension('WEBGL_debug_renderer_info');return e&&gl.getParameter(e.UNMASKED_RENDERER_WEBGL)
 },size);
 const cells=[];for(const level of ['rebel','partisan'])for(const where of ['rustaveli','vera'])for(const freed of [false,true])cells.push({where,freed,level});
 const plan=[...cells.filter(c=>c.level==='partisan').map(c=>({...c,rep:0}))];
 for(let r=1;r<=reps;r++)plan.push(...(r%2?cells:[...cells].reverse()).map(c=>({...c,rep:r})));
 if(profile){plan.length=0;for(const freed of [false,true,true,false])plan.push({where:'rustaveli',freed,level:'rebel',rep:1})}
 for(const c of plan){phase=c.freed?'freed':'untouched';
  if(Date.now()>until){console.log('Out of time before',c);report.cut=true;break}
  const q=await p.evaluate(c=>window.warWalk(c),c),ms=q.frames.map(f=>f.ms),avg=k=>mean(q.men.map(m=>m[k]));
  assert.deepEqual(q.buffer,size);assert.deepEqual(q.target,size,'The 3D picture has another size');
  const row={...c,density:q.density,alert:q.alert,metres:q.metres,frames:ms.length,gpu:r2(at(q.gpu,.5)??0),gpu95:r2(at(q.gpu,.95)??0),gpuN:q.gpu.length,p50:r2(at(ms,.5)),p95:r2(at(ms,.95)),over50:ms.filter(x=>x>50).length,worst:Math.round(Math.max(...ms)),settleWorst:q.settleWorst,first:q.first,
   cpu:r2(mean(q.frames.map(f=>f.cpu))),render:r2(mean(q.frames.map(f=>f.render))),looks:r1(mean(q.frames.map(f=>f.looks))),calls:Math.round(at(q.frames.map(f=>f.calls),.5)),ktris:Math.round(at(q.frames.map(f=>f.tris),.5)/1000),
   men:Object.fromEntries(Object.keys(q.men[0]).map(k=>[k,r1(avg(k))])),sum:q.sum,heavy:q.heavy,ms};
  report.passes.push(row);writeFileSync(`shots/war-speed/${label}-${size[1]}.json`,JSON.stringify(report));
  console.log(JSON.stringify({...row,sum:undefined,ms:undefined,heavy:row.heavy.slice(0,4)}))
 }
 // ---- the table: every setting over its repeats, with the lowest and highest of each
 report.table=cells.map(c=>{
  const l=report.passes.filter(q=>q.rep&&q.level===c.level&&q.where===c.where&&q.freed===c.freed);if(!l.length)return null;
  const span=(f,d=1)=>{const a=l.map(f);return +mean(a).toFixed(d)+' ('+Math.min(...a).toFixed(d)+'-'+Math.max(...a).toFixed(d)+')'};
  const sys={};for(const n in l[0].sum)sys[n]=[r2(mean(l.map(q=>q.sum[n][0]))),Math.max(...l.map(q=>q.sum[n][1]))];
  return {...c,n:l.length,alert:l.map(q=>q.alert).join(),near75:span(q=>q.men.m75),near150:span(q=>q.men.m150),near240:span(q=>q.men.m240),drawn:span(q=>q.men.drawn),actorsDrawn:span(q=>q.men.actorsDrawn),calls:span(q=>q.calls,0),ktris:span(q=>q.ktris,0),
   cpu:span(q=>q.cpu,2),render:span(q=>q.render,2),gpu:span(q=>q.gpu,2),gpu95:span(q=>q.gpu95,2),p50:span(q=>q.p50),p95:span(q=>q.p95),over50:l.map(q=>q.over50).join('/')+' of '+l.reduce((a,q)=>a+q.frames,0),sys}
 }).filter(Boolean);
 for(const t of report.table)console.log(JSON.stringify({...t,sys:Object.fromEntries(Object.entries(t.sys).filter(([,v])=>v[0]>=.03||v[1]>8).sort((a,b)=>b[1][0]-a[1][0]))}));
 for(const [k,q] of Object.entries(self)){
  const n=report.passes.filter(c=>c.freed===(k==='freed')).reduce((a,c)=>a+c.frames,0),top=(o,m)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,m).map(([f,v])=>(v/n).toFixed(3)+'  '+f).join('\n');
  console.log('\n'+k+', '+n+' frames, ms per frame\nself\n'+top(q.own,32)+'\nwith what it calls\n'+top(q.all,60))
 }
 writeFileSync(`shots/war-speed/${label}-${size[1]}.json`,JSON.stringify(report));
 assert.ok(report.passes.every(q=>q.metres>12),'A walk was blocked')
}finally{clearTimeout(guard);await close()}
