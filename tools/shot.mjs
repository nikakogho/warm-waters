// node tools/shot.mjs --q "real=world&auto=1" --out shots/x.png [--js "code run with g=ctx; may await"] [--size 1280x720] [--wait ms]
// Runs with hold=1; use g.step(sec) to advance the sim. Prints JS result and errors. Own server on a random port.
import http from 'http';import fs from 'fs';import path from 'path';import {createRequire} from 'module';const {chromium}=createRequire(import.meta.url)('playwright');
const A={};process.argv.slice(2).forEach((a,i,v)=>{if(a.startsWith('--'))A[a.slice(2)]=v[i+1]});const root=path.resolve(import.meta.dirname,'..'),T={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.hdr':'application/octet-stream'};
const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0);
await new Promise(r=>s.on('listening',r));const[w,h]=(A.size||'960x540').split('x').map(Number);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let code=0;
try{const p=await b.newPage({viewport:{width:w,height:h}});p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|GL Driver/.test(m.text()))console.log('['+m.type()+']',m.text().slice(0,600))});p.on('pageerror',e=>console.log('[pageerror]',e.stack));
 const t=Date.now();await p.goto(`http://localhost:${s.address().port}/index.html?hold=1&${A.q||'auto=1'}`);await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors.length>8,null,{timeout:90000});console.log('loaded in',Date.now()-t,'ms');
 const r=await p.evaluate(`(async()=>{const g=window.__game,THREE=g.THREE;g.step(0.1);${A.js||''}})()`);if(r!==undefined)console.log('result:',JSON.stringify(r,null,1));
 if(A.wait)await p.waitForTimeout(+A.wait);const e=await p.evaluate(()=>window.__game.errors);if(e.length){console.log('ERRORS',e);code=1}
 if(A.out){await p.screenshot({path:A.out,timeout:60000});console.log('saved',A.out)}}catch(e){console.log('FAIL',e.message);code=1}
await b.close();s.close();process.exit(code);
