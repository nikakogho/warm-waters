// Isolated recorder smoke test. Saves only to the temporary profile and mutes output.
import {open} from './lib/open.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {app,p,dir,close}=await open({tag:'recorder',vsync:false,page:'?mission=vera',args:['--ww-hidden','--mute-audio']});
try{
 await app.evaluate(({BrowserWindow,app},dir)=>{
  app.setPath('videos',dir);
  const w=BrowserWindow.getAllWindows()[0];
  w.hide();
  w.setContentSize(1280,720);
 },dir);
 p.on('pageerror',e=>console.error(e));
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,180))});
 await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000,polling:200});
 console.log(await p.evaluate(async()=>{
  const g=window.__game;
  if(!g.recorder)throw Error('Missing recorder API');
  g.startMission('rebel',{skipIntro:true});
  g.player.godMode=true;
  g.settings.quality='ultra';g.bus.emit('settings',g.settings);
  return [g.mission.id,g.errors,document.hidden,innerWidth,innerHeight];
 }));
 await p.keyboard.press('KeyW');
 await p.evaluate(async()=>{
  const g=window.__game;
  await g.audio.mixer.ac.resume();
  g.audio.mixer.settings(g.settings,true);
  const flag=document.createElement('div');
  flag.style.cssText='position:fixed;top:0;left:0;z-index:9999;width:64px;height:64px;background:#f0f';
  document.body.append(flag);
 });
 // Hidden vsync-on windows drop to 1fps without capture. Uncapped timings are diagnostics only.
 async function measure(){
  await p.waitForTimeout(750);
  return p.evaluate(async()=>{
   const t0=performance.now();let t=t0,frames=[];
   while(t-t0<3000){
    await new Promise(requestAnimationFrame);
    const end=performance.now();frames.push(end-t);t=end;
   }
   frames.sort((a,b)=>a-b);
   return {fps:Math.round(1000*frames.length/(t-t0)),p95:frames[Math.floor(frames.length*.95)]};
  });
 }
 console.log('off',await measure());
 await p.keyboard.press('F8');
 await p.waitForFunction(()=>window.__game.recorder.recording&&document.body.innerText.includes('F8 to stop'),null,{timeout:12000,polling:150});
 await p.evaluate(()=>{
  const m=window.__game.audio.mixer;
  const tone=m.ac.createOscillator(),quiet=m.ac.createGain();quiet.gain.value=.05;
  tone.connect(quiet).connect(m.volume);
  tone.start();tone.stop(m.ac.currentTime+2);
 });
 console.log('on',await measure());
 await p.evaluate(()=>window.__game.setState('dead'));
 await p.waitForFunction(()=>!window.__game.recorder.busy,null,{timeout:15000,polling:200});
 const file=await p.evaluate(()=>window.__game.recorder.lastFile);
 assert.ok(file?.startsWith(dir),file);
 const data=fs.readFileSync(file);
 const result=await p.evaluate(async base64=>{
  const clip=Uint8Array.fromBase64(base64);
  const ctx=new OfflineAudioContext(2,1,48000);
  const audio=await ctx.decodeAudioData(clip.slice().buffer);
  const samples=audio.getChannelData(0);
  const peak=samples.reduce((a,b)=>Math.max(a,Math.abs(b)),0);
  const video=document.createElement('video');video.muted=true;
  video.src=URL.createObjectURL(new Blob([clip],{type:'video/webm'}));
  await video.play();
  const target=document.createElement('canvas').getContext('2d');
  target.drawImage(video,0,0);
  return {width:video.videoWidth,height:video.videoHeight,hud:[...target.getImageData(12,12,1,1).data],audio:audio.duration,peak};
 },data.toString('base64'));
 console.log(result);
 assert.ok(result.audio>5&&result.peak>.001);
 assert.ok(result.width>640&&result.height>360&&result.hud[0]>200&&result.hud[1]<50&&result.hud[2]>200);
 await p.evaluate(()=>{const g=window.__game;
  g.startMission('rebel',{skipIntro:true});
  g.step(.1);
  g.setState('paused');
 });
 await p.keyboard.press('F8');
 await p.waitForFunction(()=>window.__game.recorder.recording&&document.body.innerText.includes('F8 to stop'),null,{timeout:12000,polling:150});
 assert.ok(await p.getByText('Stop recording',{exact:true}).count());
 await p.waitForTimeout(2200);
 await p.keyboard.press('F8');
 await p.waitForFunction(()=>!window.__game.recorder.busy,null,{timeout:12000,polling:150});
 const file2=await p.evaluate(()=>window.__game.recorder.lastFile);
 assert.ok(file2&&file!==file2&&fs.statSync(file2).size>1000);
 assert.ok(await p.getByText('Record game',{exact:true}).count());
 await p.evaluate(()=>[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Record game')).click());
 await p.waitForFunction(()=>window.__game.recorder.recording&&document.body.innerText.includes('F8 to stop'),null,{timeout:12000,polling:150});
 await p.evaluate(()=>window.__game.setState('complete'));
 await p.waitForFunction(()=>!window.__game.recorder.busy,null,{timeout:15000,polling:200});
 const file3=await p.evaluate(()=>window.__game.recorder.lastFile);
 assert.ok(file3&&file3!==file2&&fs.statSync(file3).size>1000);
 console.log('Recording passed');
}finally{await close()}
