// WW_PACKAGED=1 node tools/gpu.mjs tools/test-prison-views.mjs prisonA
// Visual inspection only. Stage post-Stairs free roam and each observer.
// Keep movement, collision, the live roster, weather and HUD; freeze enemy AI.
import {open} from './lib/open.mjs';
import {execFileSync} from 'node:child_process';
import {packageDir} from './lib/package-location.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const label=process.argv[2]||'prisonA';
assert.match(label,/^[a-z0-9_-]+$/i);
const dir='shots/benchmark/'+label;
mkdirSync('shots/benchmark',{recursive:true});mkdirSync(dir);
const report={version:process.env.WW_PACKAGED==='1'?readFileSync(packageDir+'/version.txt','utf8').trim():'dev '+execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim(),frames:[],errors:[]};
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'prison-views',args:['--ww-hidden','--mute-audio','--force-device-scale-factor=1']});
const save=()=>writeFileSync(dir+'/stats.json',JSON.stringify(report,null,1));
async function shot(info){
 await new Promise(resolve=>setTimeout(resolve,190));
 const buf=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).toJPEG(95).toString('base64'));
 writeFileSync(dir+'/'+info.name+'.jpg',Buffer.from(buf,'base64'));report.frames.push(info);save();
 console.log(info.name,info.position??info.eye??'',info.guards===undefined?'':info.guards+' guards, '+info.prisoners+' prisoners')
}
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1920,1080));
 p.on('pageerror',e=>report.errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:540000});
 await p.exposeFunction('prisonView',shot);
 const ids=await p.evaluate(()=>{
  const g=__game,{story:S,input:I,city:c}=g;
  if(g.errors.length||!g.world.uptown?.survey||g.replayId||g.mission.id!=='stairs')throw Error('Invalid start '+g.errors);
  for(let i=0;i<5;i++)g.step(1/30);
  for(const phase of ['roof','scout','power','radios','out'])S.advance(phase);
  g.step(.7);S.hush();if(!g.weapons.holstered)I.tap('holster');g.step(1);
  if(!S.roaming||!g.weapons.holstered)throw Error('Not on foot in free roam');
  c.weather.advance((12-c.weather.hour+24)%24);
  g.ai.update=()=>{};
  return c.prisons.sites.map(s=>s.id)
 });
 assert.equal(new Set(ids).size,6);
 // Render Sololaki first so a fresh map has not retained an unrelated pin.
 for(const id of ['stairs',...ids.filter(id=>id!=='stairs')]){
  await p.evaluate(async id=>{
   const g=__game,{camera:C,player:P,city:c}=g,s=c.prisons.sites.find(q=>q.id===id),{at}=s;
   const round=x=>+x.toFixed(3),array=q=>q.toArray().map(round);
   function move(pos,to){
    P.teleport(pos.clone().setY(pos.y+.08),Math.atan2(pos.x-to.x,pos.z-to.z));
    P.pitch=Math.atan2(to.y-P.pos.y-1.62,Math.hypot(pos.x-to.x,pos.z-to.z));
   }
   const render=g.render;
   function wait(t){
    try{g.render=()=>{};g.step(t,1/30)}finally{g.render=render}
   }
   async function view(name,pos,to){
    move(pos,to);wait(.4);
    for(let j=0;j<6;j++)render(1/60);
    if(g.errors.length||g.state!=='playing')throw Error(id+' '+name+' '+g.state+' '+g.errors);
    const {calls,tris}=g.cine.post.scenePass;
    await window.prisonView({name:id+'-'+name,position:array(P.pos),offset:round(P.pos.distanceTo(pos)),eye:array(C.position),
     rotation:array(C.quaternion),fov:C.fov,calls,tris,mode:P.mode,grounded:P.grounded,guards:g.ai.enemies.filter(e=>e.prisonGuard===id).length,
     prisoners:s.people.prisoners.filter(q=>q.actor).length,target:c.prisons.target()?.label,quality:g.settings.quality})
   }
   // Look away from the site for one streaming poll before turning back.
   move(s.approach,at(0,120));wait(1);
   await view('outer',s.approach,at(0,30,2));
   if(id==='baths'){
    // Physical movement on the north apron. Stop inside the front gate,
    // or preserve the collision location if an obstacle halted the walk.
    g.input.set('forward',true);
    for(let n=0;n<20&&P.pos.z<183;n++)wait(.43);
    g.input.clear();wait(.12);render(1/60);
    await window.prisonView({name:'baths-walk',position:array(P.pos),grounded:P.grounded,mode:P.mode})
   }
   await view('wicket',at(-17,37),at(-23,30,1.5));
   await view('inside',at(0,27),at(0,-3,1.55));
   if(id==='stairs'||id==='baths'){
    await view('tower',at(14,25),at(26,25,4.4));
    await view('keys',at(-8.6,19),at(-9,21,1));
    await view('hall',at(0,-11),at(-13,-13,1.4));
    await view('cell',at(-12.6,-14),at(-13,-18,1.2));
    await view('return',at(-22,-13),at(-23,30,1.6));
   }
   if(id==='baths'){
    await view('rear',at(0,-31),at(0,-60,4));
    await view('flank',at(31,0),at(55,15,4));
    await view('reverse',at(0,37),s.approach.clone().setY(s.approach.y+1.3));
   }
   // These inspection lenses are not player viewpoints.
   async function high(name,pos,target){
    const eye=C.position.clone(),angle=C.quaternion.clone();
    try{
     C.position.copy(pos);C.lookAt(target);
     for(let i=0;i<6;i++)render(1/60);
     await window.prisonView({name:id+'-'+name,eye:array(C.position),inspection:true})
    }finally{C.position.copy(eye);C.quaternion.copy(angle)}
   }
   await high('overhead',at(-36,59,54),at(0,12));
   if(id==='baths')await high('slope',at(50,-58,36),at(0,-3));
   if(id==='stairs')await view('gate',at(0,36),at(0,22,1.3))
  },id);
  if(id==='stairs'){
   const press=async key=>{await p.keyboard.press(key);await p.evaluate(()=>__game.step(.22))};
   await press('KeyM');await press('KeyI');
   await shot({name:'index'});
   await press('Enter');
   report.pin=await p.evaluate(()=>({id:__game.city.pin?.prison,label:__game.city.pin?.label}));
   await shot({name:'pinned'});
   await press('KeyM');await shot({name:'compass'});
   await p.evaluate(()=>{__game.city.pin=null;__game.city.footpath=null})
  }
 }
 report.errors.push(...await p.evaluate(()=>__game.errors));save();
 assert.ok(report.frames.find(q=>q.name==='baths-walk').position[2]>180,'Baths approach blocked');
 assert.deepEqual(report.errors,[]);assert.ok(ids.includes(report.pin.id),'Missing prison pin '+JSON.stringify(report.pin));
 for(const id of ids){
  const f=report.frames.find(q=>q.name===id+'-inside');
  assert.ok(f.offset<.5&&f.prisoners===12,'Inspect '+id+' '+JSON.stringify(f))
 }
}finally{await close()}
