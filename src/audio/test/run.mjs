// node src/audio/test/run.mjs [--wav dir] [--only a,b] : renders the real audio system through OfflineAudioContext in Chromium.
import http from 'http';import fs from 'fs';import path from 'path';import {createRequire} from 'module';const {chromium}=createRequire(import.meta.url)('playwright');
const root=path.resolve(import.meta.dirname,'../../..'),A={};process.argv.slice(2).forEach((a,i,v)=>{if(a.startsWith('--'))A[a.slice(2)]=v[i+1]});
const map=JSON.stringify({imports:{three:'./lib/three.module.js'}}),html=`<!DOCTYPE html><script type="importmap">${map}</script><body>`;
const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')return r.writeHead(200,{'content-type':'text/html'}).end(html);const f=path.join(root,u);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.writeHead(404).end();r.writeHead(200,{'content-type':f.endsWith('.json')?'application/json':'text/javascript'});fs.createReadStream(f).pipe(r)}).listen(0);await new Promise(r=>s.on('listening',r));
const b=await chromium.launch(),p=await b.newPage();let bad=0;p.on('pageerror',e=>{bad++;console.log('[pageerror]',e.stack)});p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/404/.test(m.text())){bad++;console.log('['+m.type()+']',m.text())}});
if(A.wav)await p.exposeFunction('saveWav',(n,b64)=>fs.writeFileSync(path.join(A.wav,n+'.wav'),Buffer.from(b64,'base64')));
await p.goto(`http://localhost:${s.address().port}/`);
const names=await p.evaluate(async()=>{window.T=await import('/src/audio/test/scenarios.js');return Object.keys(T.SCENARIOS)});
for(const n of names){if(A.only&&!A.only.split(',').includes(n))continue;const t=Date.now(),r=await p.evaluate(n=>T.run(n),n);bad+=r.fail.length;console.log(`\n== ${n} (${((Date.now()-t)/1000).toFixed(1)} s) ${r.fail.length?'FAIL '+r.fail.join('; '):'ok'}`);console.log(r.lines.join('\n'))}
await b.close();s.close();console.log(bad?`\n${bad} problems`:'\nall good');process.exit(bad?1:0);
