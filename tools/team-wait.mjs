import './lib/manual-only.mjs';
// Sleeps until the other lane says something new, then prints it and exits, so an
// idle agent is woken by the event instead of polling. Costs nothing while waiting.
// node tools/team-wait.mjs [minutes=120] [since: ISO time, default the last own report]
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim();
const root=path.join(git('rev-parse','--path-format=absolute','--git-common-dir'),'ww-hq'),me=git('branch','--show-current').startsWith('claude/')?'claude':'codex';
const seen=new Map(),read=()=>{for(const f of fs.readdirSync(root))if(f.endsWith('.json')&&!seen.has(f))try{seen.set(f,JSON.parse(fs.readFileSync(path.join(root,f),'utf8')))}catch{}return [...seen.values()].sort((a,b)=>a.at<b.at?-1:1)};
const [minutes='120',since=read().findLast(e=>e.by===me)?.at??'']=process.argv.slice(2),end=Date.now()+minutes*6e4;
for(;;){
 const news=read().filter(e=>e.by!==me&&e.at>since);
 if(news.length){for(const e of news)console.log(e.at,e.by,e.cmd,e.id,e.message);break}
 if(Date.now()>=end){console.log('NO NEWS in',minutes,'minutes');break}
 await new Promise(r=>setTimeout(r,15000))
}
