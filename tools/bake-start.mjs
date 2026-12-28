// node tools/bake-start.mjs baths stairs winter cups vera rustaveli mast city [--verify]
// --verify re-opens the page for an exact comparison of nav heights, node ids and adjacency.
// --nav-only preserves existing materials. Use it when the level geometry changed.
// --index scans all nine layouts without baking and refreshes the local packaging index.
// --check loads existing bakes without changing anything. Works in a temporary game profile.
import {layouts,storeIndex} from './lib/nav-index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {open,root} from './lib/open.mjs';
const dst=path.join(root,'assets','baked');
const args=process.argv.slice(2),maps=args.filter(s=>!s.startsWith('--'));
const index=args.includes('--index'),verify=args.includes('--verify'),check=args.includes('--check')||index;
if(index){
 if(maps.length||verify||process.env.WW_PACKAGED==='1')throw Error('--index scans all development layouts. Run without map names, --verify or WW_PACKAGED.');
 maps.push(...layouts)
}
if(!maps.length)maps.push('baths','stairs','winter','cups','vera','rustaveli','mast');
if(!check)fs.mkdirSync(dst,{recursive:true});
const query=(id,what)=>'?hold=1&mission='+(id==='survey'?'baths&city=1&survey=1':id==='city'?'baths&city=1':encodeURIComponent(id))+'&bake='+what;
const visit=async(p,id,what)=>{
 const url='app://game/index.html'+query(id,what);
 if(p.url()!==url)await p.goto(url);
 await p.waitForFunction(()=>window.__game?.ready,null,{polling:150,timeout:200000});
 const ms=Math.round(await p.evaluate(()=>performance.now()));
 const info=await p.evaluate(async()=>{
  const g=window.__game,{timings,output,hashParts}=await import('/src/core/baked.js');
  const {packNav}=await import('/src/core/nav-bake.js');
  const navHash=await hashParts(packNav(g.nav),g.nav.nodes.filter(n=>n.link).map(n=>[n.x,n.z]));
  return {id:g.world.uptown?.survey?"survey":g.world.MAP?.city?"city":g.mission.id,errors:g.errors,nodes:g.nav.nodes.length,navHash,timings,keys:Object.keys(output)};
 });
 if(info.errors.length||info.id!==id||!info.nodes)throw Error(JSON.stringify(info));
 const {timings:{nav,tiles,sfx}}=info;
 console.log(id,ms+'ms ready',info.nodes,'nodes',...Object.entries({tiles,nav,sfx}).map(([k,v])=>k+' '+(v?.hit?'cached':'built')+' '+v?.ms+'ms'));
 for(const key of info.keys){
  if(!/^(tiles|nav)-[a-f0-9]{64}$/.test(key))throw Error('bad cache key');
  const f=path.join(dst,key+'.bin'),tmp=f+'.tmp-'+process.pid;
  const fd=fs.openSync(tmp,'wx'),hash=createHash('sha256');
  try{
   fs.writeSync(fd,Buffer.alloc(32));
   const lengths=await p.evaluate(async k=>{
    const data=(await import('/src/core/baked.js')).output[k];
    window.__bakeSlices=Array.isArray(data)?data:[data];
    return window.__bakeSlices.map(a=>a.length);
   },key);
   for(const [i,len] of lengths.entries())for(let j=0;j<len;j+=2097152){
    const base64=await p.evaluate(([i,j])=>window.__bakeSlices[i].subarray(j,j+2097152).toBase64(),[i,j]);
    const chunk=Buffer.from(base64,'base64');hash.update(chunk);fs.writeSync(fd,chunk);
   }
   fs.writeSync(fd,hash.digest(),0,32,0);
  }finally{fs.closeSync(fd)}
  fs.renameSync(tmp,f);
 }
 return info;
};
let tilesDone=args.includes('--nav-only');
const mode=id=>check?'':(id==='winter'||tilesDone?'nav':'navtiles');
const {app,p,close}=await open({page:query(maps[0],mode(maps[0])),tag:'bake',args:['--mute-audio','--ww-hidden']});
try{
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].hide());
 p.on('console',m=>{if(m.type()==='error'||/cache ignored/.test(m.text()))console.log(m.text().slice(0,260))});
 const keys={};
 for(const id of maps){
  const source=await visit(p,id,mode(id));
  const nav=source.timings.nav;
  if(index||!check){
   console.log(id,nav?.key);
   keys[id]=index&&!nav?.hit?null:nav?.key;
  }
  if(id!=='winter')tilesDone=true;
  if(!check&&!source.keys.length)throw Error('no output for '+id);
  if(verify&&!check){
   const loaded=await visit(p,id,'');
   if(source.navHash!==loaded.navHash||!loaded.timings.nav.hit||(source.timings.tiles?.key&&!loaded.timings.tiles?.hit))throw Error('verification failed '+id);
   console.log('verified nav',loaded.navHash);
  }
 }
 if(index||!check)storeIndex(dst,keys);
 if(index){
  const misses=layouts.filter(id=>!keys[id]);
  if(misses.length)throw Error('Missing current graphs. Run tools/bake-start.mjs --nav-only --verify '+misses.join(' '));
  console.log('Indexed',layouts.length,'verified navigation caches')
 }
}finally{await close()}
