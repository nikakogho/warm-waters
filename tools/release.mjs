import './lib/manual-only.mjs';
// node tools/release.mjs [--out folder]   builds a separate copy of the game that plays without this folder: "<main folder>/dist/Warm Water/Warm Water.exe".
// It takes the COMMITTED state of this branch plus the assets; work in progress never gets in. Close the game first: a running copy is left alone.
import {propFilter,pilots} from './lib/package-props.mjs';
import {footprint,sizeReport} from './lib/footprint.mjs';
import {packBanks} from './lib/pack-banks.mjs';
import {graphFilter} from './lib/nav-index.mjs';
import {hashParts} from '../src/core/baked.js';
import fs from 'fs';import path from 'path';import {execFileSync} from 'child_process';
const root=path.resolve(import.meta.dirname,'..'),git=(...a)=>execFileSync('git',a,{cwd:root,maxBuffer:1<<28}),A=process.argv.slice(2),at=A.indexOf('--out');
const main=path.dirname(path.resolve(root,git('rev-parse','--git-common-dir').toString().trim())),out=at<0?path.join(main,'dist','Warm Water'):path.resolve(A[at+1]),tmp=out+'.new',old=out+'.old';
for(const d of[tmp,old])fs.rmSync(d,{recursive:true,force:true});
fs.cpSync(fs.realpathSync(path.join(root,'node_modules/electron/dist')),tmp,{recursive:true});fs.renameSync(path.join(tmp,'electron.exe'),path.join(tmp,'Warm Water.exe'));fs.rmSync(path.join(tmp,'resources/default_app.asar'),{force:true});
const app=path.join(tmp,'resources/app');fs.mkdirSync(app,{recursive:true});
const revision=git('rev-parse','HEAD').toString().trim();
// The archived revision's exact offline texture list also drives electron-builder.
// Keep future runtime maps even if they land in the same directory.
const {build}=JSON.parse(git('show',revision+':package.json'));
const offline=build.files.filter(f=>/^!src\/weapons\/tex\/[a-z_]+\.(?:jpg|png)$/.test(f))
 .map(f=>':(exclude,literal)'+f.slice(1));
const tar=path.join(tmp,'src.tar');git('archive','--format=tar','-o',tar,revision,'desktop','index.html','src','lib','assets','package.json',...offline);execFileSync(process.platform==='win32'?'C:/Windows/System32/tar.exe':'tar',['-xf',tar,'-C',app]);fs.rmSync(tar);
// scans and models are not in git; sources the game never loads stay out
const {includeMaterialPath}=await import('data:text/javascript;base64,'+fs.readFileSync(path.join(app,'src/core/runtime-materials.js')).toString('base64'));
const tileKey='tiles-'+await hashParts(...['textures','foliage-tex','bunker-tex','geo'].map(n=>fs.readFileSync(path.join(app,'src/world',n+'.js'),'utf8').replaceAll('\r\n','\n')))+'.bin';
const as=fs.realpathSync(path.join(root,'assets')),baked=path.join(as,'baked');
const keepBake=graphFilter(baked),keepProp=propFilter(path.join(app,'src'));
for(const rel of pilots)if(!keepProp(rel))fs.rmSync(path.join(app,'assets',rel),{force:true});
fs.cpSync(as,path.join(app,'assets'),{recursive:true,dereference:true,filter:f=>{
 const rel=path.relative(as,f),name=path.basename(f);
 if(path.dirname(f)===baked&&!keepBake(name))return false;
 return keepProp(rel)&&includeMaterialPath(rel)&&(!name.startsWith('tiles-')||name===tileKey)&&!/^(models|rocketbox)([\\/]|$)/.test(rel)
}});
// Only release a packed cache to a revision with its decoder.
if(!A.includes('--raw-banks')&&fs.readFileSync(path.join(app,'src/core/baked.js'),'utf8').includes('function unpackBake('))
 console.log('Saved', (packBanks(path.join(app,'assets/baked'))/1048576).toFixed(1),'MiB of baked maps and textures');
const id=git('log','-1','--format=%h %cs',revision).toString().trim();fs.writeFileSync(path.join(tmp,'version.txt'),id+'\n');
// Measure before publication so concurrent saves or a running game never
// affect the new package. A locked previous file should not block a build.
let previous;
if(fs.existsSync(out))try{previous=footprint(out)}catch{console.warn('Previous package size unavailable')}
console.log(sizeReport(footprint(tmp),previous));
try{if(fs.existsSync(out))fs.renameSync(out,old)}catch{console.log('The game is running from',out,'- close it and run this again.');fs.rmSync(tmp,{recursive:true,force:true});process.exit(1)}
fs.renameSync(tmp,out);fs.rmSync(old,{recursive:true,force:true});console.log(id,'->',path.join(out,'Warm Water.exe'));
