// Rules for a blind game that waits, frozen, between two turns at the graphics card. Pure where possible: tools/blind-park-test.mjs.
import {execFileSync} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
export const LEASE=180e3,WRAP=156e3,HARD=174e3,LEASES=2,WAIT=3*60e3,BEAT=5e3,NEED=3072,KEEP=2048,ONCARD=1000,RAMNEED=6144,RAMKEEP=4096,INTEL=9216; // ms; free graphics memory in MiB to park, and to stay parked; the same for ordinary memory.
// ONCARD: less than this in use on the NVIDIA card means the game runs on the Intel one, where nvidia-smi says nothing about it: then only ordinary memory counts, which that chip uses, and more of it must be free (INTEL)
// Only a fight that the game will not save, only once, only with memory to spare and nobody else in the queue: a waiting game must never stand beside somebody's test.
export function parks({alert,saves,lease,free,used,ram,others}){return alert==='combat'&&!saves&&lease<LEASES&&others===0&&(used>=ONCARD?free>=NEED&&ram>=RAMNEED:used>=0&&ram>=INTEL)}
// Why a parked game must close now, or null
export function closes({now,since,free,ram,others,card=true}){return others!==0?'somebody else needs the card':now-since>=WAIT?'abandoned':!(ram>=RAMKEEP)?'memory needed':!Number.isFinite(free)?'graphics memory unknown':card&&free<KEEP?'graphics memory needed':null}
export function memory(run=execFileSync){const ram=Math.round(os.freemem()/2**20);try{const [free,used]=run('nvidia-smi',['--query-gpu=memory.free,memory.used','--format=csv,noheader,nounits'],{windowsHide:true,encoding:'utf8',timeout:1500,stdio:['ignore','pipe','ignore']}).split('\n')[0].split(',').map(Number);return {free,used,ram}}catch{return {free:NaN,used:NaN,ram}}}
// Who else wants the card? Exempt are only the queue places in own (this game's own turn and the next turn of the same run), by the number of their tools/gpu.mjs.
// Older probes take the lock directory without a place in the queue: seen as 'lock', which counts once it lasts (foreign()).
export function waiting(own=[],{dir=path.join(os.tmpdir(),'ww-gpu-queue'),lock=path.join(os.tmpdir(),'ww-gpu-lock'),alive=pid=>{try{process.kill(pid,0);return true}catch(e){return e.code==='EPERM'}}}={}){
 let others=0,mine=0,running=false;
 try{for(const f of fs.readdirSync(dir).filter(f=>/^\d+-\d+\.json$/.test(f))){let q;try{q=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))}catch(e){if(e.code!=='ENOENT')others++;continue}
  if(!alive(q.pid))continue;if(own.includes(q.pid)){mine++;running||=!!q.started}else others++}}catch{others++}
 return {others,lock:fs.existsSync(lock)&&!running,mine}
}
// The lock without a running place: normal for a moment while one of our own turns ends or begins, somebody else's if it lasts.
export function foreign(){let since=0;return ({others,lock,mine},now=Date.now())=>{if(!lock)since=0;else since||=now;return others+(lock&&now-since>(mine?5000:1500)?1:0)}}
// An answer in time or an error: a frozen page may never answer
export const bounded=(promise,ms,what)=>{let t;return Promise.race([promise,new Promise((_,no)=>{t=setTimeout(()=>no(Error(what+': no answer in '+ms/1000+' s')),ms)})]).finally(()=>clearTimeout(t))};
export const fresh=(file,ms=BEAT,now=Date.now())=>{try{return now-fs.statSync(file).mtimeMs<ms}catch{return false}};
