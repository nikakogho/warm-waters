// One native launch per sample. Yield the shared queue between attempts.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {spawnSync,execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {summary,classify} from './lib/rescue-rate.mjs';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const n=Number(process.argv[2]),label=process.argv[3],pkg=process.argv.includes('--packaged')||process.env.WW_PACKAGED==='1';
if(!Number.isSafeInteger(n)||n<1||n>100||!label||!/^[a-z0-9][a-z0-9_-]{0,55}$/i.test(label))
 throw Error('node tools/rescue-rate.mjs <1-100> <new-label> [--packaged] [--wait=4] [--stone]');
const stone=process.argv.includes('--stone');
const delay=Number(process.argv.find(a=>a.startsWith('--wait='))?.slice(7)??0);
if(!Number.isFinite(delay)||delay<0||delay>60)throw Error('Expected --wait=0..60 seconds');
const root='shots/rescue-rate',dir=root+'/'+label;
mkdirSync(root,{recursive:true});mkdirSync(dir);
const version=()=>pkg?readFileSync('dist/Warm Water/version.txt','utf8').trim():
 execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const build=version(),rows=[];
function save(){
 const totals=summary(rows);
 writeFileSync(dir+'/summary.json',JSON.stringify({build,packaged:pkg,requested:n,delay,stone,totals,rows},null,2));
 console.log(build,totals)
}
save();
for(let i=1;i<=n;i++){
 const token=randomUUID(),base=dir+'/'+i;
 try{
  if(version()!==build)throw Error('Revision changed before attempt');
  const r=spawnSync(process.execPath,['tools/gpu.mjs','tools/test-play-session.mjs','--cautious'],{
   encoding:'utf8',windowsHide:true,env:{...process.env,WW_CABLE_STONE:stone?'1':'0',WW_CABLE_WAIT:String(delay),WW_SESSION_TOKEN:token,WW_PACKAGED:pkg?'1':'0',WW_SAMPLE:base}
  });
  if(r.status!==0)throw Error(r.error?.message||('Probe failed '+r.status+' '+(r.stderr||r.stdout||'').slice(-700)));
  const info=JSON.parse(readFileSync(base+'/cautious.json','utf8'));
  if(info.stone!==stone||info.delay!==delay||info.token!==token||version()!==build||pkg&&info.version!==build)throw Error('Build mismatch or stale report');
  const row=classify(info);
  rows.push(row);
  if(row.structural.length)process.exitCode=1;
 }catch(e){rows.push({error:e.message});process.exitCode=1;save();break}
 save()
}
