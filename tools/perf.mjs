// node tools/perf.mjs [--quality ultra,high] [--size 1600x900] [--js "setup code, g=ctx"] [--out shots/perf]
// Or: --run "code; g=ctx, may await" [--out x.png] runs a test in a held 'rebel' mission and prints its result instead of measuring.
// --vsync 1 keeps screen sync, as the player has it: use it to judge stutter.
// --page "?mission=stairs" opens that mission's map first.
// Real GPU, real Electron shell, own throwaway profile. Measures frame times at fixed views; saves a screenshot of each.
import {_electron} from 'playwright';import fs from 'fs';import os from 'os';import path from 'path';
const A={};process.argv.slice(2).forEach((a,i,v)=>{if(a.startsWith('--'))A[a.slice(2)]=v[i+1]});const root=path.resolve(import.meta.dirname,'..'),[w,h]=(A.size||'1600x900').split('x').map(Number);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ww-perf-')),app=await _electron.launch({cwd:root,args:['.','--windowed','--user-data-dir='+dir,...(A.vsync?[]:['--disable-gpu-vsync','--disable-frame-rate-limit'])]});
try{const p=await app.firstWindow();p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|GL Driver/.test(m.text()))console.log('['+m.type()+']',m.text().slice(0,400))});p.on('pageerror',e=>console.log('[pageerror]',e.message,e.stack));
 await app.evaluate(({BrowserWindow},s)=>BrowserWindow.getAllWindows()[0].setContentSize(...s),[w,h]);
 const t=Date.now(),ready=()=>p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});await ready();if(A.page){await p.goto('app://game/index.html'+A.page);await ready()}console.log('menu ready in',Date.now()-t,'ms, default quality:',await p.evaluate(()=>window.__game.settings.quality));
 console.log(await p.evaluate(()=>{const g=window.__game.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)+' | '+innerWidth+'x'+innerHeight+' dpr '+devicePixelRatio}));
 if(A.run){console.log(JSON.stringify(await p.evaluate(`(async()=>{const g=window.__game,THREE=g.THREE;g.hold=true;g.startMission('rebel',{skipIntro:true});g.step(.1);${A.run}})()`),null,1));if(A.out)await p.screenshot({path:A.out,timeout:60000})}
 else for(const q of(A.quality||'ultra,high,medium').split(',')){
  const r=await p.evaluate(`(async()=>{const g=window.__game;g.settings.quality='${q}';g.bus.emit('settings',g.settings);g.startMission('story',{skipIntro:true});${A.js||''};
   const sample=async s=>{await new Promise(r=>setTimeout(r,2500));const a=[];let l=performance.now(),e=l+s*1000;while(l<e){await new Promise(requestAnimationFrame);const n=performance.now();a.push(n-l);l=n}a.sort((x,y)=>x-y);const m=a.reduce((x,y)=>x+y)/a.length;return{fps:+(1000/m).toFixed(1),p99ms:+a[a.length*.99|0].toFixed(1),state:g.state,q:g.settings.quality,calls:g.cine.post?.scenePass?.calls,tris:g.cine.post?.scenePass?.tris}};
   const o={};o.overlook=await sample(5);window.__sample=sample;return o})()`);
  if(A.out)await p.screenshot({path:`${A.out}-${q}-overlook.png`,timeout:60000}).catch(e=>console.log('no shot',e.message));
  Object.assign(r,await p.evaluate(`(async()=>{const g=window.__game,n=g.nav.nearest(g.world.markers.flag.pos);g.player.godMode=true;g.player.teleport(new g.THREE.Vector3(n.x+4,n.y+.1,n.z+4));return{square:await window.__sample(5)}})()`));
  if(A.out)await p.screenshot({path:`${A.out}-${q}-square.png`,timeout:60000}).catch(e=>console.log('no shot',e.message));
  console.log(q,JSON.stringify(r,null,1))}
 console.log('errors:',await p.evaluate(()=>window.__game.errors))}catch(e){console.log('FAIL',e.stack)}
await app.close();try{fs.rmSync(dir,{recursive:true,force:true})}catch{}
