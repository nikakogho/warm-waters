// node tools/quiet-matrix.mjs                           list latest and prior successes
// node tools/gpu.mjs tools/quiet-matrix.mjs base-vera  one isolated game per FIFO slot
import {cases,proof} from './lib/quiet-proof.mjs';
import {packageDir} from './lib/package-location.mjs';
import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {execFileSync,spawn} from 'node:child_process';
const root='shots/quiet-matrix',name=process.argv[2];
mkdirSync(root,{recursive:true});
if(!name){
 const rows=readdirSync(root).sort().reverse().flatMap(dir=>{
  try{return [JSON.parse(readFileSync(root+'/'+dir+'/result.json','utf8'))]}catch{return []}
 });
 for(const key of cases){
  const matches=rows.filter(r=>r.name===key),last=matches[0],won=matches.find(r=>r.ok);
  console.log(key,last?(last.ok?'pass '+last.t+'s, '+last.kills+' deaths':last.reason)+' @'+last.revision+' '+last.mode:'untried',won&&won!==last?'prior pass @'+won.revision:'')
 }
}else{
 if(!cases.includes(name)||process.argv.length!==3)throw Error('Choose one of '+cases.join(', '));
 const [kind,id]=name.split('-'),mode=process.env.WW_PACKAGED==='1'?'packaged':'dev';
 const revision=()=>mode==='packaged'?readFileSync(packageDir+'/version.txt','utf8').trim().split(/\s/)[0]:
  execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8',windowsHide:true}).trim();
 const start=revision(),dir=root+'/'+Date.now()+'-'+name;
 mkdirSync(dir);
 const args=['tools/test-'+kind+'s.mjs','--site='+id];
 if(kind==='prison')args.push('--street',...(id==='stairs'?['--single']:[]));
 const child=spawn(process.execPath,args,{env:{...process.env,WW_PROOF_DIR:dir},windowsHide:true});
 let stdout='',stderr='';
 child.stdout.setEncoding('utf8').on('data',s=>stdout+=s);
 child.stderr.setEncoding('utf8').on('data',s=>stderr+=s);
 const status=await new Promise((ok,no)=>{child.once('error',no);child.once('close',ok)});
 writeFileSync(dir+'/run.log',stdout+stderr);
 const lines=stdout.split(/\r?\n/);
 function parse(prefix){const line=lines.find(l=>l.startsWith(prefix+'{"'));return line&&JSON.parse(line.slice(prefix.length))}
 const result={...proof(name,parse(''),parse('Reload '),status),mode,revision:start,end:revision(),dir};
 writeFileSync(dir+'/result.json',JSON.stringify(result,null,2));
 console.log(result);
 if(!result.ok)process.exitCode=1
}
