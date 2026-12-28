import fs from 'node:fs';
import path from 'node:path';
import {request,root} from './ww-pipe.mjs';
import {inGame} from './ww-game.mjs';
const [cmd='help',...args]=process.argv.slice(2),[arg]=args;
const page=id=>'?mission='+encodeURIComponent(id||'baths');
const info=()=>console.log('ww start [mission] | load mission | stop | fresh [difficulty] | inspect [markers/enemies/player/log/id] | explain [enemy] | goto marker [face] | face marker | step seconds [forward,sprint] | shot path | set path number | reload css/types/difficulty | test suite | context keyword | run js | compare a.jpg b.jpg');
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
 if(cmd==='compare'){
  const images=args.slice(0,2).map(f=>'data:image/'+(f.endsWith('.png')?'png':'jpeg')+';base64,'+fs.readFileSync(f,'base64'));
  if(images.length!==2)throw Error('Two images required');
  q.js='return ('+(async imgs=>{
   const canvas=document.createElement('canvas');canvas.width=320;canvas.height=180;const c=canvas.getContext('2d');
   const [a,b]=await Promise.all(imgs.map(async url=>{const i=new Image;i.src=url;await i.decode();c.drawImage(i,0,0,320,180);return c.getImageData(0,0,320,180).data}));
   const tiles=new Array(16*9).fill(0);
   for(let i=0;i<a.length;i+=4){const k=Math.floor(i/4/320/20)*16+Math.floor((i/4%320)/20);for(let j=0;j<3;j++)tiles[k]+=Math.abs(a[i+j]-b[i+j])/1200}
   return {rgbMAE:tiles.reduce((s,v)=>s+v,0)/144,changed:tiles.map((delta,k)=>({col:k%16,row:Math.floor(k/16),delta})).sort((x,y)=>y.delta-x.delta).slice(0,5)}
  }).toString()+')('+JSON.stringify(images)+')';
 }
 const {out,ms}=await request(q);
 console.log(typeof out==='string'?out:JSON.stringify(out,(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v,1),ms?ms+' ms':'');
 if(out?.failed?.length||out?.errors?.length||out?.unverified)process.exitCode=1;
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
