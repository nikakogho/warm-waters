// Ski sandbox (src/stubs/snow.js, src/snow, src/player/ski*.js).
//  node tools/snow.mjs --play              opens it to play, full screen (add --windowed 1); closes with the window
//                                          --for 10: real keys for ten seconds, then closes (smoke test)
//  node tools/snow.mjs [--only speed,turn] [--shot sheet [--views run,look]]   checks in numbers (src/player/tests/ski.js); --shot also writes shots/<sheet>.png
import {open} from './lib/open.mjs';import fs from 'fs';import path from 'path';
const A={};process.argv.slice(2).forEach((a,i,v)=>{if(a.startsWith('--'))A[a.slice(2)]=v[i+1]&&!v[i+1].startsWith('--')?v[i+1]:'1'});const root=path.resolve(import.meta.dirname,'..');
let bad=0;const url=h=>`?gym=snow&gi=0&auto=1${h?'&hold=1':''}`,{app,p,close}=await open({page:url(!A.play),play:!!A.play,windowed:!A.play||!!A.windowed,tag:'s'});
if(A.play){console.log(`W pole, then tuck. A D carve (or look where you want to go). S snowplough, S with A or D a hard stop. Space jump (hold for a higher one).
Left Shift with W skates on the flat. Right or left mouse button takes the gun out. V skis off and on. E at the bottom station rides the lift. Close the window to stop.`);
 if(A.for){await p.waitForFunction(()=>window.__game?.ready,null,{timeout:180000});await p.keyboard.down('KeyW');for(let i=0;i<A.for;i++){await p.keyboard.down(i%2?'KeyA':'KeyD');await p.waitForTimeout(600);await p.keyboard.up(i%2?'KeyA':'KeyD');await p.waitForTimeout(400)}await p.keyboard.up('KeyW');console.log(JSON.stringify(await p.evaluate(()=>{const g=window.__game;return{state:g.state,mode:g.player.mode,z:Math.round(g.player.pos.z),kmh:Math.round(g.player.speed*3.6),audio:!!g.audio.engine,errors:g.errors}})));await close();process.exit(0)}
 await new Promise(r=>app.on('close',r));await close();process.exit(0)}
try{const seen=new Set;p.on('console',m=>{const t=m.text().slice(0,A.long?4000:500);if(['error','warning'].includes(m.type())&&!/Security|GPU stall|GL Driver|X3577|X4122|AudioContext|no room for supply/.test(t)&&!seen.has(t)){seen.add(t);console.log('['+m.type()+']',t)}});p.on('pageerror',e=>{bad++;console.log('[pageerror]',e.stack.slice(0,700))});
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,720));const t=Date.now();if(A.prof){let l='';for(;;){const q=await p.evaluate(()=>window.__game?.ready?'ready':document.getElementById('boot')?.textContent||'').catch(()=>'');const k=q.replace(/[0-9]+.*/,'');if(k!==l){l=k;console.log(Date.now()-t,q)}if(q==='ready')break;await new Promise(r=>setTimeout(r,60))}}await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length>2,null,{timeout:180000});console.log('ready in',Date.now()-t,'ms');
 const js=c=>p.evaluate(`(async()=>{const g=window.__game,THREE=g.THREE;${c}})()`);
 if(A.run)console.log(JSON.stringify(await js(A.run)));
 const names=await js(`window.T=(await import('/src/player/tests/ski.js')).tests(g);return Object.keys(T)`);
 for(const k of(A.only||names.join(',')).split(',')){if(!names.includes(k))continue;const r=await js(`return await T['${k}']()`).catch(e=>({ok:false,error:String(e.stack).slice(0,700)}));if(r.ok===false)bad++;console.log((r.ok===false?'FAIL ':r.ok?'ok   ':'info ')+k,JSON.stringify(r))}
 if(A.shot){const r=await js(`const VIEWS=${JSON.stringify(A.views||'')};`+fs.readFileSync(root+'/tools/snow-shot.js','utf8'));fs.mkdirSync(root+'/shots',{recursive:true});fs.writeFileSync(`${root}/shots/${A.shot}.jpg`,Buffer.from(r.split(',')[1],'base64'));console.log('shots/'+A.shot+'.jpg')}
 const e=await js('return g.errors');if(e.length){bad++;console.log('errors',JSON.stringify(e).slice(0,1500))}}catch(e){bad++;console.log('FAIL',e.stack.slice(0,900))}
await close();console.log(bad?'RESULT: '+bad+' problem(s)':'RESULT: all good');process.exitCode=bad?1:0;
