import {open} from '../../lib/open.mjs';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
const lock=path.join(os.tmpdir(),'ww-gpu-lock'),start=Date.now();
for(;;)try{fs.mkdirSync(lock);break}catch(e){if(e.code!=='EEXIST'||Date.now()-start>600000)throw e;await new Promise(r=>setTimeout(r,1400))}
try{
 const {app,p,close}=await open({page:'?legacy=1&mission=mast&hold=1',args:['--ww-hidden','--mute-audio'],tag:'mast'});
 try{
  await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.hide();w.setContentSize(720,410)});
  p.on('console',m=>{if(m.type()==='error')console.log('error',m.text().slice(0,500))});
  p.on('pageerror',e=>console.log(e.stack));
  await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors.length||document.getElementById('boot')?.textContent.startsWith('Failed'),null,{polling:200,timeout:120000});
  console.log(await p.evaluate(()=>[window.__game?.ready,window.__game?.errors,document.getElementById('boot')?.innerText]));
  await p.evaluate(()=>{const g=window.__game;g.hold=true;g.startMission('rebel',{skipIntro:true});g.step(.25,1/60)});
  const report=await p.evaluate(async()=>{
   const g=window.__game,M=g.world.markers;
   const items=[...M.enemySpawns,...M.alarms,...M.ammoCrates.map(pos=>({pos})),...M.medkits.map(pos=>({pos}))];
   return {invalid:items.map(({id,pos:p})=>[id,p.toArray(),g.world.geo.bldAt(p.x,p.z)?.id,g.nav.nearest(p,1)?.distanceTo?.(p)]).filter(q=>q[2]!=null||q[3]>.8),
   checks:await(await import('/src/player/tests/mast.js')).run(g),errors:g.errors}
  });
  console.log(JSON.stringify(report));
  if(report.errors.length||report.checks.some(s=>s.startsWith('FAIL')))process.exitCode=1;
  for(const [name,q] of Object.entries({spawn:[65,89,0,0,.32],wheel:[-268,53,-317,26,.41],deck:[-5,4,-317,26,-.22,70],ladder:[5,17,3,10,.68]})){
   const jpg=await p.evaluate(([x,z,tx,tz,pitch,y])=>{
    const g=window.__game;g.startMission('rebel',{skipIntro:true});g.player.godMode=true;g.player.teleport(new g.THREE.Vector3(x,y??g.world.groundAt(x,z),z));g.player.yaw=Math.atan2(x-tx,z-tz);g.player.pitch=pitch;g.step(.3);for(let i=0;i<10;i++)g.render(.03);return g.renderer.domElement.toDataURL('image/jpeg',.88)
   },q);
   fs.writeFileSync(path.join(os.tmpdir(),'mast-'+name+'.jpg'),Buffer.from(jpg.split(',')[1],'base64'))
  }
 }finally{await close()}
}finally{fs.rmdirSync(lock)}
