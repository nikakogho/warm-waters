// The shared journal lives outside both working trees. A single rename publishes each record.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const cwd=fileURLToPath(new URL('../',import.meta.url));
const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
const common=git('rev-parse','--path-format=absolute','--git-common-dir');
const root=path.join(common,'ww-hq');
fs.mkdirSync(root,{recursive:true});
const branch=git('branch','--show-current'),me=branch.startsWith('claude/')?'claude':'codex';
const [cmd='status',id,...args]=process.argv.slice(2);
const events=fs.readdirSync(root).filter(f=>f.endsWith('.json')).sort().map(f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8')));
const tasks=JSON.parse(fs.readFileSync(path.join(path.dirname(common),'docs/hq/backlog.json'),'utf8'));
function print(e){console.log(e.at,e.by,e.cmd,e.id,e.commit||'',e.message)}
if(cmd==='status'){
 console.log('Local HQ • '+branch+' • '+me+' • times UTC');
 for(const [k,t] of Object.entries(tasks))console.log(k,t.owner,events.findLast(e=>e.id===k&&e.cmd!=='note')?.cmd||'available',t.title);
 for(const who of ['claude','codex']){
  const e=events.findLast(x=>x.by===who);
  if(e)print(e);else console.log(who,'has not reported');
 }
 for(const rec of git('worktree','list','--porcelain').split(/\r?\n\r?\n/)){
  const dir=rec.split(/\r?\n/)[0].slice(9);
  if(!/branch refs\/heads\/(main|claude\/vehicles)\s*$/.test(rec))continue;
  console.log(dir,git('-C',dir,'log','-1','--format=%h %ci %s'));
  const pending=git('-C',dir,'status','--short');if(pending)console.log(pending)
 }
}else if(cmd==='inbox'||cmd==='history'){
 for(const e of events.filter(e=>(cmd==='history'||e.by!==me)&&(!id||e.id===id)).slice(-30))print(e)
}else{
 const t=Object.hasOwn(tasks,id)&&tasks[id];
 if(!t||!['claim','update','block','submit','review','accept','note'].includes(cmd))throw Error('See docs/hq/README.md for usage');
 const review=['accept','review'].includes(cmd);
 if(cmd!=='note'&&(review?me!=='codex':me!==t.owner))throw Error('Wrong checkout for this action');
 const phase=events.findLast(e=>e.id===id&&e.cmd!=='note')?.cmd;
 if(cmd==='claim'&&phase||review&&phase!=='submit'||['update','block','submit'].includes(cmd)&&!['claim','block','review','update'].includes(phase))throw Error('Invalid transition from '+phase);
 if(cmd==='submit'&&git('status','--porcelain','--untracked-files=no'))throw Error('Commit tracked changes first');
 const message=args.join(' ').trim();if(!message||message.length>1500)throw Error('Include a short status, evidence or question');
 const at=new Date().toISOString(),commit=git('rev-parse','HEAD');
 const file=path.join(root,at.replace(/[^0-9]/g,'')+'-'+randomUUID()+'.json');
 const e={at,by:me,cmd,id,commit,message};
 fs.writeFileSync(file+'.tmp',JSON.stringify(e),{flag:'wx'});fs.renameSync(file+'.tmp',file);print(e)
}
