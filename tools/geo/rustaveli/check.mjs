// Isolated development smoke check for the Rustaveli scene and mission. No saved player profile.
import {open} from '../../lib/open.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const lock=path.join(os.tmpdir(),'ww-gpu-lock');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const start=Date.now();
for(;;)try{fs.mkdirSync(lock);break}catch(e){if(e.code!=='EEXIST'||Date.now()-start>360000)throw e;await wait(1500)}
try{
 const {app,p,close}=await open({page:'?legacy=1&mission=rustaveli&hold=1',args:['--mute-audio'],tag:'rust'});
 try{
  await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.hide();w.setContentSize(900,540)});
  p.on('console',m=>{if(m.type()==='error')console.log('error',m.text().slice(0,600))});
  p.on('pageerror',e=>console.log(e.stack));
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors.length||document.getElementById('boot')?.textContent.startsWith('Failed'),null,{polling:200,timeout:120000});
  console.log(await p.evaluate(()=>[window.__game?.ready,window.__game?.errors,document.getElementById('boot')?.innerText]));
  await p.evaluate(()=>{const g=window.__game;g.hold=true;g.startMission('rebel',{skipIntro:true});g.step(.25,1/60)});
  const layout=await p.evaluate(()=>{
   const g=window.__game,M=g.world.markers,W=g.world,nav=g.nav,start=M.playerSpawn.pos;
   const items=[...M.enemySpawns,...M.intel,...M.radios,...M.alarms,...M.ammoCrates.map(pos=>({pos})),...M.medkits.map(pos=>({pos})),...M.vehicles];
   return {errors:g.errors,phase:g.story.phase,player:g.player.pos.toArray(),cars:g.vehicles?.cars?.length,guards:g.ai.enemies.length,
    invalid:items.map(({id,pos:p})=>[id,p.toArray(),W.geo.bldAt(p.x,p.z)?.id,nav.nearest(p,1)?.distanceTo?.(p)]).filter(q=>q[2]!=null||q[3]>.8),
    paths:[...M.intel,...M.radios,...M.alarms].map(e=>[e.id,nav.path(start,e.pos,{maxNodes:250000})?.length]),
    blocked:W.road.pts.filter(p=>W.geo.bldAt(p.x,p.z)).length}
  });
  console.log(layout);
  if(layout.errors.length||layout.guards!==17||layout.cars!==3||layout.invalid.length||layout.blocked||layout.paths.some(([id,n])=>!n))process.exitCode=1;
  fs.mkdirSync('shots',{recursive:true});
  for(const [name,params] of Object.entries({spawn:null,avenue:[-88,-55,54,28],square:[94,-66,106,-82],dispatch:[65,9,60,-10],station:[-138,-102,-152,-114]})){
   const data=await p.evaluate(params=>{
    const g=window.__game,P=g.player;
    if(params){
     const [x,z,a,b]=params;P.teleport(new g.THREE.Vector3(x,g.world.groundAt(x,z)+.1,z));P.yaw=Math.atan2(x-a,z-b);P.pitch=-.05
    }
    g.step(.25);for(let i=0;i<13;i++)g.render(.016);
    return g.renderer.domElement.toDataURL('image/jpeg',.84).split(',')[1]
   },params);
   fs.writeFileSync('shots/rust-'+name+'.jpg',Buffer.from(data,'base64'))
  }
  const report=await p.evaluate(()=>{
   const g=window.__game,draw=g.render;g.render=()=>{};
   g.startMission('rebel',{skipIntro:true});g.player.godMode=true;
   const cars=[];
   for(let i=0;i<8;i++){
    g.step(4,1/30);cars.push(g.vehicles.cars.map(k=>[k.body.pos.x,k.body.pos.y,k.body.pos.z].map(Math.round)))
   }
   const phases=[g.story.phase],prompts=[];
   g.startMission('rebel',{skipIntro:true});g.player.godMode=true;
   g.step(.6);const waypoint=g.story.objectives.find(q=>q.id==='intel')?.pos?.toArray();
   // Teleport only to stage interactions, inputs and holds are the ordinary player paths.
   for(const m of [...g.world.markers.intel,...g.world.markers.radios]){
    const q=m.pos.clone();q.z+=1.3;q.y=g.world.groundAt(q.x,q.z)+.09;
    const p=g.player;p.teleport(q);p.yaw=0;p.pitch=-.45;
    g.step(.2);prompts.push(p.promptText);
    g.input.set('interact',true);g.step(1);g.input.clear();g.step(.2);phases.push(g.story.phase)
   }
   g.player.teleport(g.world.markers.extraction.pos.clone());g.step(1);g.render=draw;
   return {phases,waypoint,prompts,state:g.state,errors:g.errors,cars}
  });
  console.log(JSON.stringify(report));
  if(!report.waypoint||report.phases.join()!=='intel,intel,radios,out'||report.errors.length||!['outro','complete'].includes(report.state))process.exitCode=1
 }finally{await close()}
}finally{fs.rmdirSync(lock)}
