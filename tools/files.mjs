// Lists every file the page can load, following static imports from src/main.js plus known dynamic ones.
import fs from 'fs';import path from 'path';const root=path.resolve(import.meta.dirname,'..'),seen=new Set(['index.html','src/ui/ui.css','src/world/geo-data.json']);
const res=(s,f)=>s==='three'?'lib/three.module.js':s==='three-mesh-bvh'?'lib/three-mesh-bvh.js':s.startsWith('three/addons/')?'lib/addons/'+s.slice(13):s.startsWith('.')?path.join(path.dirname(f),s):null;
const go=f=>{if(seen.has(f))return;if(!fs.existsSync(path.join(root,f))){console.error('MISSING',f);process.exitCode=1;return}seen.add(f);const t=fs.readFileSync(path.join(root,f),'utf8');for(const m of t.matchAll(/(?:import|export)\s*(?:[\w*{}\s,$]+?\s*from\s*)?['"]([^'"\n]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|new URL\(\s*['"]([^'"]+)['"]/g)){const r=res(m[1]||m[2]||m[3],f);if(r)go(r)}};
go('src/main.js');for(const n of ['audio','ui','story','world','actors','weapons','player','ai','cine']){go(`src/${n}/index.js`);go(`src/stubs/${n}.js`)}
console.log([...seen].sort().join('\n'));
