// Compare the December High baseline on the same machine without a second
// asset tree, another installation or changes to the active checkout.
import './manual-only.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {root,open} from './open.mjs';

export const reference='7a604bd2e47a2f365711496403c63e89dfa7a5a3';
export async function openReference(opts){
 if(process.env.WW_PACKAGED==='1')throw Error('The historical comparison uses the dev runtime. Unset WW_PACKAGED.');
 const git=(...args)=>execFileSync('git',args,{cwd:root});
 git('diff','--quiet',reference,'HEAD','--','assets','lib','package.json','desktop','index.html');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ww-reference-'));
 const links=[];
 function discard(){
  for(const link of links)if(fs.existsSync(link))fs.unlinkSync(link);
  fs.rmSync(dir,{recursive:true,force:true,maxRetries:4})
 }
 try{
  const archive=path.join(dir,'source.tar');
  git('archive','--format=tar','-o',archive,reference,'src','desktop','package.json','index.html');
  execFileSync(process.platform==='win32'?'C:/Windows/System32/tar.exe':'tar',['-xf',archive,'-C',dir]);
  for(const name of ['assets','lib']){
   const link=path.join(dir,name);
   fs.symlinkSync(path.join(root,name),link,process.platform==='win32'?'junction':'dir');
   links.push(link)
  }
  const run=await open({...opts,sourceRoot:dir});
  return {...run,async close(){try{await run.close()}finally{discard()}}}
 }catch(e){discard();throw e}
}
