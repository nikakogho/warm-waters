// node tools/gpu.mjs tools/test-free-press.mjs [--index]
// Stage the roaming state and street approaches. Both sentries are live.
// Walk the actual blue-rug passage and let the express timer expire, so
// only the on-foot route can earn the bonus. No inventory or job edits.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function probe(index){
 const g=window.__game,{city:c,input:i,player:p,world:w}=g,u=w.uptown;
 const {activities:a,progression:book,press}=c,h=u.press;
 const {cityKey}=await import('/src/city/trips.js');
 const {printDesk}=await import('/src/city/print-run.js'),desk=printDesk(u);
 const {wait,walk,look}=(await import('/src/player/tests/ghost.js')).controls(g);
 const draw=g.render,steps=[],events=[];
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const guards=()=>g.ai.enemies.filter(e=>e.pressGuard&&e.alive);
 const intel=()=>Object.values(c.resistance.snapshot().blocks).reduce((n,b)=>n+b.intel,0);
 const state=()=>({goal:c.target()?.label,intel:intel(),rep:book.influence.rustaveli,prompt:p.promptText,alert:g.ai.alert,hp:p.health,guards:guards().length,
  xp:book.xp,cash:book.cash,choice:press.choice,quiet:press.quiet,print:a.snapshot().print});
 async function shot(name){
  steps.push({name,...state()});
  for(let j=0;j<4;j++)draw(1/30);
  await new Promise(resolve=>setTimeout(resolve,220));await window.pressShot(name)
 }
 function stage({x,z},q,height=1.1){
  const y=w.groundAt(x,z);
  p.teleport(new g.THREE.Vector3(x,y+.06,z),Math.atan2(x-q.x,z-q.z));
  p.pitch=Math.atan2(w.groundAt(q.x,q.z)+height-y-(p.crouched?1:1.62),Math.hypot(x-q.x,z-q.z));
  wait(.55)
 }
 function approach(q,yaw){
  stage({x:q.x+Math.sin(yaw)*1.72,z:q.z+Math.cos(yaw)*1.72},q)
 }
 const hold=t=>{i.set('interact',true);wait(t);i.clear();wait(.22)};
 function save(){
  check(wait(8,()=>c.save()),'Unable to save in calm street');
  return JSON.parse(localStorage.getItem(cityKey))
 }
 try{
  wait(.5);g.render=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  if(!g.weapons.holstered)i.tap('holster');wait(8);
  check(g.story.roaming&&g.ai.isReal&&!p.godMode,'Real campaign required');
  check(!a.summary()&&!press.taken&&!press.done&&press.locations.length,'Missing fresh press objective');
  const rescues=p._.move.rescues.length;
  check(!c.chapters.snapshot().done.length,'Expected a fresh Stairs campaign');
  g.bus.on('city:press',e=>events.push({choice:e.choice,intel:intel(),rep:book.influence.rustaveli}));
  stage(h.at(45,3.9),h.stand,1.6);await shot('closed');
  check(guards().length===2&&h.group.visible,'Missing guards or kiosk');
  i.tap('crouch');wait(.3);
  stage(h.seal.clone().addScaledVector(h.face,1.7),h.seal);await shot('seal');
  check(/seal/i.test(p.promptText)&&press.restricted(p.pos),'No seal interaction');
  hold(1.6);check(press.taken&&!press.done,'Seal not taken');
  // Stepping in immediately brings us face-to-face with the pavement
  // sentry. Watch the first patrol from outside the marked area instead.
  stage(h.at(48,4.7),h.at(58,6.6),1.4);
  const entry=h.at(48,6.98);
  function clearRun(){
   const sentries=guards();
   if(g.ai.alert!=='calm'||sentries.length!==2)return false;
   return sentries.every(e=>{
    const x=e.pos.x-entry.x,z=e.pos.z-entry.z,d=Math.hypot(x,z);
    return d>17||d>5&&(x*Math.sin(e.yaw)+z*Math.cos(e.yaw))/d<.1
   })
  }
  check(wait(56,clearRun),'No patrol opening');
  await shot('patrol');
  walk(entry.x,entry.z,.16);
  look(h.stand.x,h.stand.z,.25);wait(.15);
  await shot('choice');
  check(/schedule/i.test(p.promptText)&&/index/i.test(p.promptText),'No print decision');
  const before=state(),choice=index?'index':'schedule';
  if(index){i.tap('order');wait(.3)}else hold(1.65);
  check(press.choice===choice&&press.done&&!press.restricted(p.pos),'No liberation');
  check(book.xp===before.xp+(press.quiet?225:150),'Press bonus mismatch');
  i.tap('order');wait(.3);hold(1.6);
  check(events.length===1&&events[0].choice===choice,'Duplicate publication');
  check(index?events[0].rep===before.rep+12:events[0].intel===before.intel+2,'Missing press benefit');
  if(p.crouched)i.tap('crouch');wait(.3);
  stage(h.at(45,3.9),h.stand,1.6);await shot('open');
  const next=c.chapters.target()?.label;
  check(/Gudauri/i.test(next),'No story direction after liberation');
  const board=a.locations.find(q=>q.label.startsWith('Besiki'));
  approach(board,desk.yaw);await shot('board');hold(.95);
  check(a.summary()?.id==='edition'&&a.snapshot().print.left>90,'No press extension');
  const court=u.courtyards.find(t=>t.id==='besiki');
  const gate=court.points[1];
  look(gate.x,gate.z);wait(.4);await shot('from-board');
  stage(court.points[0],court.at(court.end),1.5);await shot('street');
  walk(court.points[1].x,court.points[1].z,.55);
  await shot('passage');
  walk(court.points[2].x,court.points[2].z,.55);
  check(a.snapshot().print.court&&a.snapshot().print.quiet,'Passage not recognised');
  wait(96);
  const saved=save();
  check(saved.press.choice===choice&&saved.press.taken,'Missing publication receipt');
  check(saved.activities.print.court&&saved.activities.print.quiet&&!saved.activities.print.left,'Covered route not saved');
  const start=state();
  for(let j=0;j<2;j++){
   check(a.summary()?.step===j+1,'Wrong bundle');
   approach(a.target(),desk.jobs[0].stages[j].yaw);await shot('bundle-'+(j+1));hold(1.1)
  }
  await shot('delivered');
  check(!a.summary()&&book.claimed('side.edition')&&save().activities.done.includes('edition'),'Missing delivery receipt');
  check(book.cash===start.cash+125&&book.xp===start.xp+220,'Incorrect quiet delivery payout');
  check(next===c.chapters.target()?.label&&!c.chapters.snapshot().done.length,'Delivery changed campaign');
  check(p.alive&&rescues===p._.move.rescues.length,'Unsafe approach');
  return {steps,events,errors:g.errors}
 }catch(e){
  await shot('failure');return {steps,events,error:e.stack,errors:g.errors}
 }finally{i.clear();g.render=draw}
}
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1',tag:'free-press',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('pressShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/free-press-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(probe,process.argv.includes('--index'));
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);
 assert.ok(!result.error,result.error)
}finally{await close()}
