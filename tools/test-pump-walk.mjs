// node --no-warnings tools/gpu.mjs tools/test-pump-walk.mjs [--sim]     pictures: shots/pump/
// The Betlemi Pump House on foot with the normal keys, guards live. Three loads of the page:
//  quiet  from the pavement below the yard: wheel, culvert, the officer from behind, the register, back out; quiet save in the gallery
//  loud   loaded there: he shows himself in the hall, runs into the wet culvert, two men come to its ends; the call goes through
//  lower  loaded again with Two Cups granted: through the shutter and up to the Betlemi road, past the running tap, and down again
// Granted: free roam, the start on a pavement, Two Cups in the last part, immunity in the loud and lower parts. A rescue by the engine fails the walk.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {open} from './lib/open.mjs';

async function exercise({sim,stage,resume}){
 const g=window.__game,{city:c,player:p,input:i,weapons:w}=g,V=g.THREE.Vector3,steps=[],events=[],start=g.time,round=n=>+n.toFixed(2);
 const {wait,walk,look}=(await import('/src/player/tests/ghost.js')).controls(g),{TRUNK,BRANCH}=await import('/src/city/subsurface-pump.js');
 const draw=g.render,check=(ok,why)=>{if(!ok)throw Error(why)},at=()=>p.pos.toArray().map(round),out={stage,steps,events};
 const s=g.world.uptown.subsurface.pump,house=c.pumpHouse,rescues=p._.move.rescues,man=id=>g.ai.enemies.find(e=>e.id==='pump-'+id),loc=e=>[round(e.pos.x-s.x),round(e.pos.z-s.z)];
 const men=()=>['hall','mains','office'].map(id=>{const e=man(id);return id+':'+(e?(e.alive?e.state:'down')+' '+loc(e):'none')});
 const log=(name,extra={})=>steps.push({name,t:round(g.time-start),at:at(),here:loc(p),hp:round(p.health),alert:g.ai.alert,water:round(house.level),men:men(),...extra});
 async function shot(name){log(name);if(sim)return;for(let j=0;j<4;j++)draw(1/30);await new Promise(r=>setTimeout(r,180));await window.pumpShot(stage+'-'+name)}
 // quiet: the first sighting ends the try and says who saw him, from where
 let secret=false;
 const unseen=()=>{const e=secret&&events.find(e=>e[1]==='ai:sighting');check(!e,'seen by '+e?.[2]+' at '+e?.[0]+' s, he '+JSON.stringify(e?.[3])+', '+men())};
 const east=e=>Math.sin(e.yaw)<-.6,till=(t,f,why)=>{let ok=false;for(let k=0;k<t*5&&!ok;k++){wait(.2);unseen();ok=f()}check(ok,why+': '+men())};
 // both men of the hall have their backs to the lobby, with a few seconds left before they turn
 const lobby=()=>['hall','mains'].every(id=>{const e=man(id);return !e?.alive||calm(e)&&east(e)&&loc(e)[0]>-7&&loc(e)[0]<3});
 // wading is heard about 5 m off through the brick: stand still while the hall man is near
 const wade=(x,z)=>{for(let k=0;k<4000;k++){const dx=s.x+x-p.pos.x,dz=s.z+z-p.pos.z;if(Math.hypot(dx,dz)<.3){i.clear();return}const e=man('hall');look(s.x+x,s.z+z);i.set('forward',house.level===0||!e.alive||e.pos.distanceTo(p.pos)>7);wait(1/30);if(k%10===0)unseen()}check(false,'stuck in the culvert')};
 function go(...pts){for(const [x,z] of pts){const n=rescues.length;walk(x,z,.3);unseen();check(rescues.length===n,'rescued: '+JSON.stringify(rescues.at(-1)?.why));check(p.alive,'dead at '+at())}}
 const room=(...pts)=>go(...pts.map(([x,z])=>[s.x+x,s.z+z]));
 const crouch=v=>{if(p.crouched!==v){i.tap('crouch');wait(.25);check(p.crouched===v,'cannot '+(v?'crouch':'stand')+' at '+at())}};
 function use(key,name){look(s[key].x,s[key].z,-.2);wait(.25);const k=p._.interact.current;check(k?.id==='pump-'+key,'no prompt '+key+': '+p.promptText);const text=p.promptText;i.set('interact',true);wait(k.hold+.25);i.clear();wait(.15);log(name,{prompt:text})}
 const calm=e=>!e?.alive||/^(post|patrol|return)$/.test(e.state),stand=(x,z)=>{p.teleport(new V(x,g.world.groundAt(x,z)+.06,z),0);wait(.5);if(!w.holstered)i.tap('holster');wait(1);check(w.holstered&&p.alive&&!p.godMode,'invalid start')};
 const street=(x,z)=>check(Math.abs(p.pos.y-g.world.groundAt(x,z))<.3,'not on the pavement at '+at());
 const branch=BRANCH.slice(1,-1).map(([x,z])=>[x,z]),off=[];
 for(const k of ['ai:sighting','player:damaged','city:fortAlarm','enemy:killed'])off.push(g.bus.on(k,e=>events.push([round(g.time-start),k,e.enemyId||e.enemy?.id||e.id||e.type,at(),p.pos.y<8])));
 try{
  for(let j=0;j<5;j++)g.step(1/30);g.render=()=>{};
  check(house?.guards&&house.locations,'no pump house in this build');
  if(stage==='quiet'){
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   wait(.7);g.story.hush();stand(-561,-248.5);look(-561,-262,-.1);wait(.2);await shot('mouth');
   go([-561,-254],[-561,-266],[-602,-266]);await shot('fork');go(...branch);await shot('gallery');room([-19,0]);
   // in when the hall man walks away from the lobby
   secret=true;till(300,lobby,'the lobby was never free');log('in');
   room([-11,.2],[-11,3.75],[-14.2,3.7]);use('wheel','drained');check(house.level<1,'the wheel did nothing');
   wait(5);const called=man('hall');log('needle',{state:called.state,curious:called.curious});await shot('draining');
   till(25,()=>loc(called)[0]>11.5,'the hall man did not go to the gauge');log('at gauge');
   crouch(true);till(40,()=>{const e=man('mains');return calm(e)&&(east(e)||loc(e)[0]>0)},'the pipe-walk man stayed');room([-9.9,3.7],[-9.9,5.95],[-6,5.95]);check(p.surface!=='water','still wet');await shot('culvert-dry');room([.3,5.95]); // out of everybody's sight from here back
   // the officer: out behind his back
   const boss=man('office');let took=false;
   till(75,()=>{const e=man('hall'),x=loc(boss)[0];return calm(boss)&&x>7.8&&x<9.6&&east(boss)&&(!e.alive||calm(e)&&(loc(e)[0]<5||!east(e)))},'the officer never walked away');log('behind him');room([6.6,6]);
   for(let k=0;k<240&&boss.alive;k++){unseen();look(boss.pos.x,boss.pos.z,-.1);i.set('forward',boss.pos.distanceTo(p.pos)>1.1);wait(1/30);if(/Takedown/.test(p.promptText||'')){i.clear();await shot('takedown');i.tap('melee');took=true;wait(2.2);break}}
   i.clear();check(took&&!boss.alive,'no takedown: '+p.promptText+' '+men());log('officer down');
   if(!p.crouched)crouch(true);room([13.6,8.5]);const xp=c.progression.xp;use('register','register');
   out.reward={main:house.snapshot().main,xp:c.progression.xp-xp,seen:c.war.snapshot().seen};check(out.reward.main&&out.reward.xp===150,'no reward '+JSON.stringify(out.reward));await shot('office');
   till(60,()=>{const e=man('hall');return calm(e)&&loc(e)[0]<6&&!(east(e)&&loc(e)[0]>0)},'the hall man stayed at the office door');log('water before leaving');room([9.4,8],[7.4,7.6],[7.4,5.95]);wade(-8,5.95);log('culvert, west end');
   till(300,()=>lobby()&&(house.level===0||loc(man('hall'))[0]>-1.5),'the lobby was never free again');wade(-9.9,5.95);
   room([-9.9,3.7]);crouch(false);room([-11,3.7],[-11,.2],[-19,0]);go(branch.at(-1),branch.at(-2));wait(2);log('back');
   check(c.save()||wait(30,()=>c.save()),'no quiet save underground');
   return {...out,seen:events.filter(e=>e[1]==='ai:sighting').length,position:p.pos.toArray(),errors:g.errors.map(String)}
  }
  wait(1);log('loaded',{snapshot:house.snapshot(),level:house.level});
  const d=p.pos.distanceTo(new V(...resume));check(g.story.roaming&&d<1.2&&p.grounded,'loaded in the wrong place, '+round(d)+' m off at '+at());
  check(house.snapshot().main&&house.level===1&&!man('office'),'the house was not remembered: '+JSON.stringify(house.snapshot())+men());
  if(stage==='loud'){
   p.godMode=true;crouch(false);go(branch.at(-1));room([-19,0]);wait(1);room([-11,.2],[-10,3]);look(s.x,s.z+2.6);
   check(wait(25,()=>events.some(e=>e[1]==='ai:sighting')),'nobody saw him');log('seen');await shot('seen');
   check(wait(8,()=>events.some(e=>e[1]==='city:fortAlarm')),'no call');log('called');
   crouch(true);room([-9.9,4.2],[-9.9,5.95],[-7,5.95],[-4,5.95],[-1.2,5.95]);out.surface=p.surface;await shot('hiding');
   const ends=s.ends.map(()=>0),facing=s.ends.map(()=>0),states=new Set();
   for(let k=0;k<700;k++){wait(.1);for(const id of ['hall','mains']){const e=man(id);if(!e?.alive)continue;states.add(e.state);s.ends.forEach((q,j)=>{if(e.pos.distanceTo(q)<1.6){ends[j]++;const a=Math.atan2(Math.sin(e.yaw-(j?Math.PI/2:-Math.PI/2)),Math.cos(e.yaw-(j?Math.PI/2:-Math.PI/2)));if(Math.abs(a)<.5)facing[j]++}})}
    if(ends.every(n=>n)&&facing.every(n=>n)&&k>60)break}
   out.search={ends,facing,states:[...states]};await shot('searched');
   return {...out,errors:g.errors.map(String)}
  }
  // lower: the passage only, immune
  p.godMode=true;  c.chapters.finished=()=>true;wait(.3);log('two cups granted');
  go([-566,-215],[-549,-206]);room([-19,0]);
  crouch(true);room([-13.5,-1.5],[-13.9,-6]);use('phone','line cut');check(house.snapshot().muted,'the line is not cut');room([-13.5,-8.9],[-8,-8.7]);await shot('pipe-walk');room([13.5,-8.9],[13.5,-1.5],[17,0]);crouch(false);
  go([-481,-213],[-481,-184]);await shot('shutter-open');go([-489,-184],[-489,-199.2]);street(-489,-199.2);await shot('hoarding');
  go([-485.7,-199]);look(s.tap.x,s.tap.z,-.35);wait(.3);await shot('tap');go([-484.6,-201.6],[-484.4,-206]);look(-489,-198);wait(.3);await shot('road');go([-484.6,-201.6],[-485.7,-199],[-489,-199.2],[-489,-184],[-481,-184]);
  check(events.some(e=>e[1]==='ai:sighting'&&/^pump-/.test(e[2]))&&!events.some(e=>e[1]==='city:fortAlarm'&&e[2]==='pump'),'a call went through the cut line');
  c.chapters.finished=()=>false;log('down again');wait(.5);look(-489,-184);wait(.3);const prompt=p.promptText;go([-483.4,-184]);look(-489,-184);wait(.3);check(/Chained shut/.test(JSON.stringify([p.promptText,p._.interact.current?.deny])),'no word about the chain: '+p.promptText);log('shut',{prompt:p.promptText||prompt});
  return {...out,errors:g.errors.map(String)}
 }catch(err){i.clear();await shot('failure');return {...out,error:err.stack,errors:g.errors.map(String)}}
 finally{i.clear();g.render=draw;for(const f of off)f?.()}
}

const sim=process.argv.includes('--sim');
const {app,p,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1',tag:'pump',args:['--ww-hidden','--mute-audio']});
const ready=()=>p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:230000});
let failed=false;
try{
 const errors=[];p.on('pageerror',e=>errors.push(e.message));await ready();
 mkdirSync('shots/pump',{recursive:true});
 await p.exposeFunction('pumpShot',async name=>{
  const data=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1280}).toJPEG(92).toString('base64'));
  writeFileSync('shots/pump/'+name+'.jpg',Buffer.from(data,'base64'))
 });
 // rounds are partly chance: a quiet try may be repeated, every failure is printed with who saw him
 let position;
 for(let n=1;n<=8&&!position;n++){
  if(n>1){await p.evaluate(()=>{localStorage.clear()});await p.reload();await ready()}
  const r=await p.evaluate(exercise,{sim,stage:'quiet'});console.log('try '+n+' '+JSON.stringify(r));
  assert.deepEqual([...errors,...r.errors],[]);if(!r.error){position=r.position;assert.equal(r.seen,0)}
 }
 assert.ok(position,'no quiet run in eight tries');
 for(const stage of ['loud','lower']){
  await p.reload();await ready();
  const r=await p.evaluate(exercise,{sim,stage,resume:position});console.log(JSON.stringify(r));
  if(r.error){failed=true;console.error(stage+': '+r.error)}
  assert.deepEqual([...errors,...r.errors],[]);
  if(stage==='loud'&&!r.error){assert.equal(r.surface,'water');assert.ok(r.search.ends.every(n=>n)&&r.search.facing.every(n=>n),JSON.stringify(r.search))}
 }
}catch(e){failed=true;console.error(e)}finally{await close();process.exitCode=failed?1:0}
