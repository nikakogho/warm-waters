import './lib/manual-only.mjs';
// node tools/tryrelease.mjs [pictures folder]   opens the built game (dist/Warm Water) by its menu, as a player does, and starts every mission in it
import {_electron} from 'playwright';import fs from 'fs';import os from 'os';import path from 'path';import {execFileSync} from 'child_process';
const root=path.resolve(import.meta.dirname,'..'),main=path.dirname(path.resolve(root,execFileSync('git',['rev-parse','--git-common-dir'],{cwd:root}).toString().trim())),pics=process.argv[2],dir=fs.mkdtempSync(path.join(os.tmpdir(),'ww-r-'));let bad=0;
const app=await _electron.launch({executablePath:path.join(main,'dist/Warm Water/Warm Water.exe'),args:['--windowed','--user-data-dir='+dir],timeout:60000});
try{const p=await app.firstWindow(),log=[];p.on('pageerror',e=>log.push(String(e)));p.on('console',m=>m.type()==='error'&&log.push(m.text()));p.on('requestfailed',r=>log.push('failed '+r.url()));
 const ready=()=>p.waitForFunction(()=>window.__game?.ready&&window.__game.state!=='loading',null,{timeout:180000}),press=t=>p.evaluate(t=>{const b=[...document.querySelectorAll('.screens button')].find(b=>b.textContent.includes(t));b?.click();return!!b},t);await ready();
 const names=await p.evaluate(async()=>(await import('/src/missions/index.js')).visible().map(m=>[m.id,[m.title].flat()[0]]));console.log(names.map(n=>n.join(': ')).join(' | '));
 for(const[id,t]of names){log.length=0;await p.evaluate(()=>{const g=window.__game;if(!g.titleOnly){g.reset();g.setState('menu')}});await p.waitForTimeout(400);const a=[await press('Start the mission'),await press(t)];await press('Rebel');await p.waitForTimeout(1500);await ready().catch(()=>0);await p.waitForTimeout(6000);
  const r=await p.evaluate(()=>{const g=window.__game;return[g.mission.id,g.world.map,g.state,g.errors.length]});const ok=a.every(Boolean)&&r[0]===id&&/intro|playing/.test(r[2])&&!r[3];if(!ok)bad++;console.log(ok?'ok  ':'FAIL',id,JSON.stringify(r),a.join(),[...new Set(log)].slice(0,4).join(' ; ').slice(0,400));if(pics)await p.screenshot({path:path.join(pics,'rel-'+id+'.jpg'),type:'jpeg',quality:70})}
}catch(e){bad++;console.log('FAIL',e.stack.slice(0,600))}
await app.close();fs.rmSync(dir,{recursive:true,force:true});process.exitCode=bad?1:0;
