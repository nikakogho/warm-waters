// Start on the Rustaveli pavement after The Stairs. No further pose or
// progression edits. Follow map pins on foot, with the real AI and controls.
import {open} from './lib/open.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

async function probe(){
 const g=window.__game,{city:c,world:w,input:i,player:p}=g;
 const u=w.uptown,A=c.activities,draw=g.render,steps=[],marks=[];
 const {wait,look,walk}=(await import('/src/player/tests/ghost.js')).controls(g);
 const {along}=await import('/src/city/survey-sites.js');
 const {printDesk}=await import('/src/city/print-run.js'),desk=printDesk(u);
 const key=code=>{for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}))};
 const map=()=>{i.tap('map');wait(.23)};
 const check=(test,msg)=>{if(!test)throw Error(msg)};
 const note=name=>steps.push({name,t:+g.time.toFixed(1),pos:p.pos.toArray().map(n=>+n.toFixed(1)),
   hp:p.health,mode:p.mode,alert:g.ai.alert,goal:c.target()?.label,prompt:p.promptText,pin:c.pin?.label});
 const shot=async name=>{
  note(name);
  if(g.simOnly)return;
  for(let j=0;j<4;j++)draw(.03);
  await new Promise(r=>setTimeout(r,200));await window.walkShot(name)
 };
 const face=q=>{look(q.x,q.z,Math.atan2(w.groundAt(q.x,q.z)+1.1-p.eye().y,Math.hypot(p.pos.x-q.x,p.pos.z-q.z)));wait(.35)};
 const hold=()=>{i.set('interact',true);wait(1.15);i.clear();wait(.26)};
 function visit(q,yaw){
  walk(q.x+Math.sin(yaw)*1.68,q.z+Math.cos(yaw)*1.68,.28);face(q)
 }
 function follow(q){
  const line=c.footpath;
  check(line?.length>1,'Missing walking route');
  const d=step=>Math.hypot(step.x-p.pos.x,step.z-p.pos.z);
  marks.push([q.label,line.length,Math.round(d(line.at(-1)))]);
  // Walk the sidewalk along the pinned road. Use the pavement on the
  // delivery side, crossing only once at the start of the second leg.
  for(let n=0;n<line.length;n++){
   const a=line[Math.max(n-1,0)],b=line[Math.min(n+1,line.length-1)];
   const scale=(A.summary().step===1?5.45:-5.45)/Math.max(.1,Math.hypot(a.x-b.x,a.z-b.z));
   const point={x:line[n].x+(a.z-b.z)*scale,z:line[n].z+(b.x-a.x)*scale};
   if(d(point)<1)continue;
   walk(point.x,point.z,.64)
  }
 }
 try{
  wait(.5);g.render=()=>{};
  for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
  wait(.6);if(!g.weapons.holstered)i.tap('holster');wait(.6);
  const [x,z]=along(u.roads[0],1454,-10);
  const board=A.locations.find(o=>o.label.startsWith('Besiki'));
  p.teleport(new g.THREE.Vector3(x,w.groundAt(x,z)+.05,z),Math.atan2(x-board.x,z-board.z));wait(.6);
  check(g.ai.isReal&&!p.godMode&&g.weapons.holstered,'Normal player required');
  const rescues=p._.move.rescues.length,start=c.progression.cash;
  await shot('approach');
  visit(board,desk.yaw);await shot('board');hold();
  check(A.summary()?.id==='edition','Request unavailable');
  map();key('KeyR');await shot('routes');key('ArrowDown');key('Enter');
  const path=c.pin?.escape;await shot('bonus');map();
  check(path?.length>2&&c.pin.passage,'No marked courtyard');
  for(const q of path)walk(q.x,q.z,.46);
  check(!c.pin&&A.snapshot().print.court,'Missed courtyard');
  await shot('exit');
  for(let n=0;n<2;n++){
   map();key('KeyR');key('Enter');map();
   const q=A.target();check(c.pin?.request==='edition','Missing delivery pin');
   follow(q);visit(q,desk.jobs[0].stages[n].yaw);await shot('drop-'+n);hold()
  }
  await shot('paid');
  check(!A.summary()&&c.progression.cash-start===125,'Wrong pay');
  check(!c.pin&&/Gudauri/.test(c.target()?.label),'Lost story destination');
  check(w===g.world&&p.alive&&rescues===p._.move.rescues.length,'Interrupted walk');
  return {steps,marks,errors:g.errors}
 }catch(e){await shot('failed');return {steps,marks,error:e.stack,errors:g.errors}}
 finally{i.clear();g.render=draw}
}
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&hold=1'+(process.argv.includes('--sim')?'&sim=1':''),tag:'news-walk',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 assert.deepEqual(await p.evaluate(()=>window.__game.errors),[]);
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('walkShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64')
  });
  writeFileSync('shots/milestones/news-walk-'+name+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(probe);
 console.log(JSON.stringify(result));
 assert.deepEqual([...errors,...result.errors],[]);
 assert.ok(!result.error,result.error)
}finally{await close()}
