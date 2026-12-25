#!/bin/bash
# Batch of free-camera screenshots in one page load: shots.sh "name x y z tx ty tz" "name2 ..."
cd "$(dirname "$0")/../.."
P=$(printf '%s;' "$@")
cat > /tmp/world-shots.mjs <<EOF
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';const {chromium}=createRequire('$PWD/tools/shot.mjs')('playwright');
const root='$PWD',T={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json'};const s=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/\$/,'/index.html'));if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0);await new Promise(r=>s.on('listening',r));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});try{const p=await b.newPage({viewport:{width:1000,height:562}});p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))});p.on('pageerror',e=>console.log(e.stack));
await p.goto('http://localhost:'+s.address().port+'/index.html?hold=1&auto=1&real=${REAL:-world,cine}');await p.waitForFunction(()=>window.__game?.ready||window.__game?.errors.length>8,null,{timeout:150000});await p.evaluate(()=>{__game.step(.1)});
for(const d of \`$P\`.split(';').filter(q=>q.trim())){const a=d.trim().split(/\s+/),n=a.shift();const r=await p.evaluate(v=>{const g=__game,c=g.camera,Y=(q,x,z)=>q[0]==='g'?g.world.groundAt(+x,+z)+ +q.slice(1):+q;c.position.set(+v[0],Y(v[1],v[0],v[2]),+v[2]);c.rotation.set(0,0,0);c.lookAt(+v[3],Y(v[4],v[3],v[5]),+v[5]);c.updateMatrixWorld();const R=g.renderer,o=R.render;let k=0,t=0;R.info.autoReset=false;R.info.reset();g.render(0);k=R.info.render.calls;t=R.info.render.triangles;R.info.autoReset=true;return[k,t]},a);await p.screenshot({path:'shots/WORLD-'+n+'.png',timeout:90000});console.log(n,'calls',r[0],'tris',r[1])}console.log('errors',await p.evaluate(()=>__game.errors))}catch(e){console.log('FAIL',e.message)}await b.close();s.close()
EOF
node /tmp/world-shots.mjs
