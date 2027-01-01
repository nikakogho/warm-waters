// Staged approaches, real E interaction and live patrol. No story advances or AI overrides.
import assert from 'node:assert/strict';
import {open} from './lib/open.mjs';
import fs from 'node:fs';
const walkMode=process.argv.includes('--walk');
const output='shots/benchmark/overdue';
const {p,app,close}=await open({page:'?city=1&survey=1&mission=stairs&auto=1&hold=1'+(walkMode?'':'&sim=1'),tag:'overdue',args:['--ww-hidden','--mute-audio']});
try{
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:240000});
 if(walkMode){
  fs.mkdirSync(output,{recursive:true});
  await p.exposeFunction('saveFrame',async id=>{
   const frame=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})).resize({width:1152}).toJPEG(93).toString('base64'));
   fs.writeFileSync(output+'/'+id+'.jpg',Buffer.from(frame,'base64'))
  })
 }
 const report=await p.evaluate(async walkMode=>{
  const g=window.__game,I=g.input,P=g.player,r=g.city?.readingRoom,rows=[];
  if(!r?.slot)return {errors:g.errors,room:!!r,replay:g.replayId};
  g.setState('playing');g.step(.4);
  if(!g.weapons.holstered)I.tap('holster');g.step(.5);
  const upper=g.ai.enemies.find(e=>e.id==='upper');
  function use(q,dx,dz){
   const foot=q.clone();foot.x+=dx;foot.z+=dz;foot.y+=.08;
   P.teleport(foot,Math.atan2(dx,dz));P.pitch=-.32;g.step(.4);
   const row={prompt:P.promptText,pos:P.pos.toArray(),alert:g.ai.alert};
   I.set('interact',true);g.step(1.1);I.set('interact',false);g.step(.2);
   rows.push({...row,...r.snapshot(),guard:upper?.state,stim:upper?.stim?.toArray()})
  }
  if(walkMode){
   const {walk,look,wait}=(await import('/src/player/tests/ghost.js')).controls(g);
   const draw=g.render,door=g.world.breakables.doors.get('house-1221-door-0');
   g.render=()=>{};
   const step=(x,z)=>{try{walk(x,z,.18)}catch(e){throw Error(e.message+' at '+P.pos.toArray()+' prompt '+P.promptText)}};
   const show=async(id,q,pitch=-.25)=>{
    look(q.x,q.z,pitch);wait(.35);
    for(let i=0;i<4;i++)draw.call(g,1/60);
    await new Promise(resolve=>setTimeout(resolve,100));await window.saveFrame(id)
   };
   const press=async(id,q,duration)=>{
    await show(id,q);const prompt=P.promptText;
    I.set('interact',true);g.step(duration);I.set('interact',false);g.step(.2);
    rows.push({id,prompt,at:P.pos.toArray(),...r.snapshot(),guard:upper?.state});
    if(!P.promptText&&!prompt)throw Error(JSON.stringify(rows))
   };
   try{
    step(r.slot.x+.12,r.slot.z-1.22);await press('offer',r.slot,1);
    const x=-479,z=-79.39;
    P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.09,z),-Math.PI/2);g.step(.5);
    await show('side',door.pos,0);
    step(-477,-79.26);await press('entrance',door.pos,.14);
    if(!door.open)throw Error('side door did not open');
    step(-474.6,-79.09);step(-469.85,-79.55);step(-469.85,-83.8);step(-467.65,-83.72);
    await press('drawer',r.index,1.05);
    step(-466.38,-83.7);step(-466.38,-78.72);
    const start=upper.pos.clone();
    await press('chute',r.chute,.52);
    step(-470,-79.35);step(-474.49,-79.1);step(-478.45,-79.37);
    let nearest=999;
    for(let i=0;i<25;i++){g.step(.2);nearest=Math.min(nearest,upper.pos.distanceTo(r.street))}
    const moved=upper.pos.distanceTo(start);
    await show('exit',door.pos,0);
    use(r.slot,.14,-1.25);
    return {rows,nearest,moved,errors:g.errors,paid:g.city.progression.claimed('reading-room')}
   }catch(e){return {rows,fail:String(e),errors:g.errors}}
   finally{g.render=draw}
  }
  use(r.slot,.14,-1.25);
  use(r.index,0,1);
  const start=upper?.pos.clone();
  use(r.chute,0,-1.18);
  let nearest=999;
  for(let i=0;i<30;i++){g.step(.25);if(upper)nearest=Math.min(nearest,upper.pos.distanceTo(r.street))}
  const moved=upper?.pos.distanceTo(start);
  use(r.slot,.14,-1.25);
  return {rows,nearest,moved,errors:g.errors,paid:g.city.progression.claimed('reading-room')}
 },walkMode);
 console.log(JSON.stringify(report));
 assert.deepEqual(report.errors,[]);
 assert.ok(!report.fail);
 if(walkMode){assert.ok(report.rows[1].prompt.includes('Open'));report.rows.splice(1,1)}
 assert.deepEqual(report.rows.map(s=>s.stage),['search','carrying','carrying','done']);
 assert.ok(report.rows[2].used&&report.nearest<3&&report.moved>3&&report.paid)
}finally{await close()}
