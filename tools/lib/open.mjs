// Opens the real game for a tool: own throwaway profile, straight at the wanted page, with the shaders the last run prepared (a cold start compiles them for up to 20 s).
//   const {app,p,close}=await open({page:'?mission=vera',vsync:false,play:false,tag:'c'});  ... finally await close()
// A broad node --test glob used to launch dozens of games, even across worktrees.
// Reject during import, before callers can create profiles or overwrite captures.
if(process.env.NODE_TEST_CONTEXT || process.execArgv.includes('--test'))
 throw Error('Electron probe under node --test. Use npm test for CPU checks or node tools/gpu.mjs tools/test-NAME.mjs for one native run.');
const {_electron}=await import('playwright');import fs from 'fs';import os from 'os';import path from 'path';
const CACHES=['GPUCache','DawnGraphiteCache','DawnWebGPUCache','GrShaderCache','ShaderCache','GraphiteDawnCache'],store=path.join(os.tmpdir(),'ww-shaders');
export const root=path.resolve(import.meta.dirname,'../..');
export async function open({page='',vsync=false,play=false,windowed=true,tag='t',args=[]}={}){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ww-'+tag+'-'));
 if(process.env.WW_COLD!=='1')for(const c of CACHES)try{fs.cpSync(path.join(store,c),path.join(dir,c),{recursive:true})}catch{/* none yet */}
 const packaged=process.env.WW_PACKAGED==='1';
 const folder=path.join(root,'dist','Warm Water');
 if(packaged)console.log('Testing packaged build',fs.readFileSync(path.join(folder,'version.txt'),'utf8').trim());
 const app=await _electron.launch({cwd:root,...(packaged?{executablePath:path.join(folder,'Warm Water.exe')}:{}),args:[...(packaged?[]:['.']),'--user-data-dir='+dir,...(windowed?['--windowed']:[]),...(page?['--page='+page]:[]),...(vsync||play?[]:['--disable-gpu-vsync','--disable-frame-rate-limit']),...args]});let done=false;
 const close=async()=>{if(done)return;done=true;let timeout;
  try{
   // An unresponsive renderer can otherwise keep a failed batch alive indefinitely.
   timeout=setTimeout(()=>{const child=app.process();if(child.exitCode===null)child.kill()},12000);
   await app.close()
  }catch{}finally{clearTimeout(timeout)}
  // swapped in whole, so that two tools at once never leave half a cache
  try{const tmp=store+'-'+process.pid;let n=0;for(const c of CACHES){const s=path.join(dir,c);if(fs.existsSync(s)){fs.cpSync(s,path.join(tmp,c),{recursive:true});n++}}if(n){fs.rmSync(store,{recursive:true,force:true});fs.renameSync(tmp,store)}}catch{fs.rmSync(store+'-'+process.pid,{recursive:true,force:true})}
  try{fs.rmSync(dir,{recursive:true,force:true})}catch{}};
 try{return{app,dir,close,p:await app.firstWindow()}}catch(e){await close();throw e}}
