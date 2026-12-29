import './lib/manual-only.mjs';
import {sheet,perf,compare} from './ww-qa.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {request,root} from './ww-pipe.mjs';
import {inGame} from './ww-game.mjs';
const [cmd='help',...args]=process.argv.slice(2),[arg]=args;
const page=id=>['city','city-stairs'].includes(id)?'?city=1&hold=1&mission='+(id==='city'?'baths':'stairs'):'?mission='+encodeURIComponent(id||'baths');
const info=()=>console.log('ww start [mission/city/city-stairs] | load mission | stop | fresh [difficulty] | inspect [markers/enemies/player/log/city/id] | explain [enemy] | goto marker [face] | face marker | step seconds [forward,sprint] | shot path | set path number | reload css/types/difficulty | test suite | context keyword | run js | sheet path | compare a.jpg b.jpg [crops.png] | perf [frames]');
const code=(cmd,params)=>'return ('+inGame.toString()+')(g,'+JSON.stringify(cmd)+','+JSON.stringify(params)+')';
async function main(){
 if(cmd==='help')return info();
 if(cmd==='context'){
  if(!arg)throw Error('Enter a topic');
  const hits=[];
  for(const d of ['src','docs','tools']){
   for(const f of fs.readdirSync(path.join(root,d),{recursive:true})){
    if(!/\.(js|mjs|md|py)$/.test(f))continue;
    const rel=d+'/'+f.replaceAll('\\','/'),lines=fs.readFileSync(path.join(root,rel),'utf8').split('\n');
    const found=lines.flatMap((l,i)=>l.toLowerCase().includes(arg.toLowerCase())?[i]:[]);
    const named=rel.toLowerCase().includes(arg.toLowerCase());
    if(found.length||named)hits.push({rel,score:Math.min(40,found.length)+(named?50:0),line:found[0]??0,txt:lines[found[0]??0]?.trim().slice(0,145)});
   }
  }
  for(const d of ['docs','src','tools'])for(const h of hits.filter(h=>h.rel.startsWith(d)).sort((a,b)=>b.score-a.score).slice(0,d==='src'?10:4))console.log(h.rel+':'+(h.line+1),h.txt);
  return;
 }
 if(cmd==='start'){
  process.argv=[process.argv[0],'live.mjs','start','--page',page(arg),'--hidden','1'];
  return import('./live.mjs');
 }
 let q={cmd:'run',js:code(cmd,args)};
 if(cmd==='load')q={cmd,page:page(arg)};
 if(cmd==='stop')q={cmd};
 if(cmd==='run')q.js=arg;
 if(cmd==='shot')q.out=path.resolve(arg||'shots/view.png');
 if(cmd==='fresh'||cmd==='test')q.fresh=(cmd==='fresh'?arg:args[2])||'rebel';
 if(cmd==='sheet')q.js='return ('+sheet.toString()+')(g)';
 if(cmd==='perf')q.js='return ('+perf.toString()+')(g,'+JSON.stringify(Number(arg??90))+')';
 if(cmd==='compare'){
  if(!args[1])throw Error('Two images required');
  if(args[2]){
   if(args.slice(0,2).some(f=>path.resolve(f)===path.resolve(args[2])))throw Error('Use a distinct output file');
   fs.mkdirSync(path.dirname(args[2]),{recursive:true});
  }
  console.log(JSON.stringify(await compare(...args),(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v,1));
  return;
 }
 const {out,ms}=await request(q);
 if(cmd==='sheet'){
  const file=arg||'shots/sheet.png';
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,Buffer.from(out.png,'base64'));
  delete out.png;out.sheet=file
 }
 console.log(typeof out==='string'?out:JSON.stringify(out,(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v,1),ms?ms+' ms':'');
 if(out?.failed?.length||out?.errors?.length||out?.unverified)process.exitCode=1;
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
