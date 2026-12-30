// One turn at the graphics card for the blind player. tools/gpu.mjs runs this small process, so the card is taken exactly as long as it lives.
// It wakes the parked game of this run or starts a new one, and waits until the game gives the card back. A process number read from a file is never used to close anything:
// Windows gives old numbers to other programs. A woken game closes itself (watchdog in blind-session.mjs); only a game started here, still held as a child, is closed by force.
import './lib/manual-only.mjs';import fs from 'node:fs';import path from 'node:path';import {spawn,execFileSync} from 'node:child_process';import {LEASE,fresh} from './lib/blind-park.mjs';
const run=process.env.WW_BLIND_RUN||'run1';if(!/^[a-zA-Z0-9_-]+$/.test(run))throw Error('Choose a simple local blind run name');
if(process.env.WW_PACKAGED==='1')throw Error('The blind player uses the development build only');
const t0=Date.now(),dir=path.resolve('shots/blind',run),host=dir+'/host.json',lease=dir+'/lease.json',free=dir+'/released.json',sleep=ms=>new Promise(r=>setTimeout(r,ms));
const read=f=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch{return null}};
fs.mkdirSync(dir,{recursive:true});fs.rmSync(free,{force:true});
const ask=o=>{fs.writeFileSync(lease+'.tmp',JSON.stringify({id:t0,started:t0,queue:process.ppid,...o}));fs.renameSync(lease+'.tmp',lease)};
// The heartbeat the game watches, and an end of this process when the queue place it belongs to is gone
const beat=()=>fs.writeFileSync(dir+'/lease-beat',''),owner=process.ppid;beat();setInterval(()=>{try{process.kill(owner,0)}catch(e){if(e.code==='ESRCH')process.exit(130)}beat()},1000);
const parked=read(host),done=()=>{const o=read(free);return o?.id===t0?o:null};let child=null,woken=false;
if(parked?.parked&&parked.token){ask({token:parked.token});for(const end=Date.now()+10e3;Date.now()<end&&!woken;await sleep(100))woken=read(host)?.lease===t0}
if(!woken){fs.rmSync(host,{force:true});ask({token:null});const out=fs.openSync(dir+'/host.log','a');child=spawn(process.execPath,['--no-warnings','tools/blind-session.mjs'],{detached:true,stdio:['ignore',out,out],windowsHide:true,env:process.env});child.unref()}
console.log(new Date().toISOString(),child?'new game':'parked game woken');
let how=null;while(!how&&Date.now()-t0<LEASE-3000){how=done();if(!how&&child&&(child.exitCode!==null||child.signalCode))how={how:'the game ended without a word',code:1};if(!how&&woken&&!fresh(dir+'/host-beat',12e3))how={how:'the woken game is gone',code:1};if(!how)await sleep(150)}
if(how?.code)process.exitCode=how.code;
if(!how){process.exitCode=1;console.log('TIMEOUT',child?'closing the game started here':'a woken game did not answer; nothing was closed by number');
 if(child&&child.exitCode===null&&!child.signalCode)try{execFileSync('taskkill',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'})}catch{/* gone */}}
console.log(new Date().toISOString(),'card given back after',Math.round((Date.now()-t0)/1000)+' s,',how?.how||'timeout');
process.exit(process.exitCode||0);
