// Rules for a blind game that waits, frozen, between two turns at the graphics card. Pure where possible: tools/blind-park-test.mjs.
import {execFileSync} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
export const LEASE=180e3,WRAP=156e3,HARD=174e3,LEASES=2,WAIT=6*60e3,NEED=3072,KEEP=2048,ONCARD=1000,RAMNEED=6144,RAMKEEP=4096,INTEL=9216; // ms; free graphics memory in MiB to park, and to stay parked; the same for ordinary memory.
// ONCARD: less than this in use on the NVIDIA card means the game runs on the Intel one, where nvidia-smi says nothing about it: then only ordinary memory counts, which that chip uses, and more of it must be free (INTEL)
// Only a fight that the game will not save, only once, only with memory to spare and nobody else in the queue: a waiting game must never stand beside somebody's test.
export function parks({alert,saves,lease,free,used,ram,others}){return alert==='combat'&&!saves&&lease<LEASES&&others===0&&(used>=ONCARD?free>=NEED&&ram>=RAMNEED:used>=0&&ram>=INTEL)}
// Why a parked game must close now, or null
export function closes({now,since,free,ram,others,card=true}){return others!==0?'somebody else needs the card':now-since>=WAIT?'abandoned':!(ram>=RAMKEEP)?'memory needed':!Number.isFinite(free)?'graphics memory unknown':card&&free<KEEP?'graphics memory needed':null}
export function memory(run=execFileSync){const ram=Math.round(os.freemem()/2**20);try{const [free,used]=run('nvidia-smi',['--query-gpu=memory.free,memory.used','--format=csv,noheader,nounits'],{windowsHide:true,encoding:'utf8',timeout:4000,stdio:['ignore','pipe','ignore']}).split('\n')[0].split(',').map(Number);return {free,used,ram}}catch{return {free:NaN,used:NaN,ram}}}
// Everybody in the queue of tools/gpu.mjs except this run's own turns. Unreadable counts as somebody.
export function waiting(own=process.cwd(),dir=path.join(os.tmpdir(),'ww-gpu-queue'),alive=pid=>{try{process.kill(pid,0);return true}catch(e){return e.code==='EPERM'}}){
 try{return fs.readdirSync(dir).filter(f=>/^\d+-\d+\.json$/.test(f)).filter(f=>{let q;try{q=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'))}catch(e){return e.code!=='ENOENT'}
  return alive(q.pid)&&!(q.cwd===own&&/blind-lease\.mjs$/.test(q.task))}).length}catch{return 1}
}
