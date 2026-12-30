// One slot of the blind player: the real game in a hidden window, driven from outside by keys, mouse and pictures only.
// Started by tools/blind-lease.mjs, which tools/gpu.mjs runs, never by hand. At most 180 s, then the ordinary pause (which saves if the game allows it) and out.
// In a fight the game cannot save it may instead wait once, frozen, for the next turn (rules and limits: lib/blind-park.mjs).
// Goes to the player: end frame, strip of the frames in between, seconds left. Goes to the sealed log only: position, state, alert, errors.
// Aids, all declared: the world stands still between commands (g.hold); no sound; storage is carried from slot to slot unchanged.
import {open} from './lib/open.mjs';import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';import {parks,closes,memory,waiting,foreign,bounded,fresh,WRAP,HARD,WAIT,ONCARD} from './lib/blind-park.mjs';
if(process.env.WW_PACKAGED==='1')throw Error('The blind player uses the development build only');
let t0=Date.now();const run=process.env.WW_BLIND_RUN||'run1',dir=path.resolve('shots/blind',run),box=dir+'/box',frames=dir+'/frames',sealed=dir+'/sealed',store=sealed+'/storage.json',KEY='ww.city.v1';
if(!/^[a-zA-Z0-9_-]+$/.test(run))throw Error('Choose a simple local blind run name');
for(const d of [box,frames,sealed])fs.mkdirSync(d,{recursive:true});
const seal=o=>fs.appendFileSync(sealed+'/log.jsonl',JSON.stringify({wall:new Date().toISOString(),slotSecond:Math.round((Date.now()-t0)/1000),...o})+'\n');
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),left=()=>Math.max(0,Math.round((WRAP-(Date.now()-t0))/1000));
const write=(f,o)=>{fs.writeFileSync(f+'.tmp',JSON.stringify(o));fs.renameSync(f+'.tmp',f)};
const lease=()=>{try{return JSON.parse(fs.readFileSync(dir+'/lease.json','utf8'))}catch{return null}},token=process.pid+'-'+Date.now(),host=o=>write(dir+'/host.json',{token,lease:held.id,...o});
let turn=1,held=lease(),parkedAt=0;if(!held)throw Error('Start with tools/blind.mjs');t0=held.started;host({parked:false});
const release=(how,code=0)=>write(dir+'/released.json',{id:held.id,how,code});
const own=()=>{let next=0;try{next=Number(fs.readFileSync(dir+'/slot.pid','utf8'))}catch{/* none */}return [held.queue,next]},someone=foreign();
const {app,p,close}=await open({tag:'blind',vsync:false,args:['--ww-hidden','--mute-audio','--force-device-scale-factor=1']});
// Always on. Out of time, waiting for longer than allowed, or the turn's owner is gone (its heartbeat stopped, for instance because the queue place was cancelled): close.
let closing=false;const guard=setInterval(async()=>{fs.writeFileSync(dir+'/host-beat','');if(closing)return;const why=parkedAt?(Date.now()-parkedAt>WAIT+15e3?'waited too long':null):Date.now()-t0>=HARD?'out of time':!fresh(dir+'/lease-beat')?'the owner of this turn is gone':null;if(!why)return;
 closing=true;seal({watchdog:why});await quit(why,1)},500);
// A close that hangs: end the game through the handle this process holds, never by a number from a file. WW_BLIND_HANG=1 plays such a hang for the trial.
async function quit(how,code){setTimeout(async()=>{let killed=false;const c=app.process();
 // the launcher this process started and still holds, with everything below it: the launcher alone leaves the game running (seen in the trial)
 if(c.exitCode===null&&!c.signalCode)try{execFileSync('taskkill',['/PID',String(c.pid),'/T','/F'],{windowsHide:true,stdio:'ignore',timeout:4000});killed=true}catch{/* gone */}seal({closeHung:how,killed});await sleep(700);release(how,code||1);process.exit(code||1)},5000);
 if(process.env.WW_BLIND_HANG==='1')await new Promise(()=>{});await close().catch(()=>{});release(how,code);process.exit(code)}
p.on('pageerror',e=>seal({pageError:e.message}));p.on('console',m=>m.type()==='error'&&seal({consoleError:m.text().slice(0,300)}));
const has=()=>p.evaluate(()=>!!window.__game).catch(()=>false);
// the game page counts as there once it is ready; the main menu has no game or an idle one
// a click where the button stands, with nothing scrolled into view for it
const plain=async b=>{const q=await b.boundingBox();if(q)await p.mouse.click(q.x+q.width/2,q.y+q.height/2)};
async function settled(){for(let k=0;k<400;k++){try{if(await p.evaluate(()=>document.readyState==='complete'&&(!window.__game||__game.ready||__game.errors?.length>0)&&document.getElementById('ui')?.innerText?.trim().length>0))return true}catch{/* between two pages */}if(Date.now()-t0>WRAP)return false;await sleep(200)}return false}
const freeze=on=>p.evaluate(on=>{if(window.__game){__game.hold=on;if(on&&__game.state==='playing')__game.render(0)}},on).catch(()=>{});
// The first pictures of a hidden window can fail (UnknownVizError) until it has drawn once: try again for a while.
const again=async f=>{for(let k=0;;k++)try{return await f()}catch(e){if(k>=20||!/UnknownVizError/.test(e.message))throw e;await sleep(250)}};
const jpg=(w,q)=>again(()=>app.evaluate(async({BrowserWindow},[w,q])=>{const i=await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true});return i.resize({width:w}).toJPEG(q).toString('base64')},[w,q]));
const truth=()=>p.evaluate(()=>{const g=window.__game,scrolled=[...document.querySelectorAll('html,body,#ui,#ui>*,#ui>*>*')].filter(e=>e.scrollTop).map(e=>[e.tagName+'#'+e.id+'.'+e.className,e.scrollTop,getComputedStyle(e).overflowY]).slice(0,4);if(!g?.player)return {menu:true,scrolled};const P=g.player;return {state:g.state,scrolled,mission:g.mission?.id,phase:g.story?.phase,time:+g.time.toFixed(1),pos:P.pos.toArray().map(v=>+v.toFixed(1)),yaw:+P.yaw.toFixed(2),mode:P.mode,hp:P.health,prompt:P.promptText||null,alert:g.ai?.alert,locked:g.input.locked,errors:g.errors?.length}}).catch(e=>({unreadable:e.message.slice(0,80)}));
let n=fs.readdirSync(frames).filter(f=>/^\d+\.jpg$/.test(f)).length,film=null;
async function strip(list){ // up to eight small pictures in one, left to right, top to bottom
 return app.evaluate(async({nativeImage},list)=>{const W=640,H=360,rows=Math.ceil(list.length/2),out=Buffer.alloc(W*2*H*rows*4);
  list.forEach((s,i)=>{const im=nativeImage.createFromBuffer(Buffer.from(s,'base64')).resize({width:W,height:H}),b=im.toBitmap(),x=i%2*W,y=(i>>1)*H;for(let r=0;r<H;r++)b.copy(out,((y+r)*W*2+x)*4,r*W*4,(r+1)*W*4)});
  return nativeImage.createFromBitmap(out,{width:W*2,height:H*rows}).toJPEG(82).toString('base64')},list)}
let from=p.url();
async function show(extra={}){
 await sleep(50);await settled();if(p.url()!==from){from=p.url();await sleep(1300)}await freeze(true);await sleep(120);const name=String(++n).padStart(4,'0');fs.writeFileSync(`${frames}/${name}.jpg`,Buffer.from(await jpg(1280,86),'base64'));
 const o={frame:`${frames}/${name}.jpg`.replaceAll('\\','/'),secondsLeft:left(),...extra};
 if(film?.length){const every=Math.ceil(film.length/8),pick=film.filter((_,i)=>i%every===0);fs.writeFileSync(`${frames}/${name}-strip.jpg`,Buffer.from(await strip(pick),'base64'));o.strip=o.frame.replace('.jpg','-strip.jpg')}
 seal({frame:name,truth:await truth()});return o}
const code=k=>({SHIFT:'ShiftLeft',CTRL:'ControlLeft',SPACE:'Space',ENTER:'Enter',ESC:'Escape',ESCAPE:'Escape',TAB:'Tab',UP:'ArrowUp',DOWN:'ArrowDown',LEFT:'ArrowLeft',RIGHT:'ArrowRight'})[k.toUpperCase()]||(/^[a-z]$/i.test(k)?'Key'+k.toUpperCase():/^\d$/.test(k)?'Digit'+k:(()=>{throw Error('unknown key '+k)})());
// The hidden window draws only about four frames a second, so nobody could play it in real time. While an action lasts the game takes its ordinary
// steps of 1/60 s by its own clock and draws only the pictures for the strip. A key held for two seconds is held for two seconds of the game.
// In menus the page runs by itself on the wall clock. The mouse is given to the game's own mouse input (a hidden window never gets the pointer).
const RUNS=/^(playing|intro|outro|dead)$/;
const chunk=(ms,dx,dy)=>p.evaluate(async([ms,dx,dy,R])=>{const g=window.__game,ok=new RegExp(R);if(!g||!ok.test(g.state))return null;
 g.hold=true;const n=Math.max(1,Math.round(ms*.06)),was=g.state,w0=performance.now();let i=0;
 for(;i<n&&g.state===was;i++){if(dx||dy)g.input.look(dx/n,dy/n);g.step(1/120,1/60);if(i%8===7)await new Promise(r=>setTimeout(r))}
 g.render(0);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return {steps:i,wall:Math.round(performance.now()-w0),changed:g.state!==was}},[ms,dx,dy,RUNS.source]).catch(()=>null);
async function during(ms,dx=0,dy=0){let done=0,wall=0;
 while(done<ms&&left()>0){const part=Math.min(750,ms-done),o=await chunk(part,dx*part/ms,dy*part/ms);
  if(!o){await freeze(false);const s=Math.min(part,left()*1000);await sleep(s);done+=s;continue}
  done+=part;wall+=o.wall;if(film&&part>=400)try{film.push(await jpg(640,80))}catch{/* the page is changing */}if(o.changed)break}
 if(wall>3000)seal({pace:{asked:ms,wall}})}
const button={LMB:'left',RMB:'right'},press=k=>button[k.toUpperCase()]?p.mouse.down({button:button[k.toUpperCase()]}):p.keyboard.down(code(k)),lift=k=>button[k.toUpperCase()]?p.mouse.up({button:button[k.toUpperCase()]}):p.keyboard.up(code(k));
async function act(text){
 for(const part of text.split(';').map(s=>s.trim()).filter(Boolean)){
  if(left()<=2)return 'cut short: the slot is over';
  const [verb,...a]=part.split(/\s+/),num=(i,d,max)=>{const v=Number(a[i]??d);if(!Number.isFinite(v))throw Error('bad number in: '+part);return Math.max(-max,Math.min(max,v))};
  if(verb==='tap'){for(const k of a[0].split(',')){await press(k);await during(70);await lift(k);await during(80)}}
  else if(verb==='hold'){const keys=a[0].split(',');if(!keys.every(k=>button[k.toUpperCase()]||code(k)))throw Error('unknown key');for(const k of keys)await press(k);try{await during(num(1,1,12)*1000,num(2,0,6000),num(3,0,3000))}finally{for(const k of keys.reverse())await lift(k)}}
  else if(verb==='look'){const dx=num(0,0,6000),dy=num(1,0,3000);await during(Math.max(120,Math.hypot(dx,dy)/1.6),dx,dy)}
  else if(verb==='wheel'){const n=Math.round(num(0,1,10));for(let k=0;k<Math.abs(n);k++){await p.mouse.wheel(0,n>0?-120:120);await during(60)}}
  else if(verb==='wait')await during(num(0,1,10)*1000);
  else if(verb==='click'){await p.mouse.move(num(0,640,1e4)*scale,num(1,360,1e4)*scale);await sleep(60);await p.mouse.down();await sleep(60);await p.mouse.up();await sleep(350)}
  else throw Error('unknown action: '+part);
 }}
let scale=1;
try{
 for(const f of fs.readdirSync(box))if(/^(?:shown|(?:ready|over|out-\d+)\.json(?:\.tmp)?|in-\d+\.(?:txt|tmp))$/.test(f))fs.rmSync(box+'/'+f,{force:true});
 // the page and the captured picture must be the same 1280x720, or the clicks and the bottom of the HUD are off
 for(let k=0;k<20;k++){await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.setMenuBarVisibility(false);w.setContentSize(1280,720)});await sleep(150);if(await p.evaluate(()=>innerWidth===1280&&innerHeight===720).catch(()=>false))break}
 const cdp=await p.context().newCDPSession(p);await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:true}).catch(e=>seal({focus:e.message}));
 await settled();
 let how='main menu, empty storage';
 if(fs.existsSync(store)){const s=JSON.parse(fs.readFileSync(store,'utf8'));await p.evaluate(s=>{localStorage.clear();for(const k in s)localStorage.setItem(k,s[k])},s);await p.reload();await settled();
  how='main menu';const go=p.getByRole('button',{name:/Continue campaign/}).first();
  if(await go.isVisible().catch(()=>false)){await plain(go);await sleep(1200);await settled();how='the harness pressed Continue campaign';const r=p.getByRole('button',{name:/^(Resume|Continue|Begin story)/}).first();if(await r.isVisible().catch(()=>false)){await plain(r);await sleep(700);how+=' and the first button after it'}}}
 seal({slotStart:how,storage:await p.evaluate(()=>Object.keys(localStorage))});
 scale=await p.evaluate(()=>innerWidth/1280);seal({size:await p.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio,document.querySelector('canvas')?.clientHeight]),window:await again(()=>app.evaluate(async({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];return {content:w.getContentSize(),bounds:w.getBounds(),picture:(await w.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).getSize()}}))});write(box+'/ready.json',await show({start:fs.existsSync(store)?'the game goes on':how,tool:'the mouse wheel works too: "wheel 2" two notches up, "wheel -2" down'}));
 for(;;){
 for(let id=1;left()>0;){
  const f=box+`/in-${id}.txt`;if(!fs.existsSync(f)){await sleep(60);continue}
  const text=fs.readFileSync(f,'utf8').trim(),extra={};if(text==='end'){seal({command:'end'});break}film=[];seal({command:text});
  try{const cut=await act(text);if(cut)extra.note=cut}catch(e){extra.error=e.message.slice(0,160)}
  await freeze(true);write(box+`/out-${id}.json`,await show(extra));id++
 }
  film=null;await freeze(true);const at=await truth(),saves=await p.evaluate(()=>!!__game.canTravel?.()).catch(()=>false),others=someone(waiting(own())),mem=others?{}:memory();
  if(at.state!=='playing'||!parks({alert:at.alert,saves,lease:turn,free:mem.free,used:mem.used,ram:mem.ram,others})){seal({parks:false,alert:at.alert,saves,turn,others,memory:mem});break}
  // A fight the game cannot save: wait here, frozen and not drawing, for one more turn.
  // What the game saved by itself until now is kept first, in case nobody comes back. No extra save.
  const last={...await show(),over:true};fs.writeFileSync(store,JSON.stringify(await p.evaluate(()=>({...localStorage}))));
  await bounded(cdp.send('Page.setWebLifecycleState',{state:'frozen'}),4000,'freezing');parkedAt=Date.now();
  seal({parked:turn,truth:at,memory:mem});host({parked:true,since:parkedAt});write(box+'/over.json',last);release('parked');
  let why=null,low=mem.free;for(let k=0;;k++){const l=lease();if(l&&l.id!==held.id){if(l.token===token)held=l;else why='another game took over';break}
   const others=someone(waiting(own()));if(others){why=closes({others});break}if(k%16===0){const m=memory();low=Math.min(low,m.free);why=closes({now:Date.now(),since:parkedAt,free:m.free,ram:m.ram,others,card:mem.used>=ONCARD});if(why)break}await sleep(250)}
  if(why){seal({parkClosed:why,waited:Math.round((Date.now()-parkedAt)/1000),lowestFree:low});if(why!=='another game took over')fs.rmSync(dir+'/host.json',{force:true});closing=true;await quit('parked, then closed: '+why,0)}
  const waited=Math.round((Date.now()-parkedAt)/1000);t0=held.started;turn++;parkedAt=0;host({parked:false});await bounded(cdp.send('Page.setWebLifecycleState',{state:'active'}),4000,'waking');
  const now=await truth();seal({woken:turn,waited,lowestFree:low,memory:memory(),unchanged:JSON.stringify(now)===JSON.stringify(at),truth:now});
  write(box+'/ready.json',await show({start:'the game goes on'}))
 }
 film=null;await freeze(false);const before=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null')?.time,KEY).catch(()=>null),state=await truth();
 if(state.state==='playing'){await p.keyboard.press('Escape');await sleep(900)}
 const s=await p.evaluate(()=>({...localStorage})),saved=s[KEY]?JSON.parse(s[KEY]).time:null;
 fs.writeFileSync(store,JSON.stringify(s));seal({slotEnd:state,savedAtPause:!!saved&&saved!==before,saveAgeSeconds:saved?Math.round((Date.now()-saved)/1000):null,truth:await truth()});
 write(box+'/over.json',{...await show(),over:true})
}catch(e){seal({fault:String(e.stack||e).slice(0,700)});write(box+'/over.json',{over:true,error:e.message.slice(0,200)});process.exitCode=1}
finally{closing=true;fs.rmSync(dir+'/host.json',{force:true});await quit(process.exitCode?'fault':'closed',process.exitCode||0)}
