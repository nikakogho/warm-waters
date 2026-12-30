// node tools/city-check.mjs --since 6a48246 --list
// node tools/city-check.mjs --packaged rescue explore district
import {checks,affected,verifySession,playOutcome} from './lib/city-checks.mjs';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const args=process.argv.slice(2),queue=new Set();
const packaged=args.includes('--packaged')||process.env.WW_PACKAGED==='1';
for(let i=0;i<args.length;i++){
 const arg=args[i];
 if(['--packaged','--list'].includes(arg))continue;
 if(arg==='--since'){
  const base=git('rev-parse','--verify','--end-of-options',(args[++i]||'')+'^{commit}');
  const tree=git('diff','--name-only',base,'--')+'\n'+git('ls-files','--others','--exclude-standard');
  for(const key of affected(tree.split(/\r?\n/)))queue.add(key)
 }else if(arg==='--all')for(const key of Object.keys(checks))queue.add(key);
 else if(Object.hasOwn(checks,arg))queue.add(arg);
 else throw Error('Unknown check '+arg)
}
if(!queue.size&&!args.includes('--since'))throw Error('Choose --since SHA, --all or '+Object.keys(checks).join(', '));
console.log(packaged?'Packaged':'Development',...queue);
if(args.includes('--list')||!queue.size)process.exit(0);
const version=()=>packaged?readFileSync('dist/Warm Water/version.txt','utf8').trim():git('rev-parse','HEAD');
const dir='shots/city-check/'+(packaged?'package':'dev');
mkdirSync(dir,{recursive:true});
const report={version:version(),start:new Date().toISOString(),queue:[...queue],results:[]};
const save=()=>writeFileSync(dir+'/report.json',JSON.stringify(report,null,2));
save();
for(const id of queue){
 const [name,...opts]=checks[id],token=randomUUID(),start=Date.now();
 const run=spawnSync(process.execPath,['tools/gpu.mjs','tools/'+name+'.mjs',...opts],{
  encoding:'utf8',windowsHide:true,env:{...process.env,WW_SESSION_TOKEN:token,WW_PACKAGED:packaged?'1':'0'},maxBuffer:8*1024*1024
 });
 const log=(run.stdout||'')+(run.stderr||'');
 writeFileSync(dir+'/'+id+'.log',log);
 const issues=[];let outcome;
 if(run.status!==0)issues.push(run.error?.message||('Exit '+run.status));
 if(version()!==report.version)issues.push('Build changed during run');
 if(name==='test-play-session')try{
  const data=JSON.parse(readFileSync((id==='tip'||id==='bearing'?'shots/session-'+id+'/':'shots/session/')+opts[0].slice(2)+'.json','utf8'));
  if(data.token!==token||packaged&&data.version!==report.version)issues.push('Stale run or wrong build');
  else {issues.push(...verifySession(id,data));outcome=playOutcome(data)}
 }catch(e){issues.push(e.message)}
 if(issues.length)process.exitCode=1;
 console.log(id,issues.length?issues.join(', '):'PASS',dir+'/'+id+'.log');
 if(outcome)console.log('Finish',outcome);
 report.results.push({id,elapsedMs:Date.now()-start,issues,outcome});save();
 if(version()!==report.version||run.status===130)break
}
