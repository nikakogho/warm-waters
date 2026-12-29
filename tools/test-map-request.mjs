// node tools/gpu.mjs tools/test-map-request.mjs
// One native Baths session. Stage reachable poses, Zaira rescue and flag.
// Freeze combat so the route and actual map shortcuts can be checked in isolation.
import {open} from './lib/open.mjs';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const {app,p,close}=await open({page:'?city=1&mission=baths&survey=1&hold=1&auto=1',tag:'request-map',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
 mkdirSync('shots/milestones',{recursive:true});
 await p.exposeFunction('requestShot',async id=>{
  const data=await app.evaluate(async({BrowserWindow})=>{
   const wc=BrowserWindow.getAllWindows()[0].webContents;
   return (await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1360}).toJPEG(90).toString('base64')
  });
  writeFileSync('shots/milestones/request-'+id+'.jpg',Buffer.from(data,'base64'))
 });
 const result=await p.evaluate(async()=>{
  const g=window.__game,{city:c,player:P,input:I}=g;
  if(g.errors.length)throw Error(g.errors.join());
  const {parkPoint}=await import('/src/city/summit-park.js');
  const A=c.activities,R=c.progression,draw=g.render,ai=g.ai.update;
  const audit={size:[innerWidth,innerHeight],events:[],overflow:[],issues:[]};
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
   for(let j=0;j<4;j++)draw(.033);
   await new Promise(done=>setTimeout(done,360));
   for(const e of document.querySelectorAll('.campaign-map.on .street-index,.campaign-map.on .district-list,[data-city-compass]')){
    const b=e.getBoundingClientRect();
    if(!b.width||!b.height)continue;
    if(b.left< -1||b.right>innerWidth+1||b.top< -1||b.bottom>innerHeight+1||e.scrollWidth>e.clientWidth+2)
     audit.overflow.push([id,e.className,b.left,b.right,b.top,b.bottom,e.scrollWidth,e.clientWidth])
   }
   await window.requestShot(id)
  };
  const V=(...q)=>new g.THREE.Vector3(...q);
  function stage({x,z},height=1){
   const h=g.world.groundAt(x,z),at=V(x,h+height,z);
   for(const d of [1.65,1.95,1])for(let i=0;i<24;i++){
    const a=i*Math.PI/12,b=g.nav.nearest(V(x+d*Math.cos(a),h,z+d*Math.sin(a)),1);
    if(!b||Math.abs(b.y-h)>1||g.ai.debug.paths.comp[b.id]!==g.ai.debug.paths.main)continue;
    const dist=Math.hypot(b.x-x,b.z-z);
    if(dist<1||dist>2.1||!g.physics.lineOfSight(V(b.x,b.y+1.6,b.z),at))continue;
    P.teleport(V(b.x,b.y+.1,b.z),Math.atan2(b.x-x,b.z-z));step(.35);
    P.pitch=Math.atan2(at.y-P.eye().y,dist);step(.15);return
   }
   throw Error('No accessible staging cell for '+x+','+z)
  }
  const hold=()=>{I.set('interact',true);step(1.02);I.clear();step(.27)};
  const current=()=>g.streetIndex().find(q=>q.request);
  const lead=()=>g.streetIndex().find(q=>q.kind==='Neighbour tip');
  const pinRoute=()=>({label:c.pin?.label,count:c.footpath?.length,last:c.footpath?.at(-1)});
  const distance=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.z-b.z):Infinity;
  try{
   if(g.state==='paused')g.setState('playing');
   step(.18);g.render=()=>{};g.ai.update=()=>{};
   if(!g.weapons.holstered)I.tap('holster');step(.55);
   const board=A.locations.find(q=>q.label.includes('Clean sheets'));
   check(board&&!A.summary()&&!A.lead(),'fresh board');
   g.bus.on('city:activity',e=>audit.events.push([e.id,e.step,e.complete]));
   stage(board,1.2);await shot('board');
   const cash=R.cash;
   hold();
   check(A.summary()?.id==='laundry'&&current()?.request==='laundry','accept first request');
   map(true);key('KeyR');
   expect(selection()===current().label,'R did not select active request');
   key('Enter');await shot('active');
   audit.request=pinRoute();
   expect(c.pin?.request==='laundry'&&distance(c.pin,A.target())<.01,'request pin');
   key('Delete');await shot('confirm');
   check(A.summary()?.id==='laundry','Delete skipped confirmation');
   key('Enter');
   check(!A.summary()&&!current()&&!c.pin?.request&&!A.lead()&&R.cash===cash&&!R.claimed('side.laundry'),'return changed reward or kept request');
   map(false);hold();
   check(A.summary()?.step===1&&A.target().request==='laundry','cannot restart');
   stage(A.target());hold();
   check(A.summary()?.step===2&&A.target().request==='laundry','bundle interaction');
   stage(A.target());const before=[R.cash,R.xp];hold();
   audit.reward=[R.cash-before[0],R.xp-before[1]];
   check(!A.summary()&&R.claimed('side.laundry')&&A.snapshot().done.includes('laundry'),'key interaction');
   await shot('porter');
   hold();expect(R.cash-before[0]===34&&R.xp-before[1]===100,'wrong or duplicate reward');
   const tip=A.lead();audit.tip=tip;
   expect(tip&&distance(tip,lead())<.01&&tip.label.includes('Zaira'),'missing laundry lead');
   map(true);
   if(lead()){
    const list=g.streetIndex(),idx=list.findIndex(q=>q.label===selection()),dest=list.findIndex(q=>q.kind==='Neighbour tip');
    if(idx>=0)for(let j=0;j<Math.abs(idx-dest);j++)key(idx>dest?'ArrowUp':'ArrowDown');
    expect(selection()===lead().label,'cannot select lead')
   }
   key('Enter');
   expect(c.pin?.crewTip==='c2','selected crew hint did not retain identity');
   await shot('lead');map(false);
   g.bus.emit('interact',{kind:'cage',id:'c2'});step(.25);
   expect(g.story.rescued.includes('c2')&&!A.lead()&&!lead()&&!c.pin?.crewTip,'stale laundry lead');
   for(const phase of ['scout','descend','clear','flag'])g.story.advance(phase);
   step(.6);check(g.story.roaming,'Baths completion');
   // A different request must not take a pinned story away on cancellation.
   stage(board,1.2);hold();check(A.summary()?.id==='lists','second optional request');
   map(true);key('KeyS');audit.story=pinRoute();await shot('story');
   expect(distance(c.pin,c.meetup)<.01&&audit.story.count>1&&distance(audit.story.last,c.meetup)<2,'S did not route to Betlemi');
   const path=c.footpath;
   key('KeyR');key('Delete');key('Enter');map(false);
   expect(!A.summary()&&distance(c.pin,c.meetup)<.01&&path===c.footpath,'return removed unrelated story pin');
   await shot('route');
   hold();check(A.summary()?.id==='lists','cannot reaccept after returning');
   const spawn=g.actors.spawn;
   let courier;
   g.actors.spawn=function(type,opts){
    const actor=spawn.call(this,type,opts);
    if(opts?.id==='courier')courier=actor;
    return actor
   };
   try{stage(c.meetup);step(.6)}finally{g.actors.spawn=spawn}
   audit.clearance=distance(courier.root.position,P.pos);
   expect(audit.clearance>.85,'player camera inside the courier');
   audit.arrival=c.target();
   expect(!c.pin&&audit.arrival?.prompt?.includes('The Stairs'),'active request masked Betlemi');
   await shot('meetup');
   const upper=parkPoint(0,7);
   P.teleport(parkPoint(0,32,.08),0);step(.6);
   g.bus.emit('city:directions',c.meetup);step(.45);
   const leg=c.funicular.nextStop(c.meetup);
   audit.summit={...pinRoute(),leg};
   expect(distance(leg,upper)<.1&&audit.summit.count>1&&distance(c.footpath?.at(-1),leg)<2&&distance(c.pin,c.meetup)<.01,'summit should route to upper station');
   map(true);key('KeyK');key('KeyK');await shot('summit');
  }catch(e){
   audit.error=e.stack;audit.where={phase:g.story.phase,request:A.snapshot(),pos:P.pos.toArray(),prompt:P.promptText,selection:selection()};
   await shot('failure')
  }finally{I.clear();g.render=draw;g.ai.update=ai}
  return {...audit,errors:g.errors}
 });
 console.log(JSON.stringify(result));
 assert.ok(!result.error);assert.deepEqual([...errors,...result.errors,...result.issues,...result.overflow],[]);
}finally{await close()}
