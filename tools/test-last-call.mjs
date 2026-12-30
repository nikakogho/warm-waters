// node tools/gpu.mjs tools/test-last-call.mjs
// Stage prior clearance and poses in one native session. Actual E holds release two captives.
// Freeze combat so the route and actual map shortcuts can be checked in isolation.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
// --sim exercises inputs, layout measurements and saves without screenshots.
const sim=process.argv.includes('--sim');
const {app,p,close}=await open({page:'?city=1&mission=baths&survey=1&hold=1&auto=1'+(sim?'&sim=1':''),tag:'last-call',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 if(!sim)mkdirSync('shots/milestones',{recursive:true});
 if(!sim)await p.exposeFunction('lastCallShot',async id=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1360}).toJPEG(90).toString('base64')
  });
  writeFileSync('shots/milestones/last-call-'+id+'.jpg',Buffer.from(data,'base64'))
 });
 if(!sim&&process.argv.includes('--profile')){
  try{
   const {measure}=await import('./lib/scan-culling-probe.mjs');
   console.log('Scan culling probe',JSON.stringify(await measure(p)));
  }catch(error){console.error('Scan culling probe failed',error)}
 }
 const result=await p.evaluate(async sim=>{
  const g=window.__game,{city:c,player:P,input:I}=g;
  if(!!g.simOnly!==sim)throw Error('Incorrect simulation mode');
  if(g.errors.length)throw Error(g.errors.join());
  const {cityKey}=await import('/src/city/trips.js');
  const R=c.progression,draw=g.render,ai=g.ai.update;
  const audit={size:[innerWidth,innerHeight],events:[],reunions:[],prompts:[],routes:[],overflow:[],issues:[]};
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const expect=(ok,msg)=>{if(!ok)audit.issues.push(msg)};
  const step=n=>g.step(n,1/30);
  const mapOpen=()=>document.getElementById('ui').classList.contains('map-open');
  const map=on=>{if(on!==mapOpen()){I.tap('map');step(.28)}check(mapOpen()===on,'map toggle')};
  const key=code=>{
   for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code,cancelable:true}));
   step(.14)
  };
  const selection=()=>document.querySelector('.street-index .chosen span')?.textContent;
  const shot=async id=>{
   if(!sim)for(let j=0;j<4;j++)draw(.033);
   await new Promise(done=>setTimeout(done,360));
   for(const e of document.querySelectorAll('.campaign-map.on .street-index,.campaign-map.on .district-list,[data-city-compass]')){
    const b=e.getBoundingClientRect();
    if(!b.width||!b.height)continue;
    if(b.left< -1||b.right>innerWidth+1||b.top< -1||b.bottom>innerHeight+1||e.scrollWidth>e.clientWidth+2)
     audit.overflow.push([id,e.className,b.left,b.right,b.top,b.bottom,e.scrollWidth,e.clientWidth])
   }
   if(!sim)await window.lastCallShot(id)
  };
  const V=(...q)=>new g.THREE.Vector3(...q);
  const left=()=>c.lastCall.locations;
  const distance=q=>Math.hypot(q.x-P.pos.x,q.z-P.pos.z);
  const idle=()=>{I.clear();step(.35)};
  function flag(){
   for(const phase of ['scout','descend','clear','flag'])g.story.advance(phase);
   step(.6);check(g.story.roaming,'staged clearance')
  }
  function atContact(n){
   const {x,z}=c.meetup;
   const point=g.nav.nearest(V(x-1.6,g.world.groundAt(x,z),z),2);
   P.teleport(V(point.x,point.y+.1,point.z),-Math.PI/2);P.pitch=-.06;step(.85);
   const prompt=c.target()?.prompt;
   audit.prompts.push([n,prompt]);
   expect(left().length===n&&g.streetIndex().filter(q=>q.detained).length===n,'incorrect count '+n);
   expect(prompt?.includes('The Stairs')&&(!n||prompt.includes(n+' still held'))&&!!n===/hold/i.test(prompt),'wrong contact prompt '+n);
  }
  async function pinNearest(n){
   const all=left().slice().sort((a,b)=>distance(a)-distance(b)),nearest=all[0];
   map(true);key('KeyC');
   audit.routes.push([n,c.pin?.detained,c.footpath?.length,selection()]);
   expect(c.pin?.detained===nearest.detained&&selection()===nearest.label&&c.footpath?.length>1,'C did not pin nearest '+n);
   if(n===3)await shot('map');
   map(false);
   return nearest.detained
  }
  async function rescue(id,n){
   const {pos,yaw}=g.world.markers.cages.find(q=>q.id===id);
   const cagePrompt=new RegExp('\\b(?:free '+g.mission.captives[id]+'|break the lock)$','i');
   // Stage on the open side of the real door. Match this neighbour only.
   for(const d of [1.95,1.65,2.15,1.25]){
    const at=V(pos.x-d*Math.sin(yaw),pos.y+.1,pos.z-d*Math.cos(yaw));
    P.teleport(at,Math.atan2(at.x-pos.x,at.z-pos.z));P.pitch=-.25;step(.4);
    if(cagePrompt.test(P.promptText))break
   }
   check(cagePrompt.test(P.promptText),'no cage interaction '+id+': '+P.promptText);
   I.set('interact',true);step(.64);
   expect(!g.story.rescued.includes(id),'short hold opened cage');
   if(n===3)await shot('lock');
   step(1);idle();
   check(g.story.rescued.includes(id)&&P.lastInteract?.id===id,'missed rescue '+id);
   expect(R.claimed('baths:rescue:'+id)&&g.streetIndex().filter(q=>q.kind==='Foot escape').length===4-n,'missing escape '+id);
   expect(!c.pin&&!c.footpath?.length&&left().length===n-1,'stale rescue route '+id);
   if(n===3)await shot('rescued');
   const cue=g.mission.captives[id]+'Free';
   for(let i=0;i<44&&g.story.talking;i++)step(.5);
   const actual=audit.reunions.filter(q=>q[0]===cue).map(q=>q.slice(1));
   const expected=g.mission.radio[cue].v[0].map(([speaker,text])=>[speaker,text]);
   expect(!g.story.talking&&JSON.stringify(actual)===JSON.stringify(expected),'incomplete reunion '+id)
  }
  function transferred(count){
   check(g.mission.id==='stairs','no Stairs handoff '+count);
   expect(!c.pin?.detained&&!c.footpath?.length&&!left().length&&!P.interactProgress&&!P.lastInteract,'stale handoff '+count);
   expect(!g.streetIndex().some(q=>q.detained)&&g.streetIndex().filter(q=>q.kind==='Foot escape').length===count,'lost escape receipts');
   step(.8);
   const data=JSON.parse(localStorage.getItem(cityKey));
   expect(data?.mission==='stairs'&&data.prior?.freed?.length===count,'wrong transfer save '+count)
  }
  try{
   if(g.state==='paused')g.setState('playing');
   step(.25);g.render=()=>{};g.ai.update=()=>{};
   if(!g.weapons.holstered)I.tap('holster');step(.4);
   g.bus.on('captive:freed',e=>audit.events.push(e.id));
   g.bus.on('dialogue',({channel,id,speaker,text})=>{
    if(channel==='talk'&&g.story.roaming&&id?.endsWith('Free'))audit.reunions.push([id,speaker,text])
   });
   check(!left().length,'premature last call');
   flag();await shot('flag');
   for(const n of [3,2,1]){
    atContact(n);
    if(n===3)await shot('contact');
    const id=await pinNearest(n);
    if(n>1)await rescue(id,n)
   }
   I.tap('interact');step(.12);idle();check(g.mission.id==='baths','single tap left someone behind');
   I.set('interact',true);step(.44);map(true);step(.5);map(false);step(1.18);idle();
   check(g.mission.id==='baths','holding across the map committed');
   I.set('interact',true);step(.76);idle();
   check(g.mission.id==='baths','short hold committed');
   I.set('interact',true);step(.61);await shot('hold');
   check(g.mission.id==='baths','partial hold carried over');
   step(.68);idle();transferred(2);
   await shot('stairs');
   // Reuse the same world for the clean handoff control. No second renderer.
   g.startMission(g.difficultyId,{mission:'baths',skipIntro:true});step(.6);
   for(const id of ['c0','c1','c2'])g.bus.emit('interact',{kind:'cage',id});
   flag();atContact(0);await shot('clear');
   I.tap('interact');step(.12);idle();transferred(3)
  }catch(e){
   audit.error=e.stack;
   audit.where={mission:g.mission.id,phase:g.story.phase,pin:c.pin,pos:P.pos.toArray(),prompt:P.promptText,contact:c.target(),progress:P.interactProgress};
   await shot('failure')
  }finally{I.clear();g.render=draw;g.ai.update=ai}
  return {sim,...audit,errors:g.errors}
 },sim);
 console.log(JSON.stringify(result));
 assert.ok(!result.error);assert.deepEqual([...errors,...result.errors,...result.issues,...result.overflow],[]);
}finally{await close()}
