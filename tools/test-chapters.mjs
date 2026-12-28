// Directed city handoff. Campaign progress and position are staged, E starts a
// real chapter. Results mode is forced to check the return without solving it.
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
const survey=process.argv.includes('--survey');
const {p,close}=await open({page:'?city=1&mission=stairs&hold=1'+(survey?'&survey=1':''),tag:'trip',args:['--mute-audio','--ww-hidden']});
const ready=async id=>{
 await p.waitForFunction(id=>window.__game?.ready&&window.__game.mission.id===id,id,{timeout:150000,polling:100});
 const info=await p.evaluate(()=>{const g=window.__game;return [g.state,g.mission.id,g.errors]});
 console.log(info);assert.deepEqual(info[2],[])
};
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
try{
 await ready('stairs');
 const result=await p.evaluate(async()=>{
  const g=window.__game,P=g.player,I=g.input,render=g.render,ch=g.city.chapters;
  const {trips,tripName}=await import('/src/city/trips.js');
  const steps=[];
  const wait=s=>g.step(s,1/30);
  try{
   wait(.1);wait(.1);g.render=()=>{};wait(.25);
   if(!g.weapons.holstered){I.tap('holster');wait(.35)}
   if(!g.weapons.holstered)throw Error('Cannot begin civilian handoff with weapon drawn');
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   if(!g.story.roaming)throw Error('Need post-stairs free roam');
   const {covered,landing}=await import('/src/city/doorsteps.js');
   for(const t of [...trips].reverse()){
    ch.restore({done:trips.slice(0,trips.indexOf(t)).map(q=>q.id)});
    const [x,z]=g.world.uptown.chapters?.[t.id]||[t.x,t.z],y=g.world.groundAt(x,z);
    let ok=false;
    const entry=g.world.uptown?.survey&&covered.includes(t.id)?landing(g.world.uptown,t.id):null;
    const at=entry?.at(0,-1.47);
    const approaches=entry?[[at[0]-x,at[1]-z]]:[[0,1.45],[1.55,0],[0,-1.45],[-1.55,0]];
    for(const [a,b] of approaches){
     P.teleport(new g.THREE.Vector3(x+a,y+.21,z+b),entry?.yaw??Math.atan2(a,b));
     P.pitch=-.26;wait(.65);
     if(P.promptText?.includes(tripName(t).toLowerCase())&&P.grounded){ok=true;break}
    }
    if(!ok)throw Error('Unreachable '+t.id+' '+P.promptText+' '+P.pos.toArray());
    steps.push({id:t.id,prompt:P.promptText})
   }
   const box=g.scene.getObjectByName('Departure · winter');
   if(!box?.visible)throw Error('Missing call box');
   const c=document.createElement('canvas');c.width=850;c.height=Math.round(850*g.renderer.domElement.height/g.renderer.domElement.width);
   const pos=P.pos.clone(),yaw=P.yaw,pitch=P.pitch;
   const a=box.rotation.y;
   P.teleport(box.position.clone().add(new g.THREE.Vector3(2.1*Math.sin(a),.14,2.1*Math.cos(a))),a);
   P.pitch=-.08;wait(.3);render.call(g,1/60);
   c.getContext('2d').drawImage(g.renderer.domElement,0,0,c.width,c.height);
   P.teleport(pos,yaw);P.pitch=pitch;wait(.3);
   if(!g.city.save())throw Error('Could not save departure');
   localStorage.setItem('warm-water-checkpoint:winter','keep-replay');
   return {image:c.toDataURL('image/jpeg',.91).split(',')[1],steps,survey:!!g.world.uptown.survey,pos:P.pos.toArray(),cash:g.city.progression?.cash,rep:g.city.progression.rep}
  }finally{g.render=render}
 });
 mkdirSync('shots/milestones',{recursive:true});
 writeFileSync('shots/milestones/call-box-'+(survey?'survey':'compact')+'.jpg',Buffer.from(result.image,'base64'));
 delete result.image;
 console.log(result);assert.equal(result.survey,survey);
 // Keep the result independent of the synchronous location.replace on departure.
 const nav=p.waitForEvent('framenavigated',{predicate:f=>f===p.mainFrame(),timeout:20000});
 await p.evaluate(()=>setTimeout(()=>{
  const g=window.__game;
  g.input.set('interact',true);g.step(1.35,1/30);g.input.clear()
 },0));
 await nav;await ready('winter');
 await p.evaluate(()=>{
  const g=window.__game;
  if(JSON.parse(localStorage.getItem('ww.city.v1')).chapters.away!=='winter')throw Error('Trip failed to store');
  if(!['intro','paused'].includes(g.state)||g.city||g.travel||g.metro)throw Error('Wrong trip scene');
  if(g.story.checkpoint.key!=='warm-water-trip-checkpoint:winter')throw Error('Checkpoint alias');
  g.setState('dead');g.step(2);
  if(!document.body.innerText.toLowerCase().includes('return to city'))throw Error('Missing death exit');
  g.startMission('rebel',{skipIntro:true});g.step(.2);
  // Inject the gameplay events only. The trip save, menu and return are real.
  const target={enemy:{id:'test-sentry'},pos:g.player.pos};
  g.bus.emit('enemy:questioned',target);
  g.bus.emit('enemy:released',target);
  g.bus.emit('friendly:wounded',{id:'vazha',pos:g.player.pos});
  g.bus.emit('friendly:aid',{id:'vazha',pos:g.player.pos});
  if(g.stats.conduct?.length!==4)throw Error('Missing chapter conduct');
  g.setState('complete');
  const btn=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Return to city'));
  if(!btn)throw Error('Missing victory exit');
  if(!btn.textContent.includes('10s'))throw Error('Missing campaign return timer')
 });
 const returning=p.waitForEvent('framenavigated',{predicate:f=>f===p.mainFrame(),timeout:25000});
 if(!survey){
  await p.getByRole('button',{name:'Read results'}).click();
  const btn=p.getByRole('button',{name:/Return to city/});
  assert.ok(!(await btn.innerText()).includes('10s'));
  await btn.click()
 }
 await returning;
 await ready('stairs');
 const after=await p.evaluate(()=>{
  const g=window.__game;
  g.step(.85);
  const report=g.city.consequences.snapshot();
  if(!g.player.promptText?.toLowerCase().includes('call for directions'))throw Error('Missing return phone '+g.player.promptText);
  g.input.set('interact',true);g.step(.67);g.input.clear();
  if(g.city.pin?.label!=='Two Cups'||!g.city.footpath?.length)throw Error('No route to next meeting');
  console.log('Pinned',g.city.pin,g.city.footpath.length);
  return {pin:g.city.pin,route:g.city.footpath.length,survey:!!g.world.uptown.survey,neighbours:g.city.residents.people.filter(q=>q.name).length,done:g.city.chapters.snapshot().done,cash:g.city.progression?.cash,roam:g.story.roaming,
   rep:g.city.progression.rep,notes:report.notes.map(n=>n.kind),wounds:report.wounds,
   pos:g.player.pos.toArray(),replay:localStorage.getItem('warm-water-checkpoint:winter'),errors:g.errors}
 });
 console.log(after);assert.equal(after.survey,survey);assert.equal(after.neighbours,8);assert.deepEqual(after.done,['winter']);assert.equal(after.replay,'keep-replay');
 assert.equal(after.roam,true);assert.ok(Math.hypot(...after.pos.map((x,i)=>x-result.pos[i]))<.5);
 if(Number.isFinite(result.cash))assert.equal(after.cash,result.cash+210);
 assert.equal(after.rep,result.rep+7);
 assert.deepEqual(after.notes,['confidence','aid']);assert.deepEqual(after.wounds,[]);
 assert.deepEqual(after.errors,[]);assert.deepEqual(errors,[])
}finally{await close()}
