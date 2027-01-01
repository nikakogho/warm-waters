// Fixed camera studio comparison in the native renderer. For live input, use test-city-metro.mjs.
import {open} from './lib/open.mjs';
import {mkdirSync} from 'node:fs';
const dir='shots/benchmark/metro-'+(process.argv.includes('--before')?'before':'after');
mkdirSync(dir,{recursive:true});
const {p,close}=await open({page:'?city=1&mission=baths&auto=1&hold=1',tag:'railway-views',args:['--ww-hidden','--mute-audio']});
try{
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'&&/shader/i.test(m.text()))errors.push(m.text())});
 await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors?.length,null,{timeout:200000});
 const {inspectRailway}=await import('./lib/inspect-railway.mjs');
 await inspectRailway(p,dir,errors)
}finally{await close()}
