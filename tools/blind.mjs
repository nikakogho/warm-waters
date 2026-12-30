// The blind player's only tool. It prints the path of a picture and the seconds left, nothing about the game's inside.
//   node tools/blind.mjs slot                       start a slot (waits its turn for the graphics card) and show the first picture
//   node tools/blind.mjs end                        pause, save if the game lets you, and give the graphics card back early
//   node tools/blind.mjs "hold W,Shift 2; look 300 0"  do that, then show what the screen looks like
// --why "what I see, what I expect" is written down with the time before the action happens (player-notes.jsonl)
// Actions, joined with ;   hold KEYS SECONDS [dx dy]   tap KEYS   look dx dy   wait SECONDS   wheel NOTCHES (up is positive)   click x y (on the 1280x720 picture)
// KEYS is a list with commas and may contain LMB and RMB, the mouse buttons
// Design, limits and how to read a run: docs/changes/blind-player.md
import './lib/manual-only.mjs';import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';
const run=process.env.WW_BLIND_RUN||'run1',dir=path.resolve('shots/blind',run),box=dir+'/box',argv=process.argv.slice(2),cut=argv.indexOf('--why'),why=cut<0?'':argv.slice(cut+1).join(' '),text=(cut<0?argv:argv.slice(0,cut)).join(' ').trim(),sleep=ms=>new Promise(r=>setTimeout(r,ms));
if(!/^[a-zA-Z0-9_-]+$/.test(run))throw Error('Choose a simple local blind run name');
const read=f=>{try{return JSON.parse(fs.readFileSync(box+'/'+f,'utf8'))}catch{return null}},say=o=>console.log(JSON.stringify(o,null,1));
fs.mkdirSync(box,{recursive:true});const pidFile=dir+'/slot.pid',alive=()=>{try{process.kill(Number(fs.readFileSync(pidFile,'utf8')),0);return true}catch{return false}};
if(why)fs.appendFileSync(dir+'/player-notes.jsonl',JSON.stringify({wall:new Date().toISOString(),actions:text,why})+'\n');
if(!text)console.log('slot, or actions in quotes');
else if(text==='slot'){
 // the slot before may still be saving and closing: its first picture must not be handed out again as a new one
 const shown=box+'/shown';for(let k=0;alive()&&fs.existsSync(shown);k++){if(k===60&&!read('over.json')){say({note:'a slot is still running, send actions'});process.exit(0)}await sleep(200)}
 if(!alive()){for(const f of fs.readdirSync(box))if(/^(?:shown|(?:ready|over|out-\d+)\.json(?:\.tmp)?|in-\d+\.(?:txt|tmp))$/.test(f))fs.rmSync(box+'/'+f,{force:true});const out=fs.openSync(dir+'/slot.log','a');
  const c=spawn(process.execPath,['--no-warnings','tools/gpu.mjs','tools/blind-session.mjs'],{detached:true,stdio:['ignore',out,out],windowsHide:true,env:{...process.env,WW_BLIND_RUN:run}});fs.writeFileSync(pidFile,String(c.pid));c.unref()}
 const t=Date.now();for(;;){const r=read('over.json')||read('ready.json');if(r){fs.writeFileSync(shown,'');say(r);break}if(!alive()){say({over:true,error:'the slot ended before its first picture'});break}if(Date.now()-t>100e3){say({waiting:'no picture yet, run slot again'});break}await sleep(200)}
}else{
 if(read('over.json')||!read('ready.json')||!alive())say({over:true,note:'no slot is running, start one with: slot'});
 else{let id=1;while(fs.existsSync(box+`/in-${id}.txt`))id++;fs.writeFileSync(box+`/in-${id}.tmp`,text);fs.renameSync(box+`/in-${id}.tmp`,box+`/in-${id}.txt`);
  for(;;){const r=read(`out-${id}.json`)||read('over.json');if(r){say(r);break}if(!alive()){say({over:true});break}await sleep(80)}}
}
