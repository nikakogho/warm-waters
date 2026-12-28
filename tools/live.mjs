// Keeps ONE game open and runs any number of experiments in it, so only the first pays for loading.
//   node tools/live.mjs start [--page "?mission=vera"] [--size 1280x720]     leave it running in the background; prints "live" when ready
//   node tools/live.mjs run "js; g=game, THREE, may await, return a value" [--fresh rebel] [--out shots/x.png]
//        --fresh <difficulty> restarts the mission first (skips the opening), so experiments do not spoil each other
//   node tools/live.mjs run --file a.js [--fresh rebel] ...
//   node tools/live.mjs load ["?mission=stairs"]     loads the page again: needed after changing the game's code, or for another map
//   node tools/live.mjs stop
// The game is held: time only moves through g.step(seconds). Talks over a named pipe, reachable from this computer only.
import net from 'net';import fs from 'fs';import path from 'path';import {open,root} from './lib/open.mjs';
const [cmd,...v]=process.argv.slice(2),A={},pos=[];for(let i=0;i<v.length;i++)v[i].startsWith('--')?A[v[i].slice(2)]=v[++i]:pos.push(v[i]);
const PIPE=process.platform==='win32'?'\\\\.\\pipe\\warm-water-live':path.join(root,'.live.sock');
if(cmd==='start'){
 const probe=await new Promise(r=>{const c=net.connect(PIPE,()=>{c.destroy();r(true)});c.on('error',()=>r(false))});if(probe){console.log('already running: use run, load or stop');process.exit(1)}
 const {app,p,close}=await open({page:A.page||'',tag:'l'}),[w,h]=(A.size||'1280x720').split('x').map(Number);let log=[],page=A.page||'';
 p.on('console',m=>{const t=m.text();if(['error','warning'].includes(m.type())&&!/GPU stall|GL Driver|X3577|X3595|X4122|Security/.test(t))log.push('['+m.type()+'] '+t.slice(0,300))});p.on('pageerror',e=>log.push('[pageerror] '+e.stack.slice(0,500)));
 const ready=async()=>{const t=Date.now();await p.waitForFunction(()=>window.__game?.ready,null,{timeout:240000});await p.evaluate(()=>{window.__game.hold=true});return'ready in '+((Date.now()-t)/1000).toFixed(1)+' s'};
 const act=async q=>{log=[];const t=Date.now();let out;
  if(q.cmd==='load'){page=q.page??page;await p.goto('app://game/index.html'+page);out=await ready()}
  else{out=await p.evaluate(`(async()=>{const g=window.__game,THREE=g.THREE;${q.fresh?`g.startMission(${JSON.stringify(q.fresh)},{skipIntro:true});g.step(.1);`:''}\n${q.js}\n})()`);if(q.out){fs.mkdirSync(path.dirname(q.out),{recursive:true});await p.screenshot({path:q.out,timeout:60000})}}
  return{out,log,ms:Date.now()-t}};
 await app.evaluate(({BrowserWindow},s)=>BrowserWindow.getAllWindows()[0].setContentSize(...s),[w,h]);let line=Promise.resolve();
 const end=async()=>{srv.close();await close();process.exit(0)};
 const srv=net.createServer(c=>{let b='';c.on('error',()=>{});c.on('data',d=>{b+=d;if(!b.endsWith('\n'))return;const q=JSON.parse(b);b=''; // one line of JSON each way (a Windows pipe cannot be closed on one side only)
  if(q.cmd==='stop'){c.end(JSON.stringify({out:'stopped',log:[]})+'\n');return void line.then(end)}
  line=line.then(()=>act(q)).catch(e=>({err:String(e.message||e).slice(0,1500),log})).then(r=>c.end(JSON.stringify(r)+'\n'))})}); // one at a time, in order
 app.on('close',()=>process.exit(0));console.log(await ready());srv.listen(PIPE,()=>console.log('live'));
}else if(['run','load','stop'].includes(cmd)){
 const q=cmd==='run'?{cmd,js:A.file?fs.readFileSync(A.file,'utf8'):pos[0]||'',fresh:A.fresh,out:A.out&&path.resolve(A.out)}:{cmd,page:pos[0]};
 const r=await new Promise((ok,no)=>{let b='';const c=net.connect(PIPE,()=>c.write(JSON.stringify(q)+'\n'));c.on('data',d=>b+=d).on('end',()=>b?ok(JSON.parse(b)):no(Error('the game closed'))).on('error',()=>no(Error('no live game: start one with  node tools/live.mjs start')))}).catch(e=>({err:e.message,log:[]}));
 r.log.forEach(l=>console.log(l));if(r.err){console.log('FAIL',r.err);process.exitCode=1}else console.log(typeof r.out==='string'?r.out:JSON.stringify(r.out,null,1),r.ms?`(${r.ms} ms)`:'');
}else console.log('start | run | load | stop: see the top of tools/live.mjs');
