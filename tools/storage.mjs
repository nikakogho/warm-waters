// Read only. Run from anywhere with node tools/storage.mjs [--audit] [--json].
// Count logical bytes per (device, file ID), including ignored files, across
// registered Git checkouts. Windows junctions and symlinks are never followed.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const root=path.resolve(import.meta.dirname,'..');
const audit=process.argv.includes('--audit');
const git=(cwd,...args)=>execFileSync('git',['--no-optional-locks',...args],{cwd,encoding:'utf8',maxBuffer:64*1024*1024});
const absolute=p=>path.resolve(p);
const key=p=>process.platform==='win32'?absolute(p).toLowerCase():absolute(p);
const norm=p=>p.split(path.sep).join('/');
const records=git(root,'worktree','list','--porcelain','-z').trim().split('\0\0').filter(Boolean).map(record=>{
 const fields=record.split('\0');
 const field=name=>fields.find(s=>s.startsWith(name+' '))?.slice(name.length+1);
 return {dir:absolute(field('worktree')),head:field('HEAD'),branch:field('branch')?.replace(/^refs\/heads\//,'')||null,
         locked:fields.some(f=>/^locked( |$)/.test(f)),prunable:fields.some(f=>/^prunable( |$)/.test(f))};
});
const main=records[0];
const base=git(main.dir,'rev-parse','main').trim();
const roots=new Set(records.map(w=>key(w.dir)));
const seen=new Set(),packed=new Set(),snapshot=new Map(),warnings=[];
const sum=(obj,k,n)=>obj[k]=(obj[k]||0)+n;
const digest=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const same=(f,rel,size)=>{
 const source=snapshot.get(rel);
 if(!source||source.size!==size)return false;
 source.hash??=digest(source.file);
 return digest(f)===source.hash;
};
const mib=n=>+(n/1048576).toFixed(2);
function measure(w){
 const primary=w===main;
 const groups=Object.create(null),buildParts=Object.create(null),details=Object.create(null),links=[],unknown=[],errors=[];
 let files=0,bytes=0,aliases=0;
 const result={...w,groups,buildParts,details,links,errors};
 function scan(file,rel=''){
  const s=fs.lstatSync(file,{bigint:true});
  if(s.isSymbolicLink()){
   links.push({path:rel,target:fs.readlinkSync(file)});
   return
  }
  if(s.isDirectory()){
   for(const name of fs.readdirSync(file)){
    const child=path.join(file,name);
    if(roots.has(key(child)))continue;
    try{scan(child,rel?rel+'/'+name:name)}catch(e){errors.push({file:norm(path.relative(w.dir,child)),error:e.code||e.message})}
   }
   return
  }
  if(!s.isFile())return;
  const id=s.dev+':'+s.ino;
  const n=Number(s.size);
  // Keep standalone payload size independent of hard links to development files.
  const pkg='dist/Warm Water/resources/app/';
  if(primary&&rel.startsWith('dist/Warm Water/')&&(!s.ino||!packed.has(id))){
   if(s.ino)packed.add(id);
   const inner=rel.slice(pkg.length).split('/');
   const part=!rel.startsWith(pkg)?'Electron':inner[0]==='assets'?inner.slice(0,2).join('/'):inner[0];
   sum(buildParts,part,n)
  }
  if(s.ino&&seen.has(id)){aliases++;if(audit&&!primary)unknown.push(rel);return}
  if(s.ino)seen.add(id);
  files++;bytes+=n;
  if(primary)snapshot.set(rel,{size:n,file});
  const [a,b]=rel.split('/'),bucket=['dist','assets','shots'].includes(a)&&b?a+'/'+b:a;
  sum(groups,bucket,n);
  if(primary&&rel.startsWith('assets/baked/'))sum(details,rel.split('/')[2].split('-')[0],n);
  if(!primary&&audit&&w.branch&&/^ww-/.test(path.basename(w.dir))){
   if(rel.includes('/__pycache__/')&&!rel.endsWith('.pyc'))unknown.push(rel);
   if(/^assets\/(?:baked|materials|hdri|models|props|rocketbox)\//.test(rel)){
    if(!same(file,rel,n))unknown.push(rel)
   }else if(rel.startsWith('shots/')&&!same(file,rel,n))unknown.push(rel);
  }
 }
 try{scan(w.dir)}catch(e){errors.push({file:w.dir,error:e.code||e.message})}
 Object.assign(result,{bytes,files,aliases});
 if(audit&&!primary&&w.branch&&!w.prunable&&!errors.length&&!links.some(l=>!l.path)){
  const state=git(w.dir,'status','--porcelain=v1','-z','--ignored','--untracked-files=normal').split('\0').filter(Boolean);
  const ignored=state.filter(s=>s.startsWith('!! ')).map(s=>s.slice(3));
  const dirty=state.filter(s=>!s.startsWith('!! '));
  const unexpected=ignored.filter(p=>!/^assets\/(?:baked|materials|hdri|models|props|rocketbox)\/$/.test(p)&&
   !(p==='node_modules/'&&links.some(l=>l.path==='node_modules'))&&p!=='shots/'&&!p.endsWith('/__pycache__/'));
  const commits=git(main.dir,'cherry',base,w.head).trim().split('\n').filter(Boolean);
  const unmatched=commits.filter(s=>s[0]==='+').map(s=>s.slice(2));
  const merges=git(main.dir,'rev-list','--merges',base+'..'+w.head).trim().split('\n').filter(Boolean);
  const otherLinks=links.filter(l=>!(/^(node_modules|assets\/(baked|materials|models|props|hdri|rocketbox))$/.test(l.path))||key(path.resolve(w.dir,l.target))!==key(path.join(main.dir,l.path)));
  const candidate=!w.locked&&key(path.dirname(w.dir))===key(path.dirname(main.dir))&&/^ww-/.test(path.basename(w.dir))&&
   ![dirty,unexpected,unknown,unmatched,merges,otherLinks].some(xs=>xs.length);
  result.audit={candidate,dirty,ignored,unexpected,unknown,otherLinks,unmatched,merges,equivalent:commits.length-unmatched.length};
 }
 if(errors.length)warnings.push(w.dir);
 return result
}
const trees=records.map(measure),sumBy=items=>items.reduce((n,w)=>n+w.bytes,0);
const total=sumBy(trees),playable=Object.values(trees[0].buildParts).reduce((a,b)=>a+b,0);
const baselines=Object.entries(trees[0].groups).reduce((n,[k,v])=>n+(k.startsWith('dist/Baseline-')?v:0),0);
const report={base,total,playable,development:total-playable,baselines,linked:sumBy(trees.slice(1)),
 candidates:sumBy(trees.filter(w=>w.audit?.candidate)),trees,warnings};
if(process.argv.includes('--json'))console.log(JSON.stringify(report,null,2));
else{
 console.log('Unique logical MiB at',base.slice(0,9));
 for(const k of ['total','playable','development','baselines','linked',...(audit?['candidates']:[])])console.log(k,mib(report[k]));
 for(const [label,parts] of [['Main checkout',trees[0].groups],['Playable',trees[0].buildParts],['Bake files',trees[0].details]]){
  console.log(label);
  for(const [part,n] of Object.entries(parts).sort((a,b)=>b[1]-a[1]))if(n>=1048576)console.log(' ',part,mib(n))
 }
 for(const w of trees.slice(1)){
  const a=w.audit;
  console.log(path.basename(w.dir),mib(w.bytes),w.head?.slice(0,8),w.links.length+' links',!a?'':a.candidate?'review for retirement':'keep '+JSON.stringify({dirty:a.dirty,unexpected:a.unexpected,unique:a.unknown.slice(0,5),unmatched:a.unmatched,merges:a.merges}));
 }
 if(warnings.length)console.error('Incomplete scan. Inspect --json output for',warnings);
}
if(warnings.length)process.exitCode=1;
