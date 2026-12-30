// WW_PACKAGED=1 node tools/gpu.mjs tools/test-base-views.mjs baseA
// Visual inspection only. Stage post-Stairs free roam and each observer.
// Keep movement, collision, the live roster, weather and HUD; freeze enemy AI.
// Stage clearance and gate flags for the interior. Never use this to infer
// that a credential is obtainable or that a player can reach the room.
import {open} from './lib/open.mjs';
import {execFileSync} from 'node:child_process';
import {packageDir} from './lib/package-location.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const label=process.argv[2]||'baseA';
assert.match(label,/^[a-z0-9_-]+$/i);
const dir='shots/benchmark/'+label;
mkdirSync('shots/benchmark',{recursive:true});mkdirSync(dir);
const report={version:process.env.WW_PACKAGED==='1'?readFileSync(packageDir+'/version.txt','utf8').trim():'dev '+execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim(),frames:[],errors:[]};
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'base-views',args:['--ww-hidden','--mute-audio','--force-device-scale-factor=1']});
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
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:540000});
 await p.exposeFunction('baseView',shot);
 const ids=await p.evaluate(()=>{
  const g=__game,{story:S,input:I,city:c}=g;
  if(g.errors.length||!g.world.uptown?.survey||g.replayId||g.mission.id!=='stairs')throw Error('Invalid start '+g.errors);
  for(let i=0;i<5;i++)g.step(1/30);
  for(const phase of ['roof','scout','power','radios','out'])S.advance(phase);
  g.step(.7);S.hush();if(!g.weapons.holstered)I.tap('holster');g.step(1);
  if(!S.roaming||!g.weapons.holstered)throw Error('Not on foot in free roam');
  c.weather.advance((12-c.weather.hour+24)%24);
  g.ai.update=()=>{};

  if(!c.bases?.sites?.length)throw Error('Missing full-scale facilities');
  return c.bases.sites.map(s=>s.id)
 });
 assert.equal(new Set(ids).size,6);
 // Check the real shortcut on a fresh map before staging the first gate.
 const press=async key=>{await p.keyboard.press(key);await p.evaluate(()=>__game.step(.2))};
 await press('KeyM');
 report.choices=[];
 for(let i=0;i<=ids.length;i++){
  await press('KeyB');
  report.choices.push(await p.evaluate(()=>document.querySelector('.street-index .chosen span')?.textContent));
  if(i===0)await shot({name:'map'})
 }
 await press('Enter');await shot({name:'marked'});
 await press('KeyM');
 report.pin=await p.evaluate(()=>{
  const g=__game,pin=g.city.pin,result={id:pin?.base,label:pin?.label,binoculars:!!g.player.binoculars};
  g.city.pin=null;g.city.footpath=null;
  if(g.player.binoculars)g.player.dropBinoculars();
  return result
 });
 console.log('Map',report.choices,report.pin);
 for(const id of ids){
  await p.evaluate(async id=>{
   const g=__game,{camera:C,player:P,city:c}=g,s=c.bases.sites.find(q=>q.id===id),{at}=s;
   const round=x=>+x.toFixed(3),array=q=>q.toArray().map(round),render=g.render;
   function move(pos,to){
    P.teleport(pos.clone().setY(pos.y+.08),Math.atan2(pos.x-to.x,pos.z-to.z));
    P.pitch=Math.atan2(to.y-P.pos.y-1.62,Math.hypot(pos.x-to.x,pos.z-to.z))
   }
   function wait(t){
    try{g.render=()=>{};g.step(t,1/30)}finally{g.render=render}
   }
   async function view(name,pos,to,inspection=false){
    const eye=C.position.clone(),angle=C.quaternion.clone();
    try{
     if(inspection){C.position.copy(pos);C.lookAt(to)}
     else{move(pos,to);wait(.4)}
     for(let j=0;j<5;j++)render(1/60);
     if(g.errors.length||g.state!=='playing')throw Error(id+' '+name+' '+g.state+' '+g.errors);
     const {calls,tris}=g.cine.post.scenePass;
     let prototype=false;
     if(name==='prototype')g.scene.traverseVisible(m=>{
      if(m.name.startsWith('w:prototype-'+id))prototype=true
     });
     await window.baseView({name:id+'-'+name,facility:s.label,reward:s.reward,inspection,prototype,
      position:array(P.pos),offset:inspection?null:round(P.pos.distanceTo(pos)),eye:array(C.position),
      rotation:array(C.quaternion),fov:C.fov,calls,tris,mode:P.mode,grounded:P.grounded,
      guards:g.ai.enemies.filter(e=>e.baseGuard===id).length,prompt:P.promptText??null,
      quality:g.settings.quality,size:[innerWidth,innerHeight]})
    }finally{if(inspection){C.position.copy(eye);C.quaternion.copy(angle)}}
   }
   // Look away while the site streams in, then face the actual entry.
   move(s.approach,at(0,160));wait(1);g.story.hush();
   await view('street',s.approach,at(0,54,2.6));
   await view('gate',at(0,62),at(-4,48,1.7));
   await view('overview',at(-45,96,92),at(0,9),true);
   if(id==='baths'||id==='mast')await view('grade',at(-42,-89,46),at(0,-12),true);
   if(id==='baths')await view('lane',at(0,111,19),at(0,56),true);
   // Post credential, vehicle gate open. Hold the second layer shut.
   s.state.cards[1]=s.state.open[1]=true;
   await view('yard',at(11,40),at(-30,36,1.8));
   if(id==='baths'||id==='stairs'){
    await view('officer',at(-10,61),at(-14,58,1.2));
    await view('disconnect',at(-11,46),at(-13,45,1.14));
    await view('gun',at(-22,37),at(-27,33,1.45));
    await view('carriage',at(-26.7,36),at(-26.45,33.35,1.15));
    await view('tower',at(34,43),at(47,48,5.6));
    await view('reader',at(3,30),at(2.85,27,1.5))
   }
   s.state.cards[2]=s.state.open[2]=true;
   await view('plant',at(0,22),at(6,-10,2.4));
   await view('industry',at(-27,-7),at(17,8,2.4));
   await view('hall',at(0,-10),at(0,-15,2.6));
   if(id==='baths'){
    const east=at(0,0,6).setX(175);
    await view('ridge',at(0,0).setX(115),east);
    await view('ridge-high',at(0,0,16).setX(115),east,true)
   }
   if(id==='mast'){
    await view('walker',at(13,-2),at(8,-6,1.55));
    await view('walker-side',at(10,-11),at(8,-6,1.55));
    await view('walker-cab',at(4,-6),at(8,-6,1.75))
   }
   if(id==='baths'||id==='stairs'){
    await view('hatch',at(28,-21),at(23,-26,3.9));
    await view('vault',at(0,-20),at(0,-31,1.65));
    await view('console',at(-14,-35.8),at(-14,-38,1.2));
    await view('bench',at(16.5,-42),at(20,-42,1.2))
   }
   s.state.cards[3]=s.state.open[3]=true;
   await view('prototype',at(.65,-36.45),at(0,-38,1.36))
  },id)
 }
 report.errors.push(...await p.evaluate(()=>__game.errors));save();
 assert.deepEqual(report.errors,[]);
 assert.ok(ids.includes(report.pin.id),'No base pin');
 assert.equal(new Set(report.choices).size,ids.length);
 assert.equal(report.choices[0],report.choices.at(-1));
 assert.equal(report.pin.binoculars,false,'Map shortcut opened binoculars');
 for(const id of ids){
  for(const angle of ['gate','plant','prototype']){
   const f=report.frames.find(q=>q.name===id+'-'+angle);
   assert.ok(f.offset<.5&&f.grounded&&(angle!=='prototype'||f.prototype),'Inspect '+JSON.stringify(f))
  }
 }
}finally{await close()}
