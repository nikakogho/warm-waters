// Migration check for saves from a215adc. Regenerate the fixture with --capture
// in a checkout with dist/Baseline-a215adc. Only uses disposable profiles.
import {open,root} from './lib/open.mjs';
import {_electron} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';

const page='?city=1&mission=stairs&auto=1&hold=1',args=['--ww-hidden','--mute-audio'];
const ready=p=>p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:125});
const file=path.join(import.meta.dirname,'fixtures','city-a215adc.json');

if(process.argv.includes('--capture')){
 const repo=process.env.WW_BASE_ROOT||root;
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ww-migration-'));
 const folder=path.join(repo,'dist','Baseline-a215adc');
 assert.match(fs.readFileSync(path.join(folder,'version.txt'),'utf8'),/^a215adc /);
 const app=await _electron.launch({executablePath:path.join(folder,'Warm Water.exe'),args:[...args,'--windowed','--page='+page,'--user-data-dir='+dir]});
 try{
  const p=await app.firstWindow();
  await ready(p);
  const old=await p.evaluate(()=>{
   const g=window.__game;
   g.step(.4);
   for(const phase of ['roof','scout','power','radios','out'])g.story.advance(phase);
   g.city.jobs.restore({bits:15});g.city.home.restore({phase:2});
   g.player.teleport(new g.THREE.Vector3(-352,10.08,-222),Math.PI);
   g.step(.75);
   g.player.health=79;g.player.medkits=1;
   g.weapons.slots[0].mag=2;
   g.vehicles.cars[0].health=244;
   if(!g.story.roaming||!g.city.save()||g.errors.length)throw Error('Old checkpoint invalid '+g.errors);
   return JSON.parse(localStorage.getItem('ww.city.v1'))
  });
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,JSON.stringify(old)+'\n');
  console.log('Captured',old.mission,old.checkpoint.player.pos,old.jobs,old.home)
 }finally{await app.close();fs.rmSync(dir,{recursive:true,force:true})}
}else{
 const old=JSON.parse(fs.readFileSync(file,'utf8'));
 // Also stage a disabled speed camera from before occupation had a separate record.
 old.life.cameraOff=true;
 const {p,close}=await open({page,args,tag:'migration'});
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))});
 p.on('pageerror',e=>console.error(e.message));
 try{
  await ready(p);
  await p.evaluate(s=>{
   window.__game.city.reloading=true;
   localStorage.setItem('ww.city.v1',JSON.stringify(s));
   localStorage.setItem('warm-water-checkpoint:stairs','replay-sentinel')
  },old);
  let wallet;
  for(let pass=1;pass<=2;pass++){
   await p.reload();await ready(p);
   const r=await p.evaluate(pass=>{
    const g=window.__game,cp=g.story.checkpoint;
    const pos=g.player.pos.toArray(),health=g.player.health,car=g.vehicles.cars[0].health;
    const mag=g.weapons.slots[0].mag;
    g.step(.4);
    const wallet=g.city.progression;
    if(!wallet)throw Error('Progression module missing');
    const priorCash=wallet.cash,priorXP=wallet.xp;
    const reward={xp:200,cash:30,rep:2,district:'liberty'};
    const awarded=wallet.award('migration-trial',reward);
    if(awarded!==(pass===1))throw Error('Duplicate or missing migration trial');
    if(pass===1&&(!wallet.learn('soft')||!wallet.spend(7)))throw Error('Failed skill or cash transaction');
    if(!wallet.has('soft'))throw Error('Lost skill on reload');
    if(pass===1&&(wallet.cash<priorCash+23||wallet.xp!==priorXP+200))throw Error('Wrong migration payout');
    const saved=g.city.save();
    const s=JSON.parse(localStorage.getItem('ww.city.v1'));
    return {pos,health,car,mag,held:!!cp.memory,saved,errors:g.errors,roaming:g.story.roaming,
     jobs:s.jobs?.bits,home:s.home?.phase,camera:[s.life?.cameraOff,s.occupation?.cameraOff],wallet:s.progression,standalone:localStorage.getItem('warm-water-checkpoint:stairs')}
   },pass);
   assert.deepEqual(r.errors,[]);assert.equal(r.held,true);assert.equal(r.saved,true);
   assert.equal(r.roaming,true);assert.equal(r.jobs,15);assert.equal(r.home,2);
   assert.equal(r.car,244);assert.equal(r.mag,2);
   assert.deepEqual(r.camera,[true,true]);
   for(const id of ['mission:baths','mission:stairs','relay:0','relay:1','relay:2','relay:3','camera'])assert.ok(r.wallet.earned.includes(id),'No credit for '+id);
   assert.ok(!r.wallet.earned.includes('home'),'Partial investigation incorrectly rewarded');
   assert.ok(r.wallet?.xp>=200&&r.wallet.skills.includes('soft'));
   if(pass===1){assert.equal(r.health,79);wallet=r.wallet}
   else assert.deepEqual(r.wallet,wallet);
   assert.ok(Math.hypot(...r.pos.map((v,i)=>v-old.checkpoint.player.pos[i]))<.4);
   assert.equal(r.standalone,'replay-sentinel');
   console.log('Migration',pass,r.pos,r.mag,r.car,r.jobs,r.home,r.wallet.cash,r.wallet.xp,r.wallet.skills)
  }
 }finally{await close()}
}
