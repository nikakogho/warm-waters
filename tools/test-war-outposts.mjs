import {PLACES} from '../src/city/war-plan.js';
// The mini outposts in the running game: pictures of every layout, a walk into all fourteen, one taken without a sound, one loudly,
// with a save between them, and what they cost per frame.
// node --no-warnings tools/gpu.mjs tools/test-war-outposts.mjs [look|enter|quiet|play|keeper|call|cost] [outpost,outpost] [story|rebel|partisan]     pictures: shots/outposts/
import {open} from './lib/open.mjs';import {quietBot} from './lib/quiet-bot.mjs';import {tools} from './lib/post-page.mjs';import fs from 'node:fs';import assert from 'node:assert/strict';
const [part='play',names='',level='rebel']=process.argv.slice(2);
const {p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1&diff='+level,tag:'outposts',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:210000});
const run=(fn,...a)=>p.evaluate(`(${fn})(...${JSON.stringify(a)})`);p.on('console',m=>/^@/.test(m.text())&&console.log(m.text()));
let failed=false;const save=s=>{fs.mkdirSync('shots/outposts',{recursive:true});for(const [k,v] of Object.entries(s||{}))fs.writeFileSync(`shots/outposts/${k}.jpg`,Buffer.from(v,'base64'))};
const start=async()=>{await ready();await p.evaluate(`window.__t=(${tools})();0`)};
try{await start();const pick=names?names.split(','):null;
 if(part==='look'){
  const r=await run(pick=>{const {g,P,V,H,O,post,step,aim,shot,shots,begin,hour,arrive,u}=__t,out=[];begin(15);P.godMode=true;
   const cam=(q,up,t)=>()=>{g.camera.position.set(q.x,H(q.x,q.z)+up,q.z);g.camera.lookAt(t.x,t.y,t.z);g.camera.updateMatrixWorld(true)};
   const set=pick||['stairs-outpost-1','liberty-outpost-2','rustaveli-outpost-3','rustaveli-outpost-1'];
   for(const id of set){const f=post(id),s=f.site,men=arrive(id,s.P(-3,15));step(6);
    const t=s.P(0,0,1.2),A=s.P(-6,17),B=s.P(1.2,2.9),C=s.P(3,-6);
    shot(id+'-street',cam(A,1.7,t));shot(id+'-front',cam(s.P(3.5,9),1.7,s.P(-.8,-1,1)));shot(id+'-inside',cam(B,1.8,s.P(-1.6,-2.2,.9)));shot(id+'-inside2',cam(s.P(-.6,2.8),1.8,s.P(3.4,-2,.9)));shot(id+'-back',cam(C,2.3,s.P(0,1,.8)));
    out.push([id,s.layout,men.map(e=>[e.type,e.state,e.asleep,+(e.pos.y-H(e.pos.x,e.pos.z)).toFixed(2)])])}
   return {out,errors:g.errors,shots}},pick);save(r.shots);console.log(JSON.stringify(r.out),r.errors);
  const n=await run(pick=>{const {g,P,H,post,step,shot,shots,hour,arrive,O}=__t;for(const k in shots)delete shots[k];const out=[];
   const cam=(q,up,t)=>()=>{g.camera.position.set(q.x,H(q.x,q.z)+up,q.z);g.camera.lookAt(t.x,t.y,t.z);g.camera.updateMatrixWorld(true)};
   const set=pick||['stairs-outpost-1','liberty-outpost-2','rustaveli-outpost-3','rustaveli-outpost-1'];hour(23.5);
   for(const id of set){const s=post(id).site;g.ai.reset();g.bus.emit('reset');const men=arrive(id,s.P(-3,15));step(12);shot(id+'-night',cam(s.P(-4,12),1.7,s.P(0,0,1.1)));shot(id+'-night-in',cam(s.P(1.2,2.9),1.8,s.P(-1.6,-2.2,.9)));out.push(men.map(e=>!!e.asleep))}
   hour(11);for(const id of set){const f=post(id),s=f.site;g.ai.reset();g.bus.emit('reset');arrive(id,s.P(-3,15));for(const m of O.garrison(id))if(m.e){m.e.alive=false;m.e.yielded=true;m.e.actor.root.visible=false}step(.6);out.push([id,O.capture(id)]);step(8);arrive(id,s.P(-3,15));step(2);shot(id+'-taken',cam(s.P(-4,12),1.7,s.P(0,0,1.4)));shot(id+'-taken-in',cam(s.P(1.2,2.9),1.8,s.P(-1.6,-1.2,.9)))}
   return {out,errors:g.errors,shots}},pick);save(n.shots);console.log(JSON.stringify(n.out),n.errors);assert.deepEqual(n.errors,[])
 }
 if(part==='enter'){
  const r=await run(pick=>{const {g,P,I,H,V,O,post,step,go,arrive,begin,shot,shots,aim}=__t,out=[];begin();P.godMode=true;const real=O.update;O.update=()=>{};
   for(const f of O.posts){if(pick&&!pick.includes(f.id))continue;const s=f.site,row={id:f.id,layout:s.layout},q=s.front[0];
    P.teleport(V(q.x,H(q.x,q.z)+.05,q.z));step(.3);row.front=go(s.front[1])&&s.inside(P.pos.x,P.pos.z);
    P.teleport(V(s.quiet[0].x,H(s.quiet[0].x,s.quiet[0].z)+.05,s.quiet[0].z));step(.3);row.round=s.quiet.slice(1,-1).every(k=>go(k));
    const end=s.quiet.at(-1);let n=0;I.set('forward',true);for(;n<12&&Math.hypot(end.x-P.pos.x,end.z-P.pos.z)>.5;n++){aim(end.x,P.eye().y-.3,end.z);I.tap('jump');for(let i=0;i<36&&Math.hypot(end.x-P.pos.x,end.z-P.pos.z)>.5;i++){aim(end.x,P.eye().y-.3,end.z);step(1/60)}}I.set('forward',false);row.jumps=n;row.quiet=s.inside(P.pos.x,P.pos.z);
    if(s.climb){const c=s.climb;P.teleport(V(c.bottom.x,c.bottom.y+.05,c.bottom.z));aim(c.rungs.first.x,P.eye().y,c.rungs.first.z);step(.4);row.prompt=P.promptText;I.tap('interact');step(.3);I.set('forward',true);for(let i=0;i<500&&P.mode==='climb';i++)step(1/60);I.set('forward',false);step(.4);row.up=+(P.pos.y-s.top.y).toFixed(2)}
    // The route to a chest can cut across a step the player cannot climb
    // (Kostava container). Retry via the walkable approach checked by
    // war-outposts-test. Start both attempts at the gate, never the chest.
    const c=s.crate,chest='outpost-'+f.id+'-chest';
    const route={box:[[2.9,1],[2.6,-1.8],[-2.8,-1.75]],kiosk:[[.3,1.2],[-.4,-1.27],[-2,-1.3]],camp:[[3.2,1],[3.7,-1.5]],yard:[[2.2,.2]]};
    row.attempts=[];
    for(const path of ['nav','walk']){
     const gate=s.front[1];P.teleport(V(gate.x,gate.y+.1,gate.z));step(.3);
     const via=path==='nav'?g.nav.path(P.pos,c)?.slice(1):route[s.layout].map(t=>s.P(...t));
     if(!via){row.attempts.push({path,reason:'no path'});continue}
     const radius=path==='nav' ? .45 : .24;
     const reached=via.every(k=>go(k,radius,240));
     if(path==='nav')go(c,1.15,240);
     step(.25);aim(c.x,c.y+.4,c.z);step(.3);
     const target=P._.interact.current?.id;
     row.attempts.push({path,reached,target,distance:+P.pos.distanceTo(c).toFixed(2),grounded:P.grounded});
     if(target!==chest)continue;
     row.crate=P.promptText;I.tap('interact');step(.3);
     row.looted=f.loot&&P.lastInteract?.id===chest;
     break
    }
    P.pitch=0;out.push(row)}
   return {out,errors:g.errors}},pick);
  for(const q of r.out)console.log(JSON.stringify(q));assert.deepEqual(r.errors,[]);
  const requested=pick||PLACES.filter(t=>t.kind==='outpost').map(t=>t.id);
  assert.deepEqual(r.out.map(q=>q.id).sort(),[...requested].sort(),'All requested outposts must actually load');
  for(const q of r.out){assert.ok(q.front&&q.round&&q.quiet,q.id);assert.ok(q.looted,q.id+' chest '+JSON.stringify(q.attempts));if('up' in q)assert.ok(Math.abs(q.up)<.1,q.id+' ladder')}
 }
 // A shot from the street, then out of sight: who comes, who stays, and what he sees of a man who tries the back way meanwhile
 if(part==='keeper'){
  const r=await run(pick=>{const {g,P,I,H,V,O,post,step,go,begin,arrive,shot,shots,aim,ai,vantage}=__t,out=[];begin(13);P.godMode=true;
   const turn=a=>Math.abs(Math.atan2(Math.sin(a),Math.cos(a))),face=(e,q)=>+turn(Math.atan2(e.pos.x-q.x,e.pos.z-q.z)-e.yaw).toFixed(2);
   for(const id of pick||['liberty-outpost-2','rustaveli-outpost-1','liberty-outpost-1']){
    const s=post(id).site,row={id,layout:s.layout,log:[]};out.push(row);const men=arrive(id,s.P(0,32)),rear=men.find(e=>e.rear);row.men=men.length;row.rear=rear?.id.slice(-1)??null;
    const v=vantage(id,men.filter(e=>e!==rear),20,45);if(!v){row.error='no corner';continue}
    P.teleport(v.at.clone().setY(v.at.y+.05));step(.6);if(g.weapons.holstered){I.tap('holster');step(.8)}g.weapons.select('ak');step(1.4);row.gun=[g.weapons.current.id,g.weapons.holstered];
    const from=new Map(men.map(e=>[e,e.pos.clone()]));for(let i=0;i<12&&!men.some(e=>e.state==='combat');i++){aim(s.x,s.y+4,s.z);I.set('fire',true);step(.12);I.set('fire',false);step(.7)}
    row.fight=men.filter(e=>e.state==='combat').length;go(v.hide,.35,200);const t0=g.time;
    for(let i=0;i<16;i++){step(2);const all=men.filter(e=>e.alive);
     row.log.push([Math.round(g.time-t0),all.map(e=>e.id.slice(-1)+':'+(e.state==='combat'?e.role:e.state)+' '+e.pos.distanceTo(e.rear?e.rear.at:from.get(e)).toFixed(0)).join(' | '),rear?face(rear,rear.rear.look):null,rear?[+Math.hypot(rear.rear.at.x-rear.mem.pos.x,rear.rear.at.z-rear.mem.pos.z).toFixed(1),+(ai.debug.t-rear.lastSeen).toFixed(1)]:null]);
     if(i===3||i===10){const q=rear?rear.pos:s.men[0].pos;const cam=()=>{const c=s.quiet.at(-2);g.camera.position.set(c.x,H(c.x,c.z)+1.75,c.z);g.camera.lookAt(q.x,q.y+1.1,q.z);g.camera.updateMatrixWorld(true)};shot('keeper-'+id+'-'+i,cam)}}
    row.near=men.map(e=>e.alive&&+e.pos.distanceTo(P.pos).toFixed(0));
    // now the back way, crouched, while the rest are out looking
    const q=s.quiet.at(-2),seen=[];const off=g.bus.on('ai:sighting',e=>seen.push([e.enemyId.slice(-1),+(g.time-t1).toFixed(1)]));let t1=g.time;
    P.teleport(V(q.x,H(q.x,q.z)+.05,q.z));if(!P.crouched)I.tap('crouch');step(3);row.atWall=[...seen];const end=s.quiet.at(-1);
    I.set('forward',true);for(let n=0;n<10&&Math.hypot(end.x-P.pos.x,end.z-P.pos.z)>.5;n++){aim(end.x,P.eye().y-.3,end.z);I.tap('jump');for(let i=0;i<36&&Math.hypot(end.x-P.pos.x,end.z-P.pos.z)>.5;i++){aim(end.x,P.eye().y-.3,end.z);step(1/60)}}I.set('forward',false);
    row.inside=s.inside(P.pos.x,P.pos.z);step(3);row.seen=seen;off?.();row.after=men.filter(e=>e.alive).map(e=>e.id.slice(-1)+':'+(e.state==='combat'?e.role:e.state)).join(' ');
    g.ai.reset();g.bus.emit('reset');step(1)}
   return {out,errors:g.errors,shots}},pick);
  save(r.shots);for(const q of r.out)console.log(JSON.stringify(q));assert.deepEqual(r.errors,[]);
  for(const q of r.out){assert.ok(!q.error,q.id+' '+q.error);if(q.layout==='box'||q.layout==='camp')assert.equal(q.rear,null);else{
   // held whenever nothing released him: last known place 14 m off or more, nothing seen by himself for 6 s (one assignment a second)
   const bad=q.log.filter(l=>l[1].includes(q.rear+':hold')||l[1].includes(q.rear+':flank')||l[1].includes(q.rear+':hunt')).filter(l=>l[2+1][0]>=14.2&&l[3][1]>7.2);assert.deepEqual(bad,[],q.id+' left the back without a reason');assert.ok(q.fight,q.id+' no fight')}}
 }
 // posts with something of their own (city/post-features.js): pictures, then the real soldiers' answer
 if(part==='features'){
  const r=await run(()=>{const {g,P,V,H,O,post,step,begin,arrive}=__t,out=[],F=g.city.postFeatures,men=id=>O.garrison(id).filter(m=>m.e?.alive).map(m=>m.e);
   for(const [id,far] of [['vera-outpost-3',[12,-9]],['stairs-outpost-2',[2.3,-14]]]){begin(1.5);P.godMode=true;const s=post(id).site;arrive(id,s.P(...far));step(2);const q=F.list.find(f=>f.id===id),row={id,men:men(id).length,start:men(id).map(e=>e.state+(e.asleep?' asleep':''))};
    const at=P.pos.clone();
    if(q.kind==='fuse'){P.teleport(q.foot.clone().setY(q.foot.y+.05));step(.3);const e=P.eye();P.yaw=Math.atan2(-(q.at.x-e.x),-(q.at.z-e.z));P.pitch=0;step(.2);row.prompt=P.promptText;g.input.set('interact',true);step(.8);g.input.set('interact',false);row.off=q.state;P.teleport(at)}
    else row.rattled=F.rattle(id);
    let went=new Set(),near=99,back=null;for(let i=0;i<120;i++){step(.5);for(const e of men(id)){if(/investigate|suspicious/.test(e.state))went.add(e.id);near=Math.min(near,e.pos.distanceTo(q.foot))}if(q.kind==='fuse'&&q.state==='set'&&back===null)back=i/2}
    Object.assign(row,{went:[...went],near:+near.toFixed(1),reset:back,end:men(id).map(e=>e.state),alert:g.ai.alert});out.push(row)}
   return {out,errors:g.errors}});for(const q of r.out)console.log(JSON.stringify(q));assert.deepEqual(r.errors,[])
  const pic=async(id,name,at,to,o={})=>{await run(([id,at,to,o])=>{const {g,P,V,H,O,post,step,begin,aim}=__t,s=post(id).site;begin(o.hour??13);P.godMode=true;if(o.taken){for(const m of O.garrison(id)){m.hp=0;if(m.e){m.e.alive=false;m.e.actor.root.visible=false}}O.capture(id);step(3)}const q=s.P(...at),k=s.P(...to);P.teleport(V(q.x,H(q.x,q.z)+.05,q.z));if(o.off)g.city.postFeatures.list.find(f=>f.id===id).state='off';if(P.crouched!==!!o.low)g.input.tap('crouch');step(.6);aim(k.x,k.y+(o.up??1.1),k.z);step(.2)},[id,at,to,o]);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await p.waitForTimeout(150);await run(()=>{for(let i=0;i<10;i++)__game.step(1/30,1/30)});await p.waitForTimeout(150);await p.screenshot({path:`shots/outposts/feature-${name}.png`})};
  await pic('stairs-outpost-1','line',[9,5.5],[5.5,1.6]);await pic('stairs-outpost-1','line-low',[6.5,1.7],[2,2.2],{low:true});
  await pic('vera-outpost-3','fuse',[4,-2.6],[4.7,-7],{up:1.5});await pic('vera-outpost-3','fuse-far',[9,4],[1,-3],{up:2});await pic('vera-outpost-3','fuse-night',[9,4],[1,-3],{up:2,hour:23,off:true});
  await pic('stairs-outpost-2','cans',[2.3,-6],[2.3,-3.4],{up:.9});await pic('stairs-outpost-2','cans-off',[2.3,-6],[2.3,-3.4],{up:.7,off:true});
  await pic('stairs-outpost-1','line-after',[9,5.5],[5.5,1.6],{taken:true});await pic('stairs-outpost-2','cans-after',[2.3,-6],[2.3,-3.4],{up:.9,taken:true});await pic('vera-outpost-3','fuse-after',[4,-2.6],[4.7,-7],{up:1.5,taken:true});
 }
 // the flag prompt at an emptied post (men removed by hand), from eight sides, standing and crouched
 if(part==='flag'){
  const r=await run(pick=>{const {g,P,V,H,O,post,step,begin,arrive,aim}=__t,out=[];begin(13);P.godMode=true;
   for(const id of pick||O.posts.map(f=>f.id)){const s=post(id).site;arrive(id,s.P(0,16));for(const m of O.garrison(id)){m.hp=0;if(m.e){m.e.alive=false;m.e.actor.root.visible=false}}step(1);const row={id,layout:s.layout,left:O.state(id).remaining,ok:0,all:0,bad:[]};
    for(const low of [false,true])for(let k=0;k<8;k++){const a=k*Math.PI/4,x=s.pole.x+Math.cos(a)*1.15,z=s.pole.z+Math.sin(a)*1.15,n=g.nav.nearest(V(x,H(x,z),z),.5);if(!n||Math.hypot(n.x-s.pole.x,n.z-s.pole.z)>1.6)continue;P.teleport(V(n.x,n.y+.05,n.z));if(P.crouched!==low)g.input.tap('crouch');step(.4);aim(s.pole.x,s.pole.y+1.2,s.pole.z);step(.3);row.all++;const c=P._.interact.current;if(c?.id==='outpost-'+id+'-flag')row.ok++;else row.bad.push([k,low,+Math.hypot(P.pos.x-s.pole.x,P.pos.z-s.pole.z).toFixed(2),+(s.pole.y-P.pos.y).toFixed(2),P.grounded,!!P.handsBusy,P.mode,c?.id??P.promptText,g.physics.lineOfSight(P.eye(),V(s.pole.x,s.pole.y+1,s.pole.z)),g.city.occupation.wanted?'wanted':''])}
    out.push(row);if(P.crouched)g.input.tap('crouch');step(.3)}
   return {out,errors:g.errors}},pick);for(const q of r.out)console.log(JSON.stringify(q));assert.deepEqual(r.errors,[]);assert.ok(r.out.every(q=>q.ok),'a flag nobody can change')
 }
 if(part==='quiet'){
  // every post from a fresh start, by night or (hour as the 5th word) by day
  const at=+(process.argv[5]||1.5),rows=[],all=pick||PLACES.filter(q=>q.kind==='outpost').map(q=>q.id);fs.mkdirSync('shots/outposts',{recursive:true});
  // several tries each, as a player would have: stops at the first one that is taken unseen, keeps the best
  const tries=+(process.argv[6]||1);let first=true;const worth=o=>(o.done?100:0)+(o.alive?20:0)+(o.seen?0:10)-(o.left??9);
  for(const id of all){let best=null;const log=[];
   for(let n=0;n<tries;n++){
    if(!first){await p.reload();await start()}first=false;
    const {o,shots}=await run(quietBot,id,level,false,at);o.try=n+1;log.push([o.men?.length,o.left??null,!!o.alive,o.seen||0,o.done?1:0]);if(!best||worth(o)>worth(best)){best=o;save(shots)}
    if(o.done&&!o.seen)break
   }
   best.tries=log;rows.push(best);console.log(JSON.stringify(best));fs.writeFileSync('shots/outposts/quiet-'+at+'.json',JSON.stringify(rows,null,1))
  }
  console.log('taken',rows.filter(o=>o.done).length,'of',rows.length,'unseen',rows.filter(o=>o.done&&!o.seen).length);for(const o of rows)assert.deepEqual(o.errors,[])
 }
 if(part==='play'){
  const quiet=pick?.[0]||'liberty-outpost-1',loud=pick?.[1]||'liberty-outpost-3';
  const r=await run(quietBot,quiet,level,true);
  save(r.shots);console.log(JSON.stringify(r.o));assert.deepEqual(r.o.errors,[]);
  await p.reload();await start();
  const l=await run((id,loud)=>{const {g,P,I,H,V,O,post,step,go,way,arrive,begin,hour,use,shot,shots,aim,ai}=__t;step(1);g.story.hush();const o={kept:g.city.war.done(id),men:arrive(id).length,keepers:post(id).scene?.length};hour(14);
   P.godMode=false;P.health=100;const s=post(loud).site,men=arrive(loud,s.P(0,45));o.garrison=men.length;const t0=g.time;o.said=[];const say=g.ui.toast;g.ui.toast=(t,...a)=>{o.said.push([+(g.time-t0).toFixed(0),t]);say.call(g.ui,t,...a)};let hurt=0,last=P.health,deaths=0;
   g.weapons.select('ak');if(g.weapons.holstered)I.tap('holster');step(1);o.log=[];
   // the loud way: from a corner, a few rounds, back behind it, dress the wound, the next corner
   while(P.alive&&g.time-t0<290){const list=O.garrison(loud).map(m=>m.e).filter(e=>e?.alive&&!e.yielded);if(!list.length){if(O.garrison(loud).some(m=>m.due&&m.hp!==0)){step(1);continue}break}
    const v=__t.vantage(loud,list,24,52)||__t.vantage(loud,list,8,24);if(!v){const q=list[0].pos;way(q.clone().lerp(P.pos,.6),1.2);const e=list.find(e=>g.physics.lineOfSight(P.eye(),e.eye));if(!e){step(.4);continue}}
    else{P.teleport(v.hide.clone().setY(v.hide.y+.05));step(.8);if(P.health<60&&P.medkits){I.tap('heal');step(4)}go(v.at,.35,120)}
    const e=list.filter(e=>e.alive&&g.physics.lineOfSight(P.eye(),e.eye))[0];
    if(e){I.set('aim',true);step(.1);aim(e.eye.x,e.eye.y-.06,e.eye.z);step(.45);for(let i=0;i<4&&e.alive&&P.health>35;i++){aim(e.eye.x,e.eye.y-.06,e.eye.z);I.set('fire',true);step(.1);I.set('fire',false);step(.38)}I.set('aim',false);o.log.push([e.id.slice(-1),!e.alive,Math.round(e.health),Math.round(e.pos.distanceTo(P.pos)),Math.round(P.health),+(g.time-t0).toFixed(0)])}
    if(P.health<last)hurt+=last-P.health;last=P.health;if(v)go(v.hide,.4,120);if((g.weapons.current?.mag??1)<8){I.tap('reload');step(2.6)}step(.8);last=P.health}
   if(!P.alive)deaths++;
   o.seconds=+(g.time-t0).toFixed(0);o.hurt=Math.round(hurt);o.deaths=deaths;o.state=O.state(loud);o.near=O.posts.filter(f=>f.district==='liberty').map(f=>[f.id,O.state(f.id).remaining]);I.set('fire',false);
   for(let i=0;i<60&&(ai.alert!=='calm');i++)step(1,1/30);o.calmAfter=+(g.time-t0).toFixed(0);way(s.P(s.plan.pole[0]-1,s.plan.pole[1]-.6),.5);aim(s.pole.x,s.pole.y+1.2,s.pole.z);step(.4);o.prompt=P.promptText;use(2.8);o.done=g.city.war.done(loud);step(4);shot('loud-taken');
   o.errors=g.errors;return {o,shots}},quiet,loud);
  save(l.shots);console.log(JSON.stringify(l.o));assert.deepEqual(l.o.errors,[]);assert.ok(r.o.done,'not taken without a sound');assert.ok(l.o.kept&&!l.o.men&&l.o.keepers===2,'after loading');assert.ok(l.o.done,'loud not taken')
 }
 if(part==='call'){
  // Staged approach + retreat, real detection, telephone, deployments and
  // campaign checkpoint. Keep the posted identities from before the call.
  const id=pick?.[0]||'rustaveli-outpost-4';
  const r=await run(id=>{
   const {g,P,I,O,post,step,arrive,begin,aim,u,V,H}=__t;
   begin(id==='stairs-outpost-1'?23:12);P.godMode=true;
   const s=post(id).site;
   arrive(id,s.P(0,13));
   const donor=O.donor(id);
   if(!donor)throw Error('No donor for '+id);
   const own=k=>O.garrison(k).map(m=>m.id).sort();
   const before=[own(id),own(donor.id)],time=g.time;
   const o={id,donor:donor.id,label:donor.label,before,said:[],arrived:[]};
   const say=g.ui.toast;g.ui.toast=(t,...a)=>{if(/calling for help|on the way|reply on the line|answer the call/.test(t))o.said.push([+(g.time-time).toFixed(1),t]);say.call(g.ui,t,...a)};
   if(g.weapons.holstered)I.tap('holster');step(1);
   aim(s.x,s.y+1.2,s.z);
   const helpers=()=>O.garrison(id).filter(m=>m.own===donor.id);
   for(let i=0;i<180;i++){
    if(i===18&&!O.state(id).called&&!post(id).report){P.teleport(s.P(0,6.5,.08));aim(s.x,s.y+1.2,s.z)}
    step(.5,1/30);
    if(helpers().length&&!o.dispatch)o.dispatch={at:+(g.time-time).toFixed(1),ids:helpers().map(m=>m.id),left:own(donor.id)};
    for(const m of helpers())if(m.e&&!o.arrived.some(a=>a.id===m.id)){
     o.arrived.push({id:m.id,t:+(g.time-time).toFixed(1),m:+m.e.pos.distanceTo(P.pos).toFixed(0),sight:g.physics.lineOfSight(P.eye(),m.e.eye),at:m.e.outpostGuard})
    }
    if(o.arrived.length===2&&g.time-time>o.arrived[1].t+5)break
   }
   o.after=[own(id),own(donor.id)];
   // Stage the retreat off a remote street, away from soldiers and pickets.
   // The opening spawn can be under occupation surveillance. If pursued,
   // move again. AI, heat decay and the campaign save checks run normally.
   if(!g.weapons.holstered)I.tap('holster');step(.6);o.retreat=[];
   const candidates=[];
   for(const [x,z] of u.roads.flat()){
    if(Math.hypot(x-s.x,z-s.z)<350)continue;
    const gap=Math.min(...g.city.war.targets.filter(t=>Number.isFinite(t.x)).map(t=>Math.hypot(x-t.x,z-t.z)));
    if(gap>90)candidates.push({x,z,gap})
   }
   candidates.sort((a,b)=>b.gap-a.gap);
   for(const {x,z} of candidates){
    if(o.saved||o.retreat.length===3)break;
    if(o.retreat.some(q=>Math.hypot(q.x-x,q.z-z)<180))continue;
    const n=g.nav.nearest(V(x+7,H(x+7,z),z),4);
    if(!n)continue;
    const q=V(n.x,n.y+.05,n.z);
    if(g.ai.enemies.some(e=>e.alive&&e.pos.distanceTo(q)<100))continue;
    P.teleport(q);step(.5);if(!P.crouched)I.tap('crouch');step(.5);
    const leg={x:Math.round(q.x),z:Math.round(q.z)};o.retreat.push(leg);
    for(let i=0;i<105&&!o.saved;i++){
     step(1,1/30);o.saved=g.city.save();leg.wait=i+1;
     if(i>=12&&g.ai.enemies.some(e=>e.alive&&e.sees>0&&e.state==='combat'))break
    }
    leg.alert=g.ai.alert;leg.wanted=g.city.occupation.wanted
   }
   // Crossfire during the retreat can kill a defender. Check both the
   // full transfer ledger and the deployable subset in the checkpoint.
   o.live=[id,donor.id].map(k=>O.garrison(k).filter(m=>m.hp==null||m.hp>0).map(m=>m.id).sort());
   if(!o.saved)o.block={alert:g.ai.alert,wanted:g.city.occupation.wanted,traffic:g.city.life.alerted,mode:P.mode,grounded:P.grounded,hot:g.ai.enemies.filter(e=>e.alive&&(e.awareness>.2||!/^(post|patrol|return)$/.test(e.state))).slice(0,5).map(e=>[e.id,e.state,e.sees,Math.round(e.pos.distanceTo(P.pos))])};
   o.errors=g.errors;return o
  },id);
  console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);
  assert.equal(r.dispatch?.ids.length,2);assert.equal(new Set(r.dispatch.ids).size,2);
  assert.deepEqual(r.dispatch.left,r.before[1].filter(k=>!r.dispatch.ids.includes(k)));
  assert.ok(r.dispatch.ids.every(k=>r.before[1].includes(k)));
  assert.deepEqual(r.after,[[...r.before[0],...r.dispatch.ids].sort(),r.dispatch.left]);
  assert.equal(r.said.filter(([,s])=>s==='Two men on the way · '+r.label).length,1);
  assert.deepEqual(r.arrived.map(a=>a.id).sort(),[...r.dispatch.ids].sort());
  assert.ok(r.arrived.every(a=>a.at===id));assert.ok(r.saved,'No quiet campaign checkpoint');
  await p.reload();await start();
  const again=await run((id,donor)=>{
   const {g,P,O,post,step,arrive}=__t;step(1);P.godMode=true;g.story.hush();
   const roster=k=>O.garrison(k).map(m=>m.id).sort();
   const saved=[roster(id),roster(donor)];
   const live=[id,donor].map(k=>O.garrison(k).filter(m=>m.hp==null||m.hp>0).map(m=>m.id).sort());
   const visit=k=>{
    const men=arrive(k,post(k).site.P(0,20));
    return men.map(e=>[e.id,e.outpostGuard,g.ai.enemies.filter(a=>a.id===e.id).length])
   };
   return {saved,live,receiver:visit(id),donor:visit(donor),errors:g.errors}
  },id,r.donor);
  console.log(JSON.stringify(again));assert.deepEqual(again.errors,[]);assert.deepEqual(again.saved,r.after);assert.deepEqual(again.live,r.live);
  for(const [i,men] of [again.receiver,again.donor].entries()){
   assert.deepEqual(men.map(([k])=>k).sort(),again.live[i]);
   assert.ok(men.every(([,at,n])=>at===(i?r.donor:id)&&n===1))
  }
 }
 if(part==='cost'){
  const r=await run(()=>{const {g,P,H,V,O,post,step,arrive,begin}=__t,out={tris:g.outpostArt.tris};begin(12);P.godMode=true;
   const real=O.update;let ms=0,n=0,worst=0;O.update=dt=>{const t=performance.now();real(dt);const d=performance.now()-t;ms+=d;n++;worst=Math.max(worst,d)};const take=()=>{const r={ms:+(ms/n).toFixed(4),worst:+worst.toFixed(2),frames:n};ms=n=worst=0;return r};
   arrive('vera-outpost-2');step(1);take();step(25);out.at=take();P.teleport(V(-535,H(-535,-300)+.05,-300));step(3);take();step(25);out.away=take();
   // the picture: draw calls and triangles with and without, from the street
   const s=post('vera-outpost-2').site;arrive('vera-outpost-2',s.P(-4,14));const info=g.renderer.info,cam=()=>{g.camera.position.set(s.P(-4,14).x,s.y+1.7,s.P(-4,14).z);g.camera.lookAt(s.x,s.y+1,s.z);g.camera.updateMatrixWorld(true)};
   const count=()=>{info.autoReset=false;for(let i=0;i<6;i++){cam();g.render(1/60)}info.reset();cam();g.render(1/60);const r=[info.render.calls,info.render.triangles];info.autoReset=true;return r},gl=g.renderer.getContext(),px=new Uint8Array(4);
   const time=()=>{const L=[];for(let i=0;i<50;i++){const t=performance.now();cam();g.render(1/60);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);L.push(performance.now()-t)}L.sort((a,b)=>a-b);return +L[25].toFixed(2)};
   const G=g.outpostArt.groups.get('vera-outpost-2').group;out.with=count();out.t=[time()];G.visible=false;out.without=count();out.t.push(time());G.visible=true;out.t.push(time());G.visible=false;out.t.push(time());G.visible=true;out.errors=g.errors;return out});
  console.log(JSON.stringify(r));assert.deepEqual(r.errors,[]);assert.ok(r.at.ms<.5&&r.away.ms<.1&&r.tris<45000)
 }
}catch(e){failed=true;console.error(e)}finally{await close()}
process.exit(failed?1:0);
