// One district freed by playing it: Freedom Square on Rebel, by a scripted player with keys and mouse only (tools/lib/district-bot.mjs).
// Vulnerable, nothing staged in the district. Shortest honest way to a free district: the chapters go in order and The Second Winter is the
// first, so every other district needs it as well, besides its own chapter. Sololaki has one picket fewer but two chapters.
// Staged, and only this: The Stairs counts as played (the free city begins after it). Each stage continues from the game's own save.
//   node --no-warnings tools/gpu.mjs tools/test-district-play.mjs [fresh] stage [stage ...]
//   practice winter [x1.4] [resume] [god:SECTION ...]: the chapter alone, without a campaign, with the authored number of men (or 1.4 times).
//     resume: from the game's own last checkpoint of the run before. god:yard|lift|key|gas|Gela|slope|Lyutov|fight|door: that section is STAGED (god mode); god:late: no god mode, he only lets the Colonel's order run out, for the fight after it
//   [fresh] stairs [god:roof|scout|power|radios|out]: The Stairs itself, in the city page from its start (nothing staged), until free roam is saved and
//     survives a reload. It keeps its own save, stairs-save.json; without `fresh` it goes on from there.
//   [fresh] baths [roof] [god:scout|cable|north|clear|flag|...]: The Baths. fresh: from the main menu with empty storage, New campaign, Full-scale streets, Rebel,
//     Begin story (the film is skipped with Enter after a look). Through the flag and Betlemi into The Stairs; roof: its first two steps after a reload. Own save: baths-save.json
//   near:ID    PLACED 55 to 85 m from the target at the start of each life if he is more than 120 m away; the rest is played
//   stage:ID   STAGED, not played: the receipt of that place is given (one the bot could not take); printed as such
//   freed      real bus, real [E], real trip, return and save. The mission itself is STAGED (ended by its own 'complete' state), printed as such
//   stages: depot, liberty-outpost-1, liberty-outpost-2, liberty-outpost-3, bus, winter
// Saves, pictures and reports: shots/district-play/. A death goes through the button of the death screen and is counted.
// The aim is findings. It fails only when the game reports errors or a stage cannot start.
import {open} from './lib/open.mjs';import {district} from './lib/district-bot.mjs';import {operation,returned} from './lib/operation.mjs';import fs from 'node:fs';
const out='shots/district-play/',KEY='ww.city.v1',CITY='?city=1&survey=1&mission=stairs&auto=1&hold=1&diff=rebel';
const args=process.argv.slice(2),fresh=args.includes('fresh'),practice=args.includes('practice'),gods=args.filter(a=>a.startsWith('god:')).map(a=>a.slice(4)),trail=out+'winter-save.json',stages=args.filter(a=>!/^(fresh|practice|resume|x1\.4|god:.*)$/.test(a)),BUDGET=4.2*60e3,HARD=4.8*60e3,LIVES=5,t0=Date.now(),chapter=['stairs','baths','roof'].includes(stages[0]),bathing=chapter&&stages[0]!=='stairs',store=out+(bathing?'baths-save.json':chapter?'stairs-save.json':'save.json');
fs.mkdirSync(out,{recursive:true});if(fresh)fs.rmSync(store,{force:true});
const menu=bathing&&!fs.existsSync(store);
const field=stages[0]==='winter',{app,p,close}=await open({page:practice?'?mission=winter&auto=1&hold=1&diff=rebel':menu?'':CITY,tag:'freed',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
p.on('console',m=>/^@/.test(m.text())&&console.log(m.text()));p.on('pageerror',e=>console.log('PAGE ERROR',e.message));
// Whatever hangs in the page: five minutes, then the window goes and the GPU is free. The page's thread may be busy, so the main process ends it.
const watchdog=setTimeout(async()=>{console.log('WATCHDOG: the page did not come back, closing');
 setTimeout(()=>process.exit(1),25e3);
 await Promise.race([app.evaluate(({BrowserWindow})=>{for(const w of BrowserWindow.getAllWindows())w.webContents.forcefullyCrashRenderer()}).catch(()=>{}),new Promise(r=>setTimeout(r,4000))]);
 await close();process.exit(1)},Math.max(1000,HARD-(Date.now()-t0)));
let label='',code=0;const left=()=>BUDGET-(Date.now()-t0);
const install=async()=>{await ready();if(await p.evaluate(()=>!!window.__bot))return;await p.evaluate(`import('/src/ui/directory.js').then(m=>{(${district})(m.routeToStop)})`)};
const keep=async()=>{if(practice){fs.writeFileSync(trail,JSON.stringify(await p.evaluate(()=>({...localStorage}))));return true}const s=await p.evaluate(()=>({...localStorage}));if(s[KEY])fs.writeFileSync(store,JSON.stringify(s));return !!s[KEY]};
try{
 // his own save goes in before the page has built anything: one load instead of two
 const early=bathing&&!menu;if(early){const s=JSON.parse(fs.readFileSync(store,'utf8')),m=JSON.parse(s[KEY]).mission;await p.evaluate(s=>{localStorage.clear();for(const k in s)localStorage.setItem(k,s[k])},s);await p.goto('app://game/index.html'+CITY.replace('mission=stairs','mission='+m))}
 await ready();
 await p.exposeFunction('frameShot',async name=>{
  const jpg=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(88).toString('base64'));
  fs.writeFileSync(out+name+label+'.jpg',Buffer.from(jpg,'base64'))});
 if(practice){const old=args.includes('resume')&&fs.existsSync(trail)?JSON.parse(fs.readFileSync(trail,'utf8')):null;
  console.log('practice',JSON.stringify(await p.evaluate(async([old,more])=>{const g=__game;if(old)for(const k in old)localStorage.setItem(k,old[k]);const added=more?(await import('/src/city/war-force.js')).reinforce(g,1.4):0,from=old&&g.story.checkpoint.read();
   if(from)g.startMission(null,{from});else g.startMission('rebel',{skipIntro:true});return {added,men:g.ai.enemies.length,from:from?.why,phase:g.story.phase}},[old,args.includes('x1.4')])))}
 else if(menu){
  await p.waitForTimeout(1500);await p.evaluate(()=>frameShot('baths-menu'));console.log('storage at the start',await p.evaluate(()=>Object.keys(localStorage)));
  const press=async(name,o={})=>{await p.getByRole('button',{name}).first().click({timeout:15000});console.log('pressed',String(name))};
  await press(/New campaign/);await press(/Full-scale streets/);const go=p.waitForURL(/city=1/,{timeout:60000});await press(/^Rebel/);await go;await p.waitForLoadState('load');await ready();
  await p.waitForTimeout(800);console.log('arrived',JSON.stringify(await p.evaluate(()=>({url:location.search,state:__game.state,mission:__game.mission.id,difficulty:__game.difficultyId,screen:document.getElementById('ui').innerText.replace(/\s+/g,' ').slice(0,420)}))));await p.evaluate(()=>frameShot('baths-story'));
  await press(/Begin story/);await p.waitForTimeout(3500);await p.evaluate(()=>frameShot('baths-film'));console.log('film',await p.evaluate(()=>__game.state));await p.keyboard.press('Enter');
  await p.waitForFunction(()=>__game.state==='playing',null,{timeout:20000}).catch(()=>console.log('FAULT the film does not end with Enter'));await p.evaluate(()=>{__game.hold=true});console.log('playing',await p.evaluate(()=>__game.state+' '+__game.time.toFixed(1)))}
 else if(early)console.log('from his own save',JSON.stringify(await p.evaluate(()=>({mission:__game.mission.id,phase:__game.story.phase,roaming:__game.story.roaming,pos:__game.player.pos.toArray().map(Math.round),state:__game.state}))));
 else if(fs.existsSync(store)){const s=JSON.parse(fs.readFileSync(store,'utf8'));await p.evaluate(s=>{__game.city.reloading=true;localStorage.clear();for(const k in s)localStorage.setItem(k,s[k])},s);field?await p.goto('app://game/index.html?mission=winter&trip=winter&diff=rebel&hold=1'):await p.reload();await ready()}
 else if(chapter)console.log('The Stairs from its start',JSON.stringify(await p.evaluate(()=>({state:__game.state,phase:__game.story.phase,url:location.search}))));
 else{const kept=await p.evaluate(()=>{const g=__game;for(let i=0;i<6;i++)g.step(.03,.03);for(const k of ['roof','scout','power','radios','out'])g.story.advance(k);g.step(1.2,1/30);g.story.hush();return g.city.save()});console.log('fresh campaign, The Stairs staged, saved:',kept);await keep()}
 for(const arg of stages){
  const near=arg.startsWith('near:'),id=near?arg.slice(5):arg;
  if(id.startsWith('stage:')){const q=id.slice(6);await install();console.log('STAGED, NOT PLAYED:',q,JSON.stringify(await p.evaluate(q=>{const g=__game,W=g.city.war;q==='depot'?g.city.progression.award('fort:depot',{}):W.take(q);for(let i=0;i<60;i++)g.step(1/120,1/60);return {done:W.done(q),saved:g.city.save(),war:W.progress('liberty')}},q)));await keep();continue}
  if(id==='freed'){
   await install();const at=await p.evaluate(ms=>__bot.run('bus','bus',ms),left()-60e3);console.log('BUS',JSON.stringify({ok:at.ok,why:at.why,end:at.end,faults:at.faults,war:at.war}));
   if(at.why==='dead'||!at.ok){console.log('STAGE NOT DONE freed');break}
   const child=await operation(p,'winter');
   console.log('STAGED, NOT PLAYED: the mission winter',JSON.stringify(await child.evaluate(()=>{const g=__game,o={state:g.state,force:parent.__game.city.war.force('winter'),men:g.ai.enemies.length};g.startMission('rebel',{skipIntro:true});g.step(.2);g.setState('complete');return o})));
   await child.getByRole('button',{name:/Return to city|Read results/}).first().waitFor({timeout:15000});await p.evaluate(()=>frameShot('freed-results'));
   const read=child.getByRole('button',{name:'Read results'});if(await read.count())await read.click();
   await child.getByRole('button',{name:/Return to city/}).click();await returned(p);await ready();
   const f=await p.evaluate(async()=>{const g=__game,said=[],toast=g.ui.toast,events=[];g.ui.toast=(t,...a)=>{said.push(t);return toast.call(g.ui,t,...a)};g.bus.on('city:target',e=>events.push(e));if(g.state!=='playing')g.setState('playing');
    const o={after:g.city.war.progress('liberty')};for(let i=0;i<360;i++){g.step(1/120,1/60);if(i%60===0)await new Promise(r=>setTimeout(r))}
    const P=g.player,d=g.ai.enemies.filter(e=>e.alive&&e.pos.distanceTo(P.pos)<150);
    return {...o,free:g.city.war.free('liberty'),density:g.city.war.density('liberty'),soldiersWithin150:d.map(e=>e.id),said,events,target:g.city.target()?.label,ui:document.getElementById('ui').innerText.replace(/\s+/g,' ').slice(0,400),saved:g.city.save(),errors:g.errors}});
   console.log('FREED',JSON.stringify(f));
   const men=await p.evaluate(async()=>{const g=__game,P=g.player,out=[],n=()=>g.ai.enemies.filter(e=>e.alive&&e.pos.distanceTo(P.pos)<220).map(e=>e.id+' '+Math.round(e.pos.distanceTo(P.pos)));__bot.off();
    out.push(n());for(let k=0;k<3;k++){for(let i=0;i<1800;i++){g.step(1/60,1/30);if(i%60===0)await new Promise(r=>setTimeout(r))}out.push(n())}
    g.hold=false;await new Promise(r=>setTimeout(r,1500));g.hold=true;await frameShot('freed-city');return out});console.log('SOLDIERS LEFT, every 60 s of game time',JSON.stringify(men));await keep();
   await p.reload();await ready();const again=await p.evaluate(()=>({free:__game.city.war.free('liberty'),war:__game.city.war.progress('liberty')}));console.log('AFTER A RELOAD',JSON.stringify(again));
   if(!f.free||!again.free||f.errors.length)code=1;continue}
  let deaths=0,total=0,r;
  for(;;){
   if(left()<45e3){console.log('OUT OF TIME before',id);break}
   label=deaths?'-try'+(deaths+1):'';await install();
   if(field||chapter)await p.evaluate(()=>{__game.hold=true;if(!['playing','dead'].includes(__game.state))__game.setState('playing')});
   if(near)console.log('PLACED near',id,JSON.stringify(await p.evaluate(async id=>{const g=__game,to=__bot.place(id);for(let i=0;i<90;i++)g.step(1/120,1/60);return to},id)));
   r=await p.evaluate(([k,id,ms,gods])=>__bot.run(k,id,ms,gods),[id==='depot'?'fort':id==='bus'||id==='winter'||id==='stairs'||id==='baths'||id==='roof'?id:'outpost',id,left()-25e3,gods]);await keep();
   total+=r.seconds;const row={...r,deaths,total,label};fs.writeFileSync(out+id+label+'.json',JSON.stringify(row,null,1));
   const {events,said,...short}=row;console.log('RESULT',JSON.stringify(short));
   if(r.errors.length)code=1;
   if(r.why!=='dead')break;
   deaths++;if(deaths>=LIVES)break;
   // as a player: the button of the death screen
   const button=p.getByText(field?'Last checkpoint':'Reload campaign').first(),shown=await button.isVisible().catch(()=>false);console.log('death screen button shown:',shown);
   if(field){await button.click({timeout:8000}).catch(e=>console.log('FAULT button',e.message.slice(0,120)));await p.waitForFunction(()=>__game.player.alive&&__game.state!=='dead',null,{timeout:20000}).catch(()=>console.log('FAULT still dead after the button'));continue}
   await Promise.all([p.waitForEvent('load',{timeout:60000}).catch(()=>console.log('no page load after the button')),button.click({timeout:8000}).catch(e=>console.log('FAULT button',e.message.slice(0,120)))]);
   await ready();console.log('after the reload',JSON.stringify(await p.evaluate(()=>({state:__game.state,hold:__game.hold,url:location.search,pos:__game.player.pos.toArray(),hp:__game.player.health,war:__game.city.war.progress('liberty')}))));
   await p.evaluate(()=>{__game.hold=true;if(__game.state!=='playing')__game.setState('playing')})
  }
  if(!r||!r.ok){console.log('STAGE NOT DONE',id,r?.why);await keep();break}
  if(chapter){const saved=await p.evaluate(k=>{const d=JSON.parse(localStorage.getItem(k)||'null');return d&&{mission:d.mission,roaming:d.checkpoint?.story?.roaming,phase:d.checkpoint?.story?.phase,why:d.checkpoint?.why,guns:d.checkpoint?.weapons?.slots,prior:d.prior,pos:d.checkpoint?.player?.pos}},KEY);console.log('CITY SAVE',JSON.stringify(saved));
   // as a player: Pause, Reload campaign, and once more to confirm
   await p.evaluate(()=>{__bot.off();__game.setState('paused')});const again0=p.getByText('Reload campaign').first();await again0.click({timeout:8000});await Promise.all([p.waitForEvent('load',{timeout:60000}),p.getByText('Reload? Press again').first().click({timeout:8000})]);await ready();const again=await p.evaluate(async()=>{const g=__game;g.hold=true;if(g.state!=='playing')g.setState('playing');for(let i=0;i<120;i++)g.step(1/120,1/60);return {mission:g.mission.id,phase:g.story.phase,objectives:g.story.objectives.map(o=>o.id+' '+o.state),ammo:g.weapons.slots.map(s=>s.id+' '+(s.mag+s.reserve)),medkits:g.player.medkits,roaming:g.story.roaming,pos:g.player.pos.toArray().map(Math.round),target:g.city.target()?.label,next:g.city.chapters.nextId,guns:g.weapons.slots.map(s=>s.id),hp:g.player.health,errors:g.errors,screen:document.getElementById('ui').innerText.replace(/\s+/g,' ').slice(0,260)}});console.log('AFTER A RELOAD',JSON.stringify(again));await p.evaluate(async()=>{const g=__game;for(let k=0;k<8;k++){g.step(1/120,1/60);g.render(1/30)}await new Promise(r=>setTimeout(r,200));await frameShot('chapter-reloaded')});if(id==='baths'?saved?.mission!=='stairs'||again.mission!=='stairs':id==='stairs'&&(!saved?.roaming||!again.roaming)||again.errors.length)code=1}
  await keep();if(!practice)fs.copyFileSync(store,out+'save-'+id+'.json')
 }
}catch(e){code=1;console.error(e)}finally{clearTimeout(watchdog);await close()}
process.exit(code);
