// Run via node tools/gpu.mjs tools/test-walkup-views.mjs walkupsA
// Stage free roam, locations and post-capture saves. Only forward input and
// yaw drive the core path. Log and fail any reposition used for art coverage.
import {open} from './lib/open.mjs';
import {execFileSync} from 'node:child_process';
import {packageDir} from './lib/package-location.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
// --expanded: survey only. The two new openings share a single running city.
const expanded=process.argv.includes('--expanded');
const layouts=expanded?['slim','split']:['full','compact'];
const label=process.argv.slice(2).find(a=>!a.startsWith('--'))||(expanded?'expandedA':'walkupsA');
assert.match(label,/^[a-z0-9_-]+$/i);
const dir='shots/benchmark/'+label;
mkdirSync('shots/benchmark',{recursive:true});mkdirSync(dir);
const report={version:process.env.WW_PACKAGED==='1'?readFileSync(packageDir+'/version.txt','utf8').trim():'dev '+execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim(),frames:[],errors:[]};
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'walkup-views',args:['--ww-hidden','--mute-audio','--force-device-scale-factor=1']});
const save=()=>writeFileSync(dir+'/stats.json',JSON.stringify(report,null,1));
async function shot(info){
 await new Promise(resolve=>setTimeout(resolve,190));
 const buf=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toJPEG(95).toString('base64'));
 writeFileSync(dir+'/'+info.name+'.jpg',Buffer.from(buf,'base64'));report.frames.push(info);save();
 console.log(info.name,info.position??info.eye??'',info.guards===undefined?'':info.guards+' guards, offset '+info.offset)
}
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1920,1080));
 p.on('pageerror',e=>report.errors.push(e.message));
 await p.exposeFunction('walkView',shot);
 for(const layout of layouts){
  if(layout==='compact')await p.goto(new URL('?city=1&mission=stairs&survey=0&auto=1&hold=1',p.url()).href,{timeout:360000});
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:540000});
  report[layout]=await p.evaluate(async layout=>{
   const g=__game,{player:P,input:I,camera:C,story:S,city:c,render}=g,u=g.world.uptown;
   if(g.errors.length||!!u.survey!==(layout!=='compact')||g.replayId||g.mission.id!=='stairs')throw Error('Wrong layout '+g.errors);
   if(layout!=='split'){
    for(let i=0;i<5;i++)g.step(1/30);
    for(const phase of ['roof','scout','power','radios','out'])S.advance(phase);
    g.step(.7);S.hush();if(!g.weapons.holstered)I.tap('holster');g.step(1)
   }
   if(!S.roaming||!g.weapons.holstered)throw Error('Not on foot in free roam');
   c.weather.advance((12-c.weather.hour+24)%24);g.ai.update=()=>{};
   const round=x=>+x.toFixed(3),array=p=>p.toArray().map(round);
   const route={sites:u.walkups.map(t=>t.id),errors:[],assists:[],ticks:0};
   function tick(t){
    try{g.render=()=>{};g.step(t,1/30)}finally{g.render=render}
   }
   function face(to){
    const dx=P.pos.x-to.x,dz=P.pos.z-to.z;
    P.yaw=Math.atan2(dx,dz);
    P.pitch=Math.atan2(to.y-P.pos.y-1.62,Math.hypot(dx,dz))
   }
   function place(pos,to){
    I.clear();P.teleport(pos.clone().setY(pos.y+.09),Math.atan2(pos.x-to.x,pos.z-to.z));
    face(to);tick(.42);S.hush()
   }
   async function view(name,pos,to,relief){
    if(pos)place(pos,to);else{face(to);tick(.18)}
    for(let j=0;j<5;j++)render(1/60);
    if(g.errors.length||g.state!=='playing')throw Error(name+' '+g.state+' '+g.errors);
    const {calls,tris}=g.cine.post.scenePass;
    const active=[];
    g.scene.traverseVisible(m=>{if(m.name.startsWith('w:relief-'))active.push(m.name)});
    if(relief&&!active.some(m=>m.startsWith('w:relief-'+relief)))route.errors.push(name+' missing relief');
    await window.walkView({name,position:array(P.pos),eye:array(C.position),rotation:array(C.quaternion),
     offset:pos?round(P.pos.distanceTo(pos)):null,staged:!!pos,active,grounded:P.grounded,
     calls,tris,fov:C.fov,assists:route.assists.length,quality:g.settings.quality})
   }
   const address={slim:19074,split:13094,full:21507,compact:'Vera terrace'}[layout];
   const q=u.walkups.find(t=>t.id===address);
   if(!q||layout==='slim'&&(!q.small||q.side!==0)||layout==='split'&&(q.small||q.v!==13))
    throw Error('Missing '+layout+' entrance '+address);
   const {at,path,levels}=q,h=q.roof-q.y;
   route.id=q.id;route.levels=levels;route.height=h;
   await view(layout+'-street',at(0,8,-q.sill),at(0,0,2.5));
   await view(layout+'-entry',path[0],at(0,-2,1.55));
   route.startError=round(P.pos.distanceTo(path[0]));
   const poses=new Map([[2,['first',at(-1.18,-6,2.87)]],[5,['turn',at(1.18,-6.1,q.rise*.5+1.6)]],
    [8,['return',at(1.18,-2.5,q.rise+1.57)]],[path.length-4,['top',at(1.18,-2.5,h+1.5)]],
    [path.length-2,['exit',at(q.side*4,-1.25,h+1.5)]],[path.length-1,['roof',at(q.side*4,40,h-7)]]]);
   if(q.small){
    // The last half-flight opens toward the back, opposite the normal side exit.
    poses.set(2,['first',at(-.95,-5.45,q.rise*.5+1.32)]);
    poses.set(5,['turn',at(.95,-5.45,q.rise*.5+1.6)]);
    poses.set(path.length-4,['top',at(0,-8.9,h+1.48)]);
    poses.set(path.length-2,['exit',at(0,-10.5,h+1.5)]);
    poses.set(path.length-1,['roof',at(0,-40,h-6)])
   }
   for(let i=1;i<path.length;i++){
    const v=path[i];
    I.set('forward',true);
    for(let j=0;j<95;j++){
     const dx=P.pos.x-v.x,dz=P.pos.z-v.z;
     // Release a fifth of a metre early for normal walking deceleration.
     if(Math.hypot(dx,dz)<.26)break;
     P.yaw=Math.atan2(dx,dz);P.pitch=0;tick(1/30);route.ticks++
    }
    I.clear();tick(.16);
    if(P.pos.distanceTo(v)>.48||!P.grounded){
     route.assists.push({i,pos:array(P.pos),target:array(v)});
     if(route.assists.length===1)await view(layout+'-blocked',null,v.clone().setY(v.y+1.45));
     place(v,path[i+1]??q.at(0,5,h))
    }
    if(poses.has(i)){const [tag,to]=poses.get(i);await view(layout+'-'+tag,null,to)}
   }
   route.roofError=round(P.pos.distanceTo(path.at(-1)));
   if(layout==='full'){
    const b=c.bases.sites.find(t=>t.id==='baths'),a=b.at;
    await view('gate-held',a(0,62),a(-4,48,1.7));
    const saved=c.bases.snapshot();
    Object.assign(saved.sites[b.id],{captured:true,extracted:true});c.bases.restore(saved);
    await view('gate-free',a(0,62),a(-4,48,1.7),'base');
    await view('apron-free',a(0,71),a(0,54,2.3),'base');
    await view('yard-free',a(11,40),a(-30,36,1.8),'base');
    await view('hall-free',a(0,-10),a(0,-15,2.6),'base');
    await view('ridge',a(0,0).setX(115),a(0,0,6).setX(175));
    const prison=c.prisons.sites.find(t=>t.district==='baths'),p=prison.at,ps=c.prisons.snapshot();
    await view('prison-held',p(0,41),p(0,30,2.5));
    Object.assign(ps.sites[prison.id],{keys:true,people:{rows:prison.people.prisoners.map(()=>({state:'escaped'}))}});
    c.prisons.restore(ps);
    await view('prison-free',p(0,41),p(0,30,2.5),'prison');
    await view('prison-yard',p(0,16),p(0,-3,2.65),'prison');
    await view('prison-keys',p(-9,23.5),p(-9,21,1),'prison')
   }
   return route
  },layout);
  console.log(layout,JSON.stringify(report[layout]));save()
 }
 assert.deepEqual(report.errors,[]);
 for(const r of layouts.map(key=>report[key])){
  assert.deepEqual(r.errors,[]);
  assert.deepEqual(r.assists,[]);
  assert.ok(r.startError<.5&&r.roofError<.5)
 }
}finally{await close()}
