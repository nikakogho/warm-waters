import {packageDir} from './lib/package-location.mjs';
// FIFO access to one laptop GPU across agents and worktrees. The lock directory
// also interoperates with older probes that only use exclusive mkdir.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
const dir=path.join(os.tmpdir(),'ww-gpu-queue'),lock=path.join(os.tmpdir(),'ww-gpu-lock');
fs.mkdirSync(dir,{recursive:true});
const [task,...args]=process.argv.slice(2);
function list(){
 return fs.readdirSync(dir).filter(f=>/^\d+-\d+\.json$/.test(f)).sort().map(f=>{
  try{return {...JSON.parse(fs.readFileSync(path.join(dir,f))),f}}catch{return null}
 }).filter(Boolean)
}
// Record only probe basenames, wait and run times, and outcome. The lock
// serializes history writes. Older worktrees can still use this queue.
const recent=path.join(dir,'recent.json');
const secs=ms=>Math.round(ms/1000)+'s';
// Long queues can span several deliveries. Never label a probe with the
// revision seen when enqueued. This is a reference, not a clean-tree check.
function revision(packaged){
 try{
  const value=packaged?fs.readFileSync(packageDir+'/version.txt','utf8').trim().split(/\s/)[0]:
   execFileSync('git',['rev-parse','--short','HEAD'],{windowsHide:true,encoding:'utf8',stdio:['ignore','pipe','ignore'],timeout:3000}).trim();
  if(/^[a-f0-9]{7,40}$/i.test(value))return value
 }catch{}
}
const label=r=>r.revision?'@'+r.revision+(r.end&&r.revision!==r.end?' -> '+r.end:''):'';
function history(){
 try{const rows=JSON.parse(fs.readFileSync(recent,'utf8'));return Array.isArray(rows)?rows:[]}catch{return []}
}
if(task==='recent'){
 for(const r of history().slice(-12))console.log(r.task,r.packaged?'packaged':'dev',r.ok?'pass':'failed','wait',secs(r.wait),'run',secs(r.run),label(r))
}else if(!task||task==='list'){
 console.log('GPU lock:',fs.existsSync(lock)?'held':'free');
 for(const {pid,task,cwd,started,f,packaged,revision} of list()){
  const since=started||parseInt(f,10);
  console.log(pid,task,cwd,packaged?'packaged':'',started?'running':'in queue',secs(Date.now()-since),label({revision}))
 }
}else{
 if(!task.endsWith('.mjs'))throw Error('Usage: node tools/gpu.mjs tools/check.mjs --only mission');
 if(/(?:test-fleet|geo[\\/](mast|rustaveli)[\\/]check)\.mjs$/.test(task))throw Error('This probe already takes the GPU lock. Run it directly.');
 const queued=Date.now(),name=queued+'-'+process.pid+'.json',file=path.join(dir,name);
 const entry={pid:process.pid,task,cwd:process.cwd(),packaged:process.env.WW_PACKAGED==='1'};
 fs.writeFileSync(file,JSON.stringify(entry),{flag:'wx'});
 let held=false,child,cancelled=false;
 const stop=()=>{cancelled=true;child?.kill()};
 process.once('SIGINT',stop);process.once('SIGTERM',stop);
 try{
  while(!cancelled){
   const front=list()[0];
   if(front?.f===name){
    try{fs.mkdirSync(lock);held=true;break}catch(e){if(e.code!=='EEXIST')throw e}
   }else if(front){
    try{process.kill(front.pid,0)}catch(e){if(e.code==='ESRCH')fs.rmSync(path.join(dir,front.f),{force:true})}
   }
   await sleep(500);
  }
  if(held&&!cancelled){
   entry.revision=revision(entry.packaged);
   const started=Date.now();
   try{fs.writeFileSync(file,JSON.stringify({...entry,started}))}catch{}
   child=spawn(process.execPath,[task,...args],{stdio:'inherit',windowsHide:true});
   process.exitCode=await new Promise((ok,no)=>{child.once('error',no);child.once('exit',code=>ok(code??1))});
   const row={revision:entry.revision,end:revision(entry.packaged),task:path.basename(task),packaged:entry.packaged,ok:process.exitCode===0,wait:started-queued,run:Date.now()-started};
   try{fs.writeFileSync(recent,JSON.stringify([...history().slice(-31),row]))}catch{}
  }else process.exitCode=130;
 }finally{
  fs.rmSync(file,{force:true});
  if(held)fs.rmdirSync(lock);
 }
}
