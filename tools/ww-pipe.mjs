// One local session per user, worktree and optional WW_SESSION. No network listener.
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
export const root=path.resolve(import.meta.dirname,'..');
const tag=createHash('sha256').update(JSON.stringify([os.homedir(),root,process.env.WW_SESSION||''])).digest('hex').slice(0,20);
export const pipe=process.platform==='win32'?'\\\\.\\pipe\\warm-water-'+tag:path.join(os.tmpdir(),'warm-water-'+tag+'.sock');
export function request(q){
 return new Promise((resolve,reject)=>{
  let b='';
  const c=net.connect(pipe,()=>c.write(JSON.stringify(q)+'\n'));
  c.setEncoding('utf8');
  c.on('error',e=>reject(Error(e.code==='ENOENT'||e.code==='ECONNREFUSED'?'Start a session here with node tools/ww.mjs start':e.message)));
  c.on('data',d=>b+=d).on('end',()=>{
   if(!b)return reject(Error('Live game closed before reply'));
   try{const r=JSON.parse(b);for(const l of r.log||[])console.error(l);if(r.err)reject(Error(r.err));else resolve(r)}
   catch(e){reject(e)}
  });
 });
}
