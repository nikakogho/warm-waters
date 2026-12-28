// FIFO access to one laptop GPU across agents and worktrees. The lock directory
// also interoperates with older probes that only use exclusive mkdir.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
const dir=path.join(os.tmpdir(),'ww-gpu-queue'),lock=path.join(os.tmpdir(),'ww-gpu-lock');
fs.mkdirSync(dir,{recursive:true});
const [task,...args]=process.argv.slice(2);
function list(){
 return fs.readdirSync(dir).filter(f=>/^\d+-\d+\.json$/.test(f)).sort().map(f=>{
  try{return {...JSON.parse(fs.readFileSync(path.join(dir,f))),f}}catch{return null}
 }).filter(Boolean)
}
if(!task||task==='list'){
 console.log('GPU lock:',fs.existsSync(lock)?'held':'free');
 for(const {pid,task,cwd} of list())console.log(pid,task,cwd)
}else{
 if(!task.endsWith('.mjs'))throw Error('Usage: node tools/gpu.mjs tools/check.mjs --only mission');
 if(/(?:test-fleet|geo[\\/](mast|rustaveli)[\\/]check)\.mjs$/.test(task))throw Error('This probe already takes the GPU lock. Run it directly.');
 const name=Date.now()+'-'+process.pid+'.json',file=path.join(dir,name);
 const entry={pid:process.pid,task,cwd:process.cwd()};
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
   child=spawn(process.execPath,[task,...args],{stdio:'inherit',windowsHide:true});
   process.exitCode=await new Promise((ok,no)=>{child.once('error',no);child.once('exit',code=>ok(code??1))});
  }else process.exitCode=130;
 }finally{
  fs.rmSync(file,{force:true});
  if(held)fs.rmdirSync(lock);
 }
}
